import * as T from '/vendor/three/three.module.js';
import { BOARDS, BOARD_SIZE, CATEGORIES } from '/shared/boards.js';

const V = (x, y, z) => new T.Vector3(x, y, z), TAU = Math.PI * 2;
const mat = (c, o = {}) => new T.MeshStandardMaterial({ color: c, roughness: 0.85, flatShading: true, ...o });
const rnd = (() => { let s = 11; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
const ease = (t) => t * t * (3 - 2 * t);
const SPECIAL = { hazard: { color: '#1A1F3D' }, gift: { color: '#FF8A1F', icon: '🎁' }, show: { color: '#FF7AB6', icon: '📸' } };

const LOOK = {
  cinder: { sky: ['#FF9E5E', '#FFD98A', '#5CC4D8'], sun: '#FFE2B0', amb: 1.5, fog: ['#FFC98A', 60, 150], path: (a) => [16 + 2.6 * Math.cos(3 * a), 1.6 + Math.sin(2 * a) * 0.9, 13 + 2 * Math.cos(3 * a)] },
  frost: { sky: ['#5C8FE0', '#BFE2FF', '#EAF7FF'], sun: '#FFFFFF', amb: 1.7, fog: ['#D5ECFF', 55, 130], path: (a) => [17 + 2.2 * Math.cos(2 * a), 0.7, 12.5 + 2.4 * Math.cos(4 * a)] },
  orbit: { sky: ['#0B0A2A', '#2A1658', '#5A2480'], sun: '#FFF1D8', amb: 1.4, fog: ['#1B1146', 90, 220], path: (a) => [16 + 3 * Math.cos(2 * a + 0.6), 3 + Math.sin(3 * a) * 2.6, 14 + 2 * Math.cos(2 * a)] },
  manor: { sky: ['#0E1640', '#2E2A66', '#6C4A86'], sun: '#C9D4FF', amb: 1.25, fog: ['#2B2A5C', 45, 120], path: (a) => { const k = 1 / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a))) ** 0.55; return [15.5 * k, 1.2 + Math.sin(a * 2 + 1) * 1.1, 12 * k]; } },
};

function skyTex(cs) { const c = document.createElement('canvas'); c.width = 4; c.height = 256; const g = c.getContext('2d'), l = g.createLinearGradient(0, 0, 0, 256); cs.forEach((x, i) => l.addColorStop(i / (cs.length - 1), x)); g.fillStyle = l; g.fillRect(0, 0, 4, 256); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t; }
function topTex(color, icon) {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.fillStyle = color; g.fillRect(0, 0, 128, 128); g.strokeStyle = '#ffffffcc'; g.lineWidth = 7; g.beginPath(); g.arc(64, 64, 50, 0, TAU); g.stroke();
  g.font = '58px "Noto Color Emoji","Apple Color Emoji","Segoe UI Emoji",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(icon, 64, 69); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t;
}
function clogGeo() {
  const g = new T.SphereGeometry(1, 28, 18), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i), z = p.getZ(i); const toe = Math.max(0, z), heel = Math.max(0, -z); x *= 0.62 * (1 - toe * toe * 0.42); y = y < 0 ? Math.max(y, -0.55) * 0.75 : y * (0.62 + heel * 0.1 - toe * 0.05); z *= 1.25; y += Math.max(0, z - 0.75) ** 2 * 1.5; if (y < -0.3 && z < -0.3) y -= 0.1; p.setXYZ(i, x, y + 0.5, z); }
  g.computeVertexNormals(); return g;
}
const CLOG = clogGeo();
function faceTex(team) {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'), t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace;
  const ring = () => { g.lineWidth = 20; g.strokeStyle = team.color; g.beginPath(); g.arc(128, 128, 114, 0, TAU); g.stroke(); };
  g.beginPath(); g.arc(128, 128, 118, 0, TAU); g.fillStyle = '#fff'; g.fill(); g.fillStyle = '#0E1B4D'; g.font = '130px "Bagel Fat One",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(team.name[0].toUpperCase(), 128, 138); ring();
  if (team.photo) { const im = new Image(); im.onload = () => { g.save(); g.beginPath(); g.arc(128, 128, 114, 0, TAU); g.clip(); g.drawImage(im, 14, 14, 228, 228); g.restore(); ring(); t.needsUpdate = true; }; im.src = team.photo; }
  return t;
}
const mesh = (geo, m, x = 0, y = 0, z = 0) => { const o = new T.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; return o; };

