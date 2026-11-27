// Gobble Dash — the farmer: chase, search and corner AI, and his drawing.
// The farmer has three moods. CHASE: he can see the turkey and runs it down.
// SEARCH: he lost it (it hid, or got far ahead) and wanders, scanning. CORNER:
// he is close and cuts toward where the turkey is heading, so a straight run
// away is not enough. A "!" pops over his head the moment he locks on.

import { FARMER, GROUND_Y, VIEW_W } from './config.js';

export const FARMER_STATE = { CHASE: 'chase', SEARCH: 'search', CORNER: 'corner' };

export class Farmer {
  constructor() {
    this.reset();
  }

  reset() {
    this.x = -40;
    this.y = GROUND_Y - FARMER.h;
    this.state = FARMER_STATE.SEARCH;
    this.stateTimer = 0;
    this.spotted = false;
    this.walkPhase = 0;
    this.speed = FARMER.baseSpeed;
    this.wanderTimer = 1.8;
    this.wanderDir = 1;
  }

  get w() { return FARMER.w; }
  get h() { return FARMER.h; }

  // turkey: the player. dt seconds, stageBoost from the current stage.
  update(dt, turkey, stageBoost) {
    this.stateTimer += dt;
    const gap = turkey.x - this.x; // positive: turkey ahead of the farmer
    const seen = !turkey.hidden && gap > 0 && gap < 520;

    if (this.state === FARMER_STATE.SEARCH) {
      // Lost the trail: wander back and forth, scanning the farmyard.
      this.wanderTimer -= dt;
      if (this.wanderTimer <= 0) {
        this.wanderTimer = 1.8;
        this.wanderDir *= -1;
      }
      this.x += this.wanderDir * FARMER.searchSpeed * dt;
      if (seen) {
        this.state = FARMER_STATE.CHASE;
        this.stateTimer = 0;
        this.spotted = true; // the "!" and the sting play once, on lock-on
      }
    } else if (this.state === FARMER_STATE.CHASE) {
      this.speed = FARMER.chaseSpeed + stageBoost;
      if (turkey.hidden) {
        this.state = FARMER_STATE.SEARCH;
        this.stateTimer = 0;
      } else if (gap < 120 && this.stateTimer > 1.2) {
        // Close in: cut toward the turkey's heading to corner it.
        this.state = FARMER_STATE.CORNER;
        this.stateTimer = 0;
      }
    } else {
      // CORNER: a burst of speed, then back to the chase.
      this.speed = FARMER.chaseSpeed + 55 + stageBoost;
      if (this.stateTimer > 1.1) {
        this.state = FARMER_STATE.CHASE;
        this.stateTimer = 0;
      }
    }

    if (this.state !== FARMER_STATE.SEARCH) {
      this.x += this.speed * dt;
      // The turkey's own running pushes the farmer back, but only just:
      // sprinting away gains ground slowly, dawdling loses it fast, and a
      // stumble lets him close right in.
      if (turkey.vx > 0) this.x -= turkey.vx * 0.55 * dt;
      // He never runs off the right edge: he herds the turkey, he does not
      // overtake it.
      if (this.x > turkey.x + 30) this.x = turkey.x + 30;
    }
    if (this.x < -140) this.x = -140;
    this.walkPhase += dt * (this.speed / 18);
  }

  // True when the farmer's hands are on the turkey. A catch ends the run
  // outright, even right after a hazard hit: getting cornered is getting
  // caught. (Hiding still saves you: a hidden turkey cannot be caught.)
  catches(turkey) {
    if (turkey.hidden) return false;
    const overlapX = this.x < turkey.x + turkey.w - 6 && this.x + this.w > turkey.x + 6;
    const overlapY = this.y < turkey.y + turkey.h && this.y + this.h > turkey.y + 8;
    return overlapX && overlapY;
  }

  draw(ctx, time) {
    const feetY = this.y + this.h;
    const legSwing = Math.sin(this.walkPhase) * 9;
    const armSwing = Math.sin(this.walkPhase) * 7;

    // Legs: blue overalls, stomping.
    ctx.strokeStyle = '#2e4a7a';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(this.x + 18, feetY - 34);
    ctx.lineTo(this.x + 18 + legSwing, feetY);
    ctx.moveTo(this.x + 36, feetY - 34);
    ctx.lineTo(this.x + 36 - legSwing, feetY);
    ctx.stroke();

    // Body: red plaid shirt.
    ctx.fillStyle = '#b83226';
    ctx.fillRect(this.x + 8, this.y + 38, 38, 46);
    ctx.strokeStyle = '#7e1f16';
    ctx.lineWidth = 2;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.moveTo(this.x + 8, this.y + 50 + i * 12);
      ctx.lineTo(this.x + 46, this.y + 50 + i * 12);
      ctx.stroke();
    }
    // Overall straps.
    ctx.fillStyle = '#2e4a7a';
    ctx.fillRect(this.x + 14, this.y + 38, 6, 22);
    ctx.fillRect(this.x + 34, this.y + 38, 6, 22);

    // Arms reaching forward, toward the turkey.
    ctx.strokeStyle = '#e8b98a';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(this.x + 14, this.y + 48);
    ctx.lineTo(this.x + 56, this.y + 52 + armSwing);
    ctx.moveTo(this.x + 40, this.y + 48);
    ctx.lineTo(this.x + 58, this.y + 62 - armSwing);
    ctx.stroke();

    // Head with a straw hat and a moustache.
    ctx.fillStyle = '#e8b98a';
    ctx.beginPath();
    ctx.arc(this.x + 27, this.y + 24, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e8c96a';
    ctx.beginPath();
    ctx.ellipse(this.x + 27, this.y + 12, 24, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(this.x + 15, this.y - 2, 24, 14);
    ctx.fillStyle = '#5a3a1a';
    ctx.beginPath();
    ctx.ellipse(this.x + 33, this.y + 30, 8, 3, 0, 0, Math.PI * 2);
    ctx.fill();
    // Angry eyes fixed on the turkey.
    ctx.fillStyle = '#222';
    ctx.beginPath();
    ctx.arc(this.x + 30, this.y + 20, 2.4, 0, Math.PI * 2);
    ctx.arc(this.x + 40, this.y + 20, 2.4, 0, Math.PI * 2);
    ctx.fill();

    // The "!" the moment he locks on.
    if (this.spotted) {
      const pop = Math.min(1, this.stateTimer * 5);
      ctx.save();
      ctx.globalAlpha = pop;
      ctx.fillStyle = '#d23b2e';
      ctx.font = 'bold 34px Trebuchet MS, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('!', this.x + 27, this.y - 14);
      ctx.restore();
      if (this.stateTimer > 0.9) this.spotted = false;
    }
  }
}
