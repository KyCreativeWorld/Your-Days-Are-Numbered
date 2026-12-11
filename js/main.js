// Wires the screens together: main menu, game, and level editor.

const syncStatusEl = document.getElementById("sync-status");
LevelStore.onStatus = (text, kind) => {
  syncStatusEl.textContent = text;
  syncStatusEl.dataset.kind = kind;
};
LevelStore.init();

const screens = {
  menu: document.getElementById("menu-screen"),
  game: document.getElementById("game-screen"),
  editor: document.getElementById("editor-screen"),
  edit: document.getElementById("edit-screen"),
};

function show(name) {
  for (const [key, el] of Object.entries(screens)) el.hidden = key !== name;
  window.scrollTo(0, 0);
}

// ---------- Main menu ----------

const levelsEl = document.getElementById("levels");
const startBtn = document.getElementById("start-btn");
let selectedId = null;

function renderMenu() {
  const levels = LevelStore.all();
  if (!levels.some((l) => l.id === selectedId)) selectedId = levels[0] ? levels[0].id : null;
  startBtn.disabled = !selectedId;

  levelsEl.innerHTML = "";
  if (!levels.length) {
    const p = document.createElement("p");
    p.className = "muted";
    p.textContent = "No levels. Use Edit levels to add some.";
    levelsEl.appendChild(p);
  }
  levels.forEach((level, i) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "level";
    btn.setAttribute("role", "radio");
    btn.setAttribute("aria-checked", String(level.id === selectedId));
    const parts = [["num", i + 1], ["name", level.name], ["desc", levelSummary(level)]];
    for (const [cls, text] of parts) {
      const span = document.createElement("span");
      span.className = cls;
      span.textContent = text;
      btn.appendChild(span);
    }
    btn.addEventListener("click", () => {
      selectedId = level.id;
      renderMenu();
      levelsEl.children[i].focus();
    });
    levelsEl.appendChild(btn);
  });
}

// ---------- Game ----------

const gameArea = document.getElementById("game-area");
const answerForm = document.getElementById("answer-form");
const answerInput = document.getElementById("answer");
const overlay = document.getElementById("end-overlay");
const levelNameEl = document.getElementById("game-level-name");
let currentLevel = null;

const game = new Game({
  area: gameArea,
  monstersEl: document.getElementById("monsters"),
  heartsEl: document.getElementById("hearts"),
  remainingEl: document.getElementById("remaining"),
  input: answerInput,
  onEnd(won) {
    document.getElementById("end-message").textContent = won ? "You win!" : "Oh no!";
    document.getElementById("end-sub").textContent = won
      ? "All the monsters are gone."
      : "The monsters got you. Try again?";
    overlay.hidden = false;
    document.getElementById("retry-btn").focus();
  },
});

document.getElementById("player").appendChild(makePlayerSprite());

function playLevel(level) {
  currentLevel = level;
  levelNameEl.textContent = level.name;
  overlay.hidden = true;
  show("game");
  game.start(level);
  answerInput.focus();
}

startBtn.addEventListener("click", () => {
  const level = LevelStore.get(selectedId);
  if (level) playLevel(level);
});

answerForm.addEventListener("submit", (e) => {
  e.preventDefault();
  game.submit(answerInput.value);
  answerInput.value = "";
});

// Clicking anywhere in the play area puts the cursor back in the answer box.
gameArea.addEventListener("click", () => {
  if (overlay.hidden) answerInput.focus();
});

document.getElementById("quit-btn").addEventListener("click", () => {
  game.stop();
  show("menu");
});
document.getElementById("retry-btn").addEventListener("click", () => playLevel(currentLevel));
document.getElementById("menu-btn").addEventListener("click", () => show("menu"));

// ---------- Editor ----------

document.getElementById("edit-levels-btn").addEventListener("click", () => show("editor"));
document.getElementById("editor-back").addEventListener("click", () => show("menu"));
const { renderList: renderEditorList } = initEditor({ show, onLevelsChanged: renderMenu });

renderMenu();

// Pull levels from the Google Sheet (if configured) and refresh the screens.
async function syncFromSheet() {
  startBtn.disabled = true; // don't start a level that is about to be replaced
  await LevelStore.loadFromSheet();
  renderMenu();
  renderEditorList();
}
const reloadBtn = document.getElementById("reload-sheet");
reloadBtn.hidden = !Sheet.canRead();
reloadBtn.addEventListener("click", syncFromSheet);
if (Sheet.canRead()) syncFromSheet();
