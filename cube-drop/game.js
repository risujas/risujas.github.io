import * as THREE from 'three';
import { RoundedBoxGeometry } from './lib/RoundedBoxGeometry.js';
import { LEVELS, DIRS, parse, isWin, step, solve } from './levels.js?v=1';
import { sound } from './sound.js?v=1';

const $ = id => document.getElementById(id);
const INK = 0x25283a, ORANGE = 0xff6b2c;
const SKIES = ['#f3cf9f', '#f0b7a4', '#e8b4c8', '#c9b8e8', '#aebfee', '#a5d3ea', '#a3dccf', '#b9dca6', '#e6dc94', '#f2c48d', '#ecaab0', '#b9b5ea'];
const SIZE = 0.92, HALF = SIZE / 2, ROLL = 0.17;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const touch = matchMedia('(pointer: coarse)').matches;
const HINTS = {
  start: touch ? 'Roll the cube into the hole. Swipe to roll.' : 'Roll the cube into the hole. Use the arrow keys.',
  lid: 'This hole has a lid. Land the orange side on it to open it.',
  cracked: 'Cracked tiles fall once you roll off them. You can always undo.',
  stuck: 'No way through from here. Undo or restart.',
};

// ---------- scene ----------
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas: $('c'), antialias: true });
} catch (e) {
  $('hint').textContent = 'This game needs WebGL, which is turned off or missing in this browser.';
  throw e;
}
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
const scene = new THREE.Scene();
const sky = new THREE.Color(SKIES[0]), skyTo = new THREE.Color(SKIES[0]);
scene.background = sky;
const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 200);
scene.add(new THREE.HemisphereLight(0xffffff, 0xb9a6b8, 2.1));
const sun = new THREE.DirectionalLight(0xfff3e0, 2.2);
sun.position.set(-4, 9, 3);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.radius = 4;
sun.shadow.normalBias = 0.03;
Object.assign(sun.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: 1, far: 24 });
scene.add(sun);

const mat = (color, extra) => new THREE.MeshStandardMaterial({ color, roughness: 0.75, ...extra });
const tileMat = mat(0xfffaf2), crackMat = mat(0xeadfd6), inkMat = mat(INK, { roughness: 0.55 });
const orangeMat = mat(ORANGE, { roughness: 0.5 }), pitMat = new THREE.MeshBasicMaterial({ color: 0x1b1d2b }), capMat = mat(INK, { roughness: 0.5 });
const tileGeo = new RoundedBoxGeometry(0.96, 0.3, 0.96, 3, 0.05);
const shardGeo = new RoundedBoxGeometry(0.44, 0.24, 0.44, 2, 0.04);
const rimGeo = new THREE.BoxGeometry(0.97, 1.1, 0.05), linerGeo = new THREE.BoxGeometry(0.88, 1.08, 0.01);
const floorGeo = new THREE.BoxGeometry(0.88, 0.02, 0.88), doorGeo = new THREE.BoxGeometry(0.435, 0.07, 0.87);

const mesh = (geo, m, cast = true) => {
  const o = new THREE.Mesh(geo, m);
  o.castShadow = cast;
  o.receiveShadow = true;
  return o;
};

// The cube: a dark body with a thick cap, so the orange side shows from every angle.
const cube = new THREE.Group(), squash = new THREE.Group(), body = new THREE.Group();
const lower = mesh(new RoundedBoxGeometry(SIZE, SIZE - 0.2, SIZE, 4, 0.06), inkMat);
lower.position.y = -0.1;
const cap = mesh(new RoundedBoxGeometry(SIZE, 0.2, SIZE, 4, 0.06), capMat);
cap.position.y = HALF - 0.1;
body.add(lower, cap);
squash.add(body);
cube.add(squash);
scene.add(cube);

const board = new THREE.Group();
scene.add(board);

