// Erzeugt app/ms4x/*.json aus den Original-XDF, mit dem Einlesen der App selbst.
// Aufruf: node scripts/build-defs.mjs   (nach neuer XDF in defs/ oder Änderung an parse())
import http from 'node:http';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { chromium } from 'playwright-core';
const R = new URL('../', import.meta.url), L = { MS430069: 'Siemens_MS43_MS430069_ENG_512K_v1.16.xdf', MS420110C6: 'Siemens_MS42_0110C6_ENG_512K_v1.3.xdf',
  ...Object.fromEntries(['430037', '430055', '430056', '430064', '430066'].map(v => ['MS' + v, `Siemens_MS43_MS${v}_ENG_512K_v1.16.xdf.gz`])), MS43X001: 'Siemens_MS43_MS43X001_512K.xdf.gz', MS43X002: 'Siemens_MS43_MS43X002_512K.xdf.gz',
  MS420110AD: 'MS42_01100AD_ENG_512KB.xdf.gz', MS411429861: 'Siemens_MS41_1429861_ENG_256K_v1.0.xdf.gz' };
const lies = f => { const b = readFileSync(new URL('defs/' + f, R)); return (f.endsWith('.gz') ? gunzipSync(b) : b).toString('utf8'); };
const srv = http.createServer((q, r) => { const f = new URL('app/' + q.url.slice(1), R); if (!existsSync(f)) return r.writeHead(404).end(); r.writeHead(200, { 'content-type': f.pathname.endsWith('.html') ? 'text/html' : 'text/javascript' }).end(readFileSync(f)); });
await new Promise(y => srv.listen(0, '127.0.0.1', y));
const b = await chromium.launch({ executablePath: [process.env.CHROME_PATH, '/opt/pw-browsers/chromium', '/usr/bin/google-chrome'].find(p => p && existsSync(p)) }), p = await b.newPage();
await p.goto(`http://127.0.0.1:${srv.address().port}/index.html`);
// MS41 und MS42 auf die Schreibweise der MS43-Liste bringen: Einheiten ohne Klammern, Kennlinien über Drehzahl als Spalte (gleiche Lage im Speicher); beim MS41 fehlen Einheiten der Achsen, sie stehen im Namen
const wie43 = k => m => { const e = u => ({ '[mg/strk]': 'mg/stk', '[1/min]': 'rpm', '[mg/stroke]': 'mg/stk', 'mg/stroke': 'mg/stk' })[u] ?? u.replace(/^\[(.*)\]$/, '$1'); m.X.u = e(m.X.u); m.Y.u = e(m.Y.u); if (/^MS41/.test(k)) { if (!m.X.u && m.c > 1 && /__n__maf/.test(m.t)) m.X.u = 'mg/stk'; if (!m.Y.u && m.r > 1 && /__n(__|$)/.test(m.t)) m.Y.u = 'rpm'; } if (m.r === 1 && m.c > 1) { [m.X, m.Y] = [m.Y, m.X]; [m.r, m.c] = [m.c, m.r]; } return m; };
for (const k in L) { const l = JSON.parse(await p.evaluate(x => JSON.stringify(dry(parse(x))), lies(L[k]))); writeFileSync(new URL(`app/ms4x/${k}.json`, R), JSON.stringify(/^MS4[12]/.test(k) ? l.map(wie43(k)) : l)); }
await b.close(); srv.close();
