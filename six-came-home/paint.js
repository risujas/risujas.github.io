import { W, H, BEAT, CEILING, DOOR_X } from './room.js';
import { TOPICS, IDS, SIBLINGS } from './content.js';
import { INK, WHITE, GREY, shade, mix, poly, gem, ngon, mesh, drawMesh, letters } from './poly.js';
export { INK, WHITE };
export const HEAVY = '"Inter Display", "Arial Black", "Segoe UI Black", system-ui, sans-serif';
// Sky corners, sun, far rock, near rock, ground. One sundown each, getting later.
export const PLACES = [null,
  { sky: ['#ffd21f', '#ff9a1f', '#ff5a4f', '#ff2e88'], sun: '#fff3a0', far: '#d43a9a', near: '#7a1fa8', props: kitchen },
  { sky: ['#19c8f0', '#7ae0d0', '#ffd24a', '#ff7a3d'], sun: '#ff4f5e', far: '#ff5a2f', near: '#b3207f', props: barn },
  { sky: ['#ff4fa3', '#ff8a4a', '#ffb52e', '#ff4a5e'], sun: '#ffe96b', far: '#a02be0', near: '#4f1a9e', props: parlour },
  { sky: ['#1fa8ff', '#1fe0c8', '#c8f05a', '#ffb52e'], sun: '#ffffff', far: '#ff7a2f', near: '#d42a5e', props: creek },
  { sky: ['#4a1fd0', '#a01fd0', '#ff3d7f', '#ff8a1f'], sun: '#ffcf3d', far: '#5a1fb8', near: '#2f0f7a', props: ridge },
];
const walls = new Map();
const wall = n => { if (!walls.has(n)) walls.set(n, mesh(PLACES[n].sky, n * 71 + 3)); return walls.get(n); };
const drain = (c, k) => (k ? mix(c, GREY, k) : c);

function mesas(c, x0, base, col, seed, scale) {
  for (let i = 0; i < 4; i++) {
    const w = (190 + ((i * 97 + seed * 31) % 130)) * scale, h = (90 + ((i * 61 + seed * 47) % 120)) * scale, x = x0 + i * 270;
    poly(c, [x, base, x + w * 0.16, base - h * 0.8, x + w * 0.3, base - h, x + w * 0.42, base], shade(col, 0.24)); poly(c, [x + w * 0.42, base, x + w * 0.3, base - h, x + w * 0.62, base - h * 0.97, x + w * 0.66, base], col);
    poly(c, [x + w * 0.66, base, x + w * 0.62, base - h * 0.97, x + w * 0.82, base - h * 0.7, x + w, base], shade(col, -0.3));
  }
}
export function scenery(c, n, w, h, base, { cam = 0, grey = 0, pulse = 0, beat = 0 } = {}) {
  const P = PLACES[n] ?? PLACES[5]; c.save(); drawMesh(c, wall(PLACES[n] ? n : 5), w, h, { grey, pulse, beat });
  const sx = w * 0.62, sy = base - h * 0.36, r = h * 0.27; gem(c, ngon(9, sx, sy, r * (1 + pulse * 0.02), 0.2), drain(P.sun, grey), { depth: 0.16 });
  const tile = 1080; for (const [f, col, sc, seed] of [[0.06, P.far, 1.15, 2], [0.16, P.near, 0.8, 5]]) { const o = -((cam * f) % tile); for (let x = o; x < w; x += tile) mesas(c, x, base + 4, drain(col, grey), seed, sc * (h / 540)); }
  c.restore();
}

