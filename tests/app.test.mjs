// Browser-Tests gegen die echte App. Die BIN ist künstlich (keine BMW-Daten im Repo).
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { existsSync, readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { createHash } from 'node:crypto';
import { chromium } from 'playwright-core';

const APP = new URL('../app/', import.meta.url);
const VERSION = readFileSync(new URL('version.js', APP), 'utf8').match(/APP_VERSION = '(v\d+)'/)[1];
const N = +VERSION.slice(1);
let srv, base, br, ein = false;   // ein: eingebaute XDF ausliefern

function bin() {
  const b = Buffer.alloc(0x80000);
  b.write('430069', 0x70042, 'latin1');
  const pair = (o, s, e) => (b.writeUInt32LE(s, o), b.writeUInt32LE(e, o + 4));
  pair(0x6fdbe, 0x10000, 0x20000); pair(0x6fdc6, 0x20000, 0x30000);   // Summe Programm
  pair(0x6fdce, 0x70000, 0x71000); pair(0x6fdd6, 0x71000, 0x72000);   // Summe Kalibrierung
  b[0x3c26] = 1; pair(0x3c28, 0x0, 0x3bff);                           // CRC Boot
  b[0x73fe2] = 1; pair(0x73fe4, 0x70000, 0x73fdf);                    // CRC Kalibrierung
  b[0x6fde2] = 1; pair(0x6fde4, 0x10000, 0x6fddf);                    // CRC Programm
  b.writeUInt32LE(0x6ed00, 0x6ed5a); b.writeUInt32LE(0x6ed00, 0x6ed42);
  return b;
}

before(async () => {
  srv = http.createServer((q, r) => {
    const f = new URL('.' + new URL(q.url, 'http://x').pathname, APP);
    if (!f.href.startsWith(APP.href) || !existsSync(f) || (/ms4x/.test(f.href) && !ein)) return r.writeHead(404).end();
    r.writeHead(200, { 'content-type': f.pathname.endsWith('.html') ? 'text/html' : f.pathname.endsWith('.js') ? 'text/javascript' : 'text/xml' }).end(readFileSync(f));
  });
  await new Promise(y => srv.listen(0, '127.0.0.1', y));
  base = `http://127.0.0.1:${srv.address().port}/index.html`;
  const exe = [process.env.CHROME_PATH, '/opt/pw-browsers/chromium', '/usr/bin/google-chrome', '/usr/bin/chromium'].find(p => p && existsSync(p));
  br = await chromium.launch({ executablePath: exe });
});
after(async () => { await br?.close(); srv?.close(); });

async function open(init, arg) {
  const ctx = await br.newContext({ viewport: { width: 412, height: 860 }, acceptDownloads: true });
  const p = await ctx.newPage(); p.errs = []; p.setDefaultTimeout(8000);
  p.on('pageerror', e => p.errs.push(e.message)); p.on('dialog', d => d.accept());
  if (init) await p.addInitScript(init, arg);
  await p.goto(base);
  await p.waitForFunction(() => /Patches/.test(document.getElementById('pn2').textContent));
  return p;
}
const tab = async (p, t) => { const m = /[kp]/.test(t); await p.click(`#nav [data-t=${m ? 'm' : t}]`); if (m) await p.click(`#mbs [data-m=${t}]`); };
const seg = (p, i) => p.click(`#gsb [data-b="${i}"]`);
const loadBin = async p => { await p.setInputFiles('#fb', { name: 'test.bin', mimeType: 'application/octet-stream', buffer: bin() }); await p.waitForFunction(() => W && !xlauf); };

test('Patchliste ist eingebaut, ohne dass eine Datei gewählt wird', async () => {
  const p = await open();
  assert.match(await p.textContent('#pn2'), /Eingebaut v2\.9\.2 für MS43 · 27 Patches/);
  assert.ok(!(await p.getAttribute('#o1', 'class'))?.includes('ok'), 'Kennfeld-XDF darf nicht als geladen gelten');
  assert.deepEqual(p.errs, []);
});

test('Jeder Patch-Schalter ändert die BIN; Speichern korrigiert Checksummen', async () => {
  const p = await open(); await loadBin(p);
  await tab(p, 'p'); await p.waitForSelector('#pl input[data-g]', { state: 'attached' });
  const ids = await p.$$eval('#pl input[data-g]:not(:disabled)', a => a.map(x => x.dataset.g));
  assert.ok(ids.length > 15, `nur ${ids.length} Schalter`);
  const set = (g, on) => p.evaluate(([g, on]) => { const c = document.querySelector(`#pl input[data-g="${g}"]`); c.checked = on; c.dispatchEvent(new Event('change', { bubbles: true })); return W.some((v, i) => v !== O[i]); }, [g, on]);
  for (const g of ids) assert.equal(await set(g, true), true, `Patch ${g} ändert nichts`);
  await p.evaluate(() => { W.set(O); ui(); });
  const g = await p.evaluate(() => { const L = [...document.querySelectorAll('#pl .pr2')]; return L.find(x => /Schnellere Logger/.test(x.textContent)).querySelector('input').dataset.g; });
  assert.equal(await set(g, true), true);
  await tab(p, 's');
  const [d] = await Promise.all([p.waitForEvent('download'), p.click('#ex')]);
  const out = readFileSync(await d.path());
  assert.equal(out.length, 0x80000);
  assert.ok(await p.evaluate(a => check(Uint8Array.from(a)).every(x => x.ok), [...out]));
  assert.deepEqual(p.errs, []);
});

test('Status: aktiver Patch ist nicht mehr Original', async () => {
  const p = await open(); await loadBin(p); await tab(p, 's');
  assert.match(await p.textContent('#sth'), /^Original/); assert.match(await p.textContent('#st'), /unverändert/);
  await tab(p, 'p'); await p.locator('#pl .pr2', { hasText: 'Schnellere Logger-Abfrage' }).locator('.sw').click(); await p.evaluate(() => ui()); await tab(p, 's');
  assert.equal(await p.textContent('#sth'), 'Alles in Ordnung'); assert.match(await p.textContent('#st'), /1 Patch geändert/);
  await tab(p, 'p'); await p.click('#un'); await p.evaluate(() => ui()); await tab(p, 's'); assert.match(await p.textContent('#sth'), /^Original/); assert.deepEqual(p.errs, []);
});

test('Überschneidende Patches zerstören sich nicht gegenseitig', async () => {
  const p = await open(); await loadBin(p);
  // Zustand einer Serien-BIN: Platz der alten Launch Control ist schon frei
  await p.evaluate(async () => { const PT0 = await (await fetch('patchlist.xdf')).text(), d = new DOMParser().parseFromString(PT0, 'text/xml'), xb = Number(d.querySelector('BASEOFFSET').getAttribute('offset')); for (const P of d.querySelectorAll('XDFPATCH')) { const low = /Remove Deprecated/.test(P.querySelector('title').textContent); for (const e of P.querySelectorAll('XDFPATCHENTRY')) (low ? e.getAttribute('patchdata') : e.getAttribute('basedata') || '').match(/../g)?.forEach((h, i) => O[xb + parseInt(e.getAttribute('address'), 16) + i] = parseInt(h, 16)); } W = Uint8Array.from(O); ui(); });
  await tab(p, 'p'); const box = n => p.locator('#pl .pr2').filter({ has: p.locator('b', { hasText: new RegExp('^' + n + '$') }) }), click = n => box(n).locator('.sw').click(), on = n => box(n).locator('input').isChecked();
  assert.match(await box('Alte Launch Control entfernen').textContent(), /schon so/);
  await click('Mehr Logger-Werte'); assert.ok(await on('Mehr Logger-Werte'));
  assert.match(await box('Alte Launch Control entfernen').textContent(), /schon so/); assert.ok(await box('Alte Launch Control entfernen').locator('input').isDisabled());
  assert.doesNotMatch(await p.textContent('#wn'), /Launch Control/);
  await click('Mehr Logger-Werte'); assert.ok(await p.evaluate(() => W.every((x, i) => x === O[i])));
  const a = 'Luftmassenmesser bis 2048 kg/h', b = 'Luftmassenmesser bis 4096 kg/h';
  await click(b); const nurB = await p.evaluate(() => b64(W)); await click(b);
  await click(a); await click(b); assert.ok(!await on(a) && await on(b)); assert.equal(await p.evaluate(() => b64(W)) === nurB, true);
  assert.deepEqual(p.errs, []);
});

test('Eigene Patchliste bleibt gespeichert, Zurück zur eingebauten geht', async () => {
  const p = await open();
  const own = readFileSync(new URL('patchlist.xdf', APP), 'utf8').replace('<fileversion>2.9.2', '<fileversion>9.9');
  await p.setInputFiles('#pf', { name: 'eigene.xdf', mimeType: 'text/xml', buffer: Buffer.from(own) });
  await p.waitForFunction(() => /eigene\.xdf v9\.9/.test(document.getElementById('pn2').textContent));
  await p.reload();
  await p.waitForFunction(() => /eigene\.xdf v9\.9/.test(document.getElementById('pn2').textContent));
  await p.evaluate(() => document.getElementById('pr0').click());
  await p.waitForFunction(() => /Eingebaut/.test(document.getElementById('pn2').textContent));
  assert.deepEqual(p.errs, []);
});

// kleine Kennfeld-XDF: 3×2 Bytes ab 0x71000, ein Feld entspricht einem Rohwert
const XDF = `<XDFFORMAT><XDFHEADER><BASEOFFSET offset="458752"/><DEFAULTS datasizeinbits="8"/></XDFHEADER><XDFTABLE uniqueid="0x1"><title>ip_iga_ron_98_pl_ivvt__n__maf</title><XDFAXIS id="x"><indexcount>3</indexcount></XDFAXIS><XDFAXIS id="y"><indexcount>2</indexcount></XDFAXIS><XDFAXIS id="z"><EMBEDDEDDATA mmedaddress="0x1000" mmedelementsizebits="8" mmedrowcount="2" mmedcolcount="3"/><MATH equation="X*0.375"/></XDFAXIS></XDFTABLE></XDFFORMAT>`;
const loadXdf = p => p.setInputFiles('#fx', { name: 'test.xdf', mimeType: 'text/xml', buffer: Buffer.from(XDF) });
const cells = p => p.evaluate(() => [...W.subarray(0x71000, 0x71006)]);

test('Ganzes Kennfeld ändern; Rückgängig und Wiederholen', async () => {
  const p = await open(); await loadBin(p); await loadXdf(p); await tab(p, 'k');
  await p.click('#fav button'); await p.click('#tb td[data-i="1"]'); await p.click('#pn [data-s=a]');
  await p.click('#pu'); await p.click('#pu');
  assert.deepEqual(await cells(p), [2, 2, 2, 2, 2, 2]);
  await p.click('#un'); assert.deepEqual(await cells(p), [1, 1, 1, 1, 1, 1]);
  await p.click('#un'); assert.deepEqual(await cells(p), [0, 0, 0, 0, 0, 0]);
  assert.ok(await p.isDisabled('#un'));
  await p.click('#re'); assert.deepEqual(await cells(p), [1, 1, 1, 1, 1, 1]);
  assert.deepEqual(p.errs, []);
});

test('Editor: Prozent, Festwert, Zeile, Bereich, Verlauf, Kopieren, Original', async () => {
  const p = await open(); await loadBin(p); await loadXdf(p); await tab(p, 'k'); await p.click('#fav button');
  const cell = i => p.click(`#tb td[data-i="${i}"]`), set = async v => { await p.fill('#am', String(v)); };
  await p.click('#tb td[data-r="0"]'); await p.click('#pn [data-o=f]'); await set('37,5'); await p.click('#fs');      // Zeile 1 auf 37,5 = Rohwert 100
  assert.deepEqual(await cells(p), [100, 100, 100, 0, 0, 0]);
  await p.click('#pn [data-o=p]'); await set(10); await p.click('#pu');
  assert.deepEqual(await cells(p), [110, 110, 110, 0, 0, 0]);
  await p.click('#tb td[data-c="1"]'); await p.click('#mi');                                                             // Spalte 2: −10 %, 0 bleibt 0
  assert.deepEqual(await cells(p), [110, 99, 110, 0, 0, 0]);
  await cell(2); await p.click('#pn [data-t=orig]'); assert.deepEqual(await cells(p), [110, 99, 0, 0, 0, 0]);
  await p.click('#tb td[data-r="0"]'); await p.click('#pn [data-t=lin]'); assert.deepEqual(await cells(p), [110, 55, 0, 0, 0, 0]);
  await p.click('#pn [data-t=copy]'); await cell(3); await p.click('#pn [data-t=paste]'); assert.deepEqual(await cells(p), [110, 55, 0, 110, 55, 0]);
  await cell(1); await p.click('#pn [data-s=b]'); await cell(5); assert.match(await p.textContent('#pn .lb span'), /4 Felder/);
  await p.click('#pn [data-o=w]'); await set('0.1'); await p.click('#pu');                                              // kleiner als ein halber Schritt
  assert.deepEqual(await cells(p), [110, 55, 0, 110, 55, 0]); assert.match(await p.textContent('#to'), /kleiner als ein Schritt/);
  await set('0.75'); await p.click('#pu'); assert.deepEqual(await cells(p), [110, 57, 2, 110, 57, 2]);
  await p.click('#vb [data-v=d]'); assert.match(await p.textContent('#tb td[data-i="2"]'), /\+0\.75/);
  await p.click('#gb2'); assert.ok(await p.isVisible('#gr'));
  assert.deepEqual(p.errs, []);
});

test('Vergleich: Original und zweite BIN, umschalten, zurücksetzen, übernehmen', async () => {
  const p = await open(); await loadBin(p); await loadXdf(p); await tab(p, 'k');
  assert.match(await p.textContent('#cph'), /Noch nichts/);
  await p.click('#fav button'); await p.click('#tb td[data-r="0"]'); await p.click('#pn [data-o=f]'); await p.fill('#am', '37,5'); await p.click('#fs');
  assert.match(await p.textContent('#cph'), /1 Eintrag mit 3 Werten geändert/); assert.match(await p.textContent('#cpl'), /3 von 6 Feldern · \+37\.5/);
  const cell0 = () => p.textContent('#tb td[data-i="0"]'), bg = i => p.$eval(`#tb td[data-i="${i}"]`, e => e.style.background);
  const now = [await cell0(), await bg(3)]; await p.click('#vo'); const org = [await cell0(), await bg(3)];
  assert.equal(now[0], '37.5'); assert.equal(org[0], '0'); assert.equal(now[1], org[1]);                                  // unverändertes Feld: gleiche Farbe
  await p.click('#pn [data-o=w]'); await p.fill('#am', '0.75'); await p.click('#pu'); assert.equal(await cell0(), '38.25');  // Ändern springt zurück auf Jetzt
  const d = p.waitForEvent('download'); await p.click('#cpx'); const csv = readFileSync(await (await d).path(), 'utf8'); assert.match(csv, /;0;38,25;38,25;/);
  // zweite BIN
  await p.click('#cps [data-b=c]'); const c = bin(); c[0x71000] = 40; c[0x71005] = 8;
  const put = b => p.setInputFiles('#fc', { name: 'zwei.bin', mimeType: 'application/octet-stream', buffer: b });
  const bad = bin(); bad.write('430056', 0x70042, 'latin1'); await put(bad); await p.waitForFunction(() => /anderen Software-Stand/.test(to.textContent)); assert.equal(await p.evaluate(() => CB.b), null);
  await put(c); await p.waitForFunction(() => CB.b); assert.match(await p.textContent('#cph'), /4 Werten unterschiedlich/);
  const orig = await p.evaluate(() => [...O.subarray(0x71000, 0x71006)]);
  await p.click('#cpl [data-r="0"]'); assert.deepEqual(await cells(p), [40, 0, 0, 0, 0, 8]); assert.deepEqual(await p.evaluate(() => [...O.subarray(0x71000, 0x71006)]), orig);
  assert.match(await p.textContent('#cph'), /gleich/);
  // bleibt nach Neustart erhalten, Zurücksetzen gegen Original
  await p.waitForFunction(() => DB.get('c').then(x => !!x)); await p.reload(); await p.waitForFunction(() => window.TAB && CB.b); await tab(p, 'k');
  assert.match(await p.textContent('#cph'), /1 Eintrag mit 2 Werten geändert/); await p.click('#cpl [data-r="0"]'); assert.deepEqual(await cells(p), [0, 0, 0, 0, 0, 0]);
  // nur Kalibrierung (64 KB) wird ebenfalls angenommen
  await p.click('#cps [data-b=c]'); await put(c.subarray(0x70000)); await p.waitForFunction(() => CB.raw.length === 65536); assert.match(await p.textContent('#cph'), /2 Werten unterschiedlich/);
  assert.deepEqual(p.errs, []);
});

// XDF mit den Kennfeldern der Abstimmungen; Achsen und Konstanten liegen in der künstlichen BIN
const tuneXdf = () => {
  const ed = (a, z, r, c, f) => `<EMBEDDEDDATA mmedtypeflags="0x02" mmedaddress="0x${a.toString(16)}" mmedelementsizebits="${z}" mmedrowcount="${r}" mmedcolcount="${c}"/>${f ? `<MATH equation="${f}"/>` : ''}`;
  const tb = (t, a, z, r, c, f, x = '', y = '') => `<XDFTABLE uniqueid="0x${a.toString(16)}"><title>${t}</title><XDFAXIS id="x"><indexcount>${c}</indexcount>${x}</XDFAXIS><XDFAXIS id="y"><indexcount>${r}</indexcount>${y}</XDFAXIS><XDFAXIS id="z">${ed(a, z, r, c, f)}</XDFAXIS></XDFTABLE>`;
  const co = (t, a, f) => `<XDFCONSTANT uniqueid="0x${a.toString(16)}"><title>${t}</title>${ed(a, 16, 1, 1, f)}</XDFCONSTANT>`;
  const X = '<units>mg/stk</units>' + ed(0x3000, 16, 1, 12, 'X'), Y = '<units>rpm</units>' + ed(0x3040, 16, 16, 1, 'X');
  return `<XDFFORMAT><XDFHEADER><BASEOFFSET offset="458752"/><DEFAULTS datasizeinbits="8"/></XDFHEADER>${tb('ip_iga_ron_98_pl_ivvt__n__maf', 0x3100, 8, 16, 12, 'X*0.375', X, Y)}${tb('ip_ti_fl__n', 0x3200, 8, 16, 1, 'X/256', '', Y)}${tb('ip_cam_sp_tco_2_in_pl__n__maf_iv', 0x3300, 8, 16, 12, 'X*0.375+60', X, Y)}${tb('ip_cam_sp_tco_2_ex_pl__n__maf_iv', 0x3400, 8, 16, 12, 'X*0.375-150', X, Y)}${co('c_cam_ini_in', 0x3500, 'X*0.375')}${co('c_cam_ini_ex', 0x3502, '0-X*0.375')}${co('c_cam_adj_rng_max_in', 0x3504, 'X*0.375')}${co('c_cam_adj_rng_max_ex', 0x3506, 'X*0.375')}${co('c_cam_op_in', 0x3508, 'X*0.375')}${co('c_cam_op_ex', 0x350a, 'X*0.375')}</XDFFORMAT>`;
};
const B30 = [50, 75, 100, 125, 175, 250, 325, 400, 450, 500, 550, 600], B25 = [75, 100, 125, 150, 175, 225, 250, 280, 320, 360, 400, 440];
const tuneBin = (iniIn, opIn = 240, L = B30) => {
  const b = bin(), w = (o, v) => b.writeUInt16LE(v, 0x70000 + o);
  L.forEach((v, i) => w(0x3000 + i * 2, v));
  [600, 1000, 1200, 1500, 1600, 2000, 2500, 3000, 3500, 3900, 4100, 4500, 4800, 5500, 6000, 6500].forEach((v, i) => w(0x3040 + i * 2, v));
  b.fill(50, 0x73100, 0x731c0); b.fill(100, 0x73300, 0x733c0); b.fill(140, 0x73400, 0x734c0);
  w(0x3500, iniIn / .375); w(0x3502, 280); w(0x3504, 107); w(0x3506, 67); w(0x3508, opIn / .375); w(0x350a, 228 / .375); return b;
};
const loadTune = async (p, ...a) => {
  await p.setInputFiles('#fb', { name: 't.bin', mimeType: 'application/octet-stream', buffer: tuneBin(...a) }); await p.waitForFunction(() => W);
  await p.setInputFiles('#fx', { name: 't.xdf', mimeType: 'text/xml', buffer: Buffer.from(tuneXdf()) }); await p.waitForFunction(() => maps.some(m => !m.pl)); await tab(p, 'p');
};
const sw = (p, n) => p.locator('#pl .pr2').filter({ has: p.locator('b', { hasText: n }) }), flip = (p, n) => sw(p, n).locator('.sw').click(), isOn = (p, n) => sw(p, n).locator('input').isChecked();

test('Abstimmungen sind Patches: einzeln schaltbar, VANOS bleibt im Verstellbereich', async () => {
  const p = await open(); await loadTune(p, 126);
  assert.equal(await p.locator('#tab-s button:visible, #vsc').count(), 0);
  await flip(p, 'VANOS-Optimierung'); assert.ok(await isOn(p, 'VANOS-Optimierung')); assert.ok(!await isOn(p, 'Mehr Zündung'));
  const v = await p.evaluate(() => ['in', 'ex'].map(k => { const m = maps.find(m => m.t.startsWith('ip_cam_sp_tco_2_' + k)), a = [...Array(192).keys()].map(i => P(W, m, i)); return [Math.min(...a), Math.max(...a), a[0], a[191], Math.max(...a.map((x, i) => Math.abs(x - VT[k][i])))]; }));
  assert.ok(v[0][0] >= 85.875 && v[0][1] <= 126 && v[0][4] <= .19, String(v[0])); assert.ok(v[1][0] >= -105 && v[1][1] <= -79.875 && v[1][4] <= 1.11, String(v[1]));
  assert.deepEqual([v[0][2], v[0][3], v[1][2]], [126, 126, -105]);
  await flip(p, 'Mehr Zündung');
  const z = await p.evaluate(() => { const m = maps.find(m => m.t.startsWith('ip_iga')); return [...Array(192).keys()].filter(i => W[off(m, i)] !== O[off(m, i)]).map(i => [lab(m.Y, Math.floor(i / 12)), ldv(m, i), W[off(m, i)] - O[off(m, i)]]); });
  assert.equal(z.length, 30); assert.ok(z.every(([n, l, d]) => n >= 2500 && n <= 4500 && l >= 400 && d === 4));
  await flip(p, 'VANOS-Optimierung'); assert.ok(await isOn(p, 'Mehr Zündung')); assert.ok(!await isOn(p, 'VANOS-Optimierung'));
  await flip(p, 'Mehr Zündung'); await flip(p, 'Vollgas etwas fetter'); await flip(p, 'Vollgas etwas fetter');
  assert.ok(await p.evaluate(() => W.every((x, i) => x === O[i]))); assert.deepEqual(p.errs, []);
});

test('M54B30: veröffentlichte VANOS-Tabelle bleibt unverändert (alle 384 Felder)', async () => {
  // Rohwerte 0,375° aus dem MS4X-Wiki, Auslass bei −105° begrenzt. Dieser Prüfwert darf sich nur ändern, wenn die Vorlage sich ändert.
  const p = await open(); await loadTune(p, 126); await flip(p, 'VANOS-Optimierung');
  const r = await p.evaluate(() => { const v = ['in', 'ex'].flatMap(k => { const m = maps.find(m => m.t.startsWith('ip_cam_sp_tco_2_' + k)); return [...Array(192).keys()].map(i => Math.round(P(W, m, i) / .375)); }); return { n: v.length, h: v.reduce((h, x) => (h * 31 + x + 1000) >>> 0, 0), a: v[8 * 12 + 6] * .375, b: v[12 * 12 + 4] * .375 }; });
  assert.deepEqual(r, { n: 384, h: 3353618323, a: 99.375, b: 109.5 }); assert.deepEqual(p.errs, []);
});

test('M54B25: gleiche VANOS-Änderung auf die Serienwerte des Motors, Lastschwelle und Leistung passen', async () => {
  const p = await open(); await loadTune(p, 120, 228, B25);
  assert.ok(await sw(p, 'VANOS-Optimierung').locator('input').isDisabled()); assert.match(await sw(p, 'VANOS-Optimierung').textContent(), /schon geändert/);   // künstliche BIN ≠ Serie
  await p.evaluate(() => { ENG[1].h = TUNE[2].M.map(x => mapH(tmap(x))); O = Uint8Array.from(O); ui(); });
  await flip(p, 'VANOS-Optimierung'); assert.match(await p.textContent('#pl h3'), /M54B25/); assert.match(await sw(p, 'VANOS-Optimierung').textContent(), /nicht erprobt/);
  const r = await p.evaluate(() => { const m = maps.find(m => m.t.startsWith('ip_cam_sp_tco_2_in')), a = [...Array(192).keys()].map(i => P(W, m, i)), l = 175 * 2979 / 2494, d = i => VD.in[i] * .375;
    return { lo: Math.min(...a), hi: Math.max(...a), base: P(O, m, 0), LT, at: a[3 * 12 + 4], soll: P(O, m, 0) + d(3 * 12 + 4) + (d(3 * 12 + 5) - d(3 * 12 + 4)) * (l - 175) / 75 }; });
  assert.ok(r.lo >= 79.875 && r.hi <= 120, JSON.stringify(r)); assert.equal(r.LT, 335); assert.ok(Math.abs(r.at - r.soll) < .2 && r.at > r.base + 5, JSON.stringify(r));
  await tab(p, 'f'); const ps = await p.evaluate(() => document.getElementById('ps').textContent); assert.match(ps, /24[0-9] Nm/); assert.match(ps, /14[0-3] kW/); await tab(p, 'p');
  await flip(p, 'VANOS-Optimierung'); assert.ok(await p.evaluate(() => W.every((x, i) => x === O[i]))); assert.deepEqual(p.errs, []);
});

test('VANOS-Winkel außerhalb des Verstellbereichs werden gemeldet', async () => {
  const p = await open(); await loadTune(p, 126);
  await p.evaluate(() => { const m = maps.find(m => m.t.startsWith('ip_cam_sp_tco_2_in')); setRaw(m, 0, inv(m, 130)); save(); ui(); });
  assert.match(await p.textContent('#wn'), /1 Winkel liegt außerhalb/); assert.deepEqual(p.errs, []);
});

test('VANOS-Optimierung ist bei fremder Nockenwelle gesperrt', async () => {
  const p = await open(); await loadTune(p, 126, 260);
  assert.ok(await sw(p, 'VANOS-Optimierung').locator('input').isDisabled()); assert.match(await sw(p, 'VANOS-Optimierung').textContent(), /andere Nockenwellen/);
  assert.ok(!await sw(p, 'Mehr Zündung').locator('input').isDisabled()); assert.deepEqual(p.errs, []);
});

test('Prozent erhöht auch negative Werte; XDF-Formeln mit X000 und e-Schreibweise', async () => {
  const p = await open(); await loadBin(p);
  const r = await p.evaluate(() => { cur = { t: 'x', d: '', a: 0x71000, b: 1, r: 1, c: 2, f: x => x, sg: true, le: true, X: { o: null, u: '' }, Y: { o: null, u: '' } }; W[0x71000] = 256 - 20; W[0x71001] = 20; sel = 0; ED.sc = 'a'; ED.op = 'p'; ED.am.p = '10'; ED.ok = cur; edStep(1); return [P(W, cur, 0), P(W, cur, 1), fx('0.1*X000')(50), fx('0.5*X+1e-007')(4).toFixed(3), fx('x')(3), fx('alert(1)')(9)]; });
  assert.deepEqual(r, [-18, 22, 5, '2.000', 3, 9]);
});

test('Dateien und Änderungen überstehen einen Neustart', async () => {
  const p = await open(); await loadBin(p); await loadXdf(p); await tab(p, 'k');
  await p.click('#fav button'); await p.click('#tb td[data-i="0"]'); await p.click('#pu');
  await p.waitForFunction(async () => (await DB.get('x')) && (await DB.get('o')));
  await p.reload(); await p.waitForFunction(() => O && document.querySelector('#fav button'));
  assert.deepEqual(await cells(p), [1, 0, 0, 0, 0, 0]);
  assert.equal(await p.evaluate(() => P(W, maps.find(m => !m.pl), 0)), 0.375);
  assert.deepEqual(p.errs, []);
});

test('Änderung bleibt erhalten, auch wenn die App vor dem Ende des Speicherns schließt', async () => {
  const p = await open(); await loadBin(p); await loadXdf(p); await tab(p, 'k');
  await p.waitForFunction(async () => (await DB.get('x')) && (await DB.get('id')));
  await p.click('#fav button'); await p.click('#tb td[data-i="0"]');
  await p.evaluate(() => { DB.set = () => new Promise(() => {}); });   // Schreiben wird nie fertig
  await p.click('#pu'); await p.reload(); await p.waitForFunction(() => O);
  assert.deepEqual(await cells(p), [1, 0, 0, 0, 0, 0]);
  await p.waitForFunction(() => !localStorage.ms43v2_j);
  // Zwischenspeicher einer anderen BIN wird verworfen
  await p.evaluate(() => { localStorage.ms43v2_j = JSON.stringify({ b: 'fremd', i: [0x71001], v: [9] }); });
  await p.reload(); await p.waitForFunction(() => O);
  assert.deepEqual(await cells(p), [1, 0, 0, 0, 0, 0]);
  assert.deepEqual(p.errs, []);
});

test('Gespeicherter Stand aus v2 (localStorage) wird übernommen', async () => {
  const w = bin(); w[0x71002] = 7;
  const p = await open(([o, w, x]) => { if (!sessionStorage.m) { sessionStorage.m = 1; Object.assign(localStorage, { ms43v2_o: o, ms43v2_w: w, ms43v2_x: x, ms43v2_n: 'meine.bin' }); } }, [bin().toString('base64'), w.toString('base64'), XDF]);
  await p.waitForFunction(() => O);
  assert.deepEqual(await cells(p), [0, 0, 7, 0, 0, 0]);
  assert.equal(await p.textContent('#nb'), 'meine.bin');
  assert.equal(await p.evaluate(() => Object.keys(localStorage).filter(k => /^ms43v2_[owxn]$/.test(k)).length), 0);
  await p.reload(); await p.waitForFunction(() => O); assert.equal((await cells(p))[2], 7);
  assert.deepEqual(p.errs, []);
});

test('Patchliste als Kennfeld-XDF wird abgelehnt, vorhandene bleibt', async () => {
  const p = await open(); await loadXdf(p); await p.waitForFunction(() => /test\.xdf/.test(nx.textContent));
  await p.setInputFiles('#fx', { name: 'pl.xdf', mimeType: 'text/xml', buffer: readFileSync(new URL('patchlist.xdf', APP)) });
  await p.waitForFunction(() => /Das ist eine Patchliste/.test(st.textContent || document.getElementById('st').textContent));
  assert.equal(await p.textContent('#nx'), 'test.xdf');
});

test('Bereiche: immer genau einer sichtbar, Zurück führt zum Start', async () => {
  const p = await open(); await loadBin(p);
  for (const t of ['k', 'p', 'g', 'f', 'd', 's']) { await tab(p, t); assert.deepEqual(await p.$$eval('.tp:not([hidden])', a => a.map(x => x.id)), ['tab-' + t]); assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth)); }
  await tab(p, 'p'); assert.equal(await p.evaluate(() => appBack()), true); assert.equal(await p.evaluate(() => TAB), 's'); assert.equal(await p.evaluate(() => appBack()), false);
  assert.deepEqual(p.errs, []);
  for (const t of ['s', 'k', 'p', 'g', 'f', 'd']) { await tab(p, t); assert.equal(await p.locator('main > *:visible:not(#mb)').count(), 1, 'außerhalb der Bereiche liegt etwas in ' + t); }
});

