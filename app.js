// Cardio-appen, første trin: Garmin-nøgle, liste over aktiviteter (seneste 14 dage),
// og for én aktivitet: oversigt over Garmins opsummering og originalfilen (FIT) samt gem begge uændret.
// Fra 0.2.0: egne pulszoner (3 zoner ud fra 2 tærskler eller 5 zoner med 4 grænser) og tid i zoner pr. aktivitet.
'use strict';
const APP_VERSION = '0.2.0', APP_DATE = '23. dec. 2026';
const GARMIN_URL = 'https://cardio-garmin.vercel.app/api/garmin';
// Nøglen gemmes kun på telefonen under cardio-appens eget navn (Gym-appens nøgle læses og ændres ikke).
const KG = 'cardio.garmin';

const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const gGet = () => { try { return JSON.parse(localStorage.getItem(KG)) || {}; } catch (e) { return {}; } };
const gSet = o => { try { localStorage.setItem(KG, JSON.stringify(o)); return true; } catch (e) { return false; } };
const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const tal = (x, dec) => typeof x === 'number' ? x.toLocaleString('da-DK', { maximumFractionDigits: dec ?? 3 }) : String(x);
const varighed = s => { s = Math.round(+s || 0); const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = s % 60; return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(x).padStart(2, '0'); };

$('ver').textContent = `Version ${APP_VERSION} · ${APP_DATE}`;

/* ---------- Faner ---------- */
let fane = 'akt';
document.querySelector('nav').addEventListener('click', e => {
  const b = e.target.closest('button[data-tab]'); if (!b) return;
  fane = b.dataset.tab;
  document.querySelectorAll('nav button').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
  $('vAkt').hidden = fane !== 'akt'; $('vSet').hidden = fane !== 'set';
  if (fane === 'set') { zoneBesked = ''; visNøgle(); visZoner(); }
});

/* ---------- Indstillinger: Garmin-nøgle ---------- */
let sletSpørg = false, nøgleBesked = '';
function visNøgle() {
  const g = gGet();
  $('garminBox').innerHTML = `<p class="meta" style="margin:0 0 8px">Nøglen gemmes kun på denne telefon.</p>` +
    (g.key
      ? `<p style="margin:0 0 8px">Nøgle gemt på denne telefon.</p>` +
        (sletSpørg
          ? `<p style="margin:0 0 8px">Er du sikker på, at du vil slette Garmin-nøglen fra telefonen?</p><div class="row"><button class="ghost sure" type="button" data-slet-ja>Ja, slet nøglen</button><button class="ghost" type="button" data-slet-nej>Fortryd</button></div>`
          : `<button class="ghost" type="button" data-slet>Slet nøgle</button>`)
      : `<label for="g-key">Garmin-nøgle</label><div class="row"><input id="g-key" type="password" autocomplete="off" style="flex:1;width:auto"><button class="ghost" type="button" data-gem>Gem nøgle</button></div>`) +
    (nøgleBesked ? `<p class="meta" style="margin:8px 0 0">${esc(nøgleBesked)}</p>` : '');
}
$('garminBox').addEventListener('click', e => {
  const d = e.target.dataset;
  if (d.gem !== undefined) {
    const k = $('g-key').value.trim();
    if (!k) { nøgleBesked = 'Skriv nøglen i feltet først.'; visNøgle(); return; }
    const g = gGet(); g.key = k; nøgleBesked = gSet(g) ? 'Nøglen er gemt.' : 'Nøglen kunne ikke gemmes på telefonen.'; visNøgle();
  } else if (d.slet !== undefined) { sletSpørg = true; nøgleBesked = ''; visNøgle(); }
  else if (d.sletJa !== undefined) { const g = gGet(); delete g.key; sletSpørg = false; nøgleBesked = gSet(g) ? 'Nøglen er slettet.' : 'Nøglen kunne ikke slettes.'; visNøgle(); }
  else if (d.sletNej !== undefined) { sletSpørg = false; visNøgle(); }
});

