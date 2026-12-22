import test from 'node:test';
import assert from 'node:assert/strict';
import { checkVersion, compareVersions, isValidVersion, versionFromSource } from '../scripts/check-version.mjs';

const c = (headVersion, base, files) => checkVersion({ headVersion, baseVersions: [base], changedFiles: files });

test('App geändert: Version muss steigen', () => {
  assert.equal(c('v3', 'v2', ['app/obd.js']).ok, true);
  assert.equal(c('v2', 'v2', ['app/obd.js']).ok, false);
  assert.equal(c('v2', 'v2', ['android/app/build.gradle']).ok, false);
});
test('Nur Doku geändert: gleiche Version erlaubt, Rückschritt nie', () => {
  assert.equal(c('v2', 'v2', ['README.md']).ok, true);
  assert.equal(c('v1', 'v2', ['README.md']).ok, false);
});
test('Versionen werden als Zahl verglichen', () => {
  assert.ok(compareVersions('v10', 'v9') > 0);
  assert.equal(isValidVersion('v01'), false);
  assert.equal(isValidVersion('1.0'), false);
  assert.equal(versionFromSource("self.APP_VERSION = 'v7';"), 'v7');
});
