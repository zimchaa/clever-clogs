import crypto from 'node:crypto';
import { BOARDS, BOARD_SIZE, CATEGORIES, CAT_IDS, LENGTHS, LEVELS, TEAM_COLORS } from '../shared/boards.js';
import { makeQuestion, grade, describe, answerText, pick, rand, shuffle } from './questions/index.js';
import { HUNTS, DRAWINGS, NOISES, COLOURS } from './questions/facts.js';
import { say } from './lines.js';

export const COG_VALUE = 300;
const MAX_TEAMS = 8, MAX_PLAYERS = 24;
const id = (n = 9) => crypto.randomBytes(n).toString('base64url');
const clean = (s, n) => String(s ?? '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, n);
const mod = (n) => ((n % BOARD_SIZE) + BOARD_SIZE) % BOARD_SIZE;

export class Room {
  constructor(code, { speed = 1, onEmpty = () => {} } = {}) {
    Object.assign(this, { code, key: id(), speed, onEmpty, tv: null, players: new Map(), teams: [], media: new Map(), seq: 0, touched: Date.now(), closed: false, paused: false, gameId: 0 });
    this.settings = { board: 'cinder', length: 'standard', level: 2 };
    this.setPhase('lobby', {}, () => ({}));
  }
  // ---------- media ----------
  addMedia(m) { const k = id(8); this.media.set(k, m); return `/m/${this.code}/${k}`; }
  dropMedia(url) { if (url) this.media.delete(url.split('/').pop()); }
  upload(dataUrl) {
    const m = /^data:(image\/jpeg|image\/png|image\/webp|audio\/wav);base64,([A-Za-z0-9+/=]+)$/.exec(String(dataUrl ?? ''));
    if (!m || m[2].length > 1.6e6) return null;
    return { url: this.addMedia({ type: m[1], body: Buffer.from(m[2], 'base64') }), kind: m[1].split('/')[0] };
  }
  // ---------- connections ----------
  send(ws, o) { if (ws?.readyState === 1) ws.send(JSON.stringify(o)); }
  attachTv(ws) { if (this.tv && this.tv !== ws) this.send(this.tv, { t: 'replaced' }); this.tv = ws; this.sync(); }
  detach(ws) {
    if (this.tv === ws) this.tv = null;
    for (const p of this.players.values()) if (p.ws === ws) { p.ws = null; p.left = Date.now(); }
    this.touched = Date.now(); this.sync();
  }
  get online() { return this.teams.filter((t) => this.members(t).some((p) => p.ws)); }
  members(t) { return [...this.players.values()].filter((p) => p.team === t.id); }
  team(tid) { return this.teams.find((t) => t.id === tid); }
  get captain() {
    const ps = [...this.players.values()];
    return (ps.find((p) => p.ws || Date.now() - p.left < 20000) || ps[0])?.id;
  }
  join(ws, m) {
    let p = m.token && [...this.players.values()].find((x) => x.token === m.token);
    if (p) { if (p.ws && p.ws !== ws) this.send(p.ws, { t: 'replaced' }); p.ws = ws; p.rec = !!m.rec; this.sync(); return p; }
    if (!m.name) return null;
    if (this.players.size >= MAX_PLAYERS) { this.send(ws, { t: 'error', msg: 'This game is full.' }); return null; }
    let t = m.team && this.team(m.team);
    if (!t) {
      if (this.teams.length >= MAX_TEAMS) { this.send(ws, { t: 'error', msg: 'There are already 8 teams. Join one of them instead.' }); return null; }
      const free = TEAM_COLORS.filter((c) => !this.teams.some((x) => x.color === c));
      const low = this.phase === 'lobby' || !this.teams.length ? 0 : Math.min(...this.teams.map((x) => x.score));
      t = { id: id(4), name: clean(m.teamName, 18) || `${clean(m.name, 12)}’s team`, color: free.includes(m.color) ? m.color : free[0], junior: !!m.junior, photo: null, cry: null, ...this.fresh(), score: low };
      this.teams.push(t);
    }
    p = { id: id(4), token: id(), name: clean(m.name, 14) || 'Player', team: t.id, ws, rec: !!m.rec };
    this.players.set(p.id, p);
    this.send(ws, { t: 'joined', token: p.token });
    this.sync(); return p;
  }
  fresh() { return { score: 0, cogs: [], pos: 0, shield: false, turbo: false, streak: 0, right: 0, asked: 0 }; }

  // ---------- state ----------
  setPhase(phase, tv, ph, ms = 0) {
    this.seq++; this.phase = phase; this.tvData = tv; this.phData = ph; this.left = this.total = ms * this.speed; this.tvDone = false; this.replies = new Map();
    this.sync();
  }
  pub(t) {
    return { id: t.id, name: t.name, color: t.color, photo: t.photo, cry: t.cry, junior: t.junior, score: t.score, cogs: [...t.cogs], pos: t.pos, shield: t.shield, streak: t.streak, right: t.right, asked: t.asked, online: this.members(t).some((p) => p.ws), players: this.members(t).map((p) => p.name) };
  }
  sync() {
    if (!this.tvData) return;
    const teams = (this.frozen || this.teams.map((t) => this.pub(t))).map((t) => ({ ...t, replied: this.replies.has(t.id) }));
    const base = { t: 'state', code: this.code, seq: this.seq, phase: this.phase, left: Math.max(0, this.left), total: this.total, paused: this.paused, settings: this.settings, teams, round: this.round, rounds: this.rounds, target: this.target };
    this.send(this.tv, { ...base, data: this.tvData });
    const cap = this.captain;
    for (const p of this.players.values()) if (p.ws) {
      const t = this.team(p.team);
      this.send(p.ws, { ...base, tv: !!this.tv, data: this.phData(t) || {}, me: { id: p.id, name: p.name, team: t.id, captain: p.id === cap }, reply: this.replies.get(t.id)?.show ?? null });
    }
  }
  reply(team, value, show = value, by = '') { if (this.replies.has(team.id)) return false; this.replies.set(team.id, { value, show: { value: show, by }, left: this.left }); this.sync(); return true; }
  get allReplied() { const o = this.online; return o.length > 0 && o.every((t) => this.replies.has(t.id)); }

  /** Count down this.left (or up to ms), holding while paused or while the TV is away. */
  async wait(until = () => false, ms) {
    if (ms !== undefined) this.left = ms * this.speed;
    const seq = this.seq, game = this.gameId; let last = Date.now();
    while (this.left > 0 && !until() && !this.skip) {
      await new Promise((r) => setTimeout(r, this.speed < 0.2 ? 2 : 80));
      if (this.closed || game !== this.gameId) throw new Error('stopped');
      if (seq !== this.seq) break;
      const now = Date.now(); if (!this.paused && this.tv) this.left -= now - last; last = now;
          }
    this.skip = false;
  }
  waitTv(max) { return this.wait(() => this.tvDone, max); }

  // ---------- messages ----------
  onTv(m) {
    this.touched = Date.now();
    if (m.t === 'done' && m.seq === this.seq) this.tvDone = true;
  }
  onPhone(p, m) {
    this.touched = Date.now();
    const t = this.team(p.team); if (!t) return;
    const boss = p.id === this.captain;
    switch (m.t) {
      case 'team': {
        if (m.name !== undefined) t.name = clean(m.name, 18) || t.name;
        if (TEAM_COLORS.includes(m.color) && !this.teams.some((x) => x !== t && x.color === m.color)) t.color = m.color;
        if (m.junior !== undefined) t.junior = !!m.junior;
        for (const [k, kind] of [['photo', 'image'], ['cry', 'audio']]) if (m[k]) { const u = this.upload(m[k]); if (u?.kind === kind) { this.dropMedia(t[k]); t[k] = u.url; } else if (u) this.dropMedia(u.url); }
        return this.sync();
      }
      case 'settings':
        if (!boss || this.phase !== 'lobby') return;
        if (Object.hasOwn(BOARDS, m.board)) this.settings.board = m.board;
        if (Object.hasOwn(LENGTHS, m.length)) this.settings.length = m.length;
        if (Object.hasOwn(LEVELS, m.level)) this.settings.level = +m.level;
        return this.sync();
      case 'start': if (boss && this.phase === 'lobby' && this.online.length) this.run(); return;
      case 'pause': if (boss && this.phase !== 'lobby') { this.paused = !this.paused; this.sync(); } return;
      case 'skip': if (boss && !['lobby', 'podium'].includes(this.phase)) { this.paused = false; this.skip = true; } return;
      case 'lobby': if (boss) this.toLobby(); return;
      case 'remove': if (boss && this.phase === 'lobby' && m.team !== t.id) { const x = this.team(m.team); if (x) { for (const q of this.members(x)) { this.send(q.ws, { t: 'removed' }); this.players.delete(q.id); } this.teams = this.teams.filter((y) => y !== x); this.sync(); } } return;
      case 'act': return m.seq === this.seq && !this.paused && this.onAct?.(t, m, p);
    }
  }
  toLobby() { this.gameId++; this.frozen = null; this.paused = false; this.onAct = null; this.round = 0; for (const t of this.teams) Object.assign(t, this.fresh()); this.setPhase('lobby', {}, () => ({})); }

  // ---------- the game ----------
  async run() {
    const game = ++this.gameId;
    try { await this.play(); } catch (e) { if (e.message !== 'stopped') { console.error(e); if (game === this.gameId) this.toLobby(); } }
  }
  ranked() { return [...this.teams].sort((a, b) => this.worth(b) - this.worth(a)); }
  worth(t) { return t.score; }
  names(ts) { return ts.map((t) => t.name); }
  add(t, n) { const was = t.score; t.score = Math.max(0, t.score + n); return t.score - was; }

  async play() {
    const L = LENGTHS[this.settings.length]; this.B = BOARDS[this.settings.board];
    this.used = new Set(); this.usedShow = new Set(); this.rounds = L.rounds; this.target = L.cogs; this.round = 0; this.skip = false;
    for (const t of this.teams) Object.assign(t, this.fresh());
    this.setPhase('intro', { say: say('welcome', { n: L.cogs, board: this.B.name }) }, () => ({}), 20000);
    await this.waitTv();
    for (this.round = 1; this.round <= this.rounds; this.round++) {
      await this.rollPhase();
      const landed = await this.movePhase();
      if (landed.includes('show')) await this.showPhase();
      const cats = shuffle([...new Set(landed.filter((s) => CATEGORIES[s]))]);
      if (!cats.length) cats.push(pick(CAT_IDS));
      for (const c of cats) await this.askPhase(c);
      if (this.round % 3 === 0 && this.round < this.rounds && this.online.length > 1) await this.eventPhase();
      if (this.teams.some((t) => t.cogs.length >= this.target) || this.round === this.rounds) break;
      const r = this.ranked();
      this.setPhase('standings', { order: r.map((t) => t.id), say: r.length > 1 ? say('standings', { lead: r[0].name, last: r.at(-1).name }) : '' }, () => ({}), 9000);
      await this.waitTv();
    }
    await this.finalePhase();
  }

  async rollPhase() {
    const st = new Map(this.teams.map((t) => [t.id, {}]));
    const B = this.B;
    const roll = (t) => { const s = st.get(t.id); if (!s || s.die) return; s.die = 1 + rand(6); s.steps = s.die + (t.turbo ? 3 : 0); s.turbo = t.turbo; t.turbo = false; s.opts = [1, -1].map((d) => { const pos = mod(t.pos + d * s.steps), type = B.spaces[pos]; return { dir: d, pos, type, have: t.cogs.includes(type) }; }); };
    const go = (t, d) => { const s = st.get(t.id); if (s?.die && !s.dir) { s.dir = d === -1 ? -1 : 1; this.reply(t, s.dir); } };
    this.onAct = (t, m) => { if (!st.has(t.id)) st.set(t.id, {}); if (m.roll) { roll(t); this.sync(); } else if (m.dir) go(t, m.dir); };
    this.setPhase('roll', { dice: {}, say: say('roll', { r: this.round }) }, (t) => ({ ...(st.get(t.id) || {}), hazard: B.hazard }), 30000);
    await this.wait(() => { this.tvData.dice = Object.fromEntries([...st].filter(([, s]) => s.die).map(([k, s]) => [k, s.steps])); return this.allReplied; });
    for (const t of this.teams) if (st.get(t.id) || this.members(t).some((p) => p.ws)) { if (!st.has(t.id)) st.set(t.id, {}); roll(t); go(t, pick([1, -1])); }
    this.rolls = st; this.onAct = null;
  }

  async movePhase() {
    this.frozen = this.teams.map((t) => this.pub(t));
    const B = this.B, steps = [];
    for (const t of [...this.teams].reverse().sort((a, b) => this.worth(a) - this.worth(b))) {
      const r = this.rolls.get(t.id); if (!r?.die) continue;
      const from = t.pos; t.pos = mod(from + r.dir * r.steps);
      const step = { team: t.id, from, dir: r.dir, n: r.steps, to: t.pos, land: B.spaces[t.pos] };
      if (step.land === 'hazard') step.effect = this.hazard(t);
      else if (step.land === 'gift') step.effect = this.gift(t);
      steps.push(step);
    }
    this.setPhase('move', { steps }, (t) => { const s = steps.find((x) => x.team === t.id); return s ? { land: s.effect?.move !== undefined ? B.spaces[s.effect.move] : s.land, effect: s.effect } : {}; }, 6000 + steps.length * 7000);
    await this.waitTv(); this.frozen = null; this.sync();
    return this.online.map((t) => B.spaces[t.pos]);
  }
  hazard(t) {
    const h = this.B.hazard, base = { kind: 'hazard', icon: h.icon, title: h.name };
    if (t.shield) { t.shield = false; return { ...base, blocked: true, text: `${t.name}’s umbrella saves the day` }; }
    switch (this.settings.board) {
      case 'cinder': { const pts = this.add(t, -75); t.pos = mod(t.pos - 3); return { ...base, pts, move: t.pos, text: 'Hot hot hot! Back 3 spaces' }; }
      case 'frost': { const n = 1 + rand(4), pts = this.add(t, -40); t.pos = mod(t.pos + n); return { ...base, pts, move: t.pos, text: `Whoops! Skids on ${n} space${n > 1 ? 's' : ''}` }; }
      case 'orbit': { const pts = this.add(t, -50); let q; do q = rand(BOARD_SIZE); while (this.B.spaces[q] === 'hazard' || q === t.pos); t.pos = q; return { ...base, pts, move: q, jump: true, text: 'Swallowed up, and spat out over there' }; }
      default: { const pts = this.add(t, -75); const last = this.ranked().filter((x) => x !== t).at(-1); if (last) this.add(last, -pts); return { ...base, pts, other: last?.id, text: last ? `The ghost slips ${-pts} points to ${last.name}` : 'The ghost pockets the points' }; }
    }
  }
  gift(t) {
    const r = this.ranked(), lead = r[0], isLast = r.length > 1 && r.at(-1) === t, base = { kind: 'gift', icon: '🎁', title: 'Lucky parcel' };
    const k = pick(['points', 'points', 'shield', 'turbo', ...(isLast ? ['swipe', 'swipe', 'points'] : [])]);
    if (k === 'shield' && !t.shield) { t.shield = true; return { ...base, icon: '☂️', text: 'An umbrella! It blocks the next hazard' }; }
    if (k === 'turbo') { t.turbo = true; return { ...base, icon: '💨', text: 'Tailwind! 3 extra spaces on the next roll' }; }
    if (k === 'swipe' && lead !== t && lead.score > 0) { const got = -this.add(lead, -100); this.add(t, got); return { ...base, icon: '🧲', pts: got, other: lead.id, text: `A magnet! ${got} points fly over from ${lead.name}` }; }
    const n = isLast ? 150 : 100; this.add(t, n); return { ...base, pts: n, text: `${n} points, just like that` };
  }

  // ---------- questions ----------
  view(img) { return !img ? undefined : img.url || (img.url = this.addMedia(img.svg ? { type: 'image/svg+xml', body: Buffer.from(img.svg) } : { type: /\.svg$/i.test(img.file) ? 'image/svg+xml' : /\.png$/i.test(img.file) ? 'image/png' : 'image/jpeg', file: img.file })); }
  present(q) {
    const o = q.options?.map((x, i) => ({ i, label: q.hideLabels ? undefined : x.label, img: this.view(x.img) }));
    const media = q.media && { ...q.media, file: undefined, svg: undefined, url: q.media.kind === 'image' ? this.view(q.media) : undefined };
    return { cat: q.cat, type: q.type, prompt: q.prompt, options: o, media, tiles: q.tiles, min: q.min, max: q.max, step: q.step, unit: q.unit, taps: q.gaps ? q.gaps.length + 1 : undefined, listen: q.listen };
  }
  async askPhase(cat, final = null) {
    const q = makeQuestion(cat, this.settings.level, this.used, (x) => !final || x.type === 'choice'), C = CATEGORIES[cat];
    const forCog = final ? [] : this.online.filter((t) => this.B.spaces[t.pos] === cat && !t.cogs.includes(cat));
    this.setPhase('ready', { cat, forCog: forCog.map((t) => t.id), final: !!final, say: forCog.length ? say('ready_cog', { cat: C.name, teams: this.names(forCog) }) : say('ready', { cat: C.name }) }, (t) => ({ cat, cog: forCog.includes(t) }), 8000);
    await this.waitTv();

    const pub = this.present(q);
    const cut = new Map(this.teams.map((t) => { // junior teams see fewer options
      if (!t.junior || q.type !== 'choice' || pub.options.length < 4) return [t.id, pub.options];
      const keep = new Set([q.answer, pick(pub.options.map((o) => o.i).filter((i) => i !== q.answer))]); return [t.id, pub.options.filter((o) => keep.has(o.i))];
    }));
    this.onAct = (t, m, p) => {
      let a = m.answer; if (q.type === 'choice' && !(Number.isInteger(a) && pub.options[a])) return;
      if (q.type === 'slider') { a = Number(a); if (!Number.isFinite(a)) return; }
      if (q.type === 'pin') a = { x: Number(a?.x), y: Number(a?.y) };
      if (q.type === 'letters') a = clean(a, 20);
      if (['rhythm', 'order'].includes(q.type) && !(Array.isArray(a) && a.length < 40)) return;
      this.reply(t, a, a, p.name);
    };
    this.setPhase('question', { ...pub, forCog: forCog.map((t) => t.id), final: !!final }, (t) => ({ ...pub, options: cut.get(t.id) || pub.options, media: pub.media?.kind === 'image' || pub.media?.kind === 'text' ? pub.media : undefined, cog: forCog.includes(t) }), q.secs * 1000);
    await this.wait(() => this.allReplied);
    this.onAct = null;
    const replies = this.replies, total = this.total;

    // marking
    const marks = this.teams.map((t) => { const r = replies.get(t.id); return { t, r, q: r ? grade(q, r.value, t.junior) : 0 }; });
    const fuzzy = !['choice', 'letters'].includes(q.type), best = Math.max(...marks.map((m) => m.q));
    const results = {};
    for (const m of marks) {
      const { t, r } = m, right = m.q >= 0.6 || (fuzzy && m.q > 0.2 && m.q === best);
      let pts = 0, cog = null; const online = this.online.includes(t);
      if (online) t.asked++;
      if (final) { const w = final.get(t.id) ?? 0; pts = this.add(t, right ? w : -w); if (right) t.right++; }
      else {
        if (right) { t.streak++; t.right++; } else if (online) t.streak = 0;
        pts = Math.round(100 * m.q) + (!fuzzy && right ? Math.round((50 * Math.max(0, r.left)) / total) : 0) + (right ? Math.min(t.streak - 1, 4) * 10 : 0);
        if (right && this.B.spaces[t.pos] === cat && online) { if (forCog.includes(t)) { t.cogs.push(cat); cog = cat; pts += COG_VALUE; } else pts += 25; }
        this.add(t, pts);
      }
      results[t.id] = { right, quality: Math.round(m.q * 100), pts, cog, streak: t.streak, said: describe(q, r?.value), at: r?.value, by: r?.show.by };
    }
    const won = this.online.filter((t) => results[t.id].right), cogs = this.teams.filter((t) => results[t.id].cog), run = this.teams.find((t) => t.streak >= 4 && results[t.id].right);
    const line = [won.length === 0 ? say('nobody') : won.length === this.online.length && won.length > 1 ? say('allright') : say('some', { teams: this.names(won) }), cogs.length ? say('cog', { teams: this.names(cogs) }) : run && !final ? say('streak', { teams: run.name, n: run.streak }) : ''].join(' ');
    const reveal = { ...pub, options: q.options?.map((x, i) => ({ i, label: x.label, img: this.view(x.img), note: x.note })), answer: q.answer, answerText: answerText(q), fact: q.fact, results, final: !!final, say: line };
    this.setPhase('reveal', reveal, (t) => ({ ...results[t.id], answerText: reveal.answerText, fact: q.fact, type: q.type, final: !!final, rank: this.ranked().indexOf(t) + 1 }), 14000);
    await this.waitTv();
    for (const u of [pub.media?.url, ...(pub.options || []).map((o) => o.img)]) this.dropMedia(u);
  }

  // ---------- show and tell ----------
  async showPhase() {
    const canRecord = this.online.every((t) => this.members(t).some((p) => p.ws && p.rec));
    const kinds = ['photo', 'photo', 'draw', 'colour', ...(canRecord ? ['noise', 'noise'] : [])];
    let kind, item, n = 0; do { kind = pick(kinds); item = pick({ photo: HUNTS, draw: DRAWINGS, noise: NOISES, colour: COLOURS }[kind]); } while (this.usedShow.has(String(item)) && n++ < 40);
    this.usedShow.add(String(item));
    const task = { kind, swatch: kind === 'colour' ? item[1] : undefined, prompt: { photo: `Photograph ${item}`, draw: `Draw ${item}`, noise: `Make the sound of ${item}`, colour: `Find and photograph something ${item[0]}` }[kind] };
    const got = new Map();
    this.onAct = (t, m, p) => {
      if (got.has(t.id)) return; const u = this.upload(m.media);
      if (!u || (kind === 'noise') !== (u.kind === 'audio')) { if (u) this.dropMedia(u.url); return; }
      const e = { team: t.id, url: u.url, by: p.name };
      if (kind === 'colour') e.pts = colourScore(item[1], m.rgb);
      got.set(t.id, e); this.reply(t, 1, 1, p.name);
    };
    this.setPhase('challenge', { ...task, say: `${say('challenge')} ${task.prompt}.` }, () => task, kind === 'draw' ? 75000 : 60000);
    await this.wait(() => this.allReplied); this.onAct = null;
    const entries = shuffle([...got.values()]); if (!entries.length) return;
    if (kind !== 'colour' && this.online.length > 1) for (const [i, e] of entries.entries()) {
      const stars = new Map(); const voters = () => this.online.filter((t) => t.id !== e.team);
      this.onAct = (t, m, p) => { const s = Math.round(+m.stars); if (t.id !== e.team && s >= 1 && s <= 5 && !stars.has(t.id)) { stars.set(t.id, s); this.reply(t, s, s, p.name); } };
      this.setPhase('gallery', { ...task, entry: e, i, of: entries.length, say: i ? '' : say('gallery') }, (t) => ({ own: t.id === e.team, prompt: task.prompt, who: this.team(e.team)?.name }), kind === 'noise' ? 20000 : 14000);
      await this.wait(() => voters().length > 0 && voters().every((t) => stars.has(t.id)));
      this.onAct = null; const v = [...stars.values()]; e.stars = v.length ? v.reduce((a, b) => a + b, 0) / v.length : 3; e.pts = Math.round(e.stars * 30);
    }
    for (const e of entries) { e.pts ??= 75; const t = this.team(e.team); if (t) this.add(t, e.pts); }
    entries.sort((a, b) => b.pts - a.pts);
    const top = this.team(entries[0].team);
    this.setPhase('galleryResult', { ...task, entries, say: `${top?.name} takes the rosette!` }, (t) => ({ entry: entries.find((e) => e.team === t.id), place: entries.findIndex((e) => e.team === t.id) + 1, of: entries.length }), 12000);
    await this.waitTv();
    for (const e of entries) this.dropMedia(e.url);
  }

  // ---------- board events ----------
  async eventPhase() {
    const ev = this.B.event, vals = new Map(), low = ev.id !== 'mash';
    this.setPhase('eventIntro', { ...ev, say: `${say('event', { name: ev.name })} ${ev.how}.` }, () => ev, 12000);
    await this.waitTv();
    const seed = 2000 + rand(3500);
    this.onAct = (t, m, p) => { const v = Number(m.value); if (!Number.isFinite(v) || v < 0) return; if (m.live) { this.tvData.live[t.id] = Math.max(this.tvData.live[t.id] || 0, v); this.send(this.tv, { t: 'live', id: t.id, v }); return; } if (this.reply(t, v, v, p.name)) vals.set(t.id, v); };
    this.setPhase('event', { ...ev, live: {} }, () => ({ ...ev, seed }), { mash: 11000, needle: 22000, react: 14000, blind: 20000 }[ev.id]);
    await this.wait(() => this.allReplied); this.onAct = null;
    const inplay = this.online.map((t) => ({ t, v: vals.has(t.id) ? vals.get(t.id) : null })).sort((a, b) => (a.v === null) - (b.v === null) || (low ? a.v - b.v : b.v - a.v));
    const unit = (v) => (v === null ? 'Didn’t play' : { mash: `${Math.round(v)} taps`, needle: `${Math.round(100 - v)}% steady`, react: v >= 5000 ? 'Jumped early' : `${(v / 1000).toFixed(3)} seconds`, blind: `${(v / 1000).toFixed(2)} seconds out` }[ev.id]);
    const table = inplay.map(({ t, v }, i) => { let pts = i === 0 && v !== null ? 100 : i === inplay.length - 1 ? -50 : 40, blocked = false; if (pts < 0 && t.shield) { t.shield = false; blocked = true; pts = 0; } return { team: t.id, text: unit(v), pts: this.add(t, pts), blocked }; });
    this.setPhase('eventResult', { ...ev, table, say: `${this.team(table[0]?.team)?.name} got away without a scratch!` }, (t) => ({ ...ev, ...table.find((x) => x.team === t.id), place: table.findIndex((x) => x.team === t.id) + 1, of: table.length }), 12000);
    await this.waitTv();
  }

  async finalePhase() {
    const cat = pick(CAT_IDS), bets = new Map();
    const chips = (t) => [0, 100, 250, 500].filter((x) => x <= Math.max(100, t.score)).map((x) => Math.min(x, t.score)).filter((x, i, a) => a.indexOf(x) === i);
    this.onAct = (t, m) => { if (chips(t).includes(m.bet)) { bets.set(t.id, m.bet); this.reply(t, m.bet); } };
    this.setPhase('wager', { cat, say: `${say('finale')} The subject is ${CATEGORIES[cat].name}.` }, (t) => ({ cat, chips: chips(t) }), 25000);
    await this.wait(() => this.allReplied); this.onAct = null;
    await this.askPhase(cat, bets);
    const r = this.ranked();
    const table = r.map((t) => ({ team: t.id, score: t.score, cogs: t.cogs }));
    this.setPhase('podium', { table, say: say('podium', { lead: r[0].name }) }, (t) => ({ place: r.indexOf(t) + 1, of: r.length, total: this.worth(t), cogs: t.cogs.length }));
  }
}

function lab(hexOrRgb) {
  let c = Array.isArray(hexOrRgb) ? hexOrRgb : [1, 3, 5].map((i) => parseInt(hexOrRgb.slice(i, i + 2), 16));
  c = c.map((v) => { v = Math.min(255, Math.max(0, +v || 0)) / 255; return v > 0.04045 ? ((v + 0.055) / 1.055) ** 2.4 : v / 12.92; });
  const f = (t) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  const x = f((c[0] * 0.4124 + c[1] * 0.3576 + c[2] * 0.1805) / 0.95047), y = f(c[0] * 0.2126 + c[1] * 0.7152 + c[2] * 0.0722), z = f((c[0] * 0.0193 + c[1] * 0.1192 + c[2] * 0.9505) / 1.08883);
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
}
/** Lighting varies a lot at home, so lightness counts for less than hue. */
export function colourScore(target, rgb) {
  if (!Array.isArray(rgb) || rgb.length !== 3) return 0;
  const a = lab(target), b = lab(rgb); const d = Math.hypot((a[0] - b[0]) * 0.4, a[1] - b[1], a[2] - b[2]);
  return Math.round(Math.max(10, 150 * (1 - d / 90)));
}