/* ---------- Indstillinger: pulszoner (fra 0.2.0) ----------
   Gemmes under cardio.zoner: { model: '3' | '5', t3: [T1, T2] | [], t5: [g1, g2, g3, g4] | [] }. Begge sæt gemmes. */
const KZ = 'cardio.zoner';
const zGet = () => { let z; try { z = JSON.parse(localStorage.getItem(KZ)); } catch (e) {} z = z || {}; return { model: z.model === '5' ? '5' : '3', t3: Array.isArray(z.t3) ? z.t3 : [], t5: Array.isArray(z.t5) ? z.t5 : [] }; };
const Z_FELT = { t3: ['1. tærskel', '2. tærskel'], t5: ['Grænse zone 1/2', 'Grænse zone 2/3', 'Grænse zone 3/4', 'Grænse zone 4/5'] };
let zoneBesked = '';
function visZoner() {
  const z = zGet();
  const felter = sæt => Z_FELT[sæt].map((n, i) => `<label for="z-${sæt}-${i}">${n} (slag/min)</label><input id="z-${sæt}-${i}" type="number" inputmode="numeric" min="30" max="250" step="1" value="${esc(z[sæt][i] ?? '')}" style="margin-bottom:8px">`).join('');
  $('zoneBox').innerHTML = `<p class="meta" style="margin:0 0 8px">Vælg zonemodel. Grænserne for begge modeller gemmes på denne telefon.</p>` +
    `<div class="row" style="margin-bottom:10px"><label style="display:flex;gap:6px;align-items:center;margin:0"><input type="radio" name="zmodel" value="3" style="width:auto;min-height:0"${z.model === '3' ? ' checked' : ''}>3 zoner (2 tærskler)</label>` +
    `<label style="display:flex;gap:6px;align-items:center;margin:0"><input type="radio" name="zmodel" value="5" style="width:auto;min-height:0"${z.model === '5' ? ' checked' : ''}>5 zoner (4 grænser)</label></div>` +
    `<h3>3 zoner</h3>${felter('t3')}<h3>5 zoner</h3>${felter('t5')}` +
    `<button class="ghost" type="button" data-zgem>Gem zoner</button><p class="meta" id="zoneBesked" style="margin:8px 0 0">${esc(zoneBesked)}</p>`;
}
// Et sæt er enten helt tomt eller helt udfyldt med hele tal 30-250, der stiger.
function læsSæt(sæt) {
  const v = Z_FELT[sæt].map((_, i) => $(`z-${sæt}-${i}`).value.trim());
  const navn = sæt === 't3' ? '3 zoner' : '5 zoner';
  if (v.every(x => x === '')) return { ok: true, tal: [] };
  if (v.some(x => x === '')) return { ok: false, fejl: `${navn}: udfyld alle felter, eller lad dem alle være tomme.` };
  if (v.some(x => !/^\d+$/.test(x) || +x < 30 || +x > 250)) return { ok: false, fejl: `${navn}: grænserne skal være hele tal mellem 30 og 250.` };
  const tal = v.map(Number);
  if (tal.some((x, i) => i && x <= tal[i - 1])) return { ok: false, fejl: `${navn}: grænserne skal stige fra felt til felt.` };
  return { ok: true, tal };
}
$('zoneBox').addEventListener('click', e => {
  if (e.target.dataset.zgem === undefined) return;
  const a = læsSæt('t3'), b = læsSæt('t5');
  const model = (document.querySelector('input[name="zmodel"]:checked') || {}).value === '5' ? '5' : '3';
  // Ved fejl bliver det indtastede stående, så det kan rettes.
  if (!a.ok || !b.ok) { zoneBesked = [a.fejl, b.fejl].filter(Boolean).join(' ') + ' Intet er gemt.'; $('zoneBesked').textContent = zoneBesked; return; }
  try { localStorage.setItem(KZ, JSON.stringify({ model, t3: a.tal, t5: b.tal })); zoneBesked = 'Zonerne er gemt.'; }
  catch (err) { zoneBesked = 'Zonerne kunne ikke gemmes på telefonen.'; }
  visZoner();
});

