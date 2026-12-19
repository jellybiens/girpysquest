'use strict';
// =============================================================
// GIRPY — art.js : all procedural cartoon artwork.
// Swap any function here for sprite images later without
// touching the game logic.
// =============================================================

const OL = '#1b1424'; // bold outline colour

const Art = {
  iconCache: {},
  urlCache: {},

  rr(ctx, x, y, w, h, r) {
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(x, y, w, h, r);
    else ctx.rect(x, y, w, h);
  },
  ell(ctx, x, y, rx, ry) { ctx.beginPath(); ctx.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), 0, 0, Math.PI * 2); },
  fillStroke(ctx, fill, lw = 2.5, stroke = OL) {
    ctx.fillStyle = fill; ctx.fill();
    if (lw) { ctx.lineWidth = lw; ctx.strokeStyle = stroke; ctx.stroke(); }
  },
  shadow(ctx, x, y, rx, ry, a = 0.28) {
    ctx.fillStyle = `rgba(0,0,0,${a})`; this.ell(ctx, x, y, rx, ry); ctx.fill();
  },
  // 3/4-view box: footprint (x,y,w,d), height H
  box(ctx, x, y, w, d, H, top, front, lw = 2.5) {
    this.rr(ctx, x, y + d - H, w, H, 3); this.fillStroke(ctx, front, lw);
    this.rr(ctx, x, y - H, w, d, 3); this.fillStroke(ctx, top, lw);
  },

  forkColor(tier) { return ['#cfd5dc', '#cfd5dc', '#e08a4f', '#8e9aa6', '#ffcd38', '#7af3ff'][tier] || '#cfd5dc'; },

  fork(ctx, tier, len = 26) {
    const c = this.forkColor(tier);
    ctx.lineCap = 'round';
    ctx.strokeStyle = OL; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(len, 0); ctx.stroke();
    ctx.strokeStyle = c; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(len, 0); ctx.stroke();
    // head + prongs
    ctx.strokeStyle = OL; ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(len - 2, -5); ctx.lineTo(len - 2, 5);
    for (const p of [-5, 0, 5]) { ctx.moveTo(len - 2, p); ctx.lineTo(len + 9, p); }
    ctx.stroke();
    ctx.strokeStyle = c; ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(len - 2, -5); ctx.lineTo(len - 2, 5);
    for (const p of [-5, 0, 5]) { ctx.moveTo(len - 2, p); ctx.lineTo(len + 9, p); }
    ctx.stroke();
    if (tier >= 4) { ctx.fillStyle = '#fff'; ctx.fillRect(len + 4, -6, 2, 2); }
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
    path(); ctx.fillStyle = '#3a2433'; ctx.fill();
    if (fill > 0) {
      ctx.save(); path(); ctx.clip();
      ctx.fillStyle = '#ff3b5c';
      ctx.fillRect(x - s * 0.5, y, s * fill, s);
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      if (fill > 0.3) { this.ell(ctx, x - s * 0.24, y + s * 0.26, s * 0.09, s * 0.06); ctx.fill(); }
      ctx.restore();
    }
    path(); ctx.lineWidth = 2.5; ctx.strokeStyle = '#fff'; ctx.stroke();
  },

  // ---------------------------------------------------------
  // Girpy — the black-suited hero
  // ---------------------------------------------------------
  girpy(ctx, p, time) {
    const { x, y } = p, z = p.z || 0;
    const f = p.face || 1;
    this.shadow(ctx, x, y, 15 * (1 - z / 220), 5.5 * (1 - z / 220));
    ctx.save();
    ctx.translate(x, y - z);
    if (p.invuln > 0 && Math.floor(time * 16) % 2 === 0) ctx.globalAlpha = 0.45;
    const moving = p.moving;
    const t = p.anim;
    const bob = moving ? Math.abs(Math.sin(t * 11)) * 2.2 : Math.sin(time * 2.5) * 0.8;
    const sw = moving ? Math.sin(t * 11) * 5 : 0;
    const rim = '#b9b2d6';
    // legs
    ctx.lineCap = 'round';
    for (const s of [-1, 1]) {
      ctx.strokeStyle = rim; ctx.lineWidth = 8.5;
      ctx.beginPath(); ctx.moveTo(s * 5, -14); ctx.lineTo(s * 5 + sw * s * 0.6, -2); ctx.stroke();
      ctx.strokeStyle = '#0d0d10'; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.moveTo(s * 5, -14); ctx.lineTo(s * 5 + sw * s * 0.6, -2); ctx.stroke();
      ctx.fillStyle = '#26232e'; this.rr(ctx, s * 5 + sw * s * 0.6 - 5 + f * 1.5, -4, 10, 5, 2); ctx.fill();
    }
    ctx.translate(0, -bob);
    // back arm
    ctx.strokeStyle = rim; ctx.lineWidth = 8;
    ctx.beginPath(); ctx.moveTo(-f * 9, -28); ctx.lineTo(-f * 12, -17 - sw * 0.4); ctx.stroke();
    ctx.strokeStyle = '#0d0d10'; ctx.lineWidth = 5.5;
    ctx.beginPath(); ctx.moveTo(-f * 9, -28); ctx.lineTo(-f * 12, -17 - sw * 0.4); ctx.stroke();
    // torso (black suit)
    this.rr(ctx, -11, -33, 22, 22, 7); this.fillStroke(ctx, '#121117', 2.5, rim);
    // shirt + red tie
    ctx.fillStyle = '#f4f1ea';
    ctx.beginPath(); ctx.moveTo(-5, -33); ctx.lineTo(5, -33); ctx.lineTo(0, -23); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#e8283f';
    ctx.beginPath(); ctx.moveTo(-1.6, -31); ctx.lineTo(1.6, -31); ctx.lineTo(2.4, -22); ctx.lineTo(0, -19); ctx.lineTo(-2.4, -22); ctx.closePath(); ctx.fill();
    // buttons
    ctx.fillStyle = '#4a4560'; ctx.fillRect(-1, -17, 2, 2);
    // head
    const hy = -46;
    // ears / horns — distinctive head
    ctx.fillStyle = '#121117'; ctx.strokeStyle = rim; ctx.lineWidth = 2.5;
    for (const s of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(s * 5, hy - 10); ctx.lineTo(s * 12, hy - 22); ctx.lineTo(s * 13, hy - 6); ctx.closePath(); ctx.fill(); ctx.stroke();
    }
    this.ell(ctx, 0, hy, 14, 13); this.fillStroke(ctx, '#121117', 2.5, rim);
    // little curl on top
    ctx.strokeStyle = '#121117'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(f * 2, hy - 15, 3.5, Math.PI * 0.2, Math.PI * 1.6); ctx.stroke();
    // eyes
    const blink = (Math.floor(time * 10) % 37 === 0) ? 0.2 : 1;
    for (const s of [-1, 1]) {
      const ex = f * 3 + s * 5.5;
      ctx.fillStyle = '#fff'; this.ell(ctx, ex, hy - 1, 4.2, 5.2 * blink); ctx.fill();
      if (blink > 0.5) { ctx.fillStyle = '#111'; this.ell(ctx, ex + f * 1.6, hy, 2, 2.6); ctx.fill(); }
    }
    // smile
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.arc(f * 3, hy + 5, 4, 0.2, Math.PI - 0.2); ctx.stroke();
    // front arm + weapon
    const aim = p.aimAngle || (f > 0 ? 0 : Math.PI);
    if (p.swingT > 0 || p.weaponTier > 0) {
      const sp = p.swingT > 0 ? 1 - p.swingT / 0.16 : 0;
      const swing = p.swingT > 0 ? (-1.1 + sp * 2.2) : 0.5;
      const a = p.swingT > 0 ? aim + swing * (Math.cos(aim) >= 0 ? 1 : -1) : (f > 0 ? 0.6 : Math.PI - 0.6);
      ctx.save(); ctx.translate(f * 8, -26); ctx.rotate(a);
      ctx.strokeStyle = rim; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(11, 0); ctx.stroke();
      ctx.strokeStyle = '#0d0d10'; ctx.lineWidth = 5.5; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(11, 0); ctx.stroke();
      if (p.weaponTier > 0) { ctx.translate(12, 0); this.fork(ctx, p.weaponTier, 18); ctx.translate(-12, 0); }
      ctx.fillStyle = '#fff'; this.ell(ctx, 12, 0, 4, 4); ctx.fill(); ctx.lineWidth = 1.5; ctx.strokeStyle = OL; ctx.stroke();
      ctx.restore();
      if (p.swingT > 0) {
        ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(0, -22, 40, aim - 1.0, aim + 1.0); ctx.stroke();
      }
    } else {
      ctx.strokeStyle = rim; ctx.lineWidth = 8;
      ctx.beginPath(); ctx.moveTo(f * 9, -28); ctx.lineTo(f * 12, -17 + sw * 0.4); ctx.stroke();
      ctx.strokeStyle = '#0d0d10'; ctx.lineWidth = 5.5;
      ctx.beginPath(); ctx.moveTo(f * 9, -28); ctx.lineTo(f * 12, -17 + sw * 0.4); ctx.stroke();
      ctx.fillStyle = '#fff'; this.ell(ctx, f * 12, -16 + sw * 0.4, 3.6, 3.6); ctx.fill(); ctx.lineWidth = 1.5; ctx.strokeStyle = OL; ctx.stroke();
    }
    // carrying a sleeping bag
    if (p.carrying) {
      ctx.fillStyle = p.carrying.color || '#3f7fd1';
      this.rr(ctx, -14, -70, 28, 14, 7); this.fillStroke(ctx, p.carrying.color || '#3f7fd1');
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
      ctx.translate(f * 13, -16); ctx.rotate((f > 0 ? 0 : Math.PI) + wind * f * -1 * -1);
      if (f < 0) ctx.scale(1, -1);
      this.fork(ctx, 1, 16);
      ctx.restore();
    }
    if (e.hurtT > 0) { ctx.globalCompositeOperation = 'source-atop'; }
    ctx.restore();
    // status bubble
    if (e.bubbleT > 0) {
      const by = y - 62 - hop;
      ctx.save();
      ctx.globalAlpha = Math.min(1, e.bubbleT * 3);
      this.rr(ctx, x - 11, by - 14, 22, 22, 8); this.fillStroke(ctx, e.bubble === '!' ? '#ffde3b' : '#ffffff', 2);
      ctx.fillStyle = OL; ctx.font = '900 16px "Baloo 2", system-ui'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(e.bubble, x, by - 2);
      ctx.restore();
    }
    // health pips when damaged
    if (e.hp < e.maxHp) {
      const w = 30, hpw = (e.hp / e.maxHp) * w;
      ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(x - w / 2 - 1, y - 58, w + 2, 6);
      ctx.fillStyle = '#ff5a5a'; ctx.fillRect(x - w / 2, y - 57, hpw, 4);
    }
  },

  brown(ctx, e, f, time) {
    // feet
    ctx.fillStyle = '#5b3816';
    this.ell(ctx, -7, -2, 6, 3.5); this.fillStroke(ctx, '#5b3816', 2);
    this.ell(ctx, 7, -2, 6, 3.5); this.fillStroke(ctx, '#5b3816', 2);
    // ears
    for (const s of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(s * 8, -30); ctx.lineTo(s * 15, -40); ctx.lineTo(s * 16, -26); ctx.closePath();
      this.fillStroke(ctx, '#7a4a1f', 2.2);
    }
    // body
    this.ell(ctx, 0, -18, 17, 16); this.fillStroke(ctx, e.hurtT > 0 ? '#fff' : '#8b5a2b', 2.6);
    this.ell(ctx, 0, -12, 10, 7); ctx.fillStyle = '#b07a43'; ctx.fill();
    // eyes
    for (const s of [-1, 1]) {
      ctx.fillStyle = '#fff'; this.ell(ctx, f * 3 + s * 6, -26, 4, 4.5); ctx.fill(); ctx.lineWidth = 1.5; ctx.strokeStyle = OL; ctx.stroke();
      ctx.fillStyle = e.state === 'chase' ? '#e0141e' : '#111'; this.ell(ctx, f * 4.5 + s * 6, -25.5, 2, 2.4); ctx.fill();
    }
    // brows when angry
    if (e.state === 'chase') {
      ctx.strokeStyle = OL; ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.moveTo(f * 3 - 10, -32); ctx.lineTo(f * 3 - 3, -29); ctx.moveTo(f * 3 + 10, -32); ctx.lineTo(f * 3 + 3, -29); ctx.stroke();
    }
    // big mouth with teeth
    const open = e.windup > 0 ? 8 : 4 + Math.sin(time * 6) * 1.5;
    this.rr(ctx, f * 2 - 10, -19, 20, open + 3, 4); this.fillStroke(ctx, '#5a0f1a', 2);
    ctx.fillStyle = '#fff';
    for (let i = 0; i < 4; i++) {
      const tx = f * 2 - 9 + i * 5;
      ctx.beginPath(); ctx.moveTo(tx, -19); ctx.lineTo(tx + 4, -19); ctx.lineTo(tx + 2, -15); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(tx, -16 + open); ctx.lineTo(tx + 4, -16 + open); ctx.lineTo(tx + 2, -20 + open); ctx.closePath(); ctx.fill();
    }
  },

  red(ctx, e, f, time) {
    // cape behind
    const flap = Math.sin(time * 7 + e.id) * 3;
    ctx.beginPath();
    ctx.moveTo(-9, -30); ctx.lineTo(9, -30);
    ctx.lineTo(15 - f * 4 + flap, -2); ctx.lineTo(-15 - f * 4 - flap, -2); ctx.closePath();
    this.fillStroke(ctx, '#d4202f', 2.5);
    // feet
    this.ell(ctx, -6, -2, 5, 3); this.fillStroke(ctx, '#2a2433', 2);
    this.ell(ctx, 6, -2, 5, 3); this.fillStroke(ctx, '#2a2433', 2);
    // body
    this.rr(ctx, -10, -26, 20, 22, 8); this.fillStroke(ctx, e.hurtT > 0 ? '#fff' : '#3d3550', 2.5);
    // collar clasp
    ctx.fillStyle = '#ffd23f'; this.ell(ctx, 0, -25, 3, 3); ctx.fill();
    // face
    this.ell(ctx, 0, -35, 12, 11); this.fillStroke(ctx, e.hurtT > 0 ? '#fff' : '#f2d7a6', 2.5);
    for (const s of [-1, 1]) {
      ctx.fillStyle = e.state === 'chase' ? '#ff2a2a' : '#2b1d10';
      ctx.beginPath(); ctx.moveTo(f * 2 + s * 4 - 3, -38); ctx.lineTo(f * 2 + s * 4 + 3, -38 + (s * f > 0 ? -2 : 2)); ctx.lineTo(f * 2 + s * 4, -34); ctx.closePath(); ctx.fill();
    }
    // jagged grin
    ctx.strokeStyle = OL; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.moveTo(f * 2 - 6, -30);
    for (let i = 1; i <= 6; i++) ctx.lineTo(f * 2 - 6 + i * 2, -30 + (i % 2 ? 2 : 0));
    ctx.stroke();
    // red hat
    ctx.beginPath(); ctx.moveTo(-15, -42); ctx.lineTo(15, -42); ctx.lineTo(4 + f * 6, -66); ctx.closePath();
    this.fillStroke(ctx, '#e3283a', 2.5);
    this.rr(ctx, -16, -45, 32, 6, 3); this.fillStroke(ctx, '#b51a2a', 2);
    ctx.fillStyle = '#fff'; this.ell(ctx, 4 + f * 6, -66, 3, 3); ctx.fill();
  },

  // ---------------------------------------------------------
  // Giant baby dragon (boss)
  // ---------------------------------------------------------
  dragon(ctx, b, time) {
    const { x, y } = b;
    const z = b.z || 0;
    const sc = b.scale == null ? 1 : b.scale;
    this.shadow(ctx, x, y, 80 * sc * (1 - z / 400), 22 * sc * (1 - z / 400), 0.35);
    ctx.save();
    ctx.translate(x, y - z);
    ctx.scale(sc, sc);
    if (b.spin) ctx.rotate(b.spin);
    const f = b.face || 1;
    const breathe = Math.sin(time * 3) * 2;
    const flash = b.hurtT > 0;
    const body = flash ? '#ffffff' : '#57c27a';
    const dark = '#2f8a55';
    // wings (clawed) — raised during telegraph
    const drawWing = (side) => {
      const raise = b.wingSide === side ? b.wing : 0;
      ctx.save();
      ctx.translate(side * 44, -92);
      ctx.rotate(side * (-0.25 - raise * 1.0));
      ctx.scale(side, 1);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(70, -48);
      ctx.lineTo(98, -10);
      ctx.quadraticCurveTo(84, 0, 80, 18);
      ctx.quadraticCurveTo(64, 8, 58, 26);
      ctx.quadraticCurveTo(40, 14, 30, 30);
      ctx.closePath();
      this.fillStroke(ctx, flash ? '#fff' : '#7a5bd6', 3);
      ctx.strokeStyle = '#4b35a0'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(4, 0); ctx.lineTo(80, 18); ctx.moveTo(4, 0); ctx.lineTo(58, 26); ctx.moveTo(4, 0); ctx.lineTo(30, 30); ctx.stroke();
      // claws
      ctx.fillStyle = '#fff6d8';
      for (const [cx, cy] of [[70, -48], [98, -10]]) {
        ctx.beginPath(); ctx.moveTo(cx - 4, cy); ctx.lineTo(cx + 9, cy - 9); ctx.lineTo(cx + 3, cy + 4); ctx.closePath();
        ctx.fill(); ctx.lineWidth = 1.8; ctx.strokeStyle = OL; ctx.stroke();
      }
      ctx.restore();
    };
    drawWing(-1); drawWing(1);
    // tail
    ctx.beginPath();
    ctx.moveTo(-f * 30, -20);
    ctx.quadraticCurveTo(-f * 85, -10 + Math.sin(time * 4) * 8, -f * 95, -40);
    ctx.lineTo(-f * 82, -22);
    ctx.quadraticCurveTo(-f * 70, -8, -f * 34, -6);
    ctx.closePath();
    this.fillStroke(ctx, body, 3);
    // feet
    for (const s of [-1, 1]) { this.ell(ctx, s * 30, -6, 20, 10); this.fillStroke(ctx, dark, 3); }
    // body
    this.ell(ctx, 0, -50 + breathe * 0.5, 52, 48); this.fillStroke(ctx, body, 3.5);
    // belly plates
    this.ell(ctx, f * 6, -42, 32, 32); ctx.fillStyle = flash ? '#fff' : '#ffe9a8'; ctx.fill();
    ctx.strokeStyle = '#e8c56a'; ctx.lineWidth = 2;
    for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(f * 6, -42 - 26 + i * 14, 26 - Math.abs(i - 1.5) * 4, 0.3, Math.PI - 0.3); ctx.stroke(); }
    // little arms
    for (const s of [-1, 1]) { this.ell(ctx, s * 34 + f * 8, -46, 9, 7); this.fillStroke(ctx, body, 2.5); }
    // head
    const hx = f * 18, hy = -112 + breathe;
    // horns
    for (const s of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(hx + s * 16, hy - 22); ctx.lineTo(hx + s * 26, hy - 46); ctx.lineTo(hx + s * 6, hy - 28); ctx.closePath();
      this.fillStroke(ctx, '#fff1c7', 2.5);
    }
    this.ell(ctx, hx, hy, 40, 33); this.fillStroke(ctx, body, 3.5);
    // snout
    this.ell(ctx, hx + f * 22, hy + 10, 22, 15); this.fillStroke(ctx, body, 3);
    ctx.fillStyle = dark; this.ell(ctx, hx + f * 32, hy + 6, 3, 2.5); ctx.fill(); this.ell(ctx, hx + f * 22, hy + 5, 3, 2.5); ctx.fill();
    // cheeks
    ctx.fillStyle = 'rgba(255,120,150,0.55)'; this.ell(ctx, hx - f * 14, hy + 12, 8, 5); ctx.fill();
    // big baby eyes
    const angry = b.state === 'tele' || b.state === 'swipe';
    const dizzy = b.state === 'recover';
    for (const s of [-1, 1]) {
      const ex = hx + f * 4 + s * 15, ey = hy - 6;
      ctx.fillStyle = '#fff'; this.ell(ctx, ex, ey, 10, 12); ctx.fill(); ctx.lineWidth = 2.5; ctx.strokeStyle = OL; ctx.stroke();
      if (dizzy) {
        ctx.strokeStyle = '#333'; ctx.lineWidth = 2; ctx.beginPath();
        for (let a = 0; a < 10; a += 0.5) { const r = a * 0.8; const px = ex + Math.cos(a + time * 8) * r, py = ey + Math.sin(a + time * 8) * r; a === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py); }
        ctx.stroke();
      } else {
        ctx.fillStyle = angry ? '#c0112a' : '#1d1430'; this.ell(ctx, ex + f * 3, ey + 2, 5.5, 7); ctx.fill();
        ctx.fillStyle = '#fff'; this.ell(ctx, ex + f * 1, ey - 2, 2, 2.5); ctx.fill();
      }
      if (angry) {
        ctx.strokeStyle = OL; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(ex - 10, ey - 16 + (s * f > 0 ? 4 : 0)); ctx.lineTo(ex + 10, ey - 16 + (s * f > 0 ? 0 : 4)); ctx.stroke();
      }
    }
    // mouth with one tooth
    ctx.strokeStyle = OL; ctx.lineWidth = 2.5;
    ctx.beginPath();
    if (b.state === 'roar' || angry) { this.ell(ctx, hx + f * 16, hy + 20, 9, 7); ctx.fillStyle = '#5a0f1a'; ctx.fill(); ctx.stroke(); }
    else { ctx.arc(hx + f * 16, hy + 16, 8, 0.2, Math.PI - 0.2); ctx.stroke(); }
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(hx + f * 12, hy + 18); ctx.lineTo(hx + f * 17, hy + 18); ctx.lineTo(hx + f * 14.5, hy + 23); ctx.closePath(); ctx.fill();
    // dizzy stars
    if (dizzy) {
      for (let i = 0; i < 3; i++) {
        const a = time * 4 + i * 2.1;
        this.star(ctx, hx + Math.cos(a) * 34, hy - 40 + Math.sin(a) * 8, 6, '#ffe14d');
      }
    }
    ctx.restore();
  },

  star(ctx, x, y, r, c) {
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      const rr = i % 2 ? r * 0.45 : r;
      ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
    }
    ctx.closePath(); ctx.fillStyle = c; ctx.fill(); ctx.lineWidth = 1.5; ctx.strokeStyle = OL; ctx.stroke();
  },

  // ---------------------------------------------------------
  // Objects / furniture
  // ---------------------------------------------------------
  object(ctx, o, pal, time) {
    const { x, y, w, h } = o;
    switch (o.type) {
      case 'desk': {
        ctx.fillStyle = '#5b4030';
        ctx.fillRect(x + 4, y + h - 22, 4, 22); ctx.fillRect(x + w - 8, y + h - 22, 4, 22);
        this.box(ctx, x, y, w, h, 24, '#d9a066', '#a8743f');
        ctx.fillStyle = 'rgba(255,255,255,0.25)'; ctx.fillRect(x + 6, y - 20, w - 12, 3);
        if (o.paper) { ctx.fillStyle = '#fff'; ctx.save(); ctx.translate(x + w * 0.4, y - 14); ctx.rotate(0.2); ctx.fillRect(-7, -5, 14, 10); ctx.restore(); }
        break;
      }
      case 'teacherdesk':
        this.box(ctx, x, y, w, h, 30, '#c8864a', '#8d5428');
        ctx.fillStyle = '#6e3f1c'; this.rr(ctx, x + w / 2 - 10, y + h - 22, 20, 14, 3); ctx.fill();
        // apple on desk
        ctx.fillStyle = '#e8283f'; this.ell(ctx, x + w - 14, y - 22, 5, 5); ctx.fill();
        break;
      case 'locker': {
        const H = 80;
        const hid = o.occupied;
        this.box(ctx, x, y, w, h, H, '#8aa0b4', o.color || '#4f7ea8');
        const fy = y + h - H;
        ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = 2;
        for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(x + 8, fy + 10 + i * 5); ctx.lineTo(x + w - 8, fy + 10 + i * 5); ctx.stroke(); }
        ctx.fillStyle = '#d7dde3'; ctx.fillRect(x + w - 9, fy + H / 2 - 6, 3, 12);
        if (hid) {
          // eyes peeking through the vents
          ctx.fillStyle = '#fff';
          this.ell(ctx, x + w / 2 - 5, fy + 15, 3, 2); ctx.fill();
          this.ell(ctx, x + w / 2 + 5, fy + 15, 3, 2); ctx.fill();
        }
        break;
      }
      case 'vending': {
        const H = 92;
        this.box(ctx, x, y, w, h, H, '#c9303e', '#e2404f');
        const fy = y + h - H;
        this.rr(ctx, x + 6, fy + 8, w - 22, H - 26, 3); this.fillStroke(ctx, '#bfe9ff', 2);
        const cols = ['#ffcf3b', '#ff6a3d', '#7bd389', '#ff3b8a', '#3bb4ff'];
        for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) {
          ctx.fillStyle = cols[(r * 3 + c) % cols.length];
          this.rr(ctx, x + 10 + c * ((w - 30) / 3), fy + 13 + r * 15, (w - 36) / 3, 10, 2); ctx.fill();
        }
        ctx.fillStyle = '#222'; ctx.fillRect(x + w - 13, fy + 16, 6, 10);
        ctx.fillStyle = '#ffd23f'; ctx.fillRect(x + w - 12, fy + 30, 4, 4);
        ctx.fillStyle = '#1a1a1a'; ctx.fillRect(x + 10, y + h - 14, w - 30, 8);
        break;
      }
      case 'table':
        ctx.fillStyle = '#555'; ctx.fillRect(x + 8, y + h - 20, 5, 20); ctx.fillRect(x + w - 13, y + h - 20, 5, 20);
        this.box(ctx, x, y, w, h, 22, '#e6e1d3', '#a9a395');
        if (o.trays) for (let i = 0; i < 3; i++) { ctx.fillStyle = '#ff8a3d'; this.rr(ctx, x + 14 + i * (w / 3), y - 18, 24, 14, 3); ctx.fill(); }
        break;
      case 'bookshelf': {
        const H = 84;
        this.box(ctx, x, y, w, h, H, '#9c6a3f', '#7a4d26');
        const fy = y + h - H;
        const bc = ['#e8283f', '#3f7fd1', '#ffcf3b', '#53b36a', '#a05bd6', '#ff8a3d'];
        for (let r = 0; r < 3; r++) {
          ctx.fillStyle = '#4a2c14'; ctx.fillRect(x + 4, fy + 8 + r * 24 + 18, w - 8, 3);
          for (let i = 0; i < Math.floor((w - 10) / 8); i++) {
            ctx.fillStyle = bc[(i * 7 + r * 3 + (o.seed || 0)) % bc.length];
            ctx.fillRect(x + 6 + i * 8, fy + 8 + r * 24 + (i % 3), 6, 18 - (i % 3));
          }
        }
        break;
      }
      case 'crate':
        this.box(ctx, x, y, w, h, 34, '#c99a5a', '#a87a3e');
        ctx.strokeStyle = '#7a5226'; ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.moveTo(x + 3, y + h - 31); ctx.lineTo(x + w - 3, y + h - 3); ctx.moveTo(x + w - 3, y + h - 31); ctx.lineTo(x + 3, y + h - 3); ctx.stroke();
        break;
      case 'shelf': {
        const H = 70;
        this.box(ctx, x, y, w, h, H, '#9aa3ab', '#6f7881');
        const fy = y + h - H;
        for (let r = 0; r < 3; r++) {
          ctx.fillStyle = '#4c535a'; ctx.fillRect(x + 3, fy + 20 + r * 20, w - 6, 3);
          for (let i = 0; i < 3; i++) { ctx.fillStyle = ['#d4a15a', '#e8e1cf', '#c96b4a'][(i + r) % 3]; ctx.fillRect(x + 6 + i * (w - 12) / 3, fy + 8 + r * 20, (w - 18) / 3, 12); }
        }
        break;
      }
      case 'plant':
        this.rr(ctx, x + 4, y - 6, w - 8, h + 6, 4); this.fillStroke(ctx, '#c4683a');
        for (let i = 0; i < 5; i++) {
          const a = -Math.PI / 2 + (i - 2) * 0.5 + Math.sin(time * 1.5 + i) * 0.05;
          ctx.save(); ctx.translate(x + w / 2, y - 6); ctx.rotate(a);
          this.ell(ctx, 16, 0, 16, 6); this.fillStroke(ctx, i % 2 ? '#3fae5a' : '#2e9150', 2);
          ctx.restore();
        }
        break;
      case 'bench':
        ctx.fillStyle = '#444'; ctx.fillRect(x + 6, y + h - 12, 4, 12); ctx.fillRect(x + w - 10, y + h - 12, 4, 12);
        this.box(ctx, x, y, w, h, 14, '#b98a54', '#8d6235');
        break;
      case 'trash':
        this.rr(ctx, x, y - 26, w, h + 26, 5); this.fillStroke(ctx, '#7c8a96');
        this.ell(ctx, x + w / 2, y - 26, w / 2 + 2, 5); this.fillStroke(ctx, '#5f6b75', 2);
        break;
      case 'bleachers': {
        const steps = 3, sh = 18;
        for (let i = 0; i < steps; i++) {
          this.box(ctx, x, y + i * (h / steps), w, h / steps, sh * (steps - i), i % 2 ? '#2f6db5' : '#3f86d6', '#25578f');
        }
        break;
      }
      case 'mat':
        this.rr(ctx, x, y, w, h, 6); this.fillStroke(ctx, '#3f7fd1', 2);
        ctx.strokeStyle = '#2d5ea0'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(x + w / 2, y + 4); ctx.lineTo(x + w / 2, y + h - 4); ctx.stroke();
        break;
      case 'xmastree': {
        ctx.fillStyle = '#6b3f1f'; ctx.fillRect(x + w / 2 - 6, y - 6, 12, h + 6);
        for (let i = 0; i < 3; i++) {
          const ty = y - 18 - i * 26, tw = w * (1 - i * 0.22);
          ctx.beginPath(); ctx.moveTo(x + w / 2 - tw / 2, ty); ctx.lineTo(x + w / 2 + tw / 2, ty); ctx.lineTo(x + w / 2, ty - 42); ctx.closePath();
          this.fillStroke(ctx, '#2e9150');
        }
        const bc = ['#ff3b5c', '#ffd23f', '#3bb4ff', '#fff'];
        for (let i = 0; i < 9; i++) {
          const on = Math.floor(time * 2 + i) % 3 !== 0;
          ctx.fillStyle = on ? bc[i % 4] : '#555';
          this.ell(ctx, x + w / 2 + Math.sin(i * 2.3) * (w * 0.32 - i * 2), y - 22 - i * 9, 3.5, 3.5); ctx.fill();
        }
        this.star(ctx, x + w / 2, y - 98, 9, '#ffd23f');
        break;
      }
      case 'present':
        this.box(ctx, x, y, w, h, 24, o.color2 || '#ff6b8b', o.color || '#e8283f');
        ctx.fillStyle = '#ffd23f'; ctx.fillRect(x + w / 2 - 3, y - 24, 6, h + 24);
        break;
      case 'catstatue': {
        const cx = x + w / 2;
        this.rr(ctx, x, y - 6, w, h + 6, 4); this.fillStroke(ctx, '#55485f');
        this.ell(ctx, cx, y - 26, 16, 20); this.fillStroke(ctx, '#111015');
        this.ell(ctx, cx, y - 54, 13, 12); this.fillStroke(ctx, '#111015');
        for (const s of [-1, 1]) {
          ctx.beginPath(); ctx.moveTo(cx + s * 4, y - 62); ctx.lineTo(cx + s * 12, y - 74); ctx.lineTo(cx + s * 13, y - 56); ctx.closePath(); this.fillStroke(ctx, '#111015', 2);
          ctx.fillStyle = pal.trim; this.ell(ctx, cx + s * 5, y - 55, 3, 3.5); ctx.fill();
          ctx.fillStyle = '#000'; ctx.fillRect(cx + s * 5 - 0.7, y - 58, 1.4, 6);
        }
        ctx.strokeStyle = '#111015'; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.moveTo(cx + 14, y - 12); ctx.quadraticCurveTo(cx + 28, y - 20, cx + 22, y - 40); ctx.stroke();
        break;
      }
      case 'sleepingbag': {
        const c = o.color || '#3f7fd1';
        this.rr(ctx, x, y, w, h, 10); this.fillStroke(ctx, c);
        ctx.fillStyle = 'rgba(255,255,255,0.18)'; this.rr(ctx, x + w * 0.3, y + 3, w * 0.7 - 4, h - 6, 8); ctx.fill();
        this.rr(ctx, x + 4, y + 4, w * 0.24, h - 8, 6); this.fillStroke(ctx, '#f5f0e6', 2);
        ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(x + w * 0.3, y + h / 2); ctx.lineTo(x + w - 6, y + h / 2); ctx.stroke();
        break;
      }
      case 'shopbag': {
        const lift = o.lift || 0;
        const bx = x, by = y - lift;
        ctx.save(); ctx.translate(bx + w / 2, by + h);
        const bob = Math.sin(time * 3) * 1;
        this.rr(ctx, -12, -26 + bob, 24, 26, 3); this.fillStroke(ctx, '#d9b27c');
        ctx.strokeStyle = OL; ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.arc(0, -26 + bob, 7, Math.PI, 0); ctx.stroke();
        ctx.fillStyle = '#2e9150'; ctx.font = '900 14px "Baloo 2", system-ui'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('$', 0, -12 + bob);
        ctx.restore();
        break;
      }
      case 'crafting_table':
        ctx.fillStyle = '#5b3a1d'; ctx.fillRect(x + 4, y + h - 26, 5, 26); ctx.fillRect(x + w - 9, y + h - 26, 5, 26);
        this.box(ctx, x, y, w, h, 30, '#c58b4c', '#8f5c2b');
        ctx.strokeStyle = '#6e4420'; ctx.lineWidth = 1.5;
        for (let i = 1; i < 3; i++) {
          ctx.beginPath(); ctx.moveTo(x + (w * i) / 3, y - 30); ctx.lineTo(x + (w * i) / 3, y + h - 30); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(x, y - 30 + (h * i) / 3); ctx.lineTo(x + w, y - 30 + (h * i) / 3); ctx.stroke();
        }
        // hammer
        ctx.save(); ctx.translate(x + w * 0.65, y - 18); ctx.rotate(-0.5);
        ctx.fillStyle = '#7a4d26'; ctx.fillRect(-2, -2, 18, 4); ctx.fillStyle = '#9aa3ab'; ctx.fillRect(14, -6, 6, 12);
        ctx.restore();
        break;
      case 'hideout': {
        this.box(ctx, x, y, w, h, 46, '#c79b62', '#b0844c');
        ctx.fillStyle = o.occupied ? '#1b1424' : '#3b2a1a';
        this.rr(ctx, x + w / 2 - 12, y + h - 30, 24, 28, 6); ctx.fill();
        if (o.occupied) { ctx.fillStyle = '#fff'; this.ell(ctx, x + w / 2 - 4, y + h - 20, 2.5, 3); ctx.fill(); this.ell(ctx, x + w / 2 + 4, y + h - 20, 2.5, 3); ctx.fill(); }
        ctx.strokeStyle = '#7a5226'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(x, y - 46); ctx.lineTo(x - 8, y - 56); ctx.moveTo(x + w, y - 46); ctx.lineTo(x + w + 8, y - 56); ctx.stroke();
        break;
      }
      case 'nook': {
        // staircase with a dark hiding space underneath
        ctx.fillStyle = '#0c0812';
        ctx.beginPath(); ctx.moveTo(x, y + h); ctx.lineTo(x + w, y + h); ctx.lineTo(x + w, y + h - 70); ctx.closePath(); ctx.fill();
        const steps = 6;
        for (let i = 0; i < steps; i++) {
          const sx = x + (w / steps) * i, sh = ((i + 1) / steps) * 70;
          this.rr(ctx, sx, y + h - sh - 8, w / steps + 1, 10, 2); this.fillStroke(ctx, '#7a6a8a', 2);
        }
        if (o.occupied) { ctx.fillStyle = '#fff'; this.ell(ctx, x + w - 24, y + h - 14, 2.5, 3); ctx.fill(); this.ell(ctx, x + w - 16, y + h - 14, 2.5, 3); ctx.fill(); }
        else { ctx.fillStyle = pal.trim; this.ell(ctx, x + w - 22, y + h - 16, 2, 2); ctx.fill(); }
        break;
      }
      case 'loosefork':
        ctx.save(); ctx.translate(x + w / 2 - 10, y + h / 2); ctx.rotate(o.rot || 0.3);
        this.fork(ctx, 1, 12);
        ctx.restore();
        break;
      case 'pillar':
        this.box(ctx, x, y, w, h, 90, '#5a4766', '#3f3149');
        ctx.fillStyle = pal.trim; ctx.fillRect(x, y + h - 60, w, 4);
        break;
      default:
        this.box(ctx, x, y, w, h, 20, '#999', '#777');
    }
  },

  digSpot(ctx, s, time, floorKind) {
    if (s.cd > 0) {
      ctx.fillStyle = 'rgba(40,25,15,0.55)'; this.ell(ctx, s.x, s.y, 14, 7); ctx.fill();
      return;
    }
    // subtle crossed-tape / loose board marker + sparkle
    ctx.save();
    ctx.globalAlpha = 0.85;
    if (s.kind === 'carpet') {
      ctx.strokeStyle = 'rgba(255,230,160,0.8)'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(s.x - 8, s.y - 5); ctx.lineTo(s.x + 8, s.y + 5); ctx.moveTo(s.x + 8, s.y - 5); ctx.lineTo(s.x - 8, s.y + 5); ctx.stroke();
    } else {
      ctx.fillStyle = 'rgba(90,55,25,0.55)'; this.rr(ctx, s.x - 14, s.y - 5, 28, 10, 2); ctx.fill();
      ctx.strokeStyle = 'rgba(255,230,160,0.7)'; ctx.lineWidth = 1.5; ctx.stroke();
    }
    const tw = (Math.sin(time * 4 + s.x) + 1) / 2;
    ctx.globalAlpha = 0.4 + tw * 0.6;
    this.sparkle(ctx, s.x + 8, s.y - 10, 3 + tw * 3);
    ctx.restore();
  },

  sparkle(ctx, x, y, r) {
    ctx.fillStyle = '#fff6b0';
    ctx.beginPath();
    ctx.moveTo(x, y - r); ctx.lineTo(x + r * 0.25, y - r * 0.25); ctx.lineTo(x + r, y); ctx.lineTo(x + r * 0.25, y + r * 0.25);
    ctx.lineTo(x, y + r); ctx.lineTo(x - r * 0.25, y + r * 0.25); ctx.lineTo(x - r, y); ctx.lineTo(x - r * 0.25, y - r * 0.25);
    ctx.closePath(); ctx.fill();
  },

  pickup(ctx, pk, time) {
    const bob = Math.sin(time * 4 + pk.x) * 3;
    this.shadow(ctx, pk.x, pk.y, 10, 4, 0.22);
    ctx.save();
    ctx.shadowColor = 'rgba(255,240,170,0.9)'; ctx.shadowBlur = 10;
    this.drawIcon(ctx, pk.id, pk.x, pk.y - 14 + bob, 26);
    ctx.restore();
  },

  // ---------------------------------------------------------
  // Doors (drawn every frame so lock state can change)
  // ---------------------------------------------------------
  door(ctx, d, room, pal, locked, time) {
    if (d.side === 'top') {
      const w = T * 1.6, H = 74, x = d.x - w / 2, y = 2 * T - H;
      ctx.fillStyle = '#2a2030'; ctx.fillRect(x - 4, y - 4, w + 8, H + 4);
      if (d.kind === 'stairs' || d.kind === 'boss') {
        ctx.fillStyle = '#120c18'; ctx.fillRect(x, y, w, H);
        if (d.kind === 'stairs') {
          for (let i = 0; i < 5; i++) { ctx.fillStyle = i % 2 ? '#6b5a7a' : '#7d6c8c'; ctx.fillRect(x + 6 + i * 4, y + H - 12 - i * 13, w - 12 - i * 8, 12); }
        } else {
          ctx.fillStyle = '#7a1022'; ctx.fillRect(x, y, w, H);
          ctx.fillStyle = '#ffcf3b'; ctx.font = '900 30px "Baloo 2", system-ui'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText('!', d.x, y + H / 2);
        }
        if (locked) {
          // bars + padlock
          ctx.strokeStyle = '#9aa3ab'; ctx.lineWidth = 3;
          for (let i = 1; i < 5; i++) { ctx.beginPath(); ctx.moveTo(x + (w * i) / 5, y); ctx.lineTo(x + (w * i) / 5, y + H); ctx.stroke(); }
          ctx.fillStyle = '#ffcf3b'; this.rr(ctx, d.x - 10, y + H / 2 - 4, 20, 16, 3); this.fillStroke(ctx, '#ffcf3b', 2);
          ctx.strokeStyle = OL; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(d.x, y + H / 2 - 4, 6, Math.PI, 0); ctx.stroke();
        }
      } else {
        this.rr(ctx, x, y, w, H, 3); this.fillStroke(ctx, room.safeTarget ? '#3f9a63' : pal.door, 2.5);
        ctx.fillStyle = '#bfe9ff'; this.rr(ctx, x + w / 2 - 9, y + 10, 18, 18, 2); ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = OL; ctx.stroke();
        ctx.fillStyle = '#ffd23f'; this.ell(ctx, x + w - 10, y + H / 2 + 6, 3.5, 3.5); ctx.fill();
      }
      // plaque
      const label = d.sign || d.label;
      ctx.font = '800 11px "Baloo 2", system-ui';
      const tw = ctx.measureText(label).width + 12;
      this.rr(ctx, d.x - tw / 2, y - 18, tw, 15, 4); this.fillStroke(ctx, d.safe ? '#3fae5a' : '#f6f1e3', 1.5);
      ctx.fillStyle = d.safe ? '#fff' : OL; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(label, d.x, y - 10);
    } else {
      // opening in the bottom wall
      const w = T * 1.6, x = d.x - w / 2, y = room.H - T / 2;
      ctx.fillStyle = '#16101c'; ctx.fillRect(x, y, w, T / 2);
      ctx.fillStyle = '#8a5a3a'; this.rr(ctx, x + 6, y - 12, w - 12, 10, 3); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.font = '800 11px "Baloo 2", system-ui'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('▼ ' + (d.sign || d.label), d.x, y + 10);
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
    // floor
    const fk = room.floorKind;
    if (fk === 'tiles') {
      for (let ty = 2; ty < room.h; ty++) for (let tx = 0; tx < room.w; tx++) {
        ctx.fillStyle = (tx + ty) % 2 ? pal.floor : pal.floor2;
        ctx.fillRect(tx * T, ty * T, T, T);
      }
    } else {
      ctx.fillStyle = pal.boards; ctx.fillRect(0, 2 * T, W, H - 2 * T);
      for (let yy = 2 * T; yy < H; yy += 16) {
        ctx.fillStyle = ((yy / 16) | 0) % 2 ? pal.boards : pal.boards2; ctx.fillRect(0, yy, W, 16);
        ctx.fillStyle = 'rgba(0,0,0,0.15)'; ctx.fillRect(0, yy, W, 1);
        const off = ((yy / 16) | 0) % 3 * 37;
        for (let xx = off; xx < W; xx += 110) ctx.fillRect(xx, yy, 1, 16);
      }
      if (fk === 'gym') {
        ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 3;
        const my = (2 * T + H) / 2 + 10;
        ctx.strokeRect(T * 1.5, 2 * T + 60, W - T * 3, H - 2 * T - 90);
        ctx.beginPath(); ctx.moveTo(W / 2, 2 * T + 60); ctx.lineTo(W / 2, H - 30); ctx.stroke();
        ctx.beginPath(); ctx.arc(W / 2, my, 50, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = 'rgba(232,40,63,0.7)';
        ctx.beginPath(); ctx.arc(T * 1.5, my, 90, -Math.PI / 2, Math.PI / 2); ctx.stroke();
        ctx.beginPath(); ctx.arc(W - T * 1.5, my, 90, Math.PI / 2, Math.PI * 1.5); ctx.stroke();
      }
    }
    // carpets & rugs
    for (const cp of room.carpets) {
      this.rr(ctx, cp.x, cp.y, cp.w, cp.h, 8); ctx.fillStyle = cp.color || pal.carpet; ctx.fill();
      ctx.strokeStyle = 'rgba(255,220,120,0.6)'; ctx.lineWidth = 3;
      this.rr(ctx, cp.x + 8, cp.y + 8, cp.w - 16, cp.h - 16, 5); ctx.stroke();
    }
    // paw prints on floor 5
    if (floor === 5) {
      ctx.fillStyle = 'rgba(255,95,162,0.15)';
      for (let i = 0; i < W / 160; i++) {
        const px = 80 + i * 160, py = 2 * T + 60 + (i % 2) * 90;
        if (py > H - 40) continue;
        this.ell(ctx, px, py, 26, 22); ctx.fill();
        for (let k = -1.5; k <= 1.5; k++) { this.ell(ctx, px + k * 16, py - 30 - Math.abs(k) * -4, 8, 10); ctx.fill(); }
      }
    }
    // top wall face
    ctx.fillStyle = pal.wall; ctx.fillRect(0, 0, W, 2 * T);
    ctx.fillStyle = pal.wain; ctx.fillRect(0, 1.25 * T, W, 0.75 * T);
    ctx.fillStyle = pal.trim; ctx.fillRect(0, 1.25 * T - 3, W, 4);
    ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(0, 2 * T - 5, W, 5);
    ctx.fillStyle = 'rgba(0,0,0,0.18)'; ctx.fillRect(0, 2 * T, W, 8);
    // wall decor
    for (const d of room.wallDecor) this.wallDecor(ctx, d, pal, floor);
    // festive lights on floor 2
    if (floor === 2) {
      ctx.strokeStyle = '#1b1424'; ctx.lineWidth = 1.5;
      ctx.beginPath();
      for (let x = 0; x <= W; x += 10) ctx.lineTo(x, 8 + Math.sin(x / 40) * 6 + 6);
      ctx.stroke();
      const lc = ['#ff3b5c', '#ffd23f', '#3bb4ff', '#53e07a'];
      for (let x = 20, i = 0; x < W; x += 40, i++) {
        ctx.fillStyle = lc[i % 4]; this.ell(ctx, x, 14 + Math.sin(x / 40) * 6 + 6, 4, 5); ctx.fill();
      }
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      for (let x = 0; x < W; x += 24) { this.ell(ctx, x + 12, 2 * T - 6, 14, 5); ctx.fill(); }
    }
    // side walls
    ctx.fillStyle = pal.wain; ctx.fillRect(0, 0, T / 2, H); ctx.fillRect(W - T / 2, 0, T / 2, H);
    ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.fillRect(T / 2, 2 * T, 6, H - 2 * T); ctx.fillRect(W - T / 2 - 6, 2 * T, 6, H - 2 * T);
    return c;
  },

  wallDecor(ctx, d, pal, floor) {
    const { x } = d;
    switch (d.type) {
      case 'blackboard':
        this.rr(ctx, x, 10, d.w, 44, 3); this.fillStroke(ctx, '#2f4a3a', 3, '#8a5a34');
        ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 1.5;
        ctx.font = '600 13px "Baloo 2", system-ui'; ctx.fillStyle = 'rgba(255,255,255,0.8)'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
        ctx.fillText(d.text || '2 + 2 = 4', x + 12, 26);
        ctx.beginPath(); ctx.moveTo(x + 12, 40); ctx.quadraticCurveTo(x + 40, 34, x + 70, 42); ctx.stroke();
        ctx.fillStyle = '#eee'; ctx.fillRect(x + d.w - 30, 52, 12, 3);
        break;
      case 'window':
        this.rr(ctx, x, 8, 50, 36, 3); this.fillStroke(ctx, floor >= 3 ? '#1d1736' : '#bfe9ff', 3, '#f6f1e3');
        ctx.strokeStyle = '#f6f1e3'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(x + 25, 8); ctx.lineTo(x + 25, 44); ctx.moveTo(x, 26); ctx.lineTo(x + 50, 26); ctx.stroke();
        if (floor >= 3) { ctx.fillStyle = '#ffe88a'; this.ell(ctx, x + 12, 17, 4, 4); ctx.fill(); }
        if (floor === 2) { ctx.fillStyle = '#fff'; for (let i = 0; i < 5; i++) { this.ell(ctx, x + 6 + i * 10, 14 + (i % 3) * 9, 1.6, 1.6); ctx.fill(); } }
        break;
      case 'poster': {
        const colors = ['#ffcf3b', '#ff6b8b', '#7bd389', '#3bb4ff'];
        ctx.save(); ctx.translate(x + 15, 26); ctx.rotate(d.rot || 0);
        this.rr(ctx, -15, -16, 30, 34, 2); this.fillStroke(ctx, colors[(d.seed || 0) % 4], 2);
        if (floor >= 3) {
          // black cat poster
          ctx.fillStyle = '#111';
          this.ell(ctx, 0, 4, 9, 9); ctx.fill();
          ctx.beginPath(); ctx.moveTo(-8, -1); ctx.lineTo(-6, -11); ctx.lineTo(-2, -4); ctx.moveTo(8, -1); ctx.lineTo(6, -11); ctx.lineTo(2, -4); ctx.fill();
          ctx.fillStyle = pal.trim; this.ell(ctx, -3.5, 3, 1.8, 2.2); ctx.fill(); this.ell(ctx, 3.5, 3, 1.8, 2.2); ctx.fill();
        } else {
          ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fillRect(-10, -10, 20, 3); ctx.fillRect(-10, -4, 14, 3);
          this.star(ctx, 0, 8, 6, '#fff');
        }
        ctx.restore();
        break;
      }
      case 'clock':
        this.ell(ctx, x, 24, 13, 13); this.fillStroke(ctx, '#fff', 2.5);
        ctx.strokeStyle = OL; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x, 24); ctx.lineTo(x, 15); ctx.moveTo(x, 24); ctx.lineTo(x + 7, 26); ctx.stroke();
        break;
      case 'sign':
        this.rr(ctx, x, 14, d.w, 26, 6); this.fillStroke(ctx, d.color || '#3fae5a', 2.5);
        ctx.fillStyle = '#fff'; ctx.font = '900 15px "Baloo 2", system-ui'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(d.text, x + d.w / 2, 28);
        break;
      case 'eyes':
        for (let i = 0; i < 2; i++) {
          ctx.fillStyle = pal.trim; this.ell(ctx, x + i * 18, 26, 6, 7); ctx.fill();
          ctx.fillStyle = '#000'; ctx.fillRect(x + i * 18 - 1, 20, 2, 12);
        }
        break;
      case 'bigcat': {
        // giant cat face on the arena wall
        const cx = x;
        ctx.fillStyle = '#0b0710';
        this.ell(ctx, cx, 46, 70, 40); ctx.fill();
        ctx.beginPath(); ctx.moveTo(cx - 60, 30); ctx.lineTo(cx - 48, -4); ctx.lineTo(cx - 24, 14); ctx.fill();
        ctx.beginPath(); ctx.moveTo(cx + 60, 30); ctx.lineTo(cx + 48, -4); ctx.lineTo(cx + 24, 14); ctx.fill();
        ctx.fillStyle = pal.trim; this.ell(ctx, cx - 26, 40, 14, 12); ctx.fill(); this.ell(ctx, cx + 26, 40, 14, 12); ctx.fill();
        ctx.fillStyle = '#000'; this.ell(ctx, cx - 26, 40, 3, 10); ctx.fill(); this.ell(ctx, cx + 26, 40, 3, 10); ctx.fill();
        break;
      }
      case 'pennant':
        ctx.fillStyle = d.color || '#e8283f';
        ctx.beginPath(); ctx.moveTo(x, 12); ctx.lineTo(x + 50, 22); ctx.lineTo(x, 32); ctx.closePath(); ctx.fill();
        ctx.lineWidth = 2; ctx.strokeStyle = OL; ctx.stroke();
        break;
      case 'hoop':
        this.rr(ctx, x - 26, 4, 52, 34, 3); this.fillStroke(ctx, '#fff', 2.5);
        ctx.strokeStyle = '#ff6a3d'; ctx.lineWidth = 3; this.ell(ctx, x, 44, 14, 4); ctx.stroke();
        break;
      case 'menu':
        this.rr(ctx, x, 8, d.w, 40, 4); this.fillStroke(ctx, '#2a2a2a', 3, '#888');
        ctx.fillStyle = '#ffd23f'; ctx.font = '800 12px "Baloo 2", system-ui'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('LUNCH MENU', x + d.w / 2, 18);
        ctx.fillStyle = '#fff'; ctx.font = '600 10px "Baloo 2", system-ui';
        ctx.fillText('Hot dogs · Burgers · Apples', x + d.w / 2, 34);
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
  drawIcon(ctx, id, x, y, size) {
    ctx.drawImage(this.icon(id), x - size / 2, y - size / 2, size, size);
  },

  paintIcon(ctx, id) {
    ctx.lineJoin = 'round';
    const scrap = (c1, c2) => {
      ctx.beginPath(); ctx.moveTo(-16, 8); ctx.lineTo(-8, -14); ctx.lineTo(10, -16); ctx.lineTo(18, 2); ctx.lineTo(6, 16); ctx.lineTo(-12, 16); ctx.closePath();
      this.fillStroke(ctx, c1, 3);
      ctx.fillStyle = c2; ctx.beginPath(); ctx.moveTo(-6, -8); ctx.lineTo(6, -10); ctx.lineTo(2, -2); ctx.closePath(); ctx.fill();
    };
    switch (id) {
      case 'fork': case 'fork_copper': case 'fork_iron': case 'fork_gold': case 'fork_diamond': {
        const tier = CONFIG.weapons[id].tier;
        ctx.save(); ctx.rotate(-Math.PI / 4); ctx.translate(-20, 0); ctx.scale(1.25, 1.25); this.fork(ctx, tier, 22); ctx.restore();
        if (tier >= 4) { this.sparkle(ctx, 14, -16, 5); }
        break;
      }
      case 'coin':
        this.ell(ctx, 0, 0, 18, 18); this.fillStroke(ctx, '#ffcd38', 3);
        this.ell(ctx, 0, 0, 12, 12); ctx.strokeStyle = '#d9a21a'; ctx.lineWidth = 2.5; ctx.stroke();
        ctx.fillStyle = '#d9a21a'; ctx.font = '900 16px "Baloo 2", system-ui'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('G', 0, 1);
        break;
      case 'wood':
        ctx.save(); ctx.rotate(-0.4);
        this.rr(ctx, -20, -8, 40, 16, 4); this.fillStroke(ctx, '#b77a3f', 3);
        ctx.strokeStyle = '#7a4d26'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-14, -2); ctx.lineTo(12, -2); ctx.moveTo(-8, 3); ctx.lineTo(16, 3); ctx.stroke();
        this.ell(ctx, 20, 0, 4, 8); this.fillStroke(ctx, '#e0b07a', 2);
        ctx.restore();
        break;
      case 'iron': scrap('#a9b3bd', '#e6ecf0'); break;
      case 'copper': scrap('#e08a4f', '#ffc49a'); break;
      case 'gold': scrap('#ffcd38', '#fff3b0'); break;
      case 'diamond':
        ctx.beginPath(); ctx.moveTo(-16, -6); ctx.lineTo(-8, -16); ctx.lineTo(8, -16); ctx.lineTo(16, -6); ctx.lineTo(0, 18); ctx.closePath();
        this.fillStroke(ctx, '#7af3ff', 3);
        ctx.strokeStyle = '#2fb6d6'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-16, -6); ctx.lineTo(16, -6); ctx.moveTo(-6, -6); ctx.lineTo(0, 18); ctx.lineTo(6, -6); ctx.stroke();
        this.sparkle(ctx, 10, -12, 4);
        break;
      case 'hotdog':
        ctx.save(); ctx.rotate(-0.3);
        this.rr(ctx, -20, -6, 40, 14, 7); this.fillStroke(ctx, '#e8b56a', 3);
        this.rr(ctx, -22, -10, 44, 9, 5); this.fillStroke(ctx, '#d9493a', 2.5);
        ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(-16, -6);
        for (let i = 0; i < 8; i++) ctx.lineTo(-16 + i * 4.5, -6 + (i % 2 ? -3 : 1)); ctx.stroke();
        ctx.restore();
        break;
      case 'burger':
        ctx.beginPath(); ctx.arc(0, -2, 18, Math.PI, 0); ctx.closePath(); this.fillStroke(ctx, '#e8a24a', 3);
        this.rr(ctx, -20, -2, 40, 5, 2); this.fillStroke(ctx, '#53b36a', 2);
        this.rr(ctx, -18, 3, 36, 7, 3); this.fillStroke(ctx, '#7a3f1f', 2);
        this.rr(ctx, -18, 10, 36, 7, 3); this.fillStroke(ctx, '#e8a24a', 2.5);
        ctx.fillStyle = '#fff6d8'; for (const [a, b] of [[-8, -10], [2, -13], [9, -8]]) { this.ell(ctx, a, b, 2, 1.2); ctx.fill(); }
        break;
      case 'apple':
        this.ell(ctx, 0, 3, 16, 15); this.fillStroke(ctx, '#e8283f', 3);
        ctx.strokeStyle = '#5b3a1d'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(0, -10); ctx.lineTo(2, -18); ctx.stroke();
        this.ell(ctx, 8, -14, 7, 3.5); this.fillStroke(ctx, '#53b36a', 2);
        ctx.fillStyle = 'rgba(255,255,255,0.5)'; this.ell(ctx, -6, -3, 3, 5); ctx.fill();
        break;
      case 'banana':
        ctx.beginPath(); ctx.moveTo(-18, -10); ctx.quadraticCurveTo(-8, 20, 18, 8); ctx.quadraticCurveTo(-2, 10, -12, -12); ctx.closePath();
        this.fillStroke(ctx, '#ffd93b', 3);
        ctx.fillStyle = '#5b3a1d'; ctx.fillRect(-20, -14, 6, 5);
        break;
      case 'energy':
        this.rr(ctx, -10, -18, 20, 36, 4); this.fillStroke(ctx, '#2b2b38', 3);
        ctx.fillStyle = '#7dff4f';
        ctx.beginPath(); ctx.moveTo(2, -12); ctx.lineTo(-5, 2); ctx.lineTo(0, 2); ctx.lineTo(-3, 13); ctx.lineTo(5, -2); ctx.lineTo(0, -2); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#ccc'; ctx.fillRect(-8, -18, 16, 3);
        break;
      case 'cola':
        this.rr(ctx, -10, -18, 20, 36, 4); this.fillStroke(ctx, '#d4202f', 3);
        ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(-10, 2); ctx.bezierCurveTo(-4, -6, 4, 8, 10, 0); ctx.stroke();
        ctx.fillStyle = '#ccc'; ctx.fillRect(-8, -18, 16, 3);
        break;
      case 'water':
        this.rr(ctx, -9, -12, 18, 30, 6); this.fillStroke(ctx, '#9fdcff', 3);
        this.rr(ctx, -5, -19, 10, 8, 2); this.fillStroke(ctx, '#3f7fd1', 2.5);
        ctx.fillStyle = 'rgba(255,255,255,0.6)'; ctx.fillRect(-5, -6, 3, 16);
        ctx.fillStyle = '#3f7fd1'; ctx.fillRect(-9, 2, 18, 6);
        break;
      case 'crafting_table':
        this.box(ctx, -18, 0, 36, 14, 26, '#c58b4c', '#8f5c2b', 3);
        ctx.strokeStyle = '#6e4420'; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.moveTo(-6, -12); ctx.lineTo(-6, 2); ctx.moveTo(6, -12); ctx.lineTo(6, 2); ctx.stroke();
        break;
      case 'hideout_kit':
        this.box(ctx, -18, 2, 36, 14, 26, '#c79b62', '#b0844c', 3);
        ctx.fillStyle = '#3b2a1a'; this.rr(ctx, -6, 0, 12, 14, 3); ctx.fill();
        break;
      case 'key_iron': case 'key_gold': case 'key_copper': case 'key_diamond': {
        const c = { key_iron: '#a9b3bd', key_gold: '#ffcd38', key_copper: '#e08a4f', key_diamond: '#7af3ff' }[id];
        ctx.save(); ctx.rotate(-0.6);
        this.ell(ctx, -10, 0, 10, 10); this.fillStroke(ctx, c, 3);
        ctx.fillStyle = '#1b1424'; this.ell(ctx, -10, 0, 4, 4); ctx.fill();
        this.rr(ctx, -1, -3, 24, 6, 2); this.fillStroke(ctx, c, 3);
        this.rr(ctx, 14, 2, 4, 8, 1); this.fillStroke(ctx, c, 2); this.rr(ctx, 20, 2, 4, 6, 1); this.fillStroke(ctx, c, 2);
        ctx.restore();
        if (id === 'key_diamond') this.sparkle(ctx, 12, -14, 5);
        break;
      }
      case 'boots':
        for (const s of [-1, 1]) {
          ctx.save(); ctx.translate(s * 9, 0);
          this.rr(ctx, -6, -16, 12, 24, 3); this.fillStroke(ctx, '#3f7fd1', 2.5);
          this.rr(ctx, -6, 4, 16, 9, 3); this.fillStroke(ctx, '#3f7fd1', 2.5);
          ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(-6, -10); ctx.lineTo(-14, -16); ctx.lineTo(-6, -4); ctx.fill();
          ctx.restore();
        }
        break;
      case 'fist':
        this.rr(ctx, -12, -10, 24, 20, 8); this.fillStroke(ctx, '#ffffff', 3);
        ctx.strokeStyle = OL; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-4, -10); ctx.lineTo(-4, -2); ctx.moveTo(4, -10); ctx.lineTo(4, -2); ctx.stroke();
        break;
      default:
        this.ell(ctx, 0, 0, 14, 14); this.fillStroke(ctx, '#ccc');
    }
  },
};
