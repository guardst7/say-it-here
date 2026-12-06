export const AUSTRALIAN_VOICES = [
  {
    id: 'preset:au-male',
    label: 'Australian English (male)',
    folder: 'au-male',
    speaker: 5,
    nativeName: /\b(?:male|lee|gordon|james|william|russell|ken|tim|darren|neil)\b/i,
  },
  {
    id: 'preset:au-female',
    label: 'Australian English (female)',
    folder: 'au-female',
    speaker: 1,
    nativeName: /\b(?:female|karen|cathy|nicole|natasha|annette|elsie|freya|joanne|kim|tina|isla)\b/i,
  },
];

export const VOICE_SAMPLE = {
  text: 'Could you wait by the car? I’ll be there after lunch.',
  australianClip: 'sample',
};

export function australianPreset(preference) {
  return AUSTRALIAN_VOICES.find((preset) => preset.id === preference);
}

export function isAustralianVoice(voice) {
  return /^en[-_]au(?:[-_]|$)/i.test(voice.lang);
}

export function matchingAustralianVoice(voices, preset) {
  return voices.find((voice) => voice.localService === true
    && isAustralianVoice(voice)
    && preset.nativeName.test((voice.name ?? '') + ' ' + (voice.voiceURI ?? '')));
}
