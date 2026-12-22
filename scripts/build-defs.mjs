// Erzeugt app/ms4x/MS430069.json aus der Original-XDF, mit dem Einlesen der App selbst.
// Aufruf: node scripts/build-defs.mjs   (nach neuer XDF in defs/ oder Änderung an parse())
import http from 'node:http';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { chromium } from 'playwright-core';
const R = new URL('../', import.meta.url), xdf = readFileSync(new URL('defs/Siemens_MS43_MS430069_ENG_512K_v1.16.xdf', R), 'utf8');
const srv = http.createServer((q, r) => { const f = new URL('app/' + q.url.slice(1), R); if (!existsSync(f)) return r.writeHead(404).end(); r.writeHead(200, { 'content-type': f.pathname.endsWith('.html') ? 'text/html' : 'text/javascript' }).end(readFileSync(f)); });
await new Promise(y => srv.listen(0, '127.0.0.1', y));
const b = await chromium.launch({ executablePath: [process.env.CHROME_PATH, '/opt/pw-browsers/chromium', '/usr/bin/google-chrome'].find(p => p && existsSync(p)) }), p = await b.newPage();
await p.goto(`http://127.0.0.1:${srv.address().port}/index.html`);
writeFileSync(new URL('app/ms4x/MS430069.json', R), await p.evaluate(x => JSON.stringify(dry(parse(x))), xdf));
await b.close(); srv.close();
