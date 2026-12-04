/* 營火酒局：共用座位 + 終極密碼 / 拍七 / 吹牛骰 */
(function () {
  const { U, D, Sfx, W, H, S } = Camp;
  const TAU = U.TAU;

  /* ================= 共用 ================= */
  const SEATS = [{ x: 480, y: 548 }, { x: 105, y: 300 }, { x: 480, y: 112, top: true }, { x: 855, y: 300 }];
  const Party = {
    name(i) { return i === 0 ? '你' : S.npcs[i - 1].name; },
    /** 背景：夜空、樹影、營火 */
    bg(api) {
      const stars = D.makeStars(140, 330, 17);
      return api.engine({
        draw(g, t) {
          D.sky(g, '#070b1e', '#1d2440', H);
          D.stars(g, stars, 0.9, t);
          D.mountains(g, 300, 60, '#0e1324', 1.7);
          for (const p of [[40, 330, 170], [110, 340, 120], [900, 325, 180], [840, 345, 120], [260, 335, 90], [700, 338, 100]]) D.pine(g, p[0], p[1], p[2], '#0a0f18', '#0a0f18');
          g.fillStyle = '#16120e'; g.fillRect(0, 330, W, H - 330);
          const gl = g.createRadialGradient(480, 330, 20, 480, 330, 460);
          gl.addColorStop(0, `rgba(255,150,60,${0.35 + 0.05 * Math.sin(t * 7)})`); gl.addColorStop(1, 'rgba(255,120,40,0)');
          g.fillStyle = gl; g.fillRect(0, 0, W, H);
          const Gq = Camp.Gear;
          const hk = Gq.lanternStand(g, 186, 440, 175, '#1e1e22');
          Gq.lantern(g, hk.x, hk.y, 0.72, t, true);
          Gq.can(g, 165, 392, 0.9, '#c8302a', 0.8); Gq.can(g, 182, 396, 0.9, '#3f7fb5', 0.8);
          Gq.can(g, 795, 392, 0.9, '#2f7a5a', 0.8); Gq.can(g, 560, 590, 1, '#c8302a', 0.85);
          D.pitBack(g, 480, 342, 1);
          D.fire(g, 480, 340, 1.0, t, 1);
          D.pit(g, 480, 342, 1, true, 0.6);
        },
      });
    },
    /** 四個座位：你在下、阿凱左、小葵上、老王右 */
    seats(api) {
      const els = SEATS.map((p, i) => {
        const e = api.el('div', 'seat' + (p.top ? ' top' : ''), `<div class="bubble"></div><div class="ava"></div><div class="nm">${Party.name(i)}</div><div class="beer"></div><div class="dk"><s></s></div><div class="extra"></div>`);
        api.place(e, p.x, p.y); return e;
      });
      const timers = [], ftimers = [];
      const whoOf = i => i === 0 ? 'me' : S.npcs[i - 1].who;
      const dkOf = i => i === 0 ? S.drunk : S.npcs[i - 1].drunk;
      const baseExpr = i => dkOf(i) >= 55 ? 'drunk' : 'normal';
      const setFace = (i, expr) => { els[i].querySelector('.ava').style.backgroundImage = `url(${Camp.Gear.portrait(whoOf(i), expr, dkOf(i) / 100)})`; };
      const ctrl = {
        els,
        face(i, expr, ms = 1600) {
          setFace(i, expr); clearTimeout(ftimers[i]);
          ftimers[i] = setTimeout(() => setFace(i, baseExpr(i)), ms);
        },
        refresh() {
          els.forEach((e, i) => {
            const beers = i === 0 ? S.beers : S.npcs[i - 1].beers, dk = i === 0 ? S.drunk : S.npcs[i - 1].drunk;
            e.querySelector('.beer').textContent = beers ? '🍺'.repeat(Math.min(beers, 6)) + (beers > 6 ? `+${beers - 6}` : '') : '還沒喝';
            e.querySelector('.dk s').style.width = dk + '%';
            if (!ftimers[i]) setFace(i, baseExpr(i));
          });
        },
        bubble(i, html, ms = 1300) {
          const b = els[i].querySelector('.bubble'); b.innerHTML = html; b.classList.add('show');
          clearTimeout(timers[i]); timers[i] = setTimeout(() => b.classList.remove('show'), ms);
        },
        turn(i) { els.forEach((e, k) => e.classList.toggle('turn', k === i)); },
        extra(i, html) { els[i].querySelector('.extra').innerHTML = html; },
      };
      api.cleanup(() => { timers.forEach(clearTimeout); ftimers.forEach(clearTimeout); });
      els.forEach((e, i) => setFace(i, baseExpr(i)));
      ctrl.refresh();
      return ctrl;
    },
    drink(ctrl, i, E) {
      if (i === 0) { S.beers++; Camp.setDrunk(S.drunk + 17); }
      else { const n = S.npcs[i - 1]; n.beers++; n.drunk = Math.min(100, n.drunk + 15); }
      Sfx.clink(); setTimeout(() => Sfx.gulp(), 250);
      ctrl.bubble(i, '🍺 乾！', 1600); ctrl.refresh();
      if (ctrl.face) {
        const dk = i === 0 ? S.drunk : S.npcs[i - 1].drunk;
        ctrl.face(i, dk >= 50 ? 'drunk' : 'sad', 2200);
        [0, 1, 2, 3].filter(k => k !== i && Math.random() < 0.6).forEach(k => ctrl.face(k, U.pick(['laugh', 'happy']), 1500));
      }
      if (E) { const p = SEATS[i]; E.burst(p.x, p.y - 30, { n: 14, color: '#ffd24a', speed: 160, size: 4, grav: 200 }); }
      if (Math.random() < 0.75) setTimeout(() => Party.banter(ctrl, i === 0 ? 'drinkYou' : 'drink', i), 900);
    },
    LINES: {
      drink: ['哈哈哈喝啦！', '乾了乾了～', '一口悶！', '養魚喔？喝完！'],
      drinkYou: ['輪到你啦～', '不准養魚喔', '哈哈你也有今天', '乾杯乾杯！'],
      tense: ['好緊張…', '拜託不要是我', '快爆了快爆了', '我不敢猜了啦'],
      bluff: ['真的假的？', '你在唬爛吧', '這麼大？', '我怎麼不太信…'],
      clap: ['差點喊出來', '好險好險', '欸專心點！'],
    },
    /** NPC 隨口講一句（不會是 exclude 那位） */
    banter(ctrl, type, exclude) {
      const cand = [1, 2, 3].filter(i => i !== exclude);
      const who = U.pick(cand);
      ctrl.bubble(who, U.pick(Party.LINES[type]), 1500);
      if (ctrl.face) ctrl.face(who, type === 'tense' ? 'shock' : type === 'bluff' ? 'smug' : 'laugh', 1500);
    },
    SEATS,
  };
  Camp.Party = Party;
  const DRINK_TIP = '酒局小提醒：輸了也可以用水代替，大家開心最重要。在山上喝酒體溫流失更快，記得多穿一件、多喝水，喝了酒就別再靠近營火或碰刀具。';
  const finishText = (lost, total) => lost === 0 ? `你一杯都沒喝！` : `你喝了 ${lost} 杯`;

  /* ================= 終極密碼 ================= */
  Camp.register({
    id: 'bomb', title: '終極密碼', icon: '💣', group: 2, night: true, party: true, ambient: 'fire',
    how: ['炸彈藏在 1～100 之間，大家輪流猜一個數字', '沒猜中的話，範圍會往中間縮', '猜到炸彈的人喝一杯！玩三輪'],
    tip: '終極密碼是台灣聚會的經典遊戲，關鍵是把範圍縮到讓下一個人很難選，但別把自己逼進死角。',
    start(api) {
      const E = Party.bg(api), ctrl = Party.seats(api);
      const board = api.el('div', 'board', `<div class="range">💣 <b class="lo">1</b> ～ <b class="hi">100</b></div><div class="status"></div><div class="numgrid"></div>`);
      const grid = board.querySelector('.numgrid'), status = board.querySelector('.status');
      const btns = [];
      for (let n = 1; n <= 100; n++) {
        const b = document.createElement('button'); b.textContent = n; b.onclick = () => { if (turn === 0 && busy === false) { busy = true; guess(0, n); } };
        grid.appendChild(b); btns.push(b);
      }
      let lo = 0, hi = 101, bomb = 0, turn = 0, round = 0, myLoss = 0, busy = true, over = false;
      function render() {
        board.querySelector('.lo').textContent = lo + 1; board.querySelector('.hi').textContent = hi - 1;
        btns.forEach((b, i) => { const n = i + 1; b.disabled = n <= lo || n >= hi; b.classList.toggle('waiting', turn !== 0 && !b.disabled); b.classList.remove('boom'); });
      }
      function newRound(starter) {
        round++; lo = 0; hi = 101; bomb = U.randi(1, 100); turn = starter;
        status.textContent = `第 ${round}/3 輪：${Party.name(starter)}先猜`;
        render(); api.after(1.0, next);
      }
      function next() {
        if (over) return;
        ctrl.turn(turn); render();
        if (turn === 0) { busy = false; status.textContent = '輪到你了！選一個數字'; }
        else { busy = true; status.textContent = `${Party.name(turn)} 想一下……`; api.after(U.rand(0.9, 1.7), () => npcGuess(turn)); }
      }
      function npcGuess(i) {
        const a = lo + 1, b = hi - 1, npc = S.npcs[i - 1];
        let n;
        if (a >= b) n = a;
        else if (npc.style === 'smart') n = Math.round((a + b) / 2 + U.rand(-4, 4));
        else if (npc.style === 'edge') n = Math.random() < 0.5 ? a + U.randi(0, 2) : b - U.randi(0, 2);
        else n = U.randi(a, b);
        guess(i, U.clamp(n, a, b));
      }
      function guess(i, n) {
        ctrl.bubble(i, String(n)); Sfx.tick();
        if (n === bomb) return boom(i);
        if (n < bomb) lo = n; else hi = n;
        status.textContent = `${Party.name(i)} 猜 ${n}，不是！`;
        if (hi - lo - 1 <= 6 && Math.random() < 0.5) api.after(0.35, () => Party.banter(ctrl, 'tense', (turn + 1) % 4));
        turn = (turn + 1) % 4; render();
        api.after(0.7, next);
      }
      function boom(i) {
        busy = true; Sfx.boom(); E.shake(14);
        btns[bomb - 1].disabled = false; btns[bomb - 1].classList.add('boom');
        const p = SEATS[i]; E.burst(p.x, p.y, { n: 40, color: '#ff8a3a', speed: 380, size: 5, grav: 100 });
        status.innerHTML = `💥 ${Party.name(i)} 踩到炸彈 <b>${bomb}</b>！喝！`;
        ctrl.face(i, 'shock', 900);
        if (i === 0) myLoss++;
        api.after(0.6, () => Party.drink(ctrl, i, E));
        api.after(2.6, () => {
          if (round >= 3 || S.drunk >= 100) end(); else newRound(i);
        });
      }
      function end() {
        over = true; ctrl.turn(-1);
        api.end({ stars: Math.max(0, 3 - myLoss), title: myLoss === 0 ? '全身而退！' : undefined, lines: [`三輪下來，${finishText(myLoss)}`], tip: DRINK_TIP, delay: 400 });
      }
      api.on(window, 'keydown', e => { if (e.code === 'Space') e.preventDefault(); });
      render(); newRound(U.randi(0, 3));
    },
  });

  /* ================= 拍七 ================= */
  Camp.register({
    id: 'seven', title: '拍七', icon: '👏', group: 2, night: true, party: true, ambient: 'fire',
    how: ['大家輪流從 1 開始報數', '遇到 <b>7 的倍數</b>或<b>數字裡有 7</b>（7、14、17、21、27…）要改成拍手', '說錯、拍錯、想太久都要喝！', '快捷鍵：Enter＝說數字、空白鍵＝拍手'],
    tip: '拍七考的是反應，越喝越容易錯。70～79 這段最危險，每個數字都有 7！',
    start(api) {
      const E = Party.bg(api), ctrl = Party.seats(api);
      const board = api.el('div', 'board', `<div class="status"></div><div class="bignum">—</div><div class="tbar"><s></s></div><div class="row" style="margin-top:.6em"><button class="btn big say">說數字</button><button class="btn primary big clap">👏 拍手</button></div><div class="hint" style="margin-top:.4em"></div>`);
      const status = board.querySelector('.status'), big = board.querySelector('.bignum'), bar = board.querySelector('.tbar s');
      const sayB = board.querySelector('.say'), clapB = board.querySelector('.clap'), hint = board.querySelector('.hint');
      let n = 1, turn = U.randi(0, 3), mist = [0, 0, 0, 0], total = 0, waiting = false, deadline = 0, limit = 1, over = false, myOk = 0;
      const isSev = k => k % 7 === 0 || String(k).includes('7');
      function setBtns(on) { sayB.disabled = !on; clapB.disabled = !on; sayB.textContent = `說「${n}」`; }
      function nextTurn() {
        if (over) return;
        if (total >= 6 || mist[0] >= 3 || S.drunk >= 100) return end();
        ctrl.turn(turn);
        if (turn === 0) {
          limit = Math.max(0.9, 2.0 - n * 0.012 - total * 0.07 - S.drunk * 0.004);
          deadline = E.t + limit; waiting = true; setBtns(true);
          status.textContent = '輪到你！';
        } else {
          waiting = false; setBtns(false); status.textContent = `輪到 ${Party.name(turn)}`;
          api.after(U.rand(0.45, 0.85), () => npcAct(turn));
        }
      }
      function npcAct(i) {
        const npc = S.npcs[i - 1];
        const p = 0.95 - npc.drunk * 0.0035 - Math.min(0.12, n * 0.002) - (isSev(n) ? 0.03 : 0);
        const should = isSev(n);
        resolve(i, Math.random() < p ? should : !should);
      }
      function resolve(i, clap) {
        const should = isSev(n);
        ctrl.bubble(i, clap ? '👏' : String(n), 800);
        big.textContent = clap ? '👏' : n; big.classList.toggle('clap', clap);
        if (clap) Sfx.clap(); else Sfx.tick();
        if (clap === should) {
          if (i === 0) myOk++;
          n++; turn = (turn + 1) % 4; api.after(0.3, nextTurn);
        } else mistake(i, should ? `${n} 要拍手！` : `${n} 不用拍！`);
      }
      function mistake(i, why) {
        waiting = false; setBtns(false);
        mist[i]++; total++;
        status.innerHTML = `❌ ${Party.name(i)}：${why}　喝！`;
        ctrl.face(i, 'shock', 700);
        Sfx.bad(); E.shake(5);
        api.after(0.5, () => Party.drink(ctrl, i, E));
        n = 1; turn = i;
        api.after(2.2, () => { big.textContent = '—'; big.classList.remove('clap'); status.textContent = `從 1 重新開始，${Party.name(i)}先`; api.after(0.8, nextTurn); });
      }
      function myAct(clap) { if (!waiting || over) return; waiting = false; setBtns(false); resolve(0, clap); }
      sayB.onclick = () => myAct(false); clapB.onclick = () => myAct(true);
      api.on(window, 'keydown', e => {
        if (e.repeat) return;
        if (e.code === 'Space') { e.preventDefault(); myAct(true); }
        if (e.code === 'Enter' || e.code === 'NumpadEnter') myAct(false);
      });
      function end() {
        over = true; ctrl.turn(-1); setBtns(false);
        const m = mist[0];
        api.end({ stars: m === 0 ? 3 : m === 1 ? 2 : m === 2 ? 1 : 0, lines: [`你答對 ${myOk} 次、錯 ${m} 次`, `全桌：${[0, 1, 2, 3].map(i => `${Party.name(i)} ${mist[i]}`).join('・')}`], tip: DRINK_TIP, delay: 600 });
      }
      const tick = () => {
        if (over) return;
        if (waiting) {
          const left = deadline - E.t; bar.style.width = U.clamp(left / limit, 0, 1) * 100 + '%';
          bar.style.background = left / limit < 0.35 ? '#d9483b' : '#7fd36b';
          if (left <= 0) { waiting = false; setBtns(false); mistake(0, '想太久了！'); }
        } else bar.style.width = '0%';
        hint.textContent = `數到 ${n}・目前 ${total}/6 次失誤・你錯 ${mist[0]} 次`;
      };
      const iv = setInterval(tick, 50); api.cleanup(() => clearInterval(iv));
      setBtns(false); status.textContent = `${Party.name(turn)} 先開始`;
      api.after(1.2, nextTurn);
    },
  });

  /* ================= 吹牛骰 ================= */
  const PIPS = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
  const dieHTML = (v, cls = '') => `<span class="die ${cls} ${v === 1 || v === 4 ? 'red' : ''}">${Array.from({ length: 9 }, (_, i) => `<i class="${PIPS[v].includes(i) ? 'on' : ''}"></i>`).join('')}</span>`;
  const comb = (n, k) => { let r = 1; for (let i = 1; i <= k; i++) r = r * (n - k + i) / i; return r; };
  const tail = (n, p, k) => { if (k <= 0) return 1; if (k > n) return 0; let s = 0; for (let i = k; i <= n; i++) s += comb(n, i) * Math.pow(p, i) * Math.pow(1 - p, n - i); return s; };

  Camp.register({
    id: 'dice', title: '吹牛骰', icon: '🎲', group: 2, night: true, party: true, ambient: 'fire',
    how: [
      '每人 5 顆骰子，只看得到自己的。輪流喊「全桌共有幾個幾點」',
      '<b>1 點是萬用</b>，可以當任何點數；只能喊 2～6 點，開局最少喊 4 個',
      '下一個人要喊得更大（個數更多，或個數一樣但點數更大），或是直接<b>開</b>',
      '開了之後數全桌：數量夠＝喊的人贏、開的人喝；不夠＝吹牛被抓，喊的人喝',
    ],
    tip: '全桌 20 顆骰子，扣掉你自己 5 顆，其他 15 顆裡某個點數（含 1）平均約有 5 個。喊價超過「你手上的 + 5」就有點冒險了。',
    start(api) {
      const E = Party.bg(api), ctrl = Party.seats(api);
      const board = api.el('div', 'board', `
        <div class="bid" style="font-size:1.05em">目前喊價：<b class="bidtxt" style="color:#ffcf5a;font-size:1.2em">—</b></div>
        <div class="status"></div>
        <div class="mydice"></div>
        <div class="hint"></div>
        <div class="dice-ctrl"><button class="step minus">−</button><span class="cnt">4</span><span>個</span>
          <span class="facepick">${[2, 3, 4, 5, 6].map(f => `<button data-f="${f}">${dieHTML(f, 'sm')}</button>`).join('')}</span></div>
        <div class="row" style="margin-top:.3em"><button class="btn primary bidb">喊！</button><button class="btn red openb" style="background:#d9483b;color:#fff">開！</button></div>`);
      const q = s => board.querySelector(s);
      const bidtxt = q('.bidtxt'), status = q('.status'), mydice = q('.mydice'), hint = q('.hint'), cntEl = q('.cnt');
      const bidB = q('.bidb'), openB = q('.openb'), faceBtns = [...board.querySelectorAll('.facepick button')];
      let dice = [[], [], [], []], bid = null, turn = 0, round = 0, myLoss = 0, selC = 4, selF = 2, myTurn = false, over = false;
      const cnt = (arr, f) => arr.filter(d => d === f || d === 1).length;
      const valid = (c, f) => f >= 2 && f <= 6 && c >= 4 && c <= 20 && (!bid || c > bid.c || (c === bid.c && f > bid.f));
      const pTrue = (i, c, f) => tail(15, 1 / 3, c - cnt(dice[i], f));
      function minValid() { if (!bid) return { c: 4, f: 2 }; return bid.f < 6 ? { c: bid.c, f: bid.f + 1 } : { c: bid.c + 1, f: 2 }; }
      function renderMine(reveal) {
        mydice.innerHTML = dice[0].map(v => dieHTML(v, reveal && bid && (v === bid.f || v === 1) ? 'hit' : (reveal && bid ? 'dim' : ''))).join('');
      }
      function renderCtrl() {
        cntEl.textContent = selC;
        faceBtns.forEach(b => { const f = +b.dataset.f; b.classList.toggle('sel', f === selF); b.disabled = !myTurn; });
        bidB.disabled = !myTurn || !valid(selC, selF);
        openB.disabled = !myTurn || !bid || bid.by === 0;
        q('.minus').disabled = !myTurn; q('.plus').disabled = !myTurn;
        const mine = cnt(dice[0], selF);
        hint.innerHTML = `你手上有 <b>${mine}</b> 個 ${selF}（含 1 點）・全桌估計約 ${(mine + 5).toFixed(0)} 個`;
      }
      // 「+」按鈕
      const plus = document.createElement('button'); plus.className = 'step plus'; plus.textContent = '+';
      cntEl.after(plus);
      q('.minus').onclick = () => { selC = Math.max(4, selC - 1); renderCtrl(); };
      plus.onclick = () => { selC = Math.min(20, selC + 1); renderCtrl(); };
      faceBtns.forEach(b => b.onclick = () => { selF = +b.dataset.f; renderCtrl(); });
      bidB.onclick = () => { if (myTurn && valid(selC, selF)) { myTurn = false; makeBid(0, selC, selF); } };
      openB.onclick = () => { if (myTurn && bid && bid.by !== 0) { myTurn = false; call(0); } };

      function newRound(starter) {
        round++; bid = null; turn = starter;
        for (let p = 0; p < 4; p++) dice[p] = Array.from({ length: 5 }, () => U.randi(1, 6)).sort();
        for (let p = 1; p < 4; p++) ctrl.extra(p, '<span class="cupicon">🥤 蓋著</span>');
        bidtxt.textContent = '—'; renderMine(false);
        status.textContent = `第 ${round}/3 輪・搖骰子……`; Sfx.noise(0.5, 0.2, 2500, 'bandpass', 0, 2);
        api.after(1.0, next);
      }
      function next() {
        if (over) return;
        ctrl.turn(turn);
        if (turn === 0) {
          myTurn = true; const m = minValid(); selC = m.c; selF = m.f;
          // 預設挑自己最多的點數
          if (!bid) { let best = 2; for (let f = 2; f <= 6; f++) if (cnt(dice[0], f) > cnt(dice[0], best)) best = f; selF = best; }
          status.textContent = bid ? '輪到你：加碼，還是開？' : '你先喊！';
        } else {
          myTurn = false; status.textContent = `${Party.name(turn)} 想一下……`;
          api.after(U.rand(0.8, 1.4), () => npcTurn(turn));
        }
        renderCtrl();
      }
      function npcTurn(i) {
        const npc = S.npcs[i - 1], wob = npc.drunk * 0.004;
        if (bid) {
          const p = pTrue(i, bid.c, bid.f);
          const th = 0.4 + U.rand(-0.08, 0.08) + (npc.style === 'edge' ? -0.06 : npc.style === 'smart' ? 0.03 : 0) + U.rand(-wob, wob) * 20;
          if (p < th) return call(i);
        }
        let best = null; const base = bid ? bid.c : 4;
        for (let c = base; c <= base + 2; c++) for (let f = 2; f <= 6; f++) {
          if (!valid(c, f)) continue;
          const p = pTrue(i, c, f);
          const sc = p - (c - base) * 0.02 + U.rand(0, 0.25) + U.rand(-wob, wob) * 15;
          if (!best || sc > best.sc) best = { c, f, sc, p };
        }
        if (!best || (bid && best.p < 0.22)) { if (bid) return call(i); }
        if (!best) best = { c: base, f: 6 };
        makeBid(i, best.c, best.f);
      }
      function makeBid(i, c, f) {
        bid = { c, f, by: i };
        ctrl.bubble(i, `${c} 個 ${f}`, 1800);
        bidtxt.innerHTML = `${Party.name(i)}：${c} 個 ${dieHTML(f, 'sm')}`;
        if (c >= 8 && Math.random() < 0.5) api.after(0.4, () => Party.banter(ctrl, 'bluff', i));
        Sfx.tick(); Sfx.tone(400 + f * 60, 0.1, 'triangle', 0.08);
        turn = (i + 1) % 4; renderCtrl();
        api.after(0.6, next);
      }
      function call(i) {
        myTurn = false; renderCtrl(); ctrl.turn(-1);
        ctrl.bubble(i, '開！', 2500); Sfx.clink(); ctrl.face(i, 'smug', 1500);
        const actual = dice.reduce((a, d) => a + cnt(d, bid.f), 0);
        const ok = actual >= bid.c, loser = ok ? i : bid.by;
        for (let p = 1; p < 4; p++) ctrl.extra(p, dice[p].map(v => dieHTML(v, 'sm ' + (v === bid.f || v === 1 ? 'hit' : 'dim'))).join(''));
        renderMine(true);
        status.innerHTML = `${Party.name(i)} 開！全桌共有 <b>${actual}</b> 個 ${bid.f}（含 1 點）`;
        api.after(1.6, () => {
          status.innerHTML = ok ? `喊 ${bid.c} 個成立！開的 ${Party.name(i)} 喝！` : `只有 ${actual} 個，${Party.name(bid.by)} 吹牛被抓到！喝！`;
          if (loser === 0) myLoss++;
          Party.drink(ctrl, loser, E);
        });
        api.after(4.2, () => { if (round >= 3 || S.drunk >= 100) end(); else newRound(loser); });
      }
      function end() {
        over = true; myTurn = false; renderCtrl();
        api.end({ stars: Math.max(0, 3 - myLoss), title: myLoss === 0 ? '吹牛之王！' : undefined, lines: [`三輪下來，${finishText(myLoss)}`], tip: DRINK_TIP, delay: 400 });
      }
      api.dbg = () => ({ round, bid, turn, myTurn, over, myLoss });
      api.on(window, 'keydown', e => { if (e.code === 'Space') e.preventDefault(); });
      renderCtrl();
      newRound(U.randi(0, 3));
    },
  });
})();
