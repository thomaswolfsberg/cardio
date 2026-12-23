// Test af zoner.js med små opdigtede forløb, regnet efter i hånden. Kør: node test/zoner.test.js
// Med rigtige filer: node test/zoner.test.js <fit-fil> [...] sammenligner med Garmins tid i zoner i filen
// (grænser 106/123/141/158; appens zone 1 = Garmins "under zone 1" + zone 1, appens zone 5 = Garmins zone 5 + over 176).
const assert = require('assert');
const fs = require('fs');
const ZONER = require('../zoner.js');
const FIT = require('../fit.js');

const rec = (t, puls) => ({ num: 20, felter: puls === undefined ? { 253: t } : { 253: t, 3: puls } });
const tim = (t, type) => ({ num: 21, felter: { 253: t, 0: 0, 1: type } }); // type 0 = start, 1 = stop, 4 = stopAll
let ok = 0, fejl = 0;
const t = (navn, f) => { try { f(); ok++; console.log('OK   ' + navn); } catch (e) { fejl++; console.log('FEJL ' + navn + ': ' + e.message); } };

t('grænsepuls hører til zonen ovenover; sidste måling gælder til stop', () => {
  const b = [tim(0, 0), rec(0, 100), rec(1, 120), rec(2, 140), ...[3, 4, 5, 6, 7, 8, 9].map(x => rec(x, 150)), tim(10, 4)];
  const r = ZONER.beregn(b, [120, 140]);
  assert.deepStrictEqual(r.zoner, [1, 1, 8]); // 100: 1 s, 120: 1 s, 140 + 150: 1 + 7 s
  assert.strictEqual(r.samlet, 10); assert.strictEqual(r.huller, 0); assert.strictEqual(r.udenPuls, 0);
});
t('hul over 5 s: pulsen gælder til næste og tælles som hul', () => {
  const b = [tim(0, 0), rec(0, 100), rec(10, 130), rec(12, 150), tim(30, 1)];
  const r = ZONER.beregn(b, [120, 140]);
  assert.deepStrictEqual(r.zoner, [10, 2, 18]); // 0-10: zone 1, 10-12: zone 2, 12-30: zone 3 (sidste måling, ikke hul)
  assert.strictEqual(r.huller, 10); assert.strictEqual(r.samlet, 30);
});
t('hul på præcis 5 s er ikke et hul', () => {
  const b = [tim(0, 0), rec(0, 100), rec(5, 100), tim(6, 1)];
  assert.strictEqual(ZONER.beregn(b, [120]).huller, 0);
});
t('pause tæller ikke, heller ikke i et hul', () => {
  const b = [tim(0, 0), rec(0, 100), rec(8, 130), tim(10, 1), tim(20, 0), rec(25, 150), tim(30, 1)];
  const r = ZONER.beregn(b, [120, 140]);
  assert.deepStrictEqual(r.zoner, [8, 7, 5]); // 0-8; 8-10 + 20-25; 25-30
  assert.strictEqual(r.samlet, 20); assert.strictEqual(r.huller, 15);
});
t('uden timer-hændelser: fra første til sidste måling', () => {
  const r = ZONER.beregn([rec(0, 100), rec(1, 100), rec(2, 130), rec(3, 130), rec(4, 130)], [120]);
  assert.deepStrictEqual(r.zoner, [2, 2]); assert.strictEqual(r.samlet, 4);
});
t('tid før første pulsmåling står som uden puls', () => {
  const r = ZONER.beregn([tim(0, 0), rec(0), rec(3, 100), rec(4, 100), tim(5, 4)], [120]);
  assert.deepStrictEqual(r.zoner, [2, 0]); assert.strictEqual(r.udenPuls, 3); assert.strictEqual(r.samlet, 5);
});
t('ingen puls i filen', () => {
  const r = ZONER.beregn([tim(0, 0), rec(0), rec(1), tim(2, 1)], [120, 140]);
  assert.strictEqual(r.harPuls, false); assert.deepStrictEqual(r.zoner, [0, 0, 0]);
});
t('5 zoner med 4 grænser', () => {
  const b = [tim(0, 0), rec(0, 105), rec(1, 106), rec(2, 123), rec(3, 141), rec(4, 158), rec(5, 190), tim(6, 4)];
  assert.deepStrictEqual(ZONER.beregn(b, [106, 123, 141, 158]).zoner, [1, 1, 1, 1, 2]);
});

// Rigtige filer: sammenlign med Garmins egen tid i zoner (session).
for (const fil of process.argv.slice(2)) {
  t('rigtig fil ' + require('path').basename(fil), () => {
    const besk = FIT.læs(fs.readFileSync(fil)).filer.flatMap(f => f.beskeder);
    const r = ZONER.beregn(besk, [106, 123, 141, 158]);
    const tiz = besk.find(b => b.num === 216 && b.felter[0] === 18); // timeInZone med reference til session
    const gz = tiz.felter[2].map(x => x / 1000); // timeInHrZone (ms i filen)
    const garmin = [gz[0] + gz[1], gz[2], gz[3], gz[4], gz[5] + gz[6]];
    const f = r.zoner.map((x, i) => x - garmin[i]);
    console.log(`       appen:  ${r.zoner.map(x => x.toFixed(0)).join(' / ')} s (samlet ${r.samlet} s, huller ${r.huller} s)`);
    console.log(`       Garmin: ${garmin.map(x => x.toFixed(1)).join(' / ')} s (samlet ${garmin.reduce((a, b) => a + b, 0).toFixed(1)} s)`);
    console.log(`       forskel: ${f.map(x => x.toFixed(1)).join(' / ')} s`);
    assert.ok(f.every(x => Math.abs(x) <= 5), 'forskel over 5 s i en zone');
  });
}
console.log(`${ok} af ${ok + fejl} test bestået`);
process.exit(fejl ? 1 : 0);
