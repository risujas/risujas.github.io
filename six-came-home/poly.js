// Shared drawing: flat-shaded facets, triangulated walls and an angular alphabet.
export const INK = '#170a35', WHITE = '#ffffff', GREY = '#8a86a0';
const parts = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const hex = v => '#' + v.map(n => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0')).join('');
const memo = new Map();
export function mix(a, b, k) {
  const key = a + b + ((k * 100) | 0); let v = memo.get(key);
  if (!v) { const p = parts(a), q = parts(b), j = ((k * 100) | 0) / 100; v = hex(p.map((n, i) => n + (q[i] - n) * j)); if (memo.size > 20000) memo.clear(); memo.set(key, v); }
  return v;
}
// Positive is lit, negative is in shadow. Shadows lean violet so nothing goes muddy.
export const shade = (c, k) => (k >= 0 ? mix(c, WHITE, k) : mix(c, '#2a0a5e', -k));

export function poly(c, pts, fill) {
  c.beginPath(); c.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]); c.closePath(); c.fillStyle = fill; c.fill();
}
// A convex shape cut into triangles from an off-centre point, each lit by its direction.
export function gem(c, pts, colour, { x = 0.5, y = 0.4, depth = 0.32 } = {}) {
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (let i = 0; i < pts.length; i += 2) { x0 = Math.min(x0, pts[i]); x1 = Math.max(x1, pts[i]); y0 = Math.min(y0, pts[i + 1]); y1 = Math.max(y1, pts[i + 1]); }
  const cx = x0 + (x1 - x0) * x, cy = y0 + (y1 - y0) * y; poly(c, pts, colour);
  for (let i = 0; i < pts.length; i += 2) { const j = (i + 2) % pts.length, a = Math.atan2((pts[i + 1] + pts[j + 1]) / 2 - cy, (pts[i] + pts[j]) / 2 - cx); poly(c, [pts[i], pts[i + 1], pts[j], pts[j + 1], cx, cy], shade(colour, -Math.cos(a - 0.9) * depth)); }
}
export const ngon = (n, x, y, r, turn = 0, squash = 1) => Array.from({ length: n * 2 }, (_, i) => { const a = turn + ((i >> 1) / n) * 6.28318; return i % 2 ? y + Math.sin(a) * r * squash : x + Math.cos(a) * r; });

// A wall of triangles blended between four corner colours.
export function mesh(corners, seed = 1, cols = 13, rows = 8) {
  let s = seed; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647), P = [], tris = [];
  for (let j = 0; j <= rows; j++) for (let i = 0; i <= cols; i++) P.push([(i + (i % cols ? (r() - 0.5) * 0.75 : 0)) / cols, (j + (j % rows ? (r() - 0.5) * 0.75 : 0)) / rows]);
  const colour = (x, y) => mix(mix(corners[0], corners[1], x), mix(corners[2], corners[3], x), y);
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const a = P[j * (cols + 1) + i], b = P[j * (cols + 1) + i + 1], d = P[(j + 1) * (cols + 1) + i], e = P[(j + 1) * (cols + 1) + i + 1];
    for (const t of r() < 0.5 ? [[a, b, d], [b, e, d]] : [[a, b, e], [a, e, d]]) { const x = (t[0][0] + t[1][0] + t[2][0]) / 3, y = (t[0][1] + t[1][1] + t[2][1]) / 3; tris.push({ t, c: shade(colour(x, y), (r() - 0.5) * 0.42), p: r() }); }
  }
  return tris;
}
// dim pulls the wall back so the foreground reads; grey is how much of the family has gone.
export function drawMesh(c, tris, w, h, { dim = 0, grey = 0, pulse = 0, beat = 0 } = {}) {
  c.lineWidth = 1; c.lineJoin = 'round';
  for (const { t, c: base, p } of tris) {
    let f = grey ? mix(base, GREY, grey) : base; if (dim) f = mix(f, INK, dim); if (pulse && (p * 7 + beat) % 4 < 1) f = shade(f, pulse * 0.35);
    c.beginPath(); c.moveTo(t[0][0] * w, t[0][1] * h); c.lineTo(t[1][0] * w, t[1][1] * h); c.lineTo(t[2][0] * w, t[2][1] * h); c.closePath(); c.fillStyle = c.strokeStyle = f; c.fill(); c.stroke();
  }
}

