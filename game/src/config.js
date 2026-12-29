// Sheet geometry and tuning for Hammer & House. All units are canvas pixels
// and seconds; the sheet is drawn from above, hack on the left, house right.
export const W = 1280, H = 720;
export const SHEET = { x0: 64, x1: 1216, y0: 148, y1: 572 };
export const CENTER_Y = (SHEET.y0 + SHEET.y1) / 2;
export const HACK = { x: 178, y: CENTER_Y };
export const HOUSE = { x: 1006, y: CENTER_Y, r12: 152, r8: 104, r4: 56, button: 22 };
export const HOG_NEAR = 348, HOG_FAR = 846, TEE = HOUSE.x, BACK = 1168;
export const STONE_R = 17;
export const FRICTION = 54;          // px/s^2 of ice drag on a sliding stone
export const SWEPT_FRICTION = 19;    // drag while the brush is working ahead of it
export const CURL = 0.02;           // sideways bend per unit of spin and speed
export const RESTITUTION = 0.93;     // granite on granite is lively, not bouncy
export const ENDS = 4, STONES_PER_END = 8;
export const TEAMS = [
  { name: 'YOU', skip: 'Skip Aurora', stone: '#c62f3b', dark: '#7e1620', light: '#f0838c' },
  { name: 'RIVALS', skip: 'Skip Bram', stone: '#e8a812', dark: '#8a5d04', light: '#ffd968' },
];
export const DIFFICULTY = [
  { name: 'CLUB', aimError: 0.011, weightError: 0.045 },
  { name: 'PRO', aimError: 0.006, weightError: 0.026 },
  { name: 'OLYMPIC', aimError: 0.003, weightError: 0.014 },
];
// Weight names a skip would call, by release speed.
export function weightName(speed) {
  if (speed < 262) return 'GUARD weight';
  if (speed < 322) return 'DRAW weight';
  if (speed < 372) return 'TEE weight';
  if (speed < 452) return 'HIT weight';
  return 'PEEL weight';
}
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
