import { BOARDS, CATEGORIES, CAT_IDS, LENGTHS, LEVELS } from '/shared/boards.js';
import { World } from './world.js';
import { makeGusta } from './gusta.js';
import * as A from './audio.js';

const $ = (s) => document.querySelector(s), stage = $('#stage'), speech = $('#speech'), pop = $('#pop'), sleep = A.sleep;
const h = (tag, a = {}, ...kids) => { const e = document.createElement(tag); for (const [k, v] of Object.entries(a || {})) { if (v === undefined || v === null || v === false) continue; if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (k === 'style') e.style.cssText = v; else e.setAttribute(k, v); } e.append(...kids.flat(9).filter((x) => x !== null && x !== undefined && x !== false)); return e; };
const mute = new URLSearchParams(location.search).has('mute');
const world = new World($('#world')), gusta = makeGusta($('#gusta')); world.load('cinder'); $('#host').classList.add('large'); gusta.timer(null);
let ws, S = null, seq = -1, got = 0, info = {}, opened = false, live = {}, secure = false, tickSec = -1, dead = false;
const keep = { get: () => { try { return JSON.parse(sessionStorage.getItem('room')); } catch { return null; } }, set: (v) => { try { sessionStorage.setItem('room', JSON.stringify(v)); } catch { /* fine */ } } };
const team = (id) => S.teams.find((t) => t.id === id), send = (o) => ws.readyState === 1 && ws.send(JSON.stringify(o));
const face = (t, s) => h('div', { class: 'face', style: `--c:${t.color};${s ? `--s:${s};` : ''}${t.photo ? `background-image:url(${t.photo})` : ''}` }, t.photo ? '' : t.name[0].toUpperCase());
const cogs = (list) => h('div', { class: 'cogs' }, CAT_IDS.map((c) => h('i', { style: `--k:${CATEGORIES[c].color}`, class: list.includes(c) ? 'on' : '' })));
const signed = (n) => (n > 0 ? `+${n}` : n < 0 ? `−${-n}` : '0');

