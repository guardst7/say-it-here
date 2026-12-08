import {
  BOARD_TITLES, PROFILE_KEY, MAX_BACKUP_BYTES, MAX_BOARD_PHRASES, MAX_FAVORITES, MAX_DRAFT,
  boardMessage, defaults,
  readProfile, saveProfile, decodeBackup, encodeBackup, localEnglishVoices,
} from './model.js?v=790a371ee500477f';
import { createOutput } from './output.js?v=790a371ee500477f';
import { checkWorker, registerWorker } from './update.js?v=790a371ee500477f';
import { VOICE_PACKS, VOICE_SAMPLE, accentLabel, compatibleVoices, resolveVoice, voiceAccent } from './voices.js?v=790a371ee500477f';
import { recordHistory, readHistory, deleteHistory, clearHistory, filterHistory, uniqueHistory } from './history.js?v=790a371ee500477f';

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
let editorTrigger = null;
let pendingConfirmation = null;
let installPrompt = null;
const historyDialog = byId('history-dialog');
let historyRecords = [];
let historyView = 'unique';
let appliedDateFilter = { range: 'all' };

try { historyView = localStorage.getItem('say-it-here.history-view') === 'all' ? 'all' : 'unique'; } catch {}

function trackComposerOutput(action) {
  if (!profile.saveHistory) return;
  void recordHistory(draft.value, action).catch(() => {
    notice('talk-note', 'Message history could not be saved. Communication is still available.');
  });
}

function renderHistory() {
  const matching = filterHistory(historyRecords, { ...appliedDateFilter, query: byId('history-search').value });
  const records = historyView === 'all' ? matching : uniqueHistory(matching);
  const results = byId('history-results');
  results.replaceChildren();
  byId('history-empty').hidden = records.length > 0;
  for (const entry of records) {
    const item = document.createElement('article');
    item.className = 'history-item';
    const use = document.createElement('button');
    use.type = 'button'; use.className = 'history-use'; use.textContent = entry.text;
    use.setAttribute('aria-label', 'Use message: ' + entry.text);
    use.addEventListener('click', () => retrieveHistory(entry.text));
    const meta = document.createElement('p');
    meta.className = 'muted';
    meta.textContent = historyView === 'all'
      ? new Date(entry.timestamp).toLocaleString() + ' · ' + (entry.action === 'speak' ? 'Spoken' : 'Shown')
      : entry.count + (entry.count === 1 ? ' use · ' : ' uses · ') + new Date(entry.timestamp).toLocaleString();
    item.append(use, meta);
    if (historyView === 'all') {
      const remove = document.createElement('button');
      remove.type = 'button'; remove.className = 'quiet'; remove.textContent = 'Delete record';
      remove.setAttribute('aria-label', 'Delete history record from ' + new Date(entry.timestamp).toLocaleString());
      remove.addEventListener('click', () => void deleteHistory(entry.id).then(async () => {
        await loadHistory();
        byId('history-title').focus({ preventScroll: true });
      }).catch(historyFailure));
      item.append(remove);
    }
    results.append(item);
  }
}

function historyFailure() { notice('history-status', 'History storage is unavailable. Speak and Show remain available.'); }

async function loadHistory() {
  try { historyRecords = await readHistory(); notice('history-status', ''); renderHistory(); }
  catch { historyFailure(); }
}

function retrieveHistory(text) {
  undoDraft = draft.value;
  draft.value = text;
  renderDraft();
  historyDialog.close();
  navigate('talk', 'talk-title');
  if (undoDraft) { byId('undo').hidden = false; byId('undo').textContent = 'Undo replacement'; }
  announce('Message placed in Your message.');
}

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
  output.speak(shownMessage, profile);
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
  const accent = byId('accent');
  const field = byId('voice');
  const voices = localEnglishVoices(engine);
  const accents = new Set([...Object.keys(VOICE_PACKS), ...voices.map(voiceAccent)]);
  if (profile.accent) accents.add(profile.accent);
  accent.replaceChildren(new Option('Device default', ''));
  for (const code of [...accents].sort((a, b) => accentLabel(a).localeCompare(accentLabel(b)))) {
    accent.add(new Option(accentLabel(code), code));
  }
  accent.value = profile.accent;
  byId('gender').value = profile.gender;

  const available = compatibleVoices(voices, profile);
  field.replaceChildren(new Option('Automatic', ''));
  for (const candidate of available) {
    field.add(new Option(profile.accent ? candidate.name : candidate.name + ' (' + candidate.lang + ')', candidate.voiceURI));
  }
  field.value = available.some((candidate) => candidate.voiceURI === profile.voice) ? profile.voice : '';
  field.disabled = available.length === 0;

  const selected = resolveVoice(voices, profile);
  const usePack = VOICE_PACKS[profile.accent] && (!profile.voice || selected?.voiceURI !== profile.voice);
  const typed = selected ? 'Typed messages use ' + selected.name + '.' : 'Choose or download a matching device voice for typed messages. Show is always available.';
  byId('voice-status').textContent = usePack ? 'Starter phrases have offline recordings. ' + typed : typed;
}

