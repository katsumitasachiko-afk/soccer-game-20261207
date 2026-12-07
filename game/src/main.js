import { STEP } from './config.js';
import { startMatch, stepMatch, playerAction, restartMatch, togglePause } from './match.js';
import { renderMatch } from './render.js';
import { bindInput } from './input.js';
import { createAudio } from './audio.js';
import { stageScreenshot } from './shots.js';

function bootMatch() {
  const canvas = document.getElementById('match');
  const query = new URLSearchParams(location.search);
  const state = startMatch(Number(query.get('seed') || 1));
  const audio = createAudio();
  const input = bindInput(canvas, state, audio);
  let last = 0, accumulator = 0, announced = '', manualClock = false;
  if (query.has('shot')) stageScreenshot(state, query.get('shot'));
  function draw() {
    renderMatch(canvas, state);
    const text = state.phase === 'fulltime' ? `Full time. Kiln ${state.score[0]}, Mint ${state.score[1]}. Press R to restart.` : state.phase === 'goal' ? `Goal for ${state.goal.team === 0 ? 'Kiln Rovers' : 'Mint Circuit'}. ${state.goal.name}. Score ${state.score[0]} to ${state.score[1]}.` : state.paused ? 'Match paused.' : '';
    if (text !== announced) { document.getElementById('announcer').textContent = text; announced = text; }
  }
  function frame(time) {
    if (last && !manualClock) accumulator += Math.min(0.1, (time - last) / 1000);
    last = time;
    while (accumulator >= STEP) { stepMatch(state, input.command(), STEP); accumulator -= STEP; }
    for (const event of state.events.splice(0)) audio.play(event);
    draw(); requestAnimationFrame(frame);
  }
  // The browser tests use these same public transitions and inspect real state.
  // advance is fixed-step simulation, useful for reproducible match replays.
  window.__roof = {
    state, action: (kind, point, power) => playerAction(state, kind, point, power),
    pause: () => togglePause(state), restart: () => { input.clear(); restartMatch(state); },
    useManualClock(value = true) { manualClock = value; accumulator = 0; },
    advance(seconds, command = input.command()) { for (let i = 0; i < Math.round(seconds / STEP); i++) stepMatch(state, command, STEP); draw(); },
    render: draw,
  };
  draw(); window.__shotReady = !!state.shot;
  canvas.focus({ preventScroll: true }); requestAnimationFrame(frame);
}

bootMatch();
