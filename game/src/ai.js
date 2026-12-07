import { FIELD, attackDirection, clamp, distance } from './config.js';
import { nearestOutfielder, runToward } from './players.js';
import { kickBall, tryTackle, givePossession } from './ball.js';

export function playTeamAI(state, team, dt) {
  const b = state.ball, owner = state.players[b.owner], dir = attackDirection(state, team);
  const chaser = nearestOutfielder(state, team), ownBall = owner?.team === team;
  const goalX = dir > 0 ? FIELD.right : FIELD.left;
  for (const p of state.players.filter(p => p.team === team && !p.keeper)) {
    if (team === 0 && p.id === state.selected && !state.autoplay) continue;
    let target, sprint = false;
    if (p.id === b.owner) {
      const opponents = state.players.filter(o => o.team !== team && !o.keeper);
      const pressure = Math.min(...opponents.map(o => distance(o, p)));
      const toGoal = Math.abs(goalX - p.x);
      if (p.held > 0.36 && toGoal < 300 && Math.abs(p.y - FIELD.cy) < 122) {
        kickBall(state, p, 'shot', null, 0.48 + ((state.seed + p.number + state.stats[team].shots) % 4) * 0.13);
      } else if (p.held > 0.9 && (pressure < 74 || p.held > 2.1)) {
        kickBall(state, p, 'pass');
      }
      target = { x: goalX - dir * 65, y: FIELD.cy + Math.sin(state.simTime * 0.9 + p.id) * 58 };
      sprint = pressure < 86 && toGoal > 180;
    } else if (!ownBall && p.id === chaser.id) {
      target = { x: clamp(b.x + b.vx * 0.16, FIELD.left + 22, FIELD.right - 22), y: clamp(b.y + b.vy * 0.16, FIELD.top + 22, FIELD.bottom - 22) };
      sprint = distance(p, b) > 75;
    } else {
      const role = p.id % 6;
      const baseline = role <= 2 ? 0.25 : 0.53;
      const progress = clamp((b.x - FIELD.cx) * dir / 1044, -0.5, 0.5);
      let u = baseline + progress * (ownBall ? 0.66 : 0.38) + (ownBall ? 0.09 : -0.03);
      const v = [0.5, 0.31, 0.75, 0.20, 0.5, 0.82][role];
      target = { x: FIELD.left + (dir > 0 ? u : 1 - u) * 1044, y: FIELD.top + v * 391 + (b.y - FIELD.cy) * 0.16 };
      if (ownBall && role >= 3 && owner && Math.abs(owner.x - p.x) < 120) target.x += dir * 90;
      if (!ownBall && owner && role <= 2) target.y += (owner.y - target.y) * 0.28;
    }
    runToward(state, p, target, sprint, dt, 10);
    tryTackle(state, p);
  }
}

export function playGoalkeeper(state, keeper, dt) {
  const b = state.ball, dir = attackDirection(state, keeper.team);
  const home = dir > 0 ? FIELD.left + 24 : FIELD.right - 24;
  const towardGoal = b.owner < 0 && b.vx * dir < -50;
  const time = towardGoal ? (home - b.x) / b.vx : Infinity;
  const interceptY = b.y + b.vy * Math.max(0, time);
  const danger = time > 0 && time < 0.7 && interceptY > FIELD.goalTop - 25 && interceptY < FIELD.goalBottom + 25;
  const targetY = clamp(danger ? interceptY : FIELD.cy + (b.y - FIELD.cy) * 0.48, FIELD.goalTop + 10, FIELD.goalBottom - 10);
  if (danger && keeper.dive <= 0 && keeper.cooldown <= 0 && time < 0.34) {
    keeper.dive = 0.56; keeper.diveY = Math.sign(interceptY - keeper.y) || 1;
    keeper.cooldown = 0.95;
  }
  const wasY = keeper.y;
  runToward(state, keeper, { x: home, y: targetY }, false, dt, 3);
  if (keeper.dive > 0) {
    keeper.y = clamp(wasY + keeper.diveY * 290 * dt, FIELD.goalTop - 10, FIELD.goalBottom + 10);
    keeper.dive = Math.max(0, keeper.dive - dt);
  }
  if (b.owner === keeper.id) {
    if (keeper.held > 0.65) kickBall(state, keeper, 'pass', state.players.find(p => p.team === keeper.team && p.number === 6));
    return;
  }
  if (b.owner >= 0 || b.lastTeam === keeper.team || b.lock > 0) return;
  const reach = keeper.dive > 0 ? 34 : 23;
  if (distance(keeper, b) < reach && b.z < (keeper.dive > 0 ? 62 : 43)) {
    state.stats[keeper.team].saves++;
    const diving = keeper.dive > 0;
    state.events.push({ type: 'save', team: keeper.team });
    state.notice = { text: `${keeper.name} ${diving ? 'AT FULL STRETCH!' : 'HOLDS IT!'}`, until: state.simTime + 1.7 };
    if (Math.hypot(b.vx, b.vy) > 530 && diving) {
      b.vx = dir * Math.abs(b.vx) * 0.64; b.vy = keeper.diveY * 210;
      b.vz = 95; b.z = Math.max(8, b.z); b.lock = 0.25;
      b.lastTeam = keeper.team; b.lastTouch = keeper.id; b.lastKind = 'save';
    } else givePossession(state, keeper, 'save');
  }
}