function renderProfile() {
  byId('size').value = profile.size;
  byId('autospeak').checked = profile.autospeak;
  byId('save-history').checked = profile.saveHistory;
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

function listPhrases() {
  editedPhrase = null;
  byId('phrase-dialog-title').textContent = 'Edit ' + (BOARD_TITLES[phraseGroup] ?? 'Favorites');
  byId('phrase-form').hidden = true;
  byId('phrase-editor-list').hidden = false;
  byId('close-editor').textContent = 'Done';
  renderPhraseEditor();
  if (phraseDialog.open) byId('phrase-dialog-title').focus();
}

function editPhrase(phrase = null) {
  editedPhrase = phrase;
  byId('phrase-dialog-title').textContent = phrase ? 'Edit phrase' : 'Add a phrase';
  byId('phrase-editor-list').hidden = true;
  byId('phrase-form').hidden = false;
  byId('close-editor').textContent = 'Back';
  byId('phrase').value = phrase?.text ?? '';
  notice('phrase-note', '');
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
      byId('phrase-dialog-title').focus();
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
      if (!manual && (!navigator.onLine || Date.now() - lastCheck < 15_000)) return;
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
    for (const event of ['pageshow', 'focus', 'online']) {
      window.addEventListener(event, () => { if (!document.hidden) void check(); });
    }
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
  byId('undo').textContent = 'Undo clear';
  draft.focus();
  announce('Message restored.');
});
byId('speak').addEventListener('click', () => {
  if (outputState.active) output.stop();
  else if (draft.value.trim()) { trackComposerOutput('speak'); output.speak({ text: draft.value }, profile); }
});
byId('show').addEventListener('click', (event) => {
  if (draft.value.trim()) { trackComposerOutput('show'); showMessage({ text: draft.value }, event.currentTarget); }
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
    output.stop();
    phraseGroup = button.dataset.editBoard;
    editorTrigger = button;
    listPhrases();
    phraseDialog.showModal();
    byId('phrase-dialog-title').focus();
  });
}
byId('close-editor').addEventListener('click', () => {
  if (byId('phrase-form').hidden) phraseDialog.close();
  else listPhrases();
});
byId('cancel-phrase').addEventListener('click', listPhrases);
phraseDialog.addEventListener('cancel', (event) => {
  if (!byId('phrase-form').hidden) {
    event.preventDefault();
    listPhrases();
  }
});
phraseDialog.addEventListener('close', () => {
  editorTrigger?.focus();
  editorTrigger = null;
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
  listPhrases();
  notice('phrase-editor-status', 'Phrase saved.');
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
byId('open-history').addEventListener('click', () => {
  historyDialog.showModal();
  byId('history-title').focus();
  void loadHistory();
});
for (const id of ['close-history', 'done-history']) byId(id).addEventListener('click', () => historyDialog.close());
historyDialog.addEventListener('close', () => byId('open-history').focus());
for (const button of document.querySelectorAll('[data-history-view]')) {
  button.addEventListener('click', () => {
    historyView = button.dataset.historyView;
    try { localStorage.setItem('say-it-here.history-view', historyView); } catch {}
    for (const option of document.querySelectorAll('[data-history-view]')) option.setAttribute('aria-pressed', String(option === button));
    renderHistory();
  });
}
for (const option of document.querySelectorAll('[data-history-view]')) option.setAttribute('aria-pressed', String(option.dataset.historyView === historyView));
byId('history-search').addEventListener('input', renderHistory);
byId('toggle-date-filter').addEventListener('click', () => { byId('date-filter-panel').hidden = !byId('date-filter-panel').hidden; });
byId('date-range').addEventListener('change', () => { byId('custom-dates').hidden = byId('date-range').value !== 'custom'; });
byId('apply-dates').addEventListener('click', () => {
  appliedDateFilter = { range: byId('date-range').value, start: byId('date-start').value, end: byId('date-end').value };
  byId('date-filter-panel').hidden = true;
  renderHistory();
});
byId('reset-dates').addEventListener('click', () => {
  byId('date-range').value = 'all'; byId('date-start').value = ''; byId('date-end').value = '';
  byId('custom-dates').hidden = true; appliedDateFilter = { range: 'all' }; renderHistory();
});
byId('clear-history').addEventListener('click', () => confirmChange(
  'Clear all message history?', 'This permanently deletes every saved history record on this device.', 'Clear history',
  () => { void clearHistory().then(() => { historyRecords = []; renderHistory(); announce('Message history cleared.'); }).catch(historyFailure); },
));
for (const id of ['voice', 'accent', 'gender', 'size', 'autospeak', 'save-history']) {
  byId(id).addEventListener('change', (event) => {
    const value = id === 'autospeak' || id === 'save-history' ? event.target.checked : event.target.value;
    const key = id === 'save-history' ? 'saveHistory' : id;
    if (id === 'voice' || id === 'accent' || id === 'gender') output.stop();
    const next = id === 'accent' || id === 'gender'
      ? { ...profile, [key]: value, voice: '' } : { ...profile, [key]: value };
    if (!updateProfile(next, 'settings-note')) renderProfile();
  });
}
byId('test-voice').addEventListener('click', () => {
  if (outputState.active) output.stop();
  else output.speak(VOICE_SAMPLE, profile);
});
engine?.addEventListener('voiceschanged', renderVoiceOptions);
byId('export').addEventListener('click', exportBackup);
byId('import').addEventListener('click', () => byId('backup-file').click());
byId('backup-file').addEventListener('change', (event) => {
  const file = event.target.files?.[0];
  event.target.value = '';
  void importBackup(file);
});
byId('install-top').addEventListener('click', async () => {
  if (!installPrompt) {
    byId('install-help').showModal();
    return;
  }
  const prompt = installPrompt;
  installPrompt = null;
  try {
    await prompt.prompt();
    const choice = await prompt.userChoice;
    if (choice.outcome === 'accepted') byId('install-top').hidden = true;
  } catch {
    byId('install-help').showModal();
  }
});
window.addEventListener('beforeinstallprompt', (event) => {
  event.preventDefault();
  installPrompt = event;
  byId('install-top').hidden = Boolean(
    window.matchMedia('(display-mode: standalone)').matches || navigator.standalone
  );
});
window.addEventListener('appinstalled', () => {
  installPrompt = null;
  byId('install-top').hidden = true;
  byId('install-help').close();
});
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