// ---------- particles ----------
const BITS = 70;
const bits = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), mat(0xffffff), BITS);
bits.frustumCulled = false;
const bitState = Array.from({ length: BITS }, () => ({ life: 0, max: 1, p: new THREE.Vector3(), v: new THREE.Vector3(), r: 0, size: 0, g: 9 }));
const dummy = new THREE.Object3D(), white = new THREE.Color(0xffffff);
for (let i = 0; i < BITS; i++) bits.setColorAt(i, white);
let nextBit = 0;
scene.add(bits);
function burst(x, z, n, { colors, up, out, size, gravity, life }) {
  for (let i = 0; i < n; i++) {
    const k = nextBit++ % BITS, b = bitState[k], a = (i / n) * Math.PI * 2 + Math.random();
    b.max = b.life = life * (0.7 + Math.random() * 0.6);
    b.p.set(x + Math.cos(a) * 0.45, 0.05, z + Math.sin(a) * 0.45);
    b.v.set(Math.cos(a) * out * (0.5 + Math.random()), up * (0.5 + Math.random()), Math.sin(a) * out * (0.5 + Math.random()));
    b.size = size * (0.6 + Math.random() * 0.8);
    b.g = gravity;
    bits.setColorAt(k, new THREE.Color(colors[i % colors.length]));
  }
  bits.instanceColor.needsUpdate = true;
}
function moveBits(dt) {
  bitState.forEach((b, i) => {
    if (b.life > 0) {
      b.life -= dt;
      b.v.y -= b.g * dt;
      b.p.addScaledVector(b.v, dt);
      b.r += dt * 6;
    }
    dummy.position.copy(b.p);
    dummy.rotation.set(b.r, b.r * 0.7, 0);
    dummy.scale.setScalar(b.life > 0 ? b.size * Math.min(1, (b.life / b.max) * 2) : 0);
    dummy.updateMatrix();
    bits.setMatrixAt(i, dummy.matrix);
  });
  bits.instanceMatrix.needsUpdate = true;
}

// ---------- small animation helper ----------
let tweens = [];
function tween(time, draw, done, delay = 0) {
  tweens.push({ t: -delay, time, draw, done });
}
const smooth = t => t * t * (3 - 2 * t);
const overshoot = t => 1 + 2.4 * (t - 1) ** 3 + 1.4 * (t - 1) ** 2;
function runTweens(dt) {
  for (const w of [...tweens]) {
    if (!tweens.includes(w)) continue; // cleared by a level change during this frame
    w.t += dt;
    if (w.t < 0) continue;
    const k = Math.min(1, w.t / w.time);
    w.draw(k);
    if (k === 1) {
      tweens = tweens.filter(o => o !== w);
      w.done?.();
    }
  }
}

// ---------- game state ----------
const store = {
  get: () => { try { return JSON.parse(localStorage.getItem('cube-drop')) || {}; } catch { return {}; } },
  set: v => { try { localStorage.setItem('cube-drop', JSON.stringify(v)); } catch { /* private mode */ } },
};
const saved = { level: 0, reached: 0, best: [], muted: false, ...store.get() };
let level = 0, cells, state, history = [], pieces = new Map(), busy = true, queued = [], shake = 0;
const held = { dir: null, since: 0 };
const goals = LEVELS.map(l => { const p = parse(l.map); return solve(p.cells, p.start).length; });

function place(s) {
  cube.position.set(s.x, 0, s.y);
  body.position.set(0, HALF, 0);
}