// Things from the house, standing out in the open the way they stand in memory.
function lamp(c, x, y, k = 1) { poly(c, [x - 3 * k, y, x + 3 * k, y, x + 2 * k, y - 120 * k, x - 2 * k, y - 120 * k], INK); gem(c, [x - 34 * k, y - 112 * k, x - 16 * k, y - 160 * k, x + 16 * k, y - 160 * k, x + 34 * k, y - 112 * k], '#ffd21f'); }
function table(c, x, y, col) { gem(c, [x, y - 78, x + 210, y - 78, x + 226, y - 62, x - 16, y - 62], col); for (const a of [10, 186]) gem(c, [x + a, y - 62, x + a + 16, y - 62, x + a + 11, y, x + a + 4, y], shade(col, -0.25)); }
function chair(c, x, y, col) { gem(c, [x, y - 118, x + 36, y - 122, x + 38, y - 52, x + 2, y - 50], col); gem(c, [x, y - 50, x + 50, y - 50, x + 54, y - 40, x - 2, y - 40], shade(col, 0.1)); poly(c, [x + 2, y - 40, x + 9, y - 40, x + 7, y, x + 2, y], shade(col, -0.4)); poly(c, [x + 42, y - 40, x + 49, y - 40, x + 50, y, x + 45, y], shade(col, -0.5)); }
function tree(c, x, y, k, col) { poly(c, [x - 13 * k, y, x + 13 * k, y, x + 5 * k, y - 120 * k, x - 6 * k, y - 124 * k], col); for (const [a, b, d, e] of [[0, -84, 74, -150], [0, -106, -66, -168], [2, -118, 30, -200], [34, -114, 92, -110], [-34, -138, -86, -128]]) poly(c, [x + a * k, y + b * k, x + d * k, y + e * k, x + (a + 5) * k, y + (b - 13) * k], shade(col, a % 4 ? 0.12 : -0.15)); }
function kitchen(c, x, y) { table(c, x + 120, y, '#ff5a1f'); chair(c, x + 380, y, '#19b8e8'); lamp(c, x + 60, y); gem(c, [x + 620, y, x + 610, y - 110, x + 750, y - 110, x + 740, y], '#8b2bff'); poly(c, [x + 640, y - 24, x + 640, y - 78, x + 700, y - 78, x + 712, y - 24], '#ffd21f'); poly(c, [x + 662, y - 110, x + 690, y - 110, x + 690, y - 260, x + 666, y - 254], '#4f1a9e'); chair(c, x + 960, y, '#ff2e88'); }
function barn(c, x, y) { gem(c, [x + 80, y, x + 80, y - 150, x + 130, y - 225, x + 230, y - 262, x + 330, y - 225, x + 380, y - 150, x + 380, y], '#d4143f', { x: 0.45, y: 0.55 }); poly(c, [x + 170, y, x + 170, y - 120, x + 290, y - 120, x + 290, y], INK); poly(c, [x + 170, y - 120, x + 184, y - 120, x + 290, y, x + 276, y], '#ffd21f'); poly(c, [x + 290, y - 120, x + 276, y - 120, x + 170, y, x + 184, y], '#ffe680'); gem(c, [x + 480, y, x + 520, y - 74, x + 600, y - 92, x + 660, y], '#ffc21f'); gem(c, ngon(8, x + 830, y - 56, 58, 0.39), '#19b8a8'); gem(c, ngon(8, x + 830, y - 56, 38, 0.39), '#4f1a9e'); for (let i = 0; i < 4; i++) { const a = i * 0.785; poly(c, [x + 830 + Math.cos(a) * 54, y - 56 + Math.sin(a) * 54, x + 834, y - 52, x + 830 - Math.cos(a) * 54, y - 56 - Math.sin(a) * 54, x + 826, y - 60], '#ffd21f'); } }
function parlour(c, x, y) { gem(c, [x + 90, y, x + 86, y - 150, x + 290, y - 156, x + 294, y], '#1d6bff'); poly(c, [x + 74, y - 84, x + 306, y - 84, x + 318, y - 64, x + 62, y - 64], WHITE); for (let i = 0; i < 12; i++) poly(c, [x + 84 + i * 19, y - 84, x + 92 + i * 19, y - 84, x + 92 + i * 19, y - 73, x + 84 + i * 19, y - 73], INK); lamp(c, x + 420, y, 1.2); gem(c, [x + 540, y - 10, x + 530, y - 130, x + 580, y - 146, x + 700, y - 140, x + 716, y - 10], '#00b88a'); gem(c, [x + 520, y - 70, x + 726, y - 70, x + 736, y - 4, x + 512, y - 4], '#00d8a0'); poly(c, [x + 890, y - 90, x + 890, y - 250, x + 1030, y - 250, x + 1030, y - 90], INK); gem(c, [x + 900, y - 100, x + 900, y - 240, x + 1020, y - 240, x + 1020, y - 100], '#ffe14a'); poly(c, [x + 956, y - 90, x + 964, y - 90, x + 964, y - 250, x + 956, y - 250], INK); }
function creek(c, x, y) { for (let i = 0; i < 6; i++) { const a = x + 60 + i * 92; poly(c, [a, y, a + 12, y, a + 46, y - 170, a + 38, y - 170], '#6b1a8a'); poly(c, [a + 92, y, a + 80, y, a + 38, y - 170, a + 46, y - 170], '#8b2bb8'); } gem(c, [x + 40, y - 186, x + 670, y - 186, x + 676, y - 168, x + 34, y - 168], '#ff2e88', { x: 0.2 }); tree(c, x + 860, y, 1, '#4a126e'); gem(c, [x + 980, y, x + 1000, y - 34, x + 1050, y - 40, x + 1080, y], '#19c8a8'); }
function ridge(c, x, y) { const cross = (a, k, col) => { gem(c, [a - 7 * k, y, a + 7 * k, y, a + 7 * k, y - 96 * k, a - 7 * k, y - 100 * k], col); gem(c, [a - 32 * k, y - 74 * k, a + 34 * k, y - 78 * k, a + 34 * k, y - 62 * k, a - 32 * k, y - 60 * k], col); }; tree(c, x + 220, y, 1.45, '#1f0a52'); cross(x + 470, 0.8, '#8b5aff'); cross(x + 560, 0.7, '#6b3ae0'); cross(x + 760, 1.25, '#ffb52e'); poly(c, [x + 716, y - 124, x + 806, y - 128, x + 784, y - 134, x + 780, y - 156, x + 744, y - 154, x + 742, y - 132], INK); gem(c, [x + 690, y, x + 720, y - 18, x + 810, y - 20, x + 840, y], '#ff5a4f'); }

