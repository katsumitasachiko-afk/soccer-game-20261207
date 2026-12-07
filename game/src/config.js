export function attackDirection(state, team) {
  return (team === 0 ? 1 : -1) * (state.half === 1 ? 1 : -1);
}

export const VIEW = { w: 1280, h: 720 };
export const FIELD = { left: 118, right: 1162, top: 211, bottom: 602, cx: 640, cy: 406.5, goalTop: 345, goalBottom: 469, goalDepth: 43 };
export const STEP = 1 / 120;
export const HALF_SECONDS = 60;
export const TEAMS = [
  { name: 'KILN ROVERS', short: 'KILN', color: '#ffbf46', light: '#ffe4a0', dark: '#63402c', shorts: '#382b3e', keeper: '#f49a8e', mark: 'K' },
  { name: 'MINT CIRCUIT', short: 'MINT', color: '#65e0c7', light: '#c8ffee', dark: '#144d4d', shorts: '#194748', keeper: '#bba0f5', mark: 'M' },
];
export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
export const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
export const unit = (x, y) => { const d = Math.hypot(x, y) || 1; return { x: x / d, y: y / d }; };
export const minute = state => Math.min(90, state.elapsed * 0.75);
export const matchClock = state => {
  const seconds = Math.min(5400, Math.floor(state.elapsed * 45 + 0.0001));
  return `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;
};
