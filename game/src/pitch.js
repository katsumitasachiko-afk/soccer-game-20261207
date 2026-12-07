import { FIELD, TEAMS, attackDirection } from './config.js';

export function drawRooftop(ctx, state) {
  const sky = ctx.createLinearGradient(0, 0, 0, 240);
  sky.addColorStop(0, '#a86d7f'); sky.addColorStop(0.65, '#e4a18a'); sky.addColorStop(1, '#f7c49b');
  ctx.fillStyle = sky; ctx.fillRect(0, 0, 1280, 720);
  ctx.fillStyle = '#ffdbab'; ctx.beginPath(); ctx.arc(1064, 104, 39, 0, Math.PI * 2); ctx.fill();
  for (let i = 0; i < 25; i++) {
    const x = i * 58 - 28, h = 30 + ((i * 37 + 19) % 83), y = 208 - h;
    ctx.fillStyle = i % 3 === 0 ? '#976977' : '#ad7880'; ctx.fillRect(x, y, 43, h + 30);
    ctx.fillRect(x + 12, y - 7, 21, 8);
    ctx.fillStyle = '#e8ad91';
    for (let row = 0; row < 5; row++) for (let col = 0; col < 3; col++) if ((row + col + i) % 3) ctx.fillRect(x + 6 + col * 11, y + 12 + row * 15, 4, 6);
  }
  ctx.fillStyle = '#293744'; ctx.fillRect(31, 189, 1218, 472);
  ctx.fillStyle = '#152b35'; ctx.fillRect(31, 641, 1218, 79);
  ctx.fillStyle = '#48534f'; ctx.fillRect(31, 189, 1218, 19);
  ctx.fillStyle = '#526159'; ctx.fillRect(31, 610, 1218, 30);
  ctx.fillStyle = '#142b34'; ctx.fillRect(45, 202, 1190, 414);
  drawCrowd(ctx, state, 182, false);
  drawCrowd(ctx, state, 620, true);
  drawFloodlights(ctx);
  ctx.fillStyle = '#263944'; ctx.fillRect(48, 249, 20, 85); ctx.fillRect(1212, 485, 20, 89);
  ctx.strokeStyle = '#74857b'; ctx.lineWidth = 2;
  for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.moveTo(50, 252 + i * 12); ctx.lineTo(65, 252 + i * 12); ctx.stroke(); }
  ctx.fillStyle = '#738579'; ctx.fillRect(47, 477, 19, 39); ctx.fillRect(1215, 275, 15, 35);
  ctx.fillStyle = '#4a6a58';
  for (const x of [54, 1223]) { ctx.beginPath(); ctx.ellipse(x, 569, 16, 23, 0.3, 0, 7); ctx.fill(); ctx.fillStyle = '#ac7c61'; ctx.fillRect(x - 10, 582, 20, 13); ctx.fillStyle = '#4a6a58'; }
}

function drawFloodlights(ctx) {
  for (const x of [91, 1189]) {
    ctx.fillStyle = '#273d46'; ctx.fillRect(x - 4, 127, 8, 83);
    ctx.fillStyle = '#283b43'; ctx.fillRect(x - 31, 114, 62, 22);
    ctx.fillStyle = '#fff2cb';
    for (let i = 0; i < 4; i++) ctx.fillRect(x - 26 + i * 14, 118, 10, 12);
    const glow = ctx.createRadialGradient(x, 127, 6, x, 127, 91);
    glow.addColorStop(0, '#ffe0a82a'); glow.addColorStop(1, '#ffe0a800');
    ctx.fillStyle = glow; ctx.fillRect(x - 92, 80, 184, 120);
  }
  ctx.strokeStyle = '#49504f'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(110, 172); ctx.quadraticCurveTo(640, 205, 1170, 171); ctx.stroke();
  for (let i = 0; i < 26; i++) {
    const x = 130 + i * 41, y = 172 + Math.sin((x - 110) / 1060 * Math.PI) * 15;
    ctx.fillStyle = i % 2 ? '#6ce1c8' : '#ffc663'; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 17, y + 1); ctx.lineTo(x + 9, y + 14); ctx.fill();
  }
}

function drawCrowd(ctx, state, y, front) {
  const celebrating = state.phase === 'goal' || state.phase === 'fulltime';
  for (let i = 0; i < 68; i++) {
    const x = 140 + i * 15, team = i < 34 ? 0 : 1;
    const jump = celebrating ? Math.sin(state.simTime * 9 + i * 1.9) * 3 : Math.sin(state.simTime * 1.2 + i) * 0.6;
    const py = y - jump + ((i * 13) % 3);
    ctx.fillStyle = '#18313a'; ctx.fillRect(x - 5, py + 3, 12, 9);
    ctx.fillStyle = i % 4 === 0 ? '#f3dfb9' : TEAMS[team].color; ctx.fillRect(x - 4, py, 9, 9);
    ctx.fillStyle = ['#edbb94', '#956854', '#c98b65'][i % 3]; ctx.beginPath(); ctx.arc(x, py - 3, 3.4, 0, 7); ctx.fill();
    if (celebrating) {
      ctx.strokeStyle = TEAMS[team].color; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(x - 4, py + 2); ctx.lineTo(x - 8, py - 5); ctx.moveTo(x + 4, py + 2); ctx.lineTo(x + 7, py - 7); ctx.stroke();
    }
  }
  ctx.fillStyle = front ? '#263d43' : '#344b4e'; ctx.fillRect(124, y + 11, 1032, 4);
  if (front) {
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = i % 2 ? '#54c3ac' : '#efb857'; ctx.fillRect(173 + i * 260, y + 8, 173, 18);
      ctx.fillStyle = '#243a3d'; ctx.font = 'bold 11px Arial'; ctx.textAlign = 'center'; ctx.fillText(['MAKE SOME ROOF NOISE', 'THE CITY PLAYS HERE', 'ONE ROOF · TWO TEAMS', 'PASS IT. MEAN IT.'][i], 259 + i * 260, y + 21);
    }
  }
}

