import { BOARDS, CATEGORIES, CAT_IDS, LENGTHS, LEVELS, TEAM_COLORS } from '/shared/boards.js';
import { canRecord, record, shrink, squareFace } from './media.js';

const $ = (s) => document.querySelector(s), main = $('#main'), bar = $('#bar'), veil = $('#veil');
const h = (tag, a = {}, ...kids) => {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(a || {})) { if (v === undefined || v === null || v === false) continue; if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (k === 'style') e.style.cssText = v; else if (k in e && typeof v !== 'string') e[k] = v; else e.setAttribute(k, v === true ? '' : v); }
  e.append(...kids.flat(9).filter((x) => x !== null && x !== undefined && x !== false)); return e;
};
const put = (e, ...kids) => e.replaceChildren(...kids.flat(9).filter((x) => x !== null && x !== undefined && x !== false));
const btn = (text, on, cls = '', a = {}) => h('button', { class: `btn ${cls}`, onclick: on, ...a }, text);
const buzz = (p) => navigator.vibrate?.(p);
const store = { get: (k) => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* private mode */ } } };

let ws, S = null, code = (new URLSearchParams(location.search).get('c') || store.get('code') || '').toUpperCase(), token = store.get('token:' + code), shown = '', cleanup = null, dead = false, lastFeel = -1;
const send = (o) => ws?.readyState === 1 && ws.send(JSON.stringify(o));
const act = (o) => send({ t: 'act', seq: S.seq, ...o });
const myTeam = () => S.teams.find((t) => t.id === S.me.team);

