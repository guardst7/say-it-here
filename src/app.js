import {
  BOARD_TITLES, PROFILE_KEY, MAX_BACKUP_BYTES, MAX_BOARD_PHRASES, MAX_FAVORITES, MAX_DRAFT,
  boardMessage, defaults,
  readProfile, saveProfile, decodeBackup, encodeBackup, localEnglishVoices,
} from './model.js';
import { createOutput } from './output.js';
import { checkWorker, registerWorker } from './update.js';
import { AUSTRALIAN_VOICES, VOICE_SAMPLE, australianPreset, isAustralianVoice, matchingAustralianVoice } from './voices.js';

const byId = (id) => document.getElementById(id);
const draft = byId('draft');
const messageDialog = byId('message-dialog');
const phraseDialog = byId('phrase-dialog');
const confirmDialog = byId('confirm-dialog');
const engine = window.speechSynthesis;
const navigation = Array.from(document.querySelectorAll('[data-page]'));
let storage;
try { storage = window.localStorage; } catch { storage = undefined; }
let { profile, error } = readProfile(storage);
let activePage = 'talk';
let undoDraft = '';
let shownMessage = null;
let returnFocus = null;
let phraseGroup = 'favorites';
let editedPhrase = null;
let pendingConfirmation = null;
let installPrompt = null;

let outputState = { active: false };
let repeatAvailable = false;

function notice(id, content) {
  const target = byId(id);
  target.textContent = content;
  target.hidden = !content;
}

function announce(content) {
  byId('app-status').textContent = content;
}

function renderPlayback() {
  const { active } = outputState;
  byId('speak').querySelector('span').textContent = active && activePage === 'talk' && !shownMessage ? 'Stop' : 'Speak';
  byId('speak').disabled = !active && !draft.value.trim();
  byId('show-speak').querySelector('span').textContent = active ? 'Stop' : repeatAvailable ? 'Speak again' : 'Speak';
  byId('test-voice').textContent = active && activePage === 'settings' ? 'Stop' : 'Test sound';
}

const output = createOutput({
  engine,
  notify(state) {
    outputState = state;
    renderPlayback();
    const region = shownMessage ? 'show-note' : activePage === 'settings' ? 'settings-note' : 'talk-note';
    notice(region, state.problem);
    if (state.problem && !shownMessage) announce(state.problem);
  },
});

function renderDraft() {
  byId('draft-count').textContent = draft.value.length + ' / ' + MAX_DRAFT;
  byId('show').disabled = !draft.value.trim();
  byId('clear').disabled = !draft.value.length;
  byId('undo').hidden = !undoDraft;
  renderPlayback();
}

function navigate(page, focusId) {
  if (activePage !== page) {
    output.stop();
    activePage = page;
    for (const button of navigation) {
      const selected = button.dataset.page === page;
      byId('page-' + button.dataset.page).hidden = !selected;
      if (selected) button.setAttribute('aria-current', 'page');
      else button.removeAttribute('aria-current');
    }
  }
  byId(focusId ?? page + '-title').focus();
}

function showMessage(message, trigger, speak = false) {
  output.stop();
  if (!messageDialog.open) {
    returnFocus = trigger;
    messageDialog.showModal();
  }
  shownMessage = message;
  repeatAvailable = false;
  byId('shown-text').textContent = message.text;
  byId('shown-text').dataset.size = profile.size;
  notice('show-note', '');
  renderPlayback();
  byId('shown-text').focus({ preventScroll: true });
  byId('shown-text').parentElement.scrollTop = 0;
  if (speak) speakShown();
}

function speakShown() {
  if (outputState.active) {
    output.stop();
    return;
  }
  if (!shownMessage) return;
  repeatAvailable = true;
  output.speak(shownMessage, profile.voice);
}

function tile(container, message) {
  const button = document.createElement('button');
  button.className = 'tile';
  button.type = 'button';
  button.textContent = message.label ?? message.text;
  if (message.tone) button.dataset.tone = message.tone;
  button.addEventListener('click', () => showMessage(message, button, profile.autospeak));
  container.append(button);
}

function groupPhrases(group) {
  return group === 'favorites' ? profile.favorites : profile.boards[group];
}

