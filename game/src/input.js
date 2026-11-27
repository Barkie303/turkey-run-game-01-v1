// Gobble Dash — keyboard and mouse input, one small job.
// Tracks held keys and edge-triggered presses (jump, flap, start, restart),
// plus click-to-flap on the canvas.

export class Input {
  constructor(canvas) {
    this.keys = new Set();
    this.pressed = new Set();
    this.clicked = false;
    this.canvas = canvas;

    window.addEventListener('keydown', (e) => {
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) {
        e.preventDefault();
      }
      if (!e.repeat) this.pressed.add(e.code);
      this.keys.add(e.code);
    });
    window.addEventListener('keyup', (e) => this.keys.delete(e.code));
    canvas.addEventListener('mousedown', (e) => {
      e.preventDefault();
      this.clicked = true;
      this.pressed.add('MouseClick');
      canvas.focus();
    });
    window.addEventListener('blur', () => {
      this.keys.clear();
      this.pressed.clear();
    });
  }

  left() {
    return this.keys.has('ArrowLeft') || this.keys.has('KeyA');
  }

  right() {
    return this.keys.has('ArrowRight') || this.keys.has('KeyD');
  }

  up() {
    return this.keys.has('ArrowUp') || this.keys.has('KeyW');
  }

  hiding() {
    return this.keys.has('ArrowDown') || this.keys.has('KeyS');
  }

  jumpPressed() {
    return this.pressed.has('Space') || this.pressed.has('ArrowUp') || this.pressed.has('KeyW');
  }

  flapPressed() {
    return this.pressed.has('Space') || this.pressed.has('MouseClick');
  }

  startPressed() {
    return this.pressed.has('Enter') || this.pressed.has('Space') || this.pressed.has('MouseClick');
  }

  // Consume the edge-triggered presses at the end of each frame.
  endFrame() {
    this.pressed.clear();
    this.clicked = false;
  }
}
