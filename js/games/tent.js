/* 搭帳篷：撐營柱 → 敲營釘 → 拉營繩 */
(function () {
  const { U, D, Sfx, W, H } = Camp;
  const TAU = U.TAU;

  Camp.register({
    id: 'tent', title: '搭帳篷', icon: '⛺', group: 0, ambient: 'day',
    how: [
      '<b>撐營柱</b>：按住讓營柱彎起來，營柱尾端對準地上的扣環時放開',
      '<b>蓋外帳</b>：把外帳的織帶拖到<b>同顏色</b>的扣環上',
      '<b>敲營釘</b>：營釘會左右擺，在「頂端往外斜 45°」時點一下定角度；再看右邊力道條，在綠色／金色區點擊敲下去',
      '<b>拉營繩</b>：按住拉緊，張力在綠色區時放開',
      '空白鍵也可以操作；碰到地底的石頭要自己決定怎麼處理',
    ],
    tip: '營釘要斜 45° 打，頂端朝外、遠離帳篷，營繩拉的方向才會跟營釘垂直，風再大也不容易被拔起來。',
    start(api) {
      let phase = 'poles';
      let score = { poles: 0, stakes: 0, guy: 0, fly: 0 };
      const lines = [];
      let holding = false, needRelease = false;
      const bg = U.seeded(5);
      const clouds = [0, 1, 2, 3].map(i => ({ x: bg() * W, y: 60 + bg() * 90, s: 0.6 + bg() * 0.6 }));

      function drawSky(g, t) {
        D.sky(g, '#86c6ee', '#eaf3f4', 470);
        g.fillStyle = 'rgba(255,255,255,.85)';
        for (const c of clouds) {
          const x = (c.x + t * 8 * c.s) % (W + 200) - 100;
          g.beginPath(); g.ellipse(x, c.y, 60 * c.s, 18 * c.s, 0, 0, TAU); g.ellipse(x + 30 * c.s, c.y - 12 * c.s, 34 * c.s, 18 * c.s, 0, 0, TAU); g.fill();
        }
        D.mountains(g, 330, 100, '#93b2c6', 1.2);
        D.mountains(g, 380, 60, '#78a283', 2.7, 1.3);
      }

      /* ================= 撐營柱 ================= */
      const GY = 470, PL = 760, TOL = 20;
      const poles = [
        { ax: 180, start: 940, gx: 700, dir: -1, speed: 230, col: '#3a6fb0', bx: 940, done: false, fails: 0, stops: 0 },
        { ax: 780, start: 20, gx: 260, dir: 1, speed: 290, col: '#2f8a5a', bx: 20, done: false, fails: 0, stops: 0 },
      ];
      let pi = 0, rise = 0;
      const holdBtn = api.btn('👇 按住：彎營柱', W / 2, 552, { cls: 'primary big', onDown: () => press(), onUp: () => release() });
      function arcH(p) { const c = Math.abs(p.bx - p.ax); return Math.sqrt(Math.max(0, PL * PL - c * c)) * 0.5; }
      const Gr = Camp.Gear;
      function drawPole(g, p) {
        const h = arcH(p), mx = (p.ax + p.bx) / 2, pts = [];
        for (let k = 0; k <= 32; k++) { const t = k / 32; pts.push({ x: (1 - t) * (1 - t) * p.ax + 2 * (1 - t) * t * mx + t * t * p.bx, y: (1 - t) * (1 - t) * (GY - 3) + 2 * (1 - t) * t * (GY - 2 * h) + t * t * (GY - 3) }); }
        Gr.poleCurve(g, pts, { col: p.col, seg: 6 });
      }
      function drawPolesScene(g, t) {
        drawSky(g, t);
        g.fillStyle = '#7fae5a'; g.fillRect(0, GY - 10, W, H - GY + 10);
        g.fillStyle = 'rgba(52,120,190,.5)'; g.fillRect(200, GY - 6, 560, 8);
        // 帳篷布
        const hf = rise * 270;
        g.fillStyle = '#e8742a';
        if (rise > 0) {
          g.beginPath(); g.moveTo(180, GY); g.quadraticCurveTo(480, GY - 2 * hf, 780, GY); g.closePath(); g.fill();
          g.fillStyle = '#c85a1c'; g.beginPath(); g.moveTo(480, GY - hf); g.quadraticCurveTo(700, GY - hf * 0.9, 780, GY); g.lineTo(560, GY); g.closePath(); g.fill();
          if (rise > 0.8) { g.fillStyle = '#3a2a20'; g.beginPath(); g.moveTo(420, GY); g.quadraticCurveTo(440, GY - 140 * rise, 480, GY - 150 * rise); g.quadraticCurveTo(520, GY - 140 * rise, 540, GY); g.closePath(); g.fill(); }
        } else {
          g.beginPath(); g.ellipse(480, GY - 2, 300, 10, 0, 0, TAU); g.fill();
        }
        // 扣環
        for (const p of poles) {
          const isCur = poles[pi] === p && !p.done;
          if (isCur) {
            const near = Math.abs(p.bx - p.gx) <= TOL;
            g.strokeStyle = near ? '#5fe07a' : `rgba(255,223,106,${0.5 + 0.5 * Math.sin(t * 8)})`; g.lineWidth = 4;
            g.beginPath(); g.ellipse(p.gx, GY, 22, 8, 0, 0, TAU); g.stroke();
            U.text(g, '扣環', p.gx, GY + 28, { size: 15, color: '#fff', stroke: 'rgba(0,0,0,.4)', sw: 4 });
          }
          for (const rx of [p.gx, p.ax]) Gr.grommet(g, rx < 480 ? rx + 14 : rx - 14, GY + 2, p.col, rx < 480 ? -1 : 1);
        }
        for (let i = 0; i <= Math.min(pi, 1); i++) drawPole(g, poles[i]);
        if (phase === 'poles' && pi < 2) U.text(g, `第 ${pi + 1} 支營柱`, W / 2, 80, { size: 22, color: '#fff', stroke: 'rgba(0,0,0,.45)' });
      }
      function updatePoles(dt) {
        if (rise > 0 && rise < 1) rise = Math.min(1, rise + dt * 1.2);
        const p = poles[pi]; if (!p || p.done) return;
        if (holding && !needRelease) {
          p.bx += p.dir * p.speed * dt;
          const passed = p.dir < 0 ? p.bx < p.gx - 40 : p.bx > p.gx + 40;
          if (passed) snapBack(p, '啪！彎過頭，營柱彈回去了');
        }
        api.hud(`營柱 ${pi + 1}/2 <span>彈回 ${p.fails} 次</span>`);
      }
      function snapBack(p, msg) {
        p.fails++; p.bx = p.start; needRelease = true; holding = false;
        Sfx.bad(); Sfx.whoosh(); E.shake(8); E.float(msg, W / 2, 200, '#ffb3a3', 24);
      }
      function releasePole() {
        const p = poles[pi]; if (!p || p.done) return;
        const d = Math.abs(p.bx - p.gx);
        if (d <= TOL) {
          p.done = true; p.bx = p.gx; Sfx.snap(); Sfx.good(); E.float('喀！卡進扣環', p.gx, GY - 60, '#bfffbf', 24);
          E.burst(p.gx, GY, { n: 10, color: '#ffdf6a', speed: 160, size: 3 });
          score.poles += U.clamp(1 - 0.3 * p.fails - Math.min(0.2, 0.05 * p.stops), 0.2, 1);
          pi++;
          if (pi >= 2) {
            api.after(0.4, () => { rise = 0.01; Sfx.whoosh(); });
            api.after(1.7, () => { holdBtn.remove(); api.msg('⛺ 內帳立起來了！<br>接下來蓋上<b>外帳</b>：把同顏色的織帶和扣環扣在一起。', '蓋外帳', startFly); });
          }
        } else {
          const passed = p.dir < 0 ? p.bx < p.gx : p.bx > p.gx;
          if (passed) snapBack(p, '放太晚了，營柱滑掉彈回去！');
          else { p.stops++; api.toast('還差一點，繼續按住～'); }
        }
      }

      /* ================= 蓋外帳（同色扣） ================= */
      const COLS = [['紅', '#d9483b'], ['藍', '#3f7fb5'], ['黃', '#f2c232'], ['綠', '#4caf50']];
      const BPOS = [[300, 478], [660, 478], [372, 438], [588, 438]];
      let buckles = [], tabs = [], dragTab = null, flyMist = 0, flyDone = 0;
      function startFly() {
        phase = 'fly';
        const bc = U.shuffle([0, 1, 2, 3]), tc = U.shuffle([0, 1, 2, 3]);
        buckles = BPOS.map((p, i) => ({ x: p[0], y: p[1], c: bc[i], done: false }));
        tabs = tc.map((c, i) => ({ c, x: 300 + i * 120, y: 548, hx: 300 + i * 120, hy: 548, done: false }));
        api.label('把外帳織帶拖到<b style="color:#ffe27a">同顏色</b>的扣環上', W / 2, 80, 1.15);
      }
      function dropTab(t) {
        const b = buckles.find(b => !b.done && U.dist(t.x, t.y, b.x, b.y) < 42);
        if (!b) { t.x = t.hx; t.y = t.hy; return; }
        if (b.c === t.c) {
          b.done = t.done = true; t.x = b.x; t.y = b.y; flyDone++; Sfx.snap(); Sfx.good(); Camp.buzz(15);
          E.float('喀！', b.x, b.y - 30, '#bfffbf', 22);
          if (flyDone >= 4) {
            phase = 'flyDone'; api.ui.querySelectorAll('.label').forEach(l => l.remove());
            score.fly = U.clamp(1 - 0.25 * flyMist, 0, 1);
            lines.push(flyMist ? `外帳：扣錯 ${flyMist} 次` : '外帳：顏色全部對上，門口對齊 ✓');
            api.after(0.9, () => api.msg('外帳蓋好了，門也對齊了！<br>接下來用營釘把四個角固定好。', '敲營釘', startStakes));
          }
        } else {
          flyMist++; Sfx.bad(); E.shake(4);
          E.float(`${COLS[t.c][0]}色織帶扣到${COLS[b.c][0]}色扣環，外帳會裝反、門對不上！`, W / 2, 200, '#ffb3a3', 20);
          t.x = t.hx; t.y = t.hy;
        }
      }
      function drawFlyScene(g, t) {
        drawSky(g, t);
        g.fillStyle = '#7fae5a'; g.fillRect(0, GY - 10, W, H - GY + 10);
        D.tent(g, 480, 478, 1.45, '#f1e4c4', '#d8c8a4');
        const k = flyDone / 4, lift = (1 - k) * 46;
        g.save(); g.globalAlpha = 0.45 + 0.55 * k; D.tent(g, 480, 478 - lift, 1.58, '#2f7a5a', '#245f46'); g.restore();
        for (const b of buckles) {
          if (b.done) {
            g.strokeStyle = COLS[b.c][1]; g.lineWidth = 7; g.beginPath(); g.moveTo(b.x + (b.x < 480 ? 18 : -18), b.y - 46 - lift); g.lineTo(b.x, b.y - 46); g.stroke();
            Gr.buckle(g, b.x, b.y, -Math.PI / 2, COLS[b.c][1], 'both', 0.85);
          } else {
            Gr.buckle(g, b.x, b.y + 4, -Math.PI / 2, COLS[b.c][1], 'female', 0.85);
            g.strokeStyle = `rgba(255,255,255,${0.35 + 0.3 * Math.sin(t * 5)})`; g.lineWidth = 2; g.beginPath(); g.arc(b.x, b.y - 4, 20, 0, TAU); g.stroke();
          }
        }
        for (const tb of tabs) {
          if (tb.done) continue;
          g.strokeStyle = COLS[tb.c][1]; g.globalAlpha = 0.75; g.lineWidth = 7; g.beginPath(); g.moveTo(480, 300); g.lineTo(tb.x, tb.y - 46); g.stroke(); g.globalAlpha = 1;
          Gr.buckle(g, tb.x, tb.y, -Math.PI / 2, COLS[tb.c][1], 'male', 0.85);
          U.text(g, COLS[tb.c][0], tb.x + 26, tb.y - 22, { size: 14, color: '#fff', stroke: 'rgba(0,0,0,.45)', sw: 3 });
        }
        api.hud(`外帳 ${flyDone}/4 <span>扣錯 ${flyMist} 次</span>`);
      }

      /* ================= 敲營釘 ================= */
      const SGY = 380, LS = 150;
      const SOILS = { soft: { name: '鬆軟草地', k: 1.3, col: [122, 88, 56] }, normal: { name: '一般泥土', k: 1, col: [110, 78, 50] }, hard: { name: '硬土碎石', k: 0.72, col: [118, 100, 82] } };
      let stakes = [], si = 0;
      const soilStones = []; for (let i = 0; i < 40; i++) soilStones.push({ x: bg() * W, y: SGY + 20 + bg() * 200, r: 2 + bg() * 6 });
      let gauge = 0, gdir = 1, swing = 0, rockBtns = [];
      function startStakes() {
        phase = 'stakes'; si = 0;
        const soils = U.shuffle(['soft', 'normal', 'hard', 'normal']);
        const rockAt = U.randi(1, 3);
        stakes = soils.map((s, i) => ({ soil: s, rock: i === rockAt, rockShown: false, angle: 0, aimT: U.rand(0, 3), st: 'aim', depth: 0, hits: 0, thumbs: 0, bent: false, moved: false, px: 430, aScore: 0 }));
        api.toast('營釘在擺動：頂端往外斜 45° 時點一下！');
      }
      function stake() { return stakes[si]; }
      function stakeGeo(s) {
        const th = s.angle * Math.PI / 180, ux = Math.sin(th), uy = -Math.cos(th);
        const buried = s.depth * 0.8 * LS;
        return { ux, uy, buried, hx: s.px + ux * (LS - buried), hy: SGY + uy * (LS - buried), tx: s.px - ux * buried, ty: SGY - uy * buried };
      }
      function tapStake() {
        const s = stake(); if (!s) return;
        if (s.st === 'aim') {
          s.st = 'hammer'; gauge = 0; gdir = 1;
          const a = s.angle;
          if (a < 0) { s.aScore = 0; Sfx.bad(); E.float('✗ 倒向帳篷了！一拉就會拔出來', W / 2, 150, '#ffb3a3', 22); }
          else {
            const err = Math.abs(a - 45); s.aScore = Math.max(0, 1 - err / 30);
            if (err < 8) { Sfx.good(); E.float(`✓ ${Math.round(a)}° 完美角度！`, W / 2, 150, '#bfffbf', 24); }
            else { Sfx.tick(); E.float(`${Math.round(a)}°　${a < 45 ? '有點太直' : '有點太斜'}`, W / 2, 150, '#fff', 22); }
          }
          return;
        }
        if (s.st !== 'hammer') return;
        swing = 0.001;
        const p = gauge, soil = SOILS[s.soil];
        if (p < 0.12) {
          s.thumbs++; Sfx.ouch(); E.shake(12); E.float('哎唷！敲到手指了！', W / 2, 160, '#ff9a8a', 28);
          E.burst(560, 300, { n: 10, color: '#ffdf6a', speed: 220, size: 4, grav: 0 });
          return;
        }
        s.hits++;
        let add, msg, col = '#fff';
        if (p > 0.9) {
          if (s.soil === 'hard') { s.bent = true; add = 0.4; msg = '太大力！營釘敲彎了…'; col = '#ffb3a3'; Sfx.clang(); E.shake(8); }
          else { add = 0.36 * soil.k; msg = '大力！'; Sfx.thunk(); E.shake(6); }
        } else if (p >= 0.7 && p <= 0.82) { add = 0.42 * soil.k; msg = '完美一擊！'; col = '#ffe27a'; Sfx.thunk(); E.shake(5); }
        else if (p >= 0.55) { add = 0.28 * soil.k; msg = '好！'; col = '#bfffbf'; Sfx.thunk(); E.shake(3); }
        else { add = 0.1 * soil.k; msg = '太輕了'; Sfx.thunk(); }
        const geo = stakeGeo(s);
        E.burst(s.px, SGY, { n: 8, color: U.rgb(soil.col), speed: 150, size: 3, angle: -Math.PI / 2, spread: 1.2 });
        E.float(msg, geo.hx + 40, geo.hy - 30, col, 22);
        s.depth += add;
        if (s.rock && !s.rockShown && s.depth >= 0.45) {
          s.depth = 0.45; s.rockShown = true; s.st = 'rock'; Sfx.clang(); E.shake(6);
          E.burst(s.px, SGY + 40, { n: 14, color: '#ffe27a', speed: 240, size: 2, shape: 'spark', grav: 0 });
          api.after(0.35, () => {
            const lbl = api.label('鏗！地底下有顆石頭，怎麼辦？', W / 2, 215, 1.25);
            rockBtns = [
              lbl,
              api.btn('拔起來，往旁邊換個位置', 330, 470, { cls: 'green', onClick: () => rockChoice('move') }),
              api.btn('用力硬敲下去', 640, 470, { cls: 'red', onClick: () => rockChoice('force') }),
            ];
          });
          return;
        }
        if (s.depth >= 1) completeStake(s);
      }
      function rockChoice(c) {
        const s = stake(); rockBtns.forEach(b => b.remove()); rockBtns = [];
        if (c === 'move') {
          s.moved = true; s.rock = false; s.rockShown = false; s.depth = 0; s.px = 470; s.st = 'hammer';
          Sfx.good(); E.float('✓ 換個位置重新敲', W / 2, 150, '#bfffbf', 24);
        } else {
          s.bent = true; s.depth = 1; Sfx.clang(); E.shake(10);
          E.float('營釘彎掉了，勉強固定…', W / 2, 150, '#ffb3a3', 24);
          completeStake(s);
        }
      }
      function completeStake(s) {
        s.depth = Math.min(1, s.depth); s.st = 'done';
        const eff = s.hits <= 3 ? 1 : s.hits <= 5 ? 0.7 : 0.45;
        const sc = U.clamp(0.5 * s.aScore + 0.5 * eff - 0.25 * s.thumbs - (s.bent ? 0.5 : 0), 0, 1);
        s.score = sc; score.stakes += sc;
        Sfx.good(); E.float('固定！', s.px, SGY - 120, '#bfffbf', 28);
        api.after(0.9, () => {
          si++;
          if (si >= stakes.length) {
            const bent = stakes.filter(x => x.bent).length, th = stakes.reduce((a, x) => a + x.thumbs, 0);
            lines.push(`營釘：${stakes.filter(x => x.aScore > 0.7).length}/4 根角度漂亮${bent ? `，敲彎 ${bent} 根` : ''}${th ? `，敲到手指 ${th} 次` : ''}`);
            api.msg('四個角都固定好了！<br>最後把<b>營繩</b>拉緊，帳篷才不怕風。', '拉營繩', startGuy);
            phase = 'stakesDone';
          } else api.toast(`第 ${si + 1} 根：${SOILS[stakes[si].soil].name}`);
        });
      }
      function updateStakes(dt) {
        const s = stake(); if (!s) return;
        if (s.st === 'aim') { s.aimT += dt; const w = 1.7 + si * 0.35; s.angle = 62 * Math.sin(s.aimT * w); }
        if (s.st === 'hammer') {
          const sp = 1.15 + si * 0.18;
          gauge += gdir * sp * dt;
          if (gauge > 1) { gauge = 1; gdir = -1; } if (gauge < 0) { gauge = 0; gdir = 1; }
        }
        if (swing > 0) { swing += dt; if (swing > 0.3) swing = 0; }
        api.hud(`營釘 ${Math.min(si + 1, 4)}/4 <span>${SOILS[s.soil].name}</span>`);
      }
      function drawHammer(g, s, geo) {
        const gx = geo.hx + 125, gy = geo.hy - 18;
        let a = 0.9;
        if (swing > 0) a = swing < 0.07 ? 0.9 * (1 - swing / 0.07) : 0.9 * Math.min(1, (swing - 0.07) / 0.2);
        const ox = -125, oy = 18;
        const hx = gx + ox * Math.cos(a) - oy * Math.sin(a), hy = gy + ox * Math.sin(a) + oy * Math.cos(a);
        const hgx = gx + 30 * Math.cos(a), hgy = gy + 30 * Math.sin(a);
        const th = Math.atan2(hgy - hy, hgx - hx) - Math.PI / 2, d = Math.hypot(hgx - hx, hgy - hy);
        Gr.hammer(g, hx, hy - 14, th, d / 105);
        g.fillStyle = '#f0c8a0'; g.beginPath(); g.arc(hx + (hgx - hx) * 1.02, hy - 14 + (hgy - hy) * 1.02, 13, 0, TAU); g.fill();
      }
      function drawStakesScene(g, t) {
        const s = stake() || stakes[stakes.length - 1];
        const soil = SOILS[s.soil];
        D.sky(g, '#86c6ee', '#eaf3f4', SGY);
        D.mountains(g, 260, 90, '#93b2c6', 1.6);
        // 帳篷一角
        g.fillStyle = '#e8742a'; g.beginPath(); g.moveTo(-40, SGY); g.lineTo(-40, 40); g.quadraticCurveTo(200, 120, 300, SGY); g.closePath(); g.fill();
        g.fillStyle = '#c85a1c'; g.beginPath(); g.moveTo(180, 150); g.quadraticCurveTo(250, 220, 300, SGY); g.lineTo(220, SGY); g.closePath(); g.fill();
        // 土壤剖面
        const sg = g.createLinearGradient(0, SGY, 0, H);
        sg.addColorStop(0, U.rgb(soil.col)); sg.addColorStop(1, U.rgb(U.mix(soil.col, [40, 28, 20], 0.6)));
        g.fillStyle = sg; g.fillRect(0, SGY, W, H - SGY);
        g.fillStyle = 'rgba(0,0,0,.12)'; for (const st of soilStones) { g.beginPath(); g.arc(st.x, st.y, st.r * (s.soil === 'hard' ? 1.6 : 1), 0, TAU); g.fill(); }
        g.fillStyle = '#6f9c4a'; g.fillRect(0, SGY - 8, W, 10);
        for (let x = 0; x < W; x += 12) { g.strokeStyle = '#5e8a3d'; g.lineWidth = 2; g.beginPath(); g.moveTo(x, SGY - 4); g.lineTo(x + 4, SGY - 14); g.stroke(); }
        U.text(g, `地面：${soil.name}`, 120, SGY + 40, { size: 17, color: '#fff', stroke: 'rgba(0,0,0,.4)', sw: 4 });
        // 地底石頭
        if (s.rockShown) {
          g.fillStyle = '#8c8b84'; g.beginPath(); g.ellipse(s.px - 20, SGY + 92, 60, 30, 0.2, 0, TAU); g.fill();
          g.fillStyle = 'rgba(255,255,255,.2)'; g.beginPath(); g.ellipse(s.px - 30, SGY + 80, 25, 8, 0.2, 0, TAU); g.fill();
        }
        const geo = stakeGeo(s);
        // 營帶
        g.strokeStyle = '#2b2b2b'; g.lineWidth = 4; g.beginPath(); g.moveTo(300, SGY - 4); g.lineTo(geo.hx, geo.hy + 6); g.stroke();
        // 量角器
        if (s.st === 'aim') {
          g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 2; g.beginPath(); g.arc(s.px, SGY, 110, -Math.PI / 2 - 1.1, -Math.PI / 2 + 1.1); g.stroke();
          const a45 = -Math.PI / 2 + Math.PI / 4;
          g.setLineDash([6, 6]); g.strokeStyle = 'rgba(120,255,140,.8)'; g.beginPath(); g.moveTo(s.px, SGY); g.lineTo(s.px + Math.cos(a45) * 150, SGY + Math.sin(a45) * 150); g.stroke(); g.setLineDash([]);
          U.text(g, '45°', s.px + Math.cos(a45) * 168, SGY + Math.sin(a45) * 168, { size: 16, color: '#bfffbf', stroke: 'rgba(0,0,0,.4)', sw: 4 });
          U.text(g, `${Math.round(s.angle)}°`, s.px, SGY - 175, { size: 26, color: '#fff', stroke: 'rgba(0,0,0,.45)' });
          U.text(g, '← 帳篷', 110, SGY - 30, { size: 17, color: '#fff', stroke: 'rgba(0,0,0,.4)', sw: 4 });
          U.text(g, '點一下鎖定角度', W / 2 + 160, 110, { size: 20, color: '#fff', stroke: 'rgba(0,0,0,.45)' });
        }
        // 營釘
        Gr.stake(g, geo.hx, geo.hy, -geo.ux, -geo.uy, LS, s.bent ? { bend: -0.7, kink: Math.max(8, LS - geo.buried - 10) } : {});
        if (s.st === 'hammer' || s.st === 'done' || swing > 0) drawHammer(g, s, geo);
        // 深度
        U.text(g, `打入 ${Math.round(Math.min(1, s.depth) * 100)}%`, s.px, H - 30, { size: 18, color: '#fff', stroke: 'rgba(0,0,0,.4)', sw: 4 });
        // 力道條
        if (s.st === 'hammer') {
          const x = 860, y0 = 140, hgt = 320, w = 34;
          const zones = [[0, 0.12, '#d9483b'], [0.12, 0.55, '#8b8b8b'], [0.55, 0.9, '#5fbf5a'], [0.7, 0.82, '#f2c232'], [0.9, 1, '#e8742a']];
          g.fillStyle = 'rgba(0,0,0,.35)'; U.rr(g, x - w / 2 - 6, y0 - 6, w + 12, hgt + 12, 10); g.fill();
          for (const [a, b, c] of zones) { g.fillStyle = c; g.fillRect(x - w / 2, y0 + hgt * (1 - b), w, hgt * (b - a)); }
          const py = y0 + hgt * (1 - gauge);
          g.fillStyle = '#fff'; g.beginPath(); g.moveTo(x - w / 2 - 16, py - 9); g.lineTo(x - w / 2 - 2, py); g.lineTo(x - w / 2 - 16, py + 9); g.closePath(); g.fill();
          g.fillRect(x - w / 2, py - 2, w, 4);
          U.text(g, '力道', x, y0 - 22, { size: 16, color: '#fff', stroke: 'rgba(0,0,0,.4)', sw: 4 });
          U.text(g, '手指', x + 40, y0 + hgt * 0.94, { size: 12, color: '#ffb3a3', align: 'left', stroke: 'rgba(0,0,0,.5)', sw: 3 });
          U.text(g, '完美', x + 40, y0 + hgt * 0.24, { size: 12, color: '#ffe27a', align: 'left', stroke: 'rgba(0,0,0,.5)', sw: 3 });
        }
        U.text(g, `營釘 ${Math.min(si + 1, 4)} / 4`, 120, 76, { size: 22, color: '#fff', stroke: 'rgba(0,0,0,.45)' });
      }

      /* ================= 拉營繩 ================= */
      let gi = 0, T = 0, adj = 0, guyScores = [], gustT = 3, gust = 0, guyState = 'pull';
      const LOOP = { x: 430, y: 300 }, STK = { x: 800, y: 470 };
      const ZONE = [0.55, 0.8];
      function startGuy() {
        phase = 'guy'; gi = 0; T = 0; adj = 0; guyState = 'pull';
        guyBtn = api.btn('👇 按住：拉緊營繩', W / 2, 552, { cls: 'primary big', onDown: () => press(), onUp: () => release() });
        api.toast('按住拉緊，張力進綠色區就放開');
      }
      let guyBtn = null;
      function releaseGuy() {
        if (guyState !== 'pull') return;
        if (T >= ZONE[0] && T <= ZONE[1]) {
          const perfect = T >= 0.62 && T <= 0.74;
          const sc = U.clamp(1 - 0.2 * adj + (perfect ? 0.1 : 0), 0.2, 1);
          guyScores.push(sc); Sfx.good(); E.float(perfect ? '剛剛好！繃得漂亮' : '可以！', 620, 300, '#bfffbf', 26);
          guyState = 'ok';
          api.after(1.0, () => {
            gi++; T = 0; adj = 0; guyState = 'pull';
            if (gi >= 3) finishTent();
            else api.toast(`第 ${gi + 1} 條營繩`);
          });
        } else if (T < ZONE[0]) {
          if (T > 0.02) { adj++; E.float('還太鬆，風一吹會啪啪響', 620, 300, '#fff', 20); Sfx.tick(); }
        } else {
          adj++; T = 0.42; Sfx.bad(); E.float('太緊了！布被拉變形，放鬆一點', 620, 300, '#ffb3a3', 20);
        }
      }
      function updateGuy(dt) {
        if (guyState === 'pull' && holding && !needRelease) {
          T += 0.42 * dt;
          if (T >= 1) { T = 0; adj += 2; needRelease = true; holding = false; Sfx.snap(); Sfx.bad(); E.shake(8); E.float('啪！調節片滑脫了', 620, 300, '#ffb3a3', 24); }
        }
        gustT -= dt; if (gustT <= 0) { gust = 1; gustT = U.rand(2.5, 4.5); Sfx.whoosh(); for (let i = 0; i < 6; i++) E.burst(-10, U.rand(150, 420), { n: 1, color: U.pick(['#c9a23a', '#7aa84a', '#a86b2a']), speed: 500, angle: 0, spread: 0.2, grav: 30, shape: 'leaf', size: 6, life: 2 }); }
        gust = Math.max(0, gust - dt * 0.7);
        api.hud(`營繩 ${Math.min(gi + 1, 3)}/3 ${U.meter('張力', T, T > ZONE[1] ? '#e8742a' : T >= ZONE[0] ? '#5fbf5a' : '#f2b632', ZONE, 8)}`);
      }
      function drawGuyScene(g, t) {
        drawSky(g, t);
        g.fillStyle = '#7fae5a'; g.fillRect(0, GY - 10, W, H - GY + 10);
        const loose = Math.max(0, ZONE[0] - T) / ZONE[0];
        const flap = (0.25 + gust) * loose * Math.sin(t * 22) * 14;
        g.fillStyle = '#e8742a'; g.beginPath(); g.moveTo(70, GY); g.quadraticCurveTo(300, GY - 520 + flap, 540 + flap * 0.4, GY); g.closePath(); g.fill();
        g.fillStyle = '#c85a1c'; g.beginPath(); g.moveTo(320, 215 + flap * 0.4); g.quadraticCurveTo(480, 260 + flap, 540 + flap * 0.4, GY); g.lineTo(420, GY); g.closePath(); g.fill();
        g.fillStyle = '#3a2a20'; g.beginPath(); g.moveTo(230, GY); g.quadraticCurveTo(260, 330, 300, 320); g.quadraticCurveTo(340, 330, 370, GY); g.closePath(); g.fill();
        // 營釘
        g.save(); g.beginPath(); g.rect(0, 0, W, GY + 2); g.clip(); Gr.stake(g, STK.x + 14, STK.y - 24, -0.5, 0.86, 90, { cord: false }); g.restore();
        // 營繩
        const hx = STK.x + 14, hy = STK.y - 16;
        const sag = Math.pow(1 - Math.min(1, T), 2) * 110 + loose * Math.sin(t * 18) * 12 * (0.3 + gust);
        const mx = (LOOP.x + hx) / 2, my = (LOOP.y + hy) / 2 + sag;
        g.strokeStyle = T > ZONE[1] ? '#ff9a6a' : '#fff4c0'; g.lineWidth = 3;
        g.beginPath(); g.moveTo(LOOP.x + flap * 0.3, LOOP.y); g.quadraticCurveTo(mx, my, hx, hy); g.stroke();
        // 調節片
        const at = 0.82 - Math.min(1, T) * 0.25;
        const ax = (1 - at) * (1 - at) * LOOP.x + 2 * (1 - at) * at * mx + at * at * hx;
        const ay = (1 - at) * (1 - at) * LOOP.y + 2 * (1 - at) * at * my + at * at * hy;
        Gr.tensioner(g, ax, ay, Math.atan2(hy - LOOP.y, hx - LOOP.x), 1.1, T > ZONE[1] ? '#ff9a6a' : '#fff4c0');
        g.fillStyle = '#ffdf6a'; g.beginPath(); g.arc(LOOP.x + flap * 0.3, LOOP.y, 6, 0, TAU); g.fill();
        U.text(g, `第 ${Math.min(gi + 1, 3)} 條營繩`, W / 2, 80, { size: 22, color: '#fff', stroke: 'rgba(0,0,0,.45)' });
        if (loose > 0.3 && gust > 0.3) U.text(g, '啪啪啪～', 300, 170, { size: 22, color: '#fff', alpha: gust, stroke: 'rgba(0,0,0,.4)' });
        // 張力條
        const x0 = 640, y0 = 140, w = 260;
        g.fillStyle = 'rgba(0,0,0,.35)'; U.rr(g, x0 - 6, y0 - 6, w + 12, 30, 10); g.fill();
        g.fillStyle = '#8b8b8b'; g.fillRect(x0, y0, w, 18);
        g.fillStyle = '#5fbf5a'; g.fillRect(x0 + w * ZONE[0], y0, w * (ZONE[1] - ZONE[0]), 18);
        g.fillStyle = '#f2c232'; g.fillRect(x0 + w * 0.62, y0, w * 0.12, 18);
        g.fillStyle = '#e8742a'; g.fillRect(x0 + w * ZONE[1], y0, w * (1 - ZONE[1]), 18);
        g.fillStyle = '#fff'; g.fillRect(x0 + w * Math.min(1, T) - 2, y0 - 6, 4, 30);
        U.text(g, '張力', x0 - 30, y0 + 9, { size: 16, color: '#fff', stroke: 'rgba(0,0,0,.4)', sw: 4 });
      }
      function finishTent() {
        phase = 'done'; if (guyBtn) guyBtn.remove();
        score.guy = guyScores.reduce((a, b) => a + b, 0);
        lines.unshift(`營柱：${poles.map(p => p.fails ? `彈回 ${p.fails} 次` : '一次到位').join('、')}`);
        lines.push(`營繩：${guyScores.filter(s => s >= 0.9).length}/3 條一次拉到剛好`);
        const total = score.poles * 1 + score.stakes + score.guy + score.fly; // 2 + 4 + 3 + 1 = 10
        const stars = U.starsFrom(total, [8.4, 6.4, 3.9]);
        Camp.S.flags.tent = stars; Camp.save();
        Sfx.win();
        api.end({ stars, lines, tip: '營繩不是越緊越好：太鬆會啪啪作響、帳篷布積水；太緊會把布拉變形、甚至拔起營釘。晚上氣溫下降、露水讓繩子變緊，睡前最好再檢查一次。' });
      }

      api.dbg = () => ({ phase, bx: poles[pi] && poles[pi].bx, gx: poles[pi] && poles[pi].gx, st: stake() && stake().st, angle: stake() && stake().angle, gauge, T, guyState, buckles: buckles.map(b => [b.x, b.y, b.c, b.done]), tabs: tabs.map(t => [t.x, t.y, t.c, t.done]) });
      /* ================= 輸入 ================= */
      function press() { if (needRelease) return; holding = true; }
      function release() {
        const was = holding; holding = false;
        if (needRelease) { needRelease = false; return; }
        if (!was) return;
        if (phase === 'poles') releasePole();
        else if (phase === 'guy') releaseGuy();
      }
      api.on(window, 'keydown', e => {
        if (e.code !== 'Space' || e.repeat) return; e.preventDefault();
        if (phase === 'stakes') tapStake(); else press();
      });
      api.on(window, 'keyup', e => { if (e.code === 'Space') { e.preventDefault(); if (phase !== 'stakes') release(); } });

      const E = api.engine({
        update(dt) {
          if (phase === 'poles') updatePoles(dt);
          else if (phase === 'stakes') updateStakes(dt);
          else if (phase === 'guy') updateGuy(dt);
          else if (phase === 'stakesDone' || phase === 'done') { if (rise < 1 && rise > 0) rise += dt; }
        },
        draw(g, t) {
          if (phase === 'poles') drawPolesScene(g, t);
          else if (phase === 'stakes' || phase === 'stakesDone') drawStakesScene(g, t);
          else if (phase === 'fly' || phase === 'flyDone') drawFlyScene(g, t);
          else drawGuyScene(g, t);
        },
        down(x, y) {
          if (phase === 'stakes') tapStake(); else if (phase === 'poles' || phase === 'guy') press();
          else if (phase === 'fly') { const tb = tabs.find(tb => !tb.done && U.dist(x, y, tb.x, tb.y) < 32); if (tb) { dragTab = tb; Sfx.tick(); } }
        },
        move(x, y) { if (dragTab) { dragTab.x = x; dragTab.y = y; } },
        up() { if (phase === 'poles' || phase === 'guy') release(); if (dragTab) { const tb = dragTab; dragTab = null; dropTab(tb); } },
      });
    },
  });
})();
