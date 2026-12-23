// Tid i pulszoner ud fra pulsen i en FIT-fil (fra version 0.2.0).
// Regler (krav-0.2.0): hver pulsmåling gælder, indtil næste måling; den sidste gælder, til tidtagningen stopper.
// Kun tid, hvor urets tidtagning kører, tæller. En zone går fra og med sin nedre grænse til under sin øvre.
// Huller: tid mellem målinger med mere end 5 s mellemrum (kun den del, hvor tidtagningen kører).
// Virker både i browseren (self.ZONER) og i Node (require) til test.
(function (g) {
  const HUL = 5; // sekunder
  const STOP = new Set([1, 4, 8, 9]); // stop, stopAll, stopDisable, stopDisableAll

  // Perioder [fra, til), hvor tidtagningen kører, ud fra timer-hændelser (event nr. 21, event 0 = timer).
  function tidtagning(beskeder, første, sidste) {
    const hænd = beskeder.filter(b => b.num === 21 && b.felter[0] === 0 && typeof b.felter[253] === 'number')
      .map(b => ({ t: b.felter[253], type: b.felter[1] })).sort((a, b) => a.t - b.t);
    if (!hænd.some(h => h.type === 0)) return [[første, sidste]];
    const p = []; let åben = null;
    for (const h of hænd) {
      if (h.type === 0 && åben === null) åben = h.t;
      else if (STOP.has(h.type) && åben !== null) { if (h.t > åben) p.push([åben, h.t]); åben = null; }
    }
    if (åben !== null && sidste > åben) p.push([åben, sidste]);
    return p;
  }
  const overlap = (a, b, perioder) => perioder.reduce((s, [f, t]) => s + Math.max(0, Math.min(b, t) - Math.max(a, f)), 0);

  // grænser: stigende pulstal, f.eks. [T1, T2] for 3 zoner. Returnerer sekunder pr. zone m.m.
  function beregn(beskeder, grænser) {
    const mål = beskeder.filter(b => b.num === 20 && typeof b.felter[3] === 'number' && typeof b.felter[253] === 'number')
      .map(b => ({ t: b.felter[253], puls: b.felter[3] })).sort((a, b) => a.t - b.t);
    const zoner = new Array(grænser.length + 1).fill(0);
    if (!mål.length) return { harPuls: false, zoner, samlet: 0, huller: 0, udenPuls: 0 };
    const rec = beskeder.filter(b => b.num === 20 && typeof b.felter[253] === 'number').map(b => b.felter[253]);
    const perioder = tidtagning(beskeder, Math.min(...rec), Math.max(...rec));
    const slut = perioder.length ? perioder[perioder.length - 1][1] : mål[mål.length - 1].t;
    let huller = 0;
    mål.forEach((m, i) => {
      const til = i + 1 < mål.length ? mål[i + 1].t : Math.max(slut, m.t);
      const s = overlap(m.t, til, perioder);
      const z = grænser.filter(gr => m.puls >= gr).length;
      zoner[z] += s;
      if (i + 1 < mål.length && til - m.t > HUL) huller += s;
    });
    const samlet = perioder.reduce((s, [f, t]) => s + (t - f), 0);
    const iZoner = zoner.reduce((a, b) => a + b, 0);
    return { harPuls: true, zoner, samlet, huller, udenPuls: Math.max(0, samlet - iZoner) };
  }

  const ZONER = { beregn, tidtagning, HUL };
  if (typeof module !== 'undefined' && module.exports) module.exports = ZONER; else g.ZONER = ZONER;
})(typeof self !== 'undefined' ? self : this);