test('CRC16/ARC: bekannter Prüfwert', async () => {
  const p = await open();
  assert.equal(await p.evaluate(() => { let v = 0; for (const c of '123456789') v = (v >>> 8) ^ CT[(v ^ c.charCodeAt(0)) & 255]; return v; }), 0xbb3d);
});

// ---- Updater
const native = () => { window.calls = []; window.MS43UP = { install: (u, v) => calls.push([u, v]) }; };
async function withRelease(tag, status = 200, assets) {
  const ctx = await br.newContext(); const p = await ctx.newPage(); p.setDefaultTimeout(8000);
  await ctx.route('https://api.github.com/**', r => r.fulfill({ status, headers: { 'access-control-allow-origin': '*' }, json: { tag_name: tag, body: 'Neu: <b>x</b>', assets: assets ?? [{ name: `ms43-tuner-${tag}.apk`, size: 1700000, browser_download_url: `https://github.com/phil07/MS43-Tuner/releases/download/${tag}/ms43-tuner-${tag}.apk` }] } }));
  await p.addInitScript(native); await p.goto(base); return p;
}
test('Update: neuere Release wird beim Start angeboten und an Android übergeben', async () => {
  const p = await withRelease(`v${N + 1}`);
  await p.click('#upg');
  assert.deepEqual(await p.evaluate(() => calls), [[`https://github.com/phil07/MS43-Tuner/releases/download/v${N + 1}/ms43-tuner-v${N + 1}.apk`, N + 1]]);
  await p.evaluate(() => UPD.ev({ s: 'progress', n: 50, t: 100 })); assert.match(await p.textContent('#upb'), /50 %/);
  await p.evaluate(() => UPD.ev({ s: 'perm' })); await p.click('#upg'); assert.equal(await p.evaluate(() => calls.length), 2);
  await p.evaluate(() => UPD.ev({ s: 'ready' })); assert.match(await p.textContent('#upb'), /Update geladen/);
});
test('Update: gleiche Version, fehlende Release und fehlende APK werden verständlich gemeldet', async () => {
  for (const [tag, st, as, re] of [[VERSION, 200, undefined, /Alles aktuell/], ['x', 404, undefined, /noch keine/], [`v${N + 1}`, 200, [], /fehlt die APK/]]) {
    const p = await withRelease(tag, st, as);
    await p.evaluate(() => document.getElementById('upc').click());
    await p.waitForFunction(s => new RegExp(s).test(document.getElementById('upb')?.textContent), re.source);
  }
});

// ---- Diagnose mit simuliertem ELM327
const elm = () => { let on = false; const R = { ATI: 'ELM327 v1.5', ATRV: '12.4V', '0100': 'SEARCHING...\r4100BE3EB811', ATDPN: 'A3', '0120': 'NO DATA', '0101': '4101820765A1', '03': '43017103000000', '07': '47017400000000', '020200': '4202000171', '04': '44', ...window.ELM };
  window.sent = []; window.MS43OBD = { perm: () => true, btOn: () => true, isOpen: () => on, paired: () => '[{"n":"OBDII","a":"AA","t":1}]', scan() {}, askPerm() {}, close() { on = false; },
    connect() { setTimeout(() => { on = true; OBD.ev('state', { s: 'open' }); }, 5); }, cmd(id, c) { sent.push(c); setTimeout(() => OBD.ev('res', { id, t: (R[c] ?? (/^AT/.test(c) ? 'OK' : 'NO DATA')) + '\r\r' }), 2); } }; };
test('Diagnose: ohne Antwort vom Auto nie „keine Fehler“, unvollständige Antwort wird gemeldet', async () => {
  const p = await open(elm); await tab(p, 'd'); await p.click('#op button[data-a="AA"]'); await p.click('#oc'); await p.click('#oro');
  await p.waitForFunction(() => /P0171/.test(ofl.textContent));
  const neu = async o => { await p.evaluate(o => { window.ELM = o; const c = MS43OBD.cmd; MS43OBD.cmd = (id, k) => k in o ? setTimeout(() => OBD.ev('res', { id, t: o[k] + '\r' }), 2) : c(id, k); }, o); await p.click('#oro'); await p.waitForFunction(() => !/Bitte warten/.test(ofl.textContent)); return p.textContent('#ofl'); };
  assert.match(await neu({ '03': 'NO DATA' }), /2 Fehler gemeldet, aber nicht übertragen/);
  const t = await neu({ '0101': 'NO DATA', '0100': 'UNABLE TO CONNECT', '03': 'NO DATA', '07': 'NO DATA' }); assert.match(t, /keine Antwort vom Auto/); assert.doesNotMatch(t, /Keine gespeicherten/);
  assert.deepEqual(p.errs, []);
});

test('Live-Daten: Stopp speichert die Aufnahme, ausbleibende Werte bleiben nicht stehen', async () => {
  const p = await open(elm); await p.evaluate(() => { window.ELM = {}; const c = MS43OBD.cmd; window.aus = false; MS43OBD.cmd = (id, k) => k === '010C' && !aus ? setTimeout(() => OBD.ev('res', { id, t: '410C1F40\r' }), 2) : c(id, k); });
  await tab(p, 'd'); await p.click('#op button[data-a="AA"]'); await p.click('#oc'); await p.click('#olv'); await p.waitForFunction(() => /2000/.test(olt.textContent));
  await p.click('#olr'); await p.waitForFunction(() => /[3-9] Zeilen/.test(olt.textContent));
  const [d] = await Promise.all([p.waitForEvent('download'), p.click('#olv')]); const L = readFileSync(await d.path(), 'utf8').split('\n'); assert.ok(L.length > 3); assert.match(L[1], /^0[.,]000;2000;/);
  await p.click('#olv'); await p.waitForFunction(() => /2000/.test(olt.textContent)); await p.evaluate(() => { aus = true; });
  await p.waitForFunction(() => !/2000/.test(olt.textContent) && /Keine Daten vom Auto/.test(ost.textContent)); assert.deepEqual(p.errs, []);
});

// Nachgebildete DME auf DS2-Ebene: Speicher, Baudrate, Patch, Motorlauf
const dme = () => {
  let on = false; const E = window.E = { baud: 9600, patch: true, laeuft: false, taub: false, lline: true, F: [[0, [0x62, 0, 5]], [82, [0xA4, 0, 1]], [2, [0x28, 0, 9]]], log: [], b: null };
  const hex = a => a.map(x => (x & 255).toString(16).padStart(2, '0')).join('').toUpperCase(), rahmen = (st, d = []) => { const f = [0x12, d.length + 4, st, ...d]; return hex([...f, f.reduce((a, b) => a ^ b)]); };
  const mem = a => { const fp = DS2.FP; if (E.k42) return a >= 0x48000 && a < 0x50000 ? E.k42[a - 0x48000] : 0; if (E.kal && a >= 0x70000 && a < 0x80000) return E.sperre ? 0xFF : E.kal[a - 0x70000]; if (a >= 0xED08E && a < 0xED08E + 22 * 162) { const o = a - 0xED08E; return o % 22 ? 0x33 : parseInt(fp[o / 22].slice(0, 2), 16) ^ (E.fremd ? 1 : 0); } if (a === 0x401BB) return E.F.length; if (a >= 0x41974 && a < 0x41974 + 162) return E.F[a - 0x41974]?.[0] ?? 0; const r = a - 0x411DA; if (r >= 0 && r < 12 * 162) return E.F.find(f => f[0] === Math.floor(r / 12))?.[1][r % 12] ?? 0; return 0xEE; };
  window.packet = o => { const b = Array(82).fill(0), w = (i, v) => { b[i] = v >> 8; b[i + 1] = v & 255; }; w(6, o.n); w(0x15, Math.round(o.l / .021194781)); for (let i = 0; i < 6; i++) b[0x1A + i] = Math.round((72 - o.ig[i]) / .375); b[0x30] = 160; b[0x31] = 120; b[0x3C] = 135; b[0x10] = 185; return b; };
  { const m = E.m = Array(41).fill(0); m[10] = 185; m[11] = 170; m[31] = 0x5C; m[23] = m[25] = 0x80; m[38] = 0x2F; m[39] = 0x70; m[40] = 135; m[20] = 160; m[21] = 120; E.zw = [128, 128, 136, 128, 128, 128]; E.g91 = [1, 128, 50, 128, 0, 128, 60, 129, 0, 1, 1]; E.g92 = [0, 100, ...Array(25).fill(1)]; E.lu = [20, 30, 25, 18, 22, 28]; E.au = [0, 0, 0, 0, 0, 0]; }
  E.b = packet({ n: 3000, l: 500, ig: [24, 24, 21, 24, 24, 24] });
  window.MS43OBD = { perm: () => true, btOn: () => true, isOpen: () => on, usbName: () => E.kabel ?? 'K+DCAN-Kabel (FTDI)', paired: () => '[{"n":"Deep OBD BMW","a":"BB","t":1}]', scan() {}, askPerm() {}, cmd() {}, close() { on = false; },
    useLline(x) { E.log.push('LLINE'); E.lAn = x; }, connect(t, a) { E.typ = t; E.adr = a; setTimeout(() => { on = true; OBD.ev('state', { s: 'open' }); }, 5); },
    // Getriebe: RAM, Fehlerspeicher (19 Bytes je Fehler), Status; Löschbefehl setzt alles außer den Kennungen auf 0
    ds2a(id, ad, p, baud) { const G = E.gt; E.glog = E.glog || []; E.glog.push(p + '@' + baud); let t = null, e; const f = (st, d = []) => { const x = [ad, d.length + 4, st, ...d]; return hex([...x, x.reduce((a, b) => a ^ b)]); };
      if (ad !== 0x32 && E.mod?.[ad] && baud === 9600) t = p === '00' ? f(0xA0, [1, 2, 3]) : p === '04' ? E.mod[ad] === 'nein' ? f(0xB0) : f(0xA0, E.mod[ad]) : f(0xFF);
      else if (!G || ad !== 0x32 || baud !== 9600 || G.taub) e = 'Zeitüberschreitung';
      else if (p === '00') t = f(0xA0, [0x01, 0x42, 0x36]);
      else if (p === '04') t = f(0xA0, G.F);
      else if (p === '0B03') t = f(0xA0, G.S);
      else if (p === '05') { if (G.nein) t = f(0xB0); else { if (!G.bleibt) G.F = [0]; if (G.stumm) G.taub = true; t = f(0xA0); } }
      else if (G.kal && /^060[06]/.test(p) && p.length === 12) { const a = parseInt(p.substr(4, 6), 16) - G.kb, n = parseInt(p.substr(10, 2), 16); if (p[3] !== (G.art || '0')) t = f(0xB0); else t = f(0xA0, Array.from({ length: n }, (_, i) => G.kal[a + i] ?? 0)); }
      else if (p.startsWith('0604FF')) { const a = parseInt(p.substr(6, 4), 16), n = parseInt(p.substr(10, 2), 16); t = f(0xA0, Array.from({ length: n }, (_, i) => G.M[a + i] ?? 0)); }
      else if (p === '43') { if (G.nein) t = f(0xB0); else { G.M = { ...G.K }; if (G.stumm) G.taub = true; if (G.stumm || G.ackWeg) e = 'Zeitüberschreitung'; else t = f(0xA0); } }
      else t = f(0xFF);
      setTimeout(() => OBD.ev('res', { id, t: t || '', e }), 2); },
    ds2(id, p, baud) { E.log.push(p + '@' + baud); let t = null, e; const nach = () => {};
      if (!E.taub && baud === E.baud && (E.typ !== 'dobd' || E.lline || E.lAn)) {
        if (p === '00') t = rahmen(0xA0, [...'1437806110130'].map(c => c.charCodeAt(0)));
        else if (p === '9101E84800') { if (E.laeuft) t = rahmen(0xB0); else { t = rahmen(0xA0); E.baud = 125000; } }
        else if (p === '9100258000') { t = rahmen(0xA0); E.baud = 9600; }
        else if (p === '0BB0') t = E.patch ? rahmen(0xA0, E.b) : rahmen(0xA0, Array(17).fill(1));
        else if (p === '0B03') t = rahmen(0xA0, E.m);
        else if (p === '060000E53D06') t = E.k42ig ? rahmen(0xA0, E.k42ig) : rahmen(0xB0);
        else if (p === '060000FBAB06') t = E.zw ? rahmen(0xA0, E.zw) : rahmen(0xB0);
        else if (p === '0B91') t = rahmen(0xA0, E.g91); else if (p === '0B90') t = rahmen(0xA0, [160, 160, 0, 0, 0, 160, 120, 100, 0, 0, 0, 120]); else if (p === '0B92') t = rahmen(0xA0, E.g92); else if (p === '0B93') t = rahmen(0xA0, [0x80, 0]);
        else if (E.k42 && p.startsWith('04')) { const i = parseInt(p.slice(2), 16), L = E.F42; t = rahmen(0xA0, i > L.length ? [L.length, 0] : [L.length, ...L.slice(i - 1, i + 11).flat()]); }
        else if (p === '05') { t = rahmen(0xA0); if (!E.bleibt) { E.F = []; E.F42 = []; } }
        else if (p.startsWith('43')) { t = rahmen(0xA0); if (p === '430400' && E.k42) E.g91 = [128, 0, 128, 0, 128, 0, 128, 0, 1, 1]; else if (p === '430400') E.g91 = [1, 128, 0, 128, 0, 128, 0, 128, 0, 1, 1]; if (p === '430200') E.g92 = Array(27).fill(0); }
        else if (p.startsWith('22')) { const k = p.substr(2, 2); if ((E.kennt || []).includes(k)) t = rahmen(0xB0); else { t = rahmen(0xA0, [E.st || 0]); if (!E.st) (E.an = E.an || {})[k] = p.slice(4); E.poll = 0; } }
        else if (p.startsWith('23')) { const k = p.substr(2, 2); if (E.klebt) e = 'Zeitüberschreitung'; else { if (E.an) delete E.an[k]; t = rahmen(0xA0); } }
        else if (p === '2BA0' || p === '2BA1') t = rahmen(0xA0, E.vt ? [E.vt, 0, 0] : ++E.poll < 3 ? [0, 0, 0] : [6, p === '2BA0' ? 25 : 31, 22]);
        else if (p === '2B05') t = rahmen(0xA0, [0, ...E.lu.flatMap(x => [x >> 8 & 255, x & 255]), ...E.au.flatMap(x => [x >> 8, x & 255])]);
        else if (p.startsWith('0600')) { const a = parseInt(p.substr(4, 6), 16), n = parseInt(p.substr(10, 2), 16); E.lese = (E.lese || 0) + 1; if (n > 123) t = rahmen(0xB0); else if (E.stoer && E.lese % E.stoer === 0) e = 'Zeitüberschreitung'; else t = rahmen(0xA0, Array.from({ length: n }, (_, i) => mem(a + i))); }
        else t = rahmen(0xFF);
      } else e = 'Zeitüberschreitung';
      setTimeout(() => OBD.ev('res', { id, t: t || '', e }), 3); } };
};
const bmw = async (p, art) => { await tab(p, 'd'); await p.click(`#og [data-g=${art}]`); if (art === 'dobd') await p.click('#op button[data-a="BB"]'); await p.click('#oc'); await p.waitForFunction(() => omain.style.display === ''); };

test('BMW-Diagnose (Kabel): Fehlerspeicher mit Art, Zustand, Häufigkeit und Bericht', async () => {
  const p = await open(dme); await bmw(p, 'usb'); assert.match(await p.textContent('#oin'), /1437806/);
  await p.click('#oro'); await p.waitForSelector('#orp'); const t = await p.textContent('#ofl');
  assert.match(t, /3 Fehler im Speicher/); assert.match(t, /P0102liegt gerade an.*Signal zu niedrig.*BMW-Code 8 \(0x08\) · Wert zu niedrig · Häufigkeit 5/);
  assert.match(t, /BMW 137sporadisch, gerade nicht da.*Zeitüberschreitung.*kein Signal · Häufigkeit 1/); assert.match(t, /P0341gespeichert, gerade nicht da/);
  const [d] = await Promise.all([p.waitForEvent('download'), p.click('#orp')]); assert.match(readFileSync(await d.path(), 'utf8'), /P0102 \/ BMW 8 \(0x08\).*\n   Art: Wert zu niedrig · liegt gerade an · Häufigkeit 5/);
  await p.evaluate(() => { E.F = []; }); await p.click('#oro'); await p.waitForFunction(() => /ist leer/.test(ofl.textContent));
  await p.evaluate(() => { E.fremd = true; }); await p.click('#oro'); await p.waitForFunction(() => /anders aufgebaut/.test(ofl.textContent));
  await p.evaluate(() => { E.taub = true; }); await p.click('#oro'); await p.waitForFunction(() => /Zeitüberschreitung/.test(ofl.textContent)); assert.doesNotMatch(await p.textContent('#ofl'), /leer/);
  assert.ok(await p.evaluate(() => E.log.every(x => /^(00|06|91|0BB0)/.test(x)))); assert.deepEqual(p.errs, []);
});

test('BMW-Diagnose: schnelles Loggen, Klopfrücknahme je Zylinder, direkt ins Klopf-Log', async () => {
  const p = await open(dme); await loadTune(p, 126); await bmw(p, 'usb'); await p.click('#olv'); await p.waitForFunction(() => /3000/.test(olt.textContent));
  assert.equal(await p.evaluate(() => E.baud), 125000); const t = await p.textContent('#olt');
  assert.match(t, /Klopfen Zyl\. 33\.0/); assert.match(t, /Klopfen Zyl\. 10\.0/); assert.match(t, /Last500/); assert.match(t, /VANOS Einlass120\.0/); assert.match(t, /VANOS Auslass-105\.0/); assert.match(t, /Batterie13\.8/);
  await p.click('#olr'); await p.waitForFunction(() => /Aufnahme[1-9]\d/.test(olt.textContent)); const [d] = await Promise.all([p.waitForEvent('download'), p.click('#olv')]);
  await p.waitForFunction(() => E.baud === 9600); const c = readFileSync(await d.path(), 'utf8').split('\n'); assert.match(c[0], /Drehzahl \(U\/min\);Last \(mg\/Hub\)/);
  await p.click('#okl'); await p.waitForFunction(() => /Deutliches Klopfen/.test(document.getElementById('lv').textContent)); assert.match(await p.textContent('#ls'), /Max\. Rücknahme3°/); assert.deepEqual(p.errs, []);
});

