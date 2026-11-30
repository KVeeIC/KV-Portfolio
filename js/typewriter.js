/* =========================================================
   typewriter.js
   Types out dialogue lines one letter at a time.
   Press X while it types to show the full text right away.
   ========================================================= */

window.KV = window.KV || {};

KV.typewriter = {
  speed: 22,          // milliseconds per letter (lower is faster)
  isTyping: false,
  runId: 0,           // lets a new run cancel an old one
  lastBlip: 0,        // time of the last typing sound
  lines: [],

  // Splits each line into a hidden full copy (for screen readers)
  // and a visible part that gets typed out.
  prepare(line) {
    if (line.dataset.full) return;
    line.dataset.full = line.textContent.trim();
    line.textContent = "";

    const srCopy = document.createElement("span");
    srCopy.className = "sr-only";
    srCopy.textContent = line.dataset.full;

    const visible = document.createElement("span");
    visible.className = "line__visible";
    visible.setAttribute("aria-hidden", "true");

    line.append(srCopy, visible);
  },

  // Types every line in order. Returns a promise that resolves when done.
  // speed: optional ms per letter for this run (panels can set data-speed)
  async run(lines, { instant = false, speed = this.speed } = {}) {
    const id = ++this.runId;
    this.lines = lines;
    lines.forEach((line) => {
      this.prepare(line);
      line.querySelector(".line__visible").textContent = "";
      line.classList.remove("is-typing", "is-shown");
    });

    if (instant) {
      this.finish();
      return;
    }

    // punctuation pauses shrink along with faster speeds
    const scale = speed / this.speed;

    this.isTyping = true;
    for (const line of lines) {
      const visible = line.querySelector(".line__visible");
      const text = line.dataset.full;
      const scroller = line.closest(".panel__body");
      line.classList.add("is-typing", "is-shown");

      for (let i = 0; i < text.length; i++) {
        if (id !== this.runId) return;          // a newer run took over
        const char = text[i];

        // each letter is its own span so it can fade in (see .ch in style.css)
        const letter = document.createElement("span");
        letter.className = "ch";
        letter.textContent = char;

        // keep the newest text in view, unless the visitor scrolled up to reread
        const follow = scroller && this.atBottom(scroller);
        visible.append(letter);
        if (follow) scroller.scrollTop = scroller.scrollHeight;

        // typing blip, limited so fast text doesn't turn into a buzz
        const now = performance.now();
        if (char !== " " && now - this.lastBlip > 40) {
          KV.audio.type();
          this.lastBlip = now;
        }
        // small pause after punctuation feels more natural
        const pause = ".!?".includes(char) ? 160 : ",".includes(char) ? 80 : 0;
        await this.wait(speed + pause * scale);
      }
      line.classList.remove("is-typing");
    }
    if (id === this.runId) this.isTyping = false;
  },

  atBottom(el) {
    return el.scrollTop + el.clientHeight >= el.scrollHeight - 24;
  },

  // Stop any typing and empty these lines (used while the box resizes)
  clear(lines) {
    this.runId++;
    this.isTyping = false;
    this.lines = lines;
    lines.forEach((line) => {
      this.prepare(line);
      line.querySelector(".line__visible").textContent = "";
      line.classList.remove("is-typing", "is-shown");
    });
  },

  // Skip to the end: show all text now
  finish() {
    this.runId++;
    this.lines.forEach((line) => {
      this.prepare(line);
      line.querySelector(".line__visible").textContent = line.dataset.full;
      line.classList.remove("is-typing");
      line.classList.add("is-shown");
    });
    this.isTyping = false;
  },

  wait(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  },
};
