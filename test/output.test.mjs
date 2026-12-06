import test from 'node:test';
import assert from 'node:assert/strict';
import { createOutput } from '../src/output.js';

function testOutput({ voices = [], makeAudio } = {}) {
  const spoken = [];
  const status = [];
  const timers = new Map();
  let count = 0;
  let cancelled = 0;
  const output = createOutput({
    engine: { getVoices: () => voices, speak: (value) => spoken.push(value), cancel: () => ++cancelled },
    Utterance: class { constructor(text) { this.text = text; } },
    makeAudio,
    notify: (value) => status.push(value),
    schedule: (fn) => { timers.set(++count, fn); return count; },
    clear: (id) => timers.delete(id),
  });
  return { output, spoken, status, timers, cancelled: () => cancelled };
}

test('speaks the exact original text using a local selected voice', () => {
  const selected = { lang: 'en-US', voiceURI: 'local', localService: true };
  const second = { lang: 'en-GB', voiceURI: 'other', default: true, localService: true };
  const fixture = testOutput({ voices: [second, selected] });
  fixture.output.speak({ text: '  A new message.\nNext line.' }, 'local');
  assert.equal(fixture.spoken[0].text, '  A new message.\nNext line.');
  assert.equal(fixture.spoken[0].voice, selected);
  fixture.spoken[0].onend();
  assert.equal(fixture.status.at(-1).active, false);
  assert.equal(fixture.timers.size, 0);
});

test('ignored remote voice leaves a visible fallback state', () => {
  const fixture = testOutput({ voices: [{ lang: 'en', localService: false }] });
  fixture.output.speak({ text: 'Private text.' });
  assert.equal(fixture.spoken.length, 0);
  assert.match(fixture.status.at(-1).problem, /Sound is unavailable/);
});

test('a failed or timed-out utterance stops cleanly and preserves newer playback', () => {
  const fixture = testOutput({ voices: [{ lang: 'en', localService: true }] });
  fixture.output.speak({ text: 'First' });
  fixture.output.speak({ text: 'Second' });
  fixture.spoken[0].onerror();
  assert.equal(fixture.status.at(-1).active, true);
  assert.equal(fixture.cancelled(), 1);
  fixture.timers.values().next().value();
  assert.equal(fixture.cancelled(), 2);
  assert.equal(fixture.status.at(-1).active, false);
  assert.match(fixture.status.at(-1).problem, /Sound is unavailable/);
});

test('fixed phrases play a bundled clip without a voice and can be stopped', async () => {
  let url;
  let paused = false;
  const makeAudio = (requestedURL) => {
    url = requestedURL;
    return { play: async () => {}, pause: () => { paused = true; } };
  };
  const fixture = testOutput({ makeAudio });
  fixture.output.speak({ text: 'I need help now.', clip: 'help' });
  await Promise.resolve();
  assert.match(url, /audio\/help\.wav$/);
  assert.equal(fixture.spoken.length, 0);
  fixture.output.stop();
  assert.equal(paused, true);
  assert.equal(fixture.status.at(-1).active, false);
});

test('blocked clip playback ends and reports the silent fallback', async () => {
  const fixture = testOutput({ makeAudio: () => ({ play: () => Promise.reject(new Error('blocked')), pause() {} }) });
  fixture.output.speak({ text: 'Yes.', clip: 'yes' });
  await Promise.resolve();
  assert.match(fixture.status.at(-1).problem, /show this message/);
});
