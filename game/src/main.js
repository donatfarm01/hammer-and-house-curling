// Hammer & House — match flow: four ends, eight stones a side, the hammer
// changing hands, free-guard protection, and Skip Bram calling his shots.
import { W, H, HACK, HOUSE, CENTER_Y, HOG_FAR, TEAMS, DIFFICULTY, ENDS, STONES_PER_END, clamp } from './config.js';
import { makeStone, stepStones, simulate, scoreEnd, anyMoving, speedOf, inHouse } from './physics.js';
import { planShot } from './ai.js';
import { render } from './render.js';
import * as sfx from './audio.js';

const canvas = document.getElementById('rink');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const shotMode = params.get('shot');

const g = {
  phase: 'title', difficulty: 1, end: 1, extraEnd: false, hammer: 0, turn: 1,
  stones: [], thrown: null, stonesLeft: [8, 8], score: [0, 0], endScores: [],
  aimAngle: 0, aimSpeed: 306, spin: 0.8, aimPath: [], dragging: false,
  sweeping: false, sweepKey: false, trail: [], banner: null, timer: 0,
  message: 'Welcome to the sheet, skip.', thrownCount: 0, snapshot: null, aiPlan: null,
};
function banner(title, sub = '', life = 2.2) { g.banner = { title, sub, life }; }
function say(text) { g.message = text; }

function startMatch() {
  g.score = [0, 0]; g.endScores = []; g.end = 1; g.extraEnd = false; g.hammer = 0;
  startEnd();
  banner('END 1', 'You hold the hammer 🔨 — last stone is yours', 2.4);
}
function startEnd() {
  g.stones = []; g.thrown = null; g.trail = [];
  g.stonesLeft = [STONES_PER_END, STONES_PER_END];
  g.thrownCount = 0;
  g.turn = 1 - g.hammer; // hammer throws last, so the other side leads off
  beginTurn();
}
function beginTurn() {
  g.phase = 'aim'; g.sweeping = false; g.snapshot = null;
  if (g.turn === 0) {
    g.aimAngle = Math.atan2(HOUSE.y - HACK.y, HOUSE.x - HACK.x);
    g.aimSpeed = 306; g.spin = 0.8;
    say(`Your stone — ${g.stonesLeft[0]} left. Drag, turn with Q/E, release to throw.`);
    updateAim();
  } else {
    say(`${TEAMS[1].skip} studies the house…`);
    g.timer = 0.9; g.phase = 'ai-think';
  }
}
function updateAim() {
  const sim = simulate(g.stones, { team: 0, x: HACK.x, y: HACK.y, angle: g.aimAngle, speed: g.aimSpeed, spin: g.spin });
  g.aimPath = sim.path;
}
function throwStone(team, angle, speed, spin, call) {
  // Free-guard snapshot: the first four stones of the end are protected.
  g.snapshot = g.thrownCount < 4 ? g.stones.map((s) => ({ ...s })) : null;
  const stone = makeStone(team, HACK.x, HACK.y);
  stone.vx = Math.cos(angle) * speed; stone.vy = Math.sin(angle) * speed; stone.spin = spin;
  g.stones.push(stone); g.thrown = stone;
  g.stonesLeft[team]--; g.thrownCount++;
  g.phase = 'slide'; g.aimPath = [];
  sfx.releaseSound();
  say(call || `${TEAMS[team].name} throw — ${spin > 0 ? 'in-turn' : spin < 0 ? 'out-turn' : 'straight'}…`);
}
function settleStone() {
  const s = g.thrown;
  // Hog-line violation: a stone that stops short without touching anything.
  if (s && s.live && s.x < HOG_FAR && !s.touched) {
    s.live = false; banner('HOGGED!', 'The stone never crossed the far hog line', 1.6); sfx.thud();
  }
  // Free guard zone: removing an opponent guard with the first four stones
  // restores the sheet and the thrown stone comes off.
  if (g.snapshot) {
    const removedGuard = g.snapshot.some((old) => old.team !== s.team && !inHouse(old) &&
      old.x > HOG_FAR - 170 && !g.stones.find((n) => n.id === old.id && n.live));
    if (removedGuard) {
      g.stones = g.snapshot; s.live = false;
      banner('FREE GUARD ZONE', 'Guards are protected for the first four stones — sheet restored', 2.2);
    }
  }
  g.thrown = null; g.sweeping = false; sfx.slideSound(0, false);
  if (g.stonesLeft[0] === 0 && g.stonesLeft[1] === 0) { endOfEnd(); return; }
  g.turn = 1 - g.turn;
  beginTurn();
}
function endOfEnd() {
  const scored = scoreEnd(g.stones);
  const row = [0, 0];
  if (scored.team >= 0) { row[scored.team] = scored.points; g.score[scored.team] += scored.points; }
  g.endScores.push(row);
  sfx.scoreChime(scored.points);
  const label = g.extraEnd ? 'EXTRA END' : `END ${g.end}`;
  if (scored.team === -1) banner(`${label} BLANKED`, 'No score — the hammer stays put', 2.6);
  else banner(`${label}: ${TEAMS[scored.team].name} +${scored.points}`,
    `Score ${g.score[0]}–${g.score[1]} · hammer to ${TEAMS[1 - scored.team].name}`, 2.8);
  if (scored.team >= 0) g.hammer = 1 - scored.team;
  g.phase = 'end-break'; g.timer = 3;
}
function afterEnd() {
  if (!g.extraEnd && g.end < ENDS) { g.end++; startEnd(); banner(`END ${g.end}`, `Hammer: ${TEAMS[g.hammer].name} 🔨`, 2); return; }
  if (g.score[0] === g.score[1] && !g.extraEnd) {
    g.extraEnd = true; g.end = ENDS + 1; startEnd();
    banner('EXTRA END', 'Tied match — one end decides it', 2.6); return;
  }
  g.phase = 'over';
  say(g.score[0] > g.score[1] ? 'Champions! The house is yours.' : 'Bram bows and takes the trophy.');
}

