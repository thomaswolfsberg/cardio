// Test af udpakning af ZIP (som Garmin ifølge sit Python-bibliotek sender originalfilen i).
// Kør: node test/zip.test.js <fit-fil>. Laver ZIP-filer med Python (pakket og upakket) og tjekker, at FIT-filen kommer ud byte for byte.
const fs = require('fs'), os = require('os'), path = require('path'), { execFileSync } = require('child_process');
const crypto = require('crypto');
const FIT = require('../fit.js');
const fit = process.argv[2];
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ziptest-'));
const sha = b => crypto.createHash('sha256').update(b).digest('hex');
let fejl = 0;
(async () => {
  for (const [navn, metode] of [['pakket', 'ZIP_DEFLATED'], ['upakket', 'ZIP_STORED']]) {
    const zip = path.join(dir, navn + '.zip');
    execFileSync('python3', ['-I', '-c', `import zipfile,sys\nwith zipfile.ZipFile(sys.argv[1],'w',zipfile.${metode}) as z: z.write(sys.argv[2],'123_ACTIVITY.fit')`, zip, fit]);
    const ud = await FIT.pakUd(fs.readFileSync(zip));
    const ok = ud.length === 1 && ud[0].navn === '123_ACTIVITY.fit' && sha(ud[0].data) === sha(fs.readFileSync(fit));
    if (!ok) fejl++;
    console.log(`${ok ? 'OK  ' : 'FEJL'} ${navn} ZIP: ${ud.map(x => x.navn + ' ' + x.data.length + ' byte').join(', ')}`);
  }
  try { await FIT.pakUd(fs.readFileSync(fit)); console.log('FEJL en FIT-fil blev godtaget som ZIP'); fejl++; } catch (e) { console.log('OK   en FIT-fil afvises som ZIP: ' + e.message); }
  process.exit(fejl ? 1 : 0);
})();