test('BMW-Diagnose: laufender Motor, fehlender Patch, hängengebliebene Baudrate, Bluetooth-Stecker', async () => {
  const p = await open(dme); await p.evaluate(() => { E.baud = 125000; }); await bmw(p, 'usb'); assert.equal(await p.evaluate(() => E.baud), 9600);
  await p.evaluate(() => { E.laeuft = true; }); await p.click('#olv'); await p.waitForFunction(() => /3000/.test(olt.textContent)); assert.match(await p.textContent('#ofl'), /stehendem Motor/); await p.click('#olv');
  await p.evaluate(() => { E.laeuft = false; E.patch = false; }); await p.click('#olv'); await p.waitForFunction(() => /Luftdruck/.test(olt.textContent)); await p.click('#olv'); await p.waitForFunction(() => E.baud === 9600);
  await p.evaluate(() => { E.patch = true; E.lline = false; E.log = []; }); await p.click('#og [data-g=dobd]'); await p.waitForFunction(() => /Nicht verbunden/.test(ost.textContent)); await bmw(p, 'dobd');
  assert.equal(await p.evaluate(() => E.adr), 'BB'); assert.ok(await p.evaluate(() => E.log.includes('LLINE'))); await p.click('#oro'); await p.waitForSelector('#orp');
  await p.click('#olv'); await p.waitForFunction(() => /3000/.test(olt.textContent)); assert.ok(await p.evaluate(() => !E.log.some(x => /@125000|^9101/.test(x)))); await p.click('#olv');
  await p.click('#og [data-g=elm]'); assert.ok(await p.isVisible('#ot')); assert.deepEqual(p.errs, []);
});

test('Fehlercodes: jeder Code der MS43-Tabelle hat Text und Buchstaben P, auch mit internen Marken', async () => {
  const L = '0010 0011 0012 0013 0014 0015 0030 0031 0032 0036 0037 0038 0050 0051 0052 0056 0057 0058 0070 0101 0102 0103 0111 0112 0113 0116 0117 0118 0121 0122 0123 0125 0128 0131 0132 0133 0134 0135 0136 0137 0138 0139 0140 0141 0151 0152 0153 0154 0155 0156 0157 0158 0159 0160 0161 0171 0172 0174 0175 0197 0198 0201 0202 0203 0204 0205 0206 0221 0222 0223 0231 0232 0261 0262 0264 0265 0267 0268 0270 0271 0273 0274 0276 0277 0300 0301 0302 0303 0304 0305 0306 0313 0327 0335 0336 0339 0340 0341 0344 0350 0351 0352 0353 0354 0355 0356 0365 0366 0369 0411 0413 0414 0420 0421 0430 0431 0441 0442 0443 0444 0445 0455 0456 0460 0461 0477 0478 0480 0491 0492 0500 0505 0532 0533 0571 0598 0599 0600 0604 1087 1088 1089 1090 1091 1092 1093 1094 1095 1096 1097 1098 1114 1119 111E 111F 1171 1172 1173 1178 1301 1302 1303 1304 1305 1306 1314 1327 1413 1414 1419 1444 1447 1448 1449 1500 1501 1502 1503 1504 1506 1507 1508 1512 1513 1515 1565 1567 1602 1603 1604 1605 1610 1611 1612 1613 1624 1625 1632 1633 1634 1635 1636 1637 1638 1639 1653 1654 1660 1661 1662 1666 1670 1675 1694 1695 2058 2088 2089 2090 2091 2096 2097 2098 2099 2120 2121 2122 2123 2127 2128 2177 2178 2179 2180 2183 2184 2185 2228 2229 2270 2271 2272 2273 2401 2402 2419 2420 2440 3199'.split(' ');
  const p = await open(); const bad = await p.evaluate(L => L.filter(c => { const n = parseInt(c, 16); return [0, 1, 2, 3].some(m => { const k = MS43DTC.code(n | m << 14), i = MS43DTC.info(k); return k !== 'P' + c || !i.ms43 || /Keine Beschreibung/.test(i.t); }); }), L);
  assert.equal(L.length, 249); assert.deepEqual(bad, []);
});

test('Live-Daten: schnelle Größen öfter als träge, Dongle ohne Kurzabfrage geht auch', async () => {
  for (const kurz of [true, false]) {
    const p = await open(elm); await p.evaluate(k => { window.ELM = {}; window.Z = {}; const c = MS43OBD.cmd; MS43OBD.cmd = (id, q) => { const m = /^01(0C|10|04|0E|11|05|0F|06|07|03|0D|14|15)(1?)$/.exec(q); if (!m || (m[2] && !k)) return c(id, m ? 'ATX' : q) ; Z[m[1]] = (Z[m[1]] || 0) + 1; setTimeout(() => OBD.ev('res', { id, t: '41' + m[1] + '0200\r' }), 2); }; }, kurz);
    await tab(p, 'd'); await p.click('#op button[data-a="AA"]'); await p.click('#oc'); await p.click('#olv'); await p.waitForFunction(() => (Z['0C'] || 0) > 14);
    const z = await p.evaluate(() => Z), sent = await p.evaluate(() => olt.textContent); assert.ok(z['0C'] > 3 * z['05'], JSON.stringify(z)); assert.match(sent, /Lambdaregelungaktiv/); assert.match(sent, /pro s/); assert.deepEqual(p.errs, []);
  }
});

test('64-KB-Definition trifft in jeder Kombination dieselben Bytes', async () => {
  const x64 = XDF.replace('<BASEOFFSET offset="458752"/>', '<BASEOFFSET offset="0"/><REGION type="0xFFFFFFFF" startaddress="0x0" size="0x10000"/>');
  for (const [x, b, o] of [[x64, bin(), 0x71000], [x64, bin().subarray(0x70000), 0x1000], [XDF, bin().subarray(0x70000), 0x1000]]) {
    const p = await open(); await p.setInputFiles('#fb', { name: 'b.bin', mimeType: 'application/octet-stream', buffer: b }); await p.waitForFunction(() => W);
    await p.setInputFiles('#fx', { name: 'x.xdf', mimeType: 'text/xml', buffer: Buffer.from(x) }); await p.waitForFunction(() => maps.some(m => !m.pl));
    await tab(p, 'k'); await p.click('#fav button'); await p.click('#tb td[data-i="1"]'); await p.click('#pu');
    assert.deepEqual(await p.evaluate(() => [...W.keys()].filter(i => W[i] !== O[i])), [o + 1]); assert.deepEqual(p.errs, []);
  }
});

test('XDF für andere Software wird abgelehnt, egal was zuerst geladen wird', async () => {
  const x = v => XDF.replace('<XDFHEADER>', `<XDFHEADER><deftitle>MS${v}</deftitle>`), lade = (p, v) => p.setInputFiles('#fx', { name: v + '.xdf', mimeType: 'text/xml', buffer: Buffer.from(x(v)) }), n = p => p.evaluate(() => maps.filter(m => !m.pl).length);
  const p = await open(); await loadBin(p); await lade(p, '430069'); await p.waitForFunction(() => maps.some(m => !m.pl));
  await lade(p, '430037'); await p.waitForFunction(() => /ist für Software 430037/.test(document.getElementById('st').textContent)); assert.equal(await n(p), 1); assert.equal(await p.evaluate(() => XSW), '430069');
  await p.waitForFunction(() => DB.get('mc').then(m => m?.s === '430069')); await p.reload(); await p.waitForFunction(() => window.TAB && maps.some(m => !m.pl)); assert.equal(await p.evaluate(() => XSW), '430069');
  const q = await open(); await lade(q, '430037'); await q.waitForFunction(() => maps.some(m => !m.pl)); await loadBin(q); await q.waitForFunction(() => !maps.some(m => !m.pl)); assert.match(await q.textContent('#nx'), /passt nicht/); assert.ok(await q.isVisible('#obc'));
  await lade(q, '430069'); await q.waitForFunction(() => maps.some(m => !m.pl)); assert.deepEqual([...p.errs, ...q.errs], []);
});

test('Halb aktiver Patch wird als Warnung gezeigt', async () => {
  const p = await open(); await loadBin(p); await tab(p, 'p'); await p.locator('#pl .pr2', { hasText: 'Mehr Logger-Werte' }).first().locator('.sw').click(); await tab(p, 's');
  assert.equal(await p.textContent('#sth'), 'Alles in Ordnung'); await p.evaluate(() => { W[0x4A900] ^= 1; save(); ui(); });
  assert.match(await p.textContent('#sth'), /Achtung/); assert.match(await p.textContent('#wn'), /nur teilweise aktiv: Mehr Logger-Werte/); assert.deepEqual(p.errs, []);
});

test('Erster Start: nur die BIN wählen, Kennfelder sind eingebaut; eigene XDF hat Vorrang', async () => {
  ein = true; try {
    const p = await open(); assert.ok(!await p.isVisible('#o1')); const n = () => p.evaluate(() => maps.filter(m => !m.pl).length);
    await loadBin(p); await p.waitForFunction(() => maps.some(m => !m.pl)); assert.ok(await n() > 3000); assert.ok(!await p.isVisible('#obc')); assert.equal(await p.evaluate(() => XEIG), false);
    await p.waitForFunction(() => DB.get('mc').then(m => m?.ein)); ein = false; await p.reload(); await p.waitForFunction(() => window.TAB && maps.some(m => !m.pl)); assert.ok(await n() > 3000); ein = true;
    await loadXdf(p); await p.waitForFunction(() => XEIG); assert.equal(await n(), 1); await p.click('.mn summary'); await p.click('#xb'); await p.waitForFunction(() => !XEIG && maps.length > 3000); assert.ok(await p.evaluate(() => $('xb').style.display === 'none'));
    const q = await open(), b = bin(); b.write('430021', 0x70042, 'latin1'); await q.setInputFiles('#fb', { name: 'alt.bin', mimeType: 'application/octet-stream', buffer: b }); await q.waitForFunction(() => W); assert.ok(await q.isVisible('#o1')); assert.match(await q.textContent('#obh'), /Software 430021/); assert.equal(await q.evaluate(() => maps.filter(m => !m.pl).length), 0);
    assert.deepEqual([...p.errs, ...q.errs], []);
  } finally { ein = false; }
});

test('Eingebaute Kennfeldliste entspricht der Original-XDF', async () => {
  const p = await open(); for (const [f, k, sw] of [['Siemens_MS43_MS430069_ENG_512K_v1.16.xdf', 'MS430069', '430069'], ['Siemens_MS43_MS430037_ENG_512K_v1.16.xdf.gz', 'MS430037', '430037'], ['Siemens_MS43_MS430066_ENG_512K_v1.16.xdf.gz', 'MS430066', '430066'], ['Siemens_MS43_MS43X002_512K.xdf.gz', 'MS43X002', '43X002']]) {
    const r = readFileSync(new URL('../defs/' + f, import.meta.url)), x = (f.endsWith('.gz') ? gunzipSync(r) : r).toString('utf8'), j = readFileSync(new URL(`ms4x/${k}.json`, APP), 'utf8');
    assert.ok(await p.evaluate(x => JSON.stringify(dry(parse(x))), x) === j, k + ' veraltet: node scripts/build-defs.mjs ausführen'); assert.equal(await p.evaluate(x => xsw(x), x), sw); }
});

test('Schalter zeigen nach jedem Wechsel den aktuellen Stand', async () => {
  const p = await open(); await loadBin(p); await tab(p, 'p'); const c = () => p.locator('#pl .pr2', { hasText: 'Schnellere Logger-Abfrage' }).locator('input').isChecked();
  await p.locator('#pl .pr2', { hasText: 'Schnellere Logger-Abfrage' }).locator('.sw').click(); assert.ok(await c()); await tab(p, 'k'); await p.click('#un'); await tab(p, 'p'); assert.ok(!await c());
  await tab(p, 'k'); await p.click('#re'); await tab(p, 'p'); assert.ok(await c()); await p.click('#un'); assert.ok(!await c()); assert.deepEqual(p.errs, []);
});

test('Fahrt: Werksangaben getroffen, Felgen und Sprit wirken und bleiben gespeichert', async () => {
  const p = await open(); await loadTune(p, 126); await tab(p, 'f');
  const s = (...a) => p.evaluate(a => simTest(...a), a), mt = await s('MT', 16, 98), at = await s('AT', 16, 98);
  assert.ok(mt.vm >= 249 && mt.vm <= 256 && Math.abs(mt.t100 - 7.1) < .25, JSON.stringify(mt)); assert.ok(Math.abs(at.vm - 244) < 2 && Math.abs(at.t100 - 7.6) < .25, JSON.stringify(at)); assert.ok(Math.abs(mt.vEnde - mt.vm) < 4 && mt.gang === 5);
  const s95 = await s('AT', 16, 95), z18 = await s('MT', 18, 98); assert.ok(s95.kw < at.kw && s95.kw > at.kw * .95 && s95.vm <= at.vm && s95.t100 >= at.t100); assert.ok(z18.t100 > mt.t100 && z18.t100 < mt.t100 + .5); assert.equal((await s('MT', 16, 102)).kw, mt.kw);
  await p.click('#sf [data-f="18"]'); await p.click('#so [data-o="95"]'); await p.click('#sp [data-p=vl]'); assert.match(await p.textContent('#ss'), /Höchsttempo\d+ km\/hWerk 250/); assert.match(await p.textContent('#ss'), /0–100 km\/h\d+,\d sWerk 7,1/); assert.match(await p.textContent('#sfr'), /265\/35 R18/); assert.match(await p.textContent('#sfz'), /530i/);
  await tab(p, 'p'); await flip(p, 'Mehr Zündung'); await tab(p, 'f'); await p.click('#go'); assert.match(await p.textContent('#sw'), /aber Super 95 gewählt/); assert.match(await p.textContent('#ps'), /Gewinn\+0/); await p.click('#so [data-o="98"]'); assert.doesNotMatch(await p.textContent('#sw'), /Super 95/); assert.doesNotMatch(await p.textContent('#ps'), /Gewinn\+0 /);
  await p.reload(); await p.waitForFunction(() => window.TAB); await tab(p, 'f'); assert.equal(await p.textContent('#sf .on'), '18″'); assert.deepEqual(p.errs, []);
});

test('Begrenzer: Drehzahl und Tempo ändern, ausschalten, zurücksetzen', async () => {
  ein = true; try {
    const p = await open(); await loadBin(p); await p.waitForFunction(() => maps.some(m => !m.pl));
    await p.evaluate(() => { const s = (t, a) => { const m = maps.find(m => m.t === t); a.forEach((v, i) => setRaw(m, i, inv(m, v), O)); }, n = [6464, 6528, 6528, 6528, 6560, 6592], h = [6592, 6624, 6624, 6624, 6656, 6688]; for (const k of ['mt', 'at']) { s(`id_n_max_${k}__gear`, n); s(`id_n_max_max_${k}__gear`, h); s(`id_n_max_vs_max_${k}__gear`, [6640, 6640, 6640, 6640, 6680, 6720]); s(`c_vs_max_${k}_1`, [250]); } s('c_vs_max_add', [5]); s('c_n_min_vs_max', [800]); O = Uint8Array.from(O); W = Uint8Array.from(O); save(); ui(); });
    await tab(p, 'p'); assert.match(await p.textContent('#lis'), /6688 U\/min · 250 km\/h/); await p.click('#lic summary');
    const w = t => p.evaluate(t => { const m = maps.find(m => m.t === t); return [...Array(m.r * m.c).keys()].map(i => P(W, m, i)); }, t), setz = async (l, v) => { await p.fill(`#lib [data-l=${l}]`, String(v)); await p.press(`#lib [data-l=${l}]`, 'Tab'); };
    await setz('h', 6784); assert.deepEqual(await w('id_n_max_max_mt__gear'), [6688, 6720, 6720, 6720, 6752, 6784]); assert.deepEqual(await w('id_n_max_mt__gear'), [6560, 6624, 6624, 6624, 6656, 6688]); assert.deepEqual(await w('id_n_max_vs_max_mt__gear'), [6736, 6736, 6736, 6736, 6776, 6816]); assert.deepEqual(await w('id_n_max_max_at__gear'), [6592, 6624, 6624, 6624, 6656, 6688]);
    assert.match(await p.textContent('#wn'), /Schaltgetriebe\): 6784 statt 6688/); await p.click('#lib [data-a=s]'); assert.deepEqual(await w('id_n_max_mt__gear'), await w('id_n_max_max_mt__gear'));
    await p.click('#lib [data-a=h]'); assert.deepEqual(await w('id_n_max_max_mt__gear'), Array(6).fill(8160)); assert.match(await p.textContent('#sth'), /Kritisch/); assert.match(await p.textContent('#wn'), /Drehzahlbegrenzer \(Schaltgetriebe\) ist aus/);
    await setz('h', 6688); assert.deepEqual(await w('id_n_max_max_mt__gear'), [6592, 6624, 6624, 6624, 6656, 6688]); assert.deepEqual(await w('id_n_max_mt__gear'), [6464, 6528, 6528, 6528, 6560, 6592]); await setz('s', 7000); assert.ok((await w('id_n_max_mt__gear')).every(v => v <= 6688)); await setz('h', 9000); assert.equal((await w('id_n_max_max_mt__gear'))[5], 6688);
    await setz('v', 230); assert.deepEqual(await w('c_vs_max_mt_1'), [230]); await setz('a', 240); assert.deepEqual(await w('c_vs_max_add'), [10]); await p.click('#lib [data-a=v]'); assert.deepEqual(await w('c_n_min_vs_max'), [8160]); assert.match(await p.textContent('#lis'), /Tempo aus/); assert.equal(await p.evaluate(() => simTest('MT', 16, 98).vl), 400);
    await setz('v', 250); assert.deepEqual(await w('c_n_min_vs_max'), [800]); await p.click('#lio'); assert.ok(await p.evaluate(() => W.every((x, i) => x === O[i]))); assert.deepEqual(p.errs, []);
  } finally { ein = false; }
});

test('Klopf-Log: Rücknahme wirkt je Log nur einmal', async () => {
  const p = await open(); await loadTune(p, 126); await p.evaluate(() => { const m = maps.find(m => m.t.startsWith('ip_iga')); for (let i = 0; i < 192; i++) O[off(m, i)] = 60; W = Uint8Array.from(O); O = Uint8Array.from(O); ui(); }); await tab(p, 'f');
  await p.setInputFiles('#lf', { name: 'l.csv', mimeType: 'text/csv', buffer: Buffer.from('Drehzahl;Last (mg/stk);Knock retard\n' + Array.from({ length: 20 }, () => '3000;450;-2,25').join('\n')) });
  await p.waitForFunction(() => lfx.style.display === ''); await p.evaluate(() => lfx.click()); const w = await p.evaluate(() => b64(W)); assert.ok(await p.evaluate(() => W.some((x, i) => x !== O[i])));
  await p.evaluate(() => lfx.click()); assert.equal(await p.evaluate(() => b64(W)), w); assert.equal(await p.evaluate(() => lfx.style.display), 'none'); assert.deepEqual(p.errs, []);
});

test('64-KB-Kalibrierung lässt sich mit richtigen Checksummen speichern', async () => {
  const p = await open(); await p.setInputFiles('#fb', { name: 'cal.bin', mimeType: 'application/octet-stream', buffer: bin().subarray(0x70000) }); await p.waitForFunction(() => W); await loadXdf(p);
  await p.evaluate(() => { W[0x1000] = 9; save(); ui(); }); await tab(p, 's'); const [d] = await Promise.all([p.waitForEvent('download'), p.click('#ex')]); const o = readFileSync(await d.path());
  assert.equal(o.length, 65536); assert.equal(o[0x1000], 9); assert.ok(await p.evaluate(a => check(Uint8Array.from(a)).every(x => x.ok), [...o])); assert.deepEqual(p.errs, []);
});

test('APK: „Gespeichert“ erst nach Bestätigung durch Android', async () => {
  const p = await open(() => { window.MS43A = { save(n, b) { window.sv1 = [n, b.length]; } }; }); await loadBin(p); await p.evaluate(() => { W[0x71000] = 5; save(); ui(); }); await tab(p, 's');
  await p.click('#ex'); await p.waitForFunction(() => window.sv1); const st = () => p.evaluate(() => document.getElementById('st').textContent);
  assert.match(await st(), /Speicherort wählen/); await p.evaluate(() => svDone(false, null)); assert.equal(await st(), 'Nicht gespeichert'); await p.evaluate(() => svDone(true, null)); assert.match(await st(), /Gespeichert: test_mod_cks\.bin/); assert.deepEqual(p.errs, []);
});

test('Diagnose: Fehler lesen mit Erklärung, löschen nur über Modus 04', async () => {
  const p = await open(elm);
  await tab(p, 'd');
  await p.click('#op button[data-a="AA"]'); await p.click('#oc'); await p.click('#oro');
  await p.waitForFunction(() => /P0171/.test(document.getElementById('ofl').textContent));
  const t = await p.textContent('#ofl');
  for (const re of [/Motorkontrollleuchte AN/, /Gemisch zu mager/, /P0300/, /P0174ausstehend/]) assert.match(t, re);
  const [rp] = await Promise.all([p.waitForEvent('download'), p.click('#orp')]); const rt = readFileSync(await rp.path(), 'utf8'); assert.match(rt, /P0171 \(gespeichert\): Gemisch zu mager/); assert.match(rt, /P0174 \(ausstehend\)/);
  await p.click('#ocl'); await p.waitForFunction(() => /gelöscht/.test(document.getElementById('ofl').textContent));
  assert.ok((await p.evaluate(() => sent)).includes('04'));
  assert.deepEqual(p.errs, []);
});

test('Patches, die sich aufheben, warnen; eigene Werte nur nach Rückfrage überschreiben', async () => {
  const p = await open(); let ja = true; const D = []; p.removeAllListeners('dialog'); p.on('dialog', d => { D.push(d.message()); return ja ? d.accept() : d.dismiss(); });
  await loadTune(p, 126); const kf = n => sw(p, n).first().locator('.kf').allTextContents().then(a => a.join()), wn = () => p.textContent('#wn');
  await flip(p, 'Mehr Zündung'); await flip(p, 'VANOS-Optimierung'); assert.equal(D.length, 1); assert.doesNotMatch(D[0], /eigene/); assert.equal(await kf('Mehr Zündung'), '');
  assert.match(await kf('Weniger Kennfelder (nur tco_1)'), /Würde wirkungslos machen: Mehr Zündung.*VANOS-Optimierung/); assert.doesNotMatch(await wn(), /wirkungslos/);
  await flip(p, 'Weniger Kennfelder (nur tco_1)'); assert.match(await kf('Weniger Kennfelder (nur tco_1)'), /^Macht wirkungslos/); assert.match(await kf('Mehr Zündung'), /Wirkt gerade nicht/); assert.match(await wn(), /^\s*„Weniger Kennfelder \(nur tco_1\)“ macht wirkungslos: Mehr Zündung/); assert.match(await p.textContent('#sth'), /Achtung/);
  await tab(p, 'f'); await p.click('#go'); assert.match(await p.textContent('#sw'), /macht wirkungslos: Mehr Zündung/); await tab(p, 'p');
  await flip(p, 'Weniger Kennfelder (nur tco_1)'); assert.doesNotMatch(await wn(), /wirkungslos/); assert.equal(await kf('Mehr Zündung'), '');
  await flip(p, 'Mehr Zündung'); await flip(p, 'VANOS-Optimierung'); assert.ok(await p.evaluate(() => W.every((x, i) => x === O[i]))); assert.equal(D.length, 1);
  await flip(p, 'Vollgas-Anreicherung nach Luftmasse'); assert.match(await kf('Vollgas etwas fetter'), /Bringt nichts, solange/); await flip(p, 'Vollgas etwas fetter'); assert.match(await wn(), /„Vollgas-Anreicherung nach Luftmasse“ macht wirkungslos: Vollgas etwas fetter/); await flip(p, 'Vollgas etwas fetter'); await flip(p, 'Vollgas-Anreicherung nach Luftmasse'); assert.equal(D.length, 1);
  // zwei eigene Werte in Feldern, die „VANOS-Optimierung“ ändert
  const eig = await p.evaluate(() => { const m = maps.find(m => m.t.startsWith('ip_cam_sp_tco_2_in_pl')), f = [40, 41]; for (const i of f) W[off(m, i)] = 201; save(); ui(); return f.map(i => off(m, i)); }), ist = () => p.evaluate(a => a.map(x => W[x]), eig);
  ja = false; await flip(p, 'VANOS-Optimierung'); assert.match(D.at(-1), /2 eigene Werte werden überschrieben: VANOS Einlass/); assert.deepEqual(await ist(), [201, 201]); assert.ok(!await isOn(p, 'VANOS-Optimierung'));
  ja = true; await flip(p, 'VANOS-Optimierung'); assert.ok(await isOn(p, 'VANOS-Optimierung')); assert.notDeepEqual(await ist(), [201, 201]); await p.click('#un'); assert.deepEqual(await ist(), [201, 201]); await p.click('#re');
  const n = D.length; await flip(p, 'VANOS-Optimierung'); assert.equal(D.length, n);
  // Einstellwert eines Patches geändert: Ausschalten fragt nach
  await flip(p, 'Klopf-Anzeige'); await p.evaluate(() => { const m = maps.find(m => m.t === 'c_t_max_knk_mil'); setRaw(m, 0, 77); save(); ui(); }); ja = false; await flip(p, 'Klopf-Anzeige'); assert.match(D.at(-1), /1 eigener Wert wird zurückgesetzt: Leuchtdauer/); assert.ok(await isOn(p, 'Klopf-Anzeige')); assert.deepEqual(p.errs, []);
});