function makePiece(kind, x, y) {
  const g = new THREE.Group();
  g.position.set(x, 0, y);
  if (kind === '~') {
    for (const [i, [sx, sz]] of [[-1, -1], [1, -1], [-1, 1], [1, 1]].entries()) {
      const s = mesh(shardGeo, crackMat);
      s.position.set(sx * 0.24, -0.12 - (i % 3) * 0.015, sz * 0.24);
      s.rotation.y = [0.05, -0.04, -0.06, 0.03][i];
      s.userData = { home: s.position.clone(), turn: s.rotation.y, wait: i * 0.05 };
      g.add(s);
    }
  } else if (kind === 'O' || kind === 'X') {
    for (let i = 0; i < 4; i++) {
      const a = i * Math.PI / 2, w = mesh(rimGeo, tileMat, false), liner = mesh(linerGeo, inkMat, false);
      w.position.set(Math.sin(a) * 0.46, -0.55, Math.cos(a) * 0.46);
      liner.position.set(Math.sin(a) * 0.434, -0.57, Math.cos(a) * 0.434);
      w.rotation.y = liner.rotation.y = a;
      g.add(w, liner);
    }
    g.userData.floor = new THREE.Mesh(floorGeo, pitMat); // reads as darkness; removed when the cube drops through
    g.userData.floor.position.y = -1.08;
    g.add(g.userData.floor);
    if (kind === 'X') {
      g.userData.doors = [-1, 1].map(side => {
        const hinge = new THREE.Group(), door = mesh(doorGeo, orangeMat);
        hinge.position.set(side * 0.435, -0.045, 0);
        door.position.x = -side * 0.2175;
        hinge.add(door);
        g.add(hinge);
        return { hinge, side };
      });
    }
  } else {
    const t = mesh(tileGeo, tileMat);
    t.position.y = -0.15;
    g.add(t);
  }
  return g;
}

function load(n) {
  tweens = [];
  queued = [];
  busy = true;
  level = n;
  saved.level = n;
  saved.reached = Math.max(saved.reached, n);
  store.set(saved);
  const p = parse(LEVELS[n].map);
  cells = p.cells;
  state = p.start;
  history = [];
  board.clear();
  pieces.clear();
  for (const [key, kind] of cells) {
    const [x, y] = key.split(',').map(Number), g = makePiece(kind, x, y);
    pieces.set(key, g);
    board.add(g);
    g.position.y = -9;
    g.visible = false;
    tween(0.45, k => {
      g.visible = true;
      g.position.y = -5 * (1 - overshoot(k));
      g.scale.setScalar(Math.min(1, 0.2 + k));
    }, null, (x + y) * 0.045 + Math.random() * 0.06);
  }
  skyTo.set(SKIES[n % SKIES.length]);
  document.documentElement.style.setProperty('--bg', SKIES[n % SKIES.length]);
  frame();

  // Drop the cube in from above.
  place(state);
  body.quaternion.identity();
  squash.scale.set(1, 1, 1);
  cube.visible = false;
  if (n < 2) capMat.color.set(INK);
  const spin = new THREE.Vector3(1, 0, 0.6).normalize();
  tween(0.5, k => {
    cube.visible = true;
    cube.position.y = 11 * (1 - k * k);
    body.quaternion.setFromAxisAngle(spin, (1 - k) * -2.6);
  }, () => {
    cube.position.y = 0;
    body.quaternion.identity();
    sound.play('land');
    squish(0.3);
    dip(state, 0.16);
    if (!calm) shake = 0.12;
    burst(state.x, state.y, 12, { colors: ['#ffffff'], up: 1.2, out: 1.8, size: 0.09, gravity: 5, life: 0.5 });
    if (n >= 2) {
      const from = capMat.color.clone(), to = new THREE.Color(ORANGE);
      tween(0.3, k => capMat.color.lerpColors(from, to, k));
    }
    ready();
  }, 0.4);
  hud();
}

function squish(amount) {
  tween(0.32, k => {
    const s = Math.sin(k * Math.PI * 2.5) * (1 - k) * amount;
    squash.scale.set(1 + s * 0.5, 1 - s, 1 + s * 0.5);
  });
}
function dip(s, amount) {
  const g = pieces.get(`${s.x},${s.y}`), kind = cells.get(`${s.x},${s.y}`);
  if (kind === 'O' || kind === 'X') return;
  const y0 = g.position.y;
  tween(0.3, k => {
    const y = -Math.sin(k * Math.PI) * amount;
    g.position.y = y0 * (1 - k) + y;
    if (state === s) cube.position.y = y;
  });
}

