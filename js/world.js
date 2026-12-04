/* =========================================================
 * 第一人稱營地：走到哪裡，就選在那裡做什麼
 * 偽 3D：看板式物件＋真 3D 地面／天幕／火圈，日夜光影、天氣、NPC 對話
 * 座標：x 東、z 北、y 高（公尺）；ang 0 = 面向北
 * ========================================================= */
(function () {
  const { U, D, Sfx, Amb, S } = Camp;
  const TAU = U.TAU, Gr = Camp.Gear;
  const NEAR = 0.15, CAMH = 1.6, BOUND = 15, CENTER = { x: 0, z: 2 };

  /* ---------------- 地點 ---------------- */
  const STATIONS = [
    { id: 'fire', ap: [0.7, -2.6], reach: 3.1, name: '營火圈', icon: '🔥', x: 0, z: 0, r: 1.0, acts: ['fire', 'bbq', 'marsh', 'party'], desc: '石頭圍成的火圈，旁邊擺著幾張露營椅。', box: [-0.95, -1.1, 0.95, 0.1] },
    { id: 'tent', ap: [-4.3, -0.4], reach: 4.4, name: 'A-12 營位', icon: '⛺', x: -4.6, z: 3.4, r: 1.5, acts: ['site', 'tent'], desc: '地面平坦、排水好，今晚就睡這裡。', box: [-1.3, -1.35, 1.3, 0.1] },
    { id: 'tarp', ap: [4.3, 0.3], reach: 3.7, name: '天幕・餐桌', icon: '⛱️', x: 4.4, z: 3.4, r: 1.5, acts: ['tarp', 'coffee', 'notes'], desc: '木桌上擺著高山爐、手沖壺和大家的杯子。', box: [-0.8, -1.0, 0.8, 0.1] },
    { id: 'wood', ap: [-5.5, -3.3], reach: 3.4, name: '柴火區', icon: '🪵', x: -7.4, z: -5.6, r: 1.0, acts: ['wood', 'tinder'], desc: '林子邊的劈柴墩，斧頭還卡在上面。', box: [-0.9, -1.0, 0.9, 0.1] },
    { id: 'meadow', ap: [1.1, 8.1], reach: 3.9, name: '觀星草坡', icon: '🌌', x: 1.6, z: 11.4, r: 1.2, acts: ['stars'], desc: '營地後面的小草坡，視野開闊、沒有光害。', box: [-1.2, -1.2, 1.2, 0.1] },
    { id: 'car', ap: [5.6, -3.6], reach: 4.6, name: '車子', icon: '🚙', x: 8.6, z: -6.6, r: 2.0, acts: ['leave', 'gear', 'home'], desc: '後車廂塞滿了裝備，回家也要靠它。', box: [-2.3, -1.9, 2.3, 0.1] },
  ];
  const SBY = {}; STATIONS.forEach(s => { SBY[s.id] = s; });
  const ACT = {
    site: '選營位・整地', tent: '搭帳篷', tarp: '搭天幕', coffee: '手沖咖啡', notes: '翻露營手帳',
    wood: '撿柴・劈柴', tinder: '削羽毛棒火種', fire: '生火', bbq: '烤肉', marsh: '烤棉花糖', party: '營火酒局',
    stars: '躺下來看星星', leave: '無痕收營', gear: '翻後車廂（裝備圖鑑）', home: '回主畫面',
  };
  const ACT_ICON = { notes: '📖', gear: '🎒', home: '🏠', party: '🍻' };
  const STATION_OF = { site: 'tent', tent: 'tent', tarp: 'tarp', coffee: 'tarp', wood: 'wood', tinder: 'wood', fire: 'fire', bbq: 'fire', marsh: 'fire', party: 'fire', stars: 'meadow', leave: 'car' };

  /* ---------------- 靜態場景（種子固定） ---------------- */
  const PATHS = [[[7.2, -5.4], [3.4, -2.8], [1.1, -0.9]], [[-0.9, -0.9], [-3.6, -3.4], [-6.6, -5.0]], [[0.4, 1.0], [0.9, 5.4], [1.4, 10.2]], [[1.0, 0.6], [3.6, 2.6]], [[-1.0, 0.6], [-3.4, 2.6]]];
  const rnd = U.seeded(20261204);
  const trees = [], tufts = [], rocks = [], patches = [], flowers = [];
  const free = (x, z, m) => STATIONS.every(s => Math.hypot(x - s.x, z - s.z) > s.r + m && Math.hypot(x - s.ap[0], z - s.ap[1]) > 1.6) && Math.hypot(x, z) > 3.4
    && PATHS.every(p => p.every(([px, pz]) => Math.hypot(x - px, z - pz) > 1.1));
  for (let i = 0; i < 95; i++) {
    const a = rnd() * TAU, r = 16 + rnd() * 13;
    const x = CENTER.x + Math.sin(a) * r, z = CENTER.z + Math.cos(a) * r;
    trees.push({ x, z, h: 6 + rnd() * 6, v: rnd() < 0.7 ? 0 : rnd() < 0.5 ? 1 : 2, col: true });
  }
  for (const [x, z, h, v] of [[-10.2, -7.8, 8, 0], [-9.0, -4.0, 7, 1], [-11.4, -5.2, 9.5, 0], [-6.2, -9.4, 7.5, 0], [-12.6, -1.8, 8.5, 1],
    [11.8, 1.5, 9, 0], [12.6, 5.6, 7.5, 2], [-12.4, 8.8, 8.8, 0], [7.8, 12.4, 7, 1], [-5.0, 13.2, 9, 0], [12.4, -2.6, 6.5, 0]])
    trees.push({ x, z, h, v, col: true });
  let tries = 0;
  while (tufts.length < 300 && tries++ < 3000) {
    const a = rnd() * TAU, r = Math.sqrt(rnd()) * 17;
    const x = CENTER.x + Math.sin(a) * r, z = CENTER.z + Math.cos(a) * r;
    if (Math.hypot(x, z) < 2.8) continue;
    tufts.push({ x, z, v: (rnd() * 3) | 0, s: 0.7 + rnd() * 0.6 });
  }
  while (rocks.length < 16) { const x = -13 + rnd() * 26, z = -10 + rnd() * 24; if (free(x, z, 1.2)) rocks.push({ x, z, s: 0.5 + rnd() * 0.9 }); }
  while (flowers.length < 60) { const x = -13 + rnd() * 26, z = -11 + rnd() * 26; if (free(x, z, 0.8)) flowers.push({ x, z, c: U.pick(['#f4f0e6', '#f2c94c', '#d98cc8', '#9fc0ef']) }); }
  for (let i = 0; i < 16; i++) patches.push({ x: -13 + rnd() * 26, z: -10 + rnd() * 24, r: 1.4 + rnd() * 2.6, c: rnd() < 0.5 ? 'rgba(150,190,96,.32)' : 'rgba(70,118,60,.28)', rot: rnd() * 3 });
  const ridgeO = [[2, 0.55, 1.3], [3, 0.35, 4.1], [5, 0.25, 0.7], [9, 0.12, 2.2], [13, 0.07, 5.5]];
  const hillO = [[3, 0.5, 2.0], [7, 0.3, 0.3], [11, 0.2, 3.7], [19, 0.08, 1.1]];
  const ridge = (az, o) => { let h = 0; for (const [k, a, p] of o) h += a * Math.sin(k * az + p); return h; };
  const skyStars = []; { const r = U.seeded(77); for (let i = 0; i < 260; i++) skyStars.push({ az: r() * TAU, el: Math.asin(0.05 + r() * 0.93), s: 0.5 + r() * 1.4, tw: 1 + r() * 3, ph: r() * 6 }); }
  const clouds = []; { const r = U.seeded(31); for (let i = 0; i < 14; i++) clouds.push({ az: r() * TAU, el: 0.08 + r() * 0.22, w: 0.18 + r() * 0.25, sp: 0.004 + r() * 0.006 }); }

  /* ---------------- 預先畫好的貼圖 ---------------- */
  function sprite(w, h, ax, ay, draw) {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d'); g.translate(ax, ay); draw(g); return { c, w, h, ax, ay };
  }
  const SP = {};
  function buildSprites() {
    SP.pine = [0, 1].map(k => sprite(240, 420, 120, 410, g => {
      const col = k ? '#2b5236' : '#335f3e', col2 = k ? '#3d6d45' : '#46784c';
      g.fillStyle = '#5a3d26'; g.fillRect(-9, -70, 18, 72);
      for (let i = 0; i < 4; i++) {
        const ty = -50 - i * 82, w = 112 - i * 22;
        g.fillStyle = col; g.beginPath(); g.moveTo(-w, ty); g.quadraticCurveTo(-w * 0.3, ty - 40, 0, ty - 130); g.quadraticCurveTo(w * 0.3, ty - 40, w, ty); g.quadraticCurveTo(0, ty + 14, -w, ty); g.fill();
        g.fillStyle = col2; g.beginPath(); g.moveTo(-w * 0.15, ty - 6); g.quadraticCurveTo(-w * 0.1, ty - 50, 0, ty - 125); g.quadraticCurveTo(-w * 0.45, ty - 30, -w * 0.85, ty - 2); g.fill();
      }
    }));
    SP.round = sprite(300, 380, 150, 372, g => {
      g.fillStyle = '#6a4a2e'; g.beginPath(); g.moveTo(-14, 0); g.lineTo(-8, -150); g.lineTo(8, -150); g.lineTo(14, 0); g.fill();
      g.strokeStyle = '#6a4a2e'; g.lineWidth = 8; g.beginPath(); g.moveTo(0, -120); g.lineTo(-40, -180); g.moveTo(2, -140); g.lineTo(46, -200); g.stroke();
      for (const [x, y, r, c] of [[-70, -200, 70, '#4f7f3f'], [70, -210, 72, '#4a7a3c'], [0, -260, 90, '#5b8c46'], [-40, -300, 60, '#679a50'], [50, -300, 58, '#5f9149'], [0, -180, 70, '#4b7b3d']]) {
        g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
      }
      g.fillStyle = 'rgba(255,255,230,.12)'; g.beginPath(); g.arc(-30, -300, 40, 0, TAU); g.fill();
    });
    SP.tuft = [0, 1, 2].map(k => sprite(60, 46, 30, 44, g => {
      const cs = [['#5d8f44', '#7cae55'], ['#6a9a4a', '#8fbe5e'], ['#4f7f3c', '#6f9f4c']][k];
      g.lineCap = 'round';
      for (let i = 0; i < 9; i++) {
        const x = (i - 4) * 5, h = 22 + ((i * 7 + k * 3) % 5) * 4, lean = (i - 4) * 2.4;
        g.strokeStyle = cs[i % 2]; g.lineWidth = 3; g.beginPath(); g.moveTo(x, 0); g.quadraticCurveTo(x + lean * 0.4, -h * 0.6, x + lean, -h); g.stroke();
      }
    }));
    SP.rock = sprite(120, 70, 60, 62, g => {
      g.fillStyle = 'rgba(0,0,0,.2)'; g.beginPath(); g.ellipse(0, 2, 56, 9, 0, 0, TAU); g.fill();
      g.fillStyle = '#8b8a84'; g.beginPath(); g.moveTo(-52, 0); g.quadraticCurveTo(-50, -44, -8, -52); g.quadraticCurveTo(40, -50, 52, 0); g.closePath(); g.fill();
      g.fillStyle = '#a3a29b'; g.beginPath(); g.moveTo(-36, -18); g.quadraticCurveTo(-30, -42, -4, -46); g.quadraticCurveTo(-18, -30, -36, -18); g.fill();
      g.fillStyle = 'rgba(90,120,60,.5)'; g.beginPath(); g.ellipse(18, -40, 18, 6, 0.2, 0, TAU); g.fill();
    });
  }

  /* ---------------- 相機與投影 ---------------- */
  const P = { x: 7.4, z: -4.2, ang: -0.85, walkT: 0, bob: 0, moving: 0 };
  let VW = 960, VH = 600, F = 500, HY = 280, sinA = 0, cosA = 1, camH = CAMH;
  function setCam() {
    F = Math.min(VH * 0.85, VW * 0.95); HY = VH * (VH > VW ? 0.38 : 0.47) + Math.sin(P.walkT * 2) * 2.2 * P.moving;
    sinA = Math.sin(P.ang); cosA = Math.cos(P.ang); camH = CAMH + Math.abs(Math.sin(P.walkT)) * 0.025 * P.moving;
  }
  const toCam = (x, z) => { const dx = x - P.x, dz = z - P.z; return { cx: dx * cosA - dz * sinA, cz: dx * sinA + dz * cosA }; };
  const sxOf = (cx, cz) => VW / 2 + cx / cz * F;
  const syOf = (y, cz) => HY + (camH - y) / cz * F;
  function clipNear(pts) {
    const out = [];
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i], b = pts[(i + 1) % pts.length], ai = a.cz >= NEAR, bi = b.cz >= NEAR;
      if (ai) out.push(a);
      if (ai !== bi) { const t = (NEAR - a.cz) / (b.cz - a.cz); out.push({ cx: a.cx + (b.cx - a.cx) * t, cz: NEAR, y: a.y + (b.y - a.y) * t }); }
    }
    return out;
  }
  /** 畫 3D 多邊形；pts = [[x,y,z]...] */
  function poly3(g, pts, fill, stroke, lw) {
    const cp = clipNear(pts.map(([x, y, z]) => { const c = toCam(x, z); c.y = y; return c; }));
    if (cp.length < 3) return false;
    g.beginPath(); cp.forEach((p, i) => { const sx = sxOf(p.cx, p.cz), sy = syOf(p.y, p.cz); i ? g.lineTo(sx, sy) : g.moveTo(sx, sy); }); g.closePath();
    if (fill) { g.fillStyle = fill; g.fill(); }
    if (stroke) { g.strokeStyle = stroke; g.lineWidth = lw || 1; g.stroke(); }
    return true;
  }
  const ground = (g, pts, fill, stroke, lw) => poly3(g, pts.map(([x, z]) => [x, 0, z]), fill, stroke, lw);
  const circ = (x, z, r, n = 14, rot = 0, sy = 1) => Array.from({ length: n }, (_, i) => { const a = i / n * TAU + rot; return [x + Math.cos(a) * r, z + Math.sin(a) * r * sy]; });
  /** 3D 線段（自動裁切） */
  function line3(g, a, b, col, w) {
    let A = toCam(a[0], a[2]), B = toCam(b[0], b[2]); A.y = a[1]; B.y = b[1];
    if (A.cz < NEAR && B.cz < NEAR) return;
    if (A.cz < NEAR || B.cz < NEAR) { const t = (NEAR - A.cz) / (B.cz - A.cz), Cp = { cx: A.cx + (B.cx - A.cx) * t, cz: NEAR, y: A.y + (B.y - A.y) * t }; if (A.cz < NEAR) A = Cp; else B = Cp; }
    const zm = (A.cz + B.cz) / 2;
    g.strokeStyle = col; g.lineWidth = Math.max(0.6, w * F / zm); g.lineCap = 'round';
    g.beginPath(); g.moveTo(sxOf(A.cx, A.cz), syOf(A.y, A.cz)); g.lineTo(sxOf(B.cx, B.cz), syOf(B.y, B.cz)); g.stroke();
  }
  const relAz = az => { let r = az - P.ang; r = ((r + Math.PI) % TAU + TAU) % TAU - Math.PI; return r; };
  const azOf = (x, z) => Math.atan2(x - P.x, z - P.z);

  /* ---------------- 世界狀態 ---------------- */
  let ST = null; // 目前場景設定
  function sceneFor(mode) {
    const Hub = Camp.Hub, STORY = Hub.STORY;
    if (mode === 'story') {
      const idx = S.story.idx, step = STORY[Math.min(idx, STORY.length - 1)];
      return {
        mode, idx, step, time: step.time, wx: step.wx || 'clear',
        site: idx >= 1, tent: idx >= 2, tarp: idx >= 3, woodpile: idx >= 4, tinder: idx >= 5,
        fire: idx >= 6 && idx <= 9 ? (idx === 9 ? 0.3 : 1) : 0, ash: idx >= 10, grill: idx === 6, party: idx === 8,
      };
    }
    const tm = [0.06, 0.3, 0.62, 0.9][S.flags.wTime == null ? 2 : S.flags.wTime];
    return { mode, time: tm, wx: S.flags.wWx || 'clear', site: true, tent: true, tarp: true, woodpile: true, tinder: true, fire: tm > 0.55 && tm < 1 ? 1 : 0, ash: false, grill: false };
  }
  const phaseOf = tm => tm < 0.15 || tm >= 1 ? 'morning' : tm < 0.55 ? 'day' : tm < 0.82 ? 'dusk' : 'night';
  function clockOf(tm) {
    const h = tm >= 1 ? 6.5 + (tm - 1) * 30 : 8.6 + tm * 18.5;
    const hh = Math.floor(h) % 24, mm = Math.floor((h % 1) * 6) * 10;
    return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
  }
  const WX = { clear: ['☀️', '晴'], fog: ['🌫️', '晨霧'], rain: ['🌧️', '陣雨'], drip: ['💧', '雨後'], wind: ['🍃', '起風'] };

  /* ---------------- NPC ---------------- */
  const NPC_POS = {
    morning: [['kai', -2.4, 5.2, 'stand', 'sleepy'], ['kui', 2.6, 3.0, 'stand', 'happy'], ['wang', 6.0, 1.9, 'sit', 'sleepy']],
    day: [['kai', -8.7, -4.3, 'stand', 'happy'], ['kui', 2.5, 2.4, 'stand', 'normal'], ['wang', 7.9, -3.7, 'stand', 'normal']],
    dusk: [['kai', -1.7, -1.2, 'stand', 'happy'], ['kui', 1.9, -0.9, 'stand', 'normal'], ['wang', 0.5, 2.1, 'sit', 'normal']],
    night: [['kai', -2.0, 0.35, 'sit', 'happy'], ['kui', 2.0, 0.6, 'sit', 'normal'], ['wang', 0.5, 2.1, 'sit', 'normal']],
  };
  const NAME = { kai: '阿凱', kui: '小葵', wang: '老王' };
  const TALK = {
    kai: {
      morning: ['早安……我昨晚夢到烤肉。', '帳篷裡有凝結水，記得早上把外帳打開通風！', '我去溪邊洗把臉，冰到醒過來！'],
      day: ['撿柴要撿地上的枯枝，活的樹枝濕濕的燒不起來。', '你聽，敲起來聲音很脆的柴才是乾的！', '營釘要斜斜地往外敲，拉力才夠。'],
      dusk: ['肉我早就醃好了，就等火了！', '烤肉要等火焰變小、炭變白才下去。', '我負責烤，你負責吃，分工合作。'],
      night: ['再來一局！這次我一定贏！', '老王又要講他年輕時候的故事了……', '你看，火星往上飄的樣子好漂亮。'],
    },
    kui: {
      morning: ['水我煮好了，咖啡要不要一起？', '手沖的水溫大概 90 度最剛好。', '昨晚有一隻貓頭鷹一直叫，你有聽到嗎？'],
      day: ['天幕的營繩記得用調節片，晚上起風才不會啪啪響。', '我在整理餐具，垃圾要分類喔。', '這裡的空氣好好，城市都聞不到這種味道。'],
      dusk: ['太陽下山後會變冷，先把外套拿出來。', '棉花糖我帶了兩包，夠大家吃！', '營燈先掛起來，等一下天就暗了。'],
      night: ['我不太會喝，你們別一直灌我啦。', '今晚星星好多，等等要去草坡看嗎？', '喝酒記得配水，山上很容易失溫。'],
    },
    wang: {
      morning: ['……再讓我睡五分鐘。', '年紀大了，睡帳篷腰有點痠。', '早上的霧很快就會散，等太陽出來就好。'],
      day: ['我年輕的時候啊，用打火石就能生火。', '車上還有一箱炭，要用再跟我說。', '離開營地前要把垃圾都帶走，這叫無痕山林。'],
      dusk: ['火堆不要堆太密，要留空氣進去。', '這把椅子我用了十年，比你們都可靠。', '看那邊的雲，明天應該是好天氣。'],
      night: ['那顆最亮的是天狼星……還是飛機？', '我跟你說，我年輕的時候一個人喝一手啤酒……', '營火要完全熄滅才能去睡，記得澆水。'],
    },
  };

  /* ---------------- 世界主畫面 ---------------- */
  const World = {
    STATIONS, ACT, STATION_OF, P,
    reset() { P.x = 7.4; P.z = -4.2; P.ang = -0.85; },
    show(mode = 'story') {
      const Hub = Camp.Hub;
      if (mode === 'story') {
        if (!S.story) S.story = { idx: 0, results: {} };
        if (S.story.idx >= Hub.STORY.length) return Hub.ending();
      }
      if (!SP.pine) buildSprites();
      ST = sceneFor(mode);
      const tm = ST.time, ph = phaseOf(tm);
      const def = { id: '_world', layout: 'fill', night: tm >= 0.84 && tm < 1, ambient: ph === 'morning' || ph === 'day' ? 'day' : ph === 'dusk' ? 'dusk' : ST.fire ? 'fire' : 'night', start: api => run(api, mode) };
      if (mode === 'story' && (ST.step.id === 'coffee' || ST.step.id === 'leave')) Camp.setDrunk(0);
      Camp.mount(def, {});
    },
  };

  function run(api, mode) {
    const Hub = Camp.Hub, STORY = Hub.STORY;
    const tm = ST.time, phase = phaseOf(tm);
    Amb.weather(ST.wx);
    const night = tm < 0.7 ? 0 : tm < 0.86 ? (tm - 0.7) / 0.16 : tm < 1.0 ? 1 : Math.max(0, 1 - (tm - 1.0) / 0.06);
    const dusk = tm > 0.45 && tm < 0.86 ? Math.sin((tm - 0.45) / 0.41 * Math.PI) : 0;
    const wx = ST.wx, fogK = wx === 'fog' ? 1 : wx === 'drip' ? 0.45 : wx === 'rain' ? 0.35 : 0;
    const cloudy = wx === 'rain' ? 0.75 : wx === 'drip' ? 0.45 : wx === 'fog' ? 0.35 : wx === 'wind' ? 0.15 : 0;
    const target = mode === 'story' ? SBY[STATION_OF[ST.step.id]] : null;
    const st = { auto: null, keys: {}, joy: { x: 0, y: 0, on: false }, near: null, nearNpc: null, bubble: null, ring: null, lamp: night > 0.5, hits: [], marks: [], t: 0, stepT: 0, drag: null, parts: [], flies: [], fogLayers: [], leaves: [], drops: [], splash: [] };
    const npcs = NPC_POS[phase].map(([who, x, z, pose, expr]) => ({ who, x, z, pose, expr, base: expr, exprT: 0, wave: 0 }));
    if (mode === 'story' && ST.party) npcs.forEach((n, i) => { if (S.npcs[i] && S.npcs[i].drunk >= 55) n.base = n.expr = 'drunk'; });
    for (let i = 0; i < 46; i++) st.flies.push({ x: -10 + Math.random() * 20, z: -4 + Math.random() * 20, y: 0.3 + Math.random() * 1.6, ph: Math.random() * 6, sp: 0.3 + Math.random() * 0.5, bl: 1 + Math.random() * 2 });
    const colliders = [
      ...STATIONS.map(s => ({ x: s.x, z: s.z, r: s.id === 'car' ? 1.9 : s.id === 'meadow' ? 0 : s.id === 'tent' ? (ST.tent ? 1.25 : 0) : s.r * 0.85 })),
      ...trees.map(t => ({ x: t.x, z: t.z, r: 0.45 })), ...rocks.map(r => ({ x: r.x, z: r.z, r: 0.35 * r.s })),
      ...npcs.map(n => ({ x: n.x, z: n.z, r: 0.45, npc: n })),
    ].filter(c => c.r > 0);
    const lampPos = { x: -2.9, y: 1.45, z: 2.5 };

    /* ----- 介面 ----- */
    const ui = api.ui;
    const tl = api.el('div', 'w-tl', `<button class="wbtn" data-w="home" title="回主畫面">🏠</button>
      <button class="wchip" data-w="time">${tm < 0.7 || tm >= 1 ? '☀️' : '🌙'} ${clockOf(tm)}</button>
      <button class="wchip" data-w="wx">${WX[wx][0]} ${WX[wx][1]}</button>`);
    const tr = api.el('div', 'w-tr', `<button class="wbtn" data-aud="music" data-w="music" title="音樂">🎵</button><button class="wbtn" data-aud="sfx" data-w="sfx" title="音效">🔊</button>
      ${Camp.canFull() ? '<button class="wbtn" data-w="full" title="全螢幕">⛶</button>' : ''}<button class="wbtn" data-w="lamp" title="頭燈" style="display:${night > 0.3 ? '' : 'none'}">🔦</button>`);
    Camp.syncAudioBtns();
    const mm = api.el('canvas', 'w-map'); mm.width = 180; mm.height = 180; const mg = mm.getContext('2d');
    const obj = api.el('div', 'w-obj', mode === 'story'
      ? `<span class="arrow">➤</span><span class="tx">第 ${ST.idx + 1}/${STORY.length} 站・${actIcon(ST.step.id)} ${ACT[ST.step.id]}</span><span class="dist"></span>`
      : `<span class="tx">🚶 自由逛營地・點時間／天氣可以切換</span>`);
    const panel = api.el('div', 'w-panel hide');
    const joy = Camp.coarse() ? api.el('div', 'w-joy', '<div class="knob"></div>') : null;
    const hint = !Camp.coarse() ? api.el('div', 'w-hint', 'WASD／方向鍵 走動・拖曳畫面 轉頭・點地面或物品 走過去・空白鍵 互動') : null;
    let narr = null;
    if (mode === 'story') {
      const text = S.passedOut && ST.step.id === 'coffee' ? '隔天早上……頭痛欲裂。<br>昨晚的星星一顆都沒看到。<br>先到天幕下的餐桌，來杯咖啡醒醒腦吧。' : ST.step.text;
      narr = api.el('div', 'w-narr', `<div class="nt">第 ${ST.idx + 1} / ${STORY.length} 站　${clockOf(tm)}</div><div class="nx">${text}</div><button class="close">好！出發 ▶</button>`);
      narr.querySelector('.close').onclick = () => { Sfx.tick(); narr.classList.add('hide'); };
      api.after(9, () => narr.classList.add('hide'));
    }

    tl.addEventListener('click', e => {
      const b = e.target.closest('[data-w]'); if (!b) return; Sfx.init(); Sfx.tick();
      const w = b.dataset.w;
      if (w === 'home') Hub.show();
      else if (w === 'time' || w === 'wx') {
        if (mode !== 'free') { Camp.toast(w === 'time' ? `現在是 ${clockOf(tm)}，完成下一站時間就會往前走` : `天氣：${WX[wx][1]}`); return; }
        if (w === 'time') S.flags.wTime = ((S.flags.wTime == null ? 2 : S.flags.wTime) + 1) % 4;
        else { const L = ['clear', 'fog', 'rain', 'wind']; S.flags.wWx = L[(L.indexOf(S.flags.wWx || 'clear') + 1) % L.length]; }
        Camp.save(); World.show('free');
      }
    });
    tr.addEventListener('click', e => {
      const b = e.target.closest('[data-w]'); if (!b) return; Sfx.init();
      const w = b.dataset.w;
      if (w === 'music') { Camp.Music.toggle(); Camp.syncAudioBtns(); Camp.toast(Camp.Music.on ? '🎵 音樂開' : '🎵 音樂關', 900); }
      else if (w === 'sfx') { Sfx.muted = !Sfx.muted; Camp.syncAudioBtns(); }
      else if (w === 'full') Camp.fullscreen();
      else if (w === 'lamp') { st.lamp = !st.lamp; Sfx.tone(st.lamp ? 1400 : 900, 0.04, 'square', 0.04); b.classList.toggle('off', !st.lamp); }
    });
    mm.addEventListener('click', () => { Sfx.init(); Sfx.tick(); openDest(); });

    function actIcon(id) { return ACT_ICON[id] || (Camp.games[id] && Camp.games[id].icon) || '•'; }
    function stepIndex(id) { return STORY.findIndex(s => s.id === id); }
    function actState(id) {
      if (mode !== 'story') return 'free';
      const i = stepIndex(id); if (i < 0) return 'free';
      return i === ST.idx ? 'next' : i < ST.idx ? 'done' : 'later';
    }
    function runAct(id) {
      Sfx.init(); Sfx.tick();
      const back = () => World.show(mode);
      if (id === 'home') return Hub.show();
      if (id === 'notes') return Hub.notes(back);
      if (id === 'gear') return Camp.Catalog.show(0, back);
      const s = actState(id);
      if (s === 'later') { Camp.toast('⏳ 時間還沒到，先完成下一站吧'); return; }
      if (s === 'next') return Hub.next();
      if (id === 'party') { if (mode === 'story') { Camp.toast('酒局已經散了，大家都去睡了 😴'); return; } Camp.resetNight(); return Hub.party(false, back); }
      Camp.play(id, { onNext: back, onQuit: back, nextLabel: '回營地 ▶' });
    }
    function renderPanel(sn) {
      if (!sn) { panel.classList.add('hide'); return; }
      const acts = sn.acts.map(id => {
        const s = actState(id), g = Camp.games[id], best = g && S.best[id] != null ? `<span class="st">${U.stars(S.best[id])}</span>` : '';
        const tag = s === 'next' ? '<span class="tag">下一站</span>' : s === 'done' ? '<span class="tag ok">✓ 再玩一次</span>' : s === 'later' ? '<span class="tag no">晚點</span>' : '';
        return `<button class="wact ${s}" data-act="${id}">${actIcon(id)} ${ACT[id]}${tag}${s !== 'next' ? best : ''}</button>`;
      }).join('');
      panel.innerHTML = `<div class="ph"><b>${sn.icon} ${sn.name}</b><span>${sn.desc}</span></div><div class="pa">${acts}</div>`;
      panel.classList.remove('hide');
    }
    panel.addEventListener('click', e => {
      const b = e.target.closest('[data-act]'); if (b) runAct(b.dataset.act);
      const t = e.target.closest('[data-talk]'); if (t) talk(npcs[+t.dataset.talk]);
    });
    function renderNpcPanel(n) {
      const i = npcs.indexOf(n);
      panel.innerHTML = `<div class="ph"><b><img class="ava" src="${Gr.portrait(n.who, n.base === 'drunk' ? 'drunk' : 'happy')}"> ${NAME[n.who]}</b><span>${{ kai: '愛烤肉的大學同學', kui: '細心的露營規劃師', wang: '露營二十年的老鳥' }[n.who]}</span></div><div class="pa"><button class="wact next" data-talk="${i}">💬 聊聊天</button></div>`;
      panel.classList.remove('hide');
    }
    function talk(n) {
      Sfx.init();
      const lines = TALK[n.who][phase];
      let txt = U.pick(lines);
      if (mode === 'story' && Math.random() < 0.45) { const sn = SBY[STATION_OF[ST.step.id]]; txt = `下一站要${ACT[ST.step.id]}吧？去${sn.name}那邊！`; }
      st.bubble = { n, txt, until: st.t + 4 };
      n.expr = n.base === 'drunk' ? 'drunk' : U.pick(['happy', 'laugh', 'smug']); n.exprT = st.t + 2.2; n.wave = st.t + 1.6;
      [0, 1, 2].forEach(k => Sfx.tone({ kai: 300, kui: 420, wang: 220 }[n.who] * U.rand(0.95, 1.2), 0.07, 'triangle', 0.05, null, k * 0.09));
    }
    function openDest() {
      if (ui.querySelector('.w-dest')) return;
      const d = api.el('div', 'w-dest', `<h3>🧭 要去哪裡？</h3>${STATIONS.map(s => {
        const nx = mode === 'story' && target === s ? ' <span class="tag">下一站</span>' : '';
        return `<button data-go="${s.id}">${s.icon} ${s.name}${nx}<small>${Math.round(Math.hypot(s.x - P.x, s.z - P.z))} m</small></button>`;
      }).join('')}${npcs.map((n, i) => `<button data-npc="${i}"><img class="ava" src="${Gr.portrait(n.who, 'normal')}"> ${NAME[n.who]}<small>${Math.round(Math.hypot(n.x - P.x, n.z - P.z))} m</small></button>`).join('')}<button class="x">✕ 關閉</button>`);
      d.addEventListener('click', e => {
        const b = e.target.closest('button'); if (!b) return; Sfx.tick(); d.remove();
        if (b.dataset.go) walkTo(SBY[b.dataset.go]);
        else if (b.dataset.npc) walkTo(npcs[+b.dataset.npc], true);
      });
    }
    function walkTo(o, isNpc) {
      st.ring = null;
      if (!isNpc && o.ap && Math.hypot(o.x - P.x, o.z - P.z) > o.reach - 0.3) st.auto = { x: o.ap[0], z: o.ap[1], stop: 0.3, face: o };
      else st.auto = { x: o.x, z: o.z, stop: isNpc ? 2.0 : (o.r || 1) + 0.9, look: true, npc: isNpc ? o : null };
      st.auto.path = plan(P.x, P.z, st.auto.x, st.auto.z);
    }

    /* ----- 輸入：鍵盤、搖桿、拖曳、點擊 ----- */
    const KM = { KeyW: 'f', ArrowUp: 'f', KeyS: 'b', ArrowDown: 'b', KeyA: 'l', ArrowLeft: 'l', KeyD: 'r', ArrowRight: 'r', KeyQ: 'sl', KeyE: 'sr' };
    api.on(window, 'keydown', e => {
      if (KM[e.code]) { st.keys[KM[e.code]] = 1; st.auto = null; e.preventDefault(); }
      if ((e.code === 'Space' || e.code === 'Enter') && e.target === document.body) {
        e.preventDefault();
        if (narr && !narr.classList.contains('hide')) { narr.classList.add('hide'); return; }
        const b = panel.querySelector('.wact.next') || panel.querySelector('.wact:not(.later)'); if (b && !panel.classList.contains('hide')) b.click();
      }
    });
    api.on(window, 'keyup', e => { if (KM[e.code]) st.keys[KM[e.code]] = 0; });
    api.on(window, 'blur', () => { st.keys = {}; });
    if (joy) {
      const knob = joy.querySelector('.knob');
      const jmove = e => {
        const r = joy.getBoundingClientRect(), R = r.width / 2;
        let x = (e.clientX - r.left - R) / R, y = (e.clientY - r.top - R) / R; const m = Math.hypot(x, y); if (m > 1) { x /= m; y /= m; }
        st.joy.x = x; st.joy.y = y; knob.style.transform = `translate(${x * 60}%,${y * 60}%)`;
      };
      joy.addEventListener('pointerdown', e => { Sfx.init(); st.joy.on = true; st.auto = null; try { joy.setPointerCapture(e.pointerId); } catch (_) { } jmove(e); e.preventDefault(); });
      joy.addEventListener('pointermove', e => { if (st.joy.on) jmove(e); });
      const jup = () => { st.joy.on = false; st.joy.x = st.joy.y = 0; knob.style.transform = ''; };
      joy.addEventListener('pointerup', jup); joy.addEventListener('pointercancel', jup);
    }

    function onTap(x, y) {
      // 物件（近的優先）
      let best = null;
      for (const h of st.hits) if (x >= h.x0 && x <= h.x1 && y >= h.y0 && y <= h.y1 && (!best || h.cz < best.cz)) best = h;
      if (best) {
        if (best.npc) { if (Math.hypot(best.npc.x - P.x, best.npc.z - P.z) < 2.4) talk(best.npc); else walkTo(best.npc, true); }
        else if (best.sn) { if (st.near === best.sn) { panel.classList.remove('hide'); Sfx.tick(); } else walkTo(best.sn); }
        return;
      }
      if (y > HY + 4) {
        const cz = F * camH / (y - HY), cx = (x - VW / 2) * cz / F;
        if (cz > 30) return;
        let wxp = P.x + sinA * cz + cosA * cx, wzp = P.z + cosA * cz - sinA * cx;
        const d = Math.hypot(wxp - CENTER.x, wzp - CENTER.z); if (d > BOUND) { wxp = CENTER.x + (wxp - CENTER.x) / d * BOUND; wzp = CENTER.z + (wzp - CENTER.z) / d * BOUND; }
        st.auto = { x: wxp, z: wzp, stop: 0.25, path: plan(P.x, P.z, wxp, wzp) }; st.ring = { x: wxp, z: wzp, t: st.t };
        Sfx.tone(700, 0.04, 'sine', 0.04);
      }
    }

    /* ----- 更新 ----- */
    function move(dt) {
      const k = st.keys, j = st.joy;
      let fwd = (k.f ? 1 : 0) - (k.b ? 1 : 0) - j.y * (Math.abs(j.y) > 0.15 ? 1 : 0);
      let turn = (k.r ? 1 : 0) - (k.l ? 1 : 0) + j.x * (Math.abs(j.x) > 0.15 ? 1 : 0) * 0.9;
      let side = (k.sr ? 1 : 0) - (k.sl ? 1 : 0);
      if (st.auto) {
        const a = st.auto, dist = Math.hypot(a.x - P.x, a.z - P.z);
        // 沿著規劃好的路徑點走（會繞過火圈、桌子、人）
        while (a.path && a.path.length && Math.hypot(a.path[0][0] - P.x, a.path[0][1] - P.z) < 0.45) a.path.shift();
        const wp = a.path && a.path.length ? a.path[0] : null;
        const tx = wp ? wp[0] : a.x, tz = wp ? wp[1] : a.z;
        const dx = tx - P.x, dz = tz - P.z;
        const want = Math.atan2(dx, dz), rel = relAz(want);
        if (dist <= a.stop) {
          const relF = a.face ? relAz(azOf(a.face.x, a.face.z)) : rel;
          if ((a.look || a.face) && Math.abs(relF) > 0.06) turn = U.clamp(relF * 3, -1.2, 1.2); else { st.auto = null; if (a.npc) talk(a.npc); }
        } else { turn = U.clamp(rel * 3, -1.3, 1.3); fwd = Math.abs(rel) < 0.7 ? Math.min(1, (wp ? 1 : (dist - a.stop) * 1.5 + 0.35)) : 0.15; }
      }
      fwd = U.clamp(fwd, -0.7, 1); P.ang += turn * 2.1 * dt;
      const sp = 2.6 * dt, nx = P.x + (Math.sin(P.ang) * fwd + Math.cos(P.ang) * side * 0.8) * sp, nz = P.z + (Math.cos(P.ang) * fwd - Math.sin(P.ang) * side * 0.8) * sp;
      const ox = P.x, oz = P.z; P.x = nx; P.z = nz;
      for (const c of colliders) {
        const dx = P.x - c.x, dz = P.z - c.z, d = Math.hypot(dx, dz), m = c.r + 0.3;
        if (d < m && d > 1e-4) { P.x = c.x + dx / d * m; P.z = c.z + dz / d * m; }
      }
      const dc = Math.hypot(P.x - CENTER.x, P.z - CENTER.z);
      if (dc > BOUND) { P.x = CENTER.x + (P.x - CENTER.x) / dc * BOUND; P.z = CENTER.z + (P.z - CENTER.z) / dc * BOUND; if (st.auto && !st.auto.npc && st.auto.stop < 1) st.auto = null; }
      const moved = Math.hypot(P.x - ox, P.z - oz) / dt;
      if (st.auto && moved < 0.4 && Math.hypot(st.auto.x - P.x, st.auto.z - P.z) > st.auto.stop + 0.1) { st.stuck = (st.stuck || 0) + dt; if (st.stuck > 2.5) { const f = st.auto.face; st.auto = f ? { x: P.x, z: P.z, stop: 1, face: f } : null; st.stuck = 0; } } else st.stuck = 0;
      P.moving = U.lerp(P.moving, moved > 0.3 ? 1 : 0, Math.min(1, dt * 8));
      if (moved > 0.3) {
        P.walkT += dt * 7.5; st.stepT -= dt;
        if (st.stepT <= 0) { st.stepT = 0.4; Sfx.noise(0.07, wx === 'rain' || wx === 'drip' ? 0.07 : 0.045, wx === 'rain' || wx === 'drip' ? 1600 : 700, 'lowpass'); }
      }
    }
    /* ----- 尋路：0.5m 格子上的 A*，再把路徑拉直 ----- */
    const GS = 0.5, GX0 = CENTER.x - BOUND - 0.5, GZ0 = CENTER.z - BOUND - 0.5, GN = Math.ceil((BOUND * 2 + 1) / GS);
    const grid = new Uint8Array(GN * GN);
    for (let iz = 0; iz < GN; iz++) for (let ix = 0; ix < GN; ix++) {
      const x = GX0 + (ix + 0.5) * GS, z = GZ0 + (iz + 0.5) * GS;
      let b = Math.hypot(x - CENTER.x, z - CENTER.z) > BOUND - 0.1;
      if (!b) for (const c of colliders) if (Math.abs(x - c.x) < c.r + 0.7 && Math.abs(z - c.z) < c.r + 0.7 && Math.hypot(x - c.x, z - c.z) < c.r + 0.42) { b = true; break; }
      grid[iz * GN + ix] = b ? 1 : 0;
    }
    const cellOf = (x, z) => [U.clamp(Math.floor((x - GX0) / GS), 0, GN - 1), U.clamp(Math.floor((z - GZ0) / GS), 0, GN - 1)];
    const freeAt = (x, z) => { const [ix, iz] = cellOf(x, z); return !grid[iz * GN + ix]; };
    function nearestFree(ix, iz) {
      if (!grid[iz * GN + ix]) return [ix, iz];
      for (let r = 1; r < 12; r++) for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) {
        if (Math.max(Math.abs(dx), Math.abs(dz)) !== r) continue;
        const x = ix + dx, z = iz + dz; if (x >= 0 && z >= 0 && x < GN && z < GN && !grid[z * GN + x]) return [x, z];
      }
      return [ix, iz];
    }
    const los = (x0, z0, x1, z1) => { const n = Math.ceil(Math.hypot(x1 - x0, z1 - z0) / 0.2); for (let i = 1; i < n; i++) if (!freeAt(x0 + (x1 - x0) * i / n, z0 + (z1 - z0) * i / n)) return false; return true; };
    function plan(x0, z0, x1, z1) {
      if (los(x0, z0, x1, z1)) return [];
      const [sx, sz] = nearestFree(...cellOf(x0, z0)), [gx, gz] = nearestFree(...cellOf(x1, z1));
      const N = GN * GN, gs = new Float32Array(N).fill(1e9), from = new Int32Array(N).fill(-1), closed = new Uint8Array(N);
      const open = [[0, sz * GN + sx]]; gs[sz * GN + sx] = 0; const goal = gz * GN + gx;
      const H = i => { const dx = Math.abs(i % GN - gx), dz = Math.abs((i / GN | 0) - gz); return Math.max(dx, dz) + 0.414 * Math.min(dx, dz); };
      let found = false, it = 0;
      while (open.length && it++ < 6000) {
        let bi = 0; for (let k = 1; k < open.length; k++) if (open[k][0] < open[bi][0]) bi = k;
        const cur = open[bi][1]; open[bi] = open[open.length - 1]; open.pop();
        if (closed[cur]) continue; closed[cur] = 1;
        if (cur === goal) { found = true; break; }
        const cx = cur % GN, cz = cur / GN | 0;
        for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
          if (!dx && !dz) continue; const nx = cx + dx, nz = cz + dz; if (nx < 0 || nz < 0 || nx >= GN || nz >= GN) continue;
          const ni = nz * GN + nx; if (grid[ni] || closed[ni]) continue;
          if (dx && dz && (grid[cz * GN + nx] || grid[nz * GN + cx])) continue;
          const ng = gs[cur] + (dx && dz ? 1.414 : 1);
          if (ng < gs[ni]) { gs[ni] = ng; from[ni] = cur; open.push([ng + H(ni), ni]); }
        }
      }
      if (!found) return [];
      const pts = []; for (let c = goal; c !== -1; c = from[c]) pts.push([GX0 + (c % GN + 0.5) * GS, GZ0 + ((c / GN | 0) + 0.5) * GS]);
      pts.reverse();
      // 拉直：能直接看到的路徑點就跳過
      const out = []; let ax = x0, az = z0, k = 0;
      while (k < pts.length) {
        let far = k; for (let m = pts.length - 1; m > k; m--) if (los(ax, az, pts[m][0], pts[m][1])) { far = m; break; }
        if (far === pts.length - 1 && los(ax, az, x1, z1)) break;
        out.push(pts[far]); ax = pts[far][0]; az = pts[far][1]; k = far + 1;
      }
      return out;
    }
    function proximity() {
      let sn = null, sd = 1e9;
      for (const s of STATIONS) { const d = Math.hypot(s.x - P.x, s.z - P.z); if (d < s.reach && d - s.r < sd) { sn = s; sd = d - s.r; } }
      let nn = null, nd = 1e9;
      for (const n of npcs) { const d = Math.hypot(n.x - P.x, n.z - P.z); if (d < 2.0 && d < nd) { nn = n; nd = d; } }
      const pick = nn && nd + 0.3 < sd ? { npc: nn } : sn ? { sn } : nn ? { npc: nn } : null;
      const key = pick ? (pick.npc ? 'n' + pick.npc.who : pick.sn.id) : null;
      if (key !== st.nearKey) {
        st.nearKey = key; st.near = pick && pick.sn || null; st.nearNpc = pick && pick.npc || null;
        if (pick && pick.sn) { renderPanel(pick.sn); Sfx.tone(880, 0.06, 'sine', 0.05); Camp.buzz(10); }
        else if (pick && pick.npc) renderNpcPanel(pick.npc);
        else renderPanel(null);
      }
    }

    /* ----- 繪圖：天空、遠景 ----- */
    const skyTop = U.rgb(U.mix(U.ramp([[0, [140, 196, 236]], [0.35, [98, 172, 232]], [0.58, [226, 132, 92]], [0.74, [58, 54, 104]], [0.86, [10, 16, 40]], [1.0, [10, 16, 40]], [1.05, [150, 180, 220]], [1.1, [140, 196, 236]]], tm), [128, 136, 148], cloudy * 0.65));
    const skyBot = U.mix(U.ramp([[0, [246, 232, 206]], [0.35, [208, 232, 246]], [0.58, [252, 196, 120]], [0.74, [198, 108, 92]], [0.86, [34, 46, 84]], [1.0, [34, 46, 84]], [1.05, [246, 214, 178]], [1.1, [246, 232, 206]]], tm), [196, 200, 204], cloudy * 0.6);
    const shadeC = (c, k = 1) => U.mix(U.mix(c, [20, 24, 44], night * 0.62 * k), [255, 150, 90], dusk * 0.12);
    const shade = (c, k = 1) => U.rgb(shadeC(c, k));
    const haze = (c, k) => U.rgb(U.mix(U.mix(U.mix(c, [20, 24, 44], night * 0.6), [255, 150, 90], dusk * 0.12), skyBot, k));
    const grassC = U.mix([112, 160, 82], [90, 120, 80], cloudy * 0.4);
    function drawSky(g, t) {
      const gr = g.createLinearGradient(0, 0, 0, HY + 2); gr.addColorStop(0, skyTop); gr.addColorStop(1, U.rgb(skyBot));
      g.fillStyle = gr; g.fillRect(0, 0, VW, HY + 2);
      const dir = (az, el) => { const r = relAz(az); if (Math.cos(r) < 0.15) return null; return { x: VW / 2 + Math.tan(r) * F, y: HY - Math.tan(el) / Math.cos(r) * F }; };
      if (night > 0.02) {
        for (const s of skyStars) {
          const p = dir(s.az, s.el); if (!p || p.x < -4 || p.x > VW + 4 || p.y < -4) continue;
          const a = night * (1 - cloudy) * (0.5 + 0.5 * Math.sin(t * s.tw + s.ph)) * Math.min(1, s.el * 3);
          if (a < 0.03) continue; g.globalAlpha = a; g.fillStyle = '#fff'; g.beginPath(); g.arc(p.x, p.y, s.s, 0, TAU); g.fill();
        }
        g.globalAlpha = 1;
        const mp = dir(2.5, 0.62);
        if (mp) { g.fillStyle = `rgba(244,240,216,${night})`; g.beginPath(); g.arc(mp.x, mp.y, 22, 0, TAU); g.fill(); g.fillStyle = skyTop; g.globalAlpha = night; g.beginPath(); g.arc(mp.x + 10, mp.y - 6, 20, 0, TAU); g.fill(); g.globalAlpha = 1; }
      }
      if (night < 0.7 && cloudy < 0.7) {
        const ta = tm >= 1 ? (tm - 1) / 0.7 : tm / 0.7, az = Math.PI / 2 + U.clamp(ta, 0, 1) * Math.PI, el = 0.04 + Math.sin(U.clamp(ta, 0, 1) * Math.PI) * 0.75;
        const sp = dir(az, el);
        if (sp) {
          const a = (1 - night) * (1 - cloudy);
          const gl = g.createRadialGradient(sp.x, sp.y, 4, sp.x, sp.y, 120); gl.addColorStop(0, `rgba(255,240,190,${0.55 * a})`); gl.addColorStop(1, 'rgba(255,230,170,0)');
          g.fillStyle = gl; g.fillRect(sp.x - 120, sp.y - 120, 240, 240);
          g.fillStyle = tm > 0.5 && tm < 1 ? `rgba(255,170,100,${a})` : `rgba(255,246,200,${a})`; g.beginPath(); g.arc(sp.x, sp.y, 26, 0, TAU); g.fill();
        }
      }
      for (const c of clouds) {
        const p = dir(c.az + t * c.sp, c.el); if (!p) continue;
        const w = c.w * F, col = U.mix(U.mix([255, 255, 255], [70, 74, 90], night * 0.85 + cloudy * 0.4), [255, 170, 130], dusk * 0.4);
        g.fillStyle = U.rgb(col, 0.55 + cloudy * 0.35);
        g.beginPath(); g.ellipse(p.x, p.y, w, w * 0.22, 0, 0, TAU); g.ellipse(p.x - w * 0.35, p.y + w * 0.04, w * 0.5, w * 0.2, 0, 0, TAU); g.ellipse(p.x + w * 0.3, p.y - w * 0.06, w * 0.45, w * 0.26, 0, 0, TAU); g.fill();
      }
      const layer = (fn, col) => {
        g.fillStyle = col; g.beginPath(); g.moveTo(-2, HY + 3);
        for (let x = -2; x <= VW + 6; x += 6) { const az = P.ang + Math.atan((x - VW / 2) / F); g.lineTo(x, HY - Math.tan(fn(az)) * F); }
        g.lineTo(VW + 6, HY + 3); g.closePath(); g.fill();
      };
      layer(az => (4.2 + 3.4 * ridge(az, ridgeO)) * Math.PI / 180, haze([128, 154, 182], 0.45 + fogK * 0.4));
      layer(az => (2.0 + 1.3 * ridge(az, hillO)) * Math.PI / 180, haze([84, 124, 98], 0.25 + fogK * 0.45));
      layer(az => { const tip = Math.abs(((az * 95 / TAU) % 1 + 1) % 1 - 0.5) * 2; return (1.1 + 0.3 * ridge(az, hillO) + 0.75 * (1 - tip) * (0.6 + 0.4 * Math.sin(az * 37))) * Math.PI / 180; }, haze([44, 84, 56], 0.1 + fogK * 0.45));
      if (fogK > 0) { const fg = g.createLinearGradient(0, HY - F * 0.12, 0, HY + 4); fg.addColorStop(0, 'rgba(230,232,232,0)'); fg.addColorStop(1, `rgba(226,230,230,${0.75 * fogK})`); g.fillStyle = fg; g.fillRect(0, HY - F * 0.12, VW, F * 0.12 + 4); }
    }
    function drawGround(g, t) {
      const gr = g.createLinearGradient(0, HY, 0, VH);
      gr.addColorStop(0, haze(grassC, 0.35 + fogK * 0.4)); gr.addColorStop(0.12, shade(U.mix(grassC, [140, 170, 100], 0.2))); gr.addColorStop(1, shade(U.mix(grassC, [70, 110, 52], 0.5)));
      g.fillStyle = gr; g.fillRect(0, HY, VW, VH - HY);
      for (const p of patches) ground(g, circ(p.x, p.z, p.r, 12, p.rot, 0.7), p.c);
      ground(g, circ(0, 0, 3.0, 20), U.rgb(shadeC([150, 122, 84]), 0.55));
      for (const path of PATHS) {
        for (let i = 0; i < path.length - 1; i++) {
          const [ax, az] = path[i], [bx, bz] = path[i + 1], L = Math.hypot(bx - ax, bz - az), nx = -(bz - az) / L * 0.42, nz = (bx - ax) / L * 0.42;
          ground(g, [[ax + nx, az + nz], [bx + nx, bz + nz], [bx - nx, bz - nz], [ax - nx, az - nz]], 'rgba(150,118,78,.5)');
        }
        const [ex, ez] = path[path.length - 1]; ground(g, circ(ex, ez, 0.42, 8), 'rgba(150,118,78,.5)');
      }
      // 營位
      const tx = SBY.tent.x, tz = SBY.tent.z;
      ground(g, [[tx - 1.7, tz - 1.5], [tx + 1.7, tz - 1.5], [tx + 1.7, tz + 1.5], [tx - 1.7, tz + 1.5]], ST.site ? 'rgba(138,108,70,.6)' : 'rgba(120,104,70,.45)', 'rgba(90,70,40,.5)', 1);
      if (ST.site && !ST.tent) ground(g, [[tx - 1.2, tz - 1.0], [tx + 1.2, tz - 1.0], [tx + 1.2, tz + 1.0], [tx - 1.2, tz + 1.0]], 'rgba(60,110,170,.85)', 'rgba(255,255,255,.4)', 1);
      // 觀星墊
      const m = SBY.meadow, ca = Math.cos(0.3), sa = Math.sin(0.3);
      const mat = (u0, u1, col) => ground(g, [[-1, u0], [1, u0], [1, u1], [-1, u1]].map(([u, v]) => [m.x + u * ca * 1.0 - v * sa, m.z + u * sa * 1.0 + v * ca]), col);
      for (let i = 0; i < 6; i++) mat(-0.8 + i * 0.27, -0.8 + (i + 1) * 0.27, i % 2 ? 'rgba(240,226,196,.95)' : 'rgba(196,64,52,.95)');
      // 火圈灰燼
      ground(g, circ(0, 0, 0.72, 16), ST.ash || ST.fire ? 'rgba(48,40,34,.95)' : 'rgba(70,58,46,.9)');
      if (st.ring && st.t - st.ring.t < 1.2) { const k = (st.t - st.ring.t) / 1.2; ground(g, circ(st.ring.x, st.ring.z, 0.18 + k * 0.3, 14), null, `rgba(255,255,255,${1 - k})`, 2); }
      // 帳篷與天幕的影子
      if (ST.tent) ground(g, circ(tx, tz + 0.2, 1.35, 16, 0, 0.9), 'rgba(0,0,0,.18)');
    }

    /* ----- 物件 ----- */
    function bb(g, x, z, k, fn, hit) {
      const c = toCam(x, z); if (c.cz < 0.25) return null;
      const sx = sxOf(c.cx, c.cz), sy = syOf(0, c.cz), s = F / c.cz * k;
      if (sx < -VW * 0.6 || sx > VW * 1.6) return null;
      g.save(); g.translate(sx, sy); g.scale(s, s); fn(g, s, c); g.restore();
      if (hit) { const [x0, y0, x1, y1] = hit.box; st.hits.push({ x0: sx + x0 * F / c.cz, y0: sy + y0 * F / c.cz, x1: sx + x1 * F / c.cz, y1: sy + y1 * F / c.cz, cz: c.cz, ...hit }); }
      return { sx, sy, cz: c.cz, s };
    }
    const drawSp = (g, sp, x, z, hm, desH) => {
      const c = toCam(x, z); if (c.cz < 0.3) return;
      const s = F / c.cz * hm / desH, sx = sxOf(c.cx, c.cz), sy = syOf(0, c.cz);
      const w = sp.w * s; if (sx + w < -10 || sx - w > VW + 10) return;
      g.drawImage(sp.c, sx - sp.ax * s, sy - sp.ay * s, w, sp.h * s);
    };
    function fireItem(g, t) {
      const fc = toCam(0, 0); if (fc.cz < 0.2) { /* 站在火上 */ }
      const stones = []; for (let i = 0; i < 11; i++) { const a = i / 11 * TAU + 0.3; stones.push({ x: Math.cos(a) * 0.8, z: Math.sin(a) * 0.8, s: 0.85 + (i * 37 % 7) / 20 }); }
      const stoneD = s => bb(g, s.x, s.z, 0.01 * s.s, g2 => {
        g2.fillStyle = '#8a8a85'; g2.beginPath(); g2.ellipse(0, -8, 18, 12, 0, 0, TAU); g2.fill();
        g2.fillStyle = 'rgba(255,255,255,.2)'; g2.beginPath(); g2.ellipse(-5, -13, 8, 4, 0, 0, TAU); g2.fill();
        if (ST.fire || ST.ash) { g2.fillStyle = 'rgba(30,25,20,.35)'; g2.beginPath(); g2.ellipse(0, -16, 12, 4, 0, 0, TAU); g2.fill(); }
      });
      const back = stones.filter(s => toCam(s.x, s.z).cz >= fc.cz), front = stones.filter(s => toCam(s.x, s.z).cz < fc.cz);
      back.forEach(stoneD);
      const lc = ST.fire || ST.ash ? '#3a2c22' : '#7a5030';
      if (ST.tinder && !ST.fire && !ST.ash) {
        for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; line3(g, [Math.cos(a) * 0.4, 0, Math.sin(a) * 0.4], [0, 0.55, 0], '#8a5a34', 0.05); }
        bb(g, 0, 0, 0.01, g2 => { g2.fillStyle = '#e8d4a0'; g2.beginPath(); g2.ellipse(0, -8, 12, 8, 0, 0, TAU); g2.fill(); });
      } else {
        line3(g, [-0.55, 0.07, -0.2], [0.5, 0.07, 0.25], lc, 0.13); line3(g, [-0.5, 0.07, 0.3], [0.55, 0.07, -0.25], lc, 0.13);
        if (ST.fire) { line3(g, [-0.3, 0.12, -0.35], [0.25, 0.3, 0.1], '#4a3024', 0.1); }
      }
      if (ST.fire) {
        const r = bb(g, 0, 0, 0.0115, (g2, s) => D.fire(g2, 0, -4, 1, t, ST.fire));
        // 炭火
        bb(g, 0, 0, 0.01, g2 => { for (let i = 0; i < 8; i++) { g2.fillStyle = `rgba(255,${120 + (i * 40 % 100)},40,${0.5 + 0.5 * Math.sin(t * 3 + i * 1.7)})`; g2.beginPath(); g2.arc(-30 + i * 9, -4 - (i % 3) * 3, 3, 0, TAU); g2.fill(); } });
        for (const p of st.parts) {
          const c = toCam(p.x, p.z); if (c.cz < 0.3) continue;
          const sx = sxOf(c.cx, c.cz), sy = syOf(p.y, c.cz), k = p.life / p.max;
          if (p.k === 's') { g.fillStyle = `rgba(${night > 0.5 ? '90,90,100' : '200,200,200'},${0.18 * k})`; g.beginPath(); g.arc(sx, sy, (0.12 + (1 - k) * 0.35) * F / c.cz, 0, TAU); g.fill(); }
          else { g.fillStyle = `rgba(255,${180 + 60 * k | 0},80,${k})`; g.beginPath(); g.arc(sx, sy, Math.max(0.8, 0.012 * F / c.cz), 0, TAU); g.fill(); }
        }
        if (ST.grill) bb(g, 0.15, -0.1, 0.01, g2 => { g2.strokeStyle = '#555'; g2.lineWidth = 3; g2.strokeRect(-45, -42, 90, 4); for (let i = -40; i <= 40; i += 10) { g2.beginPath(); g2.moveTo(i, -42); g2.lineTo(i, -38); g2.stroke(); } g2.fillStyle = '#9a4a2a'; for (const i of [-28, -6, 18]) { g2.beginPath(); g2.ellipse(i, -45, 8, 3.5, 0, 0, TAU); g2.fill(); } });
      }
      front.forEach(stoneD);
      const hb = bb(g, 0, 0, 0.01, () => { }, { sn: SBY.fire, box: SBY.fire.box });
      return hb;
    }
    function woodpile(g, x, z) {
      bb(g, x, z, 0.01, g2 => {
        g2.fillStyle = 'rgba(0,0,0,.2)'; g2.beginPath(); g2.ellipse(0, 0, 50, 8, 0, 0, TAU); g2.fill();
        const rows = [[-36, -12, 4], [-30, -34, 3], [-18, -55, 2]];
        for (const [x0, y, n] of rows) for (let i = 0; i < n; i++) {
          const cx = x0 + i * 24 + 12; g2.fillStyle = '#8a5a34'; g2.beginPath(); g2.arc(cx, y, 11, 0, TAU); g2.fill();
          g2.fillStyle = '#d9b07a'; g2.beginPath(); g2.arc(cx, y, 8, 0, TAU); g2.fill(); g2.strokeStyle = 'rgba(120,80,40,.6)'; g2.lineWidth = 1; g2.beginPath(); g2.arc(cx, y, 4, 0, TAU); g2.stroke();
        }
      });
    }
    function chairAt(g, x, z, col) {
      const fs = sxOf(toCam(x, z).cx, Math.max(0.3, toCam(x, z).cz)) < sxOf(toCam(0, 0).cx, Math.max(0.3, toCam(0, 0).cz)) ? 1 : -1;
      bb(g, x, z, 0.01, g2 => Gr.chair(g2, 0, 0, 1, col, fs, 1));
    }
    function npcItem(g, n, t) {
      const fc = toCam(0, 0), nc = toCam(n.x, n.z);
      const face = nc.cz > 0.3 && fc.cz > 0.3 && sxOf(nc.cx, nc.cz) > sxOf(fc.cx, fc.cz) ? -1 : 1;
      const blink = (t + n.x) % 3.6 < 0.13, expr = n.exprT > st.t ? n.expr : n.base;
      const r = bb(g, n.x, n.z, 0.01, g2 => {
        if (n.pose === 'sit') Gr.sitterFace(g2, 0, 0, n.who, 1, face, 1, { expr, blink, t, zz: expr === 'sleepy', can: phase === 'night' ? '#c8302a' : null });
        else Gr.stander(g2, 0, 0, n.who, 1, 1, 1, { expr, blink, t, wave: n.wave > st.t });
      }, { npc: n, box: n.pose === 'sit' ? [-0.45, -1.25, 0.45, 0.05] : [-0.35, -1.85, 0.35, 0.05] });
      if (r && st.bubble && st.bubble.n === n && st.bubble.until > st.t) st.marks.push({ kind: 'bubble', x: r.sx, y: r.sy - (n.pose === 'sit' ? 1.3 : 1.95) * F / r.cz, txt: st.bubble.txt });
    }
    function tentItem(g, t) {
      const s = SBY.tent;
      if (ST.tent) bb(g, s.x, s.z, 0.0088, g2 => D.tent(g2, 0, 0, 1, '#e8742a', '#b9531a'), { sn: s, box: s.box });
      else {
        bb(g, s.x, s.z, 0.01, g2 => {
          if (!ST.site) for (const [x, y, r] of [[-80, -2, 7], [40, 4, 9], [90, -6, 5], [-30, 8, 6]]) { g2.fillStyle = '#7d7a72'; g2.beginPath(); g2.ellipse(x, y, r * 1.4, r, 0, 0, TAU); g2.fill(); }
          if (!ST.site) { g2.strokeStyle = '#6a4a2a'; g2.lineWidth = 4; g2.beginPath(); g2.moveTo(-60, 10); g2.lineTo(-10, 2); g2.moveTo(60, -10); g2.lineTo(100, 0); g2.stroke(); }
          if (ST.site) { g2.fillStyle = '#e8742a'; U.rr(g2, -40, -26, 80, 26, 10); g2.fill(); g2.fillStyle = '#b9531a'; g2.fillRect(-40, -16, 80, 4); g2.fillStyle = '#333'; g2.fillRect(-6, -26, 12, 26); }
        }, { sn: s, box: s.box });
      }
      // 營位牌
      bb(g, s.x + 1.9, s.z - 1.5, 0.01, g2 => {
        g2.fillStyle = '#6a4a2a'; g2.fillRect(-4, -110, 8, 110);
        g2.fillStyle = '#8a5f36'; U.rr(g2, -34, -132, 68, 32, 5); g2.fill(); g2.strokeStyle = '#5a3d20'; g2.lineWidth = 2; g2.stroke();
        U.text(g2, 'A-12', 0, -116, { size: 18, color: '#fff3d0' });
      });
      // 營燈架
      bb(g, lampPos.x, lampPos.z, 0.01, g2 => { const hk = Gr.lanternStand(g2, 0, 0, 120, '#3a3a3a'); if (ST.tent) Gr.lantern(g2, hk.x, hk.y, 0.5, t, night > 0.2); });
    }
    function tarpItem(g, t) {
      const s = SBY.tarp, x0 = s.x - 1.8, x1 = s.x + 1.8, zf = s.z - 1.3, zb = s.z + 1.4;
      const table = () => {
        bb(g, s.x, s.z, 0.01, g2 => {
          g2.fillStyle = 'rgba(0,0,0,.18)'; g2.beginPath(); g2.ellipse(0, 0, 70, 10, 0, 0, TAU); g2.fill();
          g2.strokeStyle = '#6e4a2a'; g2.lineWidth = 5; g2.beginPath(); g2.moveTo(-52, 0); g2.lineTo(-40, -68); g2.moveTo(52, 0); g2.lineTo(40, -68); g2.moveTo(-40, 0); g2.lineTo(-52, -68); g2.moveTo(40, 0); g2.lineTo(52, -68); g2.stroke();
          g2.fillStyle = '#b4834f'; U.rr(g2, -64, -76, 128, 9, 3); g2.fill(); g2.fillStyle = '#8f6236'; g2.fillRect(-64, -68, 128, 3);
          g2.save(); g2.translate(-26, -76); g2.scale(0.14, 0.14); Gr.stove(g2, 0, -122); g2.restore();
          g2.save(); g2.translate(-26, -96); g2.scale(0.13, 0.13); Gr.kettle(g2, 0, 0); g2.restore();
          for (const [mx, c] of [[16, '#d9483b'], [30, '#4f8fc0'], [44, '#f2c232']]) { g2.fillStyle = c; U.rr(g2, mx - 5, -88, 10, 12, 2); g2.fill(); g2.strokeStyle = c; g2.lineWidth = 1.5; g2.beginPath(); g2.arc(mx + 6, -82, 3, -1.2, 1.2); g2.stroke(); }
        }, { sn: s, box: s.box });
      };
      const tarp = () => {
        if (!ST.tarp) { bb(g, s.x + 1.2, s.z - 0.9, 0.01, g2 => { g2.fillStyle = '#c9932e'; U.rr(g2, -26, -22, 52, 22, 9); g2.fill(); g2.fillStyle = '#9a6e1e'; g2.fillRect(-26, -12, 52, 3); }); return; }
        const pole = '#7a7a7a';
        line3(g, [x0, 0, zf], [x0, 2.25, zf], pole, 0.035); line3(g, [x1, 0, zf], [x1, 2.25, zf], pole, 0.035);
        line3(g, [x0, 2.2, zf], [x0 - 0.7, 0, zf - 1.1], 'rgba(255,240,200,.75)', 0.008); line3(g, [x1, 2.2, zf], [x1 + 0.7, 0, zf - 1.1], 'rgba(255,240,200,.75)', 0.008);
        line3(g, [x0, 1.3, zb], [x0 - 0.3, 0, zb + 0.7], 'rgba(255,240,200,.75)', 0.008); line3(g, [x1, 1.3, zb], [x1 + 0.3, 0, zb + 0.7], 'rgba(255,240,200,.75)', 0.008);
        const pts = [[x0, 2.15, zf], [s.x, 2.03, zf + 0.05], [x1, 2.15, zf], [x1, 1.3, zb], [s.x, 1.22, zb - 0.05], [x0, 1.3, zb]];
        const under = camH < 2.15 + (P.z - zf) * (1.3 - 2.15) / (zb - zf);
        poly3(g, pts, shade(under ? [176, 124, 40] : [222, 166, 62]), 'rgba(255,240,190,.5)', 1.5);
        line3(g, [s.x, 2.04, zf + 0.05], [s.x, 1.23, zb - 0.05], 'rgba(0,0,0,.18)', 0.012);
      };
      if (P.z > s.z) { table(); tarp(); } else { tarp(); table(); }
      for (const [cx, cz, col] of [[s.x - 1.15, s.z + 0.5, [60, 110, 160]], [s.x + 1.2, s.z + 0.6, [90, 140, 70]]]) bb(g, cx, cz, 0.01, g2 => Gr.chair(g2, 0, 0, 1, col, cx < s.x ? 1 : -1, 1));
    }
    function woodItem(g, t) {
      const s = SBY.wood;
      bb(g, s.x, s.z, 0.01, g2 => {
        g2.fillStyle = 'rgba(0,0,0,.22)'; g2.beginPath(); g2.ellipse(0, 0, 58, 10, 0, 0, TAU); g2.fill();
        g2.fillStyle = '#7a5232'; g2.fillRect(-42, -52, 84, 52); g2.fillStyle = '#5e3e24'; for (let i = -36; i < 40; i += 12) g2.fillRect(i, -52, 3, 52);
        g2.fillStyle = '#d8b07c'; g2.beginPath(); g2.ellipse(0, -52, 42, 11, 0, 0, TAU); g2.fill();
        g2.strokeStyle = 'rgba(120,80,40,.5)'; g2.lineWidth = 1.2; for (const r of [8, 18, 28, 36]) { g2.beginPath(); g2.ellipse(0, -52, r, r * 0.26, 0, 0, TAU); g2.stroke(); }
        // 斧頭
        g2.save(); g2.translate(8, -58); g2.rotate(-0.5);
        g2.fillStyle = '#9a6a3a'; U.rr(g2, -4, -78, 8, 80, 3); g2.fill();
        g2.fillStyle = '#7a8088'; g2.beginPath(); g2.moveTo(-4, -2); g2.lineTo(-26, 4); g2.lineTo(-26, 12); g2.lineTo(4, 10); g2.closePath(); g2.fill();
        g2.fillStyle = '#c9ced4'; g2.fillRect(-27, 4, 3, 8); g2.restore();
        if (!ST.woodpile) for (const [x, y, a] of [[-70, -4, 0.2], [64, -2, -0.3], [80, 4, 0.5]]) { g2.save(); g2.translate(x, y); g2.rotate(a); g2.fillStyle = '#8a5a34'; U.rr(g2, -26, -5, 52, 10, 5); g2.fill(); g2.restore(); }
      }, { sn: s, box: s.box });
      bb(g, s.x - 1.1, s.z + 0.6, 0.01, g2 => { g2.strokeStyle = '#a0763a'; g2.lineWidth = 3; g2.strokeRect(-30, -40, 60, 40); g2.beginPath(); g2.moveTo(-30, -40); g2.quadraticCurveTo(0, -70, 30, -40); g2.stroke(); for (let i = -24; i < 30; i += 8) { g2.beginPath(); g2.moveTo(i, -40); g2.lineTo(i, 0); g2.stroke(); } if (ST.tinder) { g2.fillStyle = '#e8d4a0'; for (let i = -18; i < 20; i += 9) { g2.beginPath(); g2.ellipse(i, -42, 4, 7, 0.3, 0, TAU); g2.fill(); } } });
    }
    function carItem(g, t) {
      const s = SBY.car;
      bb(g, s.x, s.z, 0.01, g2 => {
        g2.fillStyle = 'rgba(0,0,0,.25)'; g2.beginPath(); g2.ellipse(0, 0, 235, 18, 0, 0, TAU); g2.fill();
        g2.fillStyle = '#3f7d86'; g2.beginPath(); g2.moveTo(-225, -40); g2.lineTo(-225, -95); g2.quadraticCurveTo(-222, -110, -200, -112); g2.lineTo(-150, -114); g2.lineTo(-110, -170); g2.quadraticCurveTo(-100, -180, -80, -180); g2.lineTo(150, -180); g2.quadraticCurveTo(170, -178, 175, -160); g2.lineTo(200, -114); g2.quadraticCurveTo(225, -108, 228, -80); g2.lineTo(228, -40); g2.closePath(); g2.fill();
        g2.fillStyle = 'rgba(255,255,255,.12)'; g2.fillRect(-222, -100, 448, 8);
        g2.fillStyle = '#bfe0ea'; for (const [a, b] of [[-100, -20], [-10, 80], [90, 165]]) { g2.beginPath(); g2.moveTo(a, -118); g2.lineTo(a + (a < -50 ? 26 : 0), -170); g2.lineTo(b - (b > 150 ? 12 : 0), -170); g2.lineTo(b, -118); g2.closePath(); g2.fill(); }
        g2.fillStyle = 'rgba(255,255,255,.35)'; g2.beginPath(); g2.moveTo(-60, -168); g2.lineTo(-40, -168); g2.lineTo(-70, -122); g2.lineTo(-84, -122); g2.fill();
        g2.fillStyle = '#2a2a2a'; U.rr(g2, -110, -200, 250, 14, 4); g2.fill(); g2.fillStyle = '#f0f0ee'; U.rr(g2, -80, -222, 180, 26, 10); g2.fill();
        g2.strokeStyle = 'rgba(0,0,0,.3)'; g2.lineWidth = 2; g2.beginPath(); g2.moveTo(-15, -118); g2.lineTo(-15, -45); g2.moveTo(85, -118); g2.lineTo(85, -45); g2.stroke();
        g2.fillStyle = '#2b2b2b'; g2.fillRect(-228, -50, 456, 14);
        for (const wx2 of [-140, 140]) { g2.fillStyle = '#1e1e1e'; g2.beginPath(); g2.arc(wx2, -32, 34, 0, TAU); g2.fill(); g2.fillStyle = '#9aa0a6'; g2.beginPath(); g2.arc(wx2, -32, 16, 0, TAU); g2.fill(); }
        g2.fillStyle = '#ffe9a8'; U.rr(g2, -228, -92, 12, 18, 3); g2.fill(); g2.fillStyle = '#d23a2a'; U.rr(g2, 218, -96, 10, 20, 3); g2.fill();
        g2.fillStyle = '#fff'; U.rr(g2, -30, -66, 60, 16, 3); g2.fill(); U.text(g2, '露營中', 0, -58, { size: 11, color: '#3f7d86' });
      }, { sn: s, box: s.box });
      if (ST.mode === 'story' && ST.idx >= 11) bb(g, s.x - 2.8, s.z + 0.8, 0.01, g2 => { for (const [x, y, w, h, c] of [[-40, 0, 50, 34, '#4f8a46'], [14, 0, 40, 46, '#e8742a'], [-16, -34, 40, 24, '#2f6aa0']]) { g2.fillStyle = c; U.rr(g2, x, y - h, w, h, 5); g2.fill(); } });
    }
    function meadowItem(g, t) {
      const s = SBY.meadow;
      bb(g, s.x + 1.4, s.z - 1.0, 0.01, g2 => {
        g2.fillStyle = '#6a4a2a'; g2.fillRect(-3, -90, 6, 90);
        g2.fillStyle = '#26324a'; U.rr(g2, -40, -116, 80, 30, 5); g2.fill();
        U.text(g2, '✦ 觀星點', 0, -101, { size: 14, color: '#ffe9a8' });
      });
      bb(g, s.x, s.z, 0.01, g2 => { g2.fillStyle = '#f0e2c4'; U.rr(g2, -60, -14, 34, 12, 6); g2.fill(); }, { sn: s, box: s.box });
    }

    /* ----- 天氣（螢幕空間） ----- */
    function drawWeather(g, dt, t) {
      if (wx === 'rain' || wx === 'drip') {
        const want = (wx === 'rain' ? 240 : 40) * VW * VH / 600000;
        while (st.drops.length < want) st.drops.push({ x: Math.random() * VW * 1.2, y: Math.random() * VH - VH, v: 900 + Math.random() * 500, l: 14 + Math.random() * 16 });
        g.strokeStyle = wx === 'rain' ? 'rgba(210,225,240,.42)' : 'rgba(210,225,240,.3)'; g.lineWidth = 1.2; g.beginPath();
        for (const d of st.drops) {
          d.y += d.v * dt; d.x -= d.v * dt * 0.12 - turnV * F * dt;
          if (d.y > VH || d.x < -20) { if (d.y > HY && Math.random() < 0.5) st.splash.push({ x: d.x, y: HY + Math.random() * (VH - HY), t: 0 }); d.y = -Math.random() * 60; d.x = Math.random() * VW * 1.2; }
          g.moveTo(d.x, d.y); g.lineTo(d.x + d.l * 0.12, d.y - d.l);
        }
        g.stroke();
        g.strokeStyle = 'rgba(220,230,240,.5)'; g.lineWidth = 1;
        for (let i = st.splash.length - 1; i >= 0; i--) { const s = st.splash[i]; s.t += dt; if (s.t > 0.3) { st.splash.splice(i, 1); continue; } const r = 2 + s.t * 30 * (s.y - HY) / (VH - HY); g.globalAlpha = 1 - s.t / 0.3; g.beginPath(); g.ellipse(s.x, s.y, r, r * 0.3, 0, 0, TAU); g.stroke(); }
        g.globalAlpha = 1;
        if (wx === 'rain') { g.fillStyle = 'rgba(40,50,70,.18)'; g.fillRect(0, 0, VW, VH); }
      }
      if (wx === 'wind' || (wx === 'clear' && phase === 'day') || wx === 'drip') {
        const want = wx === 'wind' ? 26 : 5;
        while (st.leaves.length < want) st.leaves.push({ x: -30 - Math.random() * VW * 0.5, y: Math.random() * VH * 0.9, vx: 120 + Math.random() * 160, ph: Math.random() * 6, s: 4 + Math.random() * 5, c: U.pick(['#e0a030', '#c86a2a', '#9ab84a', '#d8c04a']) });
        for (const l of st.leaves) {
          l.x += (l.vx + Math.sin(t * 2 + l.ph) * 40) * dt + turnV * F * dt; l.y += (30 + Math.sin(t * 3 + l.ph) * 50) * dt;
          if (l.x > VW + 30 || l.y > VH + 20) { l.x = -30 - Math.random() * 200; l.y = Math.random() * VH * 0.7; }
          if (l.x < -400) l.x += VW + 300;
          g.save(); g.translate(l.x, l.y); g.rotate(t * 4 + l.ph); g.scale(1, 0.5 + 0.5 * Math.sin(t * 6 + l.ph)); g.fillStyle = l.c; g.beginPath(); g.ellipse(0, 0, l.s, l.s * 0.5, 0, 0, TAU); g.fill(); g.restore();
        }
      }
      if (fogK > 0) {
        const fc = U.mix([235, 238, 238], [50, 58, 76], night * 0.85).map(v => v | 0).join(',');
        for (let i = 0; i < 3; i++) {
          const y = HY - 20 + i * 50, x = ((t * (12 + i * 6) + i * 300) % (VW + 600)) - 300;
          const fg = g.createRadialGradient(x, y, 10, x, y, 300); fg.addColorStop(0, `rgba(${fc},${0.22 * fogK})`); fg.addColorStop(1, `rgba(${fc},0)`);
          g.fillStyle = fg; g.fillRect(x - 300, y - 300, 600, 600);
        }
      }
    }

    /* ----- 光影 ----- */
    const lc = document.createElement('canvas'), lg = lc.getContext('2d');
    function lighting(g, t) {
      const dk = night * 0.9 + dusk * 0.18;
      if (dk < 0.03) return;
      const w = Math.ceil(VW / 2), h = Math.ceil(VH / 2); if (lc.width !== w || lc.height !== h) { lc.width = w; lc.height = h; }
      lg.globalCompositeOperation = 'source-over'; lg.clearRect(0, 0, w, h);
      let near = 0;
      const lights = [];
      if (ST.fire) lights.push({ x: 0, y: 0.5, z: 0, R: 6.5 * ST.fire + 1.5, k: 1, fl: true });
      if (ST.tent && night > 0.2) lights.push({ x: lampPos.x + 0.34, y: lampPos.y, z: lampPos.z, R: 3.4, k: 0.85 });
      for (const L of lights) near = Math.max(near, L.k * U.clamp(1 - Math.hypot(L.x - P.x, L.z - P.z) / (L.R * 1.4), 0, 1));
      const base = dk * (1 - near * 0.45);
      const gr = lg.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, `rgba(6,8,26,${base * 0.35})`); gr.addColorStop(HY / VH, `rgba(6,8,26,${base * 0.72})`); gr.addColorStop(1, `rgba(6,8,26,${base * 0.9})`);
      lg.fillStyle = gr; lg.fillRect(0, 0, w, h);
      lg.globalCompositeOperation = 'destination-out';
      const glows = [];
      for (const L of lights) {
        const c = toCam(L.x, L.z); if (c.cz < 0.3) continue;
        const sx = sxOf(c.cx, c.cz) / 2, sy = syOf(L.y, c.cz) / 2, R = Math.min(VW, L.R * F / c.cz / 2) * (L.fl ? 0.94 + 0.06 * Math.sin(t * 9) * Math.sin(t * 5.3) : 1);
        const rg = lg.createRadialGradient(sx, sy, 0, sx, sy, R); rg.addColorStop(0, `rgba(0,0,0,${L.k})`); rg.addColorStop(0.5, `rgba(0,0,0,${L.k * 0.6})`); rg.addColorStop(1, 'rgba(0,0,0,0)');
        lg.fillStyle = rg; lg.beginPath(); lg.ellipse(sx, sy, R, R * 0.75, 0, 0, TAU); lg.fill();
        glows.push({ sx: sx * 2, sy: sy * 2, R: R * 2, fl: L.fl });
      }
      if (st.lamp && night > 0.3) {
        const sx = w / 2, sy = (HY + (VH - HY) * 0.45) / 2, R = w * 0.42;
        const rg = lg.createRadialGradient(sx, sy, 0, sx, sy, R); rg.addColorStop(0, 'rgba(0,0,0,.8)'); rg.addColorStop(0.6, 'rgba(0,0,0,.35)'); rg.addColorStop(1, 'rgba(0,0,0,0)');
        lg.fillStyle = rg; lg.beginPath(); lg.ellipse(sx, sy, R, R * 0.6, 0, 0, TAU); lg.fill();
      }
      g.drawImage(lc, 0, 0, VW, VH);
      g.save(); g.globalCompositeOperation = 'lighter';
      for (const G of glows) {
        const rg = g.createRadialGradient(G.sx, G.sy, 0, G.sx, G.sy, G.R * 0.8);
        rg.addColorStop(0, `rgba(255,${G.fl ? 140 : 200},${G.fl ? 50 : 120},${0.22 * night})`); rg.addColorStop(1, 'rgba(255,140,60,0)');
        g.fillStyle = rg; g.fillRect(G.sx - G.R, G.sy - G.R, G.R * 2, G.R * 2);
      }
      if (st.lamp && night > 0.3) { const sx = VW / 2, sy = HY + (VH - HY) * 0.45, R = VW * 0.4; const rg = g.createRadialGradient(sx, sy, 0, sx, sy, R); rg.addColorStop(0, `rgba(255,250,220,${0.08 * night})`); rg.addColorStop(1, 'rgba(255,250,220,0)'); g.fillStyle = rg; g.fillRect(sx - R, sy - R, R * 2, R * 2); }
      g.restore();
      if (dusk > 0.05) { g.fillStyle = `rgba(255,140,70,${dusk * 0.08})`; g.fillRect(0, 0, VW, VH); }
    }
    function fireflies(g, t) {
      if (night < 0.3 || wx === 'rain') return;
      for (const f of st.flies) {
        const x = f.x + Math.sin(t * f.sp + f.ph) * 0.8, z = f.z + Math.cos(t * f.sp * 0.8 + f.ph) * 0.8, y = f.y + Math.sin(t * f.sp * 1.4 + f.ph) * 0.3;
        const c = toCam(x, z); if (c.cz < 0.4 || c.cz > 18) continue;
        const a = night * Math.max(0, Math.sin(t * f.bl + f.ph)) ** 2; if (a < 0.03) continue;
        const sx = sxOf(c.cx, c.cz), sy = syOf(y, c.cz), r = U.clamp(0.07 * F / c.cz, 2, 12);
        const gr = g.createRadialGradient(sx, sy, 0, sx, sy, r); gr.addColorStop(0, `rgba(230,255,140,${a})`); gr.addColorStop(1, 'rgba(200,255,100,0)');
        g.fillStyle = gr; g.fillRect(sx - r, sy - r, r * 2, r * 2);
      }
    }
    function marks(g, t) {
      for (const m of st.marks) {
        if (m.kind === 'bubble') {
          g.font = `700 15px ${U.FONT}`; const lines = []; let cur = '';
          for (const ch of m.txt) { if (g.measureText(cur + ch).width > 190) { lines.push(cur); cur = ''; } cur += ch; } lines.push(cur);
          const w = Math.max(...lines.map(l => g.measureText(l).width)) + 22, h = lines.length * 20 + 14, x = U.clamp(m.x, w / 2 + 6, VW - w / 2 - 6), y = U.clamp(m.y - 8, h + VH * 0.2, VH * 0.62);
          g.fillStyle = 'rgba(255,250,238,.96)'; U.rr(g, x - w / 2, y - h, w, h, 10); g.fill();
          g.beginPath(); g.moveTo(x - 7, y - 1); g.lineTo(x, y + 9); g.lineTo(x + 7, y - 1); g.fill();
          lines.forEach((l, i) => U.text(g, l, x, y - h + 17 + i * 20, { size: 15, weight: 700, color: '#3b2f22' }));
        }
      }
      if (target) {
        const c = toCam(target.x, target.z), dist = Math.hypot(target.x - P.x, target.z - P.z), rel = relAz(azOf(target.x, target.z));
        const ht = { fire: 1.3, tent: 1.6, tarp: 2.6, wood: 1.3, meadow: 1.5, car: 2.4 }[target.id];
        if (c.cz > 0.5 && Math.abs(Math.atan(c.cx / c.cz) * F) < VW / 2 - 10 && dist > 1.5) {
          const sx = sxOf(c.cx, c.cz), sy = syOf(ht, c.cz) - 18 - Math.abs(Math.sin(t * 3)) * 12;
          g.fillStyle = '#ffd34a'; g.strokeStyle = 'rgba(60,40,0,.6)'; g.lineWidth = 3;
          g.beginPath(); g.moveTo(sx - 16, sy - 20); g.lineTo(sx + 16, sy - 20); g.lineTo(sx, sy); g.closePath(); g.stroke(); g.fill();
          U.text(g, `${Math.round(dist)}m`, sx, sy - 34, { size: 15, color: '#fff', stroke: 'rgba(0,0,0,.6)', sw: 4 });
        } else if (dist > 1.5) {
          const side = rel > 0 ? 1 : -1, x = side > 0 ? VW - 26 : 26, y = HY - 30 + Math.sin(t * 4) * 4;
          g.save(); g.translate(x + Math.sin(t * 5) * 4 * side, y); g.scale(side, 1);
          g.fillStyle = '#ffd34a'; g.strokeStyle = 'rgba(60,40,0,.6)'; g.lineWidth = 3; g.beginPath(); g.moveTo(14, 0); g.lineTo(-10, -16); g.lineTo(-10, 16); g.closePath(); g.stroke(); g.fill(); g.restore();
          U.text(g, target.icon, x - side * 30, y, { size: 22 });
        }
      }
    }
    function minimap(t) {
      const g = mg, R = 90, sc = 5.2; g.clearRect(0, 0, 180, 180);
      g.save(); g.beginPath(); g.arc(R, R, R - 3, 0, TAU); g.clip();
      g.fillStyle = night > 0.5 ? 'rgba(24,34,40,.85)' : 'rgba(236,226,196,.88)'; g.fillRect(0, 0, 180, 180);
      const mx = x => R + (x - P.x) * sc, my = z => R - (z - P.z) * sc;
      g.fillStyle = night > 0.5 ? 'rgba(70,100,60,.6)' : 'rgba(126,170,96,.55)'; g.beginPath(); g.arc(mx(CENTER.x), my(CENTER.z), BOUND * sc, 0, TAU); g.fill();
      g.strokeStyle = 'rgba(150,118,78,.8)'; g.lineWidth = 4; g.lineCap = 'round';
      for (const p of PATHS) { g.beginPath(); p.forEach(([x, z], i) => i ? g.lineTo(mx(x), my(z)) : g.moveTo(mx(x), my(z))); g.stroke(); }
      g.fillStyle = 'rgba(40,80,50,.7)'; for (const tr of trees) { const x = mx(tr.x), y = my(tr.z); if (x > -4 && x < 184 && y > -4 && y < 184) { g.beginPath(); g.arc(x, y, 3, 0, TAU); g.fill(); } }
      for (const s of STATIONS) {
        const x = mx(s.x), y = my(s.z);
        if (target === s) { g.strokeStyle = '#ffd34a'; g.lineWidth = 3; g.beginPath(); g.arc(x, y, 11 + Math.sin(t * 4) * 2, 0, TAU); g.stroke(); }
        g.font = '17px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s.icon, x, y);
      }
      for (const n of npcs) { g.fillStyle = U.rgb(Gr.CLOTH[n.who]); g.beginPath(); g.arc(mx(n.x), my(n.z), 4, 0, TAU); g.fill(); }
      g.restore();
      g.save(); g.translate(R, R); g.rotate(P.ang);
      g.fillStyle = 'rgba(255,255,255,.18)'; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 44, -Math.PI / 2 - 0.5, -Math.PI / 2 + 0.5); g.closePath(); g.fill();
      g.fillStyle = '#e8742a'; g.strokeStyle = '#fff'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, -10); g.lineTo(7, 7); g.lineTo(0, 3); g.lineTo(-7, 7); g.closePath(); g.fill(); g.stroke();
      g.restore();
      g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 4; g.beginPath(); g.arc(R, R, R - 3, 0, TAU); g.stroke();
      U.text(g, 'N', R, 14, { size: 13, color: '#c0392b', stroke: '#fff', sw: 3 });
    }

    /* ----- 主迴圈 ----- */
    let turnV = 0, lastAng = P.ang, mmT = 0;
    const E = api.engine({
      resize(w, h) { VW = w; VH = h; },
      update(dt, t) {
        st.t = t;
        move(dt); proximity();
        st.dt = dt; turnV = U.clamp((P.ang - lastAng) / Math.max(dt, 1e-3), -6, 6); lastAng = P.ang;
        for (const n of npcs) if (n.exprT && n.exprT < st.t) n.exprT = 0;
        if (ST.fire) {
          if (Math.random() < dt * 8) st.parts.push({ k: 's', x: U.rand(-0.15, 0.15), y: 0.6, z: U.rand(-0.15, 0.15), vx: 0.12, vy: 0.5, vz: 0.05, life: 3, max: 3 });
          if (Math.random() < dt * 5 * ST.fire) st.parts.push({ k: 'e', x: U.rand(-0.2, 0.2), y: 0.3, z: U.rand(-0.2, 0.2), vx: U.rand(-0.2, 0.2), vy: U.rand(0.8, 1.6), vz: U.rand(-0.2, 0.2), life: 1.3, max: 1.3 });
          if (Math.random() < dt * 0.8) Sfx.noise(0.03, 0.05 * Math.max(0, 1 - Math.hypot(P.x, P.z) / 8), 2600, 'bandpass', 0, 2);
          for (let i = st.parts.length - 1; i >= 0; i--) { const p = st.parts[i]; p.life -= dt; if (p.life <= 0) { st.parts.splice(i, 1); continue; } p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; }
        }
        if (++mmT % 3 === 0) {
          minimap(t);
          if (target) { const rel = relAz(azOf(target.x, target.z)); obj.querySelector('.arrow').style.transform = `rotate(${rel - Math.PI / 2}rad)`; obj.querySelector('.dist').textContent = `${Math.round(Math.hypot(target.x - P.x, target.z - P.z))}m`; }
        }
      },
      draw(g, t) {
        VW = E.VW; VH = E.VH; setCam(); st.hits.length = 0; st.marks.length = 0;
        drawSky(g, t); drawGround(g, t);
        // 收集物件並由遠到近排序
        const items = [];
        const add = (x, z, fn) => { const c = toCam(x, z); if (c.cz > -2) items.push({ cz: c.cz, fn }); };
        for (const tr of trees) { const c = toCam(tr.x, tr.z); if (c.cz > 0.3 && Math.abs(c.cx) < c.cz * VW / F * 0.5 + tr.h * 0.5) items.push({ cz: c.cz, fn: () => drawSp(g, tr.v === 2 ? SP.round : SP.pine[tr.v], tr.x, tr.z, tr.h, tr.v === 2 ? 372 : 410) }); }
        for (const tf of tufts) { const c = toCam(tf.x, tf.z); if (c.cz > 0.4 && c.cz < 14 && Math.abs(c.cx) < c.cz * VW / F * 0.55) items.push({ cz: c.cz, fn: () => drawSp(g, SP.tuft[tf.v], tf.x, tf.z, 0.28 * tf.s, 44) }); }
        for (const r of rocks) { const c = toCam(r.x, r.z); if (c.cz > 0.4) items.push({ cz: c.cz, fn: () => drawSp(g, SP.rock, r.x, r.z, 0.42 * r.s, 62) }); }
        for (const f of flowers) { const c = toCam(f.x, f.z); if (c.cz > 0.4 && c.cz < 12 && Math.abs(c.cx) < c.cz * VW / F * 0.55) items.push({ cz: c.cz, fn: () => { const sx = sxOf(c.cx, c.cz), sy = syOf(0.12, c.cz), r = Math.max(1, 0.035 * F / c.cz); g.fillStyle = f.c; g.beginPath(); g.arc(sx, sy, r, 0, TAU); g.fill(); g.fillStyle = '#f2c94c'; g.beginPath(); g.arc(sx, sy, r * 0.4, 0, TAU); g.fill(); } }); }
        add(0, 0, () => fireItem(g, t));
        add(SBY.tent.x, SBY.tent.z, () => tentItem(g, t));
        add(SBY.tarp.x, SBY.tarp.z, () => tarpItem(g, t));
        add(SBY.wood.x, SBY.wood.z, () => woodItem(g, t));
        add(SBY.car.x, SBY.car.z, () => carItem(g, t));
        add(SBY.meadow.x, SBY.meadow.z, () => meadowItem(g, t));
        if (ST.woodpile) add(-1.5, -1.3, () => woodpile(g, -1.5, -1.3));
        const chairCols = [[70, 90, 120], [120, 70, 70], [90, 120, 70], [60, 110, 160]];
        const seats = [[-2.0, 0.35], [2.0, 0.6], [0.5, 2.1], [-0.7, -2.0]];
        seats.forEach(([x, z], i) => { if (!npcs.some(n => n.pose === 'sit' && Math.hypot(n.x - x, n.z - z) < 0.2)) add(x, z, () => chairAt(g, x, z, chairCols[i])); });
        for (const n of npcs) add(n.x, n.z, () => npcItem(g, n, t));
        items.sort((a, b) => b.cz - a.cz);
        const fogs = fogK > 0 ? [16, 9, 5] : [];
        let fi = 0;
        for (const it of items) {
          while (fi < fogs.length && it.cz < fogs[fi]) {
            const fc = U.mix([228, 232, 232], [40, 48, 66], night * 0.85).map(v => v | 0).join(',');
            const fg = g.createLinearGradient(0, HY - F * 0.3, 0, VH); fg.addColorStop(0, `rgba(${fc},${0.1 * fogK})`); fg.addColorStop(0.35, `rgba(${fc},${0.2 * fogK})`); fg.addColorStop(1, `rgba(${fc},${0.05 * fogK})`);
            g.fillStyle = fg; g.fillRect(0, 0, VW, VH); fi++;
          }
          it.fn();
        }
        lighting(g, t);
        fireflies(g, t);
        drawWeather(g, st.dt || 0.016, t);
        marks(g, t);
      },
      down(x, y) { st.drag = { x, y, a: P.ang, moved: false }; },
      move(x, y) {
        const d = st.drag; if (!d || !E.P.down) return;
        if (!d.moved && Math.hypot(x - d.x, y - d.y) > 9) { d.moved = true; st.auto = null; }
        if (d.moved) P.ang = d.a - (x - d.x) / F * 1.1;
      },
      up(x, y) { const d = st.drag; st.drag = null; if (d && !d.moved) onTap(x, y); },
    }, { mode: 'fill' });
    VW = E.VW; VH = E.VH;
    if (hint) api.after(10, () => hint.classList.add('hide'));
    api.dbg = {
      st, P, npcs, E, get near() { return st.near && st.near.id; },
      walkTo: id => walkTo(SBY[id]), act: id => runAct(id), tap: onTap, talk: i => talk(npcs[i]),
      /** 測試用：瞬移到地點前方 d 公尺並面向它 */
      tp(id) { const s = SBY[id]; P.x = s.ap[0]; P.z = s.ap[1]; P.ang = Math.atan2(s.x - P.x, s.z - P.z); st.auto = null; },
      look(x, z, ang) { P.x = x; P.z = z; P.ang = ang; st.auto = null; },
    };
    World.api = api;
  }

  Camp.World = World;
})();
