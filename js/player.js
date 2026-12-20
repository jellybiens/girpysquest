'use strict';
// =============================================================
// GURPY — player.js : movement, jumping, combat, eating, digging
// =============================================================

const PHW = 10, PHH = 6; // player footprint half sizes

const Player = {
  create() {
    return {
      x: 400, y: 380, z: 0, vz: 0, face: 1, aimAngle: 0, dirX: 1, dirY: 0,
      hearts: CONFIG.player.maxHearts, hunger: CONFIG.player.hungerMax,
      coins: CONFIG.startingCoins, xp: 0, level: 1,
      invuln: 0, attackCd: 0, swingT: 0, dig: null, eatT: 0, hidden: null, carrying: null,
      speedT: 0, speedMult: 1, moving: false, sprinting: false, anim: 0, jumps: 0, stepT: 0,
      starveT: 0, restCd: 0, weaponTier: 0, sleepT: 0,
    };
  },

  weapon() {
    const s = Inv.selectedItem();
    if (s && ITEMS[s.id].type === 'weapon') return { id: s.id, ...CONFIG.weapons[s.id] };
    return { id: 'fists', ...CONFIG.weapons.fists };
  },

  update(dt) {
    const p = G.player, C = CONFIG.player, room = G.room;
    p.invuln = Math.max(0, p.invuln - dt);
    p.attackCd = Math.max(0, p.attackCd - dt);
    p.swingT = Math.max(0, p.swingT - dt);
    p.restCd = Math.max(0, p.restCd - dt);
    p.sleepT = Math.max(0, p.sleepT - dt);
    if (p.speedT > 0) { p.speedT -= dt; if (p.speedT <= 0) p.speedMult = 1; }
    const w = this.weapon();
    p.weaponTier = w.tier;
    p.weaponId = w.id === 'fists' ? null : w.id;

    // hunger
    const drain = C.hungerDrainPerSecond * (p.sprinting ? C.sprintHungerMultiplier : 1) * (p.hidden || room.safe ? 0.5 : 1);
    const before = p.hunger;
    p.hunger = Math.max(0, p.hunger - drain * dt);
    const hasFood = Inv.slots.some((s) => s && ITEMS[s.id].type === 'food');
    const eatHow = Input.touch.active ? 'hold the green Eat button' : 'hold F';
    if (before >= 25 && p.hunger < 25) {
      Sound.sfx('growl');
      UI.toast(hasFood ? 'Gurpy is getting hungry! ' + eatHow + ' to eat.' : 'Gurpy is getting hungry! Find food or visit the vending machines.', 'warn', 'burger');
    }
    if (before > 0 && p.hunger <= 0) {
      UI.tip('starving', 'Gurpy\'s food bar is empty, so he loses ½ heart every few seconds until he eats. ' + (hasFood ? 'To eat, ' + eatHow + '.' : 'Grab snacks around the school or from the cafeteria vending machines.'));
    }
    if (p.hunger <= 0) {
      p.starveT += dt;
      if (p.starveT >= C.starvingDamageInterval) {
        p.starveT = 0;
        UI.toast(hasFood ? 'Starving! ' + eatHow + ' to eat!' : 'Starving! Find some food!', 'warn', 'burger');
        this.hurt(C.starvingDamage, p.x, p.y, true, true);
      }
    } else p.starveT = 0;

    if (p.hidden) {
      p.moving = false; p.sprinting = false;
      if (Input.attackClicked()) { Player.unhide(); Input.mouse.clicked = false; Input.touch.attackPressed = false; }
      return;
    }

    // digging locks movement briefly
    if (p.dig) {
      p.dig.t += dt;
      p.moving = false;
      if (Math.floor(p.dig.t / 0.22) !== Math.floor((p.dig.t - dt) / 0.22)) {
        Sound.sfx('dig');
        FX.burst(p.dig.spot.x, p.dig.spot.y, 6, ['#7a4d26', '#a8743f', '#5b3a1d'], 90);
        G.shake = Math.max(G.shake, 2);
      }
      if (p.dig.t >= p.dig.dur) this.finishDig();
      return;
    }

    // movement
    let mx = 0, my = 0;
    if (Input.down('KeyA', 'ArrowLeft')) mx -= 1;
    if (Input.down('KeyD', 'ArrowRight')) mx += 1;
    if (Input.down('KeyW', 'ArrowUp')) my -= 1;
    if (Input.down('KeyS', 'ArrowDown')) my += 1;
    if (Input.touch.active && (Math.abs(Input.touch.dx) > 0.15 || Math.abs(Input.touch.dy) > 0.15)) { mx = Input.touch.dx; my = Input.touch.dy; }
    const m = Math.hypot(mx, my);
    p.moving = m > 0.1;
    const wantSprint = Input.down('ShiftLeft', 'ShiftRight') || (Input.touch.active && m > 0.95);
    p.sprinting = p.moving && wantSprint;
    let speed = (p.sprinting ? C.sprintSpeed : C.walkSpeed) * p.speedMult;
    if (p.carrying) speed *= 0.8;
    if (p.eatT > 0) speed *= 0.5;
    if (p.moving) {
      const nx = mx / Math.max(1, m), ny = my / Math.max(1, m);
      World.move(room, p, nx * speed * dt, ny * speed * dt, PHW, PHH, p.z);
      if (Math.abs(nx) > 0.2) p.face = nx > 0 ? 1 : -1;
      p.dirX = nx; p.dirY = ny;
      p.anim += dt * (p.sprinting ? 1.4 : 1);
      p.stepT -= dt;
      if (p.stepT <= 0 && p.z === 0) { p.stepT = p.sprinting ? 0.22 : 0.34; Sound.sfx(p.sprinting ? 'run' : 'step'); }
    }

    // aiming
    if (Input.usingMouseAim()) {
      const wx = Input.mouse.x + G.cam.x, wy = Input.mouse.y + G.cam.y;
      p.aimAngle = Math.atan2(wy - (p.y - 20), wx - p.x);
      if (p.swingT > 0 || Input.mouse.down) p.face = Math.cos(p.aimAngle) >= 0 ? 1 : -1;
    } else {
      p.aimAngle = Math.atan2(p.dirY, p.dirX);
    }

    // jumping (double jump with boots)
    if (Input.hit('Space')) {
      if (p.z <= 0) { p.vz = C.jumpVelocity; p.jumps = 1; Sound.sfx('jump'); }
      else if (G.progress.flags.doubleJump && p.jumps < 2) { p.vz = C.jumpVelocity * 0.85; p.jumps = 2; Sound.sfx('jump'); FX.burst(p.x, p.y - p.z, 6, ['#fff'], 60); }
    }
    if (p.z > 0 || p.vz > 0) {
      p.vz -= C.gravity * dt;
      p.z += p.vz * dt;
      if (p.z <= 0) {
        p.z = 0; p.vz = 0; p.jumps = 0; Sound.sfx('land');
        World.unstick(room, p, PHW, PHH);
      }
    }

    // left click interacts just like E when something is in reach
    if (Input.attackClicked() && Interact.current && !UI.pointerOverHud) {
      Input.mouse.clicked = false; Input.touch.attackPressed = false; Input.mouse.down = false;
      Interact.current.act();
      return;
    }
    // use selected item
    const sel = Inv.selectedItem();
    const type = sel ? ITEMS[sel.id].type : null;
    // Eating: hold click with food selected, or hold F / the Eat button.
    // F and the Eat button eat the selected food, or else the first food you carry.
    const eatKey = Input.down('KeyF');
    let foodSlot = type === 'food' ? Inv.selected : -1;
    if (eatKey && foodSlot < 0) foodSlot = Inv.slots.findIndex((s) => s && ITEMS[s.id].type === 'food');
    const eating = foodSlot >= 0 && (eatKey || (type === 'food' && (Input.mouse.down || Input.touch.attackDown) && !UI.pointerOverHud));
    if (eating) {
      p.eatT += dt;
      if (p.eatT >= C.eatHoldSeconds) { this.eat(foodSlot); p.eatT = 0; Input.mouse.down = false; Input.touch.attackDown = false; Input.keys.KeyF = false; }
    } else p.eatT = 0;
    if (Input.hit('KeyF') && foodSlot < 0) UI.toast('No food! Find snacks around the school or buy some from the cafeteria vending machines.', 'warn');
    if (type !== 'food' && Input.attackClicked()) {
      if (type === 'placeable') this.place(Inv.selected);
      else if (type === 'key') UI.toast('Use keys at the locked staircase door. Press E there.', 'info');
      else this.attack();
    }
  },

  attack() {
    const p = G.player;
    if (p.attackCd > 0) return;
    const w = this.weapon();
    // standing on a dig spot with a fork: dig instead of swinging
    if (w.tier > 0) {
      const spot = G.room.dig.find((s) => s.cd <= 0 && Math.hypot(s.x - p.x, s.y - p.y) < 30);
      if (spot) { this.startDig(spot); return; }
    }
    p.attackCd = w.cooldown;
    p.swingT = 0.16;
    // keyboard / touch players get gentle auto-aim at the nearest target
    if (!Input.usingMouseAim()) {
      let best = null, bd = w.range + 50;
      for (const e of Enemies.list) {
        if (e.room !== G.room.id || e.dead || e.follow) continue;
        const d = Math.hypot(e.x - p.x, e.y - p.y);
        if (d < bd) { bd = d; best = { x: e.x, y: e.y - 16 }; }
      }
      const bb = Boss.b;
      if (bb && G.room.type === 'arena' && !bb.dead && Math.hypot(bb.x - p.x, bb.y - p.y) < w.range + 110) best = { x: bb.x, y: bb.y - 40 };
      if (best) { p.aimAngle = Math.atan2(best.y - (p.y - 16), best.x - p.x); p.face = Math.cos(p.aimAngle) >= 0 ? 1 : -1; }
    }
    Sound.sfx('swing');
    const cx = p.x, cy = p.y - 16;
    let hit = false;
    for (const e of Enemies.list) {
      if (e.room !== G.room.id || e.dead) continue;
      const d = Math.hypot(e.x - cx, (e.y - 16) - cy);
      if (d > w.range + 16) continue;
      const a = Math.atan2((e.y - 16) - cy, e.x - cx);
      if (d > 22 && U.angleDiff(a, p.aimAngle) > 1.15) continue;
      Enemies.damage(e, w.damage, p.x, p.y);
      hit = true;
    }
    const b = Boss.b;
    if (b && G.room.type === 'arena' && !b.dead && b.state !== 'defeat') {
      const d = Math.hypot(b.x - cx, (b.y - 40) - cy);
      const a = Math.atan2((b.y - 40) - cy, b.x - cx);
      if (d < w.range + 62 && (d < 70 || U.angleDiff(a, p.aimAngle) < 1.2)) { Boss.hit(w.damage); hit = true; }
    }
    if (hit) Sound.sfx('hit');
  },

  startDig(spot) {
    const fork = Inv.bestFork();
    if (!fork) { UI.toast('You need a fork to dig! Buy one at the shop bag.', 'warn'); Sound.sfx('error'); return; }
    const p = G.player;
    p.dig = { spot, t: 0, dur: CONFIG.dig.seconds / CONFIG.weapons[fork].digSpeed };
  },

  finishDig() {
    const p = G.player, spot = p.dig.spot;
    p.dig = null;
    spot.cd = CONFIG.dig.regenSeconds;
    const loot = Loot.roll(G.floor);
    Sound.sfx('found');
    FX.burst(spot.x, spot.y, 14, ['#ffe14d', '#fff6b0', '#7a4d26'], 140);
    Loot.give(loot, spot.x, spot.y);
    if (!G.progress.flags.hasDug) { G.progress.flags.hasDug = true; UI.tip('dig2', 'Nice! Dug-up spots refill after a while. Collect wood and iron for crafting.'); }
    this.gainXP(CONFIG.xp.dig);
  },

  eat(slot) {
    const p = G.player, s = Inv.slots[slot];
    if (!s) return;
    const f = CONFIG.food[s.id];
    if (!f) return;
    const before = p.hearts;
    p.hearts = Math.min(CONFIG.player.maxHearts, p.hearts + f.heal);
    p.hunger = Math.min(CONFIG.player.hungerMax, p.hunger + f.food);
    if (f.speed) { p.speedMult = f.speed; p.speedT = f.speedTime; }
    const name = ITEMS[s.id].name;
    Inv.removeAt(slot, 1);
    Sound.sfx('eat');
    FX.burst(p.x, p.y - 40, 8, ['#ffcf3b', '#ff6a3d', '#fff'], 80);
    UI.toast('Ate ' + name + (p.hearts > before ? ' (+' + (p.hearts - before) + ' ♥)' : ''), 'good');
  },

  place(slot) {
    const p = G.player, s = Inv.slots[slot];
    const type = s.id === 'crafting_table' ? 'crafting_table' : 'hideout';
    const size = type === 'crafting_table' ? { w: 44, h: 32 } : { w: 56, h: 40 };
    const fx = p.face;
    const x = p.x + fx * 40 - size.w / 2 + (fx < 0 ? 0 : 0), y = p.y - size.h / 2;
    const test = { x, y, w: size.w, h: size.h };
    const room = G.room;
    const b = room.bounds;
    const blocked = x < b.x1 || x + size.w > b.x2 || y < b.y1 || y + size.h > b.y2 ||
      room.objects.some((o) => o.solid && test.x < o.x + o.w && test.x + test.w > o.x && test.y < o.y + o.h && test.y + test.h > o.y) ||
      room.doors.some((d) => { const a = World.arrival(room, d); return Math.abs(a.x - (x + size.w / 2)) < 60 && Math.abs(a.y - (y + size.h / 2)) < 50; });
    if (blocked) { UI.toast('Not enough space here. Try an open spot.', 'warn'); Sound.sfx('error'); return; }
    World.addMovable(room, type, x, y);
    Inv.removeAt(slot, 1);
    if (type === 'crafting_table') { G.progress.flags.tablePlaced = true; UI.tip('table', 'Crafting Table placed! Press E next to it to craft keys and upgrades. Press R to pick it back up.'); }
    else UI.tip('hideout', 'Hideout built! Press E next to it to hide inside. Enemies cannot see you there.');
    Sound.sfx('craft');
    Save.save(false);
  },

  hurt(amount, sx, sy, ignoreInvuln, starving) {
    const p = G.player;
    if (G.state !== 'play' || p.hearts <= 0) return;
    if (!ignoreInvuln && p.invuln > 0) return;
    p.hearts = Math.max(0, Math.round((p.hearts - amount) * 2) / 2);
    if (starving) {
      // hunger damage: no knockback or shake, so it never feels like a hidden attacker
      Sound.sfx('growl');
      G.hurtFlash = 0.2;
      FX.float(p.x, p.y - 64, 'Hungry! -' + amount + ' ♥', '#ff8a3d');
      if (p.hearts <= 0) Game.die();
      return;
    }
    p.invuln = CONFIG.player.invulnSeconds;
    p.dig = null; p.eatT = 0;
    const a = Math.atan2(p.y - sy, p.x - sx);
    for (let i = 0; i < 6; i++) World.move(G.room, p, Math.cos(a) * 4, Math.sin(a) * 4, PHW, PHH, p.z);
    Sound.sfx('hurt');
    G.shake = Math.max(G.shake, 7);
    G.hurtFlash = 0.35;
    FX.float(p.x, p.y - 64, '-' + amount + ' ♥', '#ff5a6e');
    if (p.hearts <= 0) Game.die();
  },

  gainXP(n) {
    const p = G.player;
    p.xp += n;
    while (p.xp >= CONFIG.xpForLevel(p.level)) {
      p.xp -= CONFIG.xpForLevel(p.level);
      p.level++;
      Sound.sfx('levelup');
      UI.toast('Level up! You are now Level ' + p.level, 'level');
      FX.burst(p.x, p.y - 30, 18, ['#ffe14d', '#7af3ff', '#ff6b8b'], 160);
    }
  },

  hide(obj) {
    const p = G.player;
    p.hidden = obj; obj.occupied = true;
    p.dig = null;
    p.hiddenFrom = { x: p.x, y: p.y };
    Sound.sfx(obj.type === 'locker' ? 'locker' : 'door');
    UI.tip('hidden', 'Hidden! Enemies cannot see you. Press E to come out.');
    for (const e of Enemies.list) if (e.room === G.room.id && e.state === 'chase') Enemies.toSearch(e);
  },
  unhide() {
    const p = G.player, o = p.hidden;
    if (!o) return;
    o.occupied = false;
    p.hidden = null;
    // step out in front of the hiding spot
    p.x = U.clamp(p.hiddenFrom.x, G.room.bounds.x1 + 12, G.room.bounds.x2 - 12);
    p.y = p.hiddenFrom.y;
    World.unstick(G.room, p, PHW, PHH);
    Sound.sfx(o.type === 'locker' ? 'locker' : 'door');
  },
};
