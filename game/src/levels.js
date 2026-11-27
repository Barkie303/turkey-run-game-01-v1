// Gobble Dash — stages and the spawn director: one small job.
// Distance drives everything: which stage we are in, how fast the world
// scrolls, and when the turkey has finally reached the woods.

import { STAGES, ESCAPE_DISTANCE, SCORE } from './config.js';

export function stageFor(distance) {
  for (const stage of STAGES) {
    if (distance >= stage.from && distance < stage.to) return stage;
  }
  return STAGES[STAGES.length - 1];
}

export function stageIndex(distance) {
  for (let i = 0; i < STAGES.length; i++) {
    if (distance >= STAGES[i].from && distance < STAGES[i].to) return i;
  }
  return STAGES.length - 1;
}

export class Director {
  constructor() {
    this.distance = 0;
    this.score = 0;
    this.lives = 3;
    this.stageIdx = 0;
    this.escaped = false;
    this.stageAnnounce = 0;
  }

  reset() {
    this.distance = 0;
    this.score = 0;
    this.lives = 3;
    this.stageIdx = 0;
    this.escaped = false;
    this.stageAnnounce = 0;
  }

  get stage() {
    return STAGES[this.stageIdx];
  }

  // Advance the run by dt seconds. Returns 'stage' when a new stage begins,
  // 'escaped' when the turkey reaches the woods, otherwise null.
  update(dt, running) {
    if (!running) return null;
    const before = this.stageIdx;
    this.distance += this.stage.scroll * dt * 0.09;
    this.score += this.stage.scroll * dt * 0.09 * SCORE.metre;
    this.stageIdx = stageIndex(this.distance);
    if (this.stageIdx !== before) {
      this.stageAnnounce = 2.2;
      this.score += SCORE.stageBonus;
      return 'stage';
    }
    if (this.stageAnnounce > 0) this.stageAnnounce -= dt;
    if (this.distance >= ESCAPE_DISTANCE) {
      this.escaped = true;
      return 'escaped';
    }
    return null;
  }

  addCorn(n) {
    this.score += n * SCORE.corn;
  }

  addHideBonus() {
    this.score += SCORE.hideBonus;
  }
}
