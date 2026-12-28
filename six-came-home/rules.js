import { SIBLINGS, IDS, TOPICS, STATEMENTS, why } from './content.js';

export const EVENINGS = 5, LEAVES_AT = -3, STATEMENT_COUNT = 5;

// Seeded generator whose state lives in the game, so runs can be replayed in tests.
export function random(g) {
  let t = (g.seed = (g.seed + 0x6d2b79f5) | 0);
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const pick = (g, list) => list[Math.floor(random(g) * list.length)];
function shuffle(g, list) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(random(g) * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

export function newGame(seed = Date.now()) {
  return {
    seed: seed | 0, evening: 1, photos: 4, promises: 3, rough: false, agreed: [], record: [], departed: [],
    siblings: Object.fromEntries(IDS.map(id => [id, { here: true, patience: 1 }])),
  };
}
export const has = (g, id) => g.siblings[id].here;
export const here = g => IDS.filter(id => has(g, id));
export const holds = (g, topic) => g.agreed.includes(topic) && TOPICS[topic].by.every(id => has(g, id));
const shift = (g, id, n) => { const m = g.siblings[id]; m.patience = Math.max(LEAVES_AT, Math.min(3, m.patience + n)); };

function depart(g, id) { g.siblings[id].here = false; g.departed.push(id); return id; }
const walkouts = g => here(g).filter(id => g.siblings[id].patience <= LEAVES_AT).map(id => depart(g, id));

export function draft(g) {
  const open = Object.keys(TOPICS).filter(b => !g.agreed.includes(b) && TOPICS[b].by.every(id => has(g, id)));
  return shuffle(g, open).slice(0, has(g, 'teo') ? 3 : 1);
}

export const motion = (g, topic) => ({ topic, sway: Object.fromEntries(IDS.map(id => [id, 0])), sure: {}, given: 0 });
export function lean(g, m, id) {
  const b = TOPICS[m.topic];
  return (b ? (b.by.includes(id) ? 2 : b.feel[id]) : 0) + g.siblings[id].patience + m.sway[id];
}
export function vote(g, m, id) {
  if (m.sure[id]) return 'yes';
  const n = lean(g, m, id);
  return n > 0 ? 'yes' : n < 0 ? 'no' : 'abstain';
}
export function tally(g, m) {
  const t = { yes: 0, no: 0, abstain: 0 };
  for (const id of here(g)) t[vote(g, m, id)]++;
  return t;
}

export const price = m => m.given + 1;
export function photo(g, m, id) {
  if (!has(g, id) || g.photos < price(m) || g.siblings[id].patience >= 3) return false;
  g.photos -= price(m); m.given++; shift(g, id, 1); return true;
}
function force(g, m, id, kind) {
  if (!m.topic || !has(g, id) || m.sure[id]) return false;
  m.sure[id] = kind; g.record.push({ evening: g.evening, kind, id }); return true;
}
export function promise(g, m, id) {
  if (g.promises < 1 || !force(g, m, id, 'promise')) return false;
  g.promises--; return true;
}
export function guilt(g, m, id) {
  if (!force(g, m, id, 'guilt')) return false;
  shift(g, id, -2); return true;
}

const view = g => ({
  has: id => has(g, id), holds: b => holds(g, b), here: here(g).length, settled: g.agreed.length,
  evening: g.evening, promised: g.record.filter(r => r.kind === 'promise').length,
});
export function quarrel(g, m) {
  const s = view(g), pool = [];
  for (const st of shuffle(g, STATEMENTS)) {
    if (st.when && !st.when(s)) continue;
    let v;
    if (st.vary) { v = st.vary(s); if (random(g) < 0.5) v = v >= st.max ? v - 1 : v <= 0 ? v + 1 : v + (random(g) < 0.5 ? 1 : -1); }
    pool.push({ text: st.text(s, v), truth: st.truth(s, v), why: why(st, s) });
  }
  const lies = 2 + Math.floor(random(g) * 2);
  const chosen = [...pool.filter(p => !p.truth).slice(0, lies), ...pool.filter(p => p.truth).slice(0, STATEMENT_COUNT - lies)];
  const sponsors = TOPICS[m.topic].by, others = here(g).filter(id => !sponsors.includes(id));
  const pair = [pick(g, sponsors), others.length ? pick(g, others) : null];
  if (!pair[1]) pair[1] = sponsors.find(id => id !== pair[0]);
  return shuffle(g, chosen).map((c, i) => ({ ...c, by: pair[i % 2] }));
}
// Good calls move whoever is closest to being won; bad ones move whoever is closest to being lost.
function moved(g, m, up) {
  const open = here(g).filter(id => !m.sure[id]);
  const at = id => lean(g, m, id);
  const near = up ? open.filter(id => at(id) <= 0).sort((a, b) => at(b) - at(a)) : open.filter(id => at(id) > 0).sort((a, b) => at(a) - at(b));
  return near[0] ?? open.sort((a, b) => at(a) - at(b))[0] ?? null;
}
export function answer(g, m, st, objected) {
  const by = st.truth ? (objected ? -1 : 0) : (objected ? 1 : -1);
  const total = st.record !== undefined && st.truth ? by - 1 : by; // a true memory always counts against you
  const who = total ? moved(g, m, total > 0) : null;
  if (who) m.sway[who] += total;
  return { right: st.truth !== objected, by: who ? total : 0, who };
}

export function divide(g, m) {
  const votes = Object.fromEntries(here(g).map(id => [id, vote(g, m, id)]));
  const t = tally(g, m), passed = t.yes > t.no, by = TOPICS[m.topic].by;
  if (passed) g.agreed.push(m.topic);
  g.rough = !passed;
  for (const id of here(g)) {
    if (by.includes(id)) shift(g, id, passed ? 1 : -1);
    else if (passed) shift(g, id, votes[id] === 'no' ? -2 : -1);
  }
  return { passed, votes, tally: t, left: walkouts(g) };
}
export function breakdown(g) {
  const all = here(g);
  if (!all.length) return null;
  const least = Math.min(...all.map(id => g.siblings[id].patience));
  return depart(g, pick(g, all.filter(id => g.siblings[id].patience === least)));
}

// The last question: 'yes' here means "hold on to you".
// Left alone, they are ready to let go. Holding on has to be worked for.
export function finalMotion(g) {
  const m = motion(g, null);
  for (const id of IDS) m.sway[id] = -2;
  m.given = 1;
  return m;
}
export function recall(g) {
  const night = ['', 'first', 'second', 'third', 'fourth', 'fifth'];
  const say = r => r.kind === 'promise'
    ? `You made ${SIBLINGS[r.id].name} a promise on the ${night[r.evening]} sundown.`
    : `You made ${SIBLINGS[r.id].name} feel guilty on the ${night[r.evening]} sundown.`;
  const same = (a, b) => a.evening === b.evening && a.kind === b.kind && a.id === b.id;
  const real = shuffle(g, g.record).slice(0, 4), fake = [];
  while (fake.length < 2) {
    const r = { evening: 1 + Math.floor(random(g) * EVENINGS), kind: random(g) < 0.5 ? 'promise' : 'guilt', id: pick(g, IDS) };
    if (![...g.record, ...fake].some(x => same(x, r))) fake.push(r);
  }
  return shuffle(g, [...real.map(r => ({ text: say(r), truth: true, record: r })), ...fake.map(r => ({ text: say(r), truth: false, record: r }))]);
}
export function ending(g, m) {
  if (!here(g).length) return 'alone';
  const t = tally(g, m);
  return t.no > t.yes ? 'letgo' : 'kept';
}
