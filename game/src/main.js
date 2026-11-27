// Gobble Dash — the game loop: states, collisions, and the screenshot hook.
// States: title → playing → caught | escaped, with Enter or click to start
// and to run again. A ?shot=title|play|caught|escaped parameter jumps the
// game straight to that state for screenshots; it never affects normal play.

import { VIEW_W, VIEW_H, GROUND_Y, ESCAPE_DISTANCE } from './config.js';
import { makeRandom } from './random.js';
import { SoundBank } from './audio.js';
import { Input } from './input.js';
import { Turkey } from './turkey.js';
import { Farmer, FARMER_STATE } from './farmer.js';
import { Hazards } from './hazards.js';
import { Director, stageFor } from './levels.js';
import { drawBackground, drawHud } from './render.js';

const BEST_KEY = 'gobble-dash-best-distance';

export class Game {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.input = new Input(canvas);
    this.sounds = new SoundBank();
    this.random = makeRandom((Math.random() * 1e9) | 0);
    this.turkey = new Turkey();
    this.farmer = new Farmer();
    this.hazards = new Hazards(this.random);
    this.director = new Director();
    this.state = 'title';
    this.time = 0;
    this.scrollX = 0;
    this.hideAwarded = false;
    this.best = 0;
    try {
      this.best = Number(localStorage.getItem(BEST_KEY) || 0) || 0;
    } catch (e) {
      this.best = 0;
    }
    this.shot = new URLSearchParams(window.location.search).get('shot');
    // A handle for play-testing from the console: window.__game.state etc.
    window.__game = this;
  }

  start() {
    this.reset();
    this.state = 'playing';
    this.sounds.ensure();
    this.sounds.startMusic();
    this.sounds.gobble();
  }

  reset() {
    this.turkey.reset();
    this.farmer.reset();
    this.hazards.reset();
    this.director.reset();
    this.scrollX = 0;
    this.hideAwarded = false;
  }

  // Build a fixed scene for a screenshot: title, a busy mid-run, the caught
  // end screen, or the escaped end screen.
  applyShot() {
    if (!this.shot) return;
    if (this.shot === 'title') {
      this.state = 'title';
      return;
    }
    if (this.shot === 'play') {
      this.reset();
      this.state = 'playing';
      this.director.distance = 1240;
      this.director.score = 1830;
      this.director.stageIdx = 1; // BARN: knives and fences in view
      this.scrollX = 380; // shift the background hay bales off the turkey
      this.turkey.x = 300;
      this.turkey.y = GROUND_Y - this.turkey.h;
      this.farmer.x = 150;
      this.farmer.state = FARMER_STATE.CHASE;
      this.farmer.stateTimer = 0.4;
      this.farmer.spotted = true;
      this.hazards.items = [
        { kind: 'fence', x: 560, y: GROUND_Y - 52, w: 26, h: 52, swing: 0, taken: false },
        { kind: 'hay', x: 700, y: GROUND_Y - 56, w: 64, h: 56, swing: 0, taken: false },
        { kind: 'corn', x: 620, y: GROUND_Y - 120, w: 26, h: 30, swing: 0, taken: false },
        { kind: 'corn', x: 660, y: GROUND_Y - 120, w: 26, h: 30, swing: 0, taken: false },
        { kind: 'knife', x: 840, y: 60, w: 30, h: 110, swing: 0.5, taken: false },
      ];
      return;
    }
    if (this.shot === 'caught') {
      this.reset();
      this.state = 'caught';
      this.director.distance = 1873;
      this.director.score = 2410;
      this.director.stageIdx = 1; // BARN: where the chase ended
      this.director.lives = 0;
      this.farmer.x = this.turkey.x - 10;
      this.farmer.state = FARMER_STATE.CHASE;
      return;
    }
    if (this.shot === 'escaped') {
      this.reset();
      this.state = 'escaped';
      this.director.distance = ESCAPE_DISTANCE;
      this.director.score = 4120;
      this.director.stageIdx = 2; // KITCHEN: the last stage before the woods
      this.director.lives = 2;
      this.turkey.x = 640;
      return;
    }
  }

  saveBest() {
    if (this.director.distance > this.best) {
      this.best = this.director.distance;
      try {
        localStorage.setItem(BEST_KEY, String(Math.floor(this.best)));
      } catch (e) {
        // Private browsing or file:// without storage: best is session-only.
      }
    }
  }

  frame(dt) {
    this.time += dt;
    const stage = stageFor(this.director.distance);

    // Screenshot mode: the scene is staged once in applyShot and then frozen,
    // so the captured frame is exactly the staged one (the farmer would
    // otherwise catch the idle turkey before the shutter fires).
    if (this.shot) {
      this.draw(stage);
      this.input.endFrame();
      return;
    }

    if (this.state === 'title') {
      this.scrollX += 24 * dt;
      if (this.input.startPressed()) this.start();
    } else if (this.state === 'playing') {
      this.scrollX += stage.scroll * dt;
      this.turkey.nearHay = this.hazards.hayNear(this.turkey);
      const moved = this.turkey.update(dt, this.input, stage.scroll);
      if (moved.jumped) this.sounds.flap();

      // Hiding pays: stay tucked in the hay for a full second and the
      // farmer gives up the search. One bonus per hide.
      if (this.turkey.hidden && this.turkey.hideTimer > 1.2 && !this.hideAwarded) {
        this.hideAwarded = true;
        this.director.addHideBonus();
        this.sounds.gobble();
      }
      if (!this.turkey.hidden) this.hideAwarded = false;

      this.farmer.update(dt, this.turkey, stage.farmerBoost);
      if (this.farmer.spotted && this.farmer.stateTimer < 0.1) this.sounds.spotted();
      this.hazards.update(dt, stage, this.director.distance);

      const hit = this.hazards.collide(this.turkey);
      if (hit.corn > 0) {
        this.director.addCorn(hit.corn);
        this.sounds.pickup();
      }
      if (hit.hit) {
        this.director.lives -= 1;
        this.turkey.hurt();
        this.sounds.thud();
        if (this.director.lives <= 0) {
          this.endCaught();
        }
      }
      if (this.farmer.catches(this.turkey)) {
        this.endCaught();
      }
      const event = this.director.update(dt, true);
      if (event === 'stage') this.sounds.gobble();
      if (event === 'escaped') this.endEscaped();
    } else {
      // End screens: Enter or click runs it back.
      if (this.input.startPressed()) this.start();
    }

    this.draw(stage);
    this.input.endFrame();
  }

  endCaught() {
    this.state = 'caught';
    this.saveBest();
    this.sounds.stopMusic();
    this.sounds.caught();
  }

  endEscaped() {
    this.state = 'escaped';
    this.saveBest();
    this.sounds.stopMusic();
    this.sounds.escaped();
  }

  draw(stage) {
    const ctx = this.ctx;
    drawBackground(ctx, stage, this.scrollX, this.time);

    if (this.state === 'title') {
      this.drawTitle(ctx);
      return;
    }

    this.hazards.draw(ctx, this.time);
    this.farmer.draw(ctx, this.time);
    this.turkey.draw(ctx, this.time);
    drawHud(ctx, this.director, this.best);

    if (this.state === 'caught') this.drawCaught(ctx);
    if (this.state === 'escaped') this.drawEscaped(ctx);
  }

  drawTitle(ctx) {
    // A big farmyard title card with the turkey front and centre.
    ctx.fillStyle = 'rgba(43, 29, 18, 0.55)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    const bob = Math.sin(this.time * 2) * 6;
    ctx.save();
    ctx.translate(VIEW_W / 2, 150 + bob);
    ctx.scale(2.1, 2.1);
    // A large turkey, drawn with the same shapes as the in-game one.
    ctx.fillStyle = '#7a4a21';
    for (let i = -2; i <= 2; i++) {
      ctx.save();
      ctx.rotate(i * 0.42);
      ctx.beginPath();
      ctx.ellipse(0, -16, 7, 18, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#e8b64c';
      ctx.beginPath();
      ctx.ellipse(0, -26, 3.5, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#7a4a21';
      ctx.restore();
    }
    ctx.fillStyle = '#8b5a2b';
    ctx.beginPath();
    ctx.ellipse(0, 8, 22, 24, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#c98d4e';
    ctx.beginPath();
    ctx.ellipse(4, 12, 14, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#8b5a2b';
    ctx.beginPath();
    ctx.arc(16, -14, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e8862e';
    ctx.beginPath();
    ctx.moveTo(24, -16);
    ctx.lineTo(36, -12);
    ctx.lineTo(24, -8);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd76b';
    ctx.font = 'bold 64px Trebuchet MS, sans-serif';
    ctx.fillText('GOBBLE DASH', VIEW_W / 2, 300);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 24px Trebuchet MS, sans-serif';
    ctx.fillText('The Great Turkey Escape', VIEW_W / 2, 336);
    ctx.font = '18px Trebuchet MS, sans-serif';
    ctx.fillStyle = '#f5e6c8';
    ctx.fillText('Thanksgiving is coming. The farmer is coming faster.', VIEW_W / 2, 372);
    ctx.fillText('Run 3000 m to the woods — dodge the oven, duck the knife,', VIEW_W / 2, 398);
    ctx.fillText('hide in the hay, and do NOT become dinner.', VIEW_W / 2, 422);
    const blink = this.shot ? true : Math.floor(this.time * 2) % 2 === 0;
    if (blink) {
      ctx.fillStyle = '#ffd76b';
      ctx.font = 'bold 22px Trebuchet MS, sans-serif';
      ctx.fillText('PRESS ENTER OR CLICK TO PLAY', VIEW_W / 2, 470);
    }
    ctx.fillStyle = '#d9b98a';
    ctx.font = '15px Trebuchet MS, sans-serif';
    ctx.fillText('Arrows / WASD move & jump · Space flap · S hide in hay · Click flap', VIEW_W / 2, 500);
    if (this.best > 0) {
      ctx.fillText(`Best escape so far: ${Math.floor(this.best)} m`, VIEW_W / 2, 524);
    }
  }

  drawCaught(ctx) {
    ctx.fillStyle = 'rgba(43, 29, 18, 0.72)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ff6b5e';
    ctx.font = 'bold 58px Trebuchet MS, sans-serif';
    ctx.fillText('CAUGHT!', VIEW_W / 2, 210);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 22px Trebuchet MS, sans-serif';
    ctx.fillText('The farmer got you. Dinner is served... almost.', VIEW_W / 2, 252);
    ctx.fillStyle = '#f5e6c8';
    ctx.font = '20px Trebuchet MS, sans-serif';
    ctx.fillText(`You ran ${Math.floor(this.director.distance)} m and scored ${Math.floor(this.director.score)}.`, VIEW_W / 2, 296);
    ctx.fillText(`Best escape: ${Math.floor(this.best)} m`, VIEW_W / 2, 326);
    const blink = this.shot ? true : Math.floor(this.time * 2) % 2 === 0;
    if (blink) {
      ctx.fillStyle = '#ffd76b';
      ctx.font = 'bold 22px Trebuchet MS, sans-serif';
      ctx.fillText('PRESS ENTER TO RUN AGAIN', VIEW_W / 2, 380);
    }
  }

  drawEscaped(ctx) {
    ctx.fillStyle = 'rgba(20, 60, 25, 0.66)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#8dff7a';
    ctx.font = 'bold 58px Trebuchet MS, sans-serif';
    ctx.fillText('ESCAPED!', VIEW_W / 2, 210);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 22px Trebuchet MS, sans-serif';
    ctx.fillText('You made it to the woods. No dinner today!', VIEW_W / 2, 252);
    ctx.fillStyle = '#f5e6c8';
    ctx.font = '20px Trebuchet MS, sans-serif';
    ctx.fillText(`3000 m in one piece — final score ${Math.floor(this.director.score)}.`, VIEW_W / 2, 296);
    ctx.fillText(`Best escape: ${Math.floor(this.best)} m`, VIEW_W / 2, 326);
    const blink = this.shot ? true : Math.floor(this.time * 2) % 2 === 0;
    if (blink) {
      ctx.fillStyle = '#ffd76b';
      ctx.font = 'bold 22px Trebuchet MS, sans-serif';
      ctx.fillText('PRESS ENTER TO RUN AGAIN', VIEW_W / 2, 380);
    }
  }
}

// Boot the game: a single Game instance and a requestAnimationFrame loop.
// Delta time is clamped to 50 ms, so one slow frame can never fling the
// turkey clean through a fence or a swinging knife.
const canvas = document.getElementById('game');
const game = new Game(canvas);
game.applyShot();
let last = performance.now();
function loop(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  game.frame(dt);
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
