'use strict';
// =============================================================
// GIRPY — world.js : rooms, corridors, floors, collisions,
// pathfinding grid.
// =============================================================

const World = {
  data: null, // { floor, rooms: {id: room} }

  makeRoom(id, name, type, w, h, o = {}) {
    const r = {
      id, name, type, w, h, W: w * T, H: h * T,
      safe: !!o.safe, dark: o.dark || 0, floorKind: o.floorKind || 'boards',
      objects: [], doors: [], dig: [], pickups: [], forks: [], carpets: [], wallDecor: [],
      grid: null, gridDirty: true, bg: null, nObj: 0, warm: !!o.warm,
    };
    r.bounds = { x1: T / 2 + 10, y1: 2 * T + 8, x2: r.W - T / 2 - 10, y2: r.H - T / 2 - 8 };
    return r;
  },

  addObj(room, type, x, y, w, h, o = {}) {
    const obj = Object.assign({ id: room.id + ':o' + room.nObj++, type, x, y, w, h, solid: true, low: false }, o);
    room.objects.push(obj);
    room.gridDirty = true;
    return obj;
  },

  addDig(room, x, y, kind) { room.dig.push({ id: room.id + ':g' + room.dig.length, x, y, kind, cd: 0 }); },
  addPickup(room, id, x, y, n = 1, respawn = 200) { room.pickups.push({ id, n, x, y, respawn, taken: false, t: 0, orig: id }); },
  addFork(room, x, y, rot) { room.forks.push({ x, y, rot, taken: false, t: 0 }); },

  addDoor(room, side, cx, to, label, kind = 'door') {
    const x = cx * T + T / 2;
    const y = side === 'top' ? 2 * T : room.H - T / 2;
    const d = { id: room.id + ':d' + room.doors.length, room: room.id, side, cx, x, y, to, label, kind, lock: null };
    room.doors.push(d);
    return d;
  },

  link(a, aCx, side, b, bCx, labelA, labelB) {
    const d1 = this.addDoor(a, side, aCx, b.id, labelA || b.name);
    const d2 = this.addDoor(b, side === 'top' ? 'bottom' : 'top', bCx, a.id, labelB || a.name);
    d1.toDoor = d2.id; d2.toDoor = d1.id;
    d1.safe = b.safe; d2.safe = a.safe;
    return [d1, d2];
  },

  arrival(room, d) {
    return d.side === 'top' ? { x: d.x, y: 2 * T + 26 } : { x: d.x, y: room.H - T / 2 - 28 };
  },
  doorPoint(room, d) {
    return d.side === 'top' ? { x: d.x, y: 2 * T + 8 } : { x: d.x, y: room.H - T / 2 - 6 };
  },
  findDoor(id) {
    const roomId = id.split(':')[0];
    const r = this.data.rooms[roomId];
    return r ? r.doors.find((d) => d.id === id) : null;
  },

  // ----------------------------------------------------------
  // Floor builder
  // ----------------------------------------------------------
  build(floor) {
    const rng = U.rng(floor * 7919 + 13);
    const rooms = {};
    const add = (r) => (rooms[r.id] = r);
    const F = CONFIG.floors[floor];

    const corr = add(this.makeRoom('corridor', 'Main Corridor', 'corridor', 62, 9, { floorKind: 'tiles' }));
    const start = add(floor === 1 ? this.buildStart(floor) : this.buildLanding(floor, rng));
    const classA = add(this.buildClassroom('classA', 'Classroom 1' + String.fromCharCode(64 + floor), floor, rng, 'bottom'));
    const cafe = add(this.buildCafeteria(floor, rng));
    const classB = add(this.buildClassroom('classB', 'Science Class', floor, rng, 'bottom'));
    const lib = add(this.buildLibrary(floor, rng));
    const safe = add(this.buildSafeRoom(floor, rng));
    const gym = add(this.buildGym(floor, rng, 14));
    const classC = add(this.buildClassroom('classC', 'Art Class', floor, rng, 'top'));
    const store = add(this.buildStorage(floor, rng));

    this.link(corr, 3, 'top', start, 9, start.name, 'Corridor');
    this.link(corr, 13, 'top', classA, 10, 'Classroom', 'Corridor');
    this.link(corr, 23, 'top', cafe, 12, 'Cafeteria', 'Corridor');
    this.link(corr, 34, 'top', classB, 10, 'Science', 'Corridor');
    this.link(corr, 45, 'top', lib, 10, 'Library', 'Corridor');
    this.link(corr, 57, 'top', safe, 4, 'SAFE ROOM', 'Corridor');
    this.link(corr, 8, 'bottom', gym, 14, 'Gym', 'Corridor');
    this.link(corr, 18, 'bottom', classC, 9, 'Art Class', 'Corridor');
    this.link(corr, 29, 'bottom', store, 9, 'Storage', 'Corridor');

    // staircase / boss door inside the safe room
    if (floor < 5) {
      const d = this.addDoor(safe, 'top', 12, null, 'Stairs to Floor ' + (floor + 1), 'stairs');
      d.sign = 'STAIRS ▲ ' + (floor + 1);
      d.lock = { key: CONFIG.floorKeys[floor], level: CONFIG.floorUnlockLevel[floor + 1] };
    } else {
      const arena = add(this.buildArena(floor));
      const [d1] = this.link(safe, 12, 'top', arena, 15, 'BOSS ARENA', 'Safe Room');
      d1.kind = 'boss'; d1.sign = 'BOSS ARENA';
    }

    this.dressCorridor(corr, floor, rng);
    start.safeTarget = true;
    this.data = { floor, rooms };
    return this.data;
  },

  // ----------------------------------------------------------
  // Room builders
  // ----------------------------------------------------------
  themeDecor(room, floor, rng) {
    const b = room.bounds;
    if (floor === 2 && rng() < 0.8) this.addObj(room, 'xmastree', b.x1 + 6, b.y1 + 20, 50, 26);
    if (floor === 2) this.addObj(room, 'present', b.x2 - 60, b.y2 - 40, 30, 22, { low: true, color: U.pick(['#e8283f', '#3f7fd1', '#53b36a']) });
    if (floor >= 3 && rng() < 0.85) this.addObj(room, 'catstatue', b.x2 - 46, b.y1 + 16, 36, 20);
  },

  wallBasics(room, floor, rng, avoid = []) {
    const ok = (x, w) => !avoid.some(([a, bb]) => x + w > a && x < bb) && !room.doors.some((d) => d.side === 'top' && Math.abs(d.x - (x + w / 2)) < w / 2 + 40);
    for (let x = 30; x < room.W - 80; x += 60 + Math.floor(rng() * 90)) {
      const t = rng();
      if (t < 0.35 && ok(x, 50)) room.wallDecor.push({ type: 'window', x });
      else if (t < 0.7 && ok(x, 30)) room.wallDecor.push({ type: 'poster', x, seed: Math.floor(rng() * 4), rot: (rng() - 0.5) * 0.2 });
      else if (floor >= 3 && t < 0.85 && ok(x, 30)) room.wallDecor.push({ type: 'eyes', x: x + 6 });
    }
  },

  buildStart(floor) {
    const r = this.makeRoom('start', 'Starting Classroom', 'classroom', 20, 13, { safe: true, warm: true });
    const W = r.W, H = r.H;
    // the classroom from Cassidy's drawing: yellow walls, pink curtains,
    // chalk maths on the board, padlocked locker, radiator, magenta rug
    r.wallDecor.push({ type: 'blackboard', x: W / 2 - 140, w: 280, text: 'x = √5 + 3²     MOX 6½ ?\nWHAT IS THE ANSWER,\nGIRPY!' });
    r.wallDecor.push({ type: 'window', x: 50 }, { type: 'window', x: W - 116 }, { type: 'clock', x: W / 2 + 175 });
    r.wallDecor.push({ type: 'poster', x: 150, seed: 2, rot: -0.08 }, { type: 'poster', x: W - 185, seed: 3, rot: 0.06 });
    r.carpets.push({ x: 200, y: 2 * T + 110, w: 400, h: 180, color: '#5bb0f0' });
    r.carpets.push({ x: W / 2 - 130, y: H - 98, w: 260, h: 54, color: '#c2337a' });
    const desk = this.addObj(r, 'teacherdesk', W / 2 - 45, 2 * T + 36, 90, 36, { low: true });
    this.addObj(r, 'shopbag', W / 2 - 12, desk.y + 12, 24, 14, { solid: false, lift: 30, act: 'shop' });
    this.addObj(r, 'bookshelf', W - 150, 2 * T + 4, 100, 24);
    this.addObj(r, 'plant', 40, 2 * T + 10, 34, 24);
    this.addObj(r, 'radiator', W - 62, 2 * T + 120, 26, 74);
    this.addObj(r, 'toybox', W - 160, 2 * T + 255, 52, 30);
    this.addObj(r, 'locker', 40, H - 112, 36, 22, { act: 'hide', color: '#9aa6b1' });
    this.addObj(r, 'locker', 78, H - 112, 36, 22, { act: 'hide', color: '#c2337a' });
    this.addObj(r, 'desk', 150, 2 * T + 330, 56, 30, { low: true, paper: true });
    this.addObj(r, 'desk', W - 220, 2 * T + 330, 56, 30, { low: true });
    const colors = ['#3f7fd1', '#a05bd6', '#5cbf60'];
    for (let i = 0; i < 3; i++) {
      this.addObj(r, 'sleepingbag', 50, 2 * T + 110 + i * 56, 74, 34, { solid: false, act: 'rest', movable: true, color: colors[i] });
    }
    this.addDig(r, 300, 2 * T + 170, 'carpet');
    this.addDig(r, 500, 2 * T + 240, 'carpet');
    this.addPickup(r, 'apple', W - 120, 2 * T + 200, 1, 240);
    return r;
  },

  buildLanding(floor, rng) {
    const r = this.makeRoom('start', 'Landing (Safe)', 'landing', 18, 12, { safe: true, warm: true });
    const W = r.W;
    r.wallDecor.push({ type: 'sign', x: W / 2 - 80, w: 160, text: 'SAFE ROOM', color: '#3fae5a' });
    r.wallDecor.push({ type: 'window', x: 60 }, { type: 'window', x: W - 120 });
    r.carpets.push({ x: 160, y: 2 * T + 100, w: 400, h: 170 });
    const desk = this.addObj(r, 'desk', W / 2 - 28, 2 * T + 40, 56, 30, { low: true });
    this.addObj(r, 'shopbag', W / 2 - 12, desk.y + 8, 24, 14, { solid: false, lift: 24, act: 'shop' });
    const colors = ['#3f7fd1', '#e8283f'];
    for (let i = 0; i < 2; i++) this.addObj(r, 'sleepingbag', 50, 2 * T + 120 + i * 60, 74, 34, { solid: false, act: 'rest', movable: true, color: colors[i] });
    this.addObj(r, 'plant', W - 80, 2 * T + 10, 34, 24);
    this.themeDecor(r, floor, rng);
    this.addDig(r, 260, 2 * T + 160, 'carpet');
    return r;
  },

  buildClassroom(id, name, floor, rng, doorSide) {
    const r = this.makeRoom(id, name, 'classroom', 20, 13);
    const W = r.W, H = r.H;
    const bbx = doorSide === 'top' ? 60 : W / 2 - 100;
    r.wallDecor.push({ type: 'blackboard', x: bbx, w: 200, text: U.pick(['3 × 4 = 12\nWHAT IS 7 × 8?', 'A B C D E\nF G H I J', 'Cats say meow\nDogs say woof', 'Homework:\nDIG FOR GOLD!', 'H₂O = water\nCO₂ = ?']) });
    if (doorSide !== 'top') r.wallDecor.push({ type: 'clock', x: W - 60 });
    this.wallBasics(r, floor, rng, [[bbx, bbx + 200]]);
    const tdY = doorSide === 'top' ? H - T / 2 - 70 : 2 * T + 30;
    this.addObj(r, 'teacherdesk', W / 2 + (doorSide === 'top' ? 120 : -45), tdY, 90, 36, { low: true });
    const startY = doorSide === 'top' ? 2 * T + 90 : 2 * T + 130;
    for (let row = 0; row < 3; row++) for (let c = 0; c < 4; c++) {
      if (rng() < 0.12) continue;
      this.addObj(r, 'desk', 110 + c * 150, startY + row * 90, 56, 30, { low: true, paper: rng() < 0.3 });
    }
    if (rng() < 0.5) r.carpets.push({ x: 40, y: H - 150, w: 160, h: 100 });
    this.themeDecor(r, floor, rng);
    this.scatterDig(r, rng, 3, 'boards');
    if (rng() < 0.7) this.scatterPickup(r, rng, this.randFood(rng));
    if (rng() < 0.5) this.scatterFork(r, rng);
    return r;
  },

  buildCafeteria(floor, rng) {
    const r = this.makeRoom('cafeteria', 'Cafeteria', 'cafeteria', 24, 14, { floorKind: 'tiles' });
    r.wallDecor.push({ type: 'menu', x: 300, w: 170 }, { type: 'window', x: 560 }, { type: 'window', x: 700 }, { type: 'clock', x: 860 });
    this.addObj(r, 'vending', 60, 2 * T + 2, 60, 30, { act: 'vend', stock: null });
    this.addObj(r, 'vending', 140, 2 * T + 2, 60, 30, { act: 'vend' });
    for (let row = 0; row < 3; row++) {
      this.addObj(r, 'table', 250, 210 + row * 100, 200, 40, { low: true, trays: rng() < 0.6 });
      this.addObj(r, 'table', 560, 210 + row * 100, 200, 40, { low: true, trays: rng() < 0.6 });
    }
    this.addObj(r, 'trash', r.W - 70, 2 * T + 14, 30, 20);
    this.themeDecor(r, floor, rng);
    this.scatterDig(r, rng, 2, 'tiles');
    for (let i = 0; i < 3; i++) this.scatterPickup(r, rng, this.randFood(rng));
    for (let i = 0; i < 3; i++) this.scatterFork(r, rng);
    return r;
  },

  buildGym(floor, rng, doorCx) {
    const r = this.makeRoom('gym', 'Gymnasium', 'gym', 28, 16, { floorKind: 'gym' });
    const W = r.W;
    const dx = doorCx * T + T / 2;
    r.wallDecor.push({ type: 'hoop', x: 120 }, { type: 'hoop', x: W - 120 });
    r.wallDecor.push({ type: 'pennant', x: 260, color: '#e8283f' }, { type: 'pennant', x: 360, color: '#3f7fd1' }, { type: 'pennant', x: W - 420, color: '#ffcf3b' });
    this.addObj(r, 'bleachers', 60, 2 * T + 2, dx - 100 - 60, 60);
    this.addObj(r, 'bleachers', dx + 100, 2 * T + 2, W - 60 - (dx + 100), 60);
    this.addObj(r, 'mat', 120, r.H - 150, 140, 70, { solid: false });
    this.addObj(r, 'mat', W - 260, r.H - 150, 140, 70, { solid: false });
    this.themeDecor(r, floor, rng);
    this.scatterDig(r, rng, 4, 'boards');
    if (rng() < 0.6) this.scatterPickup(r, rng, 'water');
    return r;
  },

  buildStorage(floor, rng) {
    const r = this.makeRoom('storage', 'Storage Room', 'storage', 18, 12, { dark: 0.35 });
    const W = r.W, H = r.H;
    this.addObj(r, 'shelf', 50, 2 * T + 4, 90, 26);
    this.addObj(r, 'shelf', W - 140, 2 * T + 4, 90, 26);
    const spots = [[80, 220], [140, 330], [W - 140, 240], [W - 200, 360], [W / 2 - 120, 300], [W / 2 + 80, 210]];
    for (const [x, y] of spots) if (rng() < 0.8) this.addObj(r, 'crate', x, y, 42, 34);
    r.wallDecor.push({ type: 'sign', x: W / 2 + 60, w: 120, text: 'STORAGE', color: '#6f7881' });
    this.scatterDig(r, rng, 6, 'boards');
    this.scatterPickup(r, rng, U.pick(['wood', 'iron']), 2, 260);
    this.scatterPickup(r, rng, 'wood', 1, 260);
    return r;
  },

  buildLibrary(floor, rng) {
    const r = this.makeRoom('library', 'Library', 'library', 20, 13);
    const W = r.W;
    r.wallDecor.push({ type: 'sign', x: 60, w: 130, text: 'LIBRARY', color: '#7a4d26' });
    this.wallBasics(r, floor, rng, [[60, 190]]);
    for (const y of [2 * T + 70, 2 * T + 200]) for (const x of [60, 310, 560]) this.addObj(r, 'bookshelf', x, y, 170, 24, { seed: Math.floor(rng() * 6) });
    r.carpets.push({ x: 120, y: r.H - 140, w: 220, h: 90 }, { x: W - 340, y: r.H - 140, w: 220, h: 90 });
    this.themeDecor(r, floor, rng);
    this.scatterDig(r, rng, 2, 'carpet', true);
    this.scatterDig(r, rng, 1, 'boards');
    if (rng() < 0.5) this.scatterPickup(r, rng, this.randFood(rng));
    return r;
  },

  buildSafeRoom(floor, rng) {
    const r = this.makeRoom('saferoom', 'Safe Room', 'saferoom', 16, 11, { safe: true, warm: true });
    r.wallDecor.push({ type: 'sign', x: 60, w: 160, text: 'SAFE ROOM', color: '#3fae5a' });
    r.carpets.push({ x: 140, y: 2 * T + 90, w: 300, h: 150, color: '#3f7f5a' });
    this.addObj(r, 'sleepingbag', 60, 2 * T + 110, 74, 34, { solid: false, act: 'rest', movable: true, color: '#ffcf3b' });
    this.addObj(r, 'sleepingbag', 60, 2 * T + 170, 74, 34, { solid: false, act: 'rest', movable: true, color: '#ff6b8b' });
    this.addObj(r, 'plant', r.W - 70, r.H - 80, 34, 24);
    this.themeDecor(r, floor, rng);
    return r;
  },

  buildArena(floor) {
    const r = this.makeRoom('arena', 'Boss Arena', 'arena', 30, 20);
    r.wallDecor.push({ type: 'bigcat', x: r.W / 2 });
    r.wallDecor.push({ type: 'eyes', x: 120 }, { type: 'eyes', x: r.W - 160 }, { type: 'eyes', x: 300 }, { type: 'eyes', x: r.W - 340 });
    for (const [x, y] of [[100, 160], [r.W - 150, 160], [100, r.H - 140], [r.W - 150, r.H - 140]]) this.addObj(r, 'pillar', x, y, 50, 30);
    return r;
  },

  dressCorridor(r, floor, rng) {
    const topDoors = r.doors.filter((d) => d.side === 'top').map((d) => d.cx);
    const botDoors = r.doors.filter((d) => d.side === 'bottom').map((d) => d.cx);
    const lc = floor === 2 ? ['#c9303e', '#3f9a63'] : floor >= 3 ? ['#4b3a63', '#2f2442'] : ['#4f7ea8', '#e08a4f'];
    for (let tx = 1; tx < r.w - 1; tx++) {
      if (topDoors.some((c) => Math.abs(c - tx) <= 1)) continue;
      if (tx % 6 === 0) { r.wallDecor.push({ type: floor >= 3 && tx % 12 === 0 ? 'eyes' : 'poster', x: tx * T + 5, seed: tx, rot: 0.05 }); continue; }
      this.addObj(r, 'locker', tx * T + 3, 2 * T, T - 6, 22, { act: 'hide', color: lc[Math.floor(tx / 6) % 2] });
    }
    for (const x of [6, 26, 38, 54]) if (!botDoors.some((c) => Math.abs(c - x) <= 2)) this.addObj(r, 'bench', x * T, r.H - T / 2 - 34, 80, 22, { low: true });
    for (const x of [11, 33, 48]) this.addObj(r, 'trash', x * T + 6, r.H - T / 2 - 30, 26, 18);
    if (floor === 2) for (const x of [15, 40]) this.addObj(r, 'xmastree', x * T, r.H - T / 2 - 34, 50, 26);
    if (floor >= 3) for (const x of [21, 42]) this.addObj(r, 'catstatue', x * T, r.H - T / 2 - 28, 36, 20);
    if (floor === 4) this.addObj(r, 'nook', 50 * T, r.H - T / 2 - 50, 120, 42, { act: 'nook' });
    this.scatterDig(r, rng, 5, 'tiles');
    this.scatterPickup(r, rng, this.randFood(rng));
    this.scatterPickup(r, rng, this.randFood(rng));
  },

  randFood(rng) { return ['apple', 'banana', 'water', 'hotdog', 'apple', 'cola', 'burger', 'energy'][Math.floor(rng() * 8)]; },

  scatterDig(r, rng, n, kind, onCarpet) {
    for (let i = 0; i < n; i++) {
      let p;
      if (onCarpet && r.carpets.length) {
        const c = r.carpets[i % r.carpets.length];
        p = { x: c.x + 30 + rng() * (c.w - 60), y: c.y + 25 + rng() * (c.h - 50) };
      } else p = this.randomFreeSpot(r, rng, 30);
      if (!p) continue;
      const k = r.carpets.some((c) => p.x > c.x && p.x < c.x + c.w && p.y > c.y && p.y < c.y + c.h) ? 'carpet' : kind;
      this.addDig(r, p.x, p.y, k);
    }
  },
  scatterPickup(r, rng, id, n = 1, respawn = 200) {
    const p = this.randomFreeSpot(r, rng, 30); if (p) this.addPickup(r, id, p.x, p.y, n, respawn);
  },
  scatterFork(r, rng) {
    const p = this.randomFreeSpot(r, rng, 30); if (p) this.addFork(r, p.x, p.y, rng() * 6);
  },

  // ----------------------------------------------------------
  // Collisions
  // ----------------------------------------------------------
  collides(room, x, y, hw, hh, z = 0, ignore = null) {
    const b = room.bounds;
    if (x - hw < b.x1 || x + hw > b.x2 || y - hh < b.y1 || y + hh > b.y2) return true;
    const clear = CONFIG.player.lowObstacleClearance;
    for (const o of room.objects) {
      if (!o.solid || o === ignore) continue;
      if (o.low && z > clear) continue;
      if (x + hw > o.x && x - hw < o.x + o.w && y + hh > o.y && y - hh < o.y + o.h) return true;
    }
    return false;
  },
  move(room, e, dx, dy, hw, hh, z = 0) {
    let moved = false;
    if (dx) {
      if (!this.collides(room, e.x + dx, e.y, hw, hh, z)) { e.x += dx; moved = true; }
      else if (!this.collides(room, e.x + dx, e.y - Math.abs(dx), hw, hh, z)) { e.x += dx; e.y -= Math.abs(dx) * 0.5; moved = true; }
      else if (!this.collides(room, e.x + dx, e.y + Math.abs(dx), hw, hh, z)) { e.x += dx; e.y += Math.abs(dx) * 0.5; moved = true; }
    }
    if (dy) {
      if (!this.collides(room, e.x, e.y + dy, hw, hh, z)) { e.y += dy; moved = true; }
      else if (!this.collides(room, e.x - Math.abs(dy), e.y + dy, hw, hh, z) && !dx) { e.y += dy; e.x -= Math.abs(dy) * 0.5; moved = true; }
      else if (!this.collides(room, e.x + Math.abs(dy), e.y + dy, hw, hh, z) && !dx) { e.y += dy; e.x += Math.abs(dy) * 0.5; moved = true; }
    }
    return moved;
  },
  unstick(room, e, hw, hh) {
    if (!this.collides(room, e.x, e.y, hw, hh, 0)) return;
    for (let r = 4; r < 160; r += 4) {
      for (let a = 0; a < Math.PI * 2; a += Math.PI / 8) {
        const nx = e.x + Math.cos(a) * r, ny = e.y + Math.sin(a) * r;
        if (!this.collides(room, nx, ny, hw, hh, 0)) { e.x = nx; e.y = ny; return; }
      }
    }
  },
  // ray test for line of sight (tall objects block sight, desks don't)
  lineOfSight(room, ax, ay, bx, by) {
    const d = Math.hypot(bx - ax, by - ay);
    const steps = Math.ceil(d / 10);
    for (let i = 1; i < steps; i++) {
      const x = ax + ((bx - ax) * i) / steps, y = ay + ((by - ay) * i) / steps;
      for (const o of room.objects) {
        if (!o.solid || o.low) continue;
        if (x > o.x && x < o.x + o.w && y > o.y - 10 && y < o.y + o.h) return false;
      }
    }
    return true;
  },

  // ----------------------------------------------------------
  // Pathfinding grid (BFS distance fields)
  // ----------------------------------------------------------
  grid(room) {
    if (!room.gridDirty && room.grid) return room.grid;
    const g = new Uint8Array(room.w * room.h);
    const b = room.bounds;
    for (let ty = 0; ty < room.h; ty++) for (let tx = 0; tx < room.w; tx++) {
      const cx = tx * T + T / 2, cy = ty * T + T / 2;
      let blocked = cx < b.x1 + 4 || cx > b.x2 - 4 || cy < b.y1 + 2 || cy > b.y2 - 2;
      if (!blocked) for (const o of room.objects) {
        if (!o.solid) continue;
        if (cx + 12 > o.x && cx - 12 < o.x + o.w && cy + 8 > o.y && cy - 8 < o.y + o.h) { blocked = true; break; }
      }
      g[ty * room.w + tx] = blocked ? 1 : 0;
    }
    room.grid = g; room.gridDirty = false;
    return g;
  },
  bfs(room, gx, gy) {
    const g = this.grid(room);
    const W = room.w, H = room.h;
    const dist = new Int16Array(W * H).fill(-1);
    let tx = U.clamp(Math.floor(gx / T), 0, W - 1), ty = U.clamp(Math.floor(gy / T), 0, H - 1);
    const q = new Int32Array(W * H);
    let qh = 0, qt = 0;
    dist[ty * W + tx] = 0; q[qt++] = ty * W + tx;
    while (qh < qt) {
      const i = q[qh++];
      const x = i % W, y = (i / W) | 0;
      const nd = dist[i] + 1;
      if (x > 0) { const j = i - 1; if (dist[j] < 0 && !g[j]) { dist[j] = nd; q[qt++] = j; } }
      if (x < W - 1) { const j = i + 1; if (dist[j] < 0 && !g[j]) { dist[j] = nd; q[qt++] = j; } }
      if (y > 0) { const j = i - W; if (dist[j] < 0 && !g[j]) { dist[j] = nd; q[qt++] = j; } }
      if (y < H - 1) { const j = i + W; if (dist[j] < 0 && !g[j]) { dist[j] = nd; q[qt++] = j; } }
    }
    return dist;
  },
  // next waypoint toward the field's goal
  nextStep(room, field, x, y) {
    const W = room.w, H = room.h;
    const tx = U.clamp(Math.floor(x / T), 0, W - 1), ty = U.clamp(Math.floor(y / T), 0, H - 1);
    let best = null, bd = field[ty * W + tx];
    if (bd < 0) bd = 9999;
    const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
    for (const [dx, dy] of dirs) {
      const nx = tx + dx, ny = ty + dy;
      if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
      const d = field[ny * W + nx];
      if (d < 0) continue;
      if (dx && dy && (field[ty * W + nx] < 0 || field[ny * W + tx] < 0)) continue;
      const score = d + (dx && dy ? 0.4 : 0);
      if (score < bd) { bd = score; best = [nx, ny]; }
    }
    return best ? { x: best[0] * T + T / 2, y: best[1] * T + T / 2 } : null;
  },

  randomFreeSpot(room, rng = Math.random, margin = 20) {
    const g = this.grid(room);
    for (let i = 0; i < 80; i++) {
      const tx = 1 + Math.floor(rng() * (room.w - 2));
      const ty = 3 + Math.floor(rng() * (room.h - 4));
      if (g[ty * room.w + tx]) continue;
      const x = tx * T + T / 2, y = ty * T + T / 2;
      if (room.doors.some((d) => Math.abs(d.x - x) < 60 && Math.abs(this.arrival(room, d).y - y) < 60)) continue;
      if (this.collides(room, x, y, 12, 8, 0)) continue;
      if (room.dig.some((s) => Math.hypot(s.x - x, s.y - y) < margin)) continue;
      return { x, y };
    }
    return null;
  },

  // movable objects (sleeping bags, crafting table, hideouts) for saving
  collectMovables() {
    const out = [];
    for (const r of Object.values(this.data.rooms)) for (const o of r.objects) {
      if (o.movable) out.push({ type: o.type, room: r.id, x: o.x, y: o.y, w: o.w, h: o.h, color: o.color });
    }
    return out;
  },
  applyMovables(list) {
    for (const r of Object.values(this.data.rooms)) { r.objects = r.objects.filter((o) => !o.movable); r.gridDirty = true; }
    for (const m of list) {
      const r = this.data.rooms[m.room]; if (!r) continue;
      this.addMovable(r, m.type, m.x, m.y, m.color);
    }
  },
  addMovable(r, type, x, y, color) {
    const spec = {
      sleepingbag: { w: 74, h: 34, solid: false, act: 'rest' },
      crafting_table: { w: 44, h: 32, solid: true, low: true, act: 'craft' },
      hideout: { w: 56, h: 40, solid: true, act: 'hideout' },
    }[type];
    return this.addObj(r, type, x, y, spec.w, spec.h, { solid: spec.solid, low: !!spec.low, act: spec.act, movable: true, color });
  },
};
