'use strict';
// =============================================================
// GURPY — save.js : automatic saving with localStorage
// =============================================================

const SAVE_KEY = 'girpy_save_v1';
const SETTINGS_KEY = 'girpy_settings_v1';

const Save = {
  mem: null, // fallback when storage is unavailable

  store() { try { return window.localStorage; } catch (e) { return null; } },

  serialize() {
    const p = G.player;
    return {
      v: 1,
      floor: G.floor,
      room: G.room ? G.room.id : 'start',
      pos: { x: p.x, y: p.y },
      player: { hearts: p.hearts, hunger: p.hunger, coins: p.coins, xp: p.xp, level: p.level, carrying: p.carrying },
      inv: Inv.serialize(),
      progress: G.progress,
      movables: World.data ? World.collectMovables() : [],
      digs: World.data ? this.digState() : {},
      stats: G.stats,
      boss: Boss.b && !Boss.b.dead ? { hp: Boss.b.hp } : null,
      savedAt: Date.now(),
    };
  },

  digState() {
    const out = {};
    for (const r of Object.values(World.data.rooms)) out[r.id] = r.dig.map((s) => Math.round(s.cd));
    return out;
  },

  save(announce) {
    if (!G.player || G.state === 'title' || G.state === 'dead' || G.state === 'eaten') return;
    const data = this.serialize();
    this.mem = data;
    const s = this.store();
    try { if (s) s.setItem(SAVE_KEY, JSON.stringify(data)); } catch (e) { /* storage full or blocked */ }
    G.savedFlash = 1.5;
    if (announce) UI.toast('Game saved ✓', 'good');
  },

  load() {
    const s = this.store();
    try {
      const raw = s && s.getItem(SAVE_KEY);
      if (raw) return JSON.parse(raw);
    } catch (e) { /* corrupt save */ }
    return this.mem;
  },

  hasSave() { return !!this.load(); },

  clear() {
    this.mem = null;
    const s = this.store();
    try { if (s) s.removeItem(SAVE_KEY); } catch (e) { /* ignore */ }
  },

  saveSettings() {
    const s = this.store();
    try { if (s) s.setItem(SETTINGS_KEY, JSON.stringify({ music: Sound.vol.music, sfx: Sound.vol.sfx, shake: G.settings.shake })); } catch (e) { /* ignore */ }
  },
  loadSettings() {
    const s = this.store();
    try {
      const d = JSON.parse((s && s.getItem(SETTINGS_KEY)) || 'null');
      if (d) { Sound.vol.music = d.music; Sound.vol.sfx = d.sfx; G.settings.shake = d.shake !== false; }
    } catch (e) { /* ignore */ }
  },
};
