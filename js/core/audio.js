// Ses dosyası yok: müzik, goblin dili ve efektler Web Audio ile anlık üretilir.
// Besteler kamu malı: Deck the Halls (menü), Carol of the Bells'ten esinli motif (oyun).
CZ.audio = (function () {
  let ctx = null;
  let master = null;
  let musicBus = null;
  let musicVol = null, sfxBus = null, voiceBus = null, outGain = null;
  let analyser = null;
  let noiseBuffer = null;

  function unlock() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      ctx = new AC();
      master = ctx.createDynamicsCompressor();
      analyser = ctx.createAnalyser();
      analyser.fftSize = 2048;
      // Ayarlar menüsü için ayrı ses kanalları: genel, müzik, efekt, karakter sesi
      outGain = ctx.createGain();
      master.connect(outGain);
      outGain.connect(analyser);
      analyser.connect(ctx.destination);
      musicVol = ctx.createGain(); musicVol.connect(master);
      sfxBus = ctx.createGain(); sfxBus.connect(master);
      voiceBus = ctx.createGain(); voiceBus.connect(master);
      musicBus = ctx.createGain();
      musicBus.gain.value = 0.55;
      musicBus.connect(musicVol);
      applyVolume();
      noiseBuffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const data = noiseBuffer.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      if (TRACKS[songName]) playTrack(TRACKS[songName]); else startSong();
    }
    if (ctx.state === 'suspended' && !document.hidden) ctx.resume();
  }

  const ready = () => ctx && ctx.state === 'running';
  const enabled = () => CZ.state.data.sound && ready();
  const midi = n => 440 * Math.pow(2, (n - 69) / 12);

  function tone(freq, start, dur, opts) {
    const o = Object.assign({ type: 'sine', gain: 0.15, to: null, out: sfxBus, attack: 0.012 }, opts);
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = o.type;
    osc.frequency.setValueAtTime(freq, start);
    if (o.to) osc.frequency.exponentialRampToValueAtTime(o.to, start + dur);
    amp.gain.setValueAtTime(0.0001, start);
    amp.gain.exponentialRampToValueAtTime(o.gain, start + o.attack);
    amp.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    osc.connect(amp);
    amp.connect(o.out);
    osc.start(start);
    osc.stop(start + dur + 0.02);
    return { osc, amp };
  }

  function noise(start, dur, opts) {
    const o = Object.assign({ gain: 0.15, freq: 1500, q: 1, type: 'bandpass', to: null, out: sfxBus }, opts);
    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer;
    src.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = o.type;
    filter.frequency.setValueAtTime(o.freq, start);
    if (o.to) filter.frequency.exponentialRampToValueAtTime(o.to, start + dur);
    filter.Q.value = o.q;
    const amp = ctx.createGain();
    amp.gain.setValueAtTime(0.0001, start);
    amp.gain.exponentialRampToValueAtTime(o.gain, start + 0.01);
    amp.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    src.connect(filter);
    filter.connect(amp);
    amp.connect(o.out);
    src.start(start, Math.random() * 0.5);
    src.stop(start + dur + 0.02);
  }

  /* ---------- Goblin dili ---------- */
  // Heceler ünlüye göre ağız şekli (formant) alır: gerçek dil gibi ama anlamsız.
  const VOWELS = { a: [820, 1250], e: [520, 1900], i: [320, 2400], o: [520, 950], u: [360, 820] };

  function speak(text) {
    if (!enabled()) return;
    duck(0.25, 1.1);
    const syllables = String(text).toLowerCase().match(/[^\s!?.,…-]{1,4}/g) || [];
    const excited = /!/.test(text);
    let time = ctx.currentTime + 0.02;
    const base = 300 + Math.random() * 90;
    syllables.slice(0, 9).forEach((syl, i) => {
      const vowel = (syl.match(/[aeiou]/) || ['e'])[0];
      const [f1, f2] = VOWELS[vowel];
      const dur = 0.09 + syl.length * 0.018;
      const pitch = base * (1 + (syl.charCodeAt(0) % 5) * 0.09) * (excited && i === syllables.length - 1 ? 1.35 : 1);
      const osc = ctx.createOscillator();
      const vibrato = ctx.createOscillator();
      const vibratoAmount = ctx.createGain();
      const amp = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(pitch * 0.85, time);
      osc.frequency.exponentialRampToValueAtTime(pitch * 1.18, time + dur * 0.35);
      osc.frequency.exponentialRampToValueAtTime(pitch * 0.92, time + dur);
      vibrato.frequency.value = 28;
      vibratoAmount.gain.value = pitch * 0.05;
      vibrato.connect(vibratoAmount);
      vibratoAmount.connect(osc.frequency);
      [[f1, 0.7], [f2, 0.45]].forEach(([freq, level]) => {
        const band = ctx.createBiquadFilter();
        const bandGain = ctx.createGain();
        band.type = 'bandpass';
        band.frequency.value = freq;
        band.Q.value = 7;
        bandGain.gain.value = level;
        osc.connect(band);
        band.connect(bandGain);
        bandGain.connect(amp);
      });
      amp.gain.setValueAtTime(0.0001, time);
      amp.gain.exponentialRampToValueAtTime(0.9, time + 0.018);
      amp.gain.setValueAtTime(0.9, time + dur * 0.6);
      amp.gain.exponentialRampToValueAtTime(0.0001, time + dur);
      amp.connect(voiceBus);
      osc.start(time);
      vibrato.start(time);
      osc.stop(time + dur + 0.02);
      vibrato.stop(time + dur + 0.02);
      time += dur + 0.03;
    });
  }

  /* ---------- Efektler ---------- */
  // Art arda kaldırdıkça nota yükselir: oyuncuyu hızlanmaya çeker.
  const PENTA = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24];
  const SFX = {
    // (22 Kas) gece baskını sesleri
    drum: (t, step = 0) => { tone(70, t, 0.35, { gain: 0.32, to: 42 }); noise(t, 0.12, { gain: 0.12, freq: 180, q: 0.7, type: 'lowpass' }); if (step) tone(95, t + 0.18, 0.25, { gain: 0.2, to: 55 }); },
    poof: t => { noise(t, 0.22, { gain: 0.12, freq: 2400, to: 500, q: 0.6 }); tone(300, t, 0.12, { type: 'triangle', gain: 0.06, to: 160 }); },
    combo: (t, step = 0) => { const n = midi(76 + PENTA[Math.min(step, PENTA.length - 1)] ); tone(n, t, 0.12, { type: 'square', gain: 0.05 }); tone(n * 1.5, t + 0.06, 0.16, { type: 'triangle', gain: 0.07 }); },
    stinger: t => { [0, 0.18, 0.36].forEach((d, i) => tone([110, 104, 82][i], t + d, 0.5, { type: 'sawtooth', gain: 0.07, to: [100, 98, 60][i] })); for (let i = 0; i < 4; i++) SFX.drum(t + 0.6 + i * 0.32, i % 2); },
    lift: (t, step = 0) => {
      const note = 72 + PENTA[Math.min(step, PENTA.length - 1)];
      noise(t, 0.16, { gain: 0.1, freq: 900, to: 3800, q: 0.8 });
      tone(midi(note), t, 0.16, { type: 'triangle', gain: 0.1, to: midi(note) * 1.06 });
    },
    drop: t => {
      for (let i = 0; i < 5; i++) noise(t + i * 0.05, 0.06, { gain: 0.1, freq: 500 + i * 180, q: 1 });
      tone(120, t + 0.25, 0.14, { gain: 0.14, to: 70 });
    },
    intro: t => {
      noise(t, 0.28, { gain: 0.07, freq: 500, to: 4000, q: 0.6 });
      tone(midi(79), t + 0.04, 0.3, { type: 'triangle', gain: 0.08 });
      tone(midi(84), t + 0.14, 0.4, { type: 'triangle', gain: 0.08 });
    },
    tick: t => tone(1300, t, 0.035, { type: 'square', gain: 0.035, attack: 0.002 }),
    heart: t => {
      tone(70, t, 0.12, { gain: 0.3, to: 50 });
      tone(62, t + 0.17, 0.14, { gain: 0.22, to: 44 });
    },
    button: t => tone(620, t, 0.07, { type: 'triangle', gain: 0.1, to: 880 }),
    poke: t => tone(260, t, 0.22, { type: 'triangle', gain: 0.16, to: 720 }),
    wrong: t => {
      tone(180, t, 0.3, { type: 'sawtooth', gain: 0.08, to: 90 });
      noise(t, 0.15, { gain: 0.14, freq: 400, q: 0.7 });
    },
    // Hüzünlü trombon: "vah vah vaaah"
    lose: t => {
      [[62, 0, 0.26], [61, 0.28, 0.26], [60, 0.56, 0.26], [59, 0.84, 0.7]].forEach(([n, at, d]) => {
        const f = midi(n - 12);
        const o = tone(f, t + at, d, { type: 'sawtooth', gain: 0.1, to: at > 0.8 ? f * 0.92 : null });
        const lfo = ctx.createOscillator();
        const lfoAmount = ctx.createGain();
        lfo.frequency.value = at > 0.8 ? 7 : 0.1;
        lfoAmount.gain.value = at > 0.8 ? 5 : 0;
        lfo.connect(lfoAmount);
        lfoAmount.connect(o.osc.frequency);
        lfo.start(t + at);
        lfo.stop(t + at + d);
      });
    },
    // Buluş: önce gümbürtü, sonra çan zinciri.
    win: t => {
      tone(110, t, 0.35, { gain: 0.3, to: 45 });
      noise(t, 0.3, { gain: 0.2, freq: 1800, to: 300, q: 0.5 });
      [72, 76, 79, 84, 88, 91].forEach((n, i) => {
        const at = t + 0.12 + i * 0.075;
        tone(midi(n), at, 0.7, { gain: 0.1 });
        tone(midi(n) * 4, at, 0.25, { gain: 0.025 });
      });
      [60, 67, 72, 76].forEach(n => tone(midi(n), t + 0.6, 1.1, { type: 'triangle', gain: 0.06, attack: 0.03 }));
    },
    // (21 Kas) karda adım: kısa, yumuşak "kırç" (iki katmanlı gürültü, her adımda biraz farklı)
    step: (t, k = 0) => {
      const f = 1100 + (k % 3) * 160 + Math.random() * 120;
      noise(t, 0.07, { gain: 0.045, freq: f, to: f * 0.55, q: 0.9 });
      noise(t + 0.012, 0.05, { gain: 0.03, freq: 3200, q: 0.7, type: 'highpass' });
    },
    coin: (t, step = 0) => {
      const n = 84 + PENTA[Math.min(step, PENTA.length - 1)];
      tone(midi(n), t, 0.1, { type: 'square', gain: 0.03, attack: 0.002 });
      tone(midi(n + 7), t + 0.05, 0.2, { gain: 0.07 });
    },
    // İnşa: üç çekiç vuruşu ve küçük bir ding.
    build: t => {
      [0, 0.13, 0.26].forEach(at => { noise(t + at, 0.06, { gain: 0.18, freq: 900, q: 1.2 }); tone(150, t + at, 0.06, { gain: 0.16, to: 80 }); });
      tone(midi(84), t + 0.42, 0.4, { gain: 0.08 });
      tone(midi(91), t + 0.5, 0.5, { gain: 0.06 });
    },
    buy: t => [67, 72, 76, 79].forEach((n, i) => tone(midi(n), t + i * 0.06, 0.3, { gain: 0.09 })),
    // Kartopu savaşı
    throw: t => noise(t, 0.12, { gain: 0.06, freq: 1800, to: 600, q: 0.7 }),
    // Koşu sesleri: karda ayak sesi, zıplama, kayma, iniş, şerit değiştirme
    // kahraman yetenekleri
    freeze: t => { noise(t, 0.35, { gain: 0.09, freq: 5000, to: 9000, q: 2 }); [0, 4, 7, 12].forEach((n, i) => tone(midi(84 + n), t + i * 0.045, 0.22, { type: 'sine', gain: 0.06 })); },
    gift: t => { noise(t, 0.12, { gain: 0.16, freq: 1200, to: 300, q: 0.7, type: 'lowpass' }); [0, 4, 7].forEach((n, i) => tone(midi(79 + n), t + 0.05 + i * 0.06, 0.16, { type: 'triangle', gain: 0.07 })); },
    slash: t => noise(t, 0.11, { gain: 0.12, freq: 2500, to: 600, q: 1.2 }),
    step: (t, side = 0) => noise(t, 0.07, { gain: 0.035, freq: side ? 900 : 750, to: 300, q: 0.8, type: 'lowpass' }),
    jump: t => { noise(t, 0.18, { gain: 0.07, freq: 500, to: 2600, q: 0.6 }); tone(330, t, 0.16, { gain: 0.05, to: 660, type: 'triangle' }); },
    slide: t => noise(t, 0.32, { gain: 0.09, freq: 2600, to: 400, q: 0.5 }),
    whoosh: t => { noise(t, 1.4, { gain: 0.14, freq: 300, to: 3200, q: 0.4 }); noise(t + 0.6, 0.9, { gain: 0.08, freq: 3000, to: 500, q: 0.5 }); },   // (28 Kas) bölge geçişi tipisi
    lane: t => noise(t, 0.12, { gain: 0.05, freq: 1800, to: 900, q: 0.8 }),
    land: t => { noise(t, 0.09, { gain: 0.09, freq: 600, to: 200, q: 0.7, type: 'lowpass' }); tone(110, t, 0.08, { gain: 0.08, to: 70 }); },
    swish: t => noise(t, 0.1, { gain: 0.05, freq: 1400, to: 3000, q: 0.9 }),
    // tren kornası: iki tonlu, kalın
    horn: t => { [311, 370].forEach(f => tone(f, t, 0.7, { type: 'sawtooth', gain: 0.045, attack: 0.03 })); [311, 370].forEach(f => tone(f, t + 0.8, 0.5, { type: 'sawtooth', gain: 0.04, attack: 0.03 })); },
    hit: t => {
      noise(t, 0.08, { gain: 0.16, freq: 700, to: 300, q: 0.9 });
      tone(160, t, 0.08, { gain: 0.12, to: 90 });
    },
    crack: t => {
      noise(t, 0.25, { gain: 0.2, freq: 1400, to: 250, q: 0.6 });
      tone(110, t, 0.2, { gain: 0.22, to: 50 });
      [84, 88, 91, 96].forEach((n, i) => tone(midi(n), t + 0.08 + i * 0.05, 0.18, { type: 'square', gain: 0.03 }));
    }
  };

  // Gerçek kayıt sesler (Kenney, CC0). Yüklenene kadar ya da çözülemezse eski üretilmiş ses çalar.
  const SAMPLES = {
    lvlwin: ['jingle_win', 0.8], lvlfail: ['jingle_fail', 0.7], record: ['jingle_record', 0.75], lane: [['swish_1', 'swish_2', 'swish_3'], 0.35], whoosh: ['wind_gust', 0.7],   // (28 Kas) gerçek sesler (CC0)
    coin: ['sfx_coin', 0.45], jump: ['sfx_jump', 0.6], jumpHigh: ['sfx_jump-high', 0.65], hit: ['impactPunch_heavy_000', 0.9], hurt: ['sfx_hurt', 0.7],
    throw: ['sfx_throw', 0.6], gem: ['sfx_gem', 0.6], power: ['sfx_magic', 0.7], star: ['powerUp3', 0.5], land: ['footstep_snow_000', 0.7],
    step: [['footstep_snow_000', 'footstep_snow_001', 'footstep_snow_002', 'footstep_snow_003'], 0.22], slide: ['impactSoft_medium_000', 0.6],
    button: ['click_002', 0.6], wrong: ['error_004', 0.5], buy: ['chips-stack-1', 0.7], crack: ['impactWood_heavy_001', 0.8], bump: ['sfx_bump', 0.6], confirm: ['confirmation_002', 0.5]
  };
  const buffers = {};
  let samplesAsked = false;
  function loadSamples() {
    if (samplesAsked || !ctx) return;
    samplesAsked = true;
    const names = new Set();
    Object.values(SAMPLES).forEach(([f]) => [].concat(f).forEach(n => names.add(n)));
    names.forEach(n => fetch('assets/sfx/' + n + '.ogg').then(r => r.arrayBuffer()).then(a => new Promise((ok, no) => ctx.decodeAudioData(a, ok, no))).then(b => { buffers[n] = b; }).catch(() => {}));
  }
  function playSample(name, step) {
    const S = SAMPLES[name];
    if (!S) return false;
    const list = [].concat(S[0]);
    const buf = buffers[list[Math.floor(Math.random() * list.length)]];
    if (!buf) return false;
    const src = ctx.createBufferSource();
    src.buffer = buf;
    // art arda altında ses tiz tize yükselir (Subway Surfers'taki gibi ödül hissi)
    src.playbackRate.value = name === 'coin' ? 1 + Math.min(step || 0, 14) * 0.045 : 0.95 + Math.random() * 0.1;
    const g = ctx.createGain(); g.gain.value = S[1];
    src.connect(g); g.connect(sfxBus);
    src.start();
    return true;
  }
  const lastT = {};
  function sfx(name, step) {
    if (!enabled()) return;
    // (23 Kas) aynı ses 45 ms içinde tekrar çalmaz: sürüde 6 goblin aynı anda ölünce 6 kat yüksek 'pof' patlamasın
    const nowT = performance.now(); if (lastT[name] && nowT - lastT[name] < 45) return; lastT[name] = nowT;
    loadSamples();
    if (playSample(name, step)) {
      // altına parlak bir çın katmanı: daha dolgun ve tatmin edici
      if (name === 'coin') tone(1568 * (1 + Math.min(step || 0, 14) * 0.045), ctx.currentTime + 0.03, 0.12, { type: 'triangle', gain: 0.035 });
      // patlama ve çarpmada üretilmiş katman da kalsın (daha dolgun)
      if (name === 'crack' && SFX.crack) SFX.crack(ctx.currentTime + 0.005, step);
      return;
    }
    if (SFX[name]) SFX[name](ctx.currentTime + 0.005, step);
  }

  // Uzun basarken yükselen ses. Geri dönen fonksiyon sesi keser (kısa dokunuş ya da iptal).
  function charge(ms) {
    if (!enabled()) return () => {};
    const t = ctx.currentTime + 0.07;
    const { osc, amp } = tone(300, t, ms / 1000 + 0.05, { type: 'triangle', gain: 0.11, to: 1150, attack: 0.1 });
    return () => {
      const now = ctx.currentTime;
      amp.gain.cancelScheduledValues(now);
      amp.gain.setValueAtTime(0.0001, now);
      try { osc.stop(now + 0.01); } catch (e) { /* zaten durmuş */ }
    };
  }

  /* ---------- Müzik ---------- */
  const q = 1;
  const DECK = {
    bpm: 112,
    bell: true,
    gain: 0.1,
    melody: [
      [74, 1.5], [72, 0.5], [71, q], [69, q], [67, q], [69, q], [71, q], [67, q],
      [69, 0.5], [71, 0.5], [72, 0.5], [69, 0.5], [71, 1.5], [69, 0.5], [67, q], [66, q], [67, 2],
      [74, 1.5], [72, 0.5], [71, q], [69, q], [67, q], [69, q], [71, q], [67, q],
      [69, 0.5], [71, 0.5], [72, 0.5], [69, 0.5], [71, 1.5], [69, 0.5], [67, q], [66, q], [67, 2],
      [69, 1.5], [71, 0.5], [72, q], [69, q], [71, 1.5], [72, 0.5], [74, q], [69, q],
      [71, 0.5], [73, 0.5], [74, q], [76, 0.5], [78, 0.5], [79, q], [78, q], [76, q], [74, 2],
      [74, 1.5], [72, 0.5], [71, q], [69, q], [67, q], [69, q], [71, q], [67, q],
      [76, 0.5], [76, 0.5], [76, 0.5], [76, 0.5], [74, 1.5], [72, 0.5], [71, q], [69, q], [67, 2]
    ],
    // Her ölçüye bir kök nota (4 vuruş)
    bass: [43, 43, 38, 43, 43, 43, 38, 43, 38, 43, 45, 38, 43, 43, 48, 43, 43, 43],
    bassEvery: 4
  };
  const motif = up => [[70 + up, q], [69 + up, 0.5], [70 + up, 0.5], [67 + up, q]];
  const CAROL = {
    bpm: 150,
    bell: false,
    gain: 0.09,
    melody: [].concat(
      motif(0), motif(0), motif(0), motif(0),
      motif(12), motif(12), motif(12), motif(12),
      [[79, q], [77, q], [75, q], [74, q], [72, q], [70, q], [69, q], [70, q], [72, q], [74, 3]],
      motif(0), motif(0), motif(12), motif(0)
    ),
    bass: [43, 43, 43, 39, 43, 43, 43, 39, 39, 41, 34, 38, 43, 43, 39, 43],
    bassEvery: 3
  };
  // Altın Avı: hızlı, neşeli (Jingle Bells, 1857, kamu malı)
  const h2 = 0.5;
  const JINGLE = {
    bpm: 168,
    bell: true,
    gain: 0.085,
    melody: [
      [76, 1], [76, 1], [76, 2], [76, 1], [76, 1], [76, 2], [76, 1], [79, 1], [72, 1.5], [74, h2], [76, 4],
      [77, 1], [77, 1], [77, 1.5], [77, h2], [77, 1], [76, 1], [76, 1], [76, h2], [76, h2], [76, 1], [74, 1], [74, 1], [76, 1], [74, 2], [79, 2],
      [76, 1], [76, 1], [76, 2], [76, 1], [76, 1], [76, 2], [76, 1], [79, 1], [72, 1.5], [74, h2], [76, 4],
      [77, 1], [77, 1], [77, 1.5], [77, h2], [77, 1], [76, 1], [76, 1], [76, h2], [76, h2], [79, 1], [79, 1], [77, 1], [74, 1], [72, 4]
    ],
    bass: [48, 55, 48, 55, 48, 55, 48, 55, 53, 57, 48, 55, 50, 55, 43, 47, 48, 55, 48, 55, 48, 55, 48, 55, 53, 57, 48, 55, 43, 47, 48, 48],
    bassEvery: 2
  };
  // Ev, mahalle, gardırop: sıcak ve sakin (We Wish You a Merry Christmas, geleneksel, kamu malı)
  const WISH = {
    bpm: 132,
    bell: false,
    gain: 0.08,
    melody: [
      [74, 1], [79, 1], [79, h2], [81, h2], [79, h2], [78, h2], [76, 1], [76, 1], [76, 1],
      [81, 1], [81, h2], [83, h2], [81, h2], [79, h2], [78, 1], [74, 1], [74, 1],
      [83, 1], [83, h2], [84, h2], [83, h2], [81, h2], [79, 1], [76, 1], [74, h2], [74, h2],
      [76, 1], [81, 1], [78, 1], [79, 3]
    ],
    bass: [43, 43, 48, 45, 50, 50, 40, 48, 50, 43, 43],
    bassEvery: 3
  };
  const SONGS = { menu: DECK, play: CAROL, gold: JINGLE, home: WISH };

  let song = null;
  let songName = null;
  let tempo = 1;
  let noteIndex = 0;
  let bassIndex = 0;
  let nextNote = 0;
  let nextBass = 0;
  let bellBeat = 0;
  let nextBell = 0;
  let scheduler = null;

  function startSong() {
    clearInterval(scheduler);
    scheduler = null;
    song = SONGS[songName] || null;
    if (!song || !ctx) return;
    noteIndex = 0;
    bassIndex = 0;
    bellBeat = 0;
    nextNote = nextBass = nextBell = ctx.currentTime + 0.12;
    scheduler = setInterval(schedule, 90);
  }

  function schedule() {
    if (!ready() || !CZ.state.data.music || !song) {
      if (ready()) nextNote = nextBass = nextBell = ctx.currentTime + 0.1;
      return;
    }
    const beat = 60 / (song.bpm * tempo);
    const horizon = ctx.currentTime + 0.28;
    while (nextNote < horizon) {
      const [n, len] = song.melody[noteIndex];
      const f = midi(n);
      tone(f, nextNote, 1.1, { gain: song.gain, out: musicBus, attack: 0.004 });
      tone(f * 4, nextNote, 0.22, { gain: song.gain * 0.22, out: musicBus, attack: 0.002 });
      nextNote += len * beat;
      noteIndex = (noteIndex + 1) % song.melody.length;
    }
    while (nextBass < horizon) {
      tone(midi(song.bass[bassIndex]), nextBass, 0.34, { type: 'triangle', gain: song.gain * 1.4, out: musicBus, attack: 0.006 });
      nextBass += song.bassEvery * beat;
      bassIndex = (bassIndex + 1) % song.bass.length;
    }
    if (song.bell) {
      while (nextBell < horizon) {
        noise(nextBell, 0.06, { gain: bellBeat % 2 ? 0.035 : 0.015, freq: 7500, q: 3, out: musicBus });
        nextBell += beat * 0.5;
        bellBeat += 1;
      }
    }
  }

  // (28 Kas) GERÇEK MÜZİK: koşuda ve menüde kayıtlı parçalar (CC0, OpenGameArt). Yoksa eski sentez müzik.
  const TRACKS = { play: 'run', home: 'menu', menu: 'menu' };
  const trackBuf = {}, trackLoad = {};
  let trackSrc = null, trackGain = null, trackName = null;
  function loadTrack(f) {
    if (!trackLoad[f]) trackLoad[f] = fetch('assets/music/' + f + '.ogg').then(r => r.arrayBuffer()).then(a => new Promise((ok, no) => ctx.decodeAudioData(a, ok, no))).then(b => (trackBuf[f] = b)).catch(() => null);
    return trackLoad[f];
  }
  function stopTrack(fade) {
    if (!trackSrc) return;
    const src = trackSrc, g = trackGain, now = ctx.currentTime;
    g.gain.cancelScheduledValues(now); g.gain.setValueAtTime(g.gain.value, now); g.gain.linearRampToValueAtTime(0, now + (fade || 0.8));
    setTimeout(() => { try { src.stop(); } catch (e) {} src.disconnect(); g.disconnect(); }, (fade || 0.8) * 1000 + 100);
    trackSrc = null; trackGain = null; trackName = null;
  }
  function playTrack(f) {
    if (!ctx) return;
    if (trackName === f && trackSrc) return;
    stopTrack(0.8);
    trackName = f;
    loadTrack(f).then(b => {
      if (!b || trackName !== f || trackSrc || !CZ.state.data.music) return;
      const src = ctx.createBufferSource(); src.buffer = b; src.loop = true;
      const g = ctx.createGain(); g.gain.value = 0; src.connect(g); g.connect(musicBus);
      const now = ctx.currentTime; g.gain.linearRampToValueAtTime(f === 'run' ? 0.9 : 0.75, now + 1.0);
      src.start(); trackSrc = src; trackGain = g;
    });
  }
  function music(name) {
    if (name === songName) return;
    songName = name;
    tempo = 1;
    const f = TRACKS[name];
    if (f && ctx) { clearInterval(scheduler); scheduler = null; song = null; playTrack(f); return; }
    if (ctx) stopTrack(0.6);
    startSong();
  }

  // Zibo konuşurken müzik kısılır, sonra geri gelir.
  function duck(level, seconds) {
    if (!ready()) return;
    const now = ctx.currentTime;
    musicBus.gain.cancelScheduledValues(now);
    musicBus.gain.setTargetAtTime(level, now, 0.04);
    musicBus.gain.setTargetAtTime(0.55, now + seconds, 0.25);
  }

  function vibrate(pattern) {
    if (!CZ.state.data.vibration || !navigator.vibrate) return;
    if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return;
    navigator.vibrate(pattern);
  }

  // Telefon cebe girince ya da uygulamadan çıkınca ses tamamen dursun.
  document.addEventListener('visibilitychange', () => {
    if (!ctx) return;
    if (document.hidden) ctx.suspend();
    else ctx.resume();
  });

  // Ses seviyeleri (0..1): data.vol = { all, music, sfx, voice }
  const vol = () => Object.assign({ all: 1, music: 1, sfx: 1, voice: 1 }, CZ.state.data.vol || {});
  function applyVolume() {
    if (!ctx) return;
    const v = vol(), now = ctx.currentTime;
    outGain.gain.setTargetAtTime(v.all, now, 0.02);
    musicVol.gain.setTargetAtTime(v.music, now, 0.02);
    sfxBus.gain.setTargetAtTime(v.sfx, now, 0.02);
    voiceBus.gain.setTargetAtTime(v.voice, now, 0.02);
  }
  function setVolume(k, x) {
    const D = CZ.state.data;
    D.vol = Object.assign(vol(), { [k]: Math.max(0, Math.min(1, x)) });
    CZ.state.save();
    applyVolume();
  }

  // Test için: o anki ses seviyesi.
  function level() {
    if (!analyser) return null;
    const buf = new Float32Array(analyser.fftSize);
    analyser.getFloatTimeDomainData(buf);
    let peak = 0;
    let sum = 0;
    buf.forEach(v => { peak = Math.max(peak, Math.abs(v)); sum += v * v; });
    return { peak, rms: Math.sqrt(sum / buf.length), state: ctx.state };
  }

  return { synth: f => { if (enabled() && noiseBuffer) try { f(ctx, sfxBus, noiseBuffer); } catch (e) {} }, unlock, speak, sfx, charge, music, duck, vibrate, level, vol, setVolume, applyVolume, setTempo: m => { tempo = m; if (trackSrc) trackSrc.playbackRate.setTargetAtTime(Math.min(1.1, Math.max(0.9, m)), ctx.currentTime, 0.5); }, get song() { return songName; } };
})();