function windmill(s = 1) {
  const g = new T.Group(), white = mat('#F6F9FF'), blue = mat('#1F3FA8'), wood = mat('#7A4A21');
  g.add(mesh(new T.CylinderGeometry(1.35, 2.1, 5, 8), white, 0, 2.5), mesh(new T.CylinderGeometry(2.14, 2.2, 0.5, 8), blue, 0, 0.3), mesh(new T.CylinderGeometry(1.75, 1.8, 0.35, 8), blue, 0, 1.9), mesh(new T.ConeGeometry(1.75, 1.7, 8), mat('#E8402A'), 0, 5.8));
  const hub = new T.Group(); hub.position.set(0, 5.1, 1.75); for (let i = 0; i < 4; i++) { const a = new T.Group(); a.rotation.z = (i * Math.PI) / 2; a.add(mesh(new T.BoxGeometry(0.16, 4, 0.12), wood, 0, 2), mesh(new T.BoxGeometry(0.95, 3, 0.05), white, 0.55, 2.4)); hub.add(a); } hub.add(mesh(new T.SphereGeometry(0.35, 10, 8), mat('#FFC72E'))); g.add(hub); g.scale.setScalar(s); g.userData.hub = hub; return g;
}
const tree = (x, z, y, kind) => {
  const g = new T.Group();
  if (kind === 'pine') { g.add(mesh(new T.CylinderGeometry(0.2, 0.28, 1, 6), mat('#6B4526'), 0, 0.5)); [0, 1, 2].forEach((i) => g.add(mesh(new T.ConeGeometry(1.35 - i * 0.33, 1.5, 7), mat(i === 2 ? '#F2FAFF' : '#3C7F78'), 0, 1.4 + i * 0.85))); }
  else if (kind === 'palm') { let px = 0; for (let i = 0; i < 5; i++) { px += i * 0.07; g.add(mesh(new T.CylinderGeometry(0.16, 0.22, 0.8, 6), mat('#A8733F'), px, 0.4 + i * 0.7)); } for (let i = 0; i < 6; i++) { const l = mesh(new T.ConeGeometry(0.34, 2.2, 4), mat('#2E9A4E')); l.scale.z = 0.25; const p = new T.Group(); p.position.set(px, 3.6, 0); p.rotation.y = (i / 6) * TAU; l.position.set(0.95, -0.15, 0); l.rotation.z = -1.9; p.add(l); g.add(p); } }
  else { g.add(mesh(new T.CylinderGeometry(0.1, 0.28, 2.6, 5), mat('#241A3A'), 0, 1.3)); for (let i = 0; i < 5; i++) { const b = mesh(new T.CylinderGeometry(0.03, 0.1, 1.5, 4), mat('#241A3A')); const p = new T.Group(); p.position.y = 1.5 + i * 0.25; p.rotation.set(0, i * 1.9, 0.9); b.position.y = 0.7; p.add(b); g.add(p); } }
  g.position.set(x, y, z); g.scale.setScalar(0.8 + rnd() * 0.5); g.rotation.y = rnd() * TAU; return g;
};
function rough(g, amt) { const p = g.attributes.position; const seen = new Map(); for (let i = 0; i < p.count; i++) { const k = [p.getX(i), p.getY(i), p.getZ(i)].map((v) => v.toFixed(2)).join(); if (!seen.has(k)) seen.set(k, [rnd() - 0.5, rnd() - 0.5, rnd() - 0.5]); const d = seen.get(k); p.setXYZ(i, p.getX(i) + d[0] * amt, p.getY(i) + d[1] * amt, p.getZ(i) + d[2] * amt); } g.computeVertexNormals(); return g; }