test('Fahrt: verstellte Begrenzer werden richtig gerechnet', async () => {
  ein = true; try {
    const p = await open(); await loadBin(p); await p.waitForFunction(() => maps.some(m => !m.pl));
    const f = (n, v, g) => p.evaluate(([n, v, g]) => { const s = (t, x) => { const m = maps.find(m => m.t === t); for (let i = 0; i < m.r * m.c; i++) setRaw(m, i, inv(m, x)); }; for (const k of ['mt', 'at']) { s(`id_n_max_${k}__gear`, n); s(`id_n_max_max_${k}__gear`, n); s(`c_vs_max_${k}_1`, v); } s('c_n_min_vs_max', 800); return simTest(g, 16, 98); }, [n, v, g]);
    for (const g of ['MT', 'AT']) {
      for (const n of [3008, 3520, 4512, 5504, 8160]) { const r = await f(n, 250, g); assert.ok(r.t100 > 0 && r.gang === 5 && r.rpm <= n && Math.abs(r.vEnde - r.vm) < 4, `${g} ${n} ${JSON.stringify(r)}`); if (n < 4000) assert.ok(r.vm < 170); }
      const t = await f(6688, 60, g); assert.ok(Math.abs(t.vm - 60) < .5 && t.vEnde < 61.5, JSON.stringify(t));
    }
    assert.deepEqual(p.errs, []);
  } finally { ein = false; }
});

// künstliche BIN mit allen Tabellen des Motormodells: glatte Verläufe, M54B30-Achsen
const motorBin = p => p.evaluate(() => {
  const ax = new Set(), G = t => maps.find(m => !m.pl && m.t === t) || maps.find(m => !m.pl && m.t.startsWith(t)), roh = (o, b, le, v) => { for (let k = 0; k < b; k++) O[o + (le ? k : b - 1 - k)] = Math.floor(v / 256 ** k) % 256; };
  const achse = (A, L) => { if (A.o == null || ax.has(A.o)) return; ax.add(A.o); const x0 = A.f(0), x1 = A.f(100); L.forEach((v, i) => roh(A.o - base + i * A.b, A.b, A.le, Math.max(0, Math.min(2 ** (8 * A.b) - 1, Math.round((v - x0) / (x1 - x0) * 100))))); };
  const setz = (t, X, Y, f) => { const m = G(t); if (!m) throw Error('fehlt ' + t); if (X) achse(m.X, X); if (Y) achse(m.Y, Y); for (let r = 0; r < m.r; r++) for (let c = 0; c < m.c; c++) setRaw(m, r * m.c + c, inv(m, f(+lab(m.Y, r), +lab(m.X, c))), O); };
  const N = [600, 1000, 1200, 1500, 1600, 2000, 2500, 3000, 3500, 3900, 4100, 4500, 4800, 5500, 6000, 6500], LL = [50, 75, 100, 125, 175, 250, 325, 400, 450, 500, 550, 600], N20 = [320, 600, 900, 1000, 1200, 1500, 1600, 2000, 2250, 2500, 3000, 3500, 3900, 4100, 4500, 4800, 5100, 5500, 6000, 6500], L16 = [50, 75, 100, 125, 175, 250, 300, 325, 350, 375, 400, 450, 500, 550, 600, 700];
  setz('c_cam_op_in', 0, 0, () => 239.875); setz('c_cam_op_ex', 0, 0, () => 227.875); setz('c_cam_ini_in', 0, 0, () => 126); setz('c_cam_ini_ex', 0, 0, () => -105); setz('c_cam_adj_rng_max_in', 0, 0, () => 40); setz('c_cam_adj_rng_max_ex', 0, 0, () => 25);
  for (const t of [1, 2]) { setz(`ip_cam_sp_tco_${t}_in_pl`, LL, N, () => 110); setz(`ip_cam_sp_tco_${t}_ex_pl`, LL, N, () => -100); setz(`ip_cam_sp_tco_${t}_in_fl`, 0, N, () => 110); setz(`ip_cam_sp_tco_${t}_ex_fl`, 0, N, () => -100); setz(`ip_ti_tco_${t}_pl_ivvt_1`, LL, N, () => 5); }
  const nr = G('ip_nr_ip_maf'), VO = [3, 9, 15, 24, 36, 48, 60, 68]; achse(nr.r > 1 ? nr.Y : nr.X, VO); for (let i = 0; i < 8; i++) setRaw(nr, i, inv(nr, i + 1), O);
  for (let k = 1; k <= 8; k++) setz(`ip_maf_vo_${k}__`, [320, 704, 992, 1248, 1504, 2016, 2496, 3008, 4000, 4992, 6016, 7008], [50, 100, 200, 300, 600, 900, 1050, 1250], (p) => p * (.54 + .01 * k));
  setz('ip_tqi_maf', [60, 98, 300, 600], [512, 704, 992, 1248, 1504, 1728, 2016, 2528, 3008, 3296, 4064, 4512, 4832, 5600, 6016, 6400], (n, l) => l * .55); setz('ip_tqfr__n', [33, 150, 400, 670], [640, 1408, 2016, 2592, 3104, 4416, 5408, 6208], n => 15 + n / 200);
  setz('ip_iga_optm_tco_2', LL, N, (n, l) => 35 - l / 40); const zl = (n, l) => 35 - l / 40; setz('ip_iga_ron_98_pl', L16, N20, zl); setz('ip_iga_ron_91_pl', L16, N20, (n, l) => zl(n, l) - 9); setz('ip_iga_tco_1_pl', L16, N20, (n, l) => zl(n, l) - 6); setz('ip_fac_pl_ivvt', 0, 0, () => 0); setz('ip_fac_cam_sp_in_pl', 0, 0, () => 0); setz('ip_fac_cam_sp_ex_pl', 0, 0, () => 0);
  setz('ip_ti_fl__n', 0, N, () => .1); setz('id_pvs_fl__n', 0, N, () => 66); setz('id_pvs_fl_ivvt__n', 0, N, () => 70);
  const T = [0, 5, 10, 15, 20, 25, 30, 36, 42, 50, 60, 70]; setz('ip_tps_sp_pvs__pvs__n', [96, 416, 576, 1184, 1408, 1600, 2016, 2496, 3488, 4512, 5504, 6496], T, p => p * 1.1); setz('ip_maf_1_diag', [0, 2.5, 5, 7.5, 10, 12.5, 15, 17.5, 20, 24, 28, 32, 36, 40, 50, 70], [512, 704, 992, 1248, 1504, 1728, 2016, 2528, 3008, 3296, 4064, 4512, 4832, 5600, 6016, 6400], (n, d) => 20 + 500 * Math.min(1, d / 40));
  setz('ip_n_min_puc__tco', 0, 0, () => 1200); for (const a of ['mt', 'at']) { setz(`id_n_max_${a}__gear`, 0, 0, () => 6528); setz(`id_n_max_max_${a}__gear`, 0, 0, () => 6656); setz(`c_vs_max_${a}_1`, 0, 0, () => 250); } setz('c_vs_max_add', 0, 0, () => 5); setz('c_n_min_vs_max', 0, 0, () => 800); setz('c_n_max_hys_max', 0, 0, () => 320);
  O = Uint8Array.from(O); W = Uint8Array.from(O); save(); ui(); return engine()?.n;
});

test('Selbst fahren: Werksbeschleunigung, Begrenzer, Schubabschaltung, Schalten, VANOS-Wirkung', async () => {
  ein = true; try {
    const p = await open(); await loadBin(p); await p.waitForFunction(() => maps.some(m => !m.pl)); await tab(p, 'f'); assert.ok(await p.isVisible('#dno')); assert.ok(!await p.isVisible('#dja'));
    assert.equal(await motorBin(p), 'M54B30'); await p.evaluate(() => dispatchEvent(new Event('resize'))); assert.ok(await p.isVisible('#dja')); const d = (s, a) => p.evaluate(([s, a]) => driveTest(s, a), [s, a]);
    for (const [g, t] of [['MT', 7.1], ['AT', 7.6]]) { await p.click(`#gb [data-g=${g}]`); const r = await d(20, { neu: 1, au: true, gas: 1 }); assert.ok(Math.abs(r.t100 - t) < .4, `${g} ${r.t100}`); assert.ok(r.gi >= 2); }
    await p.click('#gb [data-g=MT]'); let r = await d(10, { neu: 1, au: false, gas: 1 }); assert.equal(r.gi, 0); assert.ok(r.n < 6800 && r.vm < 68 && r.vm > 55, JSON.stringify(r)); assert.match(await p.textContent('#dst'), /Begrenzer/);
    r = await d(1, { au: false }); assert.ok(r.schub && r.T < 0); await p.evaluate(() => driveSchalte(1)); r = await d(12, { au: false, gas: 1 }); assert.equal(r.gi, 1); await p.evaluate(() => driveSchalte(-1)); r = await d(.1, { au: false, gas: 1 }); assert.equal(r.gi, 1); assert.match(r.msg, /überdrehen/);
    r = await d(15, { au: true, br: 1 }); assert.equal(r.v, 0); assert.equal(r.gi, 0); r = await d(4, { neu: 1, au: true, gas: 1, br: 1 }); assert.equal(r.v, 0); assert.ok(r.n > 6000 && r.n < 6800);
    // Motormodell: Serie ohne Unterschied; mehr Überschneidung → mehr Füllung bei offener Klappe; Teillast kaum Wirkung
    const m = await p.evaluate(() => { const D = () => { const M = FAHRT.motor(); return [.2, .6, 1].map(q => M.punkt(3000, q).T - M.orig(3000, q).T); }, s = (t, f) => { const m = maps.find(m => !m.pl && m.t.startsWith(t)); for (let i = 0; i < m.r * m.c; i++) setRaw(m, i, inv(m, f(P(O, m, i)))); }, o = {}, z = () => { W = Uint8Array.from(O); };
      o.serie = D(); s('ip_cam_sp_tco_2_in_pl', () => 90); o.pl = D(); z(); s('ip_cam_sp_tco_2_in_fl', () => 90); o.fl = D(); z(); s('ip_iga_ron_98_pl', v => v - 10); o.spaet = D(); z(); s('ip_iga_ron_98_pl', v => v + 1.5); o.frueh = D(); z(); for (const t of ['ip_fac_pl_ivvt', 'ip_fac_cam_sp_in_pl', 'ip_fac_cam_sp_ex_pl']) s(t, () => 1); o.kalt = D(); z(); return o; });
    const J = JSON.stringify(m); assert.ok(m.serie.every(x => Math.abs(x) < 1e-6), J); assert.ok(m.pl[1] > 5 && Math.abs(m.pl[0]) < 1.5 && Math.abs(m.pl[2]) < 1e-6, J); assert.ok(m.fl[2] > 5 && Math.abs(m.fl[0]) < 1e-6, J); assert.ok(m.spaet[2] < -2 && m.frueh[2] <= 0 && m.frueh[2] > -2, J); assert.ok(m.kalt[2] < -1, J);
    // zwei Finger: schalten, während Gas gehalten wird; danach wieder los
    await p.click('#dau [data-a="0"]'); await p.click('#drs'); await p.locator('#dga').scrollIntoViewIfNeeded(); const cd = await p.context().newCDPSession(p), pt = async (q, id) => { const b = await p.locator(q).boundingBox(); return { x: b.x + b.width / 2, y: b.y + 20, id }; }, tch = (type, touchPoints) => cd.send('Input.dispatchTouchEvent', { type, touchPoints }), G = await pt('#dga', 1), H = await pt('#dhi', 2);
    await tch('touchStart', [G]); await p.waitForTimeout(700); await tch('touchStart', [G, H]); await tch('touchEnd', [G]); await p.waitForFunction(() => driveTest(0, { au: false }).gi === 1); await tch('touchEnd', []); await p.waitForTimeout(100); assert.equal(await p.evaluate(() => driveTest(0, { au: false }).gi), 1); assert.equal(await p.getAttribute('#dga', 'aria-valuenow'), '0');
    await p.click('#drs'); await p.click('#dhi'); assert.equal(await p.evaluate(() => driveTest(0, { au: false }).gi), 1); await p.click('#drs'); await p.focus('#dhi'); await p.keyboard.press('Enter'); assert.equal(await p.evaluate(() => driveTest(0, { au: false }).gi), 1); await p.click('#dau [data-a="1"]');
    // geänderte Achse zählt im Modell und steht im Editor
    assert.ok(await p.evaluate(() => { const m = maps.find(m => m.t.startsWith('ip_iga_ron_98_pl')), o = m.X.o - base, a = FAHRT.motor().punkt(3000, 1).z; for (let i = 0; i < m.c * m.X.b; i++) W[o + i] = O[o + i]; const n = m.X.b, le = m.X.le; for (let i = 0; i < m.c; i++) { let v = 0; for (let k = 0; k < n; k++) v = v * 256 + O[o + i * n + (le ? n - 1 - k : k)]; v = Math.round(v / 2); for (let k = 0; k < n; k++) W[o + i * n + (le ? k : n - 1 - k)] = Math.floor(v / 256 ** k) % 256; } const b = FAHRT.motor().punkt(3000, 1).z, ok = lab(m.X, 15, W) < lab(m.X, 15) - 100; W = Uint8Array.from(O); ui(); return ok && Math.abs(a - b) > .5; }));
    // Sprit: mit 98 kein Hinweis, mit 95 im Original neutral, mit mehr Zündung eine Warnung
    const chip = async o => { await p.click(`#so [data-o="${o}"]`); return p.evaluate(() => { driveTest(3, { neu: 1, au: true, gas: .6 }); return new Promise(r => { const e = document.querySelector('#dga'), b = e.getBoundingClientRect(), ev = t => e.dispatchEvent(new PointerEvent(t, { pointerId: 9, clientX: b.x + 20, clientY: b.y + 60, bubbles: true })); ev('pointerdown'); setTimeout(() => { const t = dst.innerHTML; ev('pointerup'); r(t); }, 900); }); }); };
    assert.doesNotMatch(await chip(98), /Super 95/); await p.click('#drs'); assert.match(await chip(95), /<span class="">Super 95: Zündung \d,\d° später/); await p.click('#drs');
    await p.evaluate(() => { const m = maps.find(m => m.t.startsWith('ip_iga_ron_98_pl')); for (let i = 0; i < m.r * m.c; i++) setRaw(m, i, inv(m, P(O, m, i) + 1.5)); save(); ui(); }); assert.match(await chip(95), /<span class="w">Mehr Zündung wirkt mit Super 95 nicht/); await p.evaluate(() => { W = Uint8Array.from(O); save(); ui(); }); await p.click('#so [data-o="98"]');
    // echtes Pedal, Kennfeld-Anzeige, Umrechnung der Kennfelder bleibt heil
    await p.click('#drs'); await p.locator('#dga').scrollIntoViewIfNeeded(); const b = await p.locator('#dga').boundingBox(); await p.mouse.move(b.x + 30, b.y + 10); await p.mouse.down(); await p.waitForFunction(() => parseFloat(document.querySelector('#dti div:last-child b').textContent) > 15); assert.match(await p.textContent('#dst'), /Volllast/); await p.mouse.up(); assert.equal(await p.getAttribute('#dga', 'aria-valuenow'), '0');
    await p.click('#dkw [data-k=in]'); assert.ok(await p.evaluate(() => { const m = maps.find(m => m.t.startsWith('ip_cam_sp_tco_2_in_pl')); return Math.abs(P(O, m, 5) - 110) < .4; })); await p.click('#dop'); assert.equal(await p.evaluate(() => TAB), 'k'); assert.deepEqual(p.errs, []);
  } finally { ein = false; }
});

test('Messfahrten: bekanntes Ergebnis wird gefunden, Vergleich ehrlich, Abgleich wirkt und bleibt gespeichert', async () => {
  ein = true; try {
    const p = await open(); await loadBin(p); await p.waitForFunction(() => maps.some(m => !m.pl)); await motorBin(p); await tab(p, 'f'); const gen = () => p.addScriptTag({ path: new URL('./messfahrt.js', import.meta.url).pathname }); await gen();
    const leer = () => p.evaluate(() => { while (document.querySelector('[data-x]')) document.querySelector('[data-x]').click(); }), fahr = (w, o) => p.evaluate(([w, o]) => { document.querySelector(`#mfw [data-w=${w}]`).click(); return MESS(fahrt(o), 'Test'); }, [w, o]);
    const fk = g => p.evaluate(g => { const G = messTest()[g], mo = FAHRT.serie(), F = Object.entries(G.K).map(([n, k]) => k.T / mo(+n)); return F.reduce((a, b) => a + b, 0) / F.length; }, g);
    for (const [hz, gang, st] of [[10, 3, 0], [3, 3, 0], [10, 4, 0]]) { await leer(); assert.equal(await fahr('v', { hz, gang, st, fak: .93, seed: hz }), 1); const f = await fk('V'); assert.ok(Math.abs(f - .93) < .008, `${hz} Hz Gang ${gang}: ${f}`); assert.equal(await p.$eval('#mfh [data-k=gang]', x => +x.value), gang); }
    // gleiche Fahrten: kein Unterschied; +4 %: messbar besser; je eine Fahrt: keine Aussage
    await leer(); await fahr('v', { hz: 10, fak: .95, seed: 1 }); await fahr('n', { hz: 10, fak: .99, seed: 2 }); assert.match(await p.textContent('#mfv'), /Noch keine sichere Aussage/);
    for (const x of [3, 4]) { await fahr('v', { hz: 10, fak: .95, seed: x }); await fahr('n', { hz: 10, fak: .99, seed: x + 5 }); } assert.match(await p.textContent('#mfv'), /Messbar besser/); assert.match(await p.textContent('#mfs'), /Drehmoment\+4,\d %/);
    await leer(); for (const x of [1, 2, 3]) { await fahr('v', { hz: 10, fak: .95, seed: x }); await fahr('n', { hz: 10, fak: .95, seed: x + 5 }); } assert.match(await p.textContent('#mfv'), /Kein messbarer Unterschied/);
    // dieselbe Datei zählt nicht doppelt; ohne Tempo muss der Gang gewählt werden; Unbrauchbares wird abgelehnt
    assert.equal(await fahr('v', { hz: 10, fak: .95, seed: 1 }), 0); await leer(); await fahr('v', { hz: 10, fak: .9, seed: 1, ohneV: true }); assert.match(await p.textContent('#mfh'), /Bitte den Gang wählen/); assert.ok(!await p.isVisible('#mfa')); await p.selectOption('#mfh [data-k=gang]', '3'); assert.ok(Math.abs(await fk('V') - .9) < .01);
    assert.equal(await p.evaluate(() => MESS('Zeit (s);Drehzahl\n' + [...Array(40).keys()].map(i => i + ';800').join('\n').replace(/;800/g, ';800;1'), 'Leerlauf')), 0); assert.match(await p.textContent('#mfi'), /nichts übernommen/);
    // Spalten wie in den echten Aufzeichnungen: K+DCAN (DS2) und ELM327
    const ergebnis = await p.evaluate(() => { const R = fahrt({ hz: 5, fak: .9, seed: 7 }).split('\n').slice(1).map(r => r.split(';')), bau = (H, f) => [H.join(';'), ...R.map(r => H.map((h, i) => i ? f(h, r) : r[0]).join(';'))].join('\n');
      const ds = bau(['Zeit (s)', ...DS2.LV.map(x => `${x[1]} (${x[2]})`)], (h, r) => /^Drehzahl/.test(h) ? r[1] : /^Tempo/.test(h) ? r[2] : /^Fahrpedal/.test(h) ? r[3] : /^Last/.test(h) ? r[4] : /^Ansaug/.test(h) ? r[5] : '7');
      const el = bau(['Zeit (s)', 'Drehzahl (U/min)', 'Tempo (km/h)', 'Kühlmittel (°C)', 'Ansaugluft (°C)', 'Luftmasse (g/s)', 'Last (%)', 'Zündwinkel (° v. OT)', 'Drosselklappe (%)', 'Füllung (mg/Hub)'], (h, r) => /^Drehzahl/.test(h) ? r[1] : /^Tempo/.test(h) ? r[2] : /^Dross/.test(h) ? r[3] : /^Füll/.test(h) ? r[4] : /^Ansaug/.test(h) ? r[5] : '7');
      return [ds, el].map(t => { while (document.querySelector('[data-x]')) document.querySelector('[data-x]').click(); const n = MESS(t, 'x'), K = messTest().V.K[4000]; return [n, messTest().V.A[0].r.gang, messTest().V.A[0].r.temp, K.T / FAHRT.serie()(4000), K.l > 300]; }); });
    for (const [n, g, t, f, l] of ergebnis) { assert.equal(n, 1); assert.equal(g, 3); assert.equal(t, 24); assert.ok(Math.abs(f - .9) < .03); assert.ok(l); }
    await leer(); await fahr('v', { hz: 10, fak: .9, seed: 1 });
    // falscher Gang → Abgleich gesperrt
    await p.selectOption('#mfh [data-k=gang]', '5'); assert.match(await p.textContent('#mfv'), /Werte passen nicht/); assert.ok(!await p.isVisible('#mfa')); await p.selectOption('#mfh [data-k=gang]', '3');
    // Abgleich: Simulation braucht im 3. Gang genauso lange wie die Messung
    const kw = () => p.evaluate(() => parseFloat(document.querySelectorAll('#ps b')[1].textContent)), k0 = await kw(), cA = await p.evaluate(() => simTest('MT', 16, 98).cA); await p.click('#mfa'); const k1 = await kw(); assert.ok(Math.abs(k1 / k0 - .9) < .015, `${k0} → ${k1}`); assert.match(await p.textContent('#sfz'), /abgeglichen/); assert.equal(await p.evaluate(() => simTest('MT', 16, 98).cA), cA);
    const [a, b] = await p.evaluate(() => { const u = v => FAHRT.upm(FAHRT.wagen(), 2, v), z = (R, x) => { const i = R.findIndex(r => r[1] >= x); return R[i - 1][0] + (R[i][0] - R[i - 1][0]) * (x - R[i - 1][1]) / (R[i][1] - R[i - 1][1]); }; const S = []; driveTest(.01, { neu: 1, au: false }); driveSchalte(1); driveTest(.5, {}); driveSchalte(1); driveTest(60, { au: false, gas: 1, fn: z => S.push([z.t, u(z.v)]) }); const M = fahrt({ hz: 10, fak: .9, seed: 1, ta: 20, rausch: 0 }).split('\n').slice(1).map(r => r.replace(/,/g, '.').split(';').map(Number)).filter(r => r[3] > 50); return [S, M].map(R => z(R, 5500) - z(R, 2500)); });
    assert.ok(Math.abs(a / b - 1) < .03, `Simulation ${a} s, Messung ${b} s`);
    await p.waitForFunction(() => DB.get('mf').then(x => x?.on)); await p.reload(); await p.waitForFunction(() => window.messTest?.()?.V); await tab(p, 'f'); await p.waitForFunction(() => /abgeglichen/.test(sfz.textContent)); await p.click('#mfa'); assert.doesNotMatch(await p.textContent('#sfz'), /abgeglichen/); assert.deepEqual(p.errs, []);
  } finally { ein = false; }
});

test('BIN auslesen: vollständig und geprüft, nur Lesebefehle, Störungen, Sperre, Abbruch, Bluetooth', async () => {
  const p = await open(dme); await loadBin(p); const kal = [...bin().subarray(0x70000)];
  await p.evaluate(a => { E.kal = Uint8Array.from(a); }, kal);
  await bmw(p, 'usb'); assert.ok(await p.isVisible('#obl')); await p.evaluate(() => { E.stoer = 37; }); await p.click('#obl'); await p.waitForSelector('#obs', { timeout: 25000 });
  const t = await p.textContent('#obr'); assert.match(t, /Software 430069 · 64 KB/); assert.match(t, /Stimmt genau mit deiner geöffneten BIN \(Original\) überein/); assert.equal(await p.evaluate(() => E.baud), 9600); assert.ok(await p.evaluate(() => E.log.some(x => x.endsWith('@125000'))));
  assert.ok(await p.evaluate(() => E.log.every(x => /^(00@|0600|9101|9100)/.test(x)))); assert.ok(await p.evaluate(() => E.log.filter(x => /^060007/.test(x)).every(x => parseInt(x.substr(10, 2), 16) <= 123)));
  const [d] = await Promise.all([p.waitForEvent('download'), p.click('#obs')]); assert.match(d.suggestedFilename(), /^MS43_430069_Kennfelder_.*\.bin$/); assert.ok(readFileSync(await d.path()).equals(Buffer.from(kal)));
  // ein verändertes Byte fällt auf: Vergleich und Checksumme
  await p.evaluate(() => { E.stoer = 0; E.kal[0x1000] ^= 1; }); await p.click('#obl'); await p.waitForFunction(() => /Unterscheidet sich in 1 Bytes/.test(obr.textContent), null, { timeout: 25000 });
  await p.click('#obo'); await p.waitForFunction(() => TAB === 's' && O.length === 65536); assert.equal(await p.evaluate(() => O[0x1000]), kal[0x1000] ^ 1); await tab(p, 'd');
  // Werte ändern sich zwischen zwei Durchgängen → nichts speichern
  await p.evaluate(() => { const k = E.kal; let n = 0; E.kal = new Proxy(k, { get: (t, i) => i === '12304' ? n++ & 255 : t[i] }); window.KALT = k; }); await p.click('#obl'); await p.waitForFunction(() => /verschiedene Werte/.test(ofl.textContent), null, { timeout: 25000 }); assert.equal(await p.locator('#obs').count(), 0); await p.evaluate(() => { E.kal = KALT; });
  // gesperrter Bereich liefert FF → nichts speichern
  await p.evaluate(() => { E.sperre = true; }); await p.click('#obl'); await p.waitForFunction(() => /keine Kennfelder geliefert/.test(obr.textContent), null, { timeout: 25000 }); assert.equal(await p.locator('#obs').count(), 0);
  // Abbruch durch Knopf, danach geht die Diagnose weiter; Verbindung weg → klare Meldung
  await p.click('#obl'); await p.click('#obx'); await p.waitForFunction(() => /Abgebrochen/.test(obr.textContent)); assert.equal(await p.evaluate(() => E.baud), 9600); await p.click('#oro'); await p.waitForSelector('#orp');
  await p.click('#obl'); await p.waitForSelector('#obx'); await p.waitForFunction(() => /% gelesen/.test(obp.textContent)); await p.evaluate(() => { E.taub = true; }); await p.waitForFunction(() => /Auslesen abgebrochen.*nichts gespeichert/.test(ofl.textContent), null, { timeout: 25000 }); assert.equal(await p.locator('#obs').count(), 0); assert.deepEqual(p.errs, []);
  const q = await open(dme); await q.evaluate(a => { E.kal = Uint8Array.from(a); }, kal); await bmw(q, 'dobd'); await q.click('#obl'); await q.waitForSelector('#obs', { timeout: 25000 }); assert.ok(await q.evaluate(() => !E.log.some(x => /125000|^9101/.test(x)))); assert.deepEqual(q.errs, []);
});

