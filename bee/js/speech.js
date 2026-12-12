/* speech.js - thin wrapper around the browser's SpeechSynthesis API.
   Everything audio-related lives here, so you can swap in recorded
   audio (e.g. MP3 files) later without touching the rest of the app. */
window.Bee = window.Bee || {};

Bee.Speech = {
  supported: 'speechSynthesis' in window,
  voices: [],
  _audio: null,

  /** Load voices (they arrive asynchronously in most browsers). */
  init(onVoices) {
    if (!this.supported) return;
    const load = () => {
      this.voices = speechSynthesis.getVoices().filter(v => /^en/i.test(v.lang));
      if (onVoices) onVoices(this.voices);
    };
    load();
    speechSynthesis.addEventListener('voiceschanged', load);
  },

  pickVoice(voiceURI) {
    if (voiceURI) {
      const chosen = this.voices.find(v => v.voiceURI === voiceURI);
      if (chosen) return chosen;
    }
    return (
      this.voices.find(v => /^en[-_]US$/i.test(v.lang)) ||
      this.voices[0] ||
      null
    );
  },

  /** Speak text. Resolves when finished (or immediately if unsupported). */
  speak(text, { rate = 0.9, voiceURI = '' } = {}) {
    return new Promise(resolve => {
      if (!this.supported || !text) return resolve();
      this.cancel();
      const u = new SpeechSynthesisUtterance(text);
      const voice = this.pickVoice(voiceURI);
      if (voice) { u.voice = voice; u.lang = voice.lang; } else { u.lang = 'en-US'; }
      u.rate = rate;
      u.onend = u.onerror = () => resolve();
      // Small delay avoids Chrome dropping speech right after cancel().
      setTimeout(() => speechSynthesis.speak(u), 30);
    });
  },

  /** Play a recorded audio file. Rejects if it cannot be played. */
  playUrl(url) {
    return new Promise((resolve, reject) => {
      this.cancel();
      const a = new Audio(url);
      this._audio = a;
      a.onended = () => resolve();
      a.onerror = () => reject(new Error('Audio failed to load'));
      a.play().catch(reject);
    });
  },

  cancel() {
    if (this.supported) speechSynthesis.cancel();
    if (this._audio) { this._audio.pause(); this._audio = null; }
  },
};
