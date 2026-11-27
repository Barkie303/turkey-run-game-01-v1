// Gobble Dash — the turkey: physics, hiding, and all of its drawing.
// The turkey is drawn entirely in code: brown body, fanned tail, red wattle,
// orange beak and worried eyes, plus a little chef-hat-shaped fear when the
// farmer is close.

import { TURKEY, GROUND_Y, VIEW_W } from './config.js';

export class Turkey {
  constructor() {
    this.reset();
  }

  reset() {
    this.x = TURKEY.startX;
    this.y = GROUND_Y - TURKEY.h;
    this.vx = 0;
    this.vy = 0;
    this.onGround = true;
    this.hidden = false;
    this.hideTimer = 0;
    this.invulnerable = 0;
    this.runPhase = 0;
    this.facing = 1;
    this.flaps = 0;
  }

  get w() { return TURKEY.w; }
  get h() { return TURKEY.h; }

  // Returns true when a fresh jump left the ground this frame.
  update(dt, input, speed) {
    const wasHidden = this.hidden;
    this.hidden = false;

    let move = 0;
    if (input.left()) move -= 1;
    if (input.right()) move += 1;
    this.vx = move * TURKEY.runSpeed;
    if (move !== 0) this.facing = move;
    this.x += this.vx * dt;
    // The turkey never runs past the left three quarters of the screen: the
    // hazards scrolling in from the right need room to be seen and jumped.
    this.x = Math.max(40, Math.min(VIEW_W - 260, this.x));

    // Hide in a haystack: only works on the ground, near hay, while the
    // player holds Down. Hiding freezes the turkey and breaks the chase.
    if (input.hiding() && this.onGround && this.nearHay) {
      this.hidden = true;
      this.hideTimer += dt;
      this.vx = 0;
    } else {
      this.hideTimer = 0;
    }

    let jumped = false;
    if (input.jumpPressed() && this.onGround && !this.hidden) {
      this.vy = -TURKEY.jumpSpeed;
      this.onGround = false;
      this.flaps = 0;
      jumped = true;
    } else if (input.flapPressed() && !this.onGround && this.flaps < 2) {
      // A mid-air flap: one small boost, twice per jump, like a real bird.
      this.vy = -TURKEY.flapSpeed;
      this.flaps++;
    }

    this.vy += TURKEY.gravity * dt;
    if (this.vy > TURKEY.maxFall) this.vy = TURKEY.maxFall;
    this.y += this.vy * dt;
    if (this.y >= GROUND_Y - TURKEY.h) {
      this.y = GROUND_Y - TURKEY.h;
      this.vy = 0;
      this.onGround = true;
    }

    if (this.invulnerable > 0) this.invulnerable -= dt;
    this.runPhase += dt * (this.onGround ? Math.abs(this.vx) / 40 + speed / 60 : 4);
    return { jumped, wasHidden };
  }

  hurt() {
    this.invulnerable = 1.6;
    this.vy = -380;
    this.onGround = false;
  }

  draw(ctx, time) {
    if (this.hidden) {
      // A hidden turkey is just two eyes and a beak peeking out of the hay.
      const cx = this.x + this.w / 2;
      const cy = GROUND_Y - 16;
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(cx - 6, cy, 4, 0, Math.PI * 2);
      ctx.arc(cx + 6, cy, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#222';
      ctx.beginPath();
      ctx.arc(cx - 6, cy, 2, 0, Math.PI * 2);
      ctx.arc(cx + 6, cy, 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#e8862e';
      ctx.beginPath();
      ctx.moveTo(cx - 4, cy + 5);
      ctx.lineTo(cx + 4, cy + 5);
      ctx.lineTo(cx, cy + 11);
      ctx.closePath();
      ctx.fill();
      return;
    }

    if (this.invulnerable > 0 && Math.floor(time * 14) % 2 === 0) return; // blink

    const cx = this.x + this.w / 2;
    const feetY = this.y + this.h;
    const bob = this.onGround ? Math.sin(this.runPhase) * 2 : 0;

    // Fanned tail feathers.
    ctx.save();
    ctx.translate(cx - 14 * this.facing, this.y + 16 + bob);
    for (let i = -2; i <= 2; i++) {
      ctx.save();
      ctx.rotate((i * 0.42 - 0.2 * this.facing) * this.facing);
      ctx.fillStyle = i % 2 === 0 ? '#7a4a21' : '#9c6228';
      ctx.beginPath();
      ctx.ellipse(0, -16, 7, 18, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#e8b64c';
      ctx.beginPath();
      ctx.ellipse(0, -26, 3.5, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();

    // Body: a plump brown oval with a lighter belly.
    ctx.fillStyle = '#8b5a2b';
    ctx.beginPath();
    ctx.ellipse(cx, this.y + 30 + bob, 22, 24, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#c98d4e';
    ctx.beginPath();
    ctx.ellipse(cx + 4 * this.facing, this.y + 34 + bob, 14, 16, 0, 0, Math.PI * 2);
    ctx.fill();

    // Wing, flapping when airborne.
    const wingAngle = this.onGround ? Math.sin(this.runPhase) * 0.25 : -0.9 + Math.sin(time * 22) * 0.5;
    ctx.save();
    ctx.translate(cx, this.y + 28 + bob);
    ctx.rotate(wingAngle);
    ctx.fillStyle = '#6e4520';
    ctx.beginPath();
    ctx.ellipse(-8 * this.facing, 0, 14, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Head, beak, wattle and worried eye.
    const hx = cx + 16 * this.facing;
    const hy = this.y + 8 + bob;
    ctx.fillStyle = '#8b5a2b';
    ctx.beginPath();
    ctx.arc(hx, hy, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e8862e';
    ctx.beginPath();
    ctx.moveTo(hx + 8 * this.facing, hy - 2);
    ctx.lineTo(hx + 20 * this.facing, hy + 2);
    ctx.lineTo(hx + 8 * this.facing, hy + 6);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#d23b2e';
    ctx.beginPath();
    ctx.ellipse(hx + 6 * this.facing, hy + 9, 3.5, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(hx + 2 * this.facing, hy - 4, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#222';
    ctx.beginPath();
    ctx.arc(hx + 3 * this.facing, hy - 4, 2.2, 0, Math.PI * 2);
    ctx.fill();

    // Legs, running in place.
    const legSwing = this.onGround ? Math.sin(this.runPhase) * 7 : 4;
    ctx.strokeStyle = '#e8862e';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx - 8, feetY - 4);
    ctx.lineTo(cx - 8 + legSwing, feetY + 4);
    ctx.moveTo(cx + 8, feetY - 4);
    ctx.lineTo(cx + 8 - legSwing, feetY + 4);
    ctx.stroke();
  }
}
