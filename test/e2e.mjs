// Browsertest af cardio-appen med en falsk Garmin-funktion.
// Kør: node test/e2e.mjs <url til appen> <fit-fil>   (kræver Playwright og Chrome; appen serveres fra en lokal webserver)
import { chromium } from 'playwright';
import fs from 'fs';
import crypto from 'crypto';
import { execFileSync } from 'child_process';
import os from 'os';
import path from 'path';

const [url, fitSti] = process.argv.slice(2);
const GARMIN_URL = 'https://cardio-garmin.vercel.app/api/garmin';
const sha = b => crypto.createHash('sha256').update(b).digest('hex');
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'e2e-'));
const zipSti = path.join(dir, 'a.zip');
execFileSync('python3', ['-I', '-c', 'import zipfile,sys\nwith zipfile.ZipFile(sys.argv[1],"w",zipfile.ZIP_DEFLATED) as z: z.write(sys.argv[2],"111_ACTIVITY.fit")', zipSti, fitSti]);
const zip = fs.readFileSync(zipSti);
const opsTekst = '{"activityId":111,"activityName":"Løb","summaryDTO":{"averageHR":141.0,"maxHR":171.0,"trainingEffect":3.1},"splitSummaries":[{"noOfSplits":1}]}';
const liste = [
  { activityId: 111, activityName: 'Løb', startTimeLocal: '2026-12-19 07:30:00', activityType: { typeKey: 'running' }, duration: 1830.5 },
  { activityId: 222, activityName: 'Romaskine', startTimeLocal: '2026-12-18 17:00:00', activityType: { typeKey: 'indoor_rowing' }, duration: 1200 }
];

let fejl = 0, ok = 0;
const tjek = (betingelse, tekst) => { if (betingelse) { ok++; console.log('OK   ' + tekst); } else { fejl++; console.log('FEJL ' + tekst); } };

const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, acceptDownloads: true, timezoneId: 'Europe/Copenhagen' });
const page = await ctx.newPage();
const kald = [];
let afvis = false;
await page.route(GARMIN_URL, async route => {
  const b = JSON.parse(route.request().postData());
  kald.push(b);
  const h = { 'Access-Control-Allow-Origin': '*' };
  if (afvis) return route.fulfill({ status: 401, headers: h, contentType: 'application/json', body: '{"fejl":"nøgle afvist"}' });
  if (b.handling === 'liste') return route.fulfill({ status: 200, headers: h, contentType: 'application/json', body: JSON.stringify({ fra: b.fra, til: b.til, sider: [{ status: 200, svar: JSON.stringify(liste) }], ufaerdig: false }) });
  if (b.handling === 'aktivitet' && b.id === '111') return route.fulfill({ status: 200, headers: h, contentType: 'application/json', body: JSON.stringify({ status: 200, svar: opsTekst }) });
  if (b.handling === 'aktivitet') return route.fulfill({ status: 200, headers: h, contentType: 'application/json', body: JSON.stringify({ status: 404, svar: 'ikke fundet' }) });
  if (b.handling === 'fil' && b.id === '111') return route.fulfill({ status: 200, headers: h, contentType: 'application/x-zip-compressed', body: zip });
  return route.fulfill({ status: 502, headers: h, contentType: 'application/json', body: '{"fejl":"fejl hos Garmin","garminStatus":404}' });
});
// Gym-appens nøgle og lager ligger på samme domæne; de må ikke røres.
await page.goto(url);
await page.evaluate(async () => {
  localStorage.setItem('traeningslog-garmin-v1', JSON.stringify({ on: true, key: 'GYM-NØGLE' }));
  await (await caches.open('traeningslog-v15.25.0')).put('/gym/test', new Response('gym'));
});
await page.reload();
await page.waitForFunction(() => navigator.serviceWorker && navigator.serviceWorker.controller, null, { timeout: 10000 }).catch(() => {});

// 1. Uden nøgle
await page.click('#hentListe');
await page.waitForFunction(() => document.getElementById('listeStatus').textContent.length > 0);
tjek((await page.textContent('#listeStatus')).includes('ingen Garmin-nøgle'), 'uden nøgle: klar besked, intet kald');
tjek(kald.length === 0, 'uden nøgle: Garmin-funktionen kaldes ikke');

// 2. Gem nøgle
await page.click('nav button[data-tab="set"]');
await page.click('[data-gem]');
tjek((await page.textContent('#garminBox')).includes('Skriv nøglen i feltet først'), 'tomt felt: beder om nøgle');
await page.fill('#g-key', '  MIN-NØGLE  ');
await page.click('[data-gem]');
tjek((await page.textContent('#garminBox')).includes('Nøgle gemt på denne telefon'), 'nøgle gemt');
const lager = await page.evaluate(() => ({ c: localStorage.getItem('cardio.garmin'), g: localStorage.getItem('traeningslog-garmin-v1') }));
tjek(JSON.parse(lager.c).key === 'MIN-NØGLE', 'nøglen ligger under cardio.garmin (uden mellemrum)');
tjek(JSON.parse(lager.g).key === 'GYM-NØGLE', 'Gym-appens nøgle er urørt');

