// Builds extra question packs from Wikidata facts and Wikimedia Commons pictures.
//   npm run wiki -- you@example.com
// Wikimedia asks every script to say who is running it, hence the contact address.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const contact = process.argv[2];
if (!contact || !/@|https?:/.test(contact)) { console.log('Tell Wikimedia who you are:  npm run wiki -- you@example.com'); process.exit(1); }
const SPARQL = process.env.WIKI_SPARQL || 'https://query.wikidata.org/sparql', COMMONS = process.env.WIKI_COMMONS || 'https://commons.wikimedia.org/w/api.php';
const DIR = process.env.WIKI_OUT || path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../data/wiki'), IMG = path.join(DIR, 'img');
const headers = { 'user-agent': `CleverClogsFamilyGame/1.0 (${contact}) node-fetch` };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
// Family game: leave out famous works that are nudes or gory. Extend as you like.
const NOT_FOR_KIDS = /nude|naked|maja|origin of the world|origine du monde|olympia|leda|venus|bather|susanna|danaë|danae|odalisque|demoiselles|devouring|beheading|holofernes|judith|martyr|flaying|rape|massacre|death of marat|crucifi/i;

async function get(url, opt = {}, tries = 4) {
  for (let i = 1; ; i++) {
    const r = await fetch(url, { ...opt, headers: { ...headers, ...opt.headers } }).catch((e) => ({ ok: false, status: e.message }));
    if (r.ok) return r; if (i >= tries || [400, 403, 404].includes(r.status)) throw new Error(`${r.status} from ${new URL(url).host}`);
    await sleep(Math.max(2000 * i, (+r.headers?.get('retry-after') || 0) * 1000));
  }
}
async function ask(q) {
  const r = await get(SPARQL, { method: 'POST', headers: { accept: 'application/sparql-results+json', 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ query: q }) });
  return (await r.json()).results.bindings.map((b) => Object.fromEntries(Object.entries(b).map(([k, v]) => [k, v.value])));
}
const label = 'SERVICE wikibase:label { bd:serviceParam wikibase:language "en". }';
const Q = {
  population: 'SELECT ?iso (MAX(?p) AS ?pop) WHERE { ?c wdt:P297 ?iso; wdt:P1082 ?p. } GROUP BY ?iso',
  landmarks: `SELECT ?item ?itemLabel ?iso ?img ?links WHERE { ?item wdt:P1435 wd:Q9259; wikibase:sitelinks ?links; wdt:P17 ?c; wdt:P18 ?img. ?c wdt:P297 ?iso. FILTER(?links > 45) ${label} } ORDER BY DESC(?links) LIMIT 400`,
  animals: `SELECT ?item ?itemLabel ?sci ?img ?links WHERE { ?item wdt:P105 wd:Q7432; wikibase:sitelinks ?links; wdt:P225 ?sci; wdt:P18 ?img. FILTER(?links > 85) ?item wdt:P171* wd:Q729. ${label} } ORDER BY DESC(?links) LIMIT 400`,
  paintings: `SELECT ?item ?itemLabel ?artistLabel ?img ?links WHERE { ?item wdt:P31 wd:Q3305213; wikibase:sitelinks ?links; wdt:P170 ?artist; wdt:P18 ?img. FILTER(?links > 22) ${label} } ORDER BY DESC(?links) LIMIT 250`,
};
const once = (rows) => { const s = new Map(); for (const r of rows) if (!s.has(r.item)) s.set(r.item, r); return [...s.values()].filter((r) => r.itemLabel && !/^Q\d+$/.test(r.itemLabel)); };
const fileName = (u) => decodeURIComponent(u.split('/').pop()).replace(/_/g, ' ');
const plain = (h) => String(h || '').replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim().slice(0, 160);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

