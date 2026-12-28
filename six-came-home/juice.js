// Everything here is feedback only: nothing in this file changes the rules.
import { HEAVY } from './paint.js';
import { SIBLINGS, IDS } from './content.js';
import { INK, WHITE, poly, ngon, star, bang, letters } from './poly.js';
import { W, H, R, DOOR_X } from './room.js';
const HOT = '#ff3d2f', SUN = '#ffe14a', SKY = '#19b8e8', JEWEL = Object.fromEntries(IDS.map(id => [id, SIBLINGS[id].colour]));
const quiet = matchMedia('(prefers-reduced-motion: reduce)');

export class Juice {
  constructor() { this.bits = []; this.words = []; this.rings = []; this.freeze = 0; this.shake = 0; this.flash = 0; this.punch = 0; this.sx = 1; this.sy = 1; this.kick = 0; this.trail = []; this.combo = 0; this.comboAge = 9; this.bangs = []; this.shots = 0; }
  burst(x, y, n, { color = INK, speed = 200, size = 5, up = 0, spread = 7, angle = 0, life = 0.6, fall = 500, shape = 'dot' } = {}) {
    if (quiet.matches) n = Math.ceil(n / 4);
    for (let i = 0; i < n; i++) { const a = angle + (Math.random() - 0.5) * spread, v = speed * (0.35 + Math.random() * 0.65); this.bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - up, r: size * (0.5 + Math.random() * 0.7), color: Array.isArray(color) ? color[i % color.length] : color, age: 0, life: life * (0.6 + Math.random() * 0.6), fall, shape, spin: Math.random() * 6 }); }
  }
  word(text, x, y, color = INK, size = 22) { this.words.push({ text, x: Math.max(70, Math.min(W - 70, x)), y: Math.max(80, y), color, size, age: 0 }); }
  ring(x, y, r, color, life = 0.4) { this.rings.push({ x, y, r, color, life, age: 0 }); }
  bang(text, x, y, size = 40, fill = SUN) { const half = size * (0.55 * text.length + 0.9) * 1.15; this.bangs.push({ text, x: Math.max(half, Math.min(W - half, x)), y: Math.max(110, Math.min(H - 110, y)), size, fill, age: 0, seed: ++this.shots }); this.bangs = this.bangs.slice(-4); }
  hear(e, s) {
    const { x, y } = s, foot = y + R * s.gdir;
    if (e.type === 'jump') { this.sx = 0.6; this.sy = 1.5; this.burst(x, foot, 8, { color: ['#ffc21f', '#ff8a1f'], speed: 140, size: 7, fall: 100 }); }
    if (e.type === 'land') { const k = Math.min(1, e.v / 700); this.sx = 1 + 0.8 * k; this.sy = 1 - 0.5 * k; this.burst(x, foot, 5 + k * 12, { color: ['#ffd9a0', '#ff8a1f', '#d43a9a'], speed: 210 * k, size: 8, up: 40 * s.gdir, fall: 200 }); if (e.what?.w) e.what.bump = 1; }
    if (e.type === 'pay') { this.combo = this.comboAge < 1.6 ? this.combo + 1 : 1; this.comboAge = 0; this.burst(x, y, 12, { color: [SKY, WHITE, SUN], speed: 250, size: 8, up: 60 }); this.word(s.on.hal ? `+${e.n}` : 'Kept', x, y - 30, WHITE, 24 + Math.min(20, this.combo * 4)); }
    if (e.type === 'near') { this.burst(e.x, e.y, 8, { color: [SUN, WHITE, HOT], speed: 300, size: 4, life: 0.35, fall: 0, shape: 'dash' }); this.ring(x, y, 44, WHITE, 0.25); if (s.near % 4 === 1) this.bang('Zing', e.x, e.y - 50, 22, WHITE); }
    if (e.type === 'hurt') { this.freeze = 0.1; this.shake = 1; this.flash = 1; this.burst(x, y, 30, { color: [INK, WHITE, HOT, SUN], speed: 460, size: 12, life: 0.9 }); this.ring(x, y, 140, WHITE, 0.45); this.bang('Pow!', x + 40, y - 95, 42, HOT); if (s.nerve === 1) this.word('One more and that’s it', x, y - 40, WHITE, 26); }
    if (e.type === 'floor') this.burst(x, s.floorY, 28, { color: [HOT, '#ff8a1f', '#ffc21f'], speed: 520, size: 13, angle: -Math.PI / 2, spread: 1.6, life: 1, fall: 1100 });
    if (e.type === 'shout') { this.kick = 1; this.shake = Math.max(this.shake, 0.18); this.burst(DOOR_X - 44, s.mouthY, 9, { color: [WHITE, HOT, SUN], speed: 320, angle: Math.PI, spread: 1, size: 8, fall: -40 }); }
    if (e.type === 'speak') { this.freeze = 0.12; this.shake = Math.max(this.shake, 0.8); this.punch = 1; this.bang(e.bad ? 'Click' : 'Bang!', x + 90, y - 120, e.bad ? 34 : 60, e.bad ? '#b8b4c8' : SUN); for (const b of e.cleared ?? []) this.burst(b.x, b.y, 12, { color: [WHITE, '#ffb8d2', '#c4003f'], speed: 300, size: 10 }); }
    if (e.type === 'slam') { this.shake = 1.1; this.freeze = 0.06; this.burst(DOOR_X, s.mouthY, 34, { color: ['#8b2bff', SUN, INK], speed: 460, size: 14 }); this.bang('Blam!', DOOR_X - 60, s.mouthY - 20, 52, '#ff8a1f'); }
    if (e.type === 'card') { const t = { '♣': 'Lucky jump', '♦': 'Paid out', '♥': 'Healed', '♠': 'Hold on' }[e.suit]; this.burst(x, y, 20, { color: [WHITE, '#d4143f', INK, JEWEL.teo], speed: 320, size: 10, up: 120, shape: 'card' }); this.word(`${e.suit} ${t}`, x, y - 56, WHITE, 28); }
    if (e.type === 'flip') { this.shake = 0.8; this.punch = 1; this.ring(x, y, 600, WHITE, 0.7); }
    if (e.type === 'arrive' && !s.without) { this.burst(x, y, 80, { color: IDS.filter(id => s.on[id]).map(id => JEWEL[id]).concat(WHITE, SUN), speed: 720, size: 15, up: 160, life: 1.4 }); this.ring(x, y, 700, SUN, 0.9); }
    if (e.type === 'broken') { this.freeze = 0.35; this.shake = 1.7; this.burst(x, y, 80, { color: [SUN, WHITE, '#ff8a1f', INK], speed: 680, size: 17, life: 1.5 }); }
  }
  tick(dt, s) {
    this.shake = Math.max(0, this.shake - dt * 3.2); this.flash = Math.max(0, this.flash - dt * 6); this.punch = Math.max(0, this.punch - dt * 5); this.kick = Math.max(0, this.kick - dt * 6); this.comboAge += dt;
    const k = 1 - Math.exp(-dt * 14); this.sx += (1 - this.sx) * k; this.sy += (1 - this.sy) * k;
    for (const b of this.bits) { b.age += dt; b.vy += b.fall * dt; b.x += (b.vx - s.scroll * 0.4) * dt; b.y += b.vy * dt; b.spin += dt * 9; }
    for (const w of this.words) { w.age += dt; w.y -= 46 * dt; } for (const r of this.rings) r.age += dt; for (const b of this.bangs) b.age += dt; this.bangs = this.bangs.filter(b => b.age < 0.75);
    for (const p of s.platforms) if (p.bump) p.bump = Math.max(0, p.bump - dt * 5);
    this.bits = this.bits.filter(b => b.age < b.life).slice(-420); this.words = this.words.filter(w => w.age < 0.95); this.rings = this.rings.filter(r => r.age < r.life);
    this.trail.push([s.x, s.y]); for (const p of this.trail) p[0] -= s.scroll * dt * 0.6; if (this.trail.length > 16) this.trail.shift();
  }
  drawTrail(c) { this.trail.forEach(([x, y], i) => { const k = i / this.trail.length; c.globalAlpha = k * 0.55; poly(c, ngon(4, x, y, 15 * k), i % 2 ? '#ffe14a' : '#ff8a1f'); }); c.globalAlpha = 1; }
  draw(c) {
    for (const r of this.rings) { const k = r.age / r.life, q = ngon(8, r.x, r.y, r.r * (1 - (1 - k) ** 3), k); c.globalAlpha = 1 - k; c.strokeStyle = r.color; c.lineWidth = 8 * (1 - k) + 1; c.beginPath(); c.moveTo(q[0], q[1]); for (let i = 2; i < q.length; i += 2) c.lineTo(q[i], q[i + 1]); c.closePath(); c.stroke(); }
    for (const b of this.bits) {
      const k = 1 - b.age / b.life; c.globalAlpha = Math.min(1, k * 2); c.save(); c.translate(b.x, b.y);
      if (b.shape === 'dash') { c.rotate(Math.atan2(b.vy, b.vx)); poly(c, [-15 * k, 0, 0, -2.5, 15 * k, 0, 0, 2.5], b.color); } else if (b.shape === 'card') { c.rotate(b.spin); c.scale(1, Math.cos(b.spin * 1.3)); poly(c, [-b.r * 0.6, -b.r, b.r * 0.6, -b.r, b.r * 0.6, b.r, -b.r * 0.6, b.r], b.color); } else { c.rotate(b.spin); poly(c, [-b.r * k, b.r * 0.5 * k, b.r * k, b.r * 0.7 * k, b.r * 0.1, -b.r * k], b.color); }
      c.restore();
    }
    c.textAlign = 'center'; c.lineJoin = 'miter'; c.miterLimit = 3;
    for (const w of this.words) { const pop = w.age < 0.12 ? 0.5 + w.age * 6 : Math.max(1, 1.22 - (w.age - 0.12) * 2); c.globalAlpha = Math.min(1, (0.95 - w.age) * 4); c.save(); c.translate(w.x, w.y); c.scale(pop, pop); c.font = `900 ${w.size}px ${HEAVY}`; c.strokeStyle = INK; c.lineWidth = 8; c.strokeText(w.text, 0, 0); c.fillStyle = w.color; c.fillText(w.text, 0, 0); c.restore(); }
    for (const b of this.bangs) {
      const pop = quiet.matches ? 1 : b.age < 0.07 ? 0.3 + b.age * 14 : Math.max(1, 1.28 - (b.age - 0.07) * 3), w = b.size * (0.55 * b.text.length + 0.9), h = b.size * 1.6;
      c.save(); c.globalAlpha = Math.min(1, (0.75 - b.age) * 7); c.translate(b.x, b.y); c.rotate(b.seed % 2 ? -0.09 : 0.08); c.scale(pop, pop);
      poly(c, star(6, 7, w, h, b.seed), INK); poly(c, star(0, 0, w * 1.05, h * 1.05, b.seed), INK); poly(c, star(0, 0, w * 0.97, h * 0.96, b.seed), b.fill); poly(c, star(0, 0, w * 0.76, h * 0.74, b.seed + 3), b.fill === WHITE ? SUN : WHITE);
      letters(c, b.text, 0, b.size / 2, b.size, b.fill === WHITE || b.fill === SUN ? HOT : b.fill, INK); c.restore();
    }
    c.globalAlpha = 1; if (this.flash > 0 && !quiet.matches) { c.fillStyle = `rgba(255,255,255,${this.flash * 0.4})`; c.fillRect(0, 0, W, H); }
  }
}

