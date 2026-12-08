// Shared constants and tiny helpers for Merapi Derby.
export const CANVAS = { w: 960, h: 640 };
export const HUD_H = 56;
// Playable pitch area inside the canvas (below the scoreboard bar).
export const PITCH = { x: 24, y: 72, w: 912, h: 544 };
export const GOAL = { mouth: 150, depth: 26 };
export const MATCH_SECONDS = 120;
export const TEAMS = {
  home: { name: 'MERAPI FC', short: 'MER', color: '#d8402f', dark: '#8f2418', text: '#ffffff' },
  away: { name: 'KOMODO UTD', short: 'KOM', color: '#0e7a6b', dark: '#07584d', text: '#ffffff' },
};
export function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
export function dist(ax, ay, bx, by) { return Math.hypot(ax - bx, ay - by); }
export function fmtClock(sec) {
  const s = Math.max(0, Math.ceil(sec));
  return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
}
