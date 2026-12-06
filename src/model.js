export const PROFILE_KEY = 'say-it-here.profile';
export const MAX_DRAFT = 1000;
export const MAX_PHRASE = 160;
export const MAX_FAVORITES = 24;
export const MAX_BACKUP_BYTES = 32768;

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
    { label: 'Something hurts', text: 'Something hurts.', australianClip: 'pain' },
    { label: 'I feel dizzy', text: 'I feel dizzy.', australianClip: 'dizzy' },
    { label: 'I feel sick', text: 'I feel sick.', australianClip: 'sick' },
    { label: 'I need the bathroom', text: 'I need the bathroom.', australianClip: 'bathroom' },
    { label: 'Help me change position', text: 'Please help me change position.', australianClip: 'position' },
    { label: 'I need a quieter place', text: 'I need a quieter place.', australianClip: 'quiet' },
  ],
  questions: [
    { label: 'Stop', text: 'Please stop.', clip: 'stop', tone: 'stop' },
    { label: 'Please wait', text: 'Please give me a moment.', clip: 'wait' },
    { label: 'Please explain', text: 'Please explain before you continue.', australianClip: 'explain' },
    { label: 'Ask me directly', text: 'Please ask me directly and give me time to answer.', australianClip: 'ask-me' },
    { label: 'I need an interpreter', text: 'I need an interpreter.', australianClip: 'interpreter' },
    { label: 'Please repeat that', text: 'Please repeat that.', australianClip: 'repeat' },
    { label: 'That’s not what I meant', text: 'That’s not what I meant.', australianClip: 'correction' },
    { label: 'I have a question', text: 'I have a question.', australianClip: 'question' },
  ],
};

export function defaults() {
  return {
    version: 1,
    voice: '',
    size: 'standard',
    autospeak: false,
    favorites: [
      { id: 'starter-type', text: 'I use this phone to communicate.' },
      { id: 'starter-time', text: 'Please give me time to answer.' },
      { id: 'starter-repeat', text: 'Could you repeat that?' },
      { id: 'starter-thanks', text: 'Thank you.' },
    ],
  };
}

export function validateProfile(value) {
  if (!value || value.version !== 1 || !['standard', 'large', 'extra'].includes(value.size)
    || typeof value.autospeak !== 'boolean' || typeof value.voice !== 'string' || value.voice.length > 512
    || !Array.isArray(value.favorites) || value.favorites.length > MAX_FAVORITES) {
    throw new Error('This file does not contain a supported Say It Here profile.');
  }
  const ids = new Set();
  const phrases = new Set();
  const favorites = value.favorites.map((item) => {
    if (!item || typeof item.id !== 'string' || !/^[a-zA-Z0-9-]{1,64}$/.test(item.id)
      || typeof item.text !== 'string' || !item.text.trim() || item.text.length > MAX_PHRASE) {
      throw new Error('The profile contains an invalid favorite.');
    }
    const cleaned = item.text.trim();
    const key = cleaned.toLowerCase();
    if (ids.has(item.id) || phrases.has(key)) throw new Error('Two favorites contain the same phrase or ID.');
    ids.add(item.id);
    phrases.add(key);
    return { id: item.id, text: cleaned };
  });
  return { version: 1, voice: value.voice, size: value.size, autospeak: value.autospeak, favorites };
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

export function decodeBackup(text) {
  if (new TextEncoder().encode(text).length > MAX_BACKUP_BYTES) throw new Error('This backup is too large.');
  let file;
  try {
    file = JSON.parse(text);
  } catch {
    throw new Error('Choose a valid Say It Here backup file.');
  }
  if (file?.format !== 'say-it-here') throw new Error('Choose a valid Say It Here backup file.');
  return validateProfile(file.profile);
}

export function localEnglishVoices(engine) {
  return (engine?.getVoices() ?? []).filter((voice) => voice.localService === true && /^en(?:[-_]|$)/i.test(voice.lang));
}