/* ---------- Kald til Garmin-funktionen ---------- */
// Fejl fra funktionen eller Garmin oversættes til klar tekst.
async function kald(body) {
  const key = gGet().key;
  if (!key) throw new Error('Der er ingen Garmin-nøgle. Indtast den under Indstillinger.');
  let r;
  try { r = await fetch(GARMIN_URL, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ key, ...body }) }); }
  catch (e) { throw new Error('Ingen forbindelse til Garmin-funktionen. Tjek nettet.'); }
  if (r.status === 401) throw new Error('Nøglen blev afvist af Garmin. Lav en ny i Garmin Connect.');
  if (r.status === 502) {
    let j = {}; try { j = await r.json(); } catch (e) {}
    throw new Error(j.fejl === 'intet token fra Garmin' ? 'Garmin svarede uden adgangstoken.'
      : j.fejl === 'tom fil fra Garmin' ? 'Garmin sendte ingen originalfil (tomt svar).'
      : j.garminStatus ? `Garmin svarede med en fejl (kode ${j.garminStatus}).` : 'Ingen forbindelse til Garmin.');
  }
  if (!r.ok) throw new Error(`Fejl fra Garmin-funktionen (${r.status}).`);
  return r;
}

/* ---------- Liste over aktiviteter (seneste 14 dage) ---------- */
let aktiviteter = [];
$('hentListe').addEventListener('click', async () => {
  const til = new Date(), fra = new Date(); fra.setDate(fra.getDate() - 13);
  $('hentListe').disabled = true; $('listeStatus').textContent = 'Henter aktiviteter …';
  try {
    const r = await kald({ handling: 'liste', fra: iso(fra), til: iso(til) });
    const j = await r.json();
    const fejl = j.sider.find(s => s.status !== 200);
    aktiviteter = [];
    for (const s of j.sider) { try { const a = JSON.parse(s.svar); if (Array.isArray(a)) aktiviteter.push(...a); } catch (e) {} }
    aktiviteter.sort((a, b) => String(b.startTimeLocal || '').localeCompare(String(a.startTimeLocal || '')));
    $('listeStatus').textContent = (fejl ? `Garmin svarede med en fejl (kode ${fejl.status}). ` : '') +
      `${aktiviteter.length} ${aktiviteter.length === 1 ? 'aktivitet' : 'aktiviteter'} fra ${iso(fra)} til ${iso(til)}.` + (j.ufaerdig ? ' Der kan være flere, end appen nåede at hente.' : '');
    visListe();
  } catch (e) { $('listeStatus').textContent = e.message; }
  $('hentListe').disabled = false;
});
function visListe() {
  $('liste').innerHTML = aktiviteter.map((a, i) => {
    const tid = String(a.startTimeLocal || '').replace('T', ' ').slice(0, 16);
    const type = a.activityType && a.activityType.typeKey;
    return `<button class="akt" type="button" data-i="${i}"><b>${esc(a.activityName || 'Uden navn')}</b><br><span class="meta">${esc(tid || 'ukendt tidspunkt')}${type ? ' · ' + esc(type) : ''}${a.duration != null ? ' · ' + varighed(a.duration) : ''}</span></button>`;
  }).join('');
}
$('liste').addEventListener('click', e => {
  const b = e.target.closest('button[data-i]'); if (!b) return;
  visAktivitet(aktiviteter[+b.dataset.i]);
});
$('tilbage').addEventListener('click', () => { $('aktDetalje').hidden = true; $('aktListe').hidden = false; });

