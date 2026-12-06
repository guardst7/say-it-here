import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { serve } from '../scripts/serve.mjs';

const entry = process.env.SAYIT_PLAYWRIGHT;
const { chromium, devices } = await import(entry ? pathToFileURL(entry).href : 'playwright');
let browser;
let local;

before(async () => {
  local = await serve();
  const channel = process.env.SAYIT_BROWSER_CHANNEL;
  browser = await chromium.launch({
    ...(channel ? { channel } : {}),
    args: ['--no-default-browser-check', '--no-first-run'],
  });
});

after(async () => {
  await browser?.close();
  await new Promise((resolve) => local?.server.close(resolve) ?? resolve());
});

async function mobile(t, { fakeSpeech = false, emulate = true } = {}) {
  const context = await browser.newContext(emulate ? devices['Pixel 7'] : {});
  t.after(() => context.close());
  if (fakeSpeech) {
    await context.addInitScript(() => {
      window.testSpoken = [];
      const fake = new EventTarget();
      window.SpeechSynthesisUtterance = class { constructor(text) { this.text = text; } };
      fake.getVoices = () => [
        { voiceURI: 'local-test', name: 'Local test', lang: 'en-US', localService: true, default: true },
        { voiceURI: 'cloud-test', name: 'Remote', lang: 'en-US', localService: false },
      ];
      fake.speak = (speech) => {
        window.testSpoken.push({ text: speech.text, voice: speech.voice.voiceURI });
        speech.onstart?.();
        setTimeout(() => speech.onend?.(), 60);
      };
      fake.cancel = () => {};
      Object.defineProperty(window, 'speechSynthesis', { value: fake });
    });
  }
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  t.after(() => assert.deepEqual(errors, []));
  await page.goto(local.origin);
  return { page, context };
}

test('keyboard Show, exact draft, Escape, and Undo clear', async (t) => {
  const { page } = await mobile(t, { emulate: false });
  const draft = page.getByRole('textbox', { name: 'Your message' });
  const show = page.getByRole('button', { name: 'Show', exact: true });
  await draft.fill('First line.\nSecond line.');
  await show.focus();
  await page.keyboard.press('Enter');
  const dialog = page.getByRole('dialog', { name: 'Show message' });
  await dialog.waitFor();
  assert.equal(await dialog.locator('#shown-text').textContent(), 'First line.\nSecond line.');
  assert.equal(await page.evaluate(() => document.activeElement.id), 'shown-text');
  await page.keyboard.press('Escape');
  await dialog.waitFor({ state: 'hidden' });
  assert.equal(await page.evaluate(() => document.activeElement.id), 'show');
  await page.getByRole('button', { name: 'Clear', exact: true }).click();
  assert.equal(await draft.inputValue(), '');
  await page.getByRole('button', { name: 'Undo clear' }).click();
  assert.equal(await draft.inputValue(), 'First line.\nSecond line.');
});

test('quick replies and urgent Care preserve the draft and show in two actions', async (t) => {
  const { page } = await mobile(t, { fakeSpeech: true });
  const draft = page.getByRole('textbox', { name: 'Your message' });
  await draft.fill('Save this thought');
  await page.getByRole('button', { name: 'Yes', exact: true }).click();
  assert.equal(await page.locator('#shown-text').textContent(), 'Yes.');
  assert.equal(await page.evaluate(() => window.testSpoken.length), 0);
  await page.getByRole('button', { name: 'Back', exact: true }).click();
  await page.getByRole('button', { name: 'Care', exact: true }).click();
  await page.getByRole('button', { name: 'I need help now', exact: true }).click();
  await page.getByRole('dialog', { name: 'Show message' }).waitFor();
  assert.equal(await page.locator('#shown-text').textContent(), 'I need help now.');
  await page.getByRole('button', { name: 'Back', exact: true }).click();
  await page.getByRole('button', { name: 'Type & Speak', exact: true }).click();
  assert.equal(await draft.inputValue(), 'Save this thought');
});

