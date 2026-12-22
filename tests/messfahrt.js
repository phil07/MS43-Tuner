/* Künstliche Messfahrt mit bekanntem Ergebnis, läuft in der Seite der App. Wahre Physik in 2-ms-Schritten, dann wie ein Logger abgetastet.
   fak = Motor gegenüber der Rechnung, hz = Messpunkte je Sekunde, st = Steigung in %, m = Gewicht, ta = Lufttemperatur */
window.fahrt = o => {
  let s = o.seed || 1; const R = () => (s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff - .5, ta = o.ta ?? 24;
  const w = FAHRT.auto(FAHRT.gb, FAHRT.fz), mo = FAHRT.serie(), i = (o.gang || 3) - 1, k = w.r[i] * w.FD, m = o.m || 1690, me = m * (1.03 + .0014 * k * k), rho = 293 / (273 + ta), f = n => typeof o.fak === 'function' ? o.fak(n) : o.fak || 1;
  const L = [], zeile = (t, n, v, g, l) => L.push([t.toFixed(3), n.toFixed(0), o.ohneV ? '' : Math.round(v * 3.6), g, l.toFixed(0), ta].join(';').replace(/\./g, ','));
  let v = 1700 * 2 * Math.PI * w.RW / 60 / k, t = 2, nx = 2; for (let q = 0; q < 2; q += 1 / o.hz) zeile(q, 1700 + R() * 6, v, 20, 150);
  while (t < 60) {
    const n = FAHRT.upm(w, i, v); if (n > 6150) break;
    if (t >= nx) { zeile(t + R() * .02, n + R() * (o.rausch ?? 8), v, 78, mo(n) * 2.05 * f(n) * rho + R() * 4); nx = t + 1 / o.hz * (1 + R() * .3); }
    v += (mo(n) * f(n) * Math.sqrt(rho) * k * w.e / w.RW - .6 * rho * w.cA * v * v - w.fr * m * 9.81 - m * 9.81 * (o.st || 0) / 100) / me * .002; t += .002;
  }
  const n = FAHRT.upm(w, i, v); for (let q = 0; q < 1; q += 1 / o.hz) zeile(t + q + .1, n - q * 300, v, 0, 60);
  return 'Zeit (s);Drehzahl (U/min);Tempo (km/h);Fahrpedal (°);Last (mg/Hub);Ansaugluft (°C)\n' + L.join('\n');
};
