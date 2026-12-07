import { FIELD, attackDirection, clamp, distance, unit } from './config.js';

export function createPlayers() {
  const numbers = [1, 4, 6, 8, 9, 11];
  const names = [['PIP', 'SOL', 'NELL', 'BEA', 'RUE', 'IVO'], ['KIT', 'ARI', 'LOU', 'REMY', 'ASH', 'FINN']];
  return names.flatMap((team, t) => team.map((name, i) => ({
    id: t * 6 + i, team: t, name, number: numbers[i], keeper: i === 0,
    x: 0, y: 0, vx: 0, vy: 0, facing: t === 0 ? 0 : Math.PI,
    stamina: 1, cooldown: 0, held: 0, dive: 0, diveY: 0, stride: 0,
  })));
}

export function placeFormation(state, kickoffTeam = 0) {
  const shape = [[0.045, 0.5], [0.23, 0.35], [0.28, 0.73], [0.43, 0.25], [0.475, 0.52], [0.43, 0.79]];
  for (const p of state.players) {
    const dir = attackDirection(state, p.team), [u, v] = shape[p.id % 6];
    p.x = FIELD.left + (dir > 0 ? u : 1 - u) * (FIELD.right - FIELD.left);
    p.y = FIELD.top + v * (FIELD.bottom - FIELD.top);
    p.vx = p.vy = p.held = p.dive = p.cooldown = 0;
    p.facing = dir > 0 ? 0 : Math.PI;
  }
  const taker = state.players.find(p => p.team === kickoffTeam && p.number === 9);
  taker.x = FIELD.cx - attackDirection(state, kickoffTeam) * 17; taker.y = FIELD.cy;
  state.selected = kickoffTeam === 0 ? taker.id : nearestOutfielder(state, 0).id;
  return taker;
}

export function nearestOutfielder(state, team, point = state.ball) {
  const owner = state.players[state.ball.owner];
  if (owner?.team === team && !owner.keeper && point === state.ball) return owner;
  return state.players.filter(p => p.team === team && !p.keeper).sort((a, b) => distance(a, point) - distance(b, point) || a.id - b.id)[0];
}

export function movePlayer(state, p, dx, dy, sprint, dt) {
  const moving = Math.hypot(dx, dy) > 0.01;
  const direction = unit(dx, dy);
  const running = moving && sprint && p.stamina > 0.08;
  p.stamina = clamp(p.stamina + dt * (running ? -0.27 : moving ? 0.075 : 0.17), 0, 1);
  const speed = (p.keeper ? 122 : p.team === 0 ? 148 : 140) * (running ? 1.43 : 1) * (state.ball.owner === p.id ? 0.92 : 1);
  const ease = Math.min(1, dt * 18);
  p.vx += ((moving ? direction.x * speed : 0) - p.vx) * ease;
  p.vy += ((moving ? direction.y * speed : 0) - p.vy) * ease;
  p.x = clamp(p.x + p.vx * dt, FIELD.left + 12, FIELD.right - 12);
  p.y = clamp(p.y + p.vy * dt, FIELD.top + 12, FIELD.bottom - 12);
  if (moving) p.facing = Math.atan2(direction.y, direction.x);
  p.stride += Math.hypot(p.vx, p.vy) * dt * 0.085;
}

export function runToward(state, player, target, sprint, dt, stop = 8) {
  const d = distance(player, target);
  movePlayer(state, player, d > stop ? target.x - player.x : 0, d > stop ? target.y - player.y : 0, sprint, dt);
}

export function separatePlayers(state) {
  for (let a = 0; a < state.players.length; a++) for (let b = a + 1; b < state.players.length; b++) {
    const p = state.players[a], q = state.players[b], d = distance(p, q);
    if (d > 0.01 && d < 22) {
      const push = (22 - d) * 0.46, u = unit(p.x - q.x, p.y - q.y);
      p.x = clamp(p.x + u.x * push, FIELD.left + 12, FIELD.right - 12);
      p.y = clamp(p.y + u.y * push, FIELD.top + 12, FIELD.bottom - 12);
      q.x = clamp(q.x - u.x * push, FIELD.left + 12, FIELD.right - 12);
      q.y = clamp(q.y - u.y * push, FIELD.top + 12, FIELD.bottom - 12);
    }
  }
}
