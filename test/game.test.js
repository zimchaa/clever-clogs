import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import WebSocket from 'ws';
import { createGame } from '../server/index.js';
import { bot } from '../tools/bots.mjs';
import { colourScore } from '../server/room.js';
import { BOARDS, BOARD_SIZE, CAT_IDS } from '../shared/boards.js';

async function setup(speed = 0.01) {
  const g = createGame({ speed, publicUrl: '' }), srv = g.attach(http.createServer(g.handler)); await new Promise((r) => srv.listen(0, r)); const url = `ws://localhost:${srv.address().port}`;
  const tv = new WebSocket(url), states = []; const room = await new Promise((res) => { tv.on('open', () => tv.send('{"t":"tv"}')); tv.on('message', (b) => { const m = JSON.parse(b); if (m.t === 'room') res(m); if (m.t === 'state') { states.push(m); if (!['question', 'roll', 'challenge', 'gallery', 'event', 'wager', 'lobby', 'podium'].includes(m.phase)) tv.send(JSON.stringify({ t: 'done', seq: m.seq })); } }); });
  return { g, srv, url, tv, room, states, end() { g.close(); srv.close(); } };
}
const until = async (f, ms = 20000) => { const t = Date.now(); while (!f()) { if (Date.now() - t > ms) throw new Error('timed out'); await new Promise((r) => setTimeout(r, 10)); } };

test('boards are well formed', () => { for (const [k, b] of Object.entries(BOARDS)) { assert.equal(b.spaces.length, BOARD_SIZE, k); for (const c of CAT_IDS) assert.equal(b.spaces.filter((s) => s === c).length, 3, `${k} ${c}`); assert.equal(b.spaces.filter((s) => s === 'hazard').length, 2, k); } });
for (const board of Object.keys(BOARDS)) for (const [n, length] of [[1, 'quick'], [4, 'standard'], [8, 'epic']])
  test(`${board}: ${n} team(s), ${length} game plays to the podium`, async () => {
    const s = await setup(), leaks = [], sockets = [];
    for (let i = 0; i < n; i++) { sockets.push(bot(s.url, s.room.code, i, { captain: i === 0, junior: i === 1, settings: { board, length, level: '3' }, delay: () => 1, onState: (m) => { if (m.phase === 'question' && ('answer' in m.data || 'answerText' in m.data)) leaks.push(m.data); } })); await until(() => s.g.rooms.get(s.room.code).teams.length > i); }
    await until(() => s.states.some((x) => x.phase === 'podium'), 60000);
    const end = s.states.findLast((x) => x.phase === 'podium'); assert.ok(end.data.table.length >= 1 && end.teams.every((t) => t.score >= 0)); assert.deepEqual(leaks, []);
    assert.ok(!s.states.some((x) => x.phase === 'question' && 'answer' in x.data)); for (const w of sockets) w.close(); s.end();
  });
test('a dropped phone gets its team back, and strangers cannot', async () => {
  const s = await setup(1); const talk = (o) => new Promise((res) => { const w = new WebSocket(s.url); w.msgs = []; w.on('open', () => { w.send(JSON.stringify(o)); setTimeout(() => res(w), 150); }); w.on('message', (b) => w.msgs.push(JSON.parse(b))); });
  const a = await talk({ t: 'join', code: s.room.code, name: 'Ann', teamName: 'A' }), token = a.msgs.find((m) => m.t === 'joined').token; a.close(); const b = await talk({ t: 'join', code: s.room.code.toLowerCase(), token }); assert.equal(b.msgs.find((m) => m.t === 'state').me.name, 'Ann'); assert.equal(s.g.rooms.get(s.room.code).teams.length, 1);
  const c = await talk({ t: 'join', code: s.room.code, token: 'nope' }); assert.ok(c.msgs.some((m) => m.t === 'stale')); const d = await talk({ t: 'join', code: 'ZZZZ', name: 'x' }); assert.ok(d.msgs.some((m) => m.t === 'noroom'));
  const mate = await talk({ t: 'join', code: s.room.code, name: 'Bo', team: s.g.rooms.get(s.room.code).teams[0].id }); assert.equal(s.g.rooms.get(s.room.code).teams.length, 1); mate.send(JSON.stringify({ t: 'start' })); mate.send('rubbish'); mate.send('null'); await new Promise((r) => setTimeout(r, 100)); assert.equal(s.g.rooms.get(s.room.code).phase, 'lobby'); s.end();
});
test('uploads only accept small pictures and wavs', async () => { const s = await setup(1), r = s.g.rooms.get(s.room.code); assert.equal(r.upload('data:text/html;base64,PGI+'), null); assert.equal(r.upload('data:image/svg+xml;base64,PGI+'), null); assert.equal(r.upload('data:image/png;base64,' + 'A'.repeat(1.7e6)), null); assert.ok(r.upload('data:image/png;base64,AAAA')); s.end(); });
test('pausing stops the clock, and so does losing the TV', async () => { const s = await setup(1), w = bot(s.url, s.room.code, 0, { captain: true, delay: () => 1e6 }); const r = s.g.rooms.get(s.room.code); await until(() => r.phase === 'roll'); r.paused = true; await new Promise((x) => setTimeout(x, 150)); const l = r.left; await new Promise((x) => setTimeout(x, 300)); assert.equal(r.left, l); r.paused = false; await new Promise((x) => setTimeout(x, 200)); assert.ok(r.left < l); s.tv.close(); await new Promise((x) => setTimeout(x, 150)); const k = r.left; await new Promise((x) => setTimeout(x, 300)); assert.equal(r.left, k); w.close(); s.end(); });
test('colour matching', () => { assert.ok(colourScore('#D8402F', [216, 64, 47]) > 145); assert.ok(colourScore('#D8402F', [150, 40, 30]) > colourScore('#D8402F', [40, 90, 200])); });
