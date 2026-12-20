# Changelog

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