function renderBoards() {
  for (const group of ['favorites', ...Object.keys(BOARD_TITLES)]) {
    const tiles = byId((group === 'favorites' ? 'favorite' : group) + '-tiles');
    const phrases = groupPhrases(group);
    tiles.replaceChildren();
    byId('no-' + group).hidden = phrases.length > 0;
    for (const phrase of phrases) {
      tile(tiles, group === 'favorites' ? phrase : boardMessage(group, phrase));
    }
  }
}

function renderPhraseEditor() {
  const list = byId('phrase-list');
  const phrases = groupPhrases(phraseGroup);
  const limit = phraseGroup === 'favorites' ? MAX_FAVORITES : MAX_BOARD_PHRASES;
  list.replaceChildren();
  byId('board-to-edit').value = phraseGroup;
  byId('no-editor-phrases').hidden = phrases.length > 0;
  byId('add-phrase').disabled = phrases.length >= limit;
  notice('phrase-editor-status', phrases.length >= limit ? 'This list has reached its phrase limit.' : '');
  for (const entry of phrases) {
    const item = document.createElement('li');
    const phrase = document.createElement('span');
    phrase.textContent = entry.text;
    const controls = document.createElement('div');
    controls.className = 'actions';
    for (const [label, action] of [['Edit', () => editPhrase(entry)], ['Remove', () => removePhrase(entry)]]) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'quiet';
      button.textContent = label;
      button.setAttribute('aria-label', label + ' phrase: ' + entry.text);
      button.addEventListener('click', action);
      controls.append(button);
    }
    item.append(phrase, controls);
    list.append(item);
  }
}

function renderVoiceOptions() {
  const field = byId('voice');
  const voices = localEnglishVoices(engine);
  const preset = australianPreset(profile.voice);
  field.replaceChildren(new Option('Automatic', ''));
  const presets = document.createElement('optgroup');
  presets.label = 'Australian voice presets';
  for (const option of AUSTRALIAN_VOICES) presets.append(new Option(option.label, option.id));
  field.append(presets);
  if (voices.length) {
    const devices = document.createElement('optgroup');
    devices.label = 'Voices on this device';
    for (const voice of [...voices].sort((a, b) => Number(isAustralianVoice(b)) - Number(isAustralianVoice(a)))) {
      devices.append(new Option(voice.name + ' (' + voice.lang + ')', voice.voiceURI));
    }
    field.append(devices);
  }
  field.value = preset || voices.some((voice) => voice.voiceURI === profile.voice) ? profile.voice : '';
  const status = byId('voice-status');
  if (preset) {
    const nativeVoice = matchingAustralianVoice(voices, preset);
    status.textContent = nativeVoice
      ? 'Built-in phrases play in Australian English. Typed messages use ' + nativeVoice.name + ' on this device.'
      : 'Built-in Australian phrases work offline. For typed messages, download a matching Australian English system voice or choose an available device voice.';
  } else {
    status.textContent = voices.length
      ? 'New messages use a local voice. Some preset phrases have their own audio.'
      : 'Use Show for typed messages until a local English voice is available. Some preset phrases have their own audio.';
  }
}

function renderProfile() {
  byId('size').value = profile.size;
  byId('autospeak').checked = profile.autospeak;
  renderVoiceOptions();
  renderBoards();
  renderPhraseEditor();
}

function updateProfile(next, region) {
  try {
    profile = saveProfile(storage, next);
  } catch (problem) {
    const explanation = !storage || problem instanceof DOMException || problem instanceof TypeError
      ? 'This browser could not save your changes.' : problem.message;
    notice(region, explanation);
    announce(explanation);
    return false;
  }
  notice(region, '');
  renderProfile();
  return true;
}

function editPhrase(phrase = null) {
  editedPhrase = phrase;
  byId('phrase-dialog-title').textContent = phrase ? 'Edit phrase' : 'Add a phrase';
  byId('phrase').value = phrase?.text ?? '';
  notice('phrase-note', '');
  phraseDialog.showModal();
  byId('phrase').focus();
}

