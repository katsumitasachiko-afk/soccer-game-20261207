import { FIELD, attackDirection, clamp, distance, unit } from './config.js';

export function givePossession(state, player, kind = 'control') {
  const ball = state.ball;
  if (ball.owner !== player.id && ball.lastTeam === player.team && ball.lastKind === 'pass' && kind !== 'kickoff') {
    state.stats[player.team].completed++;
    state.chain[player.team]++;
  } else if (ball.lastTeam !== player.team) { state.chain[0] = state.chain[1] = 0; }
  ball.owner = player.id; ball.vx = ball.vy = ball.vz = ball.z = 0;
  ball.lastTouch = player.id; ball.lastTeam = player.team; ball.lastKind = kind;
  ball.x = player.x + Math.cos(player.facing) * 18; ball.y = player.y + Math.sin(player.facing) * 18;
  player.held = 0;
  if (player.team === 0 && !player.keeper) { state.selected = player.id; state.selectionLock = 0; }
}

export function bestPassTarget(state, p) {
  const dir = attackDirection(state, p.team);
  const options = state.players.filter(q => q.team === p.team && !q.keeper && q.id !== p.id);
  return options.sort((a, b) => passValue(state, p, b, dir) - passValue(state, p, a, dir) || a.id - b.id)[0];
}

function passValue(state, p, q, dir) {
  const pressure = Math.min(...state.players.filter(o => o.team !== p.team).map(o => distance(o, q)));
  return (q.x - p.x) * dir * 0.28 + Math.min(100, pressure) * 1.3 - distance(p, q) * 0.18;
}

export function kickBall(state, player, kind = 'shot', point = null, power = 0.4) {
  const b = state.ball;
  if (state.phase !== 'play' || state.paused || player.cooldown > 0 || (b.owner !== player.id && distance(player, b) > 29)) return false;
  const dir = attackDirection(state, player.team);
  if (kind === 'pass' && !point) point = bestPassTarget(state, player);
  if (kind === 'shot' && !point) {
    // A moving player picks a corner; a stationary player shoots toward the center.
    const corner = clamp((player.y - FIELD.cy) * 0.28 + Math.sin(player.facing) * 38, -47, 47);
    point = { x: dir > 0 ? FIELD.right + 30 : FIELD.left - 30, y: FIELD.cy + corner };
  }
  const target = point || { x: player.x + dir * 200, y: player.y };
  const u = unit(target.x - player.x, target.y - player.y);
  const speed = kind === 'shot' ? 440 + clamp(power, 0, 1) * 300 : clamp(distance(player, target) * 1.15, 250, 470);
  b.owner = -1; b.lastTouch = player.id; b.lastTeam = player.team; b.lastKind = kind;
  b.x = player.x + u.x * 22; b.y = player.y + u.y * 22; b.z = 2;
  b.vx = u.x * speed; b.vy = u.y * speed;
  b.vz = kind === 'shot' ? 95 + power * 90 : 24;
  b.lock = 0.16; b.flight = 0; b.trail = [];
  player.cooldown = 0.36; player.facing = Math.atan2(u.y, u.x); player.held = 0;
  state.stats[player.team][kind === 'shot' ? 'shots' : 'passes']++;
  state.events.push({ type: 'kick', team: player.team, kind });
  state.lastAction = { type: kind, player: player.id, at: state.simTime };
  if (kind === 'pass' && target.id !== undefined && player.team === 0) { state.selected = target.id; state.selectionLock = 0.65; }
  return true;
}

export function updateBall(state, dt) {
  const b = state.ball;
  b.lock = Math.max(0, b.lock - dt);
  if (b.owner >= 0) {
    const p = state.players[b.owner];
    b.x = p.x + Math.cos(p.facing) * 18; b.y = p.y + Math.sin(p.facing) * 18;
    b.z = Math.abs(Math.sin(p.stride)) * 1.6; b.trail = [];
    return null;
  }
  const previousX = b.x;
  b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt;
  b.vz -= 380 * dt; b.flight += dt;
  if (b.z < 0) { b.z = 0; b.vz = Math.abs(b.vz) > 24 ? -b.vz * 0.28 : 0; }
  const friction = Math.exp(-(b.z > 1 ? 0.20 : 0.70) * dt);
  b.vx *= friction; b.vy *= friction;
  if (b.y < FIELD.top + 5 || b.y > FIELD.bottom - 5) { b.y = clamp(b.y, FIELD.top + 5, FIELD.bottom - 5); b.vy *= -0.83; }
  const inGoal = b.y > FIELD.goalTop + 5 && b.y < FIELD.goalBottom - 5 && b.z < 70;
  if (inGoal && ((previousX <= FIELD.right && b.x > FIELD.right) || (previousX >= FIELD.left && b.x < FIELD.left))) {
    const rightGoal = b.x > FIELD.cx;
    return state.players.find(p => !p.keeper && attackDirection(state, p.team) === (rightGoal ? 1 : -1)).team;
  }
  if (b.x < FIELD.left + 5 || b.x > FIELD.right - 5) { b.x = clamp(b.x, FIELD.left + 5, FIELD.right - 5); b.vx *= -0.76; }
  if (Math.hypot(b.vx, b.vy) > 80) {
    b.trail.unshift({ x: b.x, y: b.y, z: b.z }); if (b.trail.length > 15) b.trail.pop();
  } else b.trail = [];
  if (b.lock <= 0 && b.z < 19) {
    const candidates = state.players.filter(p => !p.keeper && p.cooldown <= 0 && distance(p, b) < 22).sort((a, c) => distance(a, b) - distance(c, b));
    if (candidates.length) givePossession(state, candidates[0]);
  }
  return null;
}

export function tryTackle(state, player) {
  const owner = state.players[state.ball.owner];
  if (!owner || owner.team === player.team || owner.keeper || player.cooldown > 0 || owner.held < 0.5) return false;
  if (distance(player, owner) > 27) return false;
  const facing = unit(Math.cos(owner.facing), Math.sin(owner.facing));
  const toward = unit(player.x - owner.x, player.y - owner.y);
  if (facing.x * toward.x + facing.y * toward.y < -0.6 && owner.stamina > 0.18) return false;
  givePossession(state, player, 'tackle'); owner.cooldown = 0.55;
  state.stats[player.team].tackles++; state.events.push({ type: 'tackle' });
  state.notice = { text: player.team === 0 ? 'WON IT BACK' : 'MINT INTERCEPT', until: state.simTime + 1.2 };
  return true;
}
