/* state.js - game state: word queue, score, retry-after-10 logic, persistence. */
window.Bee = window.Bee || {};

(function () {
  const STORAGE_KEY = 'spellingBee.v1';
  const RETRY_GAP = 10; // a missed word returns after this many other words

  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  Bee.State = {
    RETRY_GAP,
    words: [],
    byId: {},
    levels: {},      // saved per-level progress
    settings: { rate: 0.9, voiceURI: '', autoSpeak: true, allowOrigin: true, useMwAudio: false },
    level: null,     // currently selected level (1, 2, 3)
    lv: null,        // progress object for the selected level
    current: null,   // current word record

    init(words) {
      this.words = words;
      this.byId = {};
      words.forEach(w => { this.byId[w.id] = w; });
      this._load();
    },

    /* ---------- persistence ---------- */
    _load() {
      try {
        const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
        if (saved) {
          this.levels = saved.levels || {};
          Object.assign(this.settings, saved.settings || {});
          this.lastLevel = saved.lastLevel || null;
        }
      } catch (e) { /* storage unavailable or corrupted: start fresh */ }
    },

    save() {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify({
          settings: this.settings,
          levels: this.levels,
          lastLevel: this.level || this.lastLevel || null,
        }));
      } catch (e) { /* ignore */ }
    },

    resetAll() {
      this.levels = {};
      this.level = null;
      this.lv = null;
      this.current = null;
      this.lastLevel = null;
      this.save();
    },

    /* ---------- level handling ---------- */
    levelWords(level) {
      return this.words.filter(w => w.level === level);
    },

    setLevel(level) {
      const ids = this.levelWords(level).map(w => w.id);
      const valid = new Set(ids);
      let lv = this.levels[level];
      if (!lv) {
        lv = { queue: shuffle(ids), retries: [], score: { correct: 0, incorrect: 0 }, done: 0, current: null };
      }
      // Drop ids that no longer exist in words.json.
      lv.queue = lv.queue.filter(id => valid.has(id));
      lv.retries = lv.retries.filter(r => valid.has(r.id));
      if (lv.current != null && !valid.has(lv.current)) lv.current = null;
      lv.total = ids.length;
      this.levels[level] = lv;
      this.level = level;
      this.lv = lv;
      this.current = null;
      this.save();
    },

    restartLevel() {
      const level = this.level;
      delete this.levels[level];
      this.setLevel(level);
    },

    /* ---------- word selection ---------- */
    /** Returns the next word record, or null when the level is finished. */
    next() {
      const lv = this.lv;
      let id = null;

      if (lv.current != null && this.byId[lv.current]) {
        id = lv.current;                       // resume after a page refresh
      } else {
        const due = lv.retries
          .filter(r => r.dueIn <= 0)
          .sort((a, b) => a.dueIn - b.dueIn)[0];
        if (due) {
          id = due.id;                         // a missed word is due again
        } else if (lv.queue.length) {
          id = lv.queue.shift();
        } else if (lv.retries.length) {
          // Fresh words are used up: bring back the soonest retry early.
          id = lv.retries.slice().sort((a, b) => a.dueIn - b.dueIn)[0].id;
        }
      }

      if (id == null) { this.current = null; return null; }
      lv.current = id;
      this.current = this.byId[id];
      this.save();
      return this.current;
    },

    isRetry(id) {
      return this.lv.retries.some(r => r.id === id);
    },

    /** Record the result for the current word. */
    record(correct) {
      const lv = this.lv;
      const id = lv.current;

      // Every other pending retry moves one word closer to coming back.
      lv.retries.forEach(r => { if (r.id !== id) r.dueIn -= 1; });

      const existing = lv.retries.find(r => r.id === id);
      if (correct) {
        lv.score.correct += 1;
        if (existing) lv.retries = lv.retries.filter(r => r !== existing);
      } else {
        lv.score.incorrect += 1;
        if (existing) existing.dueIn = RETRY_GAP;
        else lv.retries.push({ id, dueIn: RETRY_GAP });
      }
      lv.done += 1;
      lv.current = null;
      this.save();
    },
  };
})();
