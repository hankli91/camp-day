/* 看星星：連星座、找北極星、對流星許願 */
(function () {
  const { U, D, Sfx, W, H } = Camp;
  const TAU = U.TAU;

  const CONS = [
    {
      name: '仙后座', desc: '像一個 W，秋冬夜晚在北方天空', s: 250,
      pts: [[0, 0.1], [0.25, 0.6], [0.5, 0.3], [0.75, 0.75], [1, 0.2]], edges: [[0, 1], [1, 2], [2, 3], [3, 4]],
      origin: () => ({ x: U.rand(60, 110), y: U.rand(95, 140) }),
    },
    {
      name: '北斗七星', desc: '大熊座的尾巴，像一支大勺子', s: 200, polaris: true,
      pts: [[0, 0], [0.02, 0.28], [0.32, 0.36], [0.36, 0.12], [0.58, 0.1], [0.78, 0.06], [1, 0.2]],
      edges: [[0, 1], [1, 2], [2, 3], [3, 0], [3, 4], [4, 5], [5, 6]],
      origin: () => ({ x: U.rand(420, 460), y: U.rand(385, 400) }),
    },
    {
      name: '獵戶座', desc: '腰帶上三顆星排成一直線', s: 250,
      pts: [[0.1, 0], [0.7, 0.08], [0.32, 0.48], [0.42, 0.45], [0.52, 0.42], [0.18, 0.95], [0.85, 0.9]],
      edges: [[0, 2], [1, 4], [2, 3], [3, 4], [2, 5], [4, 6], [0, 1]],
      origin: () => ({ x: U.rand(560, 610), y: U.rand(110, 150) }),
    },
  ];

  Camp.register({
    id: 'stars', title: '看星星', icon: '🌌', group: 3, ambient: 'night', night: true,
    how: [
      '照右下角的提示圖，在夜空裡找出星座',
      '從一顆星<b>拖曳</b>到另一顆星，把星座連起來',
      '北斗七星連好後，順著勺口兩顆星往上延伸約 5 倍距離，<b>點出北極星</b>',
      '看到流星就快點它許願！',
      '星圖要開<b>紅光手電筒</b>才看得到；開白光的話眼睛又要重新適應黑暗',
    ],
    tip: '到了暗的地方，眼睛大約要 15～20 分鐘才會完全適應黑暗。看星星時用紅光手電筒，白光一照就要重新適應。',
    start(api) {
      const stars = [];
      const r = U.seeded(Math.floor(Math.random() * 9999) + 1);
      for (let i = 0; i < 230; i++) stars.push({ x: r() * W, y: 50 + r() * 430, r: 0.5 + r() * 1.1, b: 0.3 + r() * 0.5, tw: 1 + r() * 3, ph: r() * 6, sel: false, ci: -1 });
      // 明亮的「誘餌」星
      for (let i = 0; i < 14; i++) stars.push({ x: 40 + r() * (W - 80), y: 70 + r() * 400, r: 1.8 + r() * 0.8, b: 0.85, tw: 2, ph: r() * 6, sel: true, ci: -1 });
      const cons = CONS.map((c, ci) => {
        const o = c.origin();
        const ps = c.pts.map(([px, py], k) => { const s = { x: o.x + px * c.s, y: o.y + py * c.s, r: 2.5 + ((k * 7) % 3) * 0.35, b: 1, tw: 1.5, ph: k, sel: true, ci, k }; stars.push(s); return s; });
        return { ...c, ps, done: new Set(), complete: false };
      });
      // 北極星：天樞(0) 往 天璇(1)→天樞 的方向延伸 5 倍
      const dp = cons[1].ps;
      const pol = { x: dp[0].x + (dp[0].x - dp[1].x) * 5, y: dp[0].y + (dp[0].y - dp[1].y) * 5, r: 2.6, b: 1, tw: 0.5, ph: 0, sel: true, ci: -2 };
      stars.push(pol);
      // 不要讓誘餌太靠近星座的星
      for (const s of stars) if (s.ci === -1 && s.sel) for (const c of cons) for (const p of c.ps) if (U.dist(s.x, s.y, p.x, p.y) < 40) { s.sel = false; s.r = 1.2; }
      for (const s of stars) if (s.ci === -1 && s.sel && U.dist(s.x, s.y, pol.x, pol.y) < 50) { s.sel = false; s.r = 1.2; }

      let ci = 0, phase = 'link', drag = null, mistakes = 0, wishes = 0, polFound = false, polTries = 0, timeLeft = 90, done = false;
      let meteor = null, meteorT = U.rand(5, 8);
      let light = 'off', adaptT = 0, whiteWarned = false, sat = null, satT = U.rand(10, 16), satSeen = false;
      const lightBtns = {
        red: api.btn('🔴 紅光', 70, 552, { cls: 'sm dark', onClick: () => setLight(light === 'red' ? 'off' : 'red') }),
        white: api.btn('⚪ 白光', 170, 552, { cls: 'sm dark', onClick: () => setLight(light === 'white' ? 'off' : 'white') }),
      };
      function setLight(l) {
        light = l; Sfx.tone(l === 'off' ? 500 : 900, 0.04, 'square', 0.04);
        lightBtns.red.classList.toggle('on', l === 'red'); lightBtns.white.classList.toggle('on', l === 'white');
        if (l === 'white') { adaptT = 0; if (!whiteWarned) { whiteWarned = true; mistakes++; } api.toast('白光一照，眼睛又要重新適應黑暗了！'); }
      }
      const lbl = api.label('', W / 2, 78, 1.15);
      function setLbl() {
        if (phase === 'polaris') lbl.innerHTML = '順著勺口「天璇 → 天樞」往上延伸約 5 倍，點出<b style="color:#ffe27a">北極星</b>';
        else if (ci < cons.length) lbl.innerHTML = `找出<b style="color:#ffe27a">${cons[ci].name}</b>：${cons[ci].desc}`;
        else lbl.textContent = '';
      }
      setLbl();

      function pickStar(x, y) {
        let best = null, bd = 28;
        for (const s of stars) { if (!s.sel) continue; const d = U.dist(x, y, s.x, s.y); if (d < bd) { bd = d; best = s; } }
        return best;
      }
      function tryLink(a, b) {
        const c = cons[ci];
        if (a.ci === ci && b.ci === ci) {
          const key = [Math.min(a.k, b.k), Math.max(a.k, b.k)].join('-');
          const ok = c.edges.some(([p, q]) => [Math.min(p, q), Math.max(p, q)].join('-') === key);
          if (ok && !c.done.has(key)) {
            c.done.add(key); Sfx.chime(c.done.size);
            if (c.done.size >= c.edges.length) completeCons();
            return;
          }
          if (ok) return;
        }
        mistakes++; Sfx.bad(); E.float(`這條不屬於${c.name}`, (a.x + b.x) / 2, (a.y + b.y) / 2, '#ffb3a3', 18);
      }
      function completeCons() {
        const c = cons[ci]; c.complete = true; Sfx.win();
        E.float(`✨ ${c.name}！`, c.ps[0].x + c.s * 0.4, c.ps[0].y - 30, '#ffe27a', 28);
        for (const p of c.ps) E.burst(p.x, p.y, { n: 8, color: '#fff6c8', speed: 90, size: 2, grav: 0, life: 0.8 });
        if (c.polaris) { phase = 'polaris'; setLbl(); return; }
        ci++; setLbl();
        if (ci >= cons.length) finish();
      }
      function clickPolaris(x, y) {
        if (U.dist(x, y, pol.x, pol.y) < 28) {
          polFound = true; Sfx.win(); E.float('⭐ 北極星！永遠在正北方', pol.x, pol.y + 40, '#ffe27a', 24);
          E.burst(pol.x, pol.y, { n: 20, color: '#fff6c8', speed: 140, size: 2, grav: 0 });
        } else {
          polTries++; mistakes++; Sfx.bad(); E.float('不是這顆', x, y - 20, '#ffb3a3', 18);
          if (polTries < 3) return;
          E.float('北極星在這裡', pol.x, pol.y + 40, '#fff', 20);
        }
        phase = 'link'; ci++; setLbl();
        if (ci >= cons.length) finish();
      }
      function finish() {
        if (done) return; done = true;
        const n = cons.filter(c => c.complete).length;
        let pts = n + (polFound ? 0.5 : 0) + Math.min(0.6, wishes * 0.2) - mistakes * 0.15 + (n === 3 && timeLeft >= 30 ? 0.3 : 0);
        const st = U.starsFrom(pts, [3.5, 2.6, 1.5]);
        Camp.S.flags.stars = st; Camp.save();
        api.end({
          stars: st, lines: [
            `連出 ${n}/3 個星座${polFound ? '，還找到了北極星' : ''}`,
            wishes ? `對流星許了 ${wishes} 個願 🌠` : '這次沒抓到流星',
            mistakes ? `連錯或開白光 ${mistakes} 次` : '一條都沒連錯、全程沒開白光 ✓',
          ].concat(satSeen ? ['還認出了人造衛星 🛰️'] : []), tip: '找北極星的方法：北斗七星勺口的兩顆星（天璇→天樞）連線往外延伸約 5 倍；或從仙后座 W 的中間往外延伸。北極星幾乎不動，可以用來辨認北方。', delay: 1500,
        });
      }

      api.dbg = () => ({ ci, phase, done, cons: cons.map(c => ({ edges: c.edges, ps: c.ps.map(p => [p.x, p.y]), n: c.done.size })), pol: [pol.x, pol.y] });
      const tree = U.seeded(77); const trees = []; for (let x = -20; x < W + 40; x += 28 + tree() * 30) trees.push({ x, h: 15 + tree() * 45 });
      const E = api.engine({
        update(dt, t) {
          if (!done) { timeLeft -= dt; if (timeLeft <= 0) finish(); }
          if (light !== 'white') adaptT += dt; else adaptT = 0;
          satT -= dt;
          if (satT <= 0 && !sat) { const fromL = Math.random() < 0.5; sat = { x: fromL ? -10 : W + 10, y: U.rand(90, 260), vx: (fromL ? 1 : -1) * U.rand(45, 60), vy: U.rand(-6, 6) }; satT = U.rand(18, 26); }
          if (sat) { sat.x += sat.vx * dt; sat.y += sat.vy * dt; if (sat.x < -20 || sat.x > W + 20) sat = null; }
          meteorT -= dt;
          if (meteorT <= 0 && !meteor) { meteor = { x: U.rand(300, W + 100), y: U.rand(40, 160), vx: -U.rand(600, 800), vy: U.rand(220, 320), life: 0.9 }; meteorT = U.rand(6, 11); }
          if (meteor) { meteor.x += meteor.vx * dt; meteor.y += meteor.vy * dt; meteor.life -= dt; if (meteor.life <= 0) meteor = null; }
          const n = cons.filter(c => c.complete).length;
          api.hud(`${U.secs(timeLeft)} <span>✨ ${n}/3</span> <span>🌠 ${wishes}</span>`);
        },
        draw(g, t) {
          D.sky(g, '#050816', '#1a2546', H);
          const adapt = Math.min(1, 0.2 + adaptT / 4) * (light === 'white' ? 0.35 : 1);
          // 銀河
          g.save(); g.globalAlpha = 0.12 * adapt; g.translate(W / 2, H / 2); g.rotate(-0.5);
          const mw = g.createLinearGradient(0, -90, 0, 90); mw.addColorStop(0, 'rgba(180,190,255,0)'); mw.addColorStop(0.5, 'rgba(220,210,255,1)'); mw.addColorStop(1, 'rgba(180,190,255,0)');
          g.fillStyle = mw; g.fillRect(-700, -90, 1400, 180); g.restore();
          for (const s of stars) {
            const a = adapt * s.b * (0.7 + 0.3 * Math.sin(t * s.tw + s.ph));
            g.globalAlpha = Math.max(0, a); g.fillStyle = s.ci >= 0 && cons[s.ci] && cons[s.ci].complete ? '#fff6c8' : '#fff';
            g.beginPath(); g.arc(s.x, s.y, s.r, 0, TAU); g.fill();
            if (s.r > 2) { g.globalAlpha = a * 0.25; g.beginPath(); g.arc(s.x, s.y, s.r * 3, 0, TAU); g.fill(); }
          }
          g.globalAlpha = 1;
          if (adaptT < 4) U.text(g, '眼睛正在適應黑暗……', W / 2, 300, { size: 22, color: '#cfd8ff', alpha: 1 - adaptT / 4 });
          if (sat) { g.fillStyle = 'rgba(255,255,255,.9)'; g.beginPath(); g.arc(sat.x, sat.y, 1.8, 0, TAU); g.fill(); }
          if (light === 'red') { const lg = g.createRadialGradient(130, H, 10, 130, H, 360); lg.addColorStop(0, 'rgba(255,40,30,.28)'); lg.addColorStop(1, 'rgba(255,40,30,0)'); g.fillStyle = lg; g.fillRect(0, H - 360, 520, 360); }
          if (light === 'white') { g.fillStyle = 'rgba(200,210,230,.12)'; g.fillRect(0, 0, W, H); const lg = g.createRadialGradient(130, H, 10, 130, H, 420); lg.addColorStop(0, 'rgba(255,255,240,.45)'); lg.addColorStop(1, 'rgba(255,255,240,0)'); g.fillStyle = lg; g.fillRect(0, H - 420, 600, 420); }
          // 已連的線
          for (const c of cons) for (const key of c.done) {
            const [p, q] = key.split('-').map(Number);
            g.strokeStyle = c.complete ? 'rgba(255,230,150,.75)' : 'rgba(160,200,255,.8)'; g.lineWidth = 2;
            g.beginPath(); g.moveTo(c.ps[p].x, c.ps[p].y); g.lineTo(c.ps[q].x, c.ps[q].y); g.stroke();
          }
          for (const c of cons) if (c.complete) U.text(g, c.name, c.ps[0].x + c.s * 0.45, c.ps[0].y + c.s * 0.5 + (c.polaris ? -40 : 0), { size: 15, color: '#ffe7a0', alpha: 0.75 });
          if (phase === 'polaris') {
            g.setLineDash([5, 7]); g.strokeStyle = 'rgba(255,230,150,.6)'; g.lineWidth = 2;
            g.beginPath(); g.moveTo(dp[1].x, dp[1].y); g.lineTo(dp[0].x + (dp[0].x - dp[1].x) * 1.2, dp[0].y + (dp[0].y - dp[1].y) * 1.2); g.stroke(); g.setLineDash([]);
            U.text(g, '天樞', dp[0].x - 28, dp[0].y - 4, { size: 13, color: '#ffe7a0' });
            U.text(g, '天璇', dp[1].x - 28, dp[1].y + 4, { size: 13, color: '#ffe7a0' });
          }
          if (polFound) { g.strokeStyle = 'rgba(255,230,150,.8)'; g.lineWidth = 2; g.beginPath(); g.arc(pol.x, pol.y, 12, 0, TAU); g.stroke(); }
          if (drag) {
            g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = 2; g.beginPath(); g.moveTo(drag.s.x, drag.s.y); g.lineTo(E.P.x, E.P.y); g.stroke();
            g.strokeStyle = 'rgba(255,255,255,.8)'; g.beginPath(); g.arc(drag.s.x, drag.s.y, 10, 0, TAU); g.stroke();
          }
          if (meteor) {
            const m = meteor, gr = g.createLinearGradient(m.x, m.y, m.x - m.vx * 0.18, m.y - m.vy * 0.18);
            gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
            g.strokeStyle = gr; g.lineWidth = 2.5; g.beginPath(); g.moveTo(m.x, m.y); g.lineTo(m.x - m.vx * 0.18, m.y - m.vy * 0.18); g.stroke();
          }
          // 地平線
          g.fillStyle = '#04060c';
          for (const tr of trees) { g.beginPath(); g.moveTo(tr.x - 18, H); g.lineTo(tr.x, H - tr.h - 40); g.lineTo(tr.x + 18, H); g.fill(); }
          g.fillRect(0, H - 40, W, 40);
          D.tent(g, 140, H - 22, 0.4, '#2a2018', '#1a1410');
          const fg = g.createRadialGradient(300, H - 40, 5, 300, H - 40, 90); fg.addColorStop(0, 'rgba(255,140,50,.5)'); fg.addColorStop(1, 'rgba(255,140,50,0)');
          g.fillStyle = fg; g.fillRect(200, H - 130, 200, 130);
          // 提示圖
          if (ci < cons.length) {
            const c = cons[ci], bx = 790, by = 445, bw = 160, bh = 130;
            g.fillStyle = light === 'red' ? 'rgba(60,12,12,.85)' : 'rgba(10,16,40,.8)'; U.rr(g, bx, by, bw, bh, 12); g.fill();
            g.strokeStyle = 'rgba(255,255,255,.2)'; g.lineWidth = 1; g.stroke();
            if (light === 'off') { U.text(g, '🗺️ 星圖', bx + bw / 2, by + 45, { size: 16, color: '#889' }); U.text(g, '開紅光才看得清楚', bx + bw / 2, by + 78, { size: 13, color: '#aab' }); }
            else {
            const xs = c.pts.map(p => p[0]), ys = c.pts.map(p => p[1]);
            const minx = Math.min(...xs), maxx = Math.max(...xs), miny = Math.min(...ys), maxy = Math.max(...ys);
            const sc = Math.min(120 / (maxx - minx || 1), 75 / (maxy - miny || 1));
            const P = p => [bx + bw / 2 + (p[0] - (minx + maxx) / 2) * sc, by + 70 + (p[1] - (miny + maxy) / 2) * sc];
            g.strokeStyle = 'rgba(255,230,150,.7)'; g.lineWidth = 1.5;
            for (const [p, q] of c.edges) { const a = P(c.pts[p]), b = P(c.pts[q]); g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); }
            g.fillStyle = '#fff'; for (const p of c.pts) { const a = P(p); g.beginPath(); g.arc(a[0], a[1], 3, 0, TAU); g.fill(); }
            U.text(g, c.name, bx + bw / 2, by + 16, { size: 15, color: '#ffe7a0' });
            U.text(g, `${c.done.size}/${c.edges.length}`, bx + bw - 22, by + 16, { size: 12, color: '#aab' });
            }
          }
        },
        down(x, y) {
          if (done) return;
          if (sat && U.dist(x, y, sat.x, sat.y) < 30) {
            if (!satSeen) { satSeen = true; E.float('🛰️ 那是人造衛星！不會閃、穩穩地等速移動', sat.x, sat.y + 30, '#cfe8ff', 20); Sfx.chime(3); }
            return;
          }
          if (meteor && U.dist(x, y, meteor.x, meteor.y) < 60) {
            wishes++; Sfx.chime(5); Sfx.chime(7); E.float('🌠 許了一個願！', meteor.x, meteor.y + 30, '#fff6c8', 24);
            E.burst(meteor.x, meteor.y, { n: 16, color: '#fff6c8', speed: 160, size: 2, grav: 0 }); meteor = null; return;
          }
          if (phase === 'polaris') { clickPolaris(x, y); return; }
          const s = pickStar(x, y); if (s) drag = { s };
        },
        up(x, y) {
          if (!drag) return;
          const a = drag.s; drag = null;
          const b = pickStar(x, y);
          if (b && b !== a) tryLink(a, b);
        },
      });
    },
  });
})();