const SCENES = {
  cinder(g, tick) {
    const sea = mesh(new T.CircleGeometry(140, 48), mat('#2AA8C4', { roughness: 0.35 }), 0, -0.9); sea.rotation.x = -Math.PI / 2; g.add(sea);
    g.add(mesh(rough(new T.CylinderGeometry(23, 26, 1.6, 40), 0.5), mat('#F1D59A'), 0, -0.75), mesh(rough(new T.CylinderGeometry(20.5, 22.5, 1.2, 36), 0.4), mat('#69B34C'), 0, -0.1));
    g.add(mesh(rough(new T.CylinderGeometry(2.2, 8, 9.5, 18, 5, true), 0.8), mat('#6B4A46'), 0, 4.8)); const lava = mesh(new T.CircleGeometry(2.4, 16), new T.MeshBasicMaterial({ color: '#FF6A1F' }), 0, 8.8); lava.rotation.x = -Math.PI / 2; g.add(lava);
    for (let i = 0; i < 4; i++) { const f = mesh(new T.BoxGeometry(0.7, 7.4, 0.35), new T.MeshBasicMaterial({ color: '#FF7A2A' })); const p = new T.Group(); p.rotation.y = i * 1.7; f.position.set(0, 5.5, 4.75); f.rotation.x = -0.56; p.add(f); g.add(p); }
    const glow = new T.PointLight('#FF6A1F', 120, 30); glow.position.set(0, 11, 0); g.add(glow);
    const puffs = Array.from({ length: 9 }, (_, i) => { const p = mesh(new T.IcosahedronGeometry(1, 1), mat('#8D7B80', { transparent: true })); p.castShadow = false; p.userData.o = i / 9; g.add(p); return p; });
    tick.push((t) => { puffs.forEach((p) => { const k = (t * 0.09 + p.userData.o) % 1; p.position.set(Math.sin(k * 5 + p.userData.o * 9) * 1.2 + k * 5, 9 + k * 11, 0); p.scale.setScalar(0.7 + k * 2.4); p.material.opacity = 0.85 * (1 - k); }); glow.intensity = 110 + Math.sin(t * 7) * 30; });
    ring(g, 22, 10, 'palm', 0.4); g.userData.mill = [-9.5, 0.5, -4.5, 0.8];
  },
  frost(g, tick) {
    const snow = mesh(new T.CircleGeometry(120, 48), mat('#F3FAFF'), 0, -0.6); snow.rotation.x = -Math.PI / 2; g.add(snow); g.add(mesh(new T.CylinderGeometry(22, 22, 0.5, 48), mat('#9FD8F2', { roughness: 0.12, metalness: 0.1 }), 0, -0.4));
    for (let i = 0; i < 14; i++) { const a = (i / 14) * TAU; const hh = 9 + rnd() * 12; g.add(mesh(rough(new T.ConeGeometry(7 + rnd() * 5, hh, 7, 3), 0.9), mat(i % 3 ? '#DCEBFA' : '#A9C6E8'), Math.cos(a) * 46, hh / 2 - 1, Math.sin(a) * 46)); }
    g.add(mesh(rough(new T.CylinderGeometry(5, 6.5, 1.6, 16), 0.4), mat('#FFFFFF'), 0, 0.2)); ring(g, 26, 16, 'pine', -0.5); fall(g, tick, '#FFFFFF', 260); g.userData.mill = [0, 0.9, 0, 1.25];
  },
  orbit(g, tick) {
    const n = 900, p = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const v = V(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).normalize().multiplyScalar(110 + rnd() * 40); p.set([v.x, v.y, v.z], i * 3); } const sg = new T.BufferGeometry(); sg.setAttribute('position', new T.BufferAttribute(p, 3)); g.add(new T.Points(sg, new T.PointsMaterial({ color: '#fff', size: 0.55, fog: false })));
    const pl = new T.Group(); pl.add(mesh(new T.IcosahedronGeometry(9, 3), mat('#FF8F6B', { fog: false }))); const r = mesh(new T.TorusGeometry(14, 1.1, 2, 48), mat('#FFD27A', { fog: false })); r.rotation.x = 1.25; pl.add(r); pl.position.set(-34, 13, -46); g.add(pl); g.add(mesh(new T.IcosahedronGeometry(4, 2), mat('#7ED0C8', { fog: false }), 36, 20, -40));
    g.add(mesh(rough(new T.IcosahedronGeometry(6, 2), 1.1), mat('#8A78B8'), 0, -3.4)); const rocks = Array.from({ length: 22 }, () => { const m = mesh(rough(new T.IcosahedronGeometry(0.5 + rnd() * 1.2, 1), 0.4), mat('#7B6AA8')); const a = rnd() * TAU, d = 24 + rnd() * 14; m.position.set(Math.cos(a) * d, -4 + rnd() * 9, Math.sin(a) * d); g.add(m); return m; });
    tick.push((t, dt) => { pl.rotation.y = t * 0.05; rocks.forEach((m, i) => { m.rotation.x += dt * 0.2 * (1 + (i % 3)); m.position.y += Math.sin(t + i) * dt * 0.3; }); }); g.userData.mill = [0, 2.1, 0, 1.15]; g.userData.float = true;
  },
  manor(g, tick) {
    const gr = mesh(rough(new T.CylinderGeometry(26, 40, 3, 40), 0.8), mat('#35506B'), 0, -1.7); g.add(gr); const far = mesh(new T.CircleGeometry(140, 40), mat('#27305E'), 0, -3); far.rotation.x = -Math.PI / 2; g.add(far);
    const w = mat('#5A4B7E'), r = mat('#2A2350'), lit = new T.MeshBasicMaterial({ color: '#FFD45E' }), H = new T.Group(); H.add(mesh(new T.BoxGeometry(6.5, 5, 5), w, 0, 2.5), mesh(new T.ConeGeometry(5.2, 3, 4).rotateY(Math.PI / 4), r, 0, 6.4), mesh(new T.CylinderGeometry(1.3, 1.4, 8, 8), w, -3.6, 4, 1.6), mesh(new T.ConeGeometry(1.8, 3.2, 8), r, -3.6, 9.5, 1.6));
    const win = []; for (const [x, y] of [[-1.2, 3.5], [1.2, 3.5], [2.4, 1.4], [-1.2, 1.4]]) { const q = mesh(new T.BoxGeometry(0.8, 1.1, 0.1), lit.clone(), x, y, 2.52); win.push(q); H.add(q); } H.add(mesh(new T.BoxGeometry(1.1, 2, 0.12), r, 0.6, 1, 2.52)); H.position.set(2.2, 0, -1.5); g.add(H);
    const moon = mesh(new T.CircleGeometry(7, 32), new T.MeshBasicMaterial({ color: '#FFF3CF', fog: false }), 26, 26, -60); g.add(moon); ring(g, 23, 12, 'bare', -0.5); for (let i = 0; i < 12; i++) { const a = rnd() * TAU, d = 6.5 + rnd() * 3; const s = mesh(new T.BoxGeometry(0.8, 1.2, 0.22), mat('#9AA3C2'), Math.cos(a) * d, 0.4, Math.sin(a) * d * 0.7 + 2); s.rotation.set(0, rnd() - 0.5, (rnd() - 0.5) * 0.4); g.add(s); }
    const ghosts = [0, 1, 2].map((i) => { const m = ghost(); g.add(m); m.userData.i = i; return m; }); tick.push((t) => { ghosts.forEach((m, i) => { const a = t * (0.16 + i * 0.05) + i * 2.1; m.position.set(Math.cos(a) * (9 + i * 6), 5 + Math.sin(t * 1.4 + i) * 0.9 + i, Math.sin(a) * (8 + i * 4)); m.rotation.y = -a; }); win.forEach((q, i) => { q.visible = Math.sin(t * 2 + i * 2.4) > -0.85; }); }); g.userData.mill = [-7.5, 0, -3.5, 0.75];
  },
};
function ghost() { const g = new T.Group(), m = new T.MeshStandardMaterial({ color: '#EAF2FF', emissive: '#8FB0FF', emissiveIntensity: 0.5, transparent: true, opacity: 0.88 }), b = new T.MeshBasicMaterial({ color: '#0E1B4D' }); g.add(mesh(new T.SphereGeometry(0.8, 14, 10), m, 0, 0.6), mesh(new T.ConeGeometry(0.8, 1.7, 12, 1, true).rotateX(Math.PI), m, 0, -0.2), mesh(new T.SphereGeometry(0.13, 8, 6), b, -0.28, 0.7, 0.72), mesh(new T.SphereGeometry(0.13, 8, 6), b, 0.28, 0.7, 0.72)); g.children.forEach((c) => { c.castShadow = false; }); return g; }
function ring(g, r, n, kind, y) { for (let i = 0; i < n; i++) { const a = (i / n) * TAU + rnd() * 0.25; if (Math.sin(a) > 0.75) continue; g.add(tree(Math.cos(a) * r, Math.sin(a) * r * 0.86, y, kind)); } }
function fall(g, tick, color, n) { const p = new Float32Array(n * 3); for (let i = 0; i < n; i++) p.set([rnd() * 60 - 30, rnd() * 26, rnd() * 50 - 25], i * 3); const b = new T.BufferGeometry(); b.setAttribute('position', new T.BufferAttribute(p, 3)); g.add(new T.Points(b, new T.PointsMaterial({ color, size: 0.28, transparent: true, opacity: 0.9 }))); tick.push((t, dt) => { for (let i = 0; i < n; i++) { p[i * 3 + 1] -= dt * (1.5 + (i % 5) * 0.4); p[i * 3] += Math.sin(t + i) * dt * 0.4; if (p[i * 3 + 1] < 0) p[i * 3 + 1] = 26; } b.attributes.position.needsUpdate = true; }); }

