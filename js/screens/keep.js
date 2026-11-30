// ZİBO SAVUNMASI (3. oyun) — v2 (30 Kas): Kingshot reklamındaki oyun, ama gerçekten oynanır.
// Kahramanı sürükle; yerdeki altın karesinde durunca sur, kule, maden, kışla kurulur.
// Zibo'nun yüzlerce goblini yoldan nehir gibi akar, surlara yığılır; kuleler ok yağdırır.
// Ölen goblin altın düşürür; altınla yeni kareler açılır. Son dalgada Zibo'nun kendisi gelir.
CZ.screens.keep = (function () {
  const TXT = {
    tr: { title: 'ZİBO SAVUNMASI', level: 'Bölüm', wave: 'Dalga', waveIn: 'Dalga {n} geliyor!', boss: 'ZİBO GELİYOR!', win: 'KALE KURTARILDI!', lose: 'Kale düştü!', next: 'Sonraki bölüm', retry: 'Tekrar dene', home: 'Ana ekran',
      goal: 'Kaleyi {w} dalga boyunca koru, sonunda Zibo\'yu yen!', go: 'Savun!', wall: 'Sur', tower: 'Okçu kulesi', mine: 'Altın madeni', barracks: 'Kışla', tip: 'Ekranı sürükle: yürü · Altın karesinde dur: kur',
      dbl: 'Ödülü 2 katına çıkar', rev: 'Kaleyi onar, devam et', up: 'Kule', pick: 'Kahramanını seç', lock: '{n}. bölümde açılır', hn: { girl: 'Mira', elf: 'Ela', knight: 'Demir', snowkid: 'Kartopu', santa: 'Noel Dede' }, hd: { girl: 'Çift kar topu', elf: 'Çok hızlı atar', knight: 'Kılıçla çevresini biçer', snowkid: 'Üç yöne atar', santa: 'Patlayan hediye' }, reward: 'Ödül', paused: 'Duraklatıldı', resume: 'Devam', wallDown: 'Sur yıkıldı! Onar!', repair: 'Suru onar', maps: ['Yeşil Vadi', 'Sonbahar Ormanı', 'Karlı Geçit'], shop: 'Geliştir', shopT: 'Kalıcı geliştirmeler', back: 'Harita', max: 'MAKS', buy: 'Al', noGold: 'Yeterli altın yok', chapter: 'Bölüm {a}-{b}',
      uh: ['Kahraman gücü', 'Hasar +%15, can +%10'], uk: ['Kale', 'Can +25, okçular hızlanır'], ut: ['Kuleler', 'Daha hızlı ve uzağa atar'], ug: ['Hazine', 'Başlangıç altını +10, maden hızlanır'],
      bAtk: 'Dev kartopu! Halkadan kaç!', bSum: 'Zibo yardım çağırdı!', stun: 'Kule dondu!',
      t0: 'Parmağını sürükle, yürü!', t1: 'Altın karesine git ve dur: SUR kurulur!', t2: 'Goblinleri sen otomatik vurursun. Düşen altınları topla!', t3: 'Şimdi OKÇU KULESİ kur!', t4: 'Harika! Kaleyi koru, Zibo\'yu yen!',
      story: ["Hihi! Kaleni alacağım, altınların da benim olacak!", "Goblinlerim sayısız! Surların dayanamaz!", "Bu sefer kulelerini yıkacağım, hihihi!", "Grr! Yine mi sen? Ordum iki kat büyüdü!"] },
    en: { title: 'ZIBO DEFENSE', level: 'Level', wave: 'Wave', waveIn: 'Wave {n} incoming!', boss: 'ZIBO IS COMING!', win: 'KEEP SAVED!', lose: 'The keep fell!', next: 'Next level', retry: 'Try again', home: 'Home',
      goal: 'Defend the keep for {w} waves, then beat Zibo!', go: 'Defend!', wall: 'Wall', tower: 'Archer tower', mine: 'Gold mine', barracks: 'Barracks', tip: 'Drag to walk · Stand on a gold pad to build',
      dbl: 'Double the reward', rev: 'Repair the keep & continue', up: 'Tower', pick: 'Pick your hero', lock: 'Unlocks at level {n}', hn: { girl: 'Mira', elf: 'Ela', knight: 'Demir', snowkid: 'Snowball', santa: 'Santa' }, hd: { girl: 'Double snowball', elf: 'Super fast throws', knight: 'Sword sweeps around him', snowkid: 'Throws three ways', santa: 'Exploding gifts' }, reward: 'Reward', paused: 'Paused', resume: 'Resume', wallDown: 'Wall destroyed! Repair it!', repair: 'Repair wall', maps: ['Green Valley', 'Autumn Woods', 'Snowy Pass'], shop: 'Upgrade', shopT: 'Permanent upgrades', back: 'Map', max: 'MAX', buy: 'Buy', noGold: 'Not enough gold', chapter: 'Levels {a}-{b}',
      uh: ['Hero power', 'Damage +15%, health +10%'], uk: ['Keep', 'Health +25, faster archers'], ut: ['Towers', 'Shoot faster and further'], ug: ['Treasury', 'Starting gold +10, faster mine'],
      bAtk: 'Giant snowball! Dodge the ring!', bSum: 'Zibo called for help!', stun: 'Tower frozen!',
      t0: 'Drag your finger to walk!', t1: 'Walk onto the gold pad and stand: a WALL is built!', t2: 'You hit goblins automatically. Collect the gold they drop!', t3: 'Now build an ARCHER TOWER!', t4: 'Great! Defend the keep and beat Zibo!',
      story: ["Hehe! I'll take your keep and all your gold!", "My goblins are endless! Your walls won't hold!", "This time I'll smash your towers, hehehe!", "Grr! You again? My army is twice as big now!"] }
  };
  const tx = k => (TXT[CZ.i18n.current] || TXT.en)[k];
  const rnd = (a, b) => a + Math.random() * (b - a);
  let S = null;

  // ---- harita (kale kuzeyde) ----
  const KEEP = { x: 0, z: -15 };
  const ROADS = [
    [[0, 30], [-3.5, 21], [2, 12], [0, 4], [0, -5], [0, -11]],
    [[27, 15], [18, 9], [12, 2], [7, -6], [2.5, -11]]
  ];
  const ROAD_W = 3.6;
  // kareler: tür, konum, bedel, önce kurulması gereken; sur yolu keser
  const PADS = [
    { k: 'wall', x: 0, z: 4, cost: 10, road: 0, rot: 0 },
    { k: 'tower', x: -4.3, z: 6.4, cost: 15, after: 0 },
    { k: 'tower', x: 4.3, z: 6.4, cost: 20, after: 1 },
    { k: 'mine', x: 8.6, z: -11.5, cost: 25, after: 2 },
    { k: 'tower', x: -4.4, z: -1, cost: 35, after: 3 },
    { k: 'tower', x: 4.4, z: -1, cost: 40, after: 4 },
    { k: 'barracks', x: -8.5, z: -11.5, cost: 55, after: 5 },
    { k: 'wall', x: 0, z: -6, cost: 45, road: 0, rot: 0, after: 6 },
    { k: 'wall', x: 10.9, z: 0.3, cost: 20, road: 1, rot: 0.56, lv: 2, after: 0 },
    { k: 'tower', x: 16.8, z: 3.5, cost: 30, lv: 2, after: 8 },
    { k: 'tower', x: 12.5, z: -4, cost: 45, lv: 2, after: 9 }
  ];
  // 3 harita: her 3 bölümde bir değişir (Yeşil Vadi, Sonbahar Ormanı, Karlı Geçit)
  const mirP = p => Object.assign({}, p, { x: -p.x, rot: p.rot ? -p.rot : p.rot });
  const mirR = r => r.map(([x, z]) => [-x, z]);
  const PAL = [
    { g: ['#5fae3e', '#53a035', '#6cbc48', '#77c752', '#4b9530', '#86d35f'], sky: '#8fd0f0', fog: '#a8dcf2', hemi: '#5c7a4a', ui: 'linear-gradient(#8fd0f0,#5fae3e)' },
    { g: ['#8fa443', '#7f9638', '#9db04c', '#b0a84a', '#6f8a30', '#c79a3e'], sky: '#f6c88c', fog: '#f4d6ae', hemi: '#7a5c3a', ui: 'linear-gradient(#f6c88c,#8fa443)' },
    { g: ['#eef4f9', '#dde9f2', '#f8fcff', '#e4eef6', '#cddeec', '#ffffff'], sky: '#b9d6ee', fog: '#d6e8f6', hemi: '#8aa0b8', ui: 'linear-gradient(#b9d6ee,#eef4f9)' }
  ];
  function mapFor(n) {
    const mi = Math.floor((n - 1) / 3) % 3;
    if (mi === 0) return { mi, roads: ROADS, pads: PADS, nr: n >= 2 ? 2 : 1 };
    if (mi === 1) return { mi, roads: ROADS.map(mirR), pads: PADS.map(mirP), nr: 2 };
    const west = PADS.slice(8).map((q, j) => Object.assign(mirP(q), { road: q.road != null ? 2 : undefined, after: j === 0 ? 1 : 10 + j }));
    return { mi, roads: [ROADS[0], ROADS[1], mirR(ROADS[1])], pads: PADS.concat(west), nr: 3 };
  }
  // kalıcı geliştirmeler (bölümler arası altınla)
  const UPS = ['h', 'k', 't', 'g'];
  const upLv = k => ((CZ.state.data.keepUp || {})[k] || 0);
  const upCost = k => Math.round(90 * Math.pow(1.55, upLv(k)));
  // oyunun kendi sesleri (sentez; ses kapalıysa çalmaz)
  const SFX = (function () {
    const last = {};
    const go = (k, gap, f) => { const now = performance.now(); if (now - (last[k] || 0) < gap) return; last[k] = now; if (CZ.audio.synth) CZ.audio.synth(f); };
    const nz = (c, bus, nb, t0, dur, f0, f1, g, type) => { const s2 = c.createBufferSource(); s2.buffer = nb; const fl = c.createBiquadFilter(); fl.type = type || 'bandpass'; fl.frequency.setValueAtTime(f0, t0); fl.frequency.exponentialRampToValueAtTime(f1, t0 + dur); const gn = c.createGain(); gn.gain.setValueAtTime(g, t0); gn.gain.exponentialRampToValueAtTime(0.001, t0 + dur); s2.connect(fl); fl.connect(gn); gn.connect(bus); s2.start(t0); s2.stop(t0 + dur + 0.05); };
    const os = (c, bus, t0, dur, f0, f1, g, type) => { const o = c.createOscillator(); o.type = type || 'sine'; o.frequency.setValueAtTime(f0, t0); o.frequency.exponentialRampToValueAtTime(f1, t0 + dur); const gn = c.createGain(); gn.gain.setValueAtTime(0.0001, t0); gn.gain.exponentialRampToValueAtTime(g, t0 + 0.015); gn.gain.exponentialRampToValueAtTime(0.001, t0 + dur); o.connect(gn); gn.connect(bus); o.start(t0); o.stop(t0 + dur + 0.05); };
    return {
      arrow: () => go('a', 110, (c, b, nb) => nz(c, b, nb, c.currentTime, 0.12, 4200, 1400, 0.1)),
      horn: () => go('h', 600, (c, b) => { const t = c.currentTime; [0, 7, 12].forEach((st, i) => { const f = 98 * Math.pow(2, st / 12); os(c, b, t + i * 0.05, 1.2, f, f * 0.98, 0.06, 'sawtooth'); }); }),
      crumble: () => go('c', 300, (c, b, nb) => { const t = c.currentTime; nz(c, b, nb, t, 0.8, 1200, 80, 0.45, 'lowpass'); os(c, b, t, 0.5, 90, 35, 0.3, 'triangle'); }),
      roar: () => go('r', 900, (c, b, nb) => { const t = c.currentTime; os(c, b, t, 1.1, 210, 70, 0.16, 'sawtooth'); os(c, b, t, 1.1, 140, 50, 0.12, 'square'); nz(c, b, nb, t, 1, 700, 150, 0.12); }),
      thud: () => go('t', 120, (c, b, nb) => { const t = c.currentTime; os(c, b, t, 0.4, 130, 38, 0.4); nz(c, b, nb, t, 0.35, 600, 90, 0.3, 'lowpass'); }),
      hammer: () => go('m', 90, (c, b) => { const t = c.currentTime; [0, 0.11, 0.22].forEach(d2 => os(c, b, t + d2, 0.07, 1000, 650, 0.1, 'square')); }),
      splat: () => go('s', 70, (c, b, nb) => nz(c, b, nb, c.currentTime, 0.09, 2600, 700, 0.09)),
      whoosh: () => go('w', 200, (c, b, nb) => nz(c, b, nb, c.currentTime, 0.5, 300, 2400, 0.12))
    };
  })();
  const ARCH = { tower: 'building_tower_A_blue', mine: 'building_mine_yellow', barracks: 'building_barracks_blue', keep: 'building_castle_blue', wall: 'wall_straight', gate: 'building_tower_base_blue' };
  const NATURE = ['tree_single_A', 'tree_single_B', 'trees_A_medium', 'trees_B_medium', 'trees_A_large', 'rock_single_A', 'rock_single_C', 'mountain_A_grass_trees', 'hills_A_trees', 'hills_B_trees'];

  // 5 kahraman: her biri farklı oynanır; bölüm ilerledikçe açılır
  const HEROES = [
    { id: 'girl', lv: 1, cd: 0.3, dmg: 2, n: 2, r: 7.5, hp: 30, spd: 7 },
    { id: 'elf', lv: 2, cd: 0.16, dmg: 2, n: 1, r: 9, hp: 26, spd: 8.5 },
    { id: 'knight', lv: 3, cd: 0.45, dmg: 3, melee: 2.8, r: 3.2, hp: 60, spd: 6.5 },
    { id: 'snowkid', lv: 4, cd: 0.38, dmg: 2, n: 3, r: 8, hp: 30, spd: 7 },
    { id: 'santa', lv: 5, cd: 0.85, dmg: 4, bomb: 2.4, r: 9, hp: 40, spd: 6.5 }
  ];
  const heroDef = id => HEROES.find(h => h.id === id) || HEROES[0];
  function cfg(n) {
    const waves = Math.min(6, 3 + Math.floor((n - 1) / 2));
    return { n, waves, per: w => Math.round((14 + n * 4 + w * (10 + n * 0.9)) * (mapFor(n).nr === 3 ? 0.8 : 1)), hp: 2 + Math.floor((n - 1) / 5), speed: Math.min(3.4, 2.5 + n * 0.06), roads: mapFor(n).nr, bossHp: 140 + n * 55, start: 30 + (n - 1) * 20 + (mapFor(n).nr === 3 ? 50 : 0) };
  }

  function render(el) {
    el.classList.add('kp');
    const d = CZ.state.data; d.keepLvl = d.keepLvl || 1;
    el.innerHTML = '<canvas class="kp-cv"></canvas><div class="kp-ui"></div><div class="kp-load"><div class="kp-spin"></div></div>';
    const ui = el.querySelector('.kp-ui');
    CZ.runner3d.load()
      .then(() => CZ.KH.loadAll(THREE, Object.values(ARCH).concat(NATURE, ['barrel', 'crate_A_small', 'flag_blue', 'tent', 'resource_lumber'])).catch(() => null))
      .then(() => (CZ.kk && CZ.kk.needMX ? CZ.kk.needMX(HEROES.map(h => h.id).concat(['knight', 'zibo'])).catch(() => null) : null))
      .then(() => { const l = el.querySelector('.kp-load'); if (l) l.remove(); mapScreen(el, ui); });
  }

  // ---- bölüm haritası ----
  function mapScreen(el, ui, fresh) {
    stop(); ui.innerHTML = '';
    const d = CZ.state.data, top = d.keepLvl, last = Math.max(9, Math.ceil((top + 2) / 3) * 3), st = d.keepStars || {};
    const scr = document.createElement('div'); scr.className = 'kp-map';
    let h = '<div class="kp-mhead"><div class="kp-logo sm">' + tx('title') + '</div><div class="kp-chip coin">🪙 <b>' + (d.gold || 0) + '</b></div><button class="kp-btn shopb">🛠 ' + tx('shop') + '</button></div><div class="kp-mscroll">';
    for (let c = Math.ceil(last / 3) - 1; c >= 0; c--) {
      const mi = c % 3;
      h += '<div class="kp-chap m' + mi + '" style="background:' + PAL[mi].ui + '"><div class="kp-chn">' + tx('maps')[mi] + ' <small>' + tx('chapter').replace('{a}', c * 3 + 1).replace('{b}', c * 3 + 3) + '</small></div>';
      for (let k = 3; k >= 1; k--) {
        const n = c * 3 + k, cls = n < top ? 'done' : n === top ? 'cur' : 'lock', sx = [0, -60, 60, 0][k];
        h += '<button class="kp-node ' + cls + '" data-n="' + n + '" style="transform:translateX(' + sx + 'px)"><b>' + (cls === 'lock' ? '🔒' : n) + '</b><span>' + (st[n] ? '⭐'.repeat(st[n]) + '<em>' + '⭐'.repeat(3 - st[n]) + '</em>' : '') + '</span></button>';
      }
      h += '</div>';
    }
    scr.innerHTML = h + '</div>';
    ui.append(scr);
    scr.querySelectorAll('.kp-node').forEach(b => b.onclick = () => { const n = +b.dataset.n; if (n > top) { CZ.audio.sfx('wrong'); return; } CZ.audio.sfx('button'); titleCard(el, ui, n); });
    scr.querySelector('.shopb').onclick = () => { CZ.audio.sfx('button'); shop(el, ui); };
    const cur = scr.querySelector('.kp-node.cur'); if (cur) setTimeout(() => cur.scrollIntoView({ block: 'center' }), 30);
  }
  // ---- kalıcı geliştirme dükkânı ----
  function shop(el, ui) {
    const d = CZ.state.data; d.keepUp = d.keepUp || {};
    const m = document.createElement('div'); m.className = 'kp-modal';
    const draw = () => {
      m.innerHTML = '<div class="kp-card shop"><h2>' + tx('shopT') + '</h2><div class="kp-chip coin">🪙 <b>' + (d.gold || 0) + '</b></div>' +
        UPS.map(k => { const lv = upLv(k), t2 = tx('u' + k), mx = lv >= 10; return '<div class="kp-up"><div class="ic">' + { h: '⚔️', k: '🏰', t: '🏹', g: '💰' }[k] + '</div><div class="tx"><b>' + t2[0] + ' <i>' + lv + '/10</i></b><small>' + t2[1] + '</small><div class="kp-bar"><i style="width:' + lv * 10 + '%"></i></div></div><button class="kp-btn ' + (mx ? 'ghost' : (d.gold || 0) >= upCost(k) ? 'go' : 'off') + '" data-k="' + k + '">' + (mx ? tx('max') : '🪙 ' + upCost(k)) + '</button></div>'; }).join('') +
        '<button class="kp-btn ghost close">‹ ' + tx('back') + '</button></div>';
      m.querySelectorAll('[data-k]').forEach(b => b.onclick = () => {
        const k = b.dataset.k; if (upLv(k) >= 10) return;
        if ((d.gold || 0) < upCost(k)) { CZ.audio.sfx('wrong'); CZ.ui.toast && CZ.ui.toast(tx('noGold')); return; }
        d.gold -= upCost(k); d.keepUp[k] = upLv(k) + 1; CZ.state.save(); CZ.audio.sfx('power'); CZ.audio.vibrate([20, 30, 40]); draw();
        const r = m.querySelector('[data-k="' + k + '"]'); if (r) r.closest('.kp-up').classList.add('pop');
      });
      m.querySelector('.close').onclick = () => { m.remove(); mapScreen(el, ui); };
    };
    draw(); ui.append(m);
  }
  function titleCard(el, ui, n) {
    stop();
    n = n || CZ.state.data.keepLvl; const C = cfg(n);
    ui.innerHTML = '';
    const card = document.createElement('div'); card.className = 'kp-modal';
    card.innerHTML = '<div class="kp-card"><button class="kp-back">‹ ' + tx('back') + '</button><div class="kp-logo">' + tx('title') + '</div><div class="kp-lv">' + tx('maps')[Math.floor((n - 1) / 3) % 3] + ' · ' + tx('level') + ' ' + n + '</div>' +
      '<div class="kp-say"><img src="assets/zibo/png/laugh.webp" alt=""><p><b>Zibo</b>' + tx('story')[(n - 1) % 4] + '</p></div>' +
      '<p class="kp-goal">' + tx('goal').replace('{w}', C.waves) + '</p><div class="kp-pick"><b>' + tx('pick') + '</b><div class="kp-hs"></div><p class="kp-hd"></p></div><button class="kp-btn go">' + tx('go') + '</button></div>';
    ui.append(card);
    const dd = CZ.state.data; if (!HEROES.some(h => h.id === dd.keepHero && h.lv <= n)) dd.keepHero = 'girl';
    const hs = card.querySelector('.kp-hs'), hdEl = card.querySelector('.kp-hd');
    const sel = () => { hs.querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.id === dd.keepHero)); hdEl.textContent = tx('hn')[dd.keepHero] + ' · ' + tx('hd')[dd.keepHero]; };
    HEROES.forEach(h => {
      const b = document.createElement('button'); b.dataset.id = h.id; const open = h.lv <= n;
      let src = ''; try { src = CZ.kk.portrait(h.id, 'front'); } catch (e) {}
      b.innerHTML = '<img src="' + (src || 'assets/chars/' + h.id + '_front.webp') + '" alt="">' + (open ? '' : '<i>🔒' + h.lv + '</i>');
      if (!open) b.classList.add('lock');
      b.onclick = () => { if (!open) { hdEl.textContent = tx('lock').replace('{n}', h.lv); CZ.audio.sfx('wrong'); return; } dd.keepHero = h.id; CZ.state.save(); CZ.audio.sfx('button'); sel(); };
      hs.append(b);
    });
    sel();
    card.querySelector('.go').onclick = () => { CZ.audio.sfx('button'); card.remove(); start(el, ui, n); };
    card.querySelector('.kp-back').onclick = () => { CZ.audio.sfx('button'); mapScreen(el, ui); };
  }

  // =============================================================
  function start(el, ui, n) {
    stop();
    const T = THREE, C = cfg(n), cv = el.querySelector('.kp-cv'), d = CZ.state.data, MP = mapFor(n), P = PAL[MP.mi], ROADS_ = MP.roads, PADS_ = MP.pads;
    const U = { h: upLv('h'), k: upLv('k'), t: upLv('t'), g: upLv('g') };
    const R = new T.WebGLRenderer({ canvas: cv, antialias: true }); R.setPixelRatio(Math.min(devicePixelRatio || 1, 1.75)); R.outputEncoding = T.sRGBEncoding;
    R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap;
    const scene = new T.Scene(); scene.background = new T.Color(P.sky); scene.fog = new T.Fog(P.fog, 55, 110);
    const cam = new T.PerspectiveCamera(48, 1, 0.1, 220);
    scene.add(new T.HemisphereLight('#f2fbff', P.hemi, 0.62));
    const sun = new T.DirectionalLight('#fff1d6', 1.15); sun.position.set(12, 30, 14); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
    Object.assign(sun.shadow.camera, { left: -26, right: 26, top: 26, bottom: -26, near: 1, far: 90 }); sun.shadow.bias = -0.0005; scene.add(sun, sun.target);

    // ---- doku: KayKit orijinal renkleri (yeşil ağaç, gri taş) ----
    const tl = new T.TextureLoader(), kTex = tl.load('assets/3d/kh/hexagons_medieval.png', tx3 => { if (!MP.mi) return;
      // haritaya göre yaprak rengi: sonbahar turuncu-kırmızı, kar beyaz
      const im = tx3.image, c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const x = c.getContext('2d'); x.drawImage(im, 0, 0); const D = x.getImageData(0, 0, c.width, c.height), a = D.data;
      for (let i = 0; i < a.length; i += 4) { const r = a[i], g = a[i + 1], b = a[i + 2]; if (g > r * 1.08 && g > b * 1.08) { const l = (r + g + b) / 3; if (MP.mi === 1) { const w = ((i >> 2) * 7919 % 3); a[i] = Math.min(255, l * (w ? 1.75 : 1.5) + 30); a[i + 1] = l * (w === 1 ? 0.95 : 0.55); a[i + 2] = l * 0.25; } else { a[i] = Math.min(255, l * 0.55 + 135); a[i + 1] = Math.min(255, l * 0.6 + 140); a[i + 2] = Math.min(255, l * 0.6 + 155); } } }
      x.putImageData(D, 0, 0); tx3.image = c; tx3.needsUpdate = true; }); kTex.flipY = false; kTex.encoding = T.sRGBEncoding; kTex.magFilter = T.NearestFilter;
    const kMat = new T.MeshLambertMaterial({ map: kTex }); 

    // ---- zemin: canlı çimen (tekrarlayan doku) ----
    const grass = document.createElement('canvas'); grass.width = grass.height = 256; const gx = grass.getContext('2d');
    gx.fillStyle = P.g[0]; gx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 2600; i++) { const v = Math.random(); gx.fillStyle = v < 0.33 ? P.g[1] : v < 0.66 ? P.g[2] : P.g[3]; gx.fillRect(Math.random() * 256, Math.random() * 256, 2 + Math.random() * 3, 2 + Math.random() * 3); }
    for (let i = 0; i < 160; i++) { const x = Math.random() * 256, y = Math.random() * 256; gx.strokeStyle = Math.random() < 0.5 ? P.g[4] : P.g[5]; gx.lineWidth = 1.5; gx.beginPath(); gx.moveTo(x, y); gx.lineTo(x + rnd(-2, 2), y - rnd(4, 8)); gx.stroke(); }
    const gTex = new T.CanvasTexture(grass); gTex.wrapS = gTex.wrapT = T.RepeatWrapping; gTex.repeat.set(26, 26); gTex.encoding = T.sRGBEncoding; gTex.anisotropy = 8;
    const ground = new T.Mesh(new T.PlaneGeometry(160, 160), new T.MeshLambertMaterial({ map: gTex })); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);

    // ---- yollar: yumuşak eğri şerit (toprak + kenar) ----
    const roadsUsed = ROADS_.slice(0, C.roads), curves = [];
    const dirt = document.createElement('canvas'); dirt.width = 128; dirt.height = 128; const dx2 = dirt.getContext('2d');
    dx2.fillStyle = MP.mi === 2 ? '#cfc6bb' : '#d8b884'; dx2.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 900; i++) { dx2.fillStyle = Math.random() < 0.5 ? '#cdac76' : '#e3c799'; dx2.fillRect(Math.random() * 128, Math.random() * 128, 2, 2); }
    for (let i = 0; i < 24; i++) { dx2.fillStyle = '#b89462'; dx2.beginPath(); dx2.arc(Math.random() * 128, Math.random() * 128, 1.5 + Math.random() * 2.5, 0, 7); dx2.fill(); }
    const dTex = new T.CanvasTexture(dirt); dTex.wrapS = dTex.wrapT = T.RepeatWrapping; dTex.encoding = T.sRGBEncoding;
    function ribbon(pts, w, mat, y) {
      const N = pts.length, pos = [], uv = [], idx = [];
      let acc = 0;
      for (let i = 0; i < N; i++) {
        const a = pts[Math.max(0, i - 1)], b = pts[Math.min(N - 1, i + 1)], tx2 = b.x - a.x, tz = b.z - a.z, l = Math.hypot(tx2, tz) || 1, nx = -tz / l, nz = tx2 / l;
        if (i) acc += pts[i].distanceTo(pts[i - 1]);
        pos.push(pts[i].x + nx * w / 2, y, pts[i].z + nz * w / 2, pts[i].x - nx * w / 2, y, pts[i].z - nz * w / 2);
        uv.push(0, acc / 3, 1, acc / 3);
        if (i) { const k = i * 2; idx.push(k - 2, k, k - 1, k - 1, k, k + 1); }
      }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
      const m = new T.Mesh(g, mat); m.receiveShadow = true; scene.add(m); return m;
    }
    const edgeM = new T.MeshLambertMaterial({ color: '#8a6a42', side: T.DoubleSide }); edgeM.color.convertSRGBToLinear(); const roadM = new T.MeshLambertMaterial({ map: dTex, side: T.DoubleSide });
    roadsUsed.forEach(rd => {
      const cu = new T.CatmullRomCurve3(rd.map(([x, z]) => new T.Vector3(x, 0, z)).concat([new T.Vector3(KEEP.x, 0, KEEP.z + 2)]), false, 'catmullrom', 0.3);
      curves.push(cu); const pts = cu.getSpacedPoints(160);
      ribbon(pts, ROAD_W + 0.7, edgeM, 0.015); ribbon(pts, ROAD_W, roadM, 0.03);
    });
    const plaza = new T.Mesh(new T.CircleGeometry(5.6, 40), new T.MeshLambertMaterial({ map: dTex })); plaza.rotation.x = -Math.PI / 2; plaza.position.set(KEEP.x, 0.035, KEEP.z + 0.5); plaza.receiveShadow = true; scene.add(plaza);

    const natural = [];
    const put = (name, x, z, w, r, nat) => {
      const o = CZ.KH.get(name, w); if (!o) return null; o.position.set(x, 0, z); o.rotation.y = r || 0;
      if (nat) { natural.push(o); return o; }
      o.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
      scene.add(o); return o;
    };
    // ağaç/kaya/dağlar tek parça: yüzlerce çizim yerine 1 çizim (telefonda akıcılık)
    function mergeNatural() {
      const pos = [], nor = [], uv = [], v = new T.Vector3(), nm = new T.Matrix3();
      natural.forEach(o => { o.updateMatrixWorld(true); o.traverse(m => {
        if (!m.isMesh) return; let g = m.geometry; if (g.index) g = g.toNonIndexed();
        const P2 = g.attributes.position, N2 = g.attributes.normal, UV = g.attributes.uv; nm.getNormalMatrix(m.matrixWorld);
        for (let i = 0; i < P2.count; i++) { v.fromBufferAttribute(P2, i).applyMatrix4(m.matrixWorld); pos.push(v.x, v.y, v.z); if (N2) { v.fromBufferAttribute(N2, i).applyMatrix3(nm).normalize(); nor.push(v.x, v.y, v.z); } else nor.push(0, 1, 0); if (UV) uv.push(UV.getX(i), UV.getY(i)); else uv.push(0, 0); }
      }); });
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
      const m = new T.Mesh(g, kMat); m.castShadow = true; m.receiveShadow = true; m.matrixAutoUpdate = false; scene.add(m);
    }
    const roadPts = curves.map(cu => cu.getSpacedPoints(80));
    const onRoad = (x, z, pad) => roadPts.some(ps => ps.some(p => Math.hypot(p.x - x, p.z - z) < ROAD_W / 2 + pad));
    const nearPad = (x, z) => PADS_.some(p => Math.hypot(p.x - x, p.z - z) < 3.4 || (p.k === 'tower' && Math.hypot(p.x + Math.sign(p.x || 1) * 2.7 - x, p.z - z) < 2.6)) || Math.hypot(x - KEEP.x, z - KEEP.z) < 7.5;
    [['mountain_A_grass_trees', -30, -34, 22], ['hills_A_trees', 30, -30, 18], ['hills_B_trees', -34, 6, 16], ['mountain_A_grass_trees', 36, 24, 20], ['hills_A_trees', -30, 34, 16]].forEach(a => put(a[0], a[1], a[2], a[3], 0, true));
    for (let i = 0; i < 230; i++) {
      const x = rnd(-30, 30), z = rnd(-28, 36); if (Math.abs(x) < 9 && z > -12 && z < 10 && Math.random() < 0.75) continue;
      if (onRoad(x, z, 1.4) || nearPad(x, z)) continue;
      put(['tree_single_A', 'tree_single_B', 'trees_A_medium', 'trees_B_medium', 'trees_A_large'][i % 5], x, z, rnd(1.2, 2.4), rnd(0, 6), true);
    }
    for (let i = 0; i < 26; i++) { const x = rnd(-22, 22), z = rnd(-20, 30); if (onRoad(x, z, 0.8) || nearPad(x, z)) continue; put(i % 2 ? 'rock_single_A' : 'rock_single_C', x, z, rnd(0.5, 1.1), rnd(0, 6), true); }
    put(ARCH.keep, KEEP.x, KEEP.z - 1.5, 7, Math.PI);
    [[-4.2, 2.4], [4.2, 2.4]].forEach(([x, z]) => put('flag_blue', KEEP.x + x, KEEP.z + z, 0.9));
    put('barrel', KEEP.x + 3.8, KEEP.z + 4, 0.5); put('crate_A_small', KEEP.x - 3.9, KEEP.z + 4.2, 0.6); put('tent', KEEP.x - 13, KEEP.z - 2, 1.6, 0.4); put('resource_lumber', KEEP.x + 12.5, KEEP.z - 2.5, 1);
    mergeNatural();

    // ---- kahraman ----
    const HD = Object.assign({}, heroDef(d.keepHero)); HD.dmg *= 1 + 0.15 * U.h; HD.hp = Math.round(HD.hp * (1 + 0.1 * U.h)); const hero = CZ.kk.hero(T, HD.id); hero.root.scale.setScalar(2.8); hero.root.traverse(m => { if (m.isMesh) m.castShadow = true; }); scene.add(hero.root);
    const H = { x: 0, z: -9, hp: HD.hp, max: HD.hp, cd: 0, dead: 0, face: Math.PI };
    const ring = new T.Mesh(new T.RingGeometry(0.85, 1.05, 32), new T.MeshBasicMaterial({ color: '#ffe27a', transparent: true, opacity: 0.85 })); ring.rotation.x = -Math.PI / 2; scene.add(ring);

    // ---- goblin ordusu (InstancedMesh) ----
    const MAXE = 700, dummy = new T.Object3D(), M4 = new T.Matrix4();
    const mk = (geo, col) => { const mm = new T.MeshLambertMaterial({ color: col }); mm.color.convertSRGBToLinear(); const m = new T.InstancedMesh(geo, mm, MAXE); m.instanceMatrix.setUsage(T.DynamicDrawUsage); m.castShadow = true; m.count = 0; m.frustumCulled = false; scene.add(m); return m; };
    const earG = new T.ConeGeometry(0.075, 0.38, 5); earG.rotateZ(Math.PI / 2);
    const IB = mk(new T.CylinderGeometry(0.17, 0.24, 0.46, 7), '#d1323a'), IH = mk(new T.SphereGeometry(0.25, 10, 8), '#86c44f'), IHat = mk(new T.ConeGeometry(0.2, 0.36, 7), '#e8333a'),
      IP = mk(new T.SphereGeometry(0.08, 6, 5), '#ffffff'), IEL = mk(earG, '#86c44f'), IER = mk(earG.clone(), '#86c44f'), ISp = mk(new T.BoxGeometry(0.06, 0.7, 0.06), '#6a4a2a');
    const parts = [IB, IH, IHat, IP, IEL, IER, ISp];
    const E = [];
    let boss = null;

    // ---- kareler ----
    const pads = [], built = [];
    function padTex(p) {
      const c = p.cv || (p.cv = document.createElement('canvas')); c.width = c.height = 256; const x = c.getContext('2d');
      x.clearRect(0, 0, 256, 256);
      x.fillStyle = 'rgba(255,255,255,.92)'; x.strokeStyle = '#2f9a3c'; x.lineWidth = 16; x.setLineDash([28, 16]);
      x.beginPath(); x.roundRect(12, 12, 232, 232, 44); x.fill(); x.stroke(); x.setLineDash([]);
      if (p.paid) { x.fillStyle = 'rgba(47,154,60,.4)'; const h = 216 * p.paid / p.cost; x.beginPath(); x.roundRect(20, 236 - h, 216, h, 34); x.fill(); }
      x.fillStyle = '#c98a00'; x.beginPath(); x.arc(72, 128, 36, 0, 7); x.fill(); x.fillStyle = '#ffd84a'; x.beginPath(); x.arc(72, 124, 28, 0, 7); x.fill();
      x.fillStyle = '#2a3a1a'; x.font = '700 96px Fredoka, sans-serif'; x.textAlign = 'left'; x.textBaseline = 'middle'; x.fillText(String(p.cost - p.paid), 116, 132);
      if (!p.tex) { p.tex = new T.CanvasTexture(c); p.tex.encoding = T.sRGBEncoding; } else p.tex.needsUpdate = true;
      return p.tex;
    }
    function addPad(p) {
      p.mesh = new T.Mesh(new T.PlaneGeometry(p.k === 'up' ? 2.2 : 2.8, p.k === 'up' ? 2.2 : 2.8), new T.MeshBasicMaterial({ map: padTex(p), transparent: true, depthWrite: false }));
      p.mesh.rotation.x = -Math.PI / 2; p.mesh.rotation.z = Math.PI; p.mesh.position.set(p.x, 0.06, p.z); scene.add(p.mesh);
      p.label = document.createElement('div'); p.label.className = 'kp-plab' + (p.k === 'up' ? ' up' : ''); p.label.textContent = p.k === 'up' ? tx('up') + ' ⭐' + (p.b.lv + 1) : tx(p.k); ui.append(p.label);
      pads.push(p);
    }
    PADS_.forEach((P0, i) => {
      if ((P0.lv || 1) > n || (P0.road != null && P0.road >= C.roads)) return;
      addPad(Object.assign({ i, paid: 0, done: false }, P0));
    });
    // rehber sırası: yan yolların suru ilk iki kuleden hemen sonra (oyuncu yolu açık bırakmasın)
    pads.forEach(p => { p.pr = p.k === 'wall' && p.road > 0 ? 2.5 + p.road * 0.1 : p.i; }); pads.sort((a, b) => a.pr - b.pr);
    const padOpen = p => !p.done && (p.after == null || !pads.find(q => q.i === p.after) || pads.find(q => q.i === p.after).done);
    const arrow = new T.Mesh(new T.ConeGeometry(0.45, 0.9, 4), new T.MeshLambertMaterial({ color: '#ffd23f', emissive: '#a06a00', emissiveIntensity: 0.4 })); arrow.rotation.x = Math.PI; scene.add(arrow);

    // ---- parçacık havuzu ----
    const fxG = new T.BoxGeometry(0.14, 0.14, 0.14), fxM = {}, fx = [];
    const fm = c => fxM[c] || (fxM[c] = new T.MeshBasicMaterial({ color: c }));
    function puff(x, y, z, col, nn, sp) { for (let i = 0; i < nn; i++) { if (fx.length > 260) break; const m = new T.Mesh(fxG, fm(col)); m.position.set(x, y, z); const s = sp || 4; m.userData = { vx: rnd(-s, s), vy: rnd(2, 6), vz: rnd(-s, s), l: rnd(0.4, 0.8), l0: 0.8 }; scene.add(m); fx.push(m); } }
    const shots = [];
    const ballG = new T.SphereGeometry(0.2, 10, 8), ballM = new T.MeshLambertMaterial({ color: '#ffffff', emissive: '#cfeeff', emissiveIntensity: 0.6 });
    const arrowG = new T.BoxGeometry(0.11, 0.11, 1.1), arrowM = new T.MeshBasicMaterial({ color: '#fff4c2' });
    const giftG = new T.BoxGeometry(0.5, 0.5, 0.5), giftM = new T.MeshLambertMaterial({ color: '#e8333a', emissive: '#601010', emissiveIntensity: 0.3 });
    function fire(fx0, fy, fz, e, kind, dmg) { const m = new T.Mesh(kind === 'arrow' ? arrowG : kind === 'gift' ? giftG : ballG, kind === 'arrow' ? arrowM : kind === 'gift' ? giftM : ballM); m.position.set(fx0, fy, fz); scene.add(m); shots.push({ m, e, dmg, spd: kind === 'arrow' ? 30 : kind === 'gift' ? 16 : 20, kind }); }
    const coins = [];
    const coinG = new T.CylinderGeometry(0.3, 0.3, 0.09, 16), coinM = new T.MeshLambertMaterial({ color: '#ffcc33', emissive: '#8a5c00', emissiveIntensity: 0.35 });
    function dropCoin(x, z, k) { for (let i = 0; i < k; i++) { if (coins.length > 140) { coins[i % coins.length].userData.v++; continue; } const m = new T.Mesh(coinG, coinM); m.position.set(x + rnd(-0.4, 0.4), 0.5, z + rnd(-0.4, 0.4)); m.castShadow = true; m.userData = { vy: rnd(3, 6), t: 0, a: Math.random() * 6, v: 1 }; scene.add(m); coins.push(m); } }
    const allies = [];

    const G = { coins: C.start + U.g * 10, wave: 0, waveT: 7, spawnLeft: 0, spawnT: 0, burst: 0, keepHp: 150 + U.k * 25, keepMax: 150 + U.k * 25, keepCd: 0, tut: !d.keepTut && n === 1 ? 0 : -1, moved: 0, lowQ: 0, fpsN: 0, fpsT: 0, over: false, t: 0, bossOut: false, killed: 0, waveTotal: 1, paused: false };
    S = { R, raf: 0, el, ui, alive: true };

    // ---- arayüz ----
    const top = document.createElement('div'); top.className = 'kp-top';
    top.innerHTML = '<div class="kp-chip coin">🪙 <b class="kc">0</b></div><div class="kp-wave"><b class="kw"></b><div class="kp-bar wv"><i class="kwp"></i></div></div><div class="kp-chip keep">🏰<div class="kp-bar kh"><i class="kk"></i></div></div><button class="kp-x">II</button>';
    ui.append(top);
    const tip = document.createElement('div'); tip.className = 'kp-tip'; tip.textContent = tx('tip'); ui.append(tip); setTimeout(() => tip.classList.add('out'), 6500);
    const banner = document.createElement('div'); banner.className = 'kp-banner'; ui.append(banner);
    const say = (t2, cls) => { banner.textContent = t2; banner.className = 'kp-banner on ' + (cls || ''); clearTimeout(say.t); say.t = setTimeout(() => banner.classList.remove('on'), 2300); };
    const hpEl = document.createElement('div'); hpEl.className = 'kp-hp'; hpEl.innerHTML = '<i></i>'; ui.append(hpEl);
    const bossEl = document.createElement('div'); bossEl.className = 'kp-boss'; bossEl.innerHTML = '<img src="assets/zibo/png/mad.webp" alt=""><div class="kp-bar"><i></i></div>'; ui.append(bossEl);
    const offArrow = document.createElement('div'); offArrow.className = 'kp-off'; offArrow.textContent = '➤'; ui.append(offArrow);
    top.querySelector('.kp-x').onclick = () => pauseMenu();
    const coinChip = top.querySelector('.coin');
    function hud() {
      top.querySelector('.kc').textContent = G.coins;
      top.querySelector('.kw').textContent = tx('wave') + ' ' + Math.max(1, G.wave) + '/' + C.waves;
      top.querySelector('.kwp').style.width = (G.wave ? Math.min(100, G.killed / G.waveTotal * 100) : 0) + '%';
      top.querySelector('.kk').style.width = Math.max(0, G.keepHp / G.keepMax * 100) + '%';
    }
    let lastFly = 0;
    function coinToUi(x, z) {
      const now = performance.now(); if (now - lastFly < 70) return; lastFly = now;
      const a = proj(x, 0.6, z), b = coinChip.getBoundingClientRect(), r = el.getBoundingClientRect();
      const c = document.createElement('i'); c.className = 'kp-cfly'; c.textContent = '🪙'; c.style.left = (a[0] - 12) + 'px'; c.style.top = (a[1] - 12) + 'px'; ui.append(c);
      requestAnimationFrame(() => { c.style.transform = 'translate(' + (b.left - r.left + 8 - a[0]) + 'px,' + (b.top - r.top + 4 - a[1]) + 'px) scale(.7)'; });
      setTimeout(() => { c.remove(); coinChip.classList.remove('bump'); void coinChip.offsetWidth; coinChip.classList.add('bump'); }, 520);
    }
    const joy = document.createElement('div'); joy.className = 'kp-joy'; joy.innerHTML = '<i></i>'; ui.append(joy);
    let J = null;
    cv.onpointerdown = e => { const r = el.getBoundingClientRect(); J = { x: e.clientX, y: e.clientY, dx: 0, dy: 0 }; joy.style.left = (e.clientX - r.left) + 'px'; joy.style.top = (e.clientY - r.top) + 'px'; joy.classList.add('on'); tip.classList.add('out'); };
    const mv = e => { if (!J) return; let dx = e.clientX - J.x, dy = e.clientY - J.y; const l = Math.hypot(dx, dy), m = 50; if (l > m) { dx *= m / l; dy *= m / l; } J.dx = dx / m; J.dy = dy / m; joy.firstChild.style.transform = 'translate(' + dx + 'px,' + dy + 'px)'; };
    const upF = () => { J = null; joy.classList.remove('on'); joy.firstChild.style.transform = ''; };
    addEventListener('pointermove', mv); addEventListener('pointerup', upF); addEventListener('pointercancel', upF);
    S.cleanup = () => { removeEventListener('pointermove', mv); removeEventListener('pointerup', upF); removeEventListener('pointercancel', upF); };

    function pauseMenu() {
      if (G.over || ui.querySelector('.kp-modal')) return; G.paused = true;
      const m = document.createElement('div'); m.className = 'kp-modal';
      m.innerHTML = '<div class="kp-card"><h2>' + tx('paused') + '</h2><button class="kp-btn go">▶ ' + tx('resume') + '</button><button class="kp-btn" data-r="1">↻ ' + tx('retry') + '</button><button class="kp-btn ghost" data-h="1">' + tx('home') + '</button></div>';
      ui.append(m);
      m.querySelector('.go').onclick = () => { m.remove(); G.paused = false; };
      m.querySelector('[data-r]').onclick = () => { m.remove(); start(el, ui, n); };
      m.querySelector('[data-h]').onclick = () => { m.remove(); mapScreen(el, ui); };
    }

    function build(p) {
      p.done = true; scene.remove(p.mesh); p.label.remove();
      if (p.k === 'up') {
        const b = p.b; b.lv++; b.dmg++; b.rate *= 0.75; b.objs.forEach(o => { o.userData.s *= 1.14; o.scale.setScalar(o.userData.s); });
        puff(b.x, 3, b.z, '#ffd84a', 24, 5); CZ.audio.sfx('power'); CZ.audio.vibrate([20, 30, 40]); say('⭐ ' + tx('up') + ' ' + b.lv);
        pads.splice(pads.indexOf(p), 1);
        if (b.lv < 3) addPad({ k: 'up', b, x: p.x, z: p.z, cost: 40 * b.lv, paid: 0, done: false });
        return;
      }
      const b = { lv: 1, dmg: 1 + U.t * 0.1, rate: 0.3 * Math.pow(0.95, U.t), stun: 0, pad: p, bar: null, k: p.k, x: p.x, z: p.z, hp: 60, max: 60, cd: 0, road: p.road, t0: G.t, mt: 1, objs: [] };
      if (p.k === 'wall') {
        b.hp = b.max = 160 + n * 30; b.bar = document.createElement('div'); b.bar.className = 'kp-hp wall'; b.bar.innerHTML = '<i></i>'; ui.append(b.bar);
        const dirx = Math.cos(p.rot || 0), dirz = -Math.sin(p.rot || 0);
        for (let k = -1; k <= 1; k++) { const o = put(ARCH.wall, p.x + dirx * k * 1.9, p.z + dirz * k * 1.9, 2.0, p.rot || 0); if (o) b.objs.push(o); }
        [-1, 1].forEach(s => { const o = put(ARCH.gate, p.x + dirx * s * 3.3, p.z + dirz * s * 3.3, 1.3, p.rot || 0); if (o) b.objs.push(o); });
      } else {
        const o = put(ARCH[p.k], p.x, p.z, p.k === 'tower' ? 1.9 : p.k === 'mine' ? 2.6 : 3, p.k === 'mine' ? -0.6 : p.k === 'barracks' ? 0.5 : 0);
        if (o) b.objs.push(o);
      }
      b.objs.forEach(o => { o.userData.s = o.scale.x; o.scale.multiplyScalar(0.01); });
      built.push(b);
      if (p.k === 'tower') addPad({ k: 'up', b, x: p.x + Math.sign(p.x || 1) * 2.7, z: p.z, cost: 30, paid: 0, done: false });
      puff(p.x, 0.6, p.z, '#ffffff', 26, 5); puff(p.x, 0.6, p.z, '#ffd84a', 12, 5);
      CZ.audio.sfx('buy'); SFX.hammer(); CZ.audio.vibrate([20, 30, 40]); say('✅ ' + tx(p.k)); tutEv(p.k);
    }
    function nextWave() {
      G.wave++; G.spawnLeft = C.per(G.wave); G.waveTotal = G.spawnLeft + (G.wave === C.waves ? 1 : 0); G.killed = 0; G.spawnT = 0; G.burst = 0;
      if (G.wave === C.waves) { say(tx('boss'), 'red'); CZ.audio.sfx('wrong'); } else say(tx('waveIn').replace('{n}', G.wave));
      SFX.horn();
    }
    function spawn(isBoss) {
      const road = isBoss ? 0 : Math.floor(Math.random() * roadsUsed.length);
      const big = !isBoss && n >= 2 && G.burst % 7 === 3;
      const e = { big, road, u: 0, lane: rnd(-1, 1), hp: C.hp * (big ? 5 : 1), max: C.hp * (big ? 5 : 1), spd: C.speed * rnd(0.88, 1.12), t: Math.random() * 6, hit: 0, att: 0, x: 0, z: 0, len: curves[road].getLength() };
      if (big) e.spd *= 0.75;
      if (isBoss) {
        e.boss = true; e.hp = e.max = C.bossHp; e.spd = 2.3; e.lane = 0;
        boss = CZ.kk.zibo(T); boss.root.scale.setScalar(3.6); boss.root.traverse(m => { if (m.isMesh) m.castShadow = true; }); scene.add(boss.root); e.o = boss;
        bossEl.classList.add('on'); G.bossOut = true; G.camF = 3.2; e.u = 0.12; e.sk = 3.5; e.sm = 8; SFX.roar(); CZ.audio.vibrate([80, 40, 120]);
      }
      E.push(e);
    }
    function hurtE(e, dmg) {
      e.hp -= dmg; e.hit = 0.12;
      if (e.hp > 0) return;
      const i = E.indexOf(e); if (i < 0) return; E.splice(i, 1); G.killed++;
      puff(e.x, 0.6, e.z, e.boss ? '#ffd84a' : '#86c44f', e.boss ? 50 : 4, e.boss ? 7 : 3); if (!e.boss) puff(e.x, 0.6, e.z, '#d1323a', 2, 3);
      if (e.boss) dropCoin(e.x, e.z, 30); else if (e.big) dropCoin(e.x, e.z, 4); else if (Math.random() < 0.5) dropCoin(e.x, e.z, 1);
      if (e.boss || e.big) CZ.audio.sfx('crack'); else SFX.splat();
      if (e.boss) { scene.remove(e.o.root); bossEl.classList.remove('on'); setTimeout(() => finish(true), 1000); }
    }
    function nearestE(x, z, r, skipBoss) { let b = null, bd = r; for (const e of E) { if (skipBoss && e.boss) continue; if (Math.abs(e.x - x) > bd || Math.abs(e.z - z) > bd) continue; const t2 = Math.hypot(e.x - x, e.z - z); if (t2 < bd) { bd = t2; b = e; } } return b; }

    function finish(won) {
      if (G.over) return; G.over = true;
      const stars = won ? (G.keepHp / G.keepMax > 0.9 ? 3 : G.keepHp / G.keepMax > 0.5 ? 2 : 1) : 0, reward = won ? 120 + n * 40 + stars * 30 : 20 + G.wave * 10;
      d.gold = (d.gold || 0) + reward; if (won) { d.keepLvl = Math.max(d.keepLvl, n + 1); d.keepStars = d.keepStars || {}; d.keepStars[n] = Math.max(d.keepStars[n] || 0, stars); }
      CZ.state.save();
      CZ.audio.sfx(won ? 'lvlwin' : 'lvlfail'); CZ.audio.vibrate(won ? [40, 30, 40, 30, 160] : [80, 40, 80]);
      setTimeout(() => {
        const m = document.createElement('div'); m.className = 'kp-modal';
        m.innerHTML = '<div class="kp-card"><h2 class="' + (won ? '' : 'red') + '">' + (won ? tx('win') : tx('lose')) + '</h2>' +
          (won ? '<div class="kp-stars">' + [0, 1, 2].map(i => '<span class="' + (i < stars ? 'on' : '') + '" style="animation-delay:' + (0.3 + i * 0.3) + 's">⭐</span>').join('') + '</div>' : '<img class="kp-zl" src="assets/zibo/png/laugh.webp" alt="">') +
          '<p class="kp-rw">' + tx('reward') + ': +<b class="kp-rv">' + reward + '</b> 🪙</p>' +
          (won ? '<button class="kp-btn ad">📺 ' + tx('dbl') + '</button>' : (G.revived ? '' : '<button class="kp-btn ad">📺 ' + tx('rev') + '</button>')) +
          '<button class="kp-btn go">' + (won ? tx('next') + ' ›' : tx('retry')) + '</button><button class="kp-btn ghost">' + tx('home') + '</button></div>';
        ui.append(m);
        if (won) confetti();
        m.querySelector('.go').onclick = () => { m.remove(); titleCard(el, ui, won ? n + 1 : n); };
        m.querySelector('.ghost').onclick = () => { m.remove(); mapScreen(el, ui); };
        const ab = m.querySelector('.ad');
        if (ab) ab.onclick = () => { ab.disabled = true; CZ.ads.show(() => {
          if (won) { d.gold = (d.gold || 0) + reward; CZ.state.save(); m.querySelector('.kp-rv').textContent = reward * 2; ab.remove(); CZ.audio.sfx('coin'); confetti(); }
          else { m.remove(); G.revived = true; G.over = false; G.keepHp = Math.round(G.keepMax * 0.6); for (let j = E.length - 1; j >= 0; j--) { const x = E[j]; if (!x.boss && Math.hypot(x.x - KEEP.x, x.z - KEEP.z) < 9) { E.splice(j, 1); puff(x.x, 0.6, x.z, '#ffffff', 3, 3); } } say('🏰 +60%'); CZ.audio.sfx('power'); }
        }); setTimeout(() => { if (ab.isConnected) ab.disabled = false; }, 4000); };
        if (!ab || won) setTimeout(() => CZ.ads.gameOver && CZ.ads.gameOver(), 1500);
      }, won ? 1200 : 900);
    }

    const resize = () => { const w = el.clientWidth, h = el.clientHeight; R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); };
    resize(); addEventListener('resize', resize); S.resize = resize;
    const CY = 25, CZb = 15, camT = new T.Vector3(H.x, 0, H.z), V = new T.Vector3(), tmp = new T.Vector3();
    function proj(x, y, z) { V.set(x, y, z).project(cam); return [(V.x + 1) / 2 * el.clientWidth, (1 - V.y) / 2 * el.clientHeight, V.z < 1 && Math.abs(V.x) < 1 && Math.abs(V.y) < 1]; }
    let last = performance.now();
    function tick(now) {
      if (!S || !S.alive) return;
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      if (!G.paused && !document.hidden) for (let k = 0; k < (CZ.keepDbg.spd || 1); k++) step(dt);
      R.render(scene, cam); S.raf = requestAnimationFrame(tick);
    }
    // ---- Zibo'nun özel saldırıları: dev kartopu (kırmızı halka uyarısı) ve yardım çağırma ----
    const bombs = [], warnG = new T.RingGeometry(1.9, 2.4, 40), warnM = new T.MeshBasicMaterial({ color: '#ff3b3b', transparent: true, opacity: 0.8, depthWrite: false }), bigBallG = new T.SphereGeometry(0.8, 14, 10);
    let shake = 0, bAtkSaid = false;
    function bossAttack(e) {
      const tg = [[H.x, H.z]], bs = built.filter(b => b.hp > 0 && b.k !== 'mine');
      for (let k = 0; k < 2 && bs.length; k++) { const b = bs.splice(Math.floor(Math.random() * bs.length), 1)[0]; tg.push([b.x, b.z]); }
      tg.forEach(([x, z], i) => {
        const ring2 = new T.Mesh(warnG, warnM); ring2.rotation.x = -Math.PI / 2; ring2.position.set(x, 0.09, z); scene.add(ring2);
        const ball = new T.Mesh(bigBallG, ballM); ball.castShadow = true; ball.position.set(e.x, 4, e.z); scene.add(ball);
        bombs.push({ ring: ring2, ball, x0: e.x, z0: e.z, x, z, t: -i * 0.18, dur: 1.25 });
      });
      e.thr = 0.8; SFX.whoosh();
      if (!bAtkSaid) { bAtkSaid = true; say(tx('bAtk'), 'red'); }
    }
    function bombHit(b) {
      puff(b.x, 0.5, b.z, '#ffffff', 22, 6); puff(b.x, 0.5, b.z, '#cfeeff', 10, 4); SFX.thud(); shake = 0.35; CZ.audio.vibrate(40);
      if (H.dead <= 0 && Math.hypot(H.x - b.x, H.z - b.z) < 2.4) { H.hp -= 10; if (H.hp <= 0) { H.dead = 3; H.hp = 0; puff(H.x, 1, H.z, '#ff6b6b', 16); } }
      built.forEach(q => { if (q.hp > 0 && Math.hypot(q.x - b.x, q.z - b.z) < 2.6) { if (q.k === 'wall') q.hp -= 35; else if (q.k === 'tower') { q.stun = 3; say(tx('stun'), 'red'); } } });
      if (Math.hypot(KEEP.x - b.x, KEEP.z - b.z) < 5) G.keepHp -= 6;
    }
    // ---- öğretici (ilk oyunda adım adım) ----
    const coach = document.createElement('div'); coach.className = 'kp-coach'; ui.append(coach);
    const hand = document.createElement('div'); hand.className = 'kp-hand'; hand.textContent = '👆'; ui.append(hand);
    function tutShow() { if (G.tut < 0) { coach.style.display = hand.style.display = 'none'; return; } coach.textContent = tx('t' + G.tut); coach.style.display = ''; coach.classList.remove('pop'); void coach.offsetWidth; coach.classList.add('pop'); hand.style.display = G.tut === 0 ? '' : 'none'; }
    function tutEv(k) {
      if (G.tut < 0) return;
      if (G.tut === 0 && k === 'move') G.tut = 1;
      else if (G.tut === 1 && k === 'wall') { G.tut = 2; G.waveT = 2; setTimeout(() => { if (S && G.tut === 2) { G.tut = 3; tutShow(); } }, 9000); }
      else if ((G.tut === 3 || G.tut === 2) && k === 'tower') { G.tut = 4; setTimeout(() => { if (S) { G.tut = -1; d.keepTut = 1; CZ.state.save(); tutShow(); } }, 3500); }
      else return;
      CZ.audio.sfx('star'); tutShow();
    }
    tutShow(); if (G.tut >= 0) { tip.style.display = 'none'; G.waveT = 1e9; }
    const wallsOn = road => built.filter(b => b.k === 'wall' && b.hp > 0 && b.road === road);
    function closestU(cu, x, z) { let bu = 0, bd = 1e9; for (let i = 0; i <= 200; i++) { const p = cu.getPointAt(i / 200), dd = Math.hypot(p.x - x, p.z - z); if (dd < bd) { bd = dd; bu = i / 200; } } return bu; }
    function step(dt) {
      G.t += dt;
      // otomatik kalite: telefon yavaşsa çözünürlük ve gölgeler azalır
      if (G.t > 2 && G.lowQ < 2) { G.fpsN++; G.fpsT += dt; if (G.fpsN >= 90) { const fps = G.fpsN / G.fpsT; G.fpsN = 0; G.fpsT = 0; if (fps < 40) { G.lowQ++; if (G.lowQ === 1) { R.setPixelRatio(1); resize(); } else { parts.forEach(m => m.castShadow = false); sun.shadow.mapSize.set(1024, 1024); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; } } } } }
      if (G.tut === 0 && J && Math.hypot(J.dx, J.dy) > 0.3) { G.moved += dt; if (G.moved > 0.35) tutEv('move'); }
      // dev kartopları
      for (let i = bombs.length - 1; i >= 0; i--) { const b = bombs[i]; b.t += dt; if (b.t < 0) { b.ball.visible = false; continue; } b.ball.visible = true; const k = Math.min(1, b.t / b.dur);
        b.ball.position.set(b.x0 + (b.x - b.x0) * k, 4 + Math.sin(k * Math.PI) * 7 - 3.4 * k, b.z0 + (b.z - b.z0) * k); b.ring.scale.setScalar(1.15 - 0.3 * k); warnM.opacity = 0.5 + 0.4 * Math.abs(Math.sin(G.t * 12));
        if (k >= 1) { bombHit(b); scene.remove(b.ring); scene.remove(b.ball); bombs.splice(i, 1); } }
      const bz = E.find(x => x.boss);
      if (bz && !G.over) { bz.sk -= dt; bz.sm -= dt; if (bz.thr > 0) bz.thr -= dt;
        if (bz.sk <= 0) { bz.sk = n < 3 ? 7.5 : 5.5; bossAttack(bz); }
        if (bz.sm <= 0 && n >= 3) { bz.sm = 11; say(tx('bSum'), 'red'); SFX.roar(); for (let k = 0; k < Math.min(12, 3 + n); k++) { spawn(false); const g2 = E[E.length - 1]; g2.road = bz.road; g2.len = curves[bz.road].getLength(); g2.u = Math.max(0, bz.u - 0.01 - Math.random() * 0.04); } } }
      let mvx = 0, mvz = 0; if (J && H.dead <= 0) { mvx = -J.dx; mvz = -J.dy; }
      const sp = Math.hypot(mvx, mvz);
      if (H.dead > 0) { H.dead -= dt; if (H.dead <= 0) { H.hp = H.max; H.x = KEEP.x; H.z = KEEP.z + 6; } }
      else if (sp > 0.08) { H.x = Math.max(-24, Math.min(24, H.x + mvx * HD.spd * dt)); H.z = Math.max(-13.5, Math.min(28, H.z + mvz * HD.spd * dt)); H.face = Math.atan2(mvx, mvz); }
      if (Math.hypot(H.x - KEEP.x, H.z - (KEEP.z - 1)) < 4.2) { const a = Math.atan2(H.z - (KEEP.z - 1), H.x - KEEP.x); H.x = KEEP.x + Math.cos(a) * 4.2; H.z = KEEP.z - 1 + Math.sin(a) * 4.2; }
      const tgt = H.dead > 0 ? null : nearestE(H.x, H.z, HD.r);
      if (tgt && sp <= 0.08) H.face = Math.atan2(tgt.x - H.x, tgt.z - H.z);
      H.cd -= dt;
      if (tgt && H.cd <= 0) { H.cd = HD.cd; hero.throwNow && hero.throwNow();
        if (HD.melee) { let k2 = 0; for (let j = E.length - 1; j >= 0 && k2 < 8; j--) { const x = E[j]; if (Math.hypot(x.x - H.x, x.z - H.z) < HD.melee) { k2++; hurtE(x, HD.dmg); } } puff(H.x + Math.sin(H.face) * 1.2, 0.8, H.z + Math.cos(H.face) * 1.2, '#ffffff', 8, 4); CZ.audio.sfx('hit'); }
        else if (HD.bomb) { fire(H.x, 1.8, H.z, tgt, 'gift', HD.dmg); CZ.audio.sfx('throw'); }
        else { fire(H.x, 1.6, H.z, tgt, 'ball', HD.dmg); let k2 = 1; for (const x of E) { if (k2 >= HD.n) break; if (x !== tgt && Math.hypot(x.x - H.x, x.z - H.z) < HD.r) { fire(H.x, 1.6, H.z, x, 'ball', HD.dmg); k2++; } } CZ.audio.sfx('throw'); } }
      hero.root.position.set(H.x, 0, H.z);
      let df = H.face - hero.root.rotation.y; df = Math.atan2(Math.sin(df), Math.cos(df)); hero.root.rotation.y += df * Math.min(1, dt * 12);
      hero.update(dt, { speed: sp > 0.08 ? 14 : 0, idle: sp <= 0.08 && H.dead <= 0, dead: H.dead > 0 });
      hero.root.visible = H.dead <= 0 || Math.floor(G.t * 8) % 2 === 0;
      ring.position.set(H.x, 0.07, H.z);
      if (!nearestE(H.x, H.z, 3.5) && H.dead <= 0) H.hp = Math.min(H.max, H.hp + dt * 4);
      // kareler + rehber
      let guide = null;
      pads.forEach(p => {
        const open = padOpen(p); p.mesh.visible = open; p.label.style.display = open ? '' : 'none';
        if (!open) return;
        if (!guide && p.k !== 'up') guide = p;
        const pp = proj(p.x, 0, p.z - 1.7); p.label.style.transform = 'translate(' + pp[0] + 'px,' + pp[1] + 'px) translate(-50%,0)';
        p.mesh.scale.setScalar(1 + 0.05 * Math.sin(G.t * 5));
        if (Math.hypot(H.x - p.x, H.z - p.z) < 1.5 && G.coins > 0 && H.dead <= 0) {
          p.ft = (p.ft || 0) - dt; while (p.ft <= 0 && G.coins > 0 && p.paid < p.cost) { p.ft += 0.04; G.coins--; p.paid++; if (p.paid % 3 === 0) CZ.audio.sfx('coin'); }
          padTex(p); if (p.paid >= p.cost) build(p);
        }
      });
      const bossE = E.find(x => x.boss);
      arrow.visible = !!guide; if (guide) { arrow.position.set(guide.x, 2.2 + Math.abs(Math.sin(G.t * 4)) * 0.6, guide.z); arrow.rotation.y += dt * 2; }
      if (guide || bossE) {
        const tgx = bossE ? bossE.x : guide.x, tgz = bossE ? bossE.z : guide.z, pp = proj(tgx, 0, tgz); offArrow.classList.toggle('red', !!bossE);
        if (!pp[2]) { const cx2 = el.clientWidth / 2, cy2 = el.clientHeight / 2, a = Math.atan2(pp[1] - cy2, pp[0] - cx2), rx = cx2 - 34, ry = cy2 - 100, k = Math.min(rx / Math.max(0.001, Math.abs(Math.cos(a))), ry / Math.max(0.001, Math.abs(Math.sin(a)))); offArrow.style.display = 'block'; offArrow.style.transform = 'translate(' + (cx2 + Math.cos(a) * k) + 'px,' + (cy2 + Math.sin(a) * k) + 'px) translate(-50%,-50%) rotate(' + a + 'rad)'; }
        else offArrow.style.display = 'none';
      } else offArrow.style.display = 'none';
      // kalenin okçuları
      G.keepCd -= dt; if (G.keepCd <= 0) { const e = nearestE(KEEP.x, KEEP.z + 2, 9); if (e) { G.keepCd = 0.55 * Math.pow(0.93, U.k); fire(KEEP.x + rnd(-2, 2), 5, KEEP.z, e, 'arrow', 1); } }
      // binalar
      built.forEach(b => {
        if (!b.grown) { const k = Math.min(1, (G.t - b.t0) / 0.5), e2 = 1 + 2.4 * Math.pow(k - 1, 3) + 1.4 * Math.pow(k - 1, 2); b.objs.forEach(o => o.scale.setScalar(Math.max(0.01, o.userData.s * e2))); if (k >= 1) b.grown = true; }
        if (b.hp <= 0) return;
        if (b.bar) { const q = proj(b.x, 2.6, b.z); b.bar.style.transform = 'translate(' + q[0] + 'px,' + q[1] + 'px) translate(-50%,-50%)'; b.bar.style.opacity = b.hp < b.max ? 1 : 0; b.bar.firstChild.style.width = (b.hp / b.max * 100) + '%'; }
        if (b.k === 'tower') { b.cd -= dt; if (b.cd <= 0) { if (b.stun > 0) { b.stun -= dt; if (Math.random() < 0.1) puff(b.x, 3, b.z, '#cfeeff', 1, 1); return; } const e = nearestE(b.x, b.z, 8.5 + b.lv * 0.5 + U.t * 0.2); if (e) { b.cd = b.rate; fire(b.x, 3.6 + b.lv * 0.4, b.z, e, 'arrow', b.dmg); SFX.arrow(); } } }
        if (b.k === 'mine') { b.mt -= dt; if (b.mt <= 0) { b.mt = 2.2 * Math.pow(0.94, U.g); dropCoin(b.x + 1.6, b.z + 1.6, 2); } }
        if (b.k === 'barracks') { b.mt -= dt; if (b.mt <= 0 && allies.length < 3) { b.mt = 6; const kn = CZ.kk.hero(T, 'knight'); kn.root.scale.setScalar(1.9); kn.root.traverse(m => { if (m.isMesh) m.castShadow = true; }); scene.add(kn.root); allies.push({ o: kn, x: b.x + 2, z: b.z + 2, cd: 0, f: 0 }); puff(b.x + 2, 0.5, b.z + 2, '#ffffff', 12); } }
      });
      allies.forEach(a => {
        const e = nearestE(a.x, a.z, 14, false); let moving = false;
        if (e) { const dx = e.x - a.x, dz = e.z - a.z, l = Math.hypot(dx, dz); a.f = Math.atan2(dx, dz);
          if (l > 1.1) { a.x += dx / l * 5 * dt; a.z += dz / l * 5 * dt; moving = true; }
          else { a.cd -= dt; if (a.cd <= 0) { a.cd = 0.5; a.o.throwNow && a.o.throwNow(); E.filter(x => Math.hypot(x.x - a.x, x.z - a.z) < 1.6).slice(0, 4).forEach(x => hurtE(x, 2)); puff(e.x, 0.8, e.z, '#ffffff', 4); } } }
        a.o.root.position.set(a.x, 0, a.z); a.o.root.rotation.y = a.f; a.o.update(dt, { speed: moving ? 12 : 0, idle: !moving });
      });
      // dalgalar: ordular küme küme akar
      if (!G.over) {
        if (G.spawnLeft <= 0 && E.length === 0 && G.wave < C.waves) { G.waveT -= dt; if (G.waveT <= 0) { nextWave(); G.waveT = 5; } }
        if (G.spawnLeft > 0) { G.spawnT -= dt; if (G.spawnT <= 0) { G.spawnLeft--; spawn(false); G.burst++; G.spawnT = G.burst % 14 === 0 ? 1.1 : 0.07; if (G.spawnLeft === 0 && G.wave === C.waves && !G.bossOut) setTimeout(() => S && !G.over && spawn(true), 1200); } }
      }
      // goblinler yol eğrisinde ilerler; sura yığılır, kahramana ve kaleye vurur
      let hi = 0;
      for (let i = E.length - 1; i >= 0; i--) {
        const e = E[i]; e.t += dt; e.hit = Math.max(0, e.hit - dt);
        const cu = curves[e.road];
        let blocked = null;
        for (const w of wallsOn(e.road)) { if (w.u == null) w.u = closestU(cu, w.x, w.z); if (e.u < w.u && e.u > w.u - 0.03) { blocked = w; break; } }
        const nearH = H.dead <= 0 && Math.abs(H.x - e.x) < 2.3 && Math.hypot(H.x - e.x, H.z - e.z) < (e.boss ? 2.2 : 1.1);
        const atKeep = e.u >= 0.995;
        let moving = false;
        if ((blocked && e.u >= blocked.u - 0.012 - (e.lane + 1) * 0.006) || nearH || atKeep) {
          e.att -= dt;
          if (e.att <= 0) { e.att = 1;
            if (nearH) { H.hp -= e.boss ? 5 : 1; CZ.audio.vibrate(10); if (H.hp <= 0) { H.dead = 3; H.hp = 0; puff(H.x, 1, H.z, '#ff6b6b', 16); } }
            else if (blocked) { blocked.hp -= e.boss ? 12 : e.big ? 3 : 1; if (blocked.hp <= 0) { if (blocked.bar) blocked.bar.remove(); const rp = blocked.pad; rp.cost0 = rp.cost0 || rp.cost; rp.cost = Math.ceil(rp.cost0 / 2); rp.paid = 0; rp.done = false; padTex(rp); scene.add(rp.mesh); rp.label.textContent = tx('repair'); ui.append(rp.label); blocked.objs.forEach(o => { puff(o.position.x, 0.8, o.position.z, '#b9a07a', 14, 6); scene.remove(o); }); SFX.crumble(); CZ.audio.vibrate([60, 30, 60]); shake = 0.5; say(tx('wallDown'), 'red'); } }
            else { G.keepHp -= e.boss ? 5 : e.big ? 4 : 2; CZ.audio.sfx('hit'); if (G.keepHp <= 0) { G.keepHp = 0; finish(false); } }
          }
        } else { e.u = Math.min(1, e.u + e.spd * dt / e.len); moving = true; if (blocked) e.u = Math.min(e.u, blocked.u - 0.012 - (e.lane + 1) * 0.006); }
        const p = cu.getPointAt(e.u), tg = cu.getTangentAt(e.u);
        e.x = p.x - tg.z * e.lane * (ROAD_W / 2 - 0.4); e.z = p.z + tg.x * e.lane * (ROAD_W / 2 - 0.4); e.fa = Math.atan2(tg.x, tg.z);
        if (e.boss) { e.o.root.position.set(e.x, 0, e.z); e.o.root.rotation.y = e.fa; e.o.update(dt, { running: moving && !(e.thr > 0), throwing: !moving || e.thr > 0 }); continue; }
        if (hi >= MAXE) continue;
        const bob = moving ? Math.abs(Math.sin(e.t * 10)) * 0.12 : Math.abs(Math.sin(e.t * 16)) * 0.07, sw = moving ? Math.sin(e.t * 10) * 0.14 : Math.sin(e.t * 16) * 0.2, sc = (e.hit > 0 ? 1.25 : 1) * (e.big ? 1.7 : 1);
        const put2 = (m, ox, oy, oz, rx) => { dummy.position.set(e.x, oy + bob, e.z); dummy.rotation.set(rx || 0, e.fa, sw); dummy.scale.setScalar(sc * 1.3); dummy.updateMatrix(); dummy.matrix.multiply(M4.makeTranslation(ox, 0, oz)); m.setMatrixAt(hi, dummy.matrix); };
        put2(IB, 0, 0.39, 0); put2(IH, 0, 0.94, 0); put2(IHat, 0, 1.33, -0.03, -0.35); put2(IP, 0, 1.52, -0.13); put2(IEL, -0.3, 0.99, 0); put2(IER, 0.3, 0.99, 0); put2(ISp, 0.3, 0.58, 0.08, moving ? 0.25 : 0.25 + Math.sin(e.t * 16) * 0.6);
        hi++;
      }
      parts.forEach(m => { m.count = hi; m.instanceMatrix.needsUpdate = true; });
      for (let i = shots.length - 1; i >= 0; i--) {
        const s = shots[i]; if (!E.includes(s.e)) { scene.remove(s.m); shots.splice(i, 1); continue; }
        tmp.set(s.e.x, s.e.boss ? 2 : 0.7, s.e.z).sub(s.m.position); const l = tmp.length();
        if (l < 0.4) { if (s.kind === 'gift') { const gx2 = s.e.x, gz2 = s.e.z; E.filter(x => Math.hypot(x.x - gx2, x.z - gz2) < HD.bomb).slice(0, 14).forEach(x => hurtE(x, s.dmg)); puff(gx2, 0.6, gz2, '#ffd84a', 14, 6); puff(gx2, 0.6, gz2, '#e8333a', 8, 5); CZ.audio.sfx('crack'); } else hurtE(s.e, s.dmg); if (s.kind === 'ball') puff(s.m.position.x, s.m.position.y, s.m.position.z, '#ffffff', 3, 2); scene.remove(s.m); shots.splice(i, 1); continue; }
        s.m.position.addScaledVector(tmp.normalize(), Math.min(l, s.spd * dt)); s.m.lookAt(s.e.x, 0.7, s.e.z);
      }
      for (let i = coins.length - 1; i >= 0; i--) {
        const c = coins[i], u = c.userData; u.t += dt; c.rotation.set(Math.PI / 2, 0, u.a + u.t * 5);
        if (c.position.y > 0.3 || u.vy > 0) { c.position.y += u.vy * dt; u.vy -= 16 * dt; if (c.position.y < 0.3) { c.position.y = 0.3; u.vy = 0; } }
        const dx = H.x - c.position.x, dz = H.z - c.position.z, l = Math.hypot(dx, dz);
        if (u.t > (l < 8 ? 0.35 : 1.3) && H.dead <= 0) { const sp2 = Math.min(l, (12 + Math.max(0, 8 - l) * 3 + (l > 8 ? 10 : 0)) * dt); c.position.x += dx / l * sp2; c.position.z += dz / l * sp2; if (l < 0.6) { G.coins += u.v; coinToUi(c.position.x, c.position.z); scene.remove(c); coins.splice(i, 1); CZ.audio.sfx('coin'); } }
      }
      for (let i = fx.length - 1; i >= 0; i--) { const m = fx[i], u = m.userData; u.l -= dt; u.vy -= 14 * dt; m.position.x += u.vx * dt; m.position.y = Math.max(0.07, m.position.y + u.vy * dt); m.position.z += u.vz * dt; m.scale.setScalar(Math.max(0.01, u.l / u.l0)); m.rotation.x += 0.25; if (u.l <= 0) { scene.remove(m); fx.splice(i, 1); } }
      const bf = G.camF > 0 && E.find(x => x.boss); if (G.camF > 0) G.camF -= dt;
      if (bf) camT.lerp(tmp.set(bf.x, 0, bf.z - 6), Math.min(1, dt * 3)); else camT.lerp(tmp.set(Math.max(-9, Math.min(12, H.x)), 0, Math.max(-12, Math.min(18, H.z))), Math.min(1, dt * 3.5));
      if (shake > 0) shake = Math.max(0, shake - dt); const sk2 = shake * shake * 1.6; cam.position.set(camT.x + rnd(-sk2, sk2), CY + rnd(-sk2, sk2), camT.z - CZb); cam.lookAt(camT.x, 0, camT.z + 4);
      sun.position.set(camT.x - 12, 30, camT.z - 10); sun.target.position.set(camT.x, 0, camT.z + 2);
      const hp = proj(H.x, 3.4, H.z); hpEl.style.transform = 'translate(' + hp[0] + 'px,' + hp[1] + 'px) translate(-50%,-50%)'; hpEl.style.opacity = H.hp < H.max && H.dead <= 0 ? 1 : 0; hpEl.firstChild.style.width = (H.hp / H.max * 100) + '%';
      if (G.bossOut) { const be = E.find(x => x.boss); if (be) bossEl.querySelector('i').style.width = (be.hp / be.max * 100) + '%'; }
      hud();
    }
    CZ.ads.playing && CZ.ads.playing();
    CZ.keepDbg = { G, H, pads, E, built, C, finish, spawn, allies };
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
  return { render, leave: stop, music: 'run' };
})();