/* ---------- Én aktivitet ---------- */
// Danske navne for de mest brugte felter. Garmins eget navn vises altid ved siden af.
const DK_FELT = {
  timestamp: 'Tidspunkt', heartRate: 'Puls', speed: 'Fart', enhancedSpeed: 'Fart (præcis)', distance: 'Distance', power: 'Effekt (watt)',
  cadence: 'Kadence', fractionalCadence: 'Kadence (decimaler)', positionLat: 'Position (bredde)', positionLong: 'Position (længde)',
  altitude: 'Højde', enhancedAltitude: 'Højde (præcis)', temperature: 'Temperatur', grade: 'Hældning', verticalOscillation: 'Vertikal oscillation',
  stanceTime: 'Kontakttid', stanceTimePercent: 'Kontakttid (%)', stanceTimeBalance: 'Kontakttid, balance', verticalRatio: 'Vertikal ratio',
  stepLength: 'Skridtlængde', leftRightBalance: 'Venstre/højre-balance', accumulatedPower: 'Effekt, akkumuleret', calories: 'Kalorier',
  resistance: 'Modstand', compressedSpeedDistance: 'Fart og distance (komprimeret)', respirationRate: 'Respirationsfrekvens',
  enhancedRespirationRate: 'Respirationsfrekvens (præcis)', gpsAccuracy: 'GPS-nøjagtighed', cycleLength: 'Cykluslængde',
  leftTorqueEffectiveness: 'Drejningsmoment-effektivitet, venstre', rightTorqueEffectiveness: 'Drejningsmoment-effektivitet, højre',
  leftPedalSmoothness: 'Pedaljævnhed, venstre', rightPedalSmoothness: 'Pedaljævnhed, højre', activityType: 'Aktivitetstype',
  coreTemperature: 'Kernetemperatur', totalCycles: 'Antal cyklusser', cycles: 'Cyklusser'
};
const DK_BESKED = {
  fileId: 'Filoplysninger', fileCreator: 'Program i uret', deviceInfo: 'Udstyr (ur, sensorer)', event: 'Hændelser (start, stop, pause)',
  record: 'Målinger over tid', lap: 'Omgange', session: 'Samlet for aktiviteten', activity: 'Aktivitet', length: 'Baner (svømning)',
  hrv: 'Tid mellem hjerteslag (RR-intervaller)', timeInZone: 'Tid i zoner', zonesTarget: 'Zoner', userProfile: 'Brugerprofil',
  sport: 'Sport', split: 'Opdelinger', splitSummary: 'Opdelinger, samlet', deviceSettings: 'Indstillinger på uret',
  developerDataId: 'Data fra apps på uret (id)', fieldDescription: 'Data fra apps på uret (beskrivelse)', hrZone: 'Pulszoner',
  powerZone: 'Effektzoner', workout: 'Træningsprogram', workoutStep: 'Trin i træningsprogram', trainingFile: 'Træningsfil',
  gpsMetadata: 'GPS-oplysninger', set: 'Sæt (styrke)', timestampCorrelation: 'Tidskorrektion'
};

let aktuel = null; // { id, opsummering: {tekst, status}, fil: {bytes, type} }
const dkF = n => DK_FELT[n] ? `${DK_FELT[n]} <span class="meta">(${esc(n)})</span>` : esc(n);
const dkB = n => DK_BESKED[n] ? `${DK_BESKED[n]} <span class="meta">(${esc(n)})</span>` : esc(n);

async function visAktivitet(a) {
  const id = String(a.activityId);
  aktuel = { id, navn: a.activityName || '', opsummering: null, fil: null };
  $('aktListe').hidden = true; $('aktDetalje').hidden = false; window.scrollTo(0, 0);
  const hoved = `<h2>${esc(a.activityName || 'Uden navn')}</h2><p class="meta">${esc(String(a.startTimeLocal || '').replace('T', ' ').slice(0, 16))}${a.activityType && a.activityType.typeKey ? ' · ' + esc(a.activityType.typeKey) : ''} · aktivitet ${esc(id)}</p>`;
  $('detalje').innerHTML = hoved + `<div class="btns"><button class="ghost" type="button" id="gemOps" disabled>Gem opsummering</button><button class="ghost" type="button" id="gemFil" disabled>Gem originalfil</button></div><p class="meta" id="gemStatus"></p><div id="filDel"><p class="meta">Henter originalfilen …</p></div><div id="opsDel"><p class="meta">Henter Garmins opsummering …</p></div>`;
  $('gemOps').onclick = gemOpsummering; $('gemFil').onclick = gemOriginalfil;
  const [o, f] = await Promise.allSettled([hentOpsummering(id), hentFil(id)]);
  if (aktuel.id !== id) return;
  if (o.status === 'rejected') $('opsDel').innerHTML = `<h3>Garmins opsummering</h3><p class="flag">${esc(o.reason.message)}</p>`;
  if (f.status === 'rejected') $('filDel').innerHTML = `<h3>Originalfilen (FIT)</h3><p class="flag">${esc(f.reason.message)}</p>`;
}

