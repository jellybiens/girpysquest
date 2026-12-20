'use strict';
// =============================================================
// GURPY — game.js : main loop, rendering, room & floor flow
// =============================================================

const G = {
  state: 'title', floor: 1, room: null, player: null,
  progress: { flags: {}, tips: {}, unlockedFloors: 1, snapshot: null },
  stats: { kills: 0, deaths: 0, time: 0 },
  cam: { x: 0, y: 0 }, time: 0, shake: 0, hurtFlash: 0, savedFlash: 0,
  settings: { shake: true }, trans: null, floorCard: null, deathT: 0, eatenT: 0, autosaveT: 0,
};

// ------------------------------------------------------------
// Effects: particles, floating text, slashes
// ------------------------------------------------------------
const FX = {
  parts: [], floats: [], slashes: [],
  reset() { this.parts = []; this.floats = []; this.slashes = []; },
  burst(x, y, n, colors, speed = 120) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, s = speed * (0.4 + Math.random() * 0.8);
      this.parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - speed * 0.4, life: 0.5 + Math.random() * 0.4, max: 0.9, c: U.pick(colors), r: 2 + Math.random() * 3 });
    }
  },
  puff(x, y) { for (let i = 0; i < 8; i++) this.parts.push({ x: x + U.rand(-14, 14), y: y + U.rand(-10, 10), vx: U.rand(-20, 20), vy: U.rand(-40, -10), life: 0.7, max: 0.7, c: 'rgba(240,240,250,0.8)', r: 8 + Math.random() * 6, soft: true }); },
  float(x, y, text, color, icon) { this.floats.push({ x, y, text, color, icon, t: 1.2 }); },
  slash(x, y, a, r) { this.slashes.push({ x, y, a, r, t: 0.25 }); },
  update(dt) {
    for (const p of this.parts) { p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; if (!p.soft) p.vy += 300 * dt; p.vx *= 0.97; }
    this.parts = this.parts.filter((p) => p.life > 0);
    for (const f of this.floats) { f.t -= dt; f.y -= 30 * dt; }
    this.floats = this.floats.filter((f) => f.t > 0);
    for (const s of this.slashes) s.t -= dt;
    this.slashes = this.slashes.filter((s) => s.t > 0);
  },
  draw(ctx) {
    for (const p of this.parts) {
      ctx.globalAlpha = Math.max(0, p.life / p.max);
      ctx.fillStyle = p.c;
      Art.ell(ctx, p.x, p.y, p.soft ? p.r * (1.5 - p.life) : p.r, p.soft ? p.r * (1.5 - p.life) : p.r); ctx.fill();
    }
    ctx.globalAlpha = 1;
    for (const s of this.slashes) {
      ctx.strokeStyle = `rgba(255,255,255,${s.t * 4})`; ctx.lineWidth = 10;
      ctx.beginPath(); ctx.arc(s.x, s.y, s.r * 0.8, s.a - 1.1, s.a + 1.1); ctx.stroke();
    }
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (const f of this.floats) {
      ctx.globalAlpha = Math.min(1, f.t * 2);
      ctx.font = `bold 16px ${FONT}`;
      ctx.strokeStyle = OL; ctx.lineWidth = 4; ctx.strokeText(f.text, f.x, f.y);
      ctx.fillStyle = f.color; ctx.fillText(f.text, f.x, f.y);
      if (f.icon) Art.drawIcon(ctx, f.icon, f.x + ctx.measureText(f.text).width / 2 + 12, f.y, 18);
    }
    ctx.globalAlpha = 1;
  },
};

