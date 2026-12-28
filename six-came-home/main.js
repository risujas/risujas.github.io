import * as R from './rules.js';
import { SIBLINGS, IDS, TOPICS, ROOMS } from './content.js';
import { Room, W, H, DT, BEAT } from './room.js';
import { paint, scenery } from './paint.js';
import { portrait, eyes } from './portraits.js';
import { lettering } from './poly.js';
import * as audio from './audio.js';
import { Juice, scatter, jolt, shout, chill } from './juice.js';

const stage = document.querySelector('#stage'), bar = document.querySelector('#bar'), say = document.querySelector('#say'), sky = document.querySelector('#sky');
const params = new URLSearchParams(location.search), calm = matchMedia('(prefers-reduced-motion: reduce)');
const NTH = ['', 'First', 'Second', 'Third', 'Fourth', 'Last'], LABEL = { yes: 'Agrees', no: 'Disagrees', abstain: 'Undecided' }, LAST = { yes: 'Holding on', no: 'Ready to let go', abstain: 'Undecided' };
let g, cleanup = [], place = 1;

function h(tag, props = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v); else if (k === 'class') el.className = v; else if (k === 'html') el.innerHTML = v;
    else if (k in el && k !== 'list') el[k] = v; else el.setAttribute(k, v);
  }
  el.append(...kids.flat(9).filter(k => k !== null && k !== undefined && k !== false)); return el;
}
const button = (label, onclick, cls = '') => h('button', { type: 'button', class: cls, onclick }, label);
const later = (fn, ms) => { const id = setTimeout(fn, ms); cleanup.push(() => clearTimeout(id)); };
const listed = a => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a.at(-1)}`);
const name = id => SIBLINGS[id].name, has = id => R.has(g, id), counted = n => (has('hal') ? n : '?');
const inForce = () => g.agreed.filter(t => R.holds(g, t));

function show(cls, ...kids) {
  cleanup.forEach(f => f()); cleanup = [];
  stage.className = cls; kids.unshift(steps(cls)); stage.replaceChildren(...kids.flat(9).filter(Boolean)); drawBar(); drawSky(); scrollTo(0, 0);
  // Focus lands on the heading, never a button, so a key held during play cannot press anything here.
  const head = stage.querySelector('h1, h2'); if (head) { head.tabIndex = -1; head.focus({ preventScroll: true }); }
}
// Where you are in the sundown, on every screen of it.
const STEPS = { pick: 0, table: 1, standoff: 2, decide: 2, play: 3 }; let brief = false;
function steps(cls) {
  const at = brief ? 3 : STEPS[cls]; if (at === undefined || !g || g.evening > R.EVENINGS) return null;
  return h('ol', { class: 'steps', 'aria-label': 'This sundown' }, ['Pick a memory', 'Win them round', 'Standoff', 'Get across'].map((t, i) => h('li', { class: i === at ? 'now' : i < at ? 'done' : '', ...(i === at ? { 'aria-current': 'step' } : {}) }, t)));
}
const slab = (title, ...rest) => h('div', { class: 'slab' }, h('h2', {}, title), rest);
function drawSky() {
  if (stage.className.startsWith('play')) return;
  const w = innerWidth, k = Math.min(2, devicePixelRatio || 1); sky.width = w * k; sky.height = innerHeight * k; const c = sky.getContext('2d'); c.scale(k, k);
  c.fillStyle = '#170a35'; c.fillRect(0, 0, w, innerHeight); scenery(c, place, w, innerHeight, innerHeight * 0.94, { grey: g ? g.departed.length * 0.13 : 0, cam: place * 700 });
}
addEventListener('resize', drawSky);
function drawBar() {
  bar.hidden = !g; if (!g) return; audio.setEnabled(has('mina')); const count = (label, n) => h('span', {}, `${label} `, h('b', {}, String(counted(n))));
  bar.replaceChildren(h('span', {}, g.evening > R.EVENINGS ? 'After sundown' : `Sundown ${counted(g.evening)} of ${counted(R.EVENINGS)}`), count('Photographs', g.photos), count('Promises left', g.promises),
    has('mina') ? h('button', { type: 'button', 'aria-pressed': String(audio.isMuted()), onclick: () => { audio.setMuted(!audio.isMuted()); drawBar(); } }, audio.isMuted() ? 'Sound off' : 'Sound on') : h('span', { class: 'dim' }, 'No sound'));
}
function music() { let n = 0; audio.wind(0.35); const id = setInterval(() => { if (!document.hidden) audio.beat(n++, [], true); }, BEAT * 1000); cleanup.push(() => { clearInterval(id); audio.wind(0); }); }
const family = () => h('div', { class: 'family' }, IDS.map(id => portrait(id, g && !has(id))));

// --- Title -----------------------------------------------------------------
function title() {
  g = null; place = 1;
  show('title', h('h1', { 'aria-label': 'Six Came Home', html: lettering(['Six came', 'home'], ['#ffffff', '#ffe14a', '#ffffff', '#ffffff', '#19e0f0', '#ffffff', '#ffe14a', '#ffffff', '#ffffff']) }),
    h('div', { class: 'slab' }, h('p', { class: 'lede' }, 'Six siblings are back at the house they grew up in, and they can’t agree on anything. You’re the one who keeps the peace.'), h('p', {}, 'Settle their arguments. Survive their memories. Don’t let them all ride out.'), h('div', { class: 'row' },
      ['Start', 'Skip the introduction'].map((label, i) => button(label, () => { audio.wake(); g = R.newGame(params.has('seed') ? Number(params.get('seed')) : Date.now()); if (params.has('debug')) window.game = { get g() { return g; }, R }; i ? evening() : intro(); }, i ? '' : 'main')))),
    h('div', { class: 'family' }, IDS.map(id => h('figure', {}, portrait(id), h('figcaption', {}, h('b', {}, name(id)), h('span', {}, SIBLINGS[id].recalls))))));
}

// --- What the game is, before it starts ------------------------------------
function demo() { // A place playing itself, so the first look at one isn't a surprise.
  const cv = h('canvas', { width: W, height: H, role: 'img', 'aria-label': 'A small light jumps between ledges over burning ground, while words fly out of a doorway' }), c = cv.getContext('2d'); let room, fx, last = 0, acc = 0, raf;
  const reset = () => { room = new Room(g, { seed: 12 }); fx = Object.assign(new Juice(), { spoken: null, calm: calm.matches, newTopic: null }); }; reset();
  const step = () => { const p = room.ground, jump = !!p && p.x + p.w - room.cam - room.x < 46; room.nerve = 3; room.step({ jump, right: !p && room.x < 420, left: !!p && room.x > 240 }); room.events.splice(0).forEach(e => fx.hear(e, room)); };
  if (calm.matches) { while (room.t < 4.2) step(); fx = Object.assign(new Juice(), { calm: true }); paint(c, room, fx); return cv; }
  const loop = now => { raf = requestAnimationFrame(loop); const dt = Math.min(0.1, (now - (last || now)) / 1000); last = now; acc += dt; while (acc >= DT) { acc -= DT; step(); } fx.tick(dt, room); if (room.t > 14) reset(); c.setTransform(1, 0, 0, 1, 0, 0); paint(c, room, fx); };
  raf = requestAnimationFrame(loop); return Object.assign(cv, { stop: () => cancelAnimationFrame(raf) });
}
const INTRO = [
  () => [family(), 'You keep the peace in this house', 'Six siblings have come home for a funeral. The railway wants to buy the place, and they have five sundowns to decide whether to let it go.', 'They’ve never agreed on anything. When it gets heated, you’re the one who steps in. You always have been.'],
  () => [h('div', { class: 'preview' }, eyes('ivo'), h('p', {}, '“Nobody ever shouted in this house.”'), h('span', { class: 'chip' }, 'That’s not true')), 'First, you settle an argument', 'Each sundown, pick one memory for them to agree on and win enough of them round.', 'Then it’s a standoff. If somebody says something that isn’t true, call it before the time runs out. Get it right and they come round. Get it wrong and they pull away.'],
  () => [demo(), 'Then, you live through the memory', 'You’re the small light. Get across until the sun goes down.', 'Everyone remembers it differently: Pip never touched the ground, Ivo hid from the shouting, Mina heard music. You get all of it at once. Whatever they agree on changes how the next place works.'],
  () => [h('div', { class: 'family' }, IDS.map(id => portrait(id, id === 'mina' || id === 'pip'))), 'Don’t push them too far', 'Anyone who loses patience rides out, and takes their part of the game along. Lose Mina and there’s no music. Lose Pip and there’s no jumping.', 'Get as many of them as you can to the last sundown. Then they decide.'],
];
function intro(n = 0) {
  const [pic, head, lede, more] = INTRO[n](), end = n === INTRO.length - 1; place = n + 1;
  show('intro', h('div', { class: 'pic' }, pic), slab(head, h('p', { class: 'lede' }, lede), h('p', {}, more), h('div', { class: 'row' }, button(end ? 'Begin the first sundown' : 'Next', () => (end ? evening() : intro(n + 1)), 'main'), n ? button('Back', () => intro(n - 1)) : null, end ? null : button('Skip', evening), h('span', { class: 'dim' }, `${n + 1} of ${INTRO.length}`))));
  if (pic.stop) cleanup.push(pic.stop); music();
}

// --- At the table ----------------------------------------------------------
function evening() {
  if (!R.here(g).length) return finale();
  if (g.evening > R.EVENINGS) return reveal();
  place = g.evening; const topics = R.draft(g), sealed = !has('teo'), room = ROOMS[g.evening];
  const intro = [h('p', { class: 'lede' }, room.line)];
  if (!topics.length) { show('note', slab(`${NTH[g.evening]} sundown. ${room.name}`, intro, h('p', {}, 'There’s nothing left that any two of them could agree on. They sit there anyway.'), button('Go on', () => briefing(null), 'main'))); return music(); }
  show('pick', slab(`${NTH[g.evening]} sundown. ${room.name}`, intro, h('p', {}, sealed ? 'Teo isn’t here to change the subject. They’ll talk about whatever comes up.' : 'Pick the memory you want the family to agree on. If you win the argument, it changes how the place plays.')),
    h('div', { class: 'topics' }, topics.map(t => { const by = TOPICS[t].by; return h('button', { type: 'button', class: 'topic', style: `--a:${SIBLINGS[by[0]].colour};--b:${SIBLINGS[by[1]].colour}`, onclick: () => persuade(t, sealed) }, h('span', { class: 'pair' }, by.map(id => portrait(id))), h('strong', {}, sealed ? 'Whatever comes up' : `“${TOPICS[t].title}”`), h('span', {}, sealed ? 'You’ll know what it means once it’s settled.' : TOPICS[t].effect), h('small', {}, `${name(by[0])} and ${name(by[1])} both remember this`)); })), agreements());
  music();
}
const agreements = () => g.agreed.length ? h('section', { class: 'agreed' }, h('h3', {}, 'What the family agrees on'), h('ul', {}, g.agreed.map(t => h('li', { class: R.holds(g, t) ? '' : 'struck' }, h('b', {}, TOPICS[t].title), R.holds(g, t) ? `. ${TOPICS[t].effect}` : `. ${name(TOPICS[t].by.find(id => !has(id)))} left, so nobody can say.`)))) : null;

function card(m, id, redraw, last) {
  const S = SIBLINGS[id]; if (!has(id)) return h('li', { class: 'sib gone' }, portrait(id, true), h('b', {}, S.name), h('small', {}, 'Gone'));
  const v = R.vote(g, m, id), l = R.lean(g, m, id), known = has('hal'), words = (last ? LAST : LABEL)[v];
  const act = (label, kind, fn, off, why) => h('button', { type: 'button', disabled: off, 'aria-label': `${label}: ${S.name}. ${why}`, title: why, 'data-act': `${id}-${kind}`, onclick: () => { if (fn(g, m, id)) { audio.sfx[kind === 'photo' ? 'pay' : kind](); say.textContent = known ? `${S.name}: ${(last ? LAST : LABEL)[R.vote(g, m, id)]}, patience ${g.siblings[id].patience}` : `${S.name} says nothing.`; redraw(`${id}-${kind}`); react(id, kind); } } }, label);
  return h('li', { 'data-id': id, class: `sib ${known ? v : 'unknown'}`, style: `--c:${S.colour}` }, portrait(id), h('b', {}, S.name), h('small', {}, S.who), h('span', { class: 'stance' }, known ? (m.sure[id] ? `${words}, for sure` : words) : 'Says nothing'),
    known ? h('span', { class: 'patience', role: 'img', 'aria-label': `Patience ${g.siblings[id].patience}, leaves at minus 3` }, [-2, -1, 0, 1, 2, 3].map(n => h('i', { class: g.siblings[id].patience >= n ? 'on' : '' })), h('small', {}, m.sure[id] || !l ? '' : `${v === 'yes' ? '+' : '−'}${Math.abs(l)}`)) : h('small', {}, 'Patience unknown'),
    h('div', { class: 'acts' }, act('Photo', 'photo', R.photo, g.photos < R.price(m) || g.siblings[id].patience >= 3, 'One more patience'), !last && act('Promise', 'promise', R.promise, !!m.sure[id] || !g.promises, 'They agree for sure. They will remember it.'), !last && act('Guilt', 'guilt', R.guilt, !!m.sure[id], 'They agree for sure, and lose two patience')));
}
// The card is rebuilt on every action, so effects run on the new one.
function react(id, kind) { const c = stage.querySelector(`.sib[data-id="${id}"]`), face = c?.querySelector('.face'); if (kind === 'guilt') return chill(c); face?.classList.add('hop'); scatter(face, kind === 'promise' ? 'spark' : 'photo-bit'); }
function count(m, last) {
  if (!has('hal')) return h('p', { class: 'count' }, 'Hal used to keep count.'); const t = R.tally(g, m);
  return h('p', { class: 'count' }, `${t.yes} ${last ? 'holding on' : 'agree'}, ${t.no} ${last ? 'ready to let go' : 'disagree'}${t.abstain ? `, ${t.abstain} undecided` : ''}`, h('small', {}, last ? (t.no > t.yes ? 'They would let you go.' : 'They would hold on to you.') : t.yes > t.no ? 'That would settle it.' : 'Not settled. More of them have to agree than disagree.'));
}
function table(m, last, head, next) {
  const list = h('ul', { class: 'sibs' }), tally = h('div', { 'aria-live': 'polite' }), help = h('p', {});
  const redraw = focus => {
    list.replaceChildren(...IDS.map(id => card(m, id, redraw, last))); tally.replaceChildren(count(m, last)); drawBar();
    help.replaceChildren(...(last ? [`You could still hand out photographs. The next one costs ${counted(R.price(m))}. You don’t have to.`] : [h('b', {}, 'Get more of them to agree than disagree.'), ' You can go in short and make it up in the standoff. ', h('b', {}, 'A photo'), ` costs ${counted(R.price(m))} and then more each time. It buys patience. `, h('b', {}, 'A promise'), ' always works, and is always remembered. ', h('b', {}, 'Guilt'), ' always works, and costs two patience.']));
    if (focus) list.querySelector(`[data-act="${focus}"]:not(:disabled)`)?.focus();
  };
  show('table', slab(...head, help), list, h('div', { class: 'foot' }, tally, next, last ? null : h('p', {}, 'Settling something costs patience with everyone who wasn’t part of it. Anyone who runs out leaves.'))); redraw(); music();
}
const persuade = (t, sealed) => { const m = R.motion(g, t); table(m, false, [sealed ? 'Whatever comes up' : `“${TOPICS[t].title}”`, sealed ? null : h('p', { class: 'lede' }, TOPICS[t].effect)], button('Let them have it out', () => quarrel(m), 'main')); };

// A standoff: eyes, a statement, and a watch running down.
function standoff({ intro, statements, m, last, done }) {
  let i = 0;
  const next = () => {
    if (i >= statements.length) return done();
    const st = statements[i++], can = has('ruth'), LIMIT = g.evening === 1 ? 22 : 15; let left = LIMIT, answered = false, notes = 0, wait = 0.6;
    const sun = h('i'), clock = h('div', { class: 'clock' }, sun), result = h('p', { class: 'result', 'aria-live': 'polite' }), acts = h('div', { class: 'row' }), look = eyes(st.by);
    const settle = spoke => {
      if (answered) return; answered = true; const a = R.answer(g, m, st, spoke), who = a.who && name(a.who); look.classList.add(spoke && a.right ? 'struck' : 'calm');
      if (spoke) { audio.sfx[a.right ? 'speak' : 'dud'](); shout(a.right ? 'Bang!' : 'Click', !a.right); jolt(stage, a.right ? 18 : 9); } else audio.sfx[a.right ? 'good' : 'bad']();
      const said = spoke ? (a.right ? 'You’re right. It wasn’t like that.' : 'But it was like that.') : a.right ? (last ? 'It’s true. You did.' : 'Nobody argues. It’s true.') : 'It wasn’t like that, and nobody said so.';
      result.replaceChildren(h('strong', {}, said), st.why && !last ? ` ${st.why}` : '', who ? ` ${who} ${last ? (a.by > 0 ? 'holds on a little tighter.' : 'lets go a little.') : a.by > 0 ? 'comes round a little.' : 'pulls away a little.'}` : '');
      clock.style.visibility = 'hidden'; acts.replaceChildren(button(i < statements.length ? 'Go on' : last ? 'Let them decide' : 'See where they stand', next, 'main'));
    };
    acts.append(can ? button('That’s not true', () => settle(true), 'speak') : h('span', {}, 'Ruth would have said something.'), button('Let it stand', () => settle(false)));
    show('standoff', look, h('div', { class: 'said' }, h('div', { class: 'line' }, h('h2', { class: 'who' }, name(st.by)), h('blockquote', { 'aria-label': st.text }, st.text.split(' ').map((w, k) => [h('span', { class: 'word', 'aria-hidden': 'true', style: `animation-delay:${450 + k * 110}ms` }, w), ' '])), i === 1 ? h('p', { class: 'dim' }, intro) : null, clock, acts, result), last ? null : h('div', { class: 'facts' }, h('h3', {}, 'What’s true right now'), h('ul', {}, h('li', {}, `Still here: ${listed(R.here(g).map(name))}.`), g.departed.length ? h('li', {}, `Gone, along with what they remembered: ${listed(g.departed.map(name))}.`) : null, inForce().map(t => h('li', {}, `${TOPICS[t].title}. ${TOPICS[t].effect}`)), h('li', {}, inForce().length ? 'They haven’t agreed on anything else.' : 'They haven’t agreed on anything yet, so nobody can claim they have.')))));
    audio.wind(0.8); later(() => audio.speak(st.by, st.text), 450);
    const tick = setInterval(() => { if (document.hidden || answered) return; left -= 0.05; wait -= 0.05; sun.style.transform = `scaleX(${Math.max(0, left / LIMIT)})`; look.style.setProperty('--near', 1 + (1 - left / LIMIT) * 0.14); if (wait <= 0) { audio.chime(notes++); wait = 0.22 + (1 - left / LIMIT) ** 2 * 0.75; } if (left <= 0) settle(false); }, 50);
    const key = e => { if (!e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey && e.key.toLowerCase() === 'x' && can) settle(true); };
    addEventListener('keydown', key); cleanup.push(() => { clearInterval(tick); removeEventListener('keydown', key); audio.wind(0); });
  };
  next();
}
const quarrel = m => standoff({ intro: has('ruth') ? 'Check what they say against the list. If it isn’t true, say so (X). If it is, let it stand.' : 'With Ruth gone, whatever isn’t true will go unanswered, and it will cost you.', statements: R.quarrel(g, m), m, done: () => decide(m) });
function decide(m) {
  const r = R.divide(g, m), ids = Object.keys(r.votes), rows = h('ol', { class: 'votes' }), after = h('div', { class: 'slab after', hidden: true }); show('decide', h('h2', { class: 'sr' }, 'Where they stand'), rows, after);
  let i = 0; const step = () => {
    if (i < ids.length) { const id = ids[i++]; rows.append(h('li', { class: r.votes[id] }, eyes(id), h('b', {}, name(id)), h('span', {}, LABEL[r.votes[id]]))); audio.sfx[r.votes[id]](); return later(step, calm.matches ? 60 : 480); }
    after.hidden = false; audio.sfx[r.passed ? 'promise' : 'slam'](); jolt(stage, 13); after.append(h('p', { class: 'big' }, r.passed ? `“${TOPICS[m.topic].title}”` : 'Nothing is settled'), h('p', {}, r.passed ? `That’s how it was, then. ${TOPICS[m.topic].effect}` : 'They all go to bed angry. It will be a hard night, with a wind up.'), button('Go on', () => leaving(r.left, () => briefing(r.passed ? m.topic : null)), 'main')); if (r.passed) scatter(after, 'spark', 26);
  }; later(step, 250);
}
function leaving(ids, done) {
  if (!ids.length) return done(); const [id, ...rest] = ids, S = SIBLINGS[id]; if (id !== 'mina') { audio.sfx.leave(); audio.speak(id, S.bye); }
  show('leaving', h('div', { class: 'going' }, portrait(id, true), portrait(id)), slab(`${S.name} rides out`, h('blockquote', {}, `“${S.bye}”`), h('p', { class: 'lede' }, S.loss), button('Go on without them', () => leaving(rest, done), 'main')));
}

// --- Out there -------------------------------------------------------------
function briefing(newTopic) {
  if (!R.here(g).length) return finale(); let stake = 0; const bet = R.holds(g, 'futures') && g.photos > 0;
  const how = ['Stay in one piece until the sun goes down.', has('pip') ? 'Arrow keys or A and D to move. Space to jump, held longer to go higher. Don’t touch the ground.' : 'Arrow keys or WASD to drift. Nobody here remembers jumping, or the ground.', has('ruth') ? (R.holds(g, 'contempt') ? 'X to speak up, on the beat only.' : R.holds(g, 'reply') ? 'X to speak up. Words close to you go back where they came from.' : 'X to speak up. Words close to you fall away.') : null, has('ivo') ? 'Words come through the door. Let them pass close without hitting you, and you’ll come away with photographs.' : 'It’s quiet. Pick up the photographs.', 'You can take three hits before it’s too much.'];
  brief = true; show('note', slab(g.rough ? `${ROOMS[g.evening].name}, on a hard night` : `${ROOMS[g.evening].name}, as they remember it`, h('ul', {}, how.filter(Boolean).map(k => h('li', {}, k))), bet ? h('fieldset', {}, h('legend', {}, 'Bet photographs on getting through untouched'), [['None', 0], ['Half', Math.ceil(g.photos / 2)], ['All of them', g.photos]].map(([t, n], i) => h('label', {}, h('input', { type: 'radio', name: 'stake', checked: !i, onchange: () => (stake = n) }), ` ${t}${n ? ` (${counted(n)})` : ''}`))) : null, button('Go out there', () => { g.photos -= stake; enter(newTopic, stake); }, 'main')), agreements()); brief = false; music();
}
const KEYS = { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', Space: 'jump', KeyX: 'speak' };
// Runs one place until it ends. Shared by ordinary play and the walk without you.
function play(room, { newTopic = null, captions = null, onend }) {
  const cv = h('canvas', { role: 'img', 'aria-label': `${ROOMS[Math.min(5, g.evening)].name}: a small light crossing the desert between floating ledges` }), c = cv.getContext('2d');
  const input = {}, fx = Object.assign(new Juice(), { spoken: null, calm: calm.matches, newTopic }); let paused = false, last = 0, acc = 0, raf, over = 0;
  const caption = h('p', { class: 'caption', 'aria-live': 'polite' }), pauseBtn = button('Pause', () => setPause(!paused), 'pause'), veil = h('div', { class: 'veil', hidden: true }, h('h2', {}, 'Paused'), button('Go on', () => setPause(false), 'main')), breeze = room.rough ? 1.6 : 0.5;
  const setPause = v => { if (over) return; paused = v; audio.wind(v ? 0 : breeze); veil.hidden = !v; pauseBtn.textContent = v ? 'Resume' : 'Pause'; for (const k in input) input[k] = false; if (v) veil.querySelector('button').focus(); else { document.activeElement?.blur(); last = 0; } };
  const pad = (key, label, sign) => { const b = h('button', { type: 'button', 'aria-label': label }, sign), set = v => e => { e.preventDefault(); input[key] = v; if (v && e.pointerId !== undefined) b.setPointerCapture(e.pointerId); }; b.addEventListener('pointerdown', set(true)); for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(t, set(false)); b.addEventListener('contextmenu', e => e.preventDefault()); return b; };
  const pads = h('div', { class: 'pads' }, h('div', {}, pad('left', 'Left', '◀'), pad('right', 'Right', '▶')), h('div', {}, room.on.pip ? pad('jump', 'Jump', 'Jump') : [pad('up', 'Up', '▲'), pad('down', 'Down', '▼')], room.on.ruth ? pad('speak', 'Speak up', 'Speak') : null));
  show('play', h('div', { class: 'frame' }, cv, veil), captions ? caption : pads, h('div', { class: 'row' }, pauseBtn)); document.activeElement?.blur();
  const size = () => { const w = cv.clientWidth || W, k = Math.min(2, devicePixelRatio || 1); cv.width = Math.round(w * k); cv.height = Math.round((w * k * H) / W); }; size(); const watch = new ResizeObserver(size); watch.observe(cv);
  const key = v => e => { if (e.ctrlKey || e.metaKey || e.altKey) return; if (v && !e.repeat && (e.code === 'KeyP' || e.code === 'Escape')) { e.preventDefault(); return setPause(!paused); } const k = KEYS[e.code]; if (!k || paused || e.target.closest?.('button')) return; e.preventDefault(); input[k] = v; };
  const down = key(true), up = key(false), away = () => { if (!paused && !over) setPause(true); }, hid = () => document.hidden && away();
  addEventListener('keydown', down); addEventListener('keyup', up); addEventListener('blur', away); document.addEventListener('visibilitychange', hid);
  const agreed = inForce(); audio.wind(breeze);
  const hear = e => { if (e.type === 'beat') audio.beat(e.n, agreed, room.without); else if (!room.without) audio.sfx[e.bad ? 'dud' : e.type]?.(); if (room.without && e.type !== 'arrive') return; fx.hear(e, room); if (e.type === 'speak') fx.spoken = { ...e, age: 0 }; };
  const loop = now => {
    raf = requestAnimationFrame(loop); if (!last) last = now; const dt = Math.min(0.1, (now - last) / 1000); acc += dt; last = now;
    if (paused) acc = 0; if (fx.freeze > 0) { fx.freeze -= dt; acc = 0; }
    while (acc >= DT) { acc -= DT; if (!room.done) room.step(input); room.events.splice(0).forEach(hear); }
    if (!paused) fx.tick(dt, room); if (fx.spoken && (fx.spoken.age += dt) > 0.7) fx.spoken = null;
    if (captions) { const line = captions(room); if (caption.textContent !== line) caption.textContent = line; }
    c.setTransform(cv.width / W, 0, 0, cv.height / H, 0, 0); paint(c, room, fx); if (room.done && !over) { over = 1; later(onend, 1300); }
  };
  raf = requestAnimationFrame(loop); if (params.has('debug')) window.game.room = room;
  cleanup.push(() => { cancelAnimationFrame(raf); watch.disconnect(); audio.wind(0); removeEventListener('keydown', down); removeEventListener('keyup', up); removeEventListener('blur', away); document.removeEventListener('visibilitychange', hid); });
}
function enter(newTopic, stake) {
  const seed = Math.floor(R.random(g) * 2 ** 31);
  const start = ghost => { const room = new Room(g, { seed, ghost }); play(room, { newTopic: ghost ? null : newTopic, onend: () => (room.broken && R.holds(g, 'jeopardy') && !ghost ? show('note', slab('Everyone got a second chance', h('p', { class: 'lede' }, 'Including you. Your first try is still out there. Keep clear of it.'), button('Try again', () => start(room.trail), 'main'))) : after(room, stake)) }); };
  start(null);
}
function after(room, stake) {
  const won = stake && !room.broken && !room.hits; g.photos += room.gained + (won ? stake * 2 : 0); g.rough = false; g.evening++; const lost = room.broken ? R.breakdown(g) : null, n = room.gained;
  show('note', slab(room.broken ? 'It was too much' : 'Sundown', h('p', { class: 'lede' }, room.broken ? 'Nobody says anything on the walk back. One of them starts packing a saddlebag.' : room.hits ? 'You got across. Some of it stuck.' : 'You got across without a word landing.'), h('p', {}, n ? `You came away with ${has('hal') ? `${n} photograph${n === 1 ? '' : 's'}` : 'some photographs'}.` : 'You came away with nothing.', stake ? (won ? ' The bet paid double.' : ' You lost the bet.') : ''), button('Go on', () => leaving(lost ? [lost] : [], evening), 'main')));
}

// --- The last question -----------------------------------------------------
function reveal() {
  place = 5; const tools = ['photographs', g.record.some(r => r.kind === 'promise') && 'promises', g.record.some(r => r.kind === 'guilt') && 'guilt'].filter(Boolean);
  show('note reveal', slab('Six plates', h('p', { class: 'lede' }, 'The railway’s paper is on the table. Somebody lays a plate for each of the six of them, out of habit, and nothing at the head of the table.'), h('p', {}, 'Then they look at that chair, the way they’ve been looking at it all week. You’re sitting in it.'), h('p', {}, `It was your grave up on the ridge. You kept the peace the way you always did, with ${listed(tools)}. The shouting that came through the door was partly yours.`), button('Hear what they’ve come to say', lastTable, 'main'))); music();
}
const lastTable = () => { const m = R.finalMotion(g); table(m, true, ['Whether to let you go', h('p', { class: 'lede' }, 'If they sign, the house goes, and so do you. If they can’t, they stay, and so do you.')], button('Listen', () => { const ids = R.here(g), statements = R.recall(g).map((st, i) => ({ ...st, by: has(st.record.id) ? st.record.id : ids[i % ids.length] })); statements.forEach(st => { if (st.by === st.record.id) st.text = st.text.replace(`made ${name(st.by)}`, 'made me'); }); standoff({ intro: has('ruth') ? 'They’re talking to you now. Some of this you did. Some of it they’ve misremembered. You can say so (X), or let it stand.' : 'They’re talking to you now. Some of this you did, and some of it they’ve misremembered. There’s nobody left to say which.', statements, m, last: true, done: () => finale(m) }); }, 'main')); };
const minutes = () => h('section', { class: 'agreed' }, h('h3', {}, 'How it was'), h('ul', {}, g.agreed.map(t => h('li', {}, TOPICS[t].title)), g.departed.length ? h('li', {}, `${listed(g.departed.map(name))} rode out early`) : null, h('li', {}, `Promises made: ${g.record.filter(r => r.kind === 'promise').length}. Times you used guilt: ${g.record.filter(r => r.kind === 'guilt').length}`)));
const again = () => button('Start over', title, 'main');
function finale(m) {
  const end = m ? R.ending(g, m) : 'alone'; g.evening = R.EVENINGS + 1; place = 5;
  if (end === 'kept') { audio.sfx.slam(); show('end', family(), slab('You got the house', h('p', { class: 'lede' }, 'They don’t sign. The railway goes round by the south.'), h('p', {}, 'Nobody can say why they stay. They sit in the same six chairs every sundown, and light the lamp, and nothing in the house is ever moved. You made sure of that.')), minutes(), again()); return music(); }
  if (end === 'letgo') { show('note', slab('They sign', h('p', { class: 'lede' }, 'Before they ride out, they walk the place one last time.'), h('p', {}, 'You don’t need to do anything.'), button('Watch them go', without, 'main'))); return music(); }
  const last = stay => show('end', slab(stay ? 'You stay' : 'You go', h('p', { class: 'lede' }, stay ? 'You light the lamp. The railway comes through in the spring, and nobody tells you.' : 'You leave the lamp lit and the door open, in case any of them comes back for something.')), minutes(), again());
  show('end alone', family(), slab('Six rode out', h('p', { class: 'lede' }, 'No climbing, no shouting, no music. Nobody to say what’s true, nobody to change the subject, nobody counting. Everything they remembered went with them. What’s left is only a house.'), h('p', {}, 'And you. It was your funeral they came for.'), h('div', { class: 'row' }, button('Stay', () => last(true)), button('Go', () => last(false)))));
}
function without() {
  const room = new Room({ ...g, rough: false }, { seed: 5, without: true, duration: 25 });
  play(room, { captions: s => (s.t < 5 ? 'They take it slowly.' : s.t < 10 ? (s.ignored ? 'You reach for them. They’re all right.' : 'Nobody needs steadying.') : s.t < 16 ? 'Something comes through the door, and they ride straight past it.' : 'They don’t look back. You taught them that.'),
    onend: () => { show('end', slab('Six came home', h('p', { class: 'lede' }, 'They managed that by themselves. It’s what you were for.'), h('p', {}, room.ignored ? 'You kept trying to help, right up to the gate.' : 'You let them.'), h('p', {}, 'You can go now.')), minutes(), again()); music(); } });
}
document.addEventListener('click', e => { if (e.target.closest('button')) audio.sfx.click(); });
title();
