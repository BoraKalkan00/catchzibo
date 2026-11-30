// ZİBO SAVUNMASI (3. oyun, 30 Kas): Kingshot reklamındaki oyun, ama gerçekten oynanır.
// Kahramanı sürükleyerek yürüt; yerdeki altın karelerine basınca duvar, kule, maden kurulur.
// Zibo'nun goblin ordusu yoldan dalga dalga gelir; kahraman ve kuleler kendiliğinden ateş eder.
// Ölen goblin altın düşürür, altınla yeni kareler açılır. Son dalgada Zibo'nun kendisi gelir.
// Karakterler: oyunun kendi 3D kahramanları (KayKit) ve Zibo. Binalar: KayKit Medieval (CC0).
CZ.screens.keep = (function () {
  const TXT = {
    tr: { title: 'ZİBO SAVUNMASI', play: 'Oyna', level: 'Bölüm', wave: 'Dalga', waveIn: 'Dalga {n} geliyor!', boss: 'ZİBO GELİYOR!', win: 'KALE KURTARILDI!', lose: 'Kale düştü!', next: 'Sonraki bölüm', retry: 'Tekrar dene', home: 'Ana ekran',
      goal: 'Kaleyi {w} dalga boyunca koru, sonunda Zibo\'yu yen!', go: 'Savun!', build: 'Kur', wall: 'Duvar', tower: 'Okçu kulesi', mine: 'Altın madeni', barracks: 'Kışla', tip: 'Ekranı sürükle: yürü · Altın karesinin üstünde dur: kur',
      keep: 'Kale', reward: 'Ödül', story: ["Hihi! Kaleni alacağım, altınların da benim olacak!", "Goblinlerim sayısız! Duvarların dayanamaz!", "Bu sefer kulelerini yıkacağım, hihihi!", "Grr! Yine mi sen? Bu sefer ordum iki kat büyük!"] },
    en: { title: 'ZIBO DEFENSE', play: 'Play', level: 'Level', wave: 'Wave', waveIn: 'Wave {n} incoming!', boss: 'ZIBO IS COMING!', win: 'KEEP SAVED!', lose: 'The keep fell!', next: 'Next level', retry: 'Try again', home: 'Home',
      goal: 'Defend the keep for {w} waves, then beat Zibo!', go: 'Defend!', build: 'Build', wall: 'Wall', tower: 'Archer tower', mine: 'Gold mine', barracks: 'Barracks', tip: 'Drag to walk · Stand on a gold pad to build',
      keep: 'Keep', reward: 'Reward', story: ["Hehe! I'll take your keep and all your gold!", "My goblins are endless! Your walls won't hold!", "This time I'll smash your towers, hehehe!", "Grr! You again? My army is twice as big now!"] }
  };
  const tx = k => (TXT[CZ.i18n.current] || TXT.en)[k];
  const rnd = (a, b) => a + Math.random() * (b - a);
  let S = null;

  // ---- harita: kale kuzeyde, yollar güneyden gelir ----
  const KEEP = { x: 0, z: -13 };
  const ROADS = [
    [[-16, 18], [-11, 10], [-5, 4], [-1, -2], [0, -9]],
    [[17, 17], [11, 10], [5, 4], [1, -2], [0, -9]]
  ];
  // kareler: tür, konum, bedel, önce kurulması gereken kare
  const PADS = [
    { k: 'wall', x: -5, z: 4, cost: 10, rot: -0.75, road: 0 },
    { k: 'tower', x: -8.4, z: 3, cost: 20, after: 0 },
    { k: 'mine', x: 4.8, z: -8.5, cost: 25, after: 1 },
    { k: 'tower', x: -1.6, z: 5.4, cost: 30, after: 2 },
    { k: 'wall', x: -1, z: -2, cost: 30, rot: -0.2, road: 0, after: 3 },
    { k: 'wall', x: 5, z: 4, cost: 25, rot: 0.75, road: 1, lv: 2 },
    { k: 'tower', x: 8.4, z: 3, cost: 35, after: 5, lv: 2 },
    { k: 'tower', x: 2.6, z: -5.5, cost: 45, after: 4 },
    { k: 'barracks', x: -5.5, z: -7.5, cost: 60, after: 7 }
  ];
  const ARCH = { wall: 'wall_straight', tower: 'building_tower_A_blue', mine: 'building_mine_yellow', barracks: 'building_barracks_blue', keep: 'building_castle_blue' };

  function cfg(n) {
    const waves = Math.min(7, 3 + Math.floor((n - 1) / 2));
    return { n, waves, per: w => Math.round(5 + n * 2 + w * 3), hp: 2 + Math.floor(n / 2), speed: Math.min(3.4, 2.1 + n * 0.08), roads: n >= 2 ? 2 : 1, bossHp: 30 + n * 18, start: 15 };
  }

  function render(el, params) {
    el.classList.add('kp');
    const d = CZ.state.data; d.keepLvl = d.keepLvl || 1;
    el.innerHTML = '<canvas class="kp-cv"></canvas><div class="kp-ui"></div><div class="kp-load">…</div>';
    const ui = el.querySelector('.kp-ui');
    const loadP = CZ.runner3d.load()
      .then(() => CZ.KH.loadAll(THREE, Object.values(ARCH).concat(['tree_single_A', 'tree_single_B', 'trees_A_medium', 'trees_B_medium', 'rock_single_A', 'rock_single_C', 'mountain_B_grass_trees', 'hills_A_trees', 'barrel', 'crate_A_small', 'flag_blue'])).catch(() => null))
      .then(() => (CZ.kk && CZ.kk.needMX ? CZ.kk.needMX([d.avatar || 'girl', 'zibo']).catch(() => null) : null));
    loadP.then(() => { el.querySelector('.kp-load').remove(); titleCard(el, ui); });
  }

  function titleCard(el, ui) {
    const d = CZ.state.data, n = d.keepLvl, C = cfg(n);
    ui.innerHTML = '';
    const card = document.createElement('div'); card.className = 'kp-modal';
    card.innerHTML = '<div class="kp-card"><div class="kp-logo">' + tx('title') + '</div><div class="kp-lv">' + tx('level') + ' ' + n + '</div>' +
      '<div class="kp-say"><img src="assets/zibo/png/laugh.webp" alt=""><p><b>Zibo</b>' + tx('story')[(n - 1) % 4] + '</p></div>' +
      '<p class="kp-goal">' + tx('goal').replace('{w}', C.waves) + '</p><button class="kp-btn go">' + tx('go') + '</button></div>';
    ui.append(card);
    card.querySelector('.go').onclick = () => { CZ.audio.sfx('button'); card.remove(); start(el, ui, n); };
  }

  // =============================================================
  function start(el, ui, n) {
    stop();
    const T = THREE, C = cfg(n), cv = el.querySelector('.kp-cv');
    const R = new T.WebGLRenderer({ canvas: cv, antialias: true }); R.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); R.outputEncoding = T.sRGBEncoding;
    R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap;
    const scene = new T.Scene(); scene.background = new T.Color('#bfe0f5'); scene.fog = new T.Fog('#cfe3f4', 48, 95);
    const cam = new T.PerspectiveCamera(50, 1, 0.1, 200);
    scene.add(new T.HemisphereLight('#e6f2ff', '#6f86a8', 0.5));
    const sun = new T.DirectionalLight('#ffeccc', 1.3); sun.position.set(10, 24, 12); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024);
    Object.assign(sun.shadow.camera, { left: -18, right: 18, top: 18, bottom: -18, near: 1, far: 70 }); sun.shadow.bias = -0.0006; scene.add(sun, sun.target);

    // ---- zemin: kar + toprak yollar (tuvale çizilir) ----
    const GS = 70, gc = document.createElement('canvas'); gc.width = gc.height = 1024; const g = gc.getContext('2d');
    g.fillStyle = '#d9e6f1'; g.fillRect(0, 0, 1024, 1024);
    for (let i = 0; i < 900; i++) { g.fillStyle = Math.random() < 0.5 ? 'rgba(200,220,238,.35)' : 'rgba(255,255,255,.6)'; g.beginPath(); g.arc(Math.random() * 1024, Math.random() * 1024, 2 + Math.random() * 7, 0, 7); g.fill(); }
    const toC = v => (v / GS + 0.5) * 1024;
    const roadsUsed = ROADS.slice(0, C.roads);
    [['#9c7c55', 46], ['#bfa073', 34], ['#d3b98f', 20]].forEach(([c, w]) => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = g.lineJoin = 'round';
      roadsUsed.forEach(rd => { g.beginPath(); rd.forEach(([x, z], i) => i ? g.lineTo(toC(x), toC(z)) : g.moveTo(toC(x), toC(z))); g.lineTo(toC(KEEP.x), toC(KEEP.z)); g.stroke(); }); });
    g.fillStyle = '#c9b089'; g.beginPath(); g.arc(toC(KEEP.x), toC(KEEP.z + 1), 62, 0, 7); g.fill();
    for (let i = 0; i < 60; i++) { const x = Math.random() * 1024, y = Math.random() * 1024, r = 18 + Math.random() * 46; const gg = g.createRadialGradient(x, y, 0, x, y, r); gg.addColorStop(0, 'rgba(104,168,82,.8)'); gg.addColorStop(0.6, 'rgba(120,180,96,.45)'); gg.addColorStop(1, 'rgba(126,186,104,0)'); g.fillStyle = gg; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
    const gt = new T.CanvasTexture(gc); gt.encoding = T.sRGBEncoding; gt.anisotropy = 4;
    const ground = new T.Mesh(new T.PlaneGeometry(GS, GS), new T.MeshLambertMaterial({ map: gt })); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
    const outer = new T.Mesh(new T.CircleGeometry(140, 32), new T.MeshLambertMaterial({ color: '#e2edf7' })); outer.rotation.x = -Math.PI / 2; outer.position.y = -0.02; scene.add(outer);

    const put = (name, x, z, w, r) => { const o = CZ.KH.get(name, w); if (!o) return null; o.position.set(x, 0, z); o.rotation.y = r || 0; o.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } }); scene.add(o); return o; };
    // çevre: dağlar, ormanlar, kayalar
    [['mountain_B_grass_trees', -30, -30, 18], ['hills_A_trees', 28, -26, 14], ['mountain_B_grass_trees', 32, 10, 16], ['hills_A_trees', -32, 8, 14]].forEach(a => put(...a));
    for (let i = 0; i < 70; i++) {
      const a = Math.random() * Math.PI * 2, r = rnd(17, 30), x = Math.cos(a) * r, z = Math.sin(a) * r * 0.9;
      if (roadsUsed.some(rd => rd.some(([px, pz]) => Math.hypot(px - x, pz - z) < 5))) continue;
      put(['tree_single_A', 'tree_single_B', 'trees_A_medium', 'trees_B_medium'][i % 4], x, z, rnd(1.4, 2.4), a);
    }
    [[-9, -12], [9, -14], [-13, -2], [12, -3], [-3, 12], [8, 9], [-15, 6], [15, 4], [-7, -16], [6, -18]].forEach(([x, z], i) => { for (let k = 0; k < 4; k++) put(['tree_single_A', 'trees_B_medium', 'tree_single_B'][(i + k) % 3], x + rnd(-1.6, 1.6), z + rnd(-1.6, 1.6), rnd(1.3, 2.2), rnd(0, 6)); });
    [[-12, -6], [11, -9], [-14, 12], [13, 12], [6, 13]].forEach(([x, z], i) => put(i % 2 ? 'rock_single_A' : 'rock_single_C', x, z, rnd(0.9, 1.4), i));
    // kale
    const keep = put(ARCH.keep, KEEP.x, KEEP.z, 6.5, 0);
    put('flag_blue', -3.4, KEEP.z + 2.6, 0.8); put('flag_blue', 3.4, KEEP.z + 2.6, 0.8); put('barrel', 3.8, KEEP.z + 4, 0.5); put('crate_A_small', -3.9, KEEP.z + 4.2, 0.6);

    // ---- kahraman ----
    const d = CZ.state.data;
    const hero = CZ.kk.hero(T, d.avatar || 'girl'); hero.root.scale.setScalar(2.0); hero.root.traverse(m => { if (m.isMesh) m.castShadow = true; }); scene.add(hero.root);
    const H = { x: 0, z: -7, hp: 20, max: 20, cd: 0, dead: 0, face: Math.PI };
    const blob = new T.Mesh(new T.CircleGeometry(0.7, 20), new T.MeshBasicMaterial({ color: '#000', transparent: true, opacity: 0.22 })); blob.rotation.x = -Math.PI / 2; scene.add(blob);

    // ---- goblin ordusu: parçalar tek tek InstancedMesh (yüzlerce goblin, tek çizim) ----
    const MAXE = 180, dummy = new T.Object3D(), M4 = new T.Matrix4();
    const mk = (geo, col) => { const m = new T.InstancedMesh(geo, new T.MeshLambertMaterial({ color: col }), MAXE); m.instanceMatrix.setUsage(T.DynamicDrawUsage); m.castShadow = true; m.count = 0; scene.add(m); return m; };
    const IB = mk(new T.CylinderGeometry(0.17, 0.24, 0.46, 8), '#c8323a');        // kırmızı ceket
    const IH = mk(new T.SphereGeometry(0.25, 12, 10), '#86c44f');                    // yeşil kafa
    const IHat = mk(new T.ConeGeometry(0.2, 0.36, 8), '#e8333a');                 // Noel şapkası
    const IP = mk(new T.SphereGeometry(0.08, 6, 5), '#ffffff');                     // ponpon
    const earG = new T.ConeGeometry(0.075, 0.38, 5); earG.rotateZ(Math.PI / 2);
    const IEL = mk(earG, '#86c44f'), IER = mk(earG.clone(), '#86c44f');
    const ISp = mk(new T.BoxGeometry(0.06, 0.7, 0.06), '#7a5530');                 // mızrak
    const parts = [IB, IH, IHat, IP, IEL, IER, ISp];
    const E = [];   // {x,z,hp,max,road,wi,spd,t,hit,boss,att}
    // ---- Zibo (boss) ----
    let boss = null;

    // ---- kareler (pad) ----
    const pads = [], built = [];
    function padTex(p) {
      const c = p.cv || (p.cv = document.createElement('canvas')); c.width = c.height = 256; const x = c.getContext('2d');
      x.clearRect(0, 0, 256, 256);
      x.fillStyle = 'rgba(255,255,255,.88)'; x.strokeStyle = '#2f9a3c'; x.lineWidth = 14; x.setLineDash([26, 14]);
      x.beginPath(); x.roundRect(14, 14, 228, 228, 40); x.fill(); x.stroke(); x.setLineDash([]);
      if (p.paid) { x.fillStyle = 'rgba(47,154,60,.35)'; x.beginPath(); x.roundRect(22, 22 + 212 * (1 - p.paid / p.cost), 212, 212 * p.paid / p.cost, 32); x.fill(); }
      x.fillStyle = '#e0a000'; x.beginPath(); x.arc(70, 128, 34, 0, 7); x.fill(); x.fillStyle = '#ffd84a'; x.beginPath(); x.arc(70, 124, 26, 0, 7); x.fill();
      x.fillStyle = '#2a3a1a'; x.font = '700 92px Fredoka, sans-serif'; x.textAlign = 'left'; x.textBaseline = 'middle'; x.fillText(String(p.cost - p.paid), 112, 132);
      if (!p.tex) { p.tex = new T.CanvasTexture(c); p.tex.encoding = T.sRGBEncoding; } else p.tex.needsUpdate = true;
      return p.tex;
    }
    PADS.forEach((P, i) => {
      if ((P.lv || 1) > n) return;
      const p = Object.assign({ i, paid: 0, done: false }, P);
      p.mesh = new T.Mesh(new T.PlaneGeometry(2.1, 2.1), new T.MeshBasicMaterial({ map: padTex(p), transparent: true, depthWrite: false }));
      p.mesh.rotation.x = -Math.PI / 2; p.mesh.position.set(p.x, 0.03, p.z); scene.add(p.mesh);
      p.label = document.createElement('div'); p.label.className = 'kp-plab'; p.label.textContent = tx(p.k); ui.append(p.label);
      pads.push(p);
    });
    const padOpen = p => !p.done && (p.after == null || (pads.find(q => q.i === p.after) || { done: true }).done);

    // ---- mermiler, altınlar, kıvılcımlar ----
    const shots = [], coins = [], fx = [];
    const ballG = new T.SphereGeometry(0.16, 10, 8), ballM = new T.MeshLambertMaterial({ color: '#ffffff', emissive: '#bfe6ff', emissiveIntensity: 0.4 });
    const arrowG = new T.BoxGeometry(0.05, 0.05, 0.7), arrowM = new T.MeshLambertMaterial({ color: '#5a3a1a' });
    const coinG = new T.CylinderGeometry(0.3, 0.3, 0.08, 16), coinM = new T.MeshLambertMaterial({ color: '#ffcc33', emissive: '#7a5200', emissiveIntensity: 0.35 });
    const fxG = new T.BoxGeometry(0.12, 0.12, 0.12);
    function puff(x, y, z, col, nn) { for (let i = 0; i < nn; i++) { const m = new T.Mesh(fxG, new T.MeshBasicMaterial({ color: col, transparent: true })); m.position.set(x, y, z); m.userData = { vx: rnd(-3, 3), vy: rnd(2, 5), vz: rnd(-3, 3), l: 0.7 }; scene.add(m); fx.push(m); } }
    function dropCoin(x, z, k) { for (let i = 0; i < k; i++) { const m = new T.Mesh(coinG, coinM); m.position.set(x + rnd(-0.4, 0.4), 0.4, z + rnd(-0.4, 0.4)); m.rotation.set(Math.PI / 2, 0, 0); m.userData = { vy: rnd(3, 5), t: 0, a: Math.random() * 6 }; scene.add(m); coins.push(m); } }

    // ---- durum ----
    const G = { coins: C.start, wave: 0, waveT: 4, spawnLeft: 0, spawnT: 0, keepHp: 60, keepMax: 60, over: false, won: false, t: 0, bossOut: false };
    S = { R, raf: 0, el, ui, alive: true };

    // ---- arayüz ----
    const top = document.createElement('div'); top.className = 'kp-top';
    top.innerHTML = '<div class="kp-chip">🪙 <b class="kc">0</b></div><div class="kp-wave"><b class="kw"></b><div class="kp-bar"><i class="kk"></i></div></div><button class="kp-x">⏸</button>';
    ui.append(top);
    const tip = document.createElement('div'); tip.className = 'kp-tip'; tip.textContent = tx('tip'); ui.append(tip); setTimeout(() => tip.classList.add('out'), 6000);
    const banner = document.createElement('div'); banner.className = 'kp-banner'; ui.append(banner);
    const say = (t2, cls) => { banner.textContent = t2; banner.className = 'kp-banner on ' + (cls || ''); clearTimeout(say.t); say.t = setTimeout(() => banner.classList.remove('on'), 2200); };
    const hpEl = document.createElement('div'); hpEl.className = 'kp-hp'; hpEl.innerHTML = '<i></i>'; ui.append(hpEl);
    const bossEl = document.createElement('div'); bossEl.className = 'kp-boss'; bossEl.innerHTML = '<img src="assets/zibo/png/mad.webp" alt=""><div class="kp-bar"><i></i></div>'; ui.append(bossEl);
    top.querySelector('.kp-x').onclick = () => pauseMenu();
    function hud() {
      top.querySelector('.kc').textContent = G.coins;
      top.querySelector('.kw').textContent = tx('wave') + ' ' + Math.max(1, G.wave) + '/' + C.waves;
      top.querySelector('.kk').style.width = Math.max(0, G.keepHp / G.keepMax * 100) + '%';
    }
    // joystick
    const joy = document.createElement('div'); joy.className = 'kp-joy'; joy.innerHTML = '<i></i>'; ui.append(joy);
    let J = null;
    cv.onpointerdown = e => { J = { x: e.clientX, y: e.clientY, dx: 0, dy: 0 }; joy.style.left = e.clientX + 'px'; joy.style.top = e.clientY + 'px'; joy.classList.add('on'); tip.classList.add('out'); };
    const mv = e => { if (!J) return; let dx = e.clientX - J.x, dy = e.clientY - J.y; const l = Math.hypot(dx, dy), m = 48; if (l > m) { dx *= m / l; dy *= m / l; } J.dx = dx / m; J.dy = dy / m; joy.firstChild.style.transform = 'translate(' + dx + 'px,' + dy + 'px)'; };
    const upF = () => { J = null; joy.classList.remove('on'); joy.firstChild.style.transform = ''; };
    addEventListener('pointermove', mv); addEventListener('pointerup', upF); addEventListener('pointercancel', upF);
    S.cleanup = () => { removeEventListener('pointermove', mv); removeEventListener('pointerup', upF); removeEventListener('pointercancel', upF); };

    function pauseMenu() {
      if (G.over || el.querySelector('.kp-modal')) return; G.paused = true;
      const m = document.createElement('div'); m.className = 'kp-modal';
      m.innerHTML = '<div class="kp-card"><h2>⏸</h2><button class="kp-btn go">▶</button><button class="kp-btn" data-r="1">↻ ' + tx('retry') + '</button><button class="kp-btn ghost" data-h="1">' + tx('home') + '</button></div>';
      ui.append(m);
      m.querySelector('.go').onclick = () => { m.remove(); G.paused = false; };
      m.querySelector('[data-r]').onclick = () => { m.remove(); start(el, ui.parentNode ? ui : ui, n); };
      m.querySelector('[data-h]').onclick = () => { m.remove(); stop(); ui.innerHTML = ''; titleCard(el, ui); };
    }

    // ---- inşa ----
    function build(p) {
      p.done = true; scene.remove(p.mesh); p.label.remove();
      const o = put(ARCH[p.k], p.x, p.z, p.k === 'wall' ? 3.2 : p.k === 'tower' ? 1.7 : p.k === 'mine' ? 2.2 : 2.6, p.rot || 0);
      const b = { k: p.k, x: p.x, z: p.z, o, hp: p.k === 'wall' ? 45 : 60, max: p.k === 'wall' ? 45 : 60, cd: 0, rot: p.rot || 0, road: p.road, t0: G.t, mt: 0 };
      built.push(b); o.scale.multiplyScalar(0.01); b.s = o.scale.x * 100;
      puff(p.x, 0.6, p.z, '#ffffff', 22); puff(p.x, 0.6, p.z, '#ffd84a', 10);
      CZ.audio.sfx('buy'); CZ.audio.vibrate([20, 30, 40]); say('✅ ' + tx(p.k));
    }
    // ---- dalgalar ----
    function nextWave() {
      G.wave++; G.spawnLeft = C.per(G.wave); G.spawnT = 0;
      if (G.wave === C.waves) { say(tx('boss'), 'red'); CZ.audio.sfx('wrong'); } else say(tx('waveIn').replace('{n}', G.wave));
      CZ.audio.sfx('whoosh');
    }
    function spawn(isBoss) {
      const road = Math.floor(Math.random() * roadsUsed.length), st = roadsUsed[road][0];
      const e = { x: st[0] + rnd(-1.2, 1.2), z: st[1] + rnd(-1, 1), road, wi: 1, hp: C.hp, max: C.hp, spd: C.speed * rnd(0.85, 1.15), t: Math.random() * 6, hit: 0, att: 0, off: rnd(-1.4, 1.4) };
      if (isBoss) {
        e.boss = true; e.hp = e.max = C.bossHp; e.spd = 1.6;
        boss = CZ.kk.zibo(T); boss.root.scale.setScalar(1.35); boss.root.traverse(m => { if (m.isMesh) m.castShadow = true; }); scene.add(boss.root); e.o = boss;
        bossEl.classList.add('on'); G.bossOut = true;
      }
      E.push(e);
    }
    function hurtE(e, dmg) {
      e.hp -= dmg; e.hit = 0.15;
      if (e.hp > 0) return;
      const i = E.indexOf(e); if (i >= 0) E.splice(i, 1);
      puff(e.x, 0.6, e.z, e.boss ? '#ffd84a' : '#8fcf5a', e.boss ? 40 : 9); dropCoin(e.x, e.z, e.boss ? 25 : (Math.random() < 0.55 ? 1 : 2));
      CZ.audio.sfx('crack');
      if (e.boss) { scene.remove(e.o.root); bossEl.classList.remove('on'); setTimeout(() => finish(true), 900); }
    }
    function nearestE(x, z, r) { let b = null, bd = r; for (const e of E) { const dd = Math.hypot(e.x - x, e.z - z); if (dd < bd) { bd = dd; b = e; } } return b; }
    function fire(from, e, kind, dmg) {
      const m = new T.Mesh(kind === 'arrow' ? arrowG : ballG, kind === 'arrow' ? arrowM : ballM); m.position.copy(from); scene.add(m);
      shots.push({ m, e, dmg, spd: kind === 'arrow' ? 22 : 15, kind });
    }

    // ---- bitiş ----
    function finish(won) {
      if (G.over) return; G.over = true; G.won = won;
      const stars = won ? (G.keepHp / G.keepMax > 0.8 ? 3 : G.keepHp / G.keepMax > 0.4 ? 2 : 1) : 0, reward = won ? 120 + n * 40 + stars * 30 : 20 + G.wave * 10;
      d.gold = (d.gold || 0) + reward; if (won) { d.keepLvl = n + 1; d.keepStars = d.keepStars || {}; d.keepStars[n] = Math.max(d.keepStars[n] || 0, stars); }
      CZ.state.save();
      CZ.audio.sfx(won ? 'lvlwin' : 'lvlfail'); CZ.audio.vibrate(won ? [40, 30, 40, 30, 160] : [80, 40, 80]);
      setTimeout(() => {
        const m = document.createElement('div'); m.className = 'kp-modal';
        m.innerHTML = '<div class="kp-card"><h2 class="' + (won ? '' : 'red') + '">' + (won ? tx('win') : tx('lose')) + '</h2>' +
          (won ? '<div class="kp-stars">' + [0, 1, 2].map(i => '<span class="' + (i < stars ? 'on' : '') + '" style="animation-delay:' + (0.3 + i * 0.3) + 's">⭐</span>').join('') + '</div>' : '<img class="kp-zl" src="assets/zibo/png/laugh.webp" alt="">') +
          '<p class="kp-rw">' + tx('reward') + ': +' + reward + ' 🪙</p>' +
          '<button class="kp-btn go">' + (won ? tx('next') + ' ›' : tx('retry')) + '</button><button class="kp-btn ghost">' + tx('home') + '</button></div>';
        ui.append(m);
        if (won && CZ.screens.keep.confetti) CZ.screens.keep.confetti();
        m.querySelector('.go').onclick = () => { m.remove(); stop(); titleCard(el, ui); };
        m.querySelector('.ghost').onclick = () => { m.remove(); stop(); titleCard(el, ui); };
      }, won ? 1200 : 900);
    }

    // ---- döngü ----
    const resize = () => { const w = el.clientWidth, h = el.clientHeight; R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); };
    resize(); addEventListener('resize', resize); S.resize = resize;
    const CY = 19, CZb = 15; const camP = new T.Vector3(H.x, CY, H.z + CZb);
    const tmp = new T.Vector3(), V = new T.Vector3();
    let last = performance.now();
    function proj(x, y, z) { V.set(x, y, z).project(cam); return [(V.x + 1) / 2 * el.clientWidth, (1 - V.y) / 2 * el.clientHeight, V.z < 1]; }
    function tick(now) {
      if (!S || !S.alive) return;
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      if (!G.paused && !document.hidden) step(dt);
      R.render(scene, cam); S.raf = requestAnimationFrame(tick);
    }
    function step(dt) {
      G.t += dt;
      // kahraman hareketi
      let mvx = 0, mvz = 0;
      if (J && !H.dead) { mvx = J.dx; mvz = J.dy; }
      const sp = Math.hypot(mvx, mvz);
      if (H.dead > 0) { H.dead -= dt; if (H.dead <= 0) { H.hp = H.max; H.x = KEEP.x; H.z = KEEP.z + 5; hero.setOpacity && hero.setOpacity(1); } }
      else if (sp > 0.08) { H.x = Math.max(-26, Math.min(26, H.x + mvx * 6.2 * dt)); H.z = Math.max(-20, Math.min(24, H.z + mvz * 6.2 * dt)); H.face = Math.atan2(mvx, mvz); }
      if (Math.hypot(H.x - KEEP.x, H.z - KEEP.z) < 3.4) { const a = Math.atan2(H.z - KEEP.z, H.x - KEEP.x); H.x = KEEP.x + Math.cos(a) * 3.4; H.z = KEEP.z + Math.sin(a) * 3.4; }
      // hedef ve atış
      const tgt = H.dead > 0 ? null : nearestE(H.x, H.z, 6.5);
      if (tgt) H.face = sp > 0.08 ? H.face : Math.atan2(tgt.x - H.x, tgt.z - H.z);
      H.cd -= dt; if (tgt && H.cd <= 0) { H.cd = 0.42; hero.throwNow && hero.throwNow(); fire(tmp.set(H.x, 1.1, H.z), tgt, 'ball', 1); CZ.audio.sfx('throw'); }
      hero.root.position.set(H.x, 0, H.z); hero.root.rotation.y += (((H.face - hero.root.rotation.y + Math.PI * 3) % (Math.PI * 2)) - Math.PI) * Math.min(1, dt * 12);
      hero.update(dt, { speed: sp > 0.08 ? 12 : 0, idle: sp <= 0.08 && H.dead <= 0, dead: H.dead > 0 });
      blob.position.set(H.x, 0.02, H.z);
      // can yenilenir (yakında düşman yoksa)
      if (!nearestE(H.x, H.z, 3) && H.dead <= 0) H.hp = Math.min(H.max, H.hp + dt * 3);
      // kareler: üstünde durunca altın akar
      pads.forEach(p => {
        const open = padOpen(p); p.mesh.visible = open && !p.done; p.label.style.display = open && !p.done ? '' : 'none';
        if (!open || p.done) return;
        const pp = proj(p.x, 0, p.z + 1.3); p.label.style.transform = 'translate(' + pp[0] + 'px,' + pp[1] + 'px) translate(-50%,0)';
        p.mesh.scale.setScalar(1 + 0.04 * Math.sin(G.t * 5));
        if (Math.hypot(H.x - p.x, H.z - p.z) < 1.15 && G.coins > 0 && H.dead <= 0) {
          p.ft = (p.ft || 0) - dt; if (p.ft <= 0) { p.ft = 0.045; G.coins--; p.paid++; padTex(p); if (p.paid % 3 === 0) CZ.audio.sfx('coin'); if (p.paid >= p.cost) build(p); }
        }
      });
      // binalar: kule atar, maden altın üretir, kışla (ileride asker)
      built.forEach(b => {
        if (b.s && b.o.scale.x < b.s) { const k = Math.min(1, (G.t - b.t0) / 0.45), e2 = 1 + 2.2 * Math.pow(k - 1, 3) + 1.2 * Math.pow(k - 1, 2); b.o.scale.setScalar(Math.max(0.01, b.s * e2)); if (k >= 1) { b.o.scale.setScalar(b.s); b.s = 0; } }
        if (b.hp <= 0) return;
        if (b.k === 'tower') { b.cd -= dt; const e = nearestE(b.x, b.z, 8.5); if (e && b.cd <= 0) { b.cd = 0.75; fire(tmp.set(b.x, 3.1, b.z), e, 'arrow', 2); } }
        if (b.k === 'mine') { b.mt -= dt; if (b.mt <= 0) { b.mt = 3.2; dropCoin(b.x + 1.3, b.z + 1.3, 1); } }
        if (b.k === 'barracks') { b.mt -= dt; if (b.mt <= 0) { b.mt = 1.4; const e = nearestE(b.x, b.z, 7); if (e) { hurtE(e, 1); puff(e.x, 0.8, e.z, '#ffffff', 4); } } }
      });
      // dalga zamanlayıcı
      if (!G.over) {
        if (G.spawnLeft <= 0 && E.length === 0 && G.wave < C.waves) { G.waveT -= dt; if (G.waveT <= 0) { nextWave(); G.waveT = 6; } }
        if (G.spawnLeft > 0) { G.spawnT -= dt; if (G.spawnT <= 0) { G.spawnT = Math.max(0.25, 0.9 - n * 0.03); G.spawnLeft--; spawn(false); if (G.spawnLeft === 0 && G.wave === C.waves && !G.bossOut) spawn(true); } }
      }
      // goblinler: yol boyunca yürür; duvara, kahramana, kaleye saldırır
      let hi = 0;
      for (let i = E.length - 1; i >= 0; i--) {
        const e = E[i]; e.t += dt; e.hit = Math.max(0, e.hit - dt);
        const rd = roadsUsed[e.road], wp = e.wi < rd.length ? rd[e.wi] : [KEEP.x, KEEP.z + 3.2];
        // önünde sağlam duvar var mı?
        const wall = built.find(b => b.k === 'wall' && b.hp > 0 && b.road === e.road && Math.hypot(b.x - e.x, b.z - e.z) < 1.6);
        const nearH = H.dead <= 0 && Math.hypot(H.x - e.x, H.z - e.z) < (e.boss ? 1.8 : 1.05);
        const atKeep = e.wi >= rd.length && Math.hypot(KEEP.x - e.x, KEEP.z + 3.2 - e.z) < 1.4;
        let moving = false;
        if (wall || nearH || atKeep) {
          e.att -= dt;
          if (e.att <= 0) { e.att = e.boss ? 0.9 : 1;
            if (nearH) { H.hp -= e.boss ? 4 : 1; CZ.audio.vibrate(12); if (H.hp <= 0) { H.dead = 3; H.hp = 0; puff(H.x, 0.8, H.z, '#ff6b6b', 14); } }
            else if (wall) { wall.hp -= e.boss ? 6 : 1; if (wall.hp <= 0) { puff(wall.x, 0.8, wall.z, '#c9b089', 30); scene.remove(wall.o); CZ.audio.sfx('bump'); } }
            else { G.keepHp -= e.boss ? 6 : 1; CZ.audio.sfx('hit'); if (G.keepHp <= 0) { G.keepHp = 0; finish(false); } }
          }
        } else {
          const dx = wp[0] + e.off * 0.6 - e.x, dz = wp[1] - e.z, l = Math.hypot(dx, dz);
          if (l < 0.6 && e.wi < rd.length) e.wi++;
          else if (l > 0.01) { e.x += dx / l * e.spd * dt; e.z += dz / l * e.spd * dt; e.fa = Math.atan2(dx, dz); moving = true; }
        }
        if (e.boss) { e.o.root.position.set(e.x, 0, e.z); e.o.root.rotation.y = e.fa || 0; e.o.update(dt, { running: moving, throwing: !moving }); continue; }
        // çizim
        const bob = moving ? Math.abs(Math.sin(e.t * 9)) * 0.12 : Math.abs(Math.sin(e.t * 14)) * 0.06, sw = moving ? Math.sin(e.t * 9) * 0.12 : 0, sc = e.hit > 0 ? 1.18 : 1;
        const put2 = (m, ox, oy, oz, rx, rz, s2) => { dummy.position.set(e.x, (oy + bob) * 1.05, e.z); dummy.rotation.set(rx || 0, e.fa || 0, (rz || 0) + sw); dummy.scale.setScalar(1.05 * sc * (s2 || 1)); dummy.updateMatrix(); dummy.matrix.multiply(M4.makeTranslation(ox, 0, oz)); m.setMatrixAt(hi, dummy.matrix); };
        put2(IB, 0, 0.3, 0); put2(IH, 0, 0.72, 0); put2(IHat, 0, 1.02, -0.03, -0.35); put2(IP, 0, 1.17, -0.13); put2(IEL, -0.3, 0.76, 0); put2(IER, 0.3, 0.76, 0); put2(ISp, 0.3, 0.45, 0.08, 0.25);
        hi++;
      }
      parts.forEach(m => { m.count = hi; m.instanceMatrix.needsUpdate = true; });
      // mermiler
      for (let i = shots.length - 1; i >= 0; i--) {
        const s = shots[i]; if (!E.includes(s.e)) { scene.remove(s.m); shots.splice(i, 1); continue; }
        tmp.set(s.e.x, s.e.boss ? 1.6 : 0.8, s.e.z).sub(s.m.position); const l = tmp.length();
        if (l < 0.35) { hurtE(s.e, s.dmg); puff(s.m.position.x, s.m.position.y, s.m.position.z, s.kind === 'arrow' ? '#ffd84a' : '#ffffff', 4); scene.remove(s.m); shots.splice(i, 1); continue; }
        s.m.position.addScaledVector(tmp.normalize(), Math.min(l, s.spd * dt)); s.m.lookAt(s.e.x, 0.8, s.e.z);
      }
      // altınlar: zıplar, kahramana uçar
      for (let i = coins.length - 1; i >= 0; i--) {
        const c = coins[i], u = c.userData; u.t += dt; c.rotation.set(Math.PI / 2, 0, u.a + u.t * 5);
        if (u.vy > -9 && c.position.y > 0.25) { c.position.y += u.vy * dt; u.vy -= 14 * dt; } else c.position.y = 0.25 + Math.abs(Math.sin(u.t * 3)) * 0.1;
        const dx = H.x - c.position.x, dz = H.z - c.position.z, l = Math.hypot(dx, dz);
        if (u.t > 0.4 && l < 3.6 && H.dead <= 0) { c.position.x += dx / l * Math.min(l, 14 * dt); c.position.z += dz / l * Math.min(l, 14 * dt); if (l < 0.45) { G.coins++; scene.remove(c); coins.splice(i, 1); CZ.audio.sfx('coin'); } }
      }
      // kıvılcımlar
      for (let i = fx.length - 1; i >= 0; i--) { const m = fx[i], u = m.userData; u.l -= dt; u.vy -= 12 * dt; m.position.x += u.vx * dt; m.position.y = Math.max(0.05, m.position.y + u.vy * dt); m.position.z += u.vz * dt; m.material.opacity = Math.max(0, u.l / 0.7); m.rotation.x += 0.2; if (u.l <= 0) { scene.remove(m); fx.splice(i, 1); } }
      // kamera kahramanı izler
      camP.lerp(tmp.set(H.x, CY, H.z + CZb), Math.min(1, dt * 4)); cam.position.copy(camP); cam.lookAt(camP.x, 0, camP.z - CZb + 1.5);
      sun.position.set(camP.x + 10, 26, camP.z - CZb + 10); sun.target.position.set(camP.x, 0, camP.z - CZb);
      // can çubukları
      const hp = proj(H.x, 2.1, H.z); hpEl.style.transform = 'translate(' + hp[0] + 'px,' + hp[1] + 'px) translate(-50%,-50%)'; hpEl.style.opacity = H.hp < H.max && H.dead <= 0 ? 1 : 0; hpEl.firstChild.style.width = (H.hp / H.max * 100) + '%';
      if (G.bossOut && boss) { const be = E.find(x => x.boss); if (be) bossEl.querySelector('i').style.width = (be.hp / be.max * 100) + '%'; }
      hud();
    }
    CZ.keepDbg = { G, H, pads, E, built, C, finish, spawn };
    hud();
    S.raf = requestAnimationFrame(tick);
  }

  function stop() {
    if (!S) return;
    S.alive = false; cancelAnimationFrame(S.raf); if (S.cleanup) S.cleanup(); if (S.resize) removeEventListener('resize', S.resize);
    try { S.R.dispose(); } catch (e) {}
    if (S.ui) S.ui.innerHTML = '';
    S = null;
  }
  function confetti() {
    const cols = ['#ffd95e', '#7df08a', '#ff6b6b', '#6fc3ff', '#ffffff', '#d68bff'];
    for (let i = 0; i < 60; i++) { const dd = document.createElement('i'); dd.className = 'cz-cf'; dd.style.cssText = 'left:' + (Math.random() * 100) + 'vw;background:' + cols[i % 6] + ';animation-delay:' + (Math.random() * 0.6) + 's;animation-duration:' + (1.8 + Math.random() * 1.4) + 's;--r:' + (Math.random() * 720 - 360) + 'deg;--x:' + (Math.random() * 120 - 60) + 'px'; document.body.append(dd); setTimeout(() => dd.remove(), 3800); }
  }
  return { render, leave: stop, music: 'run', confetti };
})();