// --- At the table ----------------------------------------------------------
const layer = document.createElement('div'); layer.className = 'juice'; layer.setAttribute('aria-hidden', 'true'); document.body.append(layer);
export function scatter(el, kind, n = 16) {
  if (quiet.matches || !el) return;
  const box = el.getBoundingClientRect(), x = box.left + box.width / 2, y = box.top + box.height / 2;
  for (let i = 0; i < n; i++) {
    const b = document.createElement('i'); b.className = kind; b.style.left = `${x}px`; b.style.top = `${y}px`; layer.append(b);
    const a = Math.random() * 6.3, d = 50 + Math.random() * 120, dx = Math.cos(a) * d, dy = Math.sin(a) * d - 60, r = Math.random() * 720 - 360;
    b.animate([{ transform: 'translate(-50%,-50%) scale(1)' }, { transform: `translate(${dx}px,${dy}px) rotate(${r}deg) scale(1)`, offset: 0.45, easing: 'ease-in' }, { transform: `translate(${dx * 1.3}px,${dy + 190}px) rotate(${r * 2}deg) scale(.5)`, opacity: 0 }], { duration: 650 + Math.random() * 450, easing: 'cubic-bezier(.1,.8,.3,1)' }).onfinish = () => b.remove();
  }
}
export function jolt(el, size = 8) {
  if (quiet.matches || !el) return;
  el.animate([0, 1, -0.8, 0.6, -0.35, 0.15, 0].map((k, i) => ({ transform: `translate(${k * size}px,${(i % 2 ? -1 : 1) * k * size * 0.5}px)` })), { duration: 320 });
}
export function shout(text, bad) {
  const b = document.createElement('div'); b.className = `shout${bad ? ' bad' : ''}`; b.innerHTML = bang(text, bad); layer.append(b);
  const still = quiet.matches;
  b.animate(still ? [{ opacity: 1 }, { opacity: 0 }] : [{ transform: 'translate(-50%,-50%) scale(3) rotate(-14deg)', opacity: 0 }, { transform: 'translate(-50%,-50%) scale(.92) rotate(-6deg)', opacity: 1, offset: 0.16 }, { transform: 'translate(-50%,-50%) scale(1.03) rotate(-6deg)', opacity: 1, offset: 0.26 }, { transform: 'translate(-50%,-50%) scale(1) rotate(-6deg)', opacity: 1, offset: 0.7 }, { transform: 'translate(-50%,-50%) scale(1.1) rotate(-4deg)', opacity: 0 }], { duration: 850 }).onfinish = () => b.remove();
}
export function chill(el) {
  if (quiet.matches || !el) return;
  jolt(el, 12); el.animate([{ filter: 'none' }, { filter: 'saturate(0) brightness(.6)', offset: 0.2 }, { filter: 'none' }], { duration: 900 });
}