test('typed speech selects an explicitly local voice and sends no message request', async (t) => {
  const { page } = await mobile(t, { fakeSpeech: true });
  const requests = [];
  page.on('request', (request) => requests.push(request.url()));
  const message = 'My synthetic message.';
  await page.getByRole('textbox', { name: 'Your message' }).fill(message);
  await page.getByRole('button', { name: 'Speak', exact: true }).click();
  await page.waitForFunction(() => window.testSpoken.length === 1);
  assert.deepEqual(await page.evaluate(() => window.testSpoken), [{ text: message, voice: 'local-test' }]);
  assert.ok(!requests.some((url) => decodeURIComponent(url).includes(message)));
});

test('favorites persist, are rendered as text and reject an invalid backup', async (t) => {
  const { page } = await mobile(t);
  const phrase = 'Please write that down. <b>Example</b>';
  await page.getByRole('button', { name: 'Settings', exact: true }).click();
  await page.getByRole('button', { name: 'Add a phrase' }).click();
  await page.getByRole('textbox', { name: 'Phrase' }).fill(phrase);
  await page.getByRole('button', { name: 'Save phrase', exact: true }).click();
  await page.getByRole('dialog', { name: 'Add a phrase' }).waitFor({ state: 'hidden' });
  await page.locator('#backup-file').setInputFiles({ name: 'invalid.json', mimeType: 'application/json', buffer: Buffer.from('{"invalid":true}') });
  await page.getByText('Choose a valid Say It Here backup file.').first().waitFor();
  await page.reload();
  await page.getByRole('button', { name: phrase, exact: true }).click();
  assert.equal(await page.locator('#shown-text').textContent(), phrase);
  assert.equal(await page.locator('#shown-text b').count(), 0);
});

test('valid backup requires confirmation and replaces settings atomically', async (t) => {
  const { page } = await mobile(t);
  await page.getByRole('button', { name: 'Settings', exact: true }).click();
  const data = {
    format: 'say-it-here',
    profile: { version: 1, voice: '', size: 'extra', autospeak: false, favorites: [{ id: 'restored', text: 'A recovered phrase.' }] },
  };
  const file = { name: 'valid.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(data)) };
  await page.locator('#backup-file').setInputFiles(file);
  await page.getByRole('dialog', { name: 'Replace your settings and favorites?' }).getByRole('button', { name: 'Cancel' }).click();
  assert.equal(await page.getByLabel('Message size').inputValue(), 'standard');
  await page.locator('#backup-file').setInputFiles(file);
  await page.getByRole('button', { name: 'Restore backup', exact: true }).click();
  assert.equal(await page.getByLabel('Message size').inputValue(), 'extra');
  await page.getByRole('button', { name: 'Type & Speak', exact: true }).click();
  await page.getByRole('button', { name: 'A recovered phrase.' }).click();
  assert.equal(await page.locator('#shown-text').getAttribute('data-size'), 'extra');
});

test('install manifest, cached media, and cold offline reload', async (t) => {
  const { page, context } = await mobile(t);
  await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller));
  const manifest = await (await page.request.get(local.origin + '/manifest.webmanifest')).json();
  assert.equal(manifest.display, 'standalone');
  assert.ok(manifest.icons.some(({ sizes }) => sizes === '512x512'));
  await context.setOffline(true);
  await page.close();
  const offline = await context.newPage();
  await offline.goto(local.origin);
  await offline.getByRole('button', { name: 'Care', exact: true }).click();
  await offline.getByRole('button', { name: 'I am having trouble breathing', exact: true }).click();
  assert.equal(await offline.locator('#shown-text').textContent(), 'I am having trouble breathing.');
  const clip = await offline.evaluate(async () => {
    const response = await fetch('./audio/breathing.wav', { headers: { Range: 'bytes=0-31' } });
    const bytes = new Uint8Array(await response.arrayBuffer());
    return { status: response.status, size: bytes.length, marker: String.fromCharCode(...bytes.slice(0,4)) };
  });
  assert.deepEqual(clip, { status: 206, size: 32, marker: 'RIFF' });
  await offline.getByRole('button', { name: 'Speak', exact: true }).click();
  await offline.getByRole('dialog', { name: 'Show message' }).getByRole('button', { name: 'Stop', exact: true }).waitFor();
});
