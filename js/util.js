'use strict';
// =============================================================
// GURPY — util.js : math helpers, seeded random, input
// =============================================================

const U = {
  clamp: (v, a, b) => (v < a ? a : v > b ? b : v),
  lerp: (a, b, t) => a + (b - a) * t,
  dist: (ax, ay, bx, by) => Math.hypot(ax - bx, ay - by),
  rand: (a, b) => a + Math.random() * (b - a),
  randi: (a, b) => Math.floor(a + Math.random() * (b - a + 1)),
  pick: (arr) => arr[Math.floor(Math.random() * arr.length)],
  rng(seed) {
    let s = seed | 0;
    return function () {
      s = (s + 0x6d2b79f5) | 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  },
  weighted(table, r = Math.random) {
    let total = 0;
    for (const row of table) total += row[1];
    let x = r() * total;
    for (const row of table) { x -= row[1]; if (x <= 0) return row; }
    return table[table.length - 1];
  },
  rectDist(px, py, r) {
    const dx = Math.max(r.x - px, 0, px - (r.x + r.w));
    const dy = Math.max(r.y - py, 0, py - (r.y + r.h));
    return Math.hypot(dx, dy);
  },
  angleDiff(a, b) {
    let d = a - b;
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    return Math.abs(d);
  },
  ease: (t) => t * t * (3 - 2 * t),
};

// ------------------------------------------------------------
// Input
// ------------------------------------------------------------
const Input = {
  keys: {},
  pressed: {},
  mouse: { x: 480, y: 300, down: false, clicked: false, lastMove: -10 },
  touch: { active: false, dx: 0, dy: 0, useDown: false, usePressed: false },

  init(canvas) {
    const block = ['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab'];
    addEventListener('keydown', (e) => {
      if (e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName) && e.code !== 'Escape') return;
      if (block.includes(e.code)) e.preventDefault();
      if (!this.keys[e.code]) this.pressed[e.code] = true;
      this.keys[e.code] = true;
      Sound.unlock();
    });
    addEventListener('keyup', (e) => { this.keys[e.code] = false; });
    addEventListener('blur', () => { this.keys = {}; this.mouse.down = false; });

    const toCanvas = (e) => {
      const r = canvas.getBoundingClientRect();
      this.mouse.x = ((e.clientX - r.left) / r.width) * CONFIG.view.w;
      this.mouse.y = ((e.clientY - r.top) / r.height) * CONFIG.view.h;
    };
    canvas.addEventListener('mousemove', (e) => { toCanvas(e); this.mouse.lastMove = performance.now(); });
    canvas.addEventListener('mousedown', (e) => {
      if (e.button !== 0) return;
      toCanvas(e); this.mouse.down = true; this.mouse.clicked = true; this.mouse.lastMove = performance.now();
      Sound.unlock();
    });
    addEventListener('mouseup', (e) => { if (e.button === 0) this.mouse.down = false; });
    canvas.addEventListener('wheel', (e) => {
      if (G.state !== 'play') return;
      e.preventDefault();
      Inv.selected = (Inv.selected + (e.deltaY > 0 ? 1 : 7)) % 8;
      Sound.sfx('select');
    }, { passive: false });
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    this.initTouch();
  },

  initTouch() {
    const pad = document.getElementById('touch');
    if (!pad) return;
    const coarse = matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;
    if (!coarse) return;
    this.touch.active = true;
    document.body.classList.add('has-touch');
    const stick = document.getElementById('stick');
    const knob = document.getElementById('knob');
    let sid = null, cx = 0, cy = 0;
    stick.addEventListener('pointerdown', (e) => {
      sid = e.pointerId; stick.setPointerCapture(sid);
      const r = stick.getBoundingClientRect(); cx = r.left + r.width / 2; cy = r.top + r.height / 2;
      move(e); Sound.unlock();
    });
    const move = (e) => {
      if (e.pointerId !== sid) return;
      let dx = e.clientX - cx, dy = e.clientY - cy;
      const m = Math.hypot(dx, dy), max = 46;
      if (m > max) { dx = (dx / m) * max; dy = (dy / m) * max; }
      knob.style.transform = `translate(${dx}px, ${dy}px)`;
      this.touch.dx = dx / max; this.touch.dy = dy / max;
    };
    stick.addEventListener('pointermove', move);
    const end = (e) => {
      if (e.pointerId !== sid) return;
      sid = null; this.touch.dx = 0; this.touch.dy = 0; knob.style.transform = '';
    };
    stick.addEventListener('pointerup', end);
    stick.addEventListener('pointercancel', end);

    document.querySelectorAll('[data-btn]').forEach((b) => {
      const code = b.dataset.btn;
      b.addEventListener('pointerdown', (e) => {
        e.preventDefault(); Sound.unlock();
        b.setPointerCapture(e.pointerId);
        if (code === 'use') { this.touch.useDown = true; this.touch.usePressed = true; }
        else { this.pressed[code] = true; this.keys[code] = true; }
        b.classList.add('on');
      });
      const up = () => {
        if (code === 'use') this.touch.useDown = false; else this.keys[code] = false;
        b.classList.remove('on');
      };
      b.addEventListener('pointerup', up);
      b.addEventListener('pointercancel', up);
    });
  },

  down(...codes) { return codes.some((c) => this.keys[c]); },
  hit(...codes) { return codes.some((c) => this.pressed[c]); },
  // "Use" = use the selected item (attack, eat, place): left click, F, or the Use button
  useClicked() { return this.mouse.clicked || this.touch.usePressed || !!this.pressed.KeyF; },
  useHeld() { return this.mouse.down || this.touch.useDown || !!this.keys.KeyF; },
  usingMouseAim() { return !this.touch.active && performance.now() - this.mouse.lastMove < 4000; },
  endFrame() { this.pressed = {}; this.mouse.clicked = false; this.touch.usePressed = false; },
};
