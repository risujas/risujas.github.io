import * as R from './rules.js';
import { Room, DT, BEAT, DURATION } from './room.js';
import { IDS, TOPICS, STATEMENTS } from './content.js';
const out = document.querySelector('#out'); let bad = 0, n = 0;
const ok = (v, msg = 'expected truth') => { if (!v) throw Error(msg); };
const eq = (a, b) => ok(JSON.stringify(a) === JSON.stringify(b), `${JSON.stringify(a)} is not ${JSON.stringify(b)}`);
function test(name, fn) {
  n++; const li = document.createElement('li'); li.textContent = name;
  try { fn(); } catch (e) { bad++; li.className = 'bad'; li.textContent += `: ${e.message}`; console.error(name, e); }
  out.append(li);
}
const game = (gone = [], agreed = []) => { const g = R.newGame(7); gone.forEach(id => (g.siblings[id].here = false)); g.agreed = agreed; return g; };
const live = (room, input = () => ({})) => { let i = 0; while (!room.done && i++ < 9000) room.step(input(room)); return room; };
const until = (room, t, input = () => ({})) => { while (room.t < t && !room.done) room.step(input(room)); return room; };

test('every topic belongs to two siblings and four have opinions', () => { for (const b of Object.values(TOPICS)) { eq(b.by.length, 2); eq([...b.by, ...Object.keys(b.feel)].sort(), [...IDS].sort()); } });
test('an untouched first topic fails', () => { for (const b in TOPICS) { const g = game(), t = R.tally(g, R.motion(g, b)); ok(t.yes <= t.no, b); } });
test('photos raise patience and get dearer', () => { const g = game(), m = R.motion(g, 'footing'); ok(R.photo(g, m, 'mina')); ok(R.photo(g, m, 'mina')); eq([g.photos, g.siblings.mina.patience], [1, 3]); ok(!R.photo(g, m, 'hal')); });
test('a promise secures a vote once and is recorded', () => { const g = game(), m = R.motion(g, 'footing'); ok(R.promise(g, m, 'mina')); ok(!R.promise(g, m, 'mina')); eq([R.vote(g, m, 'mina'), g.promises, g.record.length], ['yes', 2, 1]); });
test('guilt secures a vote for two patience', () => { const g = game(), m = R.motion(g, 'footing'); ok(R.guilt(g, m, 'mina')); eq([R.vote(g, m, 'mina'), g.siblings.mina.patience], ['yes', -1]); });
test('a tie fails and brings a rough night', () => { const g = game(['teo', 'hal']), r = R.divide(g, R.motion(g, 'footing')); eq([r.tally.yes, r.tally.no, r.passed, g.rough], [2, 2, false, true]); });
test('siblings leave at minus three', () => { const g = game(), m = R.motion(g, 'footing'); g.siblings.hal.patience = -2; R.promise(g, m, 'mina'); R.promise(g, m, 'ruth'); eq(R.divide(g, m).left, ['hal']); });
test('an agreement stops when one of its pair leaves', () => { const g = game([], ['footing']); ok(R.holds(g, 'footing')); g.siblings.ivo.here = false; ok(!R.holds(g, 'footing')); });
test('Teo gives three topics, his absence one', () => { eq(R.draft(game()).length, 3); eq(R.draft(game(['teo'])).length, 1); });
test('no topics with one sibling or exhausted pairs', () => { eq(R.draft(game(IDS.slice(1))), []); eq(R.draft(game(['mina', 'ruth', 'teo', 'hal'], ['footing'])), []); });
test('a breakdown loses the least patient sibling', () => { const g = game(); g.siblings.teo.patience = -2; eq(R.breakdown(g), 'teo'); });
test('arguments hold five statements with truths and lies', () => { for (let i = 0; i < 300; i++) { const g = R.newGame(i); IDS.forEach(id => { if (R.random(g) < .3) g.siblings[id].here = false; }); if (R.here(g).length < 2) continue; const b = R.draft(g)[0]; if (!b) continue; const q = R.quarrel(g, R.motion(g, b)), lies = q.filter(s => !s.truth).length; eq(q.length, 5); ok(lies === 2 || lies === 3); ok(q.every(s => !/undefined/.test(s.text))); } });
test('statement truth follows the rules', () => { const find = t => STATEMENTS.find(s => s.text({}, 1).startsWith(t)); const s = g => ({ has: id => R.has(g, id), holds: b => R.holds(g, b) }); eq([find('Nobody ever climbed').truth(s(game())), find('Nobody ever climbed').truth(s(game(['pip'])))], [false, true]); });
test('corrections move votes the right way', () => { const st = truth => ({ truth }); for (const [t, o, by] of [[false, true, 1], [false, false, -1], [true, true, -1], [true, false, 0]]) { const g = game(); eq(R.answer(g, R.motion(g, 'footing'), st(t), o).by, by); } });
test('memory separates record from invention', () => { const g = game(), m = R.motion(g, 'footing'); R.promise(g, m, 'mina'); R.guilt(g, m, 'teo'); const e = R.recall(g); eq([e.filter(x => x.truth).length, e.filter(x => !x.truth).length], [2, 2]); eq(R.answer(g, R.finalMotion(g), e.find(x => x.truth), true).by, -2); });
test('the three endings', () => { const g = game(); IDS.forEach(id => (g.siblings[id].patience = 3)); eq(R.ending(g, R.finalMotion(g)), 'kept'); IDS.forEach(id => (g.siblings[id].patience = -1)); eq(R.ending(g, R.finalMotion(g)), 'letgo'); eq(R.ending(game(IDS), R.finalMotion(g)), 'alone'); });