function connect() {
  ws = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}`);
  ws.onopen = () => { send({ t: 'tv', ...(keep.get() || {}) }); };
  ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.t === 'room') { keep.set({ code: m.code, key: m.key }); seq = -1; } else if (m.t === 'state') { S = m; got = performance.now(); if (opened) update(); } else if (m.t === 'live') { live[m.id] = m.v; race(); } else if (m.t === 'replaced') { dead = true; notice('This game moved to another screen'); } };
  ws.onclose = () => { if (!dead) { notice('Reconnecting…'); setTimeout(connect, 1200); } };
}
const notice = (t) => { $('#notice').textContent = t || ''; $('#notice').hidden = !t; };
const timeLeft = () => (S.paused ? S.left : Math.max(0, S.left - (performance.now() - got)));

/** Gusta says something. Resolves when she has finished, or when the phase has moved on. */
async function say(text, bubble = true) {
  if (!text) return; const mine = seq; speech.textContent = text; speech.hidden = !bubble; gusta.talk(true);
  await A.speak(text, { muted: mute }); if (mine === seq || speech.textContent === text) { gusta.talk(false); speech.hidden = true; }
}
function show(...els) { stage.replaceChildren(...els.filter(Boolean)); }
const panel = (on, covers = on) => { document.body.classList.toggle('panel', on); busy = covers; }; let busy = false;

async function update() {
  notice(S.paused ? 'Paused' : ''); world.load(S.settings.board); world.moving = S.phase === 'move'; world.teams(S.teams); rail();
  if (S.seq === seq) { live_patch(); return; }
  const mine = (seq = S.seq); A.hush(); speech.hidden = true; gusta.talk(false); pop.replaceChildren(); tickSec = -1; const timed = ['roll', 'question', 'challenge', 'gallery', 'event', 'wager'].includes(S.phase); gusta.timer(timed ? 1 : null); gusta.wind(20);
  $('#host').classList.toggle('large', ['lobby', 'intro', 'roll', 'move'].includes(S.phase));
  const on = () => mine === seq;
  try { await (phases[S.phase] || (() => {}))(S.data, on, S); } catch (e) { console.error(e); }
  if (on() && !timed) send({ t: 'done', seq: mine });
}
function rail() {
  $('#rail').replaceChildren(...S.teams.map((t) => { const die = S.phase === 'roll' && S.data.dice?.[t.id]; const tag = die ? `Rolled ${die}` : t.replied && S.phase !== 'roll' ? 'Ready' : ''; return h('div', { class: `plaque ${t.online ? '' : 'off'}`, style: `--c:${t.color}` }, face(t), h('div', { class: 'col' }, h('div', { class: 'nm' }, (t.shield ? '☂️ ' : '') + t.name), S.phase === 'lobby' ? h('div', {}, t.players.join(', ')) : h('div', { class: 'rw' }, cogs(t.cogs), h('div', { class: 'sc' }, String(t.score)))), tag && h('div', { class: 'tag' }, tag)); }));
  $('#rail').className = S.teams.length > 5 ? 'many' : '';
  $('#top').replaceChildren(...(['lobby', 'podium'].includes(S.phase) ? [] : [S.phase === 'intro' ? h('span', {}, BOARDS[S.settings.board].name) : h('span', {}, `Round ${S.round} of ${S.rounds}. First to ${S.target} cogs`), h('span', {}, `Join with code ${S.code}`)]));
}
let replied = '', seen = new Set();
function live_patch() {
  if (S.phase === 'lobby') return lobby();
  const r = S.teams.filter((t) => t.replied || S.data.dice?.[t.id]).map((t) => t.id).join(); if (r !== replied) { if (r.length > replied.length) A.fx(S.phase === 'roll' ? 'roll' : 'lock'); replied = r; }
}

// ---------- lobby ----------
function joinBase() { if (info.publicUrl) return info.publicUrl.replace(/\/$/, ''); const local = ['localhost', '127.0.0.1'].includes(location.hostname); const host = local && info.lan ? info.lan : location.hostname; if (secure && info.ports?.https) return `https://${host}:${info.ports.https}`; return `${location.protocol}//${host}${location.port ? `:${location.port}` : ''}`; }
let lobbySig = '';
function lobby() {
  for (const t of S.teams) if (!seen.has(t.id)) { seen.add(t.id); A.fx('join'); world.burst(t.id, [t.color, '#fff']); } for (const t of S.teams) if (t.cry && !seen.has(t.cry)) { seen.add(t.cry); A.playClip(t.cry); }
  const url = `${joinBase()}/?c=${S.code}`, sig = url + JSON.stringify(S.settings) + S.teams.length; if (sig === lobbySig && stage.querySelector('.lobby')) return; lobbySig = sig; const b = BOARDS[S.settings.board], l = LENGTHS[S.settings.length];
  show(h('div', { class: 'title' }, h('h1', {}, 'Clever Clogs'), h('p', {}, `${b.name}: ${b.tagline.toLowerCase()}. ${l.name} game, ${LEVELS[S.settings.level].toLowerCase()} questions.`)),
    h('div', { class: 'lobby' }, h('img', { src: `/qr.svg?u=${encodeURIComponent(url)}`, alt: 'QR code to join' }), h('div', {}, 'Scan to join, or type this code'), h('div', { class: 'code' }, S.code), h('div', { class: 'url' }, joinBase()), info.ports?.https && location.protocol === 'http:' && !info.publicUrl && h('button', { onclick: () => { secure = !secure; lobbySig = ''; lobby(); } }, secure ? 'Use the simple address' : 'Turn on sound recording')),
    !S.teams.length && h('div', { class: 'steps' }, h('div', {}, h('b', {}, 'Walk'), 'Roll on your phone and choose which way round the board to go.'), h('div', {}, h('b', {}, 'Answer'), 'Land on a colour and get its question right to win that cog.'), h('div', {}, h('b', {}, 'Watch out'), `${b.hazard.name}: ${b.hazard.rule.toLowerCase()}.`)));
}

