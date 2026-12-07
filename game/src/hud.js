import { TEAMS, matchClock, attackDirection, minute } from './config.js';

export function drawHUD(ctx, state) {
  ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left';
  ctx.fillStyle = '#263b45'; ctx.font = '900 30px Arial'; ctx.fillText('ROOFLIGHT', 58, 45);
  ctx.fillStyle = '#fff1d1'; ctx.font = '900 30px Arial'; ctx.fillText('RALLY', 58, 76);
  ctx.fillStyle = '#403d48'; ctx.font = 'bold 10px Arial'; ctx.fillText('SOCCER ABOVE THE CITY', 60, 94);
  ctx.textAlign = 'right'; ctx.fillStyle = '#2d3a44'; ctx.font = '900 16px Arial'; ctx.fillText('THE ROOF CUP', 1221, 43);
  ctx.font = 'bold 11px Arial'; ctx.fillText('6 A SIDE  /  TWO MINUTES  /  ONE CITY', 1221, 64);
  ctx.fillStyle = '#fff2cc'; ctx.fillText(state.phase === 'fulltime' ? 'FINAL WHISTLE' : 'EVENING FINAL · LIVE', 1221, 85);
  panel(ctx, 361, 64, 558, 103, '#142e38', 13);
  ctx.fillStyle = '#23444b'; ctx.fillRect(370, 74, 6, 61);
  ctx.fillStyle = TEAMS[0].color; ctx.fillRect(375, 74, 4, 61);
  ctx.fillStyle = TEAMS[1].color; ctx.fillRect(901, 74, 4, 61);
  ctx.textAlign = 'center';
  drawCrest(ctx, 410, 104, 0); drawCrest(ctx, 870, 104, 1);
  ctx.fillStyle = TEAMS[0].color; ctx.font = '900 21px Arial'; ctx.fillText('KILN', 484, 104); ctx.font = 'bold 10px Arial'; ctx.fillText('ROVERS', 484, 121);
  ctx.fillStyle = TEAMS[1].color; ctx.font = '900 21px Arial'; ctx.fillText('MINT', 796, 104); ctx.font = 'bold 10px Arial'; ctx.fillText('CIRCUIT', 796, 121);
  ctx.fillStyle = '#fff0ce'; ctx.font = '900 49px Arial'; ctx.fillText(String(state.score[0]), 592, 118); ctx.fillText(String(state.score[1]), 689, 118);
  ctx.fillStyle = '#8bb3af'; ctx.font = 'bold 25px Arial'; ctx.fillText('–', 640, 111);
  panel(ctx, 571, 132, 138, 31, state.elapsed >= 108 ? '#b34f43' : '#e7d9b3', 5);
  ctx.fillStyle = state.elapsed >= 108 ? '#fff1d1' : '#203d43'; ctx.font = '900 23px monospace'; ctx.fillText(matchClock(state), 640, 155);
  ctx.fillStyle = '#a8c4bc'; ctx.font = 'bold 10px Arial'; ctx.fillText(state.phase === 'fulltime' ? 'FT' : `${state.half === 1 ? '1ST' : '2ND'} HALF`, 757, 151);
  ctx.fillText('ROOF FINAL', 495, 151);
  drawBottomBar(ctx, state);
  if (state.phase === 'play') drawLiveNotice(ctx, state);
  if (state.phase === 'goal') drawGoalBanner(ctx, state);
  if (state.phase === 'halftime') drawInterval(ctx, state);
  if (state.phase === 'fulltime') drawResult(ctx, state);
  if (state.paused) drawPause(ctx, state);
}

function panel(ctx, x, y, w, h, color = '#17333e', radius = 10) {
  ctx.fillStyle = color; ctx.beginPath(); ctx.roundRect(x, y, w, h, radius); ctx.fill();
}

function drawCrest(ctx, x, y, team) {
  ctx.fillStyle = TEAMS[team].color; ctx.beginPath(); ctx.moveTo(x - 16, y - 20); ctx.lineTo(x + 16, y - 20); ctx.lineTo(x + 15, y + 7); ctx.lineTo(x, y + 20); ctx.lineTo(x - 15, y + 7); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#203c42'; ctx.font = '900 22px Arial'; ctx.textAlign = 'center'; ctx.fillText(TEAMS[team].mark, x, y + 5);
}

