/* data.js - loads the pre-built word database (data/words.json). */
window.Bee = window.Bee || {};

Bee.Data = {
  words: [],

  async load(url = 'data/words.json') {
    const res = await fetch(url, { cache: 'no-cache' });
    if (!res.ok) throw new Error(`Could not load ${url} (HTTP ${res.status})`);
    const data = await res.json();
    if (!Array.isArray(data) || data.length === 0) {
      throw new Error(`${url} is empty or not a list of words.`);
    }
    this.words = data;
    return data;
  },

  byLevel(level) {
    return this.words.filter(w => w.level === level);
  },
};
