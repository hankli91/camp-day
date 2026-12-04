/* =========================================================
 * 露營日記 · catalog.js
 * 裝備圖鑑：把每件裝備放大，用引線標出每個部位
 * parts 格式：[文字, 部位 x, 部位 y, 標籤 x, 標籤 y]
 * ========================================================= */
(function () {
  const { U, Sfx, W, H } = Camp;
  const TAU = U.TAU;
  const Gr = Camp.Gear;

  const ITEMS = [
    {
      name: '營釘（Y 型鋁釘）', icon: '📍',
      desc: 'Y 型營釘的剖面像 Y 字，三個面都能抓住泥土，比圓棍釘更不容易被拔起來。打的時候頂端朝外斜約 45°，掛繩勾朝外側，營繩才不會滑脫。',
      draw(g, t) {
        Gr.stake(g, 330, 110, 0, 1, 400);
        const cx = 150, cy = 470;
        g.fillStyle = 'rgba(255,255,255,.6)'; g.beginPath(); g.arc(cx, cy, 46, 0, TAU); g.fill();
        g.strokeStyle = 'rgba(120,90,60,.4)'; g.lineWidth = 1.5; g.setLineDash([4, 4]); g.stroke(); g.setLineDash([]);
        g.strokeStyle = '#c64a3a'; g.lineWidth = 9; g.lineCap = 'round';
        for (const a of [-Math.PI / 2, Math.PI / 6, Math.PI * 5 / 6]) { g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(a) * 26, cy + Math.sin(a) * 26); g.stroke(); }
        U.text(g, '剖面', cx, cy + 62, { size: 14, color: '#6b5640' });
      },
      parts: [['釘頭：用營槌敲這裡', 330, 115, 430, 92], ['掛繩勾：營繩掛這裡', 366, 142, 460, 168], ['拉繩：拔營釘時拉這條', 266, 206, 205, 232], ['減重孔', 320, 302, 220, 318], ['Y 型三面抓土', 338, 403, 450, 400], ['釘尖', 330, 503, 450, 520]],
    },
    {
      name: '營槌', icon: '🔨',
      desc: '銅頭比鋼軟，敲營釘時不容易打滑、也不會把釘頭敲爛。另一端的勾子可以勾住營釘的拉繩或釘頭，把營釘拔出來，不必用手硬拔。',
      draw(g) { Gr.hammer(g, 330, 170, 0, 2.2); },
      parts: [['銅頭敲擊面：軟、不打滑', 246, 170, 200, 100], ['鋼製槌頭', 319, 146, 336, 82], ['拔釘勾：勾住釘頭拔出來', 436, 179, 480, 122], ['防滑握把', 330, 368, 440, 360], ['安全繩：掛手腕防脫手', 330, 540, 430, 548]],
    },
    {
      name: '營繩調節片', icon: '🪢',
      desc: '營繩穿過三個孔，靠摩擦力卡住。要拉緊時把調節片往營釘方向推，要放鬆時往帳篷方向推，不用解繩結就能隨時調整張力。',
      draw(g, t) {
        Gr.tensioner(g, 340, 270, 0, 6, '#e8d8a8');
        g.fillStyle = '#e8742a'; g.beginPath(); g.moveTo(90, 330); g.quadraticCurveTo(110, 380, 120, 470); g.lineTo(70, 470); g.closePath(); g.fill();
        g.strokeStyle = '#a89870'; g.lineWidth = 2; g.beginPath(); g.moveTo(108, 400); g.lineTo(520, 520); g.stroke();
        Gr.tensioner(g, 417, 492, Math.atan2(120, 412), 1.3, '#a89870');
        g.save(); g.beginPath(); g.rect(0, 0, W, 532); g.clip(); Gr.stake(g, 528, 504, -0.5, 0.86, 70, { cord: false }); g.restore();
        g.strokeStyle = '#7a9a52'; g.lineWidth = 3; g.beginPath(); g.moveTo(40, 532); g.lineTo(640, 532); g.stroke();
      },
      parts: [['營繩（從帳篷來）', 160, 276, 150, 340], ['第 1 孔', 274, 270, 250, 140], ['第 2 孔', 340, 270, 340, 120], ['第 3 孔', 406, 270, 440, 140], ['繩尾打結防脫', 478, 345, 560, 380], ['下拉變緊、上推變鬆', 417, 492, 440, 568]],
    },
    {
      name: '彈力繩營柱', icon: '〰️',
      desc: '營柱裡有一條彈力繩把每一節串起來。組裝時要一節一節對準插到底，不要用甩的，接頭撞到容易裂。收的時候從中間往兩邊拆，彈力繩比較不會疲乏。',
      draw(g) {
        const y = 230;
        const seg = (x0, x1) => { const gr = g.createLinearGradient(0, y - 7, 0, y + 7); gr.addColorStop(0, '#244e80'); gr.addColorStop(0.35, '#6aa0e0'); gr.addColorStop(1, '#1d3e66'); g.fillStyle = gr; g.fillRect(x0, y - 7, x1 - x0, 14); };
        seg(80, 266); seg(290, 452); seg(486, 652);
        g.fillStyle = Gr.steel(g, 0, y - 10, 0, y + 10, [205, 208, 214]); U.rr(g, 256, y - 10, 36, 20, 3); g.fill();
        g.strokeStyle = 'rgba(0,0,0,.4)'; g.lineWidth = 1; g.beginPath(); g.moveTo(276, y - 10); g.lineTo(276, y + 10); g.stroke();
        g.fillStyle = '#122'; g.beginPath(); g.ellipse(452, y, 3, 7, 0, 0, TAU); g.fill();
        g.fillStyle = Gr.steel(g, 0, y - 6, 0, y + 6, [205, 208, 214]); g.fillRect(468, y - 6, 20, 12);
        g.strokeStyle = '#222'; g.lineWidth = 3; g.beginPath(); g.moveTo(452, y); g.quadraticCurveTo(460, y + 6, 468, y); g.stroke();
        g.fillStyle = '#1e1e1e'; U.rr(g, 648, y - 8, 18, 16, 4); g.fill();
        Gr.grommet(g, 330, 440, '#d9483b', 2.4);
        g.strokeStyle = '#2f5f9a'; g.lineWidth = 14; g.lineCap = 'butt'; g.beginPath(); g.moveTo(480, 310); g.lineTo(372, 426); g.stroke();
        g.fillStyle = '#1e1e1e'; g.save(); g.translate(368, 430); g.rotate(Math.atan2(116, -108)); U.rr(g, -9, -8, 18, 16, 4); g.fill(); g.restore();
      },
      parts: [['鋁合金營柱節', 170, 230, 170, 160], ['接頭套管：每節插到底', 274, 222, 300, 110], ['彈力繩：串起每一節', 460, 236, 450, 300], ['公接頭', 478, 226, 560, 170], ['營柱尾端', 660, 238, 640, 300], ['扣環：營柱尾端插進來', 364, 440, 470, 470], ['織帶', 296, 440, 220, 500]],
    },
    {
      name: '側扣（插扣）', icon: '🔗',
      desc: '外帳四個角的織帶顏色要跟內帳的扣環對上，扣錯會把外帳裝反、門口對不上。插扣要聽到「喀」一聲才算扣好；要鬆開時捏住兩側的卡榫。',
      draw(g) {
        Gr.buckle(g, 230, 200, 0, '#d9483b', 'female', 3);
        Gr.buckle(g, 470, 200, 0, '#d9483b', 'male', 3);
        Gr.buckle(g, 360, 420, 0, '#3f7fb5', 'both', 3);
        U.text(g, '＋', 350, 200, { size: 30, color: '#a07a4a' }); U.text(g, '＝', 360, 310, { size: 30, color: '#a07a4a' });
      },
      parts: [['母扣', 215, 167, 215, 100], ['公扣', 542, 164, 560, 100], ['兩側卡榫：捏住就鬆開', 494, 224, 520, 280], ['同色織帶：對應同色角落', 134, 214, 150, 300], ['扣好會「喀」一聲', 360, 420, 450, 520]],
    },
    {
      name: '打火棒＋刮片', icon: '✨',
      desc: '用刮片的 90° 直角邊貼著棒子快速用力往下刮，刮下的金屬碎屑在空氣中燃燒，溫度可以超過 3000°C。不怕濕、不怕風、在高山也點得著，是最可靠的備用點火工具。',
      draw(g, t) {
        Gr.ferro(g, 200, 200, 600, 200);
        Gr.striker(g, 330, 390, 0, 3);
        for (let i = 0; i < 6; i++) { const a = 0.3 + i * 0.12, r = 30 + (t * 120 + i * 37) % 60; g.strokeStyle = `rgba(255,190,80,${1 - r / 90})`; g.lineWidth = 2; g.beginPath(); g.moveTo(600 + Math.cos(a) * r, 206 + Math.sin(a) * r); g.lineTo(600 + Math.cos(a) * (r + 8), 206 + Math.sin(a) * (r + 8)); g.stroke(); }
      },
      parts: [['握把（防滑紋）', 160, 200, 150, 120], ['鈰鐵合金棒', 300, 200, 300, 120], ['刮過的亮面', 480, 196, 500, 120], ['繫繩', 108, 225, 180, 290], ['刮片：用 90° 直角邊刮', 330, 370, 460, 330], ['缺口：也可以刮', 330, 412, 460, 450]],
    },
    {
      name: '戶外小刀', icon: '🔪',
      desc: '削羽毛棒、劈柴都用刀刃的中後段比較好施力，刀尖留給細部工作。刀背是直角的，可以拿來刮打火棒。用完擦乾、收進刀鞘。',
      draw(g) { Gr.knife(g, 600, 270, 0, { s: 2.6 }); },
      parts: [['刀尖', 600, 272, 616, 190], ['刀背：直角，可刮打火棒', 444, 247, 470, 150], ['刀刃', 444, 293, 480, 370], ['研磨線（開刃面）', 405, 280, 420, 440], ['護手', 345, 239, 300, 170], ['木頭刀柄', 236, 270, 200, 370], ['銅鉚釘', 275, 270, 300, 400], ['繫繩孔', 140, 270, 110, 200]],
    },
    {
      name: '高山爐＋瓦斯罐', icon: '🔥',
      desc: '點火時先把旋鈕開一點點，再按壓電點火器。風大要架擋風板，但不要把瓦斯罐整個包住，以免過熱。瓦斯罐冷的時候火力會變小，可以先放口袋暖一下。',
      draw(g, t) {
        g.save(); g.translate(360, 260); g.scale(2, 2); Gr.stove(g, 0, 0);
        for (let i = -3; i <= 3; i++) { const h = 20 + Math.sin(t * 20 + i) * 3; g.fillStyle = 'rgba(80,140,255,.8)'; g.beginPath(); g.moveTo(i * 7 - 3, 0); g.quadraticCurveTo(i * 7, -h, i * 7 + 3, 0); g.fill(); }
        g.restore();
      },
      parts: [['爐頭（出火口）', 360, 262, 470, 190], ['鋸齒爐架：鍋子不打滑', 250, 252, 200, 170], ['火力旋鈕', 470, 316, 540, 300], ['壓電點火器', 290, 294, 200, 320], ['螺牙接口', 360, 328, 560, 370], ['高山瓦斯罐', 280, 440, 180, 480]],
    },
    {
      name: '手沖壺（鶴嘴壺）', icon: '🫖',
      desc: '鶴嘴壺的出水口又細又長，可以穩定倒出一條細水柱，繞圈注水時才不會把粉床沖亂。壺蓋上的溫度計可以看水溫降到幾度了。',
      draw(g, t) { g.save(); g.translate(440, 480); g.scale(1.75, 1.75); Gr.kettle(g, 0, 0, { temp: 91 }); g.restore(); },
      parts: [['鶴嘴壺嘴：水柱細又穩', 178, 280, 206, 180], ['溫度計', 478, 249, 560, 190], ['壺蓋', 440, 291, 400, 225], ['握把（隔熱）', 636, 384, 614, 470], ['不鏽鋼壺身', 405, 392, 300, 470]],
    },
    {
      name: '手搖磨豆機', icon: '⚙️',
      desc: '裡面是錐形刀盤，轉刻度環就能調粗細：手沖用中細研磨（像砂糖），法式濾壓用粗研磨，摩卡壺和義式用細研磨。轉的時候要順時針。',
      draw(g) { g.save(); g.translate(360, 130); g.scale(1.3, 1.3); Gr.grinder(g, 0, 0, { a: 0.6, gset: 6, prog: 0.45 }); g.restore(); },
      parts: [['搖臂', 425, 141, 470, 96], ['木頭握柄', 489, 109, 566, 150], ['豆倉（看得到豆子）', 321, 208, 200, 170], ['壓花防滑握把', 308, 312, 200, 320], ['研磨刻度環（調粗細）', 399, 391, 470, 420], ['粉槽', 360, 455, 470, 500]],
    },
    {
      name: '營燈', icon: '🏮',
      desc: '營燈掛高一點、離帳篷遠一點，飛蟲會被燈光吸引過去，比較不會往人身上鑽。睡覺時把營燈調暗或關掉，別影響隔壁營位休息。',
      draw(g, t) { Gr.lantern(g, 360, 130, 3, t, true); },
      parts: [['提把', 360, 139, 460, 110], ['頂蓋（散熱孔）', 390, 217, 500, 200], ['玻璃燈罩', 297, 304, 200, 280], ['燈芯／LED', 360, 307, 500, 320], ['亮度旋鈕', 441, 406, 520, 430], ['電池座／油箱', 306, 406, 200, 450]],
    },
    {
      name: '露營椅', icon: '🪑',
      desc: 'X 型支架打開就能坐，收起來很省空間。在草地或沙地上，腳墊大一點的椅子比較不容易陷下去；別把椅子放得離營火太近，尼龍布遇到火星會燒出破洞。',
      draw(g) { Gr.chair(g, 340, 500, 3.2, [60, 110, 160], 1, 1, { can: '#c8302a' }); g.strokeStyle = 'rgba(120,90,60,.35)'; g.lineWidth = 2; g.beginPath(); g.moveTo(120, 502); g.lineTo(560, 502); g.stroke(); },
      parts: [['椅背', 244, 276, 180, 230], ['帆布椅面', 340, 394, 470, 380], ['扶手', 324, 311, 336, 220], ['杯架', 404, 334, 500, 300], ['X 型折疊支架', 334, 446, 480, 460], ['腳墊（防陷）', 257, 500, 180, 545]],
    },
  ];

  let backFn = null;
  function show(idx = 0, back) {
    if (back !== undefined) backFn = back;
    const goBack = () => (backFn || Camp.home)();
    idx = (idx + ITEMS.length) % ITEMS.length;
    const it = ITEMS[idx];
    Camp.screen(api => {
      let t0 = null;
      api.engine({
        draw(g, t) {
          if (t0 == null) t0 = t;
          const k = t - t0;
          g.fillStyle = '#f6ecd6'; g.fillRect(0, 0, W, H);
          g.strokeStyle = 'rgba(160,130,90,.12)'; g.lineWidth = 1;
          for (let x = 0; x < W; x += 24) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); }
          for (let y = 0; y < H; y += 24) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
          g.fillStyle = 'rgba(160,120,70,.08)'; g.fillRect(0, 0, 28, H);
          U.text(g, '🎒 露營裝備圖鑑', 40, 36, { size: 22, color: '#5a4228', align: 'left' });
          U.text(g, `${idx + 1} / ${ITEMS.length}`, 260, 38, { size: 14, color: '#a07a4a', align: 'left' });
          it.draw(g, t);
          it.parts.forEach(([txt, px, py, lx, ly], i) => {
            const a = U.clamp((k - 0.15 - i * 0.12) / 0.25, 0, 1);
            if (a <= 0) return;
            g.save(); g.globalAlpha = a;
            g.strokeStyle = '#7a5a38'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(px, py); g.lineTo(lx, ly); g.stroke();
            g.fillStyle = '#c85a1c'; g.strokeStyle = '#fff'; g.lineWidth = 2; g.beginPath(); g.arc(px, py, 5, 0, TAU); g.fill(); g.stroke();
            g.font = `800 15px ${U.FONT}`; const w = g.measureText(txt).width;
            const right = lx < px, bx = right ? lx - w - 14 : lx + 2, by = ly - 13;
            g.fillStyle = 'rgba(255,253,246,.95)'; U.rr(g, bx, by, w + 12, 26, 7); g.fill();
            g.strokeStyle = '#d8bf92'; g.lineWidth = 1.2; g.stroke();
            U.text(g, txt, bx + 6, ly + 1, { size: 15, color: '#3b2f22', align: 'left' });
            g.restore();
          });
        },
      });
      const panel = api.el('div', 'panel', `<div style="font-size:1.9em;line-height:1.1">${it.icon}</div>
        <div style="font-size:1.25em;font-weight:900;margin:.25em 0 .4em">${it.name}</div>
        <div style="font-size:.92em;line-height:1.7;opacity:.95">${it.desc}</div>
        <div class="row" style="margin-top:.9em"><button class="btn" data-a="prev">◀</button><button class="btn" data-a="next">▶</button></div>
        <div class="row" style="margin-top:.4em"><button class="btn primary" data-a="home">← 回營地</button></div>`);
      api.place(panel, 818, 300); panel.style.transform = 'translate(-50%,-50%)'; panel.style.width = '16em';
      panel.addEventListener('click', e => {
        const b = e.target.closest('[data-a]'); if (!b) return; Sfx.init(); Sfx.tick();
        if (b.dataset.a === 'prev') show(idx - 1); else if (b.dataset.a === 'next') show(idx + 1); else goBack();
      });
      api.on(window, 'keydown', e => { if (e.code === 'ArrowLeft') show(idx - 1); if (e.code === 'ArrowRight') show(idx + 1); if (e.code === 'Escape') goBack(); });
    }, { ambient: 'day' });
  }

  Camp.Catalog = { show, ITEMS };
})();