// ---- input: drag to throw, keys for turn, weight and sweeping ----
function toGame(e) {
  const r = canvas.getBoundingClientRect();
  return { x: (e.clientX - r.left) * W / r.width, y: (e.clientY - r.top) * H / r.height };
}
canvas.addEventListener('pointerdown', (e) => {
  const p = toGame(e);
  if (g.phase === 'title') {
    for (let i = 0; i < 3; i++) {
      const x = W / 2 - 270 + i * 190;
      if (Math.abs(p.x - x) < 82 && p.y > 532 && p.y < 580) { g.difficulty = i; return; }
    }
    startMatch(); return;
  }
  if (g.phase === 'over') { startMatch(); return; }
  if (g.phase === 'aim' && g.turn === 0) { g.dragging = true; dragAim(p); }
  if (g.phase === 'slide') g.sweepKey = true;
});
canvas.addEventListener('pointermove', (e) => { if (g.dragging) dragAim(toGame(e)); });
canvas.addEventListener('pointerup', () => {
  g.sweepKey = false;
  if (g.dragging && g.phase === 'aim' && g.turn === 0) {
    g.dragging = false;
    throwStone(0, g.aimAngle, g.aimSpeed, g.spin);
  }
});
function dragAim(p) {
  // Pull back like a sling: direction from pointer to hack, length is weight.
  const dx = HACK.x - p.x, dy = HACK.y - p.y;
  const pull = Math.hypot(dx, dy);
  if (pull < 12) return;
  g.aimAngle = clamp(Math.atan2(dy, dx), -0.34, 0.34);
  g.aimSpeed = clamp(190 + pull * 1.55, 190, 590);
  updateAim();
}
addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  if (k === 'm') { say(sfx.toggleMute() ? 'Sound off.' : 'Sound on.'); return; }
  if (g.phase === 'title') {
    if (k === '1' || k === '2' || k === '3') g.difficulty = Number(k) - 1;
    if (k === 'enter' || k === ' ') startMatch();
    return;
  }
  if (g.phase === 'over' && k === 'enter') { startMatch(); return; }
  if (k === ' ') { g.sweepKey = true; e.preventDefault(); }
  if (g.phase !== 'aim' || g.turn !== 0) return;
  if (k === 'q') g.spin = 0.8;
  if (k === 'e') g.spin = -0.8;
  if (k === 'arrowleft') g.aimAngle -= 0.0035;
  if (k === 'arrowright') g.aimAngle += 0.0035;
  if (k === 'arrowup') g.aimSpeed = clamp(g.aimSpeed + 6, 190, 590);
  if (k === 'arrowdown') g.aimSpeed = clamp(g.aimSpeed - 6, 190, 590);
  if (k === 'enter') { throwStone(0, g.aimAngle, g.aimSpeed, g.spin); return; }
  updateAim();
});
addEventListener('keyup', (e) => { if (e.key === ' ') g.sweepKey = false; });