// Duraklatma menüsündeki ses ayarları: genel ses, müzik, efektler, karakter sesleri ve titreşim.
CZ.audioPanel = function () {
  const { h } = CZ.ui;
  const t = CZ.t;
  const D = CZ.state.data;
  const v = CZ.audio.vol();
  const row = (k, label) => {
    const val = h('b', { class: 'vol-val', text: Math.round(v[k] * 100) + '%' });
    const inp = h('input', { type: 'range', min: '0', max: '100', step: '5', value: String(Math.round(v[k] * 100)), class: 'vol-range', 'aria-label': label });
    inp.addEventListener('input', () => {
      const x = +inp.value / 100;
      val.textContent = inp.value + '%';
      if (k === 'all') D.sound = x > 0;
      if (k === 'music') D.music = x > 0;
      CZ.audio.unlock();
      CZ.audio.setVolume(k, x);
    });
    inp.addEventListener('change', () => { if (k !== 'music') CZ.audio.sfx(k === 'voice' ? 'star' : 'coin'); });
    return h('label', { class: 'vol-row' }, h('span', { text: label }), inp, val);
  };
  const vib = h('button', { type: 'button', class: 'vol-toggle' + (D.vibration ? ' on' : ''), onClick: () => {
    D.vibration = !D.vibration; CZ.state.save(); vib.classList.toggle('on', D.vibration); vib.lastChild.textContent = D.vibration ? t('settings.on') : t('settings.off');
    CZ.audio.vibrate(40);
  } }, h('span', { text: t('vol.vibration') }), h('b', { text: D.vibration ? t('settings.on') : t('settings.off') }));
  return h('div', { class: 'vol-panel' },
    row('all', t('vol.all')), row('music', t('vol.music')), row('sfx', t('vol.sfx')), row('voice', t('vol.voice')), vib);
};
