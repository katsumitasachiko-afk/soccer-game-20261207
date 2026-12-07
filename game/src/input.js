import { distance } from './config.js';
import { playerAction, selectPlayer, togglePause, restartMatch } from './match.js';
import { hudClick } from './hud.js';

export function bindInput(canvas, state, audio) {
  const down = new Set();
  function mute() { state.muted = !state.muted; audio.setMuted(state.muted); }
  function action(name) {
    if (name === 'mute') mute();
    if (name === 'pause') togglePause(state);
    if (name === 'restart') { down.clear(); restartMatch(state); }
  }
  window.addEventListener('keydown', event => {
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab'].includes(event.code)) event.preventDefault();
    audio.unlock();
    if (event.repeat) return;
    down.add(event.code);
    if (event.code === 'KeyP' || event.code === 'Escape') action('pause');
    if (event.code === 'KeyM') action('mute');
    if (event.code === 'KeyR' && (state.phase === 'fulltime' || state.paused)) action('restart');
    if (event.code === 'KeyX') playerAction(state, 'pass');
    if (event.code === 'Tab') selectPlayer(state);
  });
  window.addEventListener('keyup', event => {
    down.delete(event.code);
    if (event.code === 'Space') { playerAction(state, 'shot', null, Math.max(0.24, state.charge)); state.charge = 0; }
  });
  window.addEventListener('blur', () => { down.clear(); state.charge = 0; if (!state.paused && state.phase !== 'fulltime' && !state.frozen) togglePause(state); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { down.clear(); state.charge = 0; if (!state.paused) togglePause(state); } });
  canvas.addEventListener('pointerdown', event => {
    canvas.focus({ preventScroll: true }); audio.unlock();
    const rect = canvas.getBoundingClientRect();
    const point = { x: (event.clientX - rect.left) * 1280 / rect.width, y: (event.clientY - rect.top) * 720 / rect.height };
    const hud = hudClick(state, point.x, point.y);
    if (hud) { action(hud); return; }
    if (state.paused || state.phase !== 'play' || state.frozen) return;
    const teammate = state.players.filter(p => p.team === 0 && !p.keeper && p.id !== state.ball.owner).find(p => distance(p, { x: point.x, y: point.y + 15 }) < 23);
    if (teammate) selectPlayer(state, teammate.id);
    else playerAction(state, 'pass', point);
  });
  return {
    command: () => ({ dx: Number(down.has('KeyD') || down.has('ArrowRight')) - Number(down.has('KeyA') || down.has('ArrowLeft')), dy: Number(down.has('KeyS') || down.has('ArrowDown')) - Number(down.has('KeyW') || down.has('ArrowUp')), sprint: down.has('ShiftLeft') || down.has('ShiftRight'), charge: down.has('Space') }),
    clear: () => { down.clear(); state.charge = 0; },
  };
}