async function pictures(rows, kind, credits) { // downloads sensible-sized copies, so the game never leans on Wikimedia mid-party
  const out = [];
  for (let i = 0; i < rows.length; i += 40) {
    const part = rows.slice(i, i + 40), u = new URL(COMMONS); u.search = new URLSearchParams({ action: 'query', format: 'json', formatversion: '2', prop: 'imageinfo', iiprop: 'url|extmetadata|mime', iiurlwidth: '960', titles: part.map((r) => `File:${fileName(r.img)}`).join('|') });
    const pages = new Map(((await (await get(u)).json()).query?.pages || []).map((p) => [p.title, p.imageinfo?.[0]]));
    for (const r of part) {
      const name = fileName(r.img), inf = pages.get(`File:${name[0].toUpperCase()}${name.slice(1)}`); if (!inf || !/^image\/(jpeg|png|tiff|webp)$/.test(inf.mime)) continue;
      const src = inf.thumburl || inf.url, img = `${kind}-${r.item.split('/').pop()}${/\.png($|\?)/i.test(src) ? '.png' : '.jpg'}`, f = path.join(IMG, img);
      try { if (!fs.existsSync(f)) { fs.writeFileSync(f, Buffer.from(await (await get(src)).arrayBuffer())); await sleep(process.env.WIKI_SPARQL ? 0 : 250); } } catch (e) { console.log(`  skipped ${r.itemLabel}: ${e.message}`); continue; }
      const m = inf.extmetadata || {}; credits.push({ img, name: r.itemLabel, by: plain(m.Artist?.value), licence: plain(m.LicenseShortName?.value), url: inf.descriptionurl }); out.push({ ...r, img });
      process.stdout.write(`\r  ${out.length} pictures`);
    }
  }
  console.log(); return out;
}

fs.mkdirSync(IMG, { recursive: true });
let pack = {}; try { pack = JSON.parse(fs.readFileSync(path.join(DIR, 'pack.json'), 'utf8')); } catch { /* first run */ }
const credits = pack.credits || [], fresh = {}, seen = [];
const step = async (name, fn) => { console.log(`Fetching ${name}…`); try { fresh[name] = await fn(); console.log(`  ${fresh[name].length} ${name}`); } catch (e) { console.log(`  Could not fetch ${name}: ${e.message}. Keeping what was there before.`); } };
await step('population', async () => (await ask(Q.population)).map((r) => ({ id: r.iso, pop: +r.pop })).filter((r) => r.pop > 0));
await step('landmarks', async () => { const rows = await ask(Q.landmarks), many = new Map(); for (const r of rows) many.set(r.item, (many.get(r.item) || new Set()).add(r.iso)); return (await pictures(once(rows).filter((r) => many.get(r.item).size === 1).slice(0, 150), 'landmark', seen)).map((r) => ({ name: r.itemLabel, country: r.iso, img: r.img })); });
await step('animals', async () => (await pictures(once(await ask(Q.animals)).filter((r) => r.itemLabel !== r.sci && r.sci !== 'Homo sapiens').slice(0, 180), 'animal', seen)).map((r) => ({ name: r.itemLabel, img: r.img })));
await step('paintings', async () => (await pictures(once(await ask(Q.paintings)).filter((r) => r.artistLabel && !/^(Q\d+|http|anonymous|unknown)/i.test(r.artistLabel) && !NOT_FOR_KIDS.test(r.itemLabel)).slice(0, 80), 'painting', seen)).map((r) => ({ name: r.itemLabel, artist: r.artistLabel, img: r.img })));
const all = new Map([...credits, ...seen].map((c) => [c.img, c]));
fs.writeFileSync(path.join(DIR, 'pack.json'), JSON.stringify({ ...pack, ...fresh, credits: [...all.values()], fetched: new Date().toISOString() }));
fs.writeFileSync(path.join(DIR, 'credits.html'), `<!doctype html><meta charset="utf-8"><title>Picture credits</title><style>body{font:16px system-ui;margin:24px}li{margin:6px 0}</style><h1>Picture credits</h1><p>From Wikimedia Commons. To retire a picture, delete its file from data/wiki/img.</p><ul>${[...all.values()].map((c) => `<li><a href="${esc(c.url)}">${esc(c.name)}</a>, ${esc(c.by || 'unknown author')}, ${esc(c.licence || 'see page')} (${esc(c.img)})</li>`).join('')}</ul>`);
console.log('Done. Restart the game to use the new questions.');
