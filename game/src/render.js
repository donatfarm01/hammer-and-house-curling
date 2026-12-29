// Everything the judge sees: a pebbled sheet from above, the house, granite
// stones with coloured handles, brush trails, sweepers at work, and a
// scoreboard that always shows the end, the hammer and the score.
import { W, H, SHEET, CENTER_Y, HACK, HOUSE, HOG_NEAR, HOG_FAR, BACK, STONE_R, TEAMS, weightName, clamp } from './config.js';
import { houseDist, inHouse } from './physics.js';

let icePattern = null;
function makeIce(ctx) {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#e8f2f9'; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2600; i++) {
    const x = Math.random() * 256, y = Math.random() * 256, r = Math.random() * 1.7 + 0.4;
    g.fillStyle = Math.random() < 0.5 ? 'rgba(255,255,255,.75)' : 'rgba(165,195,220,.5)';
    g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
  }
  icePattern = ctx.createPattern(c, 'repeat');
}
function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath(); ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
function drawStands(ctx, t) {
  ctx.fillStyle = '#10233c'; ctx.fillRect(0, 0, W, SHEET.y0 - 26);
  ctx.fillStyle = '#0d1d33'; ctx.fillRect(0, SHEET.y1 + 26, W, H - SHEET.y1 - 26);
  const cols = ['#d9e6f2', '#b8cfe4', '#8fb0cf', '#e8d9b0', '#c46a72', '#6f9fc4'];
  for (let row = 0; row < 3; row++) for (let i = 0; i < 86; i++) {
    const x = 14 + i * 14.8 + (row % 2) * 7, bob = Math.sin(t * 2 + i * 1.7 + row) * 1.2;
    ctx.fillStyle = cols[(i * 7 + row * 3) % cols.length];
    ctx.beginPath(); ctx.arc(x, 26 + row * 24 + bob, 5.2, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.arc(x, H - 26 - row * 24 - bob, 5.2, 0, 7); ctx.fill();
  }
  ctx.fillStyle = 'rgba(255,255,255,.92)';
  ctx.font = '700 17px Trebuchet MS, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('❄  HAMMER & HOUSE CHAMPIONSHIP  ❄', 950, SHEET.y0 - 34);
}
function drawSheet(ctx) {
  ctx.fillStyle = '#b9d2e6'; ctx.fillRect(0, SHEET.y0 - 26, W, SHEET.y1 - SHEET.y0 + 52);
  ctx.fillStyle = icePattern; ctx.fillRect(SHEET.x0, SHEET.y0, SHEET.x1 - SHEET.x0, SHEET.y1 - SHEET.y0);
  const sheen = ctx.createLinearGradient(0, SHEET.y0, 0, SHEET.y1);
  sheen.addColorStop(0, 'rgba(255,255,255,.5)'); sheen.addColorStop(0.5, 'rgba(255,255,255,0)');
  sheen.addColorStop(1, 'rgba(120,165,205,.28)');
  ctx.fillStyle = sheen; ctx.fillRect(SHEET.x0, SHEET.y0, SHEET.x1 - SHEET.x0, SHEET.y1 - SHEET.y0);
  ctx.strokeStyle = '#5d86ab'; ctx.lineWidth = 3;
  ctx.strokeRect(SHEET.x0, SHEET.y0, SHEET.x1 - SHEET.x0, SHEET.y1 - SHEET.y0);
  // House rings: twelve, eight, four, button.
  const rings = [[HOUSE.r12, '#2b6cb0'], [HOUSE.r8, '#f4f8fc'], [HOUSE.r4, '#c62f3b'], [HOUSE.button, '#f4f8fc']];
  for (const [r, col] of rings) { ctx.fillStyle = col; ctx.beginPath(); ctx.arc(HOUSE.x, HOUSE.y, r, 0, 7); ctx.fill(); }
  ctx.strokeStyle = 'rgba(40,80,120,.55)'; ctx.lineWidth = 1.6;
  for (const [r] of rings) { ctx.beginPath(); ctx.arc(HOUSE.x, HOUSE.y, r, 0, 7); ctx.stroke(); }
  // Lines: centre, tee, hog lines, back line, hack.
  ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(70,110,150,.75)';
  ctx.beginPath(); ctx.moveTo(SHEET.x0, CENTER_Y); ctx.lineTo(SHEET.x1, CENTER_Y); ctx.stroke();
  ctx.strokeStyle = '#c62f3b'; ctx.lineWidth = 4;
  for (const x of [HOG_NEAR, HOG_FAR]) { ctx.beginPath(); ctx.moveTo(x, SHEET.y0); ctx.lineTo(x, SHEET.y1); ctx.stroke(); }
  ctx.strokeStyle = 'rgba(70,110,150,.9)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(HOUSE.x, SHEET.y0); ctx.lineTo(HOUSE.x, SHEET.y1); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(BACK, SHEET.y0); ctx.lineTo(BACK, SHEET.y1); ctx.stroke();
  ctx.fillStyle = '#33475e'; roundRect(ctx, HACK.x - 26, CENTER_Y - 5, 52, 10, 4); ctx.fill();
  ctx.fillStyle = 'rgba(51,71,94,.8)'; ctx.font = '700 12px Trebuchet MS, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('HOG', HOG_FAR, SHEET.y0 + 18); ctx.fillText('TEE', HOUSE.x, SHEET.y0 + 18);
  ctx.fillText('BACK', BACK, SHEET.y0 + 18); ctx.fillText('HACK', HACK.x, SHEET.y1 - 10);
}
export function drawStone(ctx, s, t, highlight) {
  ctx.save(); ctx.translate(s.x, s.y);
  ctx.fillStyle = 'rgba(35,65,95,.32)';
  ctx.beginPath(); ctx.ellipse(3, 5, STONE_R, STONE_R * 0.86, 0, 0, 7); ctx.fill();
  const granite = ctx.createRadialGradient(-6, -7, 3, 0, 0, STONE_R);
  granite.addColorStop(0, '#aebac4'); granite.addColorStop(0.65, '#77858f'); granite.addColorStop(1, '#4c5963');
  ctx.fillStyle = granite; ctx.beginPath(); ctx.arc(0, 0, STONE_R, 0, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(30,45,60,.55)'; ctx.lineWidth = 1.4; ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,.35)';
  ctx.beginPath(); ctx.ellipse(-6, -8, 7, 4, -0.6, 0, 7); ctx.fill();
  // Coloured handle, turning with the stone's rotation.
  ctx.rotate(s.angle);
  ctx.strokeStyle = TEAMS[s.team].dark; ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-9, 0); ctx.lineTo(9, 0); ctx.stroke();
  ctx.strokeStyle = TEAMS[s.team].stone; ctx.lineWidth = 3.4;
  ctx.beginPath(); ctx.moveTo(-9, 0); ctx.lineTo(9, 0); ctx.stroke();
  ctx.fillStyle = TEAMS[s.team].light;
  ctx.beginPath(); ctx.arc(9, 0, 3.6, 0, 7); ctx.fill();
  ctx.restore();
  if (highlight) {
    ctx.strokeStyle = `rgba(255,205,60,${0.65 + Math.sin(t * 5) * 0.3})`; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(s.x, s.y, STONE_R + 5 + Math.sin(t * 5) * 1.6, 0, 7); ctx.stroke();
  }
}
function drawBrushTrail(ctx, trail) {
  for (const p of trail) {
    ctx.strokeStyle = `rgba(255,255,255,${p.life * 0.75})`; ctx.lineWidth = 15 * p.life + 3; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(p.x - p.dx * 16, p.y - p.dy * 16); ctx.lineTo(p.x, p.y); ctx.stroke();
  }
}
function drawSweeper(ctx, x, y, t, team, phase) {
  const swing = Math.sin(t * 16 + phase) * 13;
  ctx.save(); ctx.translate(x, y);
  ctx.fillStyle = 'rgba(35,65,95,.3)'; ctx.beginPath(); ctx.ellipse(2, 14, 13, 5, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = '#26394f'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(0, 2); ctx.lineTo(-7, 15); ctx.moveTo(0, 2); ctx.lineTo(8, 15); ctx.stroke();
  ctx.strokeStyle = TEAMS[team].stone; ctx.lineWidth = 8;
  ctx.beginPath(); ctx.moveTo(0, -12); ctx.lineTo(0, 4); ctx.stroke();
  ctx.fillStyle = '#e8b98d'; ctx.beginPath(); ctx.arc(0, -18, 6.4, 0, 7); ctx.fill();
  ctx.fillStyle = TEAMS[team].dark; ctx.beginPath(); ctx.arc(0, -20, 6.6, Math.PI, 7); ctx.fill();
  ctx.strokeStyle = '#7a5a34'; ctx.lineWidth = 3.4;
  ctx.beginPath(); ctx.moveTo(3, -6); ctx.lineTo(20 + swing * 0.4, 12); ctx.stroke();
  ctx.fillStyle = '#e8a812'; roundRect(ctx, 12 + swing * 0.4, 10, 20, 7, 3); ctx.fill();
  ctx.restore();
}
function drawScoreboard(ctx, g) {
  const x = 64, y = 76, w = 660, h = 58;
  ctx.fillStyle = 'rgba(10,28,48,.92)'; roundRect(ctx, x, y, w, h, 10); ctx.fill();
  ctx.strokeStyle = 'rgba(150,200,240,.5)'; ctx.lineWidth = 1.4; ctx.stroke();
  ctx.textAlign = 'left'; ctx.fillStyle = '#dcecf7';
  ctx.font = '800 19px Trebuchet MS, sans-serif';
  ctx.fillText(`END ${Math.min(g.end, 4)} of 4`, x + 16, y + 22);
  ctx.font = '600 13px Trebuchet MS, sans-serif'; ctx.fillStyle = '#9fc3dd';
  ctx.fillText(g.extraEnd ? 'EXTRA END — winner takes the match' : '8 stones each · closest stone scores', x + 16, y + 42);
  // Per-end table with hammer marks.
  const tx = x + 268;
  ctx.textAlign = 'center'; ctx.font = '700 12px Trebuchet MS, sans-serif'; ctx.fillStyle = '#9fc3dd';
  for (let e = 0; e < 4; e++) ctx.fillText(String(e + 1), tx + e * 34, y + 16);
  ctx.fillText('TOTAL', tx + 4 * 34 + 24, y + 16);
  for (let team = 0; team < 2; team++) {
    const ry = y + 32 + team * 18;
    ctx.fillStyle = TEAMS[team].stone; ctx.beginPath(); ctx.arc(tx - 34, ry - 4, 6, 0, 7); ctx.fill();
    ctx.font = '800 15px Trebuchet MS, sans-serif'; ctx.fillStyle = '#fff';
    for (let e = 0; e < 4; e++) {
      const v = g.endScores[e] ? g.endScores[e][team] : null;
      ctx.fillStyle = v === null ? 'rgba(255,255,255,.28)' : '#fff';
      ctx.fillText(v === null ? '–' : String(v), tx + e * 34, ry);
    }
    ctx.fillStyle = '#ffd968'; ctx.font = '900 19px Trebuchet MS, sans-serif';
    ctx.fillText(String(g.score[team]), tx + 4 * 34 + 24, ry);
    if (g.hammer === team) { ctx.font = '15px Trebuchet MS, sans-serif'; ctx.fillText('🔨', tx + 4 * 34 + 58, ry); }
  }
  // Stones remaining as pips for the team to throw.
  ctx.textAlign = 'right'; ctx.font = '700 13px Trebuchet MS, sans-serif'; ctx.fillStyle = '#dcecf7';
  const turnTeam = g.phase === 'aim' || g.phase === 'slide' ? g.turn : g.hammer;
  ctx.fillText(`${TEAMS[turnTeam].name} to throw`, x + w - 14, y + 20);
  for (let i = 0; i < 8; i++) {
    ctx.fillStyle = i < g.stonesLeft[turnTeam] ? TEAMS[turnTeam].stone : 'rgba(255,255,255,.18)';
    ctx.beginPath(); ctx.arc(x + w - 20 - i * 17, y + 40, 6, 0, 7); ctx.fill();
  }
}
function drawAim(ctx, g) {
  if (!g.aimPath || g.aimPath.length < 2) return;
  ctx.fillStyle = 'rgba(20,70,120,.85)';
  g.aimPath.forEach((p, i) => {
    if (i % 2) return;
    ctx.beginPath(); ctx.arc(p.x, p.y, 3.4, 0, 7); ctx.fill();
  });
  const end = g.aimPath[g.aimPath.length - 1];
  ctx.strokeStyle = '#c62f3b'; ctx.lineWidth = 2.6;
  ctx.beginPath(); ctx.arc(end.x, end.y, STONE_R, 0, 7); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(end.x - 8, end.y); ctx.lineTo(end.x + 8, end.y);
  ctx.moveTo(end.x, end.y - 8); ctx.lineTo(end.x, end.y + 8); ctx.stroke();
  // Weight gauge beside the hack.
  const gx = HACK.x - 62, gy = CENTER_Y - 130, gh = 260;
  ctx.fillStyle = 'rgba(10,28,48,.88)'; roundRect(ctx, gx - 8, gy - 34, 58, gh + 66, 10); ctx.fill();
  ctx.fillStyle = '#dcecf7'; ctx.font = '800 12px Trebuchet MS, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('WEIGHT', gx + 21, gy - 16);
  const frac = clamp((g.aimSpeed - 190) / 400, 0, 1);
  const grad = ctx.createLinearGradient(0, gy + gh, 0, gy);
  grad.addColorStop(0, '#3fa7d6'); grad.addColorStop(0.55, '#ffd968'); grad.addColorStop(1, '#c62f3b');
  ctx.fillStyle = 'rgba(255,255,255,.16)'; roundRect(ctx, gx + 12, gy, 18, gh, 8); ctx.fill();
  ctx.fillStyle = grad; roundRect(ctx, gx + 12, gy + gh * (1 - frac), 18, gh * frac, 8); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.font = '800 12px Trebuchet MS, sans-serif';
  ctx.save(); ctx.translate(gx + 44, gy + gh / 2); ctx.rotate(-Math.PI / 2);
  ctx.fillText(weightName(g.aimSpeed), 0, 0); ctx.restore();
  ctx.font = '700 13px Trebuchet MS, sans-serif'; ctx.fillStyle = '#ffd968';
  ctx.fillText(g.spin > 0 ? 'IN-TURN ↻' : g.spin < 0 ? 'OUT-TURN ↺' : 'NO TURN', gx + 21, gy + gh + 22);
}
function drawBanner(ctx, g) {
  if (!g.banner) return;
  const a = clamp(g.banner.life, 0, 1);
  ctx.save(); ctx.globalAlpha = a;
  ctx.fillStyle = 'rgba(8,24,42,.88)';
  const w = Math.max(420, g.banner.title.length * 21);
  roundRect(ctx, W / 2 - w / 2, 252, w, g.banner.sub ? 104 : 76, 16); ctx.fill();
  ctx.strokeStyle = 'rgba(255,217,104,.8)'; ctx.lineWidth = 2; ctx.stroke();
  ctx.textAlign = 'center'; ctx.fillStyle = '#fff';
  ctx.font = '900 40px Trebuchet MS, sans-serif';
  ctx.fillText(g.banner.title, W / 2, 302);
  if (g.banner.sub) { ctx.font = '600 19px Trebuchet MS, sans-serif'; ctx.fillStyle = '#bcd8ee'; ctx.fillText(g.banner.sub, W / 2, 334); }
  ctx.restore();
}
function drawTitle(ctx, g, t) {
  ctx.fillStyle = 'rgba(7,20,36,.62)'; ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd968'; ctx.font = '900 76px Trebuchet MS, sans-serif';
  ctx.fillText('HAMMER & HOUSE', W / 2, 218);
  ctx.fillStyle = '#dcecf7'; ctx.font = '600 23px Trebuchet MS, sans-serif';
  ctx.fillText('A four-end curling duel against Skip Bram — draws, guards, takeouts and the last stone.', W / 2, 262);
  const lines = [
    '🖱  Drag back from the stone, release to throw — the dotted line is your curl',
    'Q / E  choose in-turn or out-turn      ← → fine aim      ↑ ↓ weight      ENTER throw',
    'SPACE  sweep: the brush stretches the stone and straightens its line',
    'Closest stone scores. Win the end, lose the hammer. Blank ends keep it.',
  ];
  ctx.font = '600 20px Trebuchet MS, sans-serif';
  lines.forEach((l, i) => ctx.fillText(l, W / 2, 330 + i * 36));
  ctx.font = '800 21px Trebuchet MS, sans-serif'; ctx.fillStyle = '#9fc3dd';
  ctx.fillText('Choose Bram’s strength:', W / 2, 512);
  ['1 · CLUB', '2 · PRO', '3 · OLYMPIC'].forEach((label, i) => {
    const x = W / 2 - 270 + i * 190;
    ctx.fillStyle = g.difficulty === i ? '#c62f3b' : 'rgba(20,50,80,.9)';
    roundRect(ctx, x - 82, 532, 164, 48, 12); ctx.fill();
    ctx.strokeStyle = 'rgba(180,215,245,.7)'; ctx.lineWidth = 1.6; ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.fillText(label, x, 564);
  });
  ctx.fillStyle = `rgba(255,217,104,${0.7 + Math.sin(t * 4) * 0.3})`;
  ctx.font = '900 27px Trebuchet MS, sans-serif';
  ctx.fillText('CLICK OR PRESS ENTER TO PLAY', W / 2, 640);
}
function drawGameOver(ctx, g) {
  ctx.fillStyle = 'rgba(7,20,36,.66)'; ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  const won = g.score[0] > g.score[1];
  ctx.font = '900 72px Trebuchet MS, sans-serif'; ctx.fillStyle = won ? '#ffd968' : '#f0838c';
  ctx.fillText(won ? '🏆 YOU TAKE THE MATCH' : 'BRAM TAKES THE MATCH', W / 2, 268);
  ctx.fillStyle = '#fff'; ctx.font = '900 54px Trebuchet MS, sans-serif';
  ctx.fillText(`${g.score[0]} — ${g.score[1]}`, W / 2, 348);
  ctx.font = '600 21px Trebuchet MS, sans-serif'; ctx.fillStyle = '#bcd8ee';
  ctx.fillText(g.endScores.map((e, i) => `End ${i + 1}: ${e[0]}–${e[1]}`).join('   ·   '), W / 2, 402);
  ctx.fillStyle = '#ffd968'; ctx.font = '900 26px Trebuchet MS, sans-serif';
  ctx.fillText('PRESS ENTER FOR A REMATCH', W / 2, 478);
}
export function render(ctx, g, t) {
  if (!icePattern) makeIce(ctx);
  drawStands(ctx, t);
  drawSheet(ctx);
  drawBrushTrail(ctx, g.trail);
  const shotStone = g.stones.filter((s) => s.live && inHouse(s)).sort((a, b) => houseDist(a) - houseDist(b))[0];
  for (const s of g.stones) if (s.live) drawStone(ctx, s, t, s === shotStone && g.phase !== 'title');
  if (g.phase === 'aim' && g.turn === 0) {
    drawStone(ctx, { team: 0, x: HACK.x, y: CENTER_Y, angle: g.spin * 0.6 }, t, false);
    drawAim(ctx, g);
  }
  if (g.sweeping && g.thrown && g.thrown.live) {
    drawSweeper(ctx, g.thrown.x + 34, g.thrown.y - 34, t, g.thrown.team, 0);
    drawSweeper(ctx, g.thrown.x + 40, g.thrown.y + 36, t, g.thrown.team, 2.4);
    ctx.fillStyle = 'rgba(10,28,48,.9)'; roundRect(ctx, W / 2 - 150, SHEET.y0 + 10, 300, 34, 10); ctx.fill();
    ctx.fillStyle = '#ffd968'; ctx.font = '900 19px Trebuchet MS, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('🧹 SWEEPING — HARD!', W / 2, SHEET.y0 + 33);
  }
  drawScoreboard(ctx, g);
  // Skip's call, bottom left.
  ctx.fillStyle = 'rgba(10,28,48,.9)'; roundRect(ctx, 64, SHEET.y1 + 38, 700, 40, 10); ctx.fill();
  ctx.fillStyle = '#dcecf7'; ctx.font = '600 17px Trebuchet MS, sans-serif'; ctx.textAlign = 'left';
  ctx.fillText(g.message, 82, SHEET.y1 + 64);
  if (g.phase === 'title') drawTitle(ctx, g, t);
  if (g.phase === 'over') drawGameOver(ctx, g);
  drawBanner(ctx, g);
}
