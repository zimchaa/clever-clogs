import http from 'node:http';
import https from 'node:https';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { WebSocketServer } from 'ws';
import QRCode from 'qrcode';
import { Room } from './room.js';
import { worldSvg } from './questions/geo.js';
import { wikiLoaded, WIKI_DIR } from './questions/index.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const nm = (p) => path.join(root, 'node_modules', p);
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.png': 'image/png', '.jpg': 'image/jpeg', '.json': 'application/json' };
const STATIC = [
  ['/shared/', path.join(root, 'shared')], ['/vendor/three/', nm('three/build')], ['/vendor/bagel/', nm('@fontsource/bagel-fat-one/files')],
  ['/vendor/atkinson/', nm('@fontsource-variable/atkinson-hyperlegible-next/files')], ['/', path.join(root, 'public')],
];
const lanIp = () => Object.values(os.networkInterfaces()).flat().filter((i) => i.family === 'IPv4' && !i.internal).sort((a, b) => b.address.startsWith('192.168.') - a.address.startsWith('192.168.'))[0]?.address;
const mapSvg = worldSvg();

export function createGame({ speed = 1, publicUrl = process.env.PUBLIC_URL || process.env.RENDER_EXTERNAL_URL } = {}) {
  const rooms = new Map();
  const ports = {};
  const newCode = () => { let c; do c = Array.from({ length: 4 }, () => 'BCDFGHJKLMNPQRSTVWXZ'[Math.floor(Math.random() * 20)]).join(''); while (rooms.has(c)); return c; };
  const sweep = setInterval(() => { for (const [c, r] of rooms) if (!r.tv && ![...r.players.values()].some((p) => p.ws) && Date.now() - r.touched > 30 * 60e3) { r.closed = true; rooms.delete(c); } }, 60e3); sweep.unref();

  const handler = async (req, res) => {
    const send = (code, type, body, cache = 'no-cache') => { res.writeHead(code, { 'content-type': type, 'cache-control': cache, 'x-content-type-options': 'nosniff', 'referrer-policy': 'no-referrer' }); res.end(body); };
    try {
      const url = new URL(req.url, 'http://x'); let p = decodeURIComponent(url.pathname);
      if (p === '/') p = '/index.html'; if (p === '/tv') p = '/tv.html';
      if (p === '/healthz') return send(200, 'text/plain', 'ok');
      if (p === '/map.svg') return send(200, 'image/svg+xml', mapSvg, 'max-age=3600');
      if (p === '/info') return send(200, 'application/json', JSON.stringify({ publicUrl, lan: lanIp(), ports, wiki: wikiLoaded() }));
      if (p === '/credits') { const f = path.join(WIKI_DIR, 'credits.html'); return send(200, TYPES['.html'], fs.existsSync(f) ? fs.readFileSync(f) : 'No Wikimedia pictures installed.'); }
      if (p === '/qr.svg') return send(200, 'image/svg+xml', await QRCode.toString(String(url.searchParams.get('u') || '').slice(0, 300) || ' ', { type: 'svg', margin: 1, color: { dark: '#0E1B4D', light: '#FFFFFF' } }));
      if (p.startsWith('/m/')) { const [, , code, k] = p.split('/'); const m = rooms.get(code)?.media.get(k); if (!m) return send(404, 'text/plain', 'Not found'); return send(200, m.type, m.body || fs.readFileSync(m.file), 'max-age=600'); }
      for (const [pre, dir] of STATIC) if (p.startsWith(pre)) {
        const f = path.resolve(dir, '.' + path.sep + p.slice(pre.length)); if (!f.startsWith(dir + path.sep)) break;
        if (fs.existsSync(f) && fs.statSync(f).isFile()) return send(200, TYPES[path.extname(f)] || 'application/octet-stream', fs.readFileSync(f), pre.startsWith('/vendor') ? 'max-age=86400' : 'no-cache');
        break;
      }
      send(404, 'text/plain', 'Not found');
    } catch (e) { if (!res.headersSent) send(e instanceof URIError ? 400 : 500, 'text/plain', 'Something went wrong'); }
  };

  const wss = new WebSocketServer({ noServer: true, maxPayload: 2.5e6 });
  wss.on('connection', (ws) => {
    let room = null, player = null, tv = false; ws.alive = true;
    ws.on('pong', () => { ws.alive = true; }); ws.on('error', () => {});
    ws.on('message', (buf) => {
      let m; try { m = JSON.parse(buf); } catch { return; } if (!m || typeof m !== 'object') return;
      if (!room) {
        if (m.t === 'tv') {
          room = rooms.get(m.code); if (!room || room.key !== m.key) { if (rooms.size > 500) return ws.close(); const c = newCode(); room = new Room(c, { speed }); rooms.set(c, room); }
          tv = true; ws.send(JSON.stringify({ t: 'room', code: room.code, key: room.key })); return room.attachTv(ws);
        }
        const r = rooms.get(String(m.code || '').toUpperCase());
        if (!r) return ws.send(JSON.stringify({ t: 'noroom' }));
        if (m.t === 'look') return ws.send(JSON.stringify({ t: 'look', code: r.code, teams: r.teams.map((t) => ({ id: t.id, name: t.name, color: t.color, players: r.members(t).map((p) => p.name) })) }));
        if (m.t === 'join') { player = r.join(ws, m); if (player) room = r; else if (m.token) ws.send(JSON.stringify({ t: 'stale' })); }
        return;
      }
      if (tv) room.onTv(m); else if (room.players.has(player.id)) room.onPhone(player, m);
    });
    ws.on('close', () => room?.detach(ws));
  });
  const beat = setInterval(() => { for (const ws of wss.clients) { if (!ws.alive) { ws.terminate(); continue; } ws.alive = false; ws.ping(); } }, 15e3); beat.unref();

  const attach = (server) => { server.on('upgrade', (req, sock, head) => wss.handleUpgrade(req, sock, head, (ws) => wss.emit('connection', ws, req))); return server; };
  return { rooms, ports, handler, attach, close() { clearInterval(sweep); clearInterval(beat); for (const r of rooms.values()) r.closed = true; for (const c of wss.clients) c.terminate(); } };
}

