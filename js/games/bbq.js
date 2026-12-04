/* 烤肉：翻面、火候、刷醬、上菜 */
(function () {
  const { U, D, Sfx, W, H } = Camp;
  const TAU = U.TAU;

  const TYPES = {
    sausage: { name: '香腸', icon: '🌭', ct: 6.5, meat: true, raw: [214, 98, 98], ok: [168, 62, 40], burn: [45, 28, 22] },
    corn: { name: '玉米', icon: '🌽', ct: 7.5, raw: [247, 222, 96], ok: [232, 168, 58], burn: [60, 45, 22] },
    pork: { name: '肉片', icon: '🥩', ct: 4.2, meat: true, raw: [236, 150, 150], ok: [176, 108, 68], burn: [48, 30, 24] },
    toast: { name: '吐司', icon: '🍞', ct: 3.2, raw: [247, 232, 192], ok: [214, 148, 78], burn: [52, 36, 26] },
    mush: { name: '香菇', icon: '🍄', ct: 4.2, raw: [196, 160, 122], ok: [132, 90, 54], burn: [40, 28, 22] },
  };
  const col = (ty, d) => U.ramp([[0, ty.raw], [1, ty.ok], [1.25, U.mix(ty.ok, ty.burn, 0.15)], [1.6, ty.burn]], d);

  Camp.register({
    id: 'bbq', title: '烤肉', icon: '🍖', group: 1, ambient: 'fire',
    how: [
      '點左邊的食材放上烤網；<b>點一下烤網上的食材＝翻面</b>',
      '食材下方的條是「正在烤的那一面」，進綠色區就翻面',
      '兩面都熟了，把食材<b>拖到右邊盤子</b>上菜；也可以拖到別的格子',
      '中間兩排火比較旺、旁邊比較小；兩面都半熟後再刷醬最香',
      '<b>生食夾</b>放生肉、<b>熟食夾</b>夾熟食上桌，不要混用！',
      '朋友會點餐，準時送上加分；炭火會慢慢變弱，記得<b>補炭</b>',
    ],
    tip: '烤網中間火旺、邊緣火小：快熟的放邊邊保溫，難熟的（香腸、玉米）放中間。烤肉醬含糖很容易焦，熟了再刷。',
    start(api) {
      const GX = 250, GY = 165, GW = 460, GH = 290;
      const slots = [];
      for (let r = 0; r < 2; r++) for (let c = 0; c < 4; c++) slots.push({ x: GX + 57.5 + c * 115, y: GY + 72 + r * 145, heat: (c === 1 || c === 2) ? 1.25 : 0.8, flare: 0, item: null });
      const ORDER = [1, 2, 5, 6, 0, 3, 4, 7];
      const PLATE = { x: 850, y: 290 };
      let timeLeft = 60, score = 0, served = [], brush = false, drag = null, flareT = 6, sizzleT = 0, done = false;
      const stats = { perfect: 0, good: 0, raw: 0, burnt: 0 };
      const REACT = { perfect: ['讚啦！烤得剛剛好', '這火候可以開店了', '外酥內嫩！'], good: ['好吃～', '不錯喔！', '再來一串！'], raw: ['欸…裡面還是生的', '這要拉肚子了啦'], burnt: ['這是炭吧…', '苦苦的…'] };

      let tongs = 'raw', contam = 0, coal = 1, coalAdd = 0, coalCd = 0, orders = [], orderT = 5, ordersDone = 0, ordersMissed = 0;
      const tongBtns = {
        raw: api.btn('🔴 生食夾', 72, 552, { cls: 'sm on', onClick: () => setTongs('raw') }),
        cooked: api.btn('🟢 熟食夾', 175, 552, { cls: 'sm', onClick: () => setTongs('cooked') }),
      };
      function setTongs(k) { tongs = k; tongBtns.raw.classList.toggle('on', k === 'raw'); tongBtns.cooked.classList.toggle('on', k === 'cooked'); Sfx.tone(k === 'raw' ? 500 : 700, 0.05, 'square', 0.04); }
      const coalBtn = api.btn('🔥 補炭', PLATE.x, 545, { w: 8, onClick: () => {
        if (coalCd > 0 || done) return; coalCd = 4; coalAdd += 0.45; Sfx.noise(0.4, 0.1, 900); E.float('新的炭要等一下才會燒紅', 480, 470, '#ffcf9a', 18);
        for (let i = 0; i < 8; i++) E.burst(U.rand(300, 660), 320, { n: 1, color: '#888', speed: 40, angle: -Math.PI / 2, spread: 0.3, grav: -40, shape: 'smoke', size: 10, life: 1.5 });
      } });
      const orderBox = api.el('div', 'panel', ''); api.place(orderBox, 480, 112); orderBox.style.transform = 'translate(-50%,-50%)'; orderBox.style.padding = '.35em .8em'; orderBox.style.display = 'none';
      function renderOrders() {
        orderBox.style.display = orders.length ? '' : 'none';
        orderBox.innerHTML = orders.map(o => `${o.who} 想吃 ${TYPES[o.k].icon}<b>${TYPES[o.k].name}</b> <span style="opacity:.8">⏳${Math.ceil(o.t)}s</span>`).join('　｜　');
      }
      const trayBtns = Object.keys(TYPES).map((k, i) => api.btn(`${TYPES[k].icon} ${TYPES[k].name}`, 115, 185 + i * 72, { w: 7.5, onClick: () => addItem(k) }));
      const brushBtn = api.btn('🖌️ 刷烤肉醬', PLATE.x, 470, { w: 8, onClick: () => { brush = !brush; brushBtn.classList.toggle('on', brush); brushBtn.innerHTML = brush ? '🖌️ 刷醬中（點食材）' : '🖌️ 刷烤肉醬'; } });

      function addItem(k) {
        if (done) return;
        const s = ORDER.map(i => slots[i]).find(s => !s.item);
        if (!s) { api.toast('烤網滿了！先上菜或翻面'); return; }
        if (tongs !== 'raw') { contam++; Sfx.bad(); E.float('熟食夾碰到生肉了！等一下會污染熟食', 480, 140, '#ffb3a3', 20); }
        const it = { k, ty: TYPES[k], side: [0, 0], up: 0, x: s.x, y: s.y, slot: s, flipA: 0, sauce: 0, smokeT: 0, warned: false };
        s.item = it; Sfx.sizzle(); E.burst(s.x, s.y, { n: 6, color: 'rgba(255,255,255,.6)', speed: 60, angle: -Math.PI / 2, spread: 0.5, grav: -60, shape: 'smoke', size: 6, life: 1 });
      }
      function flip(it) { it.up = 1 - it.up; it.flipA = 0.25; Sfx.sizzle(); Sfx.tone(220, 0.05, 'square', 0.03); }
      function doBrush(it) {
        if (it.sauce) { E.float('已經刷過了', it.x, it.y - 40, '#fff', 18); return; }
        if (Math.min(it.side[0], it.side[1]) >= 0.5) { it.sauce = 1; E.float('刷醬！好香～', it.x, it.y - 40, '#ffe27a', 20); }
        else { it.sauce = 2; E.float('太早刷醬，容易焦！', it.x, it.y - 40, '#ffb3a3', 20); }
        Sfx.sizzle();
        brush = false; brushBtn.classList.remove('on'); brushBtn.innerHTML = '🖌️ 刷烤肉醬';
      }
      function serve(it) {
        it.slot.item = null;
        const [a, b] = it.side, lo = Math.min(a, b), hi = Math.max(a, b);
        let pts, kind, extra = '';
        if (lo < 0.6) { kind = 'raw'; pts = it.ty.meat ? -2 : -1; if (it.ty.meat) extra = '（豬肉一定要熟透！）'; }
        else if (hi > 1.45) { kind = 'burnt'; pts = 0; }
        else if (lo >= 0.85 && hi <= 1.25) {
          kind = 'good'; pts = 2;
          if (lo >= 0.92 && hi <= 1.15) { kind = 'perfect'; pts = 3; }
          if (it.sauce === 1) pts += 1;
        } else { kind = 'good'; pts = 1 + (it.sauce === 1 ? 0.5 : 0); }
        if (tongs !== 'cooked') { pts -= 1; contam++; extra = '（用夾生肉的夾子夾熟食，交叉污染！）'; }
        const oi = kind !== 'raw' && kind !== 'burnt' ? orders.findIndex(o => o.k === it.k) : -1;
        if (oi >= 0) { const o = orders.splice(oi, 1)[0]; pts += 2; ordersDone++; E.float(`${o.who}：謝啦！就是要這個 👍`, PLATE.x - 40, PLATE.y - 120, '#bfffbf', 19); renderOrders(); }
        stats[kind]++; score += pts;
        served.push({ ty: it.ty, c: col(it.ty, it.side[it.up]), k: it.k });
        const who = U.pick(Camp.S.npcs).name;
        E.float(`${who}：${U.pick(REACT[kind])}`, PLATE.x - 40, PLATE.y - 90, kind === 'raw' || kind === 'burnt' ? '#ffb3a3' : '#ffe27a', 19);
        if (extra) E.float(extra, PLATE.x - 60, PLATE.y - 60, '#ffb3a3', 17);
        E.float(`${pts >= 0 ? '+' : ''}${pts}`, PLATE.x, PLATE.y + 10, pts > 0 ? '#bfffbf' : '#ffb3a3', 26);
        if (pts >= 2) Sfx.good(); else if (pts <= 0) Sfx.bad(); else Sfx.pop();
      }
      function hit(x, y) {
        for (const s of slots) if (s.item && U.dist(x, y, s.item.x, s.item.y) < 44) return s.item;
        return null;
      }
      function finish() {
        if (done) return; done = true;
        trayBtns.forEach(b => b.disabled = true); brushBtn.disabled = true; coalBtn.disabled = true; orderBox.style.display = 'none';
        const stars = U.starsFrom(score, [20, 13, 6]);
        Camp.S.flags.bbq = stars; Camp.save();
        Sfx.win();
        api.end({
          stars, lines: [
            `上菜 ${served.length} 份，得分 ${score % 1 ? score.toFixed(1) : score}`,
            `完美 ${stats.perfect}・好吃 ${stats.good}・沒熟 ${stats.raw}・烤焦 ${stats.burnt}`,
            `點餐：準時送上 ${ordersDone} 份${ordersMissed ? `、讓人等到放棄 ${ordersMissed} 份` : ''}`,
            contam ? `⚠️ 生熟夾子混用 ${contam} 次` : '生熟夾子分開用 ✓',
          ],
          tip: '夾生肉和熟食的夾子要分開，不然熟食又沾到生肉的細菌。豬肉、香腸一定要熟透；切開中間不再是粉紅色、流出的肉汁是清的才算熟。',
        });
      }

      function drawFood(g, it) {
        const c = col(it.ty, it.side[it.up]);
        const C = U.rgb(c), dark = U.rgb(U.mix(c, [20, 10, 5], 0.35)), lite = U.rgb(U.mix(c, [255, 245, 220], 0.35));
        g.save(); g.translate(it.x, it.y);
        const fs = it.flipA > 0 ? Math.max(0.08, Math.abs(Math.cos((1 - it.flipA / 0.25) * Math.PI))) : 1;
        g.scale(1, fs);
        g.fillStyle = 'rgba(0,0,0,.3)'; g.beginPath(); g.ellipse(3, 8, 42, 14, 0, 0, TAU); g.fill();
        switch (it.k) {
          case 'sausage':
            g.fillStyle = C; U.rr(g, -38, -12, 76, 24, 12); g.fill();
            g.fillStyle = lite; g.globalAlpha = .5; U.rr(g, -30, -9, 60, 6, 3); g.fill(); g.globalAlpha = 1;
            g.strokeStyle = dark; g.lineWidth = 2; for (const xx of [-20, 0, 20]) { g.beginPath(); g.moveTo(xx - 4, -8); g.lineTo(xx + 4, 8); g.stroke(); }
            break;
          case 'corn':
            g.fillStyle = C; U.rr(g, -42, -16, 84, 32, 15); g.fill();
            g.fillStyle = dark; g.globalAlpha = .35;
            for (let xx = -34; xx <= 32; xx += 9) for (let yy = -9; yy <= 9; yy += 9) { g.beginPath(); g.arc(xx, yy, 2.4, 0, TAU); g.fill(); }
            g.globalAlpha = 1; g.fillStyle = '#d9cf8f'; U.rr(g, -50, -6, 12, 12, 3); g.fill();
            break;
          case 'pork':
            g.fillStyle = C; g.beginPath(); g.moveTo(-34, -20);
            g.bezierCurveTo(-10, -28, 10, -14, 34, -22); g.lineTo(36, 18); g.bezierCurveTo(10, 26, -10, 12, -36, 20); g.closePath(); g.fill();
            g.strokeStyle = lite; g.lineWidth = 5; g.beginPath(); g.moveTo(-30, -2); g.bezierCurveTo(-10, -8, 10, 6, 30, 0); g.stroke();
            break;
          case 'toast':
            g.fillStyle = dark; U.rr(g, -28, -28, 56, 56, 9); g.fill();
            g.fillStyle = C; U.rr(g, -23, -23, 46, 46, 6); g.fill();
            break;
          case 'mush':
            g.fillStyle = C; g.beginPath(); g.arc(0, 0, 24, 0, TAU); g.fill();
            g.strokeStyle = lite; g.lineWidth = 3; g.beginPath(); g.moveTo(-12, -12); g.lineTo(12, 12); g.moveTo(12, -12); g.lineTo(-12, 12); g.stroke();
            g.strokeStyle = dark; g.lineWidth = 2; g.beginPath(); g.arc(0, 0, 24, 0, TAU); g.stroke();
            break;
        }
        if (it.side[it.up] >= 0.55) {
          g.strokeStyle = 'rgba(25,12,5,.55)'; g.lineWidth = 3;
          for (const xx of [-24, -8, 8, 24]) { g.beginPath(); g.moveTo(xx - 8, -10); g.lineTo(xx + 8, 10); g.stroke(); }
        }
        if (it.sauce) {
          g.fillStyle = it.sauce === 1 ? 'rgba(120,30,15,.35)' : 'rgba(60,15,5,.45)'; g.beginPath(); g.ellipse(0, 0, 32, 14, 0, 0, TAU); g.fill();
          g.fillStyle = 'rgba(255,255,255,.4)'; g.beginPath(); g.ellipse(-10, -6, 12, 3, -0.2, 0, TAU); g.fill();
        }
        g.restore();
        // 正在烤的那一面
        if (!(drag && drag.it === it)) {
          const d = it.side[1 - it.up], bw = 64, bx = it.x - bw / 2, by = it.y + 40;
          g.fillStyle = 'rgba(0,0,0,.55)'; U.rr(g, bx - 2, by - 2, bw + 4, 10, 4); g.fill();
          g.fillStyle = 'rgba(120,255,140,.45)'; g.fillRect(bx + bw * 0.85 / 1.6, by, bw * 0.4 / 1.6, 6);
          g.fillStyle = d > 1.3 ? '#d9483b' : d >= 0.85 ? '#7fd36b' : '#f2b632'; g.fillRect(bx, by, bw * Math.min(1, d / 1.6), 6);
        }
      }

      const E = api.engine({
        update(dt, t) {
          if (!done) { timeLeft -= dt; if (timeLeft <= 0) finish(); }
          coal = Math.max(0.15, coal - 0.012 * dt);
          if (coalAdd > 0) { const a = Math.min(coalAdd, dt * 0.15); coal = Math.min(1.25, coal + a); coalAdd -= a; }
          if (coalCd > 0) coalCd -= dt;
          if (!done) {
            orderT -= dt;
            if (orderT <= 0 && orders.length < 2) { orderT = U.rand(9, 14); const n = U.pick(Camp.S.npcs); orders.push({ who: n.name, k: U.pick(Object.keys(TYPES)), t: 28 }); Sfx.pop(); }
            for (let i = orders.length - 1; i >= 0; i--) { orders[i].t -= dt; if (orders[i].t <= 0) { E.float(`${orders[i].who}：算了，我自己來烤…`, 480, 150, '#ffd0a0', 18); orders.splice(i, 1); ordersMissed++; } }
            renderOrders();
          }
          flareT -= dt;
          if (flareT <= 0) {
            flareT = U.rand(5, 9);
            const cand = slots.filter(s => s.item && (s.item.sauce || s.item.ty.meat));
            const s = U.pick(cand.length ? cand : slots.filter(s => s.item));
            if (s) { s.flare = 1.6; Sfx.whoosh(); E.float('油滴下去起火了！', s.x, s.y - 60, '#ffb070', 18); }
          }
          let sizzling = 0;
          for (const s of slots) {
            if (s.flare > 0) s.flare -= dt;
            const it = s.item; if (!it) continue;
            if (it.flipA > 0) it.flipA = Math.max(0, it.flipA - dt);
            if (drag && drag.it === it) continue;
            const mul = s.heat * (0.35 + 0.65 * coal) * (s.flare > 0 ? 2.3 : 1) * (it.sauce === 2 ? 1.4 : 1);
            const di = 1 - it.up;
            it.side[di] += dt * mul / it.ty.ct;
            it.side[it.up] += dt * 0.04 * mul / it.ty.ct;
            sizzling++;
            it.smokeT -= dt;
            if (it.smokeT <= 0) {
              const burnt = it.side[di] > 1.3;
              it.smokeT = burnt ? 0.12 : 0.5;
              if (burnt || it.side[di] > 0.3) E.burst(it.x + U.rand(-20, 20), it.y - 10, { n: 1, color: burnt ? '#333' : 'rgba(255,255,255,.7)', speed: 30, angle: -Math.PI / 2, spread: 0.3, grav: -40, shape: 'smoke', size: burnt ? 9 : 6, life: 1.2 });
              if (burnt && !it.warned) { it.warned = true; E.float('有焦味！', it.x, it.y - 50, '#ffb3a3', 18); }
            }
          }
          sizzleT -= dt; if (sizzleT <= 0 && sizzling) { sizzleT = U.rand(0.5, 1.1); Sfx.noise(0.5, 0.025 + sizzling * 0.006, 4500, 'highpass'); }
          api.hud(`${U.secs(timeLeft)} <span>🍽 ${served.length}</span> <span>⭐ ${score % 1 ? score.toFixed(1) : score}</span> ${U.meter('炭火', coal / 1.25, coal < 0.45 ? '#d9483b' : '#e8742a', null, 5)}`);
        },
        draw(g, t) {
          D.sky(g, '#1e2448', '#6a3d4a', H);
          g.fillStyle = '#3a3226'; g.fillRect(0, 470, W, H - 470);
          // 烤爐
          g.fillStyle = '#2a2a2a'; U.rr(g, GX - 24, GY - 20, GW + 48, GH + 40, 18); g.fill();
          g.fillStyle = '#1a1412'; U.rr(g, GX - 6, GY - 4, GW + 12, GH + 8, 10); g.fill();
          for (let i = 0; i < 26; i++) {
            const x = GX + 20 + (i * 97) % (GW - 40), y = GY + 20 + (i * 53) % (GH - 40);
            const center = x > GX + 115 && x < GX + 345;
            const gl = ((center ? 0.55 : 0.3) + 0.2 * Math.sin(t * 2 + i)) * (0.3 + 0.7 * Math.min(1, coal));
            g.fillStyle = `rgba(255,${80 + i % 4 * 20},30,${gl})`; g.beginPath(); g.arc(x, y, 14 + i % 3 * 4, 0, TAU); g.fill();
          }
          g.fillStyle = 'rgba(255,140,40,.08)'; g.fillRect(GX + 115, GY, 230, GH);
          for (const s of slots) if (s.flare > 0) D.fire(g, s.x, s.y + 40, 0.55, t * 1.4, Math.min(1, s.flare));
          g.strokeStyle = '#9a9a9a'; g.lineWidth = 3;
          for (let x = GX; x <= GX + GW; x += 18) { g.beginPath(); g.moveTo(x, GY); g.lineTo(x, GY + GH); g.stroke(); }
          g.strokeStyle = '#777'; g.lineWidth = 5; g.strokeRect(GX, GY, GW, GH);
          U.text(g, '火小', GX + 57, GY - 32, { size: 14, color: '#ffcf9a', alpha: .8 });
          U.text(g, '火旺', GX + GW / 2, GY - 32, { size: 14, color: '#ffb070', alpha: .9 });
          U.text(g, '火小', GX + GW - 57, GY - 32, { size: 14, color: '#ffcf9a', alpha: .8 });
          // 盤子
          g.fillStyle = 'rgba(0,0,0,.3)'; g.beginPath(); g.ellipse(PLATE.x + 4, PLATE.y + 10, 92, 32, 0, 0, TAU); g.fill();
          g.fillStyle = '#f4f1ea'; g.beginPath(); g.ellipse(PLATE.x, PLATE.y, 90, 34, 0, 0, TAU); g.fill();
          g.strokeStyle = '#d8d2c4'; g.lineWidth = 3; g.beginPath(); g.ellipse(PLATE.x, PLATE.y, 66, 22, 0, 0, TAU); g.stroke();
          served.slice(-6).forEach((s, i) => { g.fillStyle = U.rgb(s.c); U.rr(g, PLATE.x - 50 + (i % 3) * 34, PLATE.y - 14 + Math.floor(i / 3) * 14 - 6, 28, 12, 6); g.fill(); });
          U.text(g, '拖到盤子上菜', PLATE.x, PLATE.y + 60, { size: 15, color: '#fff', alpha: 0.8 });
          if (drag && drag.moved && U.dist(drag.it.x, drag.it.y, PLATE.x, PLATE.y) < 100) { g.strokeStyle = '#ffdf6a'; g.lineWidth = 4; g.beginPath(); g.ellipse(PLATE.x, PLATE.y, 96, 40, 0, 0, TAU); g.stroke(); }
          for (const s of slots) if (s.item && !(drag && drag.it === s.item)) drawFood(g, s.item);
          if (drag) drawFood(g, drag.it);
          if (brush) U.text(g, '🖌️', E.P.x + 18, E.P.y - 18, { size: 26 });
          else { g.fillStyle = tongs === 'raw' ? '#d9483b' : '#4caf50'; g.beginPath(); g.arc(E.P.x + 16, E.P.y - 16, 6, 0, TAU); g.fill(); }
          if (coal < 0.45 && !done) U.text(g, '炭火變弱了，記得補炭', 480, 470, { size: 15, color: '#ffcf9a', alpha: 0.6 + 0.4 * Math.sin(t * 4) });
          if (!done && timeLeft < 6) U.text(g, Math.ceil(timeLeft), W / 2, 100, { size: 54, color: '#ffdf6a', stroke: 'rgba(0,0,0,.5)', alpha: 0.85 });
        },
        down(x, y) {
          if (done) return;
          const it = hit(x, y); if (!it) return;
          drag = { it, ox: x - it.x, oy: y - it.y, sx: x, sy: y, moved: false };
        },
        move(x, y) {
          if (!drag) return;
          if (!drag.moved && U.dist(x, y, drag.sx, drag.sy) > 10) drag.moved = true;
          if (drag.moved) { drag.it.x = x - drag.ox; drag.it.y = y - drag.oy; }
        },
        up(x, y) {
          if (!drag) return;
          const d = drag; drag = null; const it = d.it;
          if (!d.moved) { if (brush) doBrush(it); else flip(it); return; }
          if (U.dist(it.x, it.y, PLATE.x, PLATE.y) < 100) { serve(it); return; }
          const target = slots.find(s => U.dist(it.x, it.y, s.x, s.y) < 58 && (!s.item || s.item === it));
          if (target && target !== it.slot) { it.slot.item = null; target.item = it; it.slot = target; Sfx.sizzle(); }
          it.x = it.slot.x; it.y = it.slot.y;
        },
      });
    },
  });
})();
