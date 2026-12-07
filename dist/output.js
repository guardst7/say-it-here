import { localEnglishVoices } from './model.js?v=692dd4505e20a722';
import { resolveVoice, voiceRecording } from './voices.js?v=692dd4505e20a722';

const SOUND_ERROR = 'Sound is unavailable. You can still show this message.';
const release = new URL(import.meta.url).searchParams.get('v');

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

  function speak(message, preferences = {}) {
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
      const voice = resolveVoice(localEnglishVoices(engine), preferences);
      const clip = voiceRecording(message, preferences, voice);
      if (clip) {
        const clipURL = new URL('./audio/' + clip, import.meta.url);
        if (release) clipURL.searchParams.set('v', release);
        ticket.audio = makeAudio(clipURL.href);
        ticket.audio.onended = () => finish(ticket);
        ticket.audio.onerror = fallback;
        Promise.resolve(ticket.audio.play()).then(startWatchdog, fallback);
        return;
      }
      if (!voice && (preferences.accent || (preferences.gender && preferences.gender !== 'auto'))) {
        finish(ticket, 'Choose or download a matching device voice to speak this message. You can still show it.');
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
