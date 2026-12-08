import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { cp, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { basename, dirname, join, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import { serve } from '../scripts/serve.mjs';

const entry = process.env.SAYIT_PLAYWRIGHT;
const { chromium, devices } = await import(entry ? pathToFileURL(entry).href : 'playwright');
let browser;
let local;

before(async () => {
  local = await serve();
  const channel = process.env.SAYIT_BROWSER_CHANNEL;
  const executablePath = process.env.SAYIT_BROWSER_PATH;
  browser = await chromium.launch({
    ...(executablePath ? { executablePath } : channel ? { channel } : {}),
    args: ['--no-default-browser-check', '--no-first-run'],
  });
});

after(async () => {
  await browser?.close();
  await new Promise((resolve) => local?.server.close(resolve) ?? resolve());
});

async function mobile(t, { fakeSpeech = false, emulate = true, failHistory = false } = {}) {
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
  if (failHistory) await context.addInitScript(() => Object.defineProperty(window, 'indexedDB', { value: undefined }));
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

test('composer history records only deliberate output, groups duplicates, retrieves without recording, and persists offline', async (t) => {
  const { page, context } = await mobile(t, { fakeSpeech: true });
  await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller));
  const draft = page.getByRole('textbox', { name: 'Your message' });
  await draft.fill('Unused synthetic draft');
  await page.getByRole('button', { name: 'History', exact: true }).click();
  await page.getByRole('dialog', { name: 'Message History' }).waitFor();
  await page.locator('#history-empty').waitFor({ state: 'visible' });
  await page.getByRole('button', { name: 'Done', exact: true }).click();
  const message = 'Synthetic saved message.';
  await draft.fill(message);
  await page.getByRole('button', { name: 'Show', exact: true }).click();
  await page.getByRole('button', { name: 'Back', exact: true }).click();
  await page.getByRole('button', { name: 'Speak', exact: true }).click();
  await page.waitForFunction(async () => {
    const db = await new Promise((resolve, reject) => { const request = indexedDB.open('say-it-here.history'); request.onsuccess = () => resolve(request.result); request.onerror = reject; });
    const count = await new Promise((resolve) => { const request = db.transaction('events').objectStore('events').count(); request.onsuccess = () => resolve(request.result); });
    db.close(); return count === 2;
  });
  await page.getByRole('button', { name: 'History', exact: true }).click();
  const dialog = page.getByRole('dialog', { name: 'Message History' });
  const unique = dialog.getByRole('button', { name: 'Use message: ' + message, exact: true });
  await unique.waitFor();
  assert.match(await unique.locator('..').innerText(), /2 uses/);
  await dialog.getByRole('button', { name: 'All Records', exact: true }).click();
  assert.equal(await dialog.getByRole('button', { name: /^Delete history record/ }).count(), 2);
  await dialog.getByRole('button', { name: 'Use message: ' + message, exact: true }).first().click();
  assert.equal(await draft.inputValue(), message);
  assert.equal(await page.evaluate(async () => {
    const db = await new Promise((resolve) => { const req = indexedDB.open('say-it-here.history'); req.onsuccess = () => resolve(req.result); });
    const count = await new Promise((resolve) => { const req = db.transaction('events').objectStore('events').count(); req.onsuccess = () => resolve(req.result); }); db.close(); return count;
  }), 2);
  await page.getByRole('button', { name: 'Undo replacement' }).click();
  await page.getByRole('button', { name: 'Settings', exact: true }).click();
  await page.getByLabel('Save message history').uncheck();
  await page.getByRole('button', { name: 'Type & Speak', exact: true }).click();
  await draft.fill('Not retained synthetic message.');
  await page.getByRole('button', { name: 'Show', exact: true }).click();
  await page.getByRole('button', { name: 'Back', exact: true }).click();
  await page.getByRole('button', { name: 'History', exact: true }).click();
  await dialog.getByRole('button', { name: 'All Records', exact: true }).click();
  assert.equal(await dialog.getByRole('button', { name: /^Delete history record/ }).count(), 2);
  await context.setOffline(true);
  await page.reload();
  await page.getByRole('button', { name: 'History', exact: true }).click();
  await page.getByRole('button', { name: 'Use message: ' + message, exact: true }).first().waitFor();
  await page.getByLabel('Search messages').fill('SYNTHETIC SAVED');
  assert.equal(await page.locator('.history-item').count(), 2);
  await page.getByLabel('Search messages').fill('');
  await page.getByRole('button', { name: 'Date Filter', exact: true }).click();
  await page.getByLabel('Date range').selectOption('today');
  await page.getByRole('button', { name: 'Apply', exact: true }).click();
  assert.equal(await page.locator('.history-item').count(), 2);
  await page.getByRole('button', { name: 'Date Filter', exact: true }).click();
  await page.getByRole('button', { name: 'Reset', exact: true }).click();
  await page.getByRole('button', { name: /^Delete history record/ }).first().click();
  await page.waitForFunction(async () => {
    const db = await new Promise((resolve) => { const request = indexedDB.open('say-it-here.history'); request.onsuccess = () => resolve(request.result); });
    const count = await new Promise((resolve) => { const request = db.transaction('events').objectStore('events').count(); request.onsuccess = () => resolve(request.result); }); db.close(); return count === 1;
  });
  assert.equal(await page.evaluate(() => document.activeElement.id), 'history-title');
  await page.getByRole('button', { name: 'Clear History', exact: true }).click();
  const confirm = page.getByRole('dialog', { name: 'Clear all message history?' });
  await confirm.waitFor();
  await confirm.getByRole('button', { name: 'Cancel', exact: true }).click();
  assert.equal(await page.locator('.history-item').count(), 1);
  await page.getByRole('button', { name: 'Clear History', exact: true }).click();
  await confirm.getByRole('button', { name: 'Clear history', exact: true }).click();
  await page.locator('#history-empty').waitFor({ state: 'visible' });
});

test('history storage failure does not interrupt composer communication', async (t) => {
  const { page } = await mobile(t, { fakeSpeech: true, failHistory: true });
  const draft = page.getByRole('textbox', { name: 'Your message' });
  await draft.fill('Synthetic communication remains available.');
  await page.getByRole('button', { name: 'Show', exact: true }).click();
  await page.getByText('Synthetic communication remains available.', { exact: true }).waitFor();
  await page.getByRole('button', { name: 'Back', exact: true }).click();
  await page.getByRole('button', { name: 'Speak', exact: true }).click();
  await page.waitForFunction(() => window.testSpoken.length === 1);
  assert.equal(await page.evaluate(() => window.testSpoken[0].text), 'Synthetic communication remains available.');
  assert.match(await page.locator('#talk-note').textContent(), /history could not be saved/i);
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
  await page.getByRole('button', { name: 'Edit Favorites', exact: true }).click();
  await page.getByRole('button', { name: 'Add a phrase' }).click();
  await page.getByRole('textbox', { name: 'Phrase' }).fill(phrase);
  await page.getByRole('button', { name: 'Save phrase', exact: true }).click();
  await page.getByRole('dialog', { name: 'Edit Favorites' }).getByRole('button', { name: 'Done' }).click();
  await page.getByRole('button', { name: 'Settings', exact: true }).click();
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
  await page.getByRole('dialog', { name: 'Restore settings and phrases?' }).getByRole('button', { name: 'Cancel' }).click();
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
    const release = new URL(document.querySelector('script[type=module]').src).search;
    const response = await fetch('./audio/breathing.wav' + release, { headers: { Range: 'bytes=0-31' } });
    const bytes = new Uint8Array(await response.arrayBuffer());
    return { status: response.status, size: bytes.length, marker: String.fromCharCode(...bytes.slice(0,4)) };
  });
  assert.deepEqual(clip, { status: 206, size: 32, marker: 'RIFF' });
  await offline.getByRole('button', { name: 'Speak', exact: true }).click();
  await offline.getByRole('dialog', { name: 'Show message' }).getByRole('button', { name: 'Stop', exact: true }).waitFor();
});