export function drawPitch(ctx, state) {
  const f = FIELD, w = f.right - f.left, h = f.bottom - f.top;
  ctx.fillStyle = '#0c3635'; ctx.fillRect(f.left - 7, f.top - 7, w + 14, h + 14);
  for (let i = 0; i < 12; i++) { ctx.fillStyle = i % 2 ? '#277956' : '#2c825b'; ctx.fillRect(f.left + i * w / 12, f.top, w / 12 + 1, h); }
  // Small stable marks give the turf a printed texture without hiding the ball.
  ctx.fillStyle = '#75ac7420';
  for (let i = 0; i < 180; i++) ctx.fillRect(f.left + 8 + (i * 127) % (w - 16), f.top + 7 + (i * 73) % (h - 14), 5, 1);
  const light = ctx.createLinearGradient(0, f.top, 0, f.bottom); light.addColorStop(0, '#ffe6a40c'); light.addColorStop(1, '#001f2d2c');
  ctx.fillStyle = light; ctx.fillRect(f.left, f.top, w, h);
  ctx.strokeStyle = '#d8eac2c9'; ctx.lineWidth = 2.2;
  ctx.strokeRect(f.left + 2, f.top + 2, w - 4, h - 4);
  ctx.beginPath(); ctx.moveTo(f.cx, f.top + 2); ctx.lineTo(f.cx, f.bottom - 2); ctx.stroke();
  ctx.beginPath(); ctx.arc(f.cx, f.cy, 62, 0, 7); ctx.stroke();
  ctx.fillStyle = '#e1edc8'; ctx.beginPath(); ctx.arc(f.cx, f.cy, 3.5, 0, 7); ctx.fill();
  for (const right of [false, true]) {
    const x = right ? f.right - 152 : f.left + 2;
    ctx.strokeRect(x, f.cy - 115, 150, 230);
    ctx.strokeRect(right ? f.right - 62 : f.left + 2, f.goalTop - 22, 60, f.goalBottom - f.goalTop + 44);
    const penalty = right ? f.right - 108 : f.left + 108;
    ctx.beginPath(); ctx.arc(penalty, f.cy, 3, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.arc(penalty, f.cy, 68, right ? Math.PI * 0.69 : -Math.PI * 0.31, right ? Math.PI * 1.31 : Math.PI * 0.31); ctx.stroke();
  }
  // A discreet arrow belongs to the roof's painted wayfinding, not an overlay.
  const dir = attackDirection(state, 0);
  ctx.save(); ctx.translate(f.cx, 563); ctx.scale(dir, 1);
  ctx.strokeStyle = '#c6dca82f'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(-51, 0); ctx.lineTo(51, 0); ctx.lineTo(38, -10); ctx.moveTo(51, 0); ctx.lineTo(38, 10); ctx.stroke(); ctx.restore();
  ctx.fillStyle = '#e8edbb50'; ctx.font = 'bold 10px Arial'; ctx.textAlign = 'center'; ctx.fillText('KILN ATTACK', f.cx, 585);
  for (const [x, y] of [[f.left, f.top], [f.right, f.top], [f.left, f.bottom], [f.right, f.bottom]]) {
    ctx.fillStyle = '#fce5b8'; ctx.fillRect(x - 1, y - 15, 2, 16);
    ctx.fillStyle = '#e9a969'; ctx.beginPath(); ctx.moveTo(x + 1, y - 16); ctx.lineTo(x + 12, y - 12); ctx.lineTo(x + 1, y - 8); ctx.fill();
  }
}

export function drawGoals(ctx, front = false) {
  for (const right of [false, true]) {
    const x = right ? FIELD.right : FIELD.left;
    const back = x + (right ? 1 : -1) * FIELD.goalDepth;
    if (!front) {
      ctx.fillStyle = '#112f37b8'; ctx.fillRect(Math.min(x, back), FIELD.goalTop - 9, FIELD.goalDepth, 145);
      ctx.strokeStyle = '#a8c9ba77'; ctx.lineWidth = 1;
      for (let y = FIELD.goalTop - 6; y < FIELD.goalBottom + 12; y += 11) { ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(back, y - 8); ctx.stroke(); }
      for (let i = 0; i <= 5; i++) { const xx = x + (back - x) * i / 5; ctx.beginPath(); ctx.moveTo(xx, FIELD.goalTop - i * 1.6); ctx.lineTo(xx, FIELD.goalBottom + i * 1.6); ctx.stroke(); }
      ctx.strokeStyle = '#f4e7caaa'; ctx.lineWidth = 3; ctx.strokeRect(Math.min(x, back), FIELD.goalTop - 8, FIELD.goalDepth, 140);
    } else {
      ctx.strokeStyle = '#112d35'; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(x, FIELD.goalTop - 2); ctx.lineTo(x, FIELD.goalBottom + 2); ctx.stroke();
      ctx.strokeStyle = '#fff1d6'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(x, FIELD.goalTop - 2); ctx.lineTo(x, FIELD.goalBottom + 2); ctx.stroke();
      ctx.fillStyle = '#fff5dc'; ctx.beginPath(); ctx.arc(x, FIELD.goalTop, 4, 0, 7); ctx.arc(x, FIELD.goalBottom, 4, 0, 7); ctx.fill();
    }
  }
}