function crumble(key) {
  for (const s of pieces.get(key).children) {
    const { home, turn, wait } = s.userData, a = Math.random() * 2 - 1, b = Math.random() * 2 - 1;
    s.userData.falling = true;
    tween(0.7, k => {
      if (!s.userData.falling) return;
      s.position.y = home.y - 9 * k * k;
      s.rotation.set(a * k * 4, turn, b * k * 4);
      s.scale.setScalar(1 - k * 0.6);
      s.visible = k < 1;
    }, null, 0.05 + wait);
  }
  sound.play('crumble');
}
function restore(key) {
  for (const s of pieces.get(key).children) {
    const { home, turn } = s.userData;
    s.userData.falling = false;
    s.visible = true;
    s.scale.setScalar(1);
    tween(0.18, k => {
      s.position.y = home.y - 1.5 * (1 - k);
      s.rotation.set(0, turn, 0);
    });
  }
}

const axis = new THREE.Vector3(), q0 = new THREE.Quaternion(), dq = new THREE.Quaternion();
const pivot = new THREE.Vector3(), arm = new THREE.Vector3();
function pose(dir, angle, slide) {
  const [dx, dz] = DIRS[dir];
  axis.set(dz, 0, -dx);
  dq.setFromAxisAngle(axis, angle);
  pivot.set(dx * HALF, 0, dz * HALF);
  arm.set(0, HALF, 0).sub(pivot).applyQuaternion(dq).add(pivot);
  body.position.set(arm.x + dx * slide, arm.y, arm.z + dz * slide);
  body.quaternion.copy(dq).multiply(q0);
}

function roll(dir, next, time, done) {
  busy = true;
  cube.position.y = 0;
  q0.copy(body.quaternion);
  tween(time, k => pose(dir, smooth(k) * Math.PI / 2, (1 - SIZE) * k), () => {
    state = next;
    place(state);
    done();
  });
}

function move(dir) {
  const next = step(cells, state, dir);
  if (!next) {
    busy = true;
    q0.copy(body.quaternion);
    sound.play('clunk', 0.5);
    tween(0.2, k => pose(dir, Math.sin(k * Math.PI) * 0.22, 0), () => {
      body.quaternion.copy(q0);
      place(state);
      ready();
    });
    hud();
    return;
  }
  const from = `${state.x},${state.y}`;
  history.push({ state, dir });
  if (next.gone !== state.gone) tween(0.01, () => {}, () => crumble(from), ROLL * 0.5);
  roll(dir, next, ROLL, () => {
    if (isWin(cells, state)) return win();
    const lid = cells.get(`${state.x},${state.y}`) === 'X';
    sound.play(lid ? 'clunk' : 'roll');
    squish(0.12);
    dip(state, 0.06);
    ready();
  });
  hud();
}

function undo() {
  const last = history.pop();
  if (!last) return ready();
  const back = { up: 'down', down: 'up', left: 'right', right: 'left' }[last.dir];
  if (last.state.gone !== state.gone) restore(`${last.state.x},${last.state.y}`);
  roll(back, last.state, 0.11, () => {
    sound.play('roll', 0.5);
    ready();
  });
  hud();
}

