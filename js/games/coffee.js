/* 手沖咖啡：秤豆 → 磨豆 → 燒水 → 濾紙 → 悶蒸＋注水 → 品嚐 */
(function () {
  const { U, D, Sfx, W, H } = Camp;
  const TAU = U.TAU;
  const GRIND = n => n <= 2 ? '極粗（法式濾壓）' : n <= 4 ? '粗' : n <= 7 ? '中細（手沖）' : n <= 9 ? '細（摩卡壺）' : '極細（義式）';
  const ALTS = [{ alt: 350, bp: 99 }, { alt: 1200, bp: 96 }, { alt: 1900, bp: 94 }, { alt: 2600, bp: 91 }];

  Camp.register({
    id: 'coffee', title: '手沖咖啡', icon: '☕', group: 3, ambient: 'day',
    how: [
      '<b>秤豆</b>：杯子放上秤先<b>歸零</b>，再舀出 15 g 咖啡豆',
      '<b>磨豆</b>：調好刻度後，<b>順時針</b>拖曳轉動磨豆機把手',
      '<b>燒水</b>：架擋風板、開瓦斯、點火；水溫 88～94°C 最適合手沖',
      '<b>濾紙</b>：摺好、潤濕、倒掉洗紙水、倒粉整平',
      '<b>沖煮</b>：按住畫面注水（水會倒在游標位置），先悶蒸再繞圈注水',
    ],
    tip: '手沖的黃金比例大約是粉水比 1:15（15 g 粉配 225 g 水）。先倒兩倍粉重的水「悶蒸」30 秒，讓咖啡粉排出二氧化碳，之後萃取才會均勻。',
    start(api) {
      let phase = 'weigh';
      const P = { weigh: 0, grind: 0, boil: 0, temp: 0, filter: 0, bloom: 0, pour: 0, taste: 0 };
      const lines = [];
      const bokeh = D.makeFlies(14, 0, 40, W, 300);
      function bg(g, t) {
        D.sky(g, '#bfe2f2', '#f6ead0', 340);
        D.mountains(g, 250, 70, '#a9c3cf', 1.4);
        for (const p of [[60, 330, 170], [140, 330, 120], [820, 330, 190], [900, 330, 140], [700, 330, 100]]) D.pine(g, p[0], p[1], p[2], '#4d7a55');
        const sun = g.createRadialGradient(780, 60, 10, 780, 60, 260); sun.addColorStop(0, 'rgba(255,240,190,.6)'); sun.addColorStop(1, 'rgba(255,240,190,0)');
        g.fillStyle = sun; g.fillRect(0, 0, W, 340);
        D.table(g, 330);
      }
      function steam(g, x, y, t, a = 0.5) {
        g.strokeStyle = `rgba(255,255,255,${a})`; g.lineWidth = 3; g.lineCap = 'round';
        for (let i = 0; i < 3; i++) { g.beginPath(); const ph = t * 1.5 + i * 2; for (let k = 0; k < 10; k++) { const yy = y - k * 8, xx = x + (i - 1) * 14 + Math.sin(ph + k * 0.6) * 5; k ? g.lineTo(xx, yy) : g.moveTo(xx, yy); } g.stroke(); }
      }

      /* ================= 1. 秤豆 ================= */
      const CUP = 86.4;
      let beans = 0, tared = false, scaleOff = 0, wBtns = [];
      function startWeigh() {
        api.label('目標：<b style="color:#ffe27a">15.0 g</b> 咖啡豆（粉水比 1:15）', W / 2, 78, 1.15);
        wBtns = [
          api.btn('⚖️ 歸零', 220, 552, { onClick: () => { tared = true; scaleOff = CUP; Sfx.tone(1800, 0.06, 'square', 0.05); E.float('0.0', 480, 400, '#9df59d', 22); } }),
          api.btn('🥄 舀一匙', 400, 552, { cls: 'primary', onClick: () => { const a = U.rand(2.4, 4.2); beans += a; Sfx.noise(0.25, 0.12, 3000, 'bandpass'); for (let i = 0; i < 14; i++) E.burst(470 + U.rand(-20, 20), 300, { n: 1, color: U.pick(['#4a2a15', '#5a3420', '#3a2010']), speed: 60, angle: Math.PI / 2, spread: 0.4, grav: 900, size: 4, life: 0.35 }); } }),
          api.btn('🤏 撥掉一點', 580, 552, { onClick: () => { if (beans <= 0) return; beans = Math.max(0, beans - U.rand(0.3, 1.1)); Sfx.tick(); } }),
          api.btn('✓ 秤好了', 770, 552, { cls: 'green', onClick: confirmWeigh }),
        ];
      }
      function confirmWeigh() {
        if (phase !== 'weigh') return;
        if (beans < 5) { api.toast('還沒舀豆子喔'); return; }
        phase = 'weighDone'; wBtns.forEach(b => b.remove()); api.ui.querySelectorAll('.label').forEach(l => l.remove());
        const err = Math.abs(beans - 15);
        P.weigh = err <= 0.3 ? 1 : err <= 0.8 ? 0.7 : err <= 1.5 ? 0.4 : 0.1;
        lines.push(`咖啡豆：${beans.toFixed(1)} g${!tared ? '（忘了歸零！）' : err <= 0.3 ? ' ✓' : ''}`);
        const msg = !tared ? `😅 忘了先<b>歸零</b>！秤上顯示的是杯子加豆子，<br>實際豆子是 <b>${beans.toFixed(1)} g</b>。` : err <= 0.3 ? `✅ ${beans.toFixed(1)} g，剛剛好！` : `${beans.toFixed(1)} g，差了 ${err.toFixed(1)} g。<br>等一下注水量就用 ${Math.round(beans * 15)} g 來配。`;
        Sfx[err <= 0.3 && tared ? 'good' : 'tick']();
        api.msg(msg, '磨豆子', startGrind);
      }
      function drawWeigh(g, t) {
        bg(g, t);
        // 豆袋
        g.fillStyle = '#c8a27a'; g.beginPath(); g.moveTo(150, 470); g.lineTo(170, 330); g.lineTo(290, 330); g.lineTo(310, 470); g.closePath(); g.fill();
        g.fillStyle = '#a07a52'; g.fillRect(168, 330, 124, 16);
        U.text(g, '咖啡豆', 230, 400, { size: 18, color: '#5a3a22' }); U.text(g, '淺中焙', 230, 425, { size: 13, color: '#6b4a2a' });
        // 秤
        Camp.Gear.scale(g, 480, 440, (CUP + beans - scaleOff).toFixed(1));
        // 杯
        g.fillStyle = '#f2efe8'; g.beginPath(); g.moveTo(425, 410); g.lineTo(435, 340); g.lineTo(535, 340); g.lineTo(545, 410); g.closePath(); g.fill();
        g.strokeStyle = '#d8d2c4'; g.lineWidth = 2; g.stroke();
        const pile = Math.min(1, beans / 22);
        if (beans > 0) {
          const r = U.seeded(4);
          for (let i = 0; i < beans * 6; i++) { const bx = 440 + r() * 90, by = 400 - r() * pile * 50; g.fillStyle = r() > 0.5 ? '#4a2a15' : '#5f3a20'; g.beginPath(); g.ellipse(bx, by, 4, 3, r() * 3, 0, TAU); g.fill(); }
        }
        if (!tared && beans === 0) U.text(g, '杯子放上去了，秤有讀數…', 480, 300, { size: 16, color: '#5a3a22', alpha: 0.6 + 0.4 * Math.sin(t * 3) });
      }

      /* ================= 2. 磨豆 ================= */
      let gset = 3, turned = 0, lastA = null, locked = false, gPanel = null, tickAcc = 0;
      const AX = { x: 480, y: 210 };
      function startGrind() {
        phase = 'grind';
        gPanel = api.el('div', 'panel', ''); api.place(gPanel, 800, 200); gPanel.style.transform = 'translate(-50%,-50%)'; gPanel.style.width = '13em';
        renderG();
        gPanel.addEventListener('click', e => {
          const b = e.target.closest('button'); if (!b || locked) return; Sfx.tick();
          gset = U.clamp(gset + (b.dataset.a === '+' ? 1 : -1), 1, 10); renderG();
        });
        api.label('調整刻度，再<b style="color:#ffe27a">順時針</b>拖曳轉把手', W / 2, 78, 1.1);
      }
      function renderG() {
        gPanel.innerHTML = `<div><b>研磨刻度</b>（1 粗 → 10 細）</div>
          <div class="dice-ctrl" style="margin:.3em 0"><button class="step" data-a="-" ${locked ? 'disabled' : ''}>−</button><span class="cnt">${gset}</span><button class="step" data-a="+" ${locked ? 'disabled' : ''}>+</button></div>
          <div>${GRIND(gset)}</div>${locked ? '<div style="opacity:.7;font-size:.85em">磨到一半不能換刻度</div>' : ''}`;
      }
      function crank(x, y) {
        const a = Math.atan2((y - AX.y) * 3.2, x - AX.x);
        if (lastA != null) {
          let d = a - lastA; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU;
          if (d > 0 && d < 1.2) {
            if (!locked) { locked = true; renderG(); }
            turned += d; tickAcc += d;
            if (tickAcc > 0.5) { tickAcc = 0; Sfx.noise(0.05, 0.12, 1800 + gset * 200, 'bandpass', 0, 3); }
            if (Math.random() < 0.3) E.burst(AX.x + U.rand(-20, 20), 470, { n: 1, color: '#6b4226', speed: 20, angle: Math.PI / 2, spread: 0.3, grav: 300, size: 1.5 + (10 - gset) * 0.3, life: 0.4 });
            if (turned >= TAU * 10) finishGrind();
          } else if (d < -0.15) { if (Math.random() < 0.05) api.toast('要順時針轉喔'); }
        }
        lastA = a;
      }
      function finishGrind() {
        if (phase !== 'grind') return;
        phase = 'grindDone'; gPanel.remove(); api.ui.querySelectorAll('.label').forEach(l => l.remove());
        P.grind = gset >= 5 && gset <= 7 ? 1 : gset === 4 || gset === 8 ? 0.5 : 0;
        lines.push(`研磨：刻度 ${gset}・${GRIND(gset)}${P.grind === 1 ? ' ✓' : ''}`);
        Sfx.good();
        api.msg(P.grind === 1 ? '✅ 中細研磨，顆粒像砂糖一樣，最適合手沖。' : gset < 5 ? '磨得有點粗……<br>水會流太快，咖啡可能偏<b>酸、淡</b>。' : '磨得有點細……<br>水會流太慢，咖啡可能偏<b>苦、澀</b>。', '燒熱水', startBoil);
      }
      function drawGrind(g, t) {
        bg(g, t);
        const prog = Math.min(1, turned / (TAU * 10));
        Camp.Gear.grinder(g, AX.x, AX.y, { a: turned, gset, prog });
        if (!E.P.down && !locked) { g.strokeStyle = 'rgba(255,223,106,.6)'; g.lineWidth = 3; g.setLineDash([6, 6]); g.beginPath(); g.ellipse(AX.x, AX.y, 120, 30, 0, 0, TAU); g.stroke(); g.setLineDash([]); U.text(g, '↻', AX.x + 140, AX.y - 10, { size: 30, color: '#ffdf6a' }); }
        // 顆粒預覽
        const px = 800, py = 340;
        g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.arc(px, py, 50, 0, TAU); g.fill();
        const r = U.seeded(gset + 2), sz = 0.8 + (10 - gset) * 0.55;
        g.fillStyle = '#7a4a2a';
        for (let i = 0; i < 60; i++) { const aa = r() * TAU, d = Math.sqrt(r()) * 42; g.beginPath(); g.arc(px + Math.cos(aa) * d, py + Math.sin(aa) * d, sz * (0.7 + r() * 0.6), 0, TAU); g.fill(); }
        U.text(g, '顆粒大小', px, py + 66, { size: 13, color: '#fff', stroke: 'rgba(0,0,0,.4)', sw: 3 });
        U.text(g, `${Math.floor(turned / TAU)} / 10 圈`, AX.x, 520, { size: 18, color: '#fff', stroke: 'rgba(0,0,0,.45)', sw: 4 });
      }

      /* ================= 3. 燒水 ================= */
      const ALT = U.pick(ALTS);
      let temp = 24, gas = false, lit = false, screen = false, leak = 0, leaked = false, boilT = 0, bBtns = {}, cooling = false, rumbleT = 0;
      function startBoil() {
        phase = 'boil';
        api.label(`海拔 <b style="color:#ffe27a">${ALT.alt} m</b>・水的沸點約 ${ALT.bp}°C　目標水溫 88～94°C`, W / 2, 78, 1.05);
        bBtns.screen = api.btn('🛡️ 架擋風板', 180, 552, { onClick: () => { screen = !screen; bBtns.screen.classList.toggle('on', screen); Sfx.tone(600, 0.08, 'square', 0.04); } });
        bBtns.gas = api.btn('🔧 開瓦斯', 370, 552, { onClick: () => { gas = !gas; bBtns.gas.innerHTML = gas ? '🔧 關瓦斯' : '🔧 開瓦斯'; if (!gas) { lit = false; if (temp > 60) cooling = true; } Sfx.noise(0.2, 0.08, 6000, 'highpass'); } });
        bBtns.ign = api.btn('🔥 點火', 560, 552, { cls: 'primary', onClick: ignite });
        bBtns.next = api.btn('準備濾杯 ▶', 780, 552, { cls: 'green', onClick: finishBoil }); bBtns.next.disabled = true;
      }
      function ignite() {
        if (lit) return;
        Sfx.tone(2400, 0.03, 'square', 0.06);
        if (!gas) { E.float('喀！…要先開瓦斯', 480, 360, '#fff', 20); return; }
        if (Math.random() < (screen ? 0.9 : 0.35)) { lit = true; leak = 0; Sfx.whoosh(); E.float('噗～點著了', 480, 360, '#bfe6ff', 22); cooling = false; }
        else E.float(screen ? '喀！再按一次' : '喀！風太大點不著', 480, 360, '#ffd0a0', 20);
      }
      function finishBoil() {
        if (phase !== 'boil') return;
        if (lit || gas) { api.toast('先關瓦斯，水才不會一直滾'); return; }
        if (temp < 80) { api.toast('水還不夠熱'); return; }
        phase = 'boilDone'; Object.values(bBtns).forEach(b => b.remove()); api.ui.querySelectorAll('.label').forEach(l => l.remove());
        P.boil = (screen ? 0.3 : 0) + (leaked ? 0 : 0.2);
        lines.push(`燒水：${screen ? '有架擋風板' : '沒擋風，點火很辛苦'}${leaked ? '，瓦斯漏了一陣子' : ''}`);
        startFilter();
      }
      function updateBoil(dt) {
        if (gas && !lit) { leak += dt; if (leak > 4 && !leaked) { leaked = true; Sfx.bad(); E.float('⚠️ 瓦斯味好重！沒點著要先關掉', 480, 300, '#ffb3a3', 22); } if (Math.random() < dt * 4) Sfx.noise(0.15, 0.04, 6000, 'highpass'); }
        if (lit) {
          temp = Math.min(ALT.bp, temp + (screen ? 7.5 : 4.5) * dt);
          if (temp >= ALT.bp - 0.1) { boilT += dt; rumbleT -= dt; if (rumbleT <= 0) { rumbleT = 0.4; Sfx.noise(0.4, 0.06, 300); } }
        } else if (cooling || temp > 30) temp = Math.max(24, temp - 0.35 * dt);
        if (bBtns.next) bBtns.next.disabled = !(temp >= 80 && !gas);
        api.hud(`🌡️ <span class="lcd">${temp.toFixed(1)}°C</span> <span>${lit ? '🔥 加熱中' : gas ? '💨 瓦斯開著' : ''}</span>`);
      }
      function drawBoil(g, t) {
        bg(g, t);
        const cx = 480;
        // 高山爐 + 擋風板
        Camp.Gear.stove(g, cx, 416);
        if (lit) {
          for (let i = -3; i <= 3; i++) { const h = 22 + Math.sin(t * 20 + i) * 4; g.fillStyle = 'rgba(80,140,255,.85)'; g.beginPath(); g.moveTo(cx + i * 7 - 3.5, 416); g.quadraticCurveTo(cx + i * 7, 416 - h, cx + i * 7 + 3.5, 416); g.fill(); g.fillStyle = 'rgba(200,230,255,.8)'; g.beginPath(); g.moveTo(cx + i * 7 - 1.8, 416); g.quadraticCurveTo(cx + i * 7, 416 - h * 0.5, cx + i * 7 + 1.8, 416); g.fill(); }
        }
        if (screen) { Camp.Gear.windscreen(g, cx - 160, 362, 4, 118); Camp.Gear.windscreen(g, cx + 72, 362, 4, 118); }
        // 手沖壺
        g.fillStyle = 'rgba(0,0,0,.2)'; g.beginPath(); g.ellipse(cx, 404, 85, 8, 0, 0, TAU); g.fill();
        Camp.Gear.kettle(g, cx, 402, { temp });
        if (temp > 70) steam(g, cx - 158, 280, t, Math.min(0.6, (temp - 70) / 40));
        if (temp >= ALT.bp - 0.1 && lit) { g.save(); g.translate(Math.sin(t * 40) * 1.5, 0); g.fillStyle = 'rgba(255,255,255,.55)'; g.beginPath(); g.ellipse(cx, 306, 34, 6, 0, 0, TAU); g.fill(); g.restore(); }
        // 溫度計
        const tx = 790, ty = 200;
        g.fillStyle = 'rgba(20,16,12,.7)'; U.rr(g, tx - 70, ty - 40, 140, 230, 14); g.fill();
        g.fillStyle = '#eee'; U.rr(g, tx - 8, ty - 20, 16, 170, 8); g.fill();
        const f = U.clamp((temp - 20) / 85, 0, 1);
        g.fillStyle = temp >= 88 && temp <= 94 ? '#5fbf5a' : temp > 94 ? '#e8742a' : '#d9483b';
        g.fillRect(tx - 4, ty + 146 - f * 160, 8, f * 160 + 4);
        g.beginPath(); g.arc(tx, ty + 160, 14, 0, TAU); g.fill();
        const zy = v => ty + 146 - (v - 20) / 85 * 160;
        g.fillStyle = 'rgba(120,255,140,.3)'; g.fillRect(tx - 30, zy(94), 60, zy(88) - zy(94));
        U.text(g, '88–94', tx + 46, (zy(94) + zy(88)) / 2, { size: 11, color: '#bfffbf' });
        U.text(g, `${temp.toFixed(1)}°C`, tx, ty - 22, { size: 16, color: '#fff' });
      }

      /* ================= 4. 濾紙 ================= */
      let folds = [], placed = false, rinse = 0, rinseHold = false, serverW = 0, discarded = false, powder = false, taps = 0, fBtns = {};
      function startFilter() {
        phase = 'filter';
        api.label('扇形濾紙：點接縫把它摺起來', W / 2, 78, 1.1);
      }
      function foldAt(x, y) {
        const fx = 480, fy = 300;
        const side = U.dist(x, y, fx - 95, fy) < 60 && !folds.includes('side');
        const bottom = U.dist(x, y, fx, fy + 110) < 60 && !folds.includes('bottom');
        if (!side && !bottom) return;
        folds.push(side ? 'side' : 'bottom'); Sfx.noise(0.12, 0.1, 3500, 'bandpass');
        if (folds.length === 2) {
          const ok = folds[0] === 'bottom';
          P.filter += ok ? 0.3 : 0.1;
          E.float(ok ? '✓ 先底部、再側邊（反方向）' : '順序反了，濾紙會比較不服貼', 480, 160, ok ? '#bfffbf' : '#ffd0a0', 20);
          api.after(0.8, placeFilter);
        }
      }
      function placeFilter() {
        placed = true; api.ui.querySelectorAll('.label').forEach(l => l.remove());
        api.label('濾紙放進濾杯了。接下來呢？', W / 2, 78, 1.1);
        fBtns.rinse = api.btn('💧 潤濕濾紙（按住）', 200, 552, { cls: 'blue', onDown: () => { rinseHold = true; }, onUp: () => { rinseHold = false; } });
        fBtns.dump = api.btn('🗑️ 倒掉洗紙水', 410, 552, { onClick: () => { if (serverW <= 0) { api.toast('下壺裡沒有水'); return; } if (powder) { api.toast('粉已經倒進去了…'); return; } discarded = true; serverW = 0; Sfx.splash(); E.float('嘩～倒掉了', 480, 470, '#bfe6ff', 20); } });
        fBtns.powder = api.btn('☕ 倒入咖啡粉', 620, 552, { cls: 'primary', onClick: pourPowder });
        fBtns.tap = api.btn('👋 輕拍整平', 820, 552, { onClick: () => { if (!powder) return; taps++; Sfx.thunk(); E.shake(3); if (taps === 2) { fBtns.next = api.btn('開始沖煮 ▶', 820, 470, { cls: 'green big', onClick: finishFilter }); } } });
        fBtns.tap.disabled = true;
      }
      function pourPowder() {
        if (powder) return;
        powder = true; fBtns.tap.disabled = false; fBtns.rinse.disabled = true; Sfx.noise(0.5, 0.12, 2000, 'bandpass');
        for (let i = 0; i < 20; i++) E.burst(480 + U.rand(-30, 30), 250, { n: 1, color: '#6b4226', speed: 40, angle: Math.PI / 2, spread: 0.3, grav: 800, size: 2, life: 0.3 });
        api.ui.querySelectorAll('.label').forEach(l => l.remove());
        api.label('輕拍濾杯兩下，讓粉床變平', W / 2, 78, 1.1);
        api.after(1.5, () => { if (taps < 2) api.toast('輕拍整平，等一下注水才會均勻'); });
        if (!fBtns.next) api.after(4, () => { if (!fBtns.next && phase === 'filter') fBtns.next = api.btn('開始沖煮 ▶', 820, 470, { cls: 'green big', onClick: finishFilter }); });
      }
      function finishFilter() {
        if (phase !== 'filter') return;
        phase = 'filterDone'; Object.values(fBtns).forEach(b => b.remove()); api.ui.querySelectorAll('.label').forEach(l => l.remove());
        const rinsed = rinse >= 1;
        P.filter += (rinsed ? 0.3 : 0) + (rinsed && discarded ? 0.25 : 0) + (taps >= 2 ? 0.15 : 0);
        const why = [];
        if (!rinsed) why.push('濾紙沒潤濕（會有紙味）');
        else if (!discarded) why.push('洗紙水沒倒掉（咖啡會變淡）');
        if (taps < 2) why.push('粉床沒整平');
        lines.push(why.length ? `濾紙：${why.join('、')}` : '濾紙：摺好、潤濕、倒掉洗紙水、整平 ✓');
        startBrew();
      }
      function updateFilter(dt) {
        if (rinseHold && placed && !powder) {
          rinse = Math.min(1.2, rinse + dt / 1.5); serverW += 40 * dt; temp -= 0.3 * dt;
          if (Math.random() < dt * 20) E.burst(480 + U.rand(-40, 40), 230, { n: 1, color: '#9fd4ff', speed: 200, angle: Math.PI / 2, spread: 0.05, grav: 600, size: 2, life: 0.2 });
          if (Math.random() < dt * 8) Sfx.noise(0.1, 0.04, 1500);
        }
        temp = Math.max(24, temp - 0.35 * dt);
        api.hud(`🌡️ 壺內 <span class="lcd">${temp.toFixed(1)}°C</span> <span>水溫一直在降，動作快！</span>`);
      }
      function drawDripperSide(g, t, cx, cy) {
        // 下壺
        g.fillStyle = 'rgba(220,235,245,.45)'; g.beginPath(); g.moveTo(cx - 70, cy + 70); g.quadraticCurveTo(cx - 95, cy + 140, cx - 70, cy + 190); g.lineTo(cx + 70, cy + 190); g.quadraticCurveTo(cx + 95, cy + 140, cx + 70, cy + 70); g.closePath(); g.fill();
        g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 2; g.stroke();
        if (serverW > 0) { const lv = Math.min(80, serverW * 0.6); g.fillStyle = powder && !discarded ? 'rgba(120,70,30,.6)' : 'rgba(180,215,240,.7)'; g.fillRect(cx - 78, cy + 188 - lv, 156, lv); }
        // 下壺握把 & 刻度
        g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 6; g.beginPath(); g.moveTo(cx + 78, cy + 92); g.bezierCurveTo(cx + 122, cy + 96, cx + 122, cy + 168, cx + 82, cy + 172); g.stroke();
        g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = 1.2; for (let k = 0; k < 4; k++) { const yy = cy + 176 - k * 22; g.beginPath(); g.moveTo(cx - 60, yy); g.lineTo(cx - 46, yy); g.stroke(); U.text(g, `${(k + 1) * 100}`, cx - 34, yy, { size: 9, color: 'rgba(255,255,255,.8)', weight: 700 }); }
        // 濾杯（陶瓷、有握把、底座三孔）
        const cg = g.createLinearGradient(cx - 100, 0, cx + 100, 0); cg.addColorStop(0, '#d8d2c4'); cg.addColorStop(0.35, '#fbf9f4'); cg.addColorStop(1, '#cfc8b8');
        g.strokeStyle = '#efeae0'; g.lineWidth = 12; g.beginPath(); g.moveTo(cx + 74, cy - 34); g.bezierCurveTo(cx + 122, cy - 34, cx + 118, cy + 22, cx + 58, cy + 24); g.stroke();
        g.strokeStyle = 'rgba(0,0,0,.08)'; g.lineWidth = 1.5; g.stroke();
        g.fillStyle = cg; g.beginPath(); g.moveTo(cx - 100, cy - 60); g.lineTo(cx + 100, cy - 60); g.lineTo(cx + 40, cy + 60); g.lineTo(cx - 40, cy + 60); g.closePath(); g.fill();
        g.strokeStyle = '#d8d2c4'; g.lineWidth = 2; g.stroke();
        g.fillStyle = '#fbf9f4'; U.rr(g, cx - 106, cy - 66, 212, 10, 5); g.fill(); g.strokeStyle = '#d8d2c4'; g.lineWidth = 1.2; g.stroke();
        g.fillStyle = cg; U.rr(g, cx - 66, cy + 58, 132, 12, 4); g.fill();
        g.fillStyle = '#7a6a5a'; for (const hx of [-14, 0, 14]) { g.beginPath(); g.arc(cx + hx, cy + 64, 2, 0, TAU); g.fill(); }
        U.text(g, '3-hole', cx, cy + 46, { size: 9, color: 'rgba(120,100,80,.45)', weight: 700 });
        if (placed) {
          g.fillStyle = rinse >= 1 ? '#e8dcc0' : '#fbf8f0'; g.beginPath(); g.moveTo(cx - 90, cy - 70); g.lineTo(cx + 90, cy - 70); g.lineTo(cx + 36, cy + 50); g.lineTo(cx - 36, cy + 50); g.closePath(); g.fill();
          g.strokeStyle = 'rgba(0,0,0,.08)'; g.lineWidth = 1; for (let i = -4; i <= 4; i++) { g.beginPath(); g.moveTo(cx + i * 20, cy - 70); g.lineTo(cx + i * 8, cy + 50); g.stroke(); }
        }
        if (powder) {
          const flat = Math.min(1, taps / 2);
          g.fillStyle = '#6b4226'; g.beginPath(); g.moveTo(cx - 60, cy - 10); g.quadraticCurveTo(cx, cy - 10 - (1 - flat) * 40, cx + 60, cy - 10); g.lineTo(cx + 36, cy + 50); g.lineTo(cx - 36, cy + 50); g.closePath(); g.fill();
        }
      }
      function drawFilter(g, t) {
        bg(g, t);
        if (!placed) {
          const fx = 480, fy = 300;
          g.save(); g.translate(fx, fy);
          g.fillStyle = '#fbf8f0'; g.beginPath(); g.moveTo(-130, -110); g.lineTo(130, -110); g.lineTo(60, 120); g.lineTo(-60, 120); g.closePath(); g.fill();
          g.strokeStyle = '#ddd5c4'; g.lineWidth = 2; g.stroke();
          const sideF = folds.includes('side'), botF = folds.includes('bottom');
          g.strokeStyle = sideF ? '#b8a888' : `rgba(232,116,42,${0.5 + 0.4 * Math.sin(t * 5)})`; g.lineWidth = sideF ? 10 : 6; g.setLineDash(sideF ? [] : [6, 4]);
          g.beginPath(); g.moveTo(-126, -104); g.lineTo(-58, 114); g.stroke();
          g.strokeStyle = botF ? '#b8a888' : `rgba(232,116,42,${0.5 + 0.4 * Math.sin(t * 5 + 1)})`; g.lineWidth = botF ? 10 : 6; g.setLineDash(botF ? [] : [6, 4]);
          g.beginPath(); g.moveTo(-56, 116); g.lineTo(56, 116); g.stroke(); g.setLineDash([]);
          g.restore();
          U.text(g, folds.includes('side') ? '側邊 ✓' : '側邊接縫', fx - 180, fy, { size: 15, color: '#5a3a22' });
          U.text(g, folds.includes('bottom') ? '底部 ✓' : '底部接縫', fx, fy + 150, { size: 15, color: '#5a3a22' });
        } else drawDripperSide(g, t, 480, 260);
      }

      /* ================= 5. 悶蒸＋注水 ================= */
      const C = { x: 390, y: 315 }, BED = 120, PAPER = 148, RIM = 170;
      const TS = 3, FLOW = 4.5;
      const target = () => Math.round(beans * 15);
      let gt = 0, poured = 0, level = 0, absorbed = 0, bypass = 0, overflow = 0, ovT = 0, pouring = false, sessions = [], firstT = null, bloomEnd = null, bloomDur = null, bloomW = 0, T0 = null, cells = [], brewTime = 0, foam = 0, guide = null;
      for (let r = 0; r < 3; r++) for (let s = 0; s < 8; s++) cells.push(0);
      const drainRate = () => gset <= 3 ? 4.4 : gset === 4 ? 3.4 : gset <= 7 ? 2.4 : gset <= 9 ? 1.7 : 1.1;
      function startBrew() {
        phase = 'brew';
        guide = api.el('div', 'panel', ''); api.place(guide, 815, 330); guide.style.transform = 'translate(-50%,-50%)'; guide.style.width = '13.5em';
      }
      function cellOf(x, y) {
        const dx = x - C.x, dy = y - C.y, r = Math.hypot(dx, dy) / BED;
        const ring = r < 0.4 ? 0 : r < 0.75 ? 1 : 2;
        const sec = Math.floor(((Math.atan2(dy, dx) + TAU) % TAU) / TAU * 8);
        return { r, idx: ring * 8 + sec };
      }
      function updateBrew(dt, t) {
        const dg = dt * TS;
        if (firstT != null && phase === 'brew') gt += dg;
        temp = Math.max(24, temp - (firstT != null ? 0.05 * dg : 0.35 * dt));
        if (pouring) {
          if (firstT == null) { firstT = 0; T0 = temp; }
          const a = FLOW * dg; poured += a;
          const c = cellOf(E.P.x, E.P.y);
          if (c.r > 1.38) { bypass += a; if (Math.random() < dt * 3) E.float('倒到外面了！', E.P.x, E.P.y - 30, '#ffb3a3', 18); }
          else if (c.r > 1.08) { bypass += a * 0.8; level += a * 0.2; if (Math.random() < dt * 2) E.float('沿著濾紙流掉了', E.P.x, E.P.y - 30, '#ffd0a0', 16); }
          else {
            cells[c.idx] += a;
            const abs = Math.min(a, beans * 2 - absorbed); absorbed += Math.max(0, abs); level += a - Math.max(0, abs);
            foam = Math.min(1, foam + dt * 1.5);
          }
          if (Math.random() < dt * 10) Sfx.noise(0.12, 0.05, 900);
        } else foam = Math.max(0, foam - dt * 0.15);
        level = Math.max(0, level - drainRate() * dg);
        if (level > 170) { ovT -= dt; if (ovT <= 0) { overflow++; ovT = 1.5; Sfx.bad(); E.float('快滿出來了！慢一點', C.x, C.y - 160, '#ffb3a3', 22); } bypass += level - 170; level = 170; }
        // 悶蒸泡泡
        if (bloomEnd != null && bloomDur == null && Math.random() < dt * 14) {
          const a = Math.random() * TAU, d = Math.sqrt(Math.random()) * BED * 0.9;
          E.burst(C.x + Math.cos(a) * d, C.y + Math.sin(a) * d, { n: 1, color: 'rgba(220,180,130,.9)', speed: 6, grav: 0, size: 3, life: 0.8 });
        }
        const tgt = target();
        if (firstT != null && phase === 'brew' && !pouring && poured >= tgt * 0.8 && level <= 0.5) finishBrew();
        if (gt > 300 && phase === 'brew') finishBrew();
        // 引導
        let gtxt;
        if (firstT == null) gtxt = `<b>① 悶蒸</b><br>先倒約 <b>${Math.round(beans * 2)} g</b> 熱水，<br>讓咖啡粉全部濕透。`;
        else if (bloomEnd == null) gtxt = `<b>① 悶蒸</b> 注水中…<br>${Math.round(poured)} / ${Math.round(beans * 2)} g`;
        else if (bloomDur == null) { const bd = gt - bloomEnd; gtxt = `<b>① 悶蒸中</b> ${bd.toFixed(0)} 秒<br>${bd < 25 ? '等粉床冒完泡泡（約 30 秒）' : bd < 50 ? '<span style="color:#9f9">可以開始注水了！</span>' : '<span style="color:#fc9">等太久了，水溫在掉</span>'}`; }
        else if (poured < tgt - 3) gtxt = `<b>② 繞圈注水</b><br>從中心往外繞，<b>別倒到濾紙邊</b>。<br>目標 <b>${tgt} g</b>`;
        else gtxt = `<b>③ 等滴完</b><br>停止注水，<br>等咖啡全部滴下去。`;
        const mm = Math.floor(gt / 60), ss = Math.floor(gt % 60);
        guide.innerHTML = `<div style="text-align:center;margin-bottom:.4em"><span class="lcd" style="font-size:1.3em">${poured.toFixed(0).padStart(3, ' ')} g</span>　<span class="lcd" style="font-size:1.3em">${mm}:${String(ss).padStart(2, '0')}</span></div>${gtxt}<div style="margin-top:.4em;opacity:.8;font-size:.85em">🌡️ ${temp.toFixed(1)}°C・目標 ${tgt} g</div>`;
        api.hud(`☕ ${U.meter('注水', poured / tgt, poured > tgt + 10 ? '#e8742a' : '#7fd36b', null, 7)} ${U.meter('水位', level / 170, level > 140 ? '#d9483b' : '#c48a4a', null, 4)}`);
      }
      function pourStart() {
        if (phase !== 'brew') return; pouring = true;
        if (bloomEnd != null && bloomDur == null) bloomDur = gt - bloomEnd;
        sessions.push({ start: gt });
      }
      function pourEnd() {
        if (!pouring) return; pouring = false;
        const s = sessions[sessions.length - 1]; if (s) s.end = gt;
        if (bloomEnd == null && poured > 5) { bloomEnd = gt; bloomW = poured; }
      }
      function finishBrew() {
        if (phase !== 'brew') return;
        phase = 'brewDone'; pouring = false; brewTime = gt; guide.remove();
        // 悶蒸
        const bwOk = bloomW >= beans * 1.5 && bloomW <= beans * 3.2, bdOk = bloomDur != null && bloomDur >= 25 && bloomDur <= 55;
        P.bloom = (bwOk ? 0.25 : 0) + (bdOk ? 0.25 : bloomDur != null && bloomDur >= 15 ? 0.1 : 0);
        // 均勻度
        const ring = [0, 1, 2].map(r => cells.slice(r * 8, r * 8 + 8).reduce((a, b) => a + b, 0));
        const tot = ring.reduce((a, b) => a + b, 0) || 1, ideal = [0.3, 0.45, 0.25];
        const uRing = ring.reduce((a, v, i) => a + Math.abs(v / tot - ideal[i]), 0) / 2;
        const sec = []; for (let s = 0; s < 8; s++) sec.push(cells[8 + s] + cells[16 + s]);
        const ms = sec.reduce((a, b) => a + b, 0) / 8 || 1;
        const cv = Math.sqrt(sec.reduce((a, v) => a + (v - ms) ** 2, 0) / 8) / ms;
        uneven = U.clamp(uRing + cv * 0.4, 0, 1);
        P.pour = U.clamp(1 - uneven * 0.9 - overflow * 0.15 - Math.min(0.4, bypass / 120), 0, 1);
        P.temp = T0 == null ? 0 : (T0 >= 88 && T0 <= 94) ? 1 : (T0 >= 85 && T0 <= 97) ? 0.5 : 0.1;
        lines.push(`水溫：開始注水時 ${T0 == null ? '—' : T0.toFixed(0) + '°C'}${P.temp === 1 ? ' ✓' : ''}`);
        lines.push(`悶蒸：${Math.round(bloomW)} g 水、${bloomDur == null ? '沒有等' : bloomDur.toFixed(0) + ' 秒'}${bwOk && bdOk ? ' ✓' : ''}`);
        lines.push(`注水：總共 ${Math.round(poured)} g、${Math.floor(brewTime / 60)}:${String(Math.floor(brewTime % 60)).padStart(2, '0')}，分 ${sessions.length} 段${overflow ? `，滿出來 ${overflow} 次` : ''}${bypass > 15 ? `，${Math.round(bypass)} g 沒經過粉層` : ''}`);
        api.after(0.6, startTaste);
      }
      let uneven = 0;
      function drawBrew(g, t) {
        bg(g, t);
        g.fillStyle = 'rgba(0,0,0,.25)'; g.beginPath(); g.arc(C.x + 6, C.y + 10, RIM + 6, 0, TAU); g.fill();
        g.fillStyle = '#f4f1ea'; g.beginPath(); g.arc(C.x, C.y, RIM, 0, TAU); g.fill();
        g.fillStyle = '#e8dcc0'; g.beginPath(); g.arc(C.x, C.y, PAPER, 0, TAU); g.fill();
        g.strokeStyle = 'rgba(0,0,0,.06)'; g.lineWidth = 1; for (let i = 0; i < 24; i++) { const a = i / 24 * TAU; g.beginPath(); g.moveTo(C.x + Math.cos(a) * BED, C.y + Math.sin(a) * BED); g.lineTo(C.x + Math.cos(a) * PAPER, C.y + Math.sin(a) * PAPER); g.stroke(); }
        // 粉床（依濕度上色）
        const rr = [[0, 0.4], [0.4, 0.75], [0.75, 1.0]];
        for (let r = 0; r < 3; r++) for (let s = 0; s < 8; s++) {
          const wv = Math.min(1, cells[r * 8 + s] / (beans * 1.2));
          g.fillStyle = U.rgb(U.mix([150, 100, 60], [55, 32, 18], wv));
          g.beginPath(); g.arc(C.x, C.y, rr[r][1] * BED + (r === 2 ? 1 : 0.5), s / 8 * TAU, (s + 1) / 8 * TAU); g.arc(C.x, C.y, rr[r][0] * BED, (s + 1) / 8 * TAU, s / 8 * TAU, true); g.closePath(); g.fill();
        }
        // 悶蒸隆起
        if (bloomEnd != null && bloomDur == null) { const k = Math.min(1, (gt - bloomEnd) / 10); const bg2 = g.createRadialGradient(C.x - 20, C.y - 20, 5, C.x, C.y, BED); bg2.addColorStop(0, `rgba(190,140,90,${0.35 * k})`); bg2.addColorStop(1, 'rgba(190,140,90,0)'); g.fillStyle = bg2; g.beginPath(); g.arc(C.x, C.y, BED, 0, TAU); g.fill(); }
        // 水面
        if (level > 0) {
          const lr = BED + Math.min(1, level / 170) * (PAPER - BED + 8);
          g.fillStyle = `rgba(110,60,25,${Math.min(0.6, level / 200)})`; g.beginPath(); g.arc(C.x, C.y, lr, 0, TAU); g.fill();
          g.fillStyle = `rgba(230,190,140,${foam * 0.5})`; g.beginPath(); g.arc(C.x + Math.sin(t) * 6, C.y + Math.cos(t * 0.8) * 6, BED * 0.55, 0, TAU); g.fill();
          g.fillStyle = 'rgba(255,255,255,.15)'; g.beginPath(); g.ellipse(C.x - 40, C.y - 50, 50, 14, -0.5, 0, TAU); g.fill();
        }
        g.strokeStyle = 'rgba(255,223,106,.35)'; g.setLineDash([5, 6]); g.lineWidth = 2; g.beginPath(); g.arc(C.x, C.y, BED * 1.06, 0, TAU); g.stroke(); g.setLineDash([]);
        // 壺嘴
        const px = E.P.x, py = E.P.y;
        if (pouring) {
          g.strokeStyle = 'rgba(200,230,255,.85)'; g.lineWidth = 4; g.beginPath(); g.moveTo(px + 60, py - 90); g.quadraticCurveTo(px + 20, py - 70, px, py); g.stroke();
          g.fillStyle = 'rgba(255,255,255,.5)'; g.beginPath(); g.arc(px, py, 8 + Math.sin(t * 30) * 2, 0, TAU); g.fill();
        }
        if (phase === 'brew') {
          g.lineCap = 'round';
          g.strokeStyle = '#8f969d'; g.lineWidth = 10; g.beginPath(); g.moveTo(px + 160, py - 120); g.quadraticCurveTo(px + 100, py - 136, px + 70, py - 104); g.stroke();
          g.lineWidth = 6.5; g.beginPath(); g.moveTo(px + 70, py - 104); g.quadraticCurveTo(px + 60, py - 94, px + 58, py - 86); g.stroke();
          g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(px + 156, py - 124); g.quadraticCurveTo(px + 100, py - 140, px + 70, py - 108); g.stroke();
          g.strokeStyle = '#2a2a2a'; g.lineWidth = 12; g.beginPath(); g.arc(px + 215, py - 110, 66, -0.6, 0.6); g.stroke();
          const kb = g.createRadialGradient(px + 195, py - 128, 6, px + 210, py - 110, 58); kb.addColorStop(0, '#f6f7f8'); kb.addColorStop(1, '#9aa1a8');
          g.fillStyle = kb; g.beginPath(); g.arc(px + 210, py - 110, 56, 0, TAU); g.fill();
          g.strokeStyle = 'rgba(0,0,0,.2)'; g.lineWidth = 1.5; g.beginPath(); g.arc(px + 210, py - 110, 40, 0, TAU); g.stroke();
          g.fillStyle = '#1e1e1e'; g.beginPath(); g.arc(px + 210, py - 110, 9, 0, TAU); g.fill();
          g.fillStyle = '#fbfbf6'; g.beginPath(); g.arc(px + 232, py - 126, 8, 0, TAU); g.fill(); g.strokeStyle = '#d9483b'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(px + 232, py - 126); g.lineTo(px + 236, py - 131); g.stroke();
        }
        if (firstT == null) U.text(g, '按住畫面＝注水', C.x, C.y + RIM + 30, { size: 16, color: '#fff', stroke: 'rgba(0,0,0,.4)', sw: 4 });
      }

      /* ================= 6. 品嚐 ================= */
      let taste = null, dotK = 0;
      function startTaste() {
        phase = 'taste';
        let Ex = (gset - 6) * 0.06 + ((T0 || 85) - 91) * 0.015 + (brewTime - 150) / 60 * 0.1;
        Ex += bloomDur == null ? -0.08 : bloomDur < 20 ? -0.06 : bloomDur > 70 ? -0.03 : 0;
        if (bloomW < beans * 1.2) Ex -= 0.03;
        Ex -= 0.12 * uneven + Math.min(0.1, bypass / 300);
        const rinsed = rinse >= 1;
        let R = poured / Math.max(1, beans);
        if (rinsed && !discarded) R += 1.5;
        const paper = !rinsed;
        const bal = Math.abs(Ex) <= 0.08 ? 1 : Math.abs(Ex) <= 0.16 ? 0.5 : 0;
        const str = R >= 14 && R <= 16.5 ? 0.5 : R >= 13 && R <= 18 ? 0.25 : 0;
        P.taste = bal + str - (paper ? 0.2 : 0);
        const notes = [];
        if (Ex < -0.16) notes.push('尖酸、像沒熟的檸檬——<b>萃取不足</b>（磨太粗、水溫太低或時間太短）');
        else if (Ex < -0.08) notes.push('酸味有點突出，甜感不夠');
        else if (Ex > 0.16) notes.push('苦澀、乾乾的尾韻——<b>過度萃取</b>（磨太細、水溫太高或時間太長）');
        else if (Ex > 0.08) notes.push('有點苦，尾韻偏重');
        else notes.push(U.pick(['明亮的莓果酸、尾韻有焦糖甜感 ✨', '柑橘般的酸甜、乾淨又順口 ✨', '堅果、可可香，甜感很飽滿 ✨']));
        if (R < 13) notes.push('很濃很厚重（水太少）'); else if (R < 14) notes.push('口感偏濃');
        else if (R > 18) notes.push('水水的，味道很淡（水太多）'); else if (R > 16.5) notes.push('口感偏淡');
        if (paper) notes.push('還帶著一點紙味……（濾紙沒先潤濕）');
        if (rinsed && !discarded) notes.push('洗紙水混進咖啡裡，喝起來淡淡的');
        taste = { Ex, R, notes };
        const total = Object.values(P).reduce((a, b) => a + b, 0);
        const stars = U.starsFrom(total, [6.3, 4.8, 3.2]);
        const who = U.pick(Camp.S.npcs).name;
        const react = bal === 1 && str >= 0.25 ? `${who}：「欸這杯好好喝，再幫我沖一杯！」` : Ex < -0.08 ? `${who}：「嗯…有點酸耶」` : Ex > 0.08 ? `${who}：「好苦，我加點糖好了」` : `${who}：「還不錯喝～」`;
        Camp.S.flags.coffee = stars; Camp.save();
        Sfx.win();
        api.after(2.6, () => api.end({ stars, lines: lines.concat(['☕ ' + notes.join('；'), react]), tip: '咖啡偏酸：磨細一點、水溫高一點、注水慢一點；偏苦：磨粗一點、水溫低一點、縮短時間。每次只改一個變數，才知道是哪個造成的。', delay: 0 }));
      }
      function drawTaste(g, t) {
        bg(g, t);
        // 杯子
        g.fillStyle = 'rgba(0,0,0,.25)'; g.beginPath(); g.ellipse(250, 470, 110, 16, 0, 0, TAU); g.fill();
        g.fillStyle = '#f2efe8'; U.rr(g, 160, 330, 180, 140, 26); g.fill();
        g.strokeStyle = '#f2efe8'; g.lineWidth = 16; g.beginPath(); g.arc(345, 395, 32, -1.2, 1.2); g.stroke();
        const strong = taste ? U.clamp((18 - taste.R) / 6, 0, 1) : 0.5;
        g.fillStyle = U.rgb(U.mix([170, 110, 60], [60, 32, 15], strong)); g.beginPath(); g.ellipse(250, 340, 80, 14, 0, 0, TAU); g.fill();
        steam(g, 250, 315, t, 0.45);
        // 風味圖
        const x0 = 470, y0 = 120, w = 420, h = 320;
        g.fillStyle = 'rgba(20,16,12,.72)'; U.rr(g, x0 - 20, y0 - 30, w + 40, h + 70, 16); g.fill();
        g.strokeStyle = 'rgba(255,255,255,.3)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x0, y0 + h / 2); g.lineTo(x0 + w, y0 + h / 2); g.moveTo(x0 + w / 2, y0); g.lineTo(x0 + w / 2, y0 + h); g.stroke();
        g.fillStyle = 'rgba(120,255,140,.18)'; g.fillRect(x0 + w / 2 - 42, y0 + h / 2 - 50, 84, 100);
        U.text(g, '酸 · 萃取不足', x0 + 60, y0 + h / 2 + 18, { size: 13, color: '#ffe27a' });
        U.text(g, '苦 · 過度萃取', x0 + w - 60, y0 + h / 2 + 18, { size: 13, color: '#ffb070' });
        U.text(g, '濃', x0 + w / 2 + 16, y0 + 12, { size: 13, color: '#ddd' });
        U.text(g, '淡', x0 + w / 2 + 16, y0 + h - 10, { size: 13, color: '#ddd' });
        U.text(g, '風味圖', x0 + w / 2, y0 - 12, { size: 15, color: '#fff' });
        if (taste) {
          dotK = Math.min(1, dotK + 0.02);
          const ex = U.clamp(taste.Ex / 0.35, -1, 1), sy = U.clamp((taste.R - 15) / 4, -1, 1);
          const dx = x0 + w / 2 + ex * (w / 2 - 20) * dotK, dy = y0 + h / 2 + sy * (h / 2 - 20) * dotK;
          g.fillStyle = '#fff'; g.beginPath(); g.arc(dx, dy, 11, 0, TAU); g.fill(); g.fillStyle = '#c85a1c'; g.beginPath(); g.arc(dx, dy, 7, 0, TAU); g.fill();
          U.text(g, '你的咖啡', dx, dy - 22, { size: 13, color: '#fff' });
          U.text(g, `粉水比 1:${taste.R.toFixed(1)}`, x0 + w / 2, y0 + h + 24, { size: 14, color: '#ddd' });
        }
      }

      /* ================= 迴圈 ================= */
      const E = api.engine({
        update(dt, t) {
          if (phase === 'weigh') api.hud('⚖️ 秤豆');
          else if (phase === 'grind') api.hud(`⚙️ 磨豆 ${U.meter('', turned / (TAU * 10), '#c48a4a', null, 7)}`);
          else if (phase === 'boil') updateBoil(dt);
          else if (phase === 'filter') updateFilter(dt);
          else if (phase === 'brew' || phase === 'brewDone') updateBrew(dt, t);
          else if (phase === 'taste') api.hud('☕ 品嚐');
        },
        draw(g, t) {
          if (phase.startsWith('weigh')) drawWeigh(g, t);
          else if (phase.startsWith('grind')) drawGrind(g, t);
          else if (phase.startsWith('boil')) drawBoil(g, t);
          else if (phase.startsWith('filter')) drawFilter(g, t);
          else if (phase.startsWith('brew')) drawBrew(g, t);
          else drawTaste(g, t);
        },
        down(x, y) {
          if (phase === 'grind') { lastA = null; crank(x, y); }
          else if (phase === 'filter' && !placed) foldAt(x, y);
          else if (phase === 'brew') pourStart();
        },
        move(x, y) { if (phase === 'grind' && E.P.down) crank(x, y); },
        up() { lastA = null; if (phase === 'brew') pourEnd(); },
      });
      api.on(window, 'keydown', e => { if (e.code === 'Space') e.preventDefault(); });
      api.dbg = () => ({ phase, beans, tared, turned, gset, temp, gas, lit, folds, rinse, serverW, powder, taps, poured, level, gt, bloomEnd, bloomDur, target: target(), cells });
      startWeigh();
    },
  });
})();