async function hentOpsummering(id) {
  const r = await kald({ handling: 'aktivitet', id });
  const j = await r.json();
  if (aktuel.id !== id) return;
  if (j.status !== 200) throw new Error(j.status === 0 ? 'Ingen forbindelse til Garmin.' : `Garmin svarede med en fejl (kode ${j.status}).`);
  aktuel.opsummering = { tekst: j.svar };
  $('gemOps').disabled = false;
  let data; try { data = JSON.parse(j.svar); } catch (e) { data = null; }
  const linjer = [];
  const flad = (v, sti) => {
    if (v !== null && typeof v === 'object') {
      const k = Object.keys(v);
      if (!k.length) linjer.push([sti, Array.isArray(v) ? '[]' : '{}']);
      for (const x of k) flad(v[x], sti ? `${sti}${Array.isArray(v) ? `[${x}]` : '.' + x}` : x);
    } else linjer.push([sti, v === null ? 'null' : String(v)]);
  };
  if (data !== null) flad(data, '');
  $('opsDel').innerHTML = `<h3>Garmins opsummering</h3>` + (data === null
    ? `<p class="meta">Svaret er ikke JSON. Det står uændret herunder.</p><div class="sbox"><pre style="white-space:pre-wrap;overflow-wrap:anywhere;margin:0">${esc(j.svar)}</pre></div>`
    : `<p class="meta">${linjer.length} tal og tekster fra Garmin, uændret (Garmins navne).</p><div class="sbox"><ul class="liste">${linjer.map(([k, v]) => `<li><span class="n">${esc(k)}</span><span class="v">${esc(v)}</span></li>`).join('')}</ul></div>`);
}

async function hentFil(id) {
  const r = await kald({ handling: 'fil', id });
  const bytes = new Uint8Array(await r.arrayBuffer());
  if (aktuel.id !== id) return;
  const erZip = bytes[0] === 0x50 && bytes[1] === 0x4B;
  const erFit = bytes.length >= 12 && String.fromCharCode(bytes[8], bytes[9], bytes[10], bytes[11]) === '.FIT';
  aktuel.fil = { bytes, type: r.headers.get('Content-Type') || '', endelse: erZip ? 'zip' : erFit ? 'fit' : 'bin' };
  $('gemFil').disabled = false;
  let fitFiler = [];
  if (erZip) {
    const ud = await FIT.pakUd(bytes);
    fitFiler = ud.filter(x => /\.fit$/i.test(x.navn));
    if (!fitFiler.length) { $('filDel').innerHTML = `<h3>Originalfilen</h3><p class="flag">Garmin sendte en ZIP-fil uden FIT-fil. Den indeholder: ${esc(ud.map(x => x.navn).join(', ') || 'ingenting')}.</p>`; return; }
  } else if (erFit) fitFiler = [{ navn: 'originalfil.fit', data: bytes }];
  else { $('filDel').innerHTML = `<h3>Originalfilen</h3><p class="flag">Garmin sendte en fil, appen ikke kender (${bytes.length} byte). Gem den og send den til Claude.</p>`; return; }
  $('filDel').innerHTML = visZonetid(fitFiler) + fitFiler.map(f => visFit(f, erZip ? bytes.length : null)).join('');
}

