// A room, as remembered. Fixed-step simulation with no drawing, so tests can play it.
import { has, holds } from './rules.js';

export const W = 960, H = 540, DT = 1 / 60, BEAT = 0.5, CEILING = 44, DURATION = 40;
export const DOOR_X = 890, R = 11;
// What came through the door. Kept short enough to read in flight.
const SAID = ['NO', 'NEVER', 'STOP', 'FINE', 'YOU', 'WHY', 'OUT', 'LIAR', 'QUIET', 'AGAIN', 'GO', 'LEAVE'];
const RUN = 330, SCROLL = 150, GRAVITY = 1500, JUMP = 620;

function rng(seed) {
  let s = seed | 0;
  return () => {
    let t = (s = (s + 0x6d2b79f5) | 0);
    t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export class Room {
  constructor(g, { seed = 1, ghost = null, without = false, duration = DURATION } = {}) {
    this.rand = rng(seed); this.ghost = ghost; this.without = without; this.duration = duration;
    this.on = Object.fromEntries(['pip', 'ivo', 'mina', 'ruth', 'teo', 'hal'].map(id => [id, has(g, id)]));
    this.rule = Object.fromEntries(['footing', 'metrical', 'shuffled', 'load', 'punctual', 'reply', 'tariff', 'contempt', 'futures', 'jeopardy'].map(b => [b, holds(g, b)]));
    this.rough = g.rough; this.photos = g.photos; this.evening = g.evening;
    this.floorY = this.rough ? 458 : 496; this.scroll = SCROLL * (this.rough ? 1.2 : 1);
    this.t = 0; this.frame = 0; this.cam = 0; this.beat = 0;
    this.x = 220; this.y = 300; this.vx = 0; this.vy = 0; this.gdir = 1;
    this.ground = null; this.coyote = 0; this.buffer = 0;
    this.nerve = 3; this.hits = 0; this.safe = 1.5; this.gained = 0; this.near = 0;
    this.speakWait = 0; this.shut = 0; this.mouthY = 240; this.aimed = 0; this.nextShout = 3; this.warn = false;
    this.platforms = []; this.words = []; this.finds = []; this.trail = []; this.events = [];
    this.edge = 0; this.lastY = 400; this.findEdge = 700; this.held = {}; this.ignored = 0;
    this.done = false; this.broken = false;
    if (this.on.pip) { this.addPlatform(0, 760, 400); this.y = 400 - R; }
    this.grow();
  }
  emit(type, data) { this.events.push({ type, ...data }); }
  addPlatform(x, w, y) {
    const p = { x, w, y: Math.min(y, this.floorY - 60), h: 16, suit: null, used: false, gone: 0 };
    if (this.rule.shuffled && x > 0) p.suit = '♣♦♥♠'[Math.floor(this.rand() * 4)];
    this.platforms.push(p); this.edge = x + w; this.lastY = p.y; return p;
  }
  grow() {
    const ahead = this.cam + W + 200, r = this.rand;
    while (this.on.pip && this.edge < ahead) {
      const gap = 50 + this.evening * 4 + r() * (40 + this.evening * 5), w = 160 - this.evening * 4 + r() * 120;
      let y = this.lastY + (r() * 2 - 1) * 70;
      if (y < 230) y = 230 + r() * 40; if (y > 430) y = 430 - r() * 40;
      const p = this.addPlatform(this.edge + gap, w, y);
      if (r() < (this.on.ivo ? 0.34 : 0.17) * (this.rule.load ? 2 : 1)) this.finds.push({ x: p.x + w * r(), y: p.y - 35 - r() * 60 });
    }
    while (!this.on.pip && this.findEdge < ahead) {
      this.finds.push({ x: this.findEdge, y: 90 + r() * (this.floorY - 160) });
      this.findEdge += (this.on.ivo ? 800 : 1500) * (0.7 + r() * 0.6);
    }
  }
  hurt() {
    if (this.safe > 0 || this.without) return;
    this.nerve--; this.hits++; this.safe = 2; this.emit('hurt');
    if (this.nerve <= 0) { this.broken = this.done = true; this.emit('broken'); }
  }
  pay(n) { this.gained += n; this.emit('pay', { n }); }
  shout() {
    if (this.shut > 0) return;
    const kinds = this.evening < 2 ? 2 : 3, k = this.aimed++ % kinds, more = this.rule.tariff ? 1.5 : 1, y0 = this.mouthY;
    const add = (a, v) => this.words.push({ x: DOOR_X - 30, y: y0, vx: Math.cos(a) * v, vy: Math.sin(a) * v, near: false, ours: false, text: SAID[Math.floor(this.rand() * SAID.length)] });
    const aim = Math.atan2(this.y - y0, this.x - DOOR_X + 30), v = 150 + this.evening * 6;
    if (k === 0) { const n = Math.round(3 * more); for (let i = 0; i < n; i++) add(aim + (i - (n - 1) / 2) * 0.2, v); }
    if (k === 1) { const n = Math.round(3 * more); for (let i = 0; i < n; i++) { add(Math.PI, v); this.words.at(-1).y = 90 + ((i + this.rand() * 0.6) * (this.floorY - 130)) / n; } }
    if (k === 2) { const n = Math.round(6 * more); for (let i = 0; i < n; i++) add(Math.PI - 1 + (2 * i) / (n - 1), v * 0.85); }
    this.emit('shout');
  }
  speak() {
    if (!this.on.ruth || this.speakWait > 0) return;
    const phase = (this.t % BEAT) / BEAT, onBeat = phase < 0.28 || phase > 0.72;
    const strict = this.rule.contempt && this.on.mina;
    this.speakWait = 4;
    if (strict && !onBeat) { this.emit('speak', { reach: 0, bad: true }); this.hurt(); return; }
    const reach = strict ? 2000 : this.rule.reply ? 190 : 120;
    const near = b => !b.ours && Math.hypot(b.x - this.x, b.y - this.y) <= reach;
    this.emit('speak', { reach, cleared: this.words.filter(near).map(b => ({ x: b.x, y: b.y })) });
    this.words = this.words.filter(b => {
      if (!near(b)) return true;
      if (!this.rule.reply) return false;
      const a = Math.atan2(this.mouthY - b.y, DOOR_X - b.x); b.ours = true; b.vx = Math.cos(a) * 520; b.vy = Math.sin(a) * 520; return true;
    });
  }
  land(what, y) {
    if (Math.abs(this.vy) > 160) this.emit('land', { v: Math.abs(this.vy), what });
    this.y = y; this.vy = 0; this.ground = what; this.coyote = 0.1; }
  card(p) {
    if (!p.suit || p.used) return;
    p.used = true; this.emit('card', { suit: p.suit });
    if (p.suit === '♣') { this.vy = -820 * this.gdir; this.hop = false; this.ground = null; this.coyote = 0; }
    if (p.suit === '♦') this.pay(2);
    if (p.suit === '♥') this.nerve = Math.min(3, this.nerve + 1);
    if (p.suit === '♠') p.gone = 0.55;
  }
  step(input = {}) {
    if (this.done) return;
    const pressed = k => input[k] && !this.held[k];
    if (this.without) for (const k in input) if (pressed(k)) this.ignored++;
    this.t += DT; this.frame++; this.cam += this.scroll * DT;
    for (const k of ['safe', 'speakWait', 'shut', 'coyote', 'buffer']) this[k] = Math.max(0, this[k] - DT);
    const beat = Math.floor(this.t / BEAT + 1e-6), newBeat = beat !== this.beat; this.beat = beat;
    if (newBeat && this.on.mina) this.emit('beat', { n: beat });
    this.mouthY = 240 + Math.sin(this.t * 0.55) * 130;
    this.grow();
    if (!this.without) {
      if (pressed('jump')) this.buffer = 0.12;
      if (pressed('speak')) this.speak();
      this.move(input, newBeat, beat);
    }
    this.held = { ...input };
    if (this.done) return;
    this.shouting(newBeat, beat);
    if (this.done) return;
    for (const p of this.platforms) if (p.gone > 0 && (p.gone -= DT) <= 0) p.gone = -1;
    this.platforms = this.platforms.filter(p => p.gone >= 0 && p.x + p.w > this.cam - 80);
    if (!this.without) this.collect();
    if (this.t >= this.duration) { this.done = true; this.emit('arrive'); }
  }
  move(input, newBeat, beat) {
    const ax = (input.right ? 1 : 0) - (input.left ? 1 : 0), ay = (input.down ? 1 : 0) - (input.up || input.jump ? 1 : 0);
    if (this.on.pip) {
      if (this.rule.metrical && newBeat && beat % 16 === 0) { this.gdir *= -1; this.ground = null; this.coyote = 0; this.emit('flip'); }
      const dir = this.gdir, load = this.rule.load ? 1 - Math.min(0.2, (this.photos + this.gained) * 0.012) : 1;
      // Speeds are relative to the house; the view moves, so standing still drifts you left.
      this.vx += (ax * RUN - this.vx) * Math.min(1, DT * 14);
      if (this.ground?.vx !== undefined) this.x += this.ground.dx || 0; else this.x -= this.scroll * DT;
      this.x += this.vx * DT;
      if (this.buffer > 0 && this.coyote > 0) { this.vy = -JUMP * load * dir; this.buffer = this.coyote = 0; this.ground = null; this.hop = true; this.emit('jump'); }
      if (this.vy * dir >= 0) this.hop = false;
      if (this.hop && !input.jump && this.vy * dir < -250) this.vy = -250 * dir; // only a jump can be cut short, never a bounce
      const before = this.y;
      if (this.ground && this.ground.vx !== undefined) this.y += this.ground.dy || 0;
      this.vy = Math.max(-900, Math.min(900, this.vy + GRAVITY * dir * DT)); this.y += this.vy * DT;
      this.ground = null;
      if (this.vy * dir >= 0) {
        for (const p of this.platforms) {
          const px = p.x - this.cam, face = dir > 0 ? p.y : p.y + p.h;
          if (p.gone < 0 || this.x < px - 6 || this.x > px + p.w + 6) continue;
          if ((before + R * dir - face) * dir <= 4 && (this.y + R * dir - face) * dir >= 0) { this.land(p, face - R * dir); this.card(p); break; }
        }
        if (this.rule.footing && !this.ground) for (const b of this.words) {
          const face = b.y - 12 * dir;
          if (b.ours || Math.abs(b.x - this.x) > 34) continue;
          if ((before + R * dir - face) * dir <= 9 && (this.y + R * dir - face) * dir >= 0) { this.land(b, face - R * dir); b.stood = true; break; }
        }
      }
      if (this.y < CEILING + R) { if (dir < 0) this.land({ ceiling: true }, CEILING + R); else { this.y = CEILING + R; this.vy = Math.max(0, this.vy); } }
      if (this.y > this.floorY - R) { this.y = this.floorY - R; this.emit('floor'); this.hurt(); this.vy = dir > 0 ? -820 : -200; this.hop = false; }
    } else {
      const thrust = 1100, drag = Math.exp(-2.6 * DT);
      this.vx = (this.vx + ax * thrust * DT) * drag; this.vy = (this.vy + ay * thrust * DT) * drag;
      this.x += this.vx * DT; this.y += this.vy * DT;
      if (this.y < CEILING + R) { this.y = CEILING + R; this.vy = Math.abs(this.vy) * 0.5; }
      if (this.y > this.floorY - R) { this.y = this.floorY - R; this.vy = -Math.abs(this.vy) * 0.5; }
    }
    this.x = Math.max(24, Math.min(DOOR_X - 90, this.x));
    this.trail.push([this.x, this.y]);
    if (this.ghost) {
      const g = this.ghost[this.frame - 1];
      if (g && this.t > 3 && Math.hypot(g[0] - this.x, g[1] - this.y) < R * 1.5) this.hurt();
    }
  }
  shouting(newBeat, beat) {
    if (!this.on.ivo) { this.words = []; return; }
    const every = (this.evening < 3 ? 8 : this.evening < 5 ? 6 : 5) - (this.rough ? 2 : 0);
    if (this.on.mina) {
      this.warn = beat >= 3 && beat % every === every - 1;
      if (newBeat && beat >= 4 && beat % every === 0) this.shout();
    } else if (this.t >= this.nextShout) { this.shout(); this.nextShout = this.t + every * BEAT * (0.4 + this.rand() * 1.1); }
    const phase = this.t % BEAT, pace = this.rule.punctual ? (phase < 0.14 ? BEAT / 0.14 : 0) : 1;
    for (const b of this.words) {
      b.dx = b.vx * DT * (b.ours ? 1 : pace); b.dy = b.vy * DT * (b.ours ? 1 : pace); b.x += b.dx; b.y += b.dy;
      if (b.ours) { if (Math.hypot(b.x - DOOR_X, b.y - this.mouthY) < 40) { b.dead = true; this.shut = 4; this.pay(1); this.emit('slam'); } continue; }
      if (this.without) continue;
      const d = Math.hypot((b.x - this.x) / 1.7, b.y - this.y); // words are wider than they are tall
      const under = this.rule.footing && this.on.pip && (b === this.ground || (b.y - this.y) * this.gdir > 6);
      if (d < 12 && !under) { if (this.safe <= 0) b.dead = true; this.hurt(); if (this.done) return; }
      else if (d < 44 && !b.near && this.safe <= 0) {
        b.near = true; this.near++; this.emit('near', { x: b.x, y: b.y });
        if (this.near % (this.rule.tariff ? 1 : 2) === 0) this.pay(1);
      }
    }
    this.words = this.words.filter(b => !b.dead && b.x > -40 && b.x < W + 40 && b.y > -40 && b.y < this.floorY + 10);
  }
  collect() {
    this.finds = this.finds.filter(o => {
      if (Math.hypot(o.x - this.cam - this.x, o.y - this.y) < 30) { this.pay(1); return false; }
      return o.x > this.cam - 60;
    });
  }
}
