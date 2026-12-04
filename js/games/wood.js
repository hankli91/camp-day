/* 撿柴：分辨乾柴、濕柴、活樹枝 */
(function () {
  const { U, D, Sfx, W, H } = Camp;
  const TAU = U.TAU;

  const KINDS = {
    grass: { cat: 'tinder', name: '乾草', w: 10 },
    bark: { cat: 'tinder', name: '樺樹皮', w: 6 },
    needles: { cat: 'tinder', name: '乾松針', w: 6 },
    cone: { cat: 'tinder', name: '松果', w: 5 },
    twig: { cat: 'kind', name: '細枯枝', w: 30 },
    log: { cat: 'fuel', name: '粗枯木', w: 20 },
    wettwig: { cat: 'wet', name: '濕樹枝', w: 12 },
    wetlog: { cat: 'wet', name: '濕木頭', w: 9 },
    green: { cat: 'wet', name: '剛折的生枝', w: 7 },
  };
  const GOAL = { tinder: 3, kind: 6, fuel: 4 };
  const CAT = { tinder: '🌾 火種', kind: '🥢 細柴', fuel: '🪵 粗柴' };

  Camp.register({
    id: 'wood', title: '撿柴火', icon: '🪵', group: 0, ambient: 'day',
    how: [
      '在林地裡點擊撿柴，湊齊：火種 3、細柴 6、粗柴 4',
      '<b>乾的</b>才撿：顏色深、有水滴、長苔的是濕柴；帶綠葉的是生枝',
      '別去折樹上的活枝！',
      '最後用<b>刀背敲擊法</b>把粗柴劈開：刀刃對準圓木中心，抓準節奏敲刀背',
    ],
    tip: '生火要準備三種柴：火種（乾草、樹皮、松針）、引火的細柴（鉛筆粗）、慢慢燒的粗柴（手腕粗）。乾柴折了會「啪」一聲斷掉，濕柴只會彎。',
    start(api) {
      const got = { tinder: 0, kind: 0, fuel: 0 };
      let items = [], spawnT = 0, timeLeft = 32, mistakes = 0, done = false;
      const rng = U.seeded(21);
      const litter = []; for (let i = 0; i < 220; i++) litter.push({ x: rng() * W, y: 200 + rng() * 400, r: 2 + rng() * 5, c: rng(), a: rng() * 6 });
      const trees = [{ x: 150 }, { x: 480 }, { x: 810 }].map(t => ({ ...t, branches: [{ y: 120, dir: 1, len: 110 }, { y: 160, dir: -1, len: 95 }] }));
      const kindList = Object.keys(KINDS);
      const totalW = kindList.reduce((a, k) => a + KINDS[k].w, 0);
      function rollKind() {
        // 某一類已經夠了，就少出一點那一類
        let r = Math.random() * totalW;
        for (const k of kindList) { r -= KINDS[k].w; if (r <= 0) return k; }
        return 'twig';
      }
      function spawn() {
        for (let tries = 0; tries < 30; tries++) {
          const x = U.rand(50, W - 50), y = U.rand(250, H - 40);
          if (items.some(o => U.dist(o.x, o.y, x, y) < 70)) continue;
          const k = rollKind();
          items.push({ k, x, y, rot: U.rand(-0.6, 0.6), life: U.rand(6.5, 9.5), age: 0, gone: -1, scale: U.rand(0.9, 1.1) });
          return;
        }
      }
      for (let i = 0; i < 9; i++) spawn();

      function catDone(c) { return got[c] >= GOAL[c]; }
      function allDone() { return catDone('tinder') && catDone('kind') && catDone('fuel'); }
      function tap(x, y) {
        if (done) return;
        // 活樹枝
        for (const tr of trees) for (const b of tr.branches) {
          const bx = tr.x + b.dir * b.len, by = b.y - 20;
          if (U.segDist(x, y, tr.x, b.y, bx, by) < 16 || U.dist(x, y, bx, by) < 34) {
            mistakes++; Sfx.bad(); E.shake(4);
            E.float('別折活樹！生木燒不起來', x, y, '#ffb3a3', 22);
            E.burst(bx, by, { n: 8, color: '#5fa04a', speed: 150, shape: 'leaf', size: 5, grav: 120 });
            return;
          }
        }
        for (let i = items.length - 1; i >= 0; i--) {
          const it = items[i]; if (it.gone >= 0) continue;
          const r = (it.k === 'log' || it.k === 'wetlog') ? 50 : 40;
          if (U.dist(x, y, it.x, it.y) > r) continue;
          const kd = KINDS[it.k];
          it.gone = 0;
          if (kd.cat === 'wet') {
            mistakes++; Sfx.bad();
            E.float(it.k === 'green' ? '生枝！水分太多' : '軟軟的折不斷…濕的', it.x, it.y - 30, '#9fd4ff', 21);
            E.burst(it.x, it.y, { n: 8, color: '#7cc4ff', speed: 120, size: 3 });
            timeLeft = Math.max(0, timeLeft - 1);
          } else if (catDone(kd.cat)) {
            Sfx.tick(); E.float(`${kd.name}：這類夠了`, it.x, it.y - 30, '#fff', 19);
          } else {
            got[kd.cat]++;
            if (kd.cat === 'tinder') Sfx.pop(); else Sfx.snap();
            E.float(kd.cat === 'tinder' ? `${kd.name} ✓` : `啪！${kd.name} ✓`, it.x, it.y - 30, '#fff3a8', 21);
            E.burst(it.x, it.y, { n: 6, color: '#c9a060', speed: 140, size: 3 });
            if (allDone()) finish(true);
          }
          return;
        }
      }
      function finish(complete) {
        if (done) return; done = true;
        const sum = Math.min(got.tinder, 3) + Math.min(got.kind, 6) + Math.min(got.fuel, 4);
        const ratio = sum / 13;
        let stars = 0;
        if (ratio >= 1 && mistakes === 0) stars = 3;
        else if (ratio >= 1 && mistakes <= 2) stars = 2;
        else if (ratio >= 0.6 && mistakes <= 4) stars = 1;
        Camp.S.flags.fuel = ratio; Camp.save();
        if (complete) Sfx.good(); else Sfx.bad();
        gatherPts = U.clamp(ratio * 2 - mistakes * 0.25, 0, 2);
        gLines = [
          `${CAT.tinder} ${got.tinder}/3　${CAT.kind} ${got.kind}/6　${CAT.fuel} ${got.fuel}/4${complete ? `（還剩 ${Math.ceil(timeLeft)} 秒）` : '（時間到）'}`,
          mistakes ? `撿錯 ${mistakes} 次（濕柴、生枝、活樹）` : '一根濕柴都沒撿到 👍',
        ];
        api.after(0.6, () => api.msg((complete ? '柴撿齊了！' : '時間到！') + '<br>不過粗柴太粗了，用<b>刀背敲擊法</b>劈成細一點的柴吧。', '開始劈柴', startSplit));
      }

      /* ---------- 劈柴（刀背敲擊法） ---------- */
      let gatherPts = 0, gLines = [], phase = 'gather';
      const LOG = { x: 480, top: 250, bot: 430, rx: 78, ry: 24 };
      let sp = null, logN = 0, splitScores = [], ringT = 0, swing = 0, crackA = 0, halves = 0, splitLbl = null;
      function startSplit() {
        phase = 'split'; logN = 0; newLog();
      }
      function newLog() {
        sp = { st: 'place', kx: 0, err: 0, depth: 0, strikes: 0 }; ringT = 0; halves = 0; crackA = U.rand(-0.25, 0.25);
        if (splitLbl) splitLbl.remove();
        splitLbl = api.label(`第 ${logN + 1} / 2 根：點圓木頂端，把<b style="color:#ffe27a">刀刃對準中央</b>`, W / 2, 78, 1.1);
      }
      function tapSplit(x, y) {
        if (!sp) return;
        if (sp.st === 'place') {
          if (Math.abs(x - LOG.x) > LOG.rx + 10 || Math.abs(y - LOG.top) > 60) return;
          sp.kx = U.clamp(x, LOG.x - LOG.rx + 10, LOG.x + LOG.rx - 10); sp.err = Math.abs(sp.kx - LOG.x); sp.st = 'strike';
          Sfx.tone(900, 0.06, 'triangle', 0.06);
          E.float(sp.err < 8 ? '✓ 正中央' : sp.err < 22 ? '有點偏' : '太偏了，會一邊厚一邊薄', sp.kx, LOG.top - 50, sp.err < 8 ? '#bfffbf' : '#ffd0a0', 20);
          splitLbl.innerHTML = '圓圈縮到<b style="color:#ffe27a">白框</b>時點擊，用木棍敲刀背！';
          return;
        }
        if (sp.st !== 'strike') return;
        const ringR = 90 - (ringT % 0.9) / 0.9 * 80, d = Math.abs(ringR - 34);
        let add, msg, col;
        if (d <= 5) { add = 0.5; msg = '完美！'; col = '#ffe27a'; } else if (d <= 12) { add = 0.33; msg = '好！'; col = '#bfffbf'; } else { add = 0.08; msg = '敲歪了'; col = '#ffd0a0'; }
        if (sp.err >= 22) add *= 0.7;
        sp.depth += add; sp.strikes++; swing = 0.001; ringT = 0;
        Sfx.thunk(); E.shake(add > 0.3 ? 5 : 2); Camp.buzz(add > 0.3 ? 25 : 10);
        E.float(msg, sp.kx + 150, LOG.top - 40, col, 22);
        E.burst(sp.kx, LOG.top + sp.depth * 120, { n: 6, color: '#d9b07a', speed: 140, size: 3, shape: 'sq' });
        if (sp.depth >= 1) {
          sp.st = 'split'; Sfx.snap(); Sfx.crackle(); E.float('啪！劈開了', LOG.x, LOG.top - 70, '#fff3a8', 28);
          const center = sp.err < 8 ? 1 : sp.err < 22 ? 0.6 : 0.25, eff = sp.strikes <= 3 ? 1 : sp.strikes <= 5 ? 0.6 : 0.3;
          splitScores.push(0.5 * center + 0.5 * eff);
          api.after(1.3, () => {
            logN++;
            if (logN >= 2) finishSplit(); else newLog();
          });
        }
      }
      function finishSplit() {
        phase = 'done'; if (splitLbl) splitLbl.remove();
        const splitPts = splitScores.reduce((a, b) => a + b, 0) / splitScores.length;
        const stars = U.starsFrom(gatherPts + splitPts, [2.6, 1.9, 1.1]);
        Sfx.win();
        api.end({
          stars, lines: gLines.concat([`劈柴：${splitScores.map((v, i) => `第 ${i + 1} 根${v >= 0.9 ? '俐落劈開' : v >= 0.6 ? '還算順利' : '劈得很辛苦'}`).join('、')}`]),
          tip: '柴火要從地上撿已經掉落的枯枝，不要砍或折活樹。劈柴時刀刃朝下、用木棍敲刀背（不是刀柄），手腳都要在刀的路線之外。',
        });
      }
      function drawSplit(g, t) {
        const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#3a5a34'); gr.addColorStop(1, '#5b4a30');
        g.fillStyle = gr; g.fillRect(0, 0, W, H);
        for (const l of litter) { g.fillStyle = l.c > 0.5 ? 'rgba(138,106,58,.6)' : 'rgba(106,122,58,.6)'; g.beginPath(); g.ellipse(l.x, l.y, l.r * 1.6, l.r * 0.7, l.a, 0, TAU); g.fill(); }
        // 劈柴墩
        g.fillStyle = '#5a3d26'; g.beginPath(); g.ellipse(LOG.x, 500, 170, 44, 0, 0, TAU); g.fill();
        g.fillStyle = '#6e4a2c'; g.fillRect(LOG.x - 170, 430, 340, 70);
        g.fillStyle = '#c99a62'; g.beginPath(); g.ellipse(LOG.x, 430, 170, 44, 0, 0, TAU); g.fill();
        g.strokeStyle = '#a57a48'; g.lineWidth = 2; for (let r = 30; r < 170; r += 30) { g.beginPath(); g.ellipse(LOG.x, 430, r, r * 0.26, 0, 0, TAU); g.stroke(); }
        if (!sp) return;
        const open = sp.st === 'split' ? Math.min(1, (ringT) * 2) : 0;
        const drawHalf = (side) => {
          g.save(); g.translate(side * open * 90, 0);
          if (open) { g.translate(LOG.x, LOG.bot); g.rotate(side * open * 0.6); g.translate(-LOG.x, -LOG.bot); }
          g.beginPath(); g.rect(side < 0 ? LOG.x - 120 : LOG.x, 0, 120, H); g.clip();
          g.fillStyle = '#7a5230'; g.fillRect(LOG.x - LOG.rx, LOG.top, LOG.rx * 2, LOG.bot - LOG.top);
          g.fillStyle = 'rgba(0,0,0,.15)'; for (let i = 0; i < 6; i++) g.fillRect(LOG.x - LOG.rx + 10 + i * 24, LOG.top + 10, 3, LOG.bot - LOG.top - 20);
          g.fillStyle = '#d9b07a'; g.beginPath(); g.ellipse(LOG.x, LOG.top, LOG.rx, LOG.ry, 0, 0, TAU); g.fill();
          g.strokeStyle = '#a57a48'; g.lineWidth = 1.5; for (let r = 12; r < LOG.rx; r += 14) { g.beginPath(); g.ellipse(LOG.x, LOG.top, r, r * LOG.ry / LOG.rx, 0, 0, TAU); g.stroke(); }
          g.restore();
        };
        drawHalf(-1); drawHalf(1);
        // 裂縫
        if (!open) {
          g.save(); g.translate(LOG.x, LOG.top); g.rotate(crackA * 0.3);
          g.strokeStyle = '#3a2210'; g.lineWidth = 2 + sp.depth * 4; g.beginPath(); g.moveTo(-LOG.rx * 0.7, 0); g.lineTo(-10, 2); g.lineTo(10, -2); g.lineTo(LOG.rx * 0.7, 0); g.stroke();
          g.restore();
          if (sp.depth > 0) { g.strokeStyle = '#3a2210'; g.lineWidth = 2 + sp.depth * 3; g.beginPath(); g.moveTo(sp.kx, LOG.top); g.lineTo(sp.kx + 3, LOG.top + sp.depth * (LOG.bot - LOG.top)); g.stroke(); }
        }
        // 刀
        if (sp.st !== 'place' && !open) {
          const ky = LOG.top - 6 + sp.depth * 120;
          Camp.Gear.knife(g, sp.kx + 165, ky + 6, 0, { bl: 265, hl: 92, s: 1 });
          // 木棍
          let ba = -0.9; if (swing > 0) ba = swing < 0.06 ? -0.9 * (1 - swing / 0.06) : -0.9 * Math.min(1, (swing - 0.06) / 0.2);
          g.save(); g.translate(sp.kx + 230, ky - 60); g.rotate(ba);
          const bgr = g.createLinearGradient(0, 30, 0, 56); bgr.addColorStop(0, '#a87442'); bgr.addColorStop(0.5, '#7a4e28'); bgr.addColorStop(1, '#4e3018');
          g.fillStyle = bgr; U.rr(g, -110, 30, 130, 26, 12); g.fill();
          g.strokeStyle = 'rgba(40,24,10,.5)'; g.lineWidth = 1.2; for (let k = 0; k < 6; k++) { g.beginPath(); g.moveTo(-100 + k * 20, 34 + (k % 2) * 3); g.lineTo(-88 + k * 20, 50 - (k % 2) * 4); g.stroke(); }
          g.fillStyle = '#d9b07a'; g.beginPath(); g.ellipse(20, 43, 5, 12.5, 0, 0, TAU); g.fill();
          g.strokeStyle = '#a57a48'; g.lineWidth = 1; g.beginPath(); g.ellipse(20, 43, 2.5, 7, 0, 0, TAU); g.stroke();
          g.restore();
          // 節奏圈
          if (sp.st === 'strike') {
            const cx = sp.kx + 120, cy = ky - 4, ringR = 90 - (ringT % 0.9) / 0.9 * 80;
            g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 4; g.beginPath(); g.arc(cx, cy, 34, 0, TAU); g.stroke();
            g.strokeStyle = Math.abs(ringR - 34) <= 5 ? '#ffe27a' : Math.abs(ringR - 34) <= 12 ? '#7fd36b' : 'rgba(255,180,120,.9)'; g.lineWidth = 3; g.beginPath(); g.arc(cx, cy, ringR, 0, TAU); g.stroke();
          }
        } else if (sp.st === 'place') {
          g.strokeStyle = `rgba(255,223,106,${0.4 + 0.4 * Math.sin(t * 6)})`; g.lineWidth = 3; g.setLineDash([5, 5]); g.beginPath(); g.moveTo(LOG.x, LOG.top - 30); g.lineTo(LOG.x, LOG.top + 30); g.stroke(); g.setLineDash([]);
        }
        U.text(g, `深度 ${Math.round(Math.min(1, sp.depth) * 100)}%`, LOG.x, 560, { size: 18, color: '#fff', stroke: 'rgba(0,0,0,.45)', sw: 4 });
      }

      function drawItem(g, it, t) {
        const kd = KINDS[it.k];
        let a = Math.min(1, it.age / 0.3);
        if (it.life - it.age < 1) a = Math.max(0, it.life - it.age);
        let sc = it.scale;
        if (it.gone >= 0) { a = Math.max(0, 1 - it.gone / 0.35); sc *= 1 + it.gone * 1.5; }
        g.save(); g.globalAlpha = a; g.translate(it.x, it.y); g.rotate(it.rot); g.scale(sc, sc);
        g.fillStyle = 'rgba(0,0,0,.22)'; g.beginPath(); g.ellipse(4, 10, 40, 9, 0, 0, TAU); g.fill();
        const wet = kd.cat === 'wet';
        switch (it.k) {
          case 'grass':
            g.strokeStyle = '#e3c25a'; g.lineWidth = 2.5; g.lineCap = 'round';
            for (let i = -5; i <= 5; i++) { g.beginPath(); g.moveTo(i * 2, 8); g.quadraticCurveTo(i * 4, -10, i * 6 + Math.sin(t * 2 + i) * 2, -24); g.stroke(); }
            g.strokeStyle = '#b8963a'; g.lineWidth = 3; g.beginPath(); g.moveTo(-12, 6); g.lineTo(12, 6); g.stroke();
            break;
          case 'bark':
            g.fillStyle = '#f4efe2'; U.rr(g, -26, -10, 52, 20, 8); g.fill();
            g.strokeStyle = '#3c3c3c'; g.lineWidth = 2;
            for (const xx of [-16, -4, 9, 19]) { g.beginPath(); g.moveTo(xx, -6); g.lineTo(xx + 5, -6); g.stroke(); }
            g.fillStyle = '#d9cbb0'; g.beginPath(); g.ellipse(24, 0, 6, 10, 0, 0, TAU); g.fill();
            break;
          case 'needles':
            g.strokeStyle = '#b07a3a'; g.lineWidth = 1.6;
            for (let i = 0; i < 16; i++) { const an = -0.9 + i * 0.11; g.beginPath(); g.moveTo(0, 6); g.lineTo(Math.cos(an - 1.57) * 26 + i, Math.sin(an - 1.57) * 22 + 4); g.stroke(); }
            break;
          case 'cone':
            g.fillStyle = '#7b4f2a'; g.beginPath(); g.ellipse(0, 0, 13, 19, 0.3, 0, TAU); g.fill();
            g.strokeStyle = '#4e301a'; g.lineWidth = 1.6;
            for (let k = -3; k <= 3; k++) { g.beginPath(); g.moveTo(-12, k * 5); g.lineTo(0, k * 5 + 5); g.lineTo(12, k * 5); g.stroke(); }
            break;
          case 'twig': case 'wettwig': case 'green':
            g.strokeStyle = wet ? '#4a3a2e' : '#9a6a3a'; g.lineWidth = 6; g.lineCap = 'round';
            g.beginPath(); g.moveTo(-38, 2); g.lineTo(38, -2); g.moveTo(6, 0); g.lineTo(22, -16); g.moveTo(-14, 1); g.lineTo(-26, 14); g.stroke();
            if (!wet) { g.strokeStyle = '#c69660'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(-34, 0); g.lineTo(34, -3); g.stroke(); }
            if (it.k === 'green') {
              g.fillStyle = '#4caf50';
              for (const [lx, ly] of [[22, -16], [30, -2], [-26, 14], [38, -4], [-8, -8]]) { g.beginPath(); g.ellipse(lx, ly, 8, 4, 0.6, 0, TAU); g.fill(); }
            }
            break;
          case 'log': case 'wetlog':
            g.fillStyle = wet ? '#4b3b2d' : '#8a5a30'; U.rr(g, -44, -12, 88, 24, 10); g.fill();
            g.fillStyle = wet ? '#6b5a45' : '#d9b07a'; g.beginPath(); g.ellipse(44, 0, 8, 12, 0, 0, TAU); g.fill();
            g.strokeStyle = wet ? '#3d2e22' : '#a0703f'; g.lineWidth = 1.5; g.beginPath(); g.ellipse(44, 0, 4, 7, 0, 0, TAU); g.stroke();
            g.strokeStyle = 'rgba(0,0,0,.2)'; g.lineWidth = 2;
            for (const xx of [-30, -10, 12]) { g.beginPath(); g.moveTo(xx, -8); g.lineTo(xx + 14, -8); g.stroke(); }
            if (wet) { g.fillStyle = '#5f8f3a'; for (const [mx, my] of [[-28, -6], [-20, 4], [6, -8], [16, 6], [-4, 2]]) { g.beginPath(); g.arc(mx, my, 4, 0, TAU); g.fill(); } }
            break;
        }
        if (wet) {
          const by = Math.sin(t * 3 + it.x) * 2;
          g.fillStyle = '#7cc4ff';
          for (const [dx, dy] of [[-18, -18], [14, -22]]) {
            g.beginPath(); g.moveTo(dx, dy - 8 + by); g.quadraticCurveTo(dx + 5, dy + by, dx, dy + 4 + by); g.quadraticCurveTo(dx - 5, dy + by, dx, dy - 8 + by); g.fill();
          }
        }
        g.restore();
      }

      api.dbg = () => ({ phase, done, sp, ringT, logN });
      const E = api.engine({
        update(dt, t) {
          if (phase === 'split' || phase === 'done' && sp) {
            ringT += dt; if (swing > 0) { swing += dt; if (swing > 0.3) swing = 0; }
            api.hud(`🪓 劈柴 ${Math.min(logN + 1, 2)}/2 <span>敲了 ${sp ? sp.strikes : 0} 下</span>`);
            return;
          }
          if (!done) {
            timeLeft -= dt;
            if (timeLeft <= 0) finish(false);
            spawnT -= dt;
            if (spawnT <= 0 && items.filter(i => i.gone < 0).length < 12) { spawn(); spawnT = 0.45; }
          }
          for (let i = items.length - 1; i >= 0; i--) {
            const it = items[i]; it.age += dt;
            if (it.gone >= 0) { it.gone += dt; if (it.gone > 0.35) items.splice(i, 1); }
            else if (it.age >= it.life) items.splice(i, 1);
          }
          const c = k => `<span style="color:${catDone(k) ? '#9f9' : '#fff'}">${CAT[k]} ${got[k]}/${GOAL[k]}</span>`;
          api.hud(`${U.secs(timeLeft)} ${c('tinder')} ${c('kind')} ${c('fuel')}`);
        },
        draw(g, t) {
          if (phase === 'split' || (phase === 'done' && sp)) { drawSplit(g, t); return; }
          const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#2f4a2c'); gr.addColorStop(0.35, '#5b6b38'); gr.addColorStop(1, '#6b5a36');
          g.fillStyle = gr; g.fillRect(0, 0, W, H);
          for (const l of litter) { g.fillStyle = l.c > 0.66 ? '#8a6a3a' : l.c > 0.33 ? '#a8853f' : '#6a7a3a'; g.save(); g.translate(l.x, l.y); g.rotate(l.a); g.beginPath(); g.ellipse(0, 0, l.r * 1.6, l.r * 0.7, 0, 0, TAU); g.fill(); g.restore(); }
          // 樹
          for (const tr of trees) {
            g.fillStyle = '#4a3523'; g.fillRect(tr.x - 26, 0, 52, 240);
            g.fillStyle = 'rgba(0,0,0,.15)'; g.fillRect(tr.x + 8, 0, 18, 240);
            g.fillStyle = 'rgba(0,0,0,.25)'; g.beginPath(); g.ellipse(tr.x, 240, 60, 14, 0, 0, TAU); g.fill();
            for (const b of tr.branches) {
              const bx = tr.x + b.dir * b.len, by = b.y - 20;
              g.strokeStyle = '#5a4028'; g.lineWidth = 9; g.lineCap = 'round'; g.beginPath(); g.moveTo(tr.x, b.y); g.lineTo(bx, by); g.stroke();
              const sw = Math.sin(t * 1.6 + tr.x) * 3;
              g.fillStyle = '#3f8f3a';
              for (let k = 0; k < 7; k++) { g.beginPath(); g.ellipse(bx - b.dir * k * 9 + sw, by - 6 + (k % 2) * 12, 13, 7, b.dir * 0.5, 0, TAU); g.fill(); }
            }
          }
          g.fillStyle = 'rgba(30,50,20,.35)'; g.fillRect(0, 0, W, 60);
          for (const it of items) drawItem(g, it, t);
          if (!done && timeLeft < 6) U.text(g, Math.ceil(timeLeft), W / 2, 100, { size: 54, color: '#ffdf6a', stroke: 'rgba(0,0,0,.5)', alpha: 0.85 });
        },
        down(x, y) { if (phase === 'split') tapSplit(x, y); else tap(x, y); },
      });
    },
  });
})();