// ------------------------------------------------------------
// Game flow
// ------------------------------------------------------------
const Game = {
  canvas: null, ctx: null, S: 1, light: null, last: 0,

  init() {
    this.canvas = document.getElementById('game');
    this.S = Math.min(2, Math.max(1, window.devicePixelRatio || 1));
    this.canvas.width = CONFIG.view.w * this.S;
    this.canvas.height = CONFIG.view.h * this.S;
    this.ctx = this.canvas.getContext('2d');
    this.light = document.createElement('canvas');
    this.light.width = this.canvas.width; this.light.height = this.canvas.height;
    Input.init(this.canvas);
    UI.init();
    Save.loadSettings();
    // keep progress across page reloads of a new version
    const hot = window.claude && window.claude.hot;
    if (hot) {
      try { hot.snapshot(() => ({ save: G.player && G.state !== 'title' ? Save.serialize() : Save.load() })); } catch (e) { /* ignore */ }
    }
    const boot = (data) => {
      if (data && data.save && !Save.load()) { Save.mem = data.save; try { localStorage.setItem(SAVE_KEY, JSON.stringify(data.save)); } catch (e) { /* ignore */ } }
      this.toTitle();
      requestAnimationFrame((t) => this.loop(t));
    };
    if (hot && hot.ready) hot.ready(boot); else boot(hot && hot.data);
    // redraw cached art once the handwritten font has loaded
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => {
      Art.iconCache = {}; Art.urlCache = {};
      if (World.data) for (const r of Object.values(World.data.rooms)) r.bg = null;
      if (UI.menu) UI.render();
    });
    addEventListener('visibilitychange', () => { if (document.hidden && G.state === 'play') { Save.save(false); UI.open('pause'); } });
  },

  toTitle() {
    G.state = 'title';
    G.room = null; G.trans = null;
    UI.close(); G.state = 'title';
    UI.open('title');
    Sound.playMusic('title');
  },

  newGame() {
    Save.clear();
    G.progress = { flags: {}, tips: {}, unlockedFloors: 1, snapshot: null };
    G.stats = { kills: 0, deaths: 0, time: 0 };
    G.player = Player.create();
    Inv.reset();
    UI.toasts = []; UI.tipMsg = null;
    this.enterFloor(1, true);
    UI.close();
    G.state = 'play';
    UI.tip('welcome', 'Welcome, Gurpy! This classroom is safe. Walk to the shop bag on the desk and press E to buy a fork.');
    Save.save(false);
  },

  continueGame() {
    const d = Save.load();
    if (!d) { this.newGame(); return; }
    G.progress = Object.assign({ flags: {}, tips: {}, unlockedFloors: 1 }, d.progress);
    G.stats = Object.assign({ kills: 0, deaths: 0, time: 0 }, d.stats);
    G.player = Object.assign(Player.create(), d.player);
    Inv.load(d.inv);
    this.enterFloor(d.floor || 1, false);
    if (d.movables && d.movables.length) World.applyMovables(d.movables);
    if (d.digs) for (const [rid, cds] of Object.entries(d.digs)) { const r = World.data.rooms[rid]; if (r) cds.forEach((c, i) => { if (r.dig[i]) r.dig[i].cd = c; }); }
    const room = World.data.rooms[d.room] || World.data.rooms.start;
    G.room = room;
    G.player.x = d.pos.x; G.player.y = d.pos.y;
    World.unstick(room, G.player, PHW, PHH);
    if (d.boss) { Boss.savedHp = d.boss.hp; }
    if (room.type === 'arena') { Boss.ensure(room); if (Boss.savedHp) Boss.b.hp = Boss.savedHp; }
    if (G.player.hearts <= 0) G.player.hearts = 1;
    UI.close();
    G.state = 'play';
    UI.toast('Welcome back, Gurpy!', 'good');
  },

  enterFloor(floor, fresh) {
    G.floor = floor;
    World.build(floor);
    Enemies.reset();
    Boss.reset(); Boss.savedHp = null;
    FX.reset();
    G.room = World.data.rooms.start;
    const p = G.player;
    p.x = G.room.W / 2; p.y = floor === 1 ? G.room.H - 110 : G.room.H / 2 + 60;
    p.z = 0; p.vz = 0; p.hidden = null; p.dig = null;
    World.unstick(G.room, p, PHW, PHH);
    if (fresh) {
      G.progress.snapshot = {
        player: { coins: p.coins, xp: p.xp, level: p.level },
        inv: Inv.serialize(),
        flags: JSON.parse(JSON.stringify(G.progress.flags)),
      };
    }
    G.floorCard = { title: 'Floor ' + floor, sub: CONFIG.floors[floor].name, t: 3.2 };
    Sound.playMusic(CONFIG.floors[floor].music);
    if (floor === 4) setTimeout(() => UI.tip('nook', 'Floor 4 has a hiding spot under the stairs in the corridor. Press E there to hide!'), 3500);
    if (floor === 5) setTimeout(() => UI.tip('f5', 'The Giant Baby Dragon waits in the Boss Arena behind the Safe Room. Stock up on food first!'), 3500);
  },

  changeRoom(door) {
    if (G.trans) return;
    Sound.sfx('door');
    G.trans = { t: 0, dur: 0.22, mid: () => this.doChangeRoom(door), done: false };
  },

  doChangeRoom(door) {
    const old = G.room;
    const nr = World.data.rooms[door.to];
    const td = World.findDoor(door.toDoor);
    const a = World.arrival(nr, td);
    Enemies.onPlayerLeave(old, door, nr, a);
    G.room = nr;
    const p = G.player;
    p.x = a.x; p.y = a.y; p.z = 0; p.vz = 0;
    World.unstick(nr, p, PHW, PHH);
    Enemies.flowTile = -1;
    // grace: creatures standing right at the doorway get shooed away
    for (const e of Enemies.list) {
      if (e.room !== nr.id || e.dead || e.follow) continue;
      if (Math.hypot(e.x - a.x, e.y - a.y) < 150) { const s = World.randomFreeSpot(nr); if (s && Math.hypot(s.x - a.x, s.y - a.y) > 200) { e.x = s.x; e.y = s.y; e.state = 'wander'; } }
    }
    if (nr.type === 'arena') {
      Boss.ensure(nr);
      if (Boss.b && Boss.savedHp) { Boss.b.hp = Boss.savedHp; Boss.savedHp = null; }
      if (Boss.b && Boss.b.state !== 'sleep') Sound.playMusic('boss');
    } else if (old.type === 'arena') {
      Sound.playMusic(CONFIG.floors[G.floor].music);
    }
    if (nr.type === 'corridor') UI.tip('corridor', 'This is the corridor. Lockers are hiding spots: press E next to one. Rooms with green signs are safe.');
    if (nr.type === 'cafeteria') UI.tip('cafe', 'The cafeteria has vending machines. Press E to buy food with coins.');
    if (nr.safe && nr.type === 'saferoom') UI.tip('safe', 'Safe Room! Enemies can\'t come in. The locked staircase to the next floor is here.');
    Save.save(false);
  },

  climb() {
    G.trans = {
      t: 0, dur: 0.6, done: false, mid: () => {
        // pack up crafting tables and hideouts left on this floor
        for (const r of Object.values(World.data.rooms)) {
          r.objects = r.objects.filter((o) => {
            if (o.type === 'crafting_table') { Inv.add('crafting_table', 1); G.progress.flags.tablePlaced = false; return false; }
            if (o.type === 'hideout') { Inv.add('hideout_kit', 1); return false; }
            return true;
          });
        }
        const nf = G.floor + 1;
        G.progress.unlockedFloors = Math.max(G.progress.unlockedFloors, nf);
        const p = G.player;
        p.carrying = null;
        this.enterFloor(nf, true);
        UI.toast('Welcome to Floor ' + nf + '!', 'level');
        if (Inv.has('crafting_table')) UI.toast('Your Crafting Table came with you.', 'info', 'crafting_table');
        Save.save(false);
      },
    };
  },

  die() {
    if (G.state !== 'play') return;
    G.state = 'dead';
    G.deathT = CONFIG.reviveChoiceSeconds;
    G.stats.deaths++;
    G.player.hidden = null;
    Sound.sfx('death');
    UI.open('death');
  },

  restartLevel() {
    const snap = G.progress.snapshot;
    const p = Player.create();
    if (snap) {
      Object.assign(p, snap.player);
      Inv.load(snap.inv);
      G.progress.flags = Object.assign(JSON.parse(JSON.stringify(snap.flags)), { bossDefeated: G.progress.flags.bossDefeated });
    }
    G.player = p;
    UI.close();
    this.enterFloor(G.floor, false);
    G.state = 'play';
    UI.toast('Floor ' + G.floor + ' restarted. You can do it!', 'info');
    Save.save(false);
  },

  revive() {
    const p = G.player;
    if (p.coins < CONFIG.revivalCost) return;
    p.coins -= CONFIG.revivalCost;
    p.hearts = CONFIG.player.maxHearts;
    p.hunger = Math.max(p.hunger, 50);
    p.invuln = 3;
    for (const e of Enemies.list) {
      if (e.room !== G.room.id) continue;
      const a = Math.atan2(e.y - p.y, e.x - p.x);
      e.kbx = Math.cos(a) * 600; e.kby = Math.sin(a) * 600;
      Enemies.toSearch(e);
    }
    UI.close();
    G.state = 'play';
    Sound.sfx('levelup');
    FX.burst(p.x, p.y - 30, 24, ['#ffe14d', '#fff', '#ff6b8b'], 200);
    UI.toast('Revived! (-' + CONFIG.revivalCost + ' coins)', 'good');
    Save.save(false);
  },

  eaten() {
    UI.close();
    G.floorCard = null;
    G.state = 'eaten';
    G.eatenT = 0;
    Sound.stopMusic();
  },

  victory() {
    G.progress.flags.bossDefeated = true;
    Save.save(false);
    G.state = 'victory';
    UI.open('victory');
    Sound.playMusic('title');
  },

  // ----------------------------------------------------------
  // Loop
  // ----------------------------------------------------------
  loop(t) {
    const dt = Math.min(0.05, (t - (this.last || t)) / 1000);
    this.last = t;
    try { this.update(dt); this.render(); }
    catch (e) { console.error(e); }
    requestAnimationFrame((tt) => this.loop(tt));
  },

  update(dt) {
    G.time += dt;
    G.shake = Math.max(0, G.shake - dt * 30);
    G.hurtFlash = Math.max(0, G.hurtFlash - dt);
    G.savedFlash = Math.max(0, G.savedFlash - dt);
    if (G.floorCard) { G.floorCard.t -= dt; if (G.floorCard.t <= 0) G.floorCard = null; }
    UI.update(dt);

    if (G.trans) {
      const tr = G.trans;
      tr.t += dt;
      if (!tr.done && tr.t >= tr.dur) { tr.done = true; tr.mid(); }
      if (tr.t >= tr.dur * 2) G.trans = null;
      this.updateCamera(1);
      Input.endFrame();
      return;
    }

    if (G.state === 'play') this.updatePlay(dt);
    else if (G.state === 'menu') {
      if (Input.hit('Escape')) UI.back();
      else if (Input.hit('KeyB', 'KeyI') && UI.menu === 'backpack') UI.close();
      else if (Input.hit('KeyM') && UI.menu === 'map') UI.close();
      else if (Input.hit('KeyE') && ['shop', 'vending', 'craft'].includes(UI.menu)) UI.close();
    } else if (G.state === 'eaten') {
      G.eatenT += dt;
      if (G.eatenT > 0.85 && G.eatenT - dt <= 0.85) { Sound.sfx('chomp'); G.shake = 14; }
      if (G.eatenT > 1.15 && G.eatenT - dt <= 1.15) Sound.sfx('chomp');
      if (G.eatenT > 3.6) this.restartLevel();
    } else if (G.state === 'title') {
      if (Input.hit('Enter')) { if (Save.hasSave()) this.continueGame(); else this.newGame(); }
    }
    if (G.state === 'play' || G.state === 'dead' || G.state === 'menu') FX.update(dt);
    if (G.room) this.updateCamera(dt);
    Input.endFrame();
  },

  updatePlay(dt) {
    const p = G.player;
    G.stats.time += dt;
    // menus
    if (Input.hit('Escape')) { UI.open('pause'); return; }
    if (Input.hit('KeyB', 'KeyI')) { UI.open('backpack'); return; }
    if (Input.hit('KeyM')) { UI.open('map'); return; }
    for (let i = 1; i <= 8; i++) if (Input.hit('Digit' + i, 'Numpad' + i)) { Inv.selected = i - 1; Sound.sfx('select'); }
    // hotbar clicks
    const slot = UI.hotbarSlotAt(Input.mouse.x, Input.mouse.y);
    UI.pointerOverHud = slot >= 0;
    if (Input.mouse.clicked && slot >= 0) { Inv.selected = slot; Sound.sfx('select'); Input.mouse.clicked = false; Input.mouse.down = false; }

    Player.update(dt);
    if (Input.touch.active) {
      const eb = this.eatBtn || (this.eatBtn = document.querySelector('.b-eat'));
      if (eb) eb.classList.toggle('nofood', !Inv.slots.some((s) => s && ITEMS[s.id].type === 'food'));
    }
    if (G.state !== 'play') return;
    Interact.update();
    if (G.trans || G.state !== 'play') return;
    Enemies.update(dt);
    Boss.update(dt);

    // auto-collect pickups
    for (const pk of G.room.pickups) {
      if (pk.taken || p.hidden) continue;
      if (Math.hypot(pk.x - p.x, pk.y - p.y) < 26 && p.z < 40) {
        if (Inv.add(pk.id, pk.n) > 0) { UI.toast('Backpack full!', 'warn'); continue; }
        pk.taken = true; pk.t = pk.respawn;
        Sound.sfx('pickup');
        UI.toast('+' + pk.n + ' ' + ITEMS[pk.id].name, 'good', pk.id);
        FX.burst(pk.x, pk.y - 14, 8, ['#fff6b0', '#fff'], 90);
        Player.gainXP(CONFIG.xp.pickup);
        if (ITEMS[pk.id].type === 'food') UI.tip('food', 'Food! Select it in the hotbar and HOLD click (or F) to eat. Eating fills your food bar and heals hearts.');
      }
    }
    // world timers on every room of this floor
    for (const r of Object.values(World.data.rooms)) {
      for (const s of r.dig) if (s.cd > 0) s.cd -= dt;
      for (const pk of r.pickups) if (pk.taken) {
        pk.t -= dt;
        if (pk.t <= 0) { pk.taken = false; if (ITEMS[pk.orig].type === 'food') pk.id = World.randFood(Math.random); }
      }
      for (const f of r.forks) if (f.taken) { f.t -= dt; if (f.t <= 0) f.taken = false; }
      for (const o of r.objects) if (o.act === 'vend' && o.restockT) {
        o.restockT -= dt;
        if (o.restockT <= 0) { o.restockT = 0; o.stock = null; }
      }
    }
    FX.update(0);
    G.autosaveT += dt;
    if (G.autosaveT > CONFIG.autosaveSeconds) { G.autosaveT = 0; Save.save(false); }
  },

  updateCamera(dt) {
    const r = G.room, p = G.player, VW = CONFIG.view.w, VH = CONFIG.view.h;
    if (!r || !p) return;
    const tx = r.W <= VW ? (r.W - VW) / 2 : U.clamp(p.x - VW / 2, 0, r.W - VW);
    // keep the room clear of the top HUD (≈95px) and the hotbar (≈85px)
    const minY = -95, maxY = r.H - VH + 85;
    const ty = maxY <= minY ? (r.H - VH) / 2 + 5 : U.clamp(p.y - VH / 2, minY, maxY);
    const snap = G.trans || Math.abs(tx - G.cam.x) > 400 || Math.abs(ty - G.cam.y) > 400;
    G.cam.x = snap ? tx : U.lerp(G.cam.x, tx, Math.min(1, dt * 8));
    G.cam.y = snap ? ty : U.lerp(G.cam.y, ty, Math.min(1, dt * 8));
  },

  // ----------------------------------------------------------
  // Rendering
  // ----------------------------------------------------------
  render() {
    const ctx = this.ctx, S = this.S, VW = CONFIG.view.w, VH = CONFIG.view.h;
    ctx.setTransform(S, 0, 0, S, 0, 0);
    ctx.fillStyle = '#e9e2d0'; ctx.fillRect(0, 0, VW, VH);
    if (G.state === 'title' || !G.room) { this.renderTitle(ctx); return; }

    const room = G.room, pal = CONFIG.floors[G.floor].pal, t = G.time;
    const sh = G.settings.shake ? G.shake : 0;
    const ox = Math.round(-G.cam.x + (Math.random() - 0.5) * sh), oy = Math.round(-G.cam.y + (Math.random() - 0.5) * sh);
    ctx.save();
    ctx.translate(ox, oy);
    if (!room.bg) room.bg = Art.roomBg(room, G.floor, S);
    ctx.drawImage(room.bg, 0, 0, room.W, room.H);
    for (const d of room.doors) if (d.side === 'top') Art.door(ctx, d, room, pal, d.lock && !(G.progress.unlockedFloors > G.floor), t);
    for (const s of room.dig) Art.digSpot(ctx, s, t);
    // flat things under characters
    for (const o of room.objects) if (o.type === 'mat' || o.type === 'sleepingbag') Art.object(ctx, o, pal, t);
    for (const f of room.forks) if (!f.taken) Art.object(ctx, { type: 'loosefork', x: f.x - 10, y: f.y - 5, w: 20, h: 10, rot: f.rot }, pal, t);
    if (Boss.b && room.type === 'arena') Boss.drawWarning(ctx);

    // depth-sorted drawables
    const list = [];
    for (const o of room.objects) if (o.type !== 'mat' && o.type !== 'sleepingbag') list.push({ k: o.y + o.h + (o.lift ? o.lift + 2 : 0), f: () => Art.object(ctx, o, pal, t) });
    for (const pk of room.pickups) if (!pk.taken) list.push({ k: pk.y, f: () => Art.pickup(ctx, pk, t) });
    for (const e of Enemies.list) if (e.room === room.id && !e.dead && !e.follow) list.push({ k: e.y, f: () => Art.enemy(ctx, e, t) });
    const p = G.player;
    if (!p.hidden && G.state !== 'eaten') list.push({ k: p.y, f: () => Art.girpy(ctx, p, t) });
    if (Boss.b && room.type === 'arena' && !Boss.b.dead) list.push({ k: Boss.b.y, f: () => Art.dragon(ctx, Boss.b, t) });
    list.sort((a, b) => a.k - b.k);
    for (const d of list) d.f();

    FX.draw(ctx);
    // bottom wall + bottom doors (foreground)
    ctx.fillStyle = pal.wain; ctx.fillRect(0, room.H - T / 2, room.W, T / 2);
    ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.fillRect(0, room.H - T / 2, room.W, 3);
    for (const d of room.doors) if (d.side === 'bottom') Art.door(ctx, d, room, pal, false, t);
    // hungry thought bubble over Gurpy
    if (p.hunger < 25 && !p.hidden && G.state === 'play') {
      const bx = p.x + 26, by = p.y - p.z - 96 + Math.sin(G.time * 3) * 2;
      ctx.fillStyle = '#fff'; ctx.strokeStyle = OL; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(p.x + 12, p.y - p.z - 76, 3, 0, 7); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.arc(p.x + 18, p.y - p.z - 84, 4.5, 0, 7); ctx.fill(); ctx.stroke();
      Art.ell(ctx, bx, by, 17, 14); Art.fillStroke(ctx, p.hunger <= 0 ? '#ffd0c8' : '#ffffff', 2.5);
      Art.drawIcon(ctx, 'burger', bx, by, 22);
    }
    if (p.sleepT > 0) { ctx.fillStyle = '#bfe9ff'; ctx.font = `bold 18px ${FONT}`; ctx.fillText('Z z z', p.x + 10, p.y - 70 - (1.6 - p.sleepT) * 20); }
    UI.drawPrompt(ctx, t);
    ctx.restore();

    this.renderLighting(ctx, room, ox, oy);
    if (room.warm) { ctx.fillStyle = 'rgba(255,170,80,0.07)'; ctx.fillRect(0, 0, VW, VH); }
    if (G.hurtFlash > 0) {
      const g = ctx.createRadialGradient(VW / 2, VH / 2, VH * 0.3, VW / 2, VH / 2, VH * 0.8);
      g.addColorStop(0, 'rgba(255,0,40,0)'); g.addColorStop(1, `rgba(255,0,40,${G.hurtFlash})`);
      ctx.fillStyle = g; ctx.fillRect(0, 0, VW, VH);
    }
    if (G.player.hunger <= 0 && Math.sin(t * 3) > 0) { ctx.strokeStyle = 'rgba(255,90,60,0.35)'; ctx.lineWidth = 8; ctx.strokeRect(4, 4, VW - 8, VH - 8); }

    if (G.state === 'eaten') this.renderEaten(ctx);
    else UI.drawHUD(ctx);

    if (G.floorCard) {
      const fc = G.floorCard, a = Math.min(1, fc.t, (3.2 - fc.t) * 3);
      ctx.save(); ctx.globalAlpha = a;
      Art.rr(ctx, VW / 2 - 220, VH / 2 - 62, 440, 112, 12); Art.fillStroke(ctx, '#fffdf6', 4);
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = OL; ctx.font = `bold 52px ${FONT}`; ctx.fillText(fc.title, VW / 2, VH / 2 - 18);
      ctx.fillStyle = '#c2337a'; ctx.font = `bold 26px ${FONT}`; ctx.fillText(fc.sub, VW / 2, VH / 2 + 26);
      ctx.restore();
    }
    if (G.savedFlash > 0 && G.state === 'play') {
      ctx.globalAlpha = Math.min(1, G.savedFlash);
      Art.rr(ctx, VW - 92, VH - 36, 82, 24, 8); Art.fillStroke(ctx, '#9be08a', 2.5);
      ctx.fillStyle = OL; ctx.font = `bold 12px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('✓ Saved', VW - 51, VH - 23);
      ctx.globalAlpha = 1;
    }
    if (G.trans) {
      const tr = G.trans, k = tr.t < tr.dur ? tr.t / tr.dur : 2 - tr.t / tr.dur;
      ctx.fillStyle = `rgba(10,5,18,${U.clamp(k, 0, 1)})`; ctx.fillRect(0, 0, VW, VH);
    }
  },

  renderLighting(ctx, room, ox, oy) {
    let dark = 1 - CONFIG.floors[G.floor].light + room.dark;
    if (room.safe) dark *= 0.35;
    if (room.type === 'arena') dark = Math.min(dark, 0.3);
    if (dark < 0.03) return;
    const S = this.S, VW = CONFIG.view.w, VH = CONFIG.view.h;
    const l = this.light.getContext('2d');
    l.setTransform(S, 0, 0, S, 0, 0);
    l.globalCompositeOperation = 'source-over';
    l.clearRect(0, 0, VW, VH);
    l.fillStyle = `rgba(6,2,16,${Math.min(0.88, dark)})`;
    l.fillRect(0, 0, VW, VH);
    l.globalCompositeOperation = 'destination-out';
    const p = G.player;
    const px = p.x + ox, py = p.y - 20 + oy;
    const g = l.createRadialGradient(px, py, 40, px, py, 250);
    g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    l.fillStyle = g; l.fillRect(0, 0, VW, VH);
    // doors glow a little so exits are always findable
    for (const d of room.doors) {
      const dx = d.x + ox, dy = (d.side === 'top' ? 2 * T - 30 : room.H - 20) + oy;
      const gg = l.createRadialGradient(dx, dy, 5, dx, dy, 70);
      gg.addColorStop(0, 'rgba(0,0,0,0.7)'); gg.addColorStop(1, 'rgba(0,0,0,0)');
      l.fillStyle = gg; l.fillRect(dx - 70, dy - 70, 140, 140);
    }
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(this.light, 0, 0);
    ctx.restore();
    ctx.setTransform(S, 0, 0, S, 0, 0);
    // glowing enemy eyes in the dark
    if (dark > 0.3) {
      ctx.fillStyle = '#ffe14d';
      for (const e of Enemies.list) {
        if (e.room !== room.id || e.dead || e.follow) continue;
        const ex = e.x + ox, ey = e.y + oy - (e.type === 'brown' ? 26 : 36);
        Art.ell(ctx, ex - 5, ey, 2.2, 2.2); ctx.fill(); Art.ell(ctx, ex + 5, ey, 2.2, 2.2); ctx.fill();
      }
    }
  },

  renderEaten(ctx) {
    const VW = CONFIG.view.w, VH = CONFIG.view.h, t = G.eatenT;
    const p = G.player;
    const sx = p.x - G.cam.x, sy = p.y - G.cam.y;
    ctx.fillStyle = `rgba(10,5,18,${Math.min(0.6, t)})`; ctx.fillRect(0, 0, VW, VH);
    // Gurpy (until swallowed)
    if (t < 0.85) Art.girpy(ctx, Object.assign({}, p, { x: sx, y: sy, z: 0, moving: false, invuln: 0, swingT: 0, weaponId: null, carrying: null }), G.time);
    // the baby dragon swoops in and gobbles Gurpy up
    const slide = U.ease(Math.min(1, t / 0.8));
    const dx = U.lerp(VW + 220, sx + 70, slide);
    const hop = t > 0.85 && t < 1.4 ? Math.abs(Math.sin((t - 0.85) * 12)) * 14 : 0;
    Art.dragon(ctx, { x: dx, y: sy + 40, z: hop, face: -1, state: t < 0.85 ? 'roar' : 'idle', wing: 0.6, wingSide: 1, scale: 1.25 }, G.time);
    if (t > 1.0) {
      // happy full tummy
      ctx.fillStyle = OL; ctx.font = `bold 26px ${FONT}`; ctx.textAlign = 'center';
      ctx.fillText('*burp*', dx - 10, sy - 140);
    }
    if (t > 0.85) {
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      const s = 1 + Math.max(0, 0.3 - (t - 0.85)) * 2;
      ctx.save(); ctx.translate(VW / 2, VH / 2 - 120); ctx.scale(s, s);
      ctx.font = `bold 64px ${FONT}`;
      ctx.strokeStyle = OL; ctx.lineWidth = 8; ctx.strokeText('CHOMP!', 0, 0);
      ctx.fillStyle = '#ffd23f'; ctx.fillText('CHOMP!', 0, 0);
      ctx.restore();
    }
    if (t > 1.6) {
      ctx.fillStyle = '#fff'; ctx.font = `bold 20px ${FONT}`; ctx.textAlign = 'center';
      ctx.fillText('The baby dragon got hungry and gobbled up Gurpy!', VW / 2, VH / 2 + 110);
      ctx.fillStyle = '#ccc'; ctx.font = `bold 16px ${FONT}`;
      ctx.fillText('(Don\'t worry, Gurpy is fine.) Restarting floor ' + G.floor + '…', VW / 2, VH / 2 + 140);
    }
  },

  renderTitle(ctx) {
    const VW = CONFIG.view.w, VH = CONFIG.view.h, t = G.time;
    // a sheet of drawing paper
    ctx.fillStyle = '#fbf8ef'; ctx.fillRect(0, 0, VW, VH);
    ctx.strokeStyle = 'rgba(90,140,220,0.22)'; ctx.lineWidth = 1.5;
    for (let y = 40; y < VH; y += 30) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(VW, y); ctx.stroke(); }
    ctx.strokeStyle = 'rgba(230,80,90,0.35)'; ctx.beginPath(); ctx.moveTo(70, 0); ctx.lineTo(70, VH); ctx.stroke();
    const dummy = (extra) => Object.assign({ x: 0, y: 0, z: 0, face: 1, anim: t, moving: false, invuln: 0, swingT: 0, weaponId: null, aimAngle: 0 }, extra);
    // Gurpy, big, like the top of the drawing
    ctx.save(); ctx.translate(170, 360); ctx.scale(2.6, 2.6);
    Art.girpy(ctx, dummy({ z: Math.max(0, Math.sin(t * 2.2) * 8) }), t);
    ctx.restore();
    // the weapons doodled underneath
    const doodle = (fn, x, y, rot, s) => { ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s, s); fn(); ctx.restore(); };
    doodle(() => Art.axe(ctx), 120, 520, -Math.PI / 2, 1.5);
    doodle(() => Art.spear(ctx), 205, 470, -Math.PI / 2, 1.1);
    doodle(() => Art.fork(ctx, 1, 18), 190, 560, -Math.PI / 2, 1.3);
    doodle(() => Art.kunai(ctx), 285, 410, Math.PI / 2, 1.4);
    doodle(() => Art.cleaver(ctx), 250, 540, -0.4, 1.3);
    // the creatures
    ctx.save(); ctx.translate(720, 575); ctx.scale(1.9, 1.9);
    Art.enemy(ctx, { x: 0, y: 0, face: -1, anim: t, moving: false, type: 'brown', hp: 1, maxHp: 1, id: 1, state: 'wander', bubbleT: 0 }, t);
    ctx.restore();
    ctx.save(); ctx.translate(560, 565); ctx.scale(1.9, 1.9);
    Art.enemy(ctx, { x: 0, y: 0, face: -1, anim: t + 1, moving: false, type: 'red', hp: 1, maxHp: 1, id: 2, state: 'wander', bubbleT: 0 }, t);
    ctx.restore();
    ctx.save(); ctx.globalAlpha = 0.95; ctx.translate(880, 575); ctx.scale(0.62, 0.62);
    Art.dragon(ctx, { x: 0, y: 0, face: -1, state: 'idle', wing: 0.4 + Math.sin(t * 2) * 0.3, wingSide: -1 }, t);
    ctx.restore();
  },
};

window.addEventListener('load', () => Game.init());
