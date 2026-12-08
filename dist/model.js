export const PROFILE_KEY = 'say-it-here.profile';
export const MAX_DRAFT = 1000;
export const MAX_PHRASE = 160;
export const MAX_FAVORITES = 24;
export const MAX_BOARD_PHRASES = 24;
export const MAX_BACKUP_BYTES = 262144;

export const QUICK = [
  { label: 'Yes', text: 'Yes.', clip: 'yes', tone: 'yes' },
  { label: 'No', text: 'No.', clip: 'no' },
  { label: 'I’m not sure', text: 'I’m not sure.', clip: 'not-sure' },
  { label: 'Please wait', text: 'Please give me a moment.', clip: 'wait' },
  { label: 'Stop', text: 'Please stop.', clip: 'stop', tone: 'stop' },
  { label: 'Thank you', text: 'Thank you.', clip: 'thanks' },
  { label: 'Help me', text: 'Help me.', clip: 'help-me' },
];

export const CARE = {
  urgent: [
    { label: 'I need help now', text: 'I need help now.', clip: 'help' },
    { label: 'I am having trouble breathing', text: 'I am having trouble breathing.', clip: 'breathing' },
  ],
  needs: [
    { label: 'Something hurts', text: 'Something hurts.', packClip: 'pain' },
    { label: 'I feel dizzy', text: 'I feel dizzy.', packClip: 'dizzy' },
    { label: 'I feel sick', text: 'I feel sick.', packClip: 'sick' },
    { label: 'I need the bathroom', text: 'I need the bathroom.', packClip: 'bathroom' },
    { label: 'Help me change position', text: 'Please help me change position.', packClip: 'position' },
    { label: 'I need a quieter place', text: 'I need a quieter place.', packClip: 'quiet' },
  ],
  questions: [
    { label: 'Stop', text: 'Please stop.', clip: 'stop', tone: 'stop' },
    { label: 'Please wait', text: 'Please give me a moment.', clip: 'wait' },
    { label: 'Please explain', text: 'Please explain before you continue.', packClip: 'explain' },
    { label: 'Ask me directly', text: 'Please ask me directly and give me time to answer.', packClip: 'ask-me' },
    { label: 'I need an interpreter', text: 'I need an interpreter.', packClip: 'interpreter' },
    { label: 'Please repeat that', text: 'Please repeat that.', packClip: 'repeat' },
    { label: 'That’s not what I meant', text: 'That’s not what I meant.', packClip: 'correction' },
    { label: 'I have a question', text: 'I have a question.', packClip: 'question' },
  ],
};

export const BOARD_TITLES = {
  quick: 'Quick replies',
  urgent: 'Urgent messages',
  needs: 'What I need',
  questions: 'Questions and choices',
};

const STARTER_MESSAGES = { quick: QUICK, ...CARE };

function starterId(message) {
  return 'starter-' + (message.clip ?? message.packClip);
}

function defaultBoards() {
  return Object.fromEntries(Object.entries(STARTER_MESSAGES).map(([board, messages]) => [
    board, messages.map((message) => ({ id: starterId(message), text: message.text })),
  ]));
}

export function boardMessage(board, phrase) {
  // A recording belongs to the exact starter phrase. Edits use the composer voice.
  return STARTER_MESSAGES[board].find((message) => starterId(message) === phrase.id
    && message.text === phrase.text) ?? phrase;
}

export function defaults() {
  return {
    version: 1,
    voice: '',
    accent: '',
    gender: 'auto',
    size: 'standard',
    autospeak: false,
    saveHistory: true,
    boards: defaultBoards(),
    favorites: [
      { id: 'starter-type', text: 'I use this phone to communicate.' },
      { id: 'starter-time', text: 'Please give me time to answer.' },
      { id: 'starter-repeat', text: 'Could you repeat that?' },
      { id: 'starter-thanks', text: 'Thank you.' },
    ],
  };
}

function validatePhrases(items, limit, group) {
  if (!Array.isArray(items) || items.length > limit) {
    throw new Error('The profile contains an invalid phrase list for ' + group + '.');
  }
  const ids = new Set();
  const phrases = new Set();
  return items.map((item) => {
    if (!item || typeof item.id !== 'string' || !/^[a-zA-Z0-9-]{1,64}$/.test(item.id)
      || typeof item.text !== 'string' || !item.text.trim() || item.text.length > MAX_PHRASE) {
      throw new Error('The profile contains an invalid phrase in ' + group + '.');
    }
    const text = item.text.trim();
    const key = text.toLowerCase();
    if (ids.has(item.id) || phrases.has(key)) throw new Error('Two entries contain the same phrase or ID in ' + group + '.');
    ids.add(item.id);
    phrases.add(key);
    return { id: item.id, text };
  });
}

export function validateProfile(value, legacyBoards) {
  if (!value || value.version !== 1 || !['standard', 'large', 'extra'].includes(value.size)
    || typeof value.autospeak !== 'boolean' || (value.saveHistory !== undefined && typeof value.saveHistory !== 'boolean') || typeof value.voice !== 'string' || value.voice.length > 512
    || !Array.isArray(value.favorites) || value.favorites.length > MAX_FAVORITES) {
    throw new Error('This file does not contain a supported Say It Here profile.');
  }
  const formerPreset = /^preset:au-(male|female)$/.exec(value.voice);
  const accent = value.accent ?? (formerPreset ? 'en-AU' : '');
  const gender = value.gender ?? formerPreset?.[1] ?? 'auto';
  if (typeof accent !== 'string' || !/^(?:en(?:-[A-Z]{2}|-[0-9]{3})?)?$/.test(accent)
    || !['auto', 'male', 'female'].includes(gender)) {
    throw new Error('This profile contains invalid voice preferences.');
  }
  const savedBoards = value.boards === undefined ? (legacyBoards ?? defaultBoards()) : value.boards;
  const boards = Object.fromEntries(Object.entries(BOARD_TITLES).map(([board, title]) => [
    board, validatePhrases(savedBoards?.[board], MAX_BOARD_PHRASES, title),
  ]));
  return {
    version: 1,
    voice: formerPreset ? '' : value.voice,
    accent,
    gender,
    size: value.size,
    autospeak: value.autospeak,
    saveHistory: value.saveHistory ?? true,
    favorites: validatePhrases(value.favorites, MAX_FAVORITES, 'Favorites'),
    boards,
  };
}

export function readProfile(storage) {
  try {
    const saved = storage.getItem(PROFILE_KEY);
    return { profile: saved === null ? defaults() : validateProfile(JSON.parse(saved)), error: '' };
  } catch {
    return { profile: defaults(), error: 'Saved settings were unavailable. Starter phrases are ready.' };
  }
}

export function saveProfile(storage, profile) {
  const checked = validateProfile(profile);
  storage.setItem(PROFILE_KEY, JSON.stringify(checked));
  return checked;
}

export function encodeBackup(profile) {
  return JSON.stringify({ format: 'say-it-here', profile: validateProfile(profile) }, null, 2);
}

export function decodeBackup(text, legacyBoards) {
  if (new TextEncoder().encode(text).length > MAX_BACKUP_BYTES) throw new Error('This backup is too large.');
  let file;
  try {
    file = JSON.parse(text);
  } catch {
    throw new Error('Choose a valid Say It Here backup file.');
  }
  if (file?.format !== 'say-it-here') throw new Error('Choose a valid Say It Here backup file.');
  return validateProfile(file.profile, legacyBoards);
}

export function localEnglishVoices(engine) {
  return (engine?.getVoices() ?? []).filter((voice) => voice.localService === true && /^en(?:[-_]|$)/i.test(voice.lang));
}
