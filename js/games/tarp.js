/* 搭天幕：方位 → 營柱高度 → 立主柱 → V 字營繩 → 自在結 → 對角拉四角 → 下雨測試 */
(function () {
  const { U, D, Sfx, W, H } = Camp;
  const TAU = U.TAU;
  const DIRS = { N: { n: '北', v: [0, 1] }, S: { n: '南', v: [0, -1] }, E: { n: '東', v: [-1, 0] }, W: { n: '西', v: [1, 0] } }; // v = 風吹過去的方向

  Camp.register({
    id: 'tarp', title: '搭天幕', icon: '⛱️', group: 0, ambient: 'day',
    how: [
      '<b>方位</b>：看風向袋判斷風從哪裡來，把天幕的那一側壓低',
      '<b>高度</b>：主營柱要夠高能站著走進去，兩側要有高低差讓雨水流掉',
      '<b>立柱</b>：按住並左右移動，把被風吹歪的營柱扶直，等朋友打好營繩',
      '<b>V 字營繩</b>、<b>自在結</b>、<b>對角拉四角</b>，最後來一場雨測試',
    ],
    tip: '天幕的迎風面要壓低，風才會從上面滑過去；如果開口迎風，天幕會像風箏一樣被吹起來，營柱和營釘都可能被拔走。',
    start(api) {
      let phase = 'orient';
      const pts = { orient: 0, poles: 0, raise: 0, vline: 0, knot: 0, corners: 0, rain: 0 };
      const lines = [];
      const windFrom = U.pick(['N', 'E', 'S', 'W']);
      let lowSide = null;
      const rng = U.seeded(31);
      const grass = []; for (let i = 0; i < 180; i++) grass.push({ x: rng() * W, y: rng() * H, s: 3 + rng() * 6 });
      const clouds = [0, 1, 2].map(i => ({ x: rng() * W, y: 50 + rng() * 80, s: 0.6 + rng() * 0.5 }));
      let rainOn = false;

      /* ================= 1. 方位 ================= */
      const TR = { x: 330, y: 190, w: 300, h: 220 };
      let sideBtns = [];
      function startOrient() {
        sideBtns = [
          api.label('風從哪邊吹來？天幕要把哪一側<b style="color:#ffe27a">壓低</b>？', W / 2, 78, 1.15),
          api.btn('壓低北側', 480, 160, { cls: 'sm', onClick: () => chooseSide('N') }),
          api.btn('壓低南側', 480, 440, { cls: 'sm', onClick: () => chooseSide('S') }),
          api.btn('壓低西側', 270, 300, { cls: 'sm', onClick: () => chooseSide('W') }),
          api.btn('壓低東側', 690, 300, { cls: 'sm', onClick: () => chooseSide('E') }),
        ];
      }
      function chooseSide(k) {
        if (phase !== 'orient') return;
        phase = 'orientDone'; lowSide = k; sideBtns.forEach(b => b.remove());
        const wn = DIRS[windFrom].n, kn = DIRS[k].n;
        let msg;
        if (k === windFrom) {
          pts.orient = 1; Sfx.good(); lines.push(`方位：壓低迎風的${kn}側 ✓`);
          msg = `✅ <b>對！風從${wn}邊來</b>，壓低${kn}側，<br>風會從天幕上方滑過去。` + (k === 'W' ? '<br>剛好也擋住了下午的西曬 ☀️' : '');
        } else if (k === 'W') {
          pts.orient = 0.4; Sfx.bad(); lines.push(`方位：壓低西側擋太陽，但風從${wn}邊來`);
          msg = `🤔 擋住了下午的西曬，<br>但<b>風從${wn}邊吹來</b>，會從開口灌進天幕底下。<br>天氣不穩的時候，<b>迎風面優先</b>。`;
        } else {
          Sfx.bad(); lines.push(`方位：壓低${kn}側 ✗（風從${wn}邊來）`);
          msg = `❌ <b>風從${wn}邊吹來</b>，壓低的卻是${kn}側——<br>開口正對著風，天幕會被吹成風箏！`;
        }
        api.msg(msg, '決定營柱高度', startPoles);
      }
      function drawOrient(g, t) {
        g.fillStyle = '#86a85a'; g.fillRect(0, 0, W, H);
        for (const gr of grass) { g.strokeStyle = '#6f9448'; g.lineWidth = 2; g.beginPath(); g.moveTo(gr.x, gr.y); g.lineTo(gr.x - 2, gr.y - gr.s); g.stroke(); }
        // 帳篷（俯視）
        g.fillStyle = 'rgba(0,0,0,.2)'; g.beginPath(); g.arc(150, 178, 64, 0, TAU); g.fill();
        g.fillStyle = '#e8742a'; g.beginPath(); g.arc(145, 170, 62, 0, TAU); g.fill();
        g.strokeStyle = 'rgba(0,0,0,.25)'; g.lineWidth = 3; g.beginPath(); g.moveTo(101, 126); g.lineTo(189, 214); g.moveTo(189, 126); g.lineTo(101, 214); g.stroke();
        U.text(g, '帳篷', 145, 250, { size: 14, color: '#fff', stroke: 'rgba(0,0,0,.35)', sw: 3 });
        // 野餐桌
        g.fillStyle = 'rgba(0,0,0,.2)'; g.fillRect(426, 266, 116, 76);
        g.fillStyle = '#9a6a3a'; g.fillRect(420, 260, 120, 80); g.fillStyle = '#7a5230'; g.fillRect(420, 236, 120, 14); g.fillRect(420, 350, 120, 14);
        U.text(g, '野餐桌', 480, 300, { size: 14, color: '#fff' });
        // 天幕範圍
        g.save(); g.setLineDash([10, 7]); g.lineDashOffset = -t * 20; g.strokeStyle = '#ffdf6a'; g.lineWidth = 3; g.strokeRect(TR.x, TR.y, TR.w, TR.h); g.restore();
        U.text(g, '天幕範圍', TR.x + 44, TR.y + 14, { size: 13, color: '#fff6c8' });
        if (lowSide) {
          g.fillStyle = 'rgba(40,60,90,.55)';
          if (lowSide === 'N') g.fillRect(TR.x, TR.y, TR.w, 26); if (lowSide === 'S') g.fillRect(TR.x, TR.y + TR.h - 26, TR.w, 26);
          if (lowSide === 'W') g.fillRect(TR.x, TR.y, 26, TR.h); if (lowSide === 'E') g.fillRect(TR.x + TR.w - 26, TR.y, 26, TR.h);
        }
        // 西曬
        const sg = g.createRadialGradient(0, 520, 10, 0, 520, 160); sg.addColorStop(0, 'rgba(255,230,140,.55)'); sg.addColorStop(1, 'rgba(255,230,140,0)');
        g.fillStyle = sg; g.fillRect(0, 360, 200, 240);
        g.fillStyle = '#ffd24a'; g.beginPath(); g.arc(40, 520, 22, 0, TAU); g.fill();
        U.text(g, '☀️ 下午西曬', 110, 565, { size: 15, color: '#fff', stroke: 'rgba(0,0,0,.4)', sw: 4 });
        // 風
        const v = DIRS[windFrom].v;
        g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = 2.5; g.lineCap = 'round';
        for (let i = 0; i < 12; i++) {
          const k = ((t * 0.5 + i * 0.37) % 1);
          const perp = (i * 79) % (v[0] ? H : W);
          let x, y;
          if (v[0]) { x = v[0] > 0 ? -60 + k * (W + 120) : W + 60 - k * (W + 120); y = perp; } else { y = v[1] > 0 ? -60 + k * (H + 120) : H + 60 - k * (H + 120); x = perp; }
          g.beginPath(); g.moveTo(x, y); g.lineTo(x - v[0] * 46, y - v[1] * 46); g.stroke();
        }
        // 風向袋
        const ws = { x: 780, y: 470 };
        g.strokeStyle = '#555'; g.lineWidth = 4; g.beginPath(); g.moveTo(ws.x, ws.y + 40); g.lineTo(ws.x, ws.y); g.stroke();
        const ang = Math.atan2(v[1], v[0]) + Math.sin(t * 6) * 0.08;
        g.save(); g.translate(ws.x, ws.y); g.rotate(ang);
        for (let i = 0; i < 4; i++) { g.fillStyle = i % 2 ? '#fff' : '#e8442a'; g.beginPath(); g.moveTo(i * 18, -12 + i * 2.2); g.lineTo(i * 18 + 18, -12 + (i + 1) * 2.2); g.lineTo(i * 18 + 18, 12 - (i + 1) * 2.2); g.lineTo(i * 18, 12 - i * 2.2); g.closePath(); g.fill(); }
        g.restore();
        U.text(g, '風向袋', ws.x, ws.y + 58, { size: 14, color: '#fff', stroke: 'rgba(0,0,0,.4)', sw: 3 });
        // 指北針
        const cx = 885, cy = 115;
        g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.arc(cx, cy, 44, 0, TAU); g.fill();
        g.fillStyle = '#e8442a'; g.beginPath(); g.moveTo(cx, cy - 34); g.lineTo(cx - 8, cy); g.lineTo(cx + 8, cy); g.closePath(); g.fill();
        g.fillStyle = '#eee'; g.beginPath(); g.moveTo(cx, cy + 34); g.lineTo(cx - 8, cy); g.lineTo(cx + 8, cy); g.closePath(); g.fill();
        for (const [l, dx, dy] of [['北', 0, -1], ['南', 0, 1], ['東', 1, 0], ['西', -1, 0]]) U.text(g, l, cx + dx * 34 + (dx ? dx * 0 : 0), cy + dy * 34, { size: 13, color: l === '北' ? '#ffdf6a' : '#fff', stroke: 'rgba(0,0,0,.5)', sw: 3 });
      }

      /* ================= 2. 營柱高度 ================= */
      const H1_OPTS = [160, 200, 240, 280];
      const H2_OPTS = [{ v: 0, n: '直接釘在地上' }, { v: 80, n: '短營柱 80cm' }, { v: 120, n: '中營柱 120cm' }, { v: -1, n: '跟主營柱一樣高' }];
      let h1i = 1, h2i = 3, panel = null;
      const GY = 470, SPAN = 300, PX = 1.15, XL = 300, XR = 645;
      const H1 = () => H1_OPTS[h1i], H2 = () => H2_OPTS[h2i].v < 0 ? H1() : H2_OPTS[h2i].v;
      const slope = () => Math.atan((H1() - H2()) / SPAN) * 180 / Math.PI;
      function startPoles() {
        phase = 'poles';
        panel = api.el('div', 'panel', '');
        api.place(panel, 830, 300); panel.style.transform = 'translate(-50%,-50%)'; panel.style.width = '13.5em';
        renderPanel();
        panel.addEventListener('click', e => {
          const b = e.target.closest('button'); if (!b) return; Sfx.tick();
          const a = b.dataset.a;
          if (a === 'h1-') h1i = Math.max(0, h1i - 1); if (a === 'h1+') h1i = Math.min(3, h1i + 1);
          if (a === 'h2-') h2i = Math.max(0, h2i - 1); if (a === 'h2+') h2i = Math.min(3, h2i + 1);
          if (a === 'ok') return confirmPoles();
          renderPanel();
        });
      }
      function renderPanel() {
        const sl = slope(), head = H1() >= 200;
        const slOk = sl >= 15 && sl <= 35, slMeh = sl >= 8;
        panel.innerHTML = `
          <div><b>開口側主營柱</b></div>
          <div class="dice-ctrl" style="margin:.2em 0"><button class="step" data-a="h1-">−</button><span class="cnt" style="font-size:1.2em">${H1()}cm</span><button class="step" data-a="h1+">+</button></div>
          <div><b>壓低側</b></div>
          <div class="dice-ctrl" style="margin:.2em 0"><button class="step" data-a="h2-">−</button><span style="min-width:7.5em;display:inline-block;text-align:center">${H2_OPTS[h2i].n}</span><button class="step" data-a="h2+">+</button></div>
          <div style="margin-top:.4em">${head ? '✅' : '⚠️'} 頭頂空間 ${head ? '夠，站著走進去' : '太矮，要彎腰'}</div>
          <div>${slOk ? '✅' : slMeh ? '🤏' : '⚠️'} 斜度 ${sl.toFixed(0)}°　${slOk ? '雨水流得掉' : sl > 35 ? '太陡，底下空間變小' : slMeh ? '有點平' : '太平了，會積水'}</div>
          <div class="row" style="margin-top:.5em"><button class="btn primary" data-a="ok">確定高度</button></div>`;
      }
      function confirmPoles() {
        phase = 'polesDone'; panel.remove();
        const sl = slope(), head = H1() >= 200;
        const slOk = sl >= 15 && sl <= 35, slMeh = sl >= 8;
        pts.poles = (head ? 0.4 : 0) + (slOk ? 0.6 : slMeh ? 0.3 : 0);
        lines.push(`高度：主營柱 ${H1()}cm，斜度 ${sl.toFixed(0)}°${slOk && head ? ' ✓' : ''}`);
        if (slOk && head) Sfx.good(); else Sfx.bad();
        api.msg(slOk && head ? '👍 高低差剛好，雨水會順著斜面流掉，<br>人也能站著走進去。' : (sl < 8 ? '天幕幾乎是平的……<br>等一下下雨可能會<b>積水</b>喔。' : !head ? '主營柱太矮，進出都要彎腰。' : '可以，但還不是最理想。'), '立主營柱', startRaise);
      }
      function drawSide(g, t, o = {}) {
        D.sky(g, rainOn ? '#6d7f92' : '#86c6ee', rainOn ? '#b8c4cc' : '#eaf3f4', GY);
        if (!rainOn) { g.fillStyle = 'rgba(255,255,255,.85)'; for (const c of clouds) { const x = (c.x + t * 6) % (W + 200) - 100; g.beginPath(); g.ellipse(x, c.y, 60 * c.s, 18 * c.s, 0, 0, TAU); g.fill(); } }
        D.mountains(g, 330, 90, rainOn ? '#7d8c99' : '#93b2c6', 1.2);
        g.fillStyle = rainOn ? '#6a8a4a' : '#7fae5a'; g.fillRect(0, GY, W, H - GY);
        const h1 = H1() * PX, h2 = H2() * PX;
        const lx = XL, ly = GY - h2, rx = XR, ry = GY - h1;
        // 營繩
        g.strokeStyle = '#fff4c0'; g.lineWidth = 1.5;
        g.beginPath(); g.moveTo(rx, ry); g.lineTo(rx + 150, GY); if (h2 > 0) { g.moveTo(lx, ly); g.lineTo(lx - 110, GY); } g.stroke();
        // 天幕
        const sag = o.sag || 0;
        const ox = (rx - lx) * 0.12, oy = (ry - ly) * 0.12;
        const ax = lx - ox, ay = ly - oy + (h2 === 0 ? 0 : 0), bx = rx + ox, by = ry + oy;
        g.fillStyle = '#d9a03a'; g.strokeStyle = '#a8742a'; g.lineWidth = 3;
        g.beginPath(); g.moveTo(h2 === 0 ? lx : ax, h2 === 0 ? GY : ay); g.quadraticCurveTo((lx + rx) / 2, (ly + ry) / 2 + 10 + sag * 70, bx, by);
        g.lineTo(bx, by + 8); g.quadraticCurveTo((lx + rx) / 2, (ly + ry) / 2 + 18 + sag * 70, h2 === 0 ? lx : ax, (h2 === 0 ? GY : ay) + 8); g.closePath(); g.fill(); g.stroke();
        if (sag > 0.05) { g.fillStyle = 'rgba(80,150,220,.75)'; g.beginPath(); g.ellipse((lx + rx) / 2, (ly + ry) / 2 + 12 + sag * 62, 30 + sag * 70, 6 + sag * 14, Math.atan2(ry - ly, rx - lx), 0, TAU); g.fill(); }
        // 營柱 & 營釘
        const Gr = Camp.Gear;
        Gr.tarpPole(g, rx, GY, h1);
        if (h2 > 0) Gr.tarpPole(g, lx, GY, h2);
        g.save(); g.beginPath(); g.rect(0, 0, W, GY + 2); g.clip();
        Gr.stake(g, rx + 154, GY - 16, -0.45, 0.9, 50, { cord: false });
        if (h2 > 0) Gr.stake(g, lx - 114, GY - 16, 0.45, 0.9, 50, { cord: false }); else Gr.stake(g, lx - 6, GY - 16, 0.3, 0.95, 50, { cord: false });
        g.restore();
        // 人 & 桌
        if (o.people !== false) {
          g.fillStyle = '#7a5230'; g.fillRect(430, GY - 52, 120, 8); g.fillRect(440, GY - 44, 6, 44); g.fillRect(534, GY - 44, 6, 44);
          const pH = 170 * PX, px = 590;
          g.fillStyle = o.wet ? '#4a6a8a' : '#4f8fc0'; U.rr(g, px - 14, GY - pH + 26, 28, pH * 0.5, 10); g.fill();
          g.fillStyle = '#3a3a48'; g.fillRect(px - 12, GY - pH * 0.5 + 20, 10, pH * 0.5 - 20); g.fillRect(px + 2, GY - pH * 0.5 + 20, 10, pH * 0.5 - 20);
          g.fillStyle = '#f0c8a0'; g.beginPath(); g.arc(px, GY - pH + 12, 13, 0, TAU); g.fill();
          if (o.showScale) U.text(g, '170cm', px + 34, GY - pH + 12, { size: 12, color: '#fff', stroke: 'rgba(0,0,0,.4)', sw: 3 });
          D.person(g, 470, GY, o.wet ? [90, 110, 140] : [224, 112, 58], 0.9, 1, 1);
        }
        if (o.showScale) {
          U.text(g, `${H1()}cm`, rx + 30, ry + 20, { size: 14, color: '#fff', stroke: 'rgba(0,0,0,.45)', sw: 3, align: 'left' });
          U.text(g, `斜度 ${slope().toFixed(0)}°`, (lx + rx) / 2 - 40, (ly + ry) / 2 - 30, { size: 18, color: '#ffe27a', stroke: 'rgba(0,0,0,.45)', sw: 4 });
        }
      }

      /* ================= 3. 立主柱 ================= */
      const BASE = { x: 480, y: 500 }, PLEN = 280;
      let th = 0, om = 0, drift = 0, driftT = 0, gust = 0, gustT = 2.5, prog = 0, fails = 0, poleN = 0, raiseLbl = null;
      function startRaise() {
        phase = 'raise'; th = U.rand(-0.05, 0.05); om = 0; prog = 0; poleN = 0; fails = 0;
        raiseLbl = api.label('按住畫面左右移動，把營柱扶直！', W / 2, 78, 1.15);
      }
      function updateRaise(dt, t) {
        driftT -= dt; if (driftT <= 0) { driftT = U.rand(0.8, 1.6); drift = U.rand(-1, 1) * (1.6 + poleN * 0.9); }
        gustT -= dt; if (gustT <= 0) { gustT = U.rand(2.5, 4.5); gust = U.pick([-1, 1]) * (2.4 + poleN); Sfx.whoosh(); }
        gust *= Math.pow(0.15, dt);
        let acc = 2.4 * Math.sin(th) + drift + gust;
        if (E.P.down) {
          const tgt = Math.asin(U.clamp((E.P.x - BASE.x) / PLEN, -0.95, 0.95));
          acc -= 10 * (th - tgt) + 4 * om;
        }
        om += acc * dt; th += om * dt;
        const a = Math.abs(th);
        if (a > 0.62) {
          fails++; Sfx.thunk(); Sfx.bad(); E.shake(10); Camp.buzz(60);
          E.float('營柱倒了！再扶一次', W / 2, 200, '#ffb3a3', 26);
          th = U.rand(-0.05, 0.05); om = 0; prog = Math.max(0, prog - 0.35);
          if (fails >= 4) { E.float('阿凱放下槌子過來幫你扶……', W / 2, 240, '#fff', 20); prog = 1; }
        }
        if (a < 0.17) prog += dt / 3.6; else if (a < 0.3) prog += dt / 8;
        if (prog >= 1) {
          poleN++; prog = 0; Sfx.good(); E.float(`✓ 第 ${poleN} 支營柱站穩了`, W / 2, 200, '#bfffbf', 26);
          th = 0; om = 0;
          if (poleN >= 2) {
            phase = 'raiseDone'; raiseLbl.remove();
            pts.raise = U.clamp(1 - 0.22 * fails, 0, 1);
            lines.push(fails ? `立柱：倒了 ${fails} 次` : '立柱：一次都沒倒 ✓');
            api.after(0.8, () => api.msg('兩支主營柱都站好了！<br>接下來拉主營繩——要拉成 <b>V 字形</b>。', '拉 V 字營繩', startV));
          }
        }
        api.hud(`營柱 ${Math.min(2, poleN + 1)}/2 ${U.meter('營繩', prog, '#7fd36b', null, 6)} <span>倒 ${fails} 次</span>`);
      }
      function drawRaise(g, t) {
        D.sky(g, '#86c6ee', '#eaf3f4', BASE.y);
        D.mountains(g, 340, 90, '#93b2c6', 1.2);
        g.fillStyle = '#7fae5a'; g.fillRect(0, BASE.y, W, H - BASE.y);
        const tx = BASE.x + Math.sin(th) * PLEN, ty = BASE.y - Math.cos(th) * PLEN;
        // 天幕布垂下
        g.fillStyle = '#d9a03a'; g.beginPath(); g.moveTo(tx, ty); g.quadraticCurveTo(tx - 160, ty + 80, 120, BASE.y); g.lineTo(80, BASE.y); g.quadraticCurveTo(tx - 200, ty + 120, tx, ty + 6); g.closePath(); g.fill();
        // 營繩（打釘中）
        g.strokeStyle = '#fff4c0'; g.lineWidth = 2; g.beginPath(); g.moveTo(tx, ty); g.lineTo(760, BASE.y - 12); g.stroke();
        g.save(); g.beginPath(); g.rect(0, 0, W, BASE.y + 2); g.clip(); Camp.Gear.stake(g, 764, BASE.y - 18, -0.5, 0.86, 60, { cord: false }); g.restore();
        // 營柱
        const lean = Math.abs(th);
        if (lean > 0.17) { g.strokeStyle = lean > 0.3 ? 'rgba(217,72,59,.55)' : 'rgba(232,162,42,.5)'; g.lineWidth = 18; g.lineCap = 'round'; g.beginPath(); g.moveTo(BASE.x, BASE.y); g.lineTo(tx, ty); g.stroke(); }
        Camp.Gear.tarpPole(g, BASE.x, BASE.y, PLEN, th);
        // 手
        if (E.P.down) { g.fillStyle = '#f0c8a0'; g.beginPath(); g.arc(BASE.x + Math.sin(th) * PLEN * 0.62, BASE.y - Math.cos(th) * PLEN * 0.62, 14, 0, TAU); g.fill(); }
        // 阿凱在打營釘
        const hk = Math.sin(t * 10) > 0 ? 0.5 : -0.2;
        D.person(g, 800, BASE.y, Camp.S.npcs[0].rgb, 0.9, -1, 1);
        g.save(); g.translate(780, BASE.y - 40); g.rotate(hk); g.strokeStyle = '#8a5a2b'; g.lineWidth = 5; g.beginPath(); g.moveTo(0, 0); g.lineTo(-30, 10); g.stroke(); g.fillStyle = '#333'; g.fillRect(-38, 2, 12, 18); g.restore();
        if (Math.sin(t * 10) > 0.95) Sfx.tone(150, 0.05, 'triangle', 0.08, 80);
        // 角度
        g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 2; g.beginPath(); g.arc(BASE.x, BASE.y, 90, -Math.PI / 2 - 0.62, -Math.PI / 2 + 0.62); g.stroke();
        g.strokeStyle = 'rgba(120,255,140,.6)'; g.lineWidth = 6; g.beginPath(); g.arc(BASE.x, BASE.y, 90, -Math.PI / 2 - 0.17, -Math.PI / 2 + 0.17); g.stroke();
        U.text(g, `${Math.round(th * 180 / Math.PI)}°`, BASE.x, BASE.y + 40, { size: 18, color: '#fff', stroke: 'rgba(0,0,0,.45)', sw: 4 });
        if (Math.abs(gust) > 0.8) U.text(g, gust > 0 ? '💨 ➡' : '⬅ 💨', gust > 0 ? 160 : 800, 180, { size: 30, color: '#fff', stroke: 'rgba(0,0,0,.3)' });
        const bw = 220; g.fillStyle = 'rgba(0,0,0,.4)'; U.rr(g, 690 - 4, 400 - 4, bw + 8, 22, 8); g.fill();
        g.fillStyle = '#7fd36b'; g.fillRect(690, 400, bw * prog, 14);
        U.text(g, '阿凱打營釘中…', 690 + bw / 2, 385, { size: 14, color: '#fff', stroke: 'rgba(0,0,0,.4)', sw: 3 });
      }

      /* ================= 4. V 字營繩 ================= */
      const VP = { x: 400, y: 300 };
      let stakesV = [], dragV = null, vBtn = null, vShow = false;
      function startV() {
        phase = 'vline'; vShow = false;
        stakesV = [{ x: 820, y: 530, hx: 820, hy: 530, placed: false }, { x: 890, y: 530, hx: 890, hy: 530, placed: false }];
        api.label('把兩根營釘拖到適當位置，拉出 <b style="color:#ffe27a">V 字</b> 營繩', W / 2, 78, 1.1);
        vBtn = api.btn('確定 ✓', 860, 450, { cls: 'green', onClick: confirmV }); vBtn.disabled = true;
      }
      const angOf = s => Math.atan2(s.y - VP.y, s.x - VP.x) * 180 / Math.PI;
      const lenOf = s => U.dist(s.x, s.y, VP.x, VP.y);
      function confirmV() {
        if (phase !== 'vline') return;
        phase = 'vDone'; vBtn.remove(); api.ui.querySelectorAll('.label').forEach(l => l.remove());
        const [a, b] = stakesV.map(angOf), V = Math.abs(a - b), sym = Math.abs(a + b);
        const L = H1(), lens = stakesV.map(lenOf);
        const vS = Math.abs(V - 90) <= 15 ? 1 : Math.abs(V - 90) <= 30 ? 0.5 : 0;
        const sS = sym <= 10 ? 1 : sym <= 20 ? 0.5 : 0;
        const lS = lens.every(l => l >= L * 0.9 && l <= L * 1.7) ? 1 : lens.every(l => l >= L * 0.6) ? 0.5 : 0;
        pts.vline = 0.4 * vS + 0.35 * sS + 0.25 * lS;
        vShow = true;
        lines.push(`V 字營繩：夾角 ${V.toFixed(0)}°，偏移 ${sym.toFixed(0)}°`);
        const tips = [];
        tips.push(vS === 1 ? '✅ 夾角接近 90°' : `夾角 ${V.toFixed(0)}°（理想約 90°）`);
        tips.push(sS === 1 ? '✅ 左右對稱，延長線對準天幕中線' : '兩條繩不對稱，營柱會被拉歪');
        tips.push(lS === 1 ? '✅ 營繩長度約營柱的 1～1.5 倍' : '營繩太短，角度太陡、拉力不夠');
        if (pts.vline >= 0.8) Sfx.good(); else Sfx.bad();
        api.after(0.3, () => api.msg(tips.join('<br>'), '打自在結', startKnot, { y: 470 }));
      }
      function drawV(g, t) {
        g.fillStyle = '#86a85a'; g.fillRect(0, 0, W, H);
        for (const gr of grass) { g.strokeStyle = '#6f9448'; g.lineWidth = 2; g.beginPath(); g.moveTo(gr.x, gr.y); g.lineTo(gr.x - 2, gr.y - gr.s); g.stroke(); }
        g.fillStyle = 'rgba(217,160,58,.9)'; g.fillRect(0, VP.y - 130, VP.x, 260);
        g.strokeStyle = '#a8742a'; g.lineWidth = 3; g.strokeRect(-4, VP.y - 130, VP.x + 4, 260);
        U.text(g, '天幕', 180, VP.y, { size: 22, color: 'rgba(255,255,255,.75)' });
        g.setLineDash([8, 8]); g.strokeStyle = 'rgba(255,255,255,.45)'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, VP.y); g.lineTo(W, VP.y); g.stroke(); g.setLineDash([]);
        U.text(g, '天幕中線 →', 760, VP.y - 14, { size: 13, color: 'rgba(255,255,255,.7)' });
        if (vShow) {
          g.strokeStyle = 'rgba(120,255,140,.8)'; g.setLineDash([6, 6]); g.lineWidth = 2;
          const L = H1() * 1.25;
          for (const s of [-1, 1]) { g.beginPath(); g.moveTo(VP.x, VP.y); g.lineTo(VP.x + Math.cos(s * Math.PI / 4) * L, VP.y + Math.sin(s * Math.PI / 4) * L); g.stroke(); }
          g.setLineDash([]);
        }
        for (const s of stakesV) if (s.placed || dragV && dragV.s === s) {
          g.strokeStyle = '#fff4c0'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(VP.x, VP.y); g.lineTo(s.x, s.y); g.stroke();
          U.text(g, `${Math.round(angOf(s))}°`, (VP.x + s.x) / 2, (VP.y + s.y) / 2 - 12, { size: 13, color: '#fff', stroke: 'rgba(0,0,0,.4)', sw: 3 });
        }
        if (stakesV.every(s => s.placed)) {
          const [a, b] = stakesV.map(angOf);
          U.text(g, `夾角 ${Math.abs(a - b).toFixed(0)}°`, VP.x + 80, VP.y + (a + b > 0 ? -40 : 40), { size: 16, color: '#ffe27a', stroke: 'rgba(0,0,0,.45)', sw: 4 });
        }
        g.fillStyle = '#555'; g.beginPath(); g.arc(VP.x, VP.y, 10, 0, TAU); g.fill(); g.fillStyle = '#ddd'; g.beginPath(); g.arc(VP.x, VP.y, 4, 0, TAU); g.fill();
        U.text(g, '主營柱', VP.x, VP.y + 26, { size: 13, color: '#fff', stroke: 'rgba(0,0,0,.4)', sw: 3 });
        for (const s of stakesV) {
          g.fillStyle = 'rgba(0,0,0,.2)'; g.beginPath(); g.ellipse(s.x + 4, s.y + 3, 10, 4, 0, 0, TAU); g.fill();
          Camp.Gear.stake(g, s.x, s.y - 24, 0, 1, 50, { cord: false });
          if (!s.placed) U.text(g, '營釘', s.x, s.y + 22, { size: 12, color: '#fff', stroke: 'rgba(0,0,0,.4)', sw: 3 });
        }
        U.text(g, `營柱高 ${H1()}cm`, 120, 560, { size: 14, color: '#fff', stroke: 'rgba(0,0,0,.4)', sw: 3 });
      }

      /* ================= 5. 自在結 ================= */
      const KSTEPS = ['繩尾繞過營釘，拉回主繩旁邊', '在主繩上往<b>營釘方向</b>繞兩圈（內側）', '再往<b>外側</b>（遠離營釘）繞一圈', '把繩結拉緊，滑動調整張力'];
      let kStep = 0, kMist = 0, kCards = null;
      function startKnot() {
        phase = 'knot'; kStep = 0;
        api.label('<b style="color:#ffe27a">自在結</b>：營繩打這個結，張力可以隨時滑動調整。照順序點步驟！', W / 2, 78, 1.0);
        kCards = api.el('div', 'cards abs', '');
        api.place(kCards, W / 2, 520); kCards.style.width = '46em';
        U.shuffle([0, 1, 2, 3]).forEach(i => {
          const c = document.createElement('button'); c.className = 'kcard'; c.innerHTML = KSTEPS[i]; c.dataset.i = i;
          c.onclick = () => {
            if (c.classList.contains('done') || phase !== 'knot') return;
            if (+c.dataset.i === kStep) {
              c.classList.add('done'); kStep++; Sfx.snap(); Sfx.good();
              if (kStep >= 4) {
                phase = 'knotDone'; pts.knot = U.clamp(1 - 0.2 * kMist, 0.2, 1);
                lines.push(kMist ? `自在結：試錯 ${kMist} 次才打好` : '自在結：一次打對 ✓');
                E.float('繩結咬住了！拉不鬆、但可以滑動', 560, 200, '#bfffbf', 24);
                api.after(1.6, () => { kCards.remove(); api.ui.querySelectorAll('.label').forEach(l => l.remove()); api.msg('最後把天幕的四個角拉緊。<br>想想看：拉的順序有沒有關係？', '拉四角', startCorners); });
              }
            } else { kMist++; Sfx.bad(); c.classList.remove('shake'); void c.offsetWidth; c.classList.add('shake'); }
          };
          kCards.appendChild(c);
        });
      }
      function drawKnot(g, t) {
        g.fillStyle = '#86a85a'; g.fillRect(0, 0, W, H);
        g.fillStyle = 'rgba(0,0,0,.08)'; g.fillRect(0, 380, W, 220);
        const S = { x: 260, y: 360 }, C = { x: 880, y: 110 };
        const pt = k => ({ x: S.x + (C.x - S.x) * k, y: S.y + (C.y - S.y) * k });
        const ang = Math.atan2(C.y - S.y, C.x - S.x);
        // 營釘
        Camp.Gear.stake(g, S.x + 8, S.y - 18, -0.22, 1, 80, {});
        const tight = kStep >= 4;
        const sagY = tight ? 0 : 26;
        // 主繩
        g.strokeStyle = '#f2e3b0'; g.lineWidth = 5;
        g.beginPath(); g.moveTo(C.x, C.y); g.quadraticCurveTo((S.x + C.x) / 2, (S.y + C.y) / 2 + sagY, S.x + 4, S.y - 6); g.stroke();
        if (kStep >= 1) {
          g.strokeStyle = '#e6c27a'; g.lineWidth = 5;
          g.beginPath(); g.arc(S.x + 2, S.y - 4, 12, Math.PI * 0.4, Math.PI * 1.7); g.stroke();
          const tail = pt(kStep >= 3 ? 0.36 : kStep >= 2 ? 0.3 : 0.26);
          g.beginPath(); g.moveTo(S.x - 6, S.y - 14); g.quadraticCurveTo(S.x + 40, S.y - 50, tail.x + 6, tail.y + 18); g.stroke();
        }
        const coil = (k, col) => {
          const p = pt(k); g.save(); g.translate(p.x, p.y + (tight ? 0 : sagY * 0.5)); g.rotate(ang);
          g.strokeStyle = col; g.lineWidth = 5; g.beginPath(); g.ellipse(0, 0, tight ? 4 : 7, 14, 0, 0, TAU); g.stroke(); g.restore();
        };
        if (kStep >= 2) { coil(tight ? 0.19 : 0.2, '#e6c27a'); coil(tight ? 0.215 : 0.24, '#e6c27a'); }
        if (kStep >= 3) coil(tight ? 0.27 : 0.33, '#d8a850');
        if (tight) { const p = pt(0.23); g.strokeStyle = `rgba(120,255,140,${0.5 + 0.3 * Math.sin(t * 6)})`; g.lineWidth = 3; g.beginPath(); g.arc(p.x, p.y, 40, 0, TAU); g.stroke(); }
        U.text(g, '營釘', S.x - 40, S.y + 30, { size: 14, color: '#fff', stroke: 'rgba(0,0,0,.4)', sw: 3 });
        U.text(g, '往天幕 ↗', C.x - 40, C.y + 30, { size: 14, color: '#fff', stroke: 'rgba(0,0,0,.4)', sw: 3 });
        U.text(g, `步驟 ${Math.min(kStep + 1, 4)} / 4`, 140, 130, { size: 20, color: '#fff', stroke: 'rgba(0,0,0,.4)' });
      }

      /* ================= 6. 拉四角 ================= */
      const TQ = { x: 480, y: 300, w: 440, h: 250 };
      const CORN = [{ k: 'A', x: -1, y: -1 }, { k: 'B', x: 1, y: -1 }, { k: 'C', x: 1, y: 1 }, { k: 'D', x: -1, y: 1 }];
      let tight = [], cMist = 0, skew = 0;
      const diag = i => (i + 2) % 4;
      function startCorners() {
        phase = 'corners'; tight = [];
        api.label('依序點四個角把營繩拉緊', W / 2, 78, 1.1);
      }
      function tapCorner(x, y) {
        for (let i = 0; i < 4; i++) {
          const c = CORN[i], cx = TQ.x + c.x * TQ.w / 2, cy = TQ.y + c.y * TQ.h / 2;
          if (U.dist(x, y, cx, cy) > 50 || tight.includes(i)) continue;
          const n = tight.length;
          if ((n === 1 || n === 3) && i !== diag(tight[n - 1])) {
            cMist++; skew += 1; Sfx.bad(); E.float(`先拉了相鄰的角，天幕被拉歪、起皺了`, W / 2, 140, '#ffb3a3', 21);
          } else { Sfx.snap(); E.float('拉緊！', cx, cy - 40, '#bfffbf', 20); }
          tight.push(i); Camp.buzz(15);
          E.burst(cx, cy, { n: 8, color: '#fff4c0', speed: 120, size: 3 });
          if (tight.length >= 4) {
            phase = 'cornersDone'; api.ui.querySelectorAll('.label').forEach(l => l.remove());
            pts.corners = U.clamp(1 - 0.4 * cMist, 0, 1);
            lines.push(cMist ? `拉四角：順序錯 ${cMist} 次，布面有皺摺` : '拉四角：對角線順序 ✓');
            api.after(0.8, () => api.msg(cMist ? '天幕斜斜皺皺的……<br>要<b>對角線</b>一組一組拉（A→C、B→D），布面才會平均受力。' : '✨ 對角線依序拉緊，布面平整漂亮！', '咦？好像要下雨了…', startRain));
          }
          return;
        }
      }
      function drawCorners(g, t) {
        g.fillStyle = '#86a85a'; g.fillRect(0, 0, W, H);
        for (const gr of grass) { g.strokeStyle = '#6f9448'; g.lineWidth = 2; g.beginPath(); g.moveTo(gr.x, gr.y); g.lineTo(gr.x - 2, gr.y - gr.s); g.stroke(); }
        const P = i => ({ x: TQ.x + CORN[i].x * TQ.w / 2 * (tight.includes(i) ? 1.04 : 0.94), y: TQ.y + CORN[i].y * TQ.h / 2 * (tight.includes(i) ? 1.04 : 0.94) });
        for (let i = 0; i < 4; i++) { const p = P(i); g.strokeStyle = tight.includes(i) ? '#fff4c0' : 'rgba(255,244,192,.5)'; g.lineWidth = 2; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x + CORN[i].x * 90, p.y + CORN[i].y * 70); g.stroke(); Camp.Gear.stake(g, p.x + CORN[i].x * 90, p.y + CORN[i].y * 70 - 14, 0, 1, 30, { cord: false }); }
        g.fillStyle = '#d9a03a'; g.beginPath();
        for (let i = 0; i < 4; i++) {
          const p = P(i), q = P((i + 1) % 4), loose = !(tight.includes(i) && tight.includes((i + 1) % 4));
          if (i === 0) g.moveTo(p.x, p.y);
          const mx = (p.x + q.x) / 2, my = (p.y + q.y) / 2, nx = -(q.y - p.y), ny = q.x - p.x, nl = Math.hypot(nx, ny);
          const inward = loose ? 18 + Math.sin(t * 5 + i) * 4 : 4;
          g.quadraticCurveTo(mx - nx / nl * -inward, my - ny / nl * -inward, q.x, q.y);
        }
        g.closePath(); g.fill(); g.strokeStyle = '#a8742a'; g.lineWidth = 3; g.stroke();
        // 皺褶
        g.strokeStyle = 'rgba(120,80,30,.45)'; g.lineWidth = 2;
        const looseN = 4 - tight.length;
        for (let k = 0; k < looseN * 2; k++) { const x = TQ.x - 120 + k * 32, y = TQ.y - 40 + (k % 3) * 30; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 20, y + 10, x + 40, y); g.stroke(); }
        if (skew) for (let k = 0; k < 3 * skew; k++) { g.strokeStyle = 'rgba(120,80,30,.55)'; g.beginPath(); g.moveTo(TQ.x - 180 + k * 45, TQ.y - 110); g.lineTo(TQ.x - 120 + k * 45, TQ.y + 110); g.stroke(); }
        if (tight.length === 4 && !skew) { g.fillStyle = 'rgba(255,255,255,.18)'; g.beginPath(); g.ellipse(TQ.x - 60, TQ.y - 40, 140, 30, -0.3, 0, TAU); g.fill(); }
        for (let i = 0; i < 4; i++) {
          const p = P(i), done = tight.includes(i);
          g.fillStyle = done ? '#5fbf5a' : '#fff8ea'; g.beginPath(); g.arc(p.x, p.y, 22, 0, TAU); g.fill();
          g.strokeStyle = 'rgba(0,0,0,.3)'; g.lineWidth = 2; g.stroke();
          U.text(g, done ? '✓' : CORN[i].k, p.x, p.y + 1, { size: 18, color: done ? '#fff' : '#3b2f22' });
        }
        U.text(g, `已拉緊 ${tight.length} / 4`, W / 2, 560, { size: 18, color: '#fff', stroke: 'rgba(0,0,0,.4)', sw: 4 });
      }

      /* ================= 7. 下雨測試 ================= */
      let rainT = 0, sagV = 0, collapsed = false, wet = false, drops = [], pushed = 0, runoff = false;
      function startRain() {
        phase = 'rain'; rainOn = true; rainT = 0; sagV = 0;
        runoff = slope() >= 12;
        wet = lowSide !== windFrom;
        for (let i = 0; i < 160; i++) drops.push({ x: Math.random() * (W + 200) - 100, y: Math.random() * H, v: U.rand(600, 900) });
        Sfx.whoosh(); api.toast(runoff ? '下雨了！看看天幕撐不撐得住' : '下雨了！天幕好像有點平…');
        if (!runoff) api.label('水積在天幕中間了！快點<b style="color:#7cc4ff">鼓起來的地方</b>，從下面把水頂掉', W / 2, 78, 1.05);
      }
      function updateRain(dt, t) {
        rainT += dt;
        const windX = wet ? (DIRS[windFrom].v[0] || 0.6) * 220 : 80;
        for (const d of drops) { d.y += d.v * dt; d.x += windX * dt; if (d.y > H) { d.y = -10; d.x = Math.random() * (W + 200) - 100; } }
        if (Math.random() < dt * 6) Sfx.noise(0.3, 0.05, 2500, 'highpass');
        if (runoff) {
          if (Math.random() < dt * 30) { const lx = XL - 30, ly = GY - H2() * PX; E.burst(lx, ly + (H2() ? 0 : -8), { n: 1, color: '#9fd4ff', speed: 120, angle: Math.PI * 0.75, spread: 0.3, grav: 900, size: 3, life: 0.6 }); }
        } else if (!collapsed) {
          sagV += dt * 0.15;
          if (sagV >= 1) { collapsed = true; sagV = 0; Sfx.boom(); E.shake(16); Camp.buzz(120); E.float('嘩啦！積水太重，營柱被壓倒了！', W / 2, 200, '#ffb3a3', 26); }
        }
        if (rainT > 8 && phase === 'rain') finishTarp();
        api.hud(`🌧️ ${Math.max(0, 8 - rainT).toFixed(0)}s ${runoff ? '' : U.meter('積水', sagV, '#7cc4ff', null, 6)}`);
      }
      function tapRain(x, y) {
        if (runoff || collapsed) return;
        const cx = (XL + XR) / 2, cy = (GY - H2() * PX + GY - H1() * PX) / 2 + 40;
        if (U.dist(x, y, cx, cy) < 120) {
          pushed++; sagV = Math.max(0, sagV - 0.32); Sfx.splash(); Camp.buzz(20);
          E.burst(cx + (H1() >= H2() ? -60 : 60), cy - 10, { n: 18, color: '#9fd4ff', speed: 260, angle: -Math.PI * 0.7, spread: 0.6, grav: 900, size: 3, life: 0.8 });
        }
      }
      function finishTarp() {
        phase = 'done'; rainOn = false;
        api.ui.querySelectorAll('.label').forEach(l => l.remove());
        if (runoff) pts.rain = 1; else pts.rain = collapsed ? 0 : 0.5;
        if (wet) pts.rain = Math.max(0, pts.rain - 0.3);
        lines.push(runoff ? '下雨：雨水順著斜面流掉 ✓' : collapsed ? '下雨：積水把營柱壓倒了 ✗' : `下雨：手動頂水 ${pushed} 次，撐過去了`);
        if (wet) lines.push('開口迎風，雨被吹進天幕底下，大家都淋濕了');
        const total = Object.values(pts).reduce((a, b) => a + b, 0);
        const stars = U.starsFrom(total, [6, 4.5, 3]);
        Camp.S.flags.tarp = stars; Camp.save();
        Sfx.win();
        api.end({ stars, lines, tip: '天幕積水很危險，水的重量會壓垮營柱。一定要讓天幕有高低差、拉緊不鬆垮；下大雨時可以把一角稍微放低，讓水從固定的地方流掉。', delay: 1200 });
      }
      function drawRain(g, t) {
        drawSide(g, t, { sag: collapsed ? 0 : sagV, wet: wet && rainT > 1.5 });
        if (collapsed) { g.fillStyle = 'rgba(217,160,58,.95)'; g.beginPath(); g.moveTo(XL - 40, GY); g.quadraticCurveTo(480, GY - 40, XR + 60, GY); g.closePath(); g.fill(); }
        g.strokeStyle = 'rgba(200,220,255,.55)'; g.lineWidth = 1.5;
        const wx = wet ? (DIRS[windFrom].v[0] || 0.6) * 0.25 : 0.09;
        for (const d of drops) { g.beginPath(); g.moveTo(d.x, d.y); g.lineTo(d.x - wx * 40, d.y - 16); g.stroke(); }
        if (wet && rainT > 1.5) U.text(g, '好冷！雨都吹進來了', 560, 300, { size: 18, color: '#fff', stroke: 'rgba(0,0,0,.4)', sw: 4 });
      }

      /* ================= 迴圈 ================= */
      const E = api.engine({
        update(dt, t) {
          if (phase === 'raise') updateRaise(dt, t);
          else if (phase === 'rain') updateRain(dt, t);
          else if (phase === 'orient' || phase === 'orientDone') api.hud('看風向');
          else if (phase.startsWith('poles')) api.hud('營柱高度');
          else if (phase.startsWith('v')) api.hud('V 字營繩');
          else if (phase.startsWith('knot')) api.hud('自在結');
          else if (phase.startsWith('corners')) api.hud('拉四角');
          if (dragV) { dragV.s.x = U.clamp(E.P.x, 20, W - 20); dragV.s.y = U.clamp(E.P.y, 60, H - 20); }
        },
        draw(g, t) {
          if (phase.startsWith('orient')) drawOrient(g, t);
          else if (phase.startsWith('poles')) drawSide(g, t, { showScale: true });
          else if (phase.startsWith('raise')) drawRaise(g, t);
          else if (phase.startsWith('v')) drawV(g, t);
          else if (phase.startsWith('knot')) drawKnot(g, t);
          else if (phase.startsWith('corners')) drawCorners(g, t);
          else drawRain(g, t);
        },
        down(x, y) {
          if (phase === 'vline') { const s = stakesV.find(s => U.dist(x, y, s.x, s.y) < 30); if (s) dragV = { s }; }
          else if (phase === 'corners') tapCorner(x, y);
          else if (phase === 'rain') tapRain(x, y);
        },
        up() {
          if (dragV) { const s = dragV.s; dragV = null; if (s.x > VP.x + 20) { s.placed = true; Sfx.thunk(); } else { s.x = s.hx; s.y = s.hy; s.placed = false; api.toast('營繩要往天幕外側拉'); } vBtn.disabled = !stakesV.every(s => s.placed); }
        },
      });
      api.dbg = () => ({ phase, windFrom, th, prog, poleN, stakes: stakesV.map(s => [s.x, s.y]), H1: H1(), kStep, tight, sagV });
      startOrient();
    },
  });
})();
