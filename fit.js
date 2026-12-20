// Læser FIT-filer (Garmins filformat for aktiviteter) og pakker ZIP-filer ud.
// Kun læsning: filen ændres aldrig. Navne, skala og enheder kommer fra profil.js.
// Virker både i browseren (self.FIT) og i Node (require) til test.
(function (g) {
  // FIT-tid: sekunder siden 31. dec. 1989 kl. 00:00 UTC.
  const FIT_EPOKE = 631065600;
  // Basistyper (de nederste 5 bit i typebyten): [navn, størrelse i byte]
  const BT = {
    0: ['enum', 1], 1: ['sint8', 1], 2: ['uint8', 1], 3: ['sint16', 2], 4: ['uint16', 2], 5: ['sint32', 4], 6: ['uint32', 4],
    7: ['string', 1], 8: ['float32', 4], 9: ['float64', 8], 10: ['uint8z', 1], 11: ['uint16z', 2], 12: ['uint32z', 4],
    13: ['byte', 1], 14: ['sint64', 8], 15: ['uint64', 8], 16: ['uint64z', 8]
  };

  function læsTal(dv, p, type, le) {
    switch (type) {
      case 'enum': case 'uint8': case 'uint8z': case 'byte': return dv.getUint8(p);
      case 'sint8': return dv.getInt8(p);
      case 'sint16': return dv.getInt16(p, le);
      case 'uint16': case 'uint16z': return dv.getUint16(p, le);
      case 'sint32': return dv.getInt32(p, le);
      case 'uint32': case 'uint32z': return dv.getUint32(p, le);
      case 'float32': return dv.getFloat32(p, le);
      case 'float64': return dv.getFloat64(p, le);
      case 'sint64': return dv.getBigInt64(p, le);
      case 'uint64': case 'uint64z': return dv.getBigUint64(p, le);
    }
  }
  // Ugyldige værdier ("intet målt") efter FIT-protokollen.
  function ugyldig(v, type, dv, p, le) {
    switch (type) {
      case 'enum': case 'uint8': case 'byte': return v === 0xFF;
      case 'sint8': return v === 0x7F;
      case 'sint16': return v === 0x7FFF;
      case 'uint16': return v === 0xFFFF;
      case 'sint32': return v === 0x7FFFFFFF;
      case 'uint32': return v === 0xFFFFFFFF;
      case 'uint8z': case 'uint16z': case 'uint32z': return v === 0;
      case 'float32': return dv.getUint32(p, le) === 0xFFFFFFFF;
      case 'float64': return dv.getUint32(p, le) === 0xFFFFFFFF && dv.getUint32(p + 4, le) === 0xFFFFFFFF;
      case 'sint64': return v === 0x7FFFFFFFFFFFFFFFn;
      case 'uint64': return v === 0xFFFFFFFFFFFFFFFFn;
      case 'uint64z': return v === 0n;
    }
    return false;
  }

  function læsFelt(dv, bytes, p, størrelse, bt, le) {
    const [type, bs] = BT[bt & 0x1F] || ['byte', 1];
    if (type === 'string') {
      let slut = p; while (slut < p + størrelse && bytes[slut] !== 0) slut++;
      const s = new TextDecoder('utf-8').decode(bytes.subarray(p, slut));
      return s === '' ? null : s;
    }
    if (type === 'byte') {
      const arr = Array.from(bytes.subarray(p, p + størrelse));
      return arr.every(x => x === 0xFF) ? null : (arr.length === 1 ? arr[0] : arr);
    }
    if (størrelse % bs !== 0) return null;
    const n = størrelse / bs, ud = [];
    for (let i = 0; i < n; i++) {
      const v = læsTal(dv, p + i * bs, type, le);
      ud.push(ugyldig(v, type, dv, p + i * bs, le) ? null : v);
    }
    if (n === 1) return ud[0];
    return ud.every(x => x === null) ? null : ud;
  }

  // Læser hele filen. Returnerer { filer: [{ hoved, beskeder: [{ num, felter: {nr: værdi}, udvikler: {nøgle: værdi} }] }], fejl }
  function læs(input) {
    const bytes = input instanceof Uint8Array ? input : new Uint8Array(input);
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    const filer = [];
    let pos = 0, fejl = null;
    while (pos + 12 <= bytes.length) {
      const hs = bytes[pos];
      if ((hs !== 12 && hs !== 14) || String.fromCharCode(bytes[pos + 8], bytes[pos + 9], bytes[pos + 10], bytes[pos + 11]) !== '.FIT') {
        fejl = filer.length ? null : 'Ikke en FIT-fil'; break;
      }
      const dataStr = dv.getUint32(pos + 4, true);
      const hoved = { protokol: bytes[pos + 1], profil: dv.getUint16(pos + 2, true), dataStørrelse: dataStr };
      const slut = pos + hs + dataStr;
      if (slut > bytes.length) { fejl = 'Filen er afkortet'; }
      const defs = {}, beskeder = [];
      let p = pos + hs, sidsteTid = null;
      try {
        while (p < Math.min(slut, bytes.length)) {
          const h = bytes[p++];
          if (h & 0x80) { // komprimeret tidsstempel
            const lokal = (h >> 5) & 3, forskel = h & 0x1F, d = defs[lokal];
            if (!d) throw new Error('Data uden definition');
            if (sidsteTid !== null) {
              sidsteTid = (sidsteTid & ~0x1F) + forskel + (forskel >= (sidsteTid & 0x1F) ? 0 : 0x20);
              sidsteTid >>>= 0;
            }
            const b = læsData(d); if (sidsteTid !== null) b.felter[253] = sidsteTid;
            beskeder.push(b);
          } else if (h & 0x40) { // definition
            const lokal = h & 0x0F, dev = !!(h & 0x20);
            const le = bytes[p + 1] === 0;
            const num = dv.getUint16(p + 2, le), nf = bytes[p + 4];
            p += 5;
            const felter = [];
            for (let i = 0; i < nf; i++, p += 3) felter.push([bytes[p], bytes[p + 1], bytes[p + 2]]);
            const udv = [];
            if (dev) { const nd = bytes[p++]; for (let i = 0; i < nd; i++, p += 3) udv.push([bytes[p], bytes[p + 1], bytes[p + 2]]); }
            defs[lokal] = { num, le, felter, udv };
          } else {
            const d = defs[h & 0x0F];
            if (!d) throw new Error('Data uden definition');
            beskeder.push(læsData(d));
          }
        }
      } catch (e) { fejl = e instanceof RangeError ? 'Filen slutter for tidligt' : 'Fejl i filen: ' + e.message; }
      function læsData(d) {
        const b = { num: d.num, felter: {}, udvikler: {} };
        for (const [fn, st, bt] of d.felter) {
          const v = læsFelt(dv, bytes, p, st, bt, d.le); p += st;
          if (v !== null) b.felter[fn] = v;
        }
        for (const [fn, st, idx] of d.udv) {
          b.udvikler[idx + ':' + fn] = Array.from(bytes.subarray(p, p + st)); p += st;
        }
        if (typeof b.felter[253] === 'number') sidsteTid = b.felter[253];
        return b;
      }
      filer.push({ hoved, beskeder });
      if (fejl) break;
      pos = slut + 2; // 2 byte kontrolsum efter data
    }
    if (!filer.length && !fejl) fejl = 'Ikke en FIT-fil';
    return { filer, fejl };
  }

  // Værdi med skala, forskydning og navne fra profilen.
  function fortolk(P, num, fn, v) {
    const m = P.m[num], f = m && m[1][fn];
    if (!f) return { navn: 'felt ' + fn, værdi: v, enhed: '' };
    const [navn, skala, forsk, enhed, type] = f;
    const én = x => {
      if (x === null || typeof x === 'bigint') return x;
      if (type === 'dateTime' || type === 'localDateTime') return new Date((x + FIT_EPOKE) * 1000);
      const tt = P.t[type];
      if (tt && typeof x === 'number' && tt[x] !== undefined && type !== 'dateTime') return tt[x];
      if (typeof x !== 'number') return x;
      return (skala !== 1 || forsk !== 0) ? x / skala - forsk : x;
    };
    const værdi = Array.isArray(v) && f[4] !== 'byte' ? v.map(én) : én(v);
    return { navn, værdi, enhed: type === 'dateTime' || type === 'localDateTime' ? '' : enhed, lokal: type === 'localDateTime' };
  }

  // Pakker en ZIP-fil ud. Returnerer [{ navn, data: Uint8Array }]. Kun "stored" og "deflate".
  async function pakUd(input) {
    const b = input instanceof Uint8Array ? input : new Uint8Array(input);
    const dv = new DataView(b.buffer, b.byteOffset, b.byteLength);
    // Find "end of central directory" bagfra.
    let e = -1;
    for (let i = b.length - 22; i >= Math.max(0, b.length - 65557); i--) if (dv.getUint32(i, true) === 0x06054b50) { e = i; break; }
    if (e < 0) throw new Error('Ikke en ZIP-fil');
    const antal = dv.getUint16(e + 10, true);
    let c = dv.getUint32(e + 16, true);
    const ud = [];
    for (let i = 0; i < antal; i++) {
      if (dv.getUint32(c, true) !== 0x02014b50) throw new Error('Fejl i ZIP-filen');
      const metode = dv.getUint16(c + 10, true), komp = dv.getUint32(c + 20, true);
      const nl = dv.getUint16(c + 28, true), xl = dv.getUint16(c + 30, true), kl = dv.getUint16(c + 32, true);
      const lok = dv.getUint32(c + 42, true);
      const navn = new TextDecoder().decode(b.subarray(c + 46, c + 46 + nl));
      c += 46 + nl + xl + kl;
      if (navn.endsWith('/')) continue;
      const start = lok + 30 + dv.getUint16(lok + 26, true) + dv.getUint16(lok + 28, true);
      const rå = b.subarray(start, start + komp);
      let data;
      if (metode === 0) data = rå.slice();
      else if (metode === 8) data = new Uint8Array(await new Response(new Blob([rå]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer());
      else throw new Error('Ukendt pakning i ZIP-filen (' + metode + ')');
      ud.push({ navn, data });
    }
    return ud;
  }

  const FIT = { læs, fortolk, pakUd, FIT_EPOKE };
  if (typeof module !== 'undefined' && module.exports) module.exports = FIT; else g.FIT = FIT;
})(typeof self !== 'undefined' ? self : this);