test('GitHub Pages project path keeps the app and offline worker in scope', async (t) => {
  const deployment = await serve(0, '/say-it-here/');
  t.after(() => new Promise((resolve) => deployment.server.close(resolve)));
  const context = await browser.newContext(devices['Pixel 7']);
  t.after(() => context.close());
  const page = await context.newPage();
  const site = deployment.origin + '/say-it-here/';
  await page.goto(site);
  await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller));
  assert.equal(await page.evaluate(async () => (await navigator.serviceWorker.ready).scope), site);
  const manifest = await (await page.request.get(site + 'manifest.webmanifest')).json();
  assert.equal(new URL(manifest.start_url, site).href, site);
  await context.setOffline(true);
  await page.reload();
  await page.getByRole('button', { name: 'Care', exact: true }).click();
  await page.getByRole('button', { name: 'I need help now', exact: true }).click();
  assert.equal(await page.locator('#shown-text').textContent(), 'I need help now.');
});

test('Thank you and Help me preserve the draft and Australian playback works offline', async (t) => {
  const { page, context } = await mobile(t, { fakeSpeech: true });
  await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller));
  await page.getByRole('button', { name: 'Settings', exact: true }).click();
  await page.getByLabel('Accent', { exact: true }).selectOption('en-AU');
  await page.getByLabel('Voice', { exact: true }).selectOption('male');
  await page.getByRole('button', { name: 'Type & Speak', exact: true }).click();
  const draft = page.getByRole('textbox', { name: 'Your message' });
  await draft.fill('Keep this draft.');
  await context.setOffline(true);
  const quick = page.getByRole('region', { name: 'Quick replies' });
  const dialog = page.getByRole('dialog', { name: 'Show message' });
  for (const [label, asset] of [['Thank you', 'thanks'], ['Help me', 'help-me']]) {
    await quick.getByRole('button', { name: label, exact: true }).click();
    assert.equal(await dialog.locator('#shown-text').textContent(), label + '.');
    const clip = await page.evaluate(async (name) => {
      const release = new URL(document.querySelector('script[type=module]').src).search;
      const response = await fetch('./audio/au-male/' + name + '.mp3' + release, { headers: { Range: 'bytes=0-31' } });
      const prefix = new Uint8Array(await response.arrayBuffer());
      return [response.status, prefix.length, prefix[0]];
    }, asset);
    assert.deepEqual(clip, [206, 32, 255]);
    await dialog.getByRole('button', { name: 'Speak', exact: true }).click();
    await dialog.getByRole('button', { name: 'Speak again', exact: true }).waitFor();
    await dialog.getByRole('button', { name: 'Back', exact: true }).click();
    assert.equal(await draft.inputValue(), 'Keep this draft.');
  }
});

