import test from 'node:test';
import assert from 'node:assert/strict';
import {
  defaults, validateProfile, saveProfile, readProfile, encodeBackup, decodeBackup,
  localEnglishVoices, MAX_BACKUP_BYTES, MAX_FAVORITES, PROFILE_KEY,
} from '../src/model.js';

test('starter profile and backup round-trip without draft or extra properties', () => {
  const profile = { ...defaults(), size: 'extra', draft: 'private draft' };
  const restored = decodeBackup(encodeBackup(profile));
  assert.deepEqual(restored, { ...defaults(), size: 'extra' });
  assert.equal('draft' in restored, false);
});

test('validates, trims and bounds imported favorites', () => {
  const profile = defaults();
  profile.favorites = [{ id: 'a', text: '  Hello  ' }];
  assert.equal(validateProfile(profile).favorites[0].text, 'Hello');
  assert.throws(() => validateProfile({ ...profile, favorites: [...profile.favorites, { id: 'b', text: 'hello' }] }), /same phrase/);
  assert.throws(() => validateProfile({ ...profile, favorites: Array(MAX_FAVORITES + 1).fill({ id: 'x', text: 'x' }) }), /supported/);
  assert.throws(() => validateProfile({ ...profile, version: 2 }), /supported/);
});

test('rejects malformed, oversized and unrelated files', () => {
  assert.throws(() => decodeBackup('['), /valid/);
  assert.throws(() => decodeBackup('{"format":"other"}'), /valid/);
  assert.throws(() => decodeBackup(' '.repeat(MAX_BACKUP_BYTES + 1)), /large/);
});

test('missing or corrupt storage provides safe defaults', () => {
  assert.deepEqual(readProfile({ getItem: () => null }), { profile: defaults(), error: '' });
  assert.match(readProfile({ getItem: () => '{invalid' }).error, /unavailable/);
  assert.deepEqual(readProfile(undefined).profile, defaults());
});

test('validates before storage and keeps the saved value on a write error', () => {
  const data = new Map();
  const storage = { getItem: (key) => data.get(key) ?? null, setItem: (key, value) => data.set(key, value) };
  const original = saveProfile(storage, defaults());
  assert.throws(() => saveProfile(storage, { ...original, size: 'unexpected' }));
  assert.throws(() => saveProfile({ ...storage, setItem: () => { throw new Error('quota'); } }, { ...original, size: 'large' }));
  assert.deepEqual(JSON.parse(data.get(PROFILE_KEY)), original);
});

test('uses only explicitly local English voices', () => {
  const voice = { name: 'Local', lang: 'en_US', localService: true };
  assert.deepEqual(localEnglishVoices({ getVoices: () => [
    voice, { ...voice, localService: false }, { ...voice, lang: 'es' }, { lang: 'en' },
  ] }), [voice]);
});
