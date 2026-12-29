// Stone physics: ice drag, the curl a turning stone takes as it slows,
// granite collisions, and the sheet boundaries that retire a stone.
import { SHEET, HOUSE, BACK, STONE_R, FRICTION, SWEPT_FRICTION, CURL, RESTITUTION, clamp } from './config.js';

export function makeStone(team, x, y) {
  return { team, x, y, vx: 0, vy: 0, spin: 0, angle: Math.random() * 6.28, live: true, moving: false, id: Math.random() };
}
export const speedOf = (s) => Math.hypot(s.vx, s.vy);
export const inHouse = (s) => Math.hypot(s.x - HOUSE.x, s.y - HOUSE.y) <= HOUSE.r12;
export const houseDist = (s) => Math.hypot(s.x - HOUSE.x, s.y - HOUSE.y);

// One physics step. `sweeping` is true while the brush works ahead of the
// thrown stone: drag falls away and the line straightens, which is exactly
// what sweeping does on real ice. Returns collision events for sound.
export function stepStones(stones, dt, thrown, sweeping) {
  const events = [];
  for (const s of stones) {
    if (!s.live) continue;
    const sp = speedOf(s);
    if (sp <= 0.01) { s.vx = s.vy = 0; s.moving = false; continue; }
    s.moving = true;
    const swept = sweeping && s === thrown;
    // Curl: a turning stone bends toward its turn, harder as it slows.
    const bend = s.spin * CURL * sp * (swept ? 0.4 : 1);
    s.vx += (-s.vy / sp) * bend * dt;
    s.vy += (s.vx / sp) * bend * dt;
    const drag = (swept ? SWEPT_FRICTION : FRICTION) * dt;
    const next = Math.max(0, sp - drag);
    const k = sp > 0 ? next / sp : 0;
    s.vx *= k; s.vy *= k;
    s.x += s.vx * dt; s.y += s.vy * dt;
    s.angle += s.spin * dt * 1.6;
    if (next === 0) s.moving = false;
  }
  // Equal-mass elastic collisions with a whisper of energy loss.
  for (let i = 0; i < stones.length; i++) for (let j = i + 1; j < stones.length; j++) {
    const a = stones[i], b = stones[j];
    if (!a.live || !b.live) continue;
    let dx = b.x - a.x, dy = b.y - a.y;
    let d = Math.hypot(dx, dy);
    const min = STONE_R * 2;
    if (d === 0) { dx = 1; dy = 0; d = 1; }
    if (d >= min) continue;
    const nx = dx / d, ny = dy / d, push = (min - d) / 2;
    a.x -= nx * push; a.y -= ny * push; b.x += nx * push; b.y += ny * push;
    const rel = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
    if (rel <= 0) continue;
    const impulse = rel * (1 + RESTITUTION) / 2;
    a.vx -= impulse * nx; a.vy -= impulse * ny;
    b.vx += impulse * nx; b.vy += impulse * ny;
    a.spin *= 0.55; b.spin = clamp(b.spin + (Math.random() - 0.5) * 0.2, -1, 1);
    events.push({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, power: rel });
  }
  // A stone wholly past a sideline or the back line leaves play.
  for (const s of stones) {
    if (!s.live) continue;
    if (s.y < SHEET.y0 + 4 || s.y > SHEET.y1 - 4 || s.x > BACK + STONE_R || s.x < SHEET.x0) {
      s.live = false; s.moving = false; s.vx = s.vy = 0;
      events.push({ out: true, stone: s });
    }
  }
  return events;
}

export const anyMoving = (stones) => stones.some((s) => s.live && speedOf(s) > 2);

// Simulate a throw on a cloned sheet; the AI and the aim guide share this,
// so what the dotted line promises is what the ice delivers.
export function simulate(stones, shot, seconds = 14) {
  const sim = stones.map((s) => ({ ...s }));
  const thrown = makeStone(shot.team, shot.x, shot.y);
  thrown.vx = Math.cos(shot.angle) * shot.speed;
  thrown.vy = Math.sin(shot.angle) * shot.speed;
  thrown.spin = shot.spin;
  sim.push(thrown);
  const path = [{ x: thrown.x, y: thrown.y }];
  const dt = 1 / 120;
  for (let t = 0; t < seconds; t += dt) {
    stepStones(sim, dt, thrown, !!shot.swept);
    if ((t * 120 | 0) % 6 === 0) path.push({ x: thrown.x, y: thrown.y });
    if (!anyMoving(sim)) break;
  }
  path.push({ x: thrown.x, y: thrown.y });
  return { stones: sim, thrown, path };
}

// End scoring: only the team with the closest stone scores, one per stone
// nearer the button than the other team's best.
export function scoreEnd(stones) {
  const live = stones.filter((s) => s.live && inHouse(s))
    .map((s) => ({ team: s.team, d: houseDist(s) })).sort((a, b) => a.d - b.d);
  if (!live.length) return { team: -1, points: 0, counting: [] };
  const winner = live[0].team;
  const counting = [];
  for (const s of live) { if (s.team !== winner) break; counting.push(s); }
  return { team: winner, points: counting.length, counting };
}