// ---- screenshot scenes: real game state, posed for the cover shots ----
function poseScene(kind) {
  g.phase = 'aim'; g.end = 4; g.score = [4, 3]; g.endScores = [[2, 0], [0, 2], [2, 1]];
  g.hammer = 0; g.turn = 0; g.stonesLeft = [3, 3];
  const put = (team, x, y, spin = 0) => { const s = makeStone(team, x, y); s.spin = spin; g.stones.push(s); return s; };
  g.stones = [];
  put(1, HOUSE.x - 12, CENTER_Y - 26); put(0, HOUSE.x + 30, CENTER_Y + 44);
  put(0, HOUSE.x - 66, CENTER_Y + 18); put(1, HOUSE.x + 84, CENTER_Y - 58);
  put(1, HOUSE.x - 218, CENTER_Y - 30); put(0, HOUSE.x - 196, CENTER_Y + 74);
  if (kind === 'cover') {
    const s = put(0, 760, CENTER_Y + 96, 0.8); s.vx = 210; s.vy = -38;
    g.thrown = s; g.phase = 'slide'; g.sweeping = true; g.turn = 0;
    for (let i = 0; i < 26; i++) g.trail.push({ x: 760 - i * 17, y: CENTER_Y + 96 + i * 3.4, dx: 0.98, dy: -0.18, life: 1 - i / 30 });
    say('Sweep! The brush stretches it toward the button…');
  } else if (kind === 'play') {
    g.aimAngle = 0.055; g.aimSpeed = 322; g.spin = 0.8; updateAim();
    say('Your stone — draw around the guard. Q/E turn, drag for weight.');
  } else if (kind === 'end') {
    put(0, HOUSE.x + 6, CENTER_Y + 4); put(0, HOUSE.x - 40, CENTER_Y - 66);
    g.score = [6, 3]; g.endScores = [[2, 0], [0, 2], [2, 1], [2, 0]];
    g.phase = 'over'; say('Champions! The house is yours.');
  }
}
if (shotMode) poseScene(shotMode);

// ---- main loop ----
let last = performance.now(), settleTimer = 0;
function frame(now) {
  const dt = Math.min(0.033, (now - last) / 1000); last = now;
  const t = now / 1000;
  if (g.banner) { g.banner.life -= dt * 0.55; if (g.banner.life <= 0) g.banner = null; }
  for (const p of g.trail) p.life -= dt * 0.5;
  g.trail = g.trail.filter((p) => p.life > 0);
  if (g.phase === 'ai-think') {
    g.timer -= dt;
    if (g.timer <= 0) {
      const plan = planShot(g.stones, 1, g.stonesLeft[1], g.hammer === 1, DIFFICULTY[g.difficulty]);
      throwStone(1, plan.angle, plan.speed, plan.spin, `Bram calls: “${plan.kind}!”`);
    }
  }
  if (g.phase === 'slide' && !shotMode) {
    const mine = g.thrown && g.thrown.team === 0;
    g.sweeping = !!(g.thrown && g.thrown.live && speedOf(g.thrown) > 24 && (mine ? g.sweepKey : speedOf(g.thrown) < 190));
    if (g.sweeping && Math.random() < 0.5) sfx.sweepSound();
    const sub = 4;
    for (let i = 0; i < sub; i++) {
      const events = stepStones(g.stones, dt / sub, g.thrown, g.sweeping);
      for (const ev of events) {
        if (ev.power) { sfx.clack(ev.power); if (g.thrown) g.thrown.touched = true; }
        if (ev.out && ev.stone === g.thrown) say('Through the house and out the back!');
      }
    }
    if (g.thrown && g.thrown.live) {
      const sp = speedOf(g.thrown);
      sfx.slideSound(sp, g.sweeping);
      if (g.sweeping && sp > 20) {
        const dx = g.thrown.vx / sp, dy = g.thrown.vy / sp;
        g.trail.push({ x: g.thrown.x + dx * 30, y: g.thrown.y + dy * 30, dx, dy, life: 1 });
        if (g.trail.length > 90) g.trail.shift();
      }
    }
    if (!anyMoving(g.stones)) { settleTimer += dt; if (settleTimer > 0.55) { settleTimer = 0; settleStone(); } }
    else settleTimer = 0;
  }
  if (g.phase === 'end-break') { g.timer -= dt; if (g.timer <= 0) afterEnd(); }
  render(ctx, g, t);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