// ---------- phases ----------
const cardFor = (d, ...kids) => { const c = CATEGORIES[d.cat]; return h('div', { class: `card ${d.results ? 'rev' : ''}`, style: `--k:${c?.color || 'var(--delft)'}` }, c && h('div', { class: 'cat' }, `${c.icon} ${c.name}${d.final ? ': the final question' : ''}`), ...kids); };
const optionList = (d, rev) => {
  const pics = d.options.every((o) => o.img) && d.type === 'choice', who = (i) => rev && h('div', { class: 'faces' }, S.teams.filter((t) => d.results[t.id]?.at === i).map((t) => face(t, '3rem')));
  return h('div', { class: `answers ${pics ? 'pics' : ''}` }, d.options.map((o) => h('div', { class: `ans ${rev ? (o.i === d.answer ? 'yes' : 'no') : ''}` }, o.img && h('img', { src: o.img, class: pics ? '' : 'mini', alt: '' }), (o.label || !pics) && h('span', {}, o.label), who(o.i))));
};
const picture = (d) => (d.media?.kind === 'image' ? h('div', { class: 'pic flagged' }, h('img', { src: d.media.url, alt: '' })) : d.media?.kind === 'text' ? h('div', { class: 'word' }, d.media.text, d.media.sub && h('small', {}, d.media.sub)) : null);
const beats = (d) => h('div', { class: 'beats' }, [0, ...d.media.gaps].map(() => h('i')));
const flash = (i) => { const b = stage.querySelectorAll('.beats i')[i]; if (b) { b.classList.add('on'); setTimeout(() => b.classList.remove('on'), 170); } };

