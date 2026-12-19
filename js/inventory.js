'use strict';
// =============================================================
// GIRPY — inventory.js : hotbar, backpack, crafting, loot
// =============================================================

const SLOTS = 24;   // backpack capacity; first 8 are the hotbar
const STACK = 99;

const Inv = {
  slots: new Array(SLOTS).fill(null),
  selected: 0,

  reset() { this.slots = new Array(SLOTS).fill(null); this.selected = 0; },

  isStackable(id) { const t = ITEMS[id] && ITEMS[id].type; return t === 'material' || t === 'food'; },

  add(id, n = 1) {
    if (!ITEMS[id]) return n;
    if (this.isStackable(id)) {
      for (const s of this.slots) if (s && s.id === id && s.n < STACK) {
        const k = Math.min(n, STACK - s.n); s.n += k; n -= k; if (!n) return 0;
      }
    }
    // weapons/food/tools prefer the hotbar, materials prefer the backpack
    const type = ITEMS[id].type;
    const order = [];
    if (type === 'material') { for (let i = 8; i < SLOTS; i++) order.push(i); for (let i = 0; i < 8; i++) order.push(i); }
    else { for (let i = 0; i < SLOTS; i++) order.push(i); }
    for (const i of order) {
      if (n <= 0) break;
      if (!this.slots[i]) {
        const k = this.isStackable(id) ? Math.min(n, STACK) : 1;
        this.slots[i] = { id, n: k }; n -= k;
      }
    }
    return n;
  },

  count(id) { let c = 0; for (const s of this.slots) if (s && s.id === id) c += s.n; return c; },
  has(id) { return this.count(id) > 0; },

  remove(id, n = 1) {
    for (let i = SLOTS - 1; i >= 0 && n > 0; i--) {
      const s = this.slots[i];
      if (s && s.id === id) { const k = Math.min(n, s.n); s.n -= k; n -= k; if (!s.n) this.slots[i] = null; }
    }
    return n === 0;
  },

  removeAt(i, n = 1) {
    const s = this.slots[i]; if (!s) return;
    s.n -= n; if (s.n <= 0) this.slots[i] = null;
  },

  selectedItem() { return this.slots[this.selected]; },

  forks() { return this.slots.filter((s) => s && ITEMS[s.id].type === 'weapon'); },
  bestFork() {
    let best = null;
    for (const s of this.forks()) if (!best || CONFIG.weapons[s.id].tier > CONFIG.weapons[best].tier) best = s.id;
    return best;
  },
  hasAnyFork() { return !!this.bestFork(); },

  freeSlots() { return this.slots.filter((s) => !s).length; },

  swap(i, j) { const t = this.slots[i]; this.slots[i] = this.slots[j]; this.slots[j] = t; },

  serialize() { return { slots: this.slots.map((s) => (s ? [s.id, s.n] : null)), selected: this.selected }; },
  load(d) {
    this.reset();
    if (!d) return;
    (d.slots || []).forEach((s, i) => { if (s && ITEMS[s[0]] && i < SLOTS) this.slots[i] = { id: s[0], n: s[1] }; });
    this.selected = d.selected || 0;
  },
};

// ------------------------------------------------------------
// Crafting
// ------------------------------------------------------------
const Craft = {
  recipes() { return CONFIG.recipes; },

  forkBelow(tier) {
    // pick the strongest fork that is below the target tier
    let best = null;
    for (const s of Inv.forks()) {
      const t = CONFIG.weapons[s.id].tier;
      if (t < tier && (!best || t > CONFIG.weapons[best].tier)) best = s.id;
    }
    return best;
  },

  status(r, atTable) {
    const lines = [];
    let ok = true;
    for (const [id, n] of Object.entries(r.needs)) {
      const have = Inv.count(id);
      lines.push({ id, n, have, ok: have >= n });
      if (have < n) ok = false;
    }
    if (r.forkBelow) {
      const f = this.forkBelow(r.forkBelow);
      lines.unshift({ id: f || 'fork', n: 1, have: f ? 1 : 0, ok: !!f, label: 'Any weaker fork' });
      if (!f) ok = false;
    }
    let reason = '';
    if (r.table && !atTable) { ok = false; reason = 'Needs a Crafting Table'; }
    if (r.out === 'crafting_table' && (Inv.has('crafting_table') || G.progress.flags.tablePlaced)) { ok = false; reason = 'You already have one'; }
    if (ITEMS[r.out].type === 'key' && Inv.has(r.out)) { ok = false; reason = 'Already crafted'; }
    if (!r.forkBelow && Inv.freeSlots() === 0 && !Inv.has(r.out)) { ok = false; reason = 'Backpack full'; }
    return { ok, lines, reason };
  },

  craft(r, atTable) {
    const st = this.status(r, atTable);
    if (!st.ok) { Sound.sfx('error'); UI.toast(st.reason || 'Not enough materials', 'warn'); return false; }
    for (const [id, n] of Object.entries(r.needs)) Inv.remove(id, n);
    if (r.forkBelow) {
      const f = this.forkBelow(r.forkBelow);
      const idx = Inv.slots.findIndex((s) => s && s.id === f);
      Inv.slots[idx] = { id: r.out, n: 1 }; // upgrade in place: same slot, stronger fork
    } else {
      Inv.add(r.out, 1);
    }
    if (r.out === 'crafting_table') G.progress.flags.craftedTable = true;
    Sound.sfx('craft');
    UI.toast('Crafted ' + ITEMS[r.out].name + '!', 'good', r.out);
    Player.gainXP(CONFIG.xp.craft);
    Save.save(false);
    return true;
  },
};

// ------------------------------------------------------------
// Loot from digging and enemies
// ------------------------------------------------------------
const Loot = {
  roll(floor) {
    const row = U.weighted(CONFIG.loot[floor] || CONFIG.loot[1]);
    const out = [{ id: row[0], n: U.randi(row[2], row[3]) }];
    if (Math.random() < 0.18) {
      const r2 = U.weighted(CONFIG.loot[floor] || CONFIG.loot[1]);
      out.push({ id: r2[0], n: U.randi(r2[2], r2[3]) });
    }
    return out;
  },
  give(list, x, y) {
    for (const it of list) {
      if (it.id === 'coin') {
        G.player.coins += it.n;
        UI.toast('+' + it.n + ' coin' + (it.n > 1 ? 's' : ''), 'coin', 'coin');
        Sound.sfx('coin');
      } else {
        const left = Inv.add(it.id, it.n);
        if (left < it.n) UI.toast('+' + (it.n - left) + ' ' + ITEMS[it.id].name, 'good', it.id);
        if (left > 0) UI.toast('Backpack full!', 'warn');
      }
      FX.float(x, y - 30, '+' + it.n, it.id === 'coin' ? '#ffd23f' : '#fff', it.id);
      y -= 18;
    }
  },
};
