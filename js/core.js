/* =========================================================
 * 露營日記 · core.js
 * 共用工具、繪圖、音效、遊戲引擎、關卡流程
 * ========================================================= */
'use strict';
(function () {
  const W = 960, H = 600, TAU = Math.PI * 2;
  const FONT = '"Noto Sans TC","Microsoft JhengHei","PingFang TC","Heiti TC",sans-serif';

  /* ---------------- 工具 ---------------- */
  const U = {
    W, H, TAU, FONT,
    rand: (a, b) => a + Math.random() * (b - a),
    randi: (a, b) => Math.floor(a + Math.random() * (b - a + 1)),
    pick: a => a[Math.floor(Math.random() * a.length)],
    shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); const t = a[i]; a[i] = a[j]; a[j] = t; } return a; },
    clamp: (v, a, b) => v < a ? a : v > b ? b : v,
    lerp: (a, b, t) => a + (b - a) * t,
    dist: (x1, y1, x2, y2) => Math.hypot(x2 - x1, y2 - y1),
    mix(c1, c2, t) { t = t < 0 ? 0 : t > 1 ? 1 : t; return [c1[0] + (c2[0] - c1[0]) * t, c1[1] + (c2[1] - c1[1]) * t, c1[2] + (c2[2] - c1[2]) * t]; },
    rgb(c, a) { return a == null ? `rgb(${c[0] | 0},${c[1] | 0},${c[2] | 0})` : `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`; },
    ramp(stops, t) {
      if (t <= stops[0][0]) return stops[0][1];
      for (let i = 1; i < stops.length; i++) {
        if (t <= stops[i][0]) { const [t0, c0] = stops[i - 1], [t1, c1] = stops[i]; return U.mix(c0, c1, (t - t0) / (t1 - t0)); }
      }
      return stops[stops.length - 1][1];
    },
    rr(g, x, y, w, h, r) {
      r = Math.max(0, Math.min(r, w / 2, h / 2));
      g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
      g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
    },
    text(g, s, x, y, o = {}) {
      g.save();
      g.font = `${o.weight || 800} ${o.size || 24}px ${FONT}`;
      g.textAlign = o.align || 'center'; g.textBaseline = o.base || 'middle';
      g.globalAlpha = o.alpha == null ? 1 : o.alpha;
      if (o.stroke) { g.lineWidth = o.sw || 5; g.strokeStyle = o.stroke; g.lineJoin = 'round'; g.strokeText(s, x, y); }
      g.fillStyle = o.color || '#fff'; g.fillText(s, x, y);
      g.restore();
    },
    segDist(px, py, ax, ay, bx, by) {
      const dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy;
      let t = l2 ? ((px - ax) * dx + (py - ay) * dy) / l2 : 0; t = t < 0 ? 0 : t > 1 ? 1 : t;
      return Math.hypot(px - ax - dx * t, py - ay - dy * t);
    },
    /** 把點投影到 a→b 線段：回傳 t（0~1 沿線位置）與 d（垂直距離，有正負） */
    proj(px, py, ax, ay, bx, by) {
      const dx = bx - ax, dy = by - ay, L = Math.hypot(dx, dy) || 1;
      const ux = dx / L, uy = dy / L;
      const vx = px - ax, vy = py - ay;
      return { t: (vx * ux + vy * uy) / L, d: vx * -uy + vy * ux, L };
    },
    seeded(seed) { let s = (seed | 0) || 1; return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return ((s >>> 0) % 100000) / 100000; }; },
    stars: n => '★'.repeat(n) + '☆'.repeat(Math.max(0, 3 - n)),
    starsFrom: (p, th) => p >= th[0] ? 3 : p >= th[1] ? 2 : p >= th[2] ? 1 : 0,
    meter(label, v, color, zone, w) {
      v = U.clamp(v, 0, 1);
      const z = zone ? `<em style="left:${zone[0] * 100}%;width:${(zone[1] - zone[0]) * 100}%"></em>` : '';
      return `<span class="m">${label}<b${w ? ` style="width:${w}em"` : ''}>${z}<s style="width:${(v * 100).toFixed(1)}%;background:${color || '#f2b632'}"></s></b></span>`;
    },
    secs: s => `⏱ ${Math.max(0, Math.ceil(s))}s`,
  };

  /* ---------------- 共用繪圖 ---------------- */
  const D = {
    sky(g, top, bot, h = H) {
      const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, top); gr.addColorStop(1, bot);
      g.fillStyle = gr; g.fillRect(0, 0, W, h);
    },
    mountains(g, base, amp, color, seed, freq = 1) {
      g.fillStyle = color; g.beginPath(); g.moveTo(0, H);
      for (let x = 0; x <= W; x += 8) {
        const y = base - amp * (0.55 + 0.3 * Math.sin(x * 0.006 * freq + seed) + 0.15 * Math.sin(x * 0.017 * freq + seed * 2.3));
        g.lineTo(x, y);
      }
      g.lineTo(W, H); g.closePath(); g.fill();
    },
    pine(g, x, y, h, col = '#2f5a3a', trunk = '#5a3d26') {
      g.fillStyle = trunk; g.fillRect(x - h * 0.04, y - h * 0.2, h * 0.08, h * 0.2);
      g.fillStyle = col;
      for (let i = 0; i < 3; i++) {
        const ty = y - h * 0.14 - i * h * 0.25, w = h * (0.36 - i * 0.08);
        g.beginPath(); g.moveTo(x - w, ty); g.lineTo(x, ty - h * 0.42); g.lineTo(x + w, ty); g.closePath(); g.fill();
      }
    },
    /** 圓頂帳篷（正面） */
    tent(g, x, y, s = 1, col = '#e8742a', dark = '#b9531a') {
      g.save(); g.translate(x, y); g.scale(s, s);
      const dome = () => { g.beginPath(); g.moveTo(-125, 0); g.bezierCurveTo(-110, -110, 110, -110, 125, 0); g.closePath(); };
      g.fillStyle = 'rgba(0,0,0,.25)'; g.beginPath(); g.ellipse(0, 4, 135, 14, 0, 0, TAU); g.fill();
      // 營繩（反光繩）＋小營釘
      g.strokeStyle = 'rgba(255,248,210,.7)'; g.lineWidth = 1.2;
      g.beginPath(); g.moveTo(-72, -60); g.lineTo(-172, 2); g.moveTo(72, -60); g.lineTo(172, 2); g.stroke();
      for (const sx of [-172, 172, -128, 128]) { g.strokeStyle = '#c9ccd0'; g.lineWidth = 2.4; g.beginPath(); g.moveTo(sx, 3); g.lineTo(sx + (sx < 0 ? -3 : 3), -7); g.stroke(); g.fillStyle = '#d9483b'; g.fillRect(sx + (sx < 0 ? -5 : 1), -9, 4, 3); }
      g.fillStyle = col; dome(); g.fill();
      g.fillStyle = dark; g.beginPath(); g.moveTo(10, -82); g.bezierCurveTo(70, -80, 118, -60, 125, 0); g.lineTo(55, 0); g.closePath(); g.fill();
      g.fillStyle = '#f3d27a'; g.beginPath(); g.moveTo(-125, 0); g.bezierCurveTo(-110, -40, 110, -40, 125, 0); g.lineTo(125, 4); g.lineTo(-125, 4); g.closePath(); g.globalAlpha = .25; g.fill(); g.globalAlpha = 1;
      // 外帳車縫線
      g.save(); dome(); g.clip();
      g.strokeStyle = 'rgba(0,0,0,.14)'; g.lineWidth = 1.4;
      g.beginPath(); g.moveTo(0, -86); g.quadraticCurveTo(-58, -64, -92, 0); g.moveTo(0, -86); g.quadraticCurveTo(58, -64, 92, 0); g.stroke();
      g.strokeStyle = 'rgba(255,255,255,.12)'; g.lineWidth = 1; g.setLineDash([2, 3]);
      g.beginPath(); g.moveTo(2, -85); g.quadraticCurveTo(-55, -63, -88, 0); g.moveTo(-2, -85); g.quadraticCurveTo(61, -63, 96, 0); g.stroke(); g.setLineDash([]);
      g.restore();
      // 頂部通風口
      g.fillStyle = 'rgba(0,0,0,.28)'; g.beginPath(); g.moveTo(-20, -80); g.quadraticCurveTo(0, -96, 20, -80); g.lineTo(14, -76); g.quadraticCurveTo(0, -84, -14, -76); g.closePath(); g.fill();
      g.strokeStyle = 'rgba(255,255,255,.25)'; g.lineWidth = 0.8; for (let k = -10; k <= 10; k += 5) { g.beginPath(); g.moveTo(k, -86 + Math.abs(k) * 0.4); g.lineTo(k * 0.7, -78); g.stroke(); }
      // 營繩扣點（三角織帶）
      g.fillStyle = 'rgba(30,30,30,.55)';
      for (const sx of [-1, 1]) { g.beginPath(); g.moveTo(sx * 66, -64); g.lineTo(sx * 78, -58); g.lineTo(sx * 70, -54); g.closePath(); g.fill(); }
      for (const sx of [-1, 1]) { g.beginPath(); g.moveTo(sx * 118, -2); g.lineTo(sx * 130, 3); g.lineTo(sx * 116, 4); g.closePath(); g.fill(); }
      // 門（開著）＋捲起的門簾＋拉鍊
      g.fillStyle = '#3a2a20'; g.beginPath(); g.moveTo(-36, 0); g.quadraticCurveTo(-30, -66, 0, -70); g.quadraticCurveTo(30, -66, 36, 0); g.closePath(); g.fill();
      g.fillStyle = 'rgba(255,255,255,.06)'; g.beginPath(); g.moveTo(-22, 0); g.quadraticCurveTo(-18, -40, 0, -44); g.quadraticCurveTo(18, -40, 22, 0); g.closePath(); g.fill();
      g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 1.2; g.setLineDash([1.6, 1.6]);
      g.beginPath(); g.moveTo(-38, 0); g.quadraticCurveTo(-32, -69, 0, -73); g.quadraticCurveTo(32, -69, 38, 0); g.stroke(); g.setLineDash([]);
      g.fillStyle = dark; U.rr(g, -26, -72, 52, 9, 4.5); g.fill();
      g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(-8, -68); g.lineTo(-8, -60); g.moveTo(8, -68); g.lineTo(8, -60); g.stroke();
      g.fillStyle = '#222'; U.rr(g, -40, -6, 5, 8, 1.5); g.fill(); U.rr(g, 35, -6, 5, 8, 1.5); g.fill();
      g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 2; dome(); g.stroke();
      g.restore();
    },
    /** 火焰；k 為火勢 0~1.5 */
    fire(g, x, y, s, t, k = 1) {
      if (k <= 0.02) return;
      g.save(); g.translate(x, y); g.scale(s, s);
      const R = 150 * Math.min(1.4, k);
      const rg = g.createRadialGradient(0, -30, 5, 0, -30, R);
      rg.addColorStop(0, 'rgba(255,170,60,0.42)'); rg.addColorStop(1, 'rgba(255,120,30,0)');
      g.fillStyle = rg; g.beginPath(); g.arc(0, -30, R, 0, TAU); g.fill();
      const layers = [['#d9381e', 1], ['#f27a1a', 0.78], ['#ffc23a', 0.55], ['#fff1a8', 0.3]];
      for (const [col, sc] of layers) {
        g.fillStyle = col;
        for (let i = -2; i <= 2; i++) {
          const ph = t * 6 + i * 1.7;
          const h = (70 + 18 * Math.sin(ph) + 10 * Math.sin(ph * 2.3)) * sc * k * (1 - Math.abs(i) * 0.18);
          const w = (16 + 4 * Math.sin(ph * 1.3)) * sc * Math.max(0.45, Math.min(1.2, k));
          const ox = i * 11 * sc * Math.min(1.2, 0.6 + k * 0.4) + Math.sin(t * 3 + i) * 3;
          g.beginPath(); g.moveTo(ox - w, 0);
          g.quadraticCurveTo(ox - w * 0.9, -h * 0.5, ox + Math.sin(ph) * 6, -h);
          g.quadraticCurveTo(ox + w * 0.9, -h * 0.5, ox + w, 0);
          g.closePath(); g.fill();
        }
      }
      g.restore();
    },
    /** 火主焰尖端高度（給棉花糖用） */
    flameH(t, k = 1) { const ph = t * 6; return (70 + 18 * Math.sin(ph) + 10 * Math.sin(ph * 2.3)) * k; },
    /** 石頭火圈 + 木柴 */
    pit(g, x, y, s = 1, logs = true, burnt = 0) {
      g.save(); g.translate(x, y); g.scale(s, s);
      g.fillStyle = 'rgba(0,0,0,.3)'; g.beginPath(); g.ellipse(0, 6, 95, 24, 0, 0, TAU); g.fill();
      g.fillStyle = '#3b3026'; g.beginPath(); g.ellipse(0, 0, 78, 18, 0, 0, TAU); g.fill();
      if (logs) {
        const lc = U.rgb(U.mix([122, 80, 46], [40, 30, 25], burnt));
        g.strokeStyle = lc; g.lineCap = 'round'; g.lineWidth = 14;
        g.beginPath(); g.moveTo(-55, 4); g.lineTo(45, -14); g.moveTo(55, 4); g.lineTo(-45, -14); g.stroke();
        g.strokeStyle = 'rgba(0,0,0,.25)'; g.lineWidth = 3;
        g.beginPath(); g.moveTo(-55, 8); g.lineTo(45, -10); g.stroke();
      }
      const stones = 11;
      for (let i = 0; i < stones; i++) {
        const a = i / stones * TAU + 0.2;
        const sx = Math.cos(a) * 84, sy = Math.sin(a) * 22;
        if (sy < -5) continue;
        g.fillStyle = i % 2 ? '#8a8a85' : '#9d9c96';
        g.beginPath(); g.ellipse(sx, sy + 2, 18, 11, 0, 0, TAU); g.fill();
        g.fillStyle = 'rgba(255,255,255,.18)'; g.beginPath(); g.ellipse(sx - 4, sy - 2, 8, 4, 0, 0, TAU); g.fill();
      }
      g.restore();
    },
    pitBack(g, x, y, s = 1) {
      g.save(); g.translate(x, y); g.scale(s, s);
      const stones = 11;
      for (let i = 0; i < stones; i++) {
        const a = i / stones * TAU + 0.2;
        const sx = Math.cos(a) * 84, sy = Math.sin(a) * 22;
        if (sy >= -5) continue;
        g.fillStyle = '#7d7c77'; g.beginPath(); g.ellipse(sx, sy + 2, 16, 10, 0, 0, TAU); g.fill();
      }
      g.restore();
    },
    /** 坐著的人（剪影風） */
    person(g, x, y, col, s = 1, face = 1, lit = 0.6) {
      g.save(); g.translate(x, y); g.scale(s * face, s);
      g.fillStyle = 'rgba(0,0,0,.25)'; g.beginPath(); g.ellipse(0, 4, 32, 7, 0, 0, TAU); g.fill();
      g.fillStyle = U.rgb(U.mix([30, 30, 40], col, lit));
      g.beginPath(); g.moveTo(-24, 0); g.quadraticCurveTo(-26, -48, 0, -52); g.quadraticCurveTo(26, -48, 24, 0); g.closePath(); g.fill();
      g.fillStyle = U.rgb(U.mix([30, 28, 30], [240, 200, 160], lit));
      g.beginPath(); g.arc(0, -66, 15, 0, TAU); g.fill();
      g.fillStyle = U.rgb(U.mix([20, 20, 25], [60, 40, 30], lit));
      g.beginPath(); g.arc(0, -70, 15, Math.PI * 1.05, Math.PI * 1.95); g.fill();
      g.fillStyle = '#c9a23a'; g.fillRect(16, -30, 8, 14);
      g.restore();
    },
    stars(g, list, alpha, t) {
      for (const s of list) {
        const a = alpha * (0.55 + 0.45 * Math.sin(t * s.tw + s.ph));
        g.globalAlpha = Math.max(0, a); g.fillStyle = '#fff';
        g.beginPath(); g.arc(s.x, s.y, s.r, 0, TAU); g.fill();
      }
      g.globalAlpha = 1;
    },
    /** 螢火蟲 */
    makeFlies(n, x0 = 0, y0 = 300, x1 = W, y1 = H) {
      const r = U.seeded(n * 7 + 1), list = [];
      for (let i = 0; i < n; i++) list.push({ x: x0 + r() * (x1 - x0), y: y0 + r() * (y1 - y0), ax: 20 + r() * 50, ay: 10 + r() * 30, sp: 0.2 + r() * 0.5, ph: r() * 6, bl: 1 + r() * 2 });
      return list;
    },
    fireflies(g, list, t, alpha = 1) {
      for (const f of list) {
        const x = f.x + Math.sin(t * f.sp + f.ph) * f.ax, y = f.y + Math.sin(t * f.sp * 1.3 + f.ph * 2) * f.ay;
        const a = alpha * Math.max(0, Math.sin(t * f.bl + f.ph)) ** 2;
        if (a < 0.02) continue;
        const gr = g.createRadialGradient(x, y, 0, x, y, 9);
        gr.addColorStop(0, `rgba(230,255,140,${a})`); gr.addColorStop(1, 'rgba(200,255,100,0)');
        g.fillStyle = gr; g.beginPath(); g.arc(x, y, 9, 0, TAU); g.fill();
      }
    },
    /** 營地木桌 */
    table(g, y0 = 330) {
      const gr = g.createLinearGradient(0, y0, 0, H); gr.addColorStop(0, '#a87a4a'); gr.addColorStop(1, '#6e4a2a');
      g.fillStyle = gr; g.fillRect(0, y0, W, H - y0);
      g.strokeStyle = 'rgba(60,35,15,.35)'; g.lineWidth = 2;
      for (let y = y0 + 40; y < H; y += 52 + (y - y0) * 0.12) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
      g.fillStyle = 'rgba(255,240,200,.08)'; g.fillRect(0, y0, W, 6);
    },
    makeStars(n, ymax = 360, seed = 3) {
      const r = U.seeded(seed), list = [];
      for (let i = 0; i < n; i++) list.push({ x: r() * W, y: r() * ymax, r: 0.5 + r() * 1.3, tw: 1 + r() * 3, ph: r() * 6 });
      return list;
    },
  };

  /* ---------------- 音效（WebAudio 即時合成，不需音檔） ---------------- */
  const Sfx = {
    ctx: null, muted: false, nb: null,
    init() {
      try {
        if (!this.ctx) {
          const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
          this.ctx = new AC();
          const len = this.ctx.sampleRate; const b = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
          const d = b.getChannelData(0); for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1; this.nb = b;
        }
        if (this.ctx.state === 'suspended') this.ctx.resume();
      } catch (e) { /* 沒有音效也能玩 */ }
    },
    ok() { return this.ctx && !this.muted && this.ctx.state === 'running'; },
    tone(f, dur = 0.15, type = 'sine', vol = 0.15, f2 = null, delay = 0) {
      if (!this.ok()) return; const c = this.ctx, t = c.currentTime + delay;
      const o = c.createOscillator(), gn = c.createGain(); o.type = type; o.frequency.setValueAtTime(f, t);
      if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
      gn.gain.setValueAtTime(0.0001, t); gn.gain.exponentialRampToValueAtTime(vol, t + 0.01); gn.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(gn).connect(c.destination); o.start(t); o.stop(t + dur + 0.03);
    },
    noise(dur = 0.2, vol = 0.2, freq = 1000, type = 'lowpass', delay = 0, q = 1) {
      if (!this.ok()) return; const c = this.ctx, t = c.currentTime + delay;
      const s = c.createBufferSource(); s.buffer = this.nb; s.loop = true;
      const f = c.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
      const gn = c.createGain(); gn.gain.setValueAtTime(vol, t); gn.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      s.connect(f).connect(gn).connect(c.destination); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.03);
    },
    thunk() { this.tone(150, 0.12, 'triangle', 0.35, 60); this.noise(0.08, 0.25, 600); },
    clang() { this.tone(1250, 0.35, 'square', 0.06, 980); this.tone(1900, 0.3, 'sine', 0.08); },
    snap() { this.noise(0.06, 0.35, 2800, 'highpass'); },
    pop() { this.tone(520, 0.09, 'sine', 0.16, 980); },
    good() { this.tone(660, 0.1, 'sine', 0.14); this.tone(990, 0.16, 'sine', 0.12, null, 0.08); },
    bad() { this.tone(230, 0.25, 'sawtooth', 0.07, 140); },
    win() { [523, 659, 784, 1046].forEach((f, i) => this.tone(f, 0.22, 'triangle', 0.14, null, i * 0.1)); },
    whoosh() { this.noise(0.4, 0.2, 700, 'bandpass', 0, 0.8); },
    spark() { this.noise(0.14, 0.22, 5000, 'highpass'); },
    sizzle() { this.noise(0.45, 0.07, 4200, 'highpass'); },
    crackle() { for (let i = 0; i < 4; i++) this.noise(0.03, 0.16, 2500, 'bandpass', Math.random() * 0.25, 2); },
    clink() { this.tone(2200, 0.3, 'sine', 0.1); this.tone(3300, 0.25, 'sine', 0.06, null, 0.03); },
    splash() { this.noise(0.5, 0.22, 1100, 'lowpass'); },
    gulp() { this.tone(320, 0.12, 'sine', 0.16, 170); this.tone(300, 0.12, 'sine', 0.16, 160, 0.2); },
    tick() { this.tone(1100, 0.04, 'square', 0.035); },
    ouch() { this.tone(520, 0.35, 'sawtooth', 0.1, 190); },
    boom() { this.noise(0.7, 0.5, 380, 'lowpass'); this.tone(90, 0.5, 'sine', 0.35, 35); },
    clap() { this.noise(0.07, 0.45, 1600, 'bandpass', 0, 1.2); this.noise(0.05, 0.3, 1600, 'bandpass', 0.05, 1.2); },
    chime(i = 0) { const f = 660 * Math.pow(2, (i % 8) * 2 / 12); this.tone(f, 0.5, 'sine', 0.1); this.tone(f * 2, 0.4, 'sine', 0.04, null, 0.02); },
  };

  /* ---------------- 環境音：白天鳥叫、夜晚蟲鳴、營火劈啪 ---------------- */
  const Amb = {
    mode: null, timer: null, wx: null, rainNode: null,
    set(mode) {
      if (Music) Music.set(mode ? ({ day: 'day', dusk: 'dusk', night: 'night', fire: 'fire' })[mode] || null : null);
      if (mode === this.mode) return;
      this.mode = mode; clearInterval(this.timer); this.timer = null;
      if (mode) this.timer = setInterval(() => this.tick(), 200); else this.rain(false);
    },
    /** 天氣音：'rain' 雨聲、'drip' 滴水、'wind' 陣風 */
    weather(kind) { this.wx = kind || null; if (kind !== 'rain') this.rain(false); },
    rain(on) {
      if (!on) { if (this.rainNode) { const r = this.rainNode; this.rainNode = null; try { r.g.gain.setTargetAtTime(0.0001, Sfx.ctx.currentTime, 0.4); setTimeout(() => { try { r.s.stop(); r.s2.stop(); } catch (e) { } }, 1500); } catch (e) { } } return; }
      if (this.rainNode || !Sfx.ok()) return;
      const c = Sfx.ctx, g = c.createGain(); g.gain.value = 0.0001; g.connect(c.destination);
      const mk = (type, f, v) => { const s = c.createBufferSource(); s.buffer = Sfx.nb; s.loop = true; const fl = c.createBiquadFilter(); fl.type = type; fl.frequency.value = f; const gg = c.createGain(); gg.gain.value = v; s.connect(fl).connect(gg).connect(g); s.start(0, Math.random()); return s; };
      const s = mk('lowpass', 1400, 1), s2 = mk('highpass', 5200, 0.35);
      g.gain.setTargetAtTime(0.07, c.currentTime, 0.8);
      this.rainNode = { g, s, s2 };
    },
    bird() {
      const f = U.rand(2600, 3800), n = U.randi(2, 5), sp = U.rand(0.07, 0.12);
      for (let i = 0; i < n; i++) Sfx.tone(f * U.rand(0.9, 1.1), 0.07, 'sine', 0.025, f * U.rand(1.2, 1.5), i * sp);
    },
    cricket() { const f = U.rand(4300, 4800); for (let i = 0; i < 3; i++) Sfx.tone(f, 0.025, 'sine', 0.012, null, i * 0.045); },
    tick() {
      if (!Sfx.ok()) { if (this.rainNode && Sfx.muted) this.rain(false); return; }
      const r = Math.random(), m = this.mode, wx = this.wx;
      if (wx === 'rain') { this.rain(true); if (r < 0.04) Sfx.tone(U.rand(1800, 2600), 0.05, 'sine', 0.02, U.rand(900, 1300)); if (r > 0.996) { Sfx.noise(2.5, 0.12, 160); Sfx.tone(55, 1.8, 'sine', 0.12, 35); } return; }
      if (wx === 'drip' && r < 0.08) Sfx.tone(U.rand(1500, 2400), 0.06, 'sine', 0.03, U.rand(800, 1100));
      if (wx === 'wind' && r < 0.02) Sfx.noise(U.rand(1.6, 2.6), U.rand(0.03, 0.06), U.rand(320, 520), 'bandpass', 0, 0.7);
      if (wx === 'fog' && r < 0.006) { Sfx.tone(330, 0.5, 'sine', 0.03, 300); Sfx.tone(262, 0.6, 'sine', 0.03, 250, 0.5); }
      if (m === 'day') { if (r < 0.05) this.bird(); else if (r > 0.985) Sfx.noise(1.2, 0.025, 380); }
      else if (m === 'dusk') { if (r < 0.025) this.bird(); else if (r > 0.8) this.cricket(); }
      if (m === 'night' || m === 'fire') {
        if (r < 0.45) this.cricket();
        if (r > 0.995) { Sfx.tone(390, 0.28, 'sine', 0.04, 350); Sfx.tone(380, 0.35, 'sine', 0.04, 330, 0.45); }
      }
      if (m === 'fire' && Math.random() < 0.35) Sfx.noise(0.03, U.rand(0.03, 0.08), U.rand(1800, 3200), 'bandpass', 0, 2);
    },
  };

  /* ---------------- 背景音樂：即時合成的木吉他 ----------------
   * day 早晨民謠分解和弦、dusk 黃昏慢版、night 星空長音、fire 營火刷弦
   * --------------------------------------------------------------- */
  const mf = m => 440 * Math.pow(2, (m - 69) / 12);
  const Music = {
    mode: null, on: true, level: 1, timer: null, gain: null, step: 0, nextT: 0, bar: 0,
    out() {
      if (!this.gain && Sfx.ctx) {
        const c = Sfx.ctx; this.gain = c.createGain(); this.gain.gain.value = 0.0001;
        const comp = c.createDynamicsCompressor(); comp.threshold.value = -24; comp.ratio.value = 3;
        this.gain.connect(comp).connect(c.destination);
      }
      return this.gain;
    },
    set(mode) {
      if (mode === this.mode) return;
      this.mode = mode; this.step = 0; this.bar = 0; this.nextT = 0;
      if (!this.timer) this.timer = setInterval(() => this.tick(), 80);
    },
    toggle(v) { this.on = v == null ? !this.on : v; S.flags.music = this.on; save(); return this.on; },
    pluck(m, t, v, dur = 1.6, bright = 2600) {
      const c = Sfx.ctx, out = this.out(), f = mf(m);
      const o = c.createOscillator(), o2 = c.createOscillator(); o.type = 'triangle'; o2.type = 'sine'; o.frequency.value = f; o2.frequency.value = f * 2.003;
      const fl = c.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.setValueAtTime(bright, t); fl.frequency.exponentialRampToValueAtTime(Math.max(260, bright * 0.18), t + dur * 0.7);
      const gn = c.createGain(); gn.gain.setValueAtTime(0.0001, t); gn.gain.exponentialRampToValueAtTime(v, t + 0.005); gn.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      const g2 = c.createGain(); g2.gain.value = 0.22;
      o.connect(fl); o2.connect(g2).connect(fl); fl.connect(gn).connect(out);
      o.start(t); o2.start(t); o.stop(t + dur + 0.05); o2.stop(t + dur + 0.05);
    },
    pad(m, t, v, dur) {
      const c = Sfx.ctx, out = this.out();
      for (const dt of [-4, 4]) {
        const o = c.createOscillator(); o.type = 'sine'; o.frequency.value = mf(m); o.detune.value = dt;
        const gn = c.createGain(); gn.gain.setValueAtTime(0.0001, t); gn.gain.linearRampToValueAtTime(v, t + dur * 0.35); gn.gain.linearRampToValueAtTime(v * 0.8, t + dur * 0.7); gn.gain.linearRampToValueAtTime(0.0001, t + dur);
        o.connect(gn).connect(out); o.start(t); o.stop(t + dur + 0.05);
      }
    },
    bell(m, t, v) {
      const c = Sfx.ctx, out = this.out();
      for (const [k, vv, d] of [[1, 1, 2.6], [2.76, 0.25, 1.1], [5.4, 0.08, 0.5]]) {
        const o = c.createOscillator(); o.type = 'sine'; o.frequency.value = mf(m) * k;
        const gn = c.createGain(); gn.gain.setValueAtTime(0.0001, t); gn.gain.exponentialRampToValueAtTime(v * vv, t + 0.01); gn.gain.exponentialRampToValueAtTime(0.0001, t + d);
        o.connect(gn).connect(out); o.start(t); o.stop(t + d + 0.05);
      }
    },
    shaker(t, v) {
      const c = Sfx.ctx, out = this.out();
      const s = c.createBufferSource(); s.buffer = Sfx.nb; const f = c.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 6500;
      const gn = c.createGain(); gn.gain.setValueAtTime(0.0001, t); gn.gain.exponentialRampToValueAtTime(v, t + 0.012); gn.gain.exponentialRampToValueAtTime(0.0001, t + 0.07);
      s.connect(f).connect(gn).connect(out); s.start(t, Math.random() * 0.5); s.stop(t + 0.1);
    },
    strum(notes, t, v, up) {
      const ns = up ? notes.slice().reverse().slice(0, 4) : notes;
      ns.forEach((m, i) => this.pluck(m, t + i * 0.013, v * (up ? 0.6 : 1) * (1 - i * 0.05), up ? 0.6 : 1.1, 2200));
    },
    tick() {
      const c = Sfx.ctx; if (!c || c.state !== 'running') return;
      const out = this.out(), now = c.currentTime;
      const want = this.mode && this.on && !Sfx.muted ? this.level * 0.85 : 0.0001;
      out.gain.setTargetAtTime(want, now, 0.5);
      if (want < 0.01) { this.nextT = 0; return; }
      const P = SONGS[this.mode]; if (!P) return;
      if (this.nextT < now) this.nextT = now + 0.12;
      while (this.nextT < now + 0.35) {
        const st = this.step % P.steps; if (st === 0 && this.step) this.bar++;
        P.play(this, this.bar % P.prog.length, st, this.nextT, P.prog[this.bar % P.prog.length]);
        this.nextT += 60 / P.bpm / 2; this.step++;
      }
    },
  };
  // 和弦：[低音, 五度低音, [和弦內音...]]
  const CH = {
    C: [48, 55, [60, 64, 67, 72]], G: [43, 50, [59, 62, 67, 71]], Am: [45, 52, [57, 60, 64, 69]], F: [41, 48, [57, 60, 65, 69]],
    Em: [40, 47, [55, 59, 64, 67]], D: [50, 57, [57, 62, 66, 69]],
  };
  const PENTA = [72, 74, 76, 79, 81, 84];
  const travis = (M, bi, st, t, ch, o) => {
    const [r, f5, n] = CH[ch], v = o.v;
    if (st % 4 === 0) M.pluck(st === 0 ? r : f5 + (st === 4 ? 0 : 0), t, v * 1.1, 1.4, 1500);
    if (st % 4 === 2) M.pluck(st === 2 ? f5 : r + 12, t, v * 0.9, 1.2, 1500);
    const tre = [n[3], n[1], n[2], n[3], n[2], n[1], n[3], n[2]][st];
    if (st % 2 === 1 || st === 0 || st === 6) M.pluck(tre, t, v * 0.55, 1.2, 2800);
    if (o.mel && (st === 0 || st === 3 || st === 5) && Math.random() < o.mel) M.pluck(U.pick(PENTA.filter(p => n.some(q => (p - q) % 12 === 0) || Math.random() < 0.3)), t + 0.01, v * 0.7, 1.8, 3400);
  };
  const SONGS = {
    day: { bpm: 84, steps: 8, prog: ['C', 'G', 'Am', 'F', 'C', 'G', 'F', 'C'], play: (M, bi, st, t, ch) => travis(M, bi, st, t, ch, { v: 0.07, mel: bi >= 4 ? 0.45 : 0.2 }) },
    dusk: { bpm: 70, steps: 8, prog: ['Am', 'F', 'C', 'G'], play: (M, bi, st, t, ch) => travis(M, bi, st, t, ch, { v: 0.06, mel: 0.15 }) },
    night: {
      bpm: 56, steps: 16, prog: ['Am', 'F', 'C', 'G'],
      play(M, bi, st, t, ch) {
        const [r, , n] = CH[ch];
        if (st === 0) { M.pad(r + 12, t, 0.028, 4.6); n.slice(0, 3).forEach(m => M.pad(m, t, 0.018, 4.6)); }
        if (st % 2 === 0 && Math.random() < 0.28) M.bell(U.pick([69, 72, 74, 76, 79, 81, 84]) + 12, t, 0.025);
      },
    },
    fire: {
      bpm: 92, steps: 8, prog: ['G', 'D', 'Em', 'C'],
      play(M, bi, st, t, ch) {
        const [r, , n] = CH[ch], notes = [r, r + 7, ...n.slice(0, 3)];
        const pat = { 0: 'D', 2: 'D', 3: 'U', 5: 'U', 6: 'D', 7: 'U' };
        if (st === 0) M.pluck(r - 12 + 12, t, 0.07, 1.2, 1200);
        if (pat[st]) M.strum(notes, t, 0.045, pat[st] === 'U');
        M.shaker(t, st % 2 ? 0.012 : 0.02);
      },
    },
  };

  Music.songs = SONGS;

  /* ---------------- Canvas 遊戲引擎 ---------------- */
  /**
   * mode：'fixed' 960×600 固定比例（預設）；'cover' 960×600 裁切填滿；
   *       'fill' 填滿整個畫面，邏輯尺寸 E.VW × E.VH（短邊 = 600）
   */
  function Engine(root, h, o = {}) {
    const dpr = Math.min(2, window.devicePixelRatio || 1), mode = o.mode || 'fixed';
    const cv = document.createElement('canvas'); cv.className = 'game-canvas';
    cv.width = W * dpr; cv.height = H * dpr; root.appendChild(cv);
    const g = cv.getContext('2d');
    const E = { cv, g, t: 0, P: { x: W / 2, y: H / 2, down: false }, parts: [], floats: [], shakeMag: 0, running: true, errs: 0, VW: W, VH: H, mode, sc: 1, ox: 0, oy: 0 };
    const size = () => {
      if (mode === 'fixed') return;
      const aw = root.clientWidth || W, ah = root.clientHeight || H;
      cv.width = Math.round(aw * dpr); cv.height = Math.round(ah * dpr);
      if (mode === 'fill') { const u = Math.min(aw, ah) / 600; E.sc = u; E.VW = aw / u; E.VH = ah / u; E.ox = E.oy = 0; }
      else { E.sc = Math.max(aw / W, ah / H); E.ox = (aw - W * E.sc) / 2; E.oy = (ah - H * E.sc) / 2; }
      h.resize && h.resize(E.VW, E.VH);
    };
    size();
    const onRs = () => { if (E.running) size(); };
    window.addEventListener('resize', onRs);
    const loc = e => {
      const r = cv.getBoundingClientRect();
      if (mode === 'fixed') {
        if (app.classList.contains('rot')) return { x: (e.clientY - r.top) * W / r.height, y: (r.right - e.clientX) * H / r.width };
        return { x: (e.clientX - r.left) * W / r.width, y: (e.clientY - r.top) * H / r.height };
      }
      return { x: (e.clientX - r.left - E.ox) / E.sc, y: (e.clientY - r.top - E.oy) / E.sc };
    };
    E.loc = loc;
    const pd = e => {
      Sfx.init(); const p = loc(e); E.P.x = p.x; E.P.y = p.y; E.P.down = true;
      try { cv.setPointerCapture(e.pointerId); } catch (_) { }
      h.down && h.down(p.x, p.y, e); e.preventDefault();
    };
    const pm = e => { const p = loc(e); E.P.x = p.x; E.P.y = p.y; h.move && h.move(p.x, p.y, e); };
    const pu = e => { if (!E.P.down) return; const p = loc(e); E.P.x = p.x; E.P.y = p.y; E.P.down = false; h.up && h.up(p.x, p.y, e); };
    cv.addEventListener('pointerdown', pd); cv.addEventListener('pointermove', pm);
    cv.addEventListener('pointerup', pu); cv.addEventListener('pointercancel', pu);

    E.burst = (x, y, o = {}) => {
      const n = o.n || 12, sp0 = o.speed || 200, spread = o.spread == null ? Math.PI : o.spread;
      for (let i = 0; i < n; i++) {
        const a = (o.angle == null ? Math.random() * TAU : o.angle) + U.rand(-spread, spread);
        const sp = U.rand(0.3, 1) * sp0, life = (o.life || 0.8) * U.rand(0.7, 1.1);
        E.parts.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life, max: life, size: o.size || 4, color: o.color || '#fff', grav: o.grav == null ? 300 : o.grav, shape: o.shape || 'dot', drag: o.drag || 0 });
      }
    };
    E.float = (text, x, y, color = '#fff', size = 26) => E.floats.push({ text, x, y, color, size, life: 1.2 });
    E.shake = m => { E.shakeMag = Math.max(E.shakeMag, m); };

    function fx(dt) {
      for (let i = E.parts.length - 1; i >= 0; i--) {
        const p = E.parts[i]; p.life -= dt;
        if (p.life <= 0) { E.parts.splice(i, 1); continue; }
        p.vy += p.grav * dt; if (p.drag) { p.vx *= 1 - Math.min(1, p.drag * dt); p.vy *= 1 - Math.min(1, p.drag * dt); }
        p.x += p.vx * dt; p.y += p.vy * dt;
        const a = Math.min(1, p.life / p.max * 1.5);
        g.globalAlpha = a;
        if (p.shape === 'spark') { g.strokeStyle = p.color; g.lineWidth = p.size; g.lineCap = 'round'; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x - p.vx * 0.03, p.y - p.vy * 0.03); g.stroke(); }
        else if (p.shape === 'smoke') { const r = p.size * (1 + (1 - p.life / p.max) * 2.2); g.globalAlpha = a * 0.5; g.fillStyle = p.color; g.beginPath(); g.arc(p.x, p.y, r, 0, TAU); g.fill(); }
        else if (p.shape === 'sq') { g.fillStyle = p.color; g.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size); }
        else if (p.shape === 'leaf') { g.fillStyle = p.color; g.save(); g.translate(p.x, p.y); g.rotate(p.life * 6); g.beginPath(); g.ellipse(0, 0, p.size, p.size * 0.45, 0, 0, TAU); g.fill(); g.restore(); }
        else { g.fillStyle = p.color; g.beginPath(); g.arc(p.x, p.y, p.size * (0.4 + 0.6 * p.life / p.max), 0, TAU); g.fill(); }
      }
      g.globalAlpha = 1;
      for (let i = E.floats.length - 1; i >= 0; i--) {
        const f = E.floats[i]; f.life -= dt;
        if (f.life <= 0) { E.floats.splice(i, 1); continue; }
        f.y -= 38 * dt;
        U.text(g, f.text, f.x, f.y, { size: f.size, color: f.color, stroke: 'rgba(0,0,0,.65)', sw: 5, alpha: Math.min(1, f.life * 2) });
      }
    }

    let last = performance.now(), raf = 0;
    function frame(now) {
      if (!E.running) return;
      const dt = Math.min(0.05, Math.max(0, (now - last) / 1000)); last = now; E.t += dt;
      try {
        h.update && h.update(dt, E.t);
        if (mode === 'fixed') g.setTransform(dpr, 0, 0, dpr, 0, 0);
        else g.setTransform(dpr * E.sc, 0, 0, dpr * E.sc, dpr * E.ox, dpr * E.oy);
        if (E.shakeMag > 0) { g.translate(U.rand(-1, 1) * E.shakeMag, U.rand(-1, 1) * E.shakeMag); E.shakeMag = Math.max(0, E.shakeMag - dt * 40); }
        h.draw && h.draw(g, E.t);
        fx(dt);
      } catch (err) { if (E.errs++ < 3) console.error(err); }
      raf = requestAnimationFrame(frame);
    }
    raf = requestAnimationFrame(frame);
    E.stop = () => { E.running = false; cancelAnimationFrame(raf); window.removeEventListener('resize', onRs); cv.remove(); };
    return E;
  }

  /* ---------------- 狀態 & 存檔 ---------------- */
  const S = { best: {}, story: null, drunk: 0, beers: 0, water: 3, flags: {}, npcs: [], passedOut: false, notes: {} };
  function resetNight() {
    S.drunk = 0; S.beers = 0; S.water = 3; S.passedOut = false; S.opened = false;
    S.npcs = [
      { name: '阿凱', who: 'kai', short: '凱', color: '#e0703a', rgb: [224, 112, 58], drunk: 0, beers: 0, style: 'random' },
      { name: '小葵', who: 'kui', short: '葵', color: '#c99312', rgb: [201, 147, 18], drunk: 0, beers: 0, style: 'smart' },
      { name: '老王', who: 'wang', short: '王', color: '#4f8fc0', rgb: [79, 143, 192], drunk: 0, beers: 0, style: 'edge' },
    ];
  }
  resetNight();
  const KEY = 'campday_v1';
  function load() { try { const d = JSON.parse(localStorage.getItem(KEY) || '{}'); S.best = d.best || {}; S.story = d.story || null; S.flags = d.flags || {}; S.notes = d.notes || {}; } catch (e) { } }
  function save() { try { localStorage.setItem(KEY, JSON.stringify({ best: S.best, story: S.story, flags: S.flags, notes: S.notes })); } catch (e) { } }
  load();
  if (S.flags.music === false) Music.on = false;

  /* ---------------- 畫面元素 ---------------- */
  const $ = s => document.querySelector(s);
  const app = $('#app'), stage = $('#stage'), hud = $('#hud'), hudTitle = $('.hud-title'), hudInfo = $('.hud-info'),
    overlay = $('#overlay'), toastEl = $('#toast'), fadeEl = $('#fade');
  let cur = null;     // 目前掛載的畫面 {def, api, cl, opts}
  /* 版面：'fixed' 固定 16:10（直拿手機時自動轉 90° 變橫向）；'fill' 填滿整個螢幕（直式、橫式都能玩） */
  let layout = 'fixed', wasRot = false;
  const coarse = () => !!(window.matchMedia && matchMedia('(pointer: coarse)').matches);
  function fit() {
    const vw = window.innerWidth, vh = window.innerHeight;
    const rot = layout === 'fixed' && coarse() && vh > vw * 1.1;
    app.classList.toggle('rot', rot); app.classList.toggle('fill', layout === 'fill'); app.classList.toggle('portrait', vh > vw);
    if (layout === 'fill') {
      app.style.width = vw + 'px'; app.style.height = vh + 'px';
      app.style.fontSize = U.clamp(16 * Math.min(vw, vh) / 600, coarse() ? 13 : 11, 21) + 'px';
    } else {
      const aw = rot ? vh : vw, ah = rot ? vw : vh, s = Math.min(aw / W, ah / H);
      app.style.width = W * s + 'px'; app.style.height = H * s + 'px'; app.style.fontSize = (16 * s) + 'px';
    }
    const ro = document.getElementById('rotate');
    if (ro && rot && !wasRot && cur && !fit.gated) { ro.classList.add('show'); clearTimeout(fit._t); fit._t = setTimeout(() => ro.classList.remove('show'), 2600); }
    wasRot = rot; fit.gated = false;
    if (gateOpen && !(vh > vw * 1.1)) gateGo();   // 轉提示開著時，手機真的轉橫了就直接開始
  }
  /* ---------------- 「請把手機轉橫」提示：直拿手機要進橫向小遊戲前先問一下 ---------------- */
  let gateOpen = null;
  const willRotate = l => l === 'fixed' && coarse() && window.innerHeight > window.innerWidth * 1.1;
  function gateGo() { const g = gateOpen; if (!g) return; gateOpen = null; g.el.remove(); fit.gated = true; g.go(); }
  function rotateGate(go, cancel) {
    if (gateOpen) gateOpen.el.remove();
    const el = document.createElement('div'); el.id = 'rotgate';
    el.innerHTML = `<div class="rg-card">
      <div class="rg-phone"><div class="rg-screen">🏕️</div></div>
      <div class="rg-title">這一關要橫著玩</div>
      <div class="rg-text">把手機<b>往左轉成橫的</b>，畫面就會轉正。<br>有開「螢幕旋轉鎖定」也沒關係，照樣可以玩。</div>
      ${Camp.iphoneBrowser ? `<div class="rg-tip">📱 ${Camp.homeTip}</div>` : ''}
      <button class="rg-go">我轉好了，開始 ▶</button>
      <button class="rg-back">先不要，回去</button></div>`;
    document.body.appendChild(el);
    gateOpen = { el, go };
    el.querySelector('.rg-go').onclick = () => { Sfx.init(); Sfx.tick && Sfx.tick(); gateGo(); };
    el.querySelector('.rg-back').onclick = () => { gateOpen = null; el.remove(); cancel && cancel(); };
  }
  function setLayout(l) { if (l !== layout) { layout = l; fit(); } }
  window.addEventListener('resize', fit); fit();

  let nightFx = false;
  function applyDrunk() {
    const d = nightFx ? S.drunk : 0;
    stage.style.setProperty('--d', (d / 34).toFixed(2));
    stage.classList.toggle('drunk', d > 6);
  }

  const Camp = {
    W, H, U, D, Sfx, Amb, Music, Engine, S, games: {}, order: [], coarse, setLayout,
    get layout() { return layout; },
    fullscreen() {
      const d = document, el = d.documentElement;
      try {
        if (d.fullscreenElement || d.webkitFullscreenElement) (d.exitFullscreen || d.webkitExitFullscreen).call(d);
        else (el.requestFullscreen || el.webkitRequestFullscreen).call(el);
      } catch (e) { }
    },
    canFull: () => !!(document.fullscreenEnabled || document.webkitFullscreenEnabled),
    buzz(ms = 20) { try { if (navigator.vibrate) navigator.vibrate(ms); } catch (e) { } },
    home: () => { },
    register(def) { this.games[def.id] = def; this.order.push(def.id); },
    save, resetNight,
    toast(msg, ms = 1800) {
      toastEl.innerHTML = msg; toastEl.classList.add('show');
      clearTimeout(this._tt); this._tt = setTimeout(() => toastEl.classList.remove('show'), ms);
    },
    setDrunk(v) { S.drunk = U.clamp(v, 0, 100); applyDrunk(); },
    stop() {
      if (cur) { const c = cur; cur = null; c.cl.forEach(f => { try { f(); } catch (e) { console.error(e); } }); }
      stage.innerHTML = ''; hud.classList.add('hidden'); this.hideOverlay(); toastEl.classList.remove('show');
    },
    overlay(html, acts = {}) {
      overlay.innerHTML = html; overlay.classList.add('show');
      overlay.onclick = e => { const b = e.target.closest('[data-act]'); if (b && acts[b.dataset.act]) { Sfx.init(); Sfx.tick(); acts[b.dataset.act](b); } };
    },
    hideOverlay() { overlay.classList.remove('show'); overlay.innerHTML = ''; overlay.onclick = null; },
    get current() { return cur; },

    /** 顯示說明卡，按開始後掛載遊戲 */
    play(id, opts = {}) {
      const def = this.games[id]; if (!def) return;
      Sfx.init();
      const how = def.how.map(h => `<li>${h}</li>`).join('');
      this.overlay(`<div class="card intro"><div class="card-icon">${def.icon}</div><h2>${def.title}</h2>
        <div class="how"><h4>怎麼玩</h4><ul>${how}</ul></div>
        ${def.tip ? `<div class="tip"><b>💡 露營小知識</b>${def.tip}</div>` : ''}
        <div class="row"><button class="btn" data-act="back">返回</button><button class="btn primary big" data-act="go">開始！</button></div></div>`,
        { back: () => { this.hideOverlay(); (opts.onQuit || Camp.home)(); }, go: () => { this.hideOverlay(); this.mount(def, opts); } });
    },

    /** 掛載畫面（遊戲或選單） */
    mount(def, opts = {}) {
      const lay = def.layout || opts.layout || 'fixed';
      // 直拿手機、要從直的畫面切到橫向小遊戲時，先請玩家把手機轉橫（遊戲還沒開始，倒數不會偷跑）
      if (!opts._gated && willRotate(lay) && !app.classList.contains('rot') && cur) {
        rotateGate(() => this.mount(def, { ...opts, _gated: true }), opts.onQuit || null);
        return;
      }
      this.stop();
      setLayout(lay);
      Amb.weather(null);
      const ui = document.createElement('div'); ui.className = 'ui-layer'; stage.appendChild(ui);
      const cl = []; let ended = false, lastHud = null;
      const place = (el, x, y) => { el.style.left = (x / W * 100) + '%'; el.style.top = (y / H * 100) + '%'; return el; };
      const api = {
        def, opts, U, D, Sfx, S, Camp, ui, root: stage, W, H, place,
        get ended() { return ended; },
        engine(h, o) { const E = Engine(stage, h, o); stage.insertBefore(E.cv, ui); cl.push(() => E.stop()); return E; },
        hud(html) { if (html !== lastHud) { lastHud = html; hudInfo.innerHTML = html; } },
        after(sec, fn) { const id = setTimeout(() => { if (cur && cur.api === api) fn(); }, sec * 1000); cl.push(() => clearTimeout(id)); return id; },
        on(t, ev, fn, o) { t.addEventListener(ev, fn, o); cl.push(() => t.removeEventListener(ev, fn, o)); },
        cleanup(fn) { cl.push(fn); },
        btn(label, x, y, o = {}) {
          const b = document.createElement('button'); b.className = 'gbtn ' + (o.cls || ''); b.innerHTML = label;
          place(b, x, y); if (o.w) b.style.width = o.w + 'em';
          if (o.onClick) b.addEventListener('click', e => { Sfx.init(); if (!b.disabled) o.onClick(e); });
          if (o.onDown) {
            b.addEventListener('pointerdown', e => {
              Sfx.init(); if (b.disabled) return; b.classList.add('held');
              try { b.setPointerCapture(e.pointerId); } catch (_) { }
              o.onDown(e); e.preventDefault();
            });
            const upf = e => { if (!b.classList.contains('held')) return; b.classList.remove('held'); o.onUp && o.onUp(e); };
            b.addEventListener('pointerup', upf); b.addEventListener('pointercancel', upf); b.addEventListener('lostpointercapture', upf);
          }
          ui.appendChild(b); return b;
        },
        el(tag, cls, html, x, y) {
          const e = document.createElement(tag || 'div'); if (cls) e.className = cls; if (html != null) e.innerHTML = html;
          if (x != null) { e.classList.add('abs'); place(e, x, y); }
          ui.appendChild(e); return e;
        },
        label(html, x, y, size) { const e = api.el('div', 'label', html); place(e, x, y); if (size) e.style.fontSize = size + 'em'; return e; },
        msg(html, label, cb, o = {}) {
          const box = api.el('div', 'msgbox ' + (o.cls || ''), `<div class="mb-text">${html}</div>`);
          if (o.y != null) place(box, o.x == null ? W / 2 : o.x, o.y);
          const labels = Array.isArray(label) ? label : (label ? [label] : []);
          const cbs = Array.isArray(cb) ? cb : [cb];
          const row = document.createElement('div'); row.className = 'row'; row.style.marginTop = '0';
          labels.forEach((l, i) => {
            const b = document.createElement('button'); b.className = 'btn ' + (i === labels.length - 1 ? 'primary' : '');
            b.innerHTML = l; b.onclick = () => { Sfx.init(); Sfx.tick(); box.remove(); cbs[i] && cbs[i](); }; row.appendChild(b);
          });
          if (labels.length) box.appendChild(row);
          return box;
        },
        toast: (m, ms) => Camp.toast(m, ms),
        end(res) {
          if (ended) return; ended = true;
          const d = res.delay == null ? 1100 : res.delay;
          setTimeout(() => { if (cur && cur.api === api) finish(def, res, opts); }, d);
        },
      };
      if (def.title) { hud.classList.remove('hidden'); hudTitle.textContent = def.icon + ' ' + def.title; hudInfo.innerHTML = ''; }
      else hud.classList.add('hidden');
      nightFx = !!def.night; applyDrunk();
      Amb.set(def.ambient || opts.ambient || null);
      Music.level = def.title ? 0.55 : 1;
      if (fadeEl) { fadeEl.classList.remove('go'); void fadeEl.offsetWidth; fadeEl.classList.add('go'); }
      cur = { def, api, cl, opts };
      def.start(api, opts);
      return api;
    },
    screen(start, o = {}) { return this.mount({ id: '_screen', start, night: o.night, ambient: o.ambient, layout: o.layout }, o); },
  };

  /** 結算畫面 */
  function finish(def, res, opts) {
    const stars = U.clamp(res.stars | 0, 0, 3);
    S.best[def.id] = Math.max(S.best[def.id] || 0, stars);
    S.notes[def.id] = res.tip || S.notes[def.id] || 1; save();
    if (opts.onResult) opts.onResult(stars, res, def);
    if (def.party && S.drunk >= 100) {
      Camp.overlay(`<div class="card result"><div class="card-icon">🥴</div><h2>你醉倒了……</h2>
        <ul class="lines"><li>眼前的營火變成三團，阿凱的臉也變成兩張。</li><li>朋友們把你扛回帳篷，還幫你蓋好睡袋。</li></ul>
        <div class="tip"><b>💡 露營小知識</b>山上夜晚氣溫低，喝酒會讓血管擴張、身體散熱更快，反而更容易失溫。喝酒記得配水，也別醉著靠近營火。</div>
        <div class="row"><button class="btn primary big" data-act="next">💤 隔天早上……</button></div></div>`,
        { next: () => (opts.onPassOut || opts.onNext || Camp.home)() });
      return;
    }
    const title = res.title || ['再接再厲', '還不錯', '做得好！', '完美！'][stars];
    const lines = (res.lines || []).map(l => `<li>${l}</li>`).join('');
    Camp.overlay(`<div class="card result"><div class="big-stars">${U.stars(stars)}</div><h2>${title}</h2>
      ${lines ? `<ul class="lines">${lines}</ul>` : ''}
      ${res.tip ? `<div class="tip"><b>💡 露營小知識</b>${res.tip}</div>` : ''}
      <div class="row"><button class="btn" data-act="retry">↻ 再玩一次</button>
      <button class="btn primary big" data-act="next">${opts.nextLabel || '繼續 ▶'}</button></div></div>`,
      { retry: () => Camp.play(def.id, opts), next: () => (opts.onNext || Camp.home)() });
  }

  /* ---------------- HUD 按鈕 ---------------- */
  $('#btnQuit').addEventListener('click', () => { Sfx.tick(); const o = cur && cur.opts; (o && o.onQuit || Camp.home)(); });
  $('#btnMute').addEventListener('click', e => { Sfx.muted = !Sfx.muted; Camp.syncAudioBtns(); });
  $('#btnMusic').addEventListener('click', () => { Sfx.init(); Music.toggle(); Camp.syncAudioBtns(); });
  $('#btnFull').addEventListener('click', () => Camp.fullscreen());
  if (!Camp.canFull()) $('#btnFull').style.display = 'none';
  Camp.syncAudioBtns = () => {
    document.querySelectorAll('[data-aud=sfx]').forEach(b => { b.textContent = Sfx.muted ? '🔇' : '🔊'; });
    document.querySelectorAll('[data-aud=music]').forEach(b => { b.textContent = '🎵'; b.classList.toggle('off', !Music.on || Sfx.muted); });
  };
  Camp.syncAudioBtns();

  /* ---------------- 手機：拖曳時不要讓整個網頁（或 App 內建瀏覽器）跟著被拉動 ----------------
   * iPhone 的 Safari／LINE 等內建瀏覽器不太理 CSS touch-action，要在 touchmove 時 preventDefault。
   * 卡片、清單這類本來就能捲動的區塊照常捲動，捲到頂／底時也不會把整頁拉走。
   * --------------------------------------------------------------------------------------- */
  const scrollBox = el => {
    for (; el && el !== document.body && el !== document.documentElement; el = el.parentElement) {
      const oy = getComputedStyle(el).overflowY;
      if ((oy === 'auto' || oy === 'scroll') && el.scrollHeight > el.clientHeight + 1) return el;
    }
    return null;
  };
  let tX = 0, tY = 0;
  document.addEventListener('touchstart', e => { const t = e.touches[0]; if (t) { tX = t.clientX; tY = t.clientY; } }, { passive: true });
  document.addEventListener('touchmove', e => {
    if (e.touches.length > 1) { e.preventDefault(); return; }       // 兩指縮放
    const box = scrollBox(e.target);
    if (!box) { e.preventDefault(); return; }                        // 遊戲畫面、搖桿、按鈕：完全不捲動
    const t = e.touches[0], rot = app.classList.contains('rot');
    const dy = rot ? -(t.clientX - tX) : t.clientY - tY;            // 自動轉向時，卡片的「往下」是螢幕的左邊
    const atTop = box.scrollTop <= 0, atEnd = box.scrollTop + box.clientHeight >= box.scrollHeight - 1;
    if ((dy > 0 && atTop) || (dy < 0 && atEnd)) e.preventDefault(); // 捲到頭了，不要連帶拉動整頁
  }, { passive: false });
  ['gesturestart', 'gesturechange'].forEach(ev => document.addEventListener(ev, e => e.preventDefault(), { passive: false }));

  /** App 內建瀏覽器（LINE、Facebook、Instagram、Messenger…）：手勢容易被 App 攔走，建議改用一般瀏覽器 */
  const UA = navigator.userAgent || '';
  Camp.inApp = /\bLine\//i.test(UA) ? 'LINE' : /FBAN|FBAV|FB_IAB/.test(UA) ? 'Facebook' : /Instagram/.test(UA) ? 'Instagram' : /Messenger/i.test(UA) ? 'Messenger' : null;
  /** iPhone 用瀏覽器開（不是從主畫面開）：網址列會吃掉一大塊畫面，iPhone 網頁又不能全螢幕，只能請玩家「加入主畫面」 */
  Camp.standalone = !!(navigator.standalone || (window.matchMedia && (matchMedia('(display-mode: standalone)').matches || matchMedia('(display-mode: fullscreen)').matches)));
  Camp.iphoneBrowser = /iPhone|iPod/.test(UA) && !Camp.standalone && !Camp.inApp;
  Camp.homeTip = '想要畫面更大？在 Safari 點<b>分享</b>（或「⋯」裡的分享）→<b>「加入主畫面」</b>，之後從主畫面打開，就不會有網址列擋住。';
  Camp.externalUrl = () => { const u = new URL(location.href); u.hash = ''; u.searchParams.set('openExternalBrowser', '1'); return u.toString(); };
  document.addEventListener('keydown', e => { if (e.code === 'Space' && e.target === document.body) e.preventDefault(); });
  // 按完按鈕就移除焦點，避免空白鍵／Enter 又觸發一次
  document.addEventListener('pointerup', () => { const el = document.activeElement; if (el && el.tagName === 'BUTTON') el.blur(); });

  window.Camp = Camp;
})();
