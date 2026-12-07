import { FIELD, TEAMS, attackDirection } from './config.js';

export function drawPlayers(ctx, state) {
  for (const p of [...state.players].sort((a, b) => a.y - b.y || a.id - b.id)) drawPlayer(ctx, state, p);
}

function drawPlayer(ctx, state, p) {
  const team = TEAMS[p.team], selected = p.id === state.selected;
  const celebrating = state.phase === 'goal' && p.team === state.goal.team;
  const bounce = celebrating ? Math.sin(state.simTime * 8 + p.id) * 3 - 2 : 0;
  ctx.save(); ctx.translate(p.x, p.y);
  ctx.fillStyle = '#0b2e3570'; ctx.beginPath(); ctx.ellipse(6, 8, p.keeper && p.dive > 0 ? 27 : 17, 6, -0.15, 0, 7); ctx.fill();
  if (selected) {
    ctx.strokeStyle = '#fff2c7'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.ellipse(0, 5, 22, 11, 0, 0, 7); ctx.stroke();
    ctx.strokeStyle = team.color; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(0, 5, 25, 14, 0, 0.35, 2.1); ctx.stroke();
    const dir = attackDirection(state, 0);
    ctx.fillStyle = '#ffce66'; ctx.beginPath(); ctx.moveTo(dir * 27, 1); ctx.lineTo(dir * 34, 5); ctx.lineTo(dir * 27, 9); ctx.fill();
  }
  ctx.translate(0, bounce);
  if (p.keeper && p.dive > 0) ctx.rotate(p.diveY * 0.85);
  const moving = Math.hypot(p.vx, p.vy) > 10;
  const leg = moving ? Math.sin(p.stride) * 5 : 0;
  ctx.strokeStyle = '#19343b'; ctx.lineWidth = 6; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-5, -3); ctx.lineTo(-6 + leg, 7); ctx.moveTo(5, -3); ctx.lineTo(6 - leg, 7); ctx.stroke();
  ctx.strokeStyle = '#fff0cc'; ctx.lineWidth = 3.5;
  ctx.beginPath(); ctx.moveTo(-6 + leg, 3); ctx.lineTo(-6 + leg, 7); ctx.moveTo(6 - leg, 3); ctx.lineTo(6 - leg, 7); ctx.stroke();
  ctx.fillStyle = '#142c34'; ctx.fillRect(-10 + leg, 6, 9, 4); ctx.fillRect(2 - leg, 6, 9, 4);
  ctx.fillStyle = team.shorts; ctx.fillRect(-10, -8, 20, 9);
  const shirt = p.keeper ? team.keeper : team.color;
  ctx.strokeStyle = '#17383b'; ctx.lineWidth = 2.5; ctx.fillStyle = shirt;
  ctx.beginPath(); ctx.moveTo(-7, -28); ctx.lineTo(-15, -23); ctx.lineTo(-13, -13); ctx.lineTo(-9, -15); ctx.lineTo(-10, -5); ctx.quadraticCurveTo(0, -2, 10, -5); ctx.lineTo(9, -15); ctx.lineTo(13, -13); ctx.lineTo(15, -23); ctx.lineTo(7, -28); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = p.keeper ? '#e6d5e7' : team.light; ctx.fillRect(-8, -24, 3, 16);
  ctx.strokeStyle = ['#eeb58c', '#a77356', '#d79b73'][p.id % 3]; ctx.lineWidth = 4.5;
  ctx.beginPath(); ctx.moveTo(-14, -20); ctx.lineTo(-17, celebrating ? -32 : -10 + leg * 0.35); ctx.moveTo(14, -20); ctx.lineTo(17, celebrating ? -33 : -10 - leg * 0.35); ctx.stroke();
  if (p.keeper) { ctx.fillStyle = '#fff1ce'; for (const sign of [-1, 1]) { ctx.beginPath(); ctx.arc(sign * 17, -10, 4, 0, 7); ctx.fill(); } }
  ctx.fillStyle = '#1b3438'; ctx.font = '900 13px Arial'; ctx.textAlign = 'center'; ctx.fillText(String(p.number), 1, -10);
  ctx.fillStyle = ['#efb993', '#9b6d50', '#d39a73'][p.id % 3]; ctx.beginPath(); ctx.arc(0, -32, 8, 0, 7); ctx.fill();
  ctx.fillStyle = ['#302b36', '#3d2d30', '#694538', '#c8aa7b'][p.id % 4]; ctx.beginPath(); ctx.arc(0, -34, 8, Math.PI, Math.PI * 2); ctx.lineTo(7, -31); ctx.lineTo(4, -34); ctx.lineTo(-6, -32); ctx.closePath(); ctx.fill();
  if (p.id === state.goal?.number && celebrating) { ctx.fillStyle = '#fff2ca'; ctx.fillRect(-2, -46, 4, 4); }
  ctx.restore();
  if (selected) {
    ctx.fillStyle = '#102b36'; ctx.beginPath(); ctx.roundRect(p.x - 38, p.y + 20, 76, 20, 6); ctx.fill();
    ctx.fillStyle = '#ffdc83'; ctx.font = 'bold 11px Arial'; ctx.textAlign = 'center'; ctx.fillText(`${p.number}  ${p.name}`, p.x, p.y + 34);
    ctx.fillStyle = '#17383c'; ctx.fillRect(p.x - 24, p.y + 15, 48, 3);
    ctx.fillStyle = p.stamina > 0.24 ? '#ffd46e' : '#f5947e'; ctx.fillRect(p.x - 24, p.y + 15, 48 * p.stamina, 3);
  }
}