function win() {
  busy = true;
  const key = `${state.x},${state.y}`, hole = pieces.get(key), { x, y } = state;
  const moves = history.length;
  saved.best[level] = Math.min(saved.best[level] ?? Infinity, moves);
  saved.reached = Math.max(saved.reached, Math.min(level + 1, LEVELS.length - 1));
  store.set(saved);
  let wait = 0;
  hole.userData.floor.visible = false;
  queued = [];
  if (hole.userData.doors) {
    wait = 0.16;
    sound.play('roll');
    for (const { hinge, side } of hole.userData.doors)
      tween(0.12, k => { hinge.rotation.z = side * k * k * Math.PI * 0.5; }, null, wait - 0.06);
  }
  tween(0.01, () => {}, () => {
    sound.play('fall');
    sound.play('win');
    burst(x, y, 26, { colors: ['#ff6b2c', '#25283a', '#ffffff'], up: 4.5, out: 1.5, size: 0.12, gravity: 10, life: 0.9 });
  }, wait + 0.12);
  const q = body.quaternion.clone(), tilt = new THREE.Quaternion(), ax = new THREE.Vector3(1, 0.3, 0.5).normalize();
  tween(0.75, k => {
    cube.position.y = -13 * k * k;
    squash.scale.setScalar(1 - 0.06 * Math.min(1, k * 12)); // clear the rim
    // Stay upright inside the shaft, then tumble.
    tilt.setFromAxisAngle(ax, Math.max(0, k - 0.35) * 5);
    body.quaternion.copy(tilt).multiply(q);
  }, () => { cube.visible = false; }, wait);
  for (const [k2, g] of pieces) {
    const [px, py] = k2.split(',').map(Number), far = Math.hypot(px - x, py - y);
    tween(0.3, k => { g.scale.setScalar(Math.max(0.001, 1 - k * k)); g.position.y = -k * k * 1.5; }, null, wait + 0.6 + (k2 === key ? 0.3 : 0.25 - Math.min(0.25, far * 0.05)));
  }
  tween(0.01, () => {}, () => (level + 1 < LEVELS.length ? load(level + 1) : finish()), wait + 1.25);
  hud();
}

function finish() {
  const total = saved.best.reduce((a, b) => a + (b || 0), 0), least = goals.reduce((a, b) => a + b, 0);
  $('score').textContent = total === least
    ? `You used ${total} moves, the fewest possible.`
    : `Your best total is ${total} moves. It can be done in ${least}.`;
  $('end').classList.add('show');
  document.body.classList.add('ended');
  document.documentElement.dataset.state = 'end';
  $('again').focus({ preventScroll: true });
}

function ready() {
  busy = false;
  hud();
  const next = queued.shift();
  if (next) return act(next);
  if (held.dir && performance.now() - held.since > 260) act(held.dir);
}

function act(what) {
  if (document.body.classList.contains('ended')) return;
  if (busy) { if (queued.length < 2) queued.push(what); return; } // remember quick presses
  if (what === 'undo') undo(); else move(what);
}

function hud() {
  $('count').textContent = `${level + 1} / ${LEVELS.length}`;
  $('prev').disabled = level === 0;
  $('next').disabled = level >= saved.reached;
  $('undo').disabled = $('restart').disabled = history.length === 0;
  const stuck = !busy && !solve(cells, state);
  if (!busy) {
    $('undo').classList.toggle('call', stuck);
    $('hint').textContent = stuck ? HINTS.stuck : HINTS[LEVELS[level].hint] || '';
  } else if (history.length === 0) {
    $('undo').classList.remove('call');
    $('hint').textContent = HINTS[LEVELS[level].hint] || '';
  }
  Object.assign(document.documentElement.dataset, { state: busy ? 'busy' : 'ready', level: level + 1, cell: `${state.x},${state.y}` });
}

// ---------- camera ----------
const YAW = 0.42, TILT = 0.92, look = new THREE.Vector3(), eye = new THREE.Vector3();
function frame() {
  const w = innerWidth, h = innerHeight;
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  const keys = [...cells.keys()].map(k => k.split(',').map(Number));
  const xs = keys.map(k => k[0]), ys = keys.map(k => k[1]);
  look.set((Math.min(...xs) + Math.max(...xs)) / 2, 0, (Math.min(...ys) + Math.max(...ys)) / 2);
  sun.position.set(look.x - 4, 9, look.z + 3);
  sun.target.position.copy(look);
  sun.target.updateMatrixWorld();
  eye.set(Math.sin(YAW) * Math.cos(TILT), Math.sin(TILT), Math.cos(YAW) * Math.cos(TILT));
  // Keep the board between the level counter and the buttons.
  const top = 84, bottom = Math.min(170, h * 0.34), limitY = (h - top - bottom) / h;
  camera.setViewOffset(w, h, 0, (bottom - top) / 2, w, h);
  const v = new THREE.Vector3();
  let near = 7, far = 60;
  for (let i = 0; i < 18; i++) {
    const d = (near + far) / 2;
    camera.position.copy(look).addScaledVector(eye, d);
    camera.lookAt(look);
    camera.clearViewOffset();
    camera.updateMatrixWorld();
    const fits = keys.every(([x, y]) => [-0.5, 0.5].every(a => [-0.5, 0.5].every(b => [-0.3, 1].every(c => {
      v.set(x + a, c, y + b).project(camera);
      return Math.abs(v.x) < 0.88 && Math.abs(v.y) < limitY;
    }))));
    if (fits) far = d; else near = d;
  }
  const d = Math.max(far, 11);
  camera.position.copy(look).addScaledVector(eye, d);
  camera.lookAt(look);
  camera.setViewOffset(w, h, 0, (bottom - top) / 2, w, h);
  camera.updateMatrixWorld();
  eye.copy(camera.position);
}