export class World {
  constructor(canvas) {
    this.r = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); this.r.shadowMap.enabled = true; this.r.shadowMap.type = T.PCFShadowMap; this.r.toneMapping = T.ACESFilmicToneMapping; this.r.toneMappingExposure = 1.12;
    this.scene = new T.Scene(); this.cam = new T.PerspectiveCamera(40, 16 / 9, 0.5, 400); this.look = V(0, 1, 0); this.camTo = V(0, 24, 34); this.lookTo = V(0, 0, 0); this.cam.position.copy(this.camTo);
    this.sun = new T.DirectionalLight('#fff', 2.4); this.sun.position.set(18, 30, 14); this.sun.castShadow = true; Object.assign(this.sun.shadow.camera, { left: -28, right: 28, top: 28, bottom: -28, far: 90 }); this.sun.shadow.mapSize.set(1536, 1536); this.sun.shadow.bias = -0.002; this.hemi = new T.HemisphereLight('#fff', '#8899BB', 1.4); this.scene.add(this.sun, this.hemi);
    this.pieces = new Map(); this.tick = []; this.tweens = new Set(); this.bits = []; this.mode = 'orbit'; this.t = 0; this.last = performance.now(); this.scaleQ = 1; this.slow = 0; this.calm = matchMedia('(prefers-reduced-motion: reduce)').matches; addEventListener('resize', () => this.size()); this.size();
  }
  size() { const w = innerWidth, hh = innerHeight; this.r.setPixelRatio(Math.min(devicePixelRatio, 1.5) * this.scaleQ); this.r.setSize(w, hh, false); this.cam.aspect = w / hh; this.cam.updateProjectionMatrix(); }
  load(id) {
    if (this.id === id) return; this.id = id; if (this.board) { this.scene.remove(this.board); this.board.traverse((o) => { o.geometry?.dispose(); for (const m of [o.material].flat()) { m?.map?.dispose(); m?.dispose(); } }); }
    const L = LOOK[id], g = new T.Group(); this.tick = []; this.scene.background = skyTex(L.sky); this.scene.fog = new T.Fog(...L.fog); this.sun.color.set(L.sun); this.hemi.intensity = L.amb; SCENES[id](g, this.tick);
    const pts = []; for (let i = 0; i < 72; i++) { const a = (i / 72) * TAU + Math.PI / 2, [rx, y, rz] = L.path(a); pts.push(V(Math.cos(a) * rx, y, Math.sin(a) * rz)); } this.curve = new T.CatmullRomCurve3(pts, true); this.curve.arcLengthDivisions = 600; this.spots = Array.from({ length: BOARD_SIZE }, (_, i) => this.curve.getPointAt(i / BOARD_SIZE));
    if (id !== 'orbit') { for (let i = 0; i < 96; i++) { const p = this.curve.getPointAt(i / 96), s = mesh(new T.CylinderGeometry(0.42, 0.5, 0.16, 7), mat(id === 'frost' ? '#FFFFFF' : id === 'manor' ? '#8C86B5' : '#F4E3BC'), p.x, p.y - 0.22, p.z); s.castShadow = false; g.add(s); } } else { const tube = mesh(new T.TubeGeometry(this.curve, 160, 0.13, 5, true), new T.MeshBasicMaterial({ color: '#B7A6FF', transparent: true, opacity: 0.7 })); tube.castShadow = false; g.add(tube); }
    const tex = {}; BOARDS[id].spaces.forEach((s, i) => { const c = CATEGORIES[s] || { ...SPECIAL[s], icon: SPECIAL[s].icon || BOARDS[id].hazard.icon }; tex[s] ??= topTex(c.color, c.icon); const side = mat(c.color), p = this.spots[i]; const deep = id === 'orbit' ? 0.5 : Math.max(0.5, p.y + 0.6); const m = new T.Mesh(new T.CylinderGeometry(1.5, 1.62, deep, 24), [side, new T.MeshStandardMaterial({ map: tex[s], roughness: 0.6 }), side]); m.geometry.rotateY(Math.PI / 2); m.position.set(p.x, p.y - deep / 2 + 0.1, p.z); m.castShadow = m.receiveShadow = true; g.add(m); });
    const [mx, my, mz, ms] = g.userData.mill; this.mill = windmill(ms); this.mill.position.set(mx, my, mz); g.add(this.mill); this.millSpeed = 0.25; this.board = g; this.scene.add(g); for (const p of this.pieces.values()) this.place(p);
  }
  teams(list) {
    const ids = new Set(list.map((t) => t.id)); for (const [id, p] of this.pieces) if (!ids.has(id)) { this.scene.remove(p.g); this.pieces.delete(id); }
    list.forEach((t) => {
      let p = this.pieces.get(t.id); const sig = t.color + t.photo + t.name[0];
      if (!p) { const g = new T.Group(); p = { id: t.id, g, pos: t.pos, body: mesh(CLOG, mat(t.color, { flatShading: false, roughness: 0.35 })) }; p.body.scale.setScalar(0.8); p.hole = mesh(new T.SphereGeometry(0.42, 16, 10), mat('#3A2417', { flatShading: false }), 0, 0.98, -0.42); p.hole.scale.set(0.95, 0.35, 1.25); p.body.add(p.hole); for (const [x, z] of [[0, 0.62], [-0.22, 0.42], [0.22, 0.42]]) p.body.add(mesh(new T.SphereGeometry(0.11, 8, 6), mat('#F6F9FF'), x, 1 - z * 0.13, z)); p.pole = mesh(new T.CylinderGeometry(0.05, 0.05, 1.5, 6), mat('#F6F9FF'), 0, 1.4, -0.4); p.face = new T.Sprite(new T.SpriteMaterial({ transparent: true })); p.face.position.set(0, 2.75, -0.4); p.face.scale.setScalar(1.75); g.add(p.body, p.pole, p.face); this.scene.add(g); this.pieces.set(t.id, p); p.pos = t.pos; this.place(p); g.scale.setScalar(0.01); this.tween(500, (k) => g.scale.setScalar(Math.max(0.01, k * (1 + Math.sin(k * Math.PI) * 0.3)))); }
      if (p.sig !== sig) { p.sig = sig; p.body.material.color.set(t.color); p.face.material.map?.dispose(); p.face.material.map = faceTex(t); p.face.material.needsUpdate = true; }
      if (!this.moving && p.pos !== t.pos) p.pos = t.pos;
    }); if (!this.moving) for (const p of this.pieces.values()) this.place(p);
  }
  where(p, pos = p.pos) { const mates = [...this.pieces.values()].filter((x) => x.pos === pos || x === p), n = mates.length, i = mates.indexOf(p); const v = this.spots[pos].clone(); v.y += 0.12; if (n > 1) { const a = (i / n) * TAU; v.x += Math.cos(a) * 0.85; v.z += Math.sin(a) * 0.85; } return v; }
  place(p) { if (!this.spots) return; p.g.position.copy(this.where(p)); const nx = this.spots[(p.pos + 1) % BOARD_SIZE]; p.g.rotation.y = Math.atan2(nx.x - this.spots[p.pos].x, nx.z - this.spots[p.pos].z); p.pole.rotation.y = 0; }
  tween(ms, fn) { return new Promise((res) => { const o = { t: 0, ms, fn, res }; this.tweens.add(o); }); }
  async hop(id, dir, onLand, fast = 1) {
    const p = this.pieces.get(id); if (!p) return; const from = p.g.position.clone(); p.pos = (p.pos + dir + BOARD_SIZE) % BOARD_SIZE; const to = this.where(p), a0 = p.g.rotation.y; let d = Math.atan2(to.x - from.x, to.z - from.z) - a0; d = Math.atan2(Math.sin(d), Math.cos(d));
    await this.tween(300 / fast, (k) => { p.g.position.lerpVectors(from, to, ease(k)); p.g.position.y += Math.sin(k * Math.PI) * 1.5; p.g.rotation.y = a0 + d * Math.min(1, k * 2); const s = k > 0.85 ? 1 - Math.sin(((k - 0.85) / 0.15) * Math.PI) * 0.22 : 1 + Math.sin(k * Math.PI) * 0.1; p.body.scale.set(0.8 / Math.sqrt(s), 0.8 * s, 0.8 / Math.sqrt(s)); this.follow(p); }); onLand?.();
  }
  async warp(id, pos) { const p = this.pieces.get(id); if (!p) return; await this.tween(700, (k) => { p.g.scale.setScalar(Math.max(0.01, 1 - k)); p.g.rotation.y += 0.35; }); p.pos = pos; this.place(p); this.focus(id); await this.tween(600, (k) => { p.g.scale.setScalar(Math.max(0.01, k * (1 + Math.sin(k * Math.PI) * 0.35))); p.g.rotation.y += 0.25 * (1 - k); }); p.g.scale.setScalar(1); }
  async shake(id) { const p = this.pieces.get(id); if (!p) return; await this.tween(650, (k) => { p.g.rotation.z = Math.sin(k * 40) * 0.35 * (1 - k); }); p.g.rotation.z = 0; }
  async spook(id) { const p = this.pieces.get(id); if (!p) return; const m = ghost(); this.scene.add(m); m.scale.setScalar(1.6); const c = p.g.position; await this.tween(1500, (k) => { m.position.set(c.x + (1 - k * 2) * 9, c.y + 2.2 + (1 - Math.sin(k * Math.PI)) * 6, c.z + 1.5); m.rotation.y = Math.sin(k * 6) * 0.5; }); this.scene.remove(m); }
  burst(id, color, n = 26) { const p = this.pieces.get(id); if (!p || this.calm) return; const cs = Array.isArray(color) ? color : [color]; for (let i = 0; i < n; i++) { const m = mesh(new T.TetrahedronGeometry(0.16 + Math.random() * 0.2), new T.MeshBasicMaterial({ color: cs[i % cs.length] })); m.castShadow = false; m.position.copy(p.g.position); m.position.y += 0.8; const a = Math.random() * TAU, s = 2 + Math.random() * 4; m.userData = { v: V(Math.cos(a) * s, 6 + Math.random() * 6, Math.sin(a) * s), life: 1.4 }; this.scene.add(m); this.bits.push(m); } }
  follow(p) { this.mode = 'follow'; const c = p.g.position, out = V(c.x, 0, c.z).normalize(); this.lookTo.set(c.x, c.y + 2.1, c.z); this.camTo.set(c.x + out.x * 5, c.y + 7.5, c.z + Math.max(8.5, out.z * 5 + 9)); }
  focus(id) { const p = this.pieces.get(id); if (p) this.follow(p); }
  overview() { this.mode = 'orbit'; } party() { this.mode = 'mill'; }
  frame(now, busy) { // busy = a big panel covers the board, so take it easy
    const dt = Math.min(0.05, (now - this.last) / 1000); if (busy && now - this.last < 45) return; const gap = now - this.last; this.last = now; this.t += dt; const t = this.t;
    for (const o of this.tweens) { o.t += busy ? gap : Math.min(gap, 60); const k = Math.min(1, o.t / o.ms); o.fn(k); if (k === 1) { this.tweens.delete(o); o.res(); } }
    this.tick.forEach((f) => f(t, dt)); if (this.mill) this.mill.userData.hub.rotation.z -= dt * this.millSpeed;
    if (this.mode === 'orbit') { const a = this.calm ? 0 : Math.sin(t * 0.08) * 0.5; this.camTo.set(Math.sin(a) * 37, 23, Math.cos(a) * 37); this.lookTo.set(0, 0.5, 1.5); } else if (this.mode === 'mill' && this.mill) { const m = this.mill.position, a = Math.sin(t * 0.25) * 0.45; this.camTo.set(m.x + Math.sin(a) * 15, m.y + 9, m.z + Math.cos(a) * 15 + 3); this.lookTo.set(m.x, m.y + 3, m.z); }
    const k = 1 - Math.exp(-dt * (this.mode === 'follow' ? 4 : 1.8)); this.cam.position.lerp(this.camTo, k); this.look.lerp(this.lookTo, k); this.cam.lookAt(this.look);
    for (const p of this.pieces.values()) if (!this.moving) p.body.position.y = Math.max(0, Math.sin(t * 3 + p.g.position.x)) * 0.12;
    this.bits = this.bits.filter((m) => { const u = m.userData; u.life -= dt; u.v.y -= 16 * dt; m.position.addScaledVector(u.v, dt); m.rotation.x += dt * 8; if (u.life <= 0) { this.scene.remove(m); m.geometry.dispose(); m.material.dispose(); return false; } return true; });
    this.r.render(this.scene, this.cam);
    if (!busy) { this.slow = this.slow * 0.95 + gap * 0.05; if (this.slow > 45 && this.scaleQ > 0.5) { this.scaleQ -= 0.15; this.slow = 20; this.size(); if (this.scaleQ < 0.75) this.r.shadowMap.enabled = false; } }
  }
}
