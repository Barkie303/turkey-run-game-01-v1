// Gobble Dash — hazards, haystacks and corn: spawning, collision, drawing.
// Obstacles scroll in from the right. Kinds:
//   fence   — jump it.   hay   — jump it, or hide behind it (press S).
//   oven    — kitchen only: a hot zone on the ground, jump over the flames.
//   knife   — a carving knife swinging from above; time the pass.
//   corn    — a pickup: +50 points, and the turkey gobbles happily.

import { GROUND_Y, VIEW_W } from './config.js';
import { range, pick } from './random.js';

const KINDS = {
  fence: { w: 26, h: 52 },
  hay: { w: 64, h: 56 },
  oven: { w: 92, h: 64 },
  knife: { w: 30, h: 110 },
  corn: { w: 26, h: 30 },
};

export class Hazards {
  constructor(random) {
    this.random = random;
    this.items = [];
    this.spawnTimer = 0;
  }

  reset() {
    this.items = [];
    this.spawnTimer = 0.6;
  }

  // stage: the current stage definition. dt seconds.
  update(dt, stage, distance) {
    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0) {
      this.spawnTimer = stage.spawnEvery * range(this.random, 0.75, 1.25);
      this.spawn(stage, distance);
    }
    for (const it of this.items) {
      it.x -= stage.scroll * dt;
      if (it.kind === 'knife') it.swing += dt * 3.2;
    }
    this.items = this.items.filter((it) => it.x > -160);
  }

  spawn(stage, distance) {
    const roll = this.random();
    let kind;
    if (stage.name === 'KITCHEN') {
      kind = roll < 0.3 ? 'oven' : roll < 0.62 ? 'knife' : roll < 0.82 ? 'fence' : 'hay';
    } else if (stage.name === 'BARN') {
      kind = roll < 0.22 ? 'knife' : roll < 0.55 ? 'fence' : roll < 0.8 ? 'hay' : 'corn';
    } else {
      kind = roll < 0.45 ? 'fence' : roll < 0.75 ? 'hay' : 'corn';
    }
    const def = KINDS[kind];
    const item = {
      kind,
      x: VIEW_W + range(this.random, 0, 120),
      y: GROUND_Y - def.h,
      w: def.w,
      h: def.h,
      swing: range(this.random, 0, Math.PI * 2),
      taken: false,
    };
    if (kind === 'knife') item.y = 60; // hangs from the top of the screen
    if (kind === 'corn') item.y = GROUND_Y - 46 - range(this.random, 0, 90);
    this.items.push(item);

    // Corn sometimes trails a fence, as a reward for jumping it.
    if ((kind === 'fence' || kind === 'hay') && this.random() < 0.5) {
      this.items.push({
        kind: 'corn',
        x: item.x + item.w + 26,
        y: GROUND_Y - 120,
        w: 26,
        h: 30,
        swing: 0,
        taken: false,
      });
    }
  }

  // The haystack nearest the turkey, if the turkey is close enough to duck
  // behind it. Used by the turkey's hide check.
  hayNear(turkey) {
    return this.items.some(
      (it) => it.kind === 'hay' && Math.abs(it.x + it.w / 2 - (turkey.x + turkey.w / 2)) < 60,
    );
  }

  // Returns { hit: kind|null, corn: number } for this frame.
  collide(turkey) {
    let hit = null;
    let corn = 0;
    const t = { x: turkey.x + 6, y: turkey.y + 6, w: turkey.w - 12, h: turkey.h - 12 };
    for (const it of this.items) {
      if (it.taken) continue;
      if (it.kind === 'corn') {
        if (this.overlaps(t, it)) {
          it.taken = true;
          corn++;
        }
        continue;
      }
      if (turkey.invulnerable > 0) continue;
      if (this.overlaps(t, this.hitBox(it))) {
        hit = it.kind;
        it.taken = true;
      }
    }
    return { hit, corn };
  }

  hitBox(it) {
    if (it.kind === 'knife') {
      // The blade swings: its hit box follows the pendulum.
      const dx = Math.sin(it.swing) * 46;
      return { x: it.x + dx - 6, y: it.y + 40, w: 22, h: 70 };
    }
    if (it.kind === 'oven') {
      // Only the flames on top bite; the oven body is a wall you jump.
      return { x: it.x + 6, y: it.y - 26, w: it.w - 12, h: it.h + 26 };
    }
    return { x: it.x + 4, y: it.y + 6, w: it.w - 8, h: it.h - 6 };
  }

  overlaps(a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  }

  draw(ctx, time) {
    for (const it of this.items) {
      if (it.taken) continue;
      if (it.kind === 'fence') this.drawFence(ctx, it);
      if (it.kind === 'hay') this.drawHay(ctx, it);
      if (it.kind === 'oven') this.drawOven(ctx, it, time);
      if (it.kind === 'knife') this.drawKnife(ctx, it);
      if (it.kind === 'corn') this.drawCorn(ctx, it, time);
    }
  }

  drawFence(ctx, it) {
    ctx.fillStyle = '#7a4a21';
    ctx.fillRect(it.x, it.y + 6, 5, it.h - 6);
    ctx.fillRect(it.x + it.w - 5, it.y + 6, 5, it.h - 6);
    ctx.fillStyle = '#9c6228';
    ctx.fillRect(it.x - 3, it.y + 12, it.w + 6, 7);
    ctx.fillRect(it.x - 3, it.y + 30, it.w + 6, 7);
  }

  drawHay(ctx, it) {
    ctx.fillStyle = '#d9a83c';
    ctx.beginPath();
    ctx.ellipse(it.x + it.w / 2, it.y + it.h / 2 + 8, it.w / 2, it.h / 2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#b8862e';
    ctx.lineWidth = 2;
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.moveTo(it.x + it.w / 2 - 14 + i * 8, it.y + 8);
      ctx.quadraticCurveTo(it.x + it.w / 2 + i * 4, it.y + it.h / 2, it.x + it.w / 2 - 8 + i * 8, it.y + it.h - 4);
      ctx.stroke();
    }
    ctx.fillStyle = '#ffd76b';
    ctx.font = 'bold 11px Trebuchet MS, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('HIDE: hold S', it.x + it.w / 2, it.y - 8);
  }

  drawOven(ctx, it, time) {
    // A squat iron oven with a round door and a fire glowing inside.
    ctx.fillStyle = '#3d3d3d';
    ctx.fillRect(it.x, it.y, it.w, it.h);
    ctx.fillStyle = '#232323';
    ctx.fillRect(it.x + 8, it.y + 8, it.w - 16, 12);
    const flicker = 0.6 + Math.sin(time * 11 + it.x) * 0.25;
    ctx.fillStyle = `rgba(255, ${Math.floor(120 + flicker * 80)}, 20, ${0.75 + flicker * 0.2})`;
    ctx.beginPath();
    ctx.arc(it.x + it.w / 2, it.y + it.h - 18, 16, 0, Math.PI * 2);
    ctx.fill();
    // Flames licking out of the door.
    ctx.fillStyle = '#ffb020';
    ctx.beginPath();
    ctx.moveTo(it.x + it.w / 2 - 14, it.y - 4);
    ctx.quadraticCurveTo(it.x + it.w / 2 - 20, it.y - 26 - flicker * 14, it.x + it.w / 2 - 4, it.y - 8);
    ctx.quadraticCurveTo(it.x + it.w / 2 + 2, it.y - 30 - flicker * 16, it.x + it.w / 2 + 10, it.y - 8);
    ctx.quadraticCurveTo(it.x + it.w / 2 + 18, it.y - 20, it.x + it.w / 2 + 14, it.y - 4);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 11px Trebuchet MS, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('HOT OVEN!', it.x + it.w / 2, it.y - 34);
  }

  drawKnife(ctx, it) {
    const dx = Math.sin(it.swing) * 46;
    const pivotX = it.x + it.w / 2;
    const pivotY = it.y;
    const tipX = pivotX + dx;
    const tipY = it.y + 96;
    // Rope from the ceiling.
    ctx.strokeStyle = '#6e4520';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(pivotX, 0);
    ctx.lineTo(pivotX, pivotY);
    ctx.stroke();
    // The swinging blade.
    ctx.save();
    ctx.translate(tipX, tipY);
    ctx.rotate(Math.sin(it.swing) * 0.5);
    ctx.fillStyle = '#cfd6dd';
    ctx.beginPath();
    ctx.moveTo(-6, -52);
    ctx.lineTo(10, -52);
    ctx.lineTo(2, 6);
    ctx.lineTo(-10, -8);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#5a3a1a';
    ctx.fillRect(-8, -64, 18, 14);
    ctx.restore();
  }

  drawCorn(ctx, it, time) {
    const bob = Math.sin(time * 5 + it.x * 0.05) * 4;
    ctx.fillStyle = '#f2c230';
    ctx.beginPath();
    ctx.ellipse(it.x + it.w / 2, it.y + it.h / 2 + bob, 11, 15, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#d9a010';
    for (let r = 0; r < 3; r++) {
      ctx.fillRect(it.x + 5, it.y + 6 + r * 9 + bob, it.w - 10, 2);
    }
    ctx.fillStyle = '#5da24a';
    ctx.beginPath();
    ctx.moveTo(it.x + 2, it.y + it.h - 4 + bob);
    ctx.lineTo(it.x - 6, it.y + it.h + 8 + bob);
    ctx.lineTo(it.x + 8, it.y + it.h + 2 + bob);
    ctx.closePath();
    ctx.fill();
  }
}