function connect() {
  ws = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}`);
  ws.onopen = () => { veil.hidden = true; if (token) send({ t: 'join', code, token, rec: canRecord() }); else if (code) send({ t: 'look', code }); else joinScreen(); };
  ws.onmessage = (e) => {
    const m = JSON.parse(e.data);
    if (m.t === 'state') { S = m; draw(); }
    else if (m.t === 'joined') { token = m.token; store.set('code', code); store.set('token:' + code, token); keepAwake(); }
    else if (m.t === 'look') joinScreen(m);
    else if (m.t === 'noroom') { token = null; const was = code; code = ''; joinScreen(null, was ? `There’s no game called ${was}. Check the code on the TV.` : ''); }
    else if (m.t === 'stale') { token = null; send({ t: 'look', code }); }
    else if (m.t === 'error') joinScreen(null, m.msg);
    else if (m.t === 'removed') { token = null; dead = true; cover('You’ve been taken out of this game', 'Refresh the page to join again.'); }
    else if (m.t === 'replaced') { dead = true; cover('This game is open somewhere else', 'You’re playing in another tab. Refresh to play here instead.'); }
  };
  ws.onclose = () => { if (dead) return; cover('Reconnecting…', 'Stay on this page. Your score is safe.'); setTimeout(connect, 1200); };
}
function cover(a, b) { veil.replaceChildren(h('h2', {}, a), h('p', {}, b)); veil.hidden = false; }
let lock; async function keepAwake() { try { lock = await navigator.wakeLock?.request('screen'); } catch { /* fine */ } }
document.addEventListener('visibilitychange', () => { if (!document.hidden) { if (token) keepAwake(); if (!dead && ws?.readyState > 1) connect(); } });

// ---------- joining ----------
function joinScreen(look, err) {
  bar.hidden = true; main.className = ''; shown = 'join';
  if (!look) {
    const i = h('input', { type: 'text', class: 'code', maxLength: 4, value: code, autocomplete: 'off', autocapitalize: 'characters', 'aria-label': 'Game code' });
    const go = () => { code = i.value.trim().toUpperCase(); if (code.length === 4) { token = store.get('token:' + code); send(token ? { t: 'join', code, token, rec: canRecord() } : { t: 'look', code }); } };
    i.addEventListener('input', () => i.value.length === 4 && go()); i.value = code;
    return put(main, h('h1', {}, 'Clever Clogs'), err && h('p', { class: 'err' }, err), h('label', {}, 'Game code from the TV', i), btn('Join', go, 'go'), h('p', { class: 'soft' }, 'Is this the big screen? ', h('a', { href: '/tv', style: 'color:#fff' }, 'Open the TV view')));
  }
  code = look.code; const taken = look.teams.map((t) => t.color); let color = TEAM_COLORS.find((c) => !taken.includes(c)), team = null, junior = false;
  const name = h('input', { type: 'text', maxLength: 14, value: store.get('name') || '', placeholder: 'Your name', autocomplete: 'off' }), tn = h('input', { type: 'text', maxLength: 18, placeholder: 'The Clog Dancers', autocomplete: 'off' });
  name.value = store.get('name') || '';
  const sw = h('div', { class: 'swatches', role: 'group', 'aria-label': 'Team colour' }, TEAM_COLORS.map((c, i) => h('button', { style: `--k:${c}`, 'aria-label': `Colour ${i + 1}`, disabled: taken.includes(c), 'aria-pressed': String(c === color), onclick: (e) => { color = c; for (const b of sw.children) b.setAttribute('aria-pressed', String(b === e.currentTarget)); } })));
  const jr = h('input', { type: 'checkbox', style: 'width:26px;height:26px;flex:none', onchange: () => { junior = jr.checked; } });
  const form = h('div', { class: 'panel' }, h('label', {}, 'Team name', tn), sw, h('label', { style: 'display:flex;align-items:center;gap:12px;font-weight:400' }, jr, h('span', {}, h('b', {}, 'Junior team. '), 'Fewer choices and kinder marking')));
  const seg = h('div', { class: 'seg' }, h('button', { 'aria-pressed': 'true', onclick: (e) => choose(null, e) }, 'New team'), look.teams.map((t) => h('button', { 'aria-pressed': 'false', style: `border-left:10px solid ${t.color}`, onclick: (e) => choose(t.id, e) }, t.name, h('small', {}, t.players.join(', ')))));
  const choose = (id, e) => { team = id; form.hidden = !!id; for (const b of seg.children) b.setAttribute('aria-pressed', String(b === e.currentTarget)); };
  const warn = h('p', { class: 'err', hidden: !err }, err || '');
  put(main, h('h1', {}, 'Clogs on'), warn, h('label', {}, 'Your name', name), look.teams.length ? seg : null, form, btn('Join the game', () => { const n = name.value.trim(); if (!n) { warn.textContent = 'Type your name first.'; warn.hidden = false; return name.focus(); } store.set('name', n); send({ t: 'join', code, name: n, team, teamName: tn.value.trim(), color, junior, rec: canRecord() }); }, 'go'));
}

// ---------- in the game ----------
function face(t) { return h('div', { class: 'face', style: `--c:${t.color};${t.photo ? `background-image:url(${t.photo})` : ''}` }, t.photo ? '' : t.name[0].toUpperCase()); }
function draw() {
  const t = myTeam(); if (!t) return; if (!dead) veil.hidden = true;
  bar.hidden = false; bar.style.setProperty('--c', t.color);
  put(bar, face(t), h('div', { class: 'who' }, t.name, h('div', { class: 'cogs' }, CAT_IDS.map((c) => h('i', { style: `--k:${CATEGORIES[c].color}`, class: t.cogs.includes(c) ? 'on' : '' })))), t.shield && h('span', { title: 'Umbrella' }, '☂️'), h('div', { class: 'pts' }, String(t.score)));
  const key = [S.seq, S.phase, !!S.reply, S.paused, S.tv, S.phase === 'lobby' || S.phase === 'roll' ? JSON.stringify([S.settings, S.teams, S.data, S.me]) : S.me.captain].join('|');
  if (key === shown) return; shown = key; cleanup?.(); cleanup = null; main.className = ''; main.style.background = '';
  let v;
  if (!S.tv && S.phase !== 'lobby') v = mid('📺', 'The TV has gone missing', 'The game will carry on when the big screen is back.');
  else if (S.paused) v = mid('⏸️', 'Paused', '');
  else if (S.reply && !['lobby', 'roll'].includes(S.phase)) v = mid('🔒', S.phase === 'gallery' ? 'Stars given' : 'Locked in', S.reply.by && S.reply.by !== S.me.name ? `${S.reply.by} answered for the team` : 'Eyes on the TV');
  else v = (views[S.phase] || views.idle)(S.data, t);
  main.replaceChildren(...[v].flat().filter(Boolean), ...(S.me.captain && !['lobby', 'podium'].includes(S.phase) ? [bossBar()] : []));
}
const mid = (icon, a, b, ...more) => h('div', { class: 'mid' }, h('div', { class: 'big' }, icon === '🥿' ? h('img', { src: '/clog.svg', alt: '', style: 'height:6rem' }) : icon), h('h2', {}, a), b && h('p', { class: 'soft' }, b), more);
const bossBar = () => h('div', { class: 'boss' }, btn(S.paused ? 'Resume' : 'Pause', () => send({ t: 'pause' }), 'quiet'), !S.paused && btn('Skip ahead', (e) => { const b = e.currentTarget; if (b.dataset.sure) return send({ t: 'skip' }); b.dataset.sure = 1; b.textContent = 'Tap again to skip'; setTimeout(() => { delete b.dataset.sure; b.textContent = 'Skip ahead'; }, 2500); }, 'quiet'), S.paused && btn('End game', () => confirm('End this game and go back to the lobby?') && send({ t: 'lobby' }), 'quiet'));
const feel = (p) => { if (lastFeel !== S.seq) { lastFeel = S.seq; buzz(p); } };

function photoPick(label, on, cls = '') {
  const i = h('input', { type: 'file', accept: 'image/*', hidden: true, onchange: async () => { const f = i.files[0]; if (!f) return; b.disabled = true; try { await on(f); } catch { b.textContent = 'That picture didn’t open. Try another'; } b.disabled = false; i.value = ''; } });
  const b = btn(label, () => i.click(), cls); return [i, b];
}
function recorder(label, ms, on, cls = '') {
  let r = null; const b = btn(label, async () => {
    if (r) return r.stop();
    try { r = await record(ms, () => { b.textContent = 'One moment…'; b.disabled = true; }); b.textContent = '● Recording. Tap to stop'; b.style.background = '#E8402A'; const d = await r.result; on(d); b.textContent = label; } catch { b.textContent = 'The microphone is blocked. Allow it and try again'; }
    r = null; b.disabled = false; b.style.background = '';
  }, cls); return b;
}
const opts = (obj, cur, key, sub) => h('div', { class: 'seg' }, Object.entries(obj).map(([k, v]) => h('button', { 'aria-pressed': String(String(cur) === k), onclick: () => send({ t: 'settings', [key]: k }) }, v.name || v, sub && h('small', {}, sub(v)))));
const place = (n) => `${n}${['th', 'st', 'nd', 'rd'][n % 10 > 3 || (n % 100 > 10 && n % 100 < 14) ? 0 : n % 10] || 'th'}`;

const views = {
  idle: () => mid('👀', 'Eyes on the TV', ''),
  intro: () => mid('🥿', 'Clogs on', 'Gusta is explaining the rules on the TV.'),
  lobby(d, t) {
    const boss = S.me.captain;
    return [
      h('div', { class: 'panel' }, h('h3', {}, 'Your team'),
        t.photo && h('img', { class: 'shot', style: 'max-height:160px', src: t.photo, alt: 'Your team photo' }),
        h('div', { class: 'row' }, ...photoPick(t.photo ? 'New photo' : '📸 Add a team photo', async (f) => send({ t: 'team', photo: await squareFace(f) })), canRecord() && recorder(t.cry ? 'New battle cry' : '🎙️ Battle cry', 3000, (cry) => send({ t: 'team', cry }))),
        !canRecord() && h('p', { class: 'soft' }, 'Sound recording needs the secure address. The game works fine without it.')),
      boss ? [h('div', { class: 'panel' }, h('h3', {}, 'Pick a board'), opts(BOARDS, S.settings.board, 'board', (b) => b.tagline)),
        h('div', { class: 'panel' }, h('h3', {}, 'Game length'), opts(LENGTHS, S.settings.length, 'length', (l) => `${l.cogs} cogs, ${l.about}`), h('h3', {}, 'Questions'), opts(LEVELS, S.settings.level, 'level'))] : null,
      h('div', { class: 'panel' }, h('h3', {}, S.teams.length === 1 ? 'One team so far' : `${S.teams.length} teams`), S.teams.map((x) => h('div', { class: 'team' }, face(x), h('div', {}, h('b', {}, x.name), h('small', {}, x.players.join(', ') + (x.junior ? ' (junior)' : ''))), boss && x !== t && btn('Remove', () => send({ t: 'remove', team: x.id }), 'quiet', { style: 'flex:none' })))),
      boss ? btn('Start the game', () => send({ t: 'start' }), 'go', { disabled: !S.tv }) : h('p', { class: 'soft', style: 'text-align:center' }, 'Waiting for the team captain’s phone to start the game.'),
    ].flat();
  },
  roll(d) {
    if (S.reply) return mid('🥿', 'Off you go', 'Waiting for the others.');
    if (!d.die) {
      const b = h('button', { class: 'die', 'aria-label': 'Roll the die', onclick: () => { buzz(40); act({ roll: 1 }); } }, '1'); const iv = setInterval(() => { b.textContent = 1 + Math.floor(Math.random() * 6); }, 70); cleanup = () => clearInterval(iv);
      return h('div', { class: 'mid' }, h('h2', {}, 'Tap to stop the die'), b);
    }
    feel(60);
    return [h('div', { class: 'mid', style: 'flex:none' }, h('div', { class: 'huge' }, String(d.steps)), h('h2', {}, 'Which way?'), d.turbo && h('p', {}, 'That includes 3 from the tailwind.')),
      h('div', { class: 'row' }, d.opts.map((o) => { const c = CATEGORIES[o.type], s = c || { hazard: { name: d.hazard.name, icon: d.hazard.icon, color: '#0E1B4D' }, gift: { name: 'Parcel', icon: '🎁', color: '#FF8A1F' }, show: { name: 'Show and tell', icon: '📸', color: '#FF7AB6' } }[o.type];
        return h('button', { class: 'btn way', style: `--k:${s.color}`, onclick: () => { buzz(30); act({ dir: o.dir }); } }, h('span', {}, s.icon), s.name, h('small', {}, c ? (o.have ? 'You have this cog' : 'Win this cog') : o.type === 'hazard' ? 'Risky' : 'Surprise'), h('b', {}, o.dir === 1 ? 'Forwards' : 'Backwards')); }))];
  },
  move(d) { if (!d.land) return views.idle(); const c = CATEGORIES[d.land]; return mid('🥿', 'Clogs are moving', c ? `You’ll be playing for ${c.name} next.` : 'Watch your step on the TV.'); },
  ready(d) { const c = CATEGORIES[d.cat]; main.style.background = c.color; feel(d.cog ? [40, 60, 40] : 30); const v = mid(c.icon, c.name, d.cog ? 'Get this right to win the cog' : 'Playing for points'); v.style.color = '#0E1B4D'; v.querySelector('p').style.color = '#0E1B4D'; return v; },
  question(d) {
    const head = [d.cog && h('p', { style: 'color:#FFC72E;font-weight:800' }, 'Cog on the line'), h('h2', {}, d.prompt)];
    const media = d.media?.url ? h('div', { class: 'media' }, h('img', { src: d.media.url, alt: '' })) : d.media?.text ? h('div', { class: 'media' }, h('b', {}, d.media.text)) : d.listen ? h('p', { class: 'soft' }, 'Listen to the TV.') : null;
    return [...head, media, ...[inputs[d.type](d)].flat()];
  },
  reveal(d) {
    main.className = d.right ? 'good' : 'bad'; feel(d.cog ? [80, 50, 80, 50, 200] : d.right ? [60, 40, 60] : 250);
    return mid(d.cog ? '⚙️' : d.right ? '🎉' : '🙈', d.cog ? `You won the ${CATEGORIES[d.cog].name} cog` : d.right ? (d.quality < 60 ? 'Closest guess' : 'Correct') : d.at === undefined ? 'Out of time' : 'Not this time',
      null, h('div', { class: 'huge' }, `${d.pts > 0 ? '+' : ''}${d.pts}`), d.type !== 'rhythm' && h('p', {}, `Answer: ${d.answerText}`), !['choice', 'letters'].includes(d.type) && h('p', {}, `You: ${d.said}`), d.fact && h('p', {}, d.fact), h('p', {}, `${d.streak > 1 ? `${d.streak} in a row. ` : ''}You’re ${place(d.rank)}.`));
  },
  challenge(d) {
    const box = h('div', { style: 'display:grid;gap:12px' }), sendIt = (o) => act(o);
    if (d.kind === 'draw') box.append(...drawing(sendIt));
    else if (d.kind === 'noise') { const pre = h('div', { style: 'display:grid;gap:10px' }); box.append(recorder('🎙️ Record (up to 6 seconds)', 6000, (data) => pre.replaceChildren(h('audio', { controls: true, src: data, style: 'width:100%' }), btn('Send this one', () => sendIt({ media: data }), 'go')), 'go'), pre); }
    else {
      const pre = h('div', { style: 'display:grid;gap:10px' });
      if (d.swatch) box.append(h('div', { style: `height:80px;border-radius:14px;background:${d.swatch}` }), h('p', { class: 'soft' }, 'Fill the middle of the photo with your colour. Closest match wins.'));
      box.append(...photoPick('📸 Take or choose a photo', async (f) => { const p = await shrink(f); pre.replaceChildren(h('img', { class: 'shot', src: p.data, alt: 'Your photo' }), d.swatch ? h('div', { class: 'row' }, h('div', { style: `height:44px;background:${d.swatch};border-radius:10px` }), h('div', { style: `height:44px;background:rgb(${p.rgb});border-radius:10px` })) : '', btn('Send this one', () => sendIt({ media: p.data, rgb: p.rgb }), 'go')); }, 'go'), pre);
    }
    return [h('h2', {}, d.prompt), box];
  },
  gallery(d) {
    if (d.own) return mid('😇', 'This one’s yours', 'Look innocent.');
    const row = h('div', { class: 'stars' }, [1, 2, 3, 4, 5].map((n) => h('button', { 'aria-label': `${n} stars`, onclick: () => { [...row.children].forEach((b, i) => b.classList.toggle('on', i < n)); buzz(30); act({ stars: n }); } }, '⭐')));
    return h('div', { class: 'mid' }, h('h2', {}, `How did ${d.who} do?`), h('p', { class: 'soft' }, d.prompt), row);
  },
  galleryResult: (d) => (d.entry ? mid(d.place === 1 ? '🏵️' : '👏', d.place === 1 ? 'You win the rosette' : `${place(d.place)} of ${d.of}`, null, h('div', { class: 'huge' }, `+${d.entry.pts}`)) : mid('💤', 'Nothing sent in', 'There’s always next time.')),
  eventIntro: (d) => { feel([100, 60, 100]); return mid('⚠️', d.name, d.how); },
  event: (d) => games[d.id](d),
  eventResult: (d) => mid(d.place === 1 ? '😎' : d.pts < 0 ? '🥴' : d.blocked ? '☂️' : '😅', d.place === 1 ? 'Best of the lot' : d.blocked ? 'Your umbrella saved you' : d.pts < 0 ? 'Caught' : 'Phew, safe', d.text, h('div', { class: 'huge' }, `${d.pts >= 0 ? '+' : ''}${d.pts ?? 0}`)),
  standings: (d, t) => { const r = [...S.teams].sort((a, b) => b.score - a.score).indexOf(t) + 1; return mid(['🥇', '🥈', '🥉'][r - 1] || '🥿', `You’re ${place(r)}`, `${t.cogs.length} of ${S.target} cogs`); },
  wager: (d) => { feel([60, 60, 60]); return [h('h2', {}, `Final question: ${CATEGORIES[d.cat].name}`), h('p', { class: 'soft' }, 'Get it right and you gain what you risk. Get it wrong and you lose it.'), h('div', { class: 'opts' }, d.chips.map((c) => btn(c ? `Risk ${c}` : 'Play it safe', () => act({ bet: c }), c === Math.max(...d.chips) && c ? 'go' : '')))]; },
  podium: (d) => { feel(d.place === 1 ? [100, 50, 100, 50, 400] : 100); return [mid(d.place === 1 ? '🏆' : ['', '', '🥈', '🥉'][d.place] || '🥿', d.place === 1 ? 'Cleverest clogs!' : `You finished ${place(d.place)}`, `${d.total} points and ${d.cogs} cog${d.cogs === 1 ? '' : 's'}`), S.me.captain ? btn('Play again', () => send({ t: 'lobby' }), 'go') : null]; },
};

const answer = (a) => { buzz(30); act({ answer: a }); };
const inputs = {
  choice: (d) => h('div', { class: `opts ${d.options.some((o) => o.img) ? 'pics' : ''}` }, d.options.map((o, i) => h('button', { class: 'btn opt', 'aria-label': o.label || `Picture ${i + 1}`, onclick: () => answer(o.i) }, o.img ? h('img', { src: o.img, alt: '' }) : o.label))),
  order(d) {
    const seq = [], go = btn('Lock in', () => answer(seq), 'go', { disabled: true });
    const bs = d.options.map((o) => h('button', { class: 'btn opt', onclick: () => { const k = seq.indexOf(o.i); if (k >= 0) seq.splice(k, 1); else seq.push(o.i); upd(); } }, h('span', { class: 'num' }), o.img && h('img', { class: 'mini', src: o.img, alt: '' }), h('span', {}, o.label)));
    const upd = () => { d.options.forEach((o, j) => { const k = seq.indexOf(o.i); bs[j].classList.toggle('picked', k >= 0); bs[j].firstChild.textContent = k >= 0 ? k + 1 : ''; }); go.disabled = seq.length !== d.options.length; };
    return [h('p', { class: 'soft' }, 'Tap them in order. Tap again to undo.'), h('div', { class: 'opts' }, bs), go];
  },
  slider(d) {
    let v = Math.round((d.min + d.max) / 2); const out = h('div', { class: 'huge', style: 'text-align:center' }, `${v}`), r = h('input', { type: 'range', min: String(d.min), max: String(d.max), step: String(d.step), 'aria-label': 'Your guess' }); r.value = v;
    const set = (n) => { v = Math.max(d.min, Math.min(d.max, n)); r.value = v; out.textContent = v; }; r.addEventListener('input', () => set(+r.value));
    return [h('div', { class: 'mid' }, out, r, h('div', { class: 'row', style: 'width:100%' }, [-10, -1, 1, 10].map((n) => btn(n > 0 ? `+${n}` : `−${-n}`, () => set(v + n))))), btn('Lock in', () => answer(v), 'go')];
  },
  letters(d) {
    const used = [], word = h('div', { class: 'tiles', style: 'min-height:62px' }), pool = h('div', { class: 'tiles' }), go = btn('Lock in', () => answer(used.map((i) => d.tiles[i]).join('')), 'go', { disabled: true });
    const upd = () => { word.replaceChildren(...[...d.tiles].map((_, k) => (used[k] === undefined ? h('button', { class: 'btn gap', disabled: true }, ' ') : btn(d.tiles[used[k]], () => { used.splice(k, 1); upd(); })))); pool.replaceChildren(...[...d.tiles].map((c, i) => btn(c, () => { used.push(i); buzz(10); upd(); }, used.includes(i) ? 'gap' : '', { disabled: used.includes(i), style: used.includes(i) ? 'visibility:hidden' : '' }))); go.disabled = used.length !== d.tiles.length; };
    upd(); return [h('div', { class: 'mid', style: 'gap:30px' }, word, pool), go];
  },
  pin() {
    let pin = null, z = 1, x = 0, y = 0, W = 0, H = 0, down = null; const dot = h('i', { class: 'pin', hidden: true }), inner = h('div', {}, h('img', { src: '/map.svg', alt: 'World map' }), dot), box = h('div', { class: 'map' }, inner), go = btn('Lock in', () => answer(pin), 'go', { disabled: true });
    const lay = () => { const b = box.getBoundingClientRect(); W = b.width; H = b.height; const mh = W * 0.4 * z; x = Math.min(0, Math.max(W - W * z, x)); y = mh < H ? (H - mh) / 2 : Math.min(0, Math.max(H - mh, y)); inner.style.width = `${W * z}px`; inner.style.transform = `translate(${x}px,${y}px)`; if (pin) { dot.style.left = `${pin.x * 100}%`; dot.style.top = `${pin.y * 100}%`; dot.hidden = false; } };
    const zoom = (k, px, py) => { const mx = (px - x) / z, my = (py - y) / z; z = k; x = W / 2 - mx * z; y = H / 2 - my * z; lay(); };
    box.addEventListener('pointerdown', (e) => { box.setPointerCapture(e.pointerId); down = { x: e.clientX, y: e.clientY, ox: x, oy: y, moved: false }; });
    box.addEventListener('pointermove', (e) => { if (!down) return; const dx = e.clientX - down.x, dy = e.clientY - down.y; if (Math.hypot(dx, dy) > 9) down.moved = true; if (down.moved && z > 1) { x = down.ox + dx; y = down.oy + dy; lay(); } });
    box.addEventListener('pointerup', (e) => { if (!down) return; const d = down; down = null; if (d.moved) return; const b = box.getBoundingClientRect(), px = e.clientX - b.left, py = e.clientY - b.top; if (z < 2) return zoom(5, px, py); const q = { x: (px - x) / (W * z), y: (py - y) / (W * z * 0.4) }; if (q.y < 0 || q.y > 1) return; pin = q; go.disabled = false; buzz(20); lay(); });
    requestAnimationFrame(lay);
    return [h('p', { class: 'soft' }, 'Tap to zoom in, drag to move, tap again to drop your pin.'), box, h('div', { class: 'row' }, btn('Zoom out', () => { z = 1; x = y = 0; lay(); }), go)];
  },
  rhythm(d) {
    let taps = []; const dots = h('div', { class: 'dots' }, Array.from({ length: d.taps }, () => h('i')));
    const upd = () => [...dots.children].forEach((x, i) => x.classList.toggle('on', i < taps.length));
    const pad = h('button', { class: 'pad' }, 'Tap here'); pad.addEventListener('pointerdown', (e) => { e.preventDefault(); if (taps.length >= d.taps) return; taps.push(Math.round(e.timeStamp || performance.now())); buzz(15); upd(); if (taps.length === d.taps) setTimeout(() => answer(taps), 150); });
    return [dots, pad, btn('Start again', () => { if (taps.length < d.taps) { taps = []; upd(); } })];
  },
};

function drawing(on) {
  const c = h('canvas', { class: 'draw', width: 800, height: 600 }), g = c.getContext('2d'); let ink = '#0E1B4D', w = 10, last = null, any = false;
  g.fillStyle = '#fff'; g.fillRect(0, 0, 800, 600); g.lineCap = g.lineJoin = 'round';
  const at = (e) => { const b = c.getBoundingClientRect(); return [(e.clientX - b.left) * 800 / b.width, (e.clientY - b.top) * 600 / b.height]; };
  const line = (e) => { const p = at(e); g.strokeStyle = ink; g.lineWidth = w; g.beginPath(); g.moveTo(...(last || p)); g.lineTo(p[0] + 0.1, p[1]); g.stroke(); last = p; any = true; };
  c.addEventListener('pointerdown', (e) => { c.setPointerCapture(e.pointerId); last = null; line(e); }); c.addEventListener('pointermove', (e) => last && line(e)); c.addEventListener('pointerup', () => { last = null; });
  const inks = ['#0E1B4D', '#E8402A', '#FFC72E', '#2FB45A', '#2D8CFF', '#8A5A3B', '#ffffff'], sw = h('div', { class: 'swatches' }, inks.map((k) => h('button', { style: `--k:${k}`, 'aria-label': k === '#ffffff' ? 'Rubber' : `Ink ${k}`, 'aria-pressed': String(k === ink), onclick: (e) => { ink = k; w = k === '#ffffff' ? 44 : 10; for (const b of sw.children) b.setAttribute('aria-pressed', String(b === e.currentTarget)); } })));
  return [c, sw, btn('Send my drawing', () => any && on({ media: c.toDataURL('image/jpeg', 0.85) }), 'go')];
}

const games = {
  mash() {
    let n = 0, on = false, sent = false; const num = h('div', { class: 'huge', style: 'text-align:center' }, 'Ready'), pad = h('button', { class: 'pad' }, 'Tap tap tap!');
    pad.addEventListener('pointerdown', (e) => { e.preventDefault(); if (!on) return; n++; num.textContent = n; if (n % 3 === 0) act({ value: n, live: 1 }); if (n % 5 === 0) buzz(10); });
    const a = setTimeout(() => { on = true; num.textContent = 'Go!'; buzz(80); }, 1500), b = setTimeout(() => { on = false; if (!sent) { sent = true; act({ value: n }); } }, 8500); cleanup = () => { clearTimeout(a); clearTimeout(b); };
    return [num, pad];
  },
  needle() {
    const errs = [], i = h('i'), dots = h('div', { class: 'dots' }, h('i'), h('i'), h('i')); let raf, t0 = performance.now(), pos = 0, frozen = false;
    const tick = (t) => { if (!frozen) { pos = Math.sin((t - t0) / (430 - errs.length * 90)) * 50 + 50; i.style.left = `${pos}%`; } raf = requestAnimationFrame(tick); }; raf = requestAnimationFrame(tick); cleanup = () => cancelAnimationFrame(raf);
    const pad = h('button', { class: 'pad', style: '--k:#2D8CFF' }, 'Stop'); pad.addEventListener('pointerdown', (e) => { e.preventDefault(); if (frozen || errs.length >= 3) return; errs.push(Math.abs(pos - 50) * 2); dots.children[errs.length - 1].classList.add('on'); buzz(40); frozen = true; if (errs.length === 3) setTimeout(() => act({ value: errs.reduce((a, b) => a + b) / 3 }), 500); else setTimeout(() => { frozen = false; }, 600); });
    return [dots, h('div', { class: 'needle' }, i), pad];
  },
  react(d) {
    let green = 0, over = false; const pad = h('button', { class: 'pad' }, 'Wait…'); const tm = setTimeout(() => { pad.style.setProperty('--k', '#2FB45A'); pad.textContent = 'Now!'; requestAnimationFrame(() => { green = performance.now(); }); }, d.seed); cleanup = () => clearTimeout(tm);
    pad.addEventListener('pointerdown', (e) => { e.preventDefault(); if (over) return; over = true; clearTimeout(tm); const v = green ? performance.now() - green : 9999; pad.textContent = green ? `${(v / 1000).toFixed(3)} s` : 'Too soon!'; setTimeout(() => act({ value: Math.round(v) }), 500); }); return pad;
  },
  blind() {
    let t0 = 0, over = false; const pad = h('button', { class: 'pad', style: '--k:#6B3FA0' }, 'Start the clock'); pad.addEventListener('pointerdown', (e) => { e.preventDefault(); if (over) return; if (!t0) { t0 = performance.now(); pad.textContent = 'Stop at 7 seconds'; return; } if (performance.now() - t0 < 600) return; over = true; const v = performance.now() - t0; pad.textContent = `${(v / 1000).toFixed(2)} s`; setTimeout(() => act({ value: Math.round(Math.abs(v - 7000)) }), 700); }); return pad;
  },
};
connect();
