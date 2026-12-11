// Level editor: list, add, remove, reorder, edit, import and export levels.

function initEditor({ show, onLevelsChanged }) {
  const listEl = document.getElementById("level-list");
  const formEl = document.getElementById("level-form");
  const formTitle = document.getElementById("edit-title");
  const errorEl = document.getElementById("form-error");
  const fileInput = document.getElementById("import-file");

  let editingId = null;

  function changed() {
    renderList();
    onLevelsChanged();
  }

  function button(text, onClick, extraClass = "") {
    const b = document.createElement("button");
    b.type = "button";
    b.className = `btn ${extraClass}`.trim();
    b.textContent = text;
    b.addEventListener("click", onClick);
    return b;
  }

  function renderList() {
    listEl.innerHTML = "";
    const levels = LevelStore.all();
    if (!levels.length) {
      const p = document.createElement("p");
      p.className = "muted";
      p.textContent = "No levels yet. Add one!";
      listEl.appendChild(p);
    }
    levels.forEach((level, i) => {
      const row = document.createElement("li");
      row.className = "level-row";

      const info = document.createElement("div");
      info.className = "level-row-info";
      const name = document.createElement("strong");
      name.textContent = `${i + 1}. ${level.name}`;
      const summary = document.createElement("span");
      summary.className = "muted";
      summary.textContent = levelSummary(level);
      info.append(name, summary);

      const actions = document.createElement("div");
      actions.className = "level-row-actions";
      const up = button("Up", () => { LevelStore.move(level.id, -1); changed(); });
      const down = button("Down", () => { LevelStore.move(level.id, 1); changed(); });
      up.disabled = i === 0;
      down.disabled = i === levels.length - 1;
      actions.append(
        button("Edit", () => openForm(level)),
        up,
        down,
        button("Delete", () => {
          if (confirm(`Delete "${level.name}"?`)) {
            LevelStore.remove(level.id);
            changed();
          }
        }, "danger"),
      );

      row.append(info, actions);
      listEl.appendChild(row);
    });
  }

  function numberField(labelText, name, value, limits, hint) {
    const wrap = document.createElement("label");
    wrap.className = "field";
    const span = document.createElement("span");
    span.textContent = labelText;
    const input = document.createElement("input");
    Object.assign(input, { type: "number", name, value, min: limits.min, max: limits.max, step: limits.step, required: true });
    wrap.append(span, input);
    if (hint) {
      const small = document.createElement("small");
      small.textContent = hint;
      wrap.appendChild(small);
    }
    return wrap;
  }

  function openForm(level) {
    editingId = level.id;
    formTitle.textContent = LevelStore.get(level.id) ? "Edit level" : "New level";
    errorEl.textContent = "";
    formEl.innerHTML = "";
    const L = LEVEL_LIMITS;

    const nameWrap = document.createElement("label");
    nameWrap.className = "field field-wide";
    const nameSpan = document.createElement("span");
    nameSpan.textContent = "Name";
    const nameInput = document.createElement("input");
    Object.assign(nameInput, { type: "text", name: "name", value: level.name, maxLength: 24, required: true });
    nameWrap.append(nameSpan, nameInput);

    const grid = document.createElement("div");
    grid.className = "field-grid";
    grid.append(
      numberField("Hearts", "lives", level.lives, L.lives),
      numberField("Monsters", "monsterCount", level.monsterCount, L.monsterCount, "to win"),
      numberField("Walk time", "travelTime", level.travelTime, L.travelTime, "seconds to reach you"),
      numberField("Spawn every", "spawnInterval", level.spawnInterval, L.spawnInterval, "seconds"),
      numberField("Min labels", "labelsMin", level.labelsMin, L.labels, "per monster"),
      numberField("Max labels", "labelsMax", level.labelsMax, L.labels, "per monster"),
    );

    const rulesBox = document.createElement("fieldset");
    rulesBox.className = "rules";
    const legend = document.createElement("legend");
    legend.textContent = "Label types";
    rulesBox.appendChild(legend);

    for (const [type, def] of Object.entries(RULE_TYPES)) {
      const current = level.rules.find((r) => r.type === type);
      const row = document.createElement("div");
      row.className = "rule-row";
      row.dataset.type = type;

      const check = document.createElement("label");
      check.className = "rule-check";
      const box = document.createElement("input");
      box.type = "checkbox";
      box.checked = !!current;
      const text = document.createElement("span");
      text.textContent = def.name;
      check.append(box, text);
      row.appendChild(check);

      if (def.param) {
        const lim = { min: def.param.min, max: def.param.max, step: 1 };
        const range = document.createElement("div");
        range.className = "rule-range";
        range.append(
          numberField("from", "min", current ? current.min : def.param.default[0], lim),
          numberField("to", "max", current ? current.max : def.param.default[1], lim),
        );
        row.appendChild(range);
      }
      rulesBox.appendChild(row);
    }

    formEl.append(nameWrap, grid, rulesBox);
    show("edit");
    nameInput.focus();
  }

  function readForm() {
    const val = (name) => formEl.querySelector(`[name="${name}"]`).value;
    const rules = [];
    formEl.querySelectorAll(".rule-row").forEach((row) => {
      if (!row.querySelector('input[type="checkbox"]').checked) return;
      const rule = { type: row.dataset.type };
      const min = row.querySelector('[name="min"]');
      if (min) {
        rule.min = min.value;
        rule.max = row.querySelector('[name="max"]').value;
      }
      rules.push(rule);
    });
    return {
      id: editingId,
      name: val("name"),
      lives: val("lives"),
      monsterCount: val("monsterCount"),
      travelTime: val("travelTime"),
      spawnInterval: val("spawnInterval"),
      labelsMin: val("labelsMin"),
      labelsMax: val("labelsMax"),
      rules,
    };
  }

  function save() {
    if (!formEl.reportValidity()) return;
    try {
      LevelStore.upsert(readForm());
    } catch (err) {
      errorEl.textContent = err.message;
      return;
    }
    changed();
    show("editor");
  }

  document.getElementById("save-level").addEventListener("click", save);
  formEl.addEventListener("submit", (e) => {
    e.preventDefault(); // pressing Enter in a field saves instead of reloading the page
    save();
  });

  document.getElementById("cancel-edit").addEventListener("click", () => show("editor"));
  document.getElementById("add-level").addEventListener("click", () => openForm(blankLevel()));

  document.getElementById("export-levels").addEventListener("click", () => {
    const blob = new Blob([LevelStore.exportJSON()], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "levels.json";
    a.click();
    URL.revokeObjectURL(a.href);
  });

  document.getElementById("import-levels").addEventListener("click", () => fileInput.click());
  fileInput.addEventListener("change", async () => {
    const file = fileInput.files[0];
    fileInput.value = "";
    if (!file) return;
    if (!confirm("Replace all current levels with the ones in this file?")) return;
    try {
      LevelStore.importJSON(await file.text());
    } catch (err) {
      alert(`Could not import levels: ${err.message}`);
      return;
    }
    changed();
  });

  renderList();
  return { renderList };
}