async function certs(ip) { // home-made certificate, so phones on the Wi-Fi can use their microphones
  const dir = path.join(root, '.certs'), f = path.join(dir, `${ip}.json`);
  if (fs.existsSync(f) && Date.now() - fs.statSync(f).mtimeMs < 300 * 864e5) return JSON.parse(fs.readFileSync(f));
  const { generate } = await import('selfsigned');
  const altNames = [{ type: 2, value: 'localhost' }, { type: 7, ip: '127.0.0.1' }, ...(ip === 'localhost' ? [] : [{ type: 7, ip }])];
  const c = await generate([{ name: 'commonName', value: 'Clever Clogs' }], { keySize: 2048, algorithm: 'sha256', notAfterDate: new Date(Date.now() + 360 * 864e5), extensions: [{ name: 'basicConstraints', cA: false }, { name: 'subjectAltName', altNames }] });
  const out = { key: c.private, cert: c.cert }; fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(f, JSON.stringify(out), { mode: 0o600 }); return out;
}

if (process.argv[1] && fs.realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const game = createGame({ speed: +process.env.SPEED || 1 });
  const port = +process.env.PORT || 3000, sport = +process.env.HTTPS_PORT || 3443, ip = lanIp();
  game.attach(http.createServer(game.handler)).listen(port, () => {
    game.ports.http = port;
    console.log(`\n  Clever Clogs\n\n  On the TV or laptop:   http://localhost:${port}/tv`); if (ip) console.log(`  From another screen:   http://${ip}:${port}/tv`);
  });
  if (!process.env.PORT && process.env.HTTPS !== '0') {
    try { game.attach(https.createServer(await certs(ip || 'localhost'), game.handler)).listen(sport, () => { game.ports.https = sport; console.log(`  With sound recording:  https://${ip || 'localhost'}:${sport}/tv   (accept the certificate warning once per phone)`); console.log(`\n  Question packs from Wikimedia: ${JSON.stringify(wikiLoaded())}\n`); }).on('error', (e) => console.log('  HTTPS not available:', e.message)); }
    catch (e) { console.log('  HTTPS not available:', e.message); }
  }
}
