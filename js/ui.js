'use strict';
// =============================================================
// GIRPY — ui.js : HUD (canvas) and menus (DOM overlays)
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
    ctx.save();
    ctx.textBaseline = 'middle';
    // top-left: hearts, food, level
    this.panel(ctx, 10, 10, 200, 80);
    for (let i = 0; i < CONFIG.player.maxHearts; i++) Art.heart(ctx, 34 + i * 34, 16, 26, U.clamp(p.hearts - i, 0, 1));
    ctx.fillStyle = '#fff'; ctx.font = '800 13px "Baloo 2", system-ui'; ctx.textAlign = 'left';
    ctx.fillText(p.hearts + ' / 3', 128, 30);
    // food bar
    Art.drawIcon(ctx, 'burger', 26, 59, 22);
    const fw = 110, fr = p.hunger / CONFIG.player.hungerMax;
    ctx.fillStyle = 'rgba(0,0,0,0.5)'; Art.rr(ctx, 42, 52, fw, 12, 6); ctx.fill();
    ctx.fillStyle = fr < 0.25 ? '#ff5a3d' : '#ffb03b'; Art.rr(ctx, 42, 52, Math.max(6, fw * fr), 12, 6); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = '700 11px "Baloo 2", system-ui';
    ctx.fillText(fr <= 0 ? 'STARVING!' : fr < 0.25 ? 'Hungry!' : 'Food', 158, 58);
    // level + xp
    const need = CONFIG.xpForLevel(p.level);
    ctx.font = '800 12px "Baloo 2", system-ui'; ctx.fillText('Lv ' + p.level, 20, 80);
    ctx.fillStyle = 'rgba(0,0,0,0.5)'; Art.rr(ctx, 56, 76, 140, 7, 4); ctx.fill();
    ctx.fillStyle = '#7af3ff'; Art.rr(ctx, 56, 76, Math.max(4, 140 * (p.xp / need)), 7, 4); ctx.fill();

    // top-centre: floor + objective
    const obj = this.objective();
    ctx.font = '700 13px "Baloo 2", system-ui';
    const ow = Math.min(500, Math.max(300, ctx.measureText(obj).width + 30));
    this.panel(ctx, VW / 2 - ow / 2, 10, ow, 50);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd23f'; ctx.font = '900 14px "Baloo 2", system-ui';
    ctx.fillText(`Floor ${G.floor} · ${CONFIG.floors[G.floor].name} — ${G.room.name}${G.room.safe ? ' (safe)' : ''}`, VW / 2, 25);
    ctx.fillStyle = '#fff'; ctx.font = '700 13px "Baloo 2", system-ui';
    this.fitText(ctx, '▸ ' + obj, VW / 2, 45, ow - 20);

    // top-right: coins
    this.panel(ctx, VW - 130, 10, 120, 40);
    Art.drawIcon(ctx, 'coin', VW - 108, 30, 26);
    ctx.textAlign = 'left'; ctx.fillStyle = '#ffd23f'; ctx.font = '900 20px "Baloo 2", system-ui';
    ctx.fillText(p.coins, VW - 88, 31);
    ctx.fillStyle = '#ccc'; ctx.font = '700 10px "Baloo 2", system-ui'; ctx.fillText('coins', VW - 50, 33);

    // toasts (resource notifications)
    let ty = 60;
    for (const t of this.toasts) {
      ctx.globalAlpha = Math.min(1, t.t * 2);
      ctx.font = '700 13px "Baloo 2", system-ui';
      const w = Math.min(340, ctx.measureText(t.text).width + (t.icon ? 40 : 20));
      const col = { good: '#2e9150', warn: '#b8323a', coin: '#9a7414', level: '#5b3fd1', info: '#2a2240' }[t.kind] || '#2a2240';
      ctx.fillStyle = col; Art.rr(ctx, VW - 10 - w, ty, w, 26, 8); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.4)'; ctx.lineWidth = 1.5; ctx.stroke();
      if (t.icon) Art.drawIcon(ctx, t.icon, VW - w + 4, ty + 13, 20);
      ctx.fillStyle = '#fff'; ctx.textAlign = 'left';
      this.fitText(ctx, t.text, VW - 10 - w + (t.icon ? 30 : 10), ty + 14, w - (t.icon ? 36 : 16), 'left');
      ctx.globalAlpha = 1;
      ty += 31;
    }

    // tip banner
    if (this.tipMsg) {
      ctx.globalAlpha = Math.min(1, this.tipMsg.t * 2);
      ctx.font = '700 14px "Baloo 2", system-ui';
      const lines = this.wrap(ctx, '💡 ' + this.tipMsg.text, 520);
      const h = 14 + lines.length * 19;
      const tyy = VH - 104 - h - (Boss.b && G.room.type === 'arena' ? 50 : 0);
      ctx.fillStyle = 'rgba(255,240,170,0.96)'; Art.rr(ctx, VW / 2 - 280, tyy, 560, h, 10); ctx.fill();
      ctx.strokeStyle = OL; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = '#2a1d0a'; ctx.textAlign = 'center';
      lines.forEach((l, i) => ctx.fillText(l, VW / 2, tyy + 17 + i * 19));
      ctx.globalAlpha = 1;
    }

    // boss bar
    const b = Boss.b;
    if (b && G.room.type === 'arena' && b.state !== 'sleep') {
      const bw = 460, bx = VW / 2 - bw / 2, by = VH - 112;
      this.panel(ctx, bx - 10, by - 22, bw + 20, 44);
      ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.font = '900 13px "Baloo 2", system-ui';
      ctx.fillText('GIANT BABY DRAGON' + (b.state === 'recover' ? '  — DIZZY! Hit it now!' : ''), VW / 2, by - 9);
      ctx.fillStyle = 'rgba(0,0,0,0.6)'; Art.rr(ctx, bx, by, bw, 14, 7); ctx.fill();
      ctx.fillStyle = '#ff3b5c'; Art.rr(ctx, bx, by, Math.max(0, bw * (b.hp / b.maxHp)), 14, 7); ctx.fill();
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5; Art.rr(ctx, bx, by, bw, 14, 7); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.7)';
      ctx.fillRect(bx + bw * 0.66, by, 2, 14); ctx.fillRect(bx + bw * 0.33, by, 2, 14);
    }

    this.drawHotbar(ctx);

    // eating progress
    if (p.eatT > 0) {
      const r = p.eatT / CONFIG.player.eatHoldSeconds;
      const sx = p.x - G.cam.x, sy = p.y - G.cam.y - 80;
      ctx.strokeStyle = 'rgba(0,0,0,0.5)'; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(sx, sy, 14, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = '#7bd389'; ctx.beginPath(); ctx.arc(sx, sy, 14, -Math.PI / 2, -Math.PI / 2 + r * Math.PI * 2); ctx.stroke();
      ctx.fillStyle = '#fff'; ctx.font = '800 11px "Baloo 2", system-ui'; ctx.textAlign = 'center'; ctx.fillText('eating…', sx, sy + 24);
    }
    // dig progress
    if (p.dig) {
      const r = p.dig.t / p.dig.dur;
      const sx = p.x - G.cam.x, sy = p.y - G.cam.y - 80;
      ctx.fillStyle = 'rgba(0,0,0,0.6)'; Art.rr(ctx, sx - 30, sy, 60, 10, 5); ctx.fill();
      ctx.fillStyle = '#ffd23f'; Art.rr(ctx, sx - 30, sy, 60 * r, 10, 5); ctx.fill();
    }
    ctx.restore();
  },

  hotbarRect() {
    const s = 54, gap = 6, n = 8;
    const w = n * s + (n - 1) * gap;
    return { x: CONFIG.view.w / 2 - w / 2, y: CONFIG.view.h - s - 12, s, gap, w };
  },
  hotbarSlotAt(mx, my) {
    const h = this.hotbarRect();
    if (my < h.y || my > h.y + h.s) return -1;
    for (let i = 0; i < 8; i++) { const x = h.x + i * (h.s + h.gap); if (mx >= x && mx <= x + h.s) return i; }
    return -1;
  },

  drawHotbar(ctx) {
    const h = this.hotbarRect();
    ctx.fillStyle = 'rgba(20,14,30,0.7)'; Art.rr(ctx, h.x - 8, h.y - 8, h.w + 16, h.s + 16, 12); ctx.fill();
    for (let i = 0; i < 8; i++) {
      const x = h.x + i * (h.s + h.gap), sel = i === Inv.selected;
      ctx.fillStyle = sel ? 'rgba(255,255,255,0.28)' : 'rgba(255,255,255,0.08)';
      Art.rr(ctx, x, h.y, h.s, h.s, 8); ctx.fill();
      ctx.lineWidth = sel ? 4 : 2; ctx.strokeStyle = sel ? '#ffe14d' : 'rgba(255,255,255,0.35)'; ctx.stroke();
      const s = Inv.slots[i];
      if (s) {
        Art.drawIcon(ctx, s.id, x + h.s / 2, h.y + h.s / 2, 40);
        if (s.n > 1) { ctx.fillStyle = '#fff'; ctx.font = '900 13px "Baloo 2", system-ui'; ctx.textAlign = 'right'; ctx.strokeStyle = OL; ctx.lineWidth = 3; ctx.strokeText(s.n, x + h.s - 4, h.y + h.s - 9); ctx.fillText(s.n, x + h.s - 4, h.y + h.s - 9); }
      } else if (i === Inv.selected) {
        Art.drawIcon(ctx, 'fist', x + h.s / 2, h.y + h.s / 2, 28);
      }
      ctx.fillStyle = sel ? '#ffe14d' : 'rgba(255,255,255,0.7)'; ctx.font = '800 11px "Baloo 2", system-ui'; ctx.textAlign = 'left';
      ctx.fillText(i + 1, x + 5, h.y + 9);
    }
    // selected item name
    const s = Inv.selectedItem();
    const label = s ? ITEMS[s.id].name + (ITEMS[s.id].type === 'food' ? ' — hold click / F to eat' : ITEMS[s.id].type === 'placeable' ? ' — click to place' : '') : 'Fists';
    ctx.font = '800 13px "Baloo 2", system-ui'; ctx.textAlign = 'center';
    ctx.strokeStyle = OL; ctx.lineWidth = 4; ctx.strokeText(label, CONFIG.view.w / 2, h.y - 18);
    ctx.fillStyle = '#fff'; ctx.fillText(label, CONFIG.view.w / 2, h.y - 18);
  },

  // world-space interaction prompt + glow
  drawPrompt(ctx, time) {
    const c = Interact.current;
    if (!c || G.state !== 'play') return;
    // subtle glowing outline
    const pulse = 0.55 + 0.35 * Math.sin(time * 5);
    ctx.save();
    ctx.strokeStyle = `rgba(255,236,140,${pulse})`;
    ctx.shadowColor = 'rgba(255,230,120,0.9)'; ctx.shadowBlur = 12; ctx.lineWidth = 3;
    if (c.rect) {
      const r = c.rect, H = { locker: 82, vending: 94, bookshelf: 86, hideout: 48, crafting_table: 32, nook: 74, shopbag: 30 }[r.type] || 6;
      Art.rr(ctx, r.x - 4, r.y - H - (r.lift || 0) - 4, r.w + 8, r.h + H + 8, 8); ctx.stroke();
    } else if (c.door) {
      const d = c.door;
      if (d.side === 'top') { Art.rr(ctx, d.x - 36, 2 * T - 80, 72, 82, 6); ctx.stroke(); }
      else { Art.rr(ctx, d.x - 36, G.room.H - T / 2 - 14, 72, 30, 6); ctx.stroke(); }
    } else if (c.dig) {
      Art.ell(ctx, c.dig.x, c.dig.y, 20, 10); ctx.stroke();
    } else { Art.ell(ctx, c.x, c.y + 20, 16, 8); ctx.stroke(); }
    ctx.restore();
    // prompt pill
    const key = Input.touch.active ? 'E' : 'E';
    const text = c.label;
    ctx.save();
    ctx.font = '800 13px "Baloo 2", system-ui';
    const tw = ctx.measureText(text).width;
    const w = tw + 46, x = U.clamp(c.x - w / 2, G.cam.x + 8, G.cam.x + CONFIG.view.w - w - 8), y = Math.max(G.cam.y + 100, c.y - 34);
    ctx.fillStyle = 'rgba(20,14,30,0.9)'; Art.rr(ctx, x, y, w, 26, 13); ctx.fill();
    ctx.strokeStyle = '#ffe14d'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#ffe14d'; Art.rr(ctx, x + 4, y + 3, 22, 20, 5); ctx.fill();
    ctx.fillStyle = OL; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(key, x + 15, y + 13.5);
    ctx.fillStyle = '#fff'; ctx.textAlign = 'left'; ctx.fillText(text, x + 33, y + 13.5);
    ctx.restore();
  },

  panel(ctx, x, y, w, h) {
    ctx.fillStyle = 'rgba(20,14,30,0.72)'; Art.rr(ctx, x, y, w, h, 10); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.18)'; ctx.lineWidth = 1.5; ctx.stroke();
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
      <h1 class="logo">GIRPY</h1>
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
      ['Left click', 'Interact (like E) when something is in reach, otherwise attack / use item'], ['Hold click or F', 'Eat selected food'], ['1 – 8 / Mouse wheel', 'Select hotbar slot'],
      ['I or B', 'Backpack & crafting recipes'], ['M', 'School map'], ['Esc', 'Pause menu'],
    ];
    return `<h2>Controls</h2>
      <table class="keys">${rows.map(([k, a]) => `<tr><td><kbd>${k}</kbd></td><td>${a}</td></tr>`).join('')}</table>
      <p class="note">On a touchscreen: joystick to move (push all the way to sprint), and buttons for attack, E, jump, R, bag and pause.</p>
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
      ['Backpack', 'Press <kbd>B</kbd> or <kbd>I</kbd> to open your black backpack. Slots 1–8 are your hotbar; pick one with the number keys. To eat, select food and <b>hold</b> click or <kbd>F</kbd>. Keep your food bar up!'],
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
    return `<h2 class="dead">Girpy fainted!</h2>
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
      <p class="sub">Girpy defeated the Giant Baby Dragon and conquered all five floors of the school!</p>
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
