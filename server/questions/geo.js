import { createRequire } from 'node:module';
import { feature, mesh } from 'topojson-client';
import { TIER1, TIER2 } from './facts.js';
const require = createRequire(import.meta.url);
const raw = require('world-countries');
const hi = require('world-atlas/countries-50m.json');
const lo = require('world-atlas/countries-110m.json');

const shapes = new Map();
for (const f of feature(hi, hi.objects.countries).features) { // a few tiny territories reuse a country's id, so keep the most detailed shape
  const old = shapes.get(String(f.id));
  if (!old || JSON.stringify(f.geometry).length > JSON.stringify(old).length) shapes.set(String(f.id), f.geometry);
}
// Rings that cross the date line are unwrapped so they stay in one piece.
const unwrap = (r) => { let k = 0; return r.map(([x, y], i) => { if (i) { const d = x - r[i - 1][0]; if (d > 180) k -= 360; else if (d < -180) k += 360; } return [x + k, y]; }); };
const polys = (g) => (!g ? [] : g.type === 'Polygon' ? [g.coordinates] : g.coordinates).map((p) => p.map(unwrap));
const NAMES = { CD: 'DR Congo', CG: 'Republic of the Congo', GB: 'United Kingdom', US: 'United States', AE: 'United Arab Emirates' };

export const countries = raw
  .filter((c) => c.unMember || c.cca2 === 'VA')
  .map((c) => ({
    id: c.cca2, cca3: c.cca3, name: NAMES[c.cca2] || c.name.common, capital: c.capital, region: c.region, sub: c.subregion,
    area: c.area, borders: c.borders || [], landlocked: c.landlocked, latlng: c.latlng,
    level: TIER1.includes(c.cca2) ? 1 : TIER2.includes(c.cca2) ? 2 : 3,
    geo: shapes.get(c.ccn3),
  }));
export const byId = new Map(countries.map((c) => [c.id, c]));
export const by3 = new Map(countries.map((c) => [c.cca3, c]));

const ringArea = (r) => { let a = 0; for (let i = 0; i < r.length - 1; i++) a += r[i][0] * r[i + 1][1] - r[i + 1][0] * r[i][1]; return Math.abs(a / 2); };
const bbox = (r) => r.reduce((b, [x, y]) => [Math.min(b[0], x), Math.min(b[1], y), Math.max(b[2], x), Math.max(b[3], y)], [1e9, 1e9, -1e9, -1e9]);

// A tidy silhouette: main landmass plus nearby islands, so France isn't dwarfed by the Atlantic.
export function outline(c, size = 400) {
  let ps = polys(c.geo).map((p) => p[0]);
  if (!ps.length) return null;
  if (['RU', 'FJ', 'NZ'].includes(c.id)) ps = ps.map((r) => (r[0][0] < 0 ? r.map(([x, y]) => [x + 360, y]) : r));
  ps.sort((a, b) => ringArea(b) - ringArea(a));
  const m = bbox(ps[0]), w = m[2] - m[0], h = m[3] - m[1], big = ringArea(ps[0]);
  ps = ps.filter((r, i) => {
    if (!i) return true;
    const b = bbox(r), pad = Math.max(w, h) * ({ NZ: 1.2, ID: 2.6, NO: 0.1, PH: 1.2, FJ: 1, MY: 1.2, PG: 0.6 }[c.id] ?? 0.45);
    return ringArea(r) > big * 0.002 && b[0] > m[0] - pad && b[2] < m[2] + pad && b[1] > m[1] - pad && b[3] < m[3] + pad;
  });
  const b = ps.map(bbox).reduce((a, q) => [Math.min(a[0], q[0]), Math.min(a[1], q[1]), Math.max(a[2], q[2]), Math.max(a[3], q[3])]);
  const k = Math.cos(((b[1] + b[3]) / 2) * Math.PI / 180);
  const W = (b[2] - b[0]) * k, H = b[3] - b[1], s = (size - 30) / Math.max(W, H);
  const ox = (size - W * s) / 2, oy = (size - H * s) / 2;
  const d = ps.map((r) => 'M' + r.map(([x, y]) => `${((x - b[0]) * k * s + ox).toFixed(1)} ${((b[3] - y) * s + oy).toFixed(1)}`).join('L') + 'Z').join('');
  return { d, size };
}
export const outlineSvg = (c) => { const o = outline(c); return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${o.size} ${o.size}"><path d="${o.d}" fill="#16307F" stroke="#16307F" stroke-width="3" stroke-linejoin="round"/></svg>`; };

// World map for pin-dropping: equirectangular, with the poles trimmed.
export const MAP = { w: 1000, h: 400, top: 84, bottom: -60 };
const px = ([lon, lat]) => `${((lon + 180) / 360 * MAP.w).toFixed(1)} ${((MAP.top - lat) / (MAP.top - MAP.bottom) * MAP.h).toFixed(1)}`;
const line = (c) => 'M' + c.map(px).join('L');
export function worldSvg() {
  const land = feature(lo, lo.objects.countries).features.filter((f) => f.properties.name !== 'Antarctica')
    .flatMap((f) => polys(f.geometry)).flatMap((p) => [p[0], ...(p[0].some(([x]) => Math.abs(x) > 180) ? [-360, 360].map((k) => p[0].map(([x, y]) => [x + k, y])) : [])]).map((r) => line(r) + 'Z').join('');
  const borders = mesh(lo, lo.objects.countries, (a, b) => a !== b).coordinates.map(line).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${MAP.w} ${MAP.h}"><rect width="100%" height="100%" fill="#CFE3FF"/><path d="${land}" fill="#3F7F5A"/><path d="${borders}" fill="none" stroke="#CFE3FF" stroke-width=".7"/></svg>`;
}
const km = (a, b) => {
  const r = Math.PI / 180, dLat = (b[1] - a[1]) * r, dLon = (b[0] - a[0]) * r;
  const q = Math.sin(dLat / 2) ** 2 + Math.cos(a[1] * r) * Math.cos(b[1] * r) * Math.sin(dLon / 2) ** 2;
  return 12742 * Math.asin(Math.min(1, Math.sqrt(q)));
};
const inside = ([x, y], ring) => {
  let hit = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i], [xj, yj] = ring[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) hit = !hit;
  }
  return hit;
};
/** Distance in km from a map point (0..1, 0..1) to a country; 0 if inside it. */
export function pinDistance(c, { x, y }) {
  const p = [x * 360 - 180, MAP.top - y * (MAP.top - MAP.bottom)];
  let best = Infinity;
  for (const poly of polys(c.geo)) {
    if ([-360, 0, 360].some((k) => inside([p[0] + k, p[1]], poly[0]))) return 0;
    for (const v of poly[0]) best = Math.min(best, km(p, v));
  }
  return Math.round(best);
}
export const pinPoint = (c) => ({ x: (c.latlng[1] + 180) / 360, y: (MAP.top - c.latlng[0]) / (MAP.top - MAP.bottom) });