// Getriebe-RAM: Kennungen und gelernte Werte
const getriebe = (p, id = 'GS8.60.4') => p.evaluate(id => {
  const pr = EGS.PR.find(x => x.id === id), K = {}; for (const [a, v] of pr.s) { K[a] = v >> 8; K[a + 1] = v & 255; } const M = { ...K }, w = pr.w;
  M[w.sd] = 0xFA; M[w.sd + 5 * 5 + 2] = 12; M[w.ue + 30 + 3 * 4 + 1] = 0xFC; M[w.fd + 1] = 4; M[w.ge] = 0xFF; M[w.ge + 1] = 0xFD; M[w.wk + 1] = 25;
  const S = Array(id === 'GS8.60.4' ? 33 : 24).fill(0); S[5] = 130; S[6] = 135; S[7] = 154; S[20] = 0x20;
  E.gt = { M, K, S, F: [1, 0x61, 0xC1, 1, 0x31, 0x98, 0x98, 0x98, 0x5E, 0x3F, ...Array(10).fill(0)] };
}, id);

test('Getriebe: Adaptionen, Fehlerspeicher und Bericht lesen, nur Lesebefehle', async () => {
  const p = await open(dme); await getriebe(p); await bmw(p, 'usb'); await p.click('#egr'); await p.waitForSelector('#egs'); const t = await p.textContent('#ego');
  assert.match(t, /GS8\.60\.4 · ZF 5HP19/); assert.match(t, /liegt gerade anSpannungsversorgung Klemme 30.*Getriebe-Code 97 \(0x61\) · Häufigkeit 1 · unplausibel · Ersatzfunktion aktiv · beim Auftreten: 12,3 V · bei 241\.270 km/); assert.match(t, /Adaptionen unauffällig/);
  assert.match(t, /Schaltdruckbis \+0,60 bar/); assert.match(t, /Fülldruckbis \+0,20 bar/); assert.match(t, /Überschneidung 2→3nichts gelernt/); assert.match(t, /Überschneidung 3→4bis −0,20 bar/); assert.match(t, /Gang einlegenbis −0,15 bar/); assert.match(t, /Wandlerkupplungbis \+2,5 %/);
  assert.match(t, /1→2−0,300,00/); assert.match(t, /3→20,000,00\+0,600,000,00/);
  const [d] = await Promise.all([p.waitForEvent('download'), p.click('#egs')]); const b = readFileSync(await d.path(), 'utf8'); assert.match(b, /FFFF9A02: 00 19 12 34/); assert.match(b, /1→2;−0,30;0,00/);
  assert.ok(await p.evaluate(() => E.glog.every(x => /^(00|04|0604FF.{6})@9600$/.test(x) && !(x.startsWith('0604') && parseInt(x.substr(10, 2), 16) > 32))));
  // Anschlag, leerer Speicher, unverständliche Antwort (nie „leer“)
  await p.evaluate(() => { E.gt.M[0x9B68] = 40; E.gt.F = [0]; }); await p.click('#egr'); await p.waitForFunction(() => /Ein Wert steht am Anschlag/.test(ego.textContent)); assert.match(await p.textContent('#ego'), /Fehlerspeicher des Getriebes ist leer/); assert.match(await p.textContent('#ego'), /Schaltdruck1 am Anschlag/);
  await p.evaluate(() => { E.gt.F = [2, 9, 9]; }); await p.click('#egr'); await p.waitForFunction(() => /Antwort nicht verstanden/.test(ego.textContent)); assert.doesNotMatch(await p.textContent('#ego'), /ist leer/); assert.ok(await p.isVisible('#egs')); assert.deepEqual(p.errs, []);
  const q = await open(dme); await getriebe(q, 'GS8.60.0'); await bmw(q, 'dobd'); await q.click('#egr'); await q.waitForSelector('#egs'); const u = await q.textContent('#ego'); assert.match(u, /GS8\.60\.0/); assert.match(u, /Schaltdruckbis \+0,60 bar/); assert.match(u, /N → D−0,15/); assert.doesNotMatch(u, /im Schub/); assert.deepEqual(q.errs, []);
});

test('Getriebe: Zurücksetzen nur mit Rückfrage, stehendem Motor und bekannter Software, wird nachgeprüft', async () => {
  const p = await open(dme); await getriebe(p); await bmw(p, 'usb'); let ja = false; p.removeAllListeners('dialog'); p.on('dialog', d => ja ? d.accept() : d.dismiss()); const weg = () => p.evaluate(() => E.glog.filter(x => x.startsWith('43')).length);
  await p.click('#egr'); await p.waitForSelector('#egx'); await p.click('#egx'); await p.waitForTimeout(80); assert.equal(await weg(), 0); ja = true;
  await p.evaluate(() => { E.gt.S[0] = 22; }); await p.click('#egx'); await p.waitForFunction(() => /Motor läuft/.test(ego.textContent)); assert.equal(await weg(), 0);
  await p.evaluate(() => { E.gt.S[0] = 0; }); const les = async () => { await p.click('#egr'); await p.waitForSelector('#egx'); };
  await les(); await p.evaluate(() => { E.gt.K0 = E.gt.M[0x9A0A]; E.gt.M[0x9A0A] = 1; }); await p.click('#egx'); await p.waitForFunction(() => /kennt die App nicht/.test(ego.textContent)); assert.equal(await weg(), 0); await p.evaluate(() => { E.gt.M[0x9A0A] = E.gt.K0; });
  // abgelehnt: genau ein Versuch, ehrliche Meldung
  await les(); await p.evaluate(() => { E.gt.nein = true; }); await p.click('#egx'); await p.waitForFunction(() => /nicht bestätigt.*unverändert/.test(ego.textContent)); assert.equal(await weg(), 1); await p.evaluate(() => { E.gt.nein = false; });
  // Bestätigung verloren, aber gelöscht: die Kontrolle zählt, kein zweiter Befehl
  const M = await p.evaluate(() => ({ ...E.gt.M })); await p.evaluate(() => { E.gt.ackWeg = true; }); await p.click('#egx'); await p.waitForFunction(() => /zurückgesetzt und nachgeprüft/.test(ego.textContent)); assert.equal(await weg(), 2); assert.match(await p.textContent('#ego'), /Noch nichts gelernt/); assert.ok(await p.isDisabled('#egx'));
  const [d] = await Promise.all([p.waitForEvent('download'), p.click('#egb')]); assert.match(readFileSync(await d.path(), 'utf8'), /1→2;−0,30/);
  // Verbindung weg nach dem Befehl: Ergebnis unklar, alte Werte bleiben speicherbar
  await p.evaluate(m => { E.gt.ackWeg = false; E.gt.M = m; }, M); await les(); await p.evaluate(() => { E.gt.stumm = true; }); await p.click('#egx'); await p.waitForFunction(() => /Ergebnis unklar/.test(ego.textContent) && document.getElementById('egb'), null, { timeout: 15000 }); assert.equal(await weg(), 3); assert.deepEqual(p.errs, []);
});

test('Getriebe: Live-Werte, Schaltgetriebe, Wechsel zu DME-Messwerten', async () => {
  const p = await open(dme); await bmw(p, 'usb'); await p.click('#egr'); await p.waitForFunction(() => /Kein Getriebesteuergerät gefunden.*Schaltgetriebe/.test(ego.textContent)); assert.ok(await p.isVisible('#oro'));
  await getriebe(p); await p.evaluate(() => { E.gt.S = '71 6F 4F 60 22 82 6B AF 31 31 31 31 6C B6 FF 8A FF 00 2C 09 60 A4 00 69'.split(' ').map(x => parseInt(x, 16)); });
  await p.click('#egl'); await p.waitForFunction(() => /3616/.test(egv.textContent)); const t = await p.textContent('#egv'); assert.match(t, /Turbine3552/); assert.match(t, /Abtrieb2528/); assert.match(t, /Wandlerschlupf64/); assert.match(t, /Gang3/); assert.match(t, /Kühlmittel82/); assert.match(t, /Bordspannung14,0/); assert.match(t, /Notlaufnein/);
  await p.click('#olv'); await p.waitForFunction(() => /3000/.test(olt.textContent)); assert.equal(await p.textContent('#egl'), 'Live-Werte'); const n = await p.evaluate(() => E.glog.length); await p.waitForTimeout(150); assert.equal(await p.evaluate(() => E.glog.length), n);
  await p.click('#egr'); await p.waitForSelector('#egs'); assert.equal(await p.evaluate(() => E.baud), 9600); assert.equal(await p.textContent('#olv'), 'Start'); assert.ok(await p.evaluate(() => E.glog.every(x => x.endsWith('@9600')))); assert.deepEqual(p.errs, []);
});

test('Getriebe: Verlauf bleibt nach Neustart, Vergleich mit letzter Auslesung, ohne Sicherung kein Zurücksetzen', async () => {
  const p = await open(dme); await getriebe(p); await bmw(p, 'usb'); assert.ok(!await p.isVisible('#egh')); const les = async () => { await p.click('#egr'); await p.waitForSelector('#egs'); };
  await les(); assert.doesNotMatch(await p.textContent('#ego'), /geändert/); await les(); assert.equal(await p.locator('#egi button').count(), 1);
  await p.evaluate(() => { E.gt.M[0x9B68] = 6; }); await les(); assert.match(await p.textContent('#ego'), /Ein Wert hat sich geändert seit der letzten Auslesung/); assert.match(await p.textContent('#ego'), /1→2\+0,30−0,300,00/); assert.equal(await p.locator('#egi button').count(), 2);
  // Speicher voll: nichts löschen
  await p.evaluate(() => { E.set = Storage.prototype.setItem; Storage.prototype.setItem = () => { throw new Error('voll'); }; E.gt.M[0x9B69] = 3; }); await p.click('#egx'); await p.waitForFunction(() => /nicht gesichert werden/.test(ego.textContent)); assert.equal(await p.evaluate(() => E.glog.filter(x => x.startsWith('43')).length), 0); await p.evaluate(() => { Storage.prototype.setItem = E.set; });
  await les(); await p.click('#egx'); await p.waitForFunction(() => /zurückgesetzt und nachgeprüft/.test(ego.textContent)); assert.match(await p.textContent('#ego'), /gegenüber dem Stand vor dem Zurücksetzen/);
  // Neustart ohne Verbindung
  await p.reload(); await tab(p, 'd'); await p.click('#egh summary'); assert.equal(await p.locator('#egi button').count(), 3); assert.match(await p.locator('#egi button').first().textContent(), /vor dem Zurücksetzen/); await p.locator('#egi button').first().click(); assert.match(await p.textContent('#egj'), /1→2\+0,30\+0,15/);
  const [d] = await Promise.all([p.waitForEvent('download'), p.click('#egk')]); assert.match(readFileSync(await d.path(), 'utf8'), /1→2;0,30;0,15/);
  await p.evaluate(() => localStorage.setItem('ms43v2_egs', '{kaputt')); await p.reload(); await tab(p, 'd'); assert.ok(!await p.isVisible('#egh')); assert.deepEqual(p.errs, []);
});

test('Getriebe: Fehlerspeicher löschen mit Rückfrage und Kontrolle, Adaptionen bleiben', async () => {
  const p = await open(dme); await getriebe(p); await bmw(p, 'usb'); let ja = false; p.removeAllListeners('dialog'); p.on('dialog', d => ja ? d.accept() : d.dismiss()); const weg = () => p.evaluate(() => E.glog.filter(x => x.startsWith('05')).length), text = r => p.waitForFunction(r => new RegExp(r).test(ego.textContent), r);
  const F = await p.evaluate(() => E.gt.F); const les = async () => { await p.click('#egr'); await p.waitForSelector('#egf'); };
  await les(); await p.click('#egf'); await p.waitForTimeout(80); assert.equal(await weg(), 0); ja = true;
  await p.evaluate(() => { E.gt.S[2] = 5; }); await p.click('#egf'); await text('Auto rollt, nichts verändert'); assert.equal(await weg(), 0); await p.evaluate(() => { E.gt.S[2] = 0; });
  await les(); await p.evaluate(() => { E.gt.nein = true; }); await p.click('#egf'); await text('Löschen nicht bestätigt'); assert.equal(await weg(), 1); await p.evaluate(() => { E.gt.nein = false; E.gt.bleibt = true; });
  await p.click('#egf'); await text('Ein Fehler ist noch da'); assert.equal(await weg(), 2); await p.evaluate(() => { E.gt.bleibt = false; });
  await p.click('#egf'); await text('gelöscht und nachgeprüft'); assert.match(await p.textContent('#ego'), /Fehlerspeicher des Getriebes ist leer.*Schaltdruckbis \+0,60 bar/); assert.equal(await p.locator('#egf').count(), 0); assert.equal(await p.evaluate(() => E.glog.filter(x => x.startsWith('43')).length), 0);
  await p.click('#egh summary'); await p.locator('#egi button').last().click(); assert.match(await p.textContent('#egj'), /Klemme 30/);
  await p.evaluate(f => { E.gt.F = f; }, F); await les(); await p.evaluate(() => { E.gt.stumm = true; }); await p.click('#egf'); await p.waitForFunction(() => /Ergebnis unklar/.test(ego.textContent), null, { timeout: 15000 }); assert.doesNotMatch(await p.textContent('#ego'), /ist leer/); assert.deepEqual(p.errs, []);
});

const drehe = (p, n) => p.evaluate(n => { E.m[0] = n >> 8; E.m[1] = n & 255; }, n);

test('Motorsteuerung ohne Patch: Messwerte mit Zündwinkel je Zylinder, Fehler löschen mit Kontrolle', async () => {
  const p = await open(dme); await p.evaluate(() => { E.patch = false; }); await bmw(p, 'usb'); await drehe(p, 3000); await p.click('#olv'); await p.waitForFunction(() => /3000/.test(olt.textContent)); const t = await p.textContent('#olt');
  assert.match(t, /Klopfen max\.3\.0/); assert.match(t, /Klopfen Zyl\. 33\.0/); assert.match(t, /Last499/); assert.match(t, /Öl87/); assert.match(t, /Luftdruck1007/); assert.match(t, /Lambdaregler B10\.0/); assert.match(t, /VANOS Einlass120\.0/);
  await p.click('#olr'); await p.waitForFunction(() => /Aufnahme[1-9]/.test(olt.textContent)); await Promise.all([p.waitForEvent('download'), p.click('#olv')]); assert.ok(await p.isVisible('#okl')); await p.waitForFunction(() => E.baud === 9600);
  await p.evaluate(() => { E.zw = null; }); await p.click('#olv'); await p.waitForFunction(() => /Zündwinkel Zyl\. 1/.test(olt.textContent)); assert.doesNotMatch(await p.textContent('#olt'), /Klopfen/); await p.click('#olv'); await p.waitForFunction(() => E.baud === 9600);
  const weg = () => p.evaluate(() => E.log.filter(x => x.startsWith('05@')).length); await p.click('#ocl'); await p.waitForFunction(() => /Motor läuft, nichts gelöscht/.test(ofl.textContent)); assert.equal(await weg(), 0);
  await drehe(p, 0); await p.evaluate(() => { E.bleibt = true; }); await p.click('#ocl'); await p.waitForFunction(() => /3 Fehler sind noch da/.test(ofl.textContent)); await p.evaluate(() => { E.bleibt = false; }); await p.click('#ocl'); await p.waitForFunction(() => /gelöscht und nachgeprüft.*P0102/.test(ofl.textContent)); assert.equal(await weg(), 2); assert.deepEqual(p.errs, []);
});

test('Motor-Check: Lernwerte deuten, zurücksetzen und nachprüfen', async () => {
  const p = await open(dme); await bmw(p, 'usb'); const setz = (a1, f1, a2, f2, an = 1) => p.evaluate(([a, an]) => { const r = [a[0] / .004 + 32768, a[1] / .001526 + 32768, a[2] / .004 + 32768, a[3] / .001526 + 32768].map(Math.round); E.g91 = [an, ...r.flatMap(x => [x >> 8, x & 255]), 1, 1]; }, [[a1, f1, a2, f2], an]);
  const pruef = async r => { await p.click('#omc'); await p.waitForFunction(r => new RegExp(r).test(omo.textContent), r); await p.waitForSelector('#oms'); return p.textContent('#omo'); };
  await setz(.05, 2, -.03, 1.5); assert.match(await pruef('Gemisch in Ordnung'), /Oktan-Anpassung50 %/); await setz(.35, 2, .3, 1); await pruef('Verdacht auf Falschluft'); await setz(.05, 9.5, .02, 9); await pruef('Bei Fahrt zu mager'); await setz(.05, -7, .02, -6); await pruef('Bei Fahrt zu fett');
  await setz(.02, 2, .4, 3); await pruef('Nur eine Bank auffällig'); await setz(.499, 12, .5, 12); assert.match(await pruef('überall zu mager'), /steht am Anschlag/); await setz(0, 0, 0, 0); await pruef('Alles auf Null'); await setz(0, 0, 0, 0, 0); await pruef('Noch keine Lernwerte');
  await setz(.35, 2, .3, 1); await p.click('#omb details:has(#orr) summary'); await drehe(p, 700); await p.click('[data-r=lam]'); await p.waitForFunction(() => /Motor läuft/.test(orr.textContent)); assert.ok(await p.evaluate(() => !E.log.some(x => x.startsWith('43'))));
  await drehe(p, 0); await p.click('[data-r=lam]'); await p.waitForFunction(() => /Gemisch zurückgesetzt.*Vorher: Leerlauf 0,35/.test(orr.textContent)); await p.click('[data-r=ll]'); await p.waitForFunction(() => /Leerlauf zurückgesetzt/.test(orr.textContent)); assert.deepEqual(await p.evaluate(() => E.log.filter(x => x.startsWith('43'))), ['430400@9600', '430200@9600']); assert.deepEqual(p.errs, []);
});

test('Bauteile testen: nur bei stehendem Motor, wird immer ausgeschaltet, Ablehnung und Abbruch', async () => {
  const p = await open(dme); await bmw(p, 'usb'); await p.click('#omb details:has(#obt) summary'); const tipp = n => p.click(`#obt button:has-text("${n}")`), text = r => p.waitForFunction(r => new RegExp(r).test(oba.textContent), r, { timeout: 15000 });
  await drehe(p, 700); await tipp('DISA'); await text('Motor läuft'); assert.ok(await p.evaluate(() => !E.log.some(x => x.startsWith('22')))); await drehe(p, 0);
  await tipp('Zyl. 3'); await text('Zyl. 3 getestet'); assert.deepEqual(await p.evaluate(() => E.log.filter(x => /^2[23]/.test(x))), ['22B35D0A@9600', '23B3@9600']); assert.deepEqual(await p.evaluate(() => E.an), {});
  await tipp('Benzinpumpe'); await text('Benzinpumpe läuft'); await p.waitForFunction(() => E.an['84'] === 'FF'); await p.click('#osp'); await text('Benzinpumpe gestoppt'); assert.deepEqual(await p.evaluate(() => E.an), {});
  await p.evaluate(() => { E.st = 1; }); await tipp('Leerlaufsteller'); await text('nicht angesteuert'); await p.evaluate(() => { E.st = 0; E.kennt = ['8A']; }); await tipp('Abgasklappe'); await text('gibt es an diesem Auto nicht');
  await p.evaluate(() => { E.klebt = true; }); await tipp('Zyl. 1'); await text('Ausschalten nicht bestätigt.*Zündung ausschalten'); assert.deepEqual(p.errs, []);
});

test('VANOS-Test und Laufruhe: Bedingungen, Messung, Vergleich, immer beendet', async () => {
  const p = await open(dme); await bmw(p, 'usb'); await p.click('#omb details:has(#ovt) summary'); const text = (i, r) => p.waitForFunction(([i, r]) => new RegExp(r).test(document.getElementById(i).textContent), [i, r], { timeout: 15000 });
  await p.click('#ovt'); await text('ovo', 'Motor läuft nicht'); await drehe(p, 700); await p.evaluate(() => { E.m[11] = 100; }); await p.click('#ovt'); await text('ovo', 'Öl noch zu kalt'); await p.evaluate(() => { E.m[11] = 170; });
  await p.click('#ovt'); await text('ovo', 'etwas Gas geben'); await drehe(p, 1300); await text('ovo', 'VANOS verstellt'); assert.match(await p.textContent('#ovo'), /Heute250 ms220 ms310 ms220 ms/); assert.deepEqual(await p.evaluate(() => E.log.filter(x => x.startsWith('22'))), ['22A0A046@9600', '22A13678@9600']);
  await p.evaluate(() => { E.vt = 5; }); await p.click('#ovt'); await text('ovo', 'vom Steuergerät beendet'); assert.ok(await p.evaluate(() => E.log.includes('23A0@9600'))); await p.evaluate(() => { E.vt = 0; }); await p.click('#ovt'); await p.waitForFunction(() => ovo.querySelectorAll('tr').length === 3, null, { timeout: 15000 });
  await p.click('#omr'); await text('omo', 'Leerlauf laufen'); await drehe(p, 700); await p.click('#omr'); await text('omo', 'läuft gleichmäßig'); await p.evaluate(() => { E.au[2] = 7; E.lu[2] = 900; }); await p.click('#omr'); await text('omo', 'Zylinder 3 auffällig.*zählt Aussetzer'); assert.equal(await p.evaluate(() => E.log.filter(x => x.startsWith('2305')).length), 2); assert.deepEqual(p.errs, []);
});

test('Cockpit und Kennfeld live: Werte, Warnstufen, Auswahl bleibt, Cursor im richtigen Feld', async () => {
  ein = true; try {
  const p = await open(dme); await loadBin(p); await p.evaluate(() => { E.patch = false; }); await bmw(p, 'usb'); assert.ok(await p.isDisabled('#olc')); await drehe(p, 3000); await p.click('#olv'); await p.waitForFunction(() => /3000/.test(olt.textContent)); await p.click('#olc');
  await p.waitForFunction(() => /3000/.test(ckg.textContent)); const t = await p.textContent('#ckg'); assert.match(t, /Öl · °C87warm/); assert.match(t, /Klopfen max\. · °3,0Klopfen/); assert.equal(await p.locator('.ckt').count(), 6);
  await p.selectOption('#ckg .ckt >> nth=0 >> select', 'Luftdruck'); await p.waitForFunction(() => /Luftdruck/.test(ckg.children[0].children[0].textContent)); await p.evaluate(() => { E.m[11] = 235; }); await p.waitForFunction(() => /zu heiß/.test(ckg.children[1].textContent) && ckg.children[1].className.includes(' e'));
  assert.equal(await p.evaluate(() => appBack()), true); assert.ok(!await p.isVisible('#ckp')); assert.deepEqual(await p.evaluate(() => [COCKPIT.stufe('Batterie', 12.4, 0)[0], COCKPIT.stufe('Batterie', 12.4, 800)[0], COCKPIT.stufe('Kühlmittel', 97, 0)[0], COCKPIT.stufe('Kühlmittel', 116, 0)[0]]), ['', 'e', '', 'e']);
  await p.evaluate(() => { const m = maps.find(m => m.t === 'ip_iga_ron_98_pl_ivvt__n__maf'); for (const a of [m.X, m.Y]) for (let i = 0; i < a.n; i++) for (const B of [O, W]) { const v = a.u === 'rpm' ? 500 + 350 * i : Math.round((40 + 45 * i) / .0211947), o = a.o - base; if (a.b === 1) B[o + i] = Math.min(255, a.u === 'rpm' ? v / 32 : (40 + 45 * i) / 5.447); else { B[o + 2 * i] = v & 255; B[o + 2 * i + 1] = v >> 8; } } });
  await p.evaluate(() => pick(maps.findIndex(m => m.t === 'ip_iga_ron_98_pl_ivvt__n__maf'))); await p.waitForSelector('#tb td.lc'); assert.match(await p.textContent('#lvk'), /Live: 3000 U\/min, 499 mg\/Hub/);
  assert.ok(await p.evaluate(() => { const i = +document.querySelector('#tb td.lc').dataset.i, m = cur, d = (a, k, n, v) => { const x = Array.from({ length: n }, (_, j) => Math.abs(lab(a, j, W) - v)); return x[k] === Math.min(...x); }; return d(m.X, i % m.c, m.c, m.X.u === 'rpm' ? 3000 : 499.4) && d(m.Y, Math.floor(i / m.c), m.r, m.Y.u === 'rpm' ? 3000 : 499.4); }));
  await tab(p, 'd'); await p.click('#olv'); await p.waitForFunction(() => E.baud === 9600); await tab(p, 'k'); assert.equal(await p.locator('#tb td.lc').count(), 0); assert.ok(!await p.isVisible('#lvk')); assert.deepEqual(p.errs, []);
  } finally { ein = false; }
});

