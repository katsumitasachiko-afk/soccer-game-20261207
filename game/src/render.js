import { drawRooftop, drawPitch, drawGoals } from './pitch.js';
import { drawPlayers, drawBall, drawAim, drawConfetti } from './figures.js';
import { drawHUD } from './hud.js';

export function renderMatch(canvas, state) {
  const ctx = canvas.getContext('2d', { alpha: false });
  ctx.resetTransform(); ctx.clearRect(0, 0, 1280, 720);
  drawRooftop(ctx, state); drawPitch(ctx, state); drawGoals(ctx);
  drawAim(ctx, state); drawPlayers(ctx, state); drawBall(ctx, state);
  drawGoals(ctx, true); drawConfetti(ctx, state); drawHUD(ctx, state);
}