function drawBottomBar(ctx, state) {
  ctx.textAlign = 'left'; ctx.fillStyle = '#e7dbc0'; ctx.font = 'bold 12px Arial';
  const controls = [['WASD / ↑↓←→', 'MOVE'], ['X / CLICK', 'PASS'], ['SPACE', 'HOLD + SHOOT'], ['SHIFT', 'SPRINT'], ['TAB', 'SWITCH'], ['P', 'PAUSE']];
  let x = 57;
  for (const [key, label] of controls) {
    const width = ctx.measureText(key).width + 15;
    panel(ctx, x, 679, width, 23, '#355059', 5); ctx.fillStyle = '#fbe8bd'; ctx.fillText(key, x + 7, 695);
    ctx.fillStyle = '#a9bcb4'; ctx.font = 'bold 10px Arial'; ctx.fillText(label, x + width + 7, 694);
    x += width + ctx.measureText(label).width + 29; ctx.font = 'bold 12px Arial';
  }
  panel(ctx, 1179, 677, 54, 28, '#355059', 6); ctx.textAlign = 'center'; ctx.fillStyle = '#efdcb4'; ctx.font = 'bold 11px Arial'; ctx.fillText(state.muted ? 'M OFF' : 'M ♪', 1206, 695);
}

function drawLiveNotice(ctx, state) {
  const owned = state.players[state.ball.owner];
  const label = state.notice && state.simTime < state.notice.until ? state.notice.text : state.elapsed >= 108 ? 'LAST MINUTES · MAKE THIS MOVE COUNT' : owned?.team === 0 ? `${owned.name} ON THE BALL · KILN ${attackDirection(state, 0) > 0 ? 'ATTACK RIGHT →' : '← ATTACK LEFT'}` : 'CLOSE THE SPACE · WIN IT BACK';
  ctx.font = 'bold 11px Arial'; const w = Math.max(230, ctx.measureText(label).width + 34);
  panel(ctx, 640 - w / 2, 216, w, 25, '#193e3bdc', 5);
  ctx.textAlign = 'center'; ctx.fillStyle = '#f6e9bc'; ctx.fillText(label, 640, 233);
  const selected = state.players[state.selected];
  panel(ctx, 107, 648, 295, 23, '#203c43', 4); ctx.textAlign = 'left'; ctx.font = 'bold 10px Arial'; ctx.fillStyle = '#ffce68'; ctx.fillText(`YOU  ·  ${selected.number} ${selected.name}`, 118, 664);
  ctx.fillStyle = '#506c68'; ctx.fillRect(220, 657, 101, 5); ctx.fillStyle = selected.stamina > 0.25 ? '#ffce68' : '#f4937b'; ctx.fillRect(220, 657, 101 * selected.stamina, 5);
  ctx.fillStyle = '#b1c8ba'; ctx.fillText('STAMINA', 331, 664);
  ctx.textAlign = 'right'; ctx.fillStyle = '#a7c4b9'; ctx.fillText(`BOARDS IN PLAY  ·  NO OFFSIDE  ·  ${Math.max(state.chain[0], state.chain[1]) > 1 ? 'PASS CHAIN ×' + Math.max(state.chain[0], state.chain[1]) : 'KEEP IT MOVING'}`, 1169, 665);
}

function drawGoalBanner(ctx, state) {
  const team = TEAMS[state.goal.team];
  panel(ctx, 369, 254, 542, 130, '#152f3bf2', 12);
  ctx.fillStyle = team.color; ctx.fillRect(383, 268, 6, 99);
  ctx.textAlign = 'center'; ctx.fillStyle = '#fff0ce'; ctx.font = '900 52px Arial'; ctx.fillText('ROOF. RAISED.', 648, 313);
  ctx.fillStyle = team.color; ctx.font = '900 19px Arial'; ctx.fillText(`${state.goal.name} ${state.goal.ownGoal ? '(OG)' : '#' + state.goal.number}  ·  ${state.goal.minute}′  ·  ${team.name}`, 647, 344);
  ctx.fillStyle = '#bdd1c1'; ctx.font = '12px Arial'; ctx.fillText('GOAL!  ·  KICKOFF IN A MOMENT', 648, 366);
}

function drawInterval(ctx) {
  panel(ctx, 414, 300, 452, 147, '#17313cf5', 12);
  ctx.textAlign = 'center'; ctx.fillStyle = '#fff0cc'; ctx.font = '900 35px Arial'; ctx.fillText('HALF-TIME', 640, 347);
  ctx.fillStyle = '#68dfc4'; ctx.font = 'bold 17px Arial'; ctx.fillText('SWITCH ENDS. FIND ANOTHER GEAR.', 640, 380);
  ctx.fillStyle = '#bacec0'; ctx.font = '13px Arial'; ctx.fillText('Stamina restored · second half starts automatically', 640, 412);
}