function saveGroup(group, phrases, region) {
  const next = group === 'favorites'
    ? { ...profile, favorites: phrases }
    : { ...profile, boards: { ...profile.boards, [group]: phrases } };
  return updateProfile(next, region);
}

function confirmChange(title, description, label, action) {
  byId('confirm-title').textContent = title;
  byId('confirm-description').textContent = description;
  byId('confirm-action').textContent = label;
  pendingConfirmation = action;
  confirmDialog.showModal();
  confirmDialog.querySelector('[data-close]').focus();
}

function removePhrase(phrase) {
  const group = phraseGroup;
  confirmChange('Remove this phrase?', phrase.text, 'Remove phrase', () => {
    if (saveGroup(group, groupPhrases(group).filter((item) => item.id !== phrase.id), 'phrase-editor-status')) {
      byId('phrase-settings-title').focus();
      announce('Phrase removed.');
    }
  });
}

async function importBackup(file) {
  if (!file) return;
  try {
    if (file.size > MAX_BACKUP_BYTES) throw new Error('This backup is too large.');
    const imported = decodeBackup(await file.text(), profile.boards);
    confirmChange('Restore settings and phrases?',
      'Restoring replaces settings and the phrase lists stored in the backup.',
      'Restore backup', () => {
        if (updateProfile(imported, 'backup-note')) {
          notice('backup-note', 'Backup restored.');
          announce('Backup restored.');
        }
      });
  } catch (problem) {
    notice('backup-note', problem.message);
    announce(problem.message);
  }
}

function exportBackup() {
  const url = URL.createObjectURL(new Blob([encodeBackup(profile)], { type: 'application/json' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'say-it-here-backup.json';
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

async function prepareOffline() {
  const status = byId('offline-status');
  const button = byId('check-updates');
  if (!('serviceWorker' in navigator)) {
    status.textContent = 'Offline setup requires a supported browser and a secure connection.';
    return;
  }
  let controller = navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    const next = navigator.serviceWorker.controller;
    if (controller && next && controller !== next) window.location.reload();
    controller = next;
  });

  try {
    const registration = await registerWorker();
    let checking = false;
    let lastCheck = 0;

    function refreshStatus() {
      status.textContent = registration.active?.state === 'activated'
        ? 'Offline files are ready. Test your phone in airplane mode.'
        : 'Preparing offline files…';
    }

    function observe(worker) {
      worker?.addEventListener('statechange', () => {
        if (worker.state === 'redundant' && !registration.active) {
          status.textContent = 'Offline setup could not finish. Check your connection and try again.';
        } else {
          refreshStatus();
        }
      });
    }

    async function check(manual = false) {
      if (checking) return;
      if (!manual && (!navigator.onLine || Date.now() - lastCheck < 60_000)) return;
      checking = true;
      lastCheck = Date.now();
      button.disabled = true;
      if (manual) notice('update-status', 'Checking for updates…');
      try {
        await checkWorker(registration);
        if (manual) notice('update-status', 'Say It Here is up to date.');
      } catch {
        if (manual) notice('update-status', 'Could not check for updates. Check your connection and try again.');
      } finally {
        checking = false;
        button.disabled = false;
      }
    }

    observe(registration.installing);
    registration.addEventListener('updatefound', () => observe(registration.installing));
    navigator.serviceWorker.addEventListener('controllerchange', refreshStatus);
    button.addEventListener('click', () => { void check(true); });
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) void check();
    });
    window.addEventListener('online', () => { void check(); });
    refreshStatus();
    button.disabled = false;
    void check();
  } catch {
    status.textContent = 'Offline setup could not finish. Reopen the app while online and try again.';
  }
}

for (const button of navigation) button.addEventListener('click', () => navigate(button.dataset.page));

