// Pretend phones, for trying the game out alone:  npm run bots -- CODE [how many]
import WebSocket from 'ws';
import { TEAM_COLORS } from '../shared/boards.js';
const NAMES = ['The Clogfathers', 'Tulip Fever', 'Sole Survivors', 'Wooden It Be Nice', 'Clog Almighty', 'Dutch Courage', 'The Arch Supports', 'Heel Appeal'];
const PIX = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
const r = (n) => Math.floor(Math.random() * n);
export function bot(url, code, i, { captain = false, delay = () => 400 + r(4500), onState, junior = false, settings } = {}) {
  const ws = new WebSocket(url, { rejectUnauthorized: false }); let done = -1, dirFor = -1, started = false; const send = (o) => ws.readyState === 1 && ws.send(JSON.stringify(o));
  ws.on('open', () => send({ t: 'join', code, name: `Bot ${i + 1}`, teamName: NAMES[i % 8], color: TEAM_COLORS[i % 8], junior }));
  ws.on('message', (b) => {
    const s = JSON.parse(b); if (s.t !== 'state') return; onState?.(s); if (s.phase === 'lobby') { if (captain && s.me.captain && !started) { started = true; if (settings) send({ t: 'settings', ...settings }); setTimeout(() => send({ t: 'start' }), 50); } return; }
    const d = s.data, act = (o) => setTimeout(() => send({ t: 'act', seq: s.seq, ...o }), delay()).unref();
    if (s.phase === 'roll') { if (!d.die && done !== s.seq) { done = s.seq; act({ roll: 1 }); } else if (d.die && !s.reply && dirFor !== s.seq) { dirFor = s.seq; const good = d.opts.find((o) => !o.have && !['hazard', 'gift', 'show'].includes(o.type)); act({ dir: (good || d.opts[r(2)]).dir }); } return; }
    if (done === s.seq || s.reply) return; done = s.seq;
    if (s.phase === 'question') { let a; if (d.type === 'choice') a = d.options[r(d.options.length)].i; else if (d.type === 'slider') a = d.min + r(d.max - d.min + 1); else if (d.type === 'order') a = d.options.map((o) => o.i).sort(() => Math.random() - 0.5); else if (d.type === 'pin') a = { x: Math.random(), y: Math.random() * 0.8 }; else if (d.type === 'letters') a = d.tiles; else { let t = 0; a = Array.from({ length: d.taps }, () => (t += 300 + r(3) * 200)); } act({ answer: a }); }
    if (s.phase === 'challenge' && d.kind !== 'noise') act({ media: PIX, rgb: [r(255), r(255), r(255)] }); if (s.phase === 'gallery' && !d.own) act({ stars: 1 + r(5) }); if (s.phase === 'event') act({ value: { mash: 20 + r(50), needle: r(80), react: 200 + r(500), blind: r(3000) }[d.id] }); if (s.phase === 'wager') act({ bet: d.chips[r(d.chips.length)] });
  });
  ws.on('error', (e) => console.error(e.message)); return ws;
}
if (process.argv[1]?.endsWith('bots.mjs')) { const [code, n = 3] = process.argv.slice(2); if (!code) { console.log('Usage: npm run bots -- CODE [how many]'); process.exit(1); } for (let i = 0; i < Math.min(8, +n); i++) bot(process.env.URL_WS || 'ws://localhost:3000', code.toUpperCase(), i); }
