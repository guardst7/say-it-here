import { localEnglishVoices } from './model.js';
import { australianPreset, matchingAustralianVoice } from './voices.js';

const SOUND_ERROR = 'Sound is unavailable. You can still show this message.';

export function createOutput({
  engine = globalThis.speechSynthesis,
  Utterance = globalThis.SpeechSynthesisUtterance,
  makeAudio = (url) => new Audio(url),
  notify,
  schedule = setTimeout,
  clear = clearTimeout,
} = {}) {
  let active = null;

  function finish(ticket, problem = '') {
    if (active !== ticket) return;
    active = null;
    clear(ticket.timer);
    if (ticket.audio) {
      ticket.audio.onended = null;
      ticket.audio.onerror = null;
      ticket.audio.pause();
    }
    if (ticket.utterance && problem) engine.cancel();
    notify?.({ active: false, problem });
  }

  function stop() {
    if (!active) return;
    const ticket = active;
    finish(ticket);
    if (ticket.utterance) engine.cancel();
  }

  function speak(message, voiceURI = '') {
    stop();
    const ticket = { timer: null, audio: null, utterance: null };
    active = ticket;
    notify?.({ active: true, problem: '' });
    const fallback = () => finish(ticket, SOUND_ERROR);
    const startWatchdog = () => {
      if (active !== ticket) return;
      clear(ticket.timer);
      ticket.timer = schedule(fallback, 120_000);
    };
    ticket.timer = schedule(fallback, 4_000);

    try {
      const preset = australianPreset(voiceURI);
      const australianClip = message.australianClip ?? message.clip;
      const clip = preset && australianClip ? preset.folder + '/' + australianClip : message.clip;
      if (clip) {
        const clipURL = new URL('./audio/' + clip + '.wav', import.meta.url);
        ticket.audio = makeAudio(clipURL.href);
        ticket.audio.onended = () => finish(ticket);
        ticket.audio.onerror = fallback;
        Promise.resolve(ticket.audio.play()).then(startWatchdog, fallback);
        return;
      }
      const voices = localEnglishVoices(engine);
      const voice = preset ? matchingAustralianVoice(voices, preset)
        : voices.find((candidate) => candidate.voiceURI === voiceURI)
          ?? voices.find((candidate) => candidate.default) ?? voices[0];
      if (preset && !voice) {
        finish(ticket, 'A matching Australian system voice is needed for typed messages. You can still show this message.');
        return;
      }
      if (!voice || !Utterance || !message.text.trim()) {
        fallback();
        return;
      }
      const utterance = new Utterance(message.text);
      ticket.utterance = utterance;
      utterance.voice = voice;
      utterance.lang = voice.lang;
      utterance.onstart = startWatchdog;
      utterance.onend = () => finish(ticket);
      utterance.onerror = fallback;
      engine.speak(utterance);
    } catch {
      fallback();
    }
  }

  return { speak, stop };
}
