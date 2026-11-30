// ALTIN AVI 3D: Subway Surfers tarzı sonsuz koşu (Three.js).
// Yol, evler, fenerler, ağaçlar hareket eder; oyuncu 4 şeritte koşar, zıplar, eğilir.
// Altınlar dizi halinde yerde; arada zor yerde elmas; kutulara kartopu atınca kırılır.
// Telefon ısınmasın diye: gölge yok, basit malzeme, piksel oranı en fazla 1.5, sekme gizlenince durur.
CZ.runner3d = (function () {
  const LANE_W = 1.35;
  const LANES = 4;
  const SPAWN_Z = -95;
  const KILL_Z = 8;
  const laneX = l => (l - (LANES - 1) / 2) * LANE_W;
  const rand = (a, b) => a + Math.random() * (b - a);
  const pick = arr => arr[Math.floor(Math.random() * arr.length)];

  let THREE = null;
  function loadThree() {
    if (window.THREE) { THREE = window.THREE; return Promise.resolve(); }
    return new Promise((ok, fail) => {
      const s = document.createElement('script');
      s.src = 'js/vendor/three.min.js';
      s.onload = () => { THREE = window.THREE; ok(); };
      s.onerror = fail;
      document.head.append(s);
    });
  }

  /* ---------- Dokular: hepsi çalışma anında çizilir (ek dosya yok) ---------- */
  function canvasTex(w, h, draw, repeat) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    draw(c.getContext('2d'), w, h);
    const tex = new THREE.CanvasTexture(c);
    if (repeat) { tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(repeat[0], repeat[1]); }
    tex.anisotropy = 2;
    return tex;
  }

  function cobbleTex() {
    return canvasTex(256, 256, (x, w, h) => {
      x.fillStyle = '#3e3b48'; x.fillRect(0, 0, w, h);
      const rows = 8, cols = 4;
      for (let r = 0; r < rows; r++) {
        const off = r % 2 ? w / cols / 2 : 0;
        for (let c = -1; c < cols; c++) {
          const sx = c * w / cols + off + 3, sy = r * h / rows + 3;
          const g = 92 + Math.random() * 26;
          x.fillStyle = `rgb(${g - 8},${g - 12},${g + 8})`;
          x.beginPath();
          x.roundRect(sx, sy, w / cols - 6, h / rows - 6, 7);
          x.fill();
          x.fillStyle = 'rgba(255,255,255,.14)';
          x.fillRect(sx + 4, sy + 3, w / cols - 16, 4);
        }
      }
      // ince kar tozu
      for (let i = 0; i < 260; i++) {
        x.fillStyle = `rgba(240,246,255,${Math.random() * 0.5})`;
        x.fillRect(Math.random() * w, Math.random() * h, 2, 2);
      }
    }, [2, 24]);
  }

  function snowTex() {
    return canvasTex(128, 128, (x, w, h) => {
      x.fillStyle = '#dfe8f6'; x.fillRect(0, 0, w, h);
      for (let i = 0; i < 90; i++) {
        x.fillStyle = `rgba(${Math.random() < 0.5 ? '180,195,225' : '255,255,255'},.6)`;
        x.beginPath(); x.arc(Math.random() * w, Math.random() * h, rand(1, 4), 0, 7); x.fill();
      }
    }, [6, 30]);
  }

  function giftTex(base, ribbon) {
    return canvasTex(128, 128, (x, w, h) => {
      x.fillStyle = base; x.fillRect(0, 0, w, h);
      x.fillStyle = 'rgba(255,255,255,.18)';
      for (let i = 0; i < 6; i++) { x.beginPath(); x.arc(rand(10, 118), rand(10, 118), 6, 0, 7); x.fill(); }
      x.fillStyle = ribbon;
      x.fillRect(w / 2 - 10, 0, 20, h);
      x.fillRect(0, h / 2 - 10, w, 20);
    });
  }

  function woodTex(dark) {
    return canvasTex(128, 128, (x, w, h) => {
      x.fillStyle = dark ? '#7a4a22' : '#a8692f'; x.fillRect(0, 0, w, h);
      for (let i = 0; i < 4; i++) {
        x.fillStyle = 'rgba(0,0,0,.28)'; x.fillRect(0, i * 32, w, 3);
        x.fillStyle = 'rgba(255,220,160,.12)'; x.fillRect(0, i * 32 + 6, w, 4);
      }
      x.strokeStyle = '#3b2310'; x.lineWidth = 8; x.strokeRect(4, 4, w - 8, h - 8);
    });
  }

  function skyTex(cols, moon) {
    cols = cols || ['#081232', '#1d2f6b', '#4e5ea6', '#8a8fc9'];
    return canvasTex(512, 1024, (x, w, h) => {
      const g = x.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, cols[0]); g.addColorStop(0.45, cols[1]); g.addColorStop(0.62, cols[2]); g.addColorStop(1, cols[3]);
      x.fillStyle = g; x.fillRect(0, 0, w, h);
      for (let i = 0; i < 160; i++) {
        x.fillStyle = `rgba(255,255,255,${rand(0.3, 1)})`;
        x.fillRect(Math.random() * w, Math.random() * h * 0.55, rand(1, 2.4), rand(1, 2.4));
      }
      if (moon === false) return;
      const mx = w * 0.26, my = h * 0.12;
      const glow = x.createRadialGradient(mx, my, 10, mx, my, 90);
      glow.addColorStop(0, 'rgba(255,250,220,.55)'); glow.addColorStop(1, 'rgba(255,250,220,0)');
      x.fillStyle = glow; x.fillRect(mx - 90, my - 90, 180, 180);
      x.fillStyle = '#fff8dc'; x.beginPath(); x.arc(mx, my, 34, 0, 7); x.fill();
      x.fillStyle = '#1d2f6b'; x.beginPath(); x.arc(mx + 16, my - 8, 30, 0, 7); x.fill();
    });
  }

  function labelTex(text, bg, fg) {
    return canvasTex(128, 128, (x, w, h) => {
      x.fillStyle = bg; x.beginPath(); x.arc(w / 2, h / 2, 58, 0, 7); x.fill();
      x.lineWidth = 8; x.strokeStyle = '#fff'; x.stroke();
      x.fillStyle = fg; x.font = 'bold 56px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
      x.fillText(text, w / 2, h / 2 + 3);
    });
  }

  // Aynı renkteki parıltı dokusu bir kez çizilir (eskiden her zümrütte yenisi yaratılıp hiç silinmiyordu)
  const glowCache = {};
  function glowTex(color) {
    if (glowCache[color] && glowCache[color].image) return glowCache[color];
    return glowCache[color] = canvasTex(64, 64, (x, w) => {
      const g = x.createRadialGradient(32, 32, 2, 32, 32, 32);
      g.addColorStop(0, color); g.addColorStop(1, 'rgba(0,0,0,0)');
      x.fillStyle = g; x.fillRect(0, 0, w, w);
    });
  }

  // SVG/PNG görselleri tuvale yüksek çözünürlükte çizip doku yapar (bulanık olmasın).
  function imageTex(url, height) {
    return new Promise(ok => {
      const im = new Image();
      im.onload = () => {
        const ratio = (im.naturalWidth || 300) / (im.naturalHeight || 400);
        const c = document.createElement('canvas');
        c.height = height; c.width = Math.round(height * ratio);
        c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
        const tex = new THREE.CanvasTexture(c);
        tex.userData = { ratio };
        ok(tex);
      };
      im.onerror = () => ok(null);
      im.src = url;
    });
  }

  // Yol görselinden Zibo'nun malikanesini keser, kenarlarını yumuşatır (uzak manzara).
  function mansionTex(url) {
    return new Promise(ok => {
      const im = new Image();
      im.onload = () => {
        const W = im.naturalWidth, H = im.naturalHeight;
        const sx = W * 0.38, sy = H * 0.215, sw = W * 0.24, sh = H * 0.205;
        const c = document.createElement('canvas');
        c.width = 384; c.height = Math.round(384 * sh / sw);
        const x = c.getContext('2d');
        x.drawImage(im, sx, sy, sw, sh, 0, 0, c.width, c.height);
        x.globalCompositeOperation = 'destination-in';
        const g = x.createRadialGradient(c.width / 2, c.height * 0.55, c.width * 0.18, c.width / 2, c.height * 0.55, c.width * 0.52);
        g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(1, 'rgba(0,0,0,0)');
        x.fillStyle = g; x.fillRect(0, 0, c.width, c.height);
        ok({ tex: new THREE.CanvasTexture(c), ratio: c.width / c.height });
      };
      im.onerror = () => ok(null);
      im.src = url;
    });
  }

  /* ---------- Oyun ---------- */
  function start(host, opts) {
    const R = CZ.GOLD.runner;
    const CHASE = opts.mode === 'chase';
    const LANES = opts.lanes || 4;
    const laneX = l => (l - (LANES - 1) / 2) * LANE_W;
    const s = {
      alive: true, running: false, t: 0, dist: 0, speed: R.startSpeed,
      lane: 1, px: laneX(1), py: 0, vy: 0, jumping: false, slideT: 0, invT: 0,
      hearts: R.hearts + ((opts.perk || {}).trapMul ? 1 : 0), gold: 0, emeralds: 0, crates: 0,
      magnetT: ((opts.perk || {}).bonusSeconds || 0) * 2, doubleT: 0,
      nextRow: 25, nextPower: rand(12, 18), objs: [], coins: [], shots: [], fx: [],
      obstaclesFrom: R.obstaclesFrom + ((opts.perk || {}).trapDelay || 0), lastThrow: 0, frame: 0,
      ziboLane: Math.min(2, LANES - 1), ziboX: 0, ziboZ: CHASE ? -17 : -11, ziboHp: 0, ziboHits: 0, sled: 0, dashT: 0, ziboNext: 1.5, ziboPose: 0, ziboForce: null, shake: 0, bombs: [], hookFx: 0
    };

    const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'low-power' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    host.append(renderer.domElement);
    renderer.domElement.className = 'runner-canvas';
    const post = CZ.post.create(renderer, { bloom: 0.6, thr: 0.8, vig: 0.38 });

    const scene = new THREE.Scene();
    const FOG = 0x4e5ea6;
    scene.fog = new THREE.Fog(FOG, 38, 92);
    const sky = skyTex();
    scene.background = sky;
    const camera = new THREE.PerspectiveCamera(62, 1, 0.1, 200);
    camera.position.set(0, 3.25, 4.9);
    camera.lookAt(0, 0.9, -9);
    const camBase = camera.position.clone();

    const hemi = new THREE.HemisphereLight(0xb9c8ff, 0x3a3050, 0.95);
    scene.add(hemi);
    const sun = new THREE.DirectionalLight(0xffe2b8, 0.75);
    sun.position.set(3, 8, 4);
    scene.add(sun);
    // (28 Kas) GERÇEK GÖLGELER (yüksek grafikte): karakterler, Zibo ve engeller yola gölge düşürür
    const SHADOWS = CZ.style.gfx() === 'hi';
    const LH = SHADOWS ? 0.62 : 0.95, LS = SHADOWS ? 1.35 : 0.75;
    hemi.intensity = LH; sun.intensity = LS;
    if (SHADOWS) {
      renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024);
      const sc2 = sun.shadow.camera; sc2.left = -7; sc2.right = 7; sc2.top = 14; sc2.bottom = -14; sc2.near = 1; sc2.far = 40; sun.shadow.bias = -0.0015;
      sun.position.set(4, 12, 2); sun.target.position.set(0, 0, -8); scene.add(sun.target);
    }
    const shadowOn = o => { if (SHADOWS) o.traverse(m => { if (m.isMesh || m.isSkinnedMesh) m.castShadow = true; }); };

    // Malzemeler (paylaşılır)
    const M = {
      road: CZ.style.mat({ map: cobbleTex() }),
      snow: CZ.style.mat({ map: snowTex() }),
      curb: CZ.style.mat({ color: 0x8a8394 }),
      walls: [0xe9d3a8, 0xd8b98a, 0xc99f73, 0xe5c79a, 0xbfa07c].map(c => CZ.style.mat({ color: c })),
      beam: CZ.style.mat({ color: 0x5a3a22 }),
      roofs: [0x7a3a2a, 0x5b4a6e, 0x6a4a32, 0x3f5a6a].map(c => CZ.style.mat({ color: c })),
      roofSnow: CZ.style.mat({ color: 0xf4f8ff }),
      window: new THREE.MeshBasicMaterial({ color: 0xffc95c }),
      door: CZ.style.mat({ color: 0x6b3d1f }),
      garland: CZ.style.mat({ color: 0x2f7a3a }),
      bow: CZ.style.mat({ color: 0xd12a2a }),
      pine: CZ.style.mat({ color: 0x23683f }),
      trunk: CZ.style.mat({ color: 0x5a3a22 }),
      pole: CZ.style.mat({ color: 0x2b2b36 }),
      lampHead: new THREE.MeshBasicMaterial({ color: 0xffd98a }),
      coin: CZ.style.mat({ color: 0xffc928, emissive: 0x6a4a00 }),
      coinFace: null,
      emerald: CZ.style.mat({ color: 0x2ee07a, emissive: 0x0b5a2a }),
      gifts: [['#d92d3a', '#2e8b45'], ['#2f6fd6', '#f2c12e'], ['#7b3fc4', '#f2c12e'], ['#2e8b45', '#d92d3a']]
        .map(([a, b]) => CZ.style.mat({ map: giftTex(a, b) })),
      wood: CZ.style.mat({ map: woodTex(false) }),
      goldChest: CZ.style.mat({ color: 0xf3c33c, emissive: 0x5a3d00 }),
      sled: CZ.style.mat({ color: 0xb8262e }),
      wagonA: CZ.style.mat({ color: 0xc23a2e }),
      ribbon: CZ.style.mat({ color: 0xffcf3a }),
      wagonB: CZ.style.mat({ color: 0x2f7a4a }),
      trim: CZ.style.mat({ color: 0xe8b830 }),
      roofSnowT: CZ.style.mat({ color: 0xdfe8f6 }),
      ramp: CZ.style.mat({ map: woodTex(false) }),
      snowman: CZ.style.mat({ color: 0xf6f9ff }),
      coal: CZ.style.mat({ color: 0x222228 }),
      carrot: CZ.style.mat({ color: 0xf08a2a }),
      runnerMetal: CZ.style.mat({ color: 0xd9c38a }),
      banner: CZ.style.mat({ color: 0x2f7a3a, side: THREE.DoubleSide }),
      soldier: CZ.style.mat({ color: 0xc8242e }),
      skin: CZ.style.mat({ color: 0xf2c9a0 }),
      shadow: new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.28, depthWrite: false })
    };
    const GEO = {
      box: new THREE.BoxGeometry(1, 1, 1),
      prism: new THREE.CylinderGeometry(1, 1, 1, 3, 1),
      cone: new THREE.ConeGeometry(1, 1, 7),
      cyl: new THREE.CylinderGeometry(1, 1, 1, 8),
      coin: new THREE.CylinderGeometry(0.3, 0.3, 0.07, 16),
      gem: new THREE.OctahedronGeometry(0.3),
      plane: new THREE.PlaneGeometry(1, 1),
      circle: new THREE.CircleGeometry(0.5, 16)
    };
    GEO.coin.rotateX(Math.PI / 2);
    const tri = new THREE.Shape();
    tri.moveTo(-0.5, 0); tri.lineTo(0.5, 0); tri.lineTo(0, 1); tri.lineTo(-0.5, 0);
    const roofGeo = new THREE.ExtrudeGeometry(tri, { depth: 1, bevelEnabled: false });
    roofGeo.translate(0, 0, -0.5);
    const glowWarm = new THREE.SpriteMaterial({ map: glowTex('rgba(255,210,120,.9)'), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });

    const mesh = (geo, mat, sx, sy, sz, x, y, z) => {
      const m = new THREE.Mesh(geo, mat);
      m.scale.set(sx, sy, sz);
      m.position.set(x || 0, y || 0, z || 0);
      return m;
    };

    /* Zemin: yol ve kaldırımlar kayarak hız hissi verir */
    const roadW = LANES * LANE_W + 0.5;
    const road = mesh(GEO.plane, M.road, roadW, 200, 1, 0, 0, -90);
    road.rotation.x = -Math.PI / 2;
    road.receiveShadow = true;
    scene.add(road);
    const laneLine = new THREE.MeshBasicMaterial({ color: 0xc9d4ff, transparent: true, opacity: 0.22 });
    for (let i = 1; i < LANES; i++) {
      const ln = mesh(GEO.plane, laneLine, 0.06, 200, 1, laneX(i) - LANE_W / 2, 0.01, -90);
      ln.rotation.x = -Math.PI / 2;
      scene.add(ln);
    }
    [-1, 1].forEach(side => {
      const walk = mesh(GEO.plane, M.snow, 30, 200, 1, side * (roadW / 2 + 15), 0.12, -90);
      walk.receiveShadow = true;
      walk.rotation.x = -Math.PI / 2;
      scene.add(walk);
      scene.add(mesh(GEO.box, M.curb, 0.35, 0.22, 200, side * (roadW / 2 + 0.1), 0.08, -90));
    });

    let mansionSp = null;
    // Uzak manzara: Zibo'nun malikanesi yolun sonunda.
    mansionTex(CZ.art('scene.road')).then(m => {
      if (!m || !s.alive) return;
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: m.tex, fog: false, depthWrite: false }));
      const hgt = 34;
      sp.scale.set(hgt * m.ratio, hgt, 1);
      sp.position.set(0, 13, -150);
      scene.add(sp);
      mansionSp = sp; sp.visible = s.zone === 0 || s.zone === 3;
    });

    // AKICILIK: bir dekor grubundaki onlarca küçük kutuyu tek bir ağa "pişir" (renkler köşe rengine).
    // Ev başına ~20 çizim çağrısı → 2. Sahnedeki toplam çağrı ~750'den ~150'ye iner.
    const bakedLambert = CZ.style.mat({ vertexColors: true });
    const bakedBasic = new THREE.MeshBasicMaterial({ vertexColors: true });
    function bake(g) {
      const lists = { lambert: [], basic: [] };
      g.children.slice().forEach(ch => {
        if (!ch.isMesh || ch.material.map) return;   // (28 Kas) dokulu parçalar (hediye kutusu, tahta) pişirilmez: yoksa bembeyaz kalıyordu
        ch.updateMatrix();
        let geo = ch.geometry.index ? ch.geometry.toNonIndexed() : ch.geometry.clone();
        geo.applyMatrix4(ch.matrix);
        const n = geo.attributes.position.count;
        const col = new Float32Array(n * 3);
        const c = ch.material.color;
        for (let i = 0; i < n; i++) { col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; }
        geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
        (ch.material.isMeshBasicMaterial ? lists.basic : lists.lambert).push(geo);
        g.remove(ch);
      });
      ['lambert', 'basic'].forEach(k => {
        const arr = lists[k];
        if (!arr.length) return;
        let total = 0;
        arr.forEach(gg => { total += gg.attributes.position.count; });
        const pos = new Float32Array(total * 3), nor = new Float32Array(total * 3), col = new Float32Array(total * 3);
        let off = 0;
        arr.forEach(gg => {
          pos.set(gg.attributes.position.array, off * 3);
          if (gg.attributes.normal) nor.set(gg.attributes.normal.array, off * 3);
          col.set(gg.attributes.color.array, off * 3);
          off += gg.attributes.position.count;
          gg.dispose();
        });
        const merged = new THREE.BufferGeometry();
        merged.setAttribute('position', new THREE.BufferAttribute(pos, 3));
        merged.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
        merged.setAttribute('color', new THREE.BufferAttribute(col, 3));
        merged.computeBoundingSphere();
        const bm = new THREE.Mesh(merged, k === 'basic' ? bakedBasic : bakedLambert); bm.userData.own = true; g.add(bm);
      });
      return g;
    }

    /* Kenar dekoru: ev, fener, çam. Hepsi döngüde arkaya geri taşınır. */
    function house(side) {
      const g = new THREE.Group();
      const w = rand(3.6, 5), hgt = rand(3.2, 4.6), d = rand(4, 5.4);
      const wall = pick(M.walls);
      g.add(mesh(GEO.box, wall, w, hgt, d, 0, hgt / 2, 0));
      // ahşap kirişler (kafes ev görünümü)
      const face = -side * (w / 2 + 0.03);
      g.add(mesh(GEO.box, M.beam, 0.08, hgt, d + 0.06, face, hgt / 2, 0));
      g.add(mesh(GEO.box, M.beam, 0.1, 0.16, d + 0.08, face, hgt * 0.55, 0));
      [-1, 1].forEach(k => g.add(mesh(GEO.box, M.beam, 0.1, hgt, 0.16, face, hgt / 2, k * d * 0.33)));
      // çatı: üçgen prizma (yola paralel) + kar
      const rh = w * 0.42;
      g.add(mesh(roofGeo, pick(M.roofs), w + 0.5, rh, d + 0.5, 0, hgt, 0));
      g.add(mesh(roofGeo, M.roofSnow, w + 0.2, rh * 0.45, d + 0.62, 0, hgt + rh * 0.58, 0));
      if (Math.random() < 0.6) g.add(mesh(GEO.box, M.curb, 0.5, 1.2, 0.5, side * w * 0.22, hgt + rh * 0.55, -d * 0.25));
      // pencereler ve kapı yola bakar
      const fx = -side * (w / 2 + 0.06);
      const win = (y, z) => { const p = mesh(GEO.plane, M.window, 0.8, 0.9, 1, fx, y, z); p.rotation.y = side * -Math.PI / 2 * -1; p.rotation.y = side > 0 ? -Math.PI / 2 : Math.PI / 2; g.add(p); };
      win(hgt * 0.75, -d * 0.18); win(hgt * 0.75, d * 0.18);
      if (Math.random() < 0.5) win(hgt * 0.32, -d * 0.24);
      const door = mesh(GEO.plane, M.door, 0.9, 1.6, 1, fx, 0.8, d * 0.2);
      door.rotation.y = side > 0 ? -Math.PI / 2 : Math.PI / 2;
      g.add(door);
      // çelenk ve fiyonk
      g.add(mesh(GEO.box, M.garland, 0.18, 0.18, d * 0.8, fx, hgt * 0.53, 0));
      [-0.3, 0, 0.3].forEach(k => g.add(mesh(GEO.box, M.bow, 0.12, 0.3, 0.38, fx - side * -0.05, hgt * 0.5, k * d)));
      const glow = new THREE.Sprite(glowWarm);
      glow.scale.set(2.6, 2.6, 1); glow.position.set(fx - side * -0.3, hgt * 0.75, 0);
      g.add(glow);
      g.userData.len = d + rand(0.4, 1.6);
      g.position.x = side * (roadW / 2 + 1.6 + w / 2 + rand(0, 0.8));
      return g;
    }
    function lamp(side) {
      const g = new THREE.Group();
      g.add(mesh(GEO.cyl, M.pole, 0.07, 3, 0.07, 0, 1.5, 0));
      g.add(mesh(GEO.box, M.lampHead, 0.34, 0.42, 0.34, 0, 3.1, 0));
      g.add(mesh(GEO.box, M.pole, 0.44, 0.08, 0.44, 0, 3.35, 0));
      const glow = new THREE.Sprite(glowWarm);
      glow.scale.set(2.2, 2.2, 1); glow.position.set(0, 3.1, 0);
      g.add(glow);
      g.add(mesh(GEO.prism, M.bow, 0.18, 0.12, 0.18, 0, 2.6, 0));
      g.position.x = side * (roadW / 2 + 0.7);
      return g;
    }
    function pine(side) {
      const g = new THREE.Group();
      const k = rand(0.8, 1.3);
      g.add(mesh(GEO.cyl, M.trunk, 0.15 * k, 0.6, 0.15 * k, 0, 0.3, 0));
      [[1.1, 1.4, 1.1], [0.85, 1.2, 1.9], [0.6, 1.0, 2.6]].forEach(([r, hh, y]) => {
        g.add(mesh(GEO.cone, M.pine, r * k, hh * k, r * k, 0, y * k, 0));
        g.add(mesh(GEO.cone, M.roofSnow, r * k * 0.55, hh * k * 0.35, r * k * 0.55, 0, (y + hh * 0.36) * k, 0));
      });
      g.position.x = side * (roadW / 2 + rand(1, 1.5));
      return g;
    }
    const deco = [];
    // (28 Kas) GERÇEK MODELLER: KayKit (CC0) evler, ağaçlar, kayalar — tek parça şeritlere birleştirilir (2 çizim/yan), karla kaplanır
    const KH = CZ.KH && CZ.KH.has && CZ.KH.has('building_home_A_blue');
    const snowMatCache = {};
    function snowy(m) {
      if (snowMatCache[m.uuid]) return snowMatCache[m.uuid];
      const c = m.clone(); const prevK = c.customProgramCacheKey ? c.customProgramCacheKey() : '', prevC = c.onBeforeCompile;
      c.customProgramCacheKey = () => 'rsnow' + prevK;
      c.onBeforeCompile = (sh, r) => { if (prevC) prevC(sh, r);
        sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vSnN;').replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nvSnN = normalize(mat3(modelMatrix) * objectNormal);');
        sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vSnN;').replace('#include <map_fragment>', '#include <map_fragment>\n{ float snY = normalize(vSnN).y; float snK = smoothstep(0.55, 0.9, snY) * 0.9; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.95, 0.97, 1.0), clamp(snK, 0.0, 0.9)); }'); };
      return (snowMatCache[m.uuid] = c);
    }
    function khMat(name) { let m = null; const o = CZ.KH.get(name, 1); o.traverse(x => { if (x.isMesh && !m) m = x.material; }); return snowy(m); }
    // items: [{n: model, w: genişlik/yükseklik, h: yüksekliğe göre mi, x, z, r: dönüş}]
    function khStrip(items) {
      const byMat = {};
      items.forEach(it => {
        const g = CZ.KH.geo(THREE, it.n, it.w, it.h); if (!g) return;
        const m4 = new THREE.Matrix4().compose(new THREE.Vector3(it.x, it.y || 0, it.z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), it.r || 0), new THREE.Vector3(1, 1, 1));
        g.applyMatrix4(m4);
        const key = CZ.KH.NAT.has(it.n) ? 'nat' : 'bld';
        (byMat[key] = byMat[key] || { mat: khMat(it.n), list: [] }).list.push(g);
      });
      const grp = new THREE.Group();
      Object.values(byMat).forEach(({ mat, list }) => {
        let n = 0; list.forEach(g => { n += g.attributes.position.count; });
        const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2); let o2 = 0;
        list.forEach(g => { pos.set(g.attributes.position.array, o2 * 3); if (g.attributes.normal) nor.set(g.attributes.normal.array, o2 * 3); if (g.attributes.uv) uv.set(g.attributes.uv.array, o2 * 2); o2 += g.attributes.position.count; g.dispose(); });
        const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.BufferAttribute(pos, 3)); G.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); G.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); G.computeBoundingSphere();
        const mm = new THREE.Mesh(G, mat); mm.castShadow = false; mm.receiveShadow = true; mm.frustumCulled = false; grp.add(mm);
      });
      grp.userData.strip = true;
      return grp;
    }
    function stripPair(zone, build) {   // 118 birimlik iki kopya: biri bitince 236 geri atlar
      [0, -118].forEach(off => { const g = khStrip(build()); g.position.z = off; g.userData.zone = zone; if (zone) g.visible = false; scene.add(g); deco.push(g); });
    }
    const edge = side => side * (roadW / 2 + 0.4);
    if (KH) {
      const HOUSES = ['building_home_A_blue', 'building_home_B_blue', 'building_home_A_blue', 'building_tavern_blue', 'building_home_B_blue', 'building_market_blue', 'building_well_blue', 'building_church_blue', 'building_blacksmith_blue'];
      stripPair(0, () => { const it = []; [-1, 1].forEach(side => {
        for (let z = 6; z > -112;) { const n = pick(HOUSES), w = n.includes('church') ? 7 : n.includes('well') ? 2.4 : rand(5.2, 6.2); it.push({ n, w, x: side * (roadW / 2 + 1.6 + w / 2 + rand(0, 0.6)), z: z - w / 2, r: side > 0 ? -Math.PI / 2 : Math.PI / 2 }); if (Math.random() < 0.5) it.push({ n: pick(['barrel', 'crate_A_small', 'sack', 'wheelbarrow']), w: rand(0.7, 1), x: edge(side) + side * 0.6, z: z - w - 0.3, r: rand(0, 6) }); z -= w + rand(0.4, 1.4); }
        for (let z = 0; z > -112; z -= rand(12, 20)) it.push({ n: pick(['tree_single_A', 'tree_single_B']), w: rand(2.6, 3.4), h: true, x: side * (roadW / 2 + 1.1), z });
      }); return it; });
      stripPair(1, () => { const it = []; [-1, 1].forEach(side => {
        for (let z = 6; z > -112; z -= rand(2.6, 4)) { const w = rand(3, 5); it.push({ n: pick(['trees_A_medium', 'trees_B_medium', 'tree_single_A', 'tree_single_B', 'trees_A_large']), w, h: true, x: side * (roadW / 2 + 1.2 + w * 0.45 + rand(0, 4)), z, r: rand(0, 6) }); }
        for (let z = 0; z > -112; z -= rand(9, 15)) it.push({ n: pick(['rock_single_A', 'rock_single_B', 'rock_single_C', 'rock_single_D']), w: rand(1.2, 2.4), x: side * (roadW / 2 + rand(1, 2.5)), z, r: rand(0, 6) });
      }); return it; });
      stripPair(2, () => { const it = []; [-1, 1].forEach(side => {
        for (let z = 4; z > -112; z -= rand(8, 13)) it.push({ n: pick(['tree_single_A', 'tree_single_B']), w: rand(2.8, 3.6), h: true, x: side * (roadW / 2 + rand(3, 7)), z, r: rand(0, 6) });
        for (let z = 0; z > -112; z -= rand(6, 10)) it.push({ n: pick(['rock_single_A', 'rock_single_C', 'rock_single_D']), w: rand(1.4, 3), x: side * (roadW / 2 + rand(1.2, 4)), z, r: rand(0, 6) });
      }); return it; });
      stripPair(3, () => { const it = []; [-1, 1].forEach(side => {
        for (let z = 6; z > -112; z -= 6) it.push({ n: 'wall_straight', w: 6, x: side * (roadW / 2 + 1.5), z: z - 3, r: Math.PI / 2 });
        for (let z = 0; z > -112; z -= 24) { it.push({ n: pick(['building_tower_A_blue', 'building_tower_B_blue']), w: 4, x: side * (roadW / 2 + 3.2), z, r: rand(0, 6) }); it.push({ n: 'flag_blue', w: 1.2, x: edge(side) + side * 0.2, z: z - 8 }); }
        for (let z = -40; z > -112; z -= 70) it.push({ n: 'building_castle_blue', w: 14, x: side * (roadW / 2 + 12), z, r: side > 0 ? -Math.PI / 2 : Math.PI / 2 });
      }); return it; });
    }
    [-1, 1].forEach(side => {
      let z = 6;
      while (!KH && z > -110) {
        const hz = bake(house(side));
        hz.position.z = z - hz.userData.len / 2;
        scene.add(hz); deco.push(hz);
        z -= hz.userData.len;
      }
      for (let z2 = 2; z2 > -110; z2 -= 13) {
        const l = bake(lamp(side)); l.position.z = z2; scene.add(l); deco.push(l);
      }
      for (let z3 = -4; !KH && z3 > -110; z3 -= rand(18, 26)) {
        const p = bake(pine(side)); p.position.z = z3; p.position.x = side * (roadW / 2 + 1.0); scene.add(p); deco.push(p);
      }
    });

    // (28 Kas) BÖLGELER: koştukça köy → çam ormanı → donmuş göl → Zibo'nun kalesi → köy... (her ~45 sn)
    // Geçiş: kısa bir kar tipisi (sis kalınlaşır), o sırada kenar dekoru, gökyüzü ve yol rengi değişir.
    deco.forEach(o => { if (o.userData.zone == null) o.userData.zone = 0; });
    const ZM = {
      rock: CZ.style.mat({ color: 0x8a8fa0 }), ice: CZ.style.mat({ color: 0x9fdcff, emissive: 0x1a4a6a }), frost: CZ.style.mat({ color: 0xdff2ff }),
      stone: CZ.style.mat({ color: 0x6a6478 }), stoneD: CZ.style.mat({ color: 0x4a4458 }), purple: CZ.style.mat({ color: 0x6a2a9a }),
      fire: new THREE.MeshBasicMaterial({ color: 0xff9a2a }), crystal: CZ.style.mat({ color: 0xbfe8ff, emissive: 0x2a6a9a })
    };
    const glowFire = new THREE.SpriteMaterial({ map: glowTex('rgba(255,150,60,.95)'), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
    const glowIce = new THREE.SpriteMaterial({ map: glowTex('rgba(150,220,255,.8)'), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
    function rockPile(side) {
      const g = new THREE.Group();
      for (let i = 0; i < 3; i++) { const r = rand(0.5, 1.1); g.add(mesh(GEO.gem, ZM.rock, r * 2, r * 1.4, r * 2, rand(-0.8, 0.8), r * 0.5, rand(-1, 1))); g.add(mesh(GEO.gem, M.roofSnow, r * 1.6, r * 0.5, r * 1.6, 0, r * 1.0, 0)); }
      g.position.x = side * (roadW / 2 + rand(2.5, 4)); return g;
    }
    function frostPine(side) { const g = pine(side); g.children.forEach(m => { if (m.material === M.pine) m.material = ZM.frost; }); return g; }
    function iceShard(side) {
      const g = new THREE.Group();
      for (let i = 0; i < 3; i++) { const hh = rand(1.4, 3.4); const m = mesh(GEO.cone, ZM.crystal, rand(0.35, 0.6), hh, rand(0.35, 0.6), rand(-0.7, 0.7), hh / 2, rand(-0.8, 0.8)); m.rotation.z = rand(-0.3, 0.3); g.add(m); }
      const gl = new THREE.Sprite(glowIce); gl.scale.set(3, 3, 1); gl.position.y = 1.4; g.add(gl);
      g.position.x = side * (roadW / 2 + rand(1.4, 3)); return g;
    }
    function castleWall(side) {
      const g = new THREE.Group(); const L = 9, H = 5.5;
      g.add(mesh(GEO.box, ZM.stone, 1.6, H, L, 0, H / 2, 0));
      for (let z = -L / 2 + 0.7; z < L / 2; z += 1.6) g.add(mesh(GEO.box, ZM.stoneD, 1.7, 0.8, 0.8, 0, H + 0.4, z));
      const fx = -side * 0.84;
      const ban = mesh(GEO.box, ZM.purple, 0.05, 2.4, 1.1, fx, H * 0.6, -1.5); g.add(ban);
      g.add(mesh(GEO.box, M.ribbon, 0.06, 0.25, 1.1, fx, H * 0.6 + 1.1, -1.5));
      // meşale
      g.add(mesh(GEO.cyl, M.trunk, 0.06, 0.7, 0.06, fx - side * -0.1, 2.3, 2));
      g.add(mesh(GEO.cone, ZM.fire, 0.16, 0.36, 0.16, fx - side * -0.1, 2.8, 2));
      const gl = new THREE.Sprite(glowFire); gl.scale.set(2.4, 2.4, 1); gl.position.set(fx - side * -0.2, 2.8, 2); g.add(gl);
      g.userData.len = L;
      g.position.x = side * (roadW / 2 + 1.4); return g;
    }
    function zonePool(zone, items) { items.forEach(it => { it.userData.zone = zone; it.visible = false; scene.add(it); deco.push(it); }); }
    if (!KH) [-1, 1].forEach(side => {
      const f = [], l = [], c2 = [];
      for (let z = 4; z > -112; z -= rand(3.2, 4.6)) { const p = bake(pine(side)); p.position.z = z; p.position.x = side * (roadW / 2 + rand(1.2, 5)); p.scale.setScalar(rand(0.9, 1.5)); f.push(p); }
      for (let z = 0; z > -112; z -= rand(16, 24)) { const r = bake(rockPile(side)); r.position.z = z; f.push(r); }
      for (let z = 2; z > -112; z -= rand(7, 11)) { const p = bake(frostPine(side)); p.position.z = z; p.position.x = side * (roadW / 2 + rand(3, 6)); l.push(p); }
      for (let z = -2; z > -112; z -= rand(9, 14)) { const i2 = bake(iceShard(side)); i2.position.z = z; l.push(i2); }
      for (let z = 6; z > -112; z -= 9) { const w = bake(castleWall(side)); w.position.z = z - 4.5; c2.push(w); }
      zonePool(1, f); zonePool(2, l); zonePool(3, c2);
    });
    const ZONES = [
      { sky: null, fog: FOG, road: 0xffffff, snow: 0xffffff, hemi: 0xb9c8ff },
      { sky: ['#1a1030', '#4a2a5a', '#c0607a', '#f0a070'], moon: false, fog: 0x8a5a7a, road: 0xd8d0e0, snow: 0xf4e8f0, hemi: 0xffd0c0 },
      { sky: ['#5aa8e8', '#8ac8f0', '#c8e8ff', '#eaf6ff'], moon: false, fog: 0xb8dcf4, road: 0xa8d0f0, snow: 0xe8f6ff, hemi: 0xe0f0ff },
      { sky: ['#0a0414', '#2a0a3a', '#4a1a5a', '#6a3a7a'], fog: 0x3a1a4a, road: 0xa898b8, snow: 0xc8b8d8, hemi: 0xc8a0ff }
    ];
    const skies = ZONES.map(z => z.sky ? skyTex(z.sky, z.moon) : null);
    s.zone = 0; s.zoneT = 0;
    function setZone(k) {
      s.zone = k; const Z = ZONES[k];
      deco.forEach(o => { o.visible = (o.userData.zone || 0) === k; });
      scene.background = skies[k] || sky;
      scene.fog.color.setHex(Z.fog);
      M.road.color.setHex(Z.road); M.snow.color.setHex(Z.snow); hemi.color.setHex(Z.hemi);
      if (mansionSp) mansionSp.visible = k === 0 || k === 3;
      if (opts.onZone) opts.onZone(k);
    }
    if (opts.startZone) setZone(opts.startZone % ZONES.length);
    function zoneStep(dt) {
      if (!opts.endless) return;
      s.zoneT += dt;
      if (!s.zGust && s.zoneT > 45) { s.zGust = 2.6; CZ.audio.sfx('whoosh'); if (opts.onZoneGust) opts.onZoneGust(); }
      if (s.zGust > 0) {
        s.zGust -= dt;
        const k = Math.pow(1 - Math.abs(s.zGust - 1.3) / 1.3, 0.7);   // 0 → 1 → 0 (daha uzun, yumuşak tipi)
        scene.fog.near = 38 - 34 * k; scene.fog.far = 92 - 78 * k;
        if (s.zGust <= 1.3 && !s.zSwapped) { s.zSwapped = true; setZone((s.zone + 1) % ZONES.length); }
        if (s.zGust <= 0) { s.zGust = 0; s.zSwapped = false; s.zoneT = 0; scene.fog.near = 38; scene.fog.far = 92; }
      }
    }
    // Kar yağışı (tek çizim çağrısı)
    const flakes = 260;
    const flakeGeo = new THREE.BufferGeometry();
    const fp = new Float32Array(flakes * 3);
    for (let i = 0; i < flakes; i++) { fp[i * 3] = rand(-14, 14); fp[i * 3 + 1] = rand(0, 12); fp[i * 3 + 2] = rand(-60, 6); }
    flakeGeo.setAttribute('position', new THREE.BufferAttribute(fp, 3));
    const snowPts = new THREE.Points(flakeGeo, new THREE.PointsMaterial({ color: 0xffffff, size: 0.09, transparent: true, opacity: 0.85 }));
    scene.add(snowPts);

    /* Oyuncu ve Zibo: düz görseller (sprite) */
    // Oyuncu: eklemli 3D karakter (akıcı koşu animasyonu)
    // Çizimi olan karakter kendi Gemini çizimleriyle koşar; yoksa 3D parça karakter.
    // Kahraman artık GERÇEK 3D (toon). Eski kare-kare sprite yalnızca CZ.HERO_SPRITES açıksa.
    const hero = CZ.kk && CZ.kk.ready() && !CZ.HERO_SPRITES ? CZ.kk.hero(THREE, opts.avatar) : CZ.toonHero && !CZ.HERO_SPRITES ? CZ.toonHero(THREE, opts.avatar) : (CZ.chars && CZ.chars.hasArt(opts.avatar) ? CZ.heroSprite(THREE, opts.avatar) : CZ.hero3d(THREE, opts.avatar));
    if (CZ.applySkin && CZ.skinOf) CZ.applySkin(hero.root, CZ.skinOf(opts.avatar));   // (28 Kas) kostüm
    // (28 Kas) KIZAK ATAĞI artık görünür: kahraman kızağa biner (renk Güçler ekranından seçilir)
    const SLED_COL = { red: [0xc8242e, 0xffcf3a], blue: [0x2f6fd6, 0xffffff], gold: [0xf3c33c, 0x8a1a1a], black: [0x22222a, 0x7fe0ff] }[(CZ.state && CZ.state.data.sledSkin) || 'red'] || [0xc8242e, 0xffcf3a];
    const sledRide = new THREE.Group();
    { const a = CZ.style.mat({ color: SLED_COL[0] }), b2 = CZ.style.mat({ color: SLED_COL[1] });
      sledRide.add(mesh(GEO.box, a, 0.8, 0.14, 1.5, 0, 0.26, 0));
      sledRide.add(mesh(GEO.box, a, 0.8, 0.4, 0.14, 0, 0.42, -0.72));
      [-0.34, 0.34].forEach(x => { sledRide.add(mesh(GEO.box, b2, 0.07, 0.07, 1.7, x, 0.06, 0.05)); sledRide.add(mesh(GEO.box, b2, 0.07, 0.22, 0.07, x, 0.15, -0.4)); sledRide.add(mesh(GEO.box, b2, 0.07, 0.22, 0.07, x, 0.15, 0.4)); });
      sledRide.visible = false; scene.add(sledRide); }
    scene.add(hero.root); shadowOn(hero.root);
    const pShadow = mesh(GEO.circle, M.shadow, 1.1, 0.7, 1, 0, 0.02, 0);
    pShadow.rotation.x = -Math.PI / 2;
    scene.add(pShadow);
    const weaponMat = new THREE.SpriteMaterial({ transparent: true });
    const weaponSp = new THREE.Sprite(weaponMat);
    weaponSp.center.set(0.3, 0.1);
    weaponSp.visible = false;
    hero.weaponSlot.add(weaponSp);
    if (hero.setWeapon) hero.setWeapon(opts.weaponId || 'snowball');
    const ziboMat = new THREE.SpriteMaterial({ transparent: true });
    const zibo = new THREE.Sprite(ziboMat);
    if (opts.ziboTint) ziboMat.color.setHex(opts.ziboTint);
    zibo.center.set(0.5, 0);
    // 3D Zibo: sprite görünmez kalır (konum/ölçek hesapları onunla), çizilen 3D goblin.
    const SKIN = { 0x9fdcff: 0x8fd6ff, 0xd9b0ff: 0xc79bff, 0xffb59e: 0xff9a6a, 0xffe48a: 0xe8c040 };
    const zibo3 = CZ.kk && CZ.kk.ready() && !CZ.HERO_SPRITES ? CZ.kk.zibo(THREE, opts.ziboTint ? SKIN[opts.ziboTint] : null) : CZ.toonZibo && !CZ.HERO_SPRITES ? CZ.toonZibo(THREE, opts.ziboTint ? SKIN[opts.ziboTint] : null) : null;
    if (zibo3) { scene.add(zibo3.root); shadowOn(zibo3.root); if (opts.ziboCrown) zibo3.setCrown(true); }
    let jet = null;
    if (zibo3) {
      jet = new THREE.Group();
      const tank = CZ.style.mat({ color: 0x9aa4b4 }), red = CZ.style.mat({ color: 0xd8282a });
      [-0.16, 0.16].forEach(x => {
        const c1 = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.5, 10), tank); c1.position.set(x, 1.05, 0.3); jet.add(c1);
        const cap = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 6), red); cap.position.set(x, 1.3, 0.3); jet.add(cap);
        const noz = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.14, 8), tank); noz.position.set(x, 0.75, 0.3); noz.rotation.x = Math.PI; jet.add(noz);
      });
      const fl = [-0.16, 0.16].map(x => { const f = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex('rgba(255,150,40,1)'), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); f.position.set(x, 0.55, 0.3); f.center.set(0.5, 1); jet.add(f); return f; });
      jet.userData.fl = fl;
      jet.visible = false;
      zibo3.root.add(jet);
      // (28 Kas) Zibo'nun sırtında çaldığı altın çuvalı (hikâye ekranda görünsün)
      if (opts.endless) {
        const sack = new THREE.Group(), cloth = CZ.style.mat({ color: 0x8a5a2a }), rope = CZ.style.mat({ color: 0xd8b060 }), au = CZ.style.mat({ color: 0xffc928, emissive: 0x5a3a00 });
        const b1 = new THREE.Mesh(new THREE.SphereGeometry(0.34, 14, 10), cloth); b1.scale.set(1, 1.1, 0.85); sack.add(b1);
        const nk = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.16, 0.16, 10), cloth); nk.position.y = 0.38; sack.add(nk);
        const rp = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.03, 6, 14), rope); rp.rotation.x = Math.PI / 2; rp.position.y = 0.33; sack.add(rp);
        for (let i = 0; i < 5; i++) { const cn = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.025, 12), au); cn.position.set(rand(-0.1, 0.1), 0.47 + i * 0.012, rand(-0.06, 0.06)); cn.rotation.set(rand(-0.6, 0.6), 0, rand(-0.6, 0.6)); sack.add(cn); }
        sack.position.set(0.28, 0.72, 0.22); sack.rotation.z = -0.35; sack.scale.setScalar(0.62);
        sack.traverse(m => { if (m.isMesh) m.castShadow = true; });
        zibo3.root.add(sack);
      }
    }
    function syncZibo3(dt) {
      if (!zibo3) return;
      zibo.material.opacity = 0;
      if (crown) crown.visible = false;
      zibo3.root.position.copy(zibo.position);
      zibo3.root.rotation.z = zibo.material.rotation || 0;
      const sy = zibo.userData.sy || 1;
      const ZS = opts.endless ? 1.3 : 1; zibo3.root.scale.set(ZS, sy * ZS, ZS);   // (28 Kas) Zibo daha büyük ve okunaklı
      // yakınken arada omzunun üstünden geriye bakıp dil çıkarır (yüzü görünsün)
      s.lookBackT = (s.lookBackT || 0) - dt; if (s.lookBackT < -4) s.lookBackT = 1.1;
      zibo3.root.rotation.y = (zibo3.root.rotation.y || 0) + ((s.lookBackT > 0 && opts.endless ? Math.PI * 0.75 : 0) - (zibo3.root.rotation.y || 0)) * Math.min(1, dt * 8);
      const f = s.ziboForce || '';
      zibo3.update(dt, {
        running: s.running || s.catching ? !(s.catching && s.catching > 0.6) : false,
        dizzy: f === 'dizzy' || s.ziboHitT > 0,
        look: (s.laughT > 0) || f === 'laugh' || f === 'tongue',
        throwing: s.ziboPose > 0 && !s.catching,
        air: zibo.position.y > 0.3 && !!s.zj
      });
    }
    zibo.position.set(0, 0, -17);
    scene.add(zibo);
    // Yardımcı hayvan: kahramanın yanında koşar; tilki ara ara Zibo'ya atılır.
    let petSp = null;
    const petState = { dash: 0 };
    if (opts.pet) {
      const im = new Image();
      im.onload = () => {
        if (!s.alive) return;
        const tx = new THREE.Texture(im); tx.needsUpdate = true;
        petSp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tx, transparent: true }));
        petSp.center.set(0.5, 0);
        const hh = opts.pet.id === 'fox' ? 0.95 : 0.85;
        petSp.scale.set(hh * im.width / im.height, hh, 1);
        scene.add(petSp);
      };
      im.src = CZ.petArt(opts.pet.id, 'back');
    }
    function petStep(dt) {
      if (!petSp) return;
      // Altın Avı'nda tilki kendi kendine Zibo'nun çuvalına atılır
      if (!CHASE && s.running && opts.pet.id === 'fox') {
        petState.timer = (petState.timer == null ? CZ.petFx.foxEvery(opts.pet.lvl) : petState.timer) - dt;
        if (petState.timer <= 0) { petState.timer = CZ.petFx.foxEvery(opts.pet.lvl) + 2; petDash(huntHit); }
      }
      const side = s.lane >= LANES - 1 ? -1 : 1;
      let x = s.px + side * 0.85, y = Math.abs(Math.sin(s.frame * 11)) * 0.12, z = 0.35;
      if (petState.dash > 0) {
        petState.dash -= dt;
        const k = 1 - Math.max(0, petState.dash) / 0.9;
        const e = Math.sin(k * Math.PI);
        x += (zibo.position.x - x) * e; z += (zibo.position.z + 0.6 - z) * e; y += e * 1.2;
        if (k > 0.45 && !petState.hit) { petState.hit = true; ziboHit(); if (petState.onHit) petState.onHit(); }
      }
      petSp.position.set(x, y, z);
    }
    function petDash(onHit) { if (!petSp || petState.dash > 0) return; petState.dash = 0.9; petState.hit = false; petState.onHit = onHit; }

    // Kral Zibo'nun tacı
    let crown = null;
    if (opts.ziboCrown) {
      const cv = document.createElement('canvas'); cv.width = cv.height = 128;
      const g = cv.getContext('2d'); g.font = '100px serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('👑', 64, 70);
      crown = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(cv), transparent: true }));
      crown.scale.set(0.8, 0.8, 1);
      scene.add(crown);
    }
    // Her silahın kendi mermisi: kartopu, buz topu, dönen şeker kamışı, kar tanesi, yıldırım.
    const W = opts.weaponId || 'snowball';
    const SHOT = {
      snowball: { tex: null, size: 0.45, color: '#f4fbff', trail: '#ffffff', spin: 0 },
      sling: { tex: null, size: 0.4, color: '#f4fbff', trail: '#ffffff', spin: 0, speed: 1.4 },
      candy: { tex: 'weapon', size: 0.6, color: '#ff6b6b', trail: '#ff8a8a', spin: 14 },
      ice: { tex: null, size: 0.6, color: '#9fe0ff', trail: '#9fe0ff', spin: 0, glow: true },
      staff: { tex: 'flake', size: 0.65, color: '#c9e8ff', trail: '#bfe4ff', spin: 6, glow: true },
      thunder: { tex: 'bolt', size: 0.7, color: '#ffe36e', trail: '#ffe36e', spin: 0, glow: true, flash: true }
    }[W] || { size: 0.45, color: '#f4fbff', trail: '#fff' };
    const flakeTex = () => canvasTex(64, 64, (x) => { x.strokeStyle = '#eaf6ff'; x.lineWidth = 6; x.lineCap = 'round'; for (let a = 0; a < 6; a++) { x.save(); x.translate(32, 32); x.rotate(a * Math.PI / 3); x.beginPath(); x.moveTo(0, 0); x.lineTo(0, -26); x.moveTo(0, -14); x.lineTo(-8, -20); x.moveTo(0, -14); x.lineTo(8, -20); x.stroke(); x.restore(); } });
    const boltTex = () => canvasTex(64, 64, (x) => { x.fillStyle = '#ffe36e'; x.strokeStyle = '#a86a00'; x.lineWidth = 3; x.beginPath(); x.moveTo(36, 2); x.lineTo(14, 36); x.lineTo(30, 36); x.lineTo(22, 62); x.lineTo(50, 24); x.lineTo(34, 24); x.lineTo(44, 2); x.closePath(); x.fill(); x.stroke(); });
    const ballMat = new THREE.SpriteMaterial({ map: SHOT.tex === 'flake' ? flakeTex() : SHOT.tex === 'bolt' ? boltTex() : glowTex(SHOT.color), transparent: true, depthWrite: false, blending: SHOT.glow && !SHOT.tex ? THREE.AdditiveBlending : THREE.NormalBlending });
    if (SHOT.tex === 'weapon' && opts.weaponArt) imageTex(CZ.art(opts.weaponArt), 128).then(tx => { if (tx) { ballMat.map = tx; ballMat.needsUpdate = true; } });
    const haloMat = SHOT.glow ? new THREE.SpriteMaterial({ map: glowTex(SHOT.color), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }) : null;
    // Güç simgeleri: renkli rozet + çizim (emojiye güvenmeden, her telefonda aynı)
    const badge = (bg, draw) => new THREE.SpriteMaterial({ map: canvasTex(128, 128, (x) => {
      x.fillStyle = 'rgba(0,0,0,.25)'; x.beginPath(); x.arc(64, 68, 56, 0, 7); x.fill();
      x.fillStyle = bg; x.beginPath(); x.arc(64, 62, 54, 0, 7); x.fill();
      x.lineWidth = 7; x.strokeStyle = '#fff'; x.stroke();
      x.save(); x.translate(64, 62); draw(x); x.restore();
    }), transparent: true });
    const powerMats = {
      magnet: badge('#d63a3a', x => { x.lineWidth = 16; x.strokeStyle = '#fff'; x.beginPath(); x.arc(0, -4, 22, Math.PI, 0, true); x.stroke(); x.fillStyle = '#cfd6e2'; x.fillRect(-30, -6, 16, 16); x.fillRect(14, -6, 16, 16); }),
      double: badge('#f2b51e', x => { x.fillStyle = '#5a2d00'; x.font = '900 52px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('x2', 0, 4); }),
      boots: badge('#2fa05a', x => { x.fillStyle = '#fff'; x.beginPath(); x.moveTo(-26, 4); x.lineTo(-26, -26); x.lineTo(-6, -26); x.lineTo(-6, -6); x.lineTo(26, 0); x.lineTo(26, 12); x.lineTo(-26, 12); x.closePath(); x.fill(); x.strokeStyle = '#ffe27a'; x.lineWidth = 5; x.beginPath(); for (let i = 0; i < 4; i++) { x.moveTo(-18 + i * 12, 16); x.lineTo(-12 + i * 12, 30); } x.stroke(); }),
      sleigh: badge('#2f5fd8', x => { x.fillStyle = '#e8302e'; x.beginPath(); x.moveTo(-28, -10); x.lineTo(18, -10); x.quadraticCurveTo(30, -10, 30, -24); x.lineTo(30, 10); x.lineTo(-24, 10); x.closePath(); x.fill(); x.strokeStyle = '#ffe27a'; x.lineWidth = 5; x.beginPath(); x.moveTo(-32, 20); x.lineTo(26, 20); x.quadraticCurveTo(36, 20, 34, 10); x.stroke(); x.fillStyle = '#fff'; x.beginPath(); x.arc(-14, -16, 7, 0, 7); x.fill(); })
    };
    const powerGlow = new THREE.SpriteMaterial({ map: glowTex('rgba(255,240,170,.85)'), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
    const sparkMat = new THREE.SpriteMaterial({ map: glowTex('rgba(255,220,90,1)'), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });

    const T = {};
    const loads = [
      ...['run1', 'run2', 'laugh', 'throw', 'dizzy', 'tongue', 'vrun0', 'vrun1', 'vrun2', 'vrun3', 'vrun4', 'vrun5', 'vrun6', 'vrun7'].map(f => imageTex(CZ.art('zibo.' + f), 384).then(x => { T['z_' + f] = x; })),
      opts.weaponArt ? imageTex(CZ.art(opts.weaponArt), 256).then(x => { T.weapon = x; }) : null,
      (opts.loot || (!CHASE && 'gold.chest_gold')) ? imageTex(CZ.art(opts.loot || 'gold.chest_gold'), 256).then(x => { T.loot = x; }) : null
    ];
    const ready = Promise.all(loads).then(() => {
      setZiboFrame('run1');
      if (T.weapon) { weaponMat.map = T.weapon; weaponMat.needsUpdate = true; weaponSp.scale.set(0.5 * T.weapon.userData.ratio, 0.5, 1); }
    });
    function setZiboFrame(f) {
      const tex = T['z_' + f] || T.z_run1;
      if (!tex || ziboMat.map === tex) return;
      ziboMat.map = tex; ziboMat.needsUpdate = true;
      zibo.scale.set((CHASE ? 2.5 : 1.7) * tex.userData.ratio, (CHASE ? 2.5 : 1.7) * (zibo.userData.sy || 1), 1);
    }

    /* ---------- Kovalamaca yardımcıları: bomba, uyarı şeridi, kanca ---------- */
    let lootSp = null;
    ready.then(() => {
      if (!T.loot) return;
      lootSp = new THREE.Sprite(new THREE.SpriteMaterial({ map: T.loot }));
      lootSp.scale.set(0.7 * T.loot.userData.ratio, 0.7, 1);
      scene.add(lootSp);
    });
    // Uyarı: kırmızı-sarı tehlike çizgili, kenarları yumuşak ışıyan şerit (düz dikdörtgen değil).
    const warnTex = canvasTex(64, 256, (x, w, hh) => {
      const g = x.createLinearGradient(0, 0, w, 0);
      g.addColorStop(0, 'rgba(255,40,40,0)'); g.addColorStop(0.18, 'rgba(255,40,40,.9)'); g.addColorStop(0.82, 'rgba(255,40,40,.9)'); g.addColorStop(1, 'rgba(255,40,40,0)');
      x.fillStyle = g; x.fillRect(0, 0, w, hh);
      x.fillStyle = 'rgba(255,220,60,.85)';
      for (let y = 0; y < hh; y += 32) { x.beginPath(); x.moveTo(10, y); x.lineTo(32, y + 14); x.lineTo(54, y); x.lineTo(54, y + 10); x.lineTo(32, y + 24); x.lineTo(10, y + 10); x.fill(); }
    }, [1, 3]);
    const warnMat = new THREE.MeshBasicMaterial({ map: warnTex, transparent: true, opacity: 0, depthWrite: false });
    const warns = [];
    if (CHASE) for (let l = 0; l < LANES; l++) {
      const w = mesh(GEO.plane, warnMat.clone(), LANE_W * 0.92, 9, 1, laneX(l), 0.02, -1.5);
      w.rotation.x = -Math.PI / 2;
      scene.add(w);
      warns.push(w);
    }
    const bombTex = CHASE ? canvasTex(128, 128, (x) => {
      x.fillStyle = '#22252e'; x.beginPath(); x.arc(64, 72, 46, 0, 7); x.fill();
      x.fillStyle = 'rgba(255,255,255,.35)'; x.beginPath(); x.arc(48, 56, 12, 0, 7); x.fill();
      x.strokeStyle = '#8a6a3a'; x.lineWidth = 8; x.beginPath(); x.moveTo(64, 28); x.quadraticCurveTo(76, 10, 92, 14); x.stroke();
      x.fillStyle = '#ffcf3a'; x.beginPath(); x.arc(94, 14, 9, 0, 7); x.fill();
    }) : null;
    // 3D bomba: siyah gövde, fitil, fitilde titreyen kıvılcım
    const bombBody = CHASE ? CZ.style.mat({ color: 0x24262e }) : null;
    const bombGeo = CHASE ? new THREE.SphereGeometry(0.34, 16, 12) : null;
    const fuseMat = CHASE ? CZ.style.mat({ color: 0x8a6a3a }) : null;
    const fuseSparkMat = CHASE ? new THREE.SpriteMaterial({ map: canvasTex(64, 64, (x) => { const g = x.createRadialGradient(32, 32, 0, 32, 32, 30); g.addColorStop(0, '#fff'); g.addColorStop(0.3, '#ffe27a'); g.addColorStop(0.6, 'rgba(255,120,30,.7)'); g.addColorStop(1, 'rgba(255,80,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); }), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }) : null;
    function makeBomb() {
      const g = new THREE.Group();
      const b = new THREE.Mesh(bombGeo, bombBody); g.add(b);
      const shine = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.5 }));
      shine.position.set(-0.13, 0.15, 0.24); g.add(shine);
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.1, 10), bombBody); cap.position.y = 0.34; g.add(cap);
      const fuse = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.22, 6), fuseMat); fuse.position.set(0.05, 0.47, 0); fuse.rotation.z = -0.4; g.add(fuse);
      const sp = new THREE.Sprite(fuseSparkMat); sp.position.set(0.1, 0.58, 0); sp.scale.set(0.4, 0.4, 1); g.add(sp);
      g.userData.spark = sp;
      return g;
    }
    // yere iniş hedefi: kırmızı halka + dolan disk (patlamaya kalan süre)
    const ringTex = CHASE ? canvasTex(128, 128, (x) => { x.strokeStyle = 'rgba(255,60,40,1)'; x.lineWidth = 10; x.beginPath(); x.arc(64, 64, 56, 0, 7); x.stroke(); x.strokeStyle = 'rgba(255,230,120,.9)'; x.lineWidth = 4; x.setLineDash([10, 8]); x.beginPath(); x.arc(64, 64, 44, 0, 7); x.stroke(); }) : null;
    const fillTex = CHASE ? canvasTex(128, 128, (x) => { const g = x.createRadialGradient(64, 64, 0, 64, 64, 60); g.addColorStop(0, 'rgba(255,90,40,.75)'); g.addColorStop(1, 'rgba(255,40,30,.25)'); x.fillStyle = g; x.beginPath(); x.arc(64, 64, 60, 0, 7); x.fill(); }) : null;
    const ringMat = CHASE ? new THREE.MeshBasicMaterial({ map: ringTex, transparent: true, depthWrite: false }) : null;
    const fillMat = CHASE ? new THREE.MeshBasicMaterial({ map: fillTex, transparent: true, depthWrite: false }) : null;
    // patlama: parlama küresi, yerde şok halkası, duman, kıvılcım, sarsıntı
    const boomMat = CHASE ? new THREE.MeshBasicMaterial({ color: 0xffb04a, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }) : null;
    const smokeMat = CHASE ? new THREE.SpriteMaterial({ map: canvasTex(64, 64, (x) => { const g = x.createRadialGradient(32, 32, 0, 32, 32, 30); g.addColorStop(0, 'rgba(90,90,100,.9)'); g.addColorStop(1, 'rgba(90,90,100,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); }), transparent: true, depthWrite: false }) : null;
    const booms = [];
    function boom(pos) {
      const ball = new THREE.Mesh(new THREE.SphereGeometry(0.5, 16, 12), boomMat.clone());
      ball.position.copy(pos); scene.add(ball);
      const wave = new THREE.Mesh(GEO.plane, ringMat.clone()); wave.rotation.x = -Math.PI / 2; wave.position.set(pos.x, 0.05, pos.z); scene.add(wave);
      const puffs = [];
      for (let i = 0; i < 6; i++) { const p = new THREE.Sprite(smokeMat.clone()); p.position.set(pos.x + rand(-0.4, 0.4), 0.4 + rand(0, 0.4), pos.z + rand(-0.3, 0.3)); p.scale.setScalar(0.6); scene.add(p); puffs.push({ p, v: new THREE.Vector3(rand(-0.6, 0.6), rand(1, 2), rand(-0.4, 0.4)) }); }
      booms.push({ ball, wave, puffs, t: 0 });
      sparks(pos, 14, '#ff8a3a'); sparks(pos, 10, '#ffe27a');
      s.shake = Math.max(s.shake || 0, 0.25);
    }
    function boomStep(dt) {
      for (let i = booms.length - 1; i >= 0; i--) {
        const B = booms[i];
        B.t += dt;
        const k = B.t / 0.6;
        B.ball.scale.setScalar(1 + k * 2.6); B.ball.material.opacity = Math.max(0, 1 - k * 1.6);
        B.wave.scale.setScalar(0.5 + k * 5); B.wave.material.opacity = Math.max(0, 1 - k);
        B.wave.position.z += s.speed * dt; B.ball.position.z += s.speed * dt;
        B.puffs.forEach(q => { q.p.position.addScaledVector(q.v, dt); q.p.position.z += s.speed * dt * 0.6; q.p.scale.setScalar(0.6 + k * 1.6); q.p.material.opacity = Math.max(0, 0.9 - k * 0.9); });
        if (k >= 1.4) { scene.remove(B.ball, B.wave); B.ball.geometry.dispose(); B.ball.material.dispose(); B.wave.material.dispose(); B.puffs.forEach(q => { scene.remove(q.p); q.p.material.dispose(); }); booms.splice(i, 1); }
      }
    }
    const chainMat = new THREE.MeshBasicMaterial({ color: 0xd8dde8 });
    const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1, 6), chainMat);
    chain.visible = false;
    scene.add(chain);
    function chaseFx(dt) {
      // şerit uyarısı artık hafif (asıl uyarı yerdeki halka)
      warns.forEach((w, l) => {
        const on = s.bombs.some(b => b.lane === l && b.t > 0.2);
        w.material.opacity = on ? 0.18 + Math.abs(Math.sin(s.frame * 8)) * 0.14 : Math.max(0, w.material.opacity - dt * 3);
      });
      warnTex.offset.y -= dt * 1.6;
      boomStep(dt);
      for (let i = s.bombs.length - 1; i >= 0; i--) {
        const b = s.bombs[i];
        b.t += dt;
        // 0-0.22 sn: Zibo döner ve atar · uçuş · %72'de yere düşer, yerde fitil yanar, sonunda patlar
        const T0 = Math.min(0.22, b.dur * 0.2), T1 = b.dur * 0.72;
        if (b.x0 === undefined && b.t >= T0) { b.x0 = zibo.position.x; b.y0 = zibo.position.y + 1.3; b.z0 = zibo.position.z; b.sp.visible = true; CZ.audio.sfx('throw'); }
        // halka oyuncunun hizasına gelecek yerde: patlama anında z ≈ -0.6
        const zAt = tt => -0.6 - s.speed * Math.max(0, b.dur - tt);
        const zl = zAt(b.t);
        b.ring.visible = b.fill.visible = b.t >= T0;
        b.ring.position.set(laneX(b.lane), 0.04, zl); b.fill.position.set(laneX(b.lane), 0.045, zl);
        const left = Math.max(0, 1 - b.t / b.dur);
        b.ring.scale.setScalar(1.9 + Math.sin(s.frame * 14) * 0.1);
        b.fill.scale.setScalar(1.85 * (1 - left));
        if (b.x0 !== undefined) {
          if (b.t < T1) {
            const k = (b.t - T0) / (T1 - T0);
            const tz = zAt(T1);
            b.sp.position.set(b.x0 + (laneX(b.lane) - b.x0) * k, b.y0 * (1 - k) + Math.sin(k * Math.PI) * 3.6 + 0.34 * k, b.z0 + (tz - b.z0) * k);
            b.sp.rotation.x += dt * 9; b.sp.rotation.z += dt * 5;
            if (Math.random() < 0.5) sparks(b.sp.position.clone(), 1, '#c8c8d0', 0.12);
          } else {
            // yerde: dünya ile birlikte gelir, sekip titrer, kıvılcım hızlanır
            b.sp.position.set(laneX(b.lane), 0.34 + Math.abs(Math.sin((b.t - T1) * 18)) * 0.06 * left, zl);
            b.sp.rotation.set(0, 0, Math.sin(s.frame * 30) * 0.12);
            if (!b.landed) { b.landed = true; sparks(b.sp.position.clone(), 6, '#eaf6ff', 0.2); CZ.audio.vibrate(8); }
          }
          const spk = b.sp.userData.spark;
          spk.scale.setScalar(0.3 + Math.random() * 0.25 + (1 - left) * 0.3);
        }
        if (b.t >= b.dur) {
          scene.remove(b.sp, b.ring, b.fill);
          s.bombs.splice(i, 1);
          boom(new THREE.Vector3(laneX(b.lane), 0.6, zAt(b.dur)));
        }
      }
      if (s.hookFx > 0) {
        s.hookFx -= dt;
        const from = new THREE.Vector3(s.px + 0.25, s.py + 1.3, -0.2);
        const to = s.hookHit ? new THREE.Vector3(zibo.position.x, 0.9, zibo.position.z) : new THREE.Vector3(s.px, 1.4, -14);
        const mid = from.clone().add(to).multiplyScalar(0.5);
        chain.position.copy(mid);
        chain.scale.set(1, from.distanceTo(to) * Math.min(1, (0.3 - s.hookFx) * 8 + 0.2), 1);
        chain.lookAt(to);
        chain.rotateX(Math.PI / 2);
        chain.visible = true;
      } else chain.visible = false;
    }

    /* ---------- Engeller ve toplanacaklar ---------- */
    // Kaldırılan engelin kendine ait (pişirilmiş) geometrisini ve soluklaşma malzemelerini GPU'dan sil.
    // Eskiden silinmiyordu: koşu uzadıkça bellek dolup takılma yapıyordu.
    function drop(o) {
      scene.remove(o.mesh);
      o.mesh.traverse(c => { if (c.userData && c.userData.own && c.geometry) c.geometry.dispose(); });
      if (o.fadeMats) { o.fadeMats.forEach(m => m.dispose()); o.fadeMats = null; }
    }
    // (28 Kas) Yüksek kontrast (renk körü dostu): her engelin altına sarı-siyah tehlike şeridi
    const HICON = !!(CZ.state && CZ.state.data.hiConS === 'on');
    const hazMat = HICON ? new THREE.MeshBasicMaterial({ map: canvasTex(64, 64, (x, w, hh) => { x.fillStyle = '#ffd400'; x.fillRect(0, 0, w, hh); x.fillStyle = '#111'; for (let i = -64; i < 64; i += 22) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i + 11, 0); x.lineTo(i + 75, hh); x.lineTo(i + 64, hh); x.fill(); } }, [1, 2]) }) : null;
    function addObj(o) {
      if (o.mesh.isGroup && !o.mesh.userData.noBake) { if (o.mesh.userData.wobble) o.mesh.children.forEach(u => u.isGroup && bake(u)); else bake(o.mesh); }
      if (HICON && o.type !== 'deco') { const hz = mesh(GEO.plane, hazMat, LANE_W * 0.95, (o.len || 1) + 0.8, 1, 0, 0.03, 0); hz.rotation.x = -Math.PI / 2; o.mesh.add(hz); }
      if (o.type !== 'deco') shadowOn(o.mesh);
      o.mesh.position.z = SPAWN_Z; scene.add(o.mesh); s.objs.push(o); return o;
    }
    // TÜNEL (sürpriz an): yolun üstünü kaplayan taş kemerli tünel, içinde renkli Noel ışıkları.
    // Engel değildir; içinde de engeller gelir. Girince ışık kararır, çıkınca açılır.
    const TUN = { stone: CZ.style.mat({ color: 0x6a6f80 }), dark: CZ.style.mat({ color: 0x2a2d3a }), trim: CZ.style.mat({ color: 0xe8b830 }), snow: CZ.style.mat({ color: 0xf4f8ff }) };
    const bulbMats = [0xff4a4a, 0x4aff7a, 0xffd84a, 0x4ab0ff].map(c => new THREE.MeshBasicMaterial({ color: c }));
    function tunnel() {
      const g = new THREE.Group();
      const W = LANES * LANE_W + 1.2, H = 7.2, L = 18;
      g.add(mesh(GEO.box, TUN.dark, W + 1.4, 0.6, L, 0, H, 0));                 // tavan
      [-1, 1].forEach(sd => g.add(mesh(GEO.box, TUN.stone, 0.7, H, L, sd * (W / 2 + 0.35), H / 2, 0)));   // yan duvarlar
      // giriş kemeri (ön yüz) ve üstünde kar
      const fz = L / 2;
      g.add(mesh(GEO.box, TUN.stone, W + 3, 1.6, 0.8, 0, H + 0.5, -fz));
      g.add(mesh(GEO.box, TUN.trim, W + 3.1, 0.25, 0.85, 0, H - 0.3, -fz));
      g.add(mesh(GEO.box, TUN.snow, W + 3.2, 0.35, 0.95, 0, H + 1.4, -fz));
      [-1, 1].forEach(sd => g.add(mesh(GEO.box, TUN.stone, 1.2, H + 1, 0.9, sd * (W / 2 + 0.9), (H + 1) / 2, -fz)));
      // tavanda ışık dizileri
      const bulbGeo = new THREE.SphereGeometry(0.11, 6, 4);
      for (let z = -fz + 1; z < fz; z += 1.2) [-1.4, 0, 1.4].forEach((x, k) => {
        const b = new THREE.Mesh(bulbGeo, bulbMats[(Math.round(z) + k) & 3]); b.position.set(x * LANE_W / 1.6, H - 0.35, z); g.add(b);
      });
      const o = addObj({ type: 'deco', lane: -9, len: L, mesh: g });
      o.mesh.position.z = SPAWN_Z - 2;
      return o;
    }

    function hurdle(lane) {          // alçak: hediye kutusu sırası → ZIPLA
      const g = new THREE.Group();
      g.add(mesh(GEO.box, pick(M.gifts), 0.62, 0.62, 0.62, -0.32, 0.31, 0));
      g.add(mesh(GEO.box, pick(M.gifts), 0.62, 0.62, 0.62, 0.32, 0.31, 0));
      g.add(mesh(GEO.box, pick(M.gifts), 0.44, 0.44, 0.44, 0, 0.84, 0.05));
      g.position.x = laneX(lane);
      return addObj({ type: 'low', lane, len: 0.7, top: 0.75, mesh: g });
    }
    // (28 Kas) yeni engel: sana doğru yuvarlanan dev kartopu → ZIPLA (dönerek gelir)
    const ballGeo = new THREE.IcosahedronGeometry(0.62, 1);
    function rollball(lane) {
      const g = new THREE.Group();
      const b = new THREE.Mesh(ballGeo, M.snowman); b.position.y = 0.62; b.userData.spin = true; g.add(b);
      const sp = mesh(GEO.circle, M.shadow, 1.3, 0.9, 1, 0, 0.02, 0); sp.rotation.x = -Math.PI / 2; g.add(sp);
      g.position.x = laneX(lane);
      g.userData.noBake = true;
      return addObj({ type: 'low', lane, len: 1.2, top: 1.25, mesh: g, vz: 7, roll: b });
    }
    function snowman(lane) {         // alçak (ama daha yüksek): kardan adam → ZIPLA
      const g = new THREE.Group();
      g.add(mesh(GEO.cyl, M.snowman, 0.42, 0.01, 0.42, 0, 0.005, 0));
      const b1 = new THREE.Mesh(new THREE.SphereGeometry(0.42, 14, 10), M.snowman); b1.position.y = 0.4; g.add(b1);
      const b2 = new THREE.Mesh(new THREE.SphereGeometry(0.3, 14, 10), M.snowman); b2.position.y = 0.95; g.add(b2);
      [0.38, 0.55, 0.72].forEach(y => g.add(mesh(GEO.box, M.coal, 0.07, 0.07, 0.07, 0, y, 0.4)));
      g.add(mesh(GEO.cone, M.carrot, 0.05, 0.25, 0.05, 0, 0.97, 0.36).rotateX(Math.PI / 2));
      g.add(mesh(GEO.cyl, M.coal, 0.22, 0.04, 0.22, 0, 1.2, 0));
      g.add(mesh(GEO.cyl, M.coal, 0.15, 0.24, 0.15, 0, 1.34, 0));
      g.add(mesh(GEO.box, M.bow, 0.5, 0.1, 0.1, 0, 0.78, 0.12));
      g.position.x = laneX(lane);
      return addObj({ type: 'low', lane, len: 0.8, top: 1.15, mesh: g });
    }
    // Kızak treni: üstüne zıplanır ya da önündeki rampadan çıkılır, tepesinde koşulur (Subway'deki tren gibi).
    // NOEL EKSPRESİ (Subway Surfers'taki gibi): karakterden yüksek, normal zıplamayla çıkılmaz.
    // Rampadan koşarak çıkılır (ya da süper zıplamayla), çatısında koşulur. Bazıları karşıdan gelir!
    const TRAIN_TOP = 2.3;
    const FLY_H = 6.4;
    const TM = {
      body: [0xc8302a, 0x2a7a46, 0x2f5fb8].map(c => CZ.style.mat({ color: c })),
      cream: CZ.style.mat({ color: 0xf3e6c8 }),
      gold: CZ.style.mat({ color: 0xe8b830 }),
      glass: CZ.style.mat({ color: 0x23344f }),
      lit: new THREE.MeshBasicMaterial({ color: 0xffd98a }),
      dark: CZ.style.mat({ color: 0x2a2a32 }),
      steel: CZ.style.mat({ color: 0x8a8f9c }),
      snow: CZ.style.mat({ color: 0xf4f8ff }),
      rampA: CZ.style.mat({ color: 0x8a5a32 }),
      hazY: CZ.style.mat({ color: 0xf2c230 }),
      hazK: CZ.style.mat({ color: 0x24242a }),
      head: new THREE.MeshBasicMaterial({ color: 0xfff6c8 })
    };
    // çatı: tren boyunca yatık, basık kubbe (alt yarısı gövdenin içinde kalır)
    const roofGeoT = new THREE.CylinderGeometry(0.64, 0.64, 1, 16);
    roofGeoT.rotateX(Math.PI / 2);
    const wheelGeo = new THREE.CylinderGeometry(0.18, 0.18, 0.08, 12); wheelGeo.rotateZ(Math.PI / 2);
    const headGlow = new THREE.SpriteMaterial({ map: glowTex('rgba(255,245,200,1)'), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
    function car(g, zc, wl, mat, front) {
      const H = TRAIN_TOP - 0.42;           // gövde (tekerlek boşluğu 0.25 + çatı payı)
      const yb = 0.3;
      g.add(mesh(GEO.box, mat, 1.28, H, wl, 0, yb + H / 2, zc));
      // krem bant + altın çizgi
      g.add(mesh(GEO.box, TM.cream, 1.3, 0.34, wl - 0.1, 0, yb + H * 0.62, zc));
      g.add(mesh(GEO.box, TM.gold, 1.31, 0.05, wl - 0.1, 0, yb + H * 0.62 - 0.2, zc));
      g.add(mesh(GEO.box, TM.gold, 1.31, 0.05, wl - 0.1, 0, yb + 0.1, zc));
      // pencereler (iki yanda), içi sarı ışık
      const nw = Math.max(2, Math.round(wl / 1.05));
      for (let k = 0; k < nw; k++) {
        const wz = zc - wl / 2 + (k + 0.5) * wl / nw;
        [-1, 1].forEach(sd => {
          g.add(mesh(GEO.box, TM.dark, 0.02, 0.42, wl / nw - 0.28, sd * 0.645, yb + H * 0.62, wz));
          g.add(mesh(GEO.box, k % 3 === 1 ? TM.glass : TM.lit, 0.02, 0.34, wl / nw - 0.36, sd * 0.65, yb + H * 0.62, wz));
        });
      }
      // kapı
      [-1, 1].forEach(sd => g.add(mesh(GEO.box, TM.dark, 0.02, H * 0.7, 0.55, sd * 0.645, yb + H * 0.38, zc)));
      // kubbeli çatı + kar
      const roof = new THREE.Mesh(roofGeoT, mat); roof.scale.set(1, 0.3, wl - 0.05); roof.position.set(0, yb + H, zc); g.add(roof);
      g.add(mesh(GEO.box, TM.snow, 0.8, 0.06, wl - 0.3, 0, yb + H + 0.17, zc));
      // boji ve tekerlekler
      [-1, 1].forEach(e => {
        const bz = zc + e * (wl / 2 - 0.7);
        g.add(mesh(GEO.box, TM.dark, 1.0, 0.18, 1.0, 0, 0.2, bz));
        [-1, 1].forEach(sd => [-0.3, 0.3].forEach(dz => { const w = new THREE.Mesh(wheelGeo, TM.steel); w.position.set(sd * 0.52, 0.18, bz + dz); g.add(w); }));
      });
      if (front) {
        // ön yüz (oyuncuya bakan): cam, iki far, tampon
        const fz = zc + wl / 2 + 0.01;
        g.add(mesh(GEO.box, TM.glass, 0.9, 0.5, 0.02, 0, yb + H * 0.68, fz));
        g.add(mesh(GEO.box, TM.gold, 1.1, 0.12, 0.06, 0, yb + 0.25, fz));
        g.add(mesh(GEO.box, TM.dark, 1.2, 0.22, 0.18, 0, 0.22, fz + 0.06));
        [-0.38, 0.38].forEach(x => g.add(mesh(GEO.cyl, TM.head, 0.13, 0.04, 0.13, x, yb + 0.5, fz + 0.02).rotateX(Math.PI / 2)));
      }
    }
    function train(lane, ramp, oncoming) {
      const g = new THREE.Group();
      const wagons = oncoming ? 3 : 3, wl = 4.2, gap = 0.3, rampLen = ramp ? 4.6 : 0;
      const bodyLen = wagons * wl + (wagons - 1) * gap;
      const len = bodyLen + rampLen;
      const z0 = -len / 2;
      const mat = pick(TM.body);
      for (let w = 0; w < wagons; w++) {
        const zc = z0 + w * (wl + gap) + wl / 2;
        car(g, zc, wl, w % 2 && !oncoming ? pick(TM.body) : mat, w === wagons - 1);
        if (w < wagons - 1) g.add(mesh(GEO.box, TM.dark, 1.0, TRAIN_TOP - 0.7, gap + 0.1, 0, 0.3 + (TRAIN_TOP - 0.7) / 2, zc + wl / 2 + gap / 2));
      }
      if (ramp) {
        // rampa: tahta yüzey, sarı-siyah uyarı şeritleri, yan korkuluk, ayaklar
        const rz = z0 + bodyLen + rampLen / 2;
        const slope = Math.atan2(TRAIN_TOP, rampLen);
        const hyp = Math.hypot(rampLen, TRAIN_TOP);
        const rp = new THREE.Group(); rp.position.set(0, TRAIN_TOP / 2, rz); rp.rotation.x = slope; g.add(rp);
        rp.add(mesh(GEO.box, TM.rampA, 1.15, 0.12, hyp, 0, 0, 0));
        for (let k = 0; k < 6; k++) rp.add(mesh(GEO.box, k % 2 ? TM.hazK : TM.hazY, 1.16, 0.13, 0.22, 0, 0.01, hyp / 2 - 0.15 - k * 0.22));
        [-1, 1].forEach(sd => rp.add(mesh(GEO.box, TM.hazY, 0.06, 0.16, hyp, sd * 0.58, 0.1, 0)));
        [0.25, 0.55, 0.8].forEach(f => [-1, 1].forEach(sd => {
          const h = TRAIN_TOP * (1 - f);
          g.add(mesh(GEO.box, TM.steel, 0.07, h, 0.07, sd * 0.5, h / 2, z0 + bodyLen + rampLen * f));
        }));
      }
      g.position.x = laneX(lane);
      const o = addObj({ type: 'train', lane, len, top: TRAIN_TOP, ramp, rampLen, mesh: g, oncoming: !!oncoming });
      if (oncoming) {
        // farlar: parlak hale (pişirilmez)
        const fz = z0 + bodyLen + 0.1;
        [-0.38, 0.38].forEach(x => { const sp = new THREE.Sprite(headGlow); sp.scale.set(1.6, 1.6, 1); sp.position.set(x, 0.8, fz); g.add(sp); });
        o.vz = 16;              // dünyadan daha hızlı sana doğru gelir
        o.honk = false;
      } else {
        // tepesinde altın dizisi
        for (let z = z0 + 0.8; z < z0 + bodyLen - 0.4; z += R.coinGap) coin(lane, SPAWN_Z + z, TRAIN_TOP + 0.55);
      }
      return o;
    }
    // Trenin üstündeki zemin yüksekliği (oyuncunun z=0 noktasında). Rampada eğimli artar.
    function floorOf(o) {
      const lz = -o.mesh.position.z;          // oyuncunun trene göre yerel konumu
      const half = o.len / 2;
      if (lz < -half || lz > half) return 0;
      if (o.ramp && lz > half - o.rampLen) return o.top * (half - lz) / o.rampLen;
      return o.top;
    }
    // Oyuncak askerler: Zibo'nun yola dizdiği kurmalı askerler (alçak → ZIPLA), hafifçe sallanırlar.
    function soldiers(lane) {
      const g = new THREE.Group();
      [-0.36, 0, 0.36].forEach((x, i) => {
        const u = new THREE.Group();
        u.add(mesh(GEO.box, M.soldier, 0.24, 0.42, 0.2, 0, 0.36, 0));
        u.add(mesh(GEO.box, M.coal, 0.24, 0.22, 0.2, 0, 0.06, 0));
        u.add(mesh(GEO.box, M.skin, 0.18, 0.16, 0.16, 0, 0.66, 0));
        u.add(mesh(GEO.cyl, M.coal, 0.1, 0.24, 0.1, 0, 0.86, 0));
        u.add(mesh(GEO.box, M.trim, 0.26, 0.05, 0.22, 0, 0.5, 0));
        u.position.x = x; u.userData.wob = i * 1.3;
        g.add(u);
      });
      g.position.x = laneX(lane);
      g.userData.wobble = true;
      return addObj({ type: 'low', lane, len: 0.5, top: 1.0, mesh: g });
    }
    function banner(lane) {          // yüksek: çelenkli pankart → EĞİL
      const g = new THREE.Group();
      [-1, 1].forEach(k => g.add(mesh(GEO.cyl, M.pole, 0.06, 2.3, 0.06, k * 0.6, 1.15, 0)));
      g.add(mesh(GEO.box, M.banner, 1.3, 0.7, 0.08, 0, 1.75, 0));
      g.add(mesh(GEO.box, M.garland, 1.36, 0.14, 0.14, 0, 2.12, 0));
      g.add(mesh(GEO.box, M.bow, 0.3, 0.22, 0.12, 0, 1.75, 0.06));
      g.position.x = laneX(lane);
      return addObj({ type: 'high', lane, len: 0.3, mesh: g });
    }
    function sled(lane) {            // duvar: hediye yüklü kızak → ŞERİT DEĞİŞTİR
      const g = new THREE.Group();
      g.add(mesh(GEO.box, M.sled, 1.15, 0.5, 3.2, 0, 0.45, 0));
      [-1, 1].forEach(k => g.add(mesh(GEO.box, M.runnerMetal, 0.08, 0.1, 3.5, k * 0.5, 0.08, 0)));
      g.add(mesh(GEO.box, pick(M.gifts), 0.9, 0.9, 0.9, 0, 1.15, -0.8));
      g.add(mesh(GEO.box, pick(M.gifts), 0.8, 0.8, 0.8, 0.05, 1.1, 0.5));
      g.add(mesh(GEO.box, pick(M.gifts), 0.6, 0.6, 0.6, -0.05, 1.85, -0.3));
      g.position.x = laneX(lane);
      return addObj({ type: 'wall', lane, len: 3.4, mesh: g });
    }
    function crate(lane) {           // kırılabilir sandık: kartopuyla vur → altın
      const def = pickW(R.crates);
      const g = new THREE.Group();
      g.add(mesh(GEO.box, def.id === 'gold' ? M.goldChest : M.wood, 1.0, 0.9, 0.9, 0, 0.45, 0));
      g.add(mesh(GEO.box, M.beam, 1.04, 0.12, 0.94, 0, 0.62, 0));
      g.position.x = laneX(lane);
      return addObj({ type: 'crate', lane, len: 0.95, top: 0.95, hp: def.hp, def, mesh: g });
    }
    function pickW(list) {
      let r = Math.random() * list.reduce((a, c) => a + c.weight, 0);
      for (const c of list) { r -= c.weight; if (r <= 0) return c; }
      return list[0];
    }
    // Altınlar tek bir "örnekli" ağla çizilir (kaç altın olursa olsun 1 çizim çağrısı).
    const COIN_MAX = 120;
    // Altının iki yüzünde Zibo damgası (yan yüz düz altın)
    M.coinFace = CZ.style.mat({ color: 0xffffff, emissive: 0x6a4a00, map: canvasTex(128, 128, (x) => {
      const g = x.createRadialGradient(64, 54, 10, 64, 64, 64); g.addColorStop(0, '#ffe56a'); g.addColorStop(1, '#e8a812');
      x.fillStyle = g; x.fillRect(0, 0, 128, 128);
      x.strokeStyle = '#b87a00'; x.lineWidth = 8; x.beginPath(); x.arc(64, 64, 56, 0, 7); x.stroke();
      // Zibo kafası: sivri kulaklar + Noel şapkası silueti
      x.fillStyle = '#9a6400';
      x.beginPath(); x.moveTo(20, 62); x.lineTo(44, 54); x.lineTo(44, 74); x.closePath(); x.fill();
      x.beginPath(); x.moveTo(108, 62); x.lineTo(84, 54); x.lineTo(84, 74); x.closePath(); x.fill();
      x.beginPath(); x.arc(64, 70, 22, 0, 7); x.fill();
      x.beginPath(); x.moveTo(44, 52); x.lineTo(84, 52); x.lineTo(72, 24); x.closePath(); x.fill();
      x.beginPath(); x.arc(76, 24, 6, 0, 7); x.fill();
      x.fillStyle = '#ffe56a'; x.beginPath(); x.arc(56, 68, 4, 0, 7); x.arc(72, 68, 4, 0, 7); x.fill();
    }) });
    const coinInst = new THREE.InstancedMesh(GEO.coin, [M.coin, M.coinFace, M.coinFace], COIN_MAX);
    coinInst.count = 0;
    coinInst.frustumCulled = false;
    scene.add(coinInst);
    function coin(lane, z, y) {
      const m = new THREE.Object3D();       // sahneye eklenmez; sadece konum tutar
      m.position.set(laneX(lane), y, z);
      s.coins.push({ kind: 'coin', mesh: m, lane });
    }
    function drawCoins() {
      let n = 0;
      for (const c of s.coins) {
        if (c.kind !== 'coin' || n >= COIN_MAX) continue;
        c.mesh.updateMatrix();
        coinInst.setMatrixAt(n++, c.mesh.matrix);
      }
      coinInst.count = n;
      coinInst.instanceMatrix.needsUpdate = true;
    }
    function gem(lane, z, y) {
      const m = new THREE.Mesh(GEO.gem, M.emerald);
      m.scale.set(1, 1.4, 1);
      m.position.set(laneX(lane), y, z);
      scene.add(m);
      const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex('rgba(80,255,150,.9)'), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
      glow.scale.set(1.6, 1.6, 1); m.add(glow);
      s.coins.push({ kind: 'gem', mesh: m, lane });
    }
    function power(lane, z, kind) {
      const sp = new THREE.Sprite(powerMats[kind]);
      sp.scale.set(1.0, 1.0, 1);
      sp.position.set(laneX(lane), 1.0, z);
      const gl = new THREE.Sprite(powerGlow); gl.scale.set(2.2, 2.2, 1); gl.position.z = -0.05; sp.add(gl);
      scene.add(sp);
      s.coins.push({ kind, mesh: sp, lane, power: true, bob: Math.random() * 6 });
    }

    // Bir sıra: her şeride engel ya da boşluk. En az bir şerit hep geçilebilir.
    function spawnRow() {
      const early = s.t < s.obstaclesFrom;
      const ALL = Array.from({ length: LANES }, (_, i) => i);
      const kinds = ALL.map(() => null);
      if (!early) {
        const k = s.t < s.obstaclesFrom + 10 ? 1 : s.t < s.obstaclesFrom + 30 ? pick([1, 2, 2]) : pick([1, 2, 3, 3]);
        const lanes = ALL.slice().sort(() => Math.random() - 0.5).slice(0, CHASE ? (opts.endless ? Math.min(LANES - 1, s.t < 10 ? 1 : s.t < 35 ? pick([1, 2]) : pick([1, 2, 2])) : Math.min(k, 1 + (Math.random() < 0.35 ? 1 : 0))) : k);
        let crateUsed = false;
        lanes.forEach(l => {
          let kind = pickW(R.obstacles).id;
          // Noel Ekspresi (hediye vagonları) geri döndü: rampayla üstüne çık, çatıda koş.
          if (kind === 'crate') kind = pick(['low', 'low', 'soldier', 'high', 'wall']);
          if (CHASE && kind === 'train' && s.t < 6) kind = 'low';
          if (kind === 'train' && s.t < R.trainsFrom) kind = 'wall';
          // karşıdan gelen tren: sonsuz koşuda 18. saniyeden sonra
          if (kind === 'train' && opts.endless && s.t > 18 && Math.random() < 0.35) kind = 'oncoming';
          if (kind === 'crate') { if (crateUsed) kind = 'low'; crateUsed = true; }
          kinds[l] = kind;
        });
        // Adalet: bir sırada en fazla bir kızak (duvar); kalanlar zıplanır/eğilinir.
        let walls = 0;
        kinds.forEach((k2, l) => { if ((k2 === 'wall' || k2 === 'train' || k2 === 'oncoming') && ++walls > (CHASE ? 1 : 2)) kinds[l] = pick(['low', 'soldier', 'high']); });
        // Bir şeritte tren varken diğer şeritlerden en az biri tamamen açık kalsın
        const blocked = ALL.filter(l => s.busy && s.busy[l] > s.dist).length;
        if (blocked >= LANES - 1) kinds.forEach((k2, l) => { if (k2 === 'train' || k2 === 'wall' || k2 === 'oncoming') kinds[l] = 'low'; });
      }
      // Tren geçen şeride, tren bitene kadar yeni engel konmaz.
      s.busy = s.busy || ALL.map(() => 0);
      kinds.forEach((k2, l) => { if (k2 && s.busy[l] > s.dist) kinds[l] = null; });
      kinds.forEach((k2, l) => {
        if (k2 === 'oncoming') { const o = train(l, false, true); s.busy[l] = s.dist + o.len * 2.2 + 40; return; }
        if (k2 === 'train') { const o = train(l, Math.random() < R.rampChance); s.busy[l] = s.dist + o.len + 4; return; }
        if (k2 === 'soldier') soldiers(l); else if (k2 === 'low') { const r2 = Math.random(); if (opts.endless && s.t > 20 && r2 < 0.22) rollball(l); else if (r2 < 0.5) snowman(l); else hurdle(l); } else if (k2 === 'high') banner(l); else if (k2 === 'wall') sled(l); else if (k2 === 'crate') crate(l);
      });
      if (!early && Math.random() < 0.5) { s.ziboPose = 0.5; }
      // Altın dizisi: geçilebilir bir şeritte, engelin önünde başlar, alçak engelin üstünden kavis çizer.
      // Altın dizileri: her sırada en az bir uzun dizi, bazen ikinci bir şeritte daha.
      const options = ALL.filter(l => kinds[l] !== 'soldier' && kinds[l] !== 'wall' && kinds[l] !== 'crate' && kinds[l] !== 'train' && kinds[l] !== 'oncoming' && !(s.busy[l] > s.dist));
      const lines = Math.random() > R.coinLineChance ? 0 : Math.random() < R.secondLine ? 2 : 1;
      const used = [];
      for (let li = 0; li < lines && options.length; li++) {
        const l = options.splice(Math.floor(Math.random() * options.length), 1)[0];
        used.push(l);
        const n = Math.floor(rand(R.coinLine[0], R.coinLine[1] + 1));
        for (let i = 0; i < n; i++) {
          const dz = (i - (n - 1) / 2) * R.coinGap;
          let y = 0.55;
          if (kinds[l] === 'low') y = 0.55 + Math.max(0, 1.5 - Math.abs(dz) * 0.32);
          if (kinds[l] === 'high' && Math.abs(dz) < 1) y = 0.35;
          coin(l, SPAWN_Z + dz, y);
        }
        // Elmas: nadir ve zor yerde (alçak engelin tam üstünde, havada).
        if (kinds[l] === 'low' && s.t > R.emeraldFrom && s.emeraldsSpawned < R.emeraldMax && Math.random() < R.emeraldChance) {
          s.emeraldsSpawned += 1;
          gem(l, SPAWN_Z, 2.15);
        }
      }
      // (28 Kas) Günlük harf avı: Z-İ-B-O harfleri yolda belirir (koşu başına en çok 2)
      if (opts.letter && s.t >= (s.nextLetter || 14) && (s.lettersSpawned || 0) < 2) {
        const free = ALL.filter(l => !kinds[l]); const ch = opts.letter();
        if (free.length && ch) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: labelTex(ch, '#7b3fc4', '#ffe27a') })); sp.scale.set(1.1, 1.1, 1); sp.position.set(laneX(pick(free)), 1.0, SPAWN_Z - 3); const gl = new THREE.Sprite(powerGlow); gl.scale.set(2.3, 2.3, 1); gl.position.z = -0.05; sp.add(gl); scene.add(sp); s.coins.push({ kind: 'letter', ch, mesh: sp, lane: 0, power: true, bob: 0 }); s.lettersSpawned = (s.lettersSpawned || 0) + 1; }
        s.nextLetter = s.t + rand(25, 40);
      }
      if (s.t >= s.nextPower && !s.noPow) {
        const free = ALL.filter(l => !kinds[l]);
        if (free.length) { power(pick(free), SPAWN_Z - 6, opts.endless ? pickW(ENDLESS_POWERS).id : Math.random() < 0.5 ? 'magnet' : 'double'); s.nextPower = s.t + (opts.endless ? rand(9, 15) : rand(R.powerEvery[0], R.powerEvery[1])); }
      }
    }
    s.emeraldsSpawned = 0;
    const ENDLESS_POWERS = [{ id: 'magnet', weight: 30 }, { id: 'double', weight: 22 }, { id: 'boots', weight: 26 }, { id: 'sleigh', weight: 22 }];
    if (opts.endless) s.nextPower = rand(7, 10);

    /* ---------- Kontroller ---------- */
    function move(dir) {
      if (opts.onAct) opts.onAct('move');
      CZ.audio.sfx('lane');
      if (!s.running) return;
      const n = Math.max(0, Math.min(LANES - 1, s.lane + dir));
      if (n === s.lane) { bump(); return; }
      const old = s.lane;
      s.lane = n;
      s.pointT = 0.6; s.pointDir = dir;
      CZ.audio.sfx('swish');
      // Kaç kombosu: arka arkaya hızlı kaçışlar kombo yapar. Hemen önündeki engelden/bombadan
      // son anda kaçarsan "Kıl payı!" bonusu (kombo ile katlanır).
      s.combo = s.t - (s.lastSwipe || -9) < 0.9 ? (s.combo || 0) + 1 : 1;
      s.lastSwipe = s.t;
      s.bestCombo = Math.max(s.bestCombo || 0, s.combo);
      const near = s.objs.some(o => o.lane === old && !o.passed && !o.dead && o.type !== 'crate' && o.mesh.position.z < 0 && o.mesh.position.z > -s.speed * 0.4 - o.len / 2)
        || s.bombs.some(b => b.lane === old && b.t / b.dur > 0.55);
      // Sağa-sola gitmek altın vermez (sadece yazı ve efekt). Altın yalnızca yoldan toplanır.
      const gold = 0;
      if (near) { s.nearMiss = (s.nearMiss || 0) + 1; CZ.audio.sfx('swish'); sparks(new THREE.Vector3(laneX(old), 1, -0.6), 5, '#ffffff'); }
      if (opts.onSwipe) opts.onSwipe(s.combo, near, gold);
    }
    function jump() {
      if (!s.running || s.flyT > 0) return;
      if (s.jumping) return;
      s.jumping = true; s.vy = R.jumpV * (s.superT > 0 ? 1.62 : 1); s.slideT = 0;
      if (s.superT > 0) sparks(new THREE.Vector3(s.px, (s.floor || 0) + 0.1, 0.2), 10, '#7dffb0', 0.3);
      if (opts.onAct) opts.onAct('jump');
      s.squashV = -0.22;   // kalkışta uzama
      sparks(new THREE.Vector3(s.px, (s.floor || 0) + 0.1, 0.2), 5, '#eaf6ff', 0.22);
      CZ.audio.sfx(s.superT > 0 ? 'jumpHigh' : 'jump');
    }
    function slide() {
      if (!s.running || s.flyT > 0) return;
      // Gerçek bir insan gibi: takla bitmeden yenisi yok, bitince kısa bir toparlanma.
      if (s.slideT > 0.12 || (s.slideCD || 0) > 0.12) { s.slideBuf = 0.35; return; }   // erken basış saklanır
      if (s.jumping) { s.vy = -R.jumpV * 1.4; }      // havadaysan hızla in
      s.slideBuf = 0;
      s.slideT = R.slideSec;
      s.slideCD = R.slideSec + 0.05;
      if (opts.onAct) opts.onAct('roll');
      CZ.audio.sfx('slide');
    }
    function bump() { s.shake = 0.12; CZ.audio.vibrate(10); }
    function shoot() {
      if (!s.running) return;
      const now = s.t;
      if (now - s.lastThrow < (CHASE ? 0.35 : 0.6)) return;
      s.lastThrow = now;
      // Zibo'yla aynı şeritteysen silah ona gider: her isabette çuvalından altın saçılır.
      const target = !CHASE && s.ziboLane === s.lane && s.ziboRun !== false ? { zibo: true, mesh: zibo, onHit: huntHit } : null;
      const ball = new THREE.Sprite(ballMat.clone());
      ball.scale.set(SHOT.size, SHOT.size, 1);
      if (haloMat) { const hl = new THREE.Sprite(haloMat); hl.scale.set(2.2, 2.2, 1); ball.add(hl); }
      if (SHOT.flash) { s.shake = Math.max(s.shake, 0.06); }
      ball.position.set(s.px + 0.3, s.py + 1.1, -0.3);
      scene.add(ball);
      s.shots.push({ mesh: ball, target, life: 0.6 });
      CZ.audio.sfx('throw');
      if (opts.onThrow) opts.onThrow();
    }
    const down = { x: 0, y: 0, t: 0, used: false };
    const cv = renderer.domElement;
    function onDown(e) { down.x = e.clientX; down.y = e.clientY; down.t = performance.now(); down.used = false; }
    function onMove(e) {
      if (down.used || !down.t) return;
      const dx = e.clientX - down.x, dy = e.clientY - down.y;
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 26) return;
      down.used = true;
      if (Math.abs(dx) > Math.abs(dy)) move(dx > 0 ? 1 : -1); else if (dy < 0) { if (opts.onSwipeUp) opts.onSwipeUp(); else jump(); } else slide();
    }
    function onUp() { if (!down.used && down.t && performance.now() - down.t < 350) { if (opts.onTap) opts.onTap(); else shoot(); } down.t = 0; }
    cv.addEventListener('pointerdown', onDown);
    cv.addEventListener('pointermove', onMove);
    cv.addEventListener('pointerup', onUp);
    cv.addEventListener('pointercancel', () => { down.t = 0; });
    // (28 Kas) Steam/PC: oyun kolu desteği (sol çubuk/yön tuşları = şerit/zıpla/kay, A = zıpla, B = kay, X = kartopu, Y = kızak)
    const padPrev = {};
    function padStep() {
      const pads = navigator.getGamepads ? navigator.getGamepads() : [];
      const p = pads && [...pads].find(x => x && x.connected); if (!p) return;
      const ax = p.axes[0] || 0, ay = p.axes[1] || 0, b = i => !!(p.buttons[i] && p.buttons[i].pressed);
      const st = { L: ax < -0.6 || b(14), R: ax > 0.6 || b(15), U: ay < -0.6 || b(12) || b(0), D: ay > 0.6 || b(13) || b(1), X: b(2), Y: b(3) };
      const edge = k => st[k] && !padPrev[k];
      if (edge('L')) move(-1); if (edge('R')) move(1); if (edge('U')) (opts.onSwipeUp || jump)(); if (edge('D')) slide();
      if (edge('X')) (opts.onTap || shoot)(); if (edge('Y')) dash();
      Object.assign(padPrev, st);
    }
    function onKey(e) {
      const map = { ArrowLeft: () => move(-1), ArrowRight: () => move(1), ArrowUp: opts.onSwipeUp || jump, ArrowDown: slide, ' ': opts.onTap || shoot };
      if (map[e.key]) { e.preventDefault(); map[e.key](); }
    }
    window.addEventListener('keydown', onKey);

    /* ---------- Boyut ---------- */
    function resize() {
      const w = host.clientWidth, h = host.clientHeight;
      if (!w || !h) return;
      renderer.setSize(w, h, false); post.setSize(w, h);
      camera.aspect = w / h;
      // dar ekranda 4 şeridin hepsi görünsün diye görüş açısı genişler
      camera.fov = w / h < 0.6 ? 70 : 62;
      camera.updateProjectionMatrix();
    }
    const ro = new ResizeObserver(resize);
    ro.observe(host);
    resize();

    /* ---------- Döngü ---------- */
    let raf = 0, last = 0;
    // Akıcılık: kare süresini ölç; telefon zorlanıyorsa çözünürlüğü kademeli düşür (oyun hissi > keskinlik).
    const perf = s.perf = { fps: 60, js: 0, calls: 0, ratio: renderer.getPixelRatio(), acc: 0, n: 0, jsAcc: 0, slow: 0 };
    const RATIOS = [Math.min(window.devicePixelRatio || 1, 1.5), 1, 0.8, 0.65];
    let ratioIdx = 0;
    const fpsEl = /[?&]fps=1/.test(location.search) || CZ.DEV ? document.createElement('div') : null;
    if (fpsEl) { fpsEl.className = 'fps-meter'; host.append(fpsEl); }
    function loop(now) {
      raf = requestAnimationFrame(loop);
      const raw = now - (last || now);
      let dt = Math.min(0.05, raw / 1000);
      if (s.slowT > 0) { s.slowT -= dt; dt *= 0.32; }
      if (s.tutSlow) dt *= s.tutSlow;   // (28 Kas) öğretici: doğru hareketi bekleyene kadar ağır çekim
      last = now;
      const t0 = performance.now();
      if (s.paused) { post.render(scene, camera); return; }
      if (s.running) padStep();
      if (s.running) step(dt);
      else if (s.catching) catchStep(dt);
      else idle(dt);
      petStep(dt);
      syncZibo3(dt);
      drawCoins();
      post.render(scene, camera);
      perf.jsAcc += performance.now() - t0;
      perf.acc += raw; perf.n++;
      if (perf.acc >= 1500) {
        perf.fps = Math.round(1000 * perf.n / perf.acc);
        perf.js = +(perf.jsAcc / perf.n).toFixed(1);
        perf.calls = renderer.info.render.calls;
        // 3 ölçüm üst üste 48 fps altıysa bir kademe düşür
        perf.slow = perf.fps < 48 && !document.hidden ? perf.slow + 1 : 0;
        if (perf.slow >= 2 && post.level > 0) { post.level--; perf.slow = 0; }
        else if (perf.slow >= 2 && ratioIdx < RATIOS.length - 1) {
          ratioIdx++; perf.slow = 0;
          renderer.setPixelRatio(RATIOS[ratioIdx]); perf.ratio = RATIOS[ratioIdx];
          resize();
        } else if (perf.slow >= 2 && !s.lowFx) {
          // zayıf telefon: çözünürlük en altta ve hâlâ yavaş → efektleri azalt
          s.lowFx = true; perf.slow = 0;
        }
        if (fpsEl) fpsEl.textContent = perf.fps + ' fps · ' + perf.js + ' ms · ' + perf.calls + ' dc · x' + perf.ratio;
        perf.acc = 0; perf.n = 0; perf.jsAcc = 0;
      }
    }
    // Yakalama sahnesi: ağır çekim, kahraman Zibo'nun üstüne atlar, eşya havaya fırlar, kamera yaklaşır.
    // Zibo da engelleri aşar: alçak/kızak → zıplar, pankart → eğilir. Önündeki engel ortasından geçerken zirvede olur.
    function ziboHurdles(dt) {
      if (!s.zj) {
        for (const o of s.objs) {
          if (o.ziboDone || o.type === 'train' || Math.abs(laneX(o.lane) - zibo.position.x) > 0.7) continue;
          const dur = Math.max(0.5, (2.4 + o.len) / Math.max(1, s.speed));
          const d = o.mesh.position.z - zibo.position.z;           // < 0: Zibo'nun önünde
          if (d < -(dur * s.speed) / 2 - 0.2 || d > o.len / 2) continue;
          o.ziboDone = true;
          s.zj = { t: 0, dur, duck: o.type === 'high', h: o.type === 'wall' ? 2.1 : 1.35 };
          if (!s.zj.duck) CZ.audio.sfx('jump');
          break;
        }
      }
      let y = 0, sy = 1;
      // Zibo'nun şeridinde tren varsa çatısında koşar (rampadan çıkar)
      for (const o of s.objs) {
        if (o.type !== 'train' || Math.abs(laneX(o.lane) - zibo.position.x) > 0.7) continue;
        const lz = zibo.position.z - o.mesh.position.z, half = o.len / 2;
        if (lz < -half || lz > half) continue;
        y = Math.max(y, o.ramp && lz > half - o.rampLen ? o.top * (half - lz) / o.rampLen : o.top);
      }
      if (s.zj) {
        s.zj.t += dt;
        const k = Math.min(1, s.zj.t / s.zj.dur);
        if (s.zj.duck) sy = 1 - Math.sin(k * Math.PI) * 0.4;
        else y += Math.sin(k * Math.PI) * s.zj.h;
        if (k >= 1) s.zj = null;
      }
      if (opts.ziboFly) y += 0.7 + Math.sin(s.frame * 5) * 0.25;
      // sen kızakla uçarken Zibo da jetpack'iyle havalanır (önünde görürsün, yakalayabilirsin)
      s.ziboAir = (s.ziboAir || 0) + (((s.flyT > 1.1) ? FLY_H - 0.3 : 0) - (s.ziboAir || 0)) * Math.min(1, dt * 2.2);
      y += s.ziboAir;
      if (jet) { jet.visible = s.ziboAir > 0.3; if (jet.visible) { jet.userData.fl.forEach((f, i) => f.scale.set(0.5 + Math.random() * 0.25, 0.9 + Math.random() * 0.5, 1)); if (Math.random() < 0.5) sparks(new THREE.Vector3(zibo.position.x + rand(-0.2, 0.2), zibo.position.y + 0.5, zibo.position.z + 0.4), 1, '#ffb04a', 0.25); } }
      zibo.position.y = y;
      zibo.userData.sy = sy;
      if (ziboMat.map) zibo.scale.y = (CHASE ? 2.5 : 1.7) * sy;
    }
    function catchStep(dt) {
      const t0 = s.catching;
      s.catching += dt;
      const t = s.catching;
      s.frame += dt;
      if (s.catchX == null) s.catchX = zibo.position.x;   // (30 Kas) yan yana dursunlar, iç içe değil
      zibo.position.x += (s.catchX + 0.75 - zibo.position.x) * Math.min(1, dt * 5);
      const zx = s.catchX - 0.75, zz = zibo.position.z;
      zibo.position.y += (0 - zibo.position.y) * Math.min(1, dt * 10); zibo.userData.sy = 1;
      const k = Math.min(1, t / 0.7);
      const e = k < 1 ? 1 - Math.pow(1 - k, 3) : 1;
      // kahraman sıçrar
      s.px += (zx - s.px) * Math.min(1, dt * 6);
      const hz = (zz + 2.1) * e;
      s.py = k < 1 ? Math.sin(k * Math.PI) * 1.3 + 0.4 * k : 0.4;
      hero.root.position.set(s.px, s.py, hz);
      hero.update(dt * (k < 1 ? 0.35 : 1), { speed: k < 1 ? 4 : 0, jumping: k < 1, idle: k >= 1, cheer: k >= 1, dead: false, vy: k < 0.5 ? 5 : -5, jumpV: R.jumpV });
      pShadow.position.set(s.px, 0.02, hz);
      // Zibo yere yuvarlanır, döner
      zibo.position.z += (-3.4 - zibo.position.z) * Math.min(1, dt * 4);
      if (t > 0.55) zibo.material.rotation = Math.sin(t * 14) * 0.15 * Math.max(0, 1.6 - t);
      // eşya havaya fırlar ve kameraya döner
      if (lootSp) {
        const lk = Math.max(0, Math.min(1, (t - 0.45) / 0.9));
        const ex = camera.position.x, ey = camera.position.y + 0.15, ez = camera.position.z - 3.4;
        lootSp.position.set(zx + (ex - zx) * lk, 1.3 + (ey - 1.3) * lk + Math.sin(lk * Math.PI) * 1.4, zz + (ez - zz) * lk);
        const sc = 0.7 + lk * 0.35;
        lootSp.scale.set(sc * T.loot.userData.ratio, sc, 1);
        lootSp.material.rotation = lk < 1 ? lk * Math.PI * 4 : 0;
        if (t0 < 0.45 && t >= 0.45) { sparks(lootSp.position.clone(), 14, '#ffe27a'); sparks(lootSp.position.clone(), 10, '#ffffff'); s.shake = 0.3; }
      }
      // kamera yaklaşır
      const cz = camBase.z - Math.min(1, t / 1.2) * 2.4;
      camera.position.x += (zx * 0.7 - camera.position.x) * Math.min(1, dt * 3);
      camera.position.y += (camBase.y - 0.5 - camera.position.y) * Math.min(1, dt * 3);
      camera.position.z += (cz - camera.position.z) * Math.min(1, dt * 3);
      camera.lookAt(zx * 0.6, 1.1, zz - 4);
      if (s.shake > 0) { s.shake -= dt; camera.position.x += rand(-0.15, 0.15); camera.position.y += rand(-0.1, 0.1); }
      for (let i = s.fx.length - 1; i >= 0; i--) {
        const f = s.fx[i];
        f.life -= dt; f.mesh.position.addScaledVector(f.v, dt); f.v.y -= 9 * dt;
        f.mesh.material.opacity = Math.max(0, f.life / f.max);
        if (f.life <= 0) { scene.remove(f.mesh); f.mesh.material.dispose(); s.fx.splice(i, 1); }
      }
      setZiboFrame('dizzy');
      animateSnow(dt, 2);
    }
    function idle(dt) {
      s.frame += dt;
      hero.update(dt, { speed: 0, idle: !s.dead, dead: !!s.dead });
      if (s.dieT > 0) {   // (28 Kas) ölüm anı: kamera kahramana yaklaşır, ekran kırmızı parlar
        s.dieT = Math.max(0, s.dieT - dt);
        const k = 1 - s.dieT / 1.2;
        // (30 Kas) çarpınca geri sekme: kahraman engelin içine gömülmesin
        hero.root.position.z += (0.9 - hero.root.position.z) * Math.min(1, dt * 7); hero.root.position.y += (0 - hero.root.position.y) * Math.min(1, dt * 6);
        camera.position.x += (s.px - camera.position.x) * Math.min(1, dt * 3);
        camera.position.y += (camBase.y - 0.9 - camera.position.y) * Math.min(1, dt * 3);
        camera.position.z += (camBase.z - 1.6 - camera.position.z) * Math.min(1, dt * 3);
        camera.lookAt(s.px, 0.8, -4);
        if (s.shake > 0) { s.shake -= dt; camera.position.x += rand(-0.1, 0.1); }
      }
      animateSnow(dt, 4);
    }
    function animateSnow(dt, v) {
      const a = flakeGeo.attributes.position.array;
      for (let i = 0; i < flakes; i++) {
        a[i * 3 + 1] -= dt * 1.4;
        a[i * 3 + 2] += dt * v;
        a[i * 3] += Math.sin(s.frame * 1.3 + i) * dt * 0.3;
        if (a[i * 3 + 1] < 0 || a[i * 3 + 2] > 7) { a[i * 3] = rand(-14, 14); a[i * 3 + 1] = rand(6, 12); a[i * 3 + 2] = rand(-60, 0); }
      }
      flakeGeo.attributes.position.needsUpdate = true;
    }

    function step(dt) {
      s.t += dt;
      s.frame += dt;
      s.speed = CHASE ? (opts.endless ? Math.min(32, 15 + s.t * 0.14) * (s.flyT > 0 ? 1.35 : 1) : (opts.speed || 16) * (s.speedMul || 1)) * (s.stunT > 0 ? 0.5 : 1) : Math.min(R.maxSpeed, R.startSpeed + s.t * R.accel) * (s.invT > R.invulnSec - 0.6 && !(s.dashT > 0) ? 0.55 : 1);
      s.stunT = Math.max(0, (s.stunT || 0) - dt);
      if (s.dashT > 0) { s.dashT -= dt; s.speed *= 1.6; if (s.dashT <= 0) drawSled(); if (Math.random() < 0.5) sparks(new THREE.Vector3(s.px + rand(-0.4, 0.4), 0.15, 0.6), 1, '#bfe4ff', 0.25); }
      const fov = s.dashT > 0 || s.flyT > 0 ? 72 : 62;
      if (Math.abs(camera.fov - fov) > 0.1) { camera.fov += (fov - camera.fov) * Math.min(1, dt * 6); camera.updateProjectionMatrix(); }
      const dz = s.speed * dt;
      s.dist += dz;
      s.score = (s.score || 0) + dz * (s.doubleT > 0 ? 2 : 1);
      // zemin kayar
      M.road.map.offset.y += dz / (200 / 24);
      M.snow.map.offset.y += dz / (200 / 30);
      // dekor geri döner
      deco.forEach(d => {
        d.position.z += dz;
        if (d.userData.strip) { if (d.position.z > 124) d.position.z -= 236; }
        else if (d.position.z > KILL_Z + 4) d.position.z -= 118;
      });
      animateSnow(dt, s.speed * 0.6);
      zoneStep(dt);
      // (28 Kas) rekor tabelası: en iyi koşunun bittiği yerde yolun üstünde 'REKOR' kemeri
      if (opts.bestDist > 60 && !s.bestSign && s.dist > opts.bestDist + SPAWN_Z) {
        s.bestSign = true;
        const g = new THREE.Group(), W2 = LANES * LANE_W + 1;
        [-1, 1].forEach(sd => g.add(mesh(GEO.cyl, M.pole, 0.12, 4.4, 0.12, sd * W2 / 2, 2.2, 0)));
        const cv = canvasTex(512, 128, (x, w, hh) => { x.fillStyle = '#e8423a'; x.fillRect(0, 0, w, hh); x.strokeStyle = '#fff'; x.lineWidth = 10; x.strokeRect(5, 5, w - 10, hh - 10); x.fillStyle = '#fff'; x.font = '900 72px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(opts.bestText || 'BEST', w / 2, hh / 2 + 4); });
        const ban = new THREE.Mesh(GEO.plane, new THREE.MeshBasicMaterial({ map: cv, side: THREE.DoubleSide })); ban.scale.set(W2, W2 / 4, 1); ban.position.y = 4.2; g.add(ban);
        g.userData.noBake = true;
        addObj({ type: 'deco', lane: -9, len: 0.5, mesh: g, noDim: true });
      }

      // sıra doğar
      s.nextRow -= dz;
      if (s.nextRow <= 0 && !s.catching && s.flyT > 1.5) {
        airRow();
        s.nextRow = 14;
      } else if (opts.endless && s.t > (s.nextTunnel || 22) && !(s.flyT > 0) && !s.catching) {
        tunnel(); s.nextTunnel = s.t + rand(28, 40);
      }
      if (s.nextRow <= 0 && !s.catching && !(s.flyT > 0)) {
        spawnRow();
        s.nextRow = CHASE ? (opts.endless ? Math.max(14, 30 - s.t * 0.12) + rand(0, 5) : rand(22, 30)) : Math.max(R.rowGap[0], R.rowGap[1] - s.t * 0.06) + rand(0, 4);
      }

      // oyuncu
      const tx = laneX(s.lane);
      s.px += (tx - s.px) * Math.min(1, dt * 16);
      const floor = s.floor || 0;
      // Ayak sesi: her adımda (adım hızı koşu hızıyla artar)
      s.stepT = (s.stepT || 0) - dt;
      if (s.stepT <= 0 && !s.jumping && !(s.slideT > 0)) { s.stepT = 3.4 / (8 + s.speed * 0.32); s.stepSide = !s.stepSide; CZ.audio.sfx('step', s.stepSide ? 1 : 0); }
      if (s.flyT > 0) {
        flyStep(dt);
      } else if (s.jumping) {
        s.vy -= R.gravity * (s.superT > 0 ? 0.78 : 1) * dt;
        s.py += s.vy * dt;
        if (s.py <= floor && s.vy <= 0) { s.py = floor; s.vy = 0; s.jumping = false; s.squashV = 0.28; sparks(new THREE.Vector3(s.px, floor + 0.08, 0.2), 7, '#eaf6ff', 0.24); CZ.audio.sfx('land'); }
      } else if (s.py < floor) {
        s.py = floor;                                   // rampadan yukarı çıkış
      } else if (s.py > floor + 0.05) {
        s.jumping = true; s.vy = 0;                     // trenin ucundan düşüş
      }
      s.slideT = Math.max(0, s.slideT - dt);
      s.slideCD = Math.max(0, (s.slideCD || 0) - dt);
      if (s.slideBuf > 0) { s.slideBuf -= dt; if (s.slideT <= 0 && s.slideCD <= 0) slide(); }
      s.invT = Math.max(0, s.invT - dt);
      s.magnetT = Math.max(0, s.magnetT - dt);
      s.doubleT = Math.max(0, s.doubleT - dt);
      s.superT = Math.max(0, (s.superT || 0) - dt);
      const sliding = s.slideT > 0 && !s.jumping;
      const lean = (tx - s.px) * 0.6;
      hero.root.position.set(s.px, s.py, 0);
      sledRide.visible = s.dashT > 0; if (sledRide.visible) { sledRide.position.set(s.px, s.py, 0.1); hero.root.position.y += 0.3; }
      s.pointT = Math.max(0, (s.pointT || 0) - dt);
      const flying = s.flyT > 0;
      if (flying) hero.root.position.set(s.px, s.py, 0.25);
      hero.update(dt, flying ? { sit: true, point: s.pointT > 0 ? s.pointDir : 0, speed: 0 } : { speed: s.speed, jumping: s.jumping, sliding, lean, dead: false, vy: s.vy, jumpV: R.jumpV });
      // Ezilme/uzama (kalkış, iniş) + eğilirken kar püskürmesi + kaçarken yana savrulma
      s.squashV = (s.squashV || 0) * Math.max(0, 1 - dt * 9);
      const sq = s.squashV || 0;
      hero.root.scale.set(1 + sq * 0.6, 1 - sq, 1);
      hero.root.rotation.z = -lean * 0.15;
      if (sliding && Math.random() < 0.6) sparks(new THREE.Vector3(s.px + rand(-0.3, 0.3), (s.floor || 0) + 0.1, 0.4), 1, '#ffffff', 0.18);
      if (Math.abs(lean) > 0.35 && Math.random() < 0.5) sparks(new THREE.Vector3(s.px - Math.sign(lean) * 0.4, (s.floor || 0) + 0.15, 0.3), 1, '#dff2ff', 0.16);
      hero.setOpacity(s.invT > 0 ? (Math.floor(s.t * 14) % 2 ? 0.35 : 1) : 1);
      weaponSp.visible = !hero.setWeapon && !sliding && !!T.weapon;
      pShadow.position.x = s.px;
      pShadow.position.y = (s.floor || 0) + 0.02;
      const sh = Math.max(0.4, 1 - (s.py - (s.floor || 0)) * 0.25);
      pShadow.scale.set(1.1 * sh, 0.7 * sh, 1);

      // kamera hafifçe oyuncuyu izler, çarpınca sallanır
      camera.position.x += (s.px * 0.55 - camera.position.x) * Math.min(1, dt * 6);
      // Trenin üstündeyken kamera da yükselir (zemin), zıplarken biraz izler.
      s.camFloor = (s.camFloor || 0) + (((s.floor || 0)) - (s.camFloor || 0)) * Math.min(1, dt * 5);
      const airY = s.py - (s.floor || 0);
      camera.position.y = camBase.y + s.camFloor * 0.85 + airY * (s.flyT > 0 ? 0.9 : s.superT > 0 ? 0.55 : 0.25);
      camera.position.z = camBase.z + (s.flyT > 0 ? 1.4 : 0) * Math.min(1, (s.py || 0) / FLY_H);
      if (s.introT > 0) {
        // koşu başında kamera yukarıdan ve arkadan süzülerek yerine oturur
        s.introT = Math.max(0, s.introT - dt * 1.1);
        const k = s.introT * s.introT * (3 - 2 * s.introT);
        camera.position.x += (0 - camera.position.x) * k;
        camera.position.y += 4.2 * k;
        camera.position.z += 5.5 * k;
        camera.lookAt(0, 0.9 - 0.6 * k, -9);
      } else if (s.introLook) { s.introLook = false; camera.lookAt(0, 0.9, -9); }
      if (s.shake > 0) { s.shake -= dt; camera.position.x += rand(-0.12, 0.12); camera.position.y += rand(-0.08, 0.08); }

      // Zibo önde koşar
      s.ziboNext -= dt;
      if (!CHASE && s.ziboNext <= 0) { s.ziboLane = Math.floor(Math.random() * LANES); s.ziboNext = rand(1.2, 2.4); }
      s.ziboKick = Math.max(0, (s.ziboKick || 0) - dt * 3);
      if (s.ziboCaughtT > 0) { s.ziboCaughtT -= dt; s.ziboZ = -11 - Math.sin(Math.min(1, (3 - s.ziboCaughtT) / 3) * Math.PI) * 14; }
      zibo.position.z += (s.ziboZ + s.ziboKick - zibo.position.z) * Math.min(1, dt * 7);
      if (lootSp) lootSp.visible = !opts.endless || !!s.catching;
      if (lootSp) { lootSp.position.set(zibo.position.x + 0.35, zibo.position.y + 1.25, zibo.position.z + 0.05); }
      if (crown) crown.position.set(zibo.position.x, zibo.position.y + zibo.scale.y * 0.98, zibo.position.z + 0.02);
      chaseFx(dt);
      s.ziboX += (laneX(s.ziboLane) - s.ziboX) * Math.min(1, dt * 3);
      s.ziboPose = Math.max(0, s.ziboPose - dt);
      zibo.position.x = s.ziboX;
      ziboHurdles(dt);
      // Koşu: Viggle videosundan 8 kare (saniyede 20 kare)
      setZiboFrame(s.ziboForce || (s.laughT > 0 ? 'laugh' : s.ziboPose > 0 ? 'throw' : 'vrun' + (Math.floor(s.frame * 20) % 8)));
      s.laughT = Math.max(0, (s.laughT || 0) - dt);
      if (s.ziboHitT > 0) { s.ziboHitT -= dt; zibo.material.rotation = Math.sin(s.ziboHitT * 30) * 0.18; if (s.ziboHitT <= 0) { s.ziboForce = null; zibo.material.rotation = 0; } }

      // engeller
      let nextFloor = 0;
      s.dimK = (s.dimK || 0) + ((s.dimHit ? 1 : 0) - (s.dimK || 0)) * Math.min(1, dt * 4);
      hemi.intensity = LH - 0.3 * s.dimK; sun.intensity = LS - 0.7 * s.dimK;   // (28 Kas) güneş daha güçlü: gölgeler ve derinlik
      s.dimHit = 0;
      for (let i = s.objs.length - 1; i >= 0; i--) {
        const o = s.objs[i];
        o.mesh.position.z += dz + (o.vz || 0) * dt;
        const z = o.mesh.position.z;
        if (o.oncoming && !o.honk && z > -55) { o.honk = true; CZ.audio.sfx('horn'); }
        if (z > KILL_Z + (o.type === 'deco' ? o.len / 2 : 0)) { drop(o); s.objs.splice(i, 1); continue; }
        if (o.type === 'deco') { const inside = z + o.len / 2 > 0 && z - o.len / 2 < 2; if (inside && !o.noDim) s.dimHit = 1; continue; }
        if (o.mesh.userData.wobble) o.mesh.children.forEach(u => { u.rotation.z = Math.sin(s.frame * 9 + u.userData.wob) * 0.18; });
        if (o.roll) o.roll.rotation.x += dt * (s.speed + o.vz) / 0.62;
        if (o.roll && z > 1.2) { o.mesh.scale.setScalar(Math.max(0.01, 1 - (z - 1.2) / 2)); }   // (28 Kas) geçen dev kartopu kameraya yapışmasın
        if (o.type === 'train' || o.type === 'wall') {
          const back = z + o.len / 2;          // nesnenin kameraya yakın ucu
          const mine = Math.abs(s.px - laneX(o.lane)) < 0.7 && s.py > 0.6;
          const fade = mine ? 0 : Math.max(0, Math.min(1, (back - 1.2) / 2.2));
          if (fade > 0 && !o.fadeMats) {
            o.fadeMats = [];
            o.mesh.traverse(m => { if (m.isMesh) { m.material = m.material.clone(); m.material.transparent = true; o.fadeMats.push(m.material); } });
          }
          if (o.fadeMats) o.fadeMats.forEach(m => { m.opacity = 1 - fade * 0.78; m.depthWrite = fade < 0.2; });
        }
        if (o.hitFlash) { o.hitFlash -= dt; o.mesh.scale.setScalar(o.hitFlash > 0 ? 1.08 : 1); }
        if (o.passed || o.dead) continue;
        if (s.flyT > 0 && s.py > 1.5) continue;     // kızakla uçarken yerdekiler değmez
        const half = o.len / 2 + (o.type === 'train' ? 0.3 : 0.12);
        if (Math.abs(z) > half) {
          if (z > half && !o.passed) { o.passed = true; if (o.type !== 'crate' && Math.abs(s.px - laneX(o.lane)) < 0.7) dodged(o); }
          continue;
        }
        if (o.type === 'train') {
          // Tren: şeridindeysen ya üstündesin (zemin) ya da yan/ön yüzüne çarparsın.
          if (Math.abs(s.px - laneX(o.lane)) > 0.62) continue;
          const f = floorOf(o);
          // rampadaysan her zaman yukarı çıkarsın (hızlıyken bir karede 0,5+ yükselir; eskiden çarpma sayılıyordu)
          const lzr = -o.mesh.position.z, onRamp = o.ramp && lzr > o.len / 2 - o.rampLen - 0.2 && lzr <= o.len / 2 + 0.2;
          if (onRamp || s.py >= f - 0.45) { nextFloor = Math.max(nextFloor, f); o.ridden = true; continue; }
          if (s.invT <= 0) { o.passed = true; crash(o); }
          continue;
        }
        if (Math.abs(s.px - laneX(o.lane)) > 0.5) continue;
        let hit = false;
        if (o.type === 'low' || o.type === 'crate') hit = s.py < o.top - 0.22;
        else if (o.type === 'high') hit = !sliding;
        else hit = true;
        if (hit && s.invT <= 0) { o.passed = true; crash(o); }
        // (30 Kas) korunurken engel kahramanın içinden geçmesin: kar bulutuyla kaybolur
        else if (hit && !o.phased) { o.phased = true; o.mesh.visible = false; const pp = o.mesh.position.clone(); pp.y = 0.9; sparks(pp, 18, '#ffffff'); sparks(pp, 8, '#bfe6ff'); }
      }

      s.floor = nextFloor;
      // altın, elmas, güç
      const magnet = s.magnetT > 0;
      for (let i = s.coins.length - 1; i >= 0; i--) {
        const c = s.coins[i];
        c.mesh.position.z += dz;
        if (c.kind === 'coin' || c.kind === 'gem') c.mesh.rotation.y += dt * 4;
        if (c.power) { c.bob += dt * 4; c.mesh.position.y = 1.0 + Math.sin(c.bob) * 0.15 + (c.air ? FLY_H : 0); c.mesh.material.rotation = Math.sin(c.bob * 0.7) * 0.15; }
        const p = c.mesh.position;
        if (magnet && c.kind === 'coin' && p.z > -16 && p.z < 1) {
          p.x += (s.px - p.x) * Math.min(1, dt * 10);
          p.y += (s.py + 0.8 - p.y) * Math.min(1, dt * 10);
          p.z += (0 - p.z) * Math.min(1, dt * 6);
        }
        if (p.z > (p.y > 1.6 ? 1.2 : KILL_Z) || (p.y > 1.6 && p.z > -2.5 && Math.abs(p.x - s.px) > 0.9)) { scene.remove(c.mesh); s.coins.splice(i, 1); continue; }
        if (Math.abs(p.z) < 0.7 && Math.abs(p.x - s.px) < 0.65 && p.y > s.py - 0.3 && p.y < s.py + (sliding ? 1.0 : 1.9)) {
          scene.remove(c.mesh); s.coins.splice(i, 1);
          collect(c);
        }
      }

      // kartopları
      for (let i = s.shots.length - 1; i >= 0; i--) {
        const b = s.shots[i];
        b.life -= dt;
        if (SHOT.spin) b.mesh.material.rotation += dt * SHOT.spin;
        // iz: arkasında küçük parıltılar
        b.trailT = (b.trailT || 0) - dt;
        if (b.trailT <= 0) { b.trailT = 0.03; sparks(b.mesh.position, 1, SHOT.trail, 0.18); }
        const tgt = b.target && !b.target.dead ? b.target.mesh.position : null;
        if (tgt) {
          const ty = b.target.zibo ? tgt.y + 1.1 : 0.55;
          const dir = new THREE.Vector3(tgt.x - b.mesh.position.x, ty - b.mesh.position.y, tgt.z - b.mesh.position.z);
          const dist = dir.length();
          if (dist < 0.6) {
            if (b.target.zibo) { ziboHit(); if (b.target.onHit) b.target.onHit(); } else hitCrate(b.target);
            scene.remove(b.mesh); s.shots.splice(i, 1); continue;
          }
          dir.normalize().multiplyScalar(Math.min(dist, 60 * (SHOT.speed || 1) * dt));
          b.mesh.position.add(dir);
        } else {
          b.mesh.position.z -= 50 * dt;
        }
        if (b.life <= 0) { scene.remove(b.mesh); s.shots.splice(i, 1); }
      }

      // kıvılcımlar
      for (let i = s.fx.length - 1; i >= 0; i--) {
        const f = s.fx[i];
        f.life -= dt;
        f.mesh.position.addScaledVector(f.v, dt);
        f.v.y -= 9 * dt;
        f.mesh.position.z += dz * 0.6;
        f.mesh.material.opacity = Math.max(0, f.life / f.max);
        if (f.life <= 0) { scene.remove(f.mesh); f.mesh.material.dispose(); s.fx.splice(i, 1); }
      }

      if (opts.onTick) opts.onTick(s);
    }

    function sparks(pos, n, color, size) {
      if (s.lowFx) n = Math.min(n, Math.ceil(n / 3));
      for (let i = 0; i < n; i++) {
        const mat = sparkMat.clone();
        if (color) mat.color = new THREE.Color(color);
        const sp = new THREE.Sprite(mat);
        const sz = size || 0.35;
        sp.scale.set(sz, sz, 1);
        sp.position.copy(pos);
        scene.add(sp);
        const trail = !!size;
        s.fx.push({ mesh: sp, v: trail ? new THREE.Vector3(rand(-.4, .4), rand(-.2, .4), rand(1, 3)) : new THREE.Vector3(rand(-3, 3), rand(3, 6), rand(-2, 2)), life: trail ? 0.25 : 0.55, max: trail ? 0.25 : 0.55 });
      }
    }

    function collect(c) {
      if (c.kind === 'coin') {
        let n = R.coinValue * (s.doubleT > 0 ? 2 : 1);
        if (opts.goldMult > 1) { s.goldFrac = (s.goldFrac || 0) + n * (opts.goldMult - 1); const extra = Math.floor(s.goldFrac); s.goldFrac -= extra; n += extra; }
        if (opts.perk.goldMul && Math.random() < (opts.perk.goldMul - 1) * 3) n += 1;
        s.gold += n;
        s.score = (s.score || 0) + 5 * n;
        s.coinStreak = s.t - (s.lastCoinT || -9) < 0.4 ? (s.coinStreak || 0) + 1 : 0;
        s.lastCoinT = s.t;
        CZ.audio.sfx('coin', s.coinStreak);
        opts.onGold(n);
        fillSled(1);
      } else if (c.kind === 'letter') {
        CZ.audio.sfx('star'); CZ.audio.vibrate([20, 20, 40]); sparks(c.mesh.position, 12, '#ffe27a');
        if (opts.onLetter) opts.onLetter(c.ch);
      } else if (c.kind === 'gem') {
        s.emeralds += 1;
        CZ.audio.sfx('win');
        CZ.audio.vibrate([20, 20, 40]);
        sparks(c.mesh.position, 8, '#5dff9a');
        opts.onEmerald(1);
      } else {
        CZ.audio.sfx('power');
        const pm = k => (CZ.pupMul ? CZ.pupMul(k) : 1);   // (28 Kas) güç yükseltmeleri
        if (c.kind === 'magnet') s.magnetT = R.magnetSec * pm('magnet'); else if (c.kind === 'double') s.doubleT = R.doubleSec * pm('double'); else if (c.kind === 'boots') s.superT = 10 * pm('boots'); else if (c.kind === 'sleigh') startFlight();
        sparks(c.mesh.position, 10, '#fff2a8');
        CZ.audio.sfx('buy');
        CZ.audio.vibrate(30);
        opts.onPower(c.kind);
      }
    }

    /* ---------- UÇAN NOEL KIZAĞI ---------- */
    // Kızak simgesini alınca Noel Baba'nın kızağı gelir; sen arkada oturursun, Noel Baba geyikleri sürer.
    // Kaydırınca karakter baş parmağıyla yön gösterir, Noel Baba o yöne döner. Havada Zibo damgalı altınlar.
    let sleigh = null;
    function toon(c) { return CZ.style.mat({ color: c }); }
    function reindeerMesh(lead) {
      const g = new THREE.Group();
      const fur = toon(0x8a5230), light = toon(0xd8b48a), dark = toon(0x3a2416), horn = toon(0x6a4a2a);
      const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.22, 0.55, 4, 10), fur); body.rotation.x = Math.PI / 2; body.position.y = 0.75; g.add(body);
      const belly = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), light); belly.scale.set(1, 0.7, 1.6); belly.position.set(0, 0.64, 0); g.add(belly);
      const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 0.45, 8), fur); neck.position.set(0, 1.0, -0.38); neck.rotation.x = 0.6; g.add(neck);
      const head = new THREE.Group(); head.position.set(0, 1.2, -0.55); g.add(head);
      const hd = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 8), fur); hd.scale.set(1, 1, 1.4); head.add(hd);
      const snout = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), light); snout.position.set(0, -0.04, -0.17); head.add(snout);
      const nose = new THREE.Mesh(new THREE.SphereGeometry(lead ? 0.07 : 0.045, 8, 6), lead ? new THREE.MeshBasicMaterial({ color: 0xff2a2a }) : dark); nose.position.set(0, -0.02, -0.26); head.add(nose);
      if (lead) { const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex('rgba(255,60,60,.9)'), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); gl.scale.set(0.6, 0.6, 1); gl.position.copy(nose.position); head.add(gl); }
      [-1, 1].forEach(sd => {
        const ear = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.16, 6), fur); ear.position.set(sd * 0.13, 0.08, 0.04); ear.rotation.z = -sd * 1.1; head.add(ear);
        const an = new THREE.Group(); an.position.set(sd * 0.07, 0.12, 0.02); an.rotation.z = -sd * 0.35; head.add(an);
        const a1 = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.025, 0.3, 5), horn); a1.position.y = 0.15; an.add(a1);
        const a2 = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.02, 0.14, 5), horn); a2.position.set(-sd * 0.06, 0.2, 0); a2.rotation.z = sd * 0.9; an.add(a2);
      });
      const legs = [];
      [[-0.12, -0.28], [0.12, -0.28], [-0.12, 0.28], [0.12, 0.28]].forEach(([x, z], i) => {
        const lg = new THREE.Group(); lg.position.set(x, 0.62, z); g.add(lg);
        const m = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.035, 0.55, 6), fur); m.position.y = -0.27; lg.add(m);
        const hoof = new THREE.Mesh(new THREE.SphereGeometry(0.045, 6, 4), dark); hoof.position.y = -0.55; lg.add(hoof);
        legs.push({ lg, ph: i < 2 ? 0 : Math.PI });
      });
      const tail = new THREE.Mesh(new THREE.SphereGeometry(0.07, 6, 5), light); tail.position.set(0, 0.85, 0.52); g.add(tail);
      // koşum: kırmızı kayış ve altın çan
      const strap = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.035, 6, 14), toon(0xc8242e)); strap.position.set(0, 0.76, -0.1); g.add(strap);
      const bell = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), toon(0xf2c230)); bell.position.set(0, 0.5, -0.12); g.add(bell);
      g.userData.legs = legs; g.userData.head = head;
      return g;
    }
    function buildSleigh() {
      const g = new THREE.Group();
      const red = toon(0xd8282a), gold = toon(0xf2c230), wood = toon(0x6a3a1e), dark = toon(0x5a1414);
      // gövde: yandan kıvrık profil
      const sh = new THREE.Shape();
      // ön (−z) yükselip kıvrılır, arka alçak: kamera arkadan oturanları görür
      sh.moveTo(1.1, 0); sh.lineTo(-1.0, 0); sh.quadraticCurveTo(-1.4, 0, -1.45, 0.45); sh.quadraticCurveTo(-1.5, 1.05, -1.1, 1.12);
      sh.lineTo(-0.95, 0.5); sh.lineTo(1.1, 0.42); sh.closePath();
      const body = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 1.1, bevelEnabled: true, bevelSize: 0.04, bevelThickness: 0.04, bevelSegments: 1 }), red);
      body.rotation.y = -Math.PI / 2; body.position.set(0.55, 0.32, 0); g.add(body);
      const trim = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.06, 2.0), gold); trim.position.set(0, 0.76, 0.1); g.add(trim);
      const seat = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.12, 1.7), dark); seat.position.set(0, 0.66, 0.15); g.add(seat);
      // kızak ayakları (altın kıvrık)
      [-0.45, 0.45].forEach(x => {
        const path = new THREE.CatmullRomCurve3([new THREE.Vector3(x, 0.3, 1.2), new THREE.Vector3(x, 0.05, 1.0), new THREE.Vector3(x, 0.05, -1.0), new THREE.Vector3(x, 0.25, -1.45), new THREE.Vector3(x, 0.55, -1.35)]);
        g.add(new THREE.Mesh(new THREE.TubeGeometry(path, 24, 0.045, 6), gold));
        [0.7, -0.6].forEach(z => { const p2 = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.3, 6), gold); p2.position.set(x, 0.2, z); g.add(p2); });
      });
      // arkada hediye çuvalı
      const sack = new THREE.Mesh(new THREE.SphereGeometry(0.3, 12, 10), toon(0xa0643a)); sack.scale.set(1, 1.0, 0.9); sack.position.set(0.35, 0.95, 1.05); g.add(sack);
      const gift = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.28, 0.28), toon(0x2f9a40)); gift.position.set(-0.32, 0.88, 1.05); gift.rotation.y = 0.5; g.add(gift);
      // Noel Baba önde
      let santa = null;
      if (CZ.kk && CZ.kk.ready()) { santa = CZ.kk.santaClaus(THREE); santa.root.position.set(0, 0.62, -0.55); g.add(santa.root); }
      // geyikler: 2 sıra x 2
      const deer = [];
      [[-0.45, -2.6, true], [0.45, -2.6, true], [-0.45, -4.0, false], [0.45, -4.0, false]].forEach(([x, z, back], i) => {
        const d = reindeerMesh(!back && i === 2);
        d.position.set(x, 0, z); g.add(d); deer.push(d);
      });
      // dizgin ipleri
      const reinMat = new THREE.LineBasicMaterial({ color: 0xf2c230 });
      const reinGeo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(-0.2, 1.1, -0.6), new THREE.Vector3(-0.45, 0.8, -2.5), new THREE.Vector3(-0.45, 0.8, -3.9), new THREE.Vector3(0.45, 0.8, -3.9), new THREE.Vector3(0.45, 0.8, -2.5), new THREE.Vector3(0.2, 1.1, -0.6)]);
      g.add(new THREE.Line(reinGeo, reinMat));
      // sihirli iz
      g.userData = { santa, deer };
      g.visible = false;
      scene.add(g);
      return g;
    }
    function startFlight() {
      if (!sleigh) sleigh = buildSleigh();
      if (!(s.flyT > 0)) { s.flyY = s.py; sleigh.visible = true; CZ.audio.sfx('star'); }
      s.flyT = 9.5 * (CZ.pupMul ? CZ.pupMul('sleigh') : 1);
      s.nextRow = 4;
      s.bombs.forEach(b => scene.remove(b.sp, b.ring, b.fill)); s.bombs = [];
      s.invT = Math.max(s.invT, 10);
      s.slideT = 0; s.jumping = false; s.vy = 0;
      if (opts.onFly) opts.onFly(true);
    }
    function flyStep(dt) {
      s.flyT -= dt;
      const up = s.flyT > 1.1;
      const target = up ? FLY_H : 0;
      s.flyY += (target - s.flyY) * Math.min(1, dt * (up ? 2.6 : 3.4));
      const turn = s.pointT > 0 ? s.pointDir : 0;
      sleigh.position.set(s.px, s.flyY - 0.66 + Math.sin(s.frame * 3) * 0.08, 0.15);
      sleigh.rotation.z += (-turn * 0.12 - sleigh.rotation.z) * Math.min(1, dt * 6);
      sleigh.rotation.x = up ? Math.max(-0.12, (FLY_H - s.flyY) * -0.04) : 0.12;
      const U = sleigh.userData;
      if (U.santa) U.santa.update(dt, { turn });
      U.deer.forEach((d, i) => {
        d.position.y = Math.sin(s.frame * 9 + i) * 0.08;
        d.userData.legs.forEach(L => { L.lg.rotation.x = Math.sin(s.frame * 14 + L.ph + i) * 0.7; });
        d.userData.head.rotation.x = Math.sin(s.frame * 9 + i) * 0.1;
      });
      // geyiklerin ayağından sihirli parıltı
      if (Math.random() < 0.7) sparks(new THREE.Vector3(s.px + rand(-0.6, 0.6), s.flyY - 0.5, -3 + rand(-1, 1)), 1, pick(['#fff2a8', '#bfe4ff', '#ffffff']), 0.22);
      s.py = s.flyY; s.vy = 0; s.jumping = false;
      if (s.flyT <= 0) {
        sleigh.visible = false; s.flyT = 0;
        s.py = s.flyY; s.jumping = s.py > 0.05; s.vy = 0;
        s.invT = Math.max(s.invT, 1.6);
        // iniş yeri temiz olsun
        for (let i = s.objs.length - 1; i >= 0; i--) { const o = s.objs[i]; if (o.mesh.position.z > -30) { drop(o); s.objs.splice(i, 1); } }
        if (s.busy) s.busy = s.busy.map(() => 0);
        s.nextRow = 12;
        if (opts.onFly) opts.onFly(false);
      }
    }
    // Havada altın yolu: şeritler arasında kıvrılan Zibo damgalı altınlar
    function airRow() {
      let l = s.airLane == null ? 1 : s.airLane;
      for (let i = 0; i < 10; i++) {
        coin(l, SPAWN_Z - i * 1.6, FLY_H + 0.75);
        if (i % 4 === 3) l = Math.max(0, Math.min(LANES - 1, l + pick([-1, 1])));
      }
      s.airLane = l;
      if (Math.random() < 0.3) gem(pick([0, 1, 2].slice(0, LANES)), SPAWN_Z - 8, FLY_H + 0.9);
    }

    // KIZAK ATAĞI: altın topladıkça dolar; dolunca düğmeye bas → kızakla öne fırla (dokunulmaz, altınları çeker).
    const SLED_LVL = opts.sledLvl || 1;
    const sledBtn = document.createElement('button');
    sledBtn.type = 'button';
    sledBtn.className = 'sled-btn';
    sledBtn.innerHTML = '<i></i><b></b><span>' + CZ.t('run.sled') + '</span>';
    sledBtn.querySelector('b').append(CZ.icon('sled'));
    host.append(sledBtn);
    sledBtn.addEventListener('pointerdown', e => { e.stopPropagation(); dash(); });
    function fillSled(n) {
      if (s.dashT > 0) return;
      s.sled = Math.min(1, s.sled + n * (1 + (opts.sledBoost || 0)) / Math.max(10, 30 - SLED_LVL * 4));
      drawSled();
    }
    function drawSled() {
      sledBtn.style.setProperty('--fill', s.sled);
      sledBtn.classList.toggle('ready', s.sled >= 1 && s.dashT <= 0);
      if (s.sled >= 1 && s.dashT <= 0 && !s.sledSaid) { s.sledSaid = true; if (opts.onSledReady) opts.onSledReady(); }   // (28 Kas) kızak dolunca bir kez haber ver
      sledBtn.classList.toggle('on', s.dashT > 0);
    }
    function dash() {
      if (!s.running || s.sled < 1 || s.dashT > 0) return;
      s.sled = 0; s.sledSaid = false;
      s.dashT = 1.1 + SLED_LVL * 0.3;
      s.invT = Math.max(s.invT, s.dashT + 0.3);
      s.magnetT = Math.max(s.magnetT, s.dashT);
      s.shake = 0.2;
      CZ.audio.sfx('buy'); CZ.audio.vibrate([30, 20, 60]);
      drawSled();
      if (opts.onDash) opts.onDash(SLED_LVL);
    }
    function hitCrate(o) {
      if (o.dead) return;
      o.hp -= opts.dmg;
      o.hitFlash = 0.08;
      sparks(new THREE.Vector3(o.mesh.position.x, 0.7, o.mesh.position.z + 0.4), SHOT.glow ? 6 : 3, SHOT.trail);
      CZ.audio.sfx('hit');
      CZ.audio.vibrate(8);
      if (o.hp > 0) return;
      o.dead = true;
      o.passed = true;
      const pos = o.mesh.position.clone(); pos.y = 0.7;
      drop(o);
      s.objs.splice(s.objs.indexOf(o), 1);
      const n = Math.round(o.def.gold * (s.doubleT > 0 ? 2 : 1) * (opts.perk.goldMul || 1));
      s.gold += n;
      s.crates += 1;
      sparks(pos, 7);
      CZ.audio.sfx('crack');
      CZ.audio.vibrate([30, 20, 40]);
      opts.onGold(n, true);
      opts.onCrate();
    }

    // Kovalamaca: silahını Zibo'ya at. İsabet: Zibo sendeler, yıldızlar uçuşur, bir an yavaşlar.
    function throwAt(hit, onHit) {
      if (hero.throwNow) hero.throwNow();
      const ball = new THREE.Sprite(ballMat.clone());
      ball.scale.set(SHOT.size * 1.3, SHOT.size * 1.3, 1);
      if (haloMat) { const hl = new THREE.Sprite(haloMat); hl.scale.set(2.2, 2.2, 1); ball.add(hl); }
      ball.position.set(s.px + 0.3, s.py + 1.1, -0.3);
      scene.add(ball);
      s.shots.push({ mesh: ball, target: hit ? { zibo: true, mesh: zibo, onHit } : null, life: hit ? 1.2 : 0.6 });
      s.throwPose = 0.2;
      CZ.audio.sfx('throw');
    }
    // Kaç isabette çuval tamamen boşalır: güçlü silah = daha az isabet.
    const hitsNeeded = () => Math.max(2, Math.ceil(12 / ((opts.dmg || 1) + (opts.power || 0) + 2)));
    function huntHit() {
      s.ziboHits += 1;
      const spill = 1;
      for (let i = 0; i < spill; i++) coin(Math.max(0, Math.min(LANES - 1, s.ziboLane + Math.floor(rand(-1, 2)))), zibo.position.z + 2 + i * 1.1, 0.55);
      if (opts.onZiboHit) opts.onZiboHit(s.ziboHits, hitsNeeded());
      if (s.ziboHits >= hitsNeeded()) {
        s.ziboHits = 0;
        s.ziboCaughtT = 3;
        s.ziboKick = 4;
        for (let i = 0; i < 3; i++) coin(s.ziboLane, zibo.position.z + 1 + i * 0.8, 0.55 + Math.sin(i) * 0.3);
        if (opts.onZiboCaught) opts.onZiboCaught();
      }
    }
    function ziboHit() {
      const p = zibo.position.clone(); p.y += 1.3;
      sparks(p, 10, '#ffe27a'); sparks(p, 6, '#ffffff');
      s.ziboForce = 'dizzy'; s.ziboHitT = 0.55; s.shake = 0.15; s.ziboKick = 2.6;
      CZ.audio.sfx('hit'); CZ.audio.vibrate([20, 30, 40]);
    }
    function dodged(o) {
      if (o.type === 'low' && s.py > 0.2) opts.onDodge();
      else if (o.type === 'high' && s.slideT > 0) opts.onDodge();
    }

    function crash(o) {
      if (CHASE) { s.invT = 1.1; s.shake = 0.35; s.laughT = 1.2; s.slideT = 0; s.stunT = 0.6; CZ.audio.sfx('hit'); CZ.audio.vibrate([60, 40, 80]); opts.onCrash(); return; }
      s.hearts -= 1;
      s.invT = R.invulnSec;
      s.shake = 0.35;
      s.laughT = 1.2;
      s.slideT = 0;
      CZ.audio.sfx('wrong');
      CZ.audio.vibrate([60, 40, 80]);
      opts.onCrash(s.hearts);
      if (s.hearts <= 0) {
        s.running = false;
        s.dead = true;
        hero.setOpacity(1);
        setZiboFrame('laugh');
        setTimeout(() => { if (s.alive) opts.onEnd(summary()); }, 1100);
      }
    }

    function summary() {
      return { bestCombo: s.bestCombo || 0, nearMiss: s.nearMiss || 0, gold: s.gold, emeralds: s.emeralds, crates: s.crates, meters: Math.round(s.dist), seconds: Math.round(s.t), score: Math.round(s.score || 0) };
    }

    function onVis() { last = 0; }
    document.addEventListener('visibilitychange', onVis);

    // ISINMA: her engel türü bir kez kurulup gölgelendiricileri derlenir. Böylece ilk tren / tünel / kızak
    // geldiğinde telefon yarım saniye donmaz (koşunun "takılma" sebebiydi).
    try {
      const n0 = s.objs.length;
      [() => hurdle(0), () => snowman(1), () => banner(2), () => sled(0), () => soldiers(1), () => crate(2), () => train(0, true), () => train(1, false, true), () => tunnel()].forEach(f => { try { f(); } catch (e) { /* tür yoksa geç */ } });
      const warm = s.objs.splice(n0);
      const hidden = [];
      scene.traverse(o => { if (!o.visible && o !== scene) { hidden.push(o); o.visible = true; } });
      renderer.compile(scene, camera);
      hidden.forEach(o => { o.visible = false; });
      warm.forEach(drop);
    } catch (e) { /* ısınma olmazsa oyun yine çalışır */ }

    raf = requestAnimationFrame(loop);

    return {
      ready, renderer, scene, sun,
      state: s,
      go(intro) { s.running = true; last = 0; if (intro) { s.introT = 1; s.introLook = true; } },
      pause(on) { s.paused = !!on; last = 0; },
      move, jump, slide, shoot,
      deathFx() { s.dead = true; s.dieT = 1.2; s.shake = 0.3; hero.setOpacity(1); },
      reviveFx() { s.dead = false; s.dieT = 0; camera.position.copy(camBase); camera.lookAt(0, 0.9, -9); },
      // (28 Kas) öğretici: oyuncunun şeridine belli bir engel koy (önündeki sıralar temizlenir)
      tutSpawn(kind) {
        const l = s.lane;
        s.objs.filter(o => o.type !== 'deco' && o.mesh.position.z < -20).forEach(o => { drop(o); s.objs.splice(s.objs.indexOf(o), 1); });
        s.nextRow = 34;
        const o = kind === 'low' ? hurdle(l) : kind === 'high' ? banner(l) : sled(l);
        o.mesh.position.z = -60; o.tut = true;
        return o;
      },
      stop() {
        s.running = false;
        s.bombs.forEach(b => scene.remove(b.sp, b.ring, b.fill));
        s.bombs = [];
        warns.forEach(w => { w.material.opacity = 0; });
      },
      // Kovalamaca API
      setZibo(lane, z) { s.ziboLane = lane; s.ziboZ = z; },
      ziboPose(p) { s.ziboForce = p || null; },
      ziboThrow() { s.ziboPose = 0.8; },
      bomb(lane, sec) {
        const sp = makeBomb();
        sp.visible = false;
        scene.add(sp);
        const ring = new THREE.Mesh(GEO.plane, ringMat.clone());
        ring.rotation.x = -Math.PI / 2; ring.visible = false;
        const fill = new THREE.Mesh(GEO.plane, fillMat.clone());
        fill.rotation.x = -Math.PI / 2; fill.visible = false;
        scene.add(ring, fill);
        s.bombs.push({ lane, sp, ring, fill, t: 0, dur: sec });
      },
      hook(hit) { s.hookFx = 0.3; s.hookHit = hit; },
      throwAt, dash, petDash,
      hurt() { s.invT = 0.8; s.shake = 0.35; s.stunT = 0.6; },
      // Bu şeritte, sec saniye sonra oyuncunun hizasında hangi engel olacak?
      obstacleAt(lane, sec) {
        return s.objs.filter(o => o.lane === lane && !o.dead).map(o => ({ o, z: o.mesh.position.z + s.speed * sec }))
          .filter(x => x.z > -1.6 - x.o.len / 2 - 1.5 && x.z < 1.2 + x.o.len / 2 + 1.5).map(x => x.o.type);
      },
      airborne() { return s.py - (s.floor || 0) > 0.3 || s.invT > 0; },
      // Zibo yakalandı: ağır çekim, çuvaldan altın fıskiyesi, kamera vuruşu
      catchBurst() {
        s.slowT = 0.55;
        ziboHit();
        s.shake = 0.3;
        const z0 = zibo.position.z + 2;
        for (let i = 0; i < 18; i++) {
          const l = i % LANES;
          coin(l, z0 + 1.2 + Math.floor(i / LANES) * 1.4, 0.55 + Math.sin(i * 0.9) * 0.5 + 0.5);
        }
        sparks(zibo.position.clone().setY(1.4), 16, '#ffe27a');
        sparks(zibo.position.clone().setY(1.4), 10, '#ffffff');
        camera.fov += 8; camera.updateProjectionMatrix();
      },
      devTrain(lane, on) { train(lane, !on, !!on); },
      devTunnel() { tunnel(); },
      devPower(k) { collect({ kind: k, mesh: { position: new THREE.Vector3(s.px, 1, 0) } }); },
      caught() { s.catching = 0.0001; s.ziboForce = 'dizzy'; s.running = false; s.objs.forEach(o => drop(o)); s.objs = []; },
      setDead(v) { s.dead = v; },
      // Reklam/elmasla devam: önündeki engeller temizlenir, kısa süre dokunulmazsın.
      revive() {
        s.objs.slice().forEach(o => { if (o.mesh.position.z > -30) { drop(o); s.objs.splice(s.objs.indexOf(o), 1); } });
        s.hearts = 1; s.dead = false; s.invT = 2.5; s.laughT = 0; s.ziboForce = null;
        s.dieT = 0; camera.position.copy(camBase); camera.lookAt(0, 0.9, -9);
        s.running = true; last = 0;
      },
      summary,
      destroy() {
        s.alive = false;
        cancelAnimationFrame(raf);
        ro.disconnect();
        window.removeEventListener('keydown', onKey);
        document.removeEventListener('visibilitychange', onVis);
        scene.traverse(o => { if (o.geometry) o.geometry.dispose(); });
        Object.values(M).flat().forEach(m => { if (m && m.dispose) { if (m.map) m.map.dispose(); m.dispose(); } });
        post.dispose(); renderer.dispose();
        renderer.forceContextLoss();
        renderer.domElement.remove();
        sledBtn.remove();
      }
    };
  }

  // 3D modeller de yüklensin (yüklenemezse kodla yapılmış karakterlere düşer)
  // (28 Kas) köy modelleri (gen3d, ~10 MB) artık inmiyor: koşu yalnız Mixamo karakterlerini kullanır → ilk açılış çok daha hızlı
  const KH_NAMES = ['building_home_A_blue', 'building_home_B_blue', 'building_tavern_blue', 'building_market_blue', 'building_well_blue', 'building_church_blue', 'building_blacksmith_blue', 'barrel', 'crate_A_small', 'sack', 'wheelbarrow',
    'tree_single_A', 'tree_single_B', 'trees_A_medium', 'trees_B_medium', 'trees_A_large', 'rock_single_A', 'rock_single_B', 'rock_single_C', 'rock_single_D', 'mountain_A_grass_trees', 'mountain_A', 'mountain_B',
    'wall_straight', 'building_tower_A_blue', 'building_tower_B_blue', 'flag_blue', 'building_castle_blue'];
  const load = () => loadThree().then(() => (CZ.kk ? CZ.kk.load(THREE).catch(() => null) : null)).then(() => (CZ.KH && THREE.GLTFLoader ? CZ.KH.loadAll(THREE, KH_NAMES).catch(() => null) : null));   // seçili karakterin 3D modeli de insin
  return { load, start };
})();
