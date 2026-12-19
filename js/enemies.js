'use strict';
// =============================================================
// GIRPY — enemies.js : enemy AI, spawning, combat, and the boss
// =============================================================

const EHW = 10, EHH = 6;

const Enemies = {
  list: [],
  defeated: [],   // queue of {type, t} waiting for the 5-minute respawn
  cycleT: 0,
  nextId: 1,
  flow: null, flowT: 0, flowTile: -1,

  reset() { this.list = []; this.defeated = []; this.cycleT = 0; this.flow = null; this.flowTile = -1; },

  mods() {
    const f = G.floor - 1, C = CONFIG.enemies;
    return {
      speed: 1 + f * C.speedMultPerFloor,
      hp: 1 + f * C.hpMultPerFloor,
      fork: Math.min(0.8, C.forkChanceBase + f * C.forkChancePerFloor),
      detect: 1 + f * C.detectMultPerFloor,
    };
  },

  maxAlive() { return CONFIG.spawning.maxAlive + (G.floor - 1) * CONFIG.spawning.maxAliveBonusPerFloor; },
  alive() { return this.list.filter((e) => !e.dead).length; },

  spawnRooms() {
    return Object.values(World.data.rooms).filter((r) => !r.safe && r.type !== 'arena');
  },

  spawnWave() {
    const S = CONFIG.spawning;
    const n = S.perCycle + (G.floor - 1) * S.perCycleBonusPerFloor;
    let made = 0;
    for (let i = 0; i < n && this.alive() < this.maxAlive(); i++) if (this.spawnOne()) made++;
    return made;
  },

  spawnOne(type) {
    const rooms = this.spawnRooms();
    for (let tries = 0; tries < 12; tries++) {
      const room = U.pick(rooms);
      const p = World.randomFreeSpot(room);
      if (!p) continue;
      if (room === G.room && Math.hypot(p.x - G.player.x, p.y - G.player.y) < CONFIG.spawning.minDistanceFromPlayer) continue;
      this.create(type || (Math.random() < 0.55 ? 'brown' : 'red'), room.id, p.x, p.y);
      return true;
    }
    return false;
  },

  create(type, roomId, x, y) {
    const m = this.mods();
    const hp = Math.round(CONFIG.enemies.hp[type] * m.hp * 2) / 2;
    const e = {
      id: this.nextId++, type, room: roomId, x, y, hp, maxHp: hp,
      fork: Math.random() < m.fork, state: 'wander', face: 1, anim: Math.random() * 5,
      moving: false, target: null, field: null, fieldT: 0, lastSeen: null, lostT: 0, searchT: 0,
      attackCd: 0, windup: 0, attackFlash: 0, hurtT: 0, bubble: '', bubbleT: 0, stuckT: 0,
      hopT: U.rand(CONFIG.enemies.roomHopMin, CONFIG.enemies.roomHopMax), follow: null, dead: false,
      kbx: 0, kby: 0,
    };
    this.list.push(e);
    return e;
  },

  toSearch(e) {
    e.state = 'search'; e.searchT = CONFIG.enemies.searchSeconds; e.bubble = '?'; e.bubbleT = 1.4;
    e.field = e.lastSeen ? World.bfs(G.room, e.lastSeen.x, e.lastSeen.y) : null;
  },

  update(dt) {
    const S = CONFIG.spawning;
    // spawn cycle (every 3 minutes)
    this.cycleT -= dt;
    if (this.cycleT <= 0) { this.cycleT = S.cycleSeconds; const n = this.spawnWave(); if (n && G.time > 5) UI.toast('You hear creatures stirring in the school…', 'info'); }
    // defeated respawn queue (separate 5-minute timer)
    for (const d of this.defeated) d.t -= dt;
    while (this.defeated.length && this.defeated[0].t <= 0) {
      const d = this.defeated.shift();
      if (this.alive() < this.maxAlive()) this.spawnOne(d.type);
    }
    this.list = this.list.filter((e) => !e.dead || e.deathT > 0);

    const room = G.room;
    // shared flow field toward Girpy
    const p = G.player;
    const tile = Math.floor(p.y / T) * room.w + Math.floor(p.x / T);
    this.flowT -= dt;
    if (!room.safe && (tile !== this.flowTile || this.flowT <= 0 || room.gridDirty)) {
      this.flow = World.bfs(room, p.x, p.y); this.flowTile = tile; this.flowT = 0.5;
    }

    for (const e of this.list) {
      if (e.dead) { e.deathT -= dt; continue; }
      e.hurtT = Math.max(0, e.hurtT - dt);
      e.bubbleT = Math.max(0, e.bubbleT - dt);
      e.attackFlash = Math.max(0, e.attackFlash - dt);
      if (e.follow) {
        e.follow.t -= dt;
        if (e.follow.t <= 0) {
          const f = e.follow; e.follow = null;
          if (World.data.rooms[f.room] && !World.data.rooms[f.room].safe) {
            e.room = f.room; e.x = f.x; e.y = f.y; e.state = f.room === G.room.id ? 'chase' : 'wander';
            if (e.room === G.room.id) { e.bubble = '!'; e.bubbleT = 1; Sound.sfx('door'); }
          }
        }
        continue;
      }
      if (e.room === room.id) this.updateActive(e, dt, room);
      else this.updateOffscreen(e, dt);
    }
  },

  updateOffscreen(e, dt) {
    e.hopT -= dt;
    if (e.hopT > 0) return;
    e.hopT = U.rand(CONFIG.enemies.roomHopMin, CONFIG.enemies.roomHopMax);
    const room = World.data.rooms[e.room];
    // creatures like to linger in rooms, so the corridor hub doesn't get crowded
    if (room.type !== 'corridor' && Math.random() < 0.6) return;
    const doors = room.doors.filter((d) => d.to && d.kind === 'door' && !World.data.rooms[d.to].safe && World.data.rooms[d.to].type !== 'arena');
    if (!doors.length) return;
    const d = U.pick(doors);
    const td = World.findDoor(d.toDoor);
    const tr = World.data.rooms[d.to];
    const a = World.arrival(tr, td);
    e.room = tr.id; e.x = a.x; e.y = a.y; e.state = 'wander'; e.target = null;
    if (tr === G.room) { e.bubble = '?'; e.bubbleT = 1; }
  },

  canSee(e, room) {
    const p = G.player;
    if (p.hidden || room.safe || G.state !== 'play') return false;
    const m = this.mods();
    const r = CONFIG.enemies.detectRadius * m.detect * (e.state === 'chase' ? CONFIG.enemies.chaseRadiusFactor : 1);
    const d = Math.hypot(p.x - e.x, p.y - e.y);
    if (d > r) return false;
    return World.lineOfSight(room, e.x, e.y - 10, p.x, p.y - 10);
  },

  updateActive(e, dt, room) {
    const C = CONFIG.enemies, p = G.player, m = this.mods();
    e.attackCd = Math.max(0, e.attackCd - dt);
    e.anim += dt;
    // knockback
    if (Math.abs(e.kbx) + Math.abs(e.kby) > 1) {
      World.move(room, e, e.kbx * dt, e.kby * dt, EHW, EHH, 0);
      e.kbx *= 0.82; e.kby *= 0.82;
    }
    // grab loose forks
    if (!e.fork) {
      for (const f of room.forks) if (!f.taken && Math.hypot(f.x - e.x, f.y - e.y) < 18) {
        f.taken = true; f.t = 240; e.fork = true; e.bubble = '!'; e.bubbleT = 0.8; break;
      }
    }

    const sees = this.canSee(e, room);
    if (sees) {
      e.lastSeen = { x: p.x, y: p.y }; e.lostT = 0;
      if (e.state !== 'chase') {
        e.state = 'chase'; e.bubble = '!'; e.bubbleT = 1.2; Sound.sfx('detect');
        UI.tip('chased', 'You have been spotted! Hold Shift to sprint away, hide in a locker, or fight back.');
      }
    }

    let tx = null, ty = null, speed = 0;
    if (e.state === 'chase') {
      if (!sees) {
        e.lostT += dt;
        if (e.lostT > C.loseSightSeconds || p.hidden) { this.toSearch(e); }
      }
      const d = Math.hypot(p.x - e.x, p.y - e.y);
      speed = (p.sprinting ? C.sprintSpeed : C.walkSpeed) * m.speed;
      if (sees && d < 70) { tx = p.x; ty = p.y; }
      else if (this.flow) {
        const n = World.nextStep(room, this.flow, e.x, e.y);
        if (n) { tx = n.x; ty = n.y; } else if (e.lastSeen) { tx = e.lastSeen.x; ty = e.lastSeen.y; }
      }
      // attack
      if (e.windup > 0) {
        e.windup -= dt; speed *= 0.2;
        if (e.windup <= 0) {
          e.attackFlash = 0.2;
          if (d < C.attackRange + 12 && p.z < 20 && !p.hidden) Player.hurt(e.fork ? C.damageFork : C.damageNoFork, e.x, e.y);
          e.attackCd = C.attackCooldown;
        }
      } else if (d < C.attackRange && e.attackCd <= 0 && !p.hidden && p.z < 30) {
        e.windup = C.attackWindup;
      }
    } else if (e.state === 'search') {
      e.searchT -= dt;
      speed = C.walkSpeed * m.speed * 0.6;
      if (e.field && e.lastSeen && Math.hypot(e.lastSeen.x - e.x, e.lastSeen.y - e.y) > 24) {
        const n = World.nextStep(room, e.field, e.x, e.y);
        if (n) { tx = n.x; ty = n.y; } else { tx = e.lastSeen.x; ty = e.lastSeen.y; }
      } else {
        // look around
        if (!e.target || Math.hypot(e.target.x - e.x, e.target.y - e.y) < 10) {
          e.target = { x: e.x + U.rand(-80, 80), y: e.y + U.rand(-60, 60) };
        }
        tx = e.target.x; ty = e.target.y; speed *= 0.6;
      }
      if (e.searchT <= 0) { e.state = 'wander'; e.target = null; e.field = null; }
    } else {
      // wander
      speed = C.walkSpeed * m.speed * C.wanderSpeedFactor;
      if (!e.target || e.fieldT <= 0 || Math.hypot(e.target.x - e.x, e.target.y - e.y) < 16) {
        const spot = World.randomFreeSpot(room);
        if (spot) { e.target = spot; e.field = World.bfs(room, spot.x, spot.y); e.fieldT = U.rand(6, 12); }
      }
      e.fieldT -= dt;
      if (e.target && e.field) {
        const n = World.nextStep(room, e.field, e.x, e.y);
        if (n && Math.hypot(e.target.x - e.x, e.target.y - e.y) > 40) { tx = n.x; ty = n.y; } else { tx = e.target.x; ty = e.target.y; }
      }
    }

    e.moving = false;
    if (tx != null && speed > 0) {
      const dx = tx - e.x, dy = ty - e.y, dd = Math.hypot(dx, dy);
      if (dd > 2) {
        const ox = e.x, oy = e.y;
        const step = Math.min(dd, speed * dt);
        World.move(room, e, (dx / dd) * step, (dy / dd) * step, EHW, EHH, 0);
        e.moving = true;
        if (Math.abs(dx) > 3) e.face = dx > 0 ? 1 : -1;
        if (Math.hypot(e.x - ox, e.y - oy) < step * 0.2) {
          e.stuckT += dt;
          if (e.stuckT > 0.8) { e.stuckT = 0; e.target = null; e.fieldT = 0; World.unstick(room, e, EHW, EHH); }
        } else e.stuckT = 0;
      }
    }
    // separation
    for (const o of this.list) {
      if (o === e || o.dead || o.room !== e.room) continue;
      const dx = e.x - o.x, dy = e.y - o.y, d = Math.hypot(dx, dy);
      if (d > 0 && d < 24) World.move(room, e, (dx / d) * (24 - d) * 0.3, (dy / d) * (24 - d) * 0.3, EHW, EHH, 0);
    }
  },

  damage(e, amount, sx, sy) {
    e.hp -= amount;
    e.hurtT = 0.18;
    const a = Math.atan2(e.y - sy, e.x - sx);
    e.kbx = Math.cos(a) * 380; e.kby = Math.sin(a) * 380;
    e.windup = 0;
    FX.float(e.x, e.y - 50, '-' + amount, '#fff');
    FX.burst(e.x, e.y - 20, 6, ['#fff', '#ffde3b'], 120);
    if (e.state !== 'chase') { e.state = 'chase'; e.lastSeen = { x: G.player.x, y: G.player.y }; e.bubble = '!'; e.bubbleT = 1; }
    if (e.hp <= 0) this.kill(e);
  },

  kill(e) {
    e.dead = true; e.deathT = 0.01;
    Sound.sfx('enemyDie');
    FX.burst(e.x, e.y - 20, 18, e.type === 'brown' ? ['#8b5a2b', '#b07a43', '#fff'] : ['#d4202f', '#3d3550', '#fff'], 180);
    FX.puff(e.x, e.y - 20);
    G.stats.kills++;
    this.defeated.push({ type: e.type, t: CONFIG.spawning.defeatedRespawnSeconds });
    const drops = [];
    if (Math.random() < CONFIG.enemies.coinDropChance) drops.push({ id: 'coin', n: U.randi(1, 2) + (G.floor > 2 ? 1 : 0) });
    if (Math.random() < CONFIG.enemies.scrapDropChance) { const r = U.weighted(CONFIG.loot[G.floor]); if (r[0] !== 'coin') drops.push({ id: r[0], n: 1 }); }
    if (e.fork && Math.random() < 0.4) drops.push({ id: 'iron', n: 1 });
    if (drops.length) Loot.give(drops, e.x, e.y);
    Player.gainXP(CONFIG.xp.kill);
  },

  // called when Girpy walks through a door: nearby chasers follow (never into safe rooms)
  onPlayerLeave(oldRoom, door, newRoom, arrival) {
    if (newRoom.safe) {
      for (const e of this.list) if (e.room === oldRoom.id && e.state === 'chase') { e.state = 'search'; e.searchT = 3; e.bubble = '?'; e.bubbleT = 1.5; }
      return;
    }
    for (const e of this.list) {
      if (e.dead || e.room !== oldRoom.id || e.state !== 'chase') continue;
      const d = Math.hypot(e.x - door.x, e.y - door.y);
      if (d < CONFIG.enemies.followThroughDoorRange) {
        e.follow = { room: newRoom.id, x: arrival.x + U.rand(-10, 10), y: arrival.y, t: 1 + d / 200 };
      }
    }
  },
};

