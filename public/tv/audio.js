// All sound is synthesised here, so there are no audio files to license or download.
let ac, out, musicBus, sfx, timer, song = null, beat = 0, nextAt = 0;
export function unlock() {
  if (ac) return ac.resume();
  ac = new (window.AudioContext || window.webkitAudioContext)(); out = ac.createDynamicsCompressor(); out.connect(ac.destination);
  musicBus = ac.createGain(); musicBus.gain.value = 0.22; musicBus.connect(out); sfx = ac.createGain(); sfx.gain.value = 0.8; sfx.connect(out); return ac.resume();
}
const N = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
export const midi = (s) => N[s[0]] + (s[1] === '#' ? 1 : 0) + 12 * (+s.at(-1) + 1);
const hz = (m) => 440 * 2 ** ((m - 69) / 12);
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function tone(m, t, d, { type = 'triangle', vol = 0.3, bus = sfx, slide = 0, a = 0.008 } = {}) {
  if (!ac) return; const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(hz(m), t); if (slide) o.frequency.exponentialRampToValueAtTime(hz(m + slide), t + d);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(g).connect(bus); o.start(t); o.stop(t + d + 0.03);
}
function noise(t, d, { vol = 0.3, f = 1200, q = 1, to = f, bus = sfx } = {}) {
  if (!ac) return; const b = ac.createBuffer(1, ac.sampleRate * d, ac.sampleRate), x = b.getChannelData(0); for (let i = 0; i < x.length; i++) x[i] = Math.random() * 2 - 1;
  const s = ac.createBufferSource(), fl = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = b; fl.type = 'bandpass'; fl.Q.value = q; fl.frequency.setValueAtTime(f, t); fl.frequency.exponentialRampToValueAtTime(to, t + d); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d); s.connect(fl).connect(g).connect(bus); s.start(t);
}
const clog = (t, hi = 0, vol = 0.7) => { tone(74 + hi, t, 0.09, { type: 'sine', vol, slide: -9 }); noise(t, 0.05, { f: 1900 + hi * 90, q: 5, vol: vol * 0.7 }); };
const run = (ns, gap, o = {}) => ns.forEach((n, i) => tone(n, ac.currentTime + i * gap, o.d || 0.25, o));
export const fx = (name, x = 0) => {
  if (!ac) return; const t = ac.currentTime;
  ({
    hop: () => clog(t, x % 5, 0.4), join: () => run([67, 72, 76], 0.08), tick: () => clog(t, 6, 0.25), lock: () => run([72, 79], 0.06, { d: 0.12, vol: 0.2 }), roll: () => [0, 1, 2, 3].forEach((i) => clog(t + i * 0.07, i)),
    right: () => run([67, 71, 74, 79], 0.09, { vol: 0.3, d: 0.4 }), wrong: () => { tone(58, t, 0.35, { type: 'sawtooth', vol: 0.14, slide: -4 }); tone(53, t + 0.25, 0.6, { type: 'sawtooth', vol: 0.14, slide: -6 }); },
    cog: () => { [0, 1, 2, 3, 4, 5].forEach((i) => clog(t + i * 0.07, i * 2, 0.4)); run([72, 76, 79, 84, 88], 0.1, { d: 0.6, vol: 0.28 }); }, whoosh: () => noise(t, 0.5, { f: 400, to: 3200, vol: 0.25 }),
    hazard: () => { noise(t, 1.1, { f: 900, to: 90, vol: 0.7, q: 0.6 }); tone(45, t, 1, { type: 'sawtooth', vol: 0.2, slide: -12 }); }, gift: () => run([76, 80, 83, 88], 0.07, { d: 0.35 }), cat: () => run([60, 67, 72], 0.1, { d: 0.5, vol: 0.3 }),
    fanfare: () => { [[60, 64, 67], [60, 64, 67], [65, 69, 72], [67, 71, 74], [72, 76, 79]].forEach((c, i) => c.forEach((n) => tone(n, t + [0, 0.2, 0.4, 0.8, 1.2][i], i === 4 ? 1.8 : 0.35, { type: 'sawtooth', vol: 0.11 }))); }, alarm: () => [0, 0.35, 0.7].forEach((d) => tone(70, t + d, 0.3, { type: 'square', vol: 0.1, slide: 5 })), star: () => tone(84 + x, t, 0.2, { vol: 0.15 }),
  })[name]?.();
};
/** Plays a tune question. Resolves when it finishes. */
export async function playTune(m) {
  if (!ac) return sleep(1500); let t = ac.currentTime + 0.1; const b = 60 / m.bpm;
  if (m.midi) for (const n of m.midi) { tone(n, t, b * 0.95, { vol: 0.4 }); tone(n + 12, t, b * 0.6, { vol: 0.08, type: 'sine' }); t += b * 1.1; }
  else for (const s of m.notes.split(' ')) { const [n, d = 1] = s.split(':'); const len = b * d; if (n !== 'R') { tone(midi(n), t, len * 1.05 + 0.08, { vol: 0.38 }); tone(midi(n) + 12, t, len * 0.7, { vol: 0.07, type: 'sine' }); } t += len; }
  await sleep((t - ac.currentTime) * 1000 + 100);
}
export async function playRhythm(m, onBeat) {
  if (!ac) return sleep(1500); let t = ac.currentTime + 0.15; const b = 60 / m.bpm; for (const [i, g] of [0, ...m.gaps].entries()) { t += g * b; clog(t, 0, 0.9); setTimeout(() => onBeat?.(i), (t - ac.currentTime) * 1000); } await sleep((t - ac.currentTime) * 1000 + 350);
}
export async function playClip(url) { // a recording from somebody's phone
  if (!ac || !url) return; try { const buf = await ac.decodeAudioData(await (await fetch(url)).arrayBuffer()); const s = ac.createBufferSource(); s.buffer = buf; s.connect(sfx); s.start(); await sleep(Math.min(8000, buf.duration * 1000)); } catch { /* skip it */ }
}

