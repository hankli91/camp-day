/* =========================================================
 * 露營日記 · gear.js
 * 露營裝備零件繪圖庫：每個零件都有固定的本地座標，方便在各關與裝備圖鑑重複使用
 * ========================================================= */
(function () {
  const { U } = Camp;
  const TAU = U.TAU;
  const Gr = {};
  const mix = (c, k, to) => U.rgb(U.mix(c, to || [0, 0, 0], k));
  /** 金屬漸層（沿 x0,y0 → x1,y1 方向） */
  function steel(g, x0, y0, x1, y1, c = [192, 197, 203]) {
    const gr = g.createLinearGradient(x0, y0, x1, y1);
    gr.addColorStop(0, mix(c, 0.45)); gr.addColorStop(0.3, mix(c, 0.6, [255, 255, 255]));
    gr.addColorStop(0.55, U.rgb(c)); gr.addColorStop(1, mix(c, 0.5));
    return gr;
  }
  Gr.steel = steel;
  const stitch = (g, x, y, w, h, col = 'rgba(255,255,255,.55)') => { g.save(); g.strokeStyle = col; g.lineWidth = 1; g.setLineDash([2, 2]); g.strokeRect(x, y, w, h); g.restore(); };

  /* ---------------------------------------------------------
   * 營釘（Y 型鋁合金釘）
   * (hx,hy)＝釘頭，(dx,dy)＝往釘尖的方向，len＝全長
   * 本地座標：釘頭在 y=0，釘尖在 y=150；掛繩勾在 +x 側
   * o.color 陽極顏色、o.cord 拉繩、o.bend 彎掉的角度
   * --------------------------------------------------------- */
  Gr.stake = (g, hx, hy, dx, dy, len = 150, o = {}) => {
    const c = o.color || [214, 76, 58];
    g.save(); g.translate(hx, hy); g.rotate(Math.atan2(dy, dx) - Math.PI / 2);
    const s = len / 150; g.scale(s, s);
    const body = () => {
      g.fillStyle = mix(c, 0.38); g.beginPath(); g.moveTo(-8, 8); g.lineTo(0, 8); g.lineTo(0, 150); g.lineTo(-1.2, 142); g.closePath(); g.fill();
      g.fillStyle = mix(c, 0.2, [255, 255, 255]); g.beginPath(); g.moveTo(0, 8); g.lineTo(8, 8); g.lineTo(1.2, 142); g.lineTo(0, 150); g.closePath(); g.fill();
      g.strokeStyle = 'rgba(255,255,255,.65)'; g.lineWidth = 1; g.beginPath(); g.moveTo(0.4, 10); g.lineTo(0.2, 146); g.stroke();
      g.strokeStyle = mix(c, 0.55); g.lineWidth = 0.6; g.beginPath(); g.moveTo(-8, 8); g.lineTo(-1.2, 142); g.moveTo(8, 8); g.lineTo(1.2, 142); g.stroke();
      g.fillStyle = 'rgba(25,12,10,.78)'; for (const yy of [42, 72, 102]) { g.beginPath(); g.ellipse(-3.6, yy, 1.5, 6, 0, 0, TAU); g.fill(); }
    };
    const head = () => {
      g.fillStyle = steel(g, -10, 0, 10, 0, U.mix(c, [255, 255, 255], 0.12)); U.rr(g, -10, -1, 20, 10, 2.5); g.fill();
      g.strokeStyle = mix(c, 0.5); g.lineWidth = 0.8; g.stroke();
      g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(-8, 0, 16, 2);
      g.lineCap = 'round';
      g.strokeStyle = mix(c, 0.1, [255, 255, 255]); g.lineWidth = 3.4; g.beginPath(); g.moveTo(8, 6); g.quadraticCurveTo(16, 8, 13.5, 18); g.stroke();
      g.strokeStyle = mix(c, 0.5); g.lineWidth = 1; g.beginPath(); g.moveTo(9, 8.5); g.quadraticCurveTo(14, 10, 12.4, 17); g.stroke();
      if (o.cord !== false) {
        g.fillStyle = 'rgba(25,12,10,.85)'; g.beginPath(); g.arc(-4, 20, 1.9, 0, TAU); g.fill();
        g.strokeStyle = o.cordCol || '#f2c232'; g.lineWidth = 1.9;
        g.beginPath(); g.moveTo(-4, 20); g.bezierCurveTo(-22, 24, -27, 46, -9, 45); g.bezierCurveTo(-2, 44, -3, 31, -4, 22); g.stroke();
        g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = 0.6; g.setLineDash([1.5, 2]); g.stroke(); g.setLineDash([]);
      }
    };
    if (o.bend) {
      const kk = o.kink == null ? 62 : o.kink;
      g.save(); g.beginPath(); g.rect(-40, kk, 80, 170 - kk); g.clip(); body(); g.restore();
      g.save(); g.translate(0, kk); g.rotate(o.bend); g.translate(0, -kk); g.beginPath(); g.rect(-40, -40, 80, kk + 40); g.clip(); body(); head(); g.restore();
    } else { body(); head(); }
    g.restore();
  };

  /* ---------------------------------------------------------
   * 營槌：槌頭中心在 (0,0)，銅頭敲擊面朝 -x、拔釘勾朝 +x，握把往 +y
   * --------------------------------------------------------- */
  Gr.hammer = (g, x, y, ang = 0, s = 1) => {
    g.save(); g.translate(x, y); g.rotate(ang); g.scale(s, s);
    // 安全繩
    g.strokeStyle = '#e8742a'; g.lineWidth = 2.2; g.lineCap = 'round';
    g.beginPath(); g.moveTo(0, 136); g.bezierCurveTo(15, 150, 15, 172, 0, 172); g.bezierCurveTo(-14, 172, -12, 150, -1, 137); g.stroke();
    // 鋼柄
    g.fillStyle = steel(g, -5, 0, 5, 0); g.fillRect(-4.5, 8, 9, 34);
    // 握把
    g.fillStyle = '#2a2a2a'; U.rr(g, -8.5, 38, 17, 104, 7); g.fill();
    g.strokeStyle = '#474747'; g.lineWidth = 2; for (let yy = 50; yy < 132; yy += 8) { g.beginPath(); g.moveTo(-7.5, yy); g.lineTo(7.5, yy); g.stroke(); }
    g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(-6, 42, 3, 96);
    g.fillStyle = '#e8742a'; g.fillRect(-8.5, 40, 17, 5);
    g.fillStyle = '#111'; g.beginPath(); g.arc(0, 134, 3, 0, TAU); g.fill();
    // 楔環
    g.fillStyle = '#666'; g.fillRect(-6.5, 9, 13, 4);
    // 槌頭本體
    g.fillStyle = steel(g, 0, -12, 0, 12, [150, 156, 162]); U.rr(g, -30, -11, 58, 22, 3); g.fill();
    g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 1; g.stroke();
    g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(-10, -11, 2, 22); g.fillRect(8, -11, 2, 22);
    // 銅頭
    g.fillStyle = steel(g, 0, -14, 0, 14, [205, 128, 70]); U.rr(g, -45, -14, 17, 28, 3); g.fill();
    g.strokeStyle = 'rgba(90,45,15,.6)'; g.lineWidth = 1; g.stroke();
    g.fillStyle = 'rgba(255,220,180,.4)'; g.fillRect(-45, -10, 3, 20);
    // 拔釘勾
    g.fillStyle = steel(g, 0, -10, 0, 12, [130, 135, 140]);
    g.beginPath(); g.moveTo(28, -10); g.quadraticCurveTo(46, -10, 53, 2); g.quadraticCurveTo(55, 11, 46, 12); g.lineTo(44, 6); g.quadraticCurveTo(44, 2, 37, 2); g.lineTo(28, 6); g.closePath(); g.fill();
    g.strokeStyle = 'rgba(0,0,0,.45)'; g.lineWidth = 1; g.stroke();
    g.restore();
  };

  /* ---------------------------------------------------------
   * 營繩調節片（三孔鋁片）：中心 (0,0)，沿 +x 方向是營繩走向
   * --------------------------------------------------------- */
  Gr.tensioner = (g, x, y, ang = 0, s = 1, rope = '#f2e3b0') => {
    g.save(); g.translate(x, y); g.rotate(ang); g.scale(s, s);
    g.lineCap = 'round';
    g.strokeStyle = rope; g.lineWidth = 2.6;
    g.beginPath(); g.moveTo(-40, 1); g.lineTo(-11, 0.5); g.stroke();
    g.fillStyle = steel(g, 0, -8, 0, 8, [196, 200, 206]); U.rr(g, -19, -7.5, 38, 15, 6.5); g.fill();
    g.strokeStyle = 'rgba(0,0,0,.4)'; g.lineWidth = 0.8; g.stroke();
    g.fillStyle = 'rgba(255,255,255,.4)'; g.fillRect(-15, -6, 30, 1.4);
    g.fillStyle = '#262626'; for (const hx of [-11, 0, 11]) { g.beginPath(); g.arc(hx, 0, 3.1, 0, TAU); g.fill(); }
    g.strokeStyle = rope; g.lineWidth = 2.6;
    g.beginPath(); g.moveTo(-11, 0); g.quadraticCurveTo(0, -8, 11, 0); g.stroke();
    g.beginPath(); g.moveTo(0, 0); g.lineTo(42, -1); g.stroke();
    g.beginPath(); g.moveTo(11, 0); g.quadraticCurveTo(16, 9, 22, 12); g.stroke();
    g.fillStyle = rope; g.beginPath(); g.arc(23, 12.5, 2.4, 0, TAU); g.fill();
    g.strokeStyle = 'rgba(0,0,0,.25)'; g.lineWidth = 0.7; g.beginPath(); g.moveTo(-11, 0); g.quadraticCurveTo(0, -7, 11, 0); g.stroke();
    g.restore();
  };

  /* ---------------------------------------------------------
   * 彈力繩營柱：沿著點陣列畫，每 seg 節一個接頭套管，尾端黑色營柱頭
   * --------------------------------------------------------- */
  Gr.poleCurve = (g, pts, o = {}) => {
    if (pts.length < 2) return;
    const col = o.col || '#3a6fb0', seg = o.seg || 5;
    g.save(); g.lineCap = 'round'; g.lineJoin = 'round';
    const path = () => { g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y)); };
    g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 9; path(); g.stroke();
    g.strokeStyle = col; g.lineWidth = 6.5; path(); g.stroke();
    g.save(); g.translate(-0.8, -1.4); g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 1.6; path(); g.stroke(); g.restore();
    const L = [0]; for (let i = 1; i < pts.length; i++) L.push(L[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y));
    const total = L[L.length - 1];
    const at = d => { let i = 1; while (i < L.length - 1 && L[i] < d) i++; const k = (d - L[i - 1]) / ((L[i] - L[i - 1]) || 1); return { x: U.lerp(pts[i - 1].x, pts[i].x, k), y: U.lerp(pts[i - 1].y, pts[i].y, k), a: Math.atan2(pts[i].y - pts[i - 1].y, pts[i].x - pts[i - 1].x) }; };
    for (let k = 1; k < seg; k++) {
      const p = at(total * k / seg);
      g.save(); g.translate(p.x, p.y); g.rotate(p.a);
      g.fillStyle = steel(g, 0, -5, 0, 5, [205, 208, 214]); U.rr(g, -8, -5, 16, 10, 2); g.fill();
      g.strokeStyle = 'rgba(0,0,0,.45)'; g.lineWidth = 1; g.beginPath(); g.moveTo(1, -5); g.lineTo(1, 5); g.stroke();
      g.restore();
    }
    for (const end of [0, 1]) {
      const p = end ? at(total) : at(0);
      g.fillStyle = '#1e1e1e'; g.beginPath(); g.arc(p.x, p.y, 4.6, 0, TAU); g.fill();
      g.fillStyle = '#bbb'; g.beginPath(); g.arc(p.x, p.y, 1.6, 0, TAU); g.fill();
    }
    g.restore();
  };

  /** 地上的扣環織帶：鐵環在本地 (14,0) */
  Gr.grommet = (g, x, y, col = '#333', s = 1) => {
    g.save(); g.translate(x, y); g.scale(s, s);
    g.fillStyle = col; U.rr(g, -20, -5, 40, 10, 2); g.fill();
    stitch(g, -18, -3, 30, 6);
    g.strokeStyle = steel(g, 0, -6, 0, 6); g.lineWidth = 3; g.beginPath(); g.ellipse(14, 0, 6.5, 3.6, 0, 0, TAU); g.stroke();
    g.restore();
  };

  /* ---------------------------------------------------------
   * 側扣（插扣）：母扣開口朝 +x；公扣卡榫朝 -x
   * part: 'female' | 'male' | 'both'
   * --------------------------------------------------------- */
  Gr.buckle = (g, x, y, ang, col, part = 'female', s = 1) => {
    g.save(); g.translate(x, y); g.rotate(ang); g.scale(s, s);
    const strap = (x0, x1) => {
      g.fillStyle = col; g.fillRect(Math.min(x0, x1), -6, Math.abs(x1 - x0), 12);
      stitch(g, Math.min(x0, x1) + 2, -4, Math.abs(x1 - x0) - 4, 8);
    };
    if (part === 'female' || part === 'both') {
      strap(-46, -17);
      g.fillStyle = '#1e1e1e'; U.rr(g, -21, -11, 32, 22, 4); g.fill();
      g.fillStyle = '#3a3a3a'; g.fillRect(-19, -9, 4, 18);
      g.fillStyle = '#080808'; U.rr(g, -8, -6.5, 19, 13, 2); g.fill();
      g.fillStyle = '#444'; g.fillRect(-3, -11, 8, 3); g.fillRect(-3, 8, 8, 3);
      g.strokeStyle = 'rgba(255,255,255,.18)'; g.lineWidth = 1; g.beginPath(); g.moveTo(-19, -10); g.lineTo(9, -10); g.stroke();
    }
    if (part === 'male' || part === 'both') {
      g.save(); if (part === 'both') g.translate(-4, 0);
      g.fillStyle = '#262626';
      U.rr(g, -7, -2.6, 28, 5.2, 2.6); g.fill();
      g.beginPath(); g.moveTo(21, -11); g.lineTo(3, -11); g.lineTo(-5, -7.5); g.lineTo(3, -5); g.lineTo(21, -5); g.closePath(); g.fill();
      g.beginPath(); g.moveTo(21, 11); g.lineTo(3, 11); g.lineTo(-5, 7.5); g.lineTo(3, 5); g.lineTo(21, 5); g.closePath(); g.fill();
      g.fillStyle = 'rgba(255,255,255,.15)'; g.fillRect(4, -10, 14, 1.2); g.fillRect(4, 9, 14, 1.2);
      g.fillStyle = '#161616'; U.rr(g, 19, -12.5, 10, 25, 3); g.fill();
      strap(29, 56);
      g.restore();
    }
    g.restore();
  };

  /* ---------------------------------------------------------
   * 天幕營柱：底座在 (bx,by)，往上 len，可傾斜 ang；頂端有插銷
   * --------------------------------------------------------- */
  Gr.tarpPole = (g, bx, by, len, ang = 0, o = {}) => {
    g.save(); g.translate(bx, by); g.rotate(ang);
    g.fillStyle = '#2a2a2a'; g.beginPath(); g.ellipse(0, 0, 10, 3.5, 0, 0, TAU); g.fill();
    const n = o.seg || Math.max(2, Math.round(len / 70));
    g.fillStyle = steel(g, -4, 0, 4, 0, o.col || [96, 100, 108]); g.fillRect(-3.6, -len, 7.2, len);
    g.fillStyle = 'rgba(255,255,255,.3)'; g.fillRect(-2.4, -len, 1.3, len);
    for (let i = 1; i < n; i++) {
      const yy = -len * i / n;
      g.fillStyle = steel(g, -5, 0, 5, 0, [205, 208, 214]); g.fillRect(-5.2, yy - 6, 10.4, 12);
      g.fillStyle = '#e8742a'; g.beginPath(); g.arc(0, yy + 2, 1.8, 0, TAU); g.fill();
    }
    g.fillStyle = '#cfd3d8'; g.fillRect(-1.6, -len - 18, 3.2, 18);
    g.beginPath(); g.moveTo(-2.6, -len - 18); g.lineTo(0, -len - 24); g.lineTo(2.6, -len - 18); g.fill();
    g.fillStyle = '#555'; U.rr(g, -6, -len - 2, 12, 5, 1.5); g.fill();
    g.restore();
  };

  /* ---------------------------------------------------------
   * 打火棒：(x0,y0) 握把與棒子交界，(x1,y1) 棒尖
   * --------------------------------------------------------- */
  Gr.ferro = (g, x0, y0, x1, y1, o = {}) => {
    const L = Math.hypot(x1 - x0, y1 - y0);
    g.save(); g.translate(x0, y0); g.rotate(Math.atan2(y1 - y0, x1 - x0));
    if (o.cord !== false) { g.strokeStyle = '#e8742a'; g.lineWidth = 2.2; g.beginPath(); g.moveTo(-70, 0); g.bezierCurveTo(-98, 8, -98, 42, -72, 40); g.stroke(); }
    g.fillStyle = '#2f6b3a'; U.rr(g, -76, -11, 78, 22, 9); g.fill();
    g.fillStyle = 'rgba(0,0,0,.25)'; for (let xx = -58; xx < -6; xx += 9) g.fillRect(xx, -11, 3, 22);
    g.fillStyle = 'rgba(255,255,255,.2)'; g.fillRect(-72, -8, 70, 3.5);
    g.fillStyle = '#111'; g.beginPath(); g.arc(-67, 0, 3.2, 0, TAU); g.fill();
    g.fillStyle = steel(g, 0, -8, 0, 8); g.fillRect(0, -8, 8, 16);
    const rg = g.createLinearGradient(0, -6, 0, 6); rg.addColorStop(0, '#5c5c5c'); rg.addColorStop(0.4, '#8e8e8e'); rg.addColorStop(1, '#2e2e2e');
    g.fillStyle = rg; U.rr(g, 8, -6, L - 8, 12, 5); g.fill();
    g.fillStyle = 'rgba(232,232,238,.75)'; g.fillRect(8 + (L - 8) * 0.35, -5.2, (L - 8) * 0.58, 3.2);
    g.fillStyle = 'rgba(255,255,255,.3)'; for (let i = 0; i < 18; i++) g.fillRect(12 + ((i * 37) % Math.max(1, L - 22)), -4 + (i % 3) * 3, 1.5, 1.5);
    g.restore();
  };
  /** 打火棒刮片：90° 直角邊在 -y 側，缺口在 +y 側 */
  Gr.striker = (g, x, y, ang = 0, s = 1) => {
    g.save(); g.translate(x, y); g.rotate(ang); g.scale(s, s);
    g.fillStyle = steel(g, 0, -8, 0, 8, [175, 180, 186]);
    g.beginPath(); g.moveTo(-28, -7); g.lineTo(24, -7); g.lineTo(28, -3); g.lineTo(28, 7); g.lineTo(-28, 7); g.closePath(); g.fill();
    g.strokeStyle = 'rgba(0,0,0,.45)'; g.lineWidth = 1; g.stroke();
    g.fillStyle = 'rgba(255,255,255,.65)'; g.fillRect(-28, -7, 52, 1.6);
    g.fillStyle = 'rgba(30,30,30,.92)'; g.beginPath(); g.moveTo(-6, 7); g.lineTo(0, 1); g.lineTo(6, 7); g.closePath(); g.fill();
    g.fillStyle = '#222'; g.beginPath(); g.arc(-21, 0, 2.6, 0, TAU); g.fill();
    g.restore();
  };

  /* ---------------------------------------------------------
   * 小刀：刀尖在 (tx,ty)，刀身往 -x 延伸，刀刃在 +y 側
   * o.bl 刀身長、o.hl 刀柄長、o.s 縮放
   * --------------------------------------------------------- */
  Gr.knife = (g, tx, ty, ang = 0, o = {}) => {
    const bl = o.bl || 95, hl = o.hl || 85, s = o.s || 1;
    g.save(); g.translate(tx, ty); g.rotate(ang); g.scale(s, s);
    const bg = g.createLinearGradient(0, -9, 0, 9); bg.addColorStop(0, '#9aa2aa'); bg.addColorStop(0.35, '#e9edf0'); bg.addColorStop(0.65, '#c4cad0'); bg.addColorStop(1, '#f7f9fa');
    g.fillStyle = bg;
    g.beginPath(); g.moveTo(-bl, -9); g.lineTo(-26, -9); g.quadraticCurveTo(-8, -8, 0, 1); g.quadraticCurveTo(-12, 9, -36, 9); g.lineTo(-bl + 9, 9); g.quadraticCurveTo(-bl + 5, 4.5, -bl, 6); g.closePath(); g.fill();
    g.fillStyle = 'rgba(255,255,255,.55)';
    g.beginPath(); g.moveTo(-bl + 11, 4); g.lineTo(-34, 4); g.quadraticCurveTo(-14, 3.6, -2, 0.6); g.quadraticCurveTo(-12, 9, -36, 9); g.lineTo(-bl + 9, 9); g.closePath(); g.fill();
    g.strokeStyle = 'rgba(80,90,100,.6)'; g.lineWidth = 0.9; g.beginPath(); g.moveTo(-bl + 11, 4); g.lineTo(-34, 4); g.quadraticCurveTo(-14, 3.6, -2, 0.6); g.stroke();
    g.strokeStyle = 'rgba(60,66,72,.75)'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(-bl, -9); g.lineTo(-26, -9); g.quadraticCurveTo(-8, -8, 0, 1); g.stroke();
    g.strokeStyle = 'rgba(255,255,255,.95)'; g.lineWidth = 0.8; g.beginPath(); g.moveTo(-bl + 9, 9); g.lineTo(-36, 9); g.quadraticCurveTo(-12, 9, 0, 1); g.stroke();
    g.fillStyle = steel(g, 0, -12, 0, 12, [184, 152, 92]); U.rr(g, -bl - 6, -12, 6, 24, 2); g.fill();
    const hx0 = -bl - 6, hx1 = hx0 - hl;
    const hg = g.createLinearGradient(0, -11, 0, 11); hg.addColorStop(0, '#8a5a32'); hg.addColorStop(0.45, '#b47e4a'); hg.addColorStop(1, '#5a3a20');
    g.fillStyle = hg; g.beginPath(); g.moveTo(hx0, -10); g.quadraticCurveTo((hx0 + hx1) / 2, -13, hx1 + 6, -10); g.quadraticCurveTo(hx1 - 2, 0, hx1 + 6, 11); g.quadraticCurveTo((hx0 + hx1) / 2, 13.5, hx0, 10); g.closePath(); g.fill();
    g.strokeStyle = 'rgba(60,35,15,.45)'; g.lineWidth = 0.8;
    for (let k = 0; k < 4; k++) { g.beginPath(); g.moveTo(hx0 - 4, -6 + k * 4); g.quadraticCurveTo((hx0 + hx1) / 2, -8 + k * 4.5, hx1 + 8, -5 + k * 4); g.stroke(); }
    g.fillStyle = '#d8b25a'; for (const px of [hx0 - hl * 0.28, hx0 - hl * 0.68]) { g.beginPath(); g.arc(px, 0, 2.7, 0, TAU); g.fill(); g.fillStyle = 'rgba(255,255,255,.5)'; g.beginPath(); g.arc(px - 0.8, -0.8, 0.9, 0, TAU); g.fill(); g.fillStyle = '#d8b25a'; }
    g.fillStyle = '#2a1a10'; g.beginPath(); g.arc(hx1 + 9, 0, 2.4, 0, TAU); g.fill();
    if (o.cord !== false) { g.strokeStyle = '#e8742a'; g.lineWidth = 2; g.beginPath(); g.moveTo(hx1 + 9, 0); g.bezierCurveTo(hx1 - 10, 8, hx1 - 18, 28, hx1 - 2, 30); g.bezierCurveTo(hx1 + 8, 30, hx1 + 10, 14, hx1 + 9, 2); g.stroke(); }
    g.restore();
  };

  /* ---------------------------------------------------------
   * 高山爐 + 瓦斯罐：by＝爐頭出火口的高度（火焰從這裡往上畫）
   * --------------------------------------------------------- */
  Gr.stove = (g, cx, by, o = {}) => {
    g.save();
    g.fillStyle = 'rgba(0,0,0,.25)'; g.beginPath(); g.ellipse(cx, by + 120, 82, 12, 0, 0, TAU); g.fill();
    const cg = g.createLinearGradient(cx - 72, 0, cx + 72, 0); cg.addColorStop(0, '#1f4f82'); cg.addColorStop(0.35, '#5a9ad8'); cg.addColorStop(1, '#163a60');
    g.fillStyle = cg;
    g.beginPath(); g.moveTo(cx - 72, by + 112); g.lineTo(cx - 72, by + 64); g.quadraticCurveTo(cx - 70, by + 42, cx - 26, by + 38); g.lineTo(cx + 26, by + 38);
    g.quadraticCurveTo(cx + 70, by + 42, cx + 72, by + 64); g.lineTo(cx + 72, by + 112); g.quadraticCurveTo(cx, by + 122, cx - 72, by + 112); g.closePath(); g.fill();
    g.fillStyle = '#f4f1ea'; g.fillRect(cx - 72, by + 76, 144, 22);
    U.text(g, '高山瓦斯 230g', cx + 6, by + 87, { size: 12, color: '#1f4f82' });
    g.fillStyle = '#e8742a'; g.beginPath(); g.moveTo(cx - 52, by + 93); g.quadraticCurveTo(cx - 60, by + 85, cx - 52, by + 79); g.quadraticCurveTo(cx - 44, by + 85, cx - 52, by + 93); g.fill();
    g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(cx - 60, by + 104); g.quadraticCurveTo(cx, by + 112, cx + 60, by + 104); g.stroke();
    g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(cx - 50, by + 50, 10, 24);
    // 螺牙接口
    g.fillStyle = steel(g, cx - 16, 0, cx + 16, 0); g.fillRect(cx - 16, by + 27, 32, 13);
    g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 1; for (let yy = by + 29; yy < by + 40; yy += 3) { g.beginPath(); g.moveTo(cx - 16, yy); g.lineTo(cx + 16, yy); g.stroke(); }
    // 閥體
    g.fillStyle = steel(g, cx - 20, 0, cx + 20, 0, [150, 155, 160]); U.rr(g, cx - 20, by + 7, 40, 22, 4); g.fill();
    // 火力旋鈕（摺疊鐵絲）
    g.strokeStyle = '#e8742a'; g.lineWidth = 3.2; g.lineCap = 'round';
    g.beginPath(); g.moveTo(cx + 20, by + 18); g.lineTo(cx + 44, by + 18); g.quadraticCurveTo(cx + 55, by + 18, cx + 55, by + 27); g.lineTo(cx + 55, by + 31); g.stroke();
    g.fillStyle = '#c8c8c8'; g.beginPath(); g.arc(cx + 20, by + 18, 3, 0, TAU); g.fill();
    // 壓電點火器
    g.fillStyle = '#d9483b'; U.rr(g, cx - 42, by + 11, 15, 13, 3); g.fill();
    g.fillStyle = 'rgba(255,255,255,.3)'; g.fillRect(cx - 40, by + 12, 11, 2);
    g.fillStyle = '#888'; g.fillRect(cx - 27, by + 15, 8, 3);
    g.strokeStyle = '#aaa'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(cx - 27, by + 13); g.lineTo(cx - 17, by - 2); g.stroke();
    // 爐頭
    g.fillStyle = steel(g, cx - 26, 0, cx + 26, 0, [205, 175, 115]);
    g.beginPath(); g.moveTo(cx - 12, by + 8); g.lineTo(cx - 26, by); g.lineTo(cx + 26, by); g.lineTo(cx + 12, by + 8); g.closePath(); g.fill();
    g.fillStyle = '#3a3a3a'; g.beginPath(); g.ellipse(cx, by, 26, 5, 0, 0, TAU); g.fill();
    g.fillStyle = '#8a8a8a'; for (let i = -4; i <= 4; i++) { g.beginPath(); g.arc(cx + i * 5.5, by, 1.1, 0, TAU); g.fill(); }
    // 鋸齒爐架
    g.strokeStyle = '#474747'; g.lineWidth = 4; g.lineCap = 'round';
    for (const sd of [-1, 1]) {
      g.beginPath(); g.moveTo(cx + sd * 18, by + 5); g.lineTo(cx + sd * 64, by - 6); g.stroke();
      g.fillStyle = '#474747';
      for (let k = 0; k < 4; k++) { const xx = cx + sd * (40 + k * 6), yy = by - 6 + (64 - (40 + k * 6)) * (11 / 46) - 1; g.beginPath(); g.moveTo(xx - 2.5, yy); g.lineTo(xx, yy - 4); g.lineTo(xx + 2.5, yy); g.fill(); }
    }
    g.lineWidth = 3; g.beginPath(); g.moveTo(cx, by + 3); g.lineTo(cx, by - 8); g.stroke();
    g.restore();
  };
  /** 擋風板：一片片鋁板＋通風孔，(x,y) 左上角 */
  Gr.windscreen = (g, x, y, n = 4, h = 120) => {
    for (let i = 0; i < n; i++) {
      const px = x + i * 22;
      g.fillStyle = steel(g, px, 0, px + 18, 0, [200, 205, 210]); g.fillRect(px, y, 18, h);
      g.fillStyle = 'rgba(0,0,0,.25)'; for (let k = 0; k < 3; k++) { g.beginPath(); g.arc(px + 9, y + h - 22 - k * 12, 2.2, 0, TAU); g.fill(); }
      g.fillStyle = '#7a7e84'; g.fillRect(px + 18, y + 6, 4, h - 12);
      g.strokeStyle = '#888'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(px + 9, y + h); g.lineTo(px + 9, y + h + 10); g.stroke();
    }
  };

  /* ---------------------------------------------------------
   * 手沖壺（細口鶴嘴壺）：(cx,by) 壺底中心；壺嘴尖端在 (cx-156, by-116)
   * o.temp 顯示在壺蓋溫度計
   * --------------------------------------------------------- */
  Gr.kettle = (g, cx, by, o = {}) => {
    g.save(); g.lineCap = 'round';
    g.strokeStyle = '#8f969d'; g.lineWidth = 11;
    g.beginPath(); g.moveTo(cx - 60, by - 18); g.bezierCurveTo(cx - 116, by - 24, cx - 126, by - 70, cx - 132, by - 96); g.stroke();
    g.lineWidth = 7; g.beginPath(); g.moveTo(cx - 132, by - 96); g.quadraticCurveTo(cx - 136, by - 112, cx - 156, by - 116); g.stroke();
    g.strokeStyle = 'rgba(255,255,255,.65)'; g.lineWidth = 2;
    g.beginPath(); g.moveTo(cx - 64, by - 22); g.bezierCurveTo(cx - 112, by - 28, cx - 121, by - 70, cx - 127, by - 96); g.quadraticCurveTo(cx - 131, by - 108, cx - 150, by - 113); g.stroke();
    // 壺身
    g.fillStyle = steel(g, cx - 75, 0, cx + 75, 0, [205, 210, 215]);
    g.beginPath(); g.moveTo(cx - 75, by); g.lineTo(cx - 62, by - 92); g.quadraticCurveTo(cx, by - 104, cx + 62, by - 92); g.lineTo(cx + 75, by); g.quadraticCurveTo(cx, by + 6, cx - 75, by); g.closePath(); g.fill();
    g.fillStyle = 'rgba(255,255,255,.35)'; g.beginPath(); g.moveTo(cx - 44, by - 6); g.lineTo(cx - 38, by - 88); g.lineTo(cx - 28, by - 89); g.lineTo(cx - 32, by - 6); g.closePath(); g.fill();
    g.fillStyle = 'rgba(0,0,0,.15)'; g.fillRect(cx - 75, by - 9, 150, 7);
    // 握把
    g.strokeStyle = '#2a2a2a'; g.lineWidth = 12;
    g.beginPath(); g.moveTo(cx + 56, by - 86); g.bezierCurveTo(cx + 128, by - 92, cx + 128, by - 18, cx + 70, by - 14); g.stroke();
    g.strokeStyle = 'rgba(255,255,255,.15)'; g.lineWidth = 2; g.beginPath(); g.moveTo(cx + 64, by - 90); g.bezierCurveTo(cx + 122, by - 94, cx + 120, by - 30, cx + 80, by - 20); g.stroke();
    g.fillStyle = '#9aa1a8'; g.fillRect(cx + 52, by - 92, 10, 10); g.fillRect(cx + 66, by - 20, 10, 10);
    // 壺蓋
    g.fillStyle = steel(g, cx - 46, 0, cx + 46, 0, [215, 219, 224]); g.beginPath(); g.ellipse(cx, by - 96, 46, 9, 0, 0, TAU); g.fill();
    g.beginPath(); g.moveTo(cx - 40, by - 98); g.quadraticCurveTo(cx, by - 120, cx + 40, by - 98); g.closePath(); g.fill();
    g.fillStyle = '#1e1e1e'; U.rr(g, cx - 8, by - 124, 16, 12, 4); g.fill();
    // 溫度計
    g.strokeStyle = '#888'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(cx + 22, by - 103); g.lineTo(cx + 22, by - 118); g.stroke();
    const dx = cx + 22, dy = by - 132;
    g.fillStyle = steel(g, dx - 14, 0, dx + 14, 0); g.beginPath(); g.arc(dx, dy, 14, 0, TAU); g.fill();
    g.fillStyle = '#fbfbf6'; g.beginPath(); g.arc(dx, dy, 11, 0, TAU); g.fill();
    const tA = v => Math.PI * 0.75 + U.clamp((v - 20) / 90, 0, 1) * Math.PI * 1.5;
    g.strokeStyle = 'rgba(95,191,90,.9)'; g.lineWidth = 3; g.beginPath(); g.arc(dx, dy, 8.5, tA(88), tA(94)); g.stroke();
    g.strokeStyle = '#d9483b'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(dx, dy); g.lineTo(dx + Math.cos(tA(o.temp || 25)) * 9, dy + Math.sin(tA(o.temp || 25)) * 9); g.stroke();
    g.fillStyle = '#333'; g.beginPath(); g.arc(dx, dy, 1.6, 0, TAU); g.fill();
    g.restore();
  };

  /* ---------------------------------------------------------
   * 手搖磨豆機：(cx,ay) 搖臂轉軸；機身 ay+30～ay+210；粉槽 ay+210～ay+280
   * o.a 搖臂角度、o.gset 刻度、o.prog 研磨進度
   * --------------------------------------------------------- */
  Gr.grinder = (g, cx, ay, o = {}) => {
    const a = o.a || 0, prog = o.prog || 0, gset = o.gset || 5;
    g.save();
    // 粉槽
    g.fillStyle = steel(g, cx - 60, 0, cx + 60, 0, [200, 204, 208]); U.rr(g, cx - 60, ay + 210, 120, 70, 10); g.fill();
    g.fillStyle = 'rgba(0,0,0,.12)'; g.fillRect(cx - 60, ay + 216, 120, 4);
    g.fillStyle = 'rgba(40,40,40,.35)'; U.rr(g, cx - 50, ay + 226, 100, 46, 6); g.fill();
    g.fillStyle = '#6b4226'; g.fillRect(cx - 48, ay + 270 - prog * 42, 96, prog * 42);
    // 機身
    g.fillStyle = steel(g, cx - 55, 0, cx + 55, 0); U.rr(g, cx - 55, ay + 30, 110, 180, 14); g.fill();
    // 壓花握把
    for (let i = 0; i < 22; i++) { g.fillStyle = i % 2 ? 'rgba(0,0,0,.22)' : 'rgba(255,255,255,.18)'; g.fillRect(cx - 55 + i * 5, ay + 108, 5, 62); }
    g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(cx - 55, ay + 106, 110, 2); g.fillRect(cx - 55, ay + 170, 110, 2);
    // 豆倉視窗
    g.fillStyle = 'rgba(230,240,245,.5)'; U.rr(g, cx - 44, ay + 40, 88, 42, 8); g.fill();
    g.strokeStyle = 'rgba(0,0,0,.25)'; g.lineWidth = 1.5; g.stroke();
    g.fillStyle = '#4a2a15'; for (let i = 0; i < (1 - prog) * 30; i++) { g.beginPath(); g.ellipse(cx - 37 + (i * 13) % 74, ay + 76 - Math.floor(i / 6) * 6, 4, 3, i, 0, TAU); g.fill(); }
    g.fillStyle = 'rgba(255,255,255,.4)'; g.fillRect(cx - 38, ay + 44, 6, 34);
    U.text(g, 'CAMP MILL', cx, ay + 94, { size: 10, color: 'rgba(60,60,60,.7)', weight: 900 });
    // 刻度環
    g.fillStyle = '#4a4a4a'; U.rr(g, cx - 58, ay + 194, 116, 15, 4); g.fill();
    for (let i = 0; i < 10; i++) { g.fillStyle = i + 1 === gset ? '#ffdf6a' : '#a0a0a0'; g.fillRect(cx - 50 + i * 10.5, ay + 197, 3, 9); }
    g.fillStyle = '#ffdf6a'; g.beginPath(); g.moveTo(cx - 49 + (gset - 1) * 10.5, ay + 188); g.lineTo(cx - 52 + (gset - 1) * 10.5, ay + 193); g.lineTo(cx - 45 + (gset - 1) * 10.5, ay + 193); g.closePath(); g.fill();
    // 轉軸 & 搖臂
    g.fillStyle = '#333'; g.beginPath(); for (let i = 0; i < 6; i++) { const aa = i / 6 * TAU; g.lineTo(cx + Math.cos(aa) * 10, ay + 28 + Math.sin(aa) * 4); } g.closePath(); g.fill();
    g.strokeStyle = '#b8bec4'; g.lineWidth = 5; g.lineCap = 'round'; g.beginPath(); g.moveTo(cx, ay + 26); g.lineTo(cx, ay); g.stroke();
    const kx = cx + Math.cos(a) * 120, ky = ay + Math.sin(a) * 30;
    g.strokeStyle = '#3a3a3a'; g.lineWidth = 9; g.beginPath(); g.moveTo(cx, ay); g.lineTo(kx, ky); g.stroke();
    g.strokeStyle = 'rgba(255,255,255,.3)'; g.lineWidth = 2; g.beginPath(); g.moveTo(cx, ay - 2); g.lineTo(kx, ky - 2); g.stroke();
    g.fillStyle = '#c0c0c0'; g.beginPath(); g.arc(cx, ay, 6, 0, TAU); g.fill();
    const wg = g.createLinearGradient(kx - 12, 0, kx + 12, 0); wg.addColorStop(0, '#6a4020'); wg.addColorStop(0.45, '#b07a48'); wg.addColorStop(1, '#5a3418');
    g.fillStyle = wg; U.rr(g, kx - 12, ky - 34, 24, 32, 10); g.fill();
    g.fillStyle = '#d8b25a'; U.rr(g, kx - 7, ky - 38, 14, 6, 2); g.fill();
    g.restore();
  };

  /** 電子秤：(cx,y) 秤體中心 */
  Gr.scale = (g, cx, y, disp, o = {}) => {
    g.save();
    g.fillStyle = 'rgba(0,0,0,.25)'; U.rr(g, cx - 114, y + 15, 240, 20, 10); g.fill();
    g.fillStyle = '#2b2b2b'; U.rr(g, cx - 120, y - 20, 240, 44, 10); g.fill();
    g.fillStyle = steel(g, 0, y - 30, 0, y - 16, [170, 175, 180]); U.rr(g, cx - 108, y - 30, 216, 14, 6); g.fill();
    g.fillStyle = '#1d2a1d'; U.rr(g, cx - 40, y - 10, 90, 26, 4); g.fill();
    g.fillStyle = 'rgba(160,255,160,.08)'; g.fillRect(cx - 38, y - 8, 86, 10);
    U.text(g, disp, cx + 5, y + 4, { size: 18, color: '#9df59d', weight: 700 });
    U.text(g, 'g', cx + 40, y + 8, { size: 11, color: '#9df59d' });
    for (const [bx, l] of [[cx + 72, 'TARE'], [cx + 100, '⏻']]) {
      g.fillStyle = '#444'; g.beginPath(); g.arc(bx, y + 2, 9, 0, TAU); g.fill(); g.fillStyle = '#555'; g.beginPath(); g.arc(bx, y + 1, 7, 0, TAU); g.fill();
      U.text(g, l, bx, y + 18, { size: 7, color: '#bbb', weight: 700 });
    }
    U.text(g, '⏱ 0:00', cx - 78, y + 3, { size: 11, color: '#888', weight: 700 });
    g.restore();
  };

  /* ---------------------------------------------------------
   * 營燈：(x,y) 提把頂端；s 縮放；on 是否點亮
   * --------------------------------------------------------- */
  Gr.lantern = (g, x, y, s = 1, t = 0, on = true) => {
    g.save(); g.translate(x, y); g.scale(s, s);
    if (on) {
      const f = 0.9 + 0.1 * Math.sin(t * 13) * Math.sin(t * 7.3);
      const gl = g.createRadialGradient(0, 56, 4, 0, 56, 150);
      gl.addColorStop(0, `rgba(255,214,140,${0.55 * f})`); gl.addColorStop(1, 'rgba(255,200,120,0)');
      g.fillStyle = gl; g.beginPath(); g.arc(0, 56, 150, 0, TAU); g.fill();
    }
    g.strokeStyle = '#5a5a5a'; g.lineWidth = 2.2; g.beginPath(); g.arc(0, 20, 17, Math.PI * 1.08, Math.PI * 1.92); g.stroke();
    g.fillStyle = '#5a5a5a'; g.beginPath(); g.arc(-16, 15, 2, 0, TAU); g.arc(16, 15, 2, 0, TAU); g.fill();
    g.fillStyle = '#2f5a3a'; g.beginPath(); g.moveTo(-21, 31); g.quadraticCurveTo(0, 10, 21, 31); g.lineTo(23, 35); g.lineTo(-23, 35); g.closePath(); g.fill();
    g.fillStyle = 'rgba(255,255,255,.18)'; g.beginPath(); g.moveTo(-14, 27); g.quadraticCurveTo(-4, 17, 6, 18); g.lineTo(4, 21); g.quadraticCurveTo(-4, 21, -12, 29); g.fill();
    g.fillStyle = '#1a3322'; for (const vx of [-10, 0, 10]) { g.beginPath(); g.arc(vx, 29, 1.6, 0, TAU); g.fill(); }
    const globe = () => { g.beginPath(); g.moveTo(-16, 35); g.bezierCurveTo(-27, 48, -27, 70, -16, 81); g.lineTo(16, 81); g.bezierCurveTo(27, 70, 27, 48, 16, 35); g.closePath(); };
    if (on) { const ig = g.createRadialGradient(0, 58, 2, 0, 58, 26); ig.addColorStop(0, 'rgba(255,250,220,1)'); ig.addColorStop(0.5, 'rgba(255,220,140,.95)'); ig.addColorStop(1, 'rgba(255,190,100,.85)'); g.fillStyle = ig; }
    else g.fillStyle = 'rgba(200,220,230,.35)';
    globe(); g.fill();
    g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 1; globe(); g.stroke();
    g.fillStyle = on ? '#fffbe8' : '#ddd'; g.beginPath(); g.ellipse(0, 59, 5, 8, 0, 0, TAU); g.fill();
    g.strokeStyle = '#2f5a3a'; g.lineWidth = 1.6;
    for (const wx of [-13, 13]) { g.beginPath(); g.moveTo(wx, 35); g.quadraticCurveTo(wx * 1.75, 58, wx, 81); g.stroke(); }
    g.beginPath(); g.moveTo(-4, 35); g.lineTo(-4, 81); g.moveTo(4, 35); g.lineTo(4, 81); g.stroke();
    g.fillStyle = '#2f5a3a'; U.rr(g, -25, 80, 50, 22, 6); g.fill();
    g.fillStyle = 'rgba(255,255,255,.15)'; g.fillRect(-25, 85, 50, 4);
    g.fillStyle = '#d8b25a'; g.beginPath(); g.arc(27, 92, 4.5, 0, TAU); g.fill(); g.fillStyle = '#a8863a'; g.fillRect(25, 90.5, 4, 3);
    g.restore();
  };
  /** 營燈架：插在地上，回傳掛勾位置 */
  Gr.lanternStand = (g, x, gy, h, col = '#3a3a3a') => {
    g.strokeStyle = col; g.lineWidth = 4; g.lineCap = 'round';
    g.beginPath(); g.moveTo(x, gy); g.lineTo(x, gy - h); g.quadraticCurveTo(x, gy - h - 14, x + 18, gy - h - 14); g.lineTo(x + 34, gy - h - 14); g.stroke();
    g.lineWidth = 2; g.beginPath(); g.arc(x + 34, gy - h - 8, 5, -Math.PI / 2, Math.PI * 0.6); g.stroke();
    g.beginPath(); g.moveTo(x - 8, gy); g.lineTo(x, gy - 10); g.lineTo(x + 8, gy); g.stroke();
    return { x: x + 34, y: gy - h - 4 };
  };

  /* ---------------------------------------------------------
   * 露營椅（側面），面向 +x（face=-1 翻轉）；gy＝地面
   * --------------------------------------------------------- */
  Gr.chair = (g, x, gy, s = 1, col = [60, 110, 160], face = 1, lit = 1, o = {}) => {
    g.save(); g.translate(x, gy); g.scale(s * face, s);
    const fr = U.rgb(U.mix([30, 30, 34], [125, 128, 134], lit)), fab = U.rgb(U.mix([25, 25, 35], col, lit)), fabD = U.rgb(U.mix([15, 15, 22], col, lit * 0.7));
    g.lineCap = 'round';
    g.strokeStyle = fr; g.lineWidth = 3;
    g.beginPath(); g.moveTo(-26, 0); g.lineTo(18, -34); g.moveTo(22, 0); g.lineTo(-22, -34); g.stroke();
    g.fillStyle = fr; g.beginPath(); g.ellipse(-26, 0, 6, 2, 0, 0, TAU); g.ellipse(22, 0, 6, 2, 0, 0, TAU); g.fill();
    g.fillStyle = fabD; g.beginPath(); g.moveTo(-24, -38); g.lineTo(-35, -87); g.lineTo(-28, -89); g.lineTo(-17, -40); g.closePath(); g.fill();
    g.strokeStyle = fr; g.lineWidth = 2.5; g.beginPath(); g.moveTo(-24, -36); g.lineTo(-36, -90); g.stroke();
    g.fillStyle = fab; g.beginPath(); g.moveTo(-24, -36); g.quadraticCurveTo(0, -27, 22, -36); g.lineTo(22, -41); g.quadraticCurveTo(0, -32, -24, -41); g.closePath(); g.fill();
    g.strokeStyle = fr; g.lineWidth = 2.5; g.beginPath(); g.moveTo(-29, -61); g.lineTo(20, -57); g.lineTo(22, -36); g.stroke();
    g.fillStyle = fabD; g.beginPath(); g.moveTo(14, -57); g.lineTo(26, -56); g.lineTo(24, -47); g.lineTo(15, -47); g.closePath(); g.fill();
    if (o.can) Gr.can(g, 20, -52, 0.55, o.can, lit);
    g.restore();
  };
  /** 坐在露營椅上的人 */
  Gr.sitter = (g, x, gy, col, s = 1, face = 1, lit = 1, o = {}) => {
    Gr.chair(g, x, gy, s, o.chairCol || [70, 90, 120], face, lit, o);
    g.save(); g.translate(x, gy); g.scale(s * face, s);
    const cl = U.rgb(U.mix([30, 30, 40], col, lit)), sk = U.rgb(U.mix([30, 28, 30], [240, 200, 160], lit)), pt = U.rgb(U.mix([20, 20, 28], [60, 66, 90], lit));
    g.lineCap = 'round';
    g.strokeStyle = pt; g.lineWidth = 9; g.beginPath(); g.moveTo(-14, -42); g.lineTo(14, -44); g.lineTo(22, -8); g.stroke();
    g.fillStyle = '#2a2a2a'; U.rr(g, 18, -7, 16, 7, 3); g.fill();
    g.fillStyle = cl; g.beginPath(); g.moveTo(-26, -40); g.lineTo(-30, -84); g.quadraticCurveTo(-18, -92, -6, -84); g.lineTo(-4, -40); g.closePath(); g.fill();
    g.strokeStyle = cl; g.lineWidth = 7; g.beginPath(); g.moveTo(-14, -78); g.lineTo(2, -60); g.lineTo(14, -60); g.stroke();
    g.fillStyle = sk; g.beginPath(); g.arc(14, -60, 4, 0, TAU); g.fill();
    g.beginPath(); g.arc(-17, -100, 12, 0, TAU); g.fill();
    g.fillStyle = U.rgb(U.mix([20, 20, 25], [60, 40, 30], lit)); g.beginPath(); g.arc(-19, -103, 12, Math.PI * 0.95, Math.PI * 2.05); g.fill();
    g.restore();
  };
  /** 啤酒罐：(x,y) 罐底中心 */
  Gr.can = (g, x, y, s = 1, col = '#c8302a', lit = 1) => {
    g.save(); g.translate(x, y); g.scale(s, s);
    const c = typeof col === 'string' ? col : U.rgb(col);
    const cg = g.createLinearGradient(-8, 0, 8, 0); cg.addColorStop(0, 'rgba(0,0,0,.35)'); cg.addColorStop(0.35, 'rgba(255,255,255,.35)'); cg.addColorStop(1, 'rgba(0,0,0,.4)');
    g.fillStyle = c; U.rr(g, -8, -28, 16, 28, 3); g.fill();
    g.fillStyle = cg; U.rr(g, -8, -28, 16, 28, 3); g.fill();
    g.fillStyle = '#f4f1ea'; g.fillRect(-8, -18, 16, 7);
    g.fillStyle = c; g.fillRect(-5, -16, 10, 3);
    g.fillStyle = '#c9ccd0'; g.beginPath(); g.ellipse(0, -28, 7.5, 2.4, 0, 0, TAU); g.fill(); g.fillRect(-8, -3, 16, 3);
    g.fillStyle = '#9a9ea4'; U.rr(g, -2.5, -30, 5, 3, 1); g.fill();
    if (lit < 0.9) { g.fillStyle = `rgba(10,10,20,${0.6 * (1 - lit)})`; g.fillRect(-8, -30, 16, 30); }
    g.restore();
  };


  /* ---------------------------------------------------------
   * 角色臉：who = 'kai' 阿凱 | 'kui' 小葵 | 'wang' 老王 | 'me' 你
   * expr = normal | happy | laugh | shock | drunk | sad | smug | sleepy
   * 設計尺寸：臉半徑 20，(x,y) 是臉中心
   * --------------------------------------------------------- */
  const SKIN = '#f2caa2', SKIN_D = '#dca67c', INK = '#2a1e16';
  Gr.face = (g, x, y, r, who = 'me', expr = 'normal', o = {}) => {
    g.save(); g.translate(x, y); g.scale(r / 20, r / 20);
    g.lineCap = 'round'; g.lineJoin = 'round';
    if (who === 'kui') { g.fillStyle = '#5a3824'; g.beginPath(); g.ellipse(0, 3, 23.5, 24, 0, 0, TAU); g.fill(); }
    g.fillStyle = SKIN; g.beginPath(); g.ellipse(-19.5, 2, 4, 5.5, 0, 0, TAU); g.ellipse(19.5, 2, 4, 5.5, 0, 0, TAU); g.fill();
    g.fillStyle = SKIN; g.beginPath(); g.ellipse(0, 0, 19, 21, 0, 0, TAU); g.fill();
    g.fillStyle = 'rgba(0,0,0,.06)'; g.beginPath(); g.ellipse(4, 6, 15, 14, 0, 0, TAU); g.fill();
    // 頭髮／帽子
    if (who === 'kai') {
      g.fillStyle = '#1e1a18'; g.beginPath(); g.moveTo(-19, -3);
      for (const [px, py] of [[-21, -14], [-15, -20], [-13, -28], [-6, -22], [-2, -30], [3, -23], [9, -29], [11, -21], [18, -21], [21, -11], [19, -3]]) g.lineTo(px, py);
      g.quadraticCurveTo(14, -12, 0, -13); g.quadraticCurveTo(-14, -12, -19, -3); g.fill();
      g.fillStyle = '#e0703a'; g.beginPath(); g.moveTo(-20, -11); g.quadraticCurveTo(0, -17, 20, -11); g.lineTo(20, -6); g.quadraticCurveTo(0, -12, -20, -6); g.closePath(); g.fill();
      g.beginPath(); g.moveTo(19, -10); g.lineTo(27, -14); g.lineTo(26, -6); g.closePath(); g.fill();
    } else if (who === 'kui') {
      g.fillStyle = '#5a3824'; g.beginPath(); g.moveTo(-20, 8); g.quadraticCurveTo(-23, -14, -8, -22); g.quadraticCurveTo(8, -26, 19, -14); g.quadraticCurveTo(23, -2, 20, 8);
      g.lineTo(16, -6); g.lineTo(11, -9); g.lineTo(7, -6); g.lineTo(2, -10); g.lineTo(-3, -6); g.lineTo(-8, -10); g.lineTo(-12, -6); g.lineTo(-16, -8); g.closePath(); g.fill();
      g.fillStyle = 'rgba(255,255,255,.12)'; g.beginPath(); g.ellipse(-6, -17, 7, 2.5, -0.3, 0, TAU); g.fill();
      g.fillStyle = '#e8b81a'; g.save(); g.translate(12, -15); g.rotate(-0.5); U.rr(g, -5, -2, 10, 4, 2); g.fill(); g.restore();
    } else if (who === 'wang') {
      g.fillStyle = 'rgba(255,255,255,.35)'; g.beginPath(); g.ellipse(-5, -15, 6, 3, -0.4, 0, TAU); g.fill();
      g.fillStyle = '#8f8f8f'; g.beginPath(); g.ellipse(-17.5, -3, 4, 8, 0.2, 0, TAU); g.ellipse(17.5, -3, 4, 8, -0.2, 0, TAU); g.fill();
      g.fillStyle = 'rgba(90,80,70,.35)'; for (let i = 0; i < 26; i++) { const a = Math.PI * (0.15 + 0.7 * (i / 25)), rr = 15 + (i % 3) * 1.6; g.beginPath(); g.arc(Math.cos(a) * rr, Math.sin(a) * rr + 1, 0.9, 0, TAU); g.fill(); }
    } else {
      g.fillStyle = '#4f8a46'; g.beginPath(); g.moveTo(-20, -5); g.quadraticCurveTo(-19, -25, 0, -25); g.quadraticCurveTo(19, -25, 20, -5); g.closePath(); g.fill();
      g.fillStyle = '#3d6f36'; g.beginPath(); g.ellipse(10, -5, 17, 4, 0, 0, TAU); g.fill();
      g.fillStyle = '#f2c232'; g.beginPath(); g.arc(0, -24, 2.2, 0, TAU); g.fill();
      g.strokeStyle = 'rgba(255,255,255,.25)'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(-8, -22); g.quadraticCurveTo(-14, -12, -13, -6); g.stroke();
    }
    // 眼睛、眉毛、嘴
    const ey = 1, ex = 7.2, blink = o.blink && (expr === 'normal' || expr === 'smug');
    g.strokeStyle = INK; g.fillStyle = INK; g.lineWidth = 1.8;
    const brow = (dy, tilt) => { for (const sd of [-1, 1]) { g.beginPath(); g.moveTo(sd * (ex - 4), ey - 7 + dy + (tilt * sd > 0 ? 0 : 0) - tilt); g.lineTo(sd * (ex + 3), ey - 7 + dy + tilt); g.stroke(); } };
    switch (expr) {
      case 'happy':
        for (const sd of [-1, 1]) { g.beginPath(); g.arc(sd * ex, ey + 2, 3.4, Math.PI * 1.15, Math.PI * 1.85); g.stroke(); }
        g.beginPath(); g.arc(0, 8, 5.5, 0.15 * Math.PI, 0.85 * Math.PI); g.stroke(); break;
      case 'laugh':
        g.lineWidth = 2.2; for (const sd of [-1, 1]) { g.beginPath(); g.arc(sd * ex, ey + 2, 3.4, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); }
        g.fillStyle = '#7a2a22'; g.beginPath(); g.moveTo(-7, 7); g.quadraticCurveTo(0, 18, 7, 7); g.closePath(); g.fill();
        g.fillStyle = '#e86a6a'; g.beginPath(); g.ellipse(0, 12, 3.5, 2, 0, 0, TAU); g.fill(); break;
      case 'shock':
        for (const sd of [-1, 1]) { g.fillStyle = '#fff'; g.beginPath(); g.arc(sd * ex, ey, 4.6, 0, TAU); g.fill(); g.lineWidth = 1.2; g.stroke(); g.fillStyle = INK; g.beginPath(); g.arc(sd * ex, ey, 1.9, 0, TAU); g.fill(); }
        g.lineWidth = 1.8; brow(-4, 0);
        g.fillStyle = '#7a2a22'; g.beginPath(); g.ellipse(0, 11, 3.6, 4.6, 0, 0, TAU); g.fill(); break;
      case 'drunk':
        g.lineWidth = 1.6; for (const sd of [-1, 1]) { g.beginPath(); g.arc(sd * ex, ey + 1, 3.2, 0.1 * Math.PI, 0.9 * Math.PI); g.stroke(); g.beginPath(); g.moveTo(sd * ex - 4, ey); g.lineTo(sd * ex + 4, ey - 0.5); g.stroke(); }
        g.beginPath(); g.moveTo(-6, 10); g.quadraticCurveTo(-3, 7.5, 0, 10); g.quadraticCurveTo(3, 12.5, 6, 9.5); g.stroke(); break;
      case 'sad':
        for (const sd of [-1, 1]) { g.beginPath(); g.arc(sd * ex, ey + 1, 2, 0, TAU); g.fill(); g.beginPath(); g.moveTo(sd * (ex - 4), ey - 8); g.lineTo(sd * (ex + 3), ey - 5); g.stroke(); }
        g.beginPath(); g.arc(0, 14, 5, 1.15 * Math.PI, 1.85 * Math.PI); g.stroke(); break;
      case 'smug':
        g.beginPath(); g.arc(-ex, ey, 2.1, 0, TAU); g.fill();
        g.beginPath(); g.moveTo(ex - 3.5, ey); g.lineTo(ex + 3.5, ey); g.stroke();
        g.beginPath(); g.moveTo(-ex - 3, ey - 8); g.lineTo(-ex + 4, ey - 6); g.moveTo(ex - 4, ey - 5); g.lineTo(ex + 3, ey - 6); g.stroke();
        g.beginPath(); g.moveTo(-4, 9.5); g.quadraticCurveTo(2, 12, 7, 7.5); g.stroke(); break;
      case 'sleepy':
        for (const sd of [-1, 1]) { g.beginPath(); g.moveTo(sd * ex - 3.5, ey + 1); g.lineTo(sd * ex + 3.5, ey + 1); g.stroke(); }
        g.beginPath(); g.ellipse(0, 10, 2, 1.6, 0, 0, TAU); g.stroke(); break;
      default:
        for (const sd of [-1, 1]) { if (blink) { g.beginPath(); g.moveTo(sd * ex - 3, ey); g.lineTo(sd * ex + 3, ey); g.stroke(); } else { g.beginPath(); g.arc(sd * ex, ey, 2.3, 0, TAU); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(sd * ex - 0.7, ey - 0.8, 0.7, 0, TAU); g.fill(); g.fillStyle = INK; } }
        g.beginPath(); g.arc(0, 7.5, 4.2, 0.2 * Math.PI, 0.8 * Math.PI); g.stroke();
    }
    if (who === 'wang') { g.strokeStyle = '#3a3a3a'; g.lineWidth = 1.5; g.beginPath(); g.arc(-ex, ey, 5.8, 0, TAU); g.moveTo(ex + 5.8, ey); g.arc(ex, ey, 5.8, 0, TAU); g.moveTo(-ex + 5.8, ey - 1); g.quadraticCurveTo(0, ey - 3, ex - 5.8, ey - 1); g.stroke(); g.fillStyle = 'rgba(200,230,255,.18)'; g.beginPath(); g.arc(-ex, ey, 5.2, 0, TAU); g.arc(ex, ey, 5.2, 0, TAU); g.fill(); }
    g.strokeStyle = 'rgba(150,90,60,.55)'; g.lineWidth = 1.3; g.beginPath(); g.moveTo(0.5, 2.5); g.quadraticCurveTo(2.2, 5, 0.3, 5.8); g.stroke();
    const bl = o.blush == null ? (expr === 'drunk' ? 0.8 : expr === 'happy' || expr === 'laugh' ? 0.25 : 0.08) : o.blush;
    if (bl > 0) { g.fillStyle = `rgba(240,95,95,${0.12 + 0.55 * bl})`; g.beginPath(); g.ellipse(-11.5, 7, 4.5, 2.8, 0, 0, TAU); g.ellipse(11.5, 7, 4.5, 2.8, 0, 0, TAU); g.fill(); }
    if (expr === 'sleepy' || (expr === 'drunk' && o.zz)) U.text(g, 'z', 22, -20 - (o.t || 0) % 1 * 6, { size: 9, color: '#fff', stroke: 'rgba(0,0,0,.4)', sw: 2 });
    g.restore();
  };
  const CLOTH = { kai: [224, 112, 58], kui: [201, 147, 18], wang: [79, 143, 192], me: [90, 143, 78] };
  Gr.CLOTH = CLOTH;
  /** 站著的人：gy 腳底，s=1 時身高約 170px */
  Gr.stander = (g, x, gy, who, s = 1, face = 1, lit = 1, o = {}) => {
    g.save(); g.translate(x, gy); g.scale(s, s);
    const cl = U.rgb(U.mix([30, 30, 40], CLOTH[who] || [120, 120, 120], lit)), pt = U.rgb(U.mix([20, 20, 28], [62, 66, 88], lit)), sk = U.rgb(U.mix([30, 28, 30], [242, 202, 162], lit));
    const bob = Math.sin((o.t || 0) * 2) * 1.2;
    g.fillStyle = 'rgba(0,0,0,.22)'; g.beginPath(); g.ellipse(0, 2, 26, 6, 0, 0, TAU); g.fill();
    g.fillStyle = pt; U.rr(g, -15, -78, 13, 78, 5); g.fill(); U.rr(g, 2, -78, 13, 78, 5); g.fill();
    g.fillStyle = '#2a2a2a'; U.rr(g, -17, -6, 17, 7, 3); g.fill(); U.rr(g, 1, -6, 17, 7, 3); g.fill();
    g.fillStyle = cl; g.beginPath(); g.moveTo(-21, -74); g.lineTo(-19, -128 + bob); g.quadraticCurveTo(0, -138 + bob, 19, -128 + bob); g.lineTo(21, -74); g.closePath(); g.fill();
    g.strokeStyle = cl; g.lineWidth = 10; g.lineCap = 'round';
    const wave = o.wave ? Math.sin((o.t || 0) * 8) * 0.5 : 0;
    g.beginPath(); g.moveTo(-18, -124 + bob); g.lineTo(-26, -96); g.lineTo(-24, -76); g.stroke();
    g.beginPath(); g.moveTo(18, -124 + bob); if (o.wave) { g.lineTo(32, -140 + wave * 10); g.lineTo(36, -162 + wave * 14); } else { g.lineTo(26, -96); g.lineTo(24, -76); } g.stroke();
    g.fillStyle = sk; g.beginPath(); g.arc(-24, -74, 5, 0, TAU); g.fill(); if (o.wave) { g.beginPath(); g.arc(36, -164 + wave * 14, 5, 0, TAU); g.fill(); } else { g.beginPath(); g.arc(24, -74, 5, 0, TAU); g.fill(); }
    g.fillStyle = sk; g.fillRect(-5, -138 + bob, 10, 8);
    g.restore();
    Gr.face(g, x, gy + (-152 + bob) * s, 19 * s, who, o.expr || 'normal', { blink: o.blink, blush: o.blush, t: o.t });
  };
  /** 坐著且有臉的人（椅子＋身體＋臉） */
  Gr.sitterFace = (g, x, gy, who, s = 1, face = 1, lit = 1, o = {}) => {
    Gr.sitter(g, x, gy, CLOTH[who] || [120, 120, 120], s, face, lit, o);
    Gr.face(g, x + (-17 * face) * s, gy - 102 * s, 15 * s, who, o.expr || 'normal', { blink: o.blink, blush: o.blush, t: o.t, zz: o.zz });
  };
  /** 頭像圖片（給 DOM 用），有快取 */
  const portraitCache = {};
  Gr.portrait = (who, expr = 'normal', blush = null) => {
    const key = `${who}|${expr}|${blush == null ? '-' : Math.round(blush * 4)}`;
    if (portraitCache[key]) return portraitCache[key];
    const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
    const col = CLOTH[who] || [120, 120, 120];
    const bg = g.createRadialGradient(64, 50, 10, 64, 64, 70); bg.addColorStop(0, U.rgb(U.mix(col, [255, 255, 255], 0.45))); bg.addColorStop(1, U.rgb(col));
    g.fillStyle = bg; g.fillRect(0, 0, 128, 128);
    g.fillStyle = U.rgb(U.mix(col, [0, 0, 0], 0.25)); g.beginPath(); g.moveTo(14, 128); g.quadraticCurveTo(20, 92, 64, 90); g.quadraticCurveTo(108, 92, 114, 128); g.closePath(); g.fill();
    g.fillStyle = SKIN_D; g.fillRect(56, 82, 16, 12);
    Gr.face(g, 64, 58, 31, who, expr, { blush: blush == null ? undefined : blush });
    return (portraitCache[key] = c.toDataURL());
  };

  Camp.Gear = Gr;
})();