// Letters are single strokes on a 4 by 6 grid, drawn thick with mitred corners.
const GLYPH = { A: 'M0 6L2 0L4 6M.7 4.2L3.3 4.2', B: 'M0 3L3.3 3L4 4.5L3 6L0 6L0 0L2.8 0L3.6 1.4L2.8 3', C: 'M4 .8L3 0L1 0L0 1.5L0 4.5L1 6L3 6L4 5.2', D: 'M0 0L2.4 0L4 2L4 4L2.4 6L0 6Z', E: 'M4 0L0 0L0 6L4 6M0 3L3.2 3', F: 'M4 0L0 0L0 6M0 3L3.2 3', G: 'M4 .8L3 0L1 0L0 1.5L0 4.5L1 6L4 6L4 3.2L2.2 3.2', H: 'M0 0L0 6M4 0L4 6M0 3L4 3', I: 'M1 0L1 6', J: 'M4 0L4 4.6L3 6L1 6L0 4.6', K: 'M0 0L0 6M4 0L0 3.4M1.2 2.5L4 6', L: 'M0 0L0 6L4 6', M: 'M0 6L0 0L2.4 3.4L4.8 0L4.8 6', N: 'M0 6L0 0L4 6L4 0', O: 'M1 0L3 0L4 1.5L4 4.5L3 6L1 6L0 4.5L0 1.5Z', P: 'M0 6L0 0L3 0L4 1.7L3 3.4L0 3.4', Q: 'M1 0L3 0L4 1.5L4 4.5L3 6L1 6L0 4.5L0 1.5ZM2.4 4L4.4 6.6', R: 'M0 6L0 0L3 0L4 1.7L3 3.4L0 3.4M1.8 3.4L4 6', S: 'M4 .8L3 0L1 0L0 1.4L.8 2.7L3.2 3.3L4 4.6L3 6L1 6L0 5.2', T: 'M0 0L4 0M2 0L2 6', U: 'M0 0L0 4.5L1 6L3 6L4 4.5L4 0', V: 'M0 0L2 6L4 0', W: 'M0 0L1.3 6L2.7 1.6L4.1 6L5.4 0', X: 'M0 0L4 6M4 0L0 6', Y: 'M0 0L2 3L4 0M2 3L2 6', Z: 'M0 0L4 0L0 6L4 6', "'": 'M.6 0L.2 1.6', '!': 'M.6 0L.6 4M.6 5.2L.6 6.1', '?': 'M0 1.2L1 0L3 0L4 1.4L2 3.2L2 4.2M2 5.2L2 6.1', '.': 'M.6 5.2L.6 6.1' };
const WIDE = { I: 2, "'": 0.9, '!': 1.2, '.': 1.2, M: 4.8, W: 5.4 };
const layout = text => { let x = 0; const out = []; for (const ch of text.toUpperCase()) { if (ch === ' ') { x += 2.6; continue; } if (!GLYPH[ch]) continue; out.push([GLYPH[ch], x]); x += (WIDE[ch] ?? 4) + 1.55; } return { out, w: x - 1.55 }; };
export function letters(c, text, x, y, size, fill, edge) {
  const { out, w } = layout(text), k = size / 6; c.save(); c.translate(x - (w * k) / 2, y - size); c.scale(k, k); c.lineJoin = 'miter'; c.miterLimit = 6; c.lineCap = 'butt';
  for (const [lw, col, d] of [...(edge ? [[2.7, edge, 0], [2.7, edge, 0.5]] : []), [1.25, fill, 0]]) { c.lineWidth = lw; c.strokeStyle = col; for (const [p, at] of out) { c.save(); c.translate(at + d * 0.6, d); c.stroke(new Path2D(p)); c.restore(); } }
  c.restore();
}
// A comic bang: a jagged star, always the same star for the same seed.
export function star(x, y, rx, ry, seed = 1, n = 13) {
  const p = []; for (let i = 0; i < n * 2; i++) { const a = (i / n) * Math.PI - 1.4, r = Math.abs(Math.sin(seed * 12.9 + i * 78.2) * 43758.5) % 1, k = i % 2 ? 0.66 + r * 0.08 : 0.92 + r * 0.26; p.push(x + Math.cos(a) * rx * k, y + Math.sin(a) * ry * k); } return p;
}
export const bang = (text, dull) => { const s = (rx, ry, seed) => star(100, 60, rx, ry, seed).map(v => v.toFixed(1)).join(' '), [a, b, d] = dull ? ['#8f88a8', '#d9d5e4', WHITE] : ['#ff3d2f', '#ffe14a', WHITE];
  return `<svg class="bang" viewBox="-16 -14 232 148" aria-hidden="true"><polygon points="${s(100, 60, 2)}" fill="${INK}" transform="translate(5 6)"/><polygon points="${s(100, 60, 2)}" fill="${a}" stroke="${INK}" stroke-width="3"/><polygon points="${s(80, 46, 5)}" fill="${b}"/><polygon points="${s(62, 34, 3)}" fill="${d}"/></svg>${lettering([text], [dull ? '#8f88a8' : '#ff3d2f'])}`; };
export function lettering(lines, colours = [WHITE]) {
  const all = lines.map(layout), w = Math.max(...all.map(l => l.w)) + 3, h = lines.length * 8.2 + 1.2; let n = 0;
  const body = pass => all.map((l, j) => l.out.map(([p, at]) => `<path d="${p}" transform="translate(${1.2 + at + (pass ? 0 : 0.45)} ${1.2 + j * 8.2 + (pass ? 0 : 0.6)})" stroke="${pass ? colours[n++ % colours.length] : INK}" stroke-width="${pass ? 1.3 : 2.3}"/>`).join('')).join('');
  return `<svg class="letters" viewBox="0 0 ${w} ${h}" fill="none" stroke-miterlimit="6" aria-hidden="true">${body(0)}${body(1)}</svg>`;
}
