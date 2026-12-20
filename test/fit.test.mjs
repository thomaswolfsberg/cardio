// Test af fit.js: hver fil læses både med fit.js og med Garmins FIT SDK (facit), og alle beskeder og felter sammenlignes.
// Kør: node test/fit.test.mjs <mappe eller fil> [...]   (kræver npm install i test/)
import fs from 'fs';
import path from 'path';
import { createRequire } from 'module';
import { Decoder, Stream } from '@garmin/fitsdk';
const require = createRequire(import.meta.url);
const FIT = require('../fit.js');
const P = require('../profil.js');

const filer = process.argv.slice(2).flatMap(a => fs.statSync(a).isDirectory() ? fs.readdirSync(a).filter(f => /\.fit$/i.test(f)).map(f => path.join(a, f)) : [a]);
// Forskelle i form, som ikke ændrer indholdet: [x] mod x, typenavn mod tal (facit oversætter ikke alle typer), lokal tid som dato mod tal.
const lig = (a, b, num, k) => {
  if (Array.isArray(b) && b.length === 1 && !Array.isArray(a)) return lig(a, b[0], num, k);
  if (Array.isArray(a) && a.length === 1 && !Array.isArray(b)) return lig(a[0], b, num, k);
  if (a instanceof Date && typeof b === 'number') return a.getTime() === (b + FIT.FIT_EPOKE) * 1000;
  if (typeof a === 'string' && typeof b === 'number') { const f = Object.values(P.m[num][1]).find(f => f[0] === k); return !!(f && P.t[f[4]] && P.t[f[4]][b] === a); }
  if (a instanceof Date || b instanceof Date) return a instanceof Date && b instanceof Date && a.getTime() === b.getTime();
  if (Array.isArray(a) || Array.isArray(b)) return Array.isArray(a) && Array.isArray(b) && a.length === b.length && a.every((x, i) => lig(x, b[i], num, k));
  if (typeof a === 'number' && typeof b === 'number') return Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(a));
  if (typeof a === 'bigint' || typeof b === 'bigint') return BigInt(a) === BigInt(b);
  return a === b;
};
let ialt = 0, fejlFiler = 0, sprunget = 0;
for (const fil of filer) {
  const bytes = new Uint8Array(fs.readFileSync(fil));
  const dec = new Decoder(Stream.fromByteArray(bytes));
  const facit = dec.read({ applyScaleAndOffset: true, expandSubFields: false, expandComponents: false, convertTypesToStrings: true, convertDateTimesToDates: true, includeUnknownData: true, mergeHeartRates: false });
  const mit = FIT.læs(bytes);
  const beskeder = mit.filer.flatMap(f => f.beskeder);
  const sdkFejl = (facit.errors || []).length;
  if (sdkFejl) { console.log(`-    ${path.basename(fil)}: ikke sammenlignet; facit kan ikke læse filen (${facit.errors[0].message}). fit.js: ${beskeder.length} beskeder${mit.fejl ? ', fejl: ' + mit.fejl : ''}`); sprunget++; continue; }
  const fejl = [];
  let felter = 0;
  const nøgler = {};
  for (const [num, [navn]] of Object.entries(P.m)) nøgler[navn + 'Mesgs'] = +num;
  for (const [nøgle, liste] of Object.entries(facit.messages)) {
    const num = nøgler[nøgle] ?? (/^(\d+)$/.test(nøgle) ? +nøgle : undefined);
    if (num === undefined) { fejl.push('ukendt beskednøgle ' + nøgle); continue; }
    const mine = beskeder.filter(b => b.num === num);
    if (mine.length !== liste.length) { fejl.push(`${nøgle}: ${mine.length} mod facit ${liste.length}`); continue; }
    liste.forEach((fb, i) => {
      const navne = {};
      for (const [fn, v] of Object.entries(mine[i].felter)) { const t = FIT.fortolk(P, num, fn, v); navne[t.navn] = t.værdi; navne[fn] = t.værdi; }
      for (const [k, v] of Object.entries(fb)) {
        if (k === 'developerFields' || (k === 'key' && nøgle === 'fieldDescriptionMesgs')) continue;
        felter++;
        if (!(k in navne)) { if (fejl.length < 15) fejl.push(`${nøgle}[${i}].${k}: mangler (facit ${JSON.stringify(v)})`); continue; }
        if (!lig(navne[k], v, num, k)) { if (fejl.length < 15) fejl.push(`${nøgle}[${i}].${k}: ${navne[k]} mod facit ${v}`); }
      }
    });
  }
    if (mit.fejl) fejl.push('fit.js meldte: ' + mit.fejl);
  ialt++;
  if (fejl.length) fejlFiler++;
  console.log(`${fejl.length ? 'FEJL' : 'OK  '} ${path.basename(fil)}: ${beskeder.length} beskeder, ${felter} felter sammenlignet`);
  fejl.slice(0, 15).forEach(f => console.log('       ' + f));
}
console.log(`${ialt - fejlFiler} af ${ialt} filer ens med Garmins FIT SDK` + (sprunget ? ` (${sprunget} filer kunne facit ikke læse)` : ''));
process.exit(fejlFiler ? 1 : 0);
