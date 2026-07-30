// ============================================================
// speech.js - Text-to-Speech with anti-spam system
// ============================================================

class SpeechManager {
  constructor() {
    this.enabled = true;
    this.speaking = false;
    this.lastMessages = new Map(); // message -> timestamp
    this.currentUtterance = null;
    this.voices = [];
    this.preferredVoice = null;

    this._loadVoices();
    if (typeof speechSynthesis !== "undefined") {
      speechSynthesis.onvoiceschanged = () => this._loadVoices();
    }
  }

  _loadVoices() {
    if (typeof speechSynthesis === "undefined") return;
    this.voices = speechSynthesis.getVoices();
    // Prefer a clear English voice
    this.preferredVoice =
      this.voices.find(v => v.lang.startsWith("en") && v.name.toLowerCase().includes("female")) ||
      this.voices.find(v => v.lang.startsWith("en") && v.name.toLowerCase().includes("samantha")) ||
      this.voices.find(v => v.lang.startsWith("en-US")) ||
      this.voices.find(v => v.lang.startsWith("en")) ||
      this.voices[0] || null;
  }

  setEnabled(state) {
    this.enabled = !!state;
    if (!this.enabled) {
      this.cancel();
    }
  }

  isEnabled() {
    return this.enabled;
  }

  /**
   * Speak a message if it passes anti-spam rules.
   * @param {string} text
   * @param {number} priority - lower = higher priority
   * @param {boolean} force - ignore cooldown
   * @returns {boolean} whether the message was spoken
   */
  speak(text, priority = 7, force = false) {
    if (!this.enabled || !text || typeof speechSynthesis === "undefined") {
      return false;
    }

    const now = Date.now();
    const key = text.toLowerCase().trim();
    const lastTime = this.lastMessages.get(key) || 0;
    const cooldown = priority <= 2
      ? CONFIG.speech.priorityCooldownMs
      : CONFIG.speech.cooldownMs;

    if (!force && (now - lastTime < cooldown)) {
      return false; // anti-spam
    }

    // Cancel lower-priority ongoing speech for high priority
    if (priority <= 2 && this.speaking) {
      this.cancel();
    }

    // If already speaking and not high priority, queue by cancelling only if needed
    if (this.speaking && priority > 2) {
      return false;
    }

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = CONFIG.speech.rate;
    utterance.pitch = CONFIG.speech.pitch;
    utterance.volume = CONFIG.speech.volume;
    utterance.lang = CONFIG.speech.lang;
    if (this.preferredVoice) {
      utterance.voice = this.preferredVoice;
    }

    utterance.onstart = () => {
      this.speaking = true;
    };
    utterance.onend = () => {
      this.speaking = false;
      this.currentUtterance = null;
    };
    utterance.onerror = () => {
      this.speaking = false;
      this.currentUtterance = null;
    };

    this.currentUtterance = utterance;
    this.lastMessages.set(key, now);
    speechSynthesis.speak(utterance);

    // Cleanup old entries occasionally
    if (this.lastMessages.size > 40) {
      const cutoff = now - 15000;
      for (const [k, t] of this.lastMessages) {
        if (t < cutoff) this.lastMessages.delete(k);
      }
    }

    return true;
  }

  cancel() {
    if (typeof speechSynthesis !== "undefined") {
      speechSynthesis.cancel();
    }
    this.speaking = false;
    this.currentUtterance = null;
  }

  /**
   * Clear anti-spam history (e.g. when restarting)
   */
  resetHistory() {
    this.lastMessages.clear();
  }
}

const speechManager = new SpeechManager();
