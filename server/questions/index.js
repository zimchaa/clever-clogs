// Every generator returns a question object:
// { key, cat, type, prompt, answer, options?, media?, fact?, secs, ...type-specific }
// types: choice | slider | order | pin | letters | rhythm
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as F from './facts.js';
import { countries, byId, by3, outline, outlineSvg, pinDistance, pinPoint } from './geo.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
export const WIKI_DIR = path.join(root, 'data/wiki');
const FLAGS = path.join(root, 'node_modules/flag-icons/flags/4x3');

export const rand = (n) => Math.floor(Math.random() * n);
export const pick = (a) => a[rand(a.length)];
export const shuffle = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = rand(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const sample = (a, n) => shuffle(a).slice(0, n);
const lvl = (list, max, at) => list.filter((x) => (at === undefined ? x.level : x[at]) <= max);
const uniq = (a) => [...new Set(a)];

let wiki = {};
try { wiki = JSON.parse(fs.readFileSync(path.join(WIKI_DIR, 'pack.json'), 'utf8')); } catch { /* optional */ }
for (const k of ['landmarks', 'animals', 'paintings']) wiki[k] = (wiki[k] || []).filter((x) => fs.existsSync(path.join(WIKI_DIR, 'img', path.basename(x.img)))); // delete a picture to retire its question
export const wikiLoaded = () => Object.fromEntries(Object.entries(wiki).filter(([, v]) => Array.isArray(v)).map(([k, v]) => [k, v.length]));

const flag = (c) => ({ file: path.join(FLAGS, `${c.id.toLowerCase()}.svg`) });
const photo = (x) => ({ file: path.join(WIKI_DIR, 'img', path.basename(x.img)) });

function choice(cat, prompt, right, wrongs, extra = {}) {
  const opts = shuffle([right, ...wrongs]).map((o) => (typeof o === 'string' ? { label: o } : o));
  const r = typeof right === 'string' ? right : right.label;
  return { cat, type: 'choice', prompt, options: opts, answer: opts.findIndex((o) => o.label === r), secs: 20, key: prompt + r, ...extra };
}
const near = (c, pool, n) => { // plausible wrong countries: same region first
  const p = shuffle(pool.filter((x) => x.id !== c.id));
  return [...p.filter((x) => x.sub === c.sub), ...p.filter((x) => x.sub !== c.sub && x.region === c.region), ...p.filter((x) => x.region !== c.region)].slice(0, n + 2).sort(() => Math.random() - 0.5).slice(0, n);
};
const looksLike = [['TD', 'RO'], ['ID', 'MC'], ['IE', 'CI'], ['NL', 'LU'], ['AU', 'NZ'], ['ML', 'GN'], ['SN', 'ML'], ['NO', 'IS'], ['SI', 'SK'], ['VE', 'EC'], ['CO', 'EC'], ['CO', 'VE'], ['PL', 'ID'], ['PL', 'MC']];
const tooClose = (a, b) => looksLike.some((p) => p.includes(a.id) && p.includes(b.id));
const pool = (l) => lvl(countries, l);

const G = {
  world: [
    function flagFromName(l) {
      const c = pick(pool(l)); const w = near(c, pool(l).filter((x) => !tooClose(c, x)), 3);
      return choice('world', `Which flag belongs to ${c.name}?`, { label: c.name, img: flag(c) }, w.map((x) => ({ label: x.name, img: flag(x) })), { hideLabels: true, key: 'flag' + c.id });
    },
    function nameFromFlag(l) {
      const c = pick(pool(l)); const w = near(c, pool(l).filter((x) => !tooClose(c, x)), 3);
      return choice('world', 'Whose flag is this?', c.name, w.map((x) => x.name), { media: { kind: 'image', ...flag(c) }, key: 'flag' + c.id });
    },
    function nameFromOutline(l) {
      const p = pool(l).filter((c) => c.area > 9000 && c.geo); const c = pick(p);
      return choice('world', 'Which country has this outline?', c.name, near(c, p, 3).map((x) => x.name), { media: { kind: 'image', svg: outlineSvg(c) }, key: 'outline' + c.id });
    },
    function outlineFromName(l) {
      const p = pool(l).filter((c) => c.area > 20000 && c.geo && outline(c)); const c = pick(p);
      return choice('world', `Which of these is ${c.name}?`, { label: c.name, img: { svg: outlineSvg(c) } }, near(c, p, 3).map((x) => ({ label: x.name, img: { svg: outlineSvg(x) } })), { hideLabels: true, key: 'outline' + c.id });
    },
    function capital(l) {
      const p = pool(l).filter((c) => c.capital.length === 1 && c.id !== 'VA' && !c.name.includes(c.capital[0]) && !c.capital[0].includes(c.name)); const c = pick(p);
      return choice('world', `What is the capital of ${c.name}?`, c.capital[0], near(c, p, 3).map((x) => x.capital[0]), { media: { kind: 'image', ...flag(c) } });
    },
    function findOnMap(l) {
      const c = pick(pool(l).filter((x) => x.geo && x.area > [0, 250000, 100000, 30000][l]));
      return { cat: 'world', type: 'pin', prompt: `Find ${c.name} on the map`, country: c.id, answer: pinPoint(c), secs: 30, key: 'pin' + c.id };
    },
    function neighbour(l) {
      const p = pool(l).filter((c) => c.borders.filter((b) => by3.has(b)).length >= 2); const c = pick(p);
      const nb = c.borders.map((b) => by3.get(b)).filter(Boolean); const r = pick(lvl(nb, l).length ? lvl(nb, l) : nb);
      const not = countries.filter((x) => x.id !== c.id && x.region === c.region && x.level <= Math.max(2, l) && !nb.includes(x));
      return not.length < 3 ? null : choice('world', `Which of these shares a border with ${c.name}?`, r.name, sample(not, 3).map((x) => x.name));
    },
    function biggest(l) {
      const four = spread(pool(l).filter((c) => c.area > 5000), 4, (c) => c.area, 1.35);
      return four && order('world', 'Put these countries in order, biggest first', four.map((c) => ({ label: c.name, img: flag(c), note: `${Math.round(c.area).toLocaleString('en-GB')} km²` })).reverse());
    },
    function population(l) {
      if (!wiki.population) return null;
      const four = spread(wiki.population.map((x) => ({ ...x, c: byId.get(x.id) })).filter((x) => x.c && x.c.level <= l), 4, (x) => x.pop, 1.5);
      return four && order('world', 'Order by number of people, most first', four.map((x) => ({ label: x.c.name, img: flag(x.c), note: `${(x.pop / 1e6).toFixed(1)} million` })).reverse());
    },
    function landmark(l) {
      const p = (wiki.landmarks || []).filter((x) => byId.has(x.country)); if (p.length < 8) return null;
      const x = pick(p.slice(0, l * 40)), c = byId.get(x.country);
      return choice('world', 'Which country would you visit to see this?', c.name, near(c, pool(Math.max(2, l)), 3).map((y) => y.name), { media: { kind: 'image', ...photo(x) }, fact: `This is ${x.name}.`, key: 'lm' + x.name });
    },
  ],
  nature: [
    trivia('nature'), trivia('nature'),
    function group(l) {
      const [a, g] = pick(lvl(F.GROUPS, l, 2)); const plain = ['herd', 'colony', 'pack', 'pod', 'swarm'];
      return choice('nature', `What do you call a group of ${a}?`, `A${/^[aeiou]/.test(g) ? 'n' : ''} ${g}`, sample(uniq(F.GROUPS.map((x) => x[1])).filter((x) => x !== g && !plain.includes(x)), 3).map((x) => `A${/^[aeiou]/.test(x) ? 'n' : ''} ${x}`));
    },
    function baby(l) {
      const [a, b] = pick(lvl(F.BABIES, l, 2)); const clash = { fox: ['pup'], deer: ['calf'] }[a] || [];
      return choice('nature', `What is a baby ${a} called?`, cap(b), sample(uniq(F.BABIES.map((x) => x[1])).filter((x) => x !== b && !clash.includes(x)), 3).map(cap));
    },
    function classify(l) {
      const p = lvl(F.ANIMALS, l, 3); const k = pick(['mammal', 'bird', 'reptile', 'amphibian', 'fish', 'insect']); const yes = p.filter((x) => x[1] === k);
      return yes.length ? choice('nature', `Which of these is ${/^[aeiou]/.test(k) ? 'an' : 'a'} ${k}?`, cap(pick(yes)[0]), sample(p.filter((x) => x[1] !== k), 3).map((x) => cap(x[0]))) : null;
    },
    function heaviest(l) {
      const four = spread(lvl(F.ANIMALS, l, 3), 4, (x) => x[2], 1.9);
      return order('nature', 'Order these animals, heaviest first', four.map((x) => ({ label: cap(x[0]), note: weight(x[2]) })).reverse());
    },
    function species(l) {
      const p = (wiki.animals || []).slice(0, l * 60); if (p.length < 12) return null; const x = pick(p);
      return choice('nature', 'What is this creature?', cap(x.name), sample(p.filter((y) => y.name !== x.name), 3).map((y) => cap(y.name)), { media: { kind: 'image', ...photo(x) }, key: 'sp' + x.name });
    },
  ],
  history: [
    trivia('history'),
    function whenWasIt(l) {
      const [y, t] = pick(lvl(F.EVENTS, l, 2)); const now = new Date().getFullYear(); const span = y < 1500 ? 600 : y < 1800 ? 300 : 120;
      const min = Math.max(0, Math.round((y - span * (0.2 + Math.random() * 0.6)) / 10) * 10), max = Math.min(now, min + span);
      return { cat: 'history', type: 'slider', prompt: `In what year was it that ${t}?`, min, max, step: 1, answer: y, tol: span * 0.22, unit: '', secs: 25, key: t };
    },
    function timeline(l) {
      const four = spread(lvl(F.EVENTS, l, 2), 4, (x) => x[0], 0, 12);
      return order('history', 'Put these in order, earliest first', four.map((x) => ({ label: cap(x[1]), note: `${x[0]}` })));
    },
    function whichFirst(l) {
      const three = spread(lvl(F.EVENTS, l, 2), 3, (x) => x[0], 0, 20);
      return choice('history', 'Which of these happened first?', cap(three[0][1]), three.slice(1).map((x) => cap(x[1])), { fact: three.map((x) => `${x[0]}: ${x[1]}`).join('. ') + '.' });
    },
    function whoDid(l) {
      const p = lvl(F.PEOPLE, l, 2), x = pick(p);
      return choice('history', `Who is remembered for ${x[1]}?`, x[0], sample(p.filter((y) => y !== x), 3).map((y) => y[0]));
    },
    function knownFor(l) {
      const p = lvl(F.PEOPLE, l, 2), x = pick(p);
      return choice('history', `What is ${x[0]} remembered for?`, cap(x[1]), sample(p.filter((y) => y !== x), 3).map((y) => cap(y[1])), { key: 'kf' + x[0] });
    },
  ],
  science: [
    trivia('science'), trivia('science'),
    function symbol(l) {
      const p = lvl(F.ELEMENTS, l, 3), x = pick(p);
      return choice('science', `What is the chemical symbol for ${x[0].toLowerCase()}?`, x[1], sample(uniq([x[0].slice(0, 2), x[0][0] + (x[0][2] || 'n'), ...sample(F.ELEMENTS, 6).map((e) => e[1])]).filter((s) => s !== x[1]), 3));
    },
    function element(l) {
      const p = lvl(F.ELEMENTS, l, 3), x = pick(p);
      return choice('science', 'Which element is this?', x[0], sample(p.filter((y) => y !== x), 3).map((y) => y[0]), { media: { kind: 'text', text: x[1], sub: `${x[2]}` }, key: 'el' + x[0] });
    },
    function planetSize() {
      const four = spread(F.PLANETS, 4, (x) => x[1], 1.01);
      return order('science', 'Order these planets, biggest first', four.map((x) => ({ label: x[0], note: `${x[1].toLocaleString('en-GB')} km across` })).reverse());
    },
    function planetOrder() {
      const four = sample(F.PLANETS.map((x, i) => [x[0], i]), 4).sort((a, b) => a[1] - b[1]);
      return order('science', 'Order these planets, closest to the Sun first', four.map((x) => ({ label: x[0], note: `No. ${x[1] + 1}` })));
    },
    function sum(l) {
      const a = 3 + rand(9), b = 3 + rand(9 + l * 3), c = 2 + rand(l * 12); const plus = Math.random() < 0.5 || a * b - c < 6; const ans = a * b + (plus ? c : -c);
      return choice('science', `${a} × ${b} ${plus ? '+' : '−'} ${c} = ?`, `${ans}`, sample(uniq([ans + a, ans - a, ans + 10, ans - 10, ans + 2, ans + b]).filter((x) => x !== ans && x > 0), 3).map(String));
    },
    function sequence(l) {
      const kind = rand(l + 1); let s;
      if (kind === 0) { const a = 1 + rand(9), d = 3 + rand(9); s = [0, 1, 2, 3, 4].map((i) => a + d * i); }
      else if (kind === 1) { const a = 1 + rand(5); s = [0, 1, 2, 3, 4].map((i) => a * 2 ** i); }
      else if (kind === 2) { const a = 1 + rand(5); s = [0, 1, 2, 3, 4].map((i) => (a + i) ** 2); }
      else { const a = 1 + rand(4), b = a + 1 + rand(4); s = [a, b]; while (s.length < 6) s.push(s.at(-1) + s.at(-2)); }
      const ans = s.pop(), d = ans - s.at(-1);
      return choice('science', 'What number comes next?', `${ans}`, sample(uniq([ans + 1, ans - 1, ans + d, ans - 2, ans + 3]).filter((x) => x !== ans), 3).map(String), { media: { kind: 'text', text: s.join(', ') + ', ?' }, key: 'seq' + s });
    },
    function dots(l) {
      const n = 15 + rand([0, 30, 60, 110][l]); const pts = scatter(n);
      return { cat: 'science', type: 'slider', prompt: 'Roughly how many dots? No counting out loud', media: { kind: 'image', svg: dotSvg(pts) }, min: 0, max: [0, 80, 120, 200][l], step: 1, answer: n, tol: n * 0.4, unit: ' dots', secs: 15, key: 'dots' + n };
    },
  ],
  sound: [
    trivia('sound'),
    function nameThatTune(l) {
      const p = lvl(F.TUNES, l, 1), x = pick(p);
      return choice('sound', 'Name that tune', x[0], sample(p.filter((y) => y !== x), 3).map((y) => y[0]), { media: { kind: 'tune', notes: x[3], bpm: x[2] }, secs: 25, listen: true, key: 'tune' + x[0] });
    },
    function nameThatTuneAgain(l) { return G.sound[1](l); },
    rhythm, rhythm,
    function countNotes(l) {
      const n = 5 + rand(4 + l * 2); const notes = Array.from({ length: n }, () => `${pick(['C5', 'D5', 'E5', 'G5', 'A5'])}:${pick([0.25, 0.5, 0.5])}`).join(' ');
      return choice('sound', 'How many notes did you hear?', `${n}`, sample([n - 2, n - 1, n + 1, n + 2], 3).map(String), { media: { kind: 'tune', notes, bpm: 110 }, secs: 18, listen: true, key: 'count' + notes });
    },
    function highest(l) {
      const step = [0, 5, 3, 1][l], base = 55 + rand(8); const ps = shuffle([0, 1, 2, 3]).map((i) => base + i * step); const hi = ps.indexOf(Math.max(...ps));
      return { cat: 'sound', type: 'choice', prompt: 'Which note was the highest?', options: ['First', 'Second', 'Third', 'Fourth'].map((label) => ({ label })), answer: hi, media: { kind: 'tune', midi: ps, bpm: 70 }, secs: 18, listen: true, fixed: true, key: 'hi' + ps };
    },
  ],
  words: [
    trivia('words'),
    function anagram(l) {
      const [w, clue] = pick(Object.entries(F.ANAGRAMS).filter(([k]) => +k <= l).flatMap(([, v]) => v));
      let t; do t = shuffle([...w]).join(''); while (t === w);
      return { cat: 'words', type: 'letters', prompt: `Unscramble it: ${clue.toLowerCase()}`, tiles: t, answer: w, secs: 35, key: 'an' + w };
    },
    function anagramAgain(l) { return G.words[1](l); },
    function spelling(l) { const [w, bad] = pick(lvl(F.SPELLINGS, l, 2)); return choice('words', 'Which spelling is right?', w, bad, { key: 'sp' + w }); },
    function synonym(l) { const [w, s, bad] = pick(lvl(F.SYNONYMS, l, 3)); return choice('words', `Which word means the same as “${w}”?`, cap(s), bad.map(cap)); },
    function author(l) { const p = lvl(F.BOOKS, l, 2), x = pick(p); return choice('words', `Who wrote “${x[0]}”?`, x[1], sample(uniq(p.map((y) => y[1])).filter((y) => y !== x[1]), 3)); },
    function artist(l) { const p = lvl(F.ART, l, 2), x = pick(p); return choice('words', `Who created “${x[0]}”?`, x[1], sample(F.ART.filter((y) => y !== x), 3).map((y) => y[1])); },
    function painting(l) {
      const p = (wiki.paintings || []).slice(0, l * 25), all = uniq(p.map((y) => y.artist)); if (all.length < 6) return null; const x = pick(p);
      return choice('words', 'Who painted this?', x.artist, sample(all.filter((y) => y !== x.artist), 3), { media: { kind: 'image', ...photo(x) }, fact: `It is called “${x.name}”.`, key: 'pt' + x.name });
    },
    function noVowels(l) {
      const all = Object.entries(F.ANAGRAMS).filter(([k]) => +k <= l).flatMap(([, v]) => v), w = pick(all)[0];
      return choice('words', 'Which word lost its vowels?', w, sample(all.filter((y) => y[0] !== w), 3).map((y) => y[0]), { media: { kind: 'text', text: w.replace(/[AEIOU]/g, '').split('').join(' ') }, secs: 12, key: 'nv' + w });
    },
  ],
};

function trivia(cat) {
  return function triviaQ(l) { const x = pick(F.TRIVIA.filter((t) => t[0] === cat && t[4] <= l)); return choice(cat, x[1], x[2], x[3], { fact: x[5] }); };
}
function rhythm(l) {
  const gaps = pick(F.RHYTHMS[Math.max(1, l - rand(2))]), bpm = 85 + rand(5) * 8;
  return { cat: 'sound', type: 'rhythm', prompt: 'Listen, then tap the rhythm back', gaps, bpm, answer: gaps, media: { kind: 'rhythm', gaps, bpm }, secs: 22, listen: true, key: 'rh' + gaps + bpm };
}
const cap = (s) => s[0].toUpperCase() + s.slice(1);
const weight = (kg) => (kg >= 1000 ? `${kg / 1000} tonnes` : kg >= 1 ? `${kg} kg` : kg >= 0.001 ? `${+(kg * 1000).toFixed(1)} g` : 'under a gram');
/** n items, ascending, each clearly separated from the next by a ratio or a minimum gap. */
function spread(list, n, val, ratio, gap = 0) {
  for (let t = 0; t < 200; t++) {
    const s = sample(list, n).sort((a, b) => val(a) - val(b));
    if (s.length === n && s.every((x, i) => !i || (val(x) > val(s[i - 1]) * (ratio || 1) && val(x) - val(s[i - 1]) >= gap))) return s;
  }
  return null;
}
function order(cat, prompt, sorted) { // sorted = correct order; options are shuffled; answer = option indexes in correct order
  if (!sorted) return null;
  let options; do options = shuffle(sorted); while (options.every((o, i) => o === sorted[i]));
  return { cat, type: 'order', prompt, options, answer: sorted.map((o) => options.indexOf(o)), secs: 35, key: prompt + sorted.map((x) => x.label) };
}
function scatter(n) { const p = []; let tries = 0; while (p.length < n && tries++ < 40000) { const q = [15 + Math.random() * 570, 15 + Math.random() * 370]; if (p.every((r) => Math.hypot(r[0] - q[0], r[1] - q[1]) > 19)) p.push(q); } return p; }
const dotSvg = (p) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 400">${p.map(([x, y]) => `<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="8" fill="${pick(['#16307F', '#E8402A', '#2FB45A'])}"/>`).join('')}</svg>`;

export const generators = G;

/** Make a fresh question. `used` is a Set of keys already seen in this game; `ok` can veto types. */
export function makeQuestion(cat, level = 2, used = new Set(), ok = () => true) {
  for (let i = 0; i < 80; i++) {
    let q = null; try { q = pick(G[cat])(level); } catch { /* a wiki pack with a gap in it shouldn't stop the party */ }
    if (!q || !ok(q)) continue;
    if (used.has(q.key) && i < 70) continue;
    used.add(q.key);
    return q;
  }
  return G[cat][0](level);
}

/** 0..1 quality of an answer. */
export function grade(q, a, junior = false) {
  if (a === null || a === undefined) return 0;
  switch (q.type) {
    case 'choice': return a === q.answer ? 1 : 0;
    case 'letters': return String(a).toUpperCase() === q.answer ? 1 : 0;
    case 'slider': { const e = Math.abs(a - q.answer), t = q.tol * (junior ? 2 : 1); return Number.isFinite(e) ? Math.max(0, 1 - e / t) : 0; }
    case 'order': { // fraction of pairs the right way round, with chance taken off
      if (!Array.isArray(a) || a.length !== q.answer.length || new Set(a).size !== a.length || !a.every((x) => q.answer.includes(x))) return 0;
      let ok = 0, all = 0; for (let i = 0; i < a.length; i++) for (let j = i + 1; j < a.length; j++) { all++; if (q.answer.indexOf(a[i]) < q.answer.indexOf(a[j])) ok++; }
      return Math.max(0, (ok / all - 0.5) * 2);
    }
    case 'pin': { if (!Number.isFinite(a?.x) || !Number.isFinite(a?.y)) return 0; const d = pinDistance(byId.get(q.country), a); return Math.max(0, 1 - d / (junior ? 5000 : 2500)); }
    case 'rhythm': { // compare tap gaps with target gaps, ignoring overall tempo differences up to a point
      if (!Array.isArray(a)) return 0; const g = a.slice(1).map((t, i) => t - a[i]); if (g.length !== q.gaps.length || g.some((x) => !(x > 0))) return 0;
      const gs = g.reduce((x, y) => x + y, 0), ts = q.gaps.reduce((x, y) => x + y, 0);
      const err = g.reduce((s, x, i) => s + Math.abs(x / gs - q.gaps[i] / ts), 0); const tempo = Math.abs(Math.log(gs / ((ts * 60000) / q.bpm)));
      return Math.max(0, 1 - (err * 2 + Math.max(0, tempo - 0.15) * 0.8) / (junior ? 1.8 : 1.1));
    }
  }
  return 0;
}
export function describe(q, a) { // how an answer reads on screen
  if (a === null || a === undefined) return 'No answer';
  switch (q.type) {
    case 'choice': return q.options[a]?.label ?? 'No answer';
    case 'slider': return `${a}${q.unit}`;
    case 'pin': { const d = Number.isFinite(a?.x) ? pinDistance(byId.get(q.country), a) : null; return d === null ? 'No answer' : d === 0 ? 'Spot on' : `${d.toLocaleString('en-GB')} km out`; }
    case 'letters': return String(a).slice(0, 14);
    case 'order': return `${Math.round(grade(q, a) * 100)}% in order`;
    case 'rhythm': return `${Math.round(grade(q, a) * 100)}% match`;
  }
}
export function answerText(q) {
  switch (q.type) {
    case 'choice': return q.options[q.answer].label;
    case 'slider': return `${q.answer}${q.unit}`;
    case 'pin': return byId.get(q.country).name;
    case 'letters': return q.answer;
    case 'order': return q.answer.map((i) => q.options[i].label).join(', then ');
    case 'rhythm': return 'Hear it once more';
  }
}
