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

test('Australian presets play matching bundled voices without a speech engine voice', async () => {
  const played = [];
  const fixture = testOutput({ makeAudio: (source) => ({
    play: async () => { played.push(source); },
    pause() {},
  }) });
  fixture.output.speak({ text: 'Thank you.', clip: 'thanks' }, 'preset:au-male');
  fixture.output.speak({ text: 'Help me.', clip: 'help-me' }, 'preset:au-female');
  await Promise.resolve();
  assert.match(played[0], /audio\/au-male\/thanks\.wav$/);
  assert.match(played[1], /audio\/au-female\/help-me\.wav$/);
  assert.equal(fixture.spoken.length, 0);
});

test('Australian typing uses the matching local accent and gender', () => {
  const remote = { name: 'Tim', lang: 'en-AU', voiceURI: 'remote', localService: false };
  const karen = { name: 'Karen (Premium)', lang: 'en-AU', voiceURI: 'karen', localService: true };
  const lee = { name: 'Lee', lang: 'en_AU', voiceURI: 'lee', localService: true };
  const other = { name: 'Lee', lang: 'en-US', voiceURI: 'other', default: true, localService: true };
  const fixture = testOutput({ voices: [remote, karen, other, lee] });
  fixture.output.speak({ text: 'First message.' }, 'preset:au-male');
  fixture.output.speak({ text: 'Second message.' }, 'preset:au-female');
  assert.equal(fixture.spoken[0].voice, lee);
  assert.equal(fixture.spoken[1].voice, karen);
});

test('an unmatched Australian male voice does not silently substitute a different voice', () => {
  const fixture = testOutput({ voices: [
    { name: 'Karen', lang: 'en-AU', voiceURI: 'au-female', localService: true },
    { name: 'Lee', lang: 'en-AU', voiceURI: 'au-cloud', localService: false },
    { name: 'David', lang: 'en-US', voiceURI: 'us', localService: true },
  ] });
  fixture.output.speak({ text: 'Private typed text.' }, 'preset:au-male');
  assert.equal(fixture.spoken.length, 0);
  assert.match(fixture.status.at(-1).problem, /Australian system voice/);
});