// ---------- background music: a little barrel organ, one mood per board ----------
const SONGS = {
  lobby: { bpm: 104, root: 60, scale: [0, 2, 4, 5, 7, 9, 11], prog: [0, 3, 4, 0], lead: 'triangle' }, cinder: { bpm: 116, root: 62, scale: [0, 2, 4, 5, 7, 9, 10], prog: [0, 6, 3, 0], lead: 'triangle' },
  frost: { bpm: 96, root: 65, scale: [0, 2, 4, 6, 7, 9, 11], prog: [0, 1, 4, 0], lead: 'sine' }, orbit: { bpm: 108, root: 57, scale: [0, 2, 3, 5, 7, 9, 10], prog: [0, 5, 2, 6], lead: 'square' }, manor: { bpm: 100, root: 57, scale: [0, 2, 3, 5, 7, 8, 11], prog: [0, 3, 4, 0], lead: 'triangle' },
};
export function music(name) {
  if (song === name) return; song = name; clearInterval(timer); if (!ac || !name) return; const S = SONGS[name]; beat = 0; nextAt = ac.currentTime + 0.1; const e = 60 / S.bpm / 2; let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const mel = Array.from({ length: 32 }, (_, i) => (rnd() < (i % 2 ? 0.45 : 0.85) ? Math.floor(rnd() * 5) : null)); const at = (d) => S.root + S.scale[((d % 7) + 7) % 7] + 12 * Math.floor(d / 7);
  timer = setInterval(() => { while (nextAt < ac.currentTime + 0.4) { const bar = Math.floor(beat / 8) % 4, c = S.prog[bar], i = beat % 8, o = { bus: musicBus };
    if (i === 0 || i === 4) tone(at(c + (i ? 4 : 0)) - 24, nextAt, e * 1.8, { ...o, vol: 0.5 }); if (i % 2) [0, 2, 4].forEach((k) => tone(at(c + k) - 12, nextAt, e * 0.6, { ...o, vol: 0.12 }));
    const m = mel[beat % 32]; if (m !== null && Math.floor(beat / 32) % 4 !== 3) tone(at(c + m) + 12, nextAt, e * 1.2, { ...o, vol: S.lead === 'square' ? 0.07 : 0.2, type: S.lead }); if (i % 4 === 2) noise(nextAt, 0.04, { ...o, f: 5000, vol: 0.15 }); nextAt += e; beat++; } }, 100);
}
export const duck = (v) => ac && musicBus.gain.setTargetAtTime(v, ac.currentTime, 0.15);
export const LOUD = 0.22, SOFT = 0.07;

// ---------- Gusta's voice ----------
let voice; const voices = () => { const v = globalThis.speechSynthesis?.getVoices() || []; const gb = v.filter((x) => /en[-_]GB/i.test(x.lang)); voice = gb.find((x) => /female|sonia|libby|kate|serena|martha|hazel/i.test(x.name)) || gb[0] || v.find((x) => /^en/i.test(x.lang)); };
if (globalThis.speechSynthesis) { voices(); speechSynthesis.onvoiceschanged = voices; }
export async function speak(text, { onStart, onEnd, muted = false } = {}) {
  const guess = 700 + text.length * 62; onStart?.(); duck(SOFT);
  if (voice && !muted) await Promise.race([sleep(guess * 1.6 + 1500), new Promise((r) => { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(text); u.voice = voice; u.lang = voice.lang; u.pitch = 1.25; u.rate = 1.03; u.onend = u.onerror = r; speechSynthesis.speak(u); })]);
  else { if (ac && !muted) { let t = ac.currentTime; for (const w of text.split(' ').slice(0, 40)) { tone(66 + Math.floor(Math.random() * 9), t, 0.09, { type: 'triangle', vol: 0.1, slide: 2 }); t += 0.06 + w.length * 0.03; } } await sleep(guess); }
  onEnd?.(); duck(LOUD);
}
export const hush = () => globalThis.speechSynthesis?.cancel();
