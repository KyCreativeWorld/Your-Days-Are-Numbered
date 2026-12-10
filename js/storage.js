// Holds the list of levels. For now levels live in memory (reset on page reload)
// and move in and out as JSON files via import/export.
//
// To connect a Google Sheet later, change init() to load from the sheet and call a
// save function from upsert/remove/move/importJSON. The rest of the game only uses
// the methods below, so nothing else needs to change.
const LevelStore = {
  _levels: [],

  init() {
    this._levels = DEFAULT_LEVELS.map(normalizeLevel);
  },

  all() {
    return this._levels.slice();
  },

  get(id) {
    return this._levels.find((l) => l.id === id) || null;
  },

  // Add a new level or replace the one with the same id.
  upsert(raw) {
    const level = normalizeLevel(raw);
    const i = this._levels.findIndex((l) => l.id === level.id);
    if (i === -1) this._levels.push(level);
    else this._levels[i] = level;
    return level;
  },

  remove(id) {
    this._levels = this._levels.filter((l) => l.id !== id);
  },

  // Move a level up (delta -1) or down (delta +1) in the list.
  move(id, delta) {
    const i = this._levels.findIndex((l) => l.id === id);
    const j = i + delta;
    if (i === -1 || j < 0 || j >= this._levels.length) return;
    [this._levels[i], this._levels[j]] = [this._levels[j], this._levels[i]];
  },

  exportJSON() {
    return JSON.stringify({ version: 1, levels: this._levels }, null, 2);
  },

  // Replace all levels with the ones in a JSON string. Throws on bad input
  // without changing the current levels.
  importJSON(text) {
    const data = JSON.parse(text);
    const list = Array.isArray(data) ? data : data && data.levels;
    if (!Array.isArray(list) || !list.length) throw new Error("No levels found in the file.");
    const levels = list.map(normalizeLevel);
    const ids = new Set();
    for (const l of levels) {
      if (ids.has(l.id)) l.id = newLevelId();
      ids.add(l.id);
    }
    this._levels = levels;
  },
};