async function stagedSite(t) {
  const tempRoot = resolve(tmpdir());
  const directory = await mkdtemp(join(tempRoot, 'say-it-here-update-'));
  await cp(new URL('../dist/', import.meta.url), directory, { recursive: true });
  const deployment = await serve(0, '/say-it-here/', directory);
  const context = await browser.newContext(devices['Pixel 7']);
  t.after(async () => {
    await context.close();
    await new Promise((done) => deployment.server.close(done));
    if (dirname(directory) === tempRoot && basename(directory).startsWith('say-it-here-update-')) {
      await rm(directory, { recursive: true });
    }
  });
  const site = deployment.origin + '/say-it-here/';
  const page = await context.newPage();
  await page.goto(site);
  await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller));
  return { page, context, directory, site };
}

test('an update reloads the open app and preserves favorites', async (t) => {
  const { page, context, directory, site } = await stagedSite(t);
  const workerPath = join(directory, 'sw.js');
  const htmlPath = join(directory, 'index.html');
  await page.getByRole('button', { name: 'Settings', exact: true }).click();
  const check = page.getByRole('button', { name: 'Check for updates' });
  await check.click();
  await page.getByText('Say It Here is up to date.', { exact: true }).waitFor();
  await page.getByRole('button', { name: 'Type & Speak', exact: true }).click();
  await page.getByRole('button', { name: 'Edit Favorites', exact: true }).click();
  await page.getByRole('button', { name: 'Add a phrase', exact: true }).click();
  await page.getByRole('textbox', { name: 'Phrase' }).fill('Keep this favorite.');
  await page.getByRole('button', { name: 'Save phrase', exact: true }).click();
  await page.getByRole('button', { name: 'Done', exact: true }).click();
  await page.getByRole('button', { name: 'Settings', exact: true }).click();

  const newWorker = (await readFile(workerPath, 'utf8'))
    .replace(/const RELEASE = "[^"]+";/, 'const RELEASE = "next-test-release";');
  const newHtml = (await readFile(htmlPath, 'utf8')).replace('<title>Say It Here</title>', '<title>Say It Here updated</title>');
  await writeFile(htmlPath, newHtml);
  await writeFile(workerPath, newWorker);
  await check.click();
  await page.waitForFunction(() => document.title === 'Say It Here updated');
  await page.getByRole('region', { name: 'Favorites' }).getByRole('button', { name: 'Keep this favorite.' }).waitFor();

  await writeFile(htmlPath, newHtml.replace('Say It Here updated</title>', 'Say It Here refreshed</title>'));
  await writeFile(workerPath, newWorker.replace('next-test-release', 'refresh-test-release'));
  const refresh = await context.newPage();
  await refresh.goto(site + 'refresh.html');
  await refresh.waitForURL(site);
  await refresh.waitForFunction(() => document.title === 'Say It Here refreshed');
  await refresh.getByRole('region', { name: 'Favorites' }).getByRole('button', { name: 'Keep this favorite.' }).waitFor();
});

