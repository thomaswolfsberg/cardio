# Changelog

## 0.2.0 (23. dec. 2026) – tid i pulszoner

**Bestilt (Thomas, svarknapper 23. dec. 2026):** "Ja, pulszoner først" (VO2max senere); "Egne grænser i appen"; "Vælg model i Indstillinger" (3 zoner/2 tærskler eller 5 zoner/4 grænser, begge sæt gemmes); "Pulsen gælder til næste" i huller. Krav (krav-0.2.0.md) godkendt: "Godkend og byg", inkl. forslagene: 3 zoner valgt fra start, hele tal 30–250 og stigende (sæt helt tomt eller helt udfyldt), pauser tæller ikke, visning øverst og grænsepuls i zonen ovenover.

**Ændret i koden (ud fra diff'en):**
- Ny `zoner.js`: tid pr. zone ud fra pulsmålingerne; hver måling gælder til næste, den sidste til tidtagningen stopper; kun tid med tidtagning (timer-hændelser) tæller, ellers fra første til sidste måling; huller over 5 s summeres.
- `app.js`: Indstillinger → Pulszoner (valg af model, felter for begge sæt, "Gem zoner" med kontrol; det indtastede bliver stående ved fejl). Ved hver aktivitet "Tid i pulszoner" øverst: zone, pulsinterval, tid og andel, samlet tid med tidtagning, og hvor meget af tiden der lå i huller. Besked ved manglende grænser, manglende puls, ulæselig og delvist læst fil. Version 0.2.0 / 23. dec. 2026.
- `index.html`: afsnittet Pulszoner og `zoner.js`. `sw.js`: cache `cardio-v0.2.0`, `zoner.js` med i offline-lageret.
- `test/zoner.test.js` (ny), `test/e2e.mjs` (zoner), `claude/LÆS-FØRST.md`, `claude/rettelser.md`, denne fil.

**Ikke bestilt:** (tom)

**Test:** alle bestået (testudskrift-0.2.0.txt i projektets filer, aflevering-0.2.0).
- Zoneberegning: 8 håndregnede forløb bestået.
- Dine rigtige filer med grænserne 106/123/141/158 mod Garmins egen tid i zoner: løb højst 0,5 s fra Garmin pr. zone, roning højst 0,4 s. Roningen: 4:10 af 10:34 (39,4 %) lå i huller over 5 s.
- Browsertest 33 af 33 med eksempelfil og med begge dine filer. FIT-læsning: 35 af 35 filer ens med Garmins FIT SDK (inkl. dine to).

**Uafhængig kontrol:** krav: to runder (rettet). Kode: første runde fandt manglende changelog, to ubestilte tekster (linjen "Uden puls" og en forklarende sætning, begge fjernet), gammel besked efter fanebyt (rettet), manglende advarsel ved delvist læst fil (tilføjet) og uens decimaler i % (rettet). Anden runde: ingen mangler, intet ubestilt; én kantfejl (ulæselig fil gav misvisende tekst) rettet bagefter.

**Mulig tilføjelse (ikke lavet):** er der tid med tidtagning før første pulsmåling, summer zonerne ikke til den samlede tid, og appen siger ikke hvorfor. En linje "Uden puls" kunne vise det.

## 0.1.0 (20. dec. 2026) – første trin

**Bestilt (Thomas):** "Hvad med at bygge appen. Indtaste nøglen, som jeg gør i Gym appen. Download den vej igennem og så bygge videre?"
Aftalt: nyt repo "cardio"; egen Garmin-funktion (repo "cardio-garmin" på Vercel), Gym-appen og gym-garmin røres ikke; aktivitet vælges fra en liste over de seneste 14 dage; oversigt på skærmen og gem opsummering og originalfil uændret; enkelt nyt ikon i Gym-appens farver. Kravene (krav-trin1.md) godkendt 20. dec. 2026: "Godkendt. Byg."

**Lavet (nye filer, hele indholdet er nyt):**
- Appen: `index.html`, `style.css` (Gym-appens farver, skrift, felter og knapper), `app.js`, `fit.js`, `profil.js`, `sw.js`, `manifest.webmanifest`, ikoner.
- Indstillinger: felt til Garmin-nøglen, "Gem nøgle", "Slet nøgle" (med bekræftelse). Nøglen gemmes kun under `cardio.garmin`.
- Aktiviteter: knap henter de seneste 14 dage; liste med navn, tidspunkt, type og varighed.
- Én aktivitet: Garmins opsummering som liste (Garmins navne, uændret); originalfilen: målinger over tid (dansk navn + Garmins navn, antal punkter, hvor ofte), antal omgange, og alle dele af filen med indhold (højst 20 beskeder pr. del vises). Fejl i klar tekst.
- "Gem opsummering" og "Gem originalfil": gemmer det, Garmin sendte, byte for byte.
- Offline-cache `cardio-v0.1.0`; sletter kun lagre, der begynder med `cardio-`.
- cardio-garmin: `api/garmin.js` med handlingerne liste, aktivitet og fil; `vercel.json` (kopi af gym-garmins); `README.md`; test.

**Ikke bestilt:** (tom)

**Ikoner (SHA-256):**
- icon-192.png 71af607243e7314fbb7e51145ebbb14b93a2f8735b6754b2f90d54b4b70c58da
- icon-512.png 2bdf9eaedfee43be5aecc70ceeab9dee43aa1377ed0b197ee7f9229a0434261e
- apple-touch-icon.png 60f5f2980ecae6a0f019502e2b129092f09a60943d824b4a0577c586950c9b05

**Test:** alle bestået (udskrift i projektets filer: cardio/aflevering-0.1.0/testudskrift-0.1.0.txt).
- fit.js mod Garmins FIT SDK: 33 af 33 eksempelfiler ens (2 filer med komprimerede tidsstempler kan Garmins JavaScript-læser ikke læse; de er testet mod CSV-facit).
- ZIP: 3 af 3. Browsertest: 23 af 23. cardio-garmin: 8 af 8.
- Ikke testet mod Garmin: kræver Thomas' nøgle.

**Uafhængig kontrol:** to runder. Første fandt 4 punkter (lager uden fejlbesked, tidspunkter i UTC, "Gemt som" for skråsikkert, eksempelværdier ud over kravet) + manglende changelog; alle rettet. Anden runde: ingen mangler, intet ubestilt, ingen fejl.

**Ikke tjekket (gæt):**
- At Garmin sender originalfilen som ZIP, og at Personal API giver adgang til opsummering og fil med Thomas' nøgle.
- Vercels grænse for svarets størrelse (efter vores viden ca. 4,5 MB). En meget lang aktivitet kan derfor fejle.
- Adressen https://cardio-garmin.vercel.app/api/garmin afhænger af projektnavnet i Vercel.
- `profil.js` er udledt af Garmins FIT SDK (navne, skala, enheder). FIT-licensen begrænser videregivelse af selve SDK'et; om en udledt navneliste i et offentligt repo er i orden, er ikke afklaret juridisk.

**Første opsætning (Thomas' trin):** se beskeden i projekttråden.
