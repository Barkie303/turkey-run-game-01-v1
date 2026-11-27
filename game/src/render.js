// Gobble Dash — background and HUD drawing: one small job.
// The background is a parallax farm scene that changes with the stage
// (farmyard fences, barn walls, kitchen tiles), and the HUD is drawn on the
// canvas so it shows in every screenshot: score, distance, lives, stage.

import { VIEW_W, VIEW_H, GROUND_Y, ESCAPE_DISTANCE } from './config.js';

export function drawBackground(ctx, stage, scrollX, time) {
  // Sky gradient for the stage.
  const sky = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
  sky.addColorStop(0, stage.sky[0]);
  sky.addColorStop(1, stage.sky[1]);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW_W, GROUND_Y);

  // Sun with a sleepy face — it is Thanksgiving morning, after all.
  const sunX = 820;
  const sunY = 74;
  ctx.fillStyle = '#ffdf6b';
  ctx.beginPath();
  ctx.arc(sunX, sunY, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#e8a83c';
  ctx.lineWidth = 3;
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + time * 0.05;
    ctx.beginPath();
    ctx.moveTo(sunX + Math.cos(a) * 40, sunY + Math.sin(a) * 40);
    ctx.lineTo(sunX + Math.cos(a) * 50, sunY + Math.sin(a) * 50);
    ctx.stroke();
  }

  // Drifting clouds.
  ctx.fillStyle = 'rgba(255, 250, 235, 0.9)';
  for (let i = 0; i < 3; i++) {
    const cx = ((i * 360 - scrollX * 0.12) % (VIEW_W + 240) + VIEW_W + 240) % (VIEW_W + 240) - 120;
    const cy = 56 + i * 42;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 52, 16, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 30, cy + 6, 36, 12, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  if (stage.name === 'FARMYARD') drawFarmyard(ctx, scrollX);
  if (stage.name === 'BARN') drawBarn(ctx, scrollX);
  if (stage.name === 'KITCHEN') drawKitchen(ctx, scrollX);

  // Ground: dirt with a grassy top edge.
  ctx.fillStyle = stage.ground;
  ctx.fillRect(0, GROUND_Y, VIEW_W, VIEW_H - GROUND_Y);
  ctx.fillStyle = stage.grass;
  ctx.fillRect(0, GROUND_Y, VIEW_W, 12);
  ctx.fillStyle = 'rgba(0,0,0,0.12)';
  for (let i = 0; i < 14; i++) {
    const x = ((i * 97 - scrollX * 0.9) % (VIEW_W + 60) + VIEW_W + 60) % (VIEW_W + 60) - 30;
    ctx.beginPath();
    ctx.ellipse(x, GROUND_Y + 46, 16, 5, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawFarmyard(ctx, scrollX) {
  // A red barn in the distance and a fence line rolling past.
  const barnX = 120 - ((scrollX * 0.25) % 1100);
  ctx.fillStyle = '#a83a2a';
  ctx.fillRect(barnX, 300, 150, 152);
  ctx.fillStyle = '#7e2a1e';
  ctx.beginPath();
  ctx.moveTo(barnX - 12, 300);
  ctx.lineTo(barnX + 75, 246);
  ctx.lineTo(barnX + 162, 300);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#f5e6c8';
  ctx.fillRect(barnX + 55, 360, 40, 92);
  ctx.strokeStyle = '#7a4a21';
  ctx.lineWidth = 4;
  for (let i = 0; i < 8; i++) {
    const x = ((i * 140 - scrollX * 0.5) % (VIEW_W + 140) + VIEW_W + 140) % (VIEW_W + 140) - 70;
    ctx.beginPath();
    ctx.moveTo(x, GROUND_Y - 26);
    ctx.lineTo(x, GROUND_Y);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(0, GROUND_Y - 22);
  ctx.lineTo(VIEW_W, GROUND_Y - 22);
  ctx.stroke();
}

function drawBarn(ctx, scrollX) {
  // Inside the barn: wooden planks, hanging lanterns, hay bales at rest.
  ctx.fillStyle = '#6e4520';
  ctx.fillRect(0, 0, VIEW_W, GROUND_Y);
  ctx.strokeStyle = 'rgba(0,0,0,0.25)';
  ctx.lineWidth = 3;
  for (let y = 40; y < GROUND_Y; y += 56) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(VIEW_W, y);
    ctx.stroke();
  }
  for (let i = 0; i < 3; i++) {
    const lx = 180 + i * 320;
    const sway = Math.sin(1.2 + i) * 4;
    ctx.strokeStyle = '#3d2a16';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(lx, 0);
    ctx.lineTo(lx + sway, 64);
    ctx.stroke();
    ctx.fillStyle = '#ffcf5e';
    ctx.beginPath();
    ctx.arc(lx + sway, 76, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 207, 94, 0.18)';
    ctx.beginPath();
    ctx.arc(lx + sway, 76, 44, 0, Math.PI * 2);
    ctx.fill();
  }
  // Hay bales stacked against the wall.
  ctx.fillStyle = '#d9a83c';
  for (let i = 0; i < 4; i++) {
    const hx = 60 + i * 240 - ((scrollX * 0.3) % 240);
    ctx.beginPath();
    ctx.ellipse(hx, GROUND_Y - 18, 52, 26, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawKitchen(ctx, scrollX) {
  // The farmhouse kitchen: tiled wall, a window with the woods beyond, and
  // a long table with a platter that the turkey is NOT going to end up on.
  ctx.fillStyle = '#e8dcc0';
  ctx.fillRect(0, 0, VIEW_W, GROUND_Y);
  ctx.strokeStyle = 'rgba(120, 90, 60, 0.35)';
  ctx.lineWidth = 2;
  for (let y = 0; y < GROUND_Y; y += 48) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(VIEW_W, y);
    ctx.stroke();
  }
  for (let x = 0; x < VIEW_W; x += 64) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, GROUND_Y);
    ctx.stroke();
  }
  // Window: green woods, the way out.
  ctx.fillStyle = '#5da24a';
  ctx.fillRect(660, 90, 200, 150);
  ctx.fillStyle = '#7fae4e';
  ctx.beginPath();
  ctx.moveTo(690, 240);
  ctx.lineTo(730, 140);
  ctx.lineTo(770, 240);
  ctx.closePath();
  ctx.moveTo(780, 240);
  ctx.lineTo(820, 150);
  ctx.lineTo(860, 240);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#7a4a21';
  ctx.lineWidth = 8;
  ctx.strokeRect(660, 90, 200, 150);
  // Table with the dreaded platter.
  ctx.fillStyle = '#8a5a2b';
  ctx.fillRect(80, 380, 420, 18);
  ctx.fillRect(110, 398, 14, 54);
  ctx.fillRect(450, 398, 14, 54);
  ctx.fillStyle = '#cfd6dd';
  ctx.beginPath();
  ctx.ellipse(290, 378, 70, 14, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#d23b2e';
  ctx.font = 'bold 15px Trebuchet MS, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('NOT TODAY!', 290, 350);
}

export function drawHud(ctx, director, best) {
  const pad = 14;
  // HUD panel.
  ctx.fillStyle = 'rgba(43, 29, 18, 0.78)';
  ctx.beginPath();
  ctx.roundRect(pad, pad, 300, 92, 10);
  ctx.fill();
  ctx.fillStyle = '#f5e6c8';
  ctx.font = 'bold 21px Trebuchet MS, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(`SCORE ${Math.floor(director.score)}`, pad + 14, pad + 28);
  ctx.font = 'bold 16px Trebuchet MS, sans-serif';
  ctx.fillText(`DISTANCE ${Math.floor(director.distance)} m / ${ESCAPE_DISTANCE} m`, pad + 14, pad + 54);
  ctx.fillText(`STAGE ${director.stage.name}`, pad + 14, pad + 78);
  // Lives as hearts, top right.
  for (let i = 0; i < 3; i++) {
    const hx = VIEW_W - 30 - i * 34;
    const hy = 34;
    ctx.fillStyle = i < director.lives ? '#e0483e' : 'rgba(255,255,255,0.25)';
    ctx.beginPath();
    ctx.moveTo(hx, hy + 8);
    ctx.bezierCurveTo(hx - 13, hy - 4, hx - 5, hy - 13, hx, hy - 5);
    ctx.bezierCurveTo(hx + 5, hy - 13, hx + 13, hy - 4, hx, hy + 8);
    ctx.fill();
  }
  // Best distance, under the hearts.
  ctx.fillStyle = '#f5e6c8';
  ctx.font = 'bold 13px Trebuchet MS, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(`BEST ${Math.floor(best)} m`, VIEW_W - pad, 62);
  // Progress bar to the woods, bottom of the screen.
  const barW = VIEW_W - 28;
  const barX = 14;
  const barY = VIEW_H - 22;
  ctx.fillStyle = 'rgba(43, 29, 18, 0.6)';
  ctx.fillRect(barX, barY, barW, 10);
  ctx.fillStyle = '#5da24a';
  ctx.fillRect(barX, barY, barW * Math.min(1, director.distance / ESCAPE_DISTANCE), 10);
  ctx.fillStyle = '#f5e6c8';
  ctx.font = 'bold 11px Trebuchet MS, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('FARM', barX, barY - 6);
  ctx.textAlign = 'right';
  ctx.fillText('THE WOODS', barX + barW, barY - 6);
  // Stage announcement banner.
  if (director.stageAnnounce > 0) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, director.stageAnnounce);
    ctx.fillStyle = 'rgba(43, 29, 18, 0.85)';
    ctx.beginPath();
    ctx.roundRect(VIEW_W / 2 - 170, 120, 340, 52, 12);
    ctx.fill();
    ctx.fillStyle = '#ffd76b';
    ctx.font = 'bold 26px Trebuchet MS, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`— ${director.stage.name} —`, VIEW_W / 2, 154);
    ctx.restore();
  }
}
