import test from 'node:test';
import assert from 'node:assert/strict';
import { createOutput } from '../src/output.js';
import { VOICE_PACKS } from '../src/voices.js';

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
  fixture.output.speak({ text: '  A new message.\nNext line.' }, { voice: 'local' });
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

test('every bundled accent plays male and female recordings without a device voice', async () => {
  const played = [];
  const fixture = testOutput({ makeAudio: (source) => ({
    play: async () => { played.push(source); },
    pause() {},
  }) });
  for (const [accent, pack] of Object.entries(VOICE_PACKS)) {
    for (const gender of ['male', 'female']) {
      fixture.output.speak({ text: 'Thank you.', clip: 'thanks' }, { accent, gender });
      assert.equal(new URL(played.at(-1)).pathname.split('/').at(-2), pack[gender].folder);
      assert.ok(played.at(-1).endsWith('/thanks.mp3'));
    }
  }
  await Promise.resolve();
  assert.equal(fixture.spoken.length, 0);
});

test('typed messages find male and female device voices for each selected accent', () => {
  const voices = [
    { name: 'David', lang: 'en-US', voiceURI: 'david', localService: true },
    { name: 'Samantha', lang: 'en-US', voiceURI: 'samantha', localService: true },
    { name: 'Daniel', lang: 'en-GB', voiceURI: 'daniel', localService: true },
    { name: 'Serena', lang: 'en-GB', voiceURI: 'serena', localService: true },
    { name: 'Tim', lang: 'en-AU', voiceURI: 'remote', localService: false },
    { name: 'Lee', lang: 'en_AU', voiceURI: 'lee', localService: true },
    { name: 'Karen (Premium)', lang: 'en-AU', voiceURI: 'karen', localService: true },
    { name: 'Canadian English Male', lang: 'en-CA', voiceURI: 'canada', localService: true },
  ];
  const fixture = testOutput({ voices });
  for (const accent of ['en-US', 'en-GB', 'en-AU', 'en-CA']) {
    for (const gender of accent === 'en-CA' ? ['male'] : ['male', 'female']) {
      fixture.output.speak({ text: 'A new message.' }, { accent, gender });
    }
  }
  assert.deepEqual(fixture.spoken.map(({ voice }) => voice.voiceURI),
    ['david', 'samantha', 'daniel', 'serena', 'lee', 'karen', 'canada']);
});

test('a missing matching voice leaves the display available; a manually selected voice can speak', () => {
  const fixture = testOutput({ voices: [
    { name: 'Karen', lang: 'en-AU', voiceURI: 'au-female', localService: true },
    { name: 'Lee', lang: 'en-AU', voiceURI: 'au-cloud', localService: false },
    { name: 'David', lang: 'en-US', voiceURI: 'us', localService: true },
    { name: 'Unclassified local voice', lang: 'en-AU', voiceURI: 'au-local', localService: true },
  ] });
  fixture.output.speak({ text: 'Private typed text.' }, { accent: 'en-AU', gender: 'male' });
  assert.equal(fixture.spoken.length, 0);
  assert.match(fixture.status.at(-1).problem, /matching device voice/);
  fixture.output.speak({ text: 'Yes.', clip: 'yes' }, { accent: 'en-AU', gender: 'male', voice: 'au-local' });
  assert.equal(fixture.spoken[0].voice.voiceURI, 'au-local');
});
