// The family, as facets. Each shape is [points, colour, light], drawn back to front.
import { SIBLINGS, IDS } from './content.js';
import { shade, INK, WHITE } from './poly.js';
const SKIN = '#e8935f';
// A wide hat: crown facets, then a brim that cuts across the brow.
const HAT = (c, tilt = 0, crown = 0) => [[`38 27 ${42 + crown} 4 58 9 58 27`, c, 0.3], [`58 27 58 9 ${76 - crown} 3 84 27`, c, -0.12], ['38 22 84 22 84 28 38 28', INK, 0.08], [`6 ${28 + tilt} 38 26 60 34 60 38`, c, 0.42], [`114 ${24 - tilt} 84 26 60 34 60 38`, c, -0.2], ['38 26 84 26 60 34', c, 0.12]];
const SCARF = c => [['42 84 60 98 60 88 48 80', c, 0.2], ['78 84 60 98 60 88 72 80', c, -0.25], ['52 92 68 92 60 114', c, -0.05]];
const FACE = [['60 20 36 32 63 58', 0.3], ['60 20 84 32 63 58', 0.05], ['36 32 33 54 63 58', 0.16], ['84 32 87 54 63 58', -0.14], ['33 54 44 80 63 58', 0.02], ['87 54 76 80 63 58', -0.3], ['44 80 60 92 63 58', -0.1], ['76 80 60 92 63 58', -0.4]].map(([p, l]) => [p, SKIN, l]);
const NECK = [['50 76 70 76 72 98 48 98', SKIN, -0.5]];
const EYES = [['42 50 54 48 53 54 44 55', WHITE, 0], ['68 48 80 50 78 55 69 54', WHITE, 0], ['47 49 52 48.5 51 54 47 54.5', INK, 0], ['72 48.5 77 49.5 75 54.5 71 54', INK, 0]];
const LOOK = {
  pip: c => ({ back: [['30 46 22 22 38 26', c, -0.2], ['90 46 100 24 82 24', c, -0.4]], front: [['34 40 28 12 48 22', c, 0.25], ['44 26 46 2 60 20', c, 0.4], ['56 22 68 0 74 22', c, 0.1], ['70 22 92 8 87 42', c, -0.15], ['34 40 48 22 60 32', c, 0.05], ['48 22 74 22 60 32', c, 0.2], ['74 22 87 42 60 32', c, -0.25], ['48 72 74 70 62 80', WHITE, 0], ...SCARF('#19b8e8')], brow: 1 }),
  ivo: c => ({ back: [['34 34 28 66 40 74', '#2b1238', 0.1], ['86 34 92 66 80 74', '#2b1238', 0]], front: [['36 34 58 34 50 47 38 45', '#2b1238', 0.2], ...HAT(c, 7), ['40 68 60 76 60 98 34 92', '#ff2e88', 0.12], ['80 68 60 76 60 98 86 92', '#ff2e88', -0.3]] }),
  mina: c => ({ back: [['60 8 28 26 22 96 44 92 40 40', c, 0.1], ['60 8 92 26 98 96 76 92 80 40', c, -0.35]], front: [['60 8 28 26 33 48 52 32', c, 0.35], ['60 8 52 32 72 34', c, 0.18], ['60 8 92 26 87 48 72 34', c, -0.12], ['28 26 22 96 34 78 33 48', c, 0], ['92 26 98 96 86 78 87 48', c, -0.45], ['54 73 68 73 61 79', '#c4123f', 0], ...HAT('#19b8e8', -3, 4)] }),
  ruth: c => ({ back: [['26 30 20 74 42 80 40 34', c, 0], ['94 30 100 74 78 80 80 34', c, -0.4]], front: [['58 10 26 30 32 50 46 34', c, 0.35], ['58 10 46 34 88 38', c, 0.12], ['58 10 94 30 88 50 88 38', c, -0.2], ['26 30 20 74 36 66 33 48', c, 0.15], ['94 30 100 74 84 66 87 48', c, -0.45], ['52 75 70 73 70 76 53 78', INK, 0], ...HAT(INK, 2, 3)], glasses: 1 }),
  teo: c => ({ back: [['36 32 28 52 38 60', '#4a1f12', 0.1], ['84 32 92 52 82 60', '#4a1f12', 0]], front: [['33 56 44 80 60 98 60 68', '#5e2914', 0.22], ['87 56 76 80 60 98 60 68', '#5e2914', -0.2], ['48 68 60 64 72 68 60 74', '#5e2914', 0.35], ['54 74 68 74 61 79', WHITE, 0], ...HAT(c, -5), ...SCARF('#ffd21f')] }),
  hal: c => ({ back: [['34 38 24 48 34 68', c, 0.1], ['86 38 96 48 86 68', c, -0.3]], front: [['36 32 28 40 34 60 40 44', c, 0.3], ['84 32 92 40 86 60 80 44', c, -0.25], ['42 70 60 64 60 74 40 78', c, 0.25], ['78 70 60 64 60 74 80 78', c, -0.15], ['40 30 44 10 60 5 60 30', '#6b2a12', 0.3], ['80 30 76 10 60 5 60 30', '#6b2a12', -0.1], ['28 32 92 30 84 36 38 37', '#6b2a12', 0.12]], tie: 1 }),
};
const p = ([pts, c, l]) => `<polygon points="${pts}" fill="${shade(c, l)}" stroke="${shade(c, l)}" stroke-width=".5"/>`;
const TOP = (c, tie) => [['60 96 48 88 14 104 8 122 60 122', c, 0.12], ['60 96 72 88 106 104 112 122 60 122', c, -0.3], ['14 104 48 88 34 122 8 122', c, 0.32], ['106 104 72 88 88 122 112 122', c, -0.5], ['48 88 60 104 60 96 50 86', WHITE, 0], ['72 88 60 104 60 96 70 86', WHITE, -0.15], ...(tie ? [['56 100 64 100 68 122 52 122', '#ff2e88', 0], ['60 100 64 100 68 122 60 122', '#ff2e88', -0.3]] : [])];
function person(id) {
  const c = SIBLINGS[id].colour, L = LOOK[id](c);
  const glasses = L.glasses ? '<path d="M38 46L57 45L55 58L41 58ZM66 45L84 47L80 58L67 58ZM57 48L66 48" fill="#ffffff55" stroke="#170a35" stroke-width="3"/>' : '';
  const brows = `<path d="M41 45L55 ${L.brow ? 42 : 45}M68 ${L.brow ? 42 : 45}L81 45" stroke="${INK}" stroke-width="3"/>`;
  const all = [...L.back, ...NECK, ...TOP(c, L.tie), ...FACE, ...EYES, ...L.front];
  return all.map(p).join('') + brows + glasses;
}
const CHAIR = [['34 30 86 30 84 74 36 74', '#8a86a0', 0.1], ['34 30 86 30 36 74', '#8a86a0', 0.35], ['28 74 92 74 98 86 22 86', '#8a86a0', -0.1], ['28 86 36 86 34 122 28 122', '#8a86a0', -0.4], ['84 86 92 86 92 122 86 122', '#8a86a0', -0.55]].map(p).join('');
// You, if anyone looked.
const LIGHT = [['60 14 28 52 60 46', '#ffe14a', 0.6], ['60 14 92 52 60 46', '#ffe14a', 0.25], ['28 52 60 100 60 46', '#ffe14a', 0], ['92 52 60 100 60 46', '#ffe14a', -0.3]].map(p).join('');
const inner = (id, gone) => (id === 'you' ? LIGHT : gone ? CHAIR : person(id));
// The close-up: nothing but the eyes, the width of the screen.
export function eyes(id) {
  const box = document.createElement('div'); box.className = 'eyes'; box.dataset.id = id; box.setAttribute('aria-hidden', 'true'); const c = SIBLINGS[id].colour;
  box.innerHTML = `<svg viewBox="22 37 78 21" preserveAspectRatio="xMidYMid slice"><polygon points="-60 0 60 0 20 80 -60 80" fill="${shade(c, 0.12)}"/><polygon points="60 0 180 0 180 80 20 80" fill="${shade(c, -0.25)}"/>${person(id)}<clipPath id="open-eyes"><polygon points="41.4 49.2 54.5 46.9 53.4 54.4 43.7 55.4"/><polygon points="67.5 46.9 80.6 49.2 78.3 55.4 68.6 54.4"/></clipPath><g clip-path="url(#open-eyes)"><g class="lids"><polygon points="40 40 56 40 56 49.5 40 50" fill="${shade(SKIN, -0.12)}"/><polygon points="66 40 82 40 82 50 66 49.5" fill="${shade(SKIN, -0.38)}"/></g></g></svg>`; return box;
}
export function portrait(id, gone = false) {
  const box = document.createElement('span'); box.className = `face${gone ? ' gone' : ''}`; box.dataset.id = id; box.setAttribute('aria-hidden', 'true');
  box.innerHTML = `<svg viewBox="0 0 120 122">${inner(id, gone)}</svg>`; return box;
}
// The house, cut open: one room each, and a light in the attic that nobody mentions.
export function house(present = IDS) {
  const box = document.createElement('div'); box.className = 'house'; box.setAttribute('aria-hidden', 'true'); let s = '';
  s += '<polygon points="330 6 40 150 330 120" fill="#ff2e88"/><polygon points="330 6 620 150 330 120" fill="#b3127a"/><polygon points="330 6 40 150 330 60" fill="#ff6aa9"/><polygon points="40 150 330 120 620 150" fill="#5a1a9e"/><polygon points="500 30 548 30 548 118 500 92" fill="#ff8a1f"/><polygon points="524 30 548 30 548 118 524 105" fill="#d45a00"/>';
  s += '<g class="lamp"><polygon points="330 66 300 98 330 122 360 98" fill="#fff6b0"/><polygon points="330 66 360 98 330 122" fill="#ffd21f"/></g><polygon points="62 150 598 150 598 482 62 482" fill="#170a35"/>';
  IDS.forEach((id, i) => {
    const x = 76 + (i % 3) * 173, y = 162 + Math.floor(i / 3) * 160, on = present.includes(id), c = on ? SIBLINGS[id].colour : '#4a4660', w = 162, h = 148, q = (pts, l) => `<polygon points="${pts}" fill="${shade(c, l)}"/>`;
    s += q(`${x} ${y} ${x + w} ${y} ${x + w * 0.4} ${y + h * 0.55}`, 0.42) + q(`${x} ${y} ${x + w * 0.4} ${y + h * 0.55} ${x} ${y + h}`, 0.22) + q(`${x + w} ${y} ${x + w} ${y + h} ${x + w * 0.4} ${y + h * 0.55}`, 0.08) + q(`${x} ${y + h} ${x + w} ${y + h} ${x + w * 0.4} ${y + h * 0.55}`, -0.2);
    s += `<svg class="${on ? 'in' : 'out'}" x="${x + 14}" y="${y + 13}" width="134" height="135" viewBox="0 0 120 122">${on ? `<g opacity=".35" transform="translate(5 3)"><polygon points="60 6 24 28 20 90 8 122 112 122 100 90 96 28" fill="#170a35"/></g>` : ''}${inner(id, !on)}</svg>`;
  });
  box.innerHTML = `<svg viewBox="30 0 600 486">${s}</svg>`; return box;
}