test('Luftmassenmesser-Abgleich: findet Abweichung, ändert nur den gemessenen Bereich, rät bei Defekt ab', async () => {
  ein = true; try {
  const p = await open(); await loadBin(p); await p.evaluate(() => { for (let i = 0; i < 256; i++) for (const B of [O, W]) { const v = Math.round(64 * (i / 8 + (i / 255) ** 2 * 780)); B[0x70EC6 + 2 * i] = v & 255; B[0x70EC7 + 2 * i] = v >> 8; } }); const setz = (l, b2 = 0) => p.evaluate(([l, b2]) => { localStorage.setItem('ms43v2_gemisch', JSON.stringify({ t: Date.now(), f: [2, 2] })); const R = ['Zeit (s);Drehzahl (U/min);Luftmasse (kg/h);Lambdaregler B1 (%);Lambdaregler B2 (%);Kühlmittel (°C)']; let z = 0; for (const m of [30, 50, 100, 180]) for (let i = 0; i < 80; i++) R.push([z += .2, 2000, m, l + (i % 2 ? .5 : -.5), l + b2, 90].join(';')); for (let i = 0; i < 80; i++) R.push([z += .2, 5000, 500, 0, 0, 90].join(';')); window.LMFAHRT(R.join('\n')); }, [l, b2]);
  await setz(3); assert.match(await p.textContent('#lmo'), /weicht bis \+5,0 % ab/); assert.doesNotMatch(await p.textContent('#lmo'), /500 kg/); await p.click('#lmb'); await p.waitForFunction(() => /Kennlinie angepasst/.test(lmo.textContent));
  const r = await p.evaluate(() => { const m = maps.find(x => x.t === 'id_maf_tab__v_maf'), a = Array.from({ length: 256 }, (_, i) => [P(O, m, i), P(W, m, i)]); let n = 0; for (let i = 0; i < W.length; i++) if (W[i] !== O[i]) n++; return { q: [40, 100, 170, 400].map(v => { const x = a.reduce((b, c) => Math.abs(c[0] - v) < Math.abs(b[0] - v) ? c : b); return x[1] / x[0]; }), mono: a.every((x, i) => !i || x[1] >= a[i - 1][1]), n }; });
  for (const i of [0, 1, 2]) assert.ok(Math.abs(r.q[i] - 1.05) < .004, r.q.join()); assert.equal(r.q[3], 1); assert.ok(r.mono);
  await setz(14); assert.match(await p.textContent('#lmo'), /zu groß für einen Abgleich/); assert.equal(await p.locator('#lmb').count(), 0); await setz(2, 12); assert.match(await p.textContent('#lmo'), /Bänke laufen auseinander/); await setz(-1.5); assert.match(await p.textContent('#lmo'), /Kennlinie passt/);
  await p.evaluate(() => { localStorage.removeItem('ms43v2_gemisch'); window.LMFAHRT('a;b;c\n1;2;3\n1;2;3\n1;2;3'); }); assert.match(await p.textContent('#lmo'), /passt nicht/); assert.deepEqual(p.errs, []);
  } finally { ein = false; }
});

test('Übrige Steuergeräte: Fehler, leer, unklar, nicht eingebaut; nur Lesebefehle', async () => {
  const p = await open(dme); await p.evaluate(() => { E.mod = { 0x56: [2, 6, 1, 0, 200, 1, 0], 0x5B: [0], 0x80: [3, 1], 0xA4: 'nein' }; }); await bmw(p, 'usb'); await p.click('#odr'); await p.waitForSelector('#ods', { timeout: 20000 }); const t = await p.textContent('#odo');
  assert.match(t, /ABS \/ ASC \/ DSC2 Fehler.*Raddrehzahlsensor vorne rechts.*Code 6 \(0x06\).*Code 200 \(0xC8\)/); assert.match(t, /Keine Fehler: Klimaanlage/); assert.match(t, /Antwort nicht verstanden: Airbag, Kombiinstrument/); assert.match(t, /keine Antwort: Lichtmodul/);
  const [d] = await Promise.all([p.waitForEvent('download'), p.click('#ods')]); assert.match(readFileSync(await d.path(), 'utf8'), /Kombiinstrument: nicht lesbar {2}\[03 01\]/); assert.ok(await p.evaluate(() => E.glog.every(x => /^(00|04)@9600$/.test(x)))); assert.deepEqual(p.errs, []);
});

// Getriebe-BIN mit BMW-Werten für die Schaltpunkte in D; Tabellen bewusst um 2 Bytes gegenüber der Alpina-Software verschoben
const getriebeBin = (teil = false, v = 0x7120C) => { const B = Buffer.alloc(524288, 0xFF), crc = (a, b) => { let c = 0; for (let i = a; i < b; i++) { c ^= B[i] << 8; for (let k = 0; k < 8; k++) c = (c & 0x8000 ? c << 1 ^ 0x1021 : c << 1) & 0xFFFF; } return c; };
  const ax = [0, 46, 83, 121, 160, 198, 203, 243, 244, 254, 255], st = [[14, 25, 39, 64, 12, 20, 34, 56], [15, 28, 43, 66, 12, 20, 34, 56], [17, 30, 46, 68, 12, 20, 36, 58], [21, 40, 60, 98, 12, 21, 40, 62], [26, 51, 79, 130, 12, 23, 43, 80], [33, 65, 100, 165, 14, 30, 60, 120], [34, 66, 102, 168, 15, 31, 62, 124], [42, 80, 120, 190, 22, 45, 80, 150], [42, 80, 120, 190, 22, 45, 80, 150], [44, 84, 124, 194, 24, 49, 88, 160], [44, 95, 137, 200, 41, 86, 129, 189]];
  for (let k = 0; k < 16; k++) { const o = v + k * 0x70; B.set([0, 8, 0, 11, 1, 2, 3, 4, 5, 6, 7, 8, ...ax, ...st.flat()], o); }
  B.set([0, 0x7E], 0x7096C); for (let p = 0; p < 4; p++) B.set([11, 4, 1, 2, 3, 0], 0x7096E + 6 * p); B.set([0, 5, 8, 9, 10, 11], 0x7096E + 66);
  const w = 0x71994; B.set([0, 30, 0, 9, ...Array(30).keys(), 0, 5, 46, 59, 72, 224, 230, 240, 255], w); for (let r = 0; r < 9; r++) for (let g = 0; g < 10; g++) { const z = [[62, 71, 90], [62, 71, 137], [71, 81, 90], [62, 71, 81]][g] || [50, 60, 80]; B.set(z.map(x => r < 4 ? Math.round(x * .6) : x), w + 43 + r * 30 + 3 * g); }
  { const z = { 0: [25, 113, 200, 35, 55, 85, 68, 74, 81, 50, 62, 70, 42, 54, 62], 4: [25, 113, 200, 25, 55, 85, 50, 63, 75, 44, 56, 66, 36, 43, 53], 7: [25, 113, 200, 35, 55, 85, 50, 51, 53, 43, 44, 46, 38, 39, 40], 10: [25, 113, 200, 35, 55, 85, 60, 63, 64, 46, 50, 50, 40, 42, 45] }; for (let i = 0; i < 18; i++) B.set([0, 3, 0, 3, ...(z[i] || [25, 75, 125, 38, 60, 100, 65, 65, 65, 55, 55, 55, 45, 45, 45])], 0x7B708 + 20 * i); }
  for (const [i, o] of [0, 0x66, 0x1B4, 0x31E, 0x488].entries()) B.set([0, 8, 0, 10, 31, 54, 78, 100, 125, 156, 188, 219, 30, 40, 50, 58, 66, 74, 82, 90, 100, 125, ...Array.from({ length: 80 }, (_, j) => 25 + 8 * (j >> 3) + (j & 7) + i)], 0x78310 + o);
  for (const [a, b, z] of [[0, 0x4400, 0x5FFE], [0x8000, 0x6FF7C, 0x6FFFE], [0x70000, 0x7FFCE, 0x7FFFE]]) B.writeUInt16BE(crc(a, b), z); return teil ? B.subarray(0x70000) : B; };

test('Getriebe abstimmen: Tabellen am Aufbau erkannt, Regler, Einzelwert, Prüfung, Checksumme, bleibt gespeichert', async () => {
  const p = await open(), G = getriebeBin(); assert.equal(await p.evaluate(() => GTR.crc(new TextEncoder().encode('123456789'), 0, 9)), 0x31C3); await tab(p, 'g'); const lade = async (b, n = 'egs.bin') => p.setInputFiles('#gtf', { name: n, mimeType: 'application/octet-stream', buffer: b });
  const kap = Buffer.from(G); kap[0x71300] ^= 1; await lade(kap); await p.waitForFunction(() => /Checksumme der Kennfelder stimmt nicht/.test(gte.textContent)); await lade(Buffer.alloc(524288)); await p.waitForFunction(() => /Keine Schalttabellen/.test(gte.textContent)); await lade(Buffer.alloc(99)); await p.waitForFunction(() => /Falsche Dateigröße/.test(gte.textContent));
  await lade(G); await p.waitForSelector('#gh'); assert.deepEqual(await p.evaluate(() => { const L = gtrTest().L; return [L.n, L.m, L.g, L.ok]; }), ['GS8.60.4', 0x7120C, [4, 1, 2, 3], true]); assert.match(await p.textContent('#gtb'), /33 %1990192020702180/); assert.ok(await p.isDisabled('#gsv'));
  const zieh = (i, v) => p.evaluate(([i, v]) => { const e = document.getElementById(i); e.value = v; e.dispatchEvent(new Event('input')); e.dispatchEvent(new Event('change')); }, [i, v]);
  await zieh('gh', -10); const r1 = await p.evaluate(() => { const { O, W, L } = gtrTest(), z = (B, k, r) => Array.from({ length: 8 }, (_, c) => B[GTR.zelle(L, k, r, c)]); return { a: z(W, 14, 4), b: z(W, 6, 4), s: z(W, 11, 4), o: z(O, 14, 4) }; }); assert.deepEqual(r1.a.slice(0, 4), [23, 46, 71, 117]); assert.deepEqual(r1.b, r1.a); assert.deepEqual(r1.s, r1.o);
  // alle Reglerstellungen bleiben fahrbar
  assert.deepEqual(await p.evaluate(() => { const { O, L } = gtrTest(), F = []; for (let h = -25; h <= 25; h += 5) for (let z = -25; z <= 25; z += 5) for (const w of [-30, 0, 20]) { const W = GTR.rechne(O, L, { D: { h, z, x: {} }, S: { h, z, x: {} }, w }); for (const e of GTR.pruef(O, W, L)) if (e[0] === 'e') F.push([h, z, e[1]]); for (const g of L.g) for (let r = 0; r < L.w.r; r++) { const q = L.w.d + 30 * r + 3 * g - 3; if (!(W[q] < W[q + 1] && W[q + 1] < W[q + 2])) F.push(['w', w, g, r]); } } return F.slice(0, 5); }), []);
  await p.click('#gtz summary'); await p.click('#gtb td[data-z="4,1"]'); await p.click('#gtb [data-d="1"]'); assert.equal(await p.evaluate(() => { const { W, L } = gtrTest(); return W[GTR.zelle(L, 14, 4, 1)]; }), 47); await p.click('#gei [data-e=k]'); assert.match(await p.textContent('#gtb'), /km\/h/);
  for (let i = 0; i < 40; i++) await p.click('#gtb [data-d="-1"]'); assert.match(await p.textContent('#gtb'), /pendeln/); assert.ok(await p.isDisabled('#gsv')); for (let i = 0; i < 40; i++) await p.click('#gtb [data-d="1"]'); await zieh('gwr', -15); assert.ok(await p.isEnabled('#gsv'));
  const [d] = await Promise.all([p.waitForEvent('download'), p.click('#gsv')]); assert.equal(d.suggestedFilename(), 'egs_getunt.bin'); const S = readFileSync(await d.path()); assert.equal(S.length, 524288); const geaendert = [...S.keys()].filter(i => S[i] !== G[i]); assert.ok(geaendert.length > 100 && geaendert.every(i => i >= 0x7120C && i < 0x71B00 || i >= 0x7FFFE)); assert.equal(await p.evaluate(b => GTR.lies(Uint8Array.from(atob(b), c => c.charCodeAt(0))).ok, S.toString('base64')), true);
  await p.reload(); await p.waitForFunction(() => window.gtrTest?.().O); assert.equal(await p.evaluate(() => { const { W, L } = gtrTest(); return W[GTR.zelle(L, 14, 4, 1)]; }), 47); assert.ok(await p.evaluate(() => !O));
  await tab(p, 'g'); await p.click('#gor'); assert.ok(await p.isDisabled('#gsv')); await p.click('#gzu'); await lade(getriebeBin(true), 'teil.bin'); await p.waitForSelector('#gh'); assert.match(await p.textContent('#gtb'), /GS8\.60\.4 \(Teil\)/); assert.deepEqual(p.errs, []);
});

// MS42-BIN mit echtem Aufbau der Prüfsummen-Tabellen
const bin42 = (mot = '6') => { const B = Buffer.alloc(524288, 0), t = (o, r) => { B[o + 2] = r.length; r.forEach(([a, b], i) => { B.writeUInt32LE(a, o + 4 + 8 * i); B.writeUInt32LE(b, o + 8 + 8 * i); }); }; for (let i = 0; i < B.length; i++) B[i] = i * 7 + (i >> 8) & 255; B.write('91c6' + mot + '22g0110C6', 0x48000); B.write('0110C6', 0x48042);
  const R = [[0x3C24, 0x3FE6, [[0, 0x3C00]]], [0x4FEE0, 0x4800C, [[0x48000, 0x4F843]]], [0x50306, 0x50032, [[0x50010, 0x50300], [0x51000, 0x60000]]]]; for (const [o, , r] of R) t(o, r);
  for (const [o, s, r] of R) { let c = B.readUInt16LE(s); for (const [a, b] of r) for (let i = a; i <= b; i++) { c ^= B[i]; for (let k = 0; k < 8; k++) c = c & 1 ? c >> 1 ^ 0xA001 : c >> 1; } B.writeUInt16LE(c, o); } return B; };

test('MS42: erkannt, Kennfelder eingebaut, Checksummen, Teil-BIN, Getriebe-BIN öffnet getrennt', async () => {
  ein = true; try { const p = await open(), lade = async (b, n) => { await p.setInputFiles('#fb', { name: n, mimeType: 'application/octet-stream', buffer: b }); await p.waitForFunction(n => FN === n && !xlauf && maps.some(m => !m.pl), n); };
    for (const [k, m] of [['6', 'M52TUB28'], ['2', 'M52TUB25'], ['w', 'M52TUB20']]) { await lade(bin42(k), k + '.bin'); assert.deepEqual(await p.evaluate(() => [bsw(), engine().n, check(O).map(x => x.ok).join()]), ['0110C6', m, 'true,true,true']); }
    assert.ok(await p.evaluate(() => { const m = maps.find(x => x.t === 'ip_iga_ron_98_pl_ivvt__n__maf'), f = maps.find(x => x.t === 'ip_ti_fl__n'); return m.X.u === LU && m.Y.u === 'rpm' && f.c === 1 && f.Y.u === 'rpm' && !maps.some(x => x.t === 'id_n_max_mt__gear'); })); assert.ok(!await p.isVisible('#lic'));
    assert.deepEqual(await p.evaluate(() => { W[0x4E700] ^= 5; const c = fix(W), n = [...c.keys()].filter(i => c[i] !== O[i]); return [check(W).filter(x => !x.ok).length, check(c).every(x => x.ok), n.every(i => i === 0x4E700 || i === 0x4FEE0 || i === 0x4FEE1)]; }), [1, true, true]);
    await tab(p, 'p'); await p.waitForFunction(() => /für MS42/.test(document.getElementById('pn2').textContent)); await lade(bin42().subarray(0x48000, 0x50000), 'teil.bin'); assert.deepEqual(await p.evaluate(() => [bsw(), base, check(O).length, check(O)[0].ok, fix(W).length]), ['0110C6', 0x48000, 1, true, 32768]);
    await p.setInputFiles('#fb', { name: 'egs.bin', mimeType: 'application/octet-stream', buffer: getriebeBin() }); await p.waitForSelector('#gka'); assert.deepEqual(await p.evaluate(() => [FN, bsw(), O.length]), ['teil.bin', '0110C6', 32768]);
    await p.reload(); await p.waitForFunction(() => window.TAB && maps.some(m => !m.pl)); assert.deepEqual(await p.evaluate(() => [bsw(), base]), ['0110C6', 0x48000]); assert.deepEqual(p.errs, []);
  } finally { ein = false; }
});

test('Getriebe GS20: nur Fehlerspeicher, nichts wird verändert', async () => {
  const p = await open(dme); await getriebe(p); await p.evaluate(() => { E.gt.M = {}; E.gt.F = [2, 0x30, 0x81, 3, 40, 1, 2, 3, 0x30, 0x39, ...Array(10).fill(0), 0x3D, 0x2C, 1, 5, ...Array(15).fill(0)]; }); await bmw(p, 'usb'); await p.click('#egr'); await p.waitForFunction(() => /vermutlich GS20/.test(ego.textContent)); const t = await p.textContent('#ego');
  assert.match(t, /liegt gerade anWandlerkupplung: zu viel Schlupf.*Häufigkeit 3 · unplausibel · bei 123\.450 km/); assert.match(t, /Getriebeöl gealtert.*Bereich überschritten/); assert.equal(await p.locator('#egf,#egx').count(), 0); assert.ok(await p.evaluate(() => E.glog.every(x => /^(00|04|0604)/.test(x)))); assert.deepEqual(p.errs, []);
});

test('MS42 am Kabel: Fehler lesen (auch über mehrere Pakete), löschen, Kennfelder auslesen, Rest wird abgelehnt', async () => {
  const p = await open(dme), k = bin42().subarray(0x48000, 0x50000); await p.evaluate(k => { E.k42 = k; }, [...k]); await bmw(p, 'usb'); assert.match(await p.textContent('#oin'), /MotorsteuerungMS42 · 0110C6Getriebekeine Antwort/); assert.ok(await p.isVisible('#omc') && await p.isVisible('#olv') && !await p.isVisible('#omr') && !await p.isVisible('#obt') && !await p.isVisible('#ovt'));
  await p.evaluate(k => { E.k42 = k; E.m = Array(34).fill(0); const r = (c, s, n) => [c, s, n, 0, 0, 0, 0, 0, 0, 0]; E.F42 = [r(0x53, 0x44, 3), r(0xD3, 0x82, 1), ...Array.from({ length: 13 }, (_, i) => r(0xE3 + i, 0, 1))]; }, [...k]);
  await p.click('#oro'); await p.waitForSelector('#orp'); const t = await p.textContent('#ofl');
  assert.match(t, /15 Fehler im Speicher/); assert.match(t, /BMW 83liegt gerade anKurbelwellensensor.*BMW-Code 83 \(0x53\) · kein Signal · Häufigkeit 3/); assert.match(t, /BMW 211sporadisch, gerade nicht daLeerlaufsteller mechanisch fest.*klemmt geschlossen/); assert.ok(await p.evaluate(() => E.log.some(x => x.startsWith('040D@'))));
  await p.evaluate(() => { E.m[0] = 3; }); await p.click('#ocl'); await p.waitForFunction(() => /Motor läuft/.test(document.body.textContent)); assert.ok(await p.evaluate(() => !E.log.some(x => x.startsWith('05@'))));
  await p.evaluate(() => { E.m[0] = 0; }); await p.click('#ocl'); await p.waitForFunction(() => /gelöscht und nachgeprüft/.test(ofl.textContent));
  await p.evaluate(() => { const w = v => [v >> 8, v & 255]; E.g91 = [...w(Math.round(131.372 / .004)), ...w(Math.round(52 / .00152587890625)), ...w(Math.round(131.402 / .004)), ...w(32768), 1, 1]; E.k42ig = [136, 136, 142, 136, 136, 136]; const m = E.m; [...w(3000)].forEach((x, i) => m[i] = x); m[2] = 50; m[3] = m[4] = 100; m[5] = 4; m[6] = 0; m[7] = 96; m[8] = 184; m[9] = 180; m[10] = 150; m[11] = 136; m[12] = 7; m[13] = 208; m[18] = 160; m[19] = 120; m[20] = 135; m[21] = m[23] = 128; m[29] = 0x5C; m[30] = 0x29; });
  await p.click('#omc'); await p.waitForFunction(() => /Verdacht auf Falschluft/.test(omo.textContent)); assert.match(await p.textContent('#omo'), /Leerlauf \(ms\)\+0,30\+0,33/); assert.ok(!/VANOS|Oktan/.test(await p.textContent('#omo')));
  await p.click('#olv'); await p.waitForFunction(() => /Drehzahl3000/.test(olt.textContent)); const L = await p.textContent('#olt'); for (const x of [/Last500 mg/, /Klopfen max\.2[.,]3/, /Luftmasse256 kg/, /Drosselklappe46[.,]9/, /Lambdaregler B10[.,]0/, /Einspritzzeit B18[.,]00/, /Kühlmittel90 /, /Öl95 /, /Ansaugluft24 /, /Batterie13[.,]8/, /Tempo50/, /VANOS Einlass120/, /VANOS Auslass-105/]) assert.match(L, x); await p.click('#olv');
  await p.evaluate(() => { E.m[0] = E.m[1] = E.m[2] = 0; }); await p.evaluate(() => { document.querySelector('[data-r=lam]').closest('details').open = true; }); await p.click('[data-r=lam]'); await p.waitForFunction(() => /Gemisch zurückgesetzt/.test(orr.textContent));
  await p.click('#obl'); await p.waitForSelector('#obs'); assert.match(await p.textContent('#obr'), /Vollständig ausgelesenSoftware 0110C6 · 32 KB · Checksummen gültig/); const [d] = await Promise.all([p.waitForEvent('download'), p.click('#obs')]); assert.match(d.suggestedFilename(), /^MS42_0110C6_Kennfelder_/); assert.deepEqual(readFileSync(await d.path()), k);
  assert.ok(await p.evaluate(() => E.log.every(x => !/^(22|9101|0BB0|0B90|0B92)/.test(x) && (!x.startsWith('43') || x.startsWith('430400'))))); assert.deepEqual(p.errs, []);
});

test('Beim Verbinden werden Motorsteuerung und Getriebe erkannt', async () => {
  const p = await open(dme); await getriebe(p); await p.evaluate(() => { E.kal = Array(65536).fill(0); [...'430069'].forEach((c, i) => { E.kal[0x42 + i] = c.charCodeAt(0); }); }); await bmw(p, 'usb');
  assert.match(await p.textContent('#oin'), /MotorsteuerungMS43 · 430069GetriebeGS8\.60\.\d/); assert.ok(await p.isVisible('#omb') && await p.isVisible('#olv')); assert.ok(await p.evaluate(() => E.log.concat(E.glog).every(x => /^(00@|06)/.test(x)))); assert.deepEqual(p.errs, []);
});

test('Getriebe: Kennfelder auslesen, sichern, zum Abstimmen öffnen, Sperre und Fehler', async () => {
  const p = await open(dme), k = getriebeBin(true); await getriebe(p); await bmw(p, 'usb'); await p.click('#ekk'); await p.waitForFunction(() => /gibt die Kennfelder nicht heraus/.test(ego.textContent));
  await p.evaluate(k => { E.gt.kal = k; E.gt.kb = 0x70000; E.gt.art = '6'; }, [...k]); await p.click('#ekk'); await p.waitForSelector('#eka'); assert.match(await p.textContent('#ego'), /Vollständig ausgelesenGS8\.60\.4 · 64 KB · Checksumme gültig/);
  const [d] = await Promise.all([p.waitForEvent('download'), p.click('#eku')]); assert.match(d.suggestedFilename(), /^EGS_GS8\.60\.4_Kennfelder_/); assert.deepEqual(readFileSync(await d.path()), k);
  await p.click('#eka'); await p.waitForSelector('#gh'); assert.ok(await p.isVisible('#gh')); assert.match(await p.textContent('#gtb'), /GS8\.60\.4 \(Teil\)/);
  await tab(p, 'd'); await p.evaluate(() => { E.gt.kal[0x1300] ^= 1; }); await p.click('#ekk'); await p.waitForFunction(() => /nicht verwendbar/.test(ego.textContent)); assert.equal(await p.locator('#eka').count(), 0);
  assert.ok(await p.evaluate(() => E.glog.every(x => /^(00|04|060)/.test(x) && x.endsWith('@9600')))); assert.deepEqual(p.errs, []);
});