// Tid i pulszoner (fra 0.2.0), øverst ved aktiviteten.
function visZonetid(fitFiler) {
  const z = zGet(), gr = z.model === '5' ? z.t5 : z.t3;
  let h = `<h3>Tid i pulszoner (${z.model} zoner)</h3>`;
  if (gr.length !== (z.model === '5' ? 4 : 2)) return h + `<p class="meta">Indtast dine zonegrænser under Indstillinger.</p>`;
  const læst = fitFiler.map(f => FIT.læs(f.data));
  const besk = læst.flatMap(l => l.filer.flatMap(x => x.beskeder));
  const r = ZONER.beregn(besk, gr);
  if (!besk.length) return h + `<p class="flag">Filen kunne ikke læses.</p>`;
  if (læst.some(l => l.fejl)) h += `<p class="flag">Filen kunne kun læses delvist. Tallene bygger på det, appen nåede at læse.</p>`;
  if (!r.harPuls) return h + `<p class="flag">Filen har ingen puls.</p>`;
  const pct = s => r.samlet ? (s / r.samlet * 100).toLocaleString('da-DK', { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + ' %' : '–';
  const interval = i => i === 0 ? `under ${gr[0]}` : i === gr.length ? `${gr[i - 1]} og op` : `${gr[i - 1]}–${gr[i] - 1}`;
  h += `<div class="sbox"><ul class="liste">` + r.zoner.map((s, i) => `<li><span class="n">Zone ${i + 1} <span class="meta">(${interval(i)} slag/min)</span></span><span class="v">${varighed(s)} · ${pct(s)}</span></li>`).join('') +
    `<li><span class="n"><b>Samlet</b> <span class="meta">(tid med tidtagning)</span></span><span class="v"><b>${varighed(r.samlet)}</b></span></li></ul></div>` +
    `<p class="meta">${r.huller ? `${varighed(r.huller)} (${pct(r.huller)}) af tiden lå i huller på mere end ${ZONER.HUL} s mellem pulsmålinger.` : `Ingen huller på mere end ${ZONER.HUL} s mellem pulsmålinger.`}</p>`;
  return h;
}

// Oversigt over én FIT-fil.
function visFit(f, zipStørrelse) {
  const r = FIT.læs(f.data);
  const besk = r.filer.flatMap(x => x.beskeder);
  const navn = n => (PROFIL.m[n] ? PROFIL.m[n][0] : 'besked ' + n);
  let h = `<h3>Originalfilen (FIT)</h3><p class="meta">${esc(f.navn)} · ${tal(f.data.length)} byte${zipStørrelse ? ` (ZIP fra Garmin: ${tal(zipStørrelse)} byte)` : ''} · ${tal(besk.length)} beskeder</p>`;
  if (r.fejl) h += `<p class="flag">${esc(r.fejl)}. Det, appen nåede at læse, står herunder.</p>`;

  // Målinger over tid (record): hvilke felter, hvor mange målepunkter, og hvor ofte.
  const rec = besk.filter(b => b.num === 20);
  if (rec.length) {
    const tider = rec.map(b => b.felter[253]).filter(t => typeof t === 'number');
    const spring = []; for (let i = 1; i < tider.length; i++) spring.push(tider[i] - tider[i - 1]);
    const median = a => { if (!a.length) return null; const s = [...a].sort((x, y) => x - y); return s[Math.floor(s.length / 2)]; };
    const typisk = median(spring);
    const felter = {};
    rec.forEach((b, i) => { for (const fn of Object.keys(b.felter)) (felter[fn] = felter[fn] || []).push(i); for (const k of Object.keys(b.udvikler)) (felter['u' + k] = felter['u' + k] || []).push(i); });
    const varig = tider.length > 1 ? tider[tider.length - 1] - tider[0] : 0;
    h += `<h3>Målinger over tid</h3><p class="meta">${tal(rec.length)} målepunkter over ${varighed(varig)}${typisk != null ? `, typisk hvert ${tal(typisk)} s` : ''}.</p><div class="sbox"><ul class="liste">` +
      Object.entries(felter).filter(([fn]) => fn !== '253').map(([fn, idx]) => {
        const fNavn = fn[0] === 'u' ? `Data fra app på uret ${esc(udvNavn(besk, fn.slice(1)))}` : dkF(PROFIL.m[20] && PROFIL.m[20][1][fn] ? PROFIL.m[20][1][fn][0] : 'felt ' + fn);
        const ts = idx.map(i => rec[i].felter[253]).filter(t => typeof t === 'number');
        const sp = []; for (let i = 1; i < ts.length; i++) sp.push(ts[i] - ts[i - 1]);
        const m = median(sp);
        return `<li><span class="n">${fNavn}</span><span class="v">${tal(idx.length)} punkter${m != null ? ` · hvert ${tal(m)} s` : ''}</span></li>`;
      }).join('') + `</ul></div>`;
  } else h += `<p class="flag">Filen har ingen målinger over tid (record).</p>`;

  // Omgange
  const laps = besk.filter(b => b.num === 19).length;
  h += `<p>Omgange: <b>${laps}</b></p>`;

  // Alle dele af filen, med indhold. Ved mange beskeder vises kun de første 20.
  const grupper = {};
  besk.forEach(b => (grupper[b.num] = grupper[b.num] || []).push(b));
  h += `<h3>Alle dele af filen</h3><p class="meta">Tryk for at se, hvad der står. Navne og enheder er Garmins.</p>` +
    Object.entries(grupper).map(([num, liste]) => {
      const vist = liste.slice(0, 20);
      return `<details><summary>${dkB(navn(+num))} · ${tal(liste.length)}</summary>${liste.length > 20 ? `<p class="meta">Viser de første 20 af ${tal(liste.length)}.</p>` : ''}` +
        vist.map((b, i) => `<p class="meta" style="margin:10px 0 2px">Nr. ${i + 1}</p><ul class="liste">` +
          Object.entries(b.felter).map(([fn, v]) => { const t = FIT.fortolk(PROFIL, +num, fn, v); return `<li><span class="n">${esc(t.navn)}</span><span class="v">${vis(t.værdi, t.lokal)}${t.enhed ? ' ' + esc(t.enhed) : ''}</span></li>`; }).join('') +
          Object.entries(b.udvikler).map(([k, v]) => `<li><span class="n">Data fra app på uret ${esc(udvNavn(besk, k))}</span><span class="v">${esc(v.join(' '))} (rå byte)</span></li>`).join('') +
          `</ul>`).join('') + `</details>`;
    }).join('');
  return h;
}
// Tidspunkter: dateTime vises i telefonens tid; localDateTime er allerede urets lokale tid og vises, som den står.
const tidTxt = (d, lokal) => { const x = lokal ? d.toISOString() : new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString(); return x.replace('T', ' ').slice(0, 19); };
const vis = (v, lokal) => v instanceof Date ? esc(tidTxt(v, lokal)) : Array.isArray(v) ? esc(v.map(x => x instanceof Date ? tidTxt(x, lokal) : typeof x === 'number' ? tal(x) : String(x)).join(', ')) : esc(typeof v === 'number' ? tal(v) : String(v));
// Navnet på et felt fra en app på uret (står i filens fieldDescription-beskeder, nr. 206).
function udvNavn(besk, k) {
  const [idx, fn] = k.split(':').map(Number);
  const d = besk.find(b => b.num === 206 && b.felter[0] === idx && b.felter[1] === fn);
  return d && d.felter[3] ? `"${d.felter[3]}"${d.felter[8] ? ' (' + d.felter[8] + ')' : ''}` : `(app ${idx}, felt ${fn})`;
}

/* ---------- Gem filer uændret ---------- */
function gem(data, type, navn) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([data], { type })); a.download = navn;
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  $('gemStatus').textContent = `Filen ${navn} er sendt til telefonen.`;
}
function gemOpsummering() { if (aktuel && aktuel.opsummering) gem(aktuel.opsummering.tekst, 'application/json', `garmin-aktivitet-${aktuel.id}-opsummering.json`); }
function gemOriginalfil() { if (aktuel && aktuel.fil) gem(aktuel.fil.bytes, aktuel.fil.type || 'application/octet-stream', `garmin-aktivitet-${aktuel.id}-originalfil.${aktuel.fil.endelse}`); }

if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
