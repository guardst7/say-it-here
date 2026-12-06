export const VOICE_PACKS = {
  'en-US': {
    label: 'American English',
    male: { folder: 'us-male', model: 'en_US-joe-medium', speaker: 0 },
    female: { folder: 'us-female', model: 'en_US-kathleen-low', speaker: 0 },
  },
  'en-GB': {
    label: 'British English',
    male: { folder: 'gb-male', model: 'en_GB-vctk-medium', speaker: 95 },
    female: { folder: 'gb-female', model: 'en_GB-vctk-medium', speaker: 107 },
  },
  'en-AU': {
    label: 'Australian English',
    male: { folder: 'au-male', model: 'en_AU-librivox-medium', speaker: 5 },
    female: { folder: 'au-female', model: 'en_AU-librivox-medium', speaker: 1 },
  },
};

export const VOICE_SAMPLE = {
  text: 'Could you give me a moment? I’d like to tell you something.',
  packClip: 'sample',
};

// Web Speech exposes language and name, but no gender field. Only classify
// voices explicitly labeled or recognized by name. Leave the others selectable.
const KNOWN_VOICES = {
  'en-US': { male: /\b(?:aaron|alex|david|guy|mark|matthew|ryan|tom)\b/i, female: /\b(?:allison|ava|aria|jenny|samantha|susan|zira)\b/i },
  'en-GB': { male: /\b(?:daniel|george|oliver|ryan|thomas)\b/i, female: /\b(?:hazel|kate|martha|sonia|serena)\b/i },
  'en-AU': { male: /\b(?:lee|gordon|james|william|russell|ken|tim|darren|neil)\b/i, female: /\b(?:karen|cathy|nicole|natasha|annette|elsie|freya|joanne|kim|tina|isla)\b/i },
  'en-CA': { male: /\b(?:liam|simon)\b/i, female: /\b(?:clara|heather|linda)\b/i },
  'en-IE': { male: /\b(?:connor|colin)\b/i, female: /\b(?:moira|emily)\b/i },
  'en-IN': { male: /\b(?:rishi|prabhat|ravi)\b/i, female: /\b(?:veena|heera|neerja)\b/i },
  'en-NZ': { male: /\bmitchell\b/i, female: /\bmolly\b/i },
  'en-ZA': { male: /\bluke\b/i, female: /\bleah\b/i },
};

export function voiceAccent(voice) {
  const match = /^en(?:[-_]([a-z]{2}|\d{3})(?:[-_]|$))?/i.exec(voice.lang);
  return match?.[1] ? 'en-' + match[1].toUpperCase() : 'en';
}

export function voiceGender(voice) {
  const name = (voice.name ?? '') + ' ' + (voice.voiceURI ?? '');
  if (/\bfemale\b/i.test(name)) return 'female';
  if (/\bmale\b/i.test(name)) return 'male';
  const known = KNOWN_VOICES[voiceAccent(voice)];
  if (known?.male.test(name)) return 'male';
  if (known?.female.test(name)) return 'female';
  return null;
}

export function accentLabel(code) {
  if (VOICE_PACKS[code]) return VOICE_PACKS[code].label;
  if (code === 'en') return 'English';
  const region = new Intl.DisplayNames(['en'], { type: 'region' }).of(code.slice(3));
  return 'English (' + region + ')';
}

export function compatibleVoices(voices, { accent = '', gender = 'auto' } = {}) {
  return voices.filter((voice) => {
    if (voice.localService !== true || (accent && voiceAccent(voice) !== accent)) return false;
    const known = voiceGender(voice);
    return gender === 'auto' || !known || known === gender;
  });
}

export function resolveVoice(voices, preferences = {}) {
  const available = compatibleVoices(voices, preferences);
  const chosen = available.find((voice) => voice.voiceURI === preferences.voice);
  if (chosen) return chosen;
  const direct = preferences.gender && preferences.gender !== 'auto'
    ? available.filter((voice) => voiceGender(voice) === preferences.gender) : available;
  return direct.find((voice) => voice.default) ?? direct[0];
}

export function voiceRecording(message, preferences, voice) {
  if (voice && preferences.voice && preferences.voice === voice.voiceURI) return null;
  const key = message.packClip ?? message.clip;
  const pack = VOICE_PACKS[preferences.accent];
  if (pack && key) {
    const gender = (!preferences.gender || preferences.gender === 'auto') ? (voice && voiceGender(voice)) ?? 'female' : preferences.gender;
    return pack[gender].folder + '/' + key + '.mp3';
  }
  if (!preferences.accent && (!preferences.gender || preferences.gender === 'auto') && message.clip) {
    return message.clip + '.wav';
  }
  return null;
}