test('Getriebe: Schaltzeit unter Last und Wandler-Regler wirken, Grenzen, sonst nichts verändert', async () => {
  const p = await open(), G = getriebeBin(true); await tab(p, 'g'); await p.setInputFiles('#gtf', { name: 't.bin', mimeType: 'application/octet-stream', buffer: G }); await p.waitForSelector('#gtr');
  const zieh = (id, v) => p.evaluate(([id, v]) => { const e = document.querySelector('#gtb #' + id); e.value = v; e.dispatchEvent(new Event('input')); e.dispatchEvent(new Event('change')); }, [id, v]);
  assert.equal(await p.evaluate(() => gtrTest().L.t), 0xB708); await zieh('gtr', -25); const t = i => p.evaluate(i => [...gtrTest().W.subarray(0xB708 + 20 * i + 10, 0xB708 + 20 * i + 19)], i);
  assert.deepEqual(await t(4), [50, 63, 75, 39, 49, 58, 30, 32, 40]); assert.deepEqual(await t(7), [50, 51, 53, 38, 39, 40, 30, 30, 30]); assert.deepEqual(await t(10), [60, 63, 64, 40, 44, 44, 30, 32, 34]); assert.deepEqual(await t(0), [68, 74, 81, 50, 62, 70, 42, 54, 62]);
  assert.equal(await p.evaluate(() => { const { O, W } = gtrTest(); return W.filter((v, i) => v !== O[i] && (i < 0xB708 + 90 || i > 0xB708 + 219)).length; }), 0); assert.match(await p.textContent('#gtb'), /Vollgas, mittlere Drehzahl0,32 s0,43 s/);
  await zieh('gtr', 0); assert.ok(await p.isDisabled('#gsv')); await zieh('gwr', -20); assert.ok(await p.evaluate(() => { const { O, W, L } = gtrTest(); const n = [...W.keys()].filter(i => W[i] !== O[i]); return n.length > 20 && n.every(i => i >= L.w.d && i < L.w.d + 30 * L.w.r); })); assert.match(await p.textContent('#gwo'), /−20 %/);
  assert.equal(await p.evaluate(g => { const B = Uint8Array.from(g); B[0xB708 + 20 * 9 + 1] = 4; return GTR.lies(GTR.fix(B)).t; }, [...G]), null); assert.deepEqual(p.errs, []);
});

test('Getriebe: Vergleichs-BIN ansehen, Bereiche übernehmen, Druck nur nach oben und nur bei viel Moment', async () => {
  const p = await open(), G = getriebeBin(true), V = Buffer.from(G), z = (k, r, c) => 0x120C + k * 0x70 + 23 + 8 * r + c; for (const k of [14, 6]) { V[z(k, 4, 1)] = 70; V[z(k, 4, 0)] = 24; } V[0xB708 + 80 + 17] = 33; V[0x8310 + 0x31E + 22 + 8 * 8 + 3] = 120;
  const F = Buffer.from(await p.evaluate(b => [...GTR.fix(Uint8Array.from(b))], [...V])), t = () => p.evaluate(() => { const { O, W, X } = gtrTest(); return { w: [...W.keys()].filter(i => W[i] !== O[i]), x: X && [...X.keys()].filter(i => X[i] !== O[i]).length }; });
  await tab(p, 'g'); await p.setInputFiles('#gtf', { name: 'mein.bin', mimeType: 'application/octet-stream', buffer: G }); await p.waitForSelector('#gh'); await seg(p, 3); assert.equal(await p.evaluate(() => gtrTest().L.p), 0x8310);
  await p.setInputFiles('#gvf', { name: 'v.bin', mimeType: 'application/octet-stream', buffer: G.subarray(0, 100) }); await p.waitForFunction(() => /Falsche Dateigröße/.test(gve.textContent));
  await p.setInputFiles('#gvf', { name: 'alpina.bin', mimeType: 'application/octet-stream', buffer: F }); await p.waitForSelector('#gvs'); assert.deepEqual(await t(), { w: [], x: 6 }); assert.ok(await p.isDisabled('#gh')); assert.match(await p.textContent('#gtb'), /120/);
  await p.click('#gtb [data-u=D]'); assert.deepEqual((await t()).w, [z(6, 4, 0), z(6, 4, 1), z(14, 4, 0), z(14, 4, 1)]); await p.click('#gtb [data-u=t]'); assert.ok((await t()).w.includes(0xB708 + 97)); assert.ok(!await p.isDisabled('#gsv'));
  await p.reload(); await p.waitForFunction(() => window.gtrTest?.().V); assert.equal((await t()).w.length, 5); await tab(p, 'g'); await seg(p, 3); await p.click('#gtb [data-v=x]'); assert.deepEqual((await t()).w, []);
  await p.evaluate(() => { const e = document.querySelector('#gpr'); e.value = 10; e.onchange({ target: e }); }); const w = (await t()).w; assert.equal(w.length, 4 * 4 * 8); assert.ok(await p.evaluate(() => { const { O, W } = gtrTest(); return W.every((v, i) => v >= O[i] && v <= O[i] * 1.1 + 1); })); assert.deepEqual(p.errs, []);
});

test('Demo: Diagnose ohne Auto, nichts wird gespeichert, danach ist alles wie vorher', async () => {
  const p = await open(dme); await tab(p, 'd'); const wähle = await p.evaluate(() => document.querySelector('#ot .on')?.dataset.t); await p.click('#odm'); await p.waitForFunction(() => omain.style.display === ''); assert.match(await p.textContent('#oin'), /MS43 · 430069GetriebeGS8\.60\.4.*Demo$/); assert.ok(!await p.isVisible('#obi') && !await p.isVisible('#ekk'));
  await p.click('#oro'); await p.waitForSelector('#orp'); assert.match(await p.textContent('#ofl'), /P0011/); await p.click('#odt [data-m=leer]'); await p.click('#ocl'); await p.waitForFunction(() => /Motor läuft/.test(ofl.textContent)); await p.click('#odt [data-m=aus]'); await p.click('#ocl'); await p.waitForFunction(() => /gelöscht und nachgeprüft/.test(ofl.textContent));
  await p.click('#omc'); await p.waitForFunction(() => /Verdacht auf Falschluft/.test(omo.textContent)); await p.click('#egr'); await p.waitForSelector('#egs'); await p.click('#odt [data-m=fahrt]'); await p.click('#olv'); await p.waitForFunction(() => /Drehzahl[1-9]\d{3}/.test(olt.textContent)); await p.click('#olv');
  await p.click('#ox'); await p.waitForFunction(() => odz.style.display === 'none'); assert.deepEqual(await p.evaluate(() => [Object.keys(localStorage).filter(k => /egs|gemisch|vanos|obd/.test(k)), DEMOAN, E.log.length, document.querySelector('#ot .on')?.dataset.t]), [[], false, 0, wähle]); await bmw(p, 'usb'); assert.ok(!await p.isVisible('#odm')); assert.ok(await p.evaluate(() => E.log.length > 0)); assert.deepEqual(p.errs, []);
});

test('Unbekannte Software mit eigener XDF: ändern und speichern nur mit deutlichem Hinweis, Checksumme unberührt', async () => {
  const p = await open(), B = Buffer.alloc(524288, 0); for (let i = 0; i < B.length; i++) B[i] = i * 7 + (i >> 8) & 255; const X = `<XDFFORMAT version="1.70"><XDFHEADER><deftitle>EGS_TEST</deftitle><BASEOFFSET offset="65536" subtract="0" /><DEFAULTS datasizeinbits="16" sigdigits="2" outputtype="1" signed="0" lsbfirst="1" float="0" /></XDFHEADER><XDFCONSTANT uniqueid="0x1"><title>LOGIC: Test</title><EMBEDDEDDATA mmedtypeflags="0x02" mmedaddress="0x100" mmedelementsizebits="16" /><MATH equation="X"><VAR id="X" /></MATH></XDFCONSTANT></XDFFORMAT>`;
  await p.setInputFiles('#fb', { name: 'gs20.bin', mimeType: 'application/octet-stream', buffer: B }); await p.waitForFunction(() => O); await p.setInputFiles('#fx', { name: 'gs20.xdf', mimeType: 'text/xml', buffer: Buffer.from(X) }); await p.waitForFunction(() => maps.some(m => m.t === 'LOGIC: Test')); assert.equal(await p.evaluate(() => maps.find(m => m.t === 'LOGIC: Test').a), 0x10100);
  let text = [], ja = false; p.removeAllListeners('dialog'); p.on('dialog', d => { text.push(d.message()); return ja || d.type() === 'alert' ? d.accept() : d.dismiss(); }); await p.evaluate(() => exp()); assert.match(text.pop(), /nichts geändert/);
  await p.evaluate(() => { W[0x10100] ^= 1; save(); ui(); exp(); }); assert.match(text.pop(), /NICHT korrigiert/); ja = true; const [d] = await Promise.all([p.waitForEvent('download'), p.evaluate(() => { exp(); })]); assert.equal(d.suggestedFilename(), 'gs20_mod_OHNE_CHECKSUMME.bin'); const C = readFileSync(await d.path()); assert.deepEqual([...C.keys()].filter(i => C[i] !== B[i]), [0x10100]); assert.deepEqual(p.errs, []);
});

test('Fahrt: Automatik schaltet nach der Getriebe-BIN, D/S, Vergleich mit Original, ohne BIN wie bisher', async () => {
  const p = await open(); await loadTune(p, 126); const s = (...a) => p.evaluate(a => simTest(...a), a), ohne = await s('AT', 16, 98); await tab(p, 'f'); await p.click('#gb [data-g=AT]'); assert.ok(await p.isVisible('#sgh') && !await p.isVisible('#sgt'));
  await tab(p, 'g'); await p.setInputFiles('#gtf', { name: 'g.bin', mimeType: 'application/octet-stream', buffer: getriebeBin(true) }); await p.waitForSelector('#gh'); const zieh = (id, v) => p.evaluate(([id, v]) => { const e = document.querySelector('#gtb #' + id); e.value = v; e.onchange({ target: e }); }, [id, v]);
  const o = await s('AT', 16, 98); assert.ok(o.t100 > 5 && o.t100 < 12); assert.deepEqual((await s('AT', 16, 98, 'vl', null)).ev, ohne.ev); assert.deepEqual((await s('MT', 16, 98)).ev, (await s('MT', 16, 98, 'vl', null)).ev); await zieh('gh', -25); const f = await s('AT', 16, 98); assert.ok(f.t100 > o.t100 + .2, `${f.t100} ${o.t100}`); for (let i = 0; i < 3; i++) assert.ok(f.ev[i][1] < o.ev[i][1] - 300);
  await tab(p, 'f'); assert.ok(await p.isVisible('#sgt') && await p.isVisible('#sgq') && !await p.isVisible('#sgh')); await p.click('#sp [data-p=vl]'); assert.match(await p.textContent('#ss'), /Original-Getriebe \d/); await p.click('#sgq [data-q=o]'); assert.doesNotMatch(await p.textContent('#ss'), /Original-Getriebe/); assert.ok(Math.abs((await s('AT', 16, 98)).t100 - o.t100) < .01);
  await p.click('#sgq [data-q=n]'); await p.click('#sgp [data-p=S]'); assert.ok(Math.abs((await s('AT', 16, 98)).t100 - o.t100) < .01);
  assert.deepEqual(await p.evaluate(() => { const G = GTFAHRT('D', 1), L = gtrTest().L; return [G.hoch(0, 32 * 26 - 1, 160 / 254), G.hoch(0, 32 * 26, 160 / 254), G.runter(1, 32 * 12, 160 / 254), G.runter(1, 32 * 12 + 1, 160 / 254), G.hoch(0, 32 * 43, 1), G.hoch(0, 32 * 44, 1), G.wandler(0, 9999, .5), L.g ? G.wandler(3, 1, .5) : 0]; }), [false, true, true, false, false, true, 0, 0]); assert.deepEqual(p.errs, []);
});

test('Getriebe: BMW-Software mit eigener Wandler-Regel in S wird erkannt, Regler wirkt nur in D', async () => {
  const B = Buffer.from(getriebeBin(true)), g = 0x96E, p = await open(); for (let k = 0; k < 14; k++) B.fill(0, g + 6 * k, g + 6 * k + 6); for (const k of [0, 1]) B.set([1, 4, 1, 2, 3, 0], g + 6 * k); B.set([1, 0, 0, 0, 0, 0], g + 12); B.set([1, 0, 0, 0, 0, 0], g + 18); for (const k of [2, 3]) B.set([0, 2, 2, 2, 2, 0], g + 0x60 + 6 * k); B.set([3, 3, 107, 111, 114, 88, 91, 103], g + 0x240);
  await p.evaluate(b => GTR.fix(Uint8Array.from(b)), [...B]).then(r => B.set(Object.values(r))); await tab(p, 'g'); await p.setInputFiles('#gtf', { name: 'bmw.bin', mimeType: 'application/octet-stream', buffer: B }); await p.waitForSelector('#gh'); await seg(p, 1);
  assert.deepEqual(await p.evaluate(() => { const { L } = gtrTest(); return [L.g, L.gs, L.tt[0]]; }), [[4, 1, 2, 3], [0, 0, 0, 0], [88, 91, 103]]); assert.match(await p.textContent('#gtb'), /Gilt für D\. In S .* ab etwa 3300 U\/min/);
  assert.deepEqual(await p.evaluate(() => { const S = GTFAHRT('S'), t = x => x * 32 / GTR.I5[1]; return [S.wandler(1, t(90), .5), S.wandler(1, t(92), .5), S.wandler(1, t(104), .5), S.wandler(1, t(101), .5, 2), S.wandler(0, 9999, .5)]; }), [0, 1, 2, 2, 0]);
  await p.evaluate(() => { const e = document.querySelector('#gwr'); e.value = -20; e.onchange({ target: e }); }); assert.ok(await p.evaluate(() => { const { O, W, L } = gtrTest(); return W.some((v, i) => v !== O[i]) && W.every((v, i) => v === O[i] || (i >= L.w.d && i < L.w.d + 30 * L.w.r)); })); assert.ok(!await p.isDisabled('#gsv')); assert.deepEqual(p.errs, []);
});

test('Getriebe: fertige Abstimmungen, Diagramm, Alltag, Motor-Abgleich, Warmlauf und manuelle Gasse', async () => {
  const B = Buffer.from(getriebeBin(true)), wm = 0x13A; B.set([0, 4, 0, 16, 18, 93, 103, 113, ...Array(16).keys()], wm); for (let k = 0; k < 16; k++) B.set([0, 1, 7].includes(k) ? [102, 102, 102, 0] : [0, 0, 0, 0], wm + 24 + 4 * k); for (let r = 0; r < 11; r++) for (let c = 0; c < 4; c++) { B[0x120C + 10 * 0x70 + 23 + 8 * r + c] = [44, 93, 135, 194][c]; B[0x120C + 10 * 0x70 + 27 + 8 * r + c] = r < 10 ? [0, 14, 21, 28][c] : [41, 86, 129, 189][c]; }
  const p = await open(); B.set(await p.evaluate(b => [...GTR.fix(Uint8Array.from(b))], [...B])); await tab(p, 'g'); await p.setInputFiles('#gtf', { name: 'g.bin', mimeType: 'application/octet-stream', buffer: B }); await p.waitForFunction(() => document.querySelector('#gal table') && gmo.textContent);
  assert.match(await p.textContent('#gfa + .hint'), /Antippen genügt/); assert.match(await p.textContent('#gmo'), /Motor-BIN/); assert.equal(await p.locator('#gbi .gb1').count(), 4); assert.match(await p.textContent('#gbt'), /^Bei halbem Gas schaltet es bei etwa \d+ bis \d+ U\/min\.$/); assert.equal(await p.locator('#gal tr').first().locator('td').count(), 2);
  const diff = () => p.evaluate(() => { const { O, W, L } = gtrTest(); return [...W.keys()].filter(i => W[i] !== O[i]).map(i => [i, i >= L.m && i < L.m + 1792 ? Math.floor((i - L.m) / 112) : -1, i >= L.m && i < L.m + 1792 ? Math.floor(((i - L.m) % 112 - 23) / 8) : -1]); });
  for (const k of ['k', 'd', 's']) { await p.click(`#gfa [data-f=${k}]`); assert.equal(await p.getAttribute(`#gfa [data-f=${k}]`, 'class'), 'on'); const d = await diff(); assert.ok(d.length && d.every(([, m, r]) => [-1, 6, 14].includes(m) && (m < 0 || r < 11)), k); assert.ok(await p.isEnabled('#gsv')); assert.doesNotMatch(await p.textContent('#gtb > .wl'), /pendeln|Begrenzer|überdrehen|mit mehr Gas früher/);
    assert.deepEqual(await p.evaluate(() => { const { O, W, L } = gtrTest(); return [9, 10].flatMap(r => [0, 1, 2, 3].map(c => W[GTR.zelle(L, 14, r, c)] - O[GTR.zelle(L, 14, r, c)])); }), Array(8).fill(0)); }
  assert.equal(await p.locator('#gbi .gb1').count(), 8);
  { const z = async () => (await p.locator('#gbi .n span').allTextContents()).map(Number), t = () => p.textContent('#gbt'), h = await z(); await p.click('#gfa [data-f=k]'); assert.match(await t(), /halbem Gas .* statt \d+/); await p.click('#ggs [data-g="4"]'); assert.match(await t(), /Kick-down .* wie im Original/); await p.click('#ggs [data-g="1"]');
    // Balken folgen schon beim Ziehen, gespeichert wird erst beim Loslassen
    const a = await z(); await p.evaluate(() => { gh.value = 20; gh.dispatchEvent(new Event('input')); }); await p.waitForTimeout(80); const b = await z(); assert.ok(b.every((v, i) => v > a[i]), a + ' / ' + b); assert.equal(await p.evaluate(() => gh.value), '20'); await p.evaluate(() => gh.dispatchEvent(new Event('change'))); assert.deepEqual(await z(), b); await p.click('#gei [data-e=k]'); assert.match(await t(), /km\/h/); assert.ok((await z()).every(v => v < 250)); await p.click('#gei [data-e=u]'); await p.click('#gfa [data-f=s]'); assert.equal(h.length, 4); } await p.waitForFunction(() => /Deine Werte/.test(gal.textContent)); assert.match(await p.textContent('#gal'), /100 km\/h gleichmäßig2\d{3} U\/min5\. Gang.*Stadt\d+ Schaltungenetwa \d+,\d l/);
  await p.click('#gfa [data-f=o]'); assert.equal((await diff()).length, 0); await p.click('#gri [data-r="1"]'); assert.match(await p.textContent('#gbr'), /5→4.*2→1.*Tempo\d+ km\/h/);
  const zieh = (i, v) => p.evaluate(([i, v]) => { const e = document.getElementById(i); e.value = v; e.dispatchEvent(new Event('change')); }, [i, v]); await zieh('gkr', -50); assert.deepEqual((await diff()).map(x => x[0]), [0, 1, 2, 4, 5, 6, 28, 29, 30].map(i => wm + 24 + i)); assert.ok(await p.evaluate(() => gtrTest().W[gtrTest().L.wm] === 51)); await zieh('gkr', 0);
  await zieh('gmr', -10); { const d = await diff(); assert.ok(d.length === 40 && d.every(([, m, r]) => m === 10 && r < 10)); } await zieh('gmr', 0);
  // Motor-BIN: verstellte Kick-down-Punkte werden erkannt, Vorschlag stellt sie her
  await loadTune(p, 126); await tab(p, 'g'); await zieh('gh', -20); await p.waitForSelector('#gmo [data-m]'); await p.click('#gmo [data-m]'); await p.waitForFunction(() => /passen schon/.test(gmo.textContent)); assert.ok(await p.evaluate(() => { const { O, W, L } = gtrTest(); return [0, 1, 2, 3].every(c => W[GTR.zelle(L, 14, 10, c)] >= O[GTR.zelle(L, 14, 10, c)] - 1 && W[GTR.zelle(L, 14, 4, c)] <= O[GTR.zelle(L, 14, 4, c)]); }));
  assert.deepEqual(p.errs, []);
});

test('Schaltvorgänge messen: Schaltzeit, Hochdrehen, Wandler und Schaltpunkte aus nachgebildeten Fahrten', async () => {
  const p = await open(), G = getriebeBin(true); await tab(p, 'g'); await p.setInputFiles('#gtf', { name: 'g.bin', mimeType: 'application/octet-stream', buffer: G }); await p.waitForSelector('#gh');
  const r = await p.evaluate(() => {
    /* Fahrt mit bekannter Schaltzeit: mehrmals 1 → 5 bei gleichem Gas, Schaltpunkte aus der BIN; Werte gerundet wie im Steuergerät */
    const fahrt = ({ hz = 9, dauer = .5, hoch = 0, schlupf = 0, oel = 80, versatz = 0, n = 5 }) => { const g0 = GTBIN(), lo = GTR.logik(g0.O, g0.L, 'D'), I = GTR.I5, gas = 122, t = [], b = [], F = v => Math.max(0, Math.min(255, Math.floor(v / 32))); let T = 0; let s = 7; const zuf = () => (s = s * 16807 % 2147483647) / 2147483647;
      for (let k = 0; k < n; k++) { let ab = 400 + 13 * k, g = 1, sh = -9; let x = 0, naechst = 0; while (x < 34) { const u = lo.punkt(g - 1, gas / 254); if (g < 5 && x - sh > 2 && ab / 32 >= u + versatz) { g++; sh = x; } ab += 110 * .01; const y = Math.min(1, (x - sh) / dauer), ia = I[Math.max(0, g - 2)], ib = I[g - 1]; let tu = g > 1 ? ab * (ia + (ib - ia) * y) : ab * ib; const an = x - sh < .3; if (hoch && an && g > 1) { tu = ab * ia + hoch * Math.sin((x - sh) / .3 * Math.PI); } else if (hoch && g > 1) { const y2 = Math.min(1, (x - sh - .3) / dauer); tu = ab * (ia + (ib - ia) * y2); }
        if (x >= naechst) { naechst = x + 1 / hz * (.9 + .2 * zuf()); t.push(Math.round((T + x) * 1000)); b.push(F(tu + (g > 2 ? schlupf : 300)), F(tu), F(ab), gas, 45, 138, oel + 55, 0x2C, g << 5, x - sh < dauer ? 128 : 0, 0); } x += .01; } T += 40; }
      return { t: Uint32Array.from(t), b: Uint8Array.from(b), l: 33, d: new Date().toISOString() }; };
    const g = GTBIN(), O = { B: g.O, L: g.L }, w = (o, G = O) => { const A = SCHALT.werte(fahrt(o), G); return { n: A.E.length, typ: A.typ, wk: A.wk, sp: A.sp, hz: A.hz, f: SCHALT.befund(A, G) }; };
    return { a: w({}), kurz: w({ dauer: .35 }), lang: w({ dauer: 1.1 }), hoch: w({ hoch: 350 }), rutsch: w({ schlupf: 180 }), kalt: w({ oel: 20 }), lahm: w({ hz: 3 }), falsch: w({ versatz: 25 }), ohne: w({}, null), leer: SCHALT.befund(SCHALT.werte({ t: new Uint32Array(0), b: new Uint8Array(0) }), null) };
  });
  const text = x => x.f.map(y => y[1]).join(' | '), stufen = x => x.f.map(y => y[0]).join('');
  assert.equal(r.a.n, 20); for (const [x, d] of [[r.a, .5], [r.kurz, .35], [r.lang, 1.1]]) for (const t of x.typ.slice(1)) { assert.equal(t.m, 5); assert.ok(Math.abs(t.d - d) < .07, `${t.a}→${t.b}: ${t.d} statt ${d}`); assert.ok(t.soll > .3 && t.soll < .9); }
  assert.equal(stufen(r.a).replace(/[gm]/g, ''), '', text(r.a)); assert.match(text(r.a), /Keine Auffälligkeiten.*Schaltpunkte passen zur/); assert.ok(Math.abs(r.a.sp.ab) <= 2); assert.ok(r.a.wk.some(k => k.s > 5 && k.zu > .95));
  assert.match(text(r.lang), /3→4: dauert im Mittel 1,\d+ s/); assert.match(text(r.hoch), /ging beim Hochschalten 5-mal um bis zu 3\d0/); assert.match(text(r.rutsch), /Wandlerkupplung im \d\. Gang: soll zu sein, hat aber oft Schlupf/); assert.match(text(r.kalt), /noch kalt/); assert.match(text(r.lahm), /zu langsam/); assert.ok(r.lahm.typ.every(t => !t.m)); assert.match(text(r.falsch), /passen nicht/); assert.ok(r.ohne.typ.every(t => isNaN(t.soll))); assert.match(text(r.ohne), /Keine Auff/); assert.match(r.leer.at(-1)[1], /wenige/); assert.deepEqual(p.errs, []);
});

