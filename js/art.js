'use strict';
// =============================================================
// GURPY — art.js : all procedural artwork, drawn in the style of
// Cassidy's marker drawing: thick wobbly black outlines, flat
// marker colours, chunky cartoon shapes.
// Swap any function here for sprite images later without
// touching the game logic.
// =============================================================

const OL = '#151515'; // marker ink
const FONT = '"Patrick Hand", "Comic Sans MS", "Baloo 2", system-ui';

const Art = {
  iconCache: {},
  urlCache: {},
  wob: 1.6, // how wobbly the hand-drawn lines are

  // deterministic jitter so lines wobble but don't flicker
  jit(x, y) {
    if (!this.wob) return [0, 0];
    const n1 = Math.sin(x * 0.137 + y * 0.291) * 43758.5453;
    const n2 = Math.sin(x * 0.311 + y * 0.173) * 24634.6345;
    return [((n1 - Math.floor(n1)) - 0.5) * this.wob, ((n2 - Math.floor(n2)) - 0.5) * this.wob];
  },
  poly(ctx, pts, closed = true) {
    ctx.beginPath();
    for (let i = 0; i < pts.length; i++) {
      const [px, py] = pts[i];
      const j = this.jit(px, py);
      if (i === 0) ctx.moveTo(px + j[0], py + j[1]); else ctx.lineTo(px + j[0], py + j[1]);
    }
    if (closed) ctx.closePath();
  },
  // wobbly rounded rectangle path
  rr(ctx, x, y, w, h, r) {
    r = Math.max(0, Math.min(r || 0, w / 2, h / 2));
    const pts = [];
    const seg = (x1, y1, x2, y2) => {
      const n = Math.max(1, Math.round(Math.hypot(x2 - x1, y2 - y1) / 14));
      for (let i = 0; i < n; i++) pts.push([x1 + ((x2 - x1) * i) / n, y1 + ((y2 - y1) * i) / n]);
    };
    const arc = (cx, cy, a0) => {
      if (r < 1.5) { pts.push([cx + Math.cos(a0) * r, cy + Math.sin(a0) * r]); return; }
      for (let i = 0; i < 4; i++) { const a = a0 + (i * Math.PI) / 8; pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); }
    };
    seg(x + r, y, x + w - r, y); arc(x + w - r, y + r, -Math.PI / 2);
    seg(x + w, y + r, x + w, y + h - r); arc(x + w - r, y + h - r, 0);
    seg(x + w - r, y + h, x + r, y + h); arc(x + r, y + h - r, Math.PI / 2);
    seg(x, y + h - r, x, y + r); arc(x + r, y + r, Math.PI);
    this.poly(ctx, pts, true);
  },
  // wobbly ellipse path
  ell(ctx, x, y, rx, ry) {
    rx = Math.max(0.1, rx); ry = Math.max(0.1, ry);
    const n = Math.max(12, Math.min(40, Math.round((rx + ry) * 0.8)));
    const pts = [];
    for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; pts.push([x + Math.cos(a) * rx, y + Math.sin(a) * ry]); }
    this.poly(ctx, pts, true);
  },
  fillStroke(ctx, fill, lw = 3, stroke = OL) {
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (lw) { ctx.lineWidth = lw; ctx.strokeStyle = stroke; ctx.stroke(); }
  },
  line(ctx, x1, y1, x2, y2, lw = 3, c = OL) {
    const pts = [];
    const n = Math.max(1, Math.round(Math.hypot(x2 - x1, y2 - y1) / 12));
    for (let i = 0; i <= n; i++) pts.push([x1 + ((x2 - x1) * i) / n, y1 + ((y2 - y1) * i) / n]);
    this.poly(ctx, pts, false);
    ctx.lineWidth = lw; ctx.strokeStyle = c; ctx.lineCap = 'round'; ctx.stroke();
  },
  shadow(ctx, x, y, rx, ry, a = 0.22) {
    ctx.fillStyle = `rgba(40,30,30,${a})`;
    ctx.beginPath(); ctx.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), 0, 0, Math.PI * 2); ctx.fill();
  },
  // marker streaks inside the current path (for a coloured-in look)
  streak(ctx, x, y, w, h, c = 'rgba(0,0,0,0.07)') {
    ctx.save(); ctx.clip();
    ctx.strokeStyle = c; ctx.lineWidth = 3;
    ctx.beginPath();
    for (let k = -h; k < w; k += 7) { ctx.moveTo(x + k, y + h); ctx.lineTo(x + k + h * 0.6, y); }
    ctx.stroke();
    ctx.restore();
  },
  // 3/4-view box: footprint (x,y,w,d), height H
  box(ctx, x, y, w, d, H, top, front, lw = 3) {
    this.rr(ctx, x, y + d - H, w, H, 3); this.fillStroke(ctx, front, lw);
    this.rr(ctx, x, y - H, w, d, 3); this.fillStroke(ctx, top, lw);
  },

  forkColor(tier) { return ['#c9ced6', '#c9ced6', '#e08a4f', '#9aa4ae', '#ffcd38', '#7af3ff'][tier] || '#c9ced6'; },

  // the little fork from the drawing: a stick with three arrow-tipped prongs
  fork(ctx, tier, len = 26) {
    const c = this.forkColor(tier);
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    const prong = (py) => {
      ctx.beginPath(); ctx.moveTo(len - 2, py * 0.6); ctx.lineTo(len + 8, py); ctx.stroke();
    };
    for (const [lw, col] of [[6, OL], [3, c]]) {
      ctx.strokeStyle = col; ctx.lineWidth = lw;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(len, 0); ctx.stroke();
      prong(-6); prong(0); prong(6);
    }
    // arrow tips
    for (const py of [-6, 0, 6]) {
      ctx.beginPath(); ctx.moveTo(len + 13, py); ctx.lineTo(len + 7, py - 3.5); ctx.lineTo(len + 7, py + 3.5); ctx.closePath();
      ctx.fillStyle = c; ctx.fill(); ctx.lineWidth = 1.8; ctx.strokeStyle = OL; ctx.stroke();
    }
    if (tier >= 4) { ctx.fillStyle = '#fff'; ctx.fillRect(len + 4, -2, 2, 2); }
  },

  // any weapon held in the hand (pointing along +x)
  weapon(ctx, id, s = 1) {
    ctx.save(); ctx.scale(s, s);
    if (id && id.startsWith('fork')) this.fork(ctx, CONFIG.weapons[id].tier, 18);
    else if (id === 'kunai') this.kunai(ctx, 0.75);
    else if (id === 'spear') this.spear(ctx, 0.7);
    else if (id === 'cleaver') this.cleaver(ctx, 0.75);
    else if (id === 'battle_axe') this.axe(ctx, 0.7);
    ctx.restore();
  },
  kunai(ctx, s = 1) {
    ctx.save(); ctx.scale(s, s);
    // ring
    ctx.lineWidth = 3; ctx.strokeStyle = OL; ctx.beginPath(); ctx.arc(-2, 0, 5, 0, Math.PI * 2); ctx.stroke();
    // wrapped handle
    this.rr(ctx, 3, -3, 16, 6, 2); this.fillStroke(ctx, '#9aa0a8', 2.5);
    ctx.strokeStyle = OL; ctx.lineWidth = 1.2;
    for (let i = 5; i < 18; i += 3) { ctx.beginPath(); ctx.moveTo(i, -3); ctx.lineTo(i + 2, 3); ctx.stroke(); }
    // diamond blade
    this.poly(ctx, [[19, 0], [26, -6], [40, 0], [26, 6]]); this.fillStroke(ctx, '#d6dbe2', 2.5);
    this.line(ctx, 21, 0, 38, 0, 1.2, '#8a9099');
    ctx.restore();
  },
  spear(ctx, s = 1) {
    ctx.save(); ctx.scale(s, s);
    this.line(ctx, -16, 0, 34, 0, 6); this.line(ctx, -16, 0, 34, 0, 3, '#a0a6ad');
    for (const [x, d] of [[34, 1], [-16, -1]]) {
      this.poly(ctx, [[x, 0], [x + d * 6, -5], [x + d * 16, 0], [x + d * 6, 5]]); this.fillStroke(ctx, '#d6dbe2', 2.5);
    }
    this.rr(ctx, 4, -4, 12, 8, 2); this.fillStroke(ctx, '#7a5a3a', 2);
    ctx.restore();
  },
  cleaver(ctx, s = 1) {
    ctx.save(); ctx.scale(s, s);
    this.rr(ctx, -2, -3, 16, 6, 2); this.fillStroke(ctx, '#8a5a34', 2.5);
    ctx.fillStyle = '#ddd'; ctx.fillRect(3, -1, 2, 2); ctx.fillRect(9, -1, 2, 2);
    this.rr(ctx, 13, -14, 26, 18, 2); this.fillStroke(ctx, '#d6dbe2', 2.8);
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(34, -9, 2.5, 0, Math.PI * 2); ctx.fill(); ctx.lineWidth = 1.5; ctx.strokeStyle = OL; ctx.stroke();
    ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.lineWidth = 1.5;
    for (let i = 17; i < 37; i += 5) { ctx.beginPath(); ctx.moveTo(i, -10); ctx.lineTo(i - 3, 2); ctx.stroke(); }
    ctx.restore();
  },
  axe(ctx, s = 1) {
    ctx.save(); ctx.scale(s, s);
    this.line(ctx, -18, 0, 34, 0, 6); this.line(ctx, -18, 0, 34, 0, 3, '#6b6b6b');
    ctx.strokeStyle = OL; ctx.lineWidth = 1.2;
    for (let i = -14; i < 22; i += 4) { ctx.beginPath(); ctx.moveTo(i, -3); ctx.lineTo(i + 2, 3); ctx.stroke(); }
    ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(-21, 0, 3.5, 0, Math.PI * 2); ctx.stroke();
    // double crescent blades
    for (const d of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(24, d * 3);
      ctx.quadraticCurveTo(22, d * 14, 16, d * 22);
      ctx.quadraticCurveTo(30, d * 16, 40, d * 22);
      ctx.quadraticCurveTo(34, d * 14, 32, d * 3);
      ctx.closePath();
      this.fillStroke(ctx, '#d6dbe2', 2.5);
    }
    this.poly(ctx, [[34, -2], [42, 0], [34, 2]]); this.fillStroke(ctx, '#d6dbe2', 2);
    ctx.restore();
  },

  heart(ctx, x, y, s, fill) {
    const path = () => {
      ctx.beginPath();
      ctx.moveTo(x, y + s * 0.3);
      ctx.bezierCurveTo(x, y, x - s * 0.5, y, x - s * 0.5, y + s * 0.3);
      ctx.bezierCurveTo(x - s * 0.5, y + s * 0.6, x, y + s * 0.8, x, y + s);
      ctx.bezierCurveTo(x, y + s * 0.8, x + s * 0.5, y + s * 0.6, x + s * 0.5, y + s * 0.3);
      ctx.bezierCurveTo(x + s * 0.5, y, x, y, x, y + s * 0.3);
      ctx.closePath();
    };
    path(); ctx.fillStyle = '#ffffff'; ctx.fill();
    if (fill > 0) {
      ctx.save(); path(); ctx.clip();
      ctx.fillStyle = '#e8322f';
      ctx.fillRect(x - s * 0.5, y, s * fill, s);
      ctx.strokeStyle = 'rgba(0,0,0,0.12)'; ctx.lineWidth = 2.5;
      for (let k = -s; k < s; k += 5) { ctx.beginPath(); ctx.moveTo(x - s * 0.5 + k, y + s); ctx.lineTo(x - s * 0.5 + k + s * 0.6, y); ctx.stroke(); }
      ctx.restore();
    }
    path(); ctx.lineWidth = 3; ctx.strokeStyle = OL; ctx.lineJoin = 'round'; ctx.stroke();
  },

  // ---------------------------------------------------------
  // Gurpy — round white head, spiky hair, sleepy eyes, black suit
  // ---------------------------------------------------------
  girpy(ctx, p, time) {
    const { x, y } = p, z = p.z || 0;
    const f = p.face || 1;
    this.shadow(ctx, x, y, 16 * (1 - z / 220), 5.5 * (1 - z / 220));
    ctx.save();
    ctx.translate(x, y - z);
    if (p.invuln > 0 && Math.floor(time * 16) % 2 === 0) ctx.globalAlpha = 0.45;
    const moving = p.moving;
    const t = p.anim;
    const bob = moving ? Math.abs(Math.sin(t * 11)) * 2.2 : Math.sin(time * 2.5) * 0.8;
    const sw = moving ? Math.sin(t * 11) * 3 : 0;
    const blue = '#9fb6cc';

    // red shoes
    for (const s of [-1, 1]) { this.ell(ctx, s * 6 + sw * s, -3, 6.5, 3.8); this.fillStroke(ctx, '#e0302a', 2.5); }
    ctx.translate(0, -bob);
    // legs (black trousers with blue edge lines)
    for (const s of [-1, 1]) {
      this.rr(ctx, s > 0 ? 1 : -10, -14, 9, 11 - (s * sw > 0 ? 1 : 0), 2); this.fillStroke(ctx, '#151515', 2.5);
    }
    // arms (grey-blue stubs)
    const armSwing = moving ? Math.sin(t * 11) * 2 : 0;
    const drawArm = (side, raise) => {
      ctx.save(); ctx.translate(side * 13, -27); ctx.rotate(side * (0.35 + raise));
      this.rr(ctx, -4, 0, 8, 13, 4); this.fillStroke(ctx, blue, 2.5);
      ctx.fillStyle = 'rgba(255,255,255,0.55)'; ctx.fillRect(-1.5, 2, 2, 7);
      ctx.restore();
    };
    drawArm(-f, armSwing * 0.05);
    // jacket
    this.rr(ctx, -12, -32, 24, 21, 6); this.fillStroke(ctx, '#151515', 3);
    // blue lapels, pocket and buttons
    ctx.strokeStyle = blue; ctx.lineWidth = 1.8; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-6, -31); ctx.lineTo(0, -24); ctx.lineTo(6, -31); ctx.stroke();
    this.rr(ctx, -9, -23, 5, 6, 1.5); ctx.strokeStyle = blue; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.fillStyle = blue; ctx.beginPath(); ctx.arc(1, -19, 1.6, 0, 7); ctx.fill(); ctx.beginPath(); ctx.arc(1, -15, 1.6, 0, 7); ctx.fill();
    // red tie
    this.poly(ctx, [[-1.8, -31], [1.8, -31], [2.6, -23], [0, -20], [-2.6, -23]]); this.fillStroke(ctx, '#e0302a', 1.2);

    // big round white head
    const hy = -50;
    // spiky hair lines
    ctx.strokeStyle = OL; ctx.lineWidth = 2.6; ctx.lineCap = 'round';
    for (let i = 0; i < 7; i++) {
      const a = -Math.PI + 0.35 + i * ((Math.PI - 0.7) / 6);
      const wig = Math.sin(time * 3 + i) * 0.03;
      ctx.beginPath(); ctx.moveTo(Math.cos(a) * 17, hy + Math.sin(a) * 17);
      ctx.lineTo(Math.cos(a + wig) * 26, hy + Math.sin(a + wig) * 26); ctx.stroke();
    }
    this.ell(ctx, 0, hy, 18.5, 18); this.fillStroke(ctx, '#fbf7ee', 3);
    // pencil motion lines when running
    if (moving && p.sprinting) {
      ctx.strokeStyle = 'rgba(80,80,80,0.5)'; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.arc(-f * 4, hy, 25, Math.PI * (f > 0 ? 0.6 : -0.4), Math.PI * (f > 0 ? 1.4 : 0.4)); ctx.stroke();
    }
    // sleepy eyes: heavy lid, pale-blue eye, little pupil
    const blink = (Math.floor(time * 10) % 41 === 0) ? 0.15 : 1;
    for (const s of [-1, 1]) {
      const ex = f * 3 + s * 7.5, ey = hy - 2;
      ctx.fillStyle = '#d7ebf6';
      ctx.beginPath(); ctx.ellipse(ex, ey + 1, 5.2, 2.6 * blink, 0, 0, Math.PI * 2); ctx.fill();
      if (blink > 0.5) { ctx.fillStyle = OL; ctx.beginPath(); ctx.arc(ex + f * 2.6 * (s * f > 0 ? 1 : 0.4), ey + 1.3, 1.7, 0, 7); ctx.fill(); }
      this.line(ctx, ex - 6, ey - 0.5, ex + 6, ey - 0.5 + s * f * -0.6, 2.8);
      // little angled brow
      this.line(ctx, ex - 3 * s * f - 2, ey - 7 - (s * f > 0 ? 1 : 0), ex + 3 - 3 * s * f, ey - 7 - (s * f > 0 ? 0 : 1), 2.2);
    }
    // open red mouth + blue drool
    const mo = p.swingT > 0 ? 1.3 : 1;
    this.ell(ctx, f * 2, hy + 9, 4.2 * mo, 4.6 * mo); this.fillStroke(ctx, '#d8322b', 2.2);
    ctx.fillStyle = '#ff8a7a'; ctx.beginPath(); ctx.ellipse(f * 2, hy + 11.5, 2.4, 1.5, 0, 0, 7); ctx.fill();
    const drip = 1 + Math.sin(time * 2) * 0.25;
    ctx.fillStyle = '#3b8de2';
    ctx.beginPath(); ctx.moveTo(f * 2 - 1.2, hy + 13); ctx.quadraticCurveTo(f * 2 - 2.5, hy + 13 + 5 * drip, f * 2, hy + 14 + 5 * drip);
    ctx.quadraticCurveTo(f * 2 + 2.5, hy + 13 + 5 * drip, f * 2 + 1.2, hy + 13); ctx.closePath(); ctx.fill();

    // front arm + weapon
    const aim = p.aimAngle || (f > 0 ? 0 : Math.PI);
    if (p.swingT > 0 || p.weaponId) {
      const sp = p.swingT > 0 ? 1 - p.swingT / 0.16 : 0;
      const swing = p.swingT > 0 ? (-1.1 + sp * 2.2) : 0.5;
      const a = p.swingT > 0 ? aim + swing * (Math.cos(aim) >= 0 ? 1 : -1) : (f > 0 ? 0.6 : Math.PI - 0.6);
      ctx.save(); ctx.translate(f * 10, -26); ctx.rotate(a);
      if (p.weaponId) { ctx.save(); ctx.translate(10, 0); if (Math.cos(a) < 0) ctx.scale(1, -1); this.weapon(ctx, p.weaponId, 1); ctx.restore(); }
      this.rr(ctx, 0, -4, 13, 8, 4); this.fillStroke(ctx, blue, 2.5);
      ctx.restore();
      if (p.swingT > 0) {
        ctx.strokeStyle = 'rgba(20,20,20,0.35)'; ctx.lineWidth = 2; ctx.setLineDash([6, 5]);
        ctx.beginPath(); ctx.arc(0, -22, 42, aim - 1.0, aim + 1.0); ctx.stroke(); ctx.setLineDash([]);
      }
    } else {
      drawArm(f, -armSwing * 0.05);
    }
    if (p.carrying) {
      this.rr(ctx, -16, -82, 32, 14, 7); this.fillStroke(ctx, p.carrying.color || '#3f7fd1');
    }
    ctx.restore();
  },

  // ---------------------------------------------------------
  // Enemies
  // ---------------------------------------------------------
  enemy(ctx, e, time) {
    const { x, y } = e;
    this.shadow(ctx, x, y, 15, 5.5);
    ctx.save(); ctx.translate(x, y);
    const f = e.face || 1;
    const t = e.anim;
    const hop = Math.abs(Math.sin(t * 9)) * (e.moving ? 3 : 1);
    if (e.hurtT > 0) ctx.translate(Math.sin(time * 80) * 2, 0);
    ctx.translate(0, -hop);
    if (e.type === 'brown') this.brown(ctx, e, f, time); else this.red(ctx, e, f, time);
    if (e.fork) {
      ctx.save();
      const wind = e.windup > 0 ? -0.9 : (e.attackFlash > 0 ? 0.9 : 0.2);
      ctx.translate(f * 14, -16); ctx.rotate(f > 0 ? wind : Math.PI - wind);
      if (f < 0) ctx.scale(1, -1);
      this.fork(ctx, 1, 14);
      ctx.restore();
    }
    ctx.restore();
    if (e.bubbleT > 0) {
      const by = y - 74 - hop;
      ctx.save();
      ctx.globalAlpha = Math.min(1, e.bubbleT * 3);
      this.rr(ctx, x - 11, by - 13, 22, 22, 8); this.fillStroke(ctx, e.bubble === '!' ? '#ffe04a' : '#ffffff', 2.5);
      ctx.fillStyle = OL; ctx.font = `bold 18px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(e.bubble, x, by - 1);
      ctx.restore();
    }
    if (e.hp < e.maxHp) {
      const w = 30, hpw = (e.hp / e.maxHp) * w;
      this.rr(ctx, x - w / 2 - 1, y - 62, w + 2, 6, 2); this.fillStroke(ctx, '#fff', 2);
      ctx.fillStyle = '#e8322f'; ctx.fillRect(x - w / 2, y - 61, hpw, 4);
    }
  },

  // shaggy brown monster with a big zig-zag grin
  brown(ctx, e, f, time) {
    const hurt = e.hurtT > 0;
    const body = hurt ? '#ffffff' : '#8a4b1f';
    // shaggy outline: rounded top, two pointy ears, drippy fur bottom
    const pts = [];
    const sh = Math.sin(time * 8 + e.id) * 1.2;
    pts.push([-17, -6], [-18, -20], [-15, -30], [-17, -40], [-9, -34], [-3, -36], [3, -36], [9, -34], [17, -40], [15, -30], [18, -20], [17, -6]);
    // fur drips along the bottom
    for (let i = 0; i <= 6; i++) {
      const xx = 17 - i * (34 / 6);
      pts.push([xx, i % 2 ? 2 + sh : -4]);
    }
    this.poly(ctx, pts, true); this.fillStroke(ctx, body, 3);
    if (!hurt) {
      this.poly(ctx, pts, true);
      this.streak(ctx, -20, -42, 40, 46, 'rgba(60,25,5,0.25)');
    }
    // fuzzy fur ticks on top
    ctx.strokeStyle = OL; ctx.lineWidth = 1.6;
    for (let i = -10; i <= 10; i += 5) { ctx.beginPath(); ctx.moveTo(i, -35); ctx.lineTo(i + 1.5, -39); ctx.stroke(); }
    // tiny eyes
    ctx.fillStyle = e.state === 'chase' ? '#e0141e' : OL;
    ctx.beginPath(); ctx.arc(f * 3 - 6, -27, 2, 0, 7); ctx.fill(); ctx.beginPath(); ctx.arc(f * 3 + 6, -27, 2, 0, 7); ctx.fill();
    if (e.state === 'chase') { this.line(ctx, f * 3 - 10, -32, f * 3 - 3, -29, 2); this.line(ctx, f * 3 + 10, -32, f * 3 + 3, -29, 2); }
    // big grin
    const open = e.windup > 0 ? 7 : 3 + Math.sin(time * 6) * 1;
    this.rr(ctx, f * 1 - 11, -22, 22, 9 + open, 5); this.fillStroke(ctx, '#2a0c08', 2.5);
    ctx.fillStyle = '#fff'; ctx.strokeStyle = OL; ctx.lineWidth = 1;
    ctx.beginPath();
    for (let i = 0; i <= 6; i++) { const tx = f * 1 - 10 + i * (20 / 6); ctx.lineTo(tx, i % 2 ? -16 : -21); }
    ctx.lineTo(f * 1 + 10, -21); ctx.closePath(); ctx.fill(); ctx.stroke();
    const by = -13 + open;
    ctx.beginPath();
    for (let i = 0; i <= 6; i++) { const tx = f * 1 - 10 + i * (20 / 6); ctx.lineTo(tx, i % 2 ? by - 5 : by); }
    ctx.lineTo(f * 1 + 10, by); ctx.closePath(); ctx.fill(); ctx.stroke();
  },

  // hooded creature: tall curly red hood, white skull face, red cape
  red(ctx, e, f, time) {
    const hurt = e.hurtT > 0;
    const red = hurt ? '#ffffff' : '#d8322b';
    const flap = Math.sin(time * 7 + e.id) * 3;
    // little white legs
    this.line(ctx, -4, -10, -5, -1, 3.5); this.line(ctx, 4, -10, 5, -1, 3.5);
    this.line(ctx, -4, -10, -5, -1, 1.6, '#fff'); this.line(ctx, 4, -10, 5, -1, 1.6, '#fff');
    // cape (drapes to a point)
    this.poly(ctx, [[-10, -30], [10, -30], [13 + flap * 0.3, -14], [8, -6], [-6 - flap, -2], [-16 - f * 3 - flap, -8], [-12, -18]]);
    this.fillStroke(ctx, red, 3);
    if (!hurt) { this.poly(ctx, [[-10, -30], [10, -30], [13, -14], [8, -6], [-6, -2], [-16, -8], [-12, -18]]); this.streak(ctx, -20, -32, 36, 32, 'rgba(90,0,0,0.22)'); }
    // tall hood that curls up like a flame
    const sway = Math.sin(time * 3 + e.id) * 2;
    ctx.beginPath();
    ctx.moveTo(-13, -30);
    ctx.quadraticCurveTo(-15, -50, -6, -60);
    ctx.quadraticCurveTo(0 + sway, -70, -1 + sway, -78);
    ctx.quadraticCurveTo(10 + sway, -74, 8 + sway, -64);
    ctx.quadraticCurveTo(15, -52, 13, -30);
    ctx.closePath();
    this.fillStroke(ctx, red, 3);
    // floating dot above the tip
    ctx.fillStyle = OL; ctx.beginPath(); ctx.arc(4 + sway, -86 + Math.sin(time * 4) * 1.5, 2.6, 0, 7); ctx.fill();
    // white skull face
    this.ell(ctx, f * 1, -42, 9.5, 10.5); this.fillStroke(ctx, hurt ? '#fff' : '#fbf7ee', 2.8);
    // grey cheek shading
    ctx.fillStyle = 'rgba(120,120,130,0.35)';
    ctx.beginPath(); ctx.ellipse(f * 1 - 6, -37, 3, 2.2, 0, 0, 7); ctx.fill(); ctx.beginPath(); ctx.ellipse(f * 1 + 6, -37, 3, 2.2, 0, 0, 7); ctx.fill();
    // big black eyes
    for (const s of [-1, 1]) {
      ctx.fillStyle = OL; ctx.beginPath(); ctx.ellipse(f * 2 + s * 4, -44, 3.6, 4.3, 0, 0, 7); ctx.fill();
      ctx.fillStyle = e.state === 'chase' ? '#ff4040' : '#fff';
      ctx.beginPath(); ctx.arc(f * 2 + s * 4 + 1, -45.5, 1.1, 0, 7); ctx.fill();
    }
  },

  // ---------------------------------------------------------
  // Giant baby dragon (boss)
  // ---------------------------------------------------------
  dragon(ctx, b, time) {
    const { x, y } = b;
    const z = b.z || 0;
    const sc = b.scale == null ? 1 : b.scale;
    this.shadow(ctx, x, y, 80 * sc * (1 - z / 400), 22 * sc * (1 - z / 400), 0.3);
    ctx.save();
    ctx.translate(x, y - z);
    ctx.scale(sc, sc);
    if (b.spin) ctx.rotate(b.spin);
    const f = b.face || 1;
    const breathe = Math.sin(time * 3) * 2;
    const flash = b.hurtT > 0;
    const body = flash ? '#ffffff' : '#5cc46a';
    const dark = '#2f8a45';
    const drawWing = (side) => {
      const raise = b.wingSide === side ? b.wing : 0;
      ctx.save();
      ctx.translate(side * 44, -92);
      ctx.rotate(side * (-0.25 - raise * 1.0));
      ctx.scale(side, 1);
      this.poly(ctx, [[0, 0], [70, -48], [98, -10], [80, 18], [70, 6], [58, 26], [46, 12], [30, 30]]);
      this.fillStroke(ctx, flash ? '#fff' : '#9a6be0', 3.5);
      ctx.strokeStyle = OL; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(4, 0); ctx.lineTo(80, 18); ctx.moveTo(4, 0); ctx.lineTo(58, 26); ctx.moveTo(4, 0); ctx.lineTo(30, 30); ctx.stroke();
      for (const [cx, cy] of [[70, -48], [98, -10]]) {
        this.poly(ctx, [[cx - 4, cy], [cx + 10, cy - 10], [cx + 3, cy + 4]]); this.fillStroke(ctx, '#ffffff', 2.2);
      }
      ctx.restore();
    };
    drawWing(-1); drawWing(1);
    // tail
    this.poly(ctx, [[-f * 30, -20], [-f * 70, -18], [-f * 92, -30], [-f * 98, -46], [-f * 82, -24], [-f * 60, -6], [-f * 34, -6]]);
    this.fillStroke(ctx, body, 3);
    for (const s of [-1, 1]) { this.ell(ctx, s * 30, -6, 20, 10); this.fillStroke(ctx, dark, 3); }
    this.ell(ctx, 0, -50 + breathe * 0.5, 52, 48); this.fillStroke(ctx, body, 3.5);
    if (!flash) { this.ell(ctx, 0, -50, 52, 48); this.streak(ctx, -52, -98, 104, 96, 'rgba(0,60,20,0.12)'); }
    this.ell(ctx, f * 6, -42, 32, 32); this.fillStroke(ctx, flash ? '#fff' : '#ffe58a', 2.5);
    ctx.strokeStyle = '#c9a23a'; ctx.lineWidth = 2;
    for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(f * 6, -68 + i * 14, 26 - Math.abs(i - 1.5) * 4, 0.3, Math.PI - 0.3); ctx.stroke(); }
    for (const s of [-1, 1]) { this.ell(ctx, s * 34 + f * 8, -46, 9, 7); this.fillStroke(ctx, body, 2.5); }
    const hx = f * 18, hy = -112 + breathe;
    for (const s of [-1, 1]) { this.poly(ctx, [[hx + s * 16, hy - 22], [hx + s * 26, hy - 46], [hx + s * 6, hy - 28]]); this.fillStroke(ctx, '#fff1c7', 2.5); }
    this.ell(ctx, hx, hy, 40, 33); this.fillStroke(ctx, body, 3.5);
    this.ell(ctx, hx + f * 22, hy + 10, 22, 15); this.fillStroke(ctx, body, 3);
    ctx.fillStyle = OL; ctx.beginPath(); ctx.arc(hx + f * 32, hy + 6, 2.5, 0, 7); ctx.fill(); ctx.beginPath(); ctx.arc(hx + f * 22, hy + 5, 2.5, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(255,120,150,0.55)'; ctx.beginPath(); ctx.ellipse(hx - f * 14, hy + 12, 8, 5, 0, 0, 7); ctx.fill();
    const angry = b.state === 'tele' || b.state === 'swipe';
    const dizzy = b.state === 'recover';
    for (const s of [-1, 1]) {
      const ex = hx + f * 4 + s * 15, ey = hy - 6;
      this.ell(ctx, ex, ey, 10, 12); this.fillStroke(ctx, '#fff', 2.8);
      if (dizzy) {
        ctx.strokeStyle = '#333'; ctx.lineWidth = 2; ctx.beginPath();
        for (let a = 0; a < 10; a += 0.5) { const r = a * 0.8; const px = ex + Math.cos(a + time * 8) * r, py = ey + Math.sin(a + time * 8) * r; a === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py); }
        ctx.stroke();
      } else {
        ctx.fillStyle = angry ? '#c0112a' : OL; ctx.beginPath(); ctx.ellipse(ex + f * 3, ey + 2, 5.5, 7, 0, 0, 7); ctx.fill();
        ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(ex + f, ey - 2, 2.2, 0, 7); ctx.fill();
      }
      if (angry) this.line(ctx, ex - 10, ey - 16 + (s * f > 0 ? 4 : 0), ex + 10, ey - 16 + (s * f > 0 ? 0 : 4), 3);
    }
    if (b.state === 'roar' || angry) { this.ell(ctx, hx + f * 16, hy + 20, 9, 7); this.fillStroke(ctx, '#5a0f1a', 2.5); }
    else { ctx.strokeStyle = OL; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(hx + f * 16, hy + 16, 8, 0.2, Math.PI - 0.2); ctx.stroke(); }
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(hx + f * 12, hy + 18); ctx.lineTo(hx + f * 17, hy + 18); ctx.lineTo(hx + f * 14.5, hy + 23); ctx.closePath(); ctx.fill();
    if (dizzy) for (let i = 0; i < 3; i++) { const a = time * 4 + i * 2.1; this.star(ctx, hx + Math.cos(a) * 34, hy - 40 + Math.sin(a) * 8, 6, '#ffe04a'); }
    ctx.restore();
  },

  star(ctx, x, y, r, c) {
    const pts = [];
    for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5; const rr = i % 2 ? r * 0.45 : r; pts.push([x + Math.cos(a) * rr, y + Math.sin(a) * rr]); }
    this.poly(ctx, pts); this.fillStroke(ctx, c, 1.8);
  },

  padlock(ctx, x, y, s = 1) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    ctx.strokeStyle = OL; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(0, -5, 4.5, Math.PI, 0); ctx.stroke();
    this.rr(ctx, -6.5, -5, 13, 11, 2); this.fillStroke(ctx, '#e3b52a', 2.2);
    ctx.fillStyle = OL; ctx.fillRect(-1, -2, 2, 4);
    ctx.restore();
  },

  // ---------------------------------------------------------
  // Objects / furniture
  // ---------------------------------------------------------
  object(ctx, o, pal, time) {
    const { x, y, w, h } = o;
    switch (o.type) {
      case 'desk': {
        this.line(ctx, x + 6, y + h - 22, x + 6, y + h, 4); this.line(ctx, x + w - 6, y + h - 22, x + w - 6, y + h, 4);
        this.box(ctx, x, y, w, h, 24, '#f4c26b', '#d8913f');
        if (o.paper) { ctx.save(); ctx.translate(x + w * 0.4, y - 14); ctx.rotate(0.2); this.rr(ctx, -7, -5, 14, 10, 1); this.fillStroke(ctx, '#fff', 1.5); ctx.restore(); }
        break;
      }
      case 'teacherdesk':
        this.box(ctx, x, y, w, h, 30, '#e8a55a', '#b8702f');
        this.rr(ctx, x + w / 2 - 10, y + h - 22, 20, 14, 3); this.fillStroke(ctx, '#8a4f22', 2);
        this.ell(ctx, x + w - 14, y - 22, 5, 5); this.fillStroke(ctx, '#e0302a', 2);
        // little globe
        this.line(ctx, x + 14, y - 30, x + 14, y - 38, 2.5);
        this.ell(ctx, x + 14, y - 46, 8, 8); this.fillStroke(ctx, '#5bb0f0', 2.2);
        ctx.fillStyle = '#5cbf60'; ctx.beginPath(); ctx.ellipse(x + 12, y - 48, 3.5, 2.5, 0.5, 0, 7); ctx.fill();
        break;
      case 'locker': {
        const H = 80;
        this.box(ctx, x, y, w, h, H, '#c7cdd3', o.color || '#9aa6b1');
        const fy = y + h - H;
        ctx.strokeStyle = OL; ctx.lineWidth = 2;
        for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(x + 8, fy + 10 + i * 5); ctx.lineTo(x + w - 8, fy + 10 + i * 5); ctx.stroke(); }
        this.padlock(ctx, x + w - 10, fy + H / 2 + 4, 0.8);
        if (o.occupied) {
          ctx.fillStyle = '#fff';
          ctx.beginPath(); ctx.ellipse(x + w / 2 - 5, fy + 15, 3, 2, 0, 0, 7); ctx.fill();
          ctx.beginPath(); ctx.ellipse(x + w / 2 + 5, fy + 15, 3, 2, 0, 0, 7); ctx.fill();
        }
        break;
      }
      case 'vending': {
        const H = 92;
        this.box(ctx, x, y, w, h, H, '#d8322b', '#e9554a');
        const fy = y + h - H;
        this.rr(ctx, x + 6, fy + 8, w - 22, H - 26, 3); this.fillStroke(ctx, '#d4f0ff', 2.5);
        const cols = ['#ffe04a', '#ff8a3d', '#5cbf60', '#ff5fa2', '#5bb0f0'];
        for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) {
          this.rr(ctx, x + 10 + c * ((w - 30) / 3), fy + 13 + r * 15, (w - 36) / 3, 10, 2); this.fillStroke(ctx, cols[(r * 3 + c) % cols.length], 1.5);
        }
        this.rr(ctx, x + w - 13, fy + 16, 6, 10, 1); this.fillStroke(ctx, '#333', 1.5);
        this.rr(ctx, x + 10, y + h - 14, w - 30, 8, 1); this.fillStroke(ctx, '#333', 1.5);
        break;
      }
      case 'table':
        this.line(ctx, x + 10, y + h - 20, x + 10, y + h, 4); this.line(ctx, x + w - 10, y + h - 20, x + w - 10, y + h, 4);
        this.box(ctx, x, y, w, h, 22, '#ffffff', '#cfcac0');
        if (o.trays) for (let i = 0; i < 3; i++) { this.rr(ctx, x + 14 + i * (w / 3), y - 18, 24, 14, 3); this.fillStroke(ctx, '#ff8a3d', 2); }
        break;
      case 'bookshelf': {
        const H = 84;
        this.box(ctx, x, y, w, h, H, '#c48a52', '#9c6633');
        const fy = y + h - H;
        const bc = ['#e0302a', '#3f7fd1', '#ffe04a', '#5cbf60', '#a05bd6', '#ff8a3d', '#c2337a'];
        for (let r = 0; r < 3; r++) {
          this.line(ctx, x + 4, fy + 8 + r * 24 + 19, x + w - 4, fy + 8 + r * 24 + 19, 2.5);
          for (let i = 0; i < Math.floor((w - 10) / 9); i++) {
            ctx.fillStyle = bc[(i * 5 + r * 3 + (o.seed || 0)) % bc.length];
            ctx.fillRect(x + 6 + i * 9, fy + 8 + r * 24 + (i % 3), 7, 18 - (i % 3));
            ctx.strokeStyle = OL; ctx.lineWidth = 1; ctx.strokeRect(x + 6 + i * 9, fy + 8 + r * 24 + (i % 3), 7, 18 - (i % 3));
          }
        }
        break;
      }
      case 'crate':
        this.box(ctx, x, y, w, h, 34, '#e0b070', '#c48f4a');
        this.line(ctx, x + 4, y + h - 31, x + w - 4, y + h - 3, 2.5); this.line(ctx, x + w - 4, y + h - 31, x + 4, y + h - 3, 2.5);
        break;
      case 'shelf': {
        const H = 70;
        this.box(ctx, x, y, w, h, H, '#c0c6cc', '#9aa1a8');
        const fy = y + h - H;
        for (let r = 0; r < 3; r++) {
          this.line(ctx, x + 3, fy + 20 + r * 20, x + w - 3, fy + 20 + r * 20, 2.5);
          for (let i = 0; i < 3; i++) { this.rr(ctx, x + 6 + (i * (w - 12)) / 3, fy + 8 + r * 20, (w - 18) / 3, 11, 1); this.fillStroke(ctx, ['#e0b070', '#ffffff', '#e9554a'][(i + r) % 3], 1.5); }
        }
        break;
      }
      case 'plant':
        this.rr(ctx, x + 4, y - 6, w - 8, h + 6, 4); this.fillStroke(ctx, '#e07a3a');
        for (let i = 0; i < 5; i++) {
          const a = -Math.PI / 2 + (i - 2) * 0.5 + Math.sin(time * 1.5 + i) * 0.05;
          ctx.save(); ctx.translate(x + w / 2, y - 6); ctx.rotate(a);
          this.ell(ctx, 16, 0, 16, 6); this.fillStroke(ctx, i % 2 ? '#5cbf60' : '#3f9a4a', 2.2);
          ctx.restore();
        }
        break;
      case 'bench':
        this.line(ctx, x + 8, y + h - 12, x + 8, y + h, 4); this.line(ctx, x + w - 8, y + h - 12, x + w - 8, y + h, 4);
        this.box(ctx, x, y, w, h, 14, '#e8b672', '#c48f4a');
        break;
      case 'trash':
        this.rr(ctx, x, y - 26, w, h + 26, 5); this.fillStroke(ctx, '#aab4bc');
        this.ell(ctx, x + w / 2, y - 26, w / 2 + 2, 5); this.fillStroke(ctx, '#8a949c', 2.5);
        break;
      case 'radiator':
        this.box(ctx, x, y, w, h, 36, '#c7cdd3', '#a8b0b8');
        for (let i = 6; i < w - 4; i += 8) this.line(ctx, x + i, y + h - 32, x + i, y + h - 6, 2);
        break;
      case 'toybox':
        this.box(ctx, x, y, w, h, 26, '#5bb0f0', '#3f7fd1');
        this.star(ctx, x + w / 2, y + h - 13, 7, '#ffe04a');
        this.ell(ctx, x + 10, y - 30, 7, 7); this.fillStroke(ctx, '#e0302a', 2);
        break;
      case 'bleachers': {
        const steps = 3;
        for (let i = 0; i < steps; i++) this.box(ctx, x, y + i * (h / steps), w, h / steps, 18 * (steps - i), i % 2 ? '#5bb0f0' : '#7cc4f5', '#3f7fd1');
        break;
      }
      case 'mat':
        this.rr(ctx, x, y, w, h, 6); this.fillStroke(ctx, '#5bb0f0', 2.5);
        this.line(ctx, x + w / 2, y + 4, x + w / 2, y + h - 4, 2);
        break;
      case 'xmastree': {
        this.rr(ctx, x + w / 2 - 6, y - 6, 12, h + 6, 2); this.fillStroke(ctx, '#8a4f22', 2.5);
        for (let i = 0; i < 3; i++) {
          const ty = y - 18 - i * 26, tw = w * (1 - i * 0.22);
          this.poly(ctx, [[x + w / 2 - tw / 2, ty], [x + w / 2 + tw / 2, ty], [x + w / 2, ty - 42]]);
          this.fillStroke(ctx, '#3f9a4a');
        }
        const bc = ['#e0302a', '#ffe04a', '#5bb0f0', '#fff'];
        for (let i = 0; i < 9; i++) {
          const on = Math.floor(time * 2 + i) % 3 !== 0;
          ctx.fillStyle = on ? bc[i % 4] : '#777';
          ctx.beginPath(); ctx.arc(x + w / 2 + Math.sin(i * 2.3) * (w * 0.32 - i * 2), y - 22 - i * 9, 3.5, 0, 7); ctx.fill();
        }
        this.star(ctx, x + w / 2, y - 98, 9, '#ffe04a');
        break;
      }
      case 'present':
        this.box(ctx, x, y, w, h, 24, o.color2 || '#ff8aa8', o.color || '#e0302a');
        ctx.fillStyle = '#ffe04a'; ctx.fillRect(x + w / 2 - 3, y - 24, 6, h + 24);
        break;
      case 'catstatue': {
        const cx = x + w / 2;
        this.rr(ctx, x, y - 6, w, h + 6, 4); this.fillStroke(ctx, '#8a7d95');
        this.ell(ctx, cx, y - 26, 16, 20); this.fillStroke(ctx, '#151515');
        this.ell(ctx, cx, y - 54, 13, 12); this.fillStroke(ctx, '#151515');
        for (const s of [-1, 1]) {
          this.poly(ctx, [[cx + s * 4, y - 62], [cx + s * 12, y - 74], [cx + s * 13, y - 56]]); this.fillStroke(ctx, '#151515', 2);
          ctx.fillStyle = pal.trim; ctx.beginPath(); ctx.ellipse(cx + s * 5, y - 55, 3, 3.5, 0, 0, 7); ctx.fill();
          ctx.fillStyle = '#000'; ctx.fillRect(cx + s * 5 - 0.7, y - 58, 1.4, 6);
        }
        ctx.strokeStyle = '#151515'; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.moveTo(cx + 14, y - 12); ctx.quadraticCurveTo(cx + 28, y - 20, cx + 22, y - 40); ctx.stroke();
        break;
      }
      case 'sleepingbag': {
        const c = o.color || '#3f7fd1';
        this.rr(ctx, x, y, w, h, 10); this.fillStroke(ctx, c);
        this.rr(ctx, x, y, w, h, 10); this.streak(ctx, x, y, w, h, 'rgba(0,0,0,0.12)');
        this.rr(ctx, x + 4, y + 4, w * 0.24, h - 8, 6); this.fillStroke(ctx, '#ffffff', 2.2);
        this.line(ctx, x + w * 0.32, y + h / 2, x + w - 6, y + h / 2, 2);
        break;
      }
      case 'shopbag': {
        const lift = o.lift || 0;
        ctx.save(); ctx.translate(x + w / 2, y - lift + h);
        const bob = Math.sin(time * 3) * 1;
        this.rr(ctx, -12, -26 + bob, 24, 26, 3); this.fillStroke(ctx, '#e8c48a');
        ctx.strokeStyle = OL; ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.arc(0, -26 + bob, 7, Math.PI, 0); ctx.stroke();
        ctx.fillStyle = '#2e8f46'; ctx.font = `bold 17px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('$', 0, -12 + bob);
        ctx.restore();
        break;
      }
      case 'crafting_table':
        this.line(ctx, x + 6, y + h - 26, x + 6, y + h, 4); this.line(ctx, x + w - 6, y + h - 26, x + w - 6, y + h, 4);
        this.box(ctx, x, y, w, h, 30, '#e0a560', '#b8783a');
        ctx.strokeStyle = OL; ctx.lineWidth = 1.5;
        for (let i = 1; i < 3; i++) {
          ctx.beginPath(); ctx.moveTo(x + (w * i) / 3, y - 30); ctx.lineTo(x + (w * i) / 3, y + h - 30); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(x, y - 30 + (h * i) / 3); ctx.lineTo(x + w, y - 30 + (h * i) / 3); ctx.stroke();
        }
        ctx.save(); ctx.translate(x + w * 0.65, y - 18); ctx.rotate(-0.5);
        this.rr(ctx, -2, -2, 18, 4, 1); this.fillStroke(ctx, '#8a5a34', 1.5); this.rr(ctx, 14, -6, 6, 12, 1); this.fillStroke(ctx, '#c7cdd3', 1.5);
        ctx.restore();
        break;
      case 'hideout': {
        this.box(ctx, x, y, w, h, 46, '#e3bb80', '#c99d5e');
        this.rr(ctx, x + w / 2 - 12, y + h - 30, 24, 28, 6); this.fillStroke(ctx, o.occupied ? '#151515' : '#5a3f22', 2.5);
        if (o.occupied) { ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(x + w / 2 - 4, y + h - 20, 2.5, 3, 0, 0, 7); ctx.fill(); ctx.beginPath(); ctx.ellipse(x + w / 2 + 4, y + h - 20, 2.5, 3, 0, 0, 7); ctx.fill(); }
        this.line(ctx, x, y - 46, x - 8, y - 56, 2.5); this.line(ctx, x + w, y - 46, x + w + 8, y - 56, 2.5);
        break;
      }
      case 'nook': {
        ctx.fillStyle = '#0c0812';
        ctx.beginPath(); ctx.moveTo(x, y + h); ctx.lineTo(x + w, y + h); ctx.lineTo(x + w, y + h - 70); ctx.closePath(); ctx.fill();
        const steps = 6;
        for (let i = 0; i < steps; i++) {
          const sx = x + (w / steps) * i, sh = ((i + 1) / steps) * 70;
          this.rr(ctx, sx, y + h - sh - 8, w / steps + 1, 10, 2); this.fillStroke(ctx, '#b7a8c6', 2.2);
        }
        if (o.occupied) { ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(x + w - 24, y + h - 14, 2.5, 3, 0, 0, 7); ctx.fill(); ctx.beginPath(); ctx.ellipse(x + w - 16, y + h - 14, 2.5, 3, 0, 0, 7); ctx.fill(); }
        else { ctx.fillStyle = pal.trim; ctx.beginPath(); ctx.arc(x + w - 22, y + h - 16, 2, 0, 7); ctx.fill(); }
        break;
      }
      case 'loosefork':
        ctx.save(); ctx.translate(x + w / 2 - 10, y + h / 2); ctx.rotate(o.rot || 0.3);
        this.fork(ctx, 1, 10);
        ctx.restore();
        break;
      case 'pillar':
        this.box(ctx, x, y, w, h, 90, '#8a7d95', '#6b5f78');
        ctx.fillStyle = pal.trim; ctx.fillRect(x + 2, y + h - 60, w - 4, 4);
        break;
      default:
        this.box(ctx, x, y, w, h, 20, '#ccc', '#aaa');
    }
  },

  digSpot(ctx, s, time) {
    if (s.cd > 0) {
      ctx.fillStyle = 'rgba(70,45,25,0.5)'; ctx.beginPath(); ctx.ellipse(s.x, s.y, 14, 7, 0, 0, 7); ctx.fill();
      ctx.strokeStyle = 'rgba(21,21,21,0.5)'; ctx.lineWidth = 1.5; ctx.stroke();
      return;
    }
    ctx.save();
    // pencil-drawn X mark
    this.line(ctx, s.x - 9, s.y - 5, s.x + 9, s.y + 5, 2.6, '#7a4a22');
    this.line(ctx, s.x + 9, s.y - 5, s.x - 9, s.y + 5, 2.6, '#7a4a22');
    const tw = (Math.sin(time * 4 + s.x) + 1) / 2;
    ctx.globalAlpha = 0.5 + tw * 0.5;
    this.sparkle(ctx, s.x + 10, s.y - 10, 3 + tw * 3);
    ctx.restore();
  },

  sparkle(ctx, x, y, r) {
    ctx.beginPath();
    ctx.moveTo(x, y - r); ctx.lineTo(x + r * 0.25, y - r * 0.25); ctx.lineTo(x + r, y); ctx.lineTo(x + r * 0.25, y + r * 0.25);
    ctx.lineTo(x, y + r); ctx.lineTo(x - r * 0.25, y + r * 0.25); ctx.lineTo(x - r, y); ctx.lineTo(x - r * 0.25, y - r * 0.25);
    ctx.closePath(); ctx.fillStyle = '#ffe04a'; ctx.fill(); ctx.lineWidth = 1.2; ctx.strokeStyle = OL; ctx.stroke();
  },

  pickup(ctx, pk, time) {
    const bob = Math.sin(time * 4 + pk.x) * 3;
    this.shadow(ctx, pk.x, pk.y, 10, 4, 0.2);
    this.drawIcon(ctx, pk.id, pk.x, pk.y - 14 + bob, 28);
    this.sparkle(ctx, pk.x + 12, pk.y - 26 + bob, 3 + Math.abs(Math.sin(time * 3)) * 2);
  },

  // ---------------------------------------------------------
  // Doors
  // ---------------------------------------------------------
  door(ctx, d, room, pal, locked, time) {
    if (d.side === 'top') {
      const w = T * 1.6, H = 72, x = d.x - w / 2, y = 2 * T - H;
      if (d.kind === 'stairs' || d.kind === 'boss') {
        this.rr(ctx, x, y, w, H, 2); this.fillStroke(ctx, d.kind === 'boss' ? '#a8162c' : '#2a2030', 3);
        if (d.kind === 'stairs') {
          for (let i = 0; i < 5; i++) { this.rr(ctx, x + 6 + i * 4, y + H - 12 - i * 13, w - 12 - i * 8, 11, 1); this.fillStroke(ctx, i % 2 ? '#c9bcd6' : '#e3d9ec', 1.8); }
        } else {
          ctx.fillStyle = '#ffe04a'; ctx.font = `bold 34px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText('!', d.x, y + H / 2);
        }
        if (locked) {
          for (let i = 1; i < 5; i++) this.line(ctx, x + (w * i) / 5, y + 2, x + (w * i) / 5, y + H - 2, 3, '#555');
          this.padlock(ctx, d.x, y + H / 2 + 4, 1.4);
        }
      } else {
        this.rr(ctx, x, y, w, H, 2); this.fillStroke(ctx, d.safe ? '#5cbf60' : pal.door, 3);
        this.rr(ctx, x + w / 2 - 9, y + 10, 18, 18, 2); this.fillStroke(ctx, '#d4f0ff', 2.2);
        ctx.fillStyle = '#ffe04a'; ctx.beginPath(); ctx.arc(x + w - 10, y + H / 2 + 6, 3.5, 0, 7); ctx.fill(); ctx.lineWidth = 1.5; ctx.strokeStyle = OL; ctx.stroke();
      }
      const label = d.sign || d.label;
      ctx.font = `bold 13px ${FONT}`;
      const tw = ctx.measureText(label).width + 12;
      this.rr(ctx, d.x - tw / 2, y - 19, tw, 16, 4); this.fillStroke(ctx, d.safe ? '#5cbf60' : '#ffffff', 2);
      ctx.fillStyle = OL; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(label, d.x, y - 11);
    } else {
      const w = T * 1.6, x = d.x - w / 2, y = room.H - T / 2;
      ctx.fillStyle = '#fbf7ee'; ctx.fillRect(x, y - 1, w, T / 2 + 1);
      this.line(ctx, x, y, x, y + T / 2, 3); this.line(ctx, x + w, y, x + w, y + T / 2, 3);
      this.rr(ctx, x + 6, y - 12, w - 12, 10, 3); this.fillStroke(ctx, '#c2337a', 2);
      ctx.fillStyle = OL; ctx.font = `bold 13px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('▼ ' + (d.sign || d.label), d.x, y + 11);
    }
  },

  // ---------------------------------------------------------
  // Room background (cached once per room)
  // ---------------------------------------------------------
  roomBg(room, floor, S) {
    const pal = CONFIG.floors[floor].pal;
    const c = document.createElement('canvas');
    c.width = Math.ceil(room.W * S); c.height = Math.ceil(room.H * S);
    const ctx = c.getContext('2d');
    ctx.scale(S, S);
    const W = room.W, H = room.H;
    const rnd = U.rng(room.W * 7 + room.H * 13 + floor);
    // paper floor
    ctx.fillStyle = room.floorKind === 'tiles' ? pal.floor : pal.boards;
    ctx.fillRect(0, 2 * T, W, H - 2 * T);
    // marker streaks on the floor
    ctx.strokeStyle = 'rgba(0,0,0,0.035)'; ctx.lineWidth = 4;
    ctx.beginPath();
    for (let k = -H; k < W; k += 9) { ctx.moveTo(k, H); ctx.lineTo(k + H * 0.5, 2 * T); }
    ctx.stroke();
    if (room.floorKind === 'tiles') {
      ctx.strokeStyle = 'rgba(60,60,70,0.28)'; ctx.lineWidth = 1.4;
      for (let tx = 0; tx <= room.w; tx++) { this.wob = 2.5; this.line(ctx, tx * T, 2 * T, tx * T, H, 1.4, 'rgba(60,60,70,0.25)'); }
      for (let ty = 2; ty <= room.h; ty++) this.line(ctx, 0, ty * T, W, ty * T, 1.4, 'rgba(60,60,70,0.25)');
      this.wob = 1.6;
    } else {
      for (let yy = 2 * T + 18; yy < H; yy += 18) {
        this.line(ctx, 0, yy, W, yy, 1.4, 'rgba(110,70,30,0.3)');
        const off = Math.floor(rnd() * 90);
        for (let xx = off; xx < W; xx += 120) this.line(ctx, xx, yy - 18, xx, yy, 1.2, 'rgba(110,70,30,0.3)');
      }
      if (room.floorKind === 'gym') {
        const my = (2 * T + H) / 2 + 10;
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 4;
        this.rr(ctx, T * 1.5, 2 * T + 60, W - T * 3, H - 2 * T - 90, 2); ctx.stroke();
        this.line(ctx, W / 2, 2 * T + 60, W / 2, H - 30, 4, '#ffffff');
        this.ell(ctx, W / 2, my, 50, 50); ctx.strokeStyle = '#fff'; ctx.stroke();
        ctx.strokeStyle = '#e0302a'; ctx.lineWidth = 3.5;
        ctx.beginPath(); ctx.arc(T * 1.5, my, 90, -Math.PI / 2, Math.PI / 2); ctx.stroke();
        ctx.beginPath(); ctx.arc(W - T * 1.5, my, 90, Math.PI / 2, Math.PI * 1.5); ctx.stroke();
      }
    }
    // rugs
    for (const cp of room.carpets) {
      this.rr(ctx, cp.x, cp.y, cp.w, cp.h, 8); this.fillStroke(ctx, cp.color || pal.carpet, 3);
      this.rr(ctx, cp.x, cp.y, cp.w, cp.h, 8); this.streak(ctx, cp.x, cp.y, cp.w, cp.h, 'rgba(0,0,0,0.12)');
      ctx.setLineDash([6, 6]); this.rr(ctx, cp.x + 9, cp.y + 9, cp.w - 18, cp.h - 18, 5); ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 2; ctx.stroke(); ctx.setLineDash([]);
    }
    if (floor === 5) {
      ctx.fillStyle = 'rgba(255,95,162,0.16)';
      for (let i = 0; i < W / 160; i++) {
        const px = 80 + i * 160, py = 2 * T + 60 + (i % 2) * 90;
        if (py > H - 40) continue;
        this.ell(ctx, px, py, 26, 22); ctx.fill();
        for (let k = -1.5; k <= 1.5; k++) { this.ell(ctx, px + k * 16, py - 30 + Math.abs(k) * 4, 8, 10); ctx.fill(); }
      }
    }
    // wall: grey ceiling band, coloured wall
    ctx.fillStyle = pal.wall; ctx.fillRect(0, 0, W, 2 * T);
    ctx.strokeStyle = 'rgba(0,0,0,0.06)'; ctx.lineWidth = 5;
    ctx.beginPath(); for (let k = -80; k < W; k += 8) { ctx.moveTo(k, 2 * T); ctx.lineTo(k + 50, 0); } ctx.stroke();
    ctx.fillStyle = pal.ceil; ctx.fillRect(0, 0, W, 13);
    this.line(ctx, 0, 13, W, 13, 3);
    this.line(ctx, 0, 2 * T, W, 2 * T, 3.5);
    for (const d of room.wallDecor) this.wallDecor(ctx, d, pal, floor);
    // hanging lamps
    if (room.type !== 'corridor' || true) {
      for (let lx = room.type === 'corridor' ? 200 : W / 2; lx < W; lx += room.type === 'corridor' ? 480 : W) {
        if (room.doors.some((dd) => dd.side === 'top' && Math.abs(dd.x - lx) < 50)) continue;
        if (room.wallDecor.some((dd) => dd.type === 'bigcat')) break;
        this.line(ctx, lx, 13, lx, 30, 2.2);
        this.poly(ctx, [[lx - 6, 30], [lx + 6, 30], [lx + 12, 42], [lx - 12, 42]]); this.fillStroke(ctx, '#4a4a4a', 2.5);
        ctx.fillStyle = 'rgba(255,240,150,0.25)';
        ctx.beginPath(); ctx.moveTo(lx - 12, 42); ctx.lineTo(lx + 12, 42); ctx.lineTo(lx + 30, 2 * T - 2); ctx.lineTo(lx - 30, 2 * T - 2); ctx.closePath(); ctx.fill();
      }
    }
    if (floor === 2) {
      ctx.strokeStyle = OL; ctx.lineWidth = 1.5;
      ctx.beginPath();
      for (let x = 0; x <= W; x += 10) ctx.lineTo(x, 22 + Math.sin(x / 40) * 6);
      ctx.stroke();
      const lc = ['#e0302a', '#ffe04a', '#5bb0f0', '#5cbf60'];
      for (let x = 20, i = 0; x < W; x += 40, i++) { ctx.fillStyle = lc[i % 4]; ctx.beginPath(); ctx.ellipse(x, 27 + Math.sin(x / 40) * 6, 4, 5, 0, 0, 7); ctx.fill(); }
    }
    // side walls (marker bands like the drawing)
    for (const sx of [0, W - T / 2]) {
      ctx.fillStyle = pal.wain; ctx.fillRect(sx, 0, T / 2, H);
      ctx.strokeStyle = 'rgba(0,0,0,0.12)'; ctx.lineWidth = 4;
      ctx.beginPath(); for (let k = 0; k < H; k += 8) { ctx.moveTo(sx, k + 10); ctx.lineTo(sx + T / 2, k); } ctx.stroke();
    }
    this.line(ctx, T / 2, 0, T / 2, H, 3.5); this.line(ctx, W - T / 2, 0, W - T / 2, H, 3.5);
    return c;
  },

  wallDecor(ctx, d, pal, floor) {
    const { x } = d;
    switch (d.type) {
      case 'blackboard': {
        this.rr(ctx, x - 4, 15, d.w + 8, 50, 2); this.fillStroke(ctx, '#e8e8e8', 3);
        this.rr(ctx, x, 18, d.w, 44, 2); this.fillStroke(ctx, '#2f3d36', 3);
        ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.font = `15px ${FONT}`; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
        const lines = (d.text || '2 + 2 = 4').split('\n');
        lines.forEach((ln, i) => ctx.fillText(ln, x + 10, 30 + i * 15));
        ctx.fillStyle = '#fff'; ctx.fillRect(x + d.w - 30, 60, 12, 3);
        break;
      }
      case 'window':
        // pink curtains either side, like the drawing
        this.rr(ctx, x, 18, 50, 36, 2); this.fillStroke(ctx, floor >= 3 ? '#1d1736' : '#cfeeff', 3);
        this.line(ctx, x + 25, 18, x + 25, 54, 2); this.line(ctx, x, 36, x + 50, 36, 2);
        if (floor >= 3) { ctx.fillStyle = '#ffe88a'; ctx.beginPath(); ctx.arc(x + 12, 26, 4, 0, 7); ctx.fill(); }
        if (floor === 2) { ctx.fillStyle = '#fff'; for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.arc(x + 6 + i * 10, 24 + (i % 3) * 9, 1.6, 0, 7); ctx.fill(); } }
        for (const [cx, dir] of [[x - 4, -1], [x + 54, 1]]) {
          this.poly(ctx, [[cx - 6 * -dir, 15], [cx + 6 * dir, 15], [cx + 4 * dir, 60], [cx - 7 * -dir, 62]]);
          this.fillStroke(ctx, pal.curtain, 2.5);
        }
        break;
      case 'poster': {
        const colors = ['#ffe04a', '#ff8aa8', '#8be08a', '#8cc8ff'];
        ctx.save(); ctx.translate(x + 15, 36); ctx.rotate(d.rot || 0);
        this.rr(ctx, -15, -16, 30, 34, 2); this.fillStroke(ctx, colors[(d.seed || 0) % 4], 2.5);
        if (floor >= 3) {
          ctx.fillStyle = '#151515';
          ctx.beginPath(); ctx.arc(0, 4, 9, 0, 7); ctx.fill();
          ctx.beginPath(); ctx.moveTo(-8, -1); ctx.lineTo(-6, -11); ctx.lineTo(-2, -4); ctx.moveTo(8, -1); ctx.lineTo(6, -11); ctx.lineTo(2, -4); ctx.fill();
          ctx.fillStyle = pal.trim; ctx.beginPath(); ctx.arc(-3.5, 3, 2, 0, 7); ctx.fill(); ctx.beginPath(); ctx.arc(3.5, 3, 2, 0, 7); ctx.fill();
        } else {
          this.line(ctx, -10, -9, 10, -9, 2); this.line(ctx, -10, -3, 4, -3, 2);
          this.star(ctx, 0, 8, 6, '#fff');
        }
        ctx.restore();
        break;
      }
      case 'clock':
        this.ell(ctx, x, 34, 13, 13); this.fillStroke(ctx, '#fff', 3);
        this.line(ctx, x, 34, x, 25, 2); this.line(ctx, x, 34, x + 7, 36, 2);
        break;
      case 'sign':
        this.rr(ctx, x, 22, d.w, 26, 6); this.fillStroke(ctx, d.color || '#5cbf60', 3);
        ctx.fillStyle = '#fff'; ctx.font = `bold 18px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.lineWidth = 3; ctx.strokeStyle = OL; ctx.strokeText(d.text, x + d.w / 2, 36); ctx.fillText(d.text, x + d.w / 2, 36);
        break;
      case 'eyes':
        for (let i = 0; i < 2; i++) {
          ctx.fillStyle = pal.trim; ctx.beginPath(); ctx.ellipse(x + i * 18, 36, 6, 7, 0, 0, 7); ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = OL; ctx.stroke();
          ctx.fillStyle = '#000'; ctx.fillRect(x + i * 18 - 1, 30, 2, 12);
        }
        break;
      case 'bigcat': {
        const cx = x;
        ctx.fillStyle = '#0b0710';
        this.ell(ctx, cx, 50, 70, 34); ctx.fill();
        this.poly(ctx, [[cx - 60, 36], [cx - 48, 8], [cx - 24, 22]]); ctx.fill();
        this.poly(ctx, [[cx + 60, 36], [cx + 48, 8], [cx + 24, 22]]); ctx.fill();
        ctx.fillStyle = pal.trim; ctx.beginPath(); ctx.ellipse(cx - 26, 46, 14, 11, 0, 0, 7); ctx.fill(); ctx.beginPath(); ctx.ellipse(cx + 26, 46, 14, 11, 0, 0, 7); ctx.fill();
        ctx.fillStyle = '#000'; ctx.beginPath(); ctx.ellipse(cx - 26, 46, 3, 9, 0, 0, 7); ctx.fill(); ctx.beginPath(); ctx.ellipse(cx + 26, 46, 3, 9, 0, 0, 7); ctx.fill();
        break;
      }
      case 'pennant':
        this.poly(ctx, [[x, 20], [x + 50, 30], [x, 40]]); this.fillStroke(ctx, d.color || '#e0302a', 2.5);
        break;
      case 'hoop':
        this.rr(ctx, x - 26, 16, 52, 30, 3); this.fillStroke(ctx, '#fff', 3);
        this.ell(ctx, x, 52, 14, 4); ctx.strokeStyle = '#ff6a3d'; ctx.lineWidth = 3; ctx.stroke();
        break;
      case 'menu':
        this.rr(ctx, x, 18, d.w, 40, 4); this.fillStroke(ctx, '#2f3d36', 3);
        ctx.fillStyle = '#ffe04a'; ctx.font = `bold 15px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('LUNCH MENU', x + d.w / 2, 29);
        ctx.fillStyle = '#fff'; ctx.font = `12px ${FONT}`;
        ctx.fillText('Hot dogs · Burgers · Apples', x + d.w / 2, 46);
        break;
    }
  },

  // ---------------------------------------------------------
  // Item icons (used in HUD, backpack, shop, pickups)
  // ---------------------------------------------------------
  icon(id) {
    if (this.iconCache[id]) return this.iconCache[id];
    const c = document.createElement('canvas'); c.width = c.height = 64;
    const ctx = c.getContext('2d');
    ctx.translate(32, 32);
    this.paintIcon(ctx, id);
    this.iconCache[id] = c;
    return c;
  },
  iconURL(id) {
    if (!this.urlCache[id]) this.urlCache[id] = this.icon(id).toDataURL();
    return this.urlCache[id];
  },
  drawIcon(ctx, id, x, y, size) { ctx.drawImage(this.icon(id), x - size / 2, y - size / 2, size, size); },

  paintIcon(ctx, id) {
    ctx.lineJoin = 'round';
    const scrap = (c1, c2) => {
      this.poly(ctx, [[-16, 8], [-8, -14], [10, -16], [18, 2], [6, 16], [-12, 16]]); this.fillStroke(ctx, c1, 3.2);
      this.poly(ctx, [[-16, 8], [-8, -14], [10, -16], [18, 2], [6, 16], [-12, 16]]); this.streak(ctx, -18, -18, 38, 36, 'rgba(0,0,0,0.12)');
      ctx.fillStyle = c2; ctx.beginPath(); ctx.moveTo(-6, -8); ctx.lineTo(6, -10); ctx.lineTo(2, -2); ctx.closePath(); ctx.fill();
    };
    switch (id) {
      case 'fork': case 'fork_copper': case 'fork_iron': case 'fork_gold': case 'fork_diamond': {
        const tier = CONFIG.weapons[id].tier;
        ctx.save(); ctx.rotate(-Math.PI / 4); ctx.translate(-20, 0); ctx.scale(1.2, 1.2); this.fork(ctx, tier, 20); ctx.restore();
        if (tier >= 4) this.sparkle(ctx, 14, -16, 5);
        break;
      }
      case 'kunai': ctx.save(); ctx.rotate(-Math.PI / 4); ctx.translate(-18, 0); ctx.scale(1.05, 1.05); this.kunai(ctx); ctx.restore(); break;
      case 'spear': ctx.save(); ctx.rotate(-Math.PI / 4); ctx.translate(-8, 0); ctx.scale(0.85, 0.85); this.spear(ctx); ctx.restore(); break;
      case 'cleaver': ctx.save(); ctx.rotate(-0.5); ctx.translate(-18, 6); ctx.scale(1.05, 1.05); this.cleaver(ctx); ctx.restore(); break;
      case 'battle_axe': ctx.save(); ctx.rotate(-Math.PI / 2.6); ctx.translate(-12, 0); ctx.scale(0.85, 0.85); this.axe(ctx); ctx.restore(); break;
      case 'coin':
        this.ell(ctx, 0, 0, 18, 18); this.fillStroke(ctx, '#ffcd38', 3.2);
        this.ell(ctx, 0, 0, 11, 11); ctx.strokeStyle = '#c9961a'; ctx.lineWidth = 2.5; ctx.stroke();
        ctx.fillStyle = OL; ctx.font = `bold 18px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('G', 0, 1);
        break;
      case 'wood':
        ctx.save(); ctx.rotate(-0.4);
        this.rr(ctx, -20, -8, 40, 16, 4); this.fillStroke(ctx, '#c98a4a', 3.2);
        this.line(ctx, -14, -2, 12, -2, 2, '#7a4d26'); this.line(ctx, -8, 3, 16, 3, 2, '#7a4d26');
        this.ell(ctx, 20, 0, 4, 8); this.fillStroke(ctx, '#f0c48a', 2.2);
        ctx.restore();
        break;
      case 'iron': scrap('#b8c0c8', '#ffffff'); break;
      case 'copper': scrap('#e08a4f', '#ffd0a8'); break;
      case 'gold': scrap('#ffcd38', '#fff6c0'); break;
      case 'diamond':
        this.poly(ctx, [[-16, -6], [-8, -16], [8, -16], [16, -6], [0, 18]]); this.fillStroke(ctx, '#7af3ff', 3.2);
        this.line(ctx, -16, -6, 16, -6, 2); this.line(ctx, -6, -6, 0, 18, 2); this.line(ctx, 6, -6, 0, 18, 2);
        this.sparkle(ctx, 12, -14, 4);
        break;
      case 'hotdog':
        ctx.save(); ctx.rotate(-0.3);
        this.rr(ctx, -20, -6, 40, 14, 7); this.fillStroke(ctx, '#f0c070', 3);
        this.rr(ctx, -22, -10, 44, 9, 5); this.fillStroke(ctx, '#d8493a', 2.8);
        ctx.strokeStyle = '#ffe04a'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(-16, -6);
        for (let i = 0; i < 8; i++) ctx.lineTo(-16 + i * 4.5, -6 + (i % 2 ? -3 : 1)); ctx.stroke();
        ctx.restore();
        break;
      case 'burger':
        ctx.beginPath(); ctx.arc(0, -2, 18, Math.PI, 0); ctx.closePath(); this.fillStroke(ctx, '#f0a850', 3);
        this.rr(ctx, -20, -2, 40, 5, 2); this.fillStroke(ctx, '#5cbf60', 2.2);
        this.rr(ctx, -18, 3, 36, 7, 3); this.fillStroke(ctx, '#7a3f1f', 2.2);
        this.rr(ctx, -18, 10, 36, 7, 3); this.fillStroke(ctx, '#f0a850', 2.6);
        ctx.fillStyle = '#fff6d8'; for (const [a, b] of [[-8, -10], [2, -13], [9, -8]]) { ctx.beginPath(); ctx.ellipse(a, b, 2, 1.2, 0, 0, 7); ctx.fill(); }
        break;
      case 'apple':
        this.ell(ctx, 0, 3, 16, 15); this.fillStroke(ctx, '#e0302a', 3.2);
        this.line(ctx, 0, -10, 2, -18, 3, '#5b3a1d');
        this.ell(ctx, 8, -14, 7, 3.5); this.fillStroke(ctx, '#5cbf60', 2);
        ctx.fillStyle = 'rgba(255,255,255,0.6)'; ctx.beginPath(); ctx.ellipse(-6, -3, 3, 5, 0, 0, 7); ctx.fill();
        break;
      case 'banana':
        ctx.beginPath(); ctx.moveTo(-18, -10); ctx.quadraticCurveTo(-8, 20, 18, 8); ctx.quadraticCurveTo(-2, 10, -12, -12); ctx.closePath();
        this.fillStroke(ctx, '#ffe04a', 3.2);
        ctx.fillStyle = '#5b3a1d'; ctx.fillRect(-20, -14, 6, 5);
        break;
      case 'energy':
        this.rr(ctx, -10, -18, 20, 36, 4); this.fillStroke(ctx, '#2b2b38', 3.2);
        ctx.fillStyle = '#7dff4f';
        ctx.beginPath(); ctx.moveTo(2, -12); ctx.lineTo(-5, 2); ctx.lineTo(0, 2); ctx.lineTo(-3, 13); ctx.lineTo(5, -2); ctx.lineTo(0, -2); ctx.closePath(); ctx.fill();
        break;
      case 'cola':
        this.rr(ctx, -10, -18, 20, 36, 4); this.fillStroke(ctx, '#d8322b', 3.2);
        ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(-10, 2); ctx.bezierCurveTo(-4, -6, 4, 8, 10, 0); ctx.stroke();
        break;
      case 'water':
        this.rr(ctx, -9, -12, 18, 30, 6); this.fillStroke(ctx, '#bfe6ff', 3.2);
        this.rr(ctx, -5, -19, 10, 8, 2); this.fillStroke(ctx, '#3f7fd1', 2.5);
        ctx.fillStyle = '#3f7fd1'; ctx.fillRect(-8, 2, 16, 6);
        break;
      case 'crafting_table':
        this.box(ctx, -18, 0, 36, 14, 26, '#e0a560', '#b8783a', 3);
        this.line(ctx, -6, -12, -6, 2, 1.5); this.line(ctx, 6, -12, 6, 2, 1.5);
        break;
      case 'hideout_kit':
        this.box(ctx, -18, 2, 36, 14, 26, '#e3bb80', '#c99d5e', 3);
        this.rr(ctx, -6, 0, 12, 14, 3); this.fillStroke(ctx, '#5a3f22', 2);
        break;
      case 'key_iron': case 'key_gold': case 'key_copper': case 'key_diamond': {
        const c = { key_iron: '#b8c0c8', key_gold: '#ffcd38', key_copper: '#e08a4f', key_diamond: '#7af3ff' }[id];
        ctx.save(); ctx.rotate(-0.6);
        this.ell(ctx, -10, 0, 10, 10); this.fillStroke(ctx, c, 3.2);
        ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(-10, 0, 4, 0, 7); ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = OL; ctx.stroke();
        this.rr(ctx, -1, -3, 24, 6, 2); this.fillStroke(ctx, c, 3);
        this.rr(ctx, 14, 2, 4, 8, 1); this.fillStroke(ctx, c, 2); this.rr(ctx, 20, 2, 4, 6, 1); this.fillStroke(ctx, c, 2);
        ctx.restore();
        if (id === 'key_diamond') this.sparkle(ctx, 12, -14, 5);
        break;
      }
      case 'boots':
        for (const s of [-1, 1]) {
          ctx.save(); ctx.translate(s * 9, 0);
          this.rr(ctx, -6, -16, 12, 24, 3); this.fillStroke(ctx, '#3f7fd1', 2.8);
          this.rr(ctx, -6, 4, 16, 9, 3); this.fillStroke(ctx, '#e0302a', 2.8);
          ctx.restore();
        }
        break;
      case 'fist':
        this.rr(ctx, -12, -10, 24, 20, 8); this.fillStroke(ctx, '#9fb6cc', 3);
        this.line(ctx, -4, -10, -4, -2, 2); this.line(ctx, 4, -10, 4, -2, 2);
        break;
      default:
        this.ell(ctx, 0, 0, 14, 14); this.fillStroke(ctx, '#ccc');
    }
  },
};
