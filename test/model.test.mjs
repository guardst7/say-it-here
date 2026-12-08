import { readFile } from 'node:fs/promises';
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CARE, QUICK, boardMessage, defaults, validateProfile, saveProfile, readProfile, encodeBackup, decodeBackup,
  localEnglishVoices, MAX_BACKUP_BYTES, MAX_FAVORITES, PROFILE_KEY,
} from '../src/model.js';
import { VOICE_PACKS, VOICE_SAMPLE } from '../src/voices.js';
import { filterHistory, uniqueHistory } from '../src/history.js';

test('message history filters before exact-text grouping and preserves duplicate usage counts', () => {
  const now = new Date(2026, 11, 7, 12);
  const records = [
    { id: 'a', text: 'Synthetic message', timestamp: new Date(2026, 11, 7, 10).toISOString(), action: 'show' },
    { id: 'b', text: 'Synthetic message', timestamp: new Date(2026, 11, 6, 10).toISOString(), action: 'speak' },
    { id: 'c', text: 'synthetic MESSAGE', timestamp: new Date(2026, 11, 7, 9).toISOString(), action: 'speak' },
  ];
  assert.equal(filterHistory(records, { query: 'SYNTHETIC', range: 'today', now }).length, 2);
  assert.deepEqual(uniqueHistory(filterHistory(records, { range: 'today', now })), [
    { text: 'Synthetic message', count: 1, timestamp: records[0].timestamp },
    { text: 'synthetic MESSAGE', count: 1, timestamp: records[2].timestamp },
  ]);
  assert.equal(uniqueHistory(filterHistory(records, { range: 'all', now }))[0].count, 2);
  assert.equal(uniqueHistory([...records].reverse())[0].timestamp, records[0].timestamp);
  assert.equal(filterHistory(records, { range: 'custom', start: '2026-12-07', end: '2026-12-07', now }).length, 2);
});

test('history preference defaults on, migrates existing profiles, and stays in backups without history records', () => {
  const profile = defaults();
  assert.equal(profile.saveHistory, true);
  assert.equal(validateProfile({ ...profile, saveHistory: false }).saveHistory, false);
  assert.equal('history' in decodeBackup(encodeBackup(profile)), false);
  const old = { ...profile }; delete old.saveHistory;
  assert.equal(validateProfile(old).saveHistory, true);
});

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


test('both new quick replies have the exact requested wording', () => {
  assert.equal(QUICK.find(({ label }) => label === 'Thank you').text, 'Thank you.');
  assert.equal(QUICK.find(({ label }) => label === 'Help me').text, 'Help me.');
});

test('every scripted recording exists in each corresponding offline voice', async () => {
  const messages = [...QUICK, ...Object.values(CARE).flat(), VOICE_SAMPLE];
  const expected = new Set();
  for (const message of messages) {
    if (message.clip) expected.add(message.clip + '.wav');
    for (const { male, female } of Object.values(VOICE_PACKS)) {
      for (const voice of [male, female]) expected.add(voice.folder + '/' + (message.packClip ?? message.clip) + '.mp3');
    }
  }
  for (const name of expected) {
    const bytes = await readFile(new URL('../src/audio/' + name, import.meta.url));
    assert.ok(bytes.length > 1000, name);
    if (name.endsWith('.mp3')) {
      assert.equal(bytes[0], 255, name);
      assert.equal(bytes[1] & 224, 224, name);
    } else {
      assert.equal(bytes.subarray(0, 4).toString(), 'RIFF', name);
      assert.equal(bytes.subarray(8, 12).toString(), 'WAVE', name);
    }
  }
});

test('old profiles and backups populate starter boards without dropping favorites', () => {
  const { boards, ...old } = defaults();
  old.favorites = [{ id: 'existing', text: 'Keep my existing phrase.' }];
  assert.deepEqual(validateProfile(old), { ...old, boards });
  const customBoards = { ...boards, quick: [] };
  const backup = JSON.stringify({ format: 'say-it-here', profile: old });
  assert.deepEqual(decodeBackup(backup, customBoards).boards, customBoards);
});

test('all custom phrase lists round-trip and reject malformed data', () => {
  const profile = defaults();
  for (const board of Object.keys(profile.boards)) {
    profile.boards[board] = [{ id: 'custom', text: '  My phrase for ' + board + '.  ' }];
  }
  profile.boards.urgent = [];
  const restored = decodeBackup(encodeBackup(profile));
  assert.deepEqual(restored.boards.urgent, []);
  assert.equal(restored.boards.quick[0].text, 'My phrase for quick.');
  assert.equal(restored.boards.needs[0].text, 'My phrase for needs.');
  assert.equal(restored.boards.questions[0].text, 'My phrase for questions.');
  assert.throws(() => validateProfile({ ...profile, boards: { ...profile.boards, urgent: null } }), /Urgent messages/);
  assert.throws(() => validateProfile({
    ...profile, boards: { ...profile.boards, quick: [{ id: 'a', text: 'Hello' }, { id: 'b', text: 'hello' }] },
  }), /same phrase/);
});

test('changing a starter phrase removes the old label and its offline audio', () => {
  const saved = defaults().boards.urgent[0];
  assert.equal(boardMessage('urgent', saved).clip, 'help');
  const edited = { ...saved, text: 'Please ask someone to come over.' };
  assert.deepEqual(boardMessage('urgent', edited), edited);
  const imported = validateProfile({ ...defaults(), boards: { ...defaults().boards, urgent: [
    { ...edited, clip: 'help', label: 'Misleading', packClip: 'breathing' },
  ] } });
  assert.deepEqual(boardMessage('urgent', imported.boards.urgent[0]), edited);
});

test('legacy Australian voice preferences migrate without losing saved phrases', () => {
  const old = defaults();
  delete old.accent;
  delete old.gender;
  old.voice = 'preset:au-male';
  const updated = validateProfile(old);
  assert.equal(updated.accent, 'en-AU');
  assert.equal(updated.gender, 'male');
  assert.equal(updated.voice, '');
  assert.deepEqual(updated.boards, old.boards);
});