test('Schaltvorgänge messen: Aufnahme am Kabel, nur Lesebefehl, bleibt gespeichert, Abriss, Export, Löschen', async () => {
  const p = await open(dme); await getriebe(p); await bmw(p, 'usb'); assert.ok(!await p.isVisible('#smh')); await p.evaluate(() => { E.glog = []; }); await p.click('#smb'); await p.waitForFunction(() => /Beifahrer/.test(smo.textContent)); await p.waitForFunction(() => schaltTest().R.t.length > 40); await p.click('#smb'); await p.waitForSelector('#smg');
  assert.ok(await p.evaluate(() => E.glog.length > 40 && E.glog.every(x => x === '0B03@9600'))); assert.match(await p.textContent('#sma'), /Noch wenige auswertbare/); const n = await p.evaluate(() => E.glog.length); await p.waitForTimeout(150); assert.equal(await p.evaluate(() => E.glog.length), n);
  const [d] = await Promise.all([p.waitForEvent('download'), p.click('#smc')]); assert.match(d.suggestedFilename(), /^schaltvorgaenge_.*\.csv$/); assert.match(readFileSync(await d.path(), 'utf8'), /^Zeit \(s\);Motor.*\n0?[\d,]+;0;/);
  // Verbindung weg: Aufnahme bleibt erhalten; andere Aktion beendet sie ebenfalls
  await p.click('#smb'); await p.waitForFunction(() => schaltTest().R?.t.length > 30); await p.click('#oro'); await p.waitForFunction(() => schaltTest().H.length === 2); await p.waitForSelector('#orp'); await p.click('#smb'); await p.waitForFunction(() => schaltTest().R?.t.length > 30); await p.evaluate(() => { E.gt.taub = true; }); await p.waitForFunction(() => /Verbindung unterbrochen/.test(smo.textContent)); assert.equal(await p.evaluate(() => schaltTest().H.length), 3);
  await p.waitForFunction(() => DB.get('sv').then(x => x?.length === 3)); await p.reload(); await p.waitForFunction(() => window.schaltTest?.().H.length === 3); await tab(p, 'd'); await p.click('#smh summary'); assert.equal(await p.locator('#sml button').count(), 3); await p.click('#sml button >> nth=0'); await p.click('#smx'); await p.waitForFunction(() => DB.get('sv').then(x => x?.length === 2)); assert.deepEqual(p.errs, []);
  const q = await open(dme); await tab(q, 'd'); await q.click('#odm'); await q.waitForFunction(() => omain.style.display === ''); await q.click('#odt [data-m=fahrt]'); await q.click('#smb'); await q.waitForFunction(() => schaltTest().R?.n >= 2, null, { timeout: 15000 }); await q.waitForTimeout(1200); await q.click('#smb'); await q.waitForSelector('#smg'); assert.match(await q.textContent('#sma'), /Demo, ausgedachte Werte[^]*2→3\d+0,\d\d s/); assert.equal(await q.evaluate(() => DB.get('sv')), undefined); await q.click('#ox'); assert.ok(!await q.isVisible('#smh')); assert.deepEqual(q.errs, []);
});

test('Getriebe: Beim Verstellen springt die Anzeige nicht, alte Ergebnisse bleiben bis zu den neuen stehen', async () => {
  const p = await open(); await tab(p, 'g'); await p.setInputFiles('#gtf', { name: 'g.bin', mimeType: 'application/octet-stream', buffer: getriebeBin(true) }); await p.waitForFunction(() => document.querySelector('#gal table'));
  for (const [id, v, s] of [['gmr', -15, 3], ['gpr', 10, 2], ['gwr', -20, 1], ['gh', -10, 0]]) { await seg(p, s); await p.evaluate(i => document.getElementById(i).scrollIntoView({ block: 'center' }), id);
    const r = await p.evaluate(async ([id, v]) => { const top = () => document.getElementById(id).getBoundingClientRect().top, t0 = top(), e = document.getElementById(id); let max = 0, leer = 0, an = true; const f = () => { max = Math.max(max, Math.abs(top() - t0)); if (!document.querySelector('#gal table')) leer++; if (an) requestAnimationFrame(f); }; e.focus({ preventScroll: true }); e.value = v; e.dispatchEvent(new Event('change')); f(); await new Promise(r => setTimeout(r, 150)); while (gal.style.opacity) await new Promise(r => setTimeout(r, 20)); await new Promise(r => setTimeout(r, 60)); an = false; return { max, leer, fokus: document.activeElement.id }; }, [id, v]);
    assert.ok(r.max < 2, id + ' springt um ' + r.max); assert.equal(r.leer, 0); assert.equal(r.fokus, id); }
  await p.waitForFunction(() => /Deine Werte/.test(gal.textContent)); assert.deepEqual(p.errs, []);
});

test('Live-Daten stoppen: keine Abfrage mehr mit der alten Geschwindigkeit nach dem Zurückschalten', async () => {
  const p = await open(dme); await p.evaluate(() => { E.patch = false; }); await bmw(p, 'usb');
  for (let i = 0; i < 8; i++) { await p.click('#olv'); await p.waitForFunction(() => olv.textContent === 'Stopp' && !olv.disabled && /Luftdruck/.test(olt.textContent)); await p.evaluate(() => { E.log = []; });
    /* genau dann stoppen, wenn das erste von zwei Paketen unterwegs ist */
    await p.evaluate(() => new Promise(r => { const t = setInterval(() => { if (E.log.at(-1) === '0B03@125000') { clearInterval(t); olv.click(); r(); } }, 0); })); await p.waitForFunction(() => E.baud === 9600); await p.waitForTimeout(80);
    assert.deepEqual(await p.evaluate(() => E.log.slice(E.log.findIndex(x => x.startsWith('9100')) + 1).filter(x => /@125000/.test(x))), []); }
  assert.deepEqual(p.errs, []);
});

/* MS41 mit eigener Rechnung der drei Checksummen-Bereiche (nicht mit dem Code der App) */
function crcT(b, v) { for (const x of b) { v ^= x; for (let k = 0; k < 8; k++) v = v & 1 ? (v >> 1) ^ 0xA001 : v >> 1; } return v; }
function bin41(id = '41') {
  const b = Buffer.alloc(0x40000); for (let i = 0; i < b.length; i++) b[i] = i * 13 + (i >> 7) & 255; const c = 0x14000;
  b[0x605C] = 0x30; b.writeUInt32LE(0x3F00, 0x634E); b.writeUInt32LE(0x7E00, 0x6352); b.writeUInt32LE(0x3D123, 0x6356);
  b.writeUInt16LE(0x4E, c); b[c + 2] = b[c + 3] = 255; b.write(id, c + 14, 'latin1'); b.writeUInt16LE(0x5EFE, c + 0x50); b.writeUInt16LE(0xFFFF, c + 0x5F00);
  for (let i = 0; i < 12; i++) b.writeUInt16LE((60 + i * 50) / .0212, c + 0x77C + 2 * i); for (let i = 0; i < 16; i++) b.writeUInt16LE(600 + i * 400, c + 0x796 + 2 * i);
  const s = b.readUInt16BE(c + 14); b.writeUInt16LE(crcT(b.subarray(c, c + 0x4E), s), c + 0x4E); b.writeUInt16LE(crcT(b.subarray(c + 0x50, c + 0x5EFE), s), c + 0x5EFE);
  b.writeUInt16LE(crcT(b.subarray(0x4000, 0x5C14), 0x4711), 0x5C80);
  const cpu = Buffer.alloc(0x40000); for (let i = 0; i < cpu.length; i++) cpu[i] = b[i ^ 0x4000]; b.writeUInt16LE(crcT(Buffer.concat([cpu.subarray(0x2100, 0x3F00), cpu.subarray(0x4000, 0x7E00), cpu.subarray(0x20000, 0x3D123)]), b.readUInt16BE(0x6066)), 0x6050);
  return b;
}
const ladeAls = async (p, b, n) => { await p.setInputFiles('#fb', { name: n, mimeType: 'application/octet-stream', buffer: b }); await p.waitForFunction(n => FN === n && !xlauf, n); };

test('MS41: ganze BIN und 24 KB erkannt, Kennfelder eingebaut, Checksummen korrigiert, falsche Block-Reihenfolge abgewiesen', async () => {
  ein = true; try { const p = await open(), B = bin41(); await ladeAls(p, B, 'm41.bin'); await p.waitForFunction(() => maps.some(m => !m.pl));
    assert.deepEqual(await p.evaluate(() => [bsw(), XSW, geraet(bsw()), check(O).map(x => x.ok).join(), can(O), LT]), ['1429861', '1429861', 'MS41', 'true,true,true,true', true, 267]); assert.match(await p.textContent('#sxi'), /MS41 · Software 1429861 · eingebaute/); assert.match(await p.textContent('#sin'), /M52/);
    assert.deepEqual(await p.evaluate(() => { const m = maps.find(m => m.t === 'ip_igab__n__maf'); return [m.a, m.r * m.c, m.X.u, Math.round(lab(m.X, 0)), m.Y.u]; }), [0x14E26, 192, 'mg/stk', 60, 'rpm']); await tab(p, 'k'); assert.equal(await p.locator('#fav button').count(), 6);
    assert.deepEqual(await p.evaluate(() => { const m = maps.find(m => m.t === 'ip_igab__n__maf'); setRaw(m, 5, 77); W[0x2A000] ^= 3; const c = fix(W), n = [...c.keys()].filter(i => c[i] !== W[i]); return [check(W).filter(x => !x.ok).length, check(c).every(x => x.ok), n.every(i => [0x6050, 0x6051, 0x19EFE, 0x19EFF].includes(i))]; }), [2, true, true]);
    await tab(p, 'p'); assert.match(await p.textContent('#pl'), /MS41 gibt es bei MS4X keine Patchliste/); assert.equal(await p.locator('#pl input[data-g]').count(), 0); await tab(p, 'f'); assert.ok(await p.isVisible('#nsm') && !await p.isVisible('#x2')); await tab(p, 'd'); await tab(p, 's'); assert.ok(await p.isVisible('#sxi'));
    await ladeAls(p, B.subarray(0x14000, 0x1A000), 't41.bin'); assert.deepEqual(await p.evaluate(() => [bsw(), base, check(O).length, can(O), maps.some(m => !m.pl), P(O, maps.find(m => m.t === 'c_n_max'), 0)]), ['1429861', 0x14000, 2, true, true, B[0x141CA] * 32]);
    await ladeAls(p, bin41('60'), 'id60.bin'); assert.deepEqual(await p.evaluate(() => [bsw(), can(O), maps.some(m => !m.pl)]), ['MS41 ID 60', true, false]); assert.ok(await p.isVisible('#o1'));
    const C = Buffer.alloc(0x40000); for (let i = 0; i < C.length; i++) C[i] = B[i ^ 0x4000]; await p.setInputFiles('#fb', { name: 'cpu.bin', mimeType: 'application/octet-stream', buffer: C }); await p.waitForFunction(() => /Block-Reihenfolge/.test(document.getElementById('st').textContent)); assert.equal(await p.evaluate(() => FN), 'id60.bin'); assert.deepEqual(p.errs, []);
  } finally { ein = false; }
});

test('Kennfeld-Beschreibung bleibt nie an einer fremden BIN hängen, auch nicht bei unbekannter Software', async () => {
  ein = true; try { const p = await open(), felder = () => p.evaluate(() => [XSW, maps.some(m => !m.pl)]), fremd = Buffer.alloc(0x80000, 0x5A); await loadBin(p); await p.waitForFunction(() => maps.some(m => !m.pl)); await p.waitForSelector('#sxi'); assert.match(await p.textContent('#sxi'), /MS43 · Software 430069 · eingebaute Kennfeld-Beschreibung passt/);
    await ladeAls(p, fremd, 'gs20.bin'); assert.deepEqual(await felder(), ['', false]); assert.ok(await p.isVisible('#o1')); assert.match(await p.textContent('#sxi'), /keine passende/);
    await p.setInputFiles('#fx', { name: 'a.xdf', mimeType: 'text/xml', buffer: Buffer.from(XDF.replace('<XDFHEADER>', '<XDFHEADER><deftitle>MS430069</deftitle>')) }); await p.waitForFunction(() => /unbekannte Software/.test(document.getElementById('st').textContent)); assert.deepEqual(await felder(), ['', false]);
    await loadXdf(p); await p.waitForFunction(() => XEIG); assert.match(await p.textContent('#sxi'), /kann die App nicht prüfen/); await loadBin(p); await p.waitForFunction(() => XSW === '430069' && !XEIG);
    for (const [sw, g] of [['430037', 'MS43'], ['430055', 'MS43'], ['430056', 'MS43'], ['430064', 'MS43'], ['430066', 'MS43'], ['43X001', 'MS43X'], ['43X002', 'MS43X']]) { const b = bin(); b.write(sw, 0x70042, 'latin1'); await ladeAls(p, b, sw + '.bin'); await p.waitForFunction(s => XSW === s, sw); assert.ok(await p.evaluate(() => maps.filter(m => !m.pl).length > 3000)); assert.match(await p.textContent('#sxi'), new RegExp('^' + g + ' · Software ' + sw)); }
    const ad = Buffer.alloc(32768, 1); ad.write('0110AD', 0x42, 'latin1'); await ladeAls(p, ad, 'ad.bin'); await p.waitForFunction(() => XSW === '0110AD'); assert.deepEqual(await p.evaluate(() => [xsw('<deftitle>Siemens MS42 01100C6</deftitle>'), xsw('<deftitle>MS42 0110AD</deftitle>'), xsw('<deftitle>Siemens MS41 861 Full Complete</deftitle>'), xsw('<deftitle>MS43X002</deftitle>')]), ['0110C6', '0110AD', '1429861', '43X002']); assert.deepEqual(p.errs, []);
  } finally { ein = false; }
});

test('Checksummen älterer Stände: nur wenn die Regeln an der Original-BIN aufgehen', async () => {
  const p = await open(), b = bin(); b.write('430066', 0x70042, 'latin1'); await ladeAls(p, b, 'roh.bin'); assert.equal(await p.evaluate(() => can(O)), false); assert.match(await p.textContent('#wn'), /korrigiert hier keine Checksummen/);
  const g = Buffer.from(await p.evaluate(() => { const B = Uint8Array.from(O), t = [...'430069'].map(c => c.charCodeAt(0)); B.set(t, 0x70042); let C = B; for (const c of CK) { const v = calc(C, c); for (let k = 0; k < c.z; k++) C[c.o + k] = v >>> 8 * k & 255; } C.set([54, 54], 0x70046); for (const c of CK) { const v = calc(C, c); for (let k = 0; k < c.z; k++) C[c.o + k] = v >>> 8 * k & 255; } return [...C]; }));
  await ladeAls(p, g, 'gut.bin'); assert.deepEqual(await p.evaluate(() => { W[0x70500] ^= 9; return [bsw(), can(O), can(W), check(fix(W)).every(x => x.ok)]; }), ['430066', true, true, true]); assert.deepEqual(p.errs, []);
});

test('MS42-Patchliste: kommt nur auf das MS42, alle Schalter an und aus, Wechsel zurück zum MS43', async () => {
  const p = await open(), B = bin42('6'), x = readFileSync(new URL('patchlist42.xdf', APP), 'utf8');
  for (const m of x.matchAll(/<XDFPATCHENTRY[^>]*address="(0x\w+)"[^>]*basedata="(\w+)"/g)) if (!/^F{2}D?B?00|^F68ECC/.test(m[2]) || m[2].length < 60) Buffer.from(m[2], 'hex').copy(B, +m[1]);
  await ladeAls(p, B, 'm42.bin'); await tab(p, 'p'); await p.waitForFunction(() => /v1\.7\.1 für MS42 · 22 Patches/.test(document.getElementById('pn2').textContent)); await p.waitForSelector('#pl input[data-g]', { state: 'attached' }); const n = await p.locator('#pl input[data-g]').count(); assert.equal(n, 18);
  for (let i = 0; i < n; i++) { const L = p.locator('#pl .sw').nth(i), an = () => p.locator('#pl input[data-g]').nth(i).isChecked(); await L.click(); assert.ok(await an(), 'an ' + i); await L.click(); assert.ok(!await an(), 'aus ' + i); }
  const sw = t => p.locator('#pl .pr2', { hasText: t }), an = t => sw(t).locator('input').isChecked(); await sw('Ladedruck im Ölstand').locator('.sw').click(); assert.ok(await an('Ladedruck im Ölstand')); assert.deepEqual(await p.evaluate(() => [W[0x60CF0], W[0x60D4A + 8], W[0x140F0]]), [0xE6, 0xF2, 0xDA]); await sw('M5-Tacho-LEDs').locator('.sw').click(); assert.ok(await an('M5-Tacho-LEDs') && !await an('Ladedruck im Ölstand')); assert.deepEqual(await p.evaluate(() => [...W.slice(0x4F878, 0x4F87E)]), [0, 0, 0x10, 0x20, 0x30, 0x40]);
  await loadBin(p); await p.waitForFunction(() => /für MS43 · 27 Patches/.test(document.getElementById('pn2').textContent)); assert.ok(await p.locator('#pl input[data-g]').count() > 15);
  await p.setInputFiles('#pf', { name: 'e42.xdf', mimeType: 'text/xml', buffer: Buffer.from(x) }); await p.waitForFunction(() => /eigene Patchliste ist für Software 0110C6/.test(document.getElementById('pl').textContent)); assert.equal(await p.locator('#pl input[data-g]').count(), 0); assert.deepEqual(p.errs, []);
});

test('BIN von MS4X: Auswahl nach Motor, geprüft per SHA-256, öffnen und vergleichen; veränderte Datei wird verworfen', async () => {
  const p = await open(), B = bin(), C = bin(); C[0x70500] = 7; const sha = b => createHash('sha256').update(b).digest('hex'); let was = B; await p.route('https://raw.githubusercontent.com/**', r => r.fulfill({ status: 200, headers: { 'access-control-allow-origin': '*' }, body: was }));
  assert.ok(await p.evaluate(() => FWUI.L.length === 43 && new Set(FWUI.L.map(x => x[6])).size === 42 && FWUI.L.every(x => /^[0-9a-f]{64}$/.test(x[6]) && (x[0] === 3 || /\/[0-9a-f]{40}\/.*\.bin$/.test(FWUI.url(x))))));
  await p.click('#fwa'); await p.click('#fwm [data-m=M54B25]'); assert.match(await p.textContent('#fwl'), /E39 5er/); assert.doesNotMatch(await p.textContent('#fwl'), /MS42 ·/); assert.equal(await p.locator('#fwl [data-v]').count(), 0); await p.click('#fwm [data-m=M52TUB20]'); assert.match(await p.textContent('#fwl'), /MS42 · Software 0110C6/); await p.click('#fwm [data-m=M54B25]');
  await p.locator('#fwl [data-o]').first().click(); await p.waitForFunction(() => /verändert und wird nicht verwendet/.test(document.getElementById('fws').textContent)); assert.equal(await p.evaluate(() => O), null);
  const i = +await p.locator('#fwl [data-o]').first().getAttribute('data-o'); await p.evaluate(([i, h]) => { FWUI.L[i][6] = h; }, [i, sha(B)]); await p.click(`#fwl [data-o="${i}"]`); await p.waitForFunction(() => O && !document.getElementById('fwd').open); assert.match(await p.evaluate(() => FN), /^Siemens_MS43_MS430069_E.*M54B25.*\.bin$/);
  was = C; await p.evaluate(([i, h]) => { FWUI.L[i][6] = h; }, [i, sha(C)]); await p.evaluate(() => FWUI.auf()); await p.click('#fwm [data-m=M54B25]'); await p.click(`#fwl [data-v="${i}"]`); await p.waitForFunction(() => CB.on && CB.b && CB.b[0x70500] === 7 && TAB === 'k');
  await p.evaluate(() => FWUI.auf()); assert.ok(await p.evaluate(() => appBack() && !document.getElementById('fwd').open)); assert.deepEqual(p.errs, []);
});

test('Startseite zeigt Motor- und Getriebesteuergerät; Getriebe-BIN über den normalen BIN-Knopf', async () => {
  const p = await open(), G = getriebeBin(true), f = { name: 'egs.bin', mimeType: 'application/octet-stream', buffer: G };
  assert.match(await p.textContent('#gks'), /Getriebe-BIN wählen/); await loadBin(p); const vor = await p.textContent('#st');
  await p.setInputFiles('#fb', f); await p.waitForSelector('#gka'); assert.ok(await p.isVisible('#gka')); assert.ok(await p.isVisible('#ssc .kl'));
  assert.match(await p.textContent('#gks'), /nichts geändert.*egs\.bin.*GS8\.60\.4.*gültig/); assert.equal(await p.textContent('#st'), vor); assert.equal(await p.evaluate(() => FN), 'test.bin');
  await p.click('#gka'); await p.waitForSelector('#gh'); await p.evaluate(() => { gh.value = -10; gh.dispatchEvent(new Event('input')); gh.dispatchEvent(new Event('change')); });
  await tab(p, 's'); assert.match(await p.textContent('#gks'), /Werte geändert/);
  const [d] = await Promise.all([p.waitForEvent('download'), p.click('#gks2')]); assert.equal(d.suggestedFilename(), 'egs_getunt.bin');
  await p.reload(); await p.waitForSelector('#gks2'); await tab(p, 'g'); await p.click('#gzu'); await tab(p, 's');
  await p.setInputFiles('#gkf', { ...f, buffer: Buffer.alloc(65536) }); await p.waitForTimeout(200); assert.match(await p.textContent('#gks'), /geht nicht/); assert.equal(await p.locator('#gka').count(), 0);
  await p.setInputFiles('#gkf', f); await p.waitForSelector('#gka'); assert.deepEqual(p.errs, []);
});

test('Motor und Getriebe getrennt: Kopfzeile, Farbe, Speichern und Rückgängig gelten nur für das offene Steuergerät', async () => {
  const p = await open(); await loadBin(p); await tab(p, 'p'); assert.match(await p.textContent('#ht'), /^Motor.*MS43 · 430069$/); assert.ok(await p.isHidden('#mbx'));
  await p.locator('#pl .pr2', { hasText: 'Schnellere Logger-Abfrage' }).locator('.sw').click(); assert.ok(await p.isVisible('#mbx')); const m = () => p.evaluate(() => W.filter((v, i) => v !== O[i]).length), mn = await m(); assert.ok(mn > 0);
  await tab(p, 'g'); assert.match(await p.textContent('#ht'), /^Getriebe.*keine BIN geladen$/); assert.ok(await p.isDisabled('#un')); assert.ok(await p.isHidden('#mb'));
  await p.setInputFiles('#gtf', { name: 'g.bin', mimeType: 'application/octet-stream', buffer: getriebeBin(true) }); await p.waitForSelector('#gh'); assert.match(await p.textContent('#ht'), /GS8\.60\.4 · 5HP19/); assert.ok(await p.isDisabled('#un'));
  const g = () => p.evaluate(() => { const { O, W } = gtrTest(); return W.filter((v, i) => v !== O[i]).length; }); await p.click('#gfa [data-f=k]'); const gn = await g(); assert.ok(gn > 0);
  await p.click('#un'); assert.equal(await g(), 0); assert.equal(await m(), mn); assert.ok(await p.isDisabled('#un')); await p.click('#re'); assert.equal(await g(), gn);
  const farbe = () => p.evaluate(() => getComputedStyle(document.querySelector('header')).borderBottomColor), f = await farbe(); await tab(p, 'p'); assert.ok(await p.isEnabled('#un')); assert.notEqual(await farbe(), f);
  await p.click('#un'); assert.equal(await m(), 0); assert.equal(await g(), gn); await tab(p, 's'); assert.ok(await p.isHidden('#un'));
  await p.click('#nav [data-t=m]'); assert.equal(await p.evaluate(() => TAB), 'p'); assert.deepEqual(p.errs, []);
});

test('Menü: im Getriebe nur Getriebe-Einträge, Verwerfen wirkt nur auf das jeweilige Steuergerät', async () => {
  const p = await open(), menue = () => p.click('.mn summary'), G = { name: 'GS8604_' + 'x'.repeat(70) + '.bin', mimeType: 'application/octet-stream', buffer: getriebeBin(true) }; await loadBin(p); await tab(p, 'p');
  await p.locator('#pl .pr2', { hasText: 'Schnellere Logger-Abfrage' }).locator('.sw').click(); const m = () => p.evaluate(() => W.filter((v, i) => v !== O[i]).length), g = () => p.evaluate(() => GTBIN().neu), mn = await m();
  await tab(p, 'g'); await menue(); assert.ok(await p.isHidden('#ra')); assert.ok(await p.isHidden('#gmr0')); assert.ok(await p.isVisible('#gml')); await p.setInputFiles('#gmf', G); await p.waitForSelector('#gh'); assert.ok(await p.isHidden('#gml'));
  assert.ok(await p.evaluate(() => [...document.querySelectorAll('#gtb>.hint')].every(x => x.scrollWidth <= x.clientWidth)), 'Dateiname läuft über');
  await menue(); assert.ok(await p.isDisabled('#gmr0')); await menue(); await p.click('#gfa [data-f=k]'); assert.ok(await g()); await menue(); await p.click('#gmr0'); assert.ok(!await g()); assert.equal(await m(), mn); assert.ok(await p.isHidden('#gmr0')); await p.click('#un'); assert.ok(await g());
  await tab(p, 'p'); await menue(); assert.ok(await p.isHidden('#gmr0')); await p.click('#ra'); assert.equal(await m(), 0); assert.ok(await g());
  await tab(p, 's'); await menue(); assert.ok(await p.isVisible('#ra')); assert.ok(await p.isVisible('#gmr0')); await p.click('#gmz'); assert.equal(await p.evaluate(() => GTBIN()), null); assert.deepEqual(p.errs, []);
});