export function drawBall(ctx, state) {
  const b = state.ball;
  if (b.trail.length > 1) {
    for (let i = b.trail.length - 1; i >= 1; i--) {
      const p = b.trail[i], q = b.trail[i - 1];
      ctx.strokeStyle = `rgba(255,238,180,${0.25 * (1 - i / b.trail.length)})`; ctx.lineWidth = 3 + 4 * (1 - i / b.trail.length); ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(p.x, p.y - p.z * 0.55); ctx.lineTo(q.x, q.y - q.z * 0.55); ctx.stroke();
    }
  }
  ctx.fillStyle = '#0e2e367a'; ctx.beginPath(); ctx.ellipse(b.x + 4 + b.z * 0.12, b.y + 5, 9 + b.z * 0.025, 4, -0.1, 0, 7); ctx.fill();
  const y = b.y - b.z * 0.55;
  ctx.fillStyle = '#fff7da'; ctx.strokeStyle = '#173940'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(b.x, y, 8.5, 0, 7); ctx.fill(); ctx.stroke();
  ctx.save(); ctx.translate(b.x, y); ctx.rotate((b.x + b.y) * 0.035);
  ctx.fillStyle = '#263e47'; ctx.beginPath();
  for (let i = 0; i < 5; i++) { const a = i * Math.PI * 0.4 - Math.PI / 2; ctx.lineTo(Math.cos(a) * 3.8, Math.sin(a) * 3.8); } ctx.fill();
  ctx.strokeStyle = '#52635f'; ctx.lineWidth = 1;
  for (let i = 0; i < 5; i++) { const a = i * Math.PI * 0.4 - Math.PI / 2; ctx.beginPath(); ctx.moveTo(Math.cos(a) * 3.8, Math.sin(a) * 3.8); ctx.lineTo(Math.cos(a) * 7.5, Math.sin(a) * 7.5); ctx.stroke(); }
  ctx.restore();
}

export function drawAim(ctx, state) {
  if (state.phase !== 'play' || state.ball.owner !== state.selected || state.paused) return;
  const p = state.players[state.selected], dir = attackDirection(state, 0);
  const x = p.x + dir * (68 + state.charge * 30);
  ctx.save(); ctx.strokeStyle = '#fff0b77a'; ctx.lineWidth = 2; ctx.setLineDash([5, 6]);
  ctx.beginPath(); ctx.moveTo(p.x + dir * 27, p.y); ctx.lineTo(x, p.y); ctx.stroke(); ctx.setLineDash([]);
  ctx.beginPath(); ctx.moveTo(x - dir * 8, p.y - 5); ctx.lineTo(x, p.y); ctx.lineTo(x - dir * 8, p.y + 5); ctx.stroke();
  if (state.charge > 0) { ctx.strokeStyle = '#ffd56c'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(p.x, p.y + 1, 27, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * state.charge); ctx.stroke(); }
  ctx.restore();
}

export function drawConfetti(ctx, state) {
  if (state.phase !== 'goal') return;
  for (let i = 0; i < 70; i++) {
    const x = 215 + (i * 71.7 + state.phaseTime * (i % 2 ? 18 : -18)) % 860;
    const y = 210 + ((i * 97 + state.phaseTime * (40 + i % 17)) % 370);
    ctx.save(); ctx.translate(x, y); ctx.rotate(i + state.phaseTime * 2);
    ctx.fillStyle = [TEAMS[state.goal.team].color, '#fff1c9', '#ef967e'][i % 3]; ctx.fillRect(-3, -2, 6, 4); ctx.restore();
  }
}
