'use strict';
// =============================================================
// GURPY — ui.js : HUD (canvas) and menus (DOM overlays)
// =============================================================

const UI = {
  toasts: [],
  tipMsg: null,
  pointerOverHud: false,
  bpSel: -1,
  bpTab: 'items',
  tutPage: 0,
  menuOpts: {},
  el: null,

  init() {
    this.el = document.getElementById('overlay');
    this.el.addEventListener('click', (e) => {
      const b = e.target.closest('[data-act]');
      if (!b || b.disabled) return;
      Sound.unlock(); Sound.sfx('click');
      this.action(b.dataset.act, b.dataset);
    });
    this.el.addEventListener('input', (e) => {
      if (e.target.id === 'volMusic') { Sound.vol.music = +e.target.value / 100; Sound.applyVolumes(); Save.saveSettings(); }
      if (e.target.id === 'volSfx') { Sound.vol.sfx = +e.target.value / 100; Sound.applyVolumes(); Save.saveSettings(); }
    });
    this.el.addEventListener('change', (e) => {
      if (e.target.id === 'optShake') { G.settings.shake = e.target.checked; Save.saveSettings(); }
    });
  },

  // ------------------------------------------------------------
  // Toasts & tips
  // ------------------------------------------------------------
  toast(text, kind = 'info', icon = null) {
    const last = this.toasts[this.toasts.length - 1];
    if (last && last.text === text) { last.t = 3; return; }
    this.toasts.push({ text, kind, icon, t: 3.2 });
    if (this.toasts.length > 5) this.toasts.shift();
  },
  tip(key, text) {
    if (G.progress.tips[key]) return;
    G.progress.tips[key] = true;
    this.tipMsg = { text, t: 7 };
  },
  update(dt) {
    for (const t of this.toasts) t.t -= dt;
    this.toasts = this.toasts.filter((t) => t.t > 0);
    if (this.tipMsg) { this.tipMsg.t -= dt; if (this.tipMsg.t <= 0) this.tipMsg = null; }
    if (G.state === 'dead') this.updateDeath(dt);
  },

  objective() {
    const f = G.floor, P = G.progress, p = G.player;
    if (f === 5) return P.flags.bossDefeated ? 'You beat the dragon! Victory!' : (G.room.type === 'arena' ? 'Defeat the Giant Baby Dragon!' : 'Find the Boss Arena behind the Safe Room at the end of the corridor');
    if (f === 1 && !Inv.hasAnyFork() && !P.flags.boughtFork) return 'Press E at the shop bag on the desk and buy a fork (1 coin)';
    if (f === 1 && !P.flags.hasDug) return 'Select your fork, find a sparkly floor spot and press E to dig';
    const hasTable = Inv.has('crafting_table') || P.flags.tablePlaced;
    if (!hasTable) {
      const w = Inv.count('wood');
      return w < 15 ? `Collect wood (${w}/15) to build a Crafting Table` : 'Open your backpack (B) and craft a Crafting Table';
    }
    const key = CONFIG.floorKeys[f];
    if (!Inv.has(key)) {
      const r = CONFIG.recipes.find((x) => x.out === key);
      const parts = Object.entries(r.needs).map(([id, n]) => `${ITEMS[id].name.replace(' Scraps', '')} ${Math.min(Inv.count(id), n)}/${n}`);
      const ready = Object.entries(r.needs).every(([id, n]) => Inv.count(id) >= n);
      return ready ? `Place your Crafting Table (click it in the hotbar) and craft the ${ITEMS[key].name}` : `Collect ${parts.join(', ')} for the ${ITEMS[key].name}`;
    }
    const req = CONFIG.floorUnlockLevel[f + 1];
    if (p.level < req) return `Reach Level ${req} to climb (Level ${p.level} now). Dig and defeat enemies!`;
    return 'Unlock the stairs in the Safe Room at the end of the corridor';
  },

  // ------------------------------------------------------------
  // HUD (drawn on the canvas)
  // ------------------------------------------------------------
  drawHUD(ctx) {
    const p = G.player, VW = CONFIG.view.w, VH = CONFIG.view.h;
    const F = FONT;
    ctx.save();
    ctx.textBaseline = 'middle';
    // top-left: hearts, food, level
    this.panel(ctx, 10, 10, 206, 84);
    for (let i = 0; i < CONFIG.player.maxHearts; i++) Art.heart(ctx, 36 + i * 34, 17, 26, U.clamp(p.hearts - i, 0, 1));
    ctx.fillStyle = OL; ctx.font = `bold 17px ${F}`; ctx.textAlign = 'left';
    ctx.fillText(p.hearts + ' / 3', 132, 31);
    Art.drawIcon(ctx, 'burger', 28, 60, 24);
    const fw = 104, fr = p.hunger / CONFIG.player.hungerMax;
    Art.rr(ctx, 44, 53, fw, 13, 6); Art.fillStroke(ctx, '#ffffff', 2.2);
    if (fr > 0.02) { Art.rr(ctx, 44, 53, Math.max(8, fw * fr), 13, 6); Art.fillStroke(ctx, fr < 0.25 ? '#ff6a4a' : '#ffb03b', 2.2); }
    ctx.fillStyle = fr < 0.25 ? '#c0281f' : OL; ctx.font = `bold 15px ${F}`;
    ctx.fillText(fr <= 0 ? 'STARVING!' : fr < 0.25 ? 'Hungry!' : 'Food', 154, 60);
    const need = CONFIG.xpForLevel(p.level);
    ctx.fillStyle = OL; ctx.font = `bold 15px ${F}`; ctx.fillText('Lv ' + p.level, 20, 82);
    Art.rr(ctx, 60, 77, 140, 9, 4); Art.fillStroke(ctx, '#ffffff', 2);
    if (p.xp > 0) { Art.rr(ctx, 60, 77, Math.max(6, 140 * (p.xp / need)), 9, 4); Art.fillStroke(ctx, '#5bb0f0', 2); }

    // top-centre: floor + objective
    const obj = this.objective();
    ctx.font = `16px ${F}`;
    const ow = Math.min(520, Math.max(320, ctx.measureText(obj).width + 36));
    this.panel(ctx, VW / 2 - ow / 2, 10, ow, 54);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#c2337a'; ctx.font = `bold 17px ${F}`;
    this.fitText(ctx, `Floor ${G.floor} · ${CONFIG.floors[G.floor].name} — ${G.room.name}${G.room.safe ? ' (safe)' : ''}`, VW / 2, 27, ow - 20);
    ctx.fillStyle = OL; ctx.font = `16px ${F}`;
    this.fitText(ctx, '▸ ' + obj, VW / 2, 48, ow - 20);

    // top-right: coins
    this.panel(ctx, VW - 132, 10, 122, 42);
    Art.drawIcon(ctx, 'coin', VW - 110, 31, 28);
    ctx.textAlign = 'left'; ctx.fillStyle = OL; ctx.font = `bold 24px ${F}`;
    ctx.fillText(p.coins, VW - 90, 32);
    ctx.fillStyle = '#555'; ctx.font = `14px ${F}`; ctx.fillText('coins', VW - 52, 34);

    // toasts
    let ty = 62;
    for (const t of this.toasts) {
      ctx.globalAlpha = Math.min(1, t.t * 2);
      ctx.font = `bold 15px ${F}`;
      const w = Math.min(340, ctx.measureText(t.text).width + (t.icon ? 42 : 22));
      const col = { good: '#9be08a', warn: '#ff9b8f', coin: '#ffe04a', level: '#c8b3ff', info: '#ffffff' }[t.kind] || '#ffffff';
      Art.rr(ctx, VW - 10 - w, ty, w, 27, 8); Art.fillStroke(ctx, col, 2.5);
      if (t.icon) Art.drawIcon(ctx, t.icon, VW - w + 5, ty + 13.5, 22);
      ctx.fillStyle = OL;
      this.fitText(ctx, t.text, VW - 10 - w + (t.icon ? 32 : 11), ty + 14.5, w - (t.icon ? 38 : 18), 'left');
      ctx.globalAlpha = 1;
      ty += 32;
    }

    // tip banner
    if (this.tipMsg) {
      ctx.globalAlpha = Math.min(1, this.tipMsg.t * 2);
      ctx.font = `17px ${F}`;
      const lines = this.wrap(ctx, '★ ' + this.tipMsg.text, 520);
      const h = 14 + lines.length * 21;
      const tyy = VH - 108 - h - (Boss.b && G.room.type === 'arena' ? 50 : 0);
      Art.rr(ctx, VW / 2 - 280, tyy, 560, h, 10); Art.fillStroke(ctx, '#fff3a6', 3);
      ctx.fillStyle = OL; ctx.textAlign = 'center';
      lines.forEach((l, i) => ctx.fillText(l, VW / 2, tyy + 18 + i * 21));
      ctx.globalAlpha = 1;
    }

    // boss bar
    const b = Boss.b;
    if (b && G.room.type === 'arena' && b.state !== 'sleep') {
      const bw = 460, bx = VW / 2 - bw / 2, by = VH - 116;
      this.panel(ctx, bx - 10, by - 24, bw + 20, 46);
      ctx.fillStyle = OL; ctx.textAlign = 'center'; ctx.font = `bold 16px ${F}`;
      ctx.fillText('GIANT BABY DRAGON' + (b.state === 'recover' ? '  — DIZZY! Hit it now!' : ''), VW / 2, by - 10);
      Art.rr(ctx, bx, by, bw, 14, 6); Art.fillStroke(ctx, '#fff', 2.5);
      if (b.hp > 0) { Art.rr(ctx, bx, by, Math.max(8, bw * (b.hp / b.maxHp)), 14, 6); Art.fillStroke(ctx, '#e8322f', 2.5); }
      ctx.fillStyle = OL; ctx.fillRect(bx + bw * 0.66, by, 2, 14); ctx.fillRect(bx + bw * 0.33, by, 2, 14);
    }

    this.drawHotbar(ctx);

    if (p.eatT > 0) {
      const r = p.eatT / CONFIG.player.eatHoldSeconds;
      const sx = p.x - G.cam.x, sy = p.y - G.cam.y - 92;
      ctx.strokeStyle = OL; ctx.lineWidth = 8; ctx.beginPath(); ctx.arc(sx, sy, 14, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(sx, sy, 14, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = '#5cbf60'; ctx.beginPath(); ctx.arc(sx, sy, 14, -Math.PI / 2, -Math.PI / 2 + r * Math.PI * 2); ctx.stroke();
      ctx.fillStyle = OL; ctx.font = `bold 14px ${F}`; ctx.textAlign = 'center'; ctx.fillText('eating…', sx, sy + 26);
    }
    if (p.dig) {
      const r = p.dig.t / p.dig.dur;
      const sx = p.x - G.cam.x, sy = p.y - G.cam.y - 92;
      Art.rr(ctx, sx - 30, sy, 60, 11, 5); Art.fillStroke(ctx, '#fff', 2.5);
      if (r > 0.05) { Art.rr(ctx, sx - 30, sy, 60 * r, 11, 5); Art.fillStroke(ctx, '#ffe04a', 2.5); }
    }
    ctx.restore();
  },

  hotbarRect() {
    const s = 54, gap = 0, n = 8;
    const w = n * s + (n - 1) * gap;
    return { x: CONFIG.view.w / 2 - w / 2, y: CONFIG.view.h - s - 14, s, gap, w };
  },
  hotbarSlotAt(mx, my) {
    const h = this.hotbarRect();
    if (my < h.y || my > h.y + h.s) return -1;
    for (let i = 0; i < 8; i++) { const x = h.x + i * (h.s + h.gap); if (mx >= x && mx <= x + h.s) return i; }
    return -1;
  },

  // hotbar drawn like the row of hand-drawn boxes in the picture
  drawHotbar(ctx) {
    const h = this.hotbarRect();
    const F = FONT;
    Art.rr(ctx, h.x, h.y, h.w, h.s, 3); Art.fillStroke(ctx, '#ffffff', 3.5);
    for (let i = 0; i < 8; i++) {
      const x = h.x + i * (h.s + h.gap), sel = i === Inv.selected;
      if (sel) { Art.rr(ctx, x + 4, h.y + 4, h.s - 8, h.s - 8, 4); Art.fillStroke(ctx, '#ffe04a', 0); }
      if (i > 0) Art.line(ctx, x, h.y, x, h.y + h.s, 3.5);
      const s = Inv.slots[i];
      if (s) {
        Art.drawIcon(ctx, s.id, x + h.s / 2, h.y + h.s / 2, 42);
        if (s.n > 1) { ctx.font = `bold 15px ${F}`; ctx.textAlign = 'right'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 4; ctx.strokeText(s.n, x + h.s - 5, h.y + h.s - 10); ctx.fillStyle = OL; ctx.fillText(s.n, x + h.s - 5, h.y + h.s - 10); }
      } else if (sel) {
        Art.drawIcon(ctx, 'fist', x + h.s / 2, h.y + h.s / 2, 28);
      }
      ctx.fillStyle = sel ? '#c2337a' : '#777'; ctx.font = `bold 13px ${F}`; ctx.textAlign = 'left';
      ctx.fillText(i + 1, x + 5, h.y + 10);
    }
    if (Inv.selected >= 0) {
      const x = h.x + Inv.selected * h.s;
      Art.rr(ctx, x - 1, h.y - 1, h.s + 2, h.s + 2, 4); ctx.strokeStyle = '#c2337a'; ctx.lineWidth = 4; ctx.stroke();
    }
    const s = Inv.selectedItem();
    const label = s ? ITEMS[s.id].name + (ITEMS[s.id].type === 'food' ? ' — hold click / F to eat' : ITEMS[s.id].type === 'placeable' ? ' — click to place' : '') : 'Fists';
    ctx.font = `bold 17px ${F}`; ctx.textAlign = 'center';
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 5; ctx.lineJoin = 'round'; ctx.strokeText(label, CONFIG.view.w / 2, h.y - 14);
    ctx.fillStyle = OL; ctx.fillText(label, CONFIG.view.w / 2, h.y - 14);
  },

  drawPrompt(ctx, time) {
    const c = Interact.current;
    if (!c || G.state !== 'play') return;
    const pulse = 0.55 + 0.4 * Math.sin(time * 5);
    ctx.save();
    ctx.strokeStyle = `rgba(255,224,74,${pulse})`;
    ctx.lineWidth = 5; ctx.setLineDash([9, 6]);
    if (c.rect) {
      const r = c.rect, H = { locker: 82, vending: 94, bookshelf: 86, hideout: 48, crafting_table: 32, nook: 74, shopbag: 30 }[r.type] || 6;
      Art.rr(ctx, r.x - 5, r.y - H - (r.lift || 0) - 5, r.w + 10, r.h + H + 10, 8); ctx.stroke();
    } else if (c.door) {
      const d = c.door;
      if (d.side === 'top') { Art.rr(ctx, d.x - 37, 2 * T - 78, 74, 80, 6); ctx.stroke(); }
      else { Art.rr(ctx, d.x - 37, G.room.H - T / 2 - 15, 74, 32, 6); ctx.stroke(); }
    } else if (c.dig) {
      ctx.beginPath(); ctx.ellipse(c.dig.x, c.dig.y, 20, 10, 0, 0, 7); ctx.stroke();
    } else { ctx.beginPath(); ctx.ellipse(c.x, c.y + 20, 16, 8, 0, 0, 7); ctx.stroke(); }
    ctx.restore();
    ctx.save();
    ctx.font = `bold 16px ${FONT}`;
    const text = c.label;
    const tw = ctx.measureText(text).width;
    const w = tw + 48, x = U.clamp(c.x - w / 2, G.cam.x + 8, G.cam.x + CONFIG.view.w - w - 8), y = Math.max(G.cam.y + 104, c.y - 36);
    Art.rr(ctx, x, y, w, 28, 12); Art.fillStroke(ctx, '#ffffff', 3);
    Art.rr(ctx, x + 5, y + 4, 22, 20, 5); Art.fillStroke(ctx, '#ffe04a', 2);
    ctx.fillStyle = OL; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('E', x + 16, y + 14.5);
    ctx.textAlign = 'left'; ctx.fillText(text, x + 34, y + 14.5);
    ctx.restore();
  },

  panel(ctx, x, y, w, h) {
    Art.rr(ctx, x, y, w, h, 10); Art.fillStroke(ctx, 'rgba(255,253,246,0.95)', 3);
  },
  fitText(ctx, text, x, y, maxW, align) {
    let t = text;
    while (ctx.measureText(t).width > maxW && t.length > 4) t = t.slice(0, -2);
    if (t !== text) t = t.slice(0, -1) + '…';
    if (align) ctx.textAlign = align;
    ctx.fillText(t, x, y);
  },
  wrap(ctx, text, maxW) {
    const words = text.split(' '), lines = [];
    let cur = '';
    for (const w of words) {
      const test = cur ? cur + ' ' + w : w;
      if (ctx.measureText(test).width > maxW && cur) { lines.push(cur); cur = w; } else cur = test;
    }
    if (cur) lines.push(cur);
    return lines;
  },

  // ------------------------------------------------------------
  // DOM menus
  // ------------------------------------------------------------
  open(name, opts = {}) {
    if (G.state === 'play') G.resumeState = 'play';
    this.menu = name; this.menuOpts = opts;
    if (['shop', 'vending', 'craft', 'backpack', 'pause', 'map', 'tutorial', 'controls', 'settings', 'confirm'].includes(name) && G.state === 'play') G.state = 'menu';
    if (name === 'backpack') { this.bpSel = -1; if (!opts.keepTab) this.bpTab = 'items'; }
    this.render();
    Sound.sfx(name === 'backpack' ? 'locker' : 'click');
  },
  close() {
    this.menu = null; this.el.innerHTML = ''; this.el.className = '';
    document.body.classList.remove('menu-open');
    if (G.state === 'menu') G.state = 'play';
    Input.mouse.down = false; Input.mouse.clicked = false;
  },
  back() {
    const prev = this.menuOpts.back;
    if (prev) this.open(prev); else this.close();
  },

  render() {
    const fn = this['view_' + this.menu];
    if (!fn) { this.el.innerHTML = ''; return; }
    this.el.className = 'show m-' + this.menu;
    document.body.classList.add('menu-open');
    this.el.innerHTML = `<div class="panel" role="dialog" aria-label="${this.menu}">${fn.call(this)}</div>`;
    const first = this.el.querySelector('button:not([disabled])');
    if (first && !Input.touch.active) first.focus({ preventScroll: true });
  },

  icon(id, size = 40) { return `<img class="ico" src="${Art.iconURL(id)}" width="${size}" height="${size}" alt="">`; },

  view_title() {
    const has = Save.hasSave();
    return `
      <h1 class="logo">GURPY</h1>
      <p class="sub">Explore a spooky school, dig for treasure, craft keys and climb five floors to face the Giant Baby Dragon.</p>
      <div class="col">
        ${has ? '<button class="big" data-act="continue">▶ Continue</button>' : ''}
        <button class="big ${has ? 'alt' : ''}" data-act="new">${has ? 'New Game' : '▶ New Game'}</button>
        <div class="row">
          <button data-act="controls" data-back="title">Controls</button>
          <button data-act="settings" data-back="title">Settings</button>
        </div>
        ${has ? '<button class="danger small" data-act="reset">Reset Game</button>' : ''}
      </div>`;
  },

  view_pause() {
    return `
      <h2>Paused</h2>
      <div class="col">
        <button class="big" data-act="close">▶ Resume</button>
        <div class="row"><button data-act="open" data-m="map" data-back="pause">Map (M)</button><button data-act="open" data-m="backpack">Backpack (B)</button></div>
        <div class="row"><button data-act="controls" data-back="pause">Controls</button><button data-act="settings" data-back="pause">Settings</button></div>
        <div class="row"><button data-act="open" data-m="tutorial" data-back="pause">How to play</button><button data-act="save">Save game</button></div>
        <button class="alt" data-act="quit">Save &amp; quit to title</button>
      </div>`;
  },

  view_controls() {
    const rows = [
      ['W A S D / Arrows', 'Move'], ['Shift', 'Sprint (outrun enemies)'], ['Space', 'Jump (over desks and shockwaves)'],
      ['E or left click', 'Interact: doors, lockers, shop, dig, rest, craft'], ['R', 'Pick up / put down sleeping bags, tables, hideouts'],
      ['Left click', 'Interact (like E) when something is in reach, otherwise attack / use item'], ['Hold F', 'Eat (selected food, or the first food you carry)'], ['Hold click', 'Eat when food is selected in the hotbar'], ['1 – 8 / Mouse wheel', 'Select hotbar slot'],
      ['I or B', 'Backpack & crafting recipes'], ['M', 'School map'], ['Esc', 'Pause menu'],
    ];
    return `<h2>Controls</h2>
      <table class="keys">${rows.map(([k, a]) => `<tr><td><kbd>${k}</kbd></td><td>${a}</td></tr>`).join('')}</table>
      <p class="note">On a touchscreen: joystick to move (push all the way to sprint), and buttons for attack, E, jump, R, Eat (hold), bag and pause.</p>
      <button data-act="back">Back</button>`;
  },

  view_settings() {
    return `<h2>Settings</h2>
      <label class="slider">Music volume <input id="volMusic" type="range" min="0" max="100" value="${Math.round(Sound.vol.music * 100)}"></label>
      <label class="slider">Sound effects <input id="volSfx" type="range" min="0" max="100" value="${Math.round(Sound.vol.sfx * 100)}"></label>
      <label class="check"><input id="optShake" type="checkbox" ${G.settings.shake ? 'checked' : ''}> Screen shake</label>
      <button data-act="back">Back</button>`;
  },

  view_shop() {
    const p = G.player;
    const items = Object.entries(CONFIG.shop).filter(([, v]) => G.floor >= v.floor);
    const card = ([id, v]) => {
      let owned = false, note = '';
      if (id === 'fork') { owned = Inv.hasAnyFork(); note = 'Weapon + digging tool'; }
      if (id === 'boots') { owned = G.progress.flags.doubleJump; note = 'Unlocks double jump!'; }
      if (id === 'hideout_kit') note = 'Build a hideout anywhere';
      const afford = p.coins >= v.price;
      const name = id === 'boots' ? 'Bouncy Boots' : ITEMS[id].name;
      return `<div class="card">
        ${this.icon(id === 'boots' ? 'boots' : id, 64)}
        <b>${name}</b><span class="muted">${note}</span>
        <span class="price">${this.icon('coin', 18)} ${v.price}</span>
        <button data-act="buy" data-id="${id}" ${owned || !afford ? 'disabled' : ''}>${owned ? 'Owned ✓' : afford ? 'Buy' : 'Not enough coins'}</button>
      </div>`;
    };
    return `<h2>Shop Bag</h2>
      <p class="coins">${this.icon('coin', 22)} You have <b>${p.coins}</b> coin${p.coins === 1 ? '' : 's'}</p>
      <div class="cards">${items.map(card).join('')}</div>
      <div class="row"><button class="alt" data-act="open" data-m="tutorial" data-back="shop">📖 Tutorial</button><button data-act="close">Close</button></div>`;
  },

  view_vending() {
    const m = this.menuOpts.machine;
    if (!m.stock) m.stock = Object.fromEntries(Object.keys(CONFIG.vending.prices).map((k) => [k, CONFIG.vending.stock]));
    const p = G.player;
    const rows = Object.entries(CONFIG.vending.prices).map(([id, price]) => {
      const st = m.stock[id];
      const f = CONFIG.food[id];
      return `<div class="vrow">${this.icon(id, 40)}<div class="grow"><b>${ITEMS[id].name}</b><span class="muted">+${f.heal} ♥ · +${f.food} food${f.speed ? ' · speed boost' : ''}</span></div>
        <span class="muted">${st} left</span><span class="price">${this.icon('coin', 16)} ${price}</span>
        <button data-act="vend" data-id="${id}" ${st <= 0 || p.coins < price ? 'disabled' : ''}>${st <= 0 ? 'Sold out' : 'Buy'}</button></div>`;
    }).join('');
    return `<h2>Vending Machine</h2>
      <p class="coins">${this.icon('coin', 22)} You have <b>${p.coins}</b> coins · restocks every ${Math.round(CONFIG.vending.restockSeconds / 60)} min</p>
      <div class="vlist">${rows}</div>
      <button data-act="close">Close</button>`;
  },

  slotHTML(i) {
    const s = Inv.slots[i];
    return `<button class="slot ${i < 8 ? 'hb' : ''} ${i === this.bpSel ? 'sel' : ''} ${i === Inv.selected ? 'cur' : ''}" data-act="slot" data-i="${i}" aria-label="${s ? ITEMS[s.id].name : 'empty slot'}">
      ${i < 8 ? `<span class="num">${i + 1}</span>` : ''}${s ? this.icon(s.id, 38) : ''}${s && s.n > 1 ? `<span class="cnt">${s.n}</span>` : ''}</button>`;
  },

  view_backpack() {
    const tabs = `<div class="tabs"><button class="${this.bpTab === 'items' ? 'on' : ''}" data-act="tab" data-t="items">Items</button><button class="${this.bpTab === 'recipes' ? 'on' : ''}" data-act="tab" data-t="recipes">Recipes</button></div>`;
    if (this.bpTab === 'recipes') return `<h2>Black Backpack</h2>${tabs}${this.recipesHTML(false)}<button data-act="close">Close</button>`;
    let detail = '<p class="muted">Click an item, then click another slot to move it. Slots 1–8 are your hotbar.</p>';
    const s = Inv.slots[this.bpSel];
    if (s) {
      const it = ITEMS[s.id];
      let extra = '';
      if (it.type === 'weapon') { const w = CONFIG.weapons[s.id]; extra = `<span class="muted">Damage ${w.damage} · Dig speed ×${w.digSpeed}</span>`; }
      if (it.type === 'food') { const f = CONFIG.food[s.id]; extra = `<span class="muted">+${f.heal} ♥ · +${f.food} food</span>`; }
      detail = `<div class="detail">${this.icon(s.id, 56)}<div class="grow"><b>${it.name}</b> ×${s.n}<br><span class="muted">${it.desc}</span><br>${extra}</div>
        <div class="col">${it.type === 'food' ? `<button data-act="eatslot" data-i="${this.bpSel}">Eat</button>` : ''}
        ${this.bpSel >= 8 ? `<button data-act="tohotbar" data-i="${this.bpSel}">Move to hotbar</button>` : `<button data-act="equip" data-i="${this.bpSel}">Hold this</button>`}</div></div>`;
    }
    const mats = ['wood', 'iron', 'copper', 'gold', 'diamond'].map((id) => `<span class="mat">${this.icon(id, 22)} ${Inv.count(id)}</span>`).join('');
    return `<h2>Black Backpack</h2>${tabs}
      <div class="mats">${mats}<span class="mat">${this.icon('coin', 22)} ${G.player.coins}</span></div>
      <div class="grid">${Inv.slots.map((_, i) => this.slotHTML(i)).join('')}</div>
      ${detail}
      <button data-act="close">Close</button>`;
  },

  recipesHTML(atTable) {
    return `<div class="recipes">${CONFIG.recipes.map((r, idx) => {
      const st = Craft.status(r, atTable);
      const reqs = st.lines.map((l) => `<span class="req ${l.ok ? 'ok' : 'no'}">${this.icon(l.id, 20)} ${l.label || ITEMS[l.id].name.replace(' Scraps', '')} ${l.label ? '' : Math.min(l.have, l.n) + '/' + l.n} ${l.ok ? '✓' : '✗'}</span>`).join('');
      const tag = r.table ? '<span class="tag">Crafting Table</span>' : '<span class="tag hand">Hand-craft</span>';
      return `<div class="recipe ${st.ok ? 'ready' : ''}">
        <div class="res">${this.icon(r.out, 48)}</div>
        <div class="grow"><b>${ITEMS[r.out].name}</b> ${tag}<div class="reqs">${reqs}</div>${st.reason ? `<span class="muted">${st.reason}</span>` : ''}</div>
        <button data-act="craft" data-i="${idx}" data-table="${atTable ? 1 : 0}" ${st.ok ? '' : 'disabled'}>Craft</button></div>`;
    }).join('')}</div>`;
  },

  view_craft() {
    return `<h2>Crafting Table</h2><p class="muted">Combine materials to make keys and upgrade your fork. Upgrades keep the same fork but make it stronger.</p>${this.recipesHTML(true)}<button data-act="close">Close</button>`;
  },

  view_tutorial() {
    const pages = [
      ['Moving', 'Walk with <kbd>WASD</kbd> or the arrow keys. Hold <kbd>Shift</kbd> to sprint, which is faster than any enemy. <kbd>Space</kbd> jumps about a doorway high, so you can hop over desks and tables.'],
      ['Combat', 'Click to attack toward the mouse. Fists are weak, so buy a <b>Fork</b>! Brown creatures and red-caped creatures do ½ heart, or 1 full heart if they carry a fork. Pick up bent forks lying around so enemies can\'t grab them.'],
      ['Digging', 'With a fork, stand on a <b>sparkly floor spot</b> and press <kbd>E</kbd> to dig. You can find coins, wood, iron, copper, gold and even diamonds. Dug spots refill after a few minutes.'],
      ['Backpack', 'Press <kbd>B</kbd> or <kbd>I</kbd> to open your black backpack. Slots 1–8 are your hotbar; pick one with the number keys. To eat, <b>hold</b> <kbd>F</kbd> (or the green <b>Eat</b> button on a touchscreen), or select food and hold click. Keep your food bar up!'],
      ['Crafting', 'Collect <b>15 wood</b> and craft a Crafting Table in your backpack. Click it in the hotbar to place it, then press <kbd>E</kbd> next to it to craft keys and fork upgrades.'],
      ['Floors', 'Each floor has a <b>Safe Room</b> at the end of the corridor with a locked staircase. Craft that floor\'s key and reach the required level to climb. Floor 1 needs the Iron Key (20 iron) and Level 15.'],
      ['Staying safe', 'Hide in <b>lockers</b> with <kbd>E</kbd> so enemies lose track of you. Safe rooms keep enemies out, and you can rest on sleeping bags there. If you faint, restart the floor or pay 25 coins to revive.'],
    ];
    const i = U.clamp(this.tutPage, 0, pages.length - 1);
    return `<h2>How to play · ${i + 1}/${pages.length}</h2>
      <h3>${pages[i][0]}</h3><p class="tut">${pages[i][1]}</p>
      <div class="row"><button data-act="tut" data-d="-1" ${i === 0 ? 'disabled' : ''}>◀ Back</button><button data-act="tut" data-d="1" ${i === pages.length - 1 ? 'disabled' : ''}>Next ▶</button></div>
      <button class="alt" data-act="back">Done</button>`;
  },

  view_map() {
    const rooms = World.data.rooms;
    const corr = rooms.corridor;
    const scale = 600 / corr.W;
    const boxes = [];
    for (const d of corr.doors) {
      const r = rooms[d.to];
      const w = 88;
      const x = d.x * scale - w / 2 + 20;
      const top = d.side === 'top';
      const cls = [r.safe ? 'safe' : '', r === G.room ? 'here' : ''].join(' ');
      const extra = r.type === 'saferoom' ? (G.floor < 5 ? '<small>Stairs ▲</small>' : '<small>Boss ▲</small>') : r.type === 'cafeteria' ? '<small>Food</small>' : '';
      boxes.push(`<div class="mroom ${cls}" style="left:${x}px;${top ? 'top:10px' : 'top:150px'};width:${w}px">${r.name}${r.safe ? '<small>SAFE</small>' : ''}${extra}${r === G.room ? '<small>★ You</small>' : ''}</div>`);
    }
    if (rooms.arena) boxes.push(`<div class="mroom boss ${G.room.type === 'arena' ? 'here' : ''}" style="left:${57 * T * scale - 30}px;top:-60px;width:110px">Boss Arena${G.room.type === 'arena' ? '<small>★ You</small>' : ''}</div>`);
    const here = G.room === corr ? `<div class="mdot" style="left:${G.player.x * scale + 14}px;top:118px"></div>` : '';
    return `<h2>Map · Floor ${G.floor}: ${CONFIG.floors[G.floor].name}</h2>
      <div class="map"><div class="mcorr ${G.room === corr ? 'here' : ''}">Main Corridor</div>${boxes.join('')}${here}</div>
      <p class="muted">Green rooms are safe. Enemies roam everywhere else.</p>
      <button data-act="back">Close</button>`;
  },

  view_confirm() {
    return `<h2>${this.menuOpts.title}</h2><p>${this.menuOpts.text}</p>
      <div class="row"><button class="danger" data-act="confirmYes">${this.menuOpts.yes || 'Yes'}</button><button data-act="back">Cancel</button></div>`;
  },

  view_death() {
    const can = G.player.coins >= CONFIG.revivalCost;
    return `<h2 class="dead">Gurpy fainted!</h2>
      <p>Choose what happens next. If you don't choose in time, the baby dragon gets hungry…</p>
      <div class="choices">
        <div class="choice"><b>Restart Level</b><span class="muted">Start Floor ${G.floor} again from the beginning. You stay on this floor.</span><button data-act="restart">↻ Restart Floor ${G.floor}</button></div>
        <div class="choice"><b>Pay to Revive</b><span class="muted">Costs ${CONFIG.revivalCost} coins. Keep going right here with full hearts. You have ${G.player.coins}.</span><button data-act="revive" ${can ? '' : 'disabled'}>${this.icon('coin', 18)} Revive (${CONFIG.revivalCost})</button></div>
      </div>
      <div class="timer"><div id="deathBar"></div></div>`;
  },

  updateDeath(dt) {
    G.deathT -= dt;
    const bar = document.getElementById('deathBar');
    if (bar) bar.style.width = Math.max(0, (G.deathT / CONFIG.reviveChoiceSeconds) * 100) + '%';
    if (G.deathT <= 0) Game.eaten();
  },

  view_victory() {
    const s = G.stats;
    const mins = Math.floor(s.time / 60), secs = Math.floor(s.time % 60);
    return `<h1 class="logo win">VICTORY!</h1>
      <p class="sub">Gurpy defeated the Giant Baby Dragon and conquered all five floors of the school!</p>
      <div class="stats"><div><b>${mins}:${String(secs).padStart(2, '0')}</b><span>play time</span></div><div><b>${s.kills}</b><span>creatures defeated</span></div><div><b>${G.player.level}</b><span>final level</span></div><div><b>${s.deaths}</b><span>faints</span></div></div>
      <div class="row"><button class="big" data-act="new">Play again</button><button data-act="toTitle">Title screen</button></div>`;
  },

  // ------------------------------------------------------------
  // Menu actions
  // ------------------------------------------------------------
  action(act, ds) {
    switch (act) {
      case 'close': this.close(); break;
      case 'back': this.back(); break;
      case 'open': this.open(ds.m, { back: ds.back }); break;
      case 'controls': this.open('controls', { back: ds.back }); break;
      case 'settings': this.open('settings', { back: ds.back }); break;
      case 'new':
        if (Save.hasSave() && G.state === 'title') this.open('confirm', { title: 'Start a new game?', text: 'Your current saved progress will be replaced.', yes: 'Start new game', back: 'title', onYes: () => Game.newGame() });
        else Game.newGame();
        break;
      case 'continue': Game.continueGame(); break;
      case 'reset': this.open('confirm', { title: 'Reset game?', text: 'This deletes your saved progress for good.', yes: 'Delete save', back: 'title', onYes: () => { Save.clear(); G.state = 'title'; this.open('title'); this.toast('Save deleted', 'info'); } }); break;
      case 'confirmYes': { const f = this.menuOpts.onYes; this.menu = null; f && f(); break; }
      case 'save': Save.save(true); break;
      case 'quit': Save.save(false); Game.toTitle(); break;
      case 'toTitle': Game.toTitle(); break;
      case 'buy': this.buy(ds.id); break;
      case 'vend': this.vend(ds.id); break;
      case 'tab': this.bpTab = ds.t; this.render(); break;
      case 'slot': {
        const i = +ds.i;
        if (this.bpSel >= 0 && this.bpSel !== i) { Inv.swap(this.bpSel, i); this.bpSel = -1; }
        else this.bpSel = this.bpSel === i ? -1 : i;
        this.render(); break;
      }
      case 'eatslot': Player.eat(+ds.i); this.bpSel = Inv.slots[+ds.i] ? +ds.i : -1; this.render(); break;
      case 'tohotbar': {
        const i = +ds.i; let j = Inv.slots.slice(0, 8).findIndex((s) => !s); if (j < 0) j = Inv.selected;
        Inv.swap(i, j); Inv.selected = j; this.bpSel = j; this.render(); break;
      }
      case 'equip': Inv.selected = +ds.i; this.render(); break;
      case 'craft': Craft.craft(CONFIG.recipes[+ds.i], ds.table === '1'); this.render(); break;
      case 'tut': this.tutPage += +ds.d; this.render(); break;
      case 'restart': Game.restartLevel(); break;
      case 'revive': Game.revive(); break;
    }
  },

  buy(id) {
    const v = CONFIG.shop[id], p = G.player;
    if (p.coins < v.price) { Sound.sfx('error'); return; }
    if (id === 'boots') { G.progress.flags.doubleJump = true; this.toast('Bouncy Boots! Press Space twice to double jump.', 'good', 'boots'); }
    else {
      if (Inv.add(id, 1) > 0) { this.toast('Backpack full!', 'warn'); return; }
      if (id === 'fork') {
        G.progress.flags.boughtFork = true;
        const idx = Inv.slots.findIndex((s) => s && s.id === 'fork');
        if (idx >= 0 && idx < 8) Inv.selected = idx;
        this.tip('fork', 'You got a fork! It is selected in your hotbar. Click to attack, or stand on a sparkly spot and press E to dig.');
      }
      this.toast('Bought ' + ITEMS[id].name + '!', 'good', id);
    }
    p.coins -= v.price;
    Sound.sfx('buy');
    Save.save(false);
    this.render();
  },

  vend(id) {
    const m = this.menuOpts.machine, price = CONFIG.vending.prices[id], p = G.player;
    if (p.coins < price || m.stock[id] <= 0) { Sound.sfx('error'); return; }
    if (Inv.add(id, 1) > 0) { this.toast('Backpack full!', 'warn'); return; }
    p.coins -= price; m.stock[id]--;
    if (!m.restockT) m.restockT = CONFIG.vending.restockSeconds;
    Sound.sfx('coin');
    this.toast('Got ' + ITEMS[id].name, 'good', id);
    this.render();
  },
};
