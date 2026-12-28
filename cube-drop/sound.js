// Sounds and music were generated with Stable Audio 3.
const LOUD = { roll: 0.5, land: 0.7, clunk: 0.45, crumble: 0.4, win: 0.5, fall: 0.35 };
const FILES = { roll: ['roll1', 'roll2', 'roll3'], land: ['land'], clunk: ['clunk'], crumble: ['crumble'], win: ['win'], fall: ['fall'] };
const MUSIC = { file: 'music', from: 0.25, length: 45.00000 }; // the file holds a little of the loop's end before it and start after it
let ctx, out, muted = false;
const clips = {};

async function get(name) {
  const r = await fetch(`audio/${name}.mp3`);
  if (!r.ok) throw new Error(name);
  return ctx.decodeAudioData(await r.arrayBuffer());
}

export const sound = {
  // Browsers only allow audio after a key press or a tap.
  start() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    ctx = new Ctx();
    out = ctx.createGain();
    out.gain.value = muted ? 0 : 1;
    out.connect(ctx.destination);
    for (const list of Object.values(FILES)) for (const f of list) get(f).then(b => { clips[f] = b; }, () => {});
    get(MUSIC.file).then(b => {
      const s = ctx.createBufferSource(), g = ctx.createGain();
      s.buffer = b;
      s.loop = true;
      s.loopStart = MUSIC.from;
      s.loopEnd = MUSIC.from + MUSIC.length;
      g.gain.setValueAtTime(0, ctx.currentTime);
      g.gain.linearRampToValueAtTime(0.3, ctx.currentTime + 2.5);
      s.connect(g).connect(out);
      s.start(0, MUSIC.from);
    }, () => {});
  },
  play(name, volume = 1) {
    if (!ctx || muted) return;
    const list = FILES[name], clip = clips[list[Math.floor(Math.random() * list.length)]];
    if (!clip) return;
    const s = ctx.createBufferSource(), g = ctx.createGain();
    s.buffer = clip;
    s.playbackRate.value = name === 'win' ? 1 : 0.94 + Math.random() * 0.12;
    g.gain.value = LOUD[name] * volume;
    s.connect(g).connect(out);
    s.start();
  },
  mute(on) {
    muted = on;
    if (ctx) out.gain.setTargetAtTime(on ? 0 : 1, ctx.currentTime, 0.03);
  },
};
addEventListener('visibilitychange', () => { if (ctx) document.hidden ? ctx.suspend() : ctx.resume(); });