const phases = {
  async lobby() { panel(false); world.overview(); world.millSpeed = 0.25; live = {}; lobbySig = ''; A.music('lobby'); lobby(); },
  async intro(d) { panel(false); world.overview(); A.music(S.settings.board); const b = BOARDS[S.settings.board]; show(h('div', { class: 'steps' }, h('div', {}, h('b', {}, 'Walk'), 'Roll, then choose forwards or backwards.'), h('div', {}, h('b', {}, 'Answer'), 'Everyone plays every question. Standing on its colour? Get it right to win the cog.'), h('div', {}, h('b', {}, `${b.hazard.icon} ${b.hazard.name}`), `${b.hazard.rule}.`))); await say(d.say); await sleep(2500); },
  async roll(d) { panel(false); show(); world.overview(); replied = ''; A.music(S.settings.board); await say(d.say); },
  async move(d, on) {
    panel(false); show(); const B = BOARDS[S.settings.board];
    for (const s of d.steps) {
      const t = team(s.team); if (!t || !on()) continue; const p = world.pieces.get(s.team); if (p && p.pos !== s.from) { p.pos = s.from; world.place(p); } world.focus(s.team);
      pop.replaceChildren(h('div', { class: 'popup', style: `--k:${t.color}` }, h('b', {}, `${t.name}: ${s.n}`))); await sleep(550); for (let i = 0; i < s.n && on(); i++) await world.hop(s.team, s.dir, () => A.fx('hop', i), s.n > 6 ? 1.4 : 1.15);
      pop.replaceChildren(); const e = s.effect;
      if (e && on()) {
        A.fx(e.kind); world.burst(s.team, e.kind === 'gift' ? ['#FFC72E', '#FF7AB6', '#2D8CFF'] : { cinder: ['#FF6A1F', '#FFC72E'], frost: ['#fff', '#9FD8F2'], orbit: ['#B7A6FF', '#1A1F3D'], manor: ['#EAF2FF', '#9B5DE5'] }[S.settings.board], 34);
        pop.replaceChildren(h('div', { class: 'popup', style: `--k:${e.kind === 'gift' ? '#FF8A1F' : '#0E1B4D'}` }, h('span', {}, e.blocked ? '☂️' : e.icon), h('b', {}, e.title), h('div', {}, e.text), e.pts ? h('div', { class: `pts ${e.pts > 0 ? 'plus' : 'minus'}` }, signed(e.pts)) : null));
        if (e.kind === 'hazard' && !e.blocked) { if (e.jump) await world.warp(s.team, e.move); else { if (S.settings.board === 'manor') await world.spook(s.team); await world.shake(s.team); if (e.move !== undefined) { const dir = S.settings.board === 'cinder' ? -1 : 1; while (world.pieces.get(s.team).pos !== e.move && on()) await world.hop(s.team, dir, () => A.fx('hop', 0), 1.7); } } }
        await sleep(1700); pop.replaceChildren();
      } else { const c = CATEGORIES[s.land]; if (c || s.land === 'show') { const q = c || { name: 'Show and tell', icon: '📸', color: '#FF7AB6' }; pop.replaceChildren(h('div', { class: 'popup', style: `--k:${q.color}` }, h('span', {}, q.icon), h('b', {}, q.name))); world.burst(s.team, q.color, 14); await sleep(800); pop.replaceChildren(); } }
    } world.overview();
  },
  async ready(d) { panel(true); A.fx('cat'); const c = CATEGORIES[d.cat]; show(h('div', { class: 'splash', style: `--k:${c.color}` }, h('div', { class: 'disc' }, h('span', {}, c.icon), c.name), d.forCog.length ? h('div', { class: 'ribbon' }, 'Playing for the cog') : null, h('div', { class: 'rowf' }, d.forCog.map((id) => team(id)).filter(Boolean).map((t) => face(t))))); await Promise.all([say(d.say), sleep(1800)]); },
  async question(d, on) {
    panel(true); replied = ''; gusta.wind(50); const pic = picture(d);
    const body = { choice: () => h('div', { class: 'fill' }, pic, optionList(d)), order: () => h('div', { class: 'fill' }, optionList(d)), letters: () => h('div', { class: 'fill' }, h('div', { class: 'tiles' }, [...d.tiles].map((c) => h('b', {}, c)))), pin: () => h('div', { class: 'fill' }, h('div', { class: 'map' }, h('img', { src: '/map.svg', alt: '' }))), slider: () => (pic ? h('div', { class: 'fill' }, pic) : h('div', { class: 'fill' }, h('div', { class: 'word' }, `${d.min} to ${d.max}`))), rhythm: () => h('div', { class: 'fill' }, beats(d)) }[d.type]();
    show(cardFor(d, h('h2', {}, d.prompt), body)); if (d.listen && d.media) A.duck(0); await say(d.prompt, false);
    if (d.media?.kind === 'tune') for (let i = 0; i < 2 && on(); i++) { A.duck(0); await A.playTune(d.media); if (i === 0) await sleep(900); }
    if (d.media?.kind === 'rhythm') for (let i = 0; i < 2 && on(); i++) { A.duck(0); await A.playRhythm(d.media, (k) => on() && flash(k)); await sleep(700); } if (on() && !d.listen) A.duck(A.SOFT);
  },
  async reveal(d, on) {
    panel(true); const anyRight = Object.values(d.results).some((r) => r.right), won = S.teams.filter((t) => d.results[t.id]?.cog), R = (t) => d.results[t.id] || {}; gusta.wind(anyRight ? 160 : 8); A.duck(A.SOFT); const span = d.max - d.min, X = (v) => ((v - d.min) / span) * 100, rows = S.teams.filter((t) => t.online);
    const body = { choice: () => h('div', { class: 'fill' }, picture(d), optionList(d, true)), order: () => h('div', { class: 'fill' }, h('div', { class: 'table' }, d.answer.map((i, k) => h('div', { class: 'tr' }, h('span', { class: 'pl' }, String(k + 1)), d.options[i].img && h('img', { src: d.options[i].img, style: 'height:3rem', alt: '' }), h('span', { class: 'gr' }, d.options[i].label), h('span', {}, d.options[i].note || ''))))), letters: () => h('div', { class: 'fill' }, h('div', { class: 'tiles' }, [...d.answer].map((c) => h('b', { style: 'background:#1E8A45' }, c)))),
      slider: () => h('div', { class: 'fill' }, h('div', { class: 'line', style: 'margin-top:7rem' }, rows.filter((t) => R(t).at !== undefined).sort((a, b) => R(a).at - R(b).at).map((t, i) => h('div', { class: 'at', style: `left:${X(R(t).at)}%;margin-top:${-(i % 2) * 5.4}rem` }, face(t, '3.4rem'), String(R(t).at))), h('div', { class: 'at true', style: `left:${X(d.answer)}%` }, d.answerText))),
      pin: () => h('div', { class: 'fill' }, h('div', { class: 'map' }, h('img', { src: '/map.svg', alt: '' }), h('div', { class: 'x', style: `left:${d.answer.x * 100}%;top:${d.answer.y * 100}%` }), rows.filter((t) => R(t).at && Number.isFinite(R(t).at.x)).map((t) => { const f = face(t); f.style.left = `${R(t).at.x * 100}%`; f.style.top = `${R(t).at.y * 100}%`; return f; }))), rhythm: () => h('div', { class: 'fill' }, beats(d)) }[d.type]();
    show(cardFor(d, h('h2', {}, d.prompt), body, d.fact && h('p', { class: 'fact' }, d.fact), h('div', { class: 'marks' }, [...rows].sort((a, b) => R(b).pts - R(a).pts).map((t) => h('div', { class: `mark ${R(t).right ? 'yes' : ''}` }, face(t), ['choice', 'letters'].includes(d.type) ? t.name : `${t.name}: ${R(t).said}`, h('b', {}, (R(t).cog ? '⚙️ ' : '') + signed(R(t).pts)))))));
    A.fx(won.length ? 'cog' : anyRight ? 'right' : 'wrong'); await Promise.all([say(d.say), sleep(d.fact || d.type === 'order' ? 6000 : 4500), (async () => { if (d.type === 'rhythm') { await sleep(500); await A.playRhythm(d.media, (k) => on() && flash(k)); } })()]);
    if (won.length && on() && won[0].cry) await A.playClip(won[0].cry);
  },
  async challenge(d) { panel(true); A.fx('star', 3); replied = ''; show(h('div', { class: 'card', style: '--k:#FF7AB6' }, h('div', { class: 'cat' }, '📸 Show and tell'), h('h2', {}, d.prompt), h('div', { class: 'fill' }, d.swatch ? h('div', { class: 'swatch', style: `background:${d.swatch}` }) : h('div', { style: 'font-size:17rem' }, { photo: '📸', draw: '🖍️', noise: '🎙️' }[d.kind])), h('p', { class: 'fact' }, d.kind === 'colour' ? 'Closest colour match takes the most points.' : 'The other teams will give you stars.'))); await say(d.say); },
  async gallery(d, on) { panel(true); A.duck(d.kind === 'noise' ? 0 : A.SOFT); const t = team(d.entry.team); show(h('div', { class: 'card', style: '--k:#FF7AB6' }, h('div', { class: 'cat' }, `${d.i + 1} of ${d.of}`), h('h2', {}, d.prompt), h('div', { class: 'wall' }, h('div', { class: 'shot', style: 'max-width:none' }, d.kind === 'noise' ? h('div', { class: 'note' }, '🔊') : h('img', { src: d.entry.url, alt: '' }), t?.name)))); if (d.say) await say(d.say); if (d.kind === 'noise') for (let i = 0; i < 2 && on(); i++) await A.playClip(d.entry.url); },
  async galleryResult(d) { panel(true); A.fx('gift'); show(h('div', { class: 'card', style: '--k:#FF7AB6' }, h('div', { class: 'cat' }, '🏵️ Rosettes'), h('div', { class: 'wall' }, d.entries.slice(0, 5).map((e, i) => h('div', { class: 'shot' }, d.kind === 'noise' ? h('div', { class: 'note' }, '🔊') : h('img', { src: e.url, alt: '' }), h('span', {}, `${i ? '' : '🏵️ '}${team(e.team)?.name}`), e.stars && h('span', {}, `${e.stars.toFixed(1)} stars`), h('b', { style: 'font:400 2.6rem var(--display)' }, `+${e.pts}`)))))); await Promise.all([say(d.say), sleep(5000)]); },
  async eventIntro(d) { panel(false); show(); world.party(); A.fx('alarm'); A.fx('hazard'); for (const t of S.teams) world.shake(t.id); pop.replaceChildren(h('div', { class: 'popup', style: '--k:#E8402A' }, h('span', {}, BOARDS[S.settings.board].hazard.icon), h('b', {}, d.name), h('div', {}, d.how))); await Promise.all([say(d.say), sleep(3500)]); },
  async event(d) { panel(true); live = {}; replied = ''; gusta.wind(300); show(h('div', { class: 'card', style: '--k:#E8402A' }, h('div', { class: 'cat' }, d.name), h('h2', {}, d.how), d.id === 'mash' ? h('div', { class: 'race' }) : h('div', { class: 'fill', style: 'font-size:17rem' }, { needle: '🎯', react: '🚦', blind: '🕰️' }[d.id]))); race(); },
  async eventResult(d) { panel(true); A.fx('right'); show(h('div', { class: 'card', style: '--k:#E8402A' }, h('div', { class: 'cat' }, d.name), h('div', { class: `table ${d.table.length > 5 ? 'tight' : ''}` }, d.table.map((r, i) => { const t = team(r.team); return t && h('div', { class: 'tr' }, h('span', { class: 'pl' }, String(i + 1)), face(t), h('span', { class: 'gr' }, t.name), h('span', {}, r.blocked ? '☂️ Saved' : r.text), h('b', {}, signed(r.pts))); })))); await Promise.all([say(d.say), sleep(4500)]); },
  async standings(d) { panel(true); show(h('div', { class: 'card' }, h('div', { class: 'cat', style: 'background:var(--tulip)' }, `After round ${S.round}`), h('div', { class: `table ${d.order.length > 5 ? 'tight' : ''}` }, d.order.map((id, i) => { const t = team(id); return t && h('div', { class: 'tr' }, h('span', { class: 'pl' }, String(i + 1)), face(t), h('span', { class: 'gr' }, t.name), cogs(t.cogs), h('b', {}, String(t.score))); })))); await Promise.all([say(d.say), sleep(3200)]); },
  async wager(d) { panel(true, false); world.party(); world.millSpeed = 2.2; replied = ''; A.fx('fanfare'); const c = CATEGORIES[d.cat]; show(h('div', { class: 'splash', style: `--k:${c.color}` }, h('div', { class: 'disc' }, h('span', {}, c.icon), c.name), h('div', { class: 'ribbon' }, 'How much will you risk?'))); await say(d.say); },
  async podium(d, on) {
    panel(true, false); world.party(); world.millSpeed = 5; gusta.wind(500); A.fx('fanfare'); const n = Math.min(4, d.table.length), order = [2, 0, 1, 3].filter((i) => i < n);
    show(h('div', { class: 'podium' }, order.map((i) => { const r = d.table[i], t = team(r.team); return t && h('div', { class: 'st', style: `--c:${t.color}` }, i === 0 ? h('div', { style: 'font-size:5rem;line-height:1' }, '🏆') : null, face(t), t.name, h('small', {}, `${r.cogs.length} cog${r.cogs.length === 1 ? '' : 's'}`), h('div', { class: 'bl', style: `height:${[24, 17, 12, 8][i]}rem` }, String(r.score))); })));
    const party = setInterval(() => { if (!on()) return clearInterval(party); const p = S.teams[Math.floor(Math.random() * S.teams.length)]; if (p) world.burst(p.id, ['#FFC72E', '#E8402A', '#2D8CFF', '#fff'], 20); }, 900); const w = team(d.table[0].team); await say(d.say); if (on() && w?.cry) await A.playClip(w.cry);
  },
};
function race() { const r = stage.querySelector('.race'); if (!r || S.phase !== 'event') return; const v = { ...S.data.live, ...live }, max = Math.max(30, ...Object.values(v)); if (!r.children.length) r.append(...S.teams.filter((t) => t.online).map((t) => h('div', { class: 'lane', 'data-id': t.id }, face(t), h('div', { class: 'bar', style: `--c:${t.color}` })))); for (const l of r.children) l.lastChild.style.width = `${((v[l.dataset.id] || 0) / max) * 85}%`; }

function frame(now) {
  requestAnimationFrame(frame); world.frame(now, busy); gusta.frame(now);
  if (S?.total && opened && ['roll', 'question', 'challenge', 'gallery', 'event', 'wager'].includes(S.phase)) { const l = timeLeft(); gusta.timer(l / S.total); const s = Math.ceil(l / 1000); if (s <= 5 && s > 0 && s !== tickSec && !S.paused) { tickSec = s; A.fx('tick'); } }
}
requestAnimationFrame(frame);
$('#open').onclick = async () => { if (opened) return; opened = true; try { await A.unlock(); } catch { /* silent TV */ } if (!mute) document.documentElement.requestFullscreen?.().catch(() => {}); navigator.wakeLock?.request('screen').catch(() => {}); $('#gate').remove(); if (S) update(); };
$('#open').focus(); info = await (await fetch('/info')).json().catch(() => ({})); connect();
if (mute) globalThis.__tv = { world, get S() { return S; } };
