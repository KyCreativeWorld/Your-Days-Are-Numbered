// Reads and writes levels in a Google Sheet.
//
// Sheet layout: one row per level, with this header row:
//   id | name | lives | monsterCount | travelTime | spawnInterval | labelsMin | labelsMax | rules
// "rules" is plain text, e.g.  odd; even; moreThan:1-9; tensPlace:1-9
// (rule names are the keys in rules.js; numbers after the colon are the from-to range).
// The id column may be left blank for new rows; the game fills it in on its next save.

const SHEET_COLUMNS = ["id", "name", "lives", "monsterCount", "travelTime", "spawnInterval", "labelsMin", "labelsMax", "rules"];

const Sheet = {
  canRead() {
    return !!SHEET_CONFIG.sheetId;
  },

  canWrite() {
    return !!SHEET_CONFIG.scriptUrl;
  },

  // ----- rules <-> text -----

  rulesToText(rules) {
    return rules.map((r) => (r.min === undefined ? r.type : `${r.type}:${r.min}-${r.max}`)).join("; ");
  },

  rulesFromText(text) {
    const rules = [];
    for (const part of String(text || "").split(/[;,\n]/)) {
      const m = part.trim().match(/^(\w+)(?:\s*:\s*(\d+)\s*-\s*(\d+))?$/);
      if (!m) continue;
      const rule = { type: m[1] };
      if (m[2] !== undefined) {
        rule.min = Number(m[2]);
        rule.max = Number(m[3]);
      }
      rules.push(rule);
    }
    return rules;
  },

  // ----- rows <-> levels -----

  levelToRow(level) {
    return [
      level.id, level.name, level.lives, level.monsterCount, level.travelTime,
      level.spawnInterval, level.labelsMin, level.labelsMax, this.rulesToText(level.rules),
    ];
  },

  // rows: array of arrays of strings, first row is the header. Skips blank and broken rows.
  rowsToLevels(rows) {
    if (!rows.length) return [];
    const header = rows[0].map((h) => h.trim());
    const levels = [];
    for (const row of rows.slice(1)) {
      if (row.every((c) => !c.trim())) continue;
      const cell = (name) => {
        const i = header.indexOf(name);
        return i === -1 ? "" : (row[i] ?? "").trim();
      };
      const num = (name) => cell(name).replace(",", "."); // sheets in some locales use 3,5
      try {
        levels.push(normalizeLevel({
          id: cell("id") || undefined,
          name: cell("name"),
          lives: num("lives"),
          monsterCount: num("monsterCount"),
          travelTime: num("travelTime"),
          spawnInterval: num("spawnInterval"),
          labelsMin: num("labelsMin"),
          labelsMax: num("labelsMax"),
          rules: this.rulesFromText(cell("rules")),
        }));
      } catch (err) {
        console.warn("Skipped a sheet row:", err.message);
      }
    }
    return levels;
  },

  // ----- network -----

  async load() {
    const { sheetId, tab } = SHEET_CONFIG;
    const url = `https://docs.google.com/spreadsheets/d/${encodeURIComponent(sheetId)}/gviz/tq?tqx=out:csv&sheet=${encodeURIComponent(tab)}`;
    const res = await fetch(url, { cache: "no-store" });
    if (!res.ok) throw new Error(`Sheet request failed (${res.status}). Is it shared as "Anyone with the link"?`);
    const text = await res.text();
    // A private sheet answers with a sign-in web page instead of CSV.
    if (/^\s*<(!doctype|html)/i.test(text)) throw new Error('Sheet is private. Share it as "Anyone with the link: Viewer".');
    return this.rowsToLevels(parseCSV(text)); // may be empty for a new, blank tab
  },

  async save(levels) {
    // text/plain keeps this a "simple" request, so the browser skips the CORS preflight
    // that Apps Script does not answer.
    const res = await fetch(SHEET_CONFIG.scriptUrl, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify({
        tab: SHEET_CONFIG.tab,
        header: SHEET_COLUMNS,
        rows: levels.map((l) => this.levelToRow(l)),
      }),
    });
    if (!res.ok) throw new Error(`Save failed (${res.status}).`);
    const out = await res.json().catch(() => null);
    if (!out || !out.ok) throw new Error((out && out.error) || "The sheet script did not confirm the save.");
  },
};

// Minimal CSV parser (quoted fields, escaped quotes, newlines inside quotes).
function parseCSV(text) {
  const rows = [];
  let row = [];
  let field = "";
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') { field += '"'; i++; }
      else if (c === '"') quoted = false;
      else field += c;
    } else if (c === '"') quoted = true;
    else if (c === ",") { row.push(field); field = ""; }
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(field); field = "";
      rows.push(row); row = [];
    } else field += c;
  }
  if (field !== "" || row.length) { row.push(field); rows.push(row); }
  return rows;
}