function rider(c, x, y, col, t, k = 1) {
  const g = Math.sin(t * 9) * 5 * k; c.save(); c.translate(x, y + Math.abs(g) * -0.4); c.scale(k, k); const b = '#2a0d5e', l = '#45188a';
  poly(c, [-26, -44, 20, -46, 24, -26, -24, -24], b); poly(c, [-26, -44, 20, -46, -6, -32], l); poly(c, [14, -44, 34, -68, 40, -62, 24, -28], l); poly(c, [32, -70, 54, -58, 50, -52, 34, -58], b); poly(c, [-26, -42, -40, -20, -30, -30], l);
  for (const [a, s] of [[-22, 1], [-14, -1], [14, -1], [20, 1]]) poly(c, [a - 3, -28, a + 4, -28, a + g * s + 2, 0, a + g * s - 2, 0], b);
  poly(c, [-10, -42, 10, -42, 8, -70, -5, -70], col); poly(c, [2, -42, 10, -42, 8, -70], shade(col, -0.35)); poly(c, [-5, -70, 7, -70, 6, -82, -4, -82], '#e8935f'); poly(c, [-17, -80, 19, -82, 7, -86, 5, -95, -5, -94, -6, -85], shade(col, -0.2)); c.restore();
}
const picture = (c, x, y, col, a) => { c.save(); c.translate(x, y); c.rotate(a); poly(c, [-13, -15, 13, -15, 13, 15, -13, 15], INK); poly(c, [-11, -13, 11, -13, 11, 13, -11, 13], WHITE); poly(c, [-8, -10, 8, -10, 8, 5, -8, 5], col); poly(c, [-8, 5, 0, -6, 8, 5], shade(col, -0.45)); c.restore(); };
function wordShape(c, b, pulse, plate) {
  const w = 22 + b.text.length * 6.4, k = 1 + pulse * 0.1; c.save(); c.translate(b.x, b.y); c.scale(k, k);
  const pts = [-w, -9, -w + 9, -17, w - 5, -14, w + 7, -2, w - 3, 15, -w + 5, 13, -w - 7, 4]; c.save(); c.translate(4, 5); poly(c, pts, INK); c.restore();
  poly(c, pts, b.ours ? '#19b8e8' : WHITE); poly(c, [-w + 5, 13, w - 3, 15, w + 7, -2], b.ours ? '#1d6bff' : '#ffb8d2'); c.fillStyle = b.ours ? WHITE : '#c4003f'; c.font = `900 16px ${HEAVY}`; c.textAlign = 'center'; c.fillText(b.text, 0, 6); c.restore();
  if (plate) { poly(c, [b.x - w - 6, b.y - plate * 13, b.x + w + 6, b.y - plate * 13, b.x + w, b.y - plate * 19, b.x - w, b.y - plate * 19], SIBLINGS.pip.colour); }
}