// 2b. Pulszoner (fra 0.2.0)
await page.click('[data-zgem]');
tjek((await page.textContent('#zoneBox')).includes('Zonerne er gemt'), 'zoner: tomme sæt kan gemmes');
await page.fill('#z-t3-0', '150'); await page.fill('#z-t3-1', '120'); await page.click('[data-zgem]');
tjek((await page.textContent('#zoneBox')).includes('skal stige') && !(await page.evaluate(() => JSON.parse(localStorage.getItem('cardio.zoner')).t3.length)), 'zoner: faldende grænser afvises, intet gemt');
await page.fill('#z-t3-0', '120'); await page.fill('#z-t3-1', ''); await page.click('[data-zgem]');
tjek((await page.inputValue('#z-t3-0')) === '120', 'zoner: det indtastede bliver stående ved fejl');
tjek((await page.textContent('#zoneBox')).includes('udfyld alle felter'), 'zoner: halvt udfyldt sæt afvises');
await page.fill('#z-t3-1', '300'); await page.click('[data-zgem]');
tjek((await page.textContent('#zoneBox')).includes('hele tal mellem 30 og 250'), 'zoner: ugyldigt tal afvises');
await page.fill('#z-t3-0', '120'); await page.fill('#z-t3-1', '150'); await page.click('[data-zgem]');
const zl = await page.evaluate(() => JSON.parse(localStorage.getItem('cardio.zoner')));
tjek(zl.model === '3' && zl.t3.join() === '120,150' && zl.t5.length === 0, 'zoner: 3 zoner gemt (standard valgt): ' + JSON.stringify(zl));

// 3. Liste
await page.click('nav button[data-tab="akt"]');
await page.click('#hentListe');
await page.waitForSelector('.akt');
const listeTekst = await page.textContent('#liste');
tjek(listeTekst.includes('Løb') && listeTekst.includes('Romaskine') && listeTekst.includes('indoor_rowing') && listeTekst.includes('30:31'), 'liste viser navn, type og varighed');
const lk = kald.find(k => k.handling === 'liste');
const dage = (new Date(lk.til) - new Date(lk.fra)) / 864e5;
tjek(lk.key === 'MIN-NØGLE' && dage === 13, `liste: nøgle sendt, periode ${lk.fra} til ${lk.til} (14 dage)`);

