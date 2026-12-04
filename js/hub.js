/* =========================================================
 * 營地主畫面、自由選關、故事模式、營火酒局選單、結局
 * ========================================================= */
(function () {
  const { U, D, Sfx, W, H, S } = Camp;
  const TAU = U.TAU;

  // wx：當下天氣（clear 晴、fog 霧、rain 陣雨、drip 雨後、wind 起風）
  const STORY = [
    { id: 'site', time: 0.02, wx: 'fog', text: '早上九點，車子開進山裡的營區，山谷還飄著晨霧。<br>先走到 <b>A-12 營位</b>，把地整理乾淨。' },
    { id: 'tent', time: 0.12, wx: 'clear', text: '霧散了，營位也清好、地布也鋪好了。<br>來把帳篷搭起來！' },
    { id: 'tarp', time: 0.2, wx: 'rain', text: '帳篷才剛站好，遠方就飄來一片烏雲……<br>下雨了！快到<b>餐桌</b>那邊把天幕架起來！' },
    { id: 'wood', time: 0.3, wx: 'drip', text: '午後雷陣雨來得快、去得也快，幸好天幕架得及時。<br>趁天色還亮，去<b>林子邊的柴火區</b>找些沒淋濕的柴。' },
    { id: 'tinder', time: 0.45, wx: 'wind', text: '起風了，樹葉沙沙地飄下來。<br>在劈柴墩旁拿出小刀，削幾根羽毛棒當火種。' },
    { id: 'fire', time: 0.58, wx: 'clear', text: '火種準備好，太陽也快下山了。<br>到<b>營火圈</b>那邊生火吧！' },
    { id: 'bbq', time: 0.7, wx: 'clear', text: '營火燒得正旺，大家都餓了。<br>開烤！' },
    { id: 'marsh', time: 0.78, wx: 'clear', text: '吃飽了來點甜的——<br>烤棉花糖時間。' },
    { id: 'party', time: 0.88, wx: 'clear', text: '夜深了，大家圍著營火打開啤酒……<br>🍻 回到營火邊，酒局開始！' },
    { id: 'stars', time: 0.95, wx: 'clear', text: '酒局散了，營火只剩下暗紅的炭。<br>打開頭燈，走到營地後面的<b>觀星草坡</b>躺下來吧。' },
    { id: 'coffee', time: 1.04, wx: 'fog', text: '早安！鳥叫聲把你叫醒，霧氣還沒散。<br>到天幕下的<b>餐桌</b>，先來一杯手沖咖啡。' },
    { id: 'leave', time: 1.08, wx: 'clear', text: '喝完咖啡，該收營了。<br>到<b>車子</b>那邊，把營地恢復成來時的樣子。' },
  ];
  const GROUPS = ['白天', '傍晚', '營火酒局', '夜晚・隔天'];
  const ALL = ['site', 'tent', 'tarp', 'wood', 'tinder', 'fire', 'bbq', 'marsh', 'bomb', 'seven', 'dice', 'stars', 'coffee', 'leave'];
  const ambientFor = tm => tm < 0.55 || tm > 1.02 ? 'day' : tm < 0.8 ? 'dusk' : 'fire';
  const totalStars = () => ALL.reduce((a, id) => a + (S.best[id] || 0), 0);

  /* ---------- 營地場景 ---------- */
  const skyStars = D.makeStars(110, 330, 2);
  const hubFlies = D.makeFlies(16, 0, 380, W, 560);
  function shade(c, k) { return U.rgb(U.mix(c, [16, 20, 38], k)); }
  function drawCamp(g, t, o) {
    const tm = o.time;
    const top = U.ramp([[0, [140, 200, 240]], [0.35, [105, 178, 236]], [0.58, [236, 140, 92]], [0.74, [62, 58, 110]], [0.86, [12, 18, 44]], [1.0, [12, 18, 44]], [1.05, [130, 170, 220]], [1.1, [140, 200, 240]]], tm);
    const bot = U.ramp([[0, [248, 234, 202]], [0.35, [212, 234, 246]], [0.58, [252, 202, 122]], [0.74, [205, 112, 92]], [0.86, [36, 50, 88]], [1.0, [36, 50, 88]], [1.05, [244, 204, 160]], [1.1, [248, 234, 202]]], tm);
    D.sky(g, U.rgb(top), U.rgb(bot), 440);
    const night = tm < 0.7 ? 0 : tm < 0.86 ? (tm - 0.7) / 0.16 : tm < 1.0 ? 1 : Math.max(0, 1 - (tm - 1.0) / 0.06);
    const dark = Math.max(night * 0.8, tm > 0.5 && tm < 0.86 ? (tm - 0.5) * 1.2 : 0);
    if (night > 0) D.stars(g, skyStars, night, t);
    // 太陽 / 月亮
    if (night < 0.6) {
      const a = U.clamp(tm < 1 ? tm / 0.7 : (tm - 1) / 0.7, 0, 1);
      const sx = 120 + a * 720, sy = 330 - Math.sin(a * Math.PI) * 250;
      g.fillStyle = 'rgba(255,240,180,.35)'; g.beginPath(); g.arc(sx, sy, 50, 0, TAU); g.fill();
      g.fillStyle = tm > 0.5 && tm < 1 ? '#ffb36a' : '#fff4c0'; g.beginPath(); g.arc(sx, sy, 30, 0, TAU); g.fill();
    } else {
      g.fillStyle = '#f4f0d8'; g.beginPath(); g.arc(760, 90, 26, 0, TAU); g.fill();
      g.fillStyle = U.rgb(top); g.beginPath(); g.arc(772, 84, 24, 0, TAU); g.fill();
    }
    D.mountains(g, 330, 110, shade([120, 150, 178], dark), 1.1);
    D.mountains(g, 385, 80, shade([88, 128, 100], dark), 2.4, 1.4);
    g.fillStyle = shade([112, 160, 82], dark); g.fillRect(0, 410, W, H - 410);
    for (const p of [[40, 430, 150], [100, 438, 110], [880, 425, 160], [935, 440, 110], [560, 418, 80], [610, 422, 70]]) D.pine(g, p[0], p[1], p[2], shade([47, 90, 58], dark), shade([90, 61, 38], dark));
    if (o.tarp) {
      const tc = shade([217, 160, 58], dark * 0.8);
      g.strokeStyle = shade([90, 90, 90], dark); g.lineWidth = 4;
      g.beginPath(); g.moveTo(760, 500); g.lineTo(760, 395); g.moveTo(640, 500); g.lineTo(640, 440); g.stroke();
      g.strokeStyle = 'rgba(255,240,190,.5)'; g.lineWidth = 1; g.beginPath(); g.moveTo(760, 395); g.lineTo(830, 500); g.stroke();
      g.fillStyle = tc; g.beginPath(); g.moveTo(610, 452); g.lineTo(790, 386); g.lineTo(800, 398); g.lineTo(615, 464); g.closePath(); g.fill();
      g.fillStyle = shade([122, 82, 48], dark); g.fillRect(670, 470, 70, 6); g.fillRect(676, 476, 4, 24); g.fillRect(730, 476, 4, 24);
    }
    if (o.tent) D.tent(g, 240, 492, 0.95, shade([232, 116, 42], dark * 0.8), shade([185, 83, 26], dark * 0.8));
    D.pitBack(g, 470, 500, 0.9);
    if (o.fire) D.fire(g, 470, 498, 0.9, t, o.embers ? 0.25 : 1);
    D.pit(g, 470, 500, 0.9, true, o.fire ? 0.5 : 0);
    const GrH = Camp.Gear;
    const lampHook = o.tent ? GrH.lanternStand(g, 82, 506, 112, shade([58, 58, 58], dark)) : null;
    if (o.friends) {
      const lit = night > 0.3 ? 0.6 : 1;
      D.person(g, 470, 432, S.npcs[1].rgb, 0.8, 1, lit * 0.8);
      GrH.sitter(g, 365, 542, S.npcs[0].rgb, 0.95, 1, lit, { can: '#c8302a' });
      GrH.sitter(g, 578, 542, S.npcs[2].rgb, 0.95, -1, lit, { can: '#3f7fb5' });
      GrH.can(g, 520, 548, 0.7, '#2f7a5a', lit);
    }
    if (night <= 0 && lampHook) GrH.lantern(g, lampHook.x, lampHook.y, 0.62, t, tm > 0.5);
    if (night > 0) {
      g.fillStyle = `rgba(8,12,32,${night * 0.35})`; g.fillRect(0, 0, W, H);
      D.fireflies(g, hubFlies, t, night);
      if (lampHook) GrH.lantern(g, lampHook.x, lampHook.y, 0.62, t, true);
      if (o.fire) { const gl = g.createRadialGradient(470, 480, 10, 470, 480, 260); gl.addColorStop(0, `rgba(255,150,60,${0.3 * night})`); gl.addColorStop(1, 'rgba(255,150,60,0)'); g.fillStyle = gl; g.fillRect(0, 200, W, 400); }
    }
  }
  function sceneOpts(idx) {
    if (idx == null) return { time: 0.82, tent: true, tarp: true, fire: true, friends: true };
    const step = STORY[Math.min(idx, STORY.length - 1)];
    return { time: step.time, tent: idx >= 2, tarp: idx >= 3, fire: idx >= 6 && idx <= 9, embers: idx === 9, friends: idx >= 6 && idx <= 8 };
  }

  /* ---------- 主畫面 ---------- */
  const Hub = {
    show() {
      Camp.screen(api => {
        const story = S.story;
        api.engine({ draw: (g, t) => drawCamp(g, t, sceneOpts(story ? story.idx : null)) }, { mode: 'cover' });
        Camp.Amb.set('fire');
        const cont = story && story.idx > 0 && story.idx < STORY.length;
        const nextTitle = cont ? Camp.games[STORY[story.idx].id] : null;
        const panel = api.el('div', 'hub-panel', `
          <h1>露營日記<small>CAMP DAY</small></h1>
          <p class="sub">選營地、敲營釘、搭天幕、削火種、生火、烤肉、喝酒、看星星、手沖咖啡，最後無痕收營——露營的每個小細節都在這裡。</p>
          ${cont ? `<button class="btn primary big" data-a="cont">⏩ 繼續露營・第 ${story.idx + 1} 站 ${STORY[story.idx].id === 'party' ? '🍻 營火酒局' : nextTitle.icon + ' ' + nextTitle.title}</button>` : ''}
          <button class="btn ${cont ? '' : 'primary big'}" data-a="story">▶ ${cont ? '重新開始一天' : '開始露營（從早到晚）'}</button>
          <button class="btn" data-a="walk">🚶 自由逛營地</button>
          <button class="btn" data-a="menu">🗺️ 自由選關</button>
          <button class="btn" data-a="party">🍻 直接開喝（酒局）</button>
          <button class="btn" data-a="gear">🎒 裝備圖鑑</button>
          <button class="btn" data-a="notes">📖 露營手帳（${Object.keys(S.notes).filter(k => ALL.includes(k)).length}/${ALL.length}）</button>
          <div class="total">⭐ 已收集 ${totalStars()} / ${ALL.length * 3}${Camp.canFull() ? '　<a data-a="fs">⛶ 全螢幕</a>' : ''}</div>
          ${Camp.inApp ? `<div class="inapp">📱 你正在 ${Camp.inApp} 裡開，拖曳時畫面可能會被 ${Camp.inApp} 拉走。${Camp.inApp === 'LINE' ? `<a href="${Camp.externalUrl()}" target="_blank" rel="noopener">改用 Safari／Chrome 開啟 ↗</a>` : '建議點右上角選單，選「用瀏覽器開啟」。'}</div>` : ''}
          ${Camp.iphoneBrowser ? `<div class="inapp">📱 ${Camp.homeTip}</div>` : ''}`);
        panel.addEventListener('click', e => {
          const b = e.target.closest('[data-a]'); if (!b) return; Sfx.init(); Sfx.tick();
          const a = b.dataset.a;
          if (a === 'cont') Camp.World.show('story');
          else if (a === 'walk') Camp.World.show('free');
          else if (a === 'story') Hub.startStory();
          else if (a === 'menu') Hub.menu();
          else if (a === 'party') { Camp.resetNight(); Hub.party(false); }
          else if (a === 'fs') Camp.fullscreen();
          else if (a === 'notes') Hub.notes();
          else if (a === 'gear') Camp.Catalog.show(0, null);
        });
      }, { layout: 'fill' });
    },

    menu() {
      Camp.screen(api => {
        api.engine({ draw: (g, t) => drawCamp(g, t, sceneOpts(null)) }, { mode: 'cover' });
      }, { layout: 'fill', ambient: 'fire' });
      let html = '<div class="card wide"><h2>🗺️ 自由選關</h2><div class="tiles">';
      let gcur = -1;
      for (const id of ALL) {
        const d = Camp.games[id];
        if (d.group !== gcur) { gcur = d.group; html += `<div class="group-name">${GROUPS[gcur]}</div>`; }
        html += `<button class="tile" data-act="g_${id}"><span class="ic">${d.icon}</span>${d.title}<span class="st">${U.stars(S.best[id] || 0)}</span></button>`;
      }
      html += '</div><div class="row"><button class="btn" data-act="back">← 回營地</button></div></div>';
      const acts = { back: () => Hub.show() };
      for (const id of ALL) acts['g_' + id] = () => {
        const d = Camp.games[id];
        if (d.party) { Camp.resetNight(); }
        Camp.play(id, { onNext: () => d.party ? Hub.party(false) : Hub.menu(), onQuit: () => Hub.menu(), nextLabel: d.party ? '回營火邊 ▶' : '回選單 ▶', onPassOut: () => { Camp.setDrunk(40); Hub.party(false); } });
      };
      Camp.overlay(html, acts);
    },

    /* ---------- 故事模式 ---------- */
    startStory() {
      S.story = { idx: 0, results: {} }; Camp.resetNight(); Camp.save();
      Camp.World.reset(); Camp.World.show('story');
    },
    /** 故事模式的下一站：回到第一人稱營地 */
    interlude() { Camp.World.show('story'); },
    next() {
      const idx = S.story.idx, step = STORY[idx];
      if (!step) return Hub.ending();
      if (step.id === 'party') return Hub.party(true);
      if (step.id === 'leave' || step.id === 'coffee') Camp.setDrunk(0);
      Camp.play(step.id, {
        onResult: (stars) => { S.story.results[step.id] = stars; Camp.save(); },
        onNext: () => Hub.advance(),
        onQuit: () => Camp.World.show('story'),
        nextLabel: idx === STORY.length - 1 ? '看看這趟露營 ▶' : '回營地 ▶',
      });
    },
    advance() { S.story.idx++; Camp.save(); Hub.interlude(); },

    /* ---------- 營火酒局 ---------- */
    party(story, back) {
      if (back) Hub._partyBack = back; else if (!story) Hub._partyBack = null;
      const ret = () => (Hub._partyBack || Hub.show)();
      Camp.screen(api => {
        Camp.Party.bg(api);
        const ctrl = Camp.Party.seats(api);
        const g3 = ['bomb', 'seven', 'dice'];
        const sub = { bomb: '猜數字・踩炸彈', seven: '比反應・拍手', dice: '心理戰・吹牛' };
        const board = api.el('div', 'board', `
          <h3>🍻 營火酒局</h3>
          <p>輸的人喝一杯！醉意條滿了就會醉倒。</p>
          <div class="opener" style="display:${S.opened ? 'none' : 'block'};margin:.6em 0"><button class="btn primary big open">🍺 先開罐啤酒</button></div>
          <div class="pm-games" style="display:${S.opened ? 'grid' : 'none'}">${g3.map(id => `<button data-g="${id}"><span class="ic">${Camp.games[id].icon}</span>${Camp.games[id].title}<small>${sub[id]}</small><span class="st">${U.stars(S.best[id] || 0)}</span></button>`).join('')}</div>
          <div class="row" style="margin-top:.4em"><button class="btn water">💧 喝水解酒（剩 ${S.water} 瓶）</button>
          <button class="btn primary go">${story ? '散場，去看星星 ▶' : Hub._partyBack ? '← 離開營火' : '← 回營地'}</button></div>
          <div class="hint" style="margin-top:.5em"></div>`);
        const hint = board.querySelector('.hint');
        const upd = () => {
          board.querySelector('.water').textContent = `💧 喝水解酒（剩 ${S.water} 瓶）`;
          board.querySelector('.water').disabled = S.water <= 0 || S.drunk <= 0;
          hint.textContent = S.drunk >= 70 ? '🥴 你已經有點茫了……' : S.drunk >= 35 ? '😊 微醺中' : S.beers ? '😎 還很清醒' : '今晚還沒喝';
          ctrl.refresh();
        };
        upd();
        const greet = ['今晚不醉不歸！', '來來來，誰先？', '我今天手氣很好喔'];
        api.after(0.4, () => ctrl.bubble(U.randi(1, 3), U.pick(greet), 1800));
        board.addEventListener('click', e => {
          const b = e.target.closest('button'); if (!b) return; Sfx.init();
          if (b.classList.contains('open')) {
            S.opened = true;
            Sfx.tone(180, 0.06, 'square', 0.12); Sfx.noise(0.6, 0.18, 5000, 'highpass', 0.04);
            [0, 1, 2, 3].forEach((i, k) => setTimeout(() => ctrl.bubble(i, k === 0 ? '啵嘶～🍺' : '乾杯！🍻', 1400), k * 120));
            setTimeout(() => Sfx.clink(), 500); setTimeout(() => Sfx.clink(), 620);
            board.querySelector('.opener').style.display = 'none'; board.querySelector('.pm-games').style.display = 'grid';
            return;
          }
          if (b.dataset.g) {
            const id = b.dataset.g;
            Camp.play(id, {
              onResult: (stars) => { if (story) { S.story.results.party = Math.max(S.story.results.party || 0, stars); Camp.save(); } },
              onNext: () => Hub.party(story, Hub._partyBack), onQuit: () => Hub.party(story, Hub._partyBack), nextLabel: '回營火邊 ▶',
              onPassOut: () => {
                if (story) { S.passedOut = true; S.story.results.stars = 0; S.story.idx = STORY.findIndex(s => s.id === 'coffee'); Camp.save(); Camp.setDrunk(0); Hub.interlude(); }
                else { Camp.setDrunk(40); Hub.party(false, Hub._partyBack); }
              },
            });
          } else if (b.classList.contains('water')) {
            if (S.water > 0) { S.water--; Camp.setDrunk(S.drunk - 15); Sfx.gulp(); ctrl.bubble(0, '💧 咕嚕咕嚕', 1200); upd(); }
          } else if (b.classList.contains('go')) {
            Sfx.tick();
            if (story) { if (S.story.results.party == null) S.story.results.party = 0; Hub.advance(); }
            else ret();
          }
        });
        api.on(window, 'keydown', e => { if (e.code === 'Space') e.preventDefault(); });
      }, { night: true, ambient: 'fire' });
    },

    /* ---------- 露營手帳 ---------- */
    notes(back) {
      Hub._notesBack = back || null;
      if (!Camp.current || Camp.current.def.id !== '_world') Camp.screen(api => { api.engine({ draw: (g, t) => drawCamp(g, t, sceneOpts(null)) }, { mode: 'cover' }); }, { layout: 'fill', ambient: 'fire' });
      const n = ALL.filter(id => S.notes[id]).length;
      const html = `<div class="card wide"><h2>📖 露營手帳 <small style="font-size:.55em;color:#a07a4a">${n} / ${ALL.length}</small></h2>
        <div class="notebook">${ALL.map(id => {
          const d = Camp.games[id], got = S.notes[id];
          if (!got) return `<div class="note locked"><b>${d.icon} ？？？</b>玩過「${d.title}」就會解鎖這一頁。</div>`;
          return `<div class="note"><b>${d.icon} ${d.title}　<span style="color:#d79a14">${U.stars(S.best[id] || 0)}</span></b>${d.tip}${typeof got === 'string' && got !== d.tip ? `<div class="extra">${got}</div>` : ''}</div>`;
        }).join('')}</div>
        <div class="row"><button class="btn primary" data-act="back">← 回營地</button></div></div>`;
      Camp.overlay(html, { back: () => (Hub._notesBack || Hub.show)() });
    },

    /* ---------- 結局 ---------- */
    ending() {
      const r = S.story ? S.story.results : {};
      Camp.screen(api => { api.engine({ draw: (g, t) => drawCamp(g, t, { time: 1.1, tent: false, fire: false, friends: false }) }, { mode: 'cover' }); }, { layout: 'fill', ambient: 'day' });
      const ids = STORY.map(s => s.id);
      const total = ids.reduce((a, id) => a + (r[id] || 0), 0), max = ids.length * 3;
      const title = total >= max * 0.88 ? '🏆 野營達人' : total >= max * 0.66 ? '🌲 營地老手' : total >= max * 0.4 ? '⛺ 週末露營客' : '🐣 露營菜鳥';
      const fl = [];
      fl.push((r.site || 0) >= 2 ? '睡在平整的地上，背一點都不痛。' : '背底下好像一直壓著一顆石頭……');
      fl.push((r.tent || 0) >= 2 ? '半夜起風，營繩繃得剛剛好，帳篷穩穩的。' : '半夜起風，帳篷啪啪作響，你醒了好幾次。');
      fl.push((r.tarp || 0) >= 2 ? '凌晨下了一陣雨，天幕把雨水乾淨俐落地導走了。' : '凌晨下了一陣雨，天幕積水垮了一角，桌上的東西全濕了。');
      fl.push((r.fire || 0) >= 2 ? '營火燒得很旺，大家圍著聊到深夜。' : '火一直不太旺，晚上有點冷。');
      fl.push((r.bbq || 0) >= 2 ? '烤肉大受好評，阿凱說要拜你為師。' : '有幾串烤得半生不熟，老王半夜跑了好幾趟廁所。');
      if (S.passedOut) fl.push('你醉倒在營火旁，是朋友們把你扛回帳篷的。星星一顆都沒看到。');
      else if (S.beers >= 3) fl.push(`酒局上你喝了 ${S.beers} 杯，隔天早上頭有點重。`);
      else if (r.party != null) fl.push('酒局上你幾乎沒輸，大家都說你今晚手氣太好。');
      if (!S.passedOut && (r.stars || 0) >= 2) fl.push('你在星空下找到了北極星，還對流星許了願。');
      fl.push((r.coffee || 0) >= 2 ? '早上那杯手沖香氣四溢，大家都醒了過來。' : '早上的咖啡……大家很有禮貌地喝完了。');
      fl.push((r.leave || 0) >= 2 ? '收營後營地乾乾淨淨，只留下腳印。🌿' : '離開時好像還有一些東西沒撿乾淨……');
      const names = { party: '🍻 營火酒局' };
      Camp.overlay(`<div class="card wide"><div class="card-icon">🚙</div><h2>露營結束！${title}</h2>
        <ul class="story-list">${ids.map(id => `<li><span>${names[id] || Camp.games[id].icon + ' ' + Camp.games[id].title}</span><span>${r[id] == null ? '—' : U.stars(r[id])}</span></li>`).join('')}</ul>
        <p style="text-align:center;margin-top:.6em;font-weight:800">總共 ⭐ ${total} / ${max}</p>
        <div class="flavor">${fl.map(f => `<p>・${f}</p>`).join('')}</div>
        <div class="row"><button class="btn" data-act="home">回營地</button><button class="btn primary big" data-act="again">再露一次 ⛺</button></div></div>`,
        { home: () => { S.story = null; Camp.save(); Hub.show(); }, again: () => Hub.startStory() });
      Sfx.win();
    },
  };

  Hub.STORY = STORY; Hub.sceneOpts = sceneOpts;
  Camp.Hub = Hub;
  Camp.home = () => Hub.show();
  Hub.show();
})();