draft.addEventListener('input', () => {
  undoDraft = '';
  renderDraft();
});
byId('clear').addEventListener('click', () => {
  output.stop();
  undoDraft = draft.value;
  draft.value = '';
  notice('talk-note', '');
  renderDraft();
  draft.focus();
  announce('Message cleared. Undo is available.');
});
byId('undo').addEventListener('click', () => {
  draft.value = undoDraft;
  undoDraft = '';
  renderDraft();
  draft.focus();
  announce('Message restored.');
});
byId('speak').addEventListener('click', () => {
  if (outputState.active) output.stop();
  else if (draft.value.trim()) output.speak({ text: draft.value }, profile.voice);
});
byId('show').addEventListener('click', (event) => {
  if (draft.value.trim()) showMessage({ text: draft.value }, event.currentTarget);
});
byId('show-back').addEventListener('click', () => messageDialog.close());
byId('show-speak').addEventListener('click', speakShown);
messageDialog.addEventListener('close', () => {
  output.stop();
  shownMessage = null;
  byId('shown-text').textContent = '';
  returnFocus?.focus();
  returnFocus = null;
});
for (const button of document.querySelectorAll('[data-edit-board]')) {
  button.addEventListener('click', () => {
    phraseGroup = button.dataset.editBoard;
    renderPhraseEditor();
    navigate('settings', 'phrase-settings-title');
  });
}
byId('board-to-edit').addEventListener('change', (event) => {
  phraseGroup = event.target.value;
  renderPhraseEditor();
});
byId('add-phrase').addEventListener('click', () => editPhrase());
byId('phrase-form').addEventListener('submit', (event) => {
  event.preventDefault();
  const text = byId('phrase').value.trim();
  if (!text) { notice('phrase-note', 'Enter a phrase first.'); return; }
  const list = groupPhrases(phraseGroup);
  const id = editedPhrase?.id ?? crypto.randomUUID();
  if (editedPhrase && !list.some((item) => item.id === id)) {
    notice('phrase-note', 'This phrase was removed in another tab.');
    return;
  }
  const entries = editedPhrase
    ? list.map((item) => item.id === id ? { id, text } : item)
    : [...list, { id, text }];
  if (!saveGroup(phraseGroup, entries, 'phrase-note')) return;
  phraseDialog.close();
  byId('phrase-settings-title').focus();
  announce('Phrase saved.');
});
for (const button of document.querySelectorAll('[data-close]')) {
  button.addEventListener('click', () => byId(button.dataset.close).close());
}
byId('confirm-action').addEventListener('click', () => {
  const action = pendingConfirmation;
  pendingConfirmation = null;
  confirmDialog.close();
  action?.();
});
confirmDialog.addEventListener('close', () => { pendingConfirmation = null; });
for (const id of ['voice', 'size', 'autospeak']) {
  byId(id).addEventListener('change', (event) => {
    const value = id === 'autospeak' ? event.target.checked : event.target.value;
    if (!updateProfile({ ...profile, [id]: value }, 'settings-note')) renderProfile();
  });
}
byId('test-voice').addEventListener('click', () => {
  if (outputState.active) output.stop();
  else output.speak(VOICE_SAMPLE, profile.voice);
});
engine?.addEventListener('voiceschanged', renderVoiceOptions);
byId('export').addEventListener('click', exportBackup);
byId('import').addEventListener('click', () => byId('backup-file').click());
byId('backup-file').addEventListener('change', (event) => {
  const file = event.target.files?.[0];
  event.target.value = '';
  void importBackup(file);
});
byId('install-top').addEventListener('click', () => navigate('settings', 'install-title'));
byId('install-native').addEventListener('click', async () => {
  if (!installPrompt) return;
  const prompt = installPrompt;
  installPrompt = null;
  byId('install-native').hidden = true;
  try { await prompt.prompt(); } catch { byId('offline-status').textContent = 'Use the install option in your browser menu.'; }
});
window.addEventListener('beforeinstallprompt', (event) => {
  event.preventDefault();
  installPrompt = event;
  byId('install-native').hidden = false;
});
window.addEventListener('appinstalled', () => { byId('install-top').hidden = true; });
window.addEventListener('storage', (event) => {
  if (event.key !== PROFILE_KEY && event.key !== null) return;
  const latest = readProfile(storage);
  if (latest.error) return;
  if (event.key === null || event.newValue === null) profile = defaults();
  else profile = latest.profile;
  renderProfile();
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden) output.stop();
});
if (window.matchMedia('(display-mode: standalone)').matches || navigator.standalone) byId('install-top').hidden = true;
renderDraft();
renderProfile();
if (error) notice('backup-note', error);
void prepareOffline();