// fx is a Juice instance, plus spoken, calm and newTopic from the main loop.
export function paint(c, s, fx) {
  const t = s.t, phase = (t % BEAT) / BEAT, pulse = s.on.mina ? Math.max(0, 1 - phase * 2.4) : 0, n = Math.min(5, s.evening), grey = IDS.filter(id => !s.on[id]).length * 0.13, P = PLACES[n];
  c.save(); if (fx.punch > 0 && !fx.calm) { const k = 1 + fx.punch * 0.04; c.translate(s.x, s.y); c.scale(k, k); c.translate(-s.x, -s.y); }
  if (fx.shake > 0 && !fx.calm) c.translate(Math.sin(t * 90) * fx.shake * 9, Math.cos(t * 70) * fx.shake * 7);
  scenery(c, n, W, H, s.floorY, { cam: s.cam, grey, pulse: fx.calm ? 0 : pulse, beat: s.beat });
  IDS.filter(id => s.on[id]).forEach((id, i) => rider(c, ((i * 74 + 60 + t * 9) % (W + 120)) - 60, s.floorY - 2, SIBLINGS[id].colour, t + i * 0.3, 0.85));
  const o = -((s.cam * 0.45) % 1300); c.globalAlpha = grey ? 1 - grey * 0.7 : 1; for (let x = o; x < W; x += 1300) P.props(c, x, s.floorY); c.globalAlpha = 1;
  if (s.rough) { c.globalCompositeOperation = 'multiply'; c.fillStyle = '#ff78d8'; c.fillRect(0, 0, W, H); c.globalCompositeOperation = 'source-over'; c.fillStyle = 'rgba(255,190,120,.5)'; for (let i = 0; i < 46; i++) { const x = (((i * 131 - t * (620 + (i % 5) * 90)) % (W + 80)) + W + 80) % (W + 80) - 40, y = (i * 71) % s.floorY; poly(c, [x, y, x + 34, y - 3, x + 30, y + 2], c.fillStyle); } }

  if (fx.newTopic && t < 5) { const up = Math.min(1, t / 0.5), a = t > 4 ? 5 - t : 1; c.save(); c.globalAlpha = a; c.translate((1 - up) * -W, 0); poly(c, [0, 92, W, 76, W, 142, 0, 152], INK); c.fillStyle = '#ffd21f'; c.textAlign = 'center'; c.font = `900 36px ${HEAVY}`; c.fillText(TOPICS[fx.newTopic].title, W / 2, 128); c.restore(); }
  if (s.on.pip) { poly(c, [0, 34, W, 34, W, CEILING, 0, CEILING], s.rule.metrical ? SIBLINGS.pip.colour : INK); }

  // The ground. Pip never touched it, so in Pip's memory it burns.
  const hot = s.on.pip; poly(c, [0, H, 0, s.floorY + 8, W, s.floorY + 8, W, H], drain(hot ? '#d4143f' : '#5a1f7a', grey));
  for (let layer = 0; layer < 3; layer++) { const step = 46 + layer * 14, off = (s.cam * (0.8 + layer * 0.2)) % step, y = s.floorY + layer * 15, amp = hot ? 15 + layer * 3 : 5, col = drain((hot ? ['#ff3d2f', '#ff7a1f', '#ffc21f'] : ['#6b2a94', '#7a34a8', '#8a40b8'])[layer], grey); for (let x = -off - step; x < W + step; x += step) { const lift = Math.sin(t * 3 + x * 0.05 + layer) * (hot ? 5 : 0) - pulse * (hot ? 5 : 0); poly(c, [x, y + amp, x + step / 2, y - amp + lift + 8, x + step / 2, y + amp + 16, x, y + amp + 16], shade(col, 0.2)); poly(c, [x + step / 2, y - amp + lift + 8, x + step, y + amp, x + step, y + amp + 16, x + step / 2, y + amp + 16], shade(col, -0.12)); } }

  for (const p of s.platforms) {
    const x = p.x - s.cam, y = p.y + (p.gone > 0 ? (0.55 - p.gone) * 40 + Math.sin(t * 70) * 2 : 0) + (p.bump || 0) * 9 * s.gdir, m = p.w * 0.42;
    poly(c, [x + 5, y + 7, x + p.w + 5, y + 7, x + p.w - 6, y + 27, x + m, y + 38, x + 18, y + 25], 'rgba(23,10,53,.45)');
    poly(c, [x, y, x + p.w, y, x + p.w - 12, y + 20, x + m, y + 32, x + 14, y + 19], INK); poly(c, [x, y, x + m, y + 32, x + 14, y + 19], '#5a22b8'); poly(c, [x, y, x + p.w * 0.6, y, x + m, y + 32], '#3d148c'); poly(c, [x + p.w * 0.6, y, x + p.w, y, x + p.w - 12, y + 20], '#2a0d66');
    poly(c, [x, y, x + p.w, y, x + p.w - 3, y + 6, x + 3, y + 6], drain('#ffe14a', grey));
    if (p.suit) { const q = x + p.w / 2; c.save(); c.translate(q, y + 40); c.rotate(Math.sin(t * 2 + p.x) * 0.06); poly(c, [-17, -21, 17, -21, 17, 21, -17, 21], INK); poly(c, [-15, -19, 15, -19, 15, 19, -15, 19], p.used ? GREY : WHITE); c.fillStyle = p.used ? '#b8b4c8' : '♦♥'.includes(p.suit) ? '#d4143f' : INK; c.font = '25px system-ui, sans-serif'; c.textAlign = 'center'; c.fillText(p.suit, 0, 9); c.restore(); }
  }
  for (const f of s.finds) picture(c, f.x - s.cam, f.y + Math.sin(t * 3 + f.x) * 4 - pulse * 5, s.on.hal ? '#19b8e8' : GREY, Math.sin(t * 2 + f.x) * 0.16);

  if (s.on.ivo) { // A doorway with no house around it.
    const x = DOOR_X - 34 + fx.kick * 9, top = 74, my = s.mouthY; poly(c, [x - 12, s.floorY, x - 12, top - 14, x + 96, top - 14, x + 96, s.floorY], INK); poly(c, [x - 12, s.floorY, x - 12, top - 14, x - 2, top, x - 2, s.floorY], '#8b2bff');
    if (s.shut > 0) { gem(c, [x, top, x + 90, top, x + 90, s.floorY, x, s.floorY], '#6b1a3f', { x: 0.3 }); poly(c, [x + 8, 280, x + 18, 274, x + 24, 284, x + 14, 292], '#ffd21f'); }
    else { poly(c, [x, top, x + 90, top, x + 90, s.floorY, x, s.floorY], '#ffe14a'); poly(c, [x, top, x + 90, top, x, s.floorY], '#fff6b0'); const L = my - 34, B = s.floorY; poly(c, [x + 18, B, x + 24, L + 62, x + 14, L + 44, x + 30, L + 26, x + 30, L + 4, x + 50, L + 2, x + 54, L + 28, x + 74, L + 48, x + 70, B], INK); poly(c, [x + 4, L + 8, x + 78, L + 2, x + 58, L - 4, x + 54, L - 24, x + 30, L - 22, x + 26, L], INK); poly(c, [x + 26, my - 10, x + 10 - (s.warn ? 10 : 0), my - 2, x + 28, my + 4], '#d4143f');
      if (s.warn) { const a = phase * 16; poly(c, [x - 20 - a, my, x - 44 - a, my - 16, x - 34 - a, my, x - 44 - a, my + 16], '#d4143f'); } }
  }
  for (const b of s.words) wordShape(c, b, pulse, !b.ours && s.rule.footing && s.on.pip ? s.gdir : 0);
  const ghost = s.ghost?.[Math.min(s.frame, s.ghost.length - 1)]; if (ghost && s.frame < s.ghost.length) { c.globalAlpha = t > 3 ? 0.85 : 0.35; gem(c, ngon(4, ghost[0], ghost[1], 18), '#00d8a0'); c.globalAlpha = 1; }
  if (s.without) IDS.filter(id => s.on[id]).forEach((id, i) => { const x = Math.min(200 + i * 95 + t * 10, 700 + i * 30); if (t < 17 + i * 0.9) rider(c, x + Math.max(0, t - 14) ** 2.4 * 4, s.floorY - 130 + Math.sin(i) * 10, SIBLINGS[id].colour, t + i, 1.15); });
  else {
    fx.drawTrail(c); const blink = s.safe > 0 && Math.floor(t * 10) % 2; c.save(); c.translate(s.x, s.y); c.globalAlpha = blink ? 0.5 : 1; if (!fx.calm) c.scale(fx.sx, fx.sy);
    c.globalAlpha *= 0.35; poly(c, ngon(6, 0, 0, 30 + pulse * 6, t * 0.8), '#fff6b0'); c.globalAlpha = blink ? 0.5 : 1; poly(c, ngon(4, 0, 0, 20, 0), INK); const k = Math.sin(t * 3) * 6; poly(c, [0, -16, -16, 0, k, 2], '#fffbe0'); poly(c, [0, -16, 16, 0, k, 2], '#ffe14a'); poly(c, [-16, 0, 0, 16, k, 2], '#ffc21f'); poly(c, [16, 0, 0, 16, k, 2], '#ff8a1f');
    if (s.on.ruth && s.speakWait <= 0) poly(c, [-9, -28, 9, -28, 0, -21], SIBLINGS.ruth.colour); c.restore();
  }
  if (fx.spoken) { const v = fx.spoken, r = Math.max(1, Math.min(1, v.age * 5) * Math.min(v.reach, 900)); c.globalAlpha = Math.max(0, 1 - v.age / 0.7); c.strokeStyle = v.bad ? INK : WHITE; c.lineWidth = 9; c.beginPath(); const q = ngon(9, s.x, s.y, r, v.age); c.moveTo(q[0], q[1]); for (let i = 2; i < q.length; i += 2) c.lineTo(q[i], q[i + 1]); c.closePath(); c.stroke(); c.globalAlpha = 1; }
  c.restore(); c.save(); fx.draw(c);

  // The strip. Hal keeps it, so it goes when he does.
  poly(c, [0, 0, W, 0, W, 34, 0, 34], INK); c.textAlign = 'left'; c.font = `700 17px ${HEAVY}`; c.fillStyle = WHITE;
  if (s.on.hal && !s.without) { for (let i = 0; i < 3; i++) i < s.nerve ? gem(c, ngon(4, 28 + i * 27, 17, 12), '#ffe14a') : poly(c, ngon(4, 28 + i * 27, 17, 7), '#5a4a80'); picture(c, 128, 17, '#19b8e8', 0); c.fillStyle = WHITE; c.fillText(String(s.photos + s.gained), 150, 23); c.textAlign = 'right'; c.fillText('Sundown', 716, 23); poly(c, [728, 12, 936, 12, 942, 22, 728, 22], '#5a4a80'); const e = 728 + 210 * Math.min(1, t / s.duration); poly(c, [728, 12, e, 12, e + 4, 22, 728, 22], '#ff7a1f'); }
  if (s.on.mina) for (let i = 0; i < 4; i++) { const on = s.beat % 4 === i; poly(c, ngon(3, 434 + i * 30, 18, on ? 9 + pulse * 5 : 5, -1.57), on ? SIBLINGS.mina.colour : '#5a4a80'); }
  if (s.rule.metrical && 16 - (s.beat % 16) <= 4) letters(c, `Turning${'.'.repeat(16 - (s.beat % 16))}`, W / 2, 104, 34, WHITE, INK);
  c.restore();
}
