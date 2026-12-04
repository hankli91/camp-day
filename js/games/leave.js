/* 收營：熄火（澆水・攪拌・觸摸）＋ 垃圾分類・無痕山林 */
(function () {
  const { U, D, Sfx, W, H } = Camp;
  const TAU = U.TAU;

  const BINS = [
    { name: '♻️ 資源回收', col: '#3f7fb5' },
    { name: '🗑️ 一般垃圾', col: '#6b6b6b' },
    { name: '🍂 廚餘', col: '#5a8f4e' },
    { name: '🎒 裝備袋', col: '#b5733f' },
  ];
  const ITEMS = [
    ['can', '啤酒罐', 0, 3], ['bottle', '寶特瓶', 0, 2], ['cap', '鐵瓶蓋', 0, 2],
    ['skewer', '竹籤', 1, 3], ['tissue', '衛生紙', 1, 2], ['bag', '沾醬塑膠袋', 1, 1],
    ['cob', '玉米梗', 2, 1], ['peel', '橘子皮', 2, 1],
    ['stake', '營釘', 3, 1],
    ['leaf', '落葉', -1, 3], ['cone', '松果', -1, 2], ['stone', '石頭', -1, 2],
  ];

  Camp.register({
    id: 'leave', title: '收營・無痕山林', icon: '🧹', group: 3, ambient: 'day',
    how: [
      '<b>熄火</b>：按住倒水、在火堆上拖曳攪拌，把底下的餘燼翻出來再澆',
      '覺得熄了就用「手背測溫」確認；太早摸會燙到',
      '<b>收帳篷</b>：先抖掉露水、對折，再從正確的那一端捲起來',
      '<b>收垃圾</b>：把垃圾拖進正確的桶子分類，忘記收的營釘放回裝備袋',
      '落葉、松果、石頭是大自然的一部分，留在原地！',
    ],
    tip: '熄火口訣「澆、攪、摸」：澆水把火澆熄、攪拌把底下的餘燼翻出來再澆一次、用手背靠近感覺溫度，完全冷了才能離開。',
    start(api) {
      let phase = 'fire';
      const PIT = { x: 480, y: 360, rx: 190, ry: 72 };
      let Sv = 55, Bv = 65, water = 100, refill = 0, pouring = false, burns = 0, checks = 0, fireT = 0, steamT = 0, sizzleT = 0;
      const coals = []; { const r = U.seeded(42); for (let i = 0; i < 40; i++) { const a = r() * TAU, d = Math.sqrt(r()); coals.push({ x: Math.cos(a) * d * 150, y: Math.sin(a) * d * 52, r: 8 + r() * 12, ph: r() * 6, deep: r() < 0.5 }); } }
      const lines = [];
      let stirLast = null, stirFx = 0;

      const pourBtn = api.btn('💧 按住倒水', 250, 552, { cls: 'blue big', onDown: () => { pouring = true; }, onUp: () => { pouring = false; } });
      const feelBtn = api.btn('✋ 手背測溫', 710, 552, { cls: 'big', onClick: () => feel() });
      let refillBtn = null;
      api.label('在火堆上拖曳＝用樹枝攪拌', W / 2, 552, 0.95);

      function feel() {
        if (phase !== 'fire') return;
        if (Sv > 35) { burns++; Sfx.ouch(); E.shake(8); E.float('好燙！差點燙傷', PIT.x, PIT.y - 110, '#ffb3a3', 26); return; }
        if (Sv + Bv > 8) { checks++; Sfx.bad(); E.float(Bv > Sv ? '還溫溫的…底下還有餘燼，攪一攪' : '還有溫度，再澆一點', PIT.x, PIT.y - 110, '#ffd0a0', 22); return; }
        Sfx.win(); E.float('✓ 完全冷了！', PIT.x, PIT.y - 110, '#bfffbf', 30);
        finishFire(true);
      }
      function finishFire(ok) {
        if (phase !== 'fire') return;
        phase = 'fireDone'; pouring = false;
        [pourBtn, feelBtn, refillBtn].forEach(b => b && b.remove());
        api.ui.querySelectorAll('.label').forEach(l => l.remove());
        let p = ok ? 1.6 - 0.3 * burns - 0.15 * checks - (fireT > 30 ? 0.2 : 0) : 0.2;
        firePts = U.clamp(p, 0, 2);
        lines.push(ok ? `熄火：${fireT.toFixed(0)} 秒確實熄滅${burns ? `，燙到 ${burns} 次` : ''}${checks ? `，多摸了 ${checks} 次` : ''}` : '熄火：時間到，營主過來幫忙處理了……');
        api.after(1.2, () => api.msg(ok ? '🔥 → 💧 火完全熄滅了！<br>最後把營地恢復原狀，垃圾分類帶下山。' : '火沒有完全熄滅……<br>先把垃圾收一收吧。', '收帳篷', startPack));
      }
      let firePts = 0;
      function stir(x, y) {
        const dx = (x - PIT.x) / PIT.rx, dy = (y - PIT.y) / PIT.ry;
        if (dx * dx + dy * dy > 1.1) { stirLast = null; return; }
        if (stirLast) {
          const d = U.dist(x, y, stirLast.x, stirLast.y);
          const tr = Math.min(Bv, d * 0.06);
          Bv -= tr; Sv += tr * 0.8;
          stirFx += d;
          if (tr > 0.05 && Math.random() < 0.5) E.burst(x, y, { n: 2, color: '#ffb040', speed: 80, size: 2, angle: -Math.PI / 2, spread: 1, grav: -20, life: 0.5 });
          if (stirFx > 120) { stirFx = 0; Sfx.noise(0.1, 0.08, 900, 'bandpass'); }
        }
        stirLast = { x, y };
      }

      /* ---------- 收帳篷 ---------- */
      let pk = null, packPts = 0;
      function startPack() {
        phase = 'pack';
        const drops = []; for (let i = 0; i < 46; i++) drops.push({ x: U.rand(-240, 240), y: U.rand(-130, 130), r: U.rand(3, 6) });
        pk = { step: 'shake', drops, jig: 0, last: null, folds: 0, h: 300, right: null, prog: 0, sx: null, btns: [] };
        pk.lbl = api.label('外帳沾滿露水，按住<b style="color:#ffe27a">快速左右甩</b>把水抖掉！', W / 2, 78, 1.1);
      }
      function packMove(x, y) {
        if (!pk || !E.P.down) return;
        const now = E.t;
        if (pk.step === 'shake' && pk.last) {
          const d = U.dist(x, y, pk.last.x, pk.last.y), dt = Math.max(0.008, now - pk.last.t), sp = d / dt;
          pk.jig = Math.min(1, pk.jig + d / 300);
          if (sp > 650) {
            let n = Math.min(pk.drops.length, Math.floor(sp * dt / 45) + (Math.random() < 0.5 ? 1 : 0));
            for (let i = 0; i < n; i++) { const dr = pk.drops.pop(); E.burst(480 + dr.x, 300 + dr.y, { n: 3, color: '#9fd4ff', speed: 300, size: 3, grav: 600, life: 0.6 }); }
            if (n && Math.random() < 0.3) Sfx.noise(0.12, 0.08, 1500, 'bandpass');
            if (pk.drops.length < 6) {
              pk.step = 'fold'; Sfx.good(); E.float('✓ 露水抖掉了', W / 2, 160, '#bfffbf', 24);
              pk.lbl.innerHTML = '對折兩次，折成跟收納袋差不多寬';
              pk.btns = [api.btn('📐 對折', W / 2, 552, { cls: 'primary big', onClick: foldPack })];
            }
          }
        }
        if (pk.step === 'roll' && pk.sx != null) {
          const dx = (x - pk.sx) * (pk.right ? 1 : -1);
          if (dx > 0) { pk.prog = Math.min(1, pk.prog + dx / 380); pk.sx = x; if (Math.random() < 0.2) Sfx.noise(0.08, 0.05, 700); }
          if (pk.prog >= 1) finishPack();
        }
        pk.last = { x, y, t: now };
      }
      function foldPack() {
        if (pk.step !== 'fold') return;
        pk.folds++; pk.h = 300 / Math.pow(2, pk.folds); Sfx.noise(0.25, 0.1, 1200);
        if (pk.folds >= 2) {
          pk.btns.forEach(b => b.remove()); pk.step = 'dir';
          pk.lbl.innerHTML = '要從哪一端開始捲？（門在右邊，拉鍊先拉開一點）';
          pk.btns = [
            api.btn('從門口那端開始捲', 300, 552, { onClick: () => pickDir(false) }),
            api.btn('從最遠那端，往門口捲', 660, 552, { onClick: () => pickDir(true) }),
          ];
        }
      }
      function pickDir(ok) {
        pk.btns.forEach(b => b.remove()); pk.right = ok; pk.ok = ok; pk.step = 'roll';
        if (ok) Sfx.good(); else Sfx.tick();
        pk.lbl.innerHTML = `${ok ? '往右（門口）' : '往左'}拖曳，把帳篷捲起來`;
      }
      function finishPack() {
        pk.step = 'done'; pk.lbl.remove();
        packPts = 0.4 + (pk.ok ? 0.6 : 0);
        lines.push(pk.ok ? '收帳：抖乾露水、從遠端往門口捲，空氣都擠出去了 ✓' : '收帳：從門口開始捲，空氣困在裡面鼓成一包 ✗');
        if (pk.ok) { Sfx.win(); E.float('收進收納袋 ✓', W / 2, 200, '#bfffbf', 26); }
        else { Sfx.bad(); E.float('空氣卡在裡面…塞不進收納袋！', W / 2, 200, '#ffb3a3', 24); }
        api.after(1.4, () => api.msg(pk.ok ? '帳篷收好了！<br>最後把垃圾分類帶下山。' : '從門口開始捲，空氣會被困在裡面。<br>要從<b>最遠的那端往門口捲</b>，空氣才擠得出去。<br>最後把垃圾分類帶下山。', '收垃圾', startTrash));
      }
      function drawPack(g, t) {
        g.fillStyle = '#86a85a'; g.fillRect(0, 0, W, H);
        for (const gr of grass) { g.strokeStyle = '#6f9448'; g.lineWidth = 2; g.beginPath(); g.moveTo(gr.x, gr.y); g.lineTo(gr.x - 2, gr.y - gr.s); g.stroke(); }
        if (!pk) return;
        pk.jig = Math.max(0, pk.jig - 0.04);
        const ox = Math.sin(t * 40) * pk.jig * 14, cx = 480 + ox, cy = 300;
        const w = 500, h = pk.h;
        let x0 = cx - w / 2, x1 = cx + w / 2;
        if (pk.step === 'roll' || pk.step === 'done') { const r = pk.prog * (w - 50); if (pk.right) x0 += r; else x1 -= r; }
        if (pk.step !== 'done') {
          g.fillStyle = 'rgba(0,0,0,.2)'; U.rr(g, x0 + 6, cy - h / 2 + 8, x1 - x0, h, 10); g.fill();
          g.fillStyle = '#2f7a5a'; U.rr(g, x0, cy - h / 2, x1 - x0, h, 10); g.fill();
          g.strokeStyle = 'rgba(0,0,0,.2)'; g.lineWidth = 2; for (let i = 1; i <= pk.folds; i++) { g.beginPath(); g.moveTo(x0, cy - h / 2 + h * i / (pk.folds + 1)); g.lineTo(x1, cy - h / 2 + h * i / (pk.folds + 1)); g.stroke(); }
          if (x1 > cx + w / 2 - 30) { g.strokeStyle = '#ddd'; g.lineWidth = 3; g.beginPath(); g.arc(cx + w / 2 - 10, cy, Math.min(60, h / 2 - 6), Math.PI / 2, Math.PI * 1.5); g.stroke(); U.text(g, '門', cx + w / 2 - 40, cy, { size: 14, color: '#fff' }); }
          if (pk.step === 'shake') for (const d of pk.drops) { g.fillStyle = 'rgba(160,215,255,.85)'; g.beginPath(); g.ellipse(cx + d.x, cy + d.y, d.r, d.r * 0.8, 0, 0, TAU); g.fill(); }
          if (pk.step === 'roll') {
            const rx = pk.right ? x0 : x1, rr = 14 + pk.prog * 26 + (!pk.ok ? pk.prog * 26 : 0);
            g.fillStyle = '#245f46'; g.beginPath(); g.ellipse(rx, cy, rr, h / 2 + 4, 0, 0, TAU); g.fill();
            U.text(g, pk.right ? '→' : '←', rx + (pk.right ? 70 : -70), cy, { size: 34, color: '#ffe27a', alpha: 0.6 + 0.4 * Math.sin(t * 5) });
          }
        } else {
          g.fillStyle = '#245f46'; U.rr(g, 400, 250, 160, pk.ok ? 90 : 130, 40); g.fill();
          g.fillStyle = '#333'; g.fillRect(400, 280, 160, 10); g.fillRect(400, 300, 160, 6);
          U.text(g, pk.ok ? '收納袋' : '鼓成一包…', 480, 380 + (pk.ok ? 0 : 30), { size: 16, color: '#fff', stroke: 'rgba(0,0,0,.4)', sw: 3 });
        }
        if (pk.step === 'shake') U.text(g, `水滴 ${pk.drops.length}`, W / 2, 500, { size: 18, color: '#fff', stroke: 'rgba(0,0,0,.4)', sw: 4 });
      }

      /* ---------- 垃圾分類 ---------- */
      let items = [], drag = null, timeLeft = 45, mistakes = 0, collected = 0, trashTotal = 0;
      const binRect = i => ({ x: 120 + i * 240 - 90, y: 490, w: 180, h: 95 });
      function startTrash() {
        phase = 'trash';
        items = [];
        for (const [k, name, bin, n] of ITEMS) for (let j = 0; j < n; j++) {
          for (let tries = 0; tries < 50; tries++) {
            const x = U.rand(60, W - 60), y = U.rand(100, 440);
            if (items.some(o => U.dist(o.x, o.y, x, y) < 62)) continue;
            items.push({ k, name, bin, x, y, hx: x, hy: y, rot: U.rand(-0.7, 0.7), gone: -1 });
            break;
          }
        }
        trashTotal = items.filter(i => i.bin >= 0).length;
        api.toast('把垃圾拖到對的桶子！自然物留在原地');
      }
      function binAt(x, y) { for (let i = 0; i < 4; i++) { const r = binRect(i); if (x > r.x && x < r.x + r.w && y > r.y - 20 && y < r.y + r.h) return i; } return -1; }
      function drop(it, x, y) {
        const b = binAt(x, y);
        if (b < 0) { it.hx = it.x; it.hy = Math.min(it.y, 450); it.x = it.hx; it.y = it.hy; return; }
        if (it.bin === -1) {
          mistakes++; Sfx.bad(); E.float(`${it.name}是自然的一部分，留在原地就好`, x, 440, '#ffd0a0', 20);
          it.x = it.hx; it.y = it.hy; return;
        }
        if (b === it.bin) {
          it.gone = 0; collected++; Sfx.good(); E.float(`✓ ${it.name}`, x, 450, '#bfffbf', 22);
          if (it.k === 'stake') E.float('差點把營釘留在山上！', x, 410, '#ffe27a', 20);
          if (collected >= trashTotal) finishTrash();
        } else {
          mistakes++; Sfx.bad(); E.float(`✗ ${it.name}要丟「${BINS[it.bin].name.slice(3)}」`, x, 450, '#ffb3a3', 20);
          it.x = it.hx; it.y = it.hy;
        }
      }
      function finishTrash() {
        if (phase !== 'trash') return; phase = 'done';
        const ratio = collected / trashTotal;
        const trashPts = ratio * 1.6 + Math.max(0, 0.4 - 0.1 * mistakes);
        lines.push(`垃圾：收了 ${collected}/${trashTotal} 件${mistakes ? `，分錯／亂撿 ${mistakes} 次` : '，全部分對 ✓'}`);
        const stars = U.starsFrom(firePts + packPts + trashPts, [4.4, 3.3, 1.9]);
        Camp.S.flags.leave = stars; Camp.save();
        Sfx.win();
        api.end({ stars, lines, tip: '無痕山林（Leave No Trace）：帶上山的東西全部帶下山、不留下食物殘渣（會引來野生動物）、不帶走自然物、營地恢復成來的時候的樣子。' });
      }

      function drawTrash(g, it) {
        g.save(); g.translate(it.x, it.y); g.rotate(it.rot);
        if (it.gone >= 0) { g.globalAlpha = Math.max(0, 1 - it.gone * 3); g.scale(1 - it.gone, 1 - it.gone); }
        g.fillStyle = 'rgba(0,0,0,.2)'; g.beginPath(); g.ellipse(3, 10, 26, 7, 0, 0, TAU); g.fill();
        switch (it.k) {
          case 'can': Camp.Gear.can(g, 0, 16, 1.15, '#c8302a'); break;
          case 'bottle': g.fillStyle = 'rgba(160,210,240,.85)'; U.rr(g, -10, -16, 20, 40, 6); g.fill(); g.fillRect(-5, -24, 10, 9); g.fillStyle = '#2f7fd0'; g.fillRect(-6, -28, 12, 6); g.fillStyle = '#3aa0d0'; g.fillRect(-10, -2, 20, 10); break;
          case 'cap': g.fillStyle = '#d8b24a'; g.beginPath(); for (let i = 0; i < 20; i++) { const a = i / 20 * TAU, r = i % 2 ? 11 : 13; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); g.fill(); g.fillStyle = '#b8902a'; g.beginPath(); g.arc(0, 0, 7, 0, TAU); g.fill(); break;
          case 'skewer': g.strokeStyle = '#d8b880'; g.lineWidth = 4; g.lineCap = 'round'; g.beginPath(); g.moveTo(-30, 0); g.lineTo(28, 0); g.stroke(); g.fillStyle = '#d8b880'; g.beginPath(); g.moveTo(28, -2); g.lineTo(36, 0); g.lineTo(28, 2); g.fill(); g.fillStyle = '#7a3a20'; g.beginPath(); g.arc(-8, 0, 5, 0, TAU); g.fill(); break;
          case 'tissue': g.fillStyle = '#f6f6f2'; g.beginPath(); g.moveTo(-14, -6); g.lineTo(-4, -16); g.lineTo(10, -12); g.lineTo(16, 2); g.lineTo(6, 14); g.lineTo(-10, 12); g.lineTo(-16, 4); g.closePath(); g.fill(); g.strokeStyle = '#ccc'; g.lineWidth = 1; g.stroke(); break;
          case 'bag': g.fillStyle = 'rgba(240,240,240,.9)'; g.beginPath(); g.moveTo(-16, -14); g.lineTo(16, -14); g.lineTo(18, 18); g.lineTo(-18, 18); g.closePath(); g.fill(); g.fillStyle = '#7a2a18'; g.beginPath(); g.ellipse(2, 6, 8, 5, 0.3, 0, TAU); g.fill(); break;
          case 'cob': g.fillStyle = '#d8b25a'; U.rr(g, -24, -9, 48, 18, 9); g.fill(); g.fillStyle = '#b8903a'; for (let x = -18; x <= 18; x += 7) { g.beginPath(); g.arc(x, -3, 2, 0, TAU); g.arc(x + 3, 4, 2, 0, TAU); g.fill(); } break;
          case 'peel': g.fillStyle = '#f08a24'; g.beginPath(); g.arc(0, 0, 15, 0.4, Math.PI * 1.6); g.arc(0, 0, 9, Math.PI * 1.6, 0.4, true); g.closePath(); g.fill(); break;
          case 'stake': Camp.Gear.stake(g, -30, -2, 1, 0.08, 62, {}); break;
          case 'leaf': g.fillStyle = '#b87a2a'; g.beginPath(); g.ellipse(0, 0, 18, 9, 0, 0, TAU); g.fill(); g.strokeStyle = '#7a4a1a'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(-18, 0); g.lineTo(18, 0); g.stroke(); break;
          case 'cone': g.fillStyle = '#7b4f2a'; g.beginPath(); g.ellipse(0, 0, 11, 16, 0, 0, TAU); g.fill(); g.strokeStyle = '#4e301a'; g.lineWidth = 1.5; for (let k = -2; k <= 2; k++) { g.beginPath(); g.moveTo(-10, k * 5); g.lineTo(0, k * 5 + 4); g.lineTo(10, k * 5); g.stroke(); } break;
          case 'stone': g.fillStyle = '#9d9c96'; g.beginPath(); g.ellipse(0, 0, 18, 12, 0, 0, TAU); g.fill(); g.fillStyle = 'rgba(255,255,255,.2)'; g.beginPath(); g.ellipse(-5, -4, 7, 3, 0, 0, TAU); g.fill(); break;
        }
        g.restore();
        if (it.gone < 0) U.text(g, it.name, it.x, it.y + 30, { size: 12, color: '#fff', stroke: 'rgba(0,0,0,.5)', sw: 3, alpha: 0.9 });
      }

      const rng = U.seeded(8); const grass = []; for (let i = 0; i < 160; i++) grass.push({ x: rng() * W, y: rng() * H, s: 4 + rng() * 6 });
      const E = api.engine({
        update(dt, t) {
          if (phase === 'fire') {
            fireT += dt;
            if (refill > 0) { refill -= dt; if (refill <= 0) { water = 100; Sfx.splash(); api.toast('裝滿水回來了'); if (refillBtn) { refillBtn.remove(); refillBtn = null; } } }
            if (pouring && water > 0 && refill <= 0) {
              water = Math.max(0, water - 28 * dt);
              Sv = Math.max(0, Sv - 38 * dt); Bv = Math.max(0, Bv - 3 * dt);
              steamT -= dt; if (steamT <= 0) { steamT = 0.05; E.burst(PIT.x + U.rand(-120, 120), PIT.y + U.rand(-30, 20), { n: 1, color: Sv > 5 ? 'rgba(240,240,240,.9)' : 'rgba(200,220,240,.6)', speed: 60, angle: -Math.PI / 2, spread: 0.3, grav: -60, shape: 'smoke', size: Sv > 5 ? 12 : 6, life: 1.3 }); }
              E.burst(PIT.x + U.rand(-60, 60), PIT.y - 150, { n: 1, color: '#7cc4ff', speed: 300, angle: Math.PI / 2, spread: 0.1, grav: 800, size: 3, life: 0.35 });
              sizzleT -= dt; if (sizzleT <= 0) { sizzleT = 0.3; if (Sv > 3) Sfx.sizzle(); else Sfx.noise(0.2, 0.08, 800); }
              if (water <= 0 && !refillBtn) refillBtn = api.btn('🏞️ 水用完了，去溪邊裝水', W / 2, 470, { cls: 'dark', onClick: () => { if (refill <= 0) { refill = 3; refillBtn.innerHTML = '🏃 裝水中…'; refillBtn.disabled = true; } } });
            }
            Sv = Math.min(100, Sv + Math.min(Bv, 0.6) * dt);
            if (fireT > 50) finishFire(false);
            api.hud(`${U.meter('💧 水', water / 100, '#7cc4ff', null, 6)} <span>⏱ ${fireT.toFixed(0)}s</span>`);
          } else if (phase === 'pack') {
            api.hud(pk ? `⛺ 收帳篷：${{ shake: '抖露水', fold: '對折', dir: '選方向', roll: '捲起來', done: '完成' }[pk.step]}` : '⛺ 收帳篷');
          } else if (phase === 'trash') {
            timeLeft -= dt; if (timeLeft <= 0) finishTrash();
            api.hud(`${U.secs(timeLeft)} <span>🗑 ${collected}/${trashTotal}</span>`);
          }
          for (let i = items.length - 1; i >= 0; i--) if (items[i].gone >= 0) { items[i].gone += dt; if (items[i].gone > 0.35) items.splice(i, 1); }
        },
        draw(g, t) {
          if (phase === 'pack') { drawPack(g, t); return; }
          if (phase === 'fire' || phase === 'fireDone') {
            D.sky(g, '#9fd0ee', '#f2e6c8', 260);
            D.mountains(g, 220, 70, '#8fb0c4', 0.8);
            g.fillStyle = '#7fa556'; g.fillRect(0, 230, W, H - 230);
            g.fillStyle = 'rgba(0,0,0,.25)'; g.beginPath(); g.ellipse(PIT.x, PIT.y + 12, PIT.rx + 30, PIT.ry + 20, 0, 0, TAU); g.fill();
            g.fillStyle = '#3d3632'; g.beginPath(); g.ellipse(PIT.x, PIT.y, PIT.rx, PIT.ry, 0, 0, TAU); g.fill();
            g.fillStyle = '#5a534d'; g.beginPath(); g.ellipse(PIT.x, PIT.y, PIT.rx - 20, PIT.ry - 10, 0, 0, TAU); g.fill();
            for (const c of coals) {
              const heat = c.deep ? Bv / 65 * 0.6 + Sv / 100 * 0.3 : Sv / 60;
              const glow = U.clamp(heat, 0, 1) * (0.6 + 0.4 * Math.sin(t * 3 + c.ph));
              g.fillStyle = U.rgb(U.mix([45, 40, 38], [255, 110, 30], glow));
              g.beginPath(); g.ellipse(PIT.x + c.x, PIT.y + c.y, c.r, c.r * 0.6, 0, 0, TAU); g.fill();
              if (glow > 0.3) { g.fillStyle = `rgba(255,200,80,${glow * 0.5})`; g.beginPath(); g.ellipse(PIT.x + c.x, PIT.y + c.y - 2, c.r * 0.5, c.r * 0.3, 0, 0, TAU); g.fill(); }
            }
            if (Sv > 40) D.fire(g, PIT.x, PIT.y, 0.9, t, (Sv - 40) / 60);
            if (Sv > 10 && Math.random() < 0.15) E.burst(PIT.x + U.rand(-80, 80), PIT.y - 10, { n: 1, color: '#999', speed: 30, angle: -Math.PI / 2, spread: 0.3, grav: -30, shape: 'smoke', size: 8, life: 1.6 });
            for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; g.fillStyle = i % 2 ? '#8a8a85' : '#9d9c96'; g.beginPath(); g.ellipse(PIT.x + Math.cos(a) * (PIT.rx + 8), PIT.y + Math.sin(a) * (PIT.ry + 6), 24, 15, 0, 0, TAU); g.fill(); }
            if (pouring && water > 0 && refill <= 0) {
              g.save(); g.translate(PIT.x + 40, PIT.y - 200); g.rotate(0.9);
              g.fillStyle = '#3f7fb5'; U.rr(g, -40, -30, 80, 60, 10); g.fill(); g.fillStyle = '#2f5f8a'; g.fillRect(36, -8, 26, 14); g.restore();
            }
            if (E.P.down && phase === 'fire') { g.strokeStyle = '#7a5230'; g.lineWidth = 8; g.lineCap = 'round'; g.beginPath(); g.moveTo(E.P.x, E.P.y); g.lineTo(E.P.x + 90, E.P.y - 110); g.stroke(); }
            const temp = U.clamp((Sv + Bv * 0.5) / 100, 0, 1);
            U.text(g, temp > 0.5 ? '還很燙' : temp > 0.1 ? '冒著熱氣' : '看起來冷了…？', PIT.x, PIT.y - 120, { size: 18, color: '#fff', stroke: 'rgba(0,0,0,.45)', sw: 4, alpha: 0.85 });
            return;
          }
          g.fillStyle = '#86a85a'; g.fillRect(0, 0, W, H);
          for (const gr of grass) { g.strokeStyle = '#6f9448'; g.lineWidth = 2; g.beginPath(); g.moveTo(gr.x, gr.y); g.lineTo(gr.x - 2, gr.y - gr.s); g.stroke(); }
          g.fillStyle = 'rgba(200,210,140,.35)'; U.rr(g, 520, 120, 330, 220, 20); g.fill();
          U.text(g, '帳篷壓過的草地', 685, 230, { size: 15, color: 'rgba(255,255,255,.6)' });
          g.fillStyle = '#5a534d'; g.beginPath(); g.ellipse(180, 200, 70, 28, 0, 0, TAU); g.fill();
          for (let i = 0; i < 4; i++) {
            const r = binRect(i), hl = drag && binAt(drag.it.x, drag.it.y) === i;
            g.fillStyle = 'rgba(0,0,0,.3)'; U.rr(g, r.x + 4, r.y + 6, r.w, r.h, 14); g.fill();
            g.fillStyle = BINS[i].col; U.rr(g, r.x, r.y, r.w, r.h, 14); g.fill();
            if (hl) { g.strokeStyle = '#ffdf6a'; g.lineWidth = 5; g.stroke(); }
            g.fillStyle = 'rgba(0,0,0,.25)'; U.rr(g, r.x + 14, r.y + 8, r.w - 28, 14, 7); g.fill();
            U.text(g, BINS[i].name, r.x + r.w / 2, r.y + 54, { size: 19, color: '#fff' });
          }
          for (const it of items) if (!(drag && drag.it === it)) drawTrash(g, it);
          if (drag) drawTrash(g, drag.it);
        },
        down(x, y) {
          if (phase === 'fire') { stirLast = null; stir(x, y); return; }
          if (phase === 'pack' && pk) { pk.last = { x, y, t: E.t }; if (pk.step === 'roll') pk.sx = x; return; }
          if (phase !== 'trash') return;
          for (let i = items.length - 1; i >= 0; i--) {
            const it = items[i]; if (it.gone >= 0) continue;
            if (U.dist(x, y, it.x, it.y) < 34) { drag = { it, ox: x - it.x, oy: y - it.y }; it.hx = it.x; it.hy = it.y; Sfx.tick(); return; }
          }
        },
        move(x, y) {
          if (phase === 'fire' && E.P.down) stir(x, y);
          if (phase === 'pack') packMove(x, y);
          if (drag) { drag.it.x = x - drag.ox; drag.it.y = y - drag.oy; }
        },
        up(x, y) {
          stirLast = null;
          if (drag) { const it = drag.it; drag = null; drop(it, it.x, it.y); }
        },
      });
      api.on(window, 'keydown', e => { if (e.code === 'Space') { e.preventDefault(); if (phase === 'fire') pouring = true; } });
      api.on(window, 'keyup', e => { if (e.code === 'Space') pouring = false; });
    },
  });
})();
