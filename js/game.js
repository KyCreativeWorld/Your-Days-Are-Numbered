// The game engine: spawns monsters, moves them toward the player, and checks answers.
// It knows nothing about menus. main.js creates it and tells it which level to play.

const CONTACT_DISTANCE = 44; // px from the center at which a monster reaches the player
const SPAWN_INSET = 34;      // px from the side/bottom edge where monsters appear
const SPAWN_INSET_TOP = 76;  // px from the top edge (more room for the labels)
const LABEL_MARGIN = 6;      // px labels keep from the left/right edges

class Game {
  constructor({ area, monstersEl, heartsEl, remainingEl, input, onEnd }) {
    this.area = area;
    this.monstersEl = monstersEl;
    this.heartsEl = heartsEl;
    this.remainingEl = remainingEl;
    this.input = input;
    this.onEnd = onEnd;
    this.running = false;
    this.raf = 0;
    this.tick = this.tick.bind(this);
  }

  start(level) {
    this.stop();
    this.level = level;
    this.lives = level.lives;
    this.spawned = 0;
    this.resolved = 0; // monsters defeated or that reached the player
    this.monsters = [];
    this.spawnTimer = 0.5;
    this.monstersEl.innerHTML = "";
    this.input.value = "";
    this.updateHud();
    this.running = true;
    this.last = performance.now();
    this.raf = requestAnimationFrame(this.tick);
  }

  stop() {
    this.running = false;
    cancelAnimationFrame(this.raf);
  }

  tick(now) {
    if (!this.running) return;
    const dt = Math.min(0.1, (now - this.last) / 1000);
    this.last = now;

    if (this.spawned < this.level.monsterCount) {
      this.spawnTimer -= dt;
      if (this.spawnTimer <= 0) {
        this.spawn();
        this.spawnTimer = this.level.spawnInterval;
      }
    }

    const w = this.area.clientWidth;
    const h = this.area.clientHeight;
    for (const m of this.monsters) {
      if (m.dead) continue;
      m.t = Math.min(1, m.t + dt / this.level.travelTime);
      const x = (m.sx + (0.5 - m.sx) * m.t) * w;
      const y = (m.sy + (0.5 - m.sy) * m.t) * h;
      m.el.style.left = `${x}px`;
      m.el.style.top = `${y}px`;

      // Slide the label strip sideways if it would stick out of the play area.
      const half = m.labelsWidth / 2;
      const shift = Math.min(Math.max(x - half, LABEL_MARGIN), w - LABEL_MARGIN - m.labelsWidth) - (x - half);
      m.labelsEl.style.transform = `translateX(calc(-50% + ${shift}px))`;
      if (m.t >= 1 || Math.hypot(x - w / 2, y - h / 2) < CONTACT_DISTANCE) {
        this.hitPlayer(m);
        if (!this.running) return;
      }
    }

    if (this.resolved >= this.level.monsterCount) {
      this.end(true);
      return;
    }
    this.raf = requestAnimationFrame(this.tick);
  }

  spawn() {
    this.spawned++;
    const count = randInt(this.level.labelsMin, this.level.labelsMax);
    const labels = [];
    for (let i = 0; i < count; i++) {
      const rule = this.level.rules[Math.floor(Math.random() * this.level.rules.length)];
      labels.push(makeLabel(rule));
    }

    // Start just inside a random side of the play area (leaving room for the labels),
    // stored as fractions of the area size so resizing the window still works.
    const w = this.area.clientWidth;
    const h = this.area.clientHeight;
    const side = Math.floor(Math.random() * 4);
    const r = 0.1 + Math.random() * 0.8;
    const top = SPAWN_INSET_TOP / h;
    const edgeX = SPAWN_INSET / w;
    const edgeY = SPAWN_INSET / h;
    const [sx, sy] = [[r, top], [1 - edgeX, r], [r, 1 - edgeY], [edgeX, r]][side];

    const el = document.createElement("div");
    el.className = "monster";
    const labelsEl = document.createElement("div");
    labelsEl.className = "labels";
    el.append(labelsEl, makeMonsterSprite());
    this.monstersEl.appendChild(el);

    const m = { el, labelsEl, labels, sx, sy, t: 0, dead: false };
    this.renderLabels(m);
    this.monsters.push(m);
  }

  renderLabels(m) {
    m.labelsEl.innerHTML = "";
    m.labels.forEach((label, i) => {
      const span = document.createElement("span");
      span.className = i === 0 ? "label active" : "label";
      span.textContent = label.text;
      m.labelsEl.appendChild(span);
    });
    m.labelsWidth = m.labelsEl.offsetWidth;
  }

  // Check a typed answer against the leftmost label of every monster on screen.
  // Every monster it satisfies loses that label, so one answer can hit several monsters.
  submit(text) {
    if (!this.running) return;
    const value = text.trim();
    if (!/^\d+$/.test(value)) {
      this.flash(this.input, "miss");
      return;
    }
    const n = parseInt(value, 10);
    let hits = 0;
    for (const m of this.monsters) {
      if (m.dead || !checkLabel(m.labels[0], n)) continue;
      hits++;
      m.labels.shift();
      if (m.labels.length) {
        this.renderLabels(m);
        this.flash(m.el, "zap");
      } else {
        this.defeat(m);
      }
    }
    this.flash(this.input, hits ? "hit" : "miss");
    if (this.resolved >= this.level.monsterCount) this.end(true);
  }

  defeat(m) {
    m.dead = true;
    this.resolved++;
    this.removeLater(m, "pop");
    this.updateHud();
  }

  hitPlayer(m) {
    m.dead = true;
    this.resolved++;
    this.lives--;
    this.removeLater(m, "pop");
    this.flash(this.area, "shake");
    this.updateHud();
    if (this.lives <= 0) this.end(false);
  }

  removeLater(m, cls) {
    m.el.classList.add(cls);
    setTimeout(() => {
      m.el.remove();
      this.monsters = this.monsters.filter((x) => x !== m);
    }, 300);
  }

  flash(el, cls) {
    el.classList.remove(cls);
    void el.offsetWidth; // restart the animation
    el.classList.add(cls);
  }

  updateHud() {
    this.heartsEl.innerHTML = "";
    for (let i = 0; i < this.level.lives; i++) {
      const span = document.createElement("span");
      span.innerHTML = heartSVG(i < this.lives);
      this.heartsEl.appendChild(span);
    }
    this.heartsEl.setAttribute("aria-label", `${this.lives} hearts left`);
    this.remainingEl.textContent = `Monsters: ${this.level.monsterCount - this.resolved}`;
  }

  end(won) {
    if (!this.running) return;
    this.stop();
    this.onEnd(won);
  }
}
