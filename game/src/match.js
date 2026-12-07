import { FIELD, HALF_SECONDS, attackDirection, clamp, minute } from './config.js';
import { createPlayers, placeFormation, nearestOutfielder, movePlayer, separatePlayers } from './players.js';
import { givePossession, kickBall, updateBall, tryTackle } from './ball.js';
import { playTeamAI, playGoalkeeper } from './ai.js';

export function startMatch(seed = 1) {
  const state = {
    seed: Number(seed) || 1, phase: 'play', half: 1, elapsed: 0, simTime: 0,
    phaseTime: 0, paused: false, muted: false, frozen: false, autoplay: false,
    score: [0, 0], timeline: [], selected: 4, selectionLock: 0, charge: 0,
    players: createPlayers(), ball: { x: FIELD.cx, y: FIELD.cy, z: 0, vx: 0, vy: 0, vz: 0, owner: -1, lastTouch: -1, lastTeam: 0, lastKind: 'kickoff', lock: 0, flight: 0, trail: [] },
    stats: [0, 1].map(() => ({ shots: 0, passes: 0, completed: 0, saves: 0, tackles: 0, possession: 0 })),
    chain: [0, 0], events: [], notice: { text: 'ROOF RULES · THE BOARDS ARE IN PLAY', until: 4 },
    goal: null, lastAction: null, aim: null,
  };
  kickoff(state, 0);
  return state;
}

export function kickoff(state, team) {
  state.phase = 'play'; state.phaseTime = 0; state.charge = 0;
  const taker = placeFormation(state, team);
  givePossession(state, taker, 'kickoff');
  state.ball.trail = []; state.ball.lock = 0.35;
  state.notice = { text: team === 0 ? 'KILN KICKOFF · FIND THE OPEN SHIRT' : 'MINT KICKOFF · PRESS TO WIN IT', until: state.simTime + 2.8 };
}

export function registerGoal(state, team) {
  if (state.phase !== 'play') return;
  const scorer = state.players[state.ball.lastTouch];
  state.score[team]++;
  const event = { team, name: scorer?.name || 'TEAM', number: scorer?.number || 0, minute: Math.max(1, Math.ceil(minute(state))), ownGoal: scorer?.team !== team };
  state.timeline.push(event);
  state.goal = { ...event, x: state.ball.x, y: state.ball.y, chain: state.chain[team] };
  state.phase = 'goal'; state.phaseTime = 0; state.charge = 0;
  state.ball.owner = -1;
  state.ball.x = state.ball.x > FIELD.cx ? FIELD.right + 25 : FIELD.left - 25;
  state.ball.y = clamp(state.ball.y, FIELD.goalTop + 10, FIELD.goalBottom - 10);
  state.ball.z = 0; state.ball.vx = state.ball.vy = state.ball.vz = 0;
  state.events.push({ type: 'goal', team });
}

export function finishMatch(state) {
  state.elapsed = HALF_SECONDS * 2; state.phase = 'fulltime'; state.phaseTime = 0;
  state.charge = 0; state.paused = false;
  state.events.push({ type: 'fulltime' });
}

export function togglePause(state) {
  if (state.phase === 'fulltime' || state.frozen) return;
  state.paused = !state.paused; state.charge = 0;
  state.events.push({ type: 'ui' });
}

export function selectPlayer(state, id = null) {
  const options = state.players.filter(p => p.team === 0 && !p.keeper);
  if (id === null) id = options[(options.findIndex(p => p.id === state.selected) + 1) % options.length].id;
  if (options.some(p => p.id === id)) { state.selected = id; state.selectionLock = 1.4; }
}

export function playerAction(state, kind, point = null, power = 0.3) {
  if (state.frozen) return false;
  return kickBall(state, state.players[state.selected], kind, point, power);
}

export function stepMatch(state, command = {}, dt = 1 / 120) {
  if (state.paused || state.frozen || state.phase === 'fulltime') return;
  state.simTime += dt;
  if (state.phase !== 'play') {
    state.phaseTime += dt;
    if (state.phase === 'goal' && state.phaseTime >= 2.8) {
      if (state.elapsed >= 120) finishMatch(state);
      else if (state.elapsed >= 60 && state.half === 1) startHalftime(state);
      else kickoff(state, 1 - state.goal.team);
    } else if (state.phase === 'halftime' && state.phaseTime >= 2.5) {
      state.half = 2; for (const p of state.players) p.stamina = Math.min(1, p.stamina + 0.38);
      kickoff(state, 1); state.events.push({ type: 'whistle' });
    }
    return;
  }
  state.elapsed = Math.min(120, state.elapsed + dt);
  if (state.elapsed >= 60 - 0.00001 && state.half === 1) { state.elapsed = 60; startHalftime(state); return; }
  if (state.elapsed >= 120 - 0.00001) { finishMatch(state); return; }
  const owner = state.players[state.ball.owner];
  if (owner) { owner.held += dt; state.stats[owner.team].possession += dt; }
  for (const p of state.players) p.cooldown = Math.max(0, p.cooldown - dt);
  state.selectionLock = Math.max(0, state.selectionLock - dt);
  const nearest = nearestOutfielder(state, 0);
  const selected = state.players[state.selected];
  if (state.selectionLock <= 0 && !command.dx && !command.dy && nearest.id !== selected.id) state.selected = nearest.id;
  if (owner?.team === 0 && !owner.keeper && state.selectionLock <= 0) state.selected = owner.id;
  if (!state.autoplay) {
    const player = state.players[state.selected];
    movePlayer(state, player, command.dx || 0, command.dy || 0, !!command.sprint, dt);
    tryTackle(state, player);
  }
  if (command.charge && owner?.team === 0 && owner.id === state.selected) state.charge = Math.min(1, state.charge + dt * 1.5);
  playTeamAI(state, 0, dt); playTeamAI(state, 1, dt);
  separatePlayers(state);
  for (const keeper of state.players.filter(p => p.keeper)) playGoalkeeper(state, keeper, dt);
  const goal = updateBall(state, dt);
  if (goal !== null) registerGoal(state, goal);
}

function startHalftime(state) {
  state.phase = 'halftime'; state.phaseTime = 0; state.charge = 0;
  state.events.push({ type: 'whistle' });
}

export function restartMatch(state) {
  const next = startMatch(state.seed);
  next.muted = state.muted;
  Object.assign(state, next);
  state.events.push({ type: 'whistle' });
}