// ---------- input ----------
const KEYS = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', KeyW: 'up', KeyS: 'down', KeyA: 'left', KeyD: 'right' };
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const dir = KEYS[e.code];
  if (dir) e.preventDefault();
  if (e.repeat) return;
  sound.start();
  if (dir) {
    held.dir = dir;
    held.since = performance.now();
    act(dir);
  } else if (e.code === 'KeyZ' || e.code === 'Backspace') act('undo');
  else if (e.code === 'KeyR') restart();
  else if (e.code === 'KeyM') mute();
});
addEventListener('keyup', e => { if (KEYS[e.code] === held.dir) held.dir = null; });
addEventListener('blur', () => { held.dir = null; });

// A swipe rolls towards whichever board direction looks closest on screen.
function swipeDir(dx, dy) {
  const a = look.clone().project(camera);
  let best, score = -Infinity;
  for (const d in DIRS) {
    const b = new THREE.Vector3(look.x + DIRS[d][0], 0, look.z + DIRS[d][1]).project(camera);
    const sx = (b.x - a.x) * innerWidth, sy = (a.y - b.y) * innerHeight;
    const s = (sx * dx + sy * dy) / Math.hypot(sx, sy);
    if (s > score) { score = s; best = d; }
  }
  return best;
}
let finger = null;
$('c').addEventListener('pointerdown', e => {
  sound.start();
  finger = { id: e.pointerId, x: e.clientX, y: e.clientY, used: false };
});
addEventListener('pointermove', e => {
  if (!finger || e.pointerId !== finger.id || finger.used) return;
  const dx = e.clientX - finger.x, dy = e.clientY - finger.y;
  if (Math.hypot(dx, dy) < 26) return;
  finger.used = true; // one swipe, one roll
  act(swipeDir(dx, dy));
});
for (const n of ['pointerup', 'pointercancel']) addEventListener(n, e => { sound.start(); if (finger?.id === e.pointerId) finger = null; });

function restart() { if (history.length && !document.body.classList.contains('ended')) load(level); }
function mute() {
  saved.muted = !saved.muted;
  store.set(saved);
  sound.mute(saved.muted);
  $('sound').classList.toggle('muted', saved.muted);
}
const tap = (id, fn) => $(id).addEventListener('click', e => { sound.start(); if (e.detail) $(id).blur(); fn(); });
tap('undo', () => act('undo'));
tap('restart', restart);
tap('sound', mute);
tap('prev', () => load(level - 1));
tap('next', () => load(level + 1));
tap('again', () => {
  $('end').classList.remove('show');
  document.body.classList.remove('ended');
  load(0);
});
addEventListener('resize', frame);

// ---------- go ----------
sound.mute(saved.muted);
$('sound').classList.toggle('muted', saved.muted);
let then = performance.now();
renderer.setAnimationLoop(now => {
  const dt = Math.min(0.05, Math.max(0, (now - then) / 1000));
  then = now;
  runTweens(dt);
  moveBits(dt);
  sky.lerp(skyTo, 1 - Math.exp(-dt * 5));
  shake *= Math.exp(-dt * 14);
  camera.position.copy(eye);
  camera.position.y -= shake * Math.cos(now * 0.05);
  renderer.render(scene, camera);
});
load(Math.min(saved.level, LEVELS.length - 1));
