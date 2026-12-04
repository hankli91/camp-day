/* 削火種：羽毛棒 Feather stick */
(function () {
  const { U, D, Sfx, W, H } = Camp;
  const TAU = U.TAU;

  Camp.register({
    id: 'tinder', title: '削羽毛棒', icon: '🔪', group: 0, ambient: 'day',
    how: [
      '先挑一根<b>適合</b>削火種的木頭',
      '按住木棍上方，<b>往下</b>一路拖曳，削出捲捲的木片',
      '要穩定、拉長一點；太快會把捲片削斷，太短只會掉木屑',
      '刀子一定往<b>遠離身體</b>的方向（往下）削，往上拉會被警告',
      '湊滿 6 片好捲片就完成',
    ],
    tip: '羽毛棒（feather stick）是把乾木棍削出一圈圈細薄的捲片，表面積大、很好點燃，就算附近的柴有點潮濕，木頭芯通常還是乾的。',
    start(api) {
      const A = { x: 450, y: 90 }, B = { x: 500, y: 520 }, R = 30; // 木棍中心軸與半徑
      const L = U.dist(A.x, A.y, B.x, B.y);
      const ux = (B.x - A.x) / L, uy = (B.y - A.y) / L, nx = -uy, ny = ux;
      const ang = Math.atan2(uy, ux);
      let curls = [], credit = 0, timeLeft = 30, safety = 0, slips = 0, broken = 0, done = false;
      let stroke = null, side = 1, lastWarn = 0;
      const GOAL = 6;
      const ptOn = (t, d) => ({ x: A.x + ux * L * t + nx * d, y: A.y + uy * L * t + ny * d });

      /* ---------- 選木頭 ---------- */
      let picking = true, wrongWood = null;
      const WOODS = [
        { k: 'pine', name: '乾燥的松木枝', d: '敲起來聲音清脆，帶一點松脂香' },
        { k: 'wet', name: '剛撿的濕樹枝', d: '摸起來涼涼的，樹皮還是綠的' },
        { k: 'rot', name: '倒在地上的朽木', d: '輕輕一捏就碎成粉' },
      ];
      const woodOrder = U.shuffle([0, 1, 2]);
      const pickEls = [api.label('要削羽毛棒，選哪一根木頭？', W / 2, 78, 1.15)];
      woodOrder.forEach((wi, i) => {
        const w = WOODS[wi];
        pickEls.push(api.btn(`<b>${w.name}</b><small>${w.d}</small>`, 200 + i * 280, 470, { cls: 'site', onClick: () => pickWood(w) }));
      });
      function pickWood(w) {
        if (!picking) return;
        picking = false; pickEls.forEach(e => e.remove());
        if (w.k === 'pine') { Sfx.good(); api.toast('✓ 乾燥的針葉木最好削，松脂還能幫助點火'); }
        else {
          wrongWood = w; Sfx.bad();
          api.toast(w.k === 'wet' ? '濕樹枝削不出捲片，換成乾松木吧' : '朽木一削就碎，換成乾松木吧', 2600);
        }
      }
      function drawWoodPick(g, t) {
        woodOrder.forEach((wi, i) => {
          const k = WOODS[wi].k, x = 200 + i * 280, y = 280;
          g.save(); g.translate(x, y); g.rotate(-0.25);
          if (k === 'pine') {
            g.fillStyle = '#c8955a'; U.rr(g, -110, -22, 220, 44, 18); g.fill();
            g.fillStyle = '#e8c08a'; g.beginPath(); g.ellipse(110, 0, 10, 22, 0, 0, TAU); g.fill();
            g.fillStyle = 'rgba(255,200,80,.7)'; for (const [a, b] of [[-60, -6], [10, 8], [60, -10]]) { g.beginPath(); g.ellipse(a, b, 6, 3, 0, 0, TAU); g.fill(); }
          } else if (k === 'wet') {
            g.fillStyle = '#4a4030'; U.rr(g, -110, -18, 220, 36, 16); g.fill();
            g.fillStyle = '#5f8f3a'; for (const a of [-70, -20, 40, 80]) { g.beginPath(); g.ellipse(a, -14, 10, 5, 0.5, 0, TAU); g.fill(); }
            g.fillStyle = '#7cc4ff'; for (const a of [-40, 30]) { g.beginPath(); g.arc(a, 24 + Math.sin(t * 3 + a) * 2, 4, 0, TAU); g.fill(); }
          } else {
            g.fillStyle = '#8a8070'; U.rr(g, -110, -24, 220, 48, 14); g.fill();
            g.fillStyle = '#5a5248'; for (const [a, b, r] of [[-60, 0, 8], [-10, -10, 5], [30, 8, 9], [80, -6, 6]]) { g.beginPath(); g.arc(a, b, r, 0, TAU); g.fill(); }
            g.fillStyle = '#e8d8a8'; g.beginPath(); g.ellipse(-90, -26, 16, 7, 0, 0, TAU); g.fill();
          }
          g.restore();
        });
      }

      function begin(x, y) {
        if (done || picking) return;
        const p = U.proj(x, y, A.x, A.y, B.x, B.y);
        if (Math.abs(p.d) > R + 22 || p.t < -0.06 || p.t > 0.85) return;
        stroke = { t0: Math.max(0, p.t), tMax: Math.max(0, p.t), t: p.t, time: 0, pts: [{ x, y }], dev: 0 };
      }
      function moveTo(x, y) {
        if (!stroke) return;
        const p = U.proj(x, y, A.x, A.y, B.x, B.y);
        stroke.t = p.t; stroke.pts.push({ x, y }); if (stroke.pts.length > 30) stroke.pts.shift();
        stroke.dev = Math.max(stroke.dev, Math.abs(p.d));
        if (p.t > stroke.tMax) stroke.tMax = p.t;
        if (p.t < stroke.tMax - 0.09) {
          safety++; stroke = null; Sfx.bad(); E.shake(6);
          E.float('⚠️ 刀往自己身上拉很危險！', W / 2, 150, '#ffb3a3', 26);
          return;
        }
        if (Math.abs(p.d) > R + 40) {
          slips++; stroke = null; Sfx.bad();
          E.float('刀滑出去了！貼著木棍削', x, y - 20, '#ffd0a0', 22);
          return;
        }
        if (p.t >= 1.0) finishStroke();
      }
      function finishStroke() {
        if (!stroke) return;
        const s = stroke; stroke = null;
        const len = Math.min(1, s.tMax) - s.t0;
        const speed = len * L / Math.max(0.05, s.time);
        const tEnd = U.clamp(Math.min(1, s.tMax), 0.12, 0.95);
        let c = 0, msg, col = '#fff', size;
        if (len < 0.18) { c = 0.25; msg = '太短了，只削下木屑'; size = 8; }
        else if (speed > 1500) {
          broken++; msg = '太用力！捲片斷掉飛走了'; col = '#ffd0a0'; Sfx.snap();
          const p = ptOn(tEnd, side * R);
          E.burst(p.x, p.y, { n: 6, color: '#e8c98f', speed: 300, size: 5, shape: 'sq', grav: 600 });
          side = -side; E.float(msg, p.x + 120 * side, p.y, col, 21); return;
        }
        else if (speed < 140) { c = 0.4; msg = '太慢，刀卡住了'; size = 12; }
        else if (len >= 0.5) { c = 1.2; msg = '漂亮的長捲片！'; col = '#ffe27a'; size = 18 + len * 18; }
        else { c = 0.8; msg = '不錯！'; col = '#bfffbf'; size = 12 + len * 20; }
        credit += c;
        curls.push({ t: tEnd, side, size, grow: 0, turns: 1.4 + len * 1.6, good: c >= 0.8 });
        side = -side;
        const p = ptOn(tEnd, side * -R);
        Sfx.tone(300 + c * 200, 0.12, 'triangle', 0.1, 200);
        Sfx.noise(0.12, 0.12, 3000, 'bandpass');
        E.float(msg, p.x + side * -150, p.y, col, 21);
        if (credit >= GOAL) finish(true);
      }
      function finish(ok) {
        if (done) return; done = true; stroke = null;
        const good = curls.filter(c => c.good).length;
        let stars = 0;
        if (ok && safety === 0 && timeLeft >= 8) stars = 3;
        else if (ok && safety <= 1) stars = 2;
        else if (credit >= 3) stars = 1;
        Camp.S.flags.tinderQ = U.clamp(credit / GOAL, 0.3, 1.2); Camp.save();
        if (wrongWood) stars = Math.max(0, stars - 1);
        if (ok) Sfx.win(); else Sfx.bad();
        api.end({
          stars, lines: [
            wrongWood ? `選木頭：一開始拿了${wrongWood.name} ✗` : '選木頭：乾燥的松木 ✓',
            `削出 ${curls.length} 片捲片（漂亮的 ${good} 片）`,
            broken ? `削斷飛走 ${broken} 片` : '一片都沒削斷 👍',
            safety ? `⚠️ 刀口朝自己 ${safety} 次` : '全程刀口朝外 ✓',
          ].concat(slips ? [`刀滑出去 ${slips} 次`] : []),
          tip: '用刀安全守則：刀口永遠朝外、往遠離身體的方向削；旁邊的人要在「血圈」（手臂加刀長的範圍）之外；不用刀時收進刀鞘。',
        });
      }

      function drawCurl(g, c) {
        const base = ptOn(c.t, c.side * R);
        const k = Math.min(1, c.grow);
        g.save(); g.translate(base.x, base.y); g.rotate(ang); g.scale(1, c.side);
        g.strokeStyle = '#f3dca8'; g.lineWidth = 4; g.lineCap = 'round';
        g.beginPath();
        const n = 26, sz = c.size * k;
        for (let i = 0; i <= n; i++) {
          const f = i / n, a = f * c.turns * TAU, r = sz * (1 - f * 0.75);
          const x = -f * sz * 0.5 + Math.sin(a) * r * 0.6, y = (1 - Math.cos(a)) * r * 0.5 + f * sz * 0.3;
          if (i === 0) g.moveTo(0, 0); else g.lineTo(x, y);
        }
        g.stroke();
        g.strokeStyle = 'rgba(160,110,60,.45)'; g.lineWidth = 1.2; g.stroke();
        g.restore();
      }
      function drawStick(g) {
        g.save(); g.translate(A.x, A.y); g.rotate(ang);
        g.fillStyle = 'rgba(0,0,0,.25)'; U.rr(g, 8, -R + 10, L, R * 2, R); g.fill();
        const gr = g.createLinearGradient(0, -R, 0, R);
        gr.addColorStop(0, '#8a5d34'); gr.addColorStop(0.4, '#b07c48'); gr.addColorStop(1, '#6e4626');
        g.fillStyle = gr; U.rr(g, 0, -R, L, R * 2, R * 0.6); g.fill();
        // 被削過的淺色部分
        for (const c of curls) {
          const x1 = Math.max(0, (c.t - 0.35) * L), x2 = c.t * L;
          g.fillStyle = 'rgba(240,210,160,.55)';
          g.fillRect(x1, c.side > 0 ? R * 0.25 : -R, x2 - x1, R * 0.75);
        }
        g.strokeStyle = 'rgba(60,35,15,.5)'; g.lineWidth = 2;
        for (let i = 0; i < 8; i++) { g.beginPath(); g.moveTo(20 + i * 52, -R * 0.6 + (i % 3) * 8); g.lineTo(60 + i * 52, -R * 0.55 + (i % 3) * 8); g.stroke(); }
        g.fillStyle = '#d9b07a'; g.beginPath(); g.ellipse(0, 0, 8, R, 0, 0, TAU); g.fill();
        g.restore();
      }
      function drawKnife(g, x, y, active) {
        Camp.Gear.knife(g, x, y, ang - Math.PI / 2 + (active ? 0 : 0.5), { bl: 92, hl: 80, s: 1.05 });
      }

      api.on(window, 'keydown', e => { if (e.code === 'Space') e.preventDefault(); });
      const E = api.engine({
        update(dt, t) {
          if (picking) { api.hud('選木頭'); return; }
          if (!done) { timeLeft -= dt; if (timeLeft <= 0) finish(false); }
          if (stroke) stroke.time += dt;
          for (const c of curls) c.grow += dt * 4;
          api.hud(`${U.secs(timeLeft)} ${U.meter('火種', credit / GOAL, '#f2b632', null, 7)} <span>${Math.min(GOAL, credit).toFixed(1)}/${GOAL}</span>`);
        },
        draw(g, t) {
          const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#2b3a2a'); gr.addColorStop(1, '#4a3a28');
          g.fillStyle = gr; g.fillRect(0, 0, W, H);
          for (let i = 0; i < 14; i++) { g.fillStyle = `rgba(255,240,180,${0.03 + (i % 3) * 0.02})`; g.beginPath(); g.arc((i * 137) % W, (i * 89) % 300, 30 + (i % 4) * 20, 0, TAU); g.fill(); }
          // 樹墩
          g.fillStyle = '#5a3d26'; g.beginPath(); g.ellipse(490, 560, 190, 50, 0, 0, TAU); g.fill();
          g.fillStyle = '#c99a62'; g.beginPath(); g.ellipse(490, 540, 180, 42, 0, 0, TAU); g.fill();
          g.strokeStyle = '#a57a48'; g.lineWidth = 2; for (let r = 20; r < 170; r += 28) { g.beginPath(); g.ellipse(490, 540, r, r * 0.23, 0, 0, TAU); g.stroke(); }
          if (picking) { drawWoodPick(g, t); return; }
          drawStick(g);
          for (const c of curls) drawCurl(g, c);
          if (stroke) {
            g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 3; g.beginPath();
            stroke.pts.forEach((p, i) => i ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y)); g.stroke();
            drawKnife(g, E.P.x, E.P.y, true);
          } else if (!done) {
            const bob = (t * 0.8) % 1;
            const p0 = ptOn(0.1 + bob * 0.55, 0);
            g.globalAlpha = 0.7 * (1 - bob);
            U.text(g, '↓', p0.x + 80, p0.y, { size: 40, color: '#ffe27a' });
            g.globalAlpha = 1;
            U.text(g, '往下削', ptOn(0.12, 0).x + 130, ptOn(0.12, 0).y, { size: 20, color: '#ffe27a', stroke: 'rgba(0,0,0,.4)', sw: 4 });
            drawKnife(g, 720, 380, false);
          }
          U.text(g, '刀口朝外・往遠離身體的方向削', W / 2, 80, { size: 18, color: '#fff', stroke: 'rgba(0,0,0,.4)', sw: 4, alpha: 0.85 });
        },
        down(x, y) { begin(x, y); },
        move(x, y) { moveTo(x, y); },
        up() { finishStroke(); },
      });
    },
  });
})();
