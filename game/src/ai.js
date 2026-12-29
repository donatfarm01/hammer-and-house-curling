// Skip Bram thinks like a skip: he names the shot the end asks for — draw,
// guard, freeze, takeout, peel — then searches angle, weight and turn on a
// cloned sheet and throws the best line he finds, with human error on top.
import { HACK, HOUSE, CENTER_Y, HOG_FAR } from './config.js';
import { simulate, scoreEnd, houseDist, inHouse } from './physics.js';

const gauss = () => (Math.random() + Math.random() + Math.random() - 1.5) / 1.5;

// How good a resting sheet is for `team`: points counting now, shot stone
// pressure, guards alive, and a penalty for leaving the other side a steal.
export function evaluate(stones, team) {
  const scored = scoreEnd(stones);
  let value = 0;
  if (scored.team === team) value += scored.points * 100;
  if (scored.team === 1 - team) value -= scored.points * 100;
  for (const s of stones) {
    if (!s.live) continue;
    const d = houseDist(s), mine = s.team === team;
    if (inHouse(s)) value += (mine ? 1 : -1) * Math.max(0, 60 - d * 0.35);
    else if (s.x > HOG_FAR - 170 && s.x < HOUSE.x - 120 && Math.abs(s.y - CENTER_Y) < 120)
      value += mine ? 14 : -14; // a guard in front of the house
  }
  return value;
}

function candidateShots(stones, team, stonesLeft, hammer) {
  const shots = [];
  const mine = stones.filter((s) => s.live && s.team === team);
  const theirs = stones.filter((s) => s.live && s.team !== team);
  const inPlay = theirs.filter(inHouse).sort((a, b) => houseDist(a) - houseDist(b));
  const scored = scoreEnd(stones);
  const add = (kind, tx, ty, speed, spread = 0.012) => {
    for (const da of [-spread, 0, spread]) for (const ds of [0.94, 1, 1.06]) for (const spin of [-0.8, 0.8])
      shots.push({ kind, angle: Math.atan2(ty - HACK.y, tx - HACK.x) + da, speed: speed * ds, spin, team, x: HACK.x, y: HACK.y });
  };
  // Draws: button, and the two wings of the four-foot.
  add('draw to the button', HOUSE.x, HOUSE.y, 306);
  add('draw to the wing', HOUSE.x - 34, HOUSE.y - 62, 300);
  add('draw to the wing', HOUSE.x - 34, HOUSE.y + 62, 300);
  add('draw behind cover', HOUSE.x + 52, HOUSE.y - 40, 322);
  add('draw behind cover', HOUSE.x + 52, HOUSE.y + 40, 322);
  // Guards when we hold shot stone or own the hammer late.
  if (scored.team === team || (hammer && stonesLeft <= 3)) {
    add('centre guard', HOUSE.x - 215, CENTER_Y, 252);
    add('corner guard', HOUSE.x - 205, CENTER_Y - 86, 258);
    add('corner guard', HOUSE.x - 205, CENTER_Y + 86, 258);
  }
  // Takeouts and peels on their counting stones; freeze on their best.
  for (const target of inPlay.slice(0, 3)) {
    add('takeout', target.x, target.y, 452, 0.008);
    add('peel', target.x, target.y, 540, 0.006);
    add('freeze', target.x - 38, target.y, 316);
    add('hit and roll', target.x, target.y + 14, 408, 0.01);
  }
  // Clear a guard that is protecting their shot stone.
  const guard = theirs.find((s) => !inHouse(s) && s.x > HOG_FAR - 160 && Math.abs(s.y - CENTER_Y) < 90);
  if (guard && scored.team === 1 - team) add('guard takeout', guard.x, guard.y, 470, 0.008);
  if (!mine.length && !theirs.length) add('opening draw', HOUSE.x - 10, CENTER_Y, 304);
  return shots;
}

// Pick and throw: search every candidate on the clone, keep the best few,
// then add the wobble a human arm has at this difficulty.
export function planShot(stones, team, stonesLeft, hammer, difficulty) {
  const base = evaluate(stones, team);
  let best = null;
  for (const shot of candidateShots(stones, team, stonesLeft, hammer)) {
    const { stones: after, thrown } = simulate(stones, shot);
    let value = evaluate(after, team) - base;
    if (!thrown.live) value -= 26;                 // rolling out is a wasted stone
    if (thrown.live && thrown.x < HOG_FAR) value -= 30; // hogged stone
    if (!best || value > best.value) best = { ...shot, value };
  }
  best.angle += gauss() * difficulty.aimError;
  best.speed *= 1 + gauss() * difficulty.weightError;
  return best;
}