test('jumping needs Pip', () => { const hop = g => { const s = until(new Room(g), 1), y = s.y; s.step({ jump: true }); until(s, 1.2, () => ({ jump: true })); return y - s.y; }; ok(hop(game()) > 60); ok(hop(game(['pip'])) < 40); });
test('words need Ivo', () => { let a = 0, b = 0; live(new Room(game()), s => { a += s.words.length; return {}; }); live(new Room(game(['ivo'])), s => { b += s.words.length; return {}; }); ok(a > 0); eq(b, 0); });
test('beats need Mina', () => { ok(until(new Room(game()), 3).events.some(e => e.type === 'beat')); ok(!until(new Room(game(['mina'])), 3).events.some(e => e.type === 'beat')); });
test('gravity turns over at beat sixteen', () => { const s = until(new Room(game([], ['metrical'])), 7.9); eq(s.gdir, 1); until(s, 8.1); eq(s.gdir, -1); });
test('punctual words wait between beats', () => { const s = until(new Room(game([], ['punctual'])), 4.3), x = s.words.map(b => b.x); ok(x.length); s.step(); eq(s.words.map(b => b.x), x); });
const bulletAt = (agreed, dy, gone = []) => { const s = new Room(game(gone, agreed)); s.safe = 0; s.platforms = []; s.y = 200; s.words = [{ x: s.x, y: 200 + dy, vx: 0, vy: 0 }]; return s; };
test('footing lets you stand on a word; otherwise it hurts', () => { const a = bulletAt(['footing'], 26); until(a, .3); eq(a.nerve, 3); ok(a.ground); const b = bulletAt([], 17); b.words[0].vx = -150; until(b, .3); eq(b.nerve, 2); });
test('speaking up clears, and under reply returns, a word', () => { const a = bulletAt([], 60); a.step({ speak: true }); eq(a.words.length, 0); const b = bulletAt(['reply'], 60); b.step({ speak: true }); ok(b.words[0].ours); const c = bulletAt([], 60, ['ruth']); c.step({ speak: true }); eq(c.words.length, 1); });
test('contempt punishes poor time', () => { const a = until(new Room(game([], ['contempt'])), 1.75); a.safe = 0; a.step({ speak: true }); eq(a.nerve, 2); const b = until(new Room(game([], ['contempt'])), 2.0); b.safe = 0; b.step({ speak: true }); eq(b.nerve, 3); });
test('load lowers jumps', () => { const top = agreed => { const g = game([], agreed); g.photos = 20; const s = until(new Room(g), 1); let y = 999; until(s, 1.6, s => { y = Math.min(y, s.y); return { jump: true }; }); return y; }; ok(top(['load']) > top([]) + 20); });
test('cards pay, mend, spring and collapse once', () => { const s = new Room(game([], ['shuffled'])); s.nerve = 2; const c = suit => { const p = { suit, used: false, gone: 0 }; s.card(p); s.card(p); return p; }; c('♦'); eq(s.gained, 2); c('♥'); eq(s.nerve, 3); c('♣'); ok(s.vy < -800); ok(c('♠').gone > 0); });
test('the floor throws you back up to platform height without help', () => { const s = until(new Room(game()), .5); s.platforms = []; s.addPlatform = () => ({}); s.grow = () => {}; let top = 999, wet = false; until(s, 3, s => { if (s.events.some(e => e.type === 'floor')) wet = true; if (wet) top = Math.min(top, s.y); return {}; }); ok(top < 290, `only reached ${top}`); });
test('a ghost can hurt you', () => { const g = game(); const a = until(new Room(g), 6); const b = new Room(g, { ghost: a.trail }); until(b, 5); ok(b.hits > 0); });
test('three hits end the room', () => { const s = new Room(game()); for (let i = 0; i < 3; i++) { s.safe = 0; s.hurt(); } ok(s.broken && s.done); });
test('holding a key speaks up only once', () => { const s = new Room(game()); until(s, 9, () => ({ speak: true })); eq(s.events.filter(e => e.type === 'speak').length, 1); });
test('without a player nothing hurts and inputs are counted', () => { const s = live(new Room(game(), { without: true }), s => ({ jump: s.frame % 60 < 5 })); ok(!s.broken && s.ignored > 10); });
test('all 64 families, with everything agreed, can finish a room', () => {
  for (let mask = 0; mask < 64; mask++) for (const agreed of [[], Object.keys(TOPICS)]) {
    const g = game(IDS.filter((_, i) => mask >> i & 1), agreed); g.rough = mask % 2 === 1; let seed = mask;
    const s = live(new Room(g, { seed: mask }), () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return { left: seed % 5 === 0, right: seed % 3 > 0, jump: seed % 40 > 9, up: seed % 7 < 2, down: seed % 11 < 3, speak: seed % 90 === 0 }; });
    ok(s.done, `mask ${mask} never ended`); ok(Number.isFinite(s.x + s.y + s.gained), `mask ${mask} lost its position`);
  }
});