// ------------------------------------------------------------
// Boss: Giant Baby Dragon
// ------------------------------------------------------------
const Boss = {
  b: null,

  reset() { this.b = null; },

  ensure(room) {
    if (this.b || G.progress.flags.bossDefeated) return;
    const C = CONFIG.boss;
    this.b = {
      x: room.W / 2, y: room.H / 2 - 20, z: 0, vz: 0, hp: C.hp, maxHp: C.hp,
      state: 'sleep', t: 0, face: -1, wing: 0, wingSide: 1, lockAngle: 0, phase: 1,
      hurtT: 0, ring: null, combo: 0, hopTimer: 6, dead: false, scale: 1, spin: 0, hitDone: false,
    };
  },

  phase() { const b = this.b; const r = b.hp / b.maxHp; return r > 0.66 ? 1 : r > 0.33 ? 2 : 3; },

  update(dt) {
    const b = this.b; if (!b || G.room.type !== 'arena') return;
    const C = CONFIG.boss, p = G.player, room = G.room;
    b.t += dt;
    b.hurtT = Math.max(0, b.hurtT - dt);
    const ph = this.phase();
    if (ph !== b.phase && b.state !== 'defeat') {
      b.phase = ph; UI.toast(ph === 2 ? 'The dragon is getting angry!' : 'The dragon is FURIOUS! Jump over its shockwaves!', 'warn');
      Sound.sfx('bossRoar'); G.shake = 10;
    }
    const dx = p.x - b.x, dy = p.y - b.y, d = Math.hypot(dx, dy);
    if (b.state !== 'defeat' && Math.abs(dx) > 10 && b.state !== 'tele' && b.state !== 'swipe') b.face = dx > 0 ? 1 : -1;

    // shockwave ring
    if (b.ring) {
      b.ring.r += b.ring.speed * dt;
      if (!b.ring.hit && Math.abs(Math.hypot(p.x - b.ring.x, p.y - b.ring.y) - b.ring.r) < 16 && p.z < 14 && !p.hidden) {
        b.ring.hit = true; Player.hurt(C.ringDamage, b.ring.x, b.ring.y);
      }
      if (b.ring.r > b.ring.max) b.ring = null;
    }

    switch (b.state) {
      case 'sleep':
        if (b.t > 1.2) { b.state = 'roar'; b.t = 0; Sound.sfx('bossRoar'); G.shake = 12; Sound.playMusic('boss'); UI.tip('boss', 'Watch the wings! When a wing rises, a red zone shows where it will swipe. Dodge, then hit back while it is dizzy.'); }
        break;
      case 'roar':
        if (b.t > 1.4) { b.state = 'chase'; b.t = 0; }
        break;
      case 'chase': {
        const sp = C.speed[ph];
        if (d > 60) {
          b.x += (dx / d) * sp * dt; b.y += (dy / d) * sp * dt;
        }
        b.x = U.clamp(b.x, room.bounds.x1 + 60, room.bounds.x2 - 60);
        b.y = U.clamp(b.y, room.bounds.y1 + 40, room.bounds.y2 - 10);
        b.hopTimer -= dt;
        if (ph >= 2 && b.hopTimer <= 0 && d > 120) { b.state = 'hop'; b.t = 0; b.vz = 520; b.hopTarget = { x: p.x, y: p.y }; b.hopTimer = ph === 3 ? 5 : 9; break; }
        if (d < C.swipeRadius - 10 && b.t > 0.5) this.telegraph(ph);
        break;
      }
      case 'tele':
        b.wing = Math.min(1, b.t / (C.telegraph[ph] * 0.6));
        if (b.t >= C.telegraph[ph]) { b.state = 'swipe'; b.t = 0; b.hitDone = false; Sound.sfx('bossSwipe'); G.shake = 6; }
        break;
      case 'swipe':
        b.wing = Math.max(0, 1 - b.t / 0.22);
        if (!b.hitDone) {
          b.hitDone = true;
          const pd = Math.hypot(p.x - b.x, p.y - (b.y - 30));
          const a = Math.atan2(p.y - (b.y - 30), p.x - b.x);
          if (pd < C.swipeRadius + 10 && U.angleDiff(a, b.lockAngle) < C.swipeAngle && p.z < 40 && !p.hidden) Player.hurt(C.swipeDamage, b.x, b.y);
          FX.slash(b.x, b.y - 30, b.lockAngle, C.swipeRadius);
        }
        if (b.t > 0.25) {
          if (ph >= 2 && b.combo < 1) { b.combo++; this.telegraph(ph, true); }
          else { b.combo = 0; b.state = 'recover'; b.t = 0; }
        }
        break;
      case 'hop':
        b.vz -= 1300 * dt; b.z += b.vz * dt;
        b.x = U.lerp(b.x, b.hopTarget.x, dt * 2.2); b.y = U.lerp(b.y, b.hopTarget.y, dt * 2.2);
        b.x = U.clamp(b.x, room.bounds.x1 + 60, room.bounds.x2 - 60);
        b.y = U.clamp(b.y, room.bounds.y1 + 40, room.bounds.y2 - 10);
        if (b.z <= 0 && b.t > 0.1) {
          b.z = 0; b.vz = 0; Sound.sfx('slam'); G.shake = 16;
          b.ring = { x: b.x, y: b.y, r: 20, speed: 300, max: 520, hit: false };
          FX.burst(b.x, b.y, 24, ['#fff', '#c9b6ff'], 220);
          if (Math.hypot(p.x - b.x, p.y - b.y) < 70 && p.z < 20) Player.hurt(1, b.x, b.y);
          b.state = 'recover'; b.t = 0;
        }
        break;
      case 'recover':
        b.wing = 0;
        if (b.t > C.recover[ph]) { b.state = 'chase'; b.t = 0; }
        break;
      case 'defeat':
        b.spin = Math.sin(b.t * 20) * 0.15 * (1 - Math.min(1, b.t / 2.5));
        b.scale = Math.max(0.05, 1 - Math.max(0, b.t - 1.5) / 1.6);
        if (Math.random() < 0.5) FX.burst(b.x + U.rand(-60, 60), b.y - U.rand(20, 140), 3, ['#ffe14d', '#ff6b8b', '#7af3ff', '#fff'], 200);
        if (b.t > 3.2 && !b.dead) { b.dead = true; Game.victory(); }
        break;
    }
    // body contact
    if (!['sleep', 'defeat', 'roar'].includes(b.state) && b.z < 20 && Math.hypot(p.x - b.x, p.y - b.y) < 46 && p.z < 30) Player.hurt(C.contactDamage, b.x, b.y);
  },

  telegraph(ph, combo) {
    const b = this.b, p = G.player;
    b.state = 'tele'; b.t = combo ? CONFIG.boss.telegraph[ph] * 0.35 : 0;
    b.lockAngle = Math.atan2(p.y - (b.y - 30), p.x - b.x);
    b.wingSide = combo ? -b.wingSide : (p.x < b.x ? -1 : 1);
    b.face = p.x < b.x ? -1 : 1;
    Sound.sfx('bossTele');
  },

  hit(dmg) {
    const b = this.b;
    if (!b || b.state === 'defeat' || b.state === 'sleep') return;
    const mult = b.state === 'recover' ? CONFIG.boss.recoverDamageMult : 1;
    const amt = Math.round(dmg * mult * 10) / 10;
    b.hp -= amt;
    b.hurtT = 0.12;
    FX.float(b.x + U.rand(-30, 30), b.y - 150, '-' + amt + (mult > 1 ? '!' : ''), mult > 1 ? '#ffe14d' : '#fff');
    FX.burst(b.x, b.y - 60, 8, ['#fff', '#57c27a'], 160);
    if (b.hp <= 0) {
      b.hp = 0; b.state = 'defeat'; b.t = 0; b.ring = null;
      Sound.stopMusic(); Sound.sfx('bossRoar'); G.shake = 20;
      setTimeout(() => Sound.sfx('victory'), 1500);
    }
  },

  // warning zone drawn under the dragon during the telegraph
  drawWarning(ctx) {
    const b = this.b; if (!b) return;
    if (b.state === 'tele') {
      const C = CONFIG.boss;
      const a = 0.18 + 0.25 * Math.abs(Math.sin(b.t * 10));
      ctx.save();
      ctx.fillStyle = `rgba(255,40,70,${a})`;
      ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 3; ctx.setLineDash([10, 8]);
      ctx.beginPath(); ctx.moveTo(b.x, b.y - 30);
      ctx.arc(b.x, b.y - 30, C.swipeRadius, b.lockAngle - C.swipeAngle, b.lockAngle + C.swipeAngle);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.restore();
    }
    if (b.state === 'hop' && b.hopTarget) {
      ctx.save(); ctx.strokeStyle = 'rgba(255,60,90,0.8)'; ctx.lineWidth = 3; ctx.setLineDash([8, 6]);
      Art.ell(ctx, b.hopTarget.x, b.hopTarget.y, 70, 28); ctx.stroke(); ctx.restore();
    }
    if (b.ring) {
      ctx.save();
      ctx.strokeStyle = 'rgba(200,180,255,0.9)'; ctx.lineWidth = 8;
      Art.ell(ctx, b.ring.x, b.ring.y, b.ring.r, b.ring.r * 0.45); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 2; ctx.stroke();
      ctx.restore();
    }
  },
};
