/* 生火：堆柴 → 留通風口 → 打火棒 → 吹氣養火 */
(function () {
  const { U, D, Sfx, W, H } = Camp;
  const TAU = U.TAU;

  Camp.register({
    id: 'fire', title: '生火', icon: '🔥', group: 0, ambient: 'dusk',
    how: [
      '<b>堆柴</b>：照順序放「火種 → 細柴 → 粗柴」，搭成圓錐形',
      '<b>通風口</b>：看風從哪邊來，把開口留在迎風面',
      '<b>安全檢查</b>：點火前勾選該做的事（小心陷阱選項）',
      '<b>打火棒</b>：沿著打火棒<b>快速用力</b>往下刮，火花落到火種上',
      '<b>養火</b>：按住吹氣（空白鍵也行），火勢夠大時再加柴；太早加會把火悶熄',
    ],
    tip: '火需要三樣東西：燃料、溫度、氧氣（火三角）。柴堆得太密、太早丟粗柴，都會讓氧氣不夠，火就只會冒煙。',
    start(api) {
      let phase = 'build';
      const C = { x: 480, y: 438 };
      const placed = { tinder: 0, kind: 0, fuel: 0 };
      const NEED = { tinder: 1, kind: 4, fuel: 3 };
      const ORDER = ['tinder', 'kind', 'fuel'];
      let buildMist = 0, opening = 0, openRight = false, wind = U.pick([-1, 1]);
      let heat = 0, sparkT = 0, lighter = false, rodStroke = null, lighterBtn = null;
      let F = 0, B = 100, stage = 0, blowing = false, blowFails = 0, smother = 0, gustT = 6, igniteT = 0, cough = 0;
      const TH = [35, 50, 62];
      const tq = Camp.S.flags.tinderQ || 0.8;
      const fuelQ = Camp.S.flags.fuel == null ? 0.8 : Camp.S.flags.fuel;
      let smokeT = 0;
      const lines = [];

      /* ---------- 堆柴 ---------- */
      const trayBtns = {
        tinder: api.btn('', 270, 555, { onClick: () => place('tinder') }),
        kind: api.btn('', 480, 555, { onClick: () => place('kind') }),
        fuel: api.btn('', 690, 555, { onClick: () => place('fuel') }),
      };
      function refreshTray() {
        trayBtns.tinder.innerHTML = `🌾 火種 ×${NEED.tinder - placed.tinder}`;
        trayBtns.kind.innerHTML = `🥢 細柴 ×${NEED.kind - placed.kind}`;
        trayBtns.fuel.innerHTML = `🪵 粗柴 ×${NEED.fuel - placed.fuel}`;
        for (const k of ORDER) trayBtns[k].disabled = placed[k] >= NEED[k];
      }
      refreshTray();
      const buildLbl = api.label('照順序把柴堆成圓錐形', W / 2, 90, 1.2);
      function place(k) {
        if (phase !== 'build') return;
        const first = ORDER.find(o => placed[o] < NEED[o]);
        if (k !== first) {
          buildMist++; Sfx.bad(); E.shake(4);
          E.float(k === 'fuel' ? '粗柴先放會壓住火種！' : '要先放火種，再放細柴', W / 2, 240, '#ffb3a3', 24);
          return;
        }
        placed[k]++; Sfx.snap(); E.burst(C.x, C.y - 20, { n: 5, color: '#c9a060', speed: 100, size: 3 });
        refreshTray();
        if (ORDER.every(o => placed[o] >= NEED[o])) {
          Object.values(trayBtns).forEach(b => b.remove()); buildLbl.remove();
          lines.push(buildMist ? `堆柴：放錯順序 ${buildMist} 次` : '堆柴：順序正確 ✓');
          api.after(0.5, startWind);
        }
      }
      function drawStructure(g, t) {
        const gap = s => phase !== 'build' && opening && ((s < 0) !== openRight); // 開口那一側
        // 粗柴
        const fuelB = [[-78, 6], [78, 6], [0, -10]];
        for (let i = 0; i < placed.fuel; i++) {
          const [bx, by] = fuelB[i];
          if (gap(bx) && i < 2) continue;
          g.strokeStyle = '#6e4626'; g.lineWidth = 15; g.lineCap = 'round';
          g.beginPath(); g.moveTo(C.x + bx, C.y + by); g.lineTo(C.x + bx * 0.12, C.y - 138); g.stroke();
          g.strokeStyle = 'rgba(255,255,255,.12)'; g.lineWidth = 4; g.beginPath(); g.moveTo(C.x + bx - 4, C.y + by); g.lineTo(C.x + bx * 0.12 - 4, C.y - 138); g.stroke();
        }
        // 細柴
        const kindB = [[-50, 4], [50, 4], [-26, 10], [26, 10]];
        for (let i = 0; i < placed.kind; i++) {
          const [bx, by] = kindB[i];
          if (gap(bx) && Math.abs(bx) > 40) continue;
          g.strokeStyle = '#9a6a3a'; g.lineWidth = 6; g.lineCap = 'round';
          g.beginPath(); g.moveTo(C.x + bx, C.y + by); g.lineTo(C.x + bx * 0.1, C.y - 100); g.stroke();
        }
        // 火種
        if (placed.tinder) {
          g.fillStyle = '#d9b25a'; g.beginPath(); g.ellipse(C.x, C.y - 6, 30, 16, 0, 0, TAU); g.fill();
          g.strokeStyle = '#f0d58a'; g.lineWidth = 2;
          for (let i = -4; i <= 4; i++) { g.beginPath(); g.moveTo(C.x + i * 5, C.y); g.quadraticCurveTo(C.x + i * 7, C.y - 14, C.x + i * 9, C.y - 22); g.stroke(); }
          g.fillStyle = '#f3dca8'; g.beginPath(); g.ellipse(C.x + 6, C.y - 10, 12, 6, 0.4, 0, TAU); g.fill();
        }
        if (phase !== 'build' && opening) {
          const sx = openRight ? 1 : -1;
          g.fillStyle = 'rgba(20,10,5,.55)'; g.beginPath(); g.moveTo(C.x + sx * 22, C.y + 8); g.lineTo(C.x + sx * 70, C.y + 8); g.lineTo(C.x + sx * 22, C.y - 60); g.closePath(); g.fill();
        }
      }

      /* ---------- 通風口 ---------- */
      let windBtns = [];
      function startWind() {
        phase = 'wind';
        windBtns = [
          api.label('風從哪裡來？通風口要開在哪一邊？', W / 2, 90, 1.2),
          api.btn('⬅ 開在左邊', 330, 555, { onClick: () => chooseOpen(false) }),
          api.btn('開在右邊 ➡', 630, 555, { onClick: () => chooseOpen(true) }),
        ];
      }
      function chooseOpen(right) {
        if (phase !== 'wind') return;
        windBtns.forEach(b => b.remove());
        openRight = right; opening = 1;
        const correct = (wind > 0 && !right) || (wind < 0 && right); // wind>0 = 從左往右吹
        if (correct) { Sfx.good(); lines.push('通風口：開在迎風面 ✓'); api.msg('✅ 對！開口朝著風來的方向，<br>風會把氧氣直接送進火種。', '點火前檢查', startCheck); }
        else { Sfx.bad(); lines.push('通風口：開反了 ✗'); api.msg('😮‍💨 開口背對風，<br>風吹不進去，火種會缺氧。<br>（等等養火會比較辛苦）', '點火前檢查', startCheck); }
        opening = correct ? 1 : 2;
      }

      /* ---------- 點火前安全檢查 ---------- */
      let safety = 0;
      function startCheck() {
        phase = 'check';
        const items = U.shuffle([
          ['旁邊準備一桶水', true], ['火堆離帳篷、天幕至少 3 公尺', true], ['確認營區允許生火', true], ['長頭髮綁起來、袖子捲好', true],
          ['倒一點汽油，比較好點燃', false], ['把火堆搭在樹枝底下擋風', false],
        ]);
        const box = api.el('div', 'msgbox', `<div class="mb-text"><b>🧯 點火前安全檢查</b><br>勾選所有<b>應該做</b>的事：</div>
          <div class="checklist">${items.map((it, i) => `<label data-i="${i}"><input type="checkbox"> ${it[0]}</label>`).join('')}</div>
          <div class="row"><button class="btn primary">確認 ✓</button></div>`);
        const btn = box.querySelector('button');
        btn.onclick = () => {
          if (btn.dataset.done) { box.remove(); startSpark(); return; }
          let good = 0, bad = 0, missed = [], wrong = [];
          box.querySelectorAll('label').forEach(l => {
            const it = items[+l.dataset.i], on = l.querySelector('input').checked;
            l.querySelector('input').disabled = true;
            if (it[1]) { if (on) good++; else missed.push(it[0]); l.classList.add('good'); }
            else { if (on) { bad++; wrong.push(it[0]); l.classList.add('bad'); } }
          });
          safety = U.clamp((good - bad * 1.5) / 4, 0, 1);
          lines.push(safety >= 1 ? '安全檢查：全部做到 ✓' : `安全檢查：${wrong.length ? `選了危險的「${wrong.join('、')}」` : ''}${wrong.length && missed.length ? '；' : ''}${missed.length ? `漏了「${missed.join('、')}」` : ''}`);
          if (wrong.length) { Sfx.bad(); box.querySelector('.mb-text').innerHTML = '<b>⚠️ 有危險動作！</b><br>汽油會瞬間爆燃；火堆上方的樹枝會被點著。<br>綠色是該做的事：'; }
          else if (missed.length) { Sfx.tick(); box.querySelector('.mb-text').innerHTML = '<b>差一點！</b>綠色的都是點火前該做的：'; }
          else { Sfx.good(); box.querySelector('.mb-text').innerHTML = '<b>✅ 全部正確！</b>安全第一，可以點火了。'; }
          btn.dataset.done = 1; btn.textContent = '拿打火棒 ▶';
        };
      }

      /* ---------- 打火棒 ---------- */
      const R0 = { x: 300, y: 240 }, R1 = { x: 452, y: 405 };
      const RL = U.dist(R0.x, R0.y, R1.x, R1.y);
      let sparkLbl;
      function startSpark() {
        phase = 'spark'; sparkT = 0; heat = 0;
        sparkLbl = api.label('沿著打火棒快速往下刮！', W / 2, 90, 1.2);
      }
      function sparkDown(x, y) {
        const p = U.proj(x, y, R0.x, R0.y, R1.x, R1.y);
        if (Math.abs(p.d) > 50 || p.t < -0.1 || p.t > 0.75) return;
        rodStroke = { t0: Math.max(0, p.t), tMax: Math.max(0, p.t), time: 0 };
      }
      function sparkMove(x, y) {
        if (!rodStroke) return;
        const p = U.proj(x, y, R0.x, R0.y, R1.x, R1.y);
        if (p.t > rodStroke.tMax) rodStroke.tMax = p.t;
        if (p.t >= 1.02) sparkUp();
      }
      function sparkUp() {
        if (!rodStroke) return;
        const s = rodStroke; rodStroke = null;
        const len = Math.min(1.02, s.tMax) - s.t0;
        if (len < 0.3) { E.float('刮長一點！', R1.x + 80, R1.y - 80, '#fff', 20); return; }
        const speed = len * RL / Math.max(0.04, s.time);
        if (speed >= 650) {
          heat += 13 * tq * U.rand(0.8, 1.2) * Math.min(1.4, speed / 900);
          E.burst(R1.x + 6, R1.y + 6, { n: 34, color: '#ffd27a', speed: 420, angle: 1.0, spread: 0.7, shape: 'spark', size: 2, grav: 700, life: 0.5 });
          E.burst(R1.x + 6, R1.y + 6, { n: 10, color: '#fff6d0', speed: 300, angle: 1.0, spread: 0.6, shape: 'spark', size: 1.5, grav: 700, life: 0.4 });
          Sfx.spark();
        } else if (speed >= 300) {
          heat += 3; E.burst(R1.x + 6, R1.y + 6, { n: 6, color: '#ffd27a', speed: 220, angle: 1.0, spread: 0.6, shape: 'spark', size: 1.5, grav: 700, life: 0.35 });
          Sfx.noise(0.08, 0.1, 5000, 'highpass'); E.float('再快一點、用力一點！', R1.x + 120, R1.y - 90, '#fff', 19);
        } else { Sfx.tick(); E.float('太慢了，沒有火花', R1.x + 120, R1.y - 90, '#fff', 19); }
      }
      function ignite(byLighter) {
        if (phase !== 'spark') return;
        phase = 'ignite'; lighter = byLighter; igniteT = 0;
        if (sparkLbl) sparkLbl.remove(); if (lighterBtn) lighterBtn.remove();
        lines.push(byLighter ? '點火：最後掏出打火機 😅' : `點火：打火棒 ${sparkT.toFixed(1)} 秒點著 ✓`);
        Sfx.whoosh(); E.float(byLighter ? '啪嚓～打火機點著了' : '火種著了！', C.x, C.y - 120, '#ffe27a', 28);
        F = 22; api.after(1.0, startBlow);
      }
      function drawRod(g) {
        Camp.Gear.ferro(g, R0.x, R0.y, R1.x, R1.y);
        const ra = Math.atan2(R1.y - R0.y, R1.x - R0.x);
        if (rodStroke) Camp.Gear.striker(g, E.P.x, E.P.y, ra + Math.PI / 2, 1.3);
        else Camp.Gear.striker(g, 620, 300, -0.4, 1.3);
      }

      /* ---------- 養火 ---------- */
      let blowBtn, addBtn;
      function startBlow() {
        phase = 'blow'; F = 22; stage = 0; B = 100;
        blowBtn = api.btn('🌬️ 按住吹氣', 360, 552, { cls: 'blue big', onDown: () => { blowing = true; }, onUp: () => { blowing = false; } });
        addBtn = api.btn('', 620, 552, { cls: 'big', onClick: () => addWood() });
        refreshAdd();
        api.toast('輕輕吹氣讓火變大，火勢夠了再加柴');
      }
      function refreshAdd() {
        if (!addBtn) return;
        addBtn.innerHTML = stage < 2 ? '🥢 加細柴' : '🪵 加粗柴';
        addBtn.classList.toggle('glow', stage < 3 && F >= TH[stage]);
        addBtn.classList.toggle('primary', stage < 3 && F >= TH[stage]);
      }
      function addWood() {
        if (phase !== 'blow' || stage >= 3) return;
        if (F >= TH[stage]) {
          stage++; F -= 12; Sfx.crackle(); Sfx.snap();
          E.burst(C.x, C.y - 40, { n: 18, color: '#ffc23a', speed: 220, shape: 'spark', size: 2, angle: -Math.PI / 2, spread: 0.9, grav: -50, life: 0.7 });
          E.float(stage < 3 ? `加柴 ✓（${stage}/3）` : '粗柴放上去了！', C.x, C.y - 150, '#ffe27a', 24);
        } else {
          smother++; F -= 22; Sfx.bad();
          for (let i = 0; i < 6; i++) E.burst(C.x + U.rand(-20, 20), C.y - 30, { n: 1, color: '#9a9a9a', speed: 40, angle: -Math.PI / 2, spread: 0.4, grav: -40, shape: 'smoke', size: 14, life: 2 });
          E.float('太早加柴，火被悶住了！', C.x, C.y - 150, '#ffb3a3', 24);
        }
        refreshAdd();
      }
      function updateBlow(dt) {
        const decayMul = (1.25 - 0.45 * fuelQ) * (opening === 2 ? 1.3 : 1);
        if (cough > 0) cough -= dt;
        if (blowing && B > 0 && cough <= 0) {
          F += (17 + stage * 3) * dt; B -= 42 * dt;
          if (B <= 0) { B = 0; cough = 1.0; Sfx.bad(); E.float('喘不過氣…換口氣', 360, 470, '#fff', 20); }
          if (Math.random() < dt * 8) E.burst(C.x + (openRight ? 60 : -60), C.y - 20, { n: 1, color: 'rgba(220,240,255,.8)', speed: 160, angle: openRight ? Math.PI : 0, spread: 0.2, grav: 0, size: 3, life: 0.4 });
        } else {
          B = Math.min(100, B + 55 * dt);
        }
        F -= (7 / (1 + stage * 0.7)) * decayMul * dt;
        gustT -= dt;
        if (gustT <= 0) {
          gustT = U.rand(6, 9);
          if (stage < 3) {
            F -= opening === 2 ? 14 : 7; Sfx.whoosh(); api.toast('一陣風吹過來！');
            for (let i = 0; i < 6; i++) E.burst(wind > 0 ? -10 : W + 10, U.rand(250, 450), { n: 1, color: U.pick(['#c9a23a', '#a86b2a']), speed: 450, angle: wind > 0 ? 0 : Math.PI, spread: 0.2, grav: 30, shape: 'leaf', size: 6, life: 2.2 });
          }
        }
        F = U.clamp(F, 0, 100);
        smokeT -= dt;
        if (smokeT <= 0 && F < 40) { smokeT = 0.18; E.burst(C.x + U.rand(-15, 15), C.y - 30, { n: 1, color: '#a0a0a0', speed: 30, angle: -Math.PI / 2, spread: 0.3, grav: -30, shape: 'smoke', size: 10, life: 2 }); }
        if (F <= 0) {
          blowFails++; Sfx.bad();
          if (blowFails >= 3) { finish(false); return; }
          F = 20; stage = Math.max(0, stage - 1);
          E.float(`火熄了…用剩下的火種再試一次（${blowFails}/3）`, C.x, C.y - 160, '#ffb3a3', 22);
        }
        if (stage >= 3 && F >= 70) { finish(true); return; }
        refreshAdd();
        api.hud(`${U.meter('火勢', F / 100, F > 60 ? '#e8742a' : '#f2b632', null, 7)} ${U.meter('呼吸', B / 100, cough > 0 ? '#d9483b' : '#7cc4ff', null, 5)} <span>柴 ${stage}/3</span>`);
      }
      function finish(ok) {
        if (phase === 'done') return;
        phase = 'done'; blowing = false;
        if (blowBtn) blowBtn.remove(); if (addBtn) addBtn.remove();
        lines.push(ok ? `養火：${blowFails ? `熄了 ${blowFails} 次才成功` : '一次就養起來 ✓'}${smother ? `，悶到火 ${smother} 次` : ''}` : '養火：火一直起不來，最後跟隔壁營位借了火……');
        let pts = Math.max(0, 1 - 0.25 * buildMist) + (opening === 1 ? 1 : 0) + safety;
        pts += lighter ? 0.2 : sparkT <= 8 ? 1 : sparkT <= 14 ? 0.7 : 0.5;
        if (ok) pts += Math.max(0, (blowFails === 0 ? 1.5 : blowFails === 1 ? 1 : 0.6) - 0.15 * smother);
        const stars = ok ? U.starsFrom(pts, [4.8, 3.6, 2.0]) : Math.min(1, U.starsFrom(pts, [4.8, 3.6, 2.0]));
        Camp.S.flags.fire = stars; Camp.save();
        if (ok) { Sfx.win(); E.float('🔥 火生起來了！', C.x, 140, '#ffe27a', 34); }
        api.end({ stars, lines, tip: '生火前先確認營區是否允許明火、使用既有的火圈或焚火台，旁邊準備一桶水；離開前一定要完全熄滅。', delay: 1500 });
      }

      /* ---------- 繪圖 ---------- */
      const stars = D.makeStars(60, 250, 9);
      const E = api.engine({
        update(dt, t) {
          if (phase === 'spark') {
            sparkT += dt; heat = Math.max(0, heat - 10 * dt);
            if (rodStroke) rodStroke.time += dt;
            if (heat > 45 && Math.random() < dt * 10) E.burst(C.x + U.rand(-10, 10), C.y - 15, { n: 1, color: '#bdbdbd', speed: 25, angle: -Math.PI / 2, spread: 0.3, grav: -25, shape: 'smoke', size: 6, life: 1.5 });
            if (heat >= 100) ignite(false);
            if (sparkT > 12 && !lighterBtn && phase === 'spark') lighterBtn = api.btn('🔥 算了，用打火機', 820, 552, { cls: 'dark sm', onClick: () => ignite(true) });
            api.hud(`⏱ ${sparkT.toFixed(1)}s ${U.meter('火種溫度', heat / 100, heat > 70 ? '#e8742a' : '#f2b632', null, 8)}`);
          } else if (phase === 'blow') updateBlow(dt);
          else if (phase === 'build') api.hud('堆柴');
          else if (phase === 'wind') api.hud('留通風口');
          else if (phase === 'check') api.hud('🧯 安全檢查');
          if (phase === 'ignite') { igniteT += dt; F = Math.min(30, F + dt * 6); }
        },
        draw(g, t) {
          D.sky(g, '#3d4a7a', '#e59a63', 400);
          D.stars(g, stars, 0.5, t);
          D.mountains(g, 330, 90, '#4a4f6a', 1.1);
          D.mountains(g, 380, 60, '#3b4a45', 2.3, 1.3);
          g.fillStyle = '#4a5a35'; g.fillRect(0, 380, W, H - 380);
          for (const p of [[60, 400, 130], [140, 410, 90], [870, 395, 140], [930, 410, 90]]) D.pine(g, p[0], p[1], p[2], '#25402c');
          // 風
          if (phase === 'wind' || phase === 'build') {
            g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 3; g.lineCap = 'round';
            for (let i = 0; i < 7; i++) {
              const y = 150 + i * 45, sp = 380, off = ((t * sp + i * 173) % (W + 300)) - 150;
              const x = wind > 0 ? off : W - off;
              g.beginPath(); g.moveTo(x, y); g.lineTo(x - wind * 70, y); g.stroke();
            }
            if (phase === 'wind') {
              U.text(g, wind > 0 ? '風 ➡➡➡' : '⬅⬅⬅ 風', wind > 0 ? 150 : W - 150, 160, { size: 30, color: '#fff', stroke: 'rgba(0,0,0,.4)' });
            }
          }
          D.pitBack(g, C.x, C.y + 10, 1.25);
          g.fillStyle = '#2f2620'; g.beginPath(); g.ellipse(C.x, C.y + 10, 96, 22, 0, 0, TAU); g.fill();
          // 火焰／火種發光
          const k = phase === 'ignite' || phase === 'blow' || phase === 'done' ? (0.25 + 0.75 * F / 100) * (0.55 + stage * 0.17) : 0;
          if (phase === 'spark' && heat > 0) {
            g.fillStyle = `rgba(255,120,40,${heat / 160})`; g.beginPath(); g.ellipse(C.x, C.y - 8, 28 * heat / 100 + 6, 12, 0, 0, TAU); g.fill();
          }
          drawStructure(g, t);
          if (k > 0) D.fire(g, C.x, C.y, 1.15, t, k);
          if (phase === 'blow' && F < 35) { g.fillStyle = `rgba(255,110,30,${0.4 + 0.3 * Math.sin(t * 6)})`; g.beginPath(); g.ellipse(C.x, C.y - 6, 22, 9, 0, 0, TAU); g.fill(); }
          D.pit(g, C.x, C.y + 10, 1.25, false);
          if (phase === 'spark') drawRod(g);
          if (phase === 'blow') {
            const th = stage < 3 ? TH[stage] : 70;
            U.text(g, stage < 3 ? `火勢到 ${th} 就可以加柴` : '火勢到 70 就成功了！', W / 2, 90, { size: 20, color: '#fff', stroke: 'rgba(0,0,0,.45)', sw: 4 });
            const x0 = 330, y0 = 115, w = 300;
            g.fillStyle = 'rgba(0,0,0,.4)'; U.rr(g, x0 - 4, y0 - 4, w + 8, 22, 8); g.fill();
            g.fillStyle = F >= th ? '#e8742a' : '#f2b632'; g.fillRect(x0, y0, w * F / 100, 14);
            g.fillStyle = '#fff'; g.fillRect(x0 + w * th / 100 - 1.5, y0 - 6, 3, 26);
          }
        },
        down(x, y) { if (phase === 'spark') sparkDown(x, y); },
        move(x, y) { if (phase === 'spark') sparkMove(x, y); },
        up() { if (phase === 'spark') sparkUp(); },
      });
      api.on(window, 'keydown', e => {
        if (e.code === 'Space') { e.preventDefault(); if (phase === 'blow') blowing = true; }
        if ((e.code === 'Enter' || e.code === 'KeyA') && phase === 'blow' && !e.repeat) addWood();
      });
      api.on(window, 'keyup', e => { if (e.code === 'Space') blowing = false; });
    },
  });
})();