// Plays whole runs. `skill` is the chance of a correct quarrel answer; `crash` of a broken nerve.
export function play(seed, { skill = .8, crash = .2, income = 8, greedy = false } = {}) {
  const g = R.newGame(seed); let agreed = 0;
  while (g.evening <= R.EVENINGS && R.here(g).length) {
    const b = R.draft(g)[0];
    if (b) {
      const m = R.motion(g, b), won = () => { const t = R.tally(g, m); return t.yes > t.no; };
      for (let i = 0; i < 12 && !won(); i++) {
        const target = R.here(g).filter(id => R.vote(g, m, id) !== 'yes').sort((a, c) => R.lean(g, m, c) - R.lean(g, m, a))[0];
        if (greedy ? !(R.promise(g, m, target) || R.guilt(g, m, target)) : !(R.photo(g, m, target) || R.promise(g, m, target) || R.guilt(g, m, target))) break;
      }
      for (const st of R.quarrel(g, m)) R.answer(g, m, st, R.has(g, 'ruth') && (R.random(g) < skill ? !st.truth : st.truth));
      if (R.divide(g, m).passed) agreed++;
    }
    g.photos += R.has(g, 'ivo') ? income : income >> 1;
    if (R.random(g) < crash) R.breakdown(g);
    g.evening++;
  }
  const m = R.finalMotion(g);
  if (!greedy) for (let i = 0; i < 9; i++) { const t = R.here(g).sort((a, b) => R.lean(g, m, a) - R.lean(g, m, b)).find(id => R.lean(g, m, id) <= 0); if (!t || !R.photo(g, m, t)) break; }
  for (const e of R.recall(g)) R.answer(g, m, e, R.has(g, 'ruth') && (R.random(g) < skill ? !e.truth : e.truth));
  return { end: R.ending(g, m), agreed, left: R.here(g).length };
}
const survey = o => { const c = { kept: 0, letgo: 0, alone: 0, agreed: 0, left: 0 }; for (let i = 0; i < 400; i++) { const r = play(i * 97, o); c[r.end]++; c.agreed += r.agreed / 400; c.left += r.left / 400; } return c; };
test('every argument statement says why', () => { for (let i = 0; i < 60; i++) { const g = R.newGame(i), m = R.motion(g, R.draft(g)[0]); for (const st of R.quarrel(g, m)) ok(typeof st.why === 'string' && st.why.length > 5 && !st.why.includes('undefined')); } });
test('400 seeded runs always end', () => { const c = survey(); eq(c.kept + c.letgo + c.alone, 400); });
window.survey = survey; window.results = { n, bad };
document.querySelector('#sum').textContent = bad ? `${bad} of ${n} failed` : `All ${n} passed`;
document.title = document.querySelector('#sum').textContent;
