# Læs først: Cardio

App til cardio-tracking og coach (indendørs maskiner og udendørs løb/cykling), bygget i trin. Første version af coachen: aerob base og VO2max. Første trin (0.1.0) henter Garmin-data og viser, hvad de indeholder. 0.2.0 viser tid i egne pulszoner. Appen er en webapp, der lægges på hjemmeskærmen, og ligger på GitHub Pages i repoet "cardio" (thomaswolfsberg.github.io/cardio/). Den henter fra Garmin gennem funktionen i repoet "cardio-garmin" på Vercel. Appen gemmer kun Garmin-nøglen og zonegrænserne på telefonen. Backup: ikke aftalt endnu.

## De vigtigste regler
(Se skill'en "kontrolleret-aendring".)
- Ét spørgsmål ad gangen til Thomas.
- Versionen står i `app.js` (APP_VERSION, APP_DATE) og i cache-navnet i `sw.js`.
- Alle Thomas' apps deler thomaswolfsberg.github.io og dermed telefonens lager. Cardio-appen bruger kun navne, der begynder med `cardio` (lager `cardio.garmin` og `cardio.zoner`, cache `cardio-…`), og rører aldrig de andre apps' data. Gym- og Sprint-appen sletter i dag alle andres offline-lagre, når de opdateres (deres sw.js).
- gym-garmin og Gym-appen må ikke ændres fra dette projekt.

## Filer (den fulde liste – lige nu 24 filer)
- `index.html` – siden med fanerne Aktiviteter og Indstillinger.
- `style.css` – udseende (taget fra Gym-appen).
- `app.js` – nøgle, liste, visning af én aktivitet, gem filer.
- `fit.js` – læser FIT-filer og pakker ZIP ud.
- `zoner.js` – tid i pulszoner ud fra pulsen i en FIT-fil (fra 0.2.0).
- `profil.js` – navne, skala og enheder for FIT-beskeder; lavet af `build/lav-profil.mjs` ud fra Garmins FIT SDK. Ret ikke i hånden.
- `sw.js` – offline-cache.
- `manifest.webmanifest` – gør det muligt at lægge appen på hjemmeskærmen.
- `icon-192.png`, `icon-512.png`, `apple-touch-icon.png` – ikoner (binære; SHA-256 i changelog). Lavet af `build/ikon.py`.
- `build/lav-profil.mjs` – laver `profil.js`.
- `build/ikon.py` – tegner ikonerne.
- `test/package.json`, `test/package-lock.json` – testværktøjer (Garmins FIT SDK som facit, Playwright) med faste versioner.
- `test/fit.test.mjs` – sammenligner fit.js med Garmins FIT SDK på eksempelfiler.
- `test/komprimeret.test.js` – komprimerede tidsstempler mod CSV-facit.
- `test/zip.test.js` – udpakning af ZIP.
- `test/zoner.test.js` – zoneberegningen (håndregnede forløb; med rigtige filer også mod Garmins tid i zoner).
- `test/e2e.mjs` – browsertest med falsk Garmin-funktion.
- `.gitignore` – holder test/node_modules ude.
- `claude/LÆS-FØRST.md`, `claude/rettelser.md`, `claude/changelog.md`.
Kommer der en fil til eller fra, opdateres listen i samme omgang.

## Test
Eksempelfiler: `git clone https://github.com/polyvertex/fitdecode` (tests/files) og `https://github.com/garmin/fit-javascript-sdk` (test/data).
1. `cd test && npm install`
2. `node test/fit.test.mjs <fitdecode>/tests/files <fit-javascript-sdk>/test/data`
3. `node test/komprimeret.test.js <fitdecode>/tests/files/compressed-speed-distance.fit <fitdecode>/tests/files/compressed-speed-distance-records.csv`
4. `node test/zip.test.js <en fit-fil>`
4b. `node test/zoner.test.js [rigtige fit-filer]` (rigtige filer ligger ikke i repoet: de indeholder GPS og navn).
5. Start en webserver i mappen (`python3 -m http.server 8765`) og kør `node test/e2e.mjs http://localhost:8765/ <fitdecode>/tests/files/garmin-fenix-5-run.fit`.
Når Thomas har sendt rigtige filer, køres test 2 også på dem.

## Upload (Thomas' trin)
Første opsætning: se changelog 0.1.0. Senere: Claude lægger filerne op i repoet.

## Datamodel i korte træk
- `cardio.garmin` (localStorage): `{ key }` – Garmin-nøglen. Kommer ikke med i nogen backup.
- `cardio.zoner` (localStorage, fra 0.2.0): `{ model: '3' | '5', t3: [T1, T2] | [], t5: [g1, g2, g3, g4] | [] }` – pulsgrænser i slag/min. Ingen backup endnu.
