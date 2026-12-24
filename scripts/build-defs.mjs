// Erzeugt app/ms4x/*.json aus den Original-XDF, mit dem Einlesen der App selbst.
// Aufruf: node scripts/build-defs.mjs   (nach neuer XDF in defs/ oder Änderung an parse())
import http from 'node:http';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { chromium } from 'playwright-core';
const R = new URL('../', import.meta.url), L = { MS430069: 'Siemens_MS43_MS430069_ENG_512K_v1.16.xdf', MS420110C6: 'Siemens_MS42_0110C6_ENG_512K_v1.3.xdf' };
const srv = http.createServer((q, r) => { const f = new URL('app/' + q.url.slice(1), R); if (!existsSync(f)) return r.writeHead(404).end(); r.writeHead(200, { 'content-type': f.pathname.endsWith('.html') ? 'text/html' : 'text/javascript' }).end(readFileSync(f)); });
await new Promise(y => srv.listen(0, '127.0.0.1', y));
const b = await chromium.launch({ executablePath: [process.env.CHROME_PATH, '/opt/pw-browsers/chromium', '/usr/bin/google-chrome'].find(p => p && existsSync(p)) }), p = await b.newPage();
await p.goto(`http://127.0.0.1:${srv.address().port}/index.html`);
// MS42 auf die Schreibweise der MS43-Liste bringen: Einheiten ohne Klammern, Kennlinien über Drehzahl als Spalte (gleiche Lage im Speicher)
const wie43 = m => { const e = u => ({ '[mg/strk]': 'mg/stk', '[1/min]': 'rpm' })[u] ?? u.replace(/^\[(.*)\]$/, '$1'); m.X.u = e(m.X.u); m.Y.u = e(m.Y.u); if (m.r === 1 && m.c > 1) { [m.X, m.Y] = [m.Y, m.X]; [m.r, m.c] = [m.c, m.r]; } return m; };
for (const k in L) { const l = JSON.parse(await p.evaluate(x => JSON.stringify(dry(parse(x))), readFileSync(new URL('defs/' + L[k], R), 'utf8'))); writeFileSync(new URL(`app/ms4x/${k}.json`, R), JSON.stringify(k.startsWith('MS42') ? l.map(wie43) : l)); }
await b.close(); srv.close();
