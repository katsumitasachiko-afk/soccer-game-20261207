import { STEP, FIELD, attackDirection, distance, unit } from './config.js';
import { stepMatch, playerAction } from './match.js';

export function stageScreenshot(state, name) {
  const valid = ['kickoff', 'goal', 'late', 'fulltime'];
  if (!valid.includes(name)) throw new Error('Unknown screenshot state: ' + name);
  let ticks = 0, found = false;
  // A deterministic keyboard-style match replay. Scores, saves, positions and
  // the clock come only from the same actions and physics used by live play.
  while (ticks++ < 22000) {
    replayTick(state);
    if (name === 'kickoff' && state.elapsed >= 13.5 && state.phase === 'play') { found = true; break; }
    if (name === 'goal' && state.phase === 'goal' && state.goal.team === 0 && state.phaseTime >= 0.48) { found = true; break; }
    if (name === 'late' && state.elapsed >= 108 && state.phase === 'play' && state.events.at(-1)?.type === 'save') { found = true; break; }
    if (name === 'fulltime' && state.phase === 'fulltime') { found = true; break; }
    if (state.phase === 'fulltime') break;
  }
  if (!found) throw new Error('The match replay did not reach screenshot ' + name);
  state.frozen = true;
  state.shot = name;
  state.events.length = 0;
  return state;
}

export function replayTick(state) {
  const p = state.players[state.selected], b = state.ball;
  const owner = state.players[b.owner], dir = attackDirection(state, 0);
  let target = { x: b.x + b.vx * 0.1, y: b.y + b.vy * 0.1 }, sprint = true;
  if (owner?.id === p.id) {
    const goalX = dir > 0 ? FIELD.right : FIELD.left;
    target = { x: goalX, y: FIELD.cy - 34 };
    if (Math.abs(goalX - p.x) < 450 && p.held > 0.12) playerAction(state, 'shot', null, 0.95);
  }
  const u = unit(target.x - p.x, target.y - p.y);
  stepMatch(state, { dx: u.x, dy: u.y, sprint }, STEP);
}
