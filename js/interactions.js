'use strict';
// =============================================================
// GURPY — interactions.js : doors, lockers, shop, vending,
// crafting tables, sleeping bags, digging, moving objects
// =============================================================

const Interact = {
  current: null,

  update() {
    const p = G.player;
    this.current = this.find();
    if (Input.hit('KeyE')) {
      if (this.current) this.current.act();
      else if (p.carrying) this.dropCarry();
    }
    if (Input.hit('KeyR')) this.moveObject();
  },

  find() {
    const p = G.player, room = G.room, R = CONFIG.player.interactRange;
    if (p.hidden) return { label: 'Come out', x: p.hidden.x + p.hidden.w / 2, y: p.hidden.y, rect: p.hidden, act: () => Player.unhide() };
    if (p.dig) return null;
    let best = null, bd = R;
    const consider = (d, c) => { if (d < bd) { bd = d; best = c; } };

    for (const d of room.doors) {
      const pt = World.doorPoint(room, d);
      const dist = Math.hypot(pt.x - p.x, pt.y - p.y) - 6;
      consider(dist, { label: this.doorLabel(d), x: d.x, y: d.side === 'top' ? 2 * T - 80 : room.H - 40, door: d, act: () => this.useDoor(d) });
    }
    for (const o of room.objects) {
      if (!o.act) continue;
      const dist = U.rectDist(p.x, p.y, o);
      const c = { x: o.x + o.w / 2, y: o.y - (o.lift || 0) - 10, rect: o };
      switch (o.act) {
        case 'hide': consider(dist, { ...c, label: 'Open Locker', y: o.y - 70, act: () => Player.hide(o) }); break;
        case 'hideout': consider(dist, { ...c, label: 'Hide in Hideout', y: o.y - 50, act: () => Player.hide(o) }); break;
        case 'nook': consider(dist, { ...c, label: 'Hide under Stairs', y: o.y - 60, act: () => Player.hide(o) }); break;
        case 'shop': consider(dist - 10, { ...c, label: 'Shop', act: () => UI.open('shop') }); break;
        case 'vend': consider(dist, { ...c, label: 'Use Vending Machine', y: o.y - 80, act: () => UI.open('vending', { machine: o }) }); break;
        case 'craft': consider(dist, { ...c, label: 'Craft', y: o.y - 40, act: () => UI.open('craft') }); break;
        case 'rest': consider(dist + 4, { ...c, label: room.safe ? 'Rest' : 'Rest (only in safe rooms)', act: () => this.rest(o) }); break;
      }
    }
    for (const f of room.forks) {
      if (f.taken) continue;
      consider(Math.hypot(f.x - p.x, f.y - p.y), { label: 'Pick up Bent Fork', x: f.x, y: f.y - 20, act: () => this.takeFork(f) });
    }
    for (const s of room.dig) {
      if (s.cd > 0) continue;
      const fork = Inv.hasAnyFork();
      consider(Math.hypot(s.x - p.x, s.y - p.y) - 4, { label: fork ? 'Dig' : 'Dig (need a fork)', x: s.x, y: s.y - 24, dig: s, act: () => Player.startDig(s) });
    }
    return best;
  },

  doorLabel(d) {
    if (d.kind === 'stairs') {
      const k = d.lock.key;
      if (Inv.has(k) && G.player.level >= d.lock.level) return 'Unlock Stairs (uses ' + ITEMS[k].name + ')';
      if (Inv.has(k)) return 'Locked: reach Level ' + d.lock.level;
      return 'Locked: needs ' + ITEMS[k].name;
    }
    if (d.kind === 'boss') return 'Enter Boss Arena';
    const to = World.data.rooms[d.to];
    if (to && to.type === 'corridor') return 'Go to Corridor';
    return 'Enter ' + (to ? to.name : d.label);
  },

  useDoor(d) {
    if (d.kind === 'stairs') {
      const k = d.lock.key;
      if (!Inv.has(k)) {
        Sound.sfx('error');
        const r = CONFIG.recipes.find((x) => x.out === k);
        UI.toast('Locked! Craft the ' + ITEMS[k].name + ' (' + Object.entries(r.needs).map(([i, n]) => n + ' ' + ITEMS[i].name).join(' + ') + ') at a Crafting Table.', 'warn');
        return;
      }
      if (G.player.level < d.lock.level) {
        Sound.sfx('error');
        UI.toast('You need Level ' + d.lock.level + ' to climb. You are Level ' + G.player.level + '. Dig and defeat enemies for XP!', 'warn');
        return;
      }
      Inv.remove(k, 1);
      Sound.sfx('unlock');
      Game.climb();
      return;
    }
    if (G.player.carrying && !World.data.rooms[d.to]) return;
    Game.changeRoom(d);
  },

  rest(o) {
    const p = G.player, C = CONFIG.player;
    if (!G.room.safe) { UI.toast('It is not safe to sleep here. Carry the sleeping bag to a safe room (press R).', 'warn'); return; }
    if (p.restCd > 0) { UI.toast('Not sleepy yet (' + Math.ceil(p.restCd) + 's)', 'info'); return; }
    if (p.hunger < C.restHungerCost) { UI.toast('Too hungry to sleep. Eat something first!', 'warn'); return; }
    p.hearts = Math.min(C.maxHearts, p.hearts + C.restHeal);
    p.hunger -= C.restHungerCost;
    p.restCd = C.restCooldown;
    p.sleepT = 1.6;
    p.x = o.x + o.w / 2; p.y = o.y + o.h + 8;
    World.unstick(G.room, p, PHW, PHH);
    Sound.sfx('rest');
    FX.float(p.x, p.y - 70, 'Zzz…', '#bfe9ff');
    UI.toast('Rested. +' + C.restHeal + ' ♥ and game saved.', 'good');
    Save.save(true);
  },

  takeFork(f) {
    f.taken = true; f.t = 240;
    Inv.add('iron', 1);
    Sound.sfx('pickup');
    UI.toast('Bent fork → +1 Iron Scraps (enemies can\'t grab it now)', 'good', 'iron');
  },

  // R key: pick up / put down movable objects
  moveObject() {
    const p = G.player, room = G.room;
    if (p.hidden || p.dig) return;
    if (p.carrying) { this.dropCarry(); return; }
    let best = null, bd = CONFIG.player.interactRange;
    for (const o of room.objects) {
      if (!o.movable) continue;
      const d = U.rectDist(p.x, p.y, o);
      if (d < bd) { bd = d; best = o; }
    }
    if (!best) { UI.toast('Nothing to move here. Stand next to a sleeping bag, crafting table or hideout and press R.', 'info'); return; }
    if (best.occupied) return;
    room.objects.splice(room.objects.indexOf(best), 1);
    room.gridDirty = true;
    if (best.type === 'sleepingbag') {
      p.carrying = { type: 'sleepingbag', color: best.color };
      UI.toast('Carrying sleeping bag. Press R to put it down.', 'info');
    } else {
      const id = best.type === 'crafting_table' ? 'crafting_table' : 'hideout_kit';
      if (Inv.add(id, 1) > 0) { room.objects.push(best); UI.toast('Backpack full!', 'warn'); return; }
      if (id === 'crafting_table') G.progress.flags.tablePlaced = false;
      UI.toast('Packed up the ' + ITEMS[id].name + '.', 'good', id);
    }
    Sound.sfx('pickup');
  },

  dropCarry() {
    const p = G.player, room = G.room;
    if (!p.carrying) return;
    const x = p.x + p.face * 30 - 37, y = p.y - 17;
    const b = room.bounds;
    const nx = U.clamp(x, b.x1, b.x2 - 74), ny = U.clamp(y, b.y1, b.y2 - 34);
    World.addMovable(room, 'sleepingbag', nx, ny, p.carrying.color);
    p.carrying = null;
    Sound.sfx('land');
    if (!room.safe) UI.toast('Tip: you can only rest in safe rooms.', 'info');
  },
};
