/* 烤棉花糖：高度、轉動、別燒起來 */
(function () {
  const { U, D, Sfx, W, H } = Camp;
  const TAU = U.TAU;
  const N = 8;
  const RAMP = [[0, [252, 250, 244]], [0.5, [246, 228, 186]], [1.0, [224, 166, 88]], [1.35, [160, 96, 46]], [2.0, [40, 30, 26]]];

  Camp.register({
    id: 'marsh', title: '烤棉花糖', icon: '🍡', group: 1, ambient: 'fire',
    how: [
      '按住畫面<b>上下拖</b>：調整棉花糖離火的高度',
      '<b>左右拖</b>：轉動竹籤，讓每一面都烤到（右上角圓環看各面顏色）',
      '在火焰<b>上方</b>的熱氣烤，伸進火焰裡會燒起來！燒起來就趕快按「吹熄」或用力甩',
      '烤好按「完成」，一共三顆',
    ],
    tip: '烤棉花糖要找「炭火」而不是火焰：在火焰上方一點點、慢慢轉，外層會烤成焦糖色，裡面變得軟綿綿。',
    start(api) {
      const FX = 480, FY = 560;            // 火堆底部
      let toast = new Array(N).fill(0), rot = 0, my = 260, burning = 0, charred = false;
      let count = 0, results = [], drag = null, shake = [], done = false, wait = false;
      const MX = 480;
      const blowBtn = api.btn('💨 吹熄', 120, 552, { cls: 'blue', onClick: () => blowOut() });
      const doneBtn = api.btn('✅ 烤好了', 840, 552, { cls: 'green big', onClick: () => finishOne() });
      const lbl = api.label('', W / 2, 80, 1.1);

      function flameTop(t) { return FY - 1.5 * D.flameH(t, 1); }
      function heatAt(t) {
        const gap = flameTop(t) - (my + 26);
        if (gap <= 0) return { h: 3.0, zone: 'fire' };
        if (gap < 55) return { h: 1.45, zone: 'hot' };
        if (gap < 150) return { h: 1.0 - (gap - 55) / 95 * 0.3, zone: 'good' };
        if (gap < 300) return { h: 0.7 * (1 - (gap - 150) / 150), zone: 'far' };
        return { h: 0, zone: 'far' };
      }
      function blowOut() {
        if (burning > 0 && !charred) {
          burning = 0; Sfx.whoosh(); E.float('呼～熄了', MX, my - 60, '#bfe6ff', 22);
          E.burst(MX, my - 20, { n: 8, color: '#888', speed: 60, angle: -Math.PI / 2, spread: 0.5, grav: -40, shape: 'smoke', size: 8, life: 1.2 });
        } else Sfx.tick();
      }
      function faceColor(a) {
        // a：相對棉花糖的角度
        let f = ((a / (TAU / N)) % N + N) % N;
        const i0 = Math.floor(f), i1 = (i0 + 1) % N, k = f - i0;
        return U.ramp(RAMP, toast[i0] * (1 - k) + toast[i1] * k);
      }
      function evaluate() {
        const good = toast.filter(v => v >= 0.8 && v <= 1.3).length;
        const black = toast.filter(v => v > 1.6).length;
        const raw = toast.filter(v => v < 0.45).length;
        let s, msg;
        if (black >= 6) { s = 0; msg = '黑炭棉花糖（有人就愛這一味）'; }
        else if (good >= 7) { s = 3; msg = '完美金黃！外脆內軟 ✨'; }
        else if (good >= 5) { s = 2; msg = '烤得不錯，有點不均勻'; }
        else if (good >= 3) { s = 1; msg = raw >= 3 ? '有一面還是白的…' : '有點焦了'; }
        else { s = 0; msg = raw >= 5 ? '幾乎沒烤到，還是冰的' : '烤得不太平均'; }
        return { s, msg, good, black };
      }
      function finishOne() {
        if (done || wait) return;
        if (burning > 0) { api.toast('先把火吹熄！'); return; }
        const r = evaluate(); r.toast = toast.slice(); results.push(r); count++;
        Sfx[r.s >= 2 ? 'good' : r.s ? 'pop' : 'bad']();
        E.float(`${'★'.repeat(r.s)}${'☆'.repeat(3 - r.s)} ${r.msg}`, W / 2, 200, r.s >= 2 ? '#ffe27a' : '#fff', 24);
        wait = true;
        api.after(1.3, () => {
          wait = false;
          if (count >= 3) finish();
          else { toast = new Array(N).fill(0); rot = U.rand(0, TAU); my = 230; burning = 0; charred = false; api.toast(`第 ${count + 1} 顆棉花糖`); }
        });
      }
      /* ---------- s'more ---------- */
      const SEQ = ['cracker', 'choc', 'mallow', 'cracker'];
      let smore = null, stack = [], smBtns = [], smMist = 0, bitten = false;
      function finish() {
        done = true; blowBtn.remove(); doneBtn.remove(); lbl.remove();
        const best = results.slice().sort((a, b) => b.s - a.s)[0];
        smore = { col: U.ramp(RAMP, best.toast.reduce((a, b) => a + b, 0) / N) };
        api.msg('三顆都烤好了！<br>挑最漂亮的那顆，來做一份 <b>s\'more</b> 吧 🍫', '開始組裝', startSmore);
      }
      function startSmore() {
        const lab = api.label('照順序疊起來：餅乾 → 巧克力 → 棉花糖 → 餅乾', W / 2, 78, 1.1);
        const add = k => {
          if (stack.length >= 4) return;
          if (SEQ[stack.length] === k) { stack.push(k); Sfx.pop(); if (stack.length === 4) { smBtns.forEach(b => b.remove()); lab.remove(); smBtns = [api.btn('😋 咬一口！', W / 2, 552, { cls: 'primary big', onClick: bite })]; } }
          else { smMist++; Sfx.bad(); api.toast(stack.length === 0 ? '先放一片餅乾當底' : stack.length === 1 ? '巧克力先放，熱熱的棉花糖才能把它融化' : '最上面再蓋一片餅乾'); }
        };
        smBtns = [
          api.btn('🍪 餅乾', 320, 552, { onClick: () => add('cracker') }),
          api.btn('🍫 巧克力', 480, 552, { onClick: () => add('choc') }),
          api.btn('🍡 棉花糖', 640, 552, { onClick: () => add('mallow') }),
        ];
      }
      function bite() {
        if (bitten) return; bitten = true; smBtns.forEach(b => b.remove());
        Sfx.snap(); setTimeout(() => Sfx.noise(0.15, 0.2, 1500, 'bandpass'), 120);
        E.burst(480, 330, { n: 24, color: '#d9a860', speed: 220, size: 4, shape: 'sq' });
        E.float('😋 巧克力融化了！', 480, 250, '#ffe27a', 28);
        const avg = results.reduce((a, r) => a + r.s, 0) / results.length;
        const stars = Math.min(3, Math.round(avg + (results.every(r => r.s >= 2) ? 0.3 : 0)));
        Camp.S.flags.marsh = stars; Camp.save();
        Sfx.win();
        api.end({
          stars,
          lines: results.map((r, i) => `第 ${i + 1} 顆：${'★'.repeat(r.s)}${'☆'.repeat(3 - r.s)}　${r.msg}`).concat([smMist ? `s'more：疊錯 ${smMist} 次，還是很好吃 🍫` : "s'more：完美組裝 🍫"]),
          tip: '棉花糖燒起來別用力甩竹籤，著火的糖漿會飛出去燙到人；直接吹熄就好。烤好的棉花糖裡面非常燙，先吹一吹再咬。', delay: 1500,
        });
      }
      function drawSmore(g, t) {
        g.fillStyle = 'rgba(10,8,20,.55)'; g.fillRect(0, 0, W, H);
        g.fillStyle = 'rgba(0,0,0,.3)'; g.beginPath(); g.ellipse(484, 430, 150, 30, 0, 0, TAU); g.fill();
        g.fillStyle = '#f4f1ea'; g.beginPath(); g.ellipse(480, 420, 150, 32, 0, 0, TAU); g.fill();
        let y = 405;
        for (const k of stack) {
          if (k === 'cracker') { g.fillStyle = '#d9a860'; U.rr(g, 400, y - 18, 160, 18, 4); g.fill(); g.fillStyle = '#b8863e'; for (let i = 0; i < 6; i++) { g.beginPath(); g.arc(415 + i * 26, y - 9, 2, 0, TAU); g.fill(); } y -= 18; }
          else if (k === 'choc') { g.fillStyle = '#5a3018'; U.rr(g, 412, y - 12, 136, 12, 2); g.fill(); g.strokeStyle = '#3a1e0e'; g.lineWidth = 1.5; for (let i = 1; i < 4; i++) { g.beginPath(); g.moveTo(412 + i * 34, y - 12); g.lineTo(412 + i * 34, y); g.stroke(); } y -= 12; }
          else { g.fillStyle = U.rgb(smore.col); U.rr(g, 415, y - 44, 130, 44, 18); g.fill(); g.fillStyle = 'rgba(255,255,255,.25)'; g.fillRect(425, y - 38, 110, 6); g.fillStyle = 'rgba(90,48,24,.8)'; g.beginPath(); g.ellipse(430, y - 2, 12, 5, 0, 0, TAU); g.ellipse(530, y - 3, 10, 4, 0, 0, TAU); g.fill(); y -= 44; }
        }
        if (bitten) { g.fillStyle = 'rgba(10,8,20,1)'; g.beginPath(); g.arc(560, y + 30, 34, 0, TAU); g.fill(); }
      }

      function drawMallow(g, t) {
        const avgT = toast.reduce((a, b) => a + b, 0) / N, puff = 1 + 0.22 * U.clamp(avgT / 1.1, 0, 1) - (charred ? 0.12 : 0);
        const x = MX, y = my, w = 66 * puff, h = 54 * puff;
        // 竹籤
        g.strokeStyle = '#c9a26a'; g.lineWidth = 5; g.lineCap = 'round';
        g.beginPath(); g.moveTo(x - 10, y); g.lineTo(980, y + 230); g.stroke();
        g.save(); g.translate(x, y); g.rotate(0.25);
        U.rr(g, -w / 2, -h / 2, w, h, 16); g.save(); g.clip();
        const NB = 15;
        for (let b = 0; b < NB; b++) {
          const v = -1 + (b + 0.5) / NB * 2, phi = Math.asin(v);
          const c = faceColor(phi - rot);
          const shade = 0.75 + 0.25 * Math.cos(phi);
          g.fillStyle = U.rgb(U.mix([30, 20, 10], c, shade));
          g.fillRect(-w / 2, -h / 2 + b * h / NB - 0.5, w, h / NB + 1);
        }
        g.fillStyle = 'rgba(255,255,255,.25)'; g.fillRect(-w / 2, -h / 2 + 6, w, 5);
        g.restore();
        g.fillStyle = U.rgb(U.mix(faceColor(-rot + Math.PI / 2 * 0), [255, 255, 255], 0.15)); g.globalAlpha = 0.25;
        g.beginPath(); g.ellipse(-w / 2 + 6, 0, 6, h / 2 - 3, 0, 0, TAU); g.fill(); g.globalAlpha = 1;
        g.restore();
        if (burning > 0) D.fire(g, x, y - 10, 0.45, t * 1.5, 0.9);
      }
      function drawRing(g) {
        const cx = 860, cy = 140, r = 52;
        g.fillStyle = 'rgba(0,0,0,.45)'; g.beginPath(); g.arc(cx, cy, r + 14, 0, TAU); g.fill();
        for (let i = 0; i < N; i++) {
          const a0 = i * TAU / N + rot - TAU / N / 2, a1 = a0 + TAU / N;
          g.fillStyle = U.rgb(U.ramp(RAMP, toast[i]));
          g.beginPath(); g.moveTo(cx, cy); g.arc(cx, cy, r, a0, a1); g.closePath(); g.fill();
          g.strokeStyle = 'rgba(0,0,0,.3)'; g.lineWidth = 1; g.stroke();
          if (toast[i] >= 0.8 && toast[i] <= 1.3) { g.fillStyle = '#fff'; g.beginPath(); g.arc(cx + Math.cos(a0 + TAU / N / 2) * r * 0.65, cy + Math.sin(a0 + TAU / N / 2) * r * 0.65, 3, 0, TAU); g.fill(); }
        }
        g.fillStyle = '#ff8a3a'; g.beginPath(); g.moveTo(cx, cy + r + 4); g.lineTo(cx - 8, cy + r + 16); g.lineTo(cx + 8, cy + r + 16); g.closePath(); g.fill();
        U.text(g, '各面烤色', cx, cy - r - 24, { size: 14, color: '#fff' });
        U.text(g, '🔥 受熱面', cx, cy + r + 30, { size: 12, color: '#ffcf9a' });
      }

      api.dbg = () => ({ toast: toast.slice(), my, rot, burning, count });
      const stars = D.makeStars(120, 300, 4);
      const E = api.engine({
        update(dt, t) {
          if (done || wait) { api.hud(`棉花糖 ${Math.min(3, count + 1)}/3`); return; }
          const hz = heatAt(t);
          for (let i = 0; i < N; i++) {
            const wgt = Math.pow(Math.max(0, Math.cos(i * TAU / N + rot - Math.PI / 2)), 3);
            toast[i] += dt * (hz.h * 0.3 * wgt + hz.h * 0.02);
          }
          if (hz.zone === 'fire' && burning <= 0 && Math.random() < dt * 1.1) {
            burning = 0.001; Sfx.whoosh(); E.float('🔥 燒起來了！快吹熄！', MX, my - 80, '#ffb070', 24);
          }
          if (burning > 0) {
            burning += dt;
            for (let i = 0; i < N; i++) toast[i] += dt * 0.75;
            if (burning > 2.2 && !charred) { charred = true; E.float('變成黑炭了…', MX, my - 80, '#ccc', 22); }
            if (charred && burning > 3.2) { burning = 0; }
          }
          // 甩動熄火
          const now = t; shake = shake.filter(s => now - s.t < 0.6);
          const dist = shake.reduce((a, s) => a + s.d, 0);
          if (burning > 0 && !charred && dist > 900) { shake = []; blowOut(); }
          lbl.textContent = hz.zone === 'fire' ? '太近了！在火焰裡！' : hz.zone === 'hot' ? '有點太近，小心' : hz.zone === 'good' ? '溫度剛好，慢慢轉 👍' : '太遠了，烤不到';
          lbl.style.color = hz.zone === 'fire' ? '#ff9a7a' : hz.zone === 'good' ? '#bfffbf' : '#fff';
          const ev = evaluate();
          api.hud(`棉花糖 ${count + 1}/3 <span>金黃面 ${ev.good}/8</span>`);
        },
        draw(g, t) {
          D.sky(g, '#0b1026', '#2a2a4a', H);
          D.stars(g, stars, 0.8, t);
          D.mountains(g, 380, 70, '#12182a', 1.4);
          g.fillStyle = '#1a1712'; g.fillRect(0, 500, W, H - 500);
          // 炭床
          const cg = g.createRadialGradient(FX, FY, 10, FX, FY, 180);
          cg.addColorStop(0, 'rgba(255,120,30,.9)'); cg.addColorStop(0.5, 'rgba(200,60,20,.6)'); cg.addColorStop(1, 'rgba(80,20,10,0)');
          g.fillStyle = cg; g.beginPath(); g.ellipse(FX, FY, 200, 50, 0, 0, TAU); g.fill();
          D.fire(g, FX, FY, 1.5, t, 1);
          // 熱區提示
          const ft = flameTop(t);
          if (!done) { g.fillStyle = 'rgba(120,255,140,.07)'; g.fillRect(MX - 90, ft - 150 - 26, 180, 95); }
          if (!smore) drawMallow(g, t);
          drawRing(g);
          Camp.Gear.sitter(g, 150, 545, [80, 120, 200], 1.15, 1, 0.75, { can: '#c8302a' });
          Camp.Gear.sitter(g, 815, 545, [200, 90, 90], 1.15, -1, 0.75, { can: '#2f7a5a' });
          if (!drag && !done && !wait) U.text(g, '↕ 拖曳調高度　↔ 拖曳轉一轉', W / 2, 115, { size: 16, color: '#fff', alpha: 0.7 });
          if (smore) drawSmore(g, t);
        },
        down(x, y) { drag = { x, y }; },
        move(x, y, e) {
          if (!drag || done || wait) return;
          const dx = x - drag.x, dy = y - drag.y; drag.x = x; drag.y = y;
          my = U.clamp(my + dy, 150, 520);
          rot += dx * 0.022;
          shake.push({ t: E.t, d: Math.abs(dx) + Math.abs(dy) });
        },
        up() { drag = null; },
      });
      api.on(window, 'keydown', e => {
        if (done || wait) return;
        if (e.code === 'ArrowUp') my = U.clamp(my - 12, 150, 520);
        if (e.code === 'ArrowDown') my = U.clamp(my + 12, 150, 520);
        if (e.code === 'ArrowLeft') rot -= 0.25;
        if (e.code === 'ArrowRight') rot += 0.25;
        if (e.code === 'Space') { e.preventDefault(); blowOut(); }
        if (e.code === 'Enter') finishOne();
      });
    },
  });
})();
