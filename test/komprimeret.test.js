// Test af komprimerede tidsstempler (Garmins FIT SDK til JavaScript kan ikke læse dem, så facit er CSV-filer fra fitdecode-projektet).
// Kør: node test/komprimeret.test.js <fit-fil> <csv-fil>
const fs = require('fs');
const FIT = require('../fit.js');
const [fit, csv] = process.argv.slice(2);
const r = FIT.læs(fs.readFileSync(fit));
const rec = r.filer.flatMap(f => f.beskeder).filter(b => b.num === 20 && b.felter[3] !== undefined);
const rækker = fs.readFileSync(csv, 'utf8').trim().split('\n').slice(1).map(l => l.split(',').map(s => s.trim()));
let fejl = 0;
if (r.fejl) { console.log('FEJL fit.js meldte: ' + r.fejl); fejl++; }
if (rec.length !== rækker.length) { console.log(`FEJL ${rec.length} målinger mod facit ${rækker.length}`); fejl++; }
rækker.forEach((x, i) => {
  const b = rec[i]; if (!b) return;
  if (b.felter[253] !== +x[0] || b.felter[3] !== +x[1]) { if (fejl < 10) console.log(`FEJL række ${i}: tid ${b.felter[253]} puls ${b.felter[3]} mod facit ${x[0]} ${x[1]}`); fejl++; }
});
console.log(`${fejl ? 'FEJL' : 'OK  '} ${require('path').basename(fit)}: ${rec.length} målinger, tidsstempel og puls sammenlignet med facit`);
process.exit(fejl ? 1 : 0);
