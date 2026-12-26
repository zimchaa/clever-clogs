import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { generators, makeQuestion, grade, describe, answerText } from '../server/questions/index.js';
import { TUNES } from '../server/questions/facts.js';
import { countries, outline, pinDistance, byId, MAP } from '../server/questions/geo.js';

const fakeWin = (q) => (q.type === 'rhythm' ? [0, ...q.gaps].reduce((t, g) => [...t, (t.at(-1) ?? 0) + (g * 60000) / q.bpm], []) : q.answer);
for (const [cat, list] of Object.entries(generators)) for (const g of list) for (const level of [1, 2, 3])
  test(`${cat}/${g.name} level ${level}`, () => {
    let made = 0;
    for (let i = 0; i < 120; i++) {
      const q = g(level); if (!q) continue; made++;
      assert.ok(q.prompt && q.secs > 0 && q.key && q.cat === cat);
      if (q.options) {
        const labels = q.options.map((o) => o.label);
        assert.equal(new Set(labels).size, labels.length, `duplicate options in ${q.prompt}: ${labels}`);
        assert.ok(labels.every((x) => x && x !== 'undefined'));
        if (q.type === 'choice') assert.ok(q.answer >= 0 && q.options.length >= 3, q.prompt + labels);
        for (const o of q.options) if (o.img?.file) assert.ok(fs.existsSync(o.img.file), o.img.file);
      }
      if (q.type === 'slider') assert.ok(q.min <= q.answer && q.answer <= q.max, `${q.prompt} ${q.min} ${q.answer} ${q.max}`);
      if (q.type === 'pin') assert.ok(q.answer.x > 0 && q.answer.x < 1 && q.answer.y > 0 && q.answer.y < 1);
      else assert.ok(grade(q, fakeWin(q)) > 0.99, `${q.prompt} should be winnable`);
      assert.equal(grade(q, null), 0);
      assert.ok(describe(q, fakeWin(q)) && answerText(q));
    }
    if (!['population', 'landmark', 'species', 'painting'].includes(g.name)) assert.ok(made > 100, `made ${made}`);
  });
test('no repeats in a long game', () => { const used = new Set(); const seen = []; for (let i = 0; i < 25; i++) for (const c of Object.keys(generators)) seen.push(makeQuestion(c, 2, used).key); assert.ok(new Set(seen).size > seen.length * 0.97, `${new Set(seen).size}/${seen.length}`); });
test('every playable country has an outline', () => { for (const c of countries.filter((c) => c.area > 9000)) assert.ok(outline(c), c.name); });
test('map pins', () => {
  const at = (lon, lat) => ({ x: (lon + 180) / 360, y: (MAP.top - lat) / (MAP.top - MAP.bottom) });
  assert.equal(pinDistance(byId.get('FR'), at(2.3, 47)), 0);
  const d = pinDistance(byId.get('FR'), at(-1.1, 51.27)); assert.ok(d > 100 && d < 250, `Basingstoke to France ${d}`);
});
test('garbage answers score zero, not crash', () => { for (const c of Object.keys(generators)) for (let i = 0; i < 60; i++) { const q = makeQuestion(c, 3); for (const a of [{}, [], 'x', NaN, -1, 99, [1, 2, 3], { x: 'a' }]) assert.ok(grade(q, a) >= 0 && grade(q, a) <= 1); } });
test('tunes parse', () => { for (const [n, , , s] of TUNES) for (const t of s.split(' ')) assert.match(t, /^(R|[A-G]#?\d)(:\d*\.?\d+)?$/, n + t); });
test('outlines are the real country, not a tiny namesake', () => { for (const c of countries.filter((c) => c.area > 100000)) assert.ok(outline(c).d.length > 600, `${c.name} ${outline(c).d.length}`); });