test('each Quick Replies and Care list can be edited from its own screen', async (t) => {
  const { page } = await mobile(t, { fakeSpeech: true });
  const message = page.getByRole('dialog', { name: 'Show message' });
  const talk = page.getByRole('button', { name: 'Type & Speak', exact: true });
  for (const [id, title, original, replacement] of [
    ['quick', 'Quick replies', 'Help me.', 'I need a minute.'],
    ['urgent', 'Urgent messages', 'I need help now.', 'Please ask someone to come over.'],
    ['needs', 'What I need', 'I need the bathroom.', 'I need my glasses.'],
    ['questions', 'Questions and choices', 'I have a question.', 'Can you show me where to wait?'],
  ]) {
    const screen = id === 'quick' ? talk : page.getByRole('button', { name: 'Care', exact: true });
    await screen.click();
    const region = page.getByRole('region', { name: title, exact: true });
    await region.getByRole('button', { name: 'Edit ' + title, exact: true }).click();
    const edit = page.getByRole('dialog', { name: 'Edit ' + title, exact: true });
    assert.equal(await page.locator('nav [aria-current="page"]').getAttribute('data-page'), id === 'quick' ? 'talk' : 'care');
    await edit.getByRole('button', { name: 'Edit phrase: ' + original, exact: true }).click();
    const dialog = page.getByRole('dialog', { name: 'Edit phrase' });
    await dialog.getByRole('textbox', { name: 'Phrase' }).fill(replacement);
    await dialog.getByRole('button', { name: 'Save phrase' }).click();
    await edit.getByRole('button', { name: 'Done' }).click();
    assert.equal(await page.evaluate(() => document.activeElement.dataset.editBoard), id);
    await region.getByRole('button', { name: replacement, exact: true }).click();
    assert.equal(await message.locator('#shown-text').textContent(), replacement);
    if (id === 'urgent') {
      await message.getByRole('button', { name: 'Speak', exact: true }).click();
      await page.waitForFunction(() => window.testSpoken.length === 1);
      assert.equal(await page.evaluate(() => window.testSpoken[0].text), replacement);
    }
    await message.getByRole('button', { name: 'Back', exact: true }).click();
  }
  await page.reload();
  await page.getByRole('button', { name: 'Care', exact: true }).click();
  await page.getByRole('button', { name: 'I need my glasses.', exact: true }).waitFor();
});

test('new board phrases can be added offline, backed up, removed and restored', async (t) => {
  const { page, context } = await mobile(t);
  await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller));
  await context.setOffline(true);
  await page.getByRole('button', { name: 'Edit Quick replies', exact: true }).click();
  const phrase = 'Please face me when you talk.';
  await page.getByRole('button', { name: 'Add a phrase' }).click();
  const dialog = page.getByRole('dialog', { name: 'Add a phrase' });
  await dialog.getByRole('textbox', { name: 'Phrase' }).fill(phrase);
  await dialog.getByRole('button', { name: 'Save phrase' }).click();
  await page.getByRole('button', { name: 'Done' }).click();
  await page.getByRole('button', { name: 'Settings', exact: true }).click();
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'Download backup', exact: true }).click(),
  ]);
  const chunks = [];
  for await (const chunk of await download.createReadStream()) chunks.push(chunk);
  const file = { name: 'board-backup.json', mimeType: 'application/json', buffer: Buffer.concat(chunks) };
  const backup = JSON.parse(file.buffer);
  assert.ok(backup.profile.boards.quick.some((entry) => entry.text === phrase));
  await page.getByRole('button', { name: 'Type & Speak', exact: true }).click();
  await page.getByRole('button', { name: 'Edit Quick replies', exact: true }).click();
  await page.getByRole('button', { name: 'Remove phrase: ' + phrase, exact: true }).click();
  await page.getByRole('button', { name: 'Remove phrase', exact: true }).click();
  assert.equal(await page.getByRole('button', { name: 'Edit phrase: ' + phrase, exact: true }).count(), 0);
  await page.getByRole('button', { name: 'Done' }).click();
  await page.getByRole('button', { name: 'Settings', exact: true }).click();
  await page.locator('#backup-file').setInputFiles(file);
  await page.getByRole('button', { name: 'Restore backup', exact: true }).click();
  await page.getByRole('button', { name: 'Type & Speak', exact: true }).click();
  const draft = page.getByRole('textbox', { name: 'Your message' });
  await draft.fill('Keep this draft.');
  const quick = page.getByRole('region', { name: 'Quick replies' });
  await quick.getByRole('button', { name: phrase, exact: true }).click();
  assert.equal(await page.locator('#shown-text').textContent(), phrase);
  await page.getByRole('button', { name: 'Back', exact: true }).click();
  assert.equal(await draft.inputValue(), 'Keep this draft.');
});