// 4. Én aktivitet
await page.click('.akt[data-i="0"]');
await page.waitForFunction(() => /Målinger over tid|flag/.test(document.getElementById('filDel').innerHTML) && document.getElementById('opsDel').textContent.includes('Garmins opsummering'), null, { timeout: 15000 });
const ops = await page.textContent('#opsDel');
tjek(ops.includes('summaryDTO.averageHR') && ops.includes('141') && ops.includes('splitSummaries[0].noOfSplits') && ops.includes('6 tal og tekster'), 'opsummering vist som liste med Garmins navne (6 tal)');
const fil = await page.textContent('#filDel');
tjek(fil.includes('Målinger over tid') && fil.includes('Puls') && fil.includes('heartRate'), 'originalfil: målinger vist med dansk og Garmins navn');
tjek(/Omgange: \d+/.test(fil), 'originalfil: antal omgange vist');
tjek(!fil.includes('flag') && !(await page.$('#filDel .flag')), 'originalfil: ingen fejl');
const tekstFil = fil;
// Tid i pulszoner: samme tal som zoner.js giver for filen (regnet i Node)
{
  const { createRequire } = await import('module');
  const req = createRequire(import.meta.url);
  const FITn = req('../fit.js'), Z = req('../zoner.js');
  const r = Z.beregn(FITn.læs(fs.readFileSync(fitSti)).filer.flatMap(f => f.beskeder), [120, 150]);
  const mmss = s => { s = Math.round(s); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
  tjek(fil.includes('Tid i pulszoner (3 zoner)') && r.zoner.every((s, i) => fil.includes(`Zone ${i + 1}`) ) && fil.includes('under 120') && fil.includes('120–149') && fil.includes('150 og op') && r.zoner.every(s => fil.includes(mmss(s))) && fil.includes(mmss(r.samlet)), 'tid i zoner vist med de rigtige tal: ' + r.zoner.map(mmss).join(' / ') + ' af ' + mmss(r.samlet));
}
// Tidspunkt (dateTime) vises i telefonens tid (her dansk tid), ikke UTC.
const { createRequire } = await import('module');
const FIT = createRequire(import.meta.url)('../fit.js');
const fid = FIT.læs(fs.readFileSync(fitSti)).filer[0].beskeder.find(b => b.num === 0);
const forventet = new Date((fid.felter[4] + FIT.FIT_EPOKE) * 1000).toLocaleString('sv-SE', { timeZone: 'Europe/Copenhagen' });
tjek(fil.includes(forventet), 'tidspunkt i filen vist i dansk tid: ' + forventet);

// 5. Gem filer: skal være byte for byte det, Garmin sendte
const [d1] = await Promise.all([page.waitForEvent('download'), page.click('#gemOps')]);
const b1 = fs.readFileSync(await d1.path());
tjek(b1.toString('utf8') === opsTekst && d1.suggestedFilename() === 'garmin-aktivitet-111-opsummering.json', 'gem opsummering: uændret (' + d1.suggestedFilename() + ')');
const [d2] = await Promise.all([page.waitForEvent('download'), page.click('#gemFil')]);
const b2 = fs.readFileSync(await d2.path());
tjek(sha(b2) === sha(zip) && d2.suggestedFilename() === 'garmin-aktivitet-111-originalfil.zip', 'gem originalfil: byte for byte som ZIP fra Garmin (' + d2.suggestedFilename() + ')');

// 6. Telefonskærm: intet stikker ud til siden
const bredde = await page.evaluate(() => [document.documentElement.scrollWidth, window.innerWidth]);
tjek(bredde[0] <= bredde[1], `ingen vandret rulning på 390 px skærm (${bredde[0]} px)`);
await page.screenshot({ path: path.join(dir, 'aktivitet.png'), fullPage: false });

// 6b. Skift til 5 zoner uden grænser: beder om grænser; Garmin-nøglen er urørt
await page.click('nav button[data-tab="set"]');
await page.check('input[name="zmodel"][value="5"]'); await page.click('[data-zgem]');
await page.click('nav button[data-tab="akt"]');
await page.click('#tilbage'); await page.click('.akt[data-i="0"]');
await page.waitForFunction(() => document.getElementById('filDel').textContent.includes('Tid i pulszoner'), null, { timeout: 15000 });
tjek((await page.textContent('#filDel')).includes('Tid i pulszoner (5 zoner)Indtast dine zonegrænser under Indstillinger.'), '5 zoner uden grænser: beder om grænser');
const z2 = await page.evaluate(() => JSON.parse(localStorage.getItem('cardio.zoner')));
tjek(z2.model === '5' && z2.t3.join() === '120,150', 'model skiftet, 3-zone-grænserne bevaret');
tjek(JSON.parse(await page.evaluate(() => localStorage.getItem('cardio.garmin'))).key === 'MIN-NØGLE', 'Garmin-nøglen er urørt');

// 7. Fejl fra Garmin på en anden aktivitet
await page.click('#tilbage');
await page.click('.akt[data-i="1"]');
await page.waitForFunction(() => document.querySelectorAll('#detalje .flag').length >= 2, null, { timeout: 10000 });
const f2 = await page.textContent('#detalje');
tjek(f2.includes('Garmin svarede med en fejl (kode 404)'), 'fejl fra Garmin vist i klar tekst');
tjek(await page.isDisabled('#gemFil') && await page.isDisabled('#gemOps'), 'gem-knapper slået fra, når der intet er at gemme');

// 8. Nøgle afvist
afvis = true;
await page.click('#tilbage');
await page.click('#hentListe');
await page.waitForFunction(() => document.getElementById('listeStatus').textContent.includes('afvist'));
tjek(true, 'afvist nøgle: "Nøglen blev afvist af Garmin"');
afvis = false;

// 9. Slet nøgle (med bekræftelse)
await page.click('nav button[data-tab="set"]');
await page.click('[data-slet]');
await page.click('[data-slet-nej]');
tjek((await page.evaluate(() => JSON.parse(localStorage.getItem('cardio.garmin')).key)) === 'MIN-NØGLE', 'fortryd: nøglen er der stadig');
await page.click('[data-slet]');
await page.click('[data-slet-ja]');
const efter = await page.evaluate(() => ({ c: JSON.parse(localStorage.getItem('cardio.garmin')), g: JSON.parse(localStorage.getItem('traeningslog-garmin-v1')) }));
tjek(!efter.c.key && efter.g.key === 'GYM-NØGLE', 'slet: cardio-nøglen er væk, Gym-appens er urørt');

// 10. Offline-lager: cardio-appens lager findes, Gym-appens er urørt
const navne = await page.evaluate(async () => caches.keys());
tjek(navne.includes('cardio-v0.2.0') && navne.includes('traeningslog-v15.25.0'), 'lagre efter start: ' + navne.join(', '));
const ver = await page.textContent('#ver');
tjek(ver.includes('0.2.0'), 'versionsnummer vist: ' + ver);

await browser.close();
fs.writeFileSync(path.join(dir, 'filoversigt.txt'), tekstFil);
console.log(`${ok} af ${ok + fejl} tjek bestået. Skærmbillede: ${path.join(dir, 'aktivitet.png')}`);
process.exit(fejl ? 1 : 0);
