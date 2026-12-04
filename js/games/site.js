/* 選營地 · 整地 · 鋪地布 */
(function () {
  const { U, D, Sfx, W, H } = Camp;
  const TAU = U.TAU;

  Camp.register({
    id: 'site', title: '選營地・整地', icon: '🏕️', group: 0, ambient: 'day',
    how: [
      '從三個地點裡挑一個最安全的營位',
      '點掉帳篷範圍（黃色虛線框）裡的石頭、樹枝和松果，大石頭要多敲幾下',
      '選一張尺寸對的地布，拖進虛線框裡對齊',
      '最後看看地面的坡度，決定睡覺時頭要朝哪邊',
    ],
    tip: '營位要選平坦、略高、排水好的地方，避開溪邊低窪處（山區午後雷雨，溪水可能半夜暴漲）和枯樹底下（斷枝隨時可能掉下來）。',
    start(api) {
      let phase = 'choose', pts = 0;
      const lines = [];
      const rng = U.seeded(11);
      const tufts = []; for (let i = 0; i < 160; i++) tufts.push({ x: rng() * W, y: 50 + rng() * (H - 50), s: 4 + rng() * 7, c: rng() });
      const pebbles = []; for (let i = 0; i < 26; i++) pebbles.push({ x: 650 + rng() * 300, y: 360 + rng() * 120, r: 2 + rng() * 3 });

      /* ---------- 第一步：選營位 ---------- */
      const sites = [
        { k: 'A', x: 205, y: 470, name: '溪邊沙地', desc: '風景最美、取水方便' },
        { k: 'B', x: 470, y: 440, name: '大樹底下', desc: '有樹蔭、很涼爽' },
        { k: 'C', x: 775, y: 395, name: '平坦小高地', desc: '地上有點碎石' },
      ];
      const siteBtns = sites.map(s => api.btn(`<b>${s.k}．${s.name}</b><small>${s.desc}</small>`, s.x, 555, { cls: 'site', onClick: () => choose(s) }));
      const askLbl = api.label('你會把帳篷搭在哪裡？', W / 2, 78, 1.3);
      let shakeTree = 0, flood = 0;

      function choose(s) {
        if (phase !== 'choose') return;
        phase = 'chosen'; siteBtns.forEach(b => b.remove()); askLbl.remove();
        if (s.k === 'C') {
          pts += 1; lines.push('營位：✓ 平坦小高地'); Sfx.good();
          api.msg('✅ <b>好眼光！</b><br>地勢略高、平坦、排水好。<br>碎石清一清，就是完美營位。', '開始整地', startClear);
        } else if (s.k === 'A') {
          lines.push('營位：✗ 溪邊低窪（太危險）'); Sfx.bad(); flood = 0.01;
          api.msg('⚠️ <b>溪邊低窪處很危險！</b><br>山區午後雷陣雨，上游的水可能在半夜突然暴漲。<br>營地要離溪水遠一點、選高一點的地方。', '改去小高地', startClear);
        } else {
          lines.push('營位：✗ 枯樹底下（會掉樹枝）'); Sfx.bad(); shakeTree = 1;
          api.msg('⚠️ <b>那是一棵枯樹！</b><br>上面卡著斷掉的大樹枝，風一吹就可能砸下來。<br>搭帳篷前記得抬頭看看。', '改去小高地', startClear);
        }
      }

      function drawDeadTree(g, x, y, t) {
        g.save(); g.translate(x, y);
        g.strokeStyle = '#6e6258'; g.lineCap = 'round';
        g.lineWidth = 26; g.beginPath(); g.moveTo(0, 0); g.lineTo(6, -190); g.stroke();
        g.lineWidth = 12; g.beginPath();
        g.moveTo(4, -120); g.lineTo(-70, -175); g.moveTo(6, -160); g.lineTo(80, -215);
        g.moveTo(6, -185); g.lineTo(-30, -250); g.moveTo(-40, -152); g.lineTo(-90, -150); g.stroke();
        g.lineWidth = 6; g.beginPath(); g.moveTo(55, -197); g.lineTo(70, -240); g.moveTo(-55, -165); g.lineTo(-75, -205); g.stroke();
        // 卡在樹上的斷枝（會晃）
        const sw = Math.sin(t * 2.2) * 0.08 + shakeTree * Math.sin(t * 30) * 0.15;
        g.save(); g.translate(70, -208); g.rotate(0.9 + sw);
        g.strokeStyle = '#7a6a5c'; g.lineWidth = 11; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, 95); g.stroke();
        g.lineWidth = 5; g.beginPath(); g.moveTo(0, 50); g.lineTo(-22, 70); g.moveTo(0, 30); g.lineTo(18, 46); g.stroke();
        g.restore();
        g.restore();
      }

      function drawChoose(g, t) {
        D.sky(g, '#8ccbf0', '#f4e9c9', 380);
        D.mountains(g, 300, 120, '#93b2c6', 1.2);
        D.mountains(g, 350, 80, '#6f9a7c', 2.7, 1.3);
        g.fillStyle = '#7fae5a'; g.fillRect(0, 340, W, H - 340);
        for (const p of [[40, 360, 110], [95, 372, 80], [890, 340, 120], [945, 350, 85], [330, 362, 96], [610, 356, 88]]) D.pine(g, p[0], p[1], p[2], '#3d6b45');
        // 小高地
        g.fillStyle = '#90bf65'; g.beginPath(); g.moveTo(600, 470); g.quadraticCurveTo(650, 360, 770, 352);
        g.quadraticCurveTo(880, 350, 960, 368); g.lineTo(960, 600); g.lineTo(600, 600); g.closePath(); g.fill();
        g.fillStyle = '#a3a39b'; for (const p of pebbles) { g.beginPath(); g.arc(p.x, p.y, p.r, 0, TAU); g.fill(); }
        // 沙地 + 溪流
        g.fillStyle = '#e4d3a2'; g.beginPath(); g.ellipse(200, 478, 150, 48, 0, 0, TAU); g.fill();
        const fl = flood ? Math.min(1, flood) : 0;
        g.fillStyle = '#4b9fd1'; g.beginPath();
        g.moveTo(0, 410 - fl * 20); g.bezierCurveTo(60, 420, 90, 470 - fl * 40, 110 + fl * 90, 600);
        g.lineTo(0, 600); g.closePath(); g.fill();
        g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 2;
        for (let i = 0; i < 5; i++) { const yy = 440 + i * 30 + (t * 40 % 30); g.beginPath(); g.moveTo(10 + i * 8, yy); g.lineTo(34 + i * 8, yy + 6); g.stroke(); }
        if (flood) flood = Math.min(1, flood + 0.008);
        drawDeadTree(g, 470, 442, t);
        // 營位旗子
        for (const s of sites) {
          const bob = Math.sin(t * 3 + s.x) * 4;
          g.strokeStyle = '#5a3d26'; g.lineWidth = 3; g.beginPath(); g.moveTo(s.x, s.y); g.lineTo(s.x, s.y - 50 + bob); g.stroke();
          g.fillStyle = '#e8742a'; g.beginPath(); g.moveTo(s.x, s.y - 50 + bob); g.lineTo(s.x + 34, s.y - 40 + bob); g.lineTo(s.x, s.y - 30 + bob); g.closePath(); g.fill();
          U.text(g, s.k, s.x + 13, s.y - 40 + bob, { size: 14, color: '#fff' });
        }
        if (shakeTree) shakeTree = Math.max(0, shakeTree - 0.01);
      }

      /* ---------- 第二步：整地 ---------- */
      const F = { x: 250, y: 140, w: 460, h: 300 };
      let items = [], timeLeft = 20, cleared = 0, total = 0;
      const inF = (x, y, m = 0) => x > F.x + m && x < F.x + F.w - m && y > F.y + m && y < F.y + F.h - m;
      function spawn(kind, inside) {
        for (let tries = 0; tries < 60; tries++) {
          const x = inside ? U.rand(F.x + 30, F.x + F.w - 30) : U.rand(30, W - 30);
          const y = inside ? U.rand(F.y + 30, F.y + F.h - 30) : U.rand(80, H - 30);
          if (!inside && inF(x, y, -35)) continue;
          if (items.some(o => U.dist(o.x, o.y, x, y) < 46)) continue;
          const it = { kind, x, y, rot: U.rand(0, TAU), inside, hp: kind === 'boulder' ? 3 : 1, r: kind === 'boulder' ? 30 : kind === 'rock' ? U.rand(14, 20) : kind === 'cone' ? 14 : 30, wob: 0, gone: -1, seed: Math.random() * 10 };
          it.max = it.hp; items.push(it); return it;
        }
      }
      function startClear() {
        phase = 'clear'; items = [];
        for (let i = 0; i < 3; i++) spawn('boulder', true);
        for (let i = 0; i < 8; i++) spawn('rock', true);
        for (let i = 0; i < 5; i++) spawn('stick', true);
        for (let i = 0; i < 4; i++) spawn('cone', true);
        for (let i = 0; i < 10; i++) spawn(U.pick(['rock', 'stick', 'cone']), false);
        total = items.filter(i => i.inside).length; cleared = 0; timeLeft = 20;
        api.toast('點掉虛線框裡的東西！大石頭要敲 3 下');
      }
      function hitItem(x, y) {
        for (let i = items.length - 1; i >= 0; i--) {
          const it = items[i]; if (it.gone >= 0) continue;
          if (it.kind === 'stick') {
            const dx = Math.cos(it.rot) * 34, dy = Math.sin(it.rot) * 34;
            if (U.segDist(x, y, it.x - dx, it.y - dy, it.x + dx, it.y + dy) < 16) return it;
          } else if (U.dist(x, y, it.x, it.y) < it.r + 10) return it;
        }
        return null;
      }
      function tapClear(x, y) {
        const it = hitItem(x, y); if (!it) return;
        if (!it.inside) { E.float('範圍外不用清', x, y - 20, '#fff', 18); Sfx.tick(); return; }
        it.hp--;
        if (it.hp > 0) {
          it.wob = 0.3; E.burst(it.x, it.y, { n: 8, color: '#8d8d88', speed: 180, size: 3 }); Sfx.thunk(); E.shake(3);
          E.float(it.hp === 2 ? '好重…' : '再一下！', it.x, it.y - 34, '#fff', 20);
          return;
        }
        it.gone = 0; it.vx = (it.x < W / 2 ? -1 : 1) * U.rand(520, 760); it.vy = U.rand(-560, -340);
        if (it.kind === 'stick') Sfx.snap(); else Sfx.pop();
        E.burst(it.x, it.y, { n: 6, color: '#6b5a3d', speed: 120, size: 3 });
        cleared++;
        if (cleared >= total) finishClear();
      }
      function finishClear() {
        if (phase !== 'clear') return;
        phase = 'clearDone';
        const ratio = cleared / total;
        pts += 1.5 * ratio;
        lines.push(`整地：清掉 ${cleared}/${total} 個`);
        if (ratio >= 1) { Sfx.good(); api.msg('✨ 地面乾乾淨淨！<br>今晚睡起來背不會痛。', '鋪地布', startSheet); }
        else { Sfx.bad(); api.msg(`⏰ 時間到！還剩 ${total - cleared} 個沒清。<br>晚上可能會有顆石頭頂著你的背……`, '鋪地布', startSheet); }
      }
      function drawRock(g, it) {
        const sc = it.kind === 'boulder' ? 1 : it.r / 20;
        g.save(); g.translate(it.x + (it.wob > 0 ? Math.sin(it.wob * 80) * 3 : 0), it.y); g.rotate(it.rot * 0.3); g.scale(sc, sc);
        g.fillStyle = 'rgba(0,0,0,.25)'; g.beginPath(); g.ellipse(3, 8, 24, 10, 0, 0, TAU); g.fill();
        g.fillStyle = it.kind === 'boulder' ? '#8c8b84' : '#a09f97';
        g.beginPath(); g.moveTo(-22, 4); g.quadraticCurveTo(-24, -16, -4, -20); g.quadraticCurveTo(20, -22, 24, -2); g.quadraticCurveTo(22, 14, 0, 14); g.quadraticCurveTo(-18, 14, -22, 4); g.fill();
        g.fillStyle = 'rgba(255,255,255,.25)'; g.beginPath(); g.ellipse(-6, -10, 9, 4, -0.3, 0, TAU); g.fill();
        if (it.kind === 'boulder' && it.hp < it.max) {
          g.strokeStyle = '#4b4a45'; g.lineWidth = 2; g.beginPath(); g.moveTo(-4, -18); g.lineTo(2, -6); g.lineTo(-6, 4);
          if (it.hp === 1) { g.moveTo(2, -6); g.lineTo(14, 2); g.moveTo(-6, 4); g.lineTo(-2, 12); }
          g.stroke();
        }
        g.restore();
      }
      function drawItem(g, it) {
        g.save();
        if (it.gone >= 0) g.globalAlpha = Math.max(0, 1 - it.gone / 0.8);
        if (it.kind === 'rock' || it.kind === 'boulder') { drawRock(g, it); g.restore(); return; }
        g.translate(it.x, it.y); g.rotate(it.rot);
        if (it.kind === 'stick') {
          g.strokeStyle = '#7a5230'; g.lineCap = 'round'; g.lineWidth = 7;
          g.beginPath(); g.moveTo(-34, 0); g.lineTo(34, 0); g.moveTo(8, 0); g.lineTo(22, -14); g.stroke();
          g.strokeStyle = '#a07040'; g.lineWidth = 2; g.beginPath(); g.moveTo(-30, -2); g.lineTo(30, -2); g.stroke();
        } else if (it.kind === 'cone') {
          g.fillStyle = '#7b4f2a'; g.beginPath(); g.ellipse(0, 0, 10, 15, 0, 0, TAU); g.fill();
          g.strokeStyle = '#4e301a'; g.lineWidth = 1.5;
          for (let k = -2; k <= 2; k++) { g.beginPath(); g.moveTo(-10, k * 5); g.lineTo(0, k * 5 + 4); g.lineTo(10, k * 5); g.stroke(); }
        }
        g.restore();
      }
      function drawGround(g) {
        g.fillStyle = '#86a85a'; g.fillRect(0, 0, W, H);
        for (const t of tufts) {
          g.strokeStyle = t.c > 0.5 ? '#6f9448' : '#9bbd68'; g.lineWidth = 2;
          g.beginPath(); g.moveTo(t.x, t.y); g.lineTo(t.x - t.s * 0.5, t.y - t.s); g.moveTo(t.x, t.y); g.lineTo(t.x + t.s * 0.4, t.y - t.s * 1.1); g.stroke();
        }
        g.fillStyle = 'rgba(120,95,60,.18)'; U.rr(g, F.x - 10, F.y - 10, F.w + 20, F.h + 20, 30); g.fill();
      }
      function drawFootprint(g, t) {
        g.save(); g.setLineDash([14, 9]); g.lineDashOffset = -t * 30; g.strokeStyle = '#ffdf6a'; g.lineWidth = 4;
        g.strokeRect(F.x, F.y, F.w, F.h); g.restore();
        U.text(g, '帳篷範圍', F.x + 52, F.y - 14, { size: 16, color: '#fff6c8', stroke: 'rgba(0,0,0,.4)', sw: 4 });
      }

      /* ---------- 第三步：地布 ---------- */
      let sheet = null, drag = null, sheetBtns = [], okBtn = null, sheetLbl = null;
      const SIZES = [
        { k: 'big', name: '比帳篷大一圈', d: 70 },
        { k: 'same', name: '跟帳篷一樣大', d: 0 },
        { k: 'small', name: '比帳篷小一點', d: -36 },
      ];
      function startSheet() {
        phase = 'sheetPick';
        sheetLbl = api.label('地布要選哪個尺寸？', W / 2, 500, 1.2);
        sheetBtns = U.shuffle(SIZES.slice()).map((s, i) => api.btn(s.name, 250 + i * 230, 555, { onClick: () => pickSheet(s) }));
      }
      function pickSheet(s) {
        sheetBtns.forEach(b => b.remove()); sheetLbl.remove();
        phase = 'sheet';
        sheet = { s, w: F.w + s.d, h: F.h + s.d, x: F.x + F.w / 2 + 170, y: F.y + F.h / 2 + 120, moved: false };
        sheetLbl = api.label('把地布拖進虛線框裡對齊', W / 2, 560, 1.1);
        Sfx.pop();
      }
      function sheetOff() { return U.dist(sheet.x, sheet.y, F.x + F.w / 2, F.y + F.h / 2); }
      function finishSheet() {
        if (phase !== 'sheet') return;
        phase = 'done'; if (okBtn) okBtn.remove(); if (sheetLbl) sheetLbl.remove();
        const off = sheetOff();
        const sizeP = sheet.s.k === 'small' ? 1 : sheet.s.k === 'same' ? 0.4 : 0;
        const alignP = off < 14 ? 0.5 : off < 35 ? 0.3 : 0.1;
        pts += sizeP + alignP;
        lines.push(`地布：${sheet.s.name}${sheet.s.k === 'small' ? ' ✓' : ' ✗'}　對齊誤差 ${Math.round(off)}px`);
        let tip;
        if (sheet.s.k === 'small') tip = '地布比帳篷底小一點點，下雨時雨水會直接流到地上，不會積在地布上灌進帳篷底下。';
        else if (sheet.s.k === 'same') tip = '地布跟帳篷一樣大還算可以，但邊緣稍微歪一點就會接到雨水。最好選比帳篷底小一點點的。';
        else tip = '地布露出帳篷外會變成「集水盆」，雨水會順著地布流進帳篷底下，一覺醒來睡墊全濕！地布要比帳篷底小一點。';
        if (sheet.s.k === 'small') Sfx.good(); else Sfx.bad();
        sheetTip = tip;
        api.after(0.5, () => api.msg(sheet.s.k === 'small' ? '✅ 地布比帳篷底小一點，剛剛好。' : sheet.s.k === 'same' ? '地布跟帳篷一樣大，還可以。' : '⚠️ 地布露出帳篷外，下雨會變成集水盆！', '最後一件事…', startHead));
      }

      /* ---------- 第四步：睡覺方向 ---------- */
      const upL = Math.random() < 0.5;
      let headBtns = [], sheetTip = '', headChosen = null;
      const gy = x => 400 + (upL ? 1 : -1) * (x - 480) * 0.07;
      function startHead() {
        phase = 'head';
        headBtns = [
          api.label('營位有一點點斜坡。睡覺時，頭要朝哪一邊？', W / 2, 78, 1.15),
          api.btn('⬅ 頭朝左邊睡', 330, 552, { onClick: () => chooseHead(true) }),
          api.btn('頭朝右邊睡 ➡', 630, 552, { onClick: () => chooseHead(false) }),
        ];
      }
      function chooseHead(left) {
        if (phase !== 'head') return;
        phase = 'headDone'; headBtns.forEach(b => b.remove()); headChosen = left;
        const ok = left === upL;
        if (ok) { pts += 0.5; Sfx.win(); lines.push('睡向：頭朝坡的高處 ✓'); E.float('✓ 頭高腳低，一覺好眠', W / 2, 160, '#bfffbf', 26); }
        else { Sfx.bad(); lines.push('睡向：頭朝低處 ✗'); E.float('頭低腳高……一整晚頭脹脹的', W / 2, 160, '#ffb3a3', 24); }
        api.end({ stars: U.starsFrom(pts, [4.2, 3.0, 1.8]), lines, tip: sheetTip + (ok ? '' : '<br>睡覺頭要朝坡的高處，頭低腳高一整晚會頭脹、睡不好。水平儀（或手機的水平儀 App）的氣泡會往高的那邊跑。'), delay: 1600 });
      }
      function drawHead(g, t) {
        D.sky(g, '#8ccbf0', '#f4e9c9', 420);
        D.mountains(g, 300, 100, '#93b2c6', 1.2);
        const a = Math.atan((gy(960) - gy(0)) / 960);
        g.fillStyle = '#7fae5a'; g.beginPath(); g.moveTo(0, gy(0)); g.lineTo(W, gy(W)); g.lineTo(W, H); g.lineTo(0, H); g.closePath(); g.fill();
        g.fillStyle = '#6a4a2a'; g.beginPath(); g.moveTo(0, gy(0) + 40); g.lineTo(W, gy(W) + 40); g.lineTo(W, H); g.lineTo(0, H); g.closePath(); g.fill();
        g.save(); g.translate(480, gy(480)); g.rotate(a);
        g.fillStyle = 'rgba(52,120,190,.8)'; g.fillRect(-215, -4, 430, 6);
        g.fillStyle = 'rgba(232,116,42,.35)'; g.beginPath(); g.moveTo(-230, 0); g.bezierCurveTo(-200, -200, 200, -200, 230, 0); g.closePath(); g.fill();
        g.strokeStyle = '#e8742a'; g.lineWidth = 4; g.stroke();
        g.fillStyle = '#3f6fb0'; U.rr(g, -170, -36, 340, 32, 16); g.fill();
        g.fillStyle = 'rgba(255,255,255,.2)'; for (let i = -150; i < 150; i += 30) g.fillRect(i, -34, 3, 28);
        if (headChosen != null) {
          const hx = headChosen ? -160 : 160;
          g.fillStyle = '#f0c8a0'; g.beginPath(); g.arc(hx, -24, 16, 0, TAU); g.fill();
          g.fillStyle = '#3a2a20'; g.beginPath(); g.arc(hx, -30, 16, Math.PI, TAU); g.fill();
          U.text(g, 'zzz', hx + (headChosen ? -10 : 10), -70 - Math.sin(t * 2) * 6, { size: 18, color: '#fff', stroke: 'rgba(0,0,0,.3)', sw: 3 });
        } else {
          U.text(g, '?', -160, -24, { size: 24, color: '#fff' }); U.text(g, '?', 160, -24, { size: 24, color: '#fff' });
        }
        g.restore();
        // 水平儀
        g.save(); g.translate(480, gy(480) + 90); g.rotate(a);
        g.fillStyle = '#f2c232'; U.rr(g, -110, -16, 220, 32, 6); g.fill();
        g.fillStyle = '#c8e8a8'; U.rr(g, -40, -9, 80, 18, 9); g.fill();
        g.strokeStyle = '#333'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(-10, -9); g.lineTo(-10, 9); g.moveTo(10, -9); g.lineTo(10, 9); g.stroke();
        g.fillStyle = 'rgba(255,255,255,.9)'; g.beginPath(); g.ellipse((upL ? -1 : 1) * 24 + Math.sin(t * 2) * 1.5, 0, 9, 6, 0, 0, TAU); g.fill();
        g.restore();
        U.text(g, '水平儀', 480, gy(480) + 135, { size: 14, color: '#fff', stroke: 'rgba(0,0,0,.4)', sw: 3 });
      }

      /* ---------- 迴圈 ---------- */
      const E = api.engine({
        update(dt) {
          if (phase === 'clear') {
            timeLeft -= dt;
            if (timeLeft <= 0) finishClear();
          }
          for (let i = items.length - 1; i >= 0; i--) {
            const it = items[i];
            if (it.wob > 0) it.wob -= dt;
            if (it.gone >= 0) {
              it.gone += dt; it.x += it.vx * dt; it.y += it.vy * dt; it.vy += 1400 * dt; it.rot += 9 * dt;
              if (it.gone > 0.8) items.splice(i, 1);
            }
          }
          if (phase === 'clear') api.hud(`${U.secs(timeLeft)}<span>🪨 ${cleared}/${total}</span>`);
          else if (phase === 'choose' || phase === 'chosen') api.hud('第 1 步：選營位');
          else if (phase.startsWith('sheet')) api.hud('第 3 步：鋪地布');
          else if (phase.startsWith('head')) api.hud('第 4 步：睡覺方向');
        },
        draw(g, t) {
          if (phase === 'choose' || phase === 'chosen') { drawChoose(g, t); return; }
          if (phase === 'head' || phase === 'headDone') { drawHead(g, t); return; }
          drawGround(g);
          if (sheet) {
            g.save(); g.fillStyle = 'rgba(52,120,190,.82)'; U.rr(g, sheet.x - sheet.w / 2, sheet.y - sheet.h / 2, sheet.w, sheet.h, 6); g.fill();
            g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 2; g.stroke();
            g.fillStyle = '#d8d8d8';
            for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { g.beginPath(); g.arc(sheet.x + sx * (sheet.w / 2 - 10), sheet.y + sy * (sheet.h / 2 - 10), 5, 0, TAU); g.fill(); }
            U.text(g, '地布', sheet.x, sheet.y, { size: 22, color: 'rgba(255,255,255,.8)' });
            g.restore();
          }
          drawFootprint(g, t);
          for (const it of items) drawItem(g, it);
          if (phase === 'clear' && timeLeft < 5) U.text(g, Math.ceil(timeLeft), W / 2, 90, { size: 60, color: '#ffdf6a', stroke: 'rgba(0,0,0,.5)', alpha: 0.85 });
        },
        down(x, y) {
          if (phase === 'clear') tapClear(x, y);
          else if (phase === 'sheet' && sheet && Math.abs(x - sheet.x) < sheet.w / 2 && Math.abs(y - sheet.y) < sheet.h / 2) {
            drag = { dx: x - sheet.x, dy: y - sheet.y };
          }
        },
        move(x, y) { if (drag && sheet) { sheet.x = x - drag.dx; sheet.y = y - drag.dy; } },
        up() {
          if (!drag) return; drag = null;
          if (!sheet.moved) { sheet.moved = true; okBtn = api.btn('就這樣吧 ✓', 860, 555, { cls: 'green sm', onClick: finishSheet }); }
          const off = sheetOff();
          if (off < 14) { sheet.x = F.x + F.w / 2; sheet.y = F.y + F.h / 2; Sfx.good(); finishSheet(); }
          else if (off < 50) api.toast('再對準一點點～');
        },
      });
    },
  });
})();