test('one voice picker works for American, British and Australian accents', async (t) => {
  const { page, context } = await mobile(t);
  await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller));
  await context.setOffline(true);
  await page.getByRole('button', { name: 'Settings', exact: true }).click();
  for (const accent of ['en-US', 'en-GB', 'en-AU']) {
    await page.getByLabel('Accent', { exact: true }).selectOption(accent);
    for (const gender of ['male', 'female']) {
      await page.getByLabel('Voice', { exact: true }).selectOption(gender);
      const profile = await page.evaluate(() => JSON.parse(localStorage.getItem('say-it-here.profile')));
      assert.equal(profile.accent, accent);
      assert.equal(profile.gender, gender);
      await page.getByRole('button', { name: 'Test sound', exact: true }).click();
      await page.getByRole('button', { name: 'Stop', exact: true }).waitFor();
      await page.getByRole('button', { name: 'Test sound', exact: true }).waitFor();
      assert.equal(await page.locator('#settings-note').isVisible(), false);
    }
  }
});

test('normal navigation loads the new release online and keeps a complete older release offline', async (t) => {
  const { page, context, directory } = await stagedSite(t);
  const quick = page.getByRole('region', { name: 'Quick replies' });
  await quick.getByRole('button', { name: 'Yes', exact: true }).waitFor();

  const htmlPath = join(directory, 'index.html');
  const oldHtml = await readFile(htmlPath, 'utf8');
  const oldVersion = /app\.js\?v=([a-f\d]+)/.exec(oldHtml)?.[1];
  assert.ok(oldVersion, 'the built entrypoint has a release version');
  const nextVersion = 'a1b2c3d4e5f67890';
  assert.notEqual(nextVersion, oldVersion);
  // Leave the worker on the old release to simulate opening just before the
  // browser finishes installing the new worker.
  for (const file of ['index.html', 'app.js', 'output.js', 'model.js']) {
    const path = join(directory, file);
    const old = await readFile(path, 'utf8');
    const next = old.replaceAll('?v=' + oldVersion, '?v=' + nextVersion)
      .replace("label: 'Yes', text: 'Yes.'", "label: 'Certainly', text: 'Yes.'");
    await writeFile(path, next);
  }

  await page.reload();
  await quick.getByRole('button', { name: 'Certainly', exact: true }).waitFor();
  assert.equal(await page.locator('script[type=module]').getAttribute('src'), './app.js?v=' + nextVersion);

  await context.setOffline(true);
  await page.reload();
  await quick.getByRole('button', { name: 'Yes', exact: true }).waitFor();
  assert.equal(await page.locator('script[type=module]').getAttribute('src'), './app.js?v=' + oldVersion);
});

test('one install action prompts directly, handles dismissal, and offers focused fallback help', async (t) => {
  const { page } = await mobile(t, { emulate: false });
  const install = page.getByRole('button', { name: 'Install app', exact: true });
  await install.click();
  await page.getByRole('dialog', { name: 'Install Say It Here' }).waitFor();
  await page.getByRole('button', { name: 'Done', exact: true }).click();
  await page.evaluate(() => {
    window.installCalls = 0;
    window.offerInstall = (outcome) => {
      const event = new Event('beforeinstallprompt', { cancelable: true });
      event.prompt = async () => { window.installCalls += 1; };
      event.userChoice = Promise.resolve({ outcome });
      window.dispatchEvent(event);
    };
    window.offerInstall('dismissed');
  });
  await install.click();
  assert.equal(await page.evaluate(() => window.installCalls), 1);
  assert.equal(await page.getByRole('dialog', { name: 'Install Say It Here' }).isVisible(), false);
  await install.click();
  await page.getByRole('dialog', { name: 'Install Say It Here' }).waitFor();
  await page.getByRole('button', { name: 'Done', exact: true }).click();
  await page.evaluate(() => window.offerInstall('accepted'));
  await install.click();
  await install.waitFor({ state: 'hidden' });
  assert.equal(await page.evaluate(() => window.installCalls), 2);
  await page.evaluate(() => window.dispatchEvent(new Event('appinstalled')));
  assert.equal(await install.isVisible(), false);
  assert.equal(await page.getByRole('button', { name: 'Install on this device' }).count(), 0);
});
