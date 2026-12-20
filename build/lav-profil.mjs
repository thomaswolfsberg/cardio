// Laver profil.js (navne, skala, enheder og typenavne for FIT-beskeder) ud fra Garmins FIT SDK (@garmin/fitsdk).
// Kør: node build/lav-profil.mjs <sti til @garmin/fitsdk/src/profile.js> profil.js
import fs from 'fs';
const [, , kilde, mål] = process.argv;
const { default: P } = await import(new URL('file://' + kilde));
const m = {}, brugteTyper = new Set();
const s1 = v => Array.isArray(v) ? (v.length === 1 ? v[0] : v) : v;
for (const [num, msg] of Object.entries(P.messages)) {
  const f = {};
  for (const [fn, fd] of Object.entries(msg.fields)) {
    const scale = s1(fd.scale), offset = s1(fd.offset), units = s1(fd.units);
    f[fn] = [fd.name, Array.isArray(scale) ? 1 : scale, Array.isArray(offset) ? 0 : offset, Array.isArray(units) ? '' : (units || ''), fd.type];
    if (P.types[fd.type]) brugteTyper.add(fd.type);
  }
  m[num] = [msg.name, f];
}
const t = {};
for (const ty of brugteTyper) t[ty] = P.types[ty];
const v = P.version;
const txt = `// Lavet automatisk af build/lav-profil.mjs ud fra Garmins FIT-profil ${v.major}.${v.minor}.${v.patch}. Ret ikke i hånden.\n` +
  `// Format: m[beskednummer] = [navn, {feltnummer: [navn, skala, forskydning, enhed, type]}]; t[type][værdi] = navn.\n` +
  `(function (g) { const PROFIL = ${JSON.stringify({ version: `${v.major}.${v.minor}.${v.patch}`, m, t })};\n` +
  `if (typeof module !== 'undefined' && module.exports) module.exports = PROFIL; else g.PROFIL = PROFIL; })(typeof self !== 'undefined' ? self : this);\n`;
fs.writeFileSync(mål, txt);
console.log(`profil.js: ${Object.keys(m).length} beskedtyper, ${Object.keys(t).length} typer, ${txt.length} tegn`);