function drawResult(ctx, state) {
  ctx.fillStyle = '#0b253442'; ctx.fillRect(70, 207, 1140, 400);
  panel(ctx, 363, 244, 554, 338, '#142e39f7', 14);
  ctx.fillStyle = '#eacb8f'; ctx.fillRect(384, 263, 512, 2);
  ctx.textAlign = 'center'; ctx.fillStyle = '#aacabe'; ctx.font = 'bold 12px Arial'; ctx.fillText('THE ROOF CUP  /  FULL-TIME  /  90:00', 640, 290);
  const result = state.score[0] > state.score[1] ? 'KILN OWN THE ROOF' : state.score[0] < state.score[1] ? 'MINT TAKE THE CUP' : 'A CITY SHARED';
  ctx.fillStyle = '#fff0ce'; ctx.font = '900 31px Arial'; ctx.fillText(result, 640, 330);
  ctx.fillStyle = TEAMS[0].color; ctx.font = 'bold 14px Arial'; ctx.fillText('KILN ROVERS', 466, 373);
  ctx.fillStyle = TEAMS[1].color; ctx.fillText('MINT CIRCUIT', 814, 373);
  ctx.fillStyle = '#fff0ce'; ctx.font = '900 54px Arial'; ctx.fillText(`${state.score[0]} – ${state.score[1]}`, 640, 383);
  ctx.fillStyle = '#aec9bd'; ctx.font = '12px Arial';
  const goals = state.timeline.slice(-4).map(e => `${e.name}${e.ownGoal ? ' (OG)' : ''} ${e.minute}′`);
  ctx.fillText(goals.length ? goals.join('   /   ') : 'No goals. Every inch contested.', 640, 413);
  ctx.strokeStyle = '#36565a'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(398, 430); ctx.lineTo(882, 430); ctx.stroke();
  const metrics = [['SHOTS', 'shots'], ['PASSES', 'completed'], ['SAVES', 'saves']];
  for (let i = 0; i < metrics.length; i++) {
    const x = 470 + i * 170, [label, key] = metrics[i];
    ctx.font = 'bold 10px Arial'; ctx.fillStyle = '#a7c4b5'; ctx.fillText(label, x, 452);
    ctx.font = 'bold 19px Arial'; ctx.fillStyle = '#f5e6c0'; ctx.fillText(`${state.stats[0][key]} : ${state.stats[1][key]}`, x, 479);
  }
  panel(ctx, 475, 504, 330, 45, '#ffca61', 7); ctx.fillStyle = '#203942'; ctx.font = '900 15px Arial'; ctx.fillText('PLAY ANOTHER FINAL   [ R ]', 640, 532);
  ctx.fillStyle = '#9ebdb4'; ctx.font = '11px Arial'; ctx.fillText('Same roof. A whole new game.', 640, 569);
}

function drawPause(ctx) {
  panel(ctx, 420, 298, 440, 176, '#142e39f5', 12);
  ctx.textAlign = 'center'; ctx.fillStyle = '#fff0ce'; ctx.font = '900 39px Arial'; ctx.fillText('TAKE A BREATHER', 640, 346);
  ctx.fillStyle = '#b6d0c0'; ctx.font = '14px Arial'; ctx.fillText('The match clock is stopped.', 640, 381);
  panel(ctx, 455, 400, 175, 44, '#ffca61', 6); panel(ctx, 648, 400, 175, 44, '#35555b', 6);
  ctx.font = 'bold 13px Arial'; ctx.fillStyle = '#243d42'; ctx.fillText('RESUME  [ P ]', 543, 427); ctx.fillStyle = '#f2e5c5'; ctx.fillText('RESTART  [ R ]', 736, 427);
}

export function hudClick(state, x, y) {
  if (x >= 1179 && x <= 1233 && y >= 677 && y <= 705) return 'mute';
  if (state.phase === 'fulltime' && x >= 475 && x <= 805 && y >= 504 && y <= 549) return 'restart';
  if (state.paused && y >= 400 && y <= 444) {
    if (x >= 455 && x <= 630) return 'pause';
    if (x >= 648 && x <= 823) return 'restart';
  }
  return null;
}
