// Rechenlogik des DS2-Protokolls (Java) ohne Android prüfen
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
const R = p => fileURLToPath(new URL('../' + p, import.meta.url));
test('DS2: Rahmen, Echo, Störungen, Bluetooth-Stecker, FTDI', () => {
  const d = mkdtempSync(join(tmpdir(), 'ds2-'));
  try {
    execFileSync('javac', ['-encoding', 'UTF-8', '-d', d, R('android/app/src/main/java/de/ms43/tuner/Ds2.java'), R('tests/java/Ds2Test.java')]);
    assert.match(execFileSync('java', ['-cp', d, 'de.ms43.tuner.Ds2Test'], { encoding: 'utf8' }), /Ds2 ok/);
  } finally { rmSync(d, { recursive: true }); }
});
