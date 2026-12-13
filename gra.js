// Bułki w markecie („Pieczywo Souls”) — Arcadowy Souls-like 2.5D / 3D
// Malarskie baby 2D za szybą + PEŁNA RZEŹBIONA ŁAPA 3D w gablocie, rozwój postaci za Okruchy Zakwasu,
// pułapki areny (Klapki-Gilotyny, Szczypce na żyłce), fale uderzeniowe, fizyka bułek i Zombie-Bułki.
'use strict';

(() => {
  /* ==================== KONFIGURACJA PRZESTRZENI I KLAS ==================== */
  const BEST_KEY = 'szlam-gry:bulki-w-markecie:najdluzsza-zmiana';   // sekundy zmiany przetrwane w najlepszym biegu
  const MODE_KEY = 'szlam-gry:bulki-w-markecie:tryb';

  let MOBILE = (() => {
    if (/[?&]telefon\b/.test(location.search)) return true;
    if (/[?&]komputer\b/.test(location.search)) return false;
    try { const v = localStorage.getItem(MODE_KEY); if (v) return v === 'telefon'; } catch (e) {}
    return matchMedia('(pointer:coarse)').matches;
  })();

  const STAGE_MIN_X = -7.3;
  const STAGE_MAX_X = 4.1;
  const TRAY_HALF_D = 2.35;

  const DIV_X = [-3.4, 0.45];
  const DIV_H = 0.44;
  const COMP_CX = [-5.35, -1.48, 2.38];
  const COMP_W = 3.72;

  const TRAY_MAX_X = 4.35;   // prawa ścianka gabloty (koniec lady)

  /* ==================== GAŁKI TRUDNOŚCI (STROIĆ TUTAJ) ==================== */
  const TUNING = {
    // Gracz
    steamBase: 3,            // ładunki Gorącej Pary na start
    steamHeal: 44,           // ile Chrupkości leczy jedna Para
    staminaRegen: 32,        // Zakwas na sekundę
    hurtIframes: 0.75,       // nietykalność po oberwaniu
    rollDur: 0.26,           // czas przewrotu
    parryBonus: 0.05,        // dodatek do okna parowania każdej klasy
    coyoteTime: 0.12,        // skok jeszcze chwilę po zejściu z krawędzi
    jumpBuffer: 0.15,        // skok wciśnięty tuż przed lądowaniem i tak wyjdzie
    gravity: 19.5,
    // Starobab
    rotDecay: 4.5,           // zanik paska na sekundę
    rotActiveDur: 7.0,       // ile trwa zakażenie
    rotActiveDps: 6.5,       // obrażenia na sekundę w czasie zakażenia
    // Boss: postawa i wspinaczka
    postureMult: 1.6,        // mnożnik obrażeń w postawę
    ringPostureMult: 1.8,    // trafienie w pierścionek
    parryPosture: 45,
    postureDecay: 1.2,       // na sekundę…
    postureGrace: 2.5,       // …ale dopiero po tylu sekundach bez trafienia
    guillotineRampPct: 0.22, // gilotyna po wbiegnięciu z rampy (pięść na deskach)
    guillotineBreakPct: 0.30,// gilotyna po przełamaniu postawy
    furyMult: 1.12,          // przyspieszenie poniżej 50% HP
    // Przyciśnięcie dłonią (bez obrażeń): łapa trzyma Kajzerkę i palcami zaraża sąsiednie bułki
    grabStart: 0.25, grabDecay: 0.14, grabTap: 0.2, pinDur: 3.0, pinInfectEvery: 0.85, pinReach: 2.0,
    // Flegma baby: przykleja Kajzerkę do desek (bez obrażeń), kałuża zaraża bułki i spowalnia
    glueDur: 2.6, glueTap: 0.3, puddleLife: 9, puddleR: 0.95,
    // Obrona na czas: zmiana od 07:00 do 21:00
    shiftSeconds: 300,       // ile sekund gry trwa cała zmiana
    babaGapStart: 6, babaGapEnd: 2.5,   // przerwa między klientkami na początku / pod koniec
    deliveryBuns: 5,         // ile świeżych bułek przywozi dostawa po odpędzeniu klientki
    // Zombie-Bułki
    zombieIncubate: 1.8,     // ile sekund dotknięta bułka „dojrzewa”, zanim wstanie
    zombieAtkCd: 1.15, zombieWindup: 0.3,   // przerwa między ugryzieniami / przysiad-zapowiedź
    zombieBite: 14, bloaterBite: 18,        // obrażenia ugryzienia
    zombieRot: 18, bloaterRot: 26,          // Starobab za ugryzienie
    zombieMaxAggro: 3,       // ile zombie gryzie naraz (reszta krąży)
    spreadCd: 3.0,           // co ile sekund jedno zombie może zarazić czystą bułkę, o którą się otrze
    maxBuns: 46,             // limit bułek na półkach (z dosypywaniem)
    // Nieśmiałe macanie na początku godziny: walka rusza, gdy tyle bułek wstanie jako zombie (albo po ciosie w łapę)
    shyVictims: 3
  };

  // Krzywa trudności w ciągu zmiany: klatki kluczowe o 07:00, ok. 11:40, 16:20 i 21:00, pomiędzy płynnie
  const HOUR_TUNING = [
    { dmg: 0.85, tele: 1.30, pace: 0.95, ramp: 2.2, shockSpeed: 5.8, shockR: 4.0, zSpeed: 2.2, zHp: 44, jabs: 3, zCap: 6, spit: 0.25 },
    { dmg: 1.00, tele: 1.18, pace: 1.00, ramp: 1.9, shockSpeed: 6.5, shockR: 4.3, zSpeed: 2.5, zHp: 50, jabs: 3, zCap: 8, spit: 0.35 },
    { dmg: 1.15, tele: 1.08, pace: 1.08, ramp: 1.6, shockSpeed: 7.2, shockR: 4.6, zSpeed: 2.8, zHp: 56, jabs: 4, zCap: 10, spit: 0.45 },
    { dmg: 1.30, tele: 1.00, pace: 1.15, ramp: 1.4, shockSpeed: 7.8, shockR: 4.8, zSpeed: 3.1, zHp: 62, jabs: 4, zCap: 12, spit: 0.55 }
  ];
  let shiftT = 0;   // czas zmiany w sekundach gry
  const shiftHeat = () => clamp(shiftT / TUNING.shiftSeconds, 0, 1);
  const _ht = {};
  function HT() {
    const f = shiftHeat() * (HOUR_TUNING.length - 1);
    const i = Math.min(HOUR_TUNING.length - 2, Math.floor(f)), k = f - i;
    const A = HOUR_TUNING[i], B = HOUR_TUNING[i + 1];
    for (const key in A) _ht[key] = A[key] + (B[key] - A[key]) * k;
    _ht.jabs = Math.round(_ht.jabs); _ht.zCap = Math.round(_ht.zCap);
    _ht.grab = true;
    return _ht;
  }
  function shiftClock() {
    const mins = Math.floor(7 * 60 + shiftHeat() * 14 * 60);
    return String(Math.floor(mins / 60)).padStart(2, '0') + ':' + String(mins % 60).padStart(2, '0');
  }

  const QUOTES = [
    '„Starsza pani w berecie maca bułki w markecie…”',
    '„Brudne, chciwe paluchy niszczą piękno bez skruchy.”',
    '„Boję się zarazić bakterią starobabu…”',
    '„To jest jak graffiti na blokach, wymieszane z gównem babie DNA.”',
    'Nad gablotą wisiała kartka: PIECZYWO WYBIERAMY SZCZYPCAMI.'
  ];

  // Bohaterka: Kajzerka (jedyna grywalna bułka)
  const HERO = {
    id: 'kajzerka', name: 'Kajzerka',
    hp: 95, stamina: 100, speed: 5.85,
    rollCost: 22, rollIframes: 0.40, rollSpd: 13.5,
    atkCost: 16, atkDmg: 16, postureDmg: 14, atkReach: 1.36, atkDur: 0.22,
    parryWin: 0.22, rotResist: 1.0,
    skillName: 'OBŁOK MĄKI', skillCost: 28, skillCd: 7.5
  };

  // 4 Pory Dnia w Markecie — sensowna progresja zagrożeń, mechanik i bossów
  const MARKET_HOURS = [
    {
      hour: '07:00 OTWARCIE KRAT',
      title: 'I. Halina, Ściskaczka Świtu',
      sub: '07:00 • PIERWSZY MOHER PRZY PIECZYWIE',
      hp: 300, posture: 90,
      rewardCrumbs: 160,
      zombieCap: 5,
      spawnsBloater: false,
      hands: [{ portrait: 'baba_halina.png', style: 'halina', comp: 1, sleeveCol: 0x3d2a1e, nailCol: 0x7a1626 }],
      introWhisper: '„Siódma zero dwie… wymacam najświeższe zanim inni przyjdą…”',
      defeatWhisper: '„Tfu! Połamałam paznokieć na tych kamieniach!”'
    },
    {
      hour: '09:30 DOSTAWA ŚWIEŻEGO PIECZYWA',
      title: 'II. Bożena, Ugniataczka z Kolejki',
      sub: '09:30 • FALE UDERZENIOWE I PRZEMIAŁ BUŁEK',
      hp: 460, posture: 120,
      rewardCrumbs: 230,
      zombieCap: 7,
      spawnsBloater: true,
      hands: [{ portrait: 'baba_bozena.png', style: 'bozena', comp: 0, sleeveCol: 0x263138, nailCol: 0x631929 }],
      introWhisper: '„Te ze spodu są świeższe… pomacam każdą po kolei!”',
      defeatWhisper: '„Kierowniku! Ta bułka mnie ugryzła!”'
    },
    {
      hour: '11:15 SZTURM PO MSZY',
      title: 'III. Jadwiga, Szpon z Przeceny',
      sub: '11:15 • FURIACKIE SERIE I PLUJĄCE GNIOTY',
      hp: 620, posture: 140,
      rewardCrumbs: 310,
      zombieCap: 9,
      spawnsBloater: true,
      hands: [{ portrait: 'baba_jadwiga.png', style: 'jadwiga', comp: 2, sleeveCol: 0x292b22, nailCol: 0x85742c }],
      introWhisper: '„Widzę cię, malutka… nie uciekniesz przede mną…”',
      defeatWhisper: '„Aaa! Klapka przytrzasnęła mi obrączkę!”'
    },
    {
      hour: '14:00 ŻÓŁTA NAKLEJKA -50%',
      title: 'IV. Siostry Moherowe: Halina i Jadwiga',
      sub: '14:00 • FINAŁOWA RZEŹNIA DWÓCH ŁAP 3D',
      hp: 820, posture: 165,
      rewardCrumbs: 500,
      zombieCap: 11,
      spawnsBloater: true,
      hands: [
        { portrait: 'baba_halina.png', style: 'halina', comp: 0, sleeveCol: 0x3d2a1e, nailCol: 0x7a1626 },
        { portrait: 'baba_jadwiga.png', style: 'jadwiga', comp: 2, sleeveCol: 0x292b22, nailCol: 0x85742c, armSide: -1 }
      ],
      introWhisper: '„Jadziu, nagarniaj z lewej, ja maczam z prawej!”',
      defeatWhisper: '„Uciekaj Jadziu, ten dział pieczywa jest przeklęty!”'
    }
  ];

  /* ==================== DOM I POMOCNIKI ==================== */
  const $ = id => document.getElementById(id);
  const gameEl = $('game'), canvas = $('stage'), vignette = $('vignette');
  const hpI = $('hpI'), stI = $('stI'), steamSlot = $('steamSlot'), steamCnt = $('steamCnt');
  const skillSlot = $('skillSlot'), skillNameEl = $('skillName');
  const crumbsTxt = $('crumbsTxt'), buildTag = $('buildTag'), zombTag = $('zombTag');
  const rotWrap = $('rotWrap'), rotLbl = $('rotLbl'), rotI = $('rotI');
  const bossHud = $('bossHud'), bossNameEl = $('bossName'), bossSubEl = $('bossSub');
  const bossHpI = $('bossHpI'), bossPostI = $('bossPostI');
  const climbBanner = $('climbBanner'), soulsBanner = $('soulsBanner');
  const sbTitle = $('sbTitle'), sbSub = $('sbSub');
  const struggleBox = $('struggleBox'), struggleI = $('struggleI'), whisperEl = $('whisper');
  const struggleTitle = $('struggleTitle'), struggleHint = $('struggleHint');

  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const rand = (a, b) => a + Math.random() * (b - a);
  const pick = arr => arr[(Math.random() * arr.length) | 0];
  const smoothstep = (e0, e1, x) => {
    const t = clamp((x - e0) / (e1 - e0), 0, 1);
    return t * t * (3 - 2 * t);
  };

  let bestShift = 0;
  try { bestShift = parseFloat(localStorage.getItem(BEST_KEY) || '0') || 0; } catch (e) {}
  function clockAt(sec) {
    const mins = Math.floor(7 * 60 + Math.min(1, sec / TUNING.shiftSeconds) * 14 * 60);
    return String(Math.floor(mins / 60)).padStart(2, '0') + ':' + String(mins % 60).padStart(2, '0');
  }

  function applyModeUI() {
    gameEl.classList.toggle('mobile', MOBILE);
    $('modeB').textContent = MOBILE ? 'TRYB: DOTYK' : 'TRYB: KOMPUTER';
  }
  function updateBestUI() {
    $('bestTxt').textContent = bestShift >= TUNING.shiftSeconds
      ? 'REKORD: PÓŁKA OBRONIONA DO ZAMKNIĘCIA (21:00)'
      : bestShift > 0 ? `REKORD: PÓŁKA PRZETRWAŁA DO ${clockAt(bestShift)}` : '';
  }

  applyModeUI();
  updateBestUI();

  function whisper(msg) {
    whisperEl.className = 'whisper';
    void whisperEl.offsetWidth;
    whisperEl.textContent = msg;
    whisperEl.className = 'whisper on';
  }

  let bannerTimeout = null;
  function showSoulsBanner(title, sub = '', isDead = false) {
    sbTitle.textContent = title;
    sbSub.textContent = sub;
    soulsBanner.className = 'souls-banner on' + (isDead ? ' dead' : '');
    clearTimeout(bannerTimeout);
    bannerTimeout = setTimeout(() => { soulsBanner.className = 'souls-banner'; }, 2800);
  }

  /* ==================== WEB AUDIO ==================== */
  let actx = null, muted = false, humGain = null, heartTimer = 0;

  function ensureAudio() {
    if (!actx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      actx = new AC();
      const o1 = actx.createOscillator(), o2 = actx.createOscillator();
      const flt = actx.createBiquadFilter();
      humGain = actx.createGain();
      o1.type = 'sawtooth'; o1.frequency.value = 50;
      o2.type = 'sine'; o2.frequency.value = 100;
      flt.type = 'lowpass'; flt.frequency.value = 180;
      humGain.gain.value = 0;
      o1.connect(flt); o2.connect(flt); flt.connect(humGain); humGain.connect(actx.destination);
      o1.start(); o2.start();
    }
    if (actx && actx.state === 'suspended') actx.resume();
    if (humGain) humGain.gain.setTargetAtTime(muted ? 0 : 0.016, actx.currentTime, 0.2);
  }

  function tone(freq, dur, type = 'sine', vol = 0.08, slideTo = null, delay = 0) {
    if (muted || !actx) return;
    const t0 = actx.currentTime + delay;
    const osc = actx.createOscillator(), g = actx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(18, slideTo), t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(vol, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g); g.connect(actx.destination);
    osc.start(t0); osc.stop(t0 + dur + 0.03);
  }

  function noise(dur, vol = 0.06, freq = 800, q = 1.5, delay = 0) {
    if (muted || !actx) return;
    const t0 = actx.currentTime + delay;
    const len = Math.max(1, (actx.sampleRate * dur) | 0);
    const buf = actx.createBuffer(1, len, actx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 1.3);
    const src = actx.createBufferSource(); src.buffer = buf;
    const flt = actx.createBiquadFilter(); flt.type = 'bandpass'; flt.frequency.value = freq; flt.Q.value = q;
    const g = actx.createGain(); g.gain.value = vol;
    src.connect(flt); flt.connect(g); g.connect(actx.destination);
    src.start(t0);
  }

  const sfx = {
    jump() { tone(205, 0.1, 'triangle', 0.06, 360); noise(0.04, 0.025, 1600); },
    roll() { noise(0.14, 0.075, 1100, 1.1); tone(210, 0.11, 'sine', 0.05, 340); },
    swing() { noise(0.09, 0.07, 1550, 1.2); tone(280, 0.09, 'triangle', 0.06, 170); },
    hitFlesh(crit = false) {
      noise(0.14, crit ? 0.15 : 0.1, crit ? 950 : 620, 1.1);
      tone(crit ? 220 : 155, 0.16, 'sawtooth', crit ? 0.11 : 0.08, 68);
      if (crit) tone(520, 0.14, 'triangle', 0.08, 780, 0.02);
    },
    tongsClang() {
      tone(940, 0.28, 'triangle', 0.11, 620);
      tone(1410, 0.22, 'sine', 0.08, 1120);
      noise(0.08, 0.09, 2800, 2.5);
    },
    parry() {
      tone(720, 0.18, 'triangle', 0.12, 1180);
      tone(1080, 0.25, 'sine', 0.09, 880, 0.02);
      noise(0.1, 0.12, 2600, 2.2);
    },
    stagger() {
      tone(130, 0.48, 'sawtooth', 0.13, 52);
      tone(260, 0.4, 'triangle', 0.09, 130, 0.04);
      noise(0.25, 0.13, 450, 1.0);
    },
    guillotine() {
      noise(0.34, 0.24, 820, 0.8);
      tone(190, 0.35, 'square', 0.15, 42);
      tone(620, 0.28, 'sawtooth', 0.09, 240, 0.07);
    },
    breadSliceDie() { noise(0.16, 0.09, 1350, 1.3); tone(310, 0.12, 'triangle', 0.05, 140); },
    palmSlam() { noise(0.24, 0.18, 320, 0.9); tone(95, 0.26, 'sine', 0.15, 36); },
    steam() { noise(0.45, 0.1, 2200, 0.9); tone(440, 0.3, 'sine', 0.05, 660); },
    crumbPick() { tone(660, 0.07, 'sine', 0.04, 920); },
    zombieRise() { tone(115, 0.32, 'sawtooth', 0.06, 168); noise(0.2, 0.06, 420, 2.0); },
    zombieDie() { noise(0.15, 0.1, 900, 1.2); tone(180, 0.14, 'sawtooth', 0.07, 75); },
    hurt() { noise(0.2, 0.14, 380, 1.2); tone(150, 0.24, 'sawtooth', 0.11, 54); },
    victory() {
      [146.8, 220.0, 293.7, 369.9].forEach((f, i) => tone(f, 1.6, 'sawtooth', 0.045, f * 0.99, i * 0.04));
      tone(587.3, 1.4, 'sine', 0.05, 584, 0.12);
    },
    heartbeat(v) {
      tone(60, 0.11, 'sine', 0.04 + v * 0.09, 38);
      tone(54, 0.13, 'sine', 0.03 + v * 0.07, 34, 0.15);
    },
    // skrzypienie stawów przy zamachu pięścią (telegraf dźwiękowy)
    creak(dur = 0.7) { tone(170, dur, 'sawtooth', 0.035, 430); noise(dur * 0.8, 0.03, 300, 3, 0.05); },
    whoosh() { noise(0.4, 0.09, 700, 0.6); tone(240, 0.35, 'sine', 0.04, 620); },
    land(impact = 0.3) { if (impact > 0.15) { noise(0.06, 0.03 + impact * 0.06, 380, 1.2); tone(130, 0.07, 'sine', 0.03 + impact * 0.05, 70); } },
    breadThud() { tone(95, 0.1, 'sine', 0.06, 60); noise(0.05, 0.04, 500, 1.4); }
  };

  /* ==================== MALARSKIE PORTRETY BAB 2D + MALARSKA TEKSTURA SKÓRY NA ŁAPĘ 3D ==================== */
  const texLoader = new THREE.TextureLoader();
  const loadedTextures = {};

  function loadPainterlyTex(filename) {
    if (loadedTextures[filename]) return loadedTextures[filename];
    const isFileProto = location.protocol === 'file:';
    const packed = window.SZLAM_IMG && window.SZLAM_IMG[filename];
    const url = (isFileProto && packed) ? packed : ('img/' + filename);
    const tex = texLoader.load(url, undefined, undefined, () => {
      if (packed && url !== packed) {
        const img = new Image();
        img.onload = () => { tex.image = img; tex.needsUpdate = true; };
        img.src = packed;
      }
    });
    tex.colorSpace = THREE.SRGBColorSpace;
    loadedTextures[filename] = tex;
    return tex;
  }
  ['baba_halina.png', 'baba_bozena.png', 'baba_jadwiga.png'].forEach(loadPainterlyTex);

  /* ==================== SCENA THREE.JS ==================== */
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.03;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x070b0c);
  scene.fog = new THREE.FogExp2(0x080e0f, 0.038);

  const camera = new THREE.PerspectiveCamera(36, 16 / 9, 0.1, 60);
  camera.position.set(0.4, 3.55, 9.1);

  function onResize() {
    const rect = gameEl.getBoundingClientRect();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(Math.max(1, rect.width), Math.max(1, rect.height), false);
    camera.aspect = 16 / 9;
    camera.updateProjectionMatrix();
  }
  window.addEventListener('resize', onResize);
  onResize();

  scene.add(new THREE.HemisphereLight(0x557570, 0x21140b, 0.52));
  const aisleLight = new THREE.DirectionalLight(0x9fd1c4, 0.85);
  aisleLight.position.set(0, 7.5, -8.5);
  scene.add(aisleLight);

  const boxKeyLight = new THREE.DirectionalLight(0xf6ad52, 1.9);
  boxKeyLight.position.set(1.2, 7.8, -1.0);
  boxKeyLight.castShadow = true;
  boxKeyLight.shadow.mapSize.set(1024, 1024);
  boxKeyLight.shadow.camera.left = -9.5;
  boxKeyLight.shadow.camera.right = 10.5;
  boxKeyLight.shadow.camera.top = 6.5;
  boxKeyLight.shadow.camera.bottom = -5.5;
  boxKeyLight.shadow.camera.near = 1;
  boxKeyLight.shadow.camera.far = 19;
  boxKeyLight.shadow.bias = -0.0014;
  scene.add(boxKeyLight);

  COMP_CX.forEach(cx => {
    const pl = new THREE.PointLight(0xeb8f34, 0.95, 9.0, 0);
    pl.position.set(cx, 3.65, 0.25);
    scene.add(pl);
  });


  const frontFill = new THREE.PointLight(0xffe0b2, 0.6, 14, 0);
  frontFill.position.set(0.5, 2.9, 7.0);
  scene.add(frontFill);

  /* ==================== MAPA OTOCZENIA (POŁYSK STALI, PLEKSI I ZŁOTA) ==================== */
  // Bez envMap metal w Three.js wychodzi szary i martwy. Robimy małe „studio” z lamp i listew LED
  // i przypisujemy je tylko metalom i szkłu (scene.environment zostaje puste, żeby nie rozjaśnić klimatu).
  const ENV_MAP = (() => {
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envScene = new THREE.Scene();
    envScene.background = new THREE.Color(0x0a0d0e);
    const box = new THREE.BoxGeometry(1, 1, 1);
    const add = (sx, sy, sz, col, k, x, y, z) => {
      const m = new THREE.Mesh(box, new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(k) }));
      m.scale.set(sx, sy, sz); m.position.set(x, y, z); envScene.add(m);
    };
    add(7, 0.3, 4, 0xffb466, 2.6, 0, 6, 0);       // ciepła lampa piekarnicza nad gablotą
    add(14, 0.25, 0.25, 0xc6f1ff, 4.0, 0, 3.2, -7); // zimna listwa LED na regale z tyłu
    add(0.25, 0.25, 12, 0xe8fbff, 3.0, 6.5, 4.5, 0);
    add(0.25, 5, 10, 0x2d4a52, 1.0, -8, 1, 0);
    add(5, 3, 0.25, 0xfff0d8, 1.6, 0, 2.5, 8);    // jasne okno sklepu przed szybą
    add(30, 0.2, 30, 0x1c130c, 1.0, 0, -3, 0);
    add(2, 0.4, 0.4, 0xff7a2a, 3.0, 5, 0.5, 5);   // pomarańczowy refleks koguta
    const rt = pmrem.fromScene(envScene, 0.035);
    pmrem.dispose();
    box.dispose();
    return rt.texture;
  })();
  function shiny(mat, k = 1.0) { mat.envMap = ENV_MAP; mat.envMapIntensity = k; mat.needsUpdate = true; return mat; }

  /* ==================== MIĘKKIE TEKSTURY Z CANVASU (blask, kurz, gradienty) ==================== */
  function canvasTex(w, h, draw, srgb = true) {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    draw(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c);
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }
  const SOFT_DOT_TEX = canvasTex(64, 64, (g, w) => {
    const gr = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, w, w);
  });
  const STAR_TEX = canvasTex(64, 64, (g, w) => {
    const gr = g.createRadialGradient(32, 32, 0, 32, 32, 12);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, w, w);
    g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineCap = 'round';
    [[32, 2, 32, 62, 3], [2, 32, 62, 32, 3], [12, 12, 52, 52, 1.4], [52, 12, 12, 52, 1.4]].forEach(([a, b, c, d, lw]) => {
      g.lineWidth = lw; g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.stroke();
    });
  });
  // Pionowy gradient: jasny u góry, znika ku dołowi (smugi światła) / odwrotnie (ściana fali)
  const SHAFT_TEX = canvasTex(4, 128, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, 'rgba(255,255,255,.95)'); gr.addColorStop(0.55, 'rgba(255,255,255,.35)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
  });
  const WALL_TEX = canvasTex(4, 64, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.7, 'rgba(255,255,255,.5)'); gr.addColorStop(1, 'rgba(255,255,255,1)');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
  });
  // „Babie DNA”: tagi jak graffiti na blokach, wymieszane z brązową mazią (z wiersza).
  // Wersja nieprzezroczysta (białe tło) idzie w mapę materiału zombie, przezroczysta na plamy i żonę.
  function paintDnaTex(opaque) {
    return canvasTex(512, 256, (g, w, h) => {
      const R = (a, b) => a + Math.random() * (b - a);
      if (opaque) { g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); }
      // brązowe mazy z zaciekami
      for (let i = 0; i < 9; i++) {
        const x = R(0, w), y = R(40, h - 40);
        g.fillStyle = `rgba(${(60 + R(0, 30)) | 0},${(38 + R(0, 20)) | 0},${(14 + R(0, 10)) | 0},${R(0.55, 0.85)})`;
        for (let k = 0; k < 6; k++) { g.beginPath(); g.ellipse(x + R(-22, 22), y + R(-12, 12), R(8, 26), R(5, 14), R(0, 3), 0, 6.28); g.fill(); }
        for (let k = 0; k < 3; k++) { const dx = x + R(-18, 18), len = R(15, 50); g.fillRect(dx, y, R(2, 5), len); g.beginPath(); g.arc(dx + 2, y + len, 3.5, 0, 6.28); g.fill(); }
      }
      // sprejowe tagi (zgniła zieleń, brudny róż, brąz) z oprószeniem
      const cols = ['rgba(122,154,40,.9)', 'rgba(184,90,122,.85)', 'rgba(70,44,18,.9)', 'rgba(150,170,60,.85)'];
      for (let i = 0; i < 7; i++) {
        const c = cols[i % cols.length];
        g.strokeStyle = c; g.lineWidth = R(4, 9); g.lineCap = 'round'; g.lineJoin = 'round';
        let x = R(0, w), y = R(30, h - 30);
        g.beginPath(); g.moveTo(x, y);
        for (let k = 0; k < 5; k++) {
          const nx = x + R(20, 55), ny = y + R(-30, 30);
          g.bezierCurveTo(x + R(-30, 40), y + R(-50, 50), nx + R(-40, 30), ny + R(-50, 50), nx, ny);
          x = nx; y = ny;
        }
        g.stroke();
        g.fillStyle = c;
        for (let k = 0; k < 60; k++) { g.beginPath(); g.arc(x + R(-120, 10), y + R(-35, 35), R(0.6, 2), 0, 6.28); g.fill(); }
      }
      // podwójna helisa DNA nabazgrana sprejem
      for (let n = 0; n < 2; n++) {
        const x0 = R(20, w - 170), y0 = R(70, h - 70);
        g.lineWidth = 4;
        [0, Math.PI].forEach(ph => {
          g.strokeStyle = 'rgba(110,140,30,.9)';
          g.beginPath();
          for (let t = 0; t <= 150; t += 4) { const yy = y0 + Math.sin(t * 0.07 + ph) * 22; t ? g.lineTo(x0 + t, yy) : g.moveTo(x0 + t, yy); }
          g.stroke();
        });
        g.strokeStyle = 'rgba(70,44,18,.85)'; g.lineWidth = 2.5;
        for (let t = 6; t < 150; t += 12) { g.beginPath(); g.moveTo(x0 + t, y0 + Math.sin(t * 0.07) * 22); g.lineTo(x0 + t, y0 + Math.sin(t * 0.07 + Math.PI) * 22); g.stroke(); }
      }
    });
  }
  const DNA_TEX = paintDnaTex(true);
  const DNA_TEX_ALPHA = paintDnaTex(false);

  /* ==================== PULE EFEKTÓW (ZERO new W TRAKCIE GRY) ==================== */
  const FX = (() => {
    const dummy = new THREE.Object3D();
    const tmpCol = new THREE.Color();
    const pools = [];

    function makePool(geo, mat, count, opts = {}) {
      const mesh = new THREE.InstancedMesh(geo, mat, count);
      mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(count * 3).fill(1), 3);
      mesh.instanceColor.setUsage(THREE.DynamicDrawUsage);
      mesh.frustumCulled = false;
      mesh.castShadow = !!opts.shadow;
      mesh.renderOrder = opts.renderOrder || 0;
      dummy.position.set(0, -50, 0); dummy.scale.setScalar(0); dummy.updateMatrix();
      for (let i = 0; i < count; i++) mesh.setMatrixAt(i, dummy.matrix);
      scene.add(mesh);
      const pool = { mesh, count, cursor: 0, items: [], opts, live: 0 };
      for (let i = 0; i < count; i++) pool.items.push({ alive: false });
      pools.push(pool);
      return pool;
    }

    function emit(pool, p) {
      let it = null;
      for (let n = 0; n < pool.count; n++) {
        const k = (pool.cursor + n) % pool.count;
        if (!pool.items[k].alive) { it = pool.items[k]; pool.cursor = (k + 1) % pool.count; break; }
      }
      if (!it) { it = pool.items[pool.cursor]; pool.cursor = (pool.cursor + 1) % pool.count; }
      it.alive = true;
      it.x = p.x; it.y = p.y; it.z = p.z;
      it.vx = p.vx || 0; it.vy = p.vy || 0; it.vz = p.vz || 0;
      it.life = it.maxLife = p.life || 0.6;
      it.size = p.size || 1; it.grow = p.grow || 0;
      it.grav = p.grav === undefined ? 12 : p.grav;
      it.drag = p.drag || 0;
      it.rx = p.rx || 0; it.ry = p.ry || 0; it.rz = p.rz || 0;
      it.sx = p.sx || 0; it.sy = p.sy || 0; it.sz = p.sz || 0;
      it.floor = p.floor === undefined ? -9 : p.floor;
      it.bounce = p.bounce || 0;
      it.chute = !!p.chute;
      it.color = p.color === undefined ? 0xffffff : p.color;
      it.fade = p.fade || 'scale';
      tmpCol.setHex(it.color);
      it.cr = tmpCol.r; it.cg = tmpCol.g; it.cb = tmpCol.b;
      return it;
    }

    const camQ = new THREE.Quaternion();
    function update(dt) {
      camQ.copy(camera.quaternion);
      for (const pool of pools) {
        let any = false;
        const billboard = pool.opts.billboard, stretch = pool.opts.stretch;
        for (let i = 0; i < pool.count; i++) {
          const it = pool.items[i];
          if (!it.alive) continue;
          any = true;
          it.life -= dt;
          if (it.life <= 0) {
            it.alive = false;
            dummy.position.set(0, -50, 0); dummy.scale.setScalar(0); dummy.rotation.set(0, 0, 0); dummy.updateMatrix();
            pool.mesh.setMatrixAt(i, dummy.matrix);
            continue;
          }
          it.vy -= it.grav * dt;
          if (it.drag) { const d = Math.exp(-it.drag * dt); it.vx *= d; it.vy *= d; it.vz *= d; }
          it.x += it.vx * dt; it.y += it.vy * dt; it.z += it.vz * dt;
          if (it.y < it.floor) {
            it.y = it.floor;
            if (it.chute) { it.vx = Math.max(it.vx, 1.5); it.vz = 2.6; it.vy = 0; }
            else if (it.bounce) { it.vy = -it.vy * it.bounce; it.vx *= 0.6; it.vz *= 0.6; it.sx *= 0.5; it.sz *= 0.5; }
            else { it.vy = 0; it.vx *= 0.8; it.vz *= 0.8; }
          }
          it.rx += it.sx * dt; it.ry += it.sy * dt; it.rz += it.sz * dt;
          const k = it.life / it.maxLife;
          let s = it.size * (1 + it.grow * (1 - k));
          if (it.fade === 'scale') s *= Math.min(1, k * 2.2);
          dummy.position.set(it.x, it.y, it.z);
          if (billboard) { dummy.quaternion.copy(camQ); dummy.rotateZ(it.rz); }
          else if (stretch) {
            dummy.lookAt(it.x + it.vx, it.y + it.vy, it.z + it.vz);
            const sp = Math.min(3.5, 0.4 + Math.hypot(it.vx, it.vy, it.vz) * 0.12);
            dummy.scale.set(s, s, s * sp); dummy.updateMatrix(); pool.mesh.setMatrixAt(i, dummy.matrix);
            const f = it.fade === 'color' ? k : 1;
            pool.mesh.instanceColor.setXYZ(i, it.cr * f, it.cg * f, it.cb * f);
            continue;
          } else dummy.rotation.set(it.rx, it.ry, it.rz);
          dummy.scale.setScalar(s);
          dummy.updateMatrix();
          pool.mesh.setMatrixAt(i, dummy.matrix);
          const f = it.fade === 'color' ? Math.min(1, k * 1.6) : 1;
          pool.mesh.instanceColor.setXYZ(i, it.cr * f, it.cg * f, it.cb * f);
        }
        if (any || pool.live) {
          pool.mesh.instanceMatrix.needsUpdate = true;
          pool.mesh.instanceColor.needsUpdate = true;
        }
        pool.live = any ? 1 : 0;
      }
    }
    function clearAll() {
      for (const pool of pools) for (const it of pool.items) it.alive = false;
      update(0);
    }

    // Kromka chleba: walec z kolorami wierzchołków (miąższ jasny, brzeg skórki ciemny)
    const sliceGeo = (() => {
      const g = new THREE.CylinderGeometry(0.3, 0.3, 0.07, 18, 1);
      g.scale(1, 1, 0.78);
      const pos = g.attributes.position, nrm = g.attributes.normal;
      const cols = new Float32Array(pos.count * 3);
      const crumb = new THREE.Color(0xf0d7a0), crust = new THREE.Color(0x8a4a16);
      for (let i = 0; i < pos.count; i++) {
        const side = Math.abs(nrm.getY(i)) < 0.5;
        const c = side ? crust : crumb;
        cols[i * 3] = c.r; cols[i * 3 + 1] = c.g; cols[i * 3 + 2] = c.b;
      }
      g.setAttribute('color', new THREE.BufferAttribute(cols, 3));
      g.rotateX(Math.PI * 0.5);
      return g;
    })();

    const burst = makePool(new THREE.DodecahedronGeometry(0.075, 0), new THREE.MeshBasicMaterial({ color: 0xffffff }), 420);
    const sparks = makePool(new THREE.BoxGeometry(0.03, 0.03, 0.2),
      new THREE.MeshBasicMaterial({ color: 0xffffff, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false }),
      180, { stretch: true });
    const slices = makePool(sliceGeo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.78 }), 160, { shadow: true });
    const puffs = makePool(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({
      map: SOFT_DOT_TEX, color: 0xffffff, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false
    }), 220, { billboard: true, renderOrder: 3 });
    const seeds = makePool(new THREE.BoxGeometry(0.09, 0.035, 0.15), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.55 }), 120, { shadow: false });

    return { makePool, emit, update, clearAll, burst, sparks, slices, puffs, seeds, sliceGeo };
  })();

  // Krótkie pomocniki do emisji
  function spawnBurst(x, y, z, colorHex, count = 10, spd = 3.2) {
    for (let i = 0; i < count; i++) {
      FX.emit(FX.burst, {
        x, y, z, vx: rand(-spd, spd), vy: rand(1.4, 4.8), vz: rand(-spd, spd),
        life: rand(0.35, 0.78), size: rand(0.55, 1.5), color: colorHex, floor: 0.08, bounce: 0.3,
        sx: rand(-9, 9), sy: rand(-9, 9)
      });
    }
  }
  function spawnPuff(x, y, z, colorHex, count = 6, spread = 0.4, size = 0.6, life = 0.9, vy = 0.6) {
    for (let i = 0; i < count; i++) {
      FX.emit(FX.puffs, {
        x: x + rand(-spread, spread), y: y + rand(-spread * 0.4, spread * 0.6), z: z + rand(-spread, spread),
        vx: rand(-0.6, 0.6), vy: vy + rand(0, 0.5), vz: rand(-0.4, 0.4), grav: 0, drag: 1.6,
        life: rand(life * 0.7, life * 1.2), size: rand(size * 0.7, size * 1.2), grow: 1.3, color: colorHex,
        fade: 'color', rz: rand(0, 6.28)
      });
    }
  }
  function spawnSparks(x, y, z, count = 10, colorHex = 0xffc65a, spd = 5, up = 3) {
    for (let i = 0; i < count; i++) {
      FX.emit(FX.sparks, {
        x, y, z, vx: rand(-spd, spd), vy: rand(up * 0.4, up * 1.6), vz: rand(-spd * 0.4, spd),
        life: rand(0.18, 0.42), size: rand(0.6, 1.2), color: colorHex, fade: 'color', grav: 14, floor: 0.08, bounce: 0.35
      });
    }
  }
  function spawnFlyingBreadSlices(x, y, z, count = 5, bloody = false, chute = false) {
    for (let i = 0; i < count; i++) {
      FX.emit(FX.slices, {
        x: x + rand(-0.3, 0.3), y: y + 0.2, z: z + rand(-0.3, 0.3),
        vx: chute ? rand(-0.8, 1.2) : rand(-3.5, 3.5), vy: chute ? rand(2.0, 3.6) : rand(3.2, 6.4), vz: chute ? rand(1.6, 3.2) : rand(-2.8, 2.8),
        sx: rand(-9, 9), sz: rand(-9, 9), life: chute ? 1.6 : 1.1, size: rand(0.8, 1.15),
        color: bloody && i % 2 ? 0xb42020 : 0xffffff, floor: chute ? 0.0 : 0.1, bounce: chute ? 0 : 0.35, chute,
        fade: 'scale'
      });
    }
  }

  /* ==================== NAPISY W PRZESTRZENI EKRANU (KRYTYK!, PAROWANIE!, PRZEŁAMANIE!) ==================== */
  const fxLayer = document.getElementById('fxLayer');
  const popPool = [];
  for (let i = 0; i < 24; i++) {
    const el = document.createElement('span');
    el.className = 'pop';
    fxLayer.appendChild(el);
    popPool.push({ el, alive: false, x: 0, y: 0, z: 0, t: 0, dur: 1 });
  }
  let popCursor = 0;
  const popVec = new THREE.Vector3();
  function popText(x, y, z, text, kind = 'dmg') {
    const p = popPool[popCursor];
    popCursor = (popCursor + 1) % popPool.length;
    p.alive = true; p.x = x + rand(-0.15, 0.15); p.y = y; p.z = z; p.t = 0;
    p.dur = kind === 'big' || kind === 'break' || kind === 'exec' ? 1.5 : 0.95;
    p.el.textContent = text;
    p.el.className = 'pop';
    void p.el.offsetWidth;
    p.el.className = 'pop on ' + kind;
  }
  function updatePops(dt) {
    const w = fxLayer.clientWidth, h = fxLayer.clientHeight;
    for (const p of popPool) {
      if (!p.alive) continue;
      p.t += dt;
      if (p.t >= p.dur) { p.alive = false; p.el.className = 'pop'; continue; }
      popVec.set(p.x, p.y + p.t * 0.9, p.z).project(camera);
      p.el.style.left = ((popVec.x * 0.5 + 0.5) * w).toFixed(1) + 'px';
      p.el.style.top = ((-popVec.y * 0.5 + 0.5) * h).toFixed(1) + 'px';
    }
  }
  function clearPops() { popPool.forEach(p => { p.alive = false; p.el.className = 'pop'; }); }

  /* ==================== CZAS GRY: HIT-STOP I SLOW-MOTION ==================== */
  let timeScale = 1, slowMoTimer = 0, slowMoScale = 1;
  function slowMo(dur, scale) { slowMoTimer = Math.max(slowMoTimer, dur); slowMoScale = scale; }

  // Ogniskowanie kamery (najazdy, filmowy skok)
  const camFocus = { x: null, z: 9.05, lookX: null, lookY: 0.96, lookZ: -0.55, timer: 0 };
  function focusCamera(x, z, lookX, lookY, lookZ, dur) {
    camFocus.x = x; camFocus.z = z; camFocus.lookX = lookX; camFocus.lookY = lookY; camFocus.lookZ = lookZ; camFocus.timer = dur;
  }

  /* ==================== ARENA: GABLOTA + SZCZYPCE NA ŻYŁCE ==================== */
  const worldGroup = new THREE.Group();
  scene.add(worldGroup);

  const woodMat = new THREE.MeshStandardMaterial({ color: 0x734621, roughness: 0.82 });
  const woodAltMat = new THREE.MeshStandardMaterial({ color: 0x5e3718, roughness: 0.86 });
  const frameMat = new THREE.MeshStandardMaterial({ color: 0x26160c, roughness: 0.88 });
  const metalMat = shiny(new THREE.MeshStandardMaterial({ color: 0x8a9499, roughness: 0.32, metalness: 0.85 }), 1.0);

  const woodSpanW = TRAY_MAX_X - (-7.45);
  const woodCenterX = (-7.45 + TRAY_MAX_X) * 0.5;

  const crumbPan = new THREE.Mesh(
    new THREE.BoxGeometry(woodSpanW + 0.3, 0.25, 5.5),
    new THREE.MeshStandardMaterial({ color: 0x120b07, roughness: 0.96 })
  );
  crumbPan.position.set(woodCenterX, -0.32, 0);
  crumbPan.receiveShadow = true;
  worldGroup.add(crumbPan);

  const slatGeo = new THREE.BoxGeometry(woodSpanW - 0.1, 0.13, 0.33);
  for (let i = 0; i < 11; i++) {
    const s = new THREE.Mesh(slatGeo, i % 2 === 0 ? woodMat : woodAltMat);
    s.position.set(woodCenterX, -0.07, lerp(-2.15, 2.15, i / 10));
    s.receiveShadow = true;
    worldGroup.add(s);
  }

  const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.42, 4.8, 5.4), frameMat);
  leftWall.position.set(-7.5, 2.22, 0);
  leftWall.castShadow = true; leftWall.receiveShadow = true;
  worldGroup.add(leftWall);

  const frontLip = new THREE.Mesh(new THREE.BoxGeometry(woodSpanW + 0.2, 0.22, 0.24), frameMat);
  frontLip.position.set(woodCenterX, 0.04, 2.48);
  worldGroup.add(frontLip);

  const backSill = new THREE.Mesh(new THREE.BoxGeometry(woodSpanW + 0.2, 0.34, 0.3), metalMat);
  backSill.position.set(woodCenterX, 0.09, -2.48);
  worldGroup.add(backSill);

  // Ścianki między przegrodami + WISZĄCE METALOWE SZCZYPCE NA ŻYŁCE (Mechanika #3: wahadło w knykcie!)
  const hangingTongs = [];
  const TONG_STEEL = shiny(new THREE.MeshStandardMaterial({ color: 0xd6e2e6, metalness: 0.95, roughness: 0.18 }), 1.4);
  const TONG_GRIP_MAT = new THREE.MeshStandardMaterial({ color: 0x1d1d1d, roughness: 0.6 });
  const TONG_CORD_MAT = new THREE.MeshBasicMaterial({ color: 0xb8c6cb });
  const TONG_CORD_GEO = new THREE.CylinderGeometry(0.014, 0.014, 2.2, 6);
  const TONG_JAW_GEO = new THREE.BoxGeometry(0.09, 1.0, 0.22);
  const TONG_GRIP_GEO = new THREE.BoxGeometry(0.12, 0.2, 0.26);
  const TONG_SPRING_GEO = new THREE.TorusGeometry(0.16, 0.035, 8, 16, Math.PI);
  DIV_X.forEach(dx => {
    const div = new THREE.Mesh(new THREE.BoxGeometry(0.2, DIV_H, 4.76), frameMat);
    div.position.set(dx, DIV_H * 0.5, 0);
    div.castShadow = true; div.receiveShadow = true;
    worldGroup.add(div);

    const post = new THREE.Mesh(new THREE.BoxGeometry(0.22, 4.5, 0.28), metalMat);
    post.position.set(dx, 2.2, -2.46);
    worldGroup.add(post);

    // Szczypce piekarnicze zawieszone pod sufitem na żyłce w środku głębokości (Z = 0.2)
    const cordPivot = new THREE.Group();
    cordPivot.position.set(dx, 4.3, 0.2);
    worldGroup.add(cordPivot);

    const cord = new THREE.Mesh(TONG_CORD_GEO, TONG_CORD_MAT);
    cord.position.y = -1.1;
    cordPivot.add(cord);

    // Większe, błyszczące szczypce piekarnicze: sprężysty łuk na górze, dwie ząbkowane szczęki
    const tongHead = new THREE.Group();
    tongHead.position.y = -2.45; // końcówka na wysokości ~1.4: łatwo trafić z ziemi i ze skoku
    const spring = new THREE.Mesh(TONG_SPRING_GEO, TONG_STEEL);
    spring.position.y = 0.42;
    tongHead.add(spring);
    [-1, 1].forEach(s => {
      const jaw = new THREE.Mesh(TONG_JAW_GEO, TONG_STEEL);
      jaw.position.set(s * 0.15, -0.12, 0);
      jaw.rotation.z = -s * 0.16;
      jaw.castShadow = true;
      tongHead.add(jaw);
      const grip = new THREE.Mesh(TONG_GRIP_GEO, TONG_GRIP_MAT);
      grip.position.set(s * 0.24, -0.62, 0);
      grip.rotation.z = -s * 0.16;
      tongHead.add(grip);
    });
    const glint = new THREE.Sprite(new THREE.SpriteMaterial({ map: STAR_TEX, color: 0xfff2d0, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0 }));
    glint.position.set(0.12, 0.1, 0.12);
    glint.scale.setScalar(0.5);
    tongHead.add(glint);
    cordPivot.add(tongHead);

    hangingTongs.push({
      baseX: dx, baseZ: 0.2,
      pivot: cordPivot, glint,
      angleZ: 0, velZ: 0,
      hitCooldown: 0
    });
  });

  // Koniec lady po prawej: ścianka gabloty i ciemna szafka z kartką o szczypcach
  const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.42, 4.8, 5.4), frameMat);
  rightWall.position.set(TRAY_MAX_X + 0.21, 2.22, 0);
  rightWall.castShadow = true; rightWall.receiveShadow = true;
  worldGroup.add(rightWall);
  const endCabinet = new THREE.Mesh(new THREE.BoxGeometry(5.2, 5.6, 5.6), new THREE.MeshStandardMaterial({ color: 0x1a120b, roughness: 0.9 }));
  endCabinet.position.set(TRAY_MAX_X + 3.0, 1.9, -0.1);
  endCabinet.receiveShadow = true;
  worldGroup.add(endCabinet);
  const tongsNote = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.0), new THREE.MeshStandardMaterial({
    map: canvasTex(256, 170, (g, w, h) => {
      g.fillStyle = '#e9e1cf'; g.fillRect(0, 0, w, h);
      g.strokeStyle = 'rgba(80,60,40,.35)'; g.lineWidth = 1;
      for (let y = 30; y < h; y += 22) { g.beginPath(); g.moveTo(10, y); g.lineTo(w - 10, y); g.stroke(); }
      g.fillStyle = '#9b1b14'; g.font = 'bold 26px sans-serif'; g.textAlign = 'center';
      g.fillText('PIECZYWO', w / 2, 52); g.fillText('WYBIERAMY', w / 2, 88);
      g.fillStyle = '#1b140e'; g.font = 'bold 30px sans-serif'; g.fillText('SZCZYPCAMI!', w / 2, 128);
      g.font = 'italic 15px serif'; g.fillText('kierownictwo', w / 2, 156);
    }), roughness: 0.85
  }));
  tongsNote.position.set(TRAY_MAX_X + 0.75, 2.6, 2.72);
  tongsNote.rotation.z = -0.06;
  worldGroup.add(tongsNote);

  const woodHood = new THREE.Mesh(new THREE.BoxGeometry(woodSpanW + 0.3, 0.4, 5.45), frameMat);
  woodHood.position.set(woodCenterX, 4.52, 0);
  worldGroup.add(woodHood);

  function makeSignTex(bg, bar, topTxt, mainTxt, subTxt) {
    const c = document.createElement('canvas'); c.width = 256; c.height = 108;
    const g = c.getContext('2d');
    g.fillStyle = bg; g.fillRect(0, 0, 256, 108);
    g.fillStyle = bar; g.fillRect(0, 0, 256, 28);
    g.fillStyle = '#f2eadc'; g.font = 'bold 15px sans-serif'; g.textAlign = 'center';
    g.fillText(topTxt, 128, 19);
    g.fillStyle = '#1b140e'; g.font = 'bold 21px serif'; g.fillText(mainTxt, 128, 56);
    g.fillStyle = bar; g.font = '900 32px sans-serif'; g.fillText(subTxt, 128, 94);
    const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace;
    return tx;
  }
  [['KAJZERKA', '0,39 zł'], ['SZNYTKA / PALUCH', '0,69 zł'], ['BUŁKA RAZOWA', '1,49 zł']].forEach(([t, p], k) => {
    const tag = new THREE.Mesh(
      new THREE.PlaneGeometry(1.42, 0.64),
      new THREE.MeshStandardMaterial({ map: makeSignTex('#c8aa5a', '#5c1813', 'PIECZYWO LUZEM', t, p), roughness: 0.78 })
    );
    tag.position.set(COMP_CX[k], 4.08, -2.3);
    worldGroup.add(tag);
  });

  // Klapki-Gilotyny z pleksi
  const plexiMat = shiny(new THREE.MeshPhysicalMaterial({
    color: 0xc5dad4, transparent: true, opacity: 0.24, roughness: 0.12, reflectivity: 0.9, clearcoat: 1, depthWrite: false
  }), 1.2);
  const flaps = COMP_CX.map((cx, k) => {
    const pivot = new THREE.Group();
    pivot.position.set(cx, 3.58, -2.45);
    worldGroup.add(pivot);

    const glass = new THREE.Mesh(new THREE.BoxGeometry(COMP_W, 3.24, 0.06), plexiMat);
    glass.position.set(0, -1.62, 0);
    pivot.add(glass);

    const handle = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.14, 0.24), metalMat);
    handle.position.set(0, -3.08, -0.11);
    pivot.add(handle);

    const perchZone = new THREE.Mesh(
      new THREE.RingGeometry(0.3, 0.54, 24),
      new THREE.MeshBasicMaterial({ color: 0xffc857, transparent: true, opacity: 0.0, side: THREE.DoubleSide })
    );
    perchZone.rotation.x = -Math.PI * 0.5;
    perchZone.position.set(cx, 2.38, -1.35);
    worldGroup.add(perchZone);

    return { k, cx, pivot, angle: 0.05, targetAngle: 0.05, perchZone };
  });

  for (let sx = -13; sx <= 15; sx += 6.5) {
    const rack = new THREE.Mesh(new THREE.BoxGeometry(4.8, 8.4, 1.5), new THREE.MeshStandardMaterial({ color: 0x0e1516, roughness: 0.94 }));
    rack.position.set(sx, 1.8, -13.0);
    scene.add(rack);
  }

  const baguettes = [];
  function addBaguette(x, z, rotY) {
    const m = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.28, 1.55, 8, 14),
      new THREE.MeshStandardMaterial({ color: 0xa65f1d, roughness: 0.68 })
    );
    m.rotation.z = Math.PI * 0.5; m.rotation.y = rotY;
    m.scale.set(1, 1, 0.75);
    m.position.set(x, 0.22, z);
    m.castShadow = true; m.receiveShadow = true;
    worldGroup.add(m);
    baguettes.push({ x, z, rotY, halfLen: 1.0, radius: 0.4, topY: 0.46 });
  }
  addBaguette(-5.4, 1.2, 0.16);
  addBaguette(2.3, 1.25, -0.15);

  /* ==================== ŻYWA DIORAMA: SMUGI ŚWIATŁA, MĄKA W POWIETRZU, ZRYWKI, NAWIEW Z PIECA ==================== */
  // Lampy piekarnicze z ciepłymi smugami światła (addytywne stożki, bez dodatkowych świateł)
  const lampShafts = [];
  const shaftGeo = new THREE.CylinderGeometry(0.28, 1.55, 4.0, 28, 1, true);
  const lampShellGeo = new THREE.CylinderGeometry(0.22, 0.42, 0.3, 20, 1, true);
  const lampShellMat = shiny(new THREE.MeshStandardMaterial({ color: 0x2b2420, metalness: 0.7, roughness: 0.35, side: THREE.DoubleSide }), 0.8);
  const lampBulbMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffc274).multiplyScalar(1.6) });
  const lampBulbGeo = new THREE.CircleGeometry(0.2, 18);
  COMP_CX.map(cx => [cx, 0xffb15a, 0.11]).forEach(([cx, col, op], i) => {
    const shell = new THREE.Mesh(lampShellGeo, lampShellMat);
    shell.position.set(cx, 4.2, 0.2);
    worldGroup.add(shell);
    const bulb = new THREE.Mesh(lampBulbGeo, lampBulbMat);
    bulb.rotation.x = Math.PI * 0.5;
    bulb.position.set(cx, 4.08, 0.2);
    worldGroup.add(bulb);
    const mat = new THREE.MeshBasicMaterial({ map: SHAFT_TEX, color: col, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
    const shaft = new THREE.Mesh(shaftGeo, mat);
    shaft.position.set(cx, 2.05, 0.2);
    shaft.renderOrder = 2;
    worldGroup.add(shaft);
    lampShafts.push({ mat, base: op, phase: i * 1.7 });
  });

  // Drobiny mąki unoszące się w gablocie
  const DUST_N = MOBILE ? 240 : 520;
  const dustGeo = new THREE.BufferGeometry();
  const dustPos = new Float32Array(DUST_N * 3);
  const dustVel = new Float32Array(DUST_N * 3);
  for (let i = 0; i < DUST_N; i++) {
    dustPos[i * 3] = rand(STAGE_MIN_X, STAGE_MAX_X); dustPos[i * 3 + 1] = rand(0.1, 4.3); dustPos[i * 3 + 2] = rand(-2.3, 2.6);
    dustVel[i * 3] = rand(-0.05, 0.05); dustVel[i * 3 + 1] = rand(-0.03, 0.05); dustVel[i * 3 + 2] = rand(-0.04, 0.04);
  }
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
  const dust = new THREE.Points(dustGeo, new THREE.PointsMaterial({
    map: SOFT_DOT_TEX, color: 0xfff0d6, size: 0.055, sizeAttenuation: true, transparent: true, opacity: 0.6,
    blending: THREE.AdditiveBlending, depthWrite: false
  }));
  dust.frustumCulled = false;
  dust.renderOrder = 3;
  scene.add(dust);
  function updateDust(dt, t) {
    for (let i = 0; i < DUST_N; i++) {
      const k = i * 3;
      let x = dustPos[k], y = dustPos[k + 1], z = dustPos[k + 2];
      x += (dustVel[k] + Math.sin(t * 0.7 + i) * 0.03) * dt;
      y += (dustVel[k + 1] + Math.cos(t * 0.5 + i * 0.3) * 0.02) * dt;
      z += dustVel[k + 2] * dt;
      if (x > STAGE_MAX_X) x = STAGE_MIN_X; if (x < STAGE_MIN_X) x = STAGE_MAX_X;
      if (y > 4.35) y = 0.1; if (y < 0.05) y = 4.3;
      dustPos[k] = x; dustPos[k + 1] = y; dustPos[k + 2] = z;
    }
    dustGeo.attributes.position.needsUpdate = true;
  }

  // Rolka foliowych zrywek przy lewej ścianie (worki falują, gdy ktoś przechodzi)
  const foilRoll = new THREE.Group();
  foilRoll.position.set(-6.75, 3.75, 1.55);
  worldGroup.add(foilRoll);
  const rollCore = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.85, 20), shiny(new THREE.MeshStandardMaterial({ color: 0xe9eef0, roughness: 0.25, metalness: 0.1, transparent: true, opacity: 0.85 }), 1.2));
  rollCore.rotation.z = Math.PI * 0.5;
  foilRoll.add(rollCore);
  const rollBracket = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.06, 0.06), metalMat);
  rollBracket.position.set(-0.45, 0.1, 0);
  foilRoll.add(rollBracket);
  const foilMat = shiny(new THREE.MeshStandardMaterial({ color: 0xf2f6f7, roughness: 0.22, metalness: 0.05, transparent: true, opacity: 0.38, side: THREE.DoubleSide, depthWrite: false }), 1.5);
  const foilBags = [0, 1].map(k => {
    const geo = new THREE.PlaneGeometry(0.72, 1.7, 6, 14);
    geo.translate(0, -0.85, 0);
    const m = new THREE.Mesh(geo, foilMat);
    m.position.set(k * 0.05, -0.18, 0.2 + k * 0.05);
    m.renderOrder = 2;
    foilRoll.add(m);
    return { m, base: Float32Array.from(geo.attributes.position.array), k };
  });
  let foilRustleCd = 0;
  function updateFoil(dt, t) {
    const near = Math.hypot(player.x - foilRoll.position.x, player.z - foilRoll.position.z) < 1.4 ? 1 : 0;
    const wind = 0.05 + near * 0.12;
    foilBags.forEach(b => {
      const pos = b.m.geometry.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const bx = b.base[i * 3], by = b.base[i * 3 + 1];
        const hang = -by / 1.7;
        pos.setZ(i, Math.sin(t * 2.4 + by * 3.2 + bx * 2 + b.k) * wind * hang * 1.4);
        pos.setX(i, bx + Math.sin(t * 1.7 + by * 2) * wind * 0.4 * hang);
      }
      pos.needsUpdate = true;
      b.m.geometry.computeVertexNormals();
    });
    foilRustleCd -= dt;
    if (near && Math.hypot(player.vx, player.vz) > 2 && foilRustleCd <= 0) {
      foilRustleCd = rand(0.35, 0.7);
      noise(0.18, 0.025, 4200, 0.7);
    }
  }

  // Kratki nawiewu z pieca w tylnej ściance + para
  const vents = [[-6.55, 0.62], [3.65, 0.62]];
  const ventFrameMat = shiny(new THREE.MeshStandardMaterial({ color: 0x3b3430, metalness: 0.75, roughness: 0.4 }), 0.7);
  const ventGlowMat = new THREE.MeshBasicMaterial({ color: 0x4a1606 });
  vents.forEach(([vx, vy]) => {
    const back = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 0.5), ventGlowMat);
    back.position.set(vx, vy, -2.31);
    worldGroup.add(back);
    for (let k = 0; k < 5; k++) {
      const slat = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.04, 0.06), ventFrameMat);
      slat.position.set(vx, vy - 0.2 + k * 0.1, -2.27);
      slat.rotation.x = -0.4;
      worldGroup.add(slat);
    }
  });
  let ventTimer = 0;
  function updateVents(dt, t) {
    ventGlowMat.color.setRGB(0.3 + Math.sin(t * 1.3) * 0.06, 0.08, 0.02);
    ventTimer -= dt;
    if (ventTimer <= 0) {
      ventTimer = 0.16;
      const [vx, vy] = pick(vents);
      FX.emit(FX.puffs, {
        x: vx + rand(-0.35, 0.35), y: vy + 0.1, z: -2.15, vx: rand(-0.1, 0.1), vy: rand(0.35, 0.6), vz: rand(0.15, 0.35),
        grav: 0, drag: 0.4, life: rand(1.6, 2.4), size: rand(0.35, 0.55), grow: 2.2, color: 0x3a3632, fade: 'color', rz: rand(0, 6)
      });
    }
  }

  /* ==================== FALE UDERZENIOWE 3D + OKRUCHY ZAKWASU ==================== */
  const shockwaves = [];    // rozszerzające się pierścienie fali uderzeniowej po łupnięciu pięścią
  const soulOrbs = [];      // złote Okruchy Zakwasu wypadające z wrogów
  const BLOB_SHADOW_GEO = new THREE.CircleGeometry(0.55, 20);
  const BLOB_SHADOW_MAT = new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.55, depthWrite: false });

  // Pula fal: pionowa „ściana kurzu” (wysokość = ile trzeba przeskoczyć) + świecący pas na deskach.
  // Pas trafienia i pas narysowany mają tę samą szerokość (uczciwy hitbox).
  const SHOCK_BAND = 0.22;
  const shockWallGeo = new THREE.CylinderGeometry(1, 1, 0.3, 56, 1, true);
  shockWallGeo.translate(0, 0.15, 0);
  for (let i = 0; i < 6; i++) {
    const wallMat = new THREE.MeshBasicMaterial({ map: WALL_TEX, color: 0xffa04a, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
    const wall = new THREE.Mesh(shockWallGeo, wallMat);
    const bandGeo = new THREE.RingGeometry(1, 2, 64, 1);
    const bandMat = new THREE.MeshBasicMaterial({ color: 0xffb25a, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide });
    const band = new THREE.Mesh(bandGeo, bandMat);
    band.rotation.x = -Math.PI * 0.5;
    wall.visible = band.visible = false;
    wall.renderOrder = band.renderOrder = 2;
    scene.add(wall, band);
    shockwaves.push({ wall, wallMat, band, bandGeo, bandMat, alive: false, x: 0, z: 0, r: 0, maxR: 4, speed: 6, hitPlayer: false });
  }
  function setRingRadius(geo, r) {
    const pos = geo.attributes.position, seg = 64;
    const r0 = Math.max(0.01, r - SHOCK_BAND), r1 = r + SHOCK_BAND;
    for (let j = 0; j <= 1; j++) {
      const rr = j ? r1 : r0;
      for (let i = 0; i <= seg; i++) {
        const a = (i / seg) * Math.PI * 2;
        pos.setXYZ(j * (seg + 1) + i, Math.cos(a) * rr, Math.sin(a) * rr, 0);
      }
    }
    pos.needsUpdate = true;
  }
  function spawnShockwaveRing(x, z, maxR = 4.0, speed = 6.0) {
    const sw = shockwaves.find(s => !s.alive) || shockwaves[0];
    sw.alive = true; sw.x = x; sw.z = z; sw.r = 0.45; sw.maxR = maxR; sw.speed = speed; sw.hitPlayer = false; sw.hitBuns = new Set();
    sw.wall.visible = sw.band.visible = true;
    sw.wall.position.set(x, 0.02, z);
    sw.band.position.set(x, 0.035, z);
  }
  function killShockwave(sw) { sw.alive = false; sw.wall.visible = sw.band.visible = false; }

  const soulOrbGeo = new THREE.OctahedronGeometry(0.12, 0);
  const soulOrbMat = new THREE.MeshBasicMaterial({ color: 0xffd86b });
  const soulOrbPool = [];
  for (let i = 0; i < 90; i++) {
    const m = new THREE.Mesh(soulOrbGeo, soulOrbMat);
    m.visible = false;
    scene.add(m);
    soulOrbPool.push(m);
  }
  function dropSoulCrumbs(x, y, z, totalAmount, count = 4) {
    const each = Math.max(1, Math.round(totalAmount / count));
    for (let i = 0; i < count; i++) {
      const m = soulOrbPool.find(o => !o.visible);
      if (!m) { player.crumbs += each; continue; }   // pula pełna: okruch od razu do kieszeni
      m.visible = true;
      m.position.set(x, y, z);
      soulOrbs.push({
        mesh: m, x, y, z,
        vx: rand(-2.8, 2.8), vy: rand(2.2, 4.5), vz: rand(-2.8, 2.8),
        val: each, age: 0
      });
    }
  }
  function releaseSoulOrb(o) { o.mesh.visible = false; }

  /* ==================== FLEGMA BABY: POCISK, KAŁUŻE, PRZYKLEJENIE ==================== */
  const PHLEGM_MAT = new THREE.MeshStandardMaterial({ color: 0xb6c64a, emissive: 0x233205, roughness: 0.12, metalness: 0.0, transparent: true, opacity: 0.93 });
  const phlegm = (() => {
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(0.2, 16, 12), PHLEGM_MAT);
    mesh.visible = false; mesh.castShadow = true;
    scene.add(mesh);
    return { mesh, alive: false, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, t: 0, T: 0.75, owner: null };
  })();
  const PUDDLE_TEX = canvasTex(256, 256, (g, w) => {
    const R = (a, b) => a + Math.random() * (b - a);
    g.translate(w / 2, w / 2);
    for (let i = 0; i < 14; i++) {
      const a = R(0, 6.28), d = R(0, 60), r = R(30, 70);
      g.fillStyle = `rgba(${(150 + R(0, 40)) | 0},${(170 + R(0, 30)) | 0},${(50 + R(0, 30)) | 0},${R(0.55, 0.85)})`;
      g.beginPath(); g.ellipse(Math.cos(a) * d, Math.sin(a) * d, r, r * R(0.6, 1), a, 0, 6.28); g.fill();
    }
    for (let i = 0; i < 40; i++) { const a = R(0, 6.28), d = R(80, 120); g.fillStyle = 'rgba(150,170,60,.7)'; g.beginPath(); g.arc(Math.cos(a) * d, Math.sin(a) * d, R(2, 7), 0, 6.28); g.fill(); }
    for (let i = 0; i < 9; i++) { g.strokeStyle = 'rgba(255,255,220,.35)'; g.lineWidth = R(3, 7); g.beginPath(); const a = R(0, 6.28), d = R(10, 60); g.arc(Math.cos(a) * d, Math.sin(a) * d, R(8, 22), R(3.6, 4.2), R(4.6, 5.4)); g.stroke(); }
    g.strokeStyle = 'rgba(70,90,20,.6)'; g.lineWidth = 3;
    for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(R(-60, 60), R(-60, 60)); g.bezierCurveTo(R(-80, 80), R(-80, 80), R(-80, 80), R(-80, 80), R(-60, 60), R(-60, 60)); g.stroke(); }
  });
  const PUDDLE_GEO = new THREE.CircleGeometry(1, 28);
  const puddles = [];
  for (let i = 0; i < 6; i++) {
    const mat = new THREE.MeshStandardMaterial({ map: PUDDLE_TEX, transparent: true, opacity: 0, depthWrite: false, roughness: 0.15 });
    const mesh = new THREE.Mesh(PUDDLE_GEO, mat);
    mesh.rotation.x = -Math.PI * 0.5; mesh.visible = false; mesh.renderOrder = 1;
    scene.add(mesh);
    puddles.push({ mesh, mat, alive: false, x: 0, z: 0, age: 0 });
  }
  const gooMesh = new THREE.Mesh(new THREE.SphereGeometry(0.62, 18, 12), new THREE.MeshStandardMaterial({
    color: 0xb6c64a, emissive: 0x1a2604, roughness: 0.1, transparent: true, opacity: 0.55, depthWrite: false
  }));
  gooMesh.visible = false;
  scene.add(gooMesh);

  function launchPhlegm(owner, x0, y0, z0, tx, tz) {
    const T = 0.8, g = 12, ty = 0.12;
    Object.assign(phlegm, { alive: true, owner, x: x0, y: y0, z: z0, t: 0, T,
      vx: (tx - x0) / T, vz: (tz - z0) / T, vy: (ty - y0 + 0.5 * g * T * T) / T });
    phlegm.mesh.visible = true;
    noise(0.25, 0.08, 900, 0.8); tone(240, 0.2, 'sawtooth', 0.04, 120);
  }
  function splatPuddle(x, z) {
    const pd = puddles.find(p => !p.alive) || puddles.reduce((a, b) => (a.age > b.age ? a : b));
    Object.assign(pd, { alive: true, x, z, age: 0 });
    pd.mesh.visible = true;
    pd.mesh.position.set(x, 0.035, z);
    pd.mesh.rotation.z = rand(0, 6.28);
    pd.mesh.scale.setScalar(0.01);
    noise(0.22, 0.12, 380, 1.4); tone(130, 0.15, 'sine', 0.05, 70);
    spawnBurst(x, 0.2, z, 0xb6c64a, 18, 3);
    // trafiona Kajzerka przykleja się do desek (bez obrażeń)
    if (state === 'play' && Math.hypot(player.x - x, player.z - z) < TUNING.puddleR * 0.9 && player.y < 1.0 && player.iframes <= 0 && !player.leap && !player.grabbedBy && player.onFlap < 0) {
      player.glued = TUNING.glueDur;
      player.vx = player.vz = 0;
      sfx.hurt();
      popText(player.x, player.y + 1.0, player.z, 'OPLUTA!', 'hurt');
      camShake = Math.max(camShake, 0.25);
    }
    // flegma zaraża bułki, na które spadła
    for (const b of bunsAndZombies) if (b.state === 'clean' && Math.hypot(b.x - x, b.z - z) < TUNING.puddleR) corruptBunToZombie(b);
  }
  function updatePhlegm(dt) {
    if (phlegm.alive) {
      phlegm.t += dt;
      phlegm.vy -= 12 * dt;
      phlegm.x += phlegm.vx * dt; phlegm.y += phlegm.vy * dt; phlegm.z += phlegm.vz * dt;
      const m = phlegm.mesh;
      m.position.set(phlegm.x, phlegm.y, phlegm.z);
      m.lookAt(phlegm.x + phlegm.vx, phlegm.y + phlegm.vy, phlegm.z + phlegm.vz);
      m.scale.set(0.85, 0.85, 1.6);
      if (Math.random() < dt * 30) FX.emit(FX.burst, { x: phlegm.x, y: phlegm.y, z: phlegm.z, vx: rand(-0.5, 0.5), vy: -1, vz: rand(-0.5, 0.5), life: 0.5, size: 0.7, color: 0xa6b640, floor: 0.06 });
      if (phlegm.y <= 0.12 || phlegm.t > phlegm.T + 0.3) {
        phlegm.alive = false; m.visible = false;
        splatPuddle(phlegm.x, phlegm.z);
      }
    }
    player.slow = 1;
    for (const pd of puddles) {
      if (!pd.alive) continue;
      pd.age += dt;
      const grow = Math.min(1, pd.age * 6);
      const fade = clamp((TUNING.puddleLife - pd.age) / 1.5, 0, 1);
      pd.mesh.scale.setScalar(TUNING.puddleR * (0.6 + 0.4 * grow) * (1 + Math.sin(pd.age * 3) * 0.02));
      pd.mat.opacity = 0.85 * grow * fade;
      if (pd.age >= TUNING.puddleLife) { pd.alive = false; pd.mesh.visible = false; continue; }
      const R = TUNING.puddleR * 0.85;
      if (Math.hypot(player.x - pd.x, player.z - pd.z) < R && player.y < 0.7) player.slow = 0.5;   // lepkie: spowalnia
      for (const b of bunsAndZombies) {
        if (b.state === 'clean' && !b.sleep && Math.hypot(b.x - pd.x, b.z - pd.z) < R) corruptBunToZombie(b);   // wtoczyła się w flegmę
      }
    }
  }



  /* ==================== PEŁNA RZEŹBIONA ŁAPA 3D + MALARSKI PORTRET BABY 2D ZA SZYBĄ ==================== */
  // Wspólne geometrie łapy (skalowane per palec) – tworzone raz, rig dostaje tylko własne materiały.
  // MALOWANA ŁAPA 3D: rysunki z img/ (śródręcze, palec ze szponem, kciuk, rękaw) „pompowane” w bryły.
  // Z kanału alfa liczymy odległość od krawędzi i na niej budujemy dwustronną poduszkę z grubością,
  // a malowana faktura zostaje na wierzchu. Rysunki idą z obrazy.js (data-URI), więc działa też z file://.
  function inflatePainted(img, o) {
    const W = img.naturalWidth || img.width, H = img.naturalHeight || img.height;
    const [u0, v0, u1, v1] = o.crop || [0, 0, 1, 1];
    const sw = (u1 - u0) * W, sh = (v1 - v0) * H;
    const res = o.res || 56;
    const nx = sw >= sh ? res : Math.max(10, Math.round(res * sw / sh));
    const ny = sw >= sh ? Math.max(10, Math.round(res * sh / sw)) : res;
    const c = document.createElement('canvas'); c.width = nx; c.height = ny;
    const g = c.getContext('2d');
    g.drawImage(img, u0 * W, v0 * H, sw, sh, 0, 0, nx, ny);
    const px = g.getImageData(0, 0, nx, ny).data;
    const N = nx * ny, inside = new Uint8Array(N), d = new Float32Array(N);
    for (let i = 0; i < N; i++) { inside[i] = px[i * 4 + 3] > 90 ? 1 : 0; d[i] = inside[i] ? 1e6 : 0; }
    const at = (x, y) => (x < 0 || y < 0 || x >= nx || y >= ny) ? 0 : d[y * nx + x];
    // dwuprzebiegowa transformata odległości (chamfer)
    for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) {
      const i = y * nx + x; if (!inside[i]) continue;
      d[i] = Math.min(d[i], at(x - 1, y) + 1, at(x, y - 1) + 1, at(x - 1, y - 1) + 1.414, at(x + 1, y - 1) + 1.414);
    }
    for (let y = ny - 1; y >= 0; y--) for (let x = nx - 1; x >= 0; x--) {
      const i = y * nx + x; if (!inside[i]) continue;
      d[i] = Math.min(d[i], at(x + 1, y) + 1, at(x, y + 1) + 1, at(x + 1, y + 1) + 1.414, at(x - 1, y + 1) + 1.414);
    }
    let dmax = 1; for (let i = 0; i < N; i++) dmax = Math.max(dmax, d[i]);
    const flat = o.flat || 0.55;   // od jakiej części odległości bryła jest już „pełna”
    const pos = [], uv = [], idx = [];
    const vid = new Int32Array(N * 2).fill(-1);
    const thick = o.thick, back = o.back === undefined ? 0.75 : o.back;
    function vert(x, y, side) {
      const k = (y * nx + x) * 2 + side;
      if (vid[k] >= 0) return vid[k];
      const u = u0 + (x / (nx - 1)) * (u1 - u0), v = v0 + (y / (ny - 1)) * (v1 - v0);
      const t = Math.min(1, d[y * nx + x] / (dmax * flat));
      const h = thick * Math.sqrt(1 - (1 - t) * (1 - t)) * (side ? -back : 1);
      const along = (u - (o.u0ref || 0)) * o.len;         // wzdłuż rysunku
      const lat = ((o.vc === undefined ? 0.5 : o.vc) - v) * o.wid; // w poprzek
      if (o.frame === 'arm') pos.push(lat, along, h); // wzdłuż osi Y (segment ramienia), malunek na +Z
      else pos.push(lat, h, along);                    // dłoń: malunek do góry (+Y), wzdłuż +Z
      uv.push(u, 1 - v);
      return (vid[k] = pos.length / 3 - 1);
    }
    for (let y = 0; y < ny - 1; y++) for (let x = 0; x < nx - 1; x++) {
      const a = y * nx + x, b = a + 1, cc = a + nx, dd = cc + 1;
      if (!(inside[a] || inside[b] || inside[cc] || inside[dd])) continue;
      for (let side = 0; side < 2; side++) {
        const A = vert(x, y, side), B = vert(x + 1, y, side), C = vert(x, y + 1, side), D = vert(x + 1, y + 1, side);
        if (side === 0) idx.push(A, C, B, B, C, D); else idx.push(A, B, C, B, D, C);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    // pilnujemy, żeby przednia ściana patrzyła na zewnątrz (+Y dla dłoni, +Z dla ramienia)
    const nrm = geo.attributes.normal, axis = o.frame === 'arm' ? 2 : 1;
    let sum = 0; for (let i = 0; i < nrm.count; i++) sum += pos[i * 3 + axis] > 0 ? nrm.array[i * 3 + axis] : 0;
    if (sum < 0) { for (let i = 0; i < idx.length; i += 3) { const t = idx[i + 1]; idx[i + 1] = idx[i + 2]; idx[i + 2] = t; } geo.setIndex(idx); geo.computeVertexNormals(); }
    return geo;
  }

  const PAINTED = (() => {
    const P = { ready: false, tex: {}, geo: {} };
    const names = ['srodrecze.png', 'palec_szpon.png', 'kciuk_szpon.png', 'przedramie.png'];
    P.promise = Promise.all(names.map(n => new Promise(res => {
      const img = new Image();
      img.onload = () => res([n, img]);
      img.onerror = () => res([n, null]);
      img.src = (window.SZLAM_IMG && window.SZLAM_IMG[n]) || ('img/' + n);
    }))).then(list => {
      const imgs = {};
      list.forEach(([n, img]) => {
        imgs[n] = img;
        const t = new THREE.Texture(img);
        t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.needsUpdate = true;
        P.tex[n] = t;
      });
      // śródręcze (grzbiet dłoni z knykciami po prawej stronie rysunku → do przodu, +Z)
      P.geo.palm = inflatePainted(imgs['srodrecze.png'], { len: 1.35, wid: 1.3, thick: 0.3, res: 64, flat: 0.5 });
      P.geo.palm.translate(0, 0, -0.675);
      // palec ze szponem w trzech członach; wersja z pierścionkiem (obrączka namalowana u nasady) i bez
      const fingerSegs = (s) => [[s, 0.43, s], [0.37, 0.73, 0.40], [0.67, 1.0, 0.70]].map(([a, b, j]) =>
        inflatePainted(imgs['palec_szpon.png'], { crop: [a, 0, b, 1], len: 1, wid: 0.35, thick: 0.13, res: 40, flat: 0.6, u0ref: j }));
      P.geo.fingerRing = fingerSegs(0.0);
      P.geo.finger = fingerSegs(0.13);
      P.geo.thumb = [[0, 0.42, 0], [0.36, 0.72, 0.39], [0.66, 1.0, 0.69]].map(([a, b, j]) =>
        inflatePainted(imgs['kciuk_szpon.png'], { crop: [a, 0, b, 1], len: 1, wid: 0.56, thick: 0.16, res: 40, flat: 0.6, u0ref: j }));
      // rękaw: przedramię z mankietem i kikutem nadgarstka (koniec y = 1), ramię z samego płaszcza
      P.geo.foreArm = inflatePainted(imgs['przedramie.png'], { frame: 'arm', len: 1, wid: 1.0, thick: 0.34, res: 56, flat: 0.55 });
      P.geo.upperArm = inflatePainted(imgs['przedramie.png'], { frame: 'arm', crop: [0, 0, 0.5, 1], len: 2, wid: 1.12, thick: 0.4, res: 48, flat: 0.55 });
      P.ready = true;
    });
    return P;
  })();
  function whenPaintedReady(fn) { if (PAINTED.ready) fn(); else PAINTED.promise.then(fn); }

  // Wspólne geometrie pomocnicze rigu
  const HAND_GEO = {
    joint: new THREE.SphereGeometry(1, 18, 12),
    gem: new THREE.OctahedronGeometry(0.1, 0),
    guide: new THREE.SphereGeometry(0.1, 8, 8),
    disc: new THREE.CircleGeometry(1, 40),
    ring: new THREE.RingGeometry(0.93, 1.0, 48),
    portrait: new THREE.PlaneGeometry(4.35, 5.15),
    arrow: new THREE.PlaneGeometry(4.2, 0.9)
  };
  const GEM_MAT = shiny(new THREE.MeshStandardMaterial({ color: 0xc41d1d, emissive: 0x500707, roughness: 0.06, metalness: 0.1 }), 1.6);
  const SWEEP_TEX = canvasTex(256, 64, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, w, 0);
    gr.addColorStop(0, 'rgba(255,120,60,0)'); gr.addColorStop(0.75, 'rgba(255,120,60,.65)'); gr.addColorStop(1, 'rgba(255,190,120,.9)');
    g.fillStyle = gr;
    g.beginPath(); g.moveTo(0, h * 0.38); g.lineTo(w * 0.78, h * 0.38); g.lineTo(w * 0.78, h * 0.12); g.lineTo(w, h * 0.5);
    g.lineTo(w * 0.78, h * 0.88); g.lineTo(w * 0.78, h * 0.62); g.lineTo(0, h * 0.62); g.closePath(); g.fill();
  });

  // Rim-light w shaderze: fresnel dodany do emisji, żeby dłoń odcinała się od ciemnego tła
  function addRimLight(mat, uniforms) {
    mat.onBeforeCompile = shader => {
      shader.uniforms.rimColor = uniforms.rimColor;
      shader.uniforms.rimStrength = uniforms.rimStrength;
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', '#include <common>\nuniform vec3 rimColor;\nuniform float rimStrength;')
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
          float rimF = 1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0);
          totalEmissiveRadiance += rimColor * pow(rimF, 3.2) * rimStrength;`);
    };
    mat.customProgramCacheKey = () => 'rimlight';
    return mat;
  }

  function createBossRig3DHandAnd2DBaba(spec) {
    const root = new THREE.Group();
    const cx = COMP_CX[spec.comp];
    const ownMats = [];
    const own = m => { ownMats.push(m); return m; };

    // 1) MALARSKA NARYSOWANA BABA ZA PLEKSI (2D obrazek)
    const babaGroup = new THREE.Group();
    babaGroup.position.set(cx, 2.05, -3.55);
    root.add(babaGroup);

    const pTex = loadPainterlyTex(spec.portrait);
    const pMat = own(new THREE.MeshStandardMaterial({
      map: pTex, transparent: true, alphaTest: 0.36, roughness: 0.8, side: THREE.DoubleSide
    }));
    const pMesh = new THREE.Mesh(HAND_GEO.portrait, pMat);
    pMesh.position.y = 0.25;
    babaGroup.add(pMesh);

    // 2) TRÓJWYMIAROWA, KOŚCISTA ŁAPA Z MALARSKĄ TEKSTURĄ SKÓRY
    const handRoot = new THREE.Group();
    handRoot.visible = false;
    root.add(handRoot);
    const handBody = new THREE.Group(); // odrzut przy trafieniu przesuwa tylko ciało dłoni
    handRoot.add(handBody);

    const rimU = { rimColor: { value: new THREE.Color(0x6fa89a) }, rimStrength: { value: 0.32 } };
    const paintedMat = (texName, color = 0xffffff) => own(addRimLight(new THREE.MeshStandardMaterial({
      map: PAINTED.tex[texName], bumpMap: PAINTED.tex[texName], bumpScale: 0.018,
      color, roughness: 0.74, metalness: 0.0, alphaTest: 0.42, side: THREE.DoubleSide
    }), rimU));
    const skin3DMat = paintedMat('srodrecze.png');
    const fingerMat = paintedMat('palec_szpon.png');
    const thumbMat = paintedMat('kciuk_szpon.png');
    // płaszcz baby: malowany rękaw przyciemniony do koloru jej płaszcza
    const coatTint = new THREE.Color(spec.sleeveCol || 0x3d2a1e);
    coatTint.multiplyScalar(1 / Math.max(coatTint.r, coatTint.g, coatTint.b, 0.001)).lerp(new THREE.Color(1, 1, 1), 0.45);
    const armMat = paintedMat('przedramie.png', coatTint);
    const sleeve3DMat = own(addRimLight(new THREE.MeshStandardMaterial({
      color: spec.sleeveCol || 0x36261c, roughness: 0.92
    }), { rimColor: { value: new THREE.Color(0x6a7c74) }, rimStrength: rimU.rimStrength }));
    const flashMats = [skin3DMat, fingerMat, thumbMat];
    const knuckle3DMat = skin3DMat;

    // Ramię w malowanym rękawie: bark na portrecie baby → łokieć → nadgarstek (updateArmChain)
    const armGroup = new THREE.Group();
    armGroup.visible = false;
    root.add(armGroup);
    const upperArm = new THREE.Mesh(PAINTED.geo.upperArm, armMat);
    const foreArm = new THREE.Mesh(PAINTED.geo.foreArm, armMat);
    const elbow = new THREE.Mesh(HAND_GEO.joint, sleeve3DMat);
    elbow.scale.setScalar(0.42);
    const shoulder = new THREE.Mesh(HAND_GEO.joint, sleeve3DMat); // bufiasty bark wychodzący z płaszcza
    shoulder.scale.set(0.7, 0.62, 0.4);
    [upperArm, foreArm, elbow, shoulder].forEach(m => { m.castShadow = true; m.receiveShadow = true; armGroup.add(m); });

    // Grzbiet dłoni z namalowanymi żyłami, plamami i knykciami
    const palmMesh = new THREE.Mesh(PAINTED.geo.palm, skin3DMat);
    palmMesh.position.set(0, 0.16, 0.08);
    palmMesh.rotation.y = -0.12;
    palmMesh.castShadow = true; palmMesh.receiveShadow = true;
    handBody.add(palmMesh);
    const tendons = [];

    // 5 malowanych palców, każdy z trzech napompowanych członów (15 stawów)
    const fingers = [];
    const fSpecs = [
      { x: -0.6, y: 0.12, z: 0.02, yaw: -0.85, crook: 0.18, L: 1.05, w: 1.05, thumb: true },
      { x: -0.4, y: 0.18, z: 0.6, yaw: -0.14, crook: 0.1, L: 1.42, w: 0.78, index: true },
      { x: -0.13, y: 0.2, z: 0.68, yaw: -0.03, crook: -0.08, L: 1.55, w: 0.8 },
      { x: 0.15, y: 0.19, z: 0.64, yaw: 0.07, crook: -0.12, L: 1.45, w: 0.78, ring: true },
      { x: 0.41, y: 0.16, z: 0.54, yaw: 0.2, crook: -0.16, L: 1.12, w: 0.7 }
    ];
    let ringWorldRef = null, ringGroup = null, ringGlint = null;

    fSpecs.forEach((fs, idx) => {
      const segs = fs.thumb ? PAINTED.geo.thumb : fs.ring ? PAINTED.geo.fingerRing : PAINTED.geo.finger;
      const s0 = fs.thumb ? 0 : fs.ring ? 0 : 0.13;
      const jz = fs.thumb ? [0, 0.39, 0.69] : [s0, 0.40, 0.70];
      const mat = fs.thumb ? thumbMat : fingerMat;
      const sx = fs.L * fs.w * 0.82, sy = fs.L * 0.9, sz = fs.L;
      const mk = (parent, geo) => {
        const m = new THREE.Mesh(geo, mat);
        m.scale.set(sx, sy, sz);
        m.castShadow = true; m.receiveShadow = true;
        parent.add(m);
        return m;
      };
      const j1 = new THREE.Group();
      j1.position.set(fs.x, fs.y, fs.z);
      j1.rotation.y = fs.yaw;
      handBody.add(j1);
      mk(j1, segs[0]);

      if (fs.ring) {
        // namalowana obrączka + prawdziwe oczko 3D (czuły punkt na ciosy)
        ringGroup = new THREE.Group();
        ringGroup.position.set(0, 0.075 * sy, (0.085 - s0) * sz);
        const gem = new THREE.Mesh(HAND_GEO.gem, GEM_MAT);
        ringGlint = new THREE.Sprite(new THREE.SpriteMaterial({ map: STAR_TEX, color: 0xffe6a8, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0 }));
        own(ringGlint.material);
        ringGlint.scale.setScalar(0.7);
        gem.add(ringGlint);
        ringGroup.add(gem);
        j1.add(ringGroup);
        ringWorldRef = gem;
      }

      const j2 = new THREE.Group();
      j2.position.set(0, 0, (jz[1] - jz[0]) * sz);
      j2.rotation.y = fs.crook;
      j1.add(j2);
      mk(j2, segs[1]);

      const j3 = new THREE.Group();
      j3.position.set(0, 0, (jz[2] - jz[1]) * sz);
      j3.rotation.y = fs.crook * 0.6;
      j2.add(j3);
      mk(j3, segs[2]);

      fingers.push({ j1, j2, j3, spec: fs, idx, phase: Math.random() * 6.28 });
    });
    // Złote iskry prowadzące po ręce podczas wspinaczki
    const climbGuideGroup = new THREE.Group();
    climbGuideGroup.visible = false;
    const guideMat = own(new THREE.MeshBasicMaterial({ color: 0xffd56b, transparent: true, opacity: 0.85 }));
    for (let s = 0; s < 5; s++) climbGuideGroup.add(new THREE.Mesh(HAND_GEO.guide, guideMat));
    root.add(climbGuideGroup);

    // Telegraf ataku: wypełnianie koła od środka do krawędzi = moment trafienia (krawędź = hitbox)
    const teleMat = own(new THREE.MeshBasicMaterial({ color: 0x9e2216, transparent: true, opacity: 0.0, side: THREE.DoubleSide, depthWrite: false }));
    const teleCircle = new THREE.Group();
    const teleFill = new THREE.Mesh(HAND_GEO.disc, teleMat);
    teleFill.rotation.x = -Math.PI * 0.5;
    const teleEdgeMat = own(new THREE.MeshBasicMaterial({ color: 0xff6a4a, transparent: true, opacity: 0.0, side: THREE.DoubleSide, depthWrite: false }));
    const teleEdge = new THREE.Mesh(HAND_GEO.ring, teleEdgeMat);
    teleEdge.rotation.x = -Math.PI * 0.5;
    teleEdge.position.y = 0.004;
    teleCircle.add(teleFill, teleEdge);
    teleCircle.position.y = 0.03;
    root.add(teleCircle);

    const sweepMat = own(new THREE.MeshBasicMaterial({ map: SWEEP_TEX, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }));
    const sweepArrow = new THREE.Mesh(HAND_GEO.arrow, sweepMat);
    sweepArrow.rotation.x = -Math.PI * 0.5;
    sweepArrow.position.y = 0.04;
    root.add(sweepArrow);

    scene.add(root);
    return {
      root, comp: spec.comp, cx,
      babaGroup, portraitMat: pMat,
      handRoot, handBody, tendons,
      armGroup, upperArm, foreArm, elbow, shoulder, armSide: spec.armSide || 1,
      skin3DMat, knuckle3DMat, rimU, flashMats,
      fingers, ringWorldRef, ringGroup, ringGlint,
      climbGuideGroup, teleCircle, teleMat, teleFill, teleEdgeMat, sweepArrow, sweepMat,
      recoil: 0, recoilV: 0, flinch: 0, glintT: rand(0, 1.2),
      ownMats
    };
  }
  function disposeRig(rig) { rig.ownMats.forEach(m => m.dispose()); }
  function setRigFlash(rig, on) { rig.flashMats.forEach(m => m.emissive.setHex(on ? 0x5c100a : 0x000000)); }

  // Rękaw łączy łapę z babą: bark przyklejony do płaszcza na portrecie, łokieć ugina się w górę
  const _armA = new THREE.Vector3(), _armB = new THREE.Vector3(), _armE = new THREE.Vector3(), _armD = new THREE.Vector3();
  const _armUp = new THREE.Vector3(0, 1, 0);
  const _bX = new THREE.Vector3(), _bZ = new THREE.Vector3(), _bM = new THREE.Matrix4();
  // segment wzdłuż a→b; malowana strona (+Z) obrócona wokół osi segmentu w stronę kamery
  function placeSegment(mesh, a, b) {
    _armD.subVectors(b, a);
    const len = Math.max(0.01, _armD.length());
    _armD.multiplyScalar(1 / len);
    _bZ.subVectors(camera.position, a).normalize();
    _bZ.addScaledVector(_armD, -_bZ.dot(_armD));
    if (_bZ.lengthSq() < 1e-6) _bZ.set(0, 0, 1);
    _bZ.normalize();
    _bX.crossVectors(_armD, _bZ);
    _bM.makeBasis(_bX, _armD, _bZ);
    mesh.position.copy(a);
    mesh.quaternion.setFromRotationMatrix(_bM);
    mesh.scale.set(1, len, 1);
  }
  function updateArmChain(rig) {
    rig.armGroup.visible = rig.handRoot.visible;
    if (!rig.handRoot.visible) return;
    const bg = (rig.babaRef || rig.babaGroup).position;
    // bark: na wysokości ramion portretu (ok. 60% obrazka), lekko przed płaszczyzną obrazka
    _armA.set(bg.x + rig.armSide * 1.05, bg.y - 0.55, bg.z + 0.22);
    rig.handBody.updateWorldMatrix(true, false);
    _armB.set(0, 0.18, -0.35);
    rig.handBody.localToWorld(_armB);
    // łokieć: między barkiem a nadgarstkiem, wypchnięty w górę i na zewnątrz (stare, kościste łokcie)
    const reach = _armA.distanceTo(_armB);
    _armE.lerpVectors(_armA, _armB, 0.45);
    _armE.y += 0.35 + Math.max(0, 3.2 - reach) * 0.22;
    _armE.x += rig.armSide * 0.35;
    rig.shoulder.position.copy(_armA);
    rig.elbow.position.copy(_armE);
    placeSegment(rig.upperArm, _armA, _armE);
    placeSegment(rig.foreArm, _armE, _armB);
  }

  // Telegraf: r = promień trafienia, p = postęp 0..1 (pełne koło = cios)
  function setTelegraph(rig, x, z, r, p, colorHex = 0x9e2216) {
    rig.teleCircle.visible = true;
    rig.teleCircle.position.set(x, 0.03, z);
    rig.teleCircle.scale.setScalar(r);
    rig.teleFill.scale.setScalar(Math.max(0.02, p));
    rig.teleMat.color.setHex(colorHex);
    rig.teleMat.opacity = 0.28 + 0.4 * p;
    rig.teleEdgeMat.opacity = 0.55 + 0.4 * Math.sin(elapsed * 18) * p;
  }
  function hideTelegraph(rig) { rig.teleMat.opacity = 0; rig.teleEdgeMat.opacity = 0; rig.teleCircle.visible = false; }

  // Pozy 15 stawów + warstwy: drżenie starczych palców, pajęczy chód, rozczapierzenie po trafieniu
  function poseVolumetric3DHand(rig, pose, t, amt = 0) {
    rig.fingers.forEach((f, i) => {
      if (pose === 'fist') {
        f.j1.rotation.x = 1.35; f.j2.rotation.x = 1.45; f.j3.rotation.x = 1.15;
      } else if (pose === 'poke_flurry') {
        if (f.spec.index) {
          f.j1.rotation.x = 0.28 + amt * 0.25; f.j2.rotation.x = 0.14; f.j3.rotation.x = 0.1;
        } else {
          f.j1.rotation.x = 1.3; f.j2.rotation.x = 1.35; f.j3.rotation.x = 1.0;
        }
      } else if (pose === 'spider') {
        // pajęczy chód: palce podnoszą się kolejno jak odnóża
        const lift = Math.max(0, Math.sin(t * 11 - i * 1.25));
        f.j1.rotation.x = 0.62 - lift * 0.45 + amt * 0.45;
        f.j2.rotation.x = 0.7 + lift * 0.4 + amt * 0.5;
        f.j3.rotation.x = 0.5 + lift * 0.2 + amt * 0.35;
      } else if (pose === 'sweep') {
        f.j1.rotation.x = 0.78 + Math.sin(t * 16 + i) * 0.08; f.j2.rotation.x = 0.58; f.j3.rotation.x = 0.45;
      } else if (pose === 'planted') {
        f.j1.rotation.x = 0.1 + Math.sin(t * 6 + i) * 0.03; f.j2.rotation.x = 0.14; f.j3.rotation.x = 0.1;
      } else if (pose === 'pinch') {
        f.j1.rotation.x = 0.45 + amt * 0.68; f.j2.rotation.x = 0.62 + amt * 0.62; f.j3.rotation.x = 0.5 + amt * 0.4;
      } else if (pose === 'grope') {
        // dłoń obejmuje bułkę: palce kolejno dociskają falą od wskazującego do małego, kciuk naciska z drugiej strony
        const press = Math.max(0, Math.sin(t * 3.4 - i * 0.95 + (f.spec.thumb ? Math.PI : 0)));
        const base = f.spec.thumb ? 0.5 : 0.6;
        f.j1.rotation.x = (base + press * 0.22) * amt;
        f.j2.rotation.x = (0.55 + press * 0.3) * amt;
        f.j3.rotation.x = (0.4 + press * 0.25) * amt;
      } else if (pose === 'creep') {
        // ostrożne skradanie: opuszki ledwo stukają w powietrzu
        const tap = Math.sin(t * 4.2 - i * 1.1) * 0.07;
        f.j1.rotation.x = 0.36 + tap; f.j2.rotation.x = 0.46 - tap * 0.5; f.j3.rotation.x = 0.36;
      } else if (pose === 'shredded') {
        f.j1.rotation.x = 0.3 + Math.sin(t * 54 + i * 2) * 0.65; f.j2.rotation.x = 0.5 + Math.cos(t * 48 + i) * 0.55; f.j3.rotation.x = 0.4;
      }
      // starcze drżenie
      const tr = (Math.sin(t * 23 + f.phase) * 0.028 + Math.sin(t * 37 + f.phase * 2) * 0.016) * (1 + (rig.tremor || 0) * 3);
      f.j1.rotation.x += tr - rig.flinch * 0.55;
      f.j2.rotation.x += tr * 0.7 - rig.flinch * 0.35;
      f.j1.rotation.y = f.spec.yaw * (1 + rig.flinch * 0.8);
    });
    // ścięgna napinają się, gdy palce są proste, i chowają przy zaciśnięciu
    const curl = rig.fingers[2].j1.rotation.x;
    if (rig.tendons.length) rig.tendons.forEach(td => { td.scale.set(1, 1 + clamp(0.6 - curl, -0.3, 0.6) * 0.5, 1); });
  }

  function updateRigLife(rig, h, dt, t) {
    // sprężyna odrzutu
    rig.recoilV += (-90 * rig.recoil - 11 * rig.recoilV) * dt;
    rig.recoil += rig.recoilV * dt;
    rig.flinch = Math.max(0, rig.flinch - dt * 3.2);
    rig.handBody.position.set(0, rig.recoil * 0.25, -rig.recoil * 0.45);
    rig.handBody.rotation.x = -rig.recoil * 0.35;
    // błysk pierścionka: mocniejszy, gdy łapa nisko (podatna na cios w pierścionek)
    if (rig.ringGlint && rig.ringGroup.visible) {
      rig.glintT -= dt;
      if (rig.glintT <= 0) rig.glintT = h.hy < 1.1 ? 0.8 : 1.4;
      const g = Math.max(0, 1 - Math.abs(rig.glintT - 0.2) * 6);
      rig.ringGlint.material.opacity = g * (h.hy < 1.1 ? 1 : 0.55);
      rig.ringGlint.material.rotation = t * 2;
      rig.ringGlint.scale.setScalar(0.5 + g * 0.6);
    }
    // rim mocniej, gdy łapa jest podatna (rampa, ogłuszenie)
    const vulnerable = isHandClimbable(h) || h.phase === 'fist_recover';
    rig.rimU.rimStrength.value = lerp(rig.rimU.rimStrength.value, vulnerable ? 0.6 : 0.32, clamp(dt * 4, 0, 1));
  }
  function kickRig(rig, power = 1) { rig.recoilV += 5.5 * power; rig.flinch = Math.min(1, rig.flinch + 0.7 * power); }

  /* ==================== MODELE 3D 4 KLAS PIECZYWA ==================== */
  function buildKaiserGeo(radius = 0.48) {
    const geo = new THREE.SphereGeometry(radius, 28, 20);
    const pos = geo.attributes.position;
    const cols = new Float32Array(pos.count * 3);
    const c1 = new THREE.Color(0xcd7b24), c2 = new THREE.Color(0x853d0c), c3 = new THREE.Color(0xebc37a);
    const tmp = new THREE.Color();
    for (let i = 0; i < pos.count; i++) {
      let x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      const ny = y / radius, rXZ = Math.hypot(x, z) / radius, ang = Math.atan2(z, x);
      y *= ny < 0 ? 0.62 : 0.84;
      let furrow = 0;
      if (ny > 0.08) {
        const w = Math.cos(5 * ang - rXZ * 2.6);
        const m = Math.pow(Math.sin(clamp(ny, 0, 1) * Math.PI * 0.85), 0.9) * clamp(rXZ * 1.7, 0, 1);
        furrow = Math.pow(Math.max(0, w), 3) * m;
        const pf = 1 - furrow * 0.44;
        x *= pf; z *= pf; y -= furrow * radius * 0.16;
      }
      pos.setXYZ(i, x, y, z);
      tmp.copy(c1).lerp(furrow > 0.24 ? c3 : c2, furrow > 0.24 ? 0.75 : clamp(ny * 0.7, 0, 0.75));
      cols[i * 3] = tmp.r; cols[i * 3 + 1] = tmp.g; cols[i * 3 + 2] = tmp.b;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
    geo.computeVertexNormals();
    return geo;
  }

  function createHeroBreadVisual() {
    const group = new THREE.Group();
    const bodyMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.56 });
    const m = new THREE.Mesh(buildKaiserGeo(0.5), bodyMat);
    m.castShadow = true; m.receiveShadow = true;
    group.add(m);
    return { group, bodyMat };
  }

  const npcKaiserGeo = buildKaiserGeo(0.44);

  /* ==================== BOHATER + STATYSTYKI ROZWOJU POSTACI (RPG) ==================== */
  const player = {
    cls: HERO,
    crumbs: 0, // Okruchy Zakwasu (Dusze!)

    x: -1.4, y: 0.36, z: 1.0,
    vx: 0, vy: 0, vz: 0,
    baseY: 0.36,
    hp: 95, maxHp: 95,
    stamina: 100, maxStamina: 100,
    steamCharges: 3, maxSteam: 3,
    rot: 0, rotActiveTimer: 0,
    onGround: true, onHand: null, onFlap: -1,
    iframes: 0,
    rollTimer: 0, rollDX: 0, rollDZ: 0,
    atkTimer: 0, atkCooldown: 0, comboStep: 0,
    parryTimer: 0, parryCooldown: 0,
    skillCd: 0, steamAnim: 0,
    grabbedBy: null, struggle: 0,
    lookX: 0, lookZ: -1,
    rollRotX: 0, rollRotZ: 0, squash: 1,
    coyote: 0, jumpBuf: 0, airVy: 0,      // coyote time, bufor skoku, prędkość spadania do zgniotu
    leap: null,                             // filmowy skok na klapkę
    blinkT: 2, blink: 0, hurtEyes: 0, lean: 0
  };

  function healPlayerFull() {
    player.maxHp = HERO.hp;
    player.maxStamina = HERO.stamina;
    player.maxSteam = TUNING.steamBase;
    player.hp = player.maxHp;
    player.stamina = player.maxStamina;
    player.steamCharges = player.maxSteam;
  }

  const heroRoot = new THREE.Group();
  scene.add(heroRoot);
  const heroVisual = createHeroBreadVisual();
  heroRoot.add(heroVisual.group);

  // Smugi ataku dopasowane do klasy (wspólne geometrie, jeden mesh w scenie, nie w heroRoot, żeby squash ich nie gniótł)
  function arcGeo(r0, r1, len) { return new THREE.RingGeometry(r0, r1, 32, 1, -len / 2, len); }
  const TRAIL_GEO = arcGeo(0.45, 1.4, Math.PI * 1.25);
  const TRAIL_STYLE = { color: 0xfff6e2, fade: 4.2 };
  const slashRingMat = new THREE.MeshBasicMaterial({ color: 0xffe4a0, transparent: true, opacity: 0.0, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false });
  const slashRing = new THREE.Mesh(TRAIL_GEO, slashRingMat);
  slashRing.renderOrder = 3;
  scene.add(slashRing);
  let slashFade = 4;

  const parryShieldMat = new THREE.MeshBasicMaterial({ color: 0xffd269, transparent: true, opacity: 0.0, wireframe: true, depthWrite: false });
  const parryShield = new THREE.Mesh(new THREE.SphereGeometry(0.68, 14, 12), parryShieldMat);
  heroRoot.add(parryShield);

  const eyesGroup = new THREE.Group();
  heroRoot.add(eyesGroup);
  const scleraMat = new THREE.MeshStandardMaterial({ color: 0xf7f2e8, roughness: 0.14 });
  const pupilMat = new THREE.MeshStandardMaterial({ color: 0x100b08, roughness: 0.08 });
  const lidMat = new THREE.MeshStandardMaterial({ color: 0x451f07, roughness: 0.75 });
  const eyelidMat = new THREE.MeshStandardMaterial({ color: 0xb8651f, roughness: 0.6 });
  const EYE_GEO = new THREE.SphereGeometry(0.125, 16, 12);
  const PUPIL_GEO = new THREE.SphereGeometry(0.062, 10, 10);
  const GLINT_GEO = new THREE.SphereGeometry(0.022, 8, 8);
  const LID_GEO = new THREE.SphereGeometry(0.134, 16, 10);
  const glintMat = new THREE.MeshBasicMaterial({ color: 0xffffff });

  const heroEyes = [-1, 1].map(side => {
    const wrap = new THREE.Group();
    wrap.position.set(side * 0.165, 0.12, 0.43);
    const w = new THREE.Mesh(EYE_GEO, scleraMat);
    w.scale.set(1, 1.08, 0.76);
    const p = new THREE.Mesh(PUPIL_GEO, pupilMat);
    p.position.set(0, 0, 0.08);
    const gl = new THREE.Mesh(GLINT_GEO, glintMat);
    gl.position.set(0.02, 0.022, 0.05);
    p.add(gl);
    const lid = new THREE.Mesh(LID_GEO, eyelidMat);  // powieka: spłaszczona elipsoida zjeżdżająca z góry
    lid.scale.set(1.02, 0.05, 0.8);
    lid.position.set(0, 0.125, 0.005);
    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.036, 0.06), lidMat);
    brow.position.set(0, 0.148, 0.04);
    wrap.add(w, p, lid, brow);
    eyesGroup.add(wrap);
    return { wrap, white: w, pupil: p, lid, brow, side };
  });

  const heroShadow = new THREE.Mesh(
    new THREE.CircleGeometry(0.46, 24),
    new THREE.MeshBasicMaterial({ color: 0x060302, transparent: true, opacity: 0.55 })
  );
  heroShadow.rotation.x = -Math.PI * 0.5;
  scene.add(heroShadow);

  /* ==================== ZOMBIE-BUŁKI (ZWYKŁE GNIOTY + WYBUCHOWE OPUCHLAKI STAROBABU) ==================== */
  const bunsAndZombies = [];

  const BUN_CLEAN_MAT = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.64 });
  const BUN_ZOMBIE_MAT = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, color: 0x8a9a62, emissive: 0x1b3006, map: DNA_TEX });
  const BUN_BLOATER_MAT = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, color: 0x9a8a48, emissive: 0x302605, map: DNA_TEX });
  const BUN_FLASH_MAT = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, color: 0xffffff, emissive: 0x8a7a40, map: DNA_TEX });
  const ZEYE_MAT = new THREE.MeshBasicMaterial({ color: 0xc8ff3d });
  const ZEYE_BLOAT_MAT = new THREE.MeshBasicMaterial({ color: 0xff9e2c });
  const ZEYE_ANGRY_MAT = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const ZEYE_BIG = new THREE.SphereGeometry(0.085, 8, 8);
  const ZEYE_SMALL = new THREE.SphereGeometry(0.06, 8, 8);
  const STAIN_GEO = new THREE.CircleGeometry(0.72, 16);
  const STAIN_MAT = new THREE.MeshBasicMaterial({ map: DNA_TEX_ALPHA, color: 0xb0b0a0, transparent: true, opacity: 0.8, depthWrite: false });

  function spawnShelfBun(compIdx, x, z, dropFromTop = false, forceBloater = false, restY = 0.32) {
    const mesh = new THREE.Mesh(npcKaiserGeo, BUN_CLEAN_MAT);
    mesh.castShadow = true; mesh.receiveShadow = true;
    mesh.rotation.y = rand(0, Math.PI * 2);

    const zEyes = new THREE.Group();
    zEyes.visible = false;
    const eyeMat = forceBloater ? ZEYE_BLOAT_MAT : ZEYE_MAT;
    const eyes = [-0.14, 0.15].map((ex, i) => {
      const e = new THREE.Mesh(i === 0 ? ZEYE_BIG : ZEYE_SMALL, eyeMat);
      e.position.set(ex, 0.14, 0.34);
      zEyes.add(e);
      return e;
    });

    const stain = new THREE.Mesh(STAIN_GEO, STAIN_MAT);
    stain.rotation.x = -Math.PI * 0.5;
    stain.position.y = -0.28;
    stain.visible = false;

    const root = new THREE.Group();
    const sy = dropFromTop ? rand(2.6, 3.5) : restY;
    root.position.set(x, sy, z);
    if (restY > 0.4) mesh.rotation.z = rand(-0.35, 0.35); // bułka położona krzywo na innej
    root.add(mesh, zEyes, stain);
    worldGroup.add(root);

    bunsAndZombies.push({
      comp: compOf(x), root, mesh, zEyes, eyes, eyeMat, stain,
      x, y: sy, z, vx: 0, vy: 0, vz: 0, restY,
      bloater: forceBloater,
      state: 'clean', timer: 0,
      hp: forceBloater ? HT().zHp + 18 : HT().zHp,
      atkCd: rand(0.4, 1.2), windup: 0, aggro: false, flash: 0,
      hopPhase: rand(0, 6.28), orbit: rand(0, 6.28),
      // fizyka: śpi, dopóki nikt jej nie trąci (stabilne górki)
      sleep: !dropFromTop, grounded: !dropFromTop, hopT: 0, squish: 0, squishT: 0, spin: 0, crouch: 1, shiver: 0, held: false, yaw: 0
    });
  }

  function populateCleanBuns() {
    while (bunsAndZombies.length) worldGroup.remove(bunsAndZombies.pop().root);
    const allowBloater = shiftHeat() > 0.12;
    for (let k = 0; k < 3; k++) {
      const cx = COMP_CX[k];
      // trzy rzędy po trzy bułki + piramidki z tyłu (bułka na dwóch innych)
      for (let row = 0; row < 3; row++) {
        for (let col = 0; col < 3; col++) {
          const bx = cx + (col - 1) * 1.22 + (row % 2 ? 0.18 : 0), bz = -1.25 + row * 1.2;
          if (k === 1 && row === 2 && col < 2) continue;          // miejsce startowe Kajzerki
          spawnShelfBun(k, bx + rand(-0.08, 0.08), bz + rand(-0.08, 0.08), false, allowBloater && row === 1 && col === 1 && k !== 1);
        }
      }
      // piramidki: na styku dwóch bułek z tylnego rzędu
      spawnShelfBun(k, cx - 0.61, -1.25, false, false, 0.7);
      spawnShelfBun(k, cx + 0.61, -1.25, false, false, 0.7);
      // ostatni rząd przy szybie
      spawnShelfBun(k, cx - 0.6 + (k === 1 ? 1.2 : 0), 1.85, false, false);
    }
  }

  function liveZombieCount() { let n = 0; for (const b of bunsAndZombies) if (isHostile(b)) n++; return n; }

  function corruptBunToZombie(b) {
    if (b.state !== 'clean') return false;
    // limit zombie na godzinę: baba maca, ale nie każda bułka od razu wstaje
    if (liveZombieCount() >= HT().zCap) {
      spawnBurst(b.x, 0.35, b.z, 0x8fd42a, 4);
      return false;
    }
    b.state = 'incubating';
    b.timer = 0;
    b.sleep = false;
    b.mesh.material = b.bloater ? BUN_BLOATER_MAT : BUN_ZOMBIE_MAT;
    if (b.bloater) b.mesh.scale.set(1.42, 0.95, 1.38);
    else b.mesh.scale.set(1.22, 0.5, 1.16);
    b.stain.visible = true;
    spawnBurst(b.x, 0.35, b.z, 0x8fd42a, 10);
    return true;
  }

  function damageZombie(b, dmg, kx, kz) {
    if (!isHostile(b)) return;
    b.hp -= dmg;
    pushBun(b, kx, 1.4, kz);
    b.flash = 0.1;
    b.windup = 0;                       // trafienie przerywa szykowanie ugryzienia
    spawnBurst(b.x, 0.35, b.z, 0x9be038, 7);
    popText(b.x, 0.9, b.z, String(Math.round(dmg)), 'dmg small');
    if (b.hp <= 0) {
      sfx.zombieDie();
      spawnBurst(b.x, 0.38, b.z, b.bloater ? 0xd4ff2a : 0x7ba33e, b.bloater ? 24 : 15);
      spawnPuff(b.x, 0.4, b.z, b.bloater ? 0x4a5a12 : 0x3a4a1a, b.bloater ? 8 : 4, 0.4, 0.7, 0.8, 0.4);

      // Opuchlak wybucha chmurą Starobabu przy śmierci
      if (b.bloater && Math.hypot(player.x - b.x, player.z - b.z) < 1.65 && player.iframes <= 0) {
        addRotBuildup(30);
        whisper('Opuchlak pękł chmurą zarodników Starobabu!');
      }

      dropSoulCrumbs(b.x, 0.4, b.z, b.bloater ? 38 : 24, b.bloater ? 5 : 3);
      // zwłoki: lecą jak szmaciana lalka, odbijają się od innych bułek i chwilę leżą
      b.state = 'corpse'; b.ttl = 3.6;
      b.zEyes.visible = false; b.stain.visible = false; b.windup = 0; b.crouch = 1;
      b.mesh.material = b.bloater ? BUN_BLOATER_MAT : BUN_ZOMBIE_MAT;
      b.mesh.scale.set(1.3, 0.42, 1.25);
      pushBun(b, kx * 1.3, 4.6, kz * 1.3);
      b.spin = rand(-14, 14);
      zombiesSlain++;
    } else {
      sfx.hitFlesh(false);
    }
  }

  /* ==================== PUŁAPKI ARENY: SZCZYPCE NA ŻYŁCE, FALE, OKRUCHY ==================== */
  let currentBossIdx = 0;
  let encounterIdx = 0, nextBabaT = 2.5, babasDriven = 0, shelfLostT = 0;
  let bossState = null;
  let zombiesSlain = 0;
  let hitStop = 0;
  let reinforceTimer = 11;
  const tmpVec3 = new THREE.Vector3();

  function updateArenaTraps(dt, elapsed) {
    const ht = HT();

    // 1) Wahadło szczypiec na żyłce (luźniejsze, większy zamach)
    hangingTongs.forEach(tg => {
      tg.hitCooldown = Math.max(0, tg.hitCooldown - dt);
      tg.velZ += (-10.0 * tg.angleZ - 0.7 * tg.velZ) * dt;
      tg.angleZ = clamp(tg.angleZ + tg.velZ * dt, -1.25, 1.25);
      tg.pivot.rotation.z = tg.angleZ;
      tg.glint.material.opacity = Math.max(0, Math.sin(elapsed * 1.6 + tg.baseX) - 0.82) * 5 + Math.min(1, Math.abs(tg.velZ) * 0.15);

      if (Math.abs(tg.velZ) > 1.8 && tg.hitCooldown <= 0 && bossState && !bossState.defeated) {
        const tipX = tg.baseX + Math.sin(tg.angleZ) * 2.95;
        const tipY = 4.3 - Math.cos(tg.angleZ) * 2.95;
        for (const h of bossState.hands) {
          if (h.rig.handRoot.visible && Math.hypot(h.hx - tipX, h.hz - tg.baseZ) < 1.7 && Math.abs(h.hy + 0.3 - tipY) < 1.6) {
            tg.hitCooldown = 0.9;
            sfx.tongsClang();
            spawnSparks(tipX, tipY, tg.baseZ, 12, 0xfff0c0, 4, 3);
            damageBoss(22, 44, true, h);
            dropSoulCrumbs(tipX, tipY, tg.baseZ, 24, 3);
            popText(tipX, tipY + 0.4, tg.baseZ, 'SZCZYPCE!', 'gold');
            whisper('Trzask szczypcami po knykciach!');
            tg.velZ *= -0.5;
            break;
          }
        }
      }
    });

    // 2) Fale uderzeniowe (pas trafienia = narysowany pas)
    for (const sw of shockwaves) {
      if (!sw.alive) continue;
      sw.r += sw.speed * dt;
      setRingRadius(sw.bandGeo, sw.r);
      sw.wall.scale.set(sw.r, 1, sw.r);
      const fade = clamp(1 - sw.r / sw.maxR, 0, 1);
      sw.bandMat.opacity = 0.75 * fade + 0.1;
      sw.wallMat.opacity = 0.9 * fade;
      if (!sw.hitPlayer && player.y < 0.56 && player.x < TRAY_MAX_X && !player.leap) {
        const d = Math.hypot(player.x - sw.x, player.z - sw.z);
        if (Math.abs(d - sw.r) < SHOCK_BAND + 0.1) {
          sw.hitPlayer = true;
          const a = Math.atan2(player.z - sw.z, player.x - sw.x);
          hurtPlayer(14, 8, Math.cos(a) * 4.0, Math.sin(a) * 4.0, false);
        }
      }
      // fala podrzuca bułki, przez które przechodzi
      for (const b of bunsAndZombies) {
        if (sw.hitBuns.has(b)) continue;
        const bd = Math.hypot(b.x - sw.x, b.z - sw.z);
        if (Math.abs(bd - sw.r) < 0.35 && bd > 0.01) {
          sw.hitBuns.add(b);
          const pw = clamp(1 - sw.r / sw.maxR, 0.25, 1);
          pushBun(b, (b.x - sw.x) / bd * 2.2 * pw, 3.2 * pw, (b.z - sw.z) / bd * 2.2 * pw);
          b.spin = rand(-6, 6);
        }
      }
      if (sw.r >= sw.maxR) killShockwave(sw);
    }

    // 3) Magnetyczne Okruchy Zakwasu
    for (let i = soulOrbs.length - 1; i >= 0; i--) {
      const o = soulOrbs[i];
      o.age += dt;
      if (o.age < 0.42) {
        o.vy -= 12 * dt;
        o.x += o.vx * dt; o.y = Math.max(0.25, o.y + o.vy * dt); o.z += o.vz * dt;
      } else {
        const dx = player.x - o.x, dy = (player.y + 0.1) - o.y, dz = player.z - o.z;
        const d = Math.hypot(dx, dy, dz) || 0.001;
        const pull = 12 + o.age * 8;
        o.x += (dx / d) * pull * dt;
        o.y += (dy / d) * pull * dt;
        o.z += (dz / d) * pull * dt;
        if (d < 0.48) {
          player.crumbs += o.val;
          sfx.crumbPick();
          releaseSoulOrb(o);
          soulOrbs.splice(i, 1);
          continue;
        }
      }
      o.mesh.position.set(o.x, o.y, o.z);
      o.mesh.rotation.y += dt * 6;
    }
    // światło lamp: delikatne migotanie
    lampShafts.forEach(ls => {
      const flick = 1 + Math.sin(elapsed * 9 + ls.phase) * 0.06 + (Math.random() < 0.01 ? -0.4 : 0);
      ls.mat.opacity = ls.base * flick;
    });
  }

  /* ==================== AI BOSSÓW (ŁAPA 3D) ==================== */
  // Każda łapa działa w swojej gablotce (weszła pod jej klapkę); przegrody są dla niej ścianą
  function compOf(x) { return x < DIV_X[0] ? 0 : x > DIV_X[1] ? 2 : 1; }
  function compMinX(c, m) { return (c === 0 ? STAGE_MIN_X + 0.2 : DIV_X[c - 1] + 0.1) + m; }
  function compMaxX(c, m) { return (c === 2 ? TRAY_MAX_X - 0.1 : DIV_X[c] - 0.1) - m; }
  function clampHX(h, x) { return clamp(x, compMinX(h.comp, 0.6), compMaxX(h.comp, 0.6)); }
  const ATTACK_PHASES = ['fist_wind', 'fist_slam', 'flurry', 'sweep_wind', 'sweep_go', 'grab_lunge', 'grab_hold', 'spit_wind', 'spit_wait', 'opportunist'];
  const FIST_R = 1.05, JAB_R = 0.8, GRAB_R = 0.7;

  function spawnCurrentBoss() {
    if (!PAINTED.ready) { PAINTED.promise.then(() => { if (state === 'play') spawnCurrentBoss(); }); return; }
    clearBossHands();
    reinforceTimer = 10;

    let cfg = MARKET_HOURS[encounterIdx % MARKET_HOURS.length];
    if (cfg.hands.length > 1 && shiftHeat() < 0.5) cfg = MARKET_HOURS[(encounterIdx + 1) % MARKET_HOURS.length];
    const hpMul = 0.75 + shiftHeat() * 0.9;
    const hands = cfg.hands.map((hSpec, idx) => {
      const rig = createBossRig3DHandAnd2DBaba(hSpec);
      rig.babaGroup.position.set(COMP_CX[hSpec.comp], -0.4, -5.8);
      return {
        idx, style: hSpec.style, comp: hSpec.comp, cx: COMP_CX[hSpec.comp],
        rig,
        phase: 'intro', timer: -idx * 1.2,   // druga łapa wchodzi później
        hx: COMP_CX[hSpec.comp], hy: 2.0, hz: -2.1,
        tx: COMP_CX[hSpec.comp], tz: 0.4,
        sweepDir: 1, hitFlash: 0, didStrike: false, hold: 0,
        attackCycle: idx * 2
      };
    });

    bossState = {
      cfg,
      hp: Math.round(cfg.hp * hpMul), maxHp: Math.round(cfg.hp * hpMul), victims: 0,
      posture: 0, maxPosture: cfg.posture, postureGraceT: 0,
      bleedTimer: 0, blindTimer: 0,
      defeated: false, provoked: false,
      hands
    };

    bossNameEl.textContent = cfg.title;
    bossSubEl.textContent = 'MACA NIEŚMIAŁO PIECZYWO NA PÓŁCE';
    bossHud.hidden = false;
    bossHud.hidden = false;
    whisper('Ktoś nieśmiało sięga do gabloty…');
  }

  function clearBossHands() {
    if (bossState) bossState.hands.forEach(h => { scene.remove(h.rig.root); disposeRig(h.rig); });
    bossState = null;
    flaps.forEach(f => { f.targetAngle = 0.05; f.perchZone.material.opacity = 0; });
    shockwaves.forEach(killShockwave);
    player.onHand = null; player.onFlap = -1; player.leap = null;
  }

  // Na klapkę wbiega się po łapie leżącej na deskach: po łupnięciu pięścią (rampa), po przełamaniu
  // postawy (ogłuszenie).
  function isHandClimbable(h) {
    return h.phase === 'staggered' || h.phase === 'fist_recover';
  }
  function playerUsesHand(h) {
    return player.onHand === h || (player.onFlap >= 0 && player.onFlap === h.comp) || (player.leap && player.leap.comp === h.comp);
  }

  function getHandClimbSegment(h) {
    return { x0: h.hx, y0: 0.55, z0: h.hz + 0.25, x1: h.cx, y1: 2.22, z1: -1.42 };
  }

  // Kajzerka ma dość: koniec nieśmiałego macania, zaczyna się walka
  function provokeBoss(byHit) {
    if (!bossState || bossState.provoked) return;
    bossState.provoked = true;
    bossSubEl.textContent = bossState.cfg.sub.split('• ').pop();
    showSoulsBanner('RUCH OPORU', byHit ? 'Kajzerka nie pozwala na macanie' : 'Kajzerka nie będzie patrzeć, jak inne padają ofiarami starobabu', false);
    sfx.stagger();
    camShake = Math.max(camShake, 0.3);
    whisper(bossState.cfg.introWhisper);
    bossState.hands.forEach(h => { if (h.phase === 'shy') { if (h.shyTarget) h.shyTarget.held = false; h.shyTarget = null; h.rig.tremor = 0; chooseNextHandMove(h); } });
  }

  function damageBoss(rawDmg, postureAdd, isCrit = false, hitHand = null) {
    if (!bossState || bossState.defeated) return;
    if (!bossState.provoked) provokeBoss(true);
    const dmg = rawDmg * (isCrit ? 1.65 : 1.0);

    bossState.hp = Math.max(0, bossState.hp - dmg);
    bossState.posture = Math.min(bossState.maxPosture, bossState.posture + postureAdd * TUNING.postureMult);
    bossState.postureGraceT = TUNING.postureGrace;

    const px = hitHand ? hitHand.hx : player.x, pz = hitHand ? hitHand.hz + 0.3 : player.z;
    const py = hitHand ? hitHand.hy + 0.9 : player.y + 0.8;
    if (hitHand) {
      hitHand.hitFlash = 0.14;
      kickRig(hitHand.rig, isCrit ? 1.2 : 0.6);
      spawnBurst(hitHand.hx, hitHand.hy + 0.35, hitHand.hz + 0.3, isCrit ? 0xffd24d : 0xd94836, isCrit ? 14 : 7);
      if (isCrit) dropSoulCrumbs(hitHand.hx, hitHand.hy + 0.4, hitHand.hz, 12, 2);
    }
    popText(px, py, pz, String(Math.round(dmg)), isCrit ? 'crit' : 'dmg');
    if (isCrit) popText(px + 0.3, py + 0.45, pz, 'KRYTYK!', 'gold');
    sfx.hitFlesh(isCrit);
    camShake = Math.max(camShake, isCrit ? 0.3 : 0.14);
    if (isCrit) hitStop = Math.max(hitStop, 0.045);

    // PRZEŁAMANIE POSTAWY: łapa pada bezwładnie na deski, klapka otwarta
    if (bossState.posture >= bossState.maxPosture) {
      bossState.posture = 0;
      sfx.stagger();
      slowMo(0.45, 0.45);
      camShake = Math.max(camShake, 0.45);
      popText(px, py + 0.7, pz, 'PRZEŁAMANIE!', 'break');
      dropSoulCrumbs(player.x, 0.5, player.z, 35, 4);
      whisper('Postawa przełamana! Łapa leży na deskach, wbiegnij po niej na klapkę.');
      bossState.hands.forEach(h => {
        if (!['guillotined', 'intro', 'grab_hold', 'shy'].includes(h.phase)) {
          flaps[h.comp].targetAngle = -1.26;
          h.phase = 'staggered';
          h.timer = 0; h.hold = 0;
          h.hy = 0.08;
          h.hz = clamp(h.hz, -0.3, 1.0);
          hideTelegraph(h.rig);
          h.rig.sweepMat.opacity = 0;
        }
      });
    }
    if (bossState.hp <= 0) winBossEncounter(false);
  }

  function triggerFlapGuillotine(compIdx) {
    if (!bossState || bossState.defeated) return;
    const targetHand = bossState.hands.find(h => h.comp === compIdx) || bossState.hands[0];
    player.onFlap = -1; player.onHand = null; player.leap = null;
    player.vy = 5.4; player.vz = 4.5;
    player.onGround = false; player.iframes = 0.85;
    player.squash = 1.35;

    flaps[compIdx].targetAngle = 0.18;
    flaps[compIdx].angle = 0.18;
    flaps[compIdx].perchZone.material.opacity = 0;

    sfx.guillotine();
    hitStop = 0.1;
    slowMo(0.35, 0.4);
    camShake = 0.6;

    const fromRamp = targetHand && targetHand.phase === 'fist_recover';
    const pct = fromRamp ? TUNING.guillotineRampPct : TUNING.guillotineBreakPct;
    const hugeDmg = Math.max(60, bossState.maxHp * pct);
    spawnBurst(COMP_CX[compIdx], 1.4, -1.7, 0xffe07d, 26);
    spawnSparks(COMP_CX[compIdx], 1.0, -1.4, 18, 0xffe9b0, 5, 3);
    dropSoulCrumbs(COMP_CX[compIdx], 0.8, -0.5, 75, 6);
    popText(COMP_CX[compIdx], 2.6, -1.2, 'GILOTYNA!', 'break');
    popText(COMP_CX[compIdx] + 0.5, 2.0, -1.2, String(Math.round(hugeDmg)), 'big');
    whisper('Klapka-gilotyna! Pleksi gruchnęło w kościsty nadgarstek.');

    if (targetHand) {
      targetHand.phase = 'guillotined';
      targetHand.timer = 0;
      targetHand.hitFlash = 0.45;
      kickRig(targetHand.rig, 2);
      hideTelegraph(targetHand.rig);
    }
    bossState.hp = Math.max(0, bossState.hp - hugeDmg);
    bossState.posture = 0;
    if (bossState.hp <= 0) winBossEncounter(false);
  }

  function nearestHand(x, z) {
    if (!bossState) return null;
    let best = null, bd = 1e9;
    for (const h of bossState.hands) {
      const d = Math.hypot(h.hx - x, h.hz - z);
      if (d < bd) { bd = d; best = h; }
    }
    return best;
  }

  function hurtPlayer(dmg, rotAdd, knockX, knockZ, canParry = true) {
    if (state !== 'play' || player.grabbedBy || player.leap) return;
    if (debugGod) return;

    if (canParry && player.parryTimer > 0) {
      player.parryTimer = 0;
      player.iframes = 0.45;
      player.stamina = Math.min(player.maxStamina, player.stamina + 28);

      sfx.parry();
      hitStop = 0.07; camShake = 0.28;
      vignette.classList.add('parry');
      setTimeout(() => vignette.classList.remove('parry'), 200);
      spawnBurst(player.x, player.y + 0.3, player.z, 0xffe28a, 16);
      spawnSparks(player.x, player.y + 0.3, player.z, 14, 0xfff2c0, 4, 3);
      dropSoulCrumbs(player.x, player.y + 0.4, player.z, 22, 3);
      popText(player.x, player.y + 1.1, player.z, 'PAROWANIE!', 'parry');

      const nh = nearestHand(player.x, player.z);
      damageBoss(12, TUNING.parryPosture, true, nh);
      return;
    }

    if (player.iframes > 0) return;

    const ht = HT();
    const mult = (MOBILE ? 0.85 : 1.0) * ht.dmg;
    const taken = dmg * mult;
    player.hp = Math.max(0, player.hp - taken);
    addRotBuildup(rotAdd * (0.5 + 0.5 * ht.dmg));
    popText(player.x, player.y + 0.9, player.z, '-' + Math.round(taken), 'hurt');

    player.iframes = TUNING.hurtIframes;
    player.onHand = null; player.onFlap = -1;
    player.vx = knockX * 0.8; player.vz = knockZ * 0.8; player.vy = 3.4;
    player.onGround = false; player.squash = 0.56;
    player.hurtEyes = 0.6;

    sfx.hurt();
    camShake = 0.34;
    vignette.classList.add('hit');
    setTimeout(() => vignette.classList.remove('hit'), 220);
    spawnBurst(player.x, player.y + 0.2, player.z, 0xd9af6c, 10);

    if (player.hp <= 0) triggerGameOver(false);
  }

  function addRotBuildup(amount) {
    if (player.rotActiveTimer > 0 || amount <= 0) return;
    const resist = player.cls.rotResist;
    player.rot = clamp(player.rot + amount / resist, 0, 100);
    if (player.rot >= 100) {
      player.rotActiveTimer = TUNING.rotActiveDur;
      showSoulsBanner('ZAKAŻENIE STAROBABEM', 'Użyj Gorącej Pary [Q], by wypalić zarazę', true);
    }
  }

  function otherHandAttacking(h) {
    // macanie bułek we własnej gablotce nie blokuje ataków drugiej ręki
    return bossState && bossState.hands.some(o => o !== h && ATTACK_PHASES.includes(o.phase) && !(o.phase === 'opportunist' && o.oppMode === 'comp'));
  }

  function chooseNextHandMove(h) {
    const ht = HT();
    h.timer = 0;
    h.didStrike = false;
    h.hold = 0;
    h.attackCycle++;
    h.rig.handRoot.rotation.set(0, 0, 0);
    hideTelegraph(h.rig);
    h.rig.sweepMat.opacity = 0;
    h.rig.climbGuideGroup.visible = false;

    // dwie łapy nigdy nie atakują naraz: druga czeka, skradając się nad swoją przegrodą
    if (otherHandAttacking(h)) {
      h.phase = 'hover';
      flaps[h.comp].targetAngle = -1.26;
      return;
    }

    // druga ręka baby po kilkunastu sekundach wycofuje się spod klapki
    if (h.second && h.ttl <= 0) { startHandOut(h, 'retire'); return; }
    const pc = compOf(player.x);
    if (pc !== h.comp) {
      const occupied = bossState.hands.some(o => o !== h && o.comp === pc && o.phase !== 'retire');
      if (occupied || h.second) { startOpportunist(h, 'comp'); return; }
      const canSecond = !bossState.hands.some(o => o.second) && bossState.cfg.hands.length === 1 && shiftHeat() >= 0.2 && Math.random() < 0.55;
      if (canSecond) { addSecondHand(h, pc); startOpportunist(h, 'comp'); return; }
      startHandOut(h, 'switch', pc);
      return;
    }

    flaps[h.comp].targetAngle = -1.26;
    let roll = h.attackCycle % 4 + 1;
    if (roll === 4 && phlegm.alive) roll = 1;

    if (roll === 1) {
      // ŁUPNIĘCIE PIĘŚCIĄ Z FALĄ UDERZENIOWĄ, po nim łapa zostaje na deskach jako rampa
      h.phase = 'fist_wind';
      h.tx = clampHX(h, player.x);
      h.tz = clamp(player.z, -1.2, 1.6);
      sfx.creak(0.68 * ht.tele);
    } else if (roll === 2) {
      // SERIA DZIOBNIĘĆ PALCEM WSKAZUJĄCYM
      h.phase = 'flurry';
      h.flurryLeft = ht.jabs;
      h.subT = 0;
      h.tx = clampHX(h, player.x);
      h.tz = clamp(player.z, -1.4, 1.6);
    } else if (roll === 4) {
      // PLUCIE FLEGMĄ: wdech baby, celownik na deskach, potem lepka flegma przykleja Kajzerkę
      h.phase = 'spit_wind';
      h.tx = clampHX(h, player.x);
      h.tz = clamp(player.z, -1.6, 1.8);
      noise(0.9 * ht.tele, 0.05, 240, 0.7);
      tone(110, 0.9 * ht.tele, 'sawtooth', 0.04, 260);
    } else {
      // NISKI ZAMACH ŁAPĄ zakończony przyciśnięciem dłonią
      h.phase = 'sweep_wind';
      h.sweepDir = player.x >= h.cx ? 1 : -1;
      h.tz = clamp(player.z, -1.3, 1.5);
      tone(160, 0.5 * ht.tele, 'triangle', 0.035, 240);
    }
  }

  // Łapa wychodzi spod klapki: 'switch' = wkłada ją do innej gablotki, 'retire' = druga ręka wraca do baby
  function startHandOut(h, mode, nextComp) {
    h.phase = mode; h.swStage = 'out'; h.swT = 0; h.nextComp = nextComp;
    hideTelegraph(h.rig); h.rig.sweepMat.opacity = 0; h.rig.climbGuideGroup.visible = false;
    if (h.shyTarget) { h.shyTarget.held = false; h.shyTarget = null; }
    if (h.oppTarget) { h.oppTarget.held = false; h.oppTarget = null; }
    if (player.onHand === h) player.onHand = null;
  }
  // inna wolna gablotka ze świeżymi bułkami (najpierw ta z Kajzerką)
  function pickCompWithBuns(h) {
    const pc = compOf(player.x);
    let best = -1, bestN = 0;
    for (let c = 0; c < 3; c++) {
      if (c === h.comp || bossState.hands.some(o => o !== h && o.comp === c)) continue;
      let n = 0; for (const b of bunsAndZombies) if (b.state === 'clean' && b.comp === c) n++;
      if (n > 0 && c === pc) return c;
      if (n > bestN) { bestN = n; best = c; }
    }
    return best;
  }
  function startOpportunist(h, mode) { h.phase = 'opportunist'; h.oppMode = mode; h.timer = 0; h.oppTarget = null; h.oppCount = 0; }
  // Baba wsadza drugą rękę do gablotki, w której jest Kajzerka (ten sam portret, drugi rękaw)
  function addSecondHand(owner, comp) {
    const spec = Object.assign({}, bossState.cfg.hands[0], { comp, armSide: -(owner.rig.armSide || 1) });
    const rig = createBossRig3DHandAnd2DBaba(spec);
    rig.babaGroup.visible = false;
    rig.babaRef = owner.rig.babaGroup;
    rig.handRoot.visible = true;
    bossState.hands.push({
      idx: bossState.hands.length, style: owner.style, comp, cx: COMP_CX[comp], rig,
      phase: 'enter', timer: 0, hx: COMP_CX[comp], hy: 2.35, hz: -2.75, tx: COMP_CX[comp], tz: 0.4,
      sweepDir: 1, hitFlash: 0, didStrike: false, hold: 0, attackCycle: owner.attackCycle + 1,
      second: true, owner, ttl: 12
    });
    flaps[comp].targetAngle = -1.26;
    noise(0.4, 0.05, 300, 1.2);
    whisper('Baba wsadza drugą rękę do sąsiedniej gablotki!');
  }
  function enterHand(h) {
    h.phase = 'enter'; h.timer = 0;
  }

  function updateClimbGuides(h, seg, elapsed, speed = 0.8) {
    h.rig.climbGuideGroup.visible = true;
    h.rig.climbGuideGroup.children.forEach((orb, idx) => {
      const u = ((idx / 5) + elapsed * speed) % 1;
      orb.position.set(lerp(seg.x0, seg.x1, u), lerp(seg.y0, seg.y1, u) + 0.16, lerp(seg.z0, seg.z1, u));
    });
  }

  // OBRONA NA CZAS: zegar zmiany, kolejne klientki, pojedyncze świeże bułki, koniec zmiany i stracona półka
  function freshBunCount() { let n = 0; for (const b of bunsAndZombies) if (b.state === 'clean') n++; return n; }
  function updateShift(dt) {
    shiftT += dt;
    if (shiftT >= TUNING.shiftSeconds) { triggerGameOver(true); return; }
    if (!bossState) {
      nextBabaT -= dt;
      if (nextBabaT <= 0) spawnCurrentBoss();
    }
    // co kilkanaście sekund z góry wpada świeża bułka
    reinforceTimer -= dt;
    if (reinforceTimer <= 0) {
      reinforceTimer = rand(9.5, 13.5);
      if (bunsAndZombies.length < TUNING.maxBuns) {
        const k = (Math.random() * 3) | 0;
        spawnShelfBun(k, COMP_CX[k] + rand(-1.2, 1.2), rand(-1.1, 1.2), true, shiftHeat() > 0.12 && Math.random() < 0.3);
      }
    }
    // półka stracona: ani jednej świeżej bułki przez 2 s
    if (freshBunCount() === 0) { shelfLostT += dt; if (shelfLostT > 2) triggerGameOver('shelf'); }
    else shelfLostT = 0;
  }

  function updateBoss(dt, elapsed) {
    if (!bossState || bossState.defeated) return;
    const ht = HT();

    if (bossState.bleedTimer > 0) {
      bossState.bleedTimer -= dt;
      bossState.hp = Math.max(0, bossState.hp - 9.0 * dt);
      if (bossState.hp <= 0) { winBossEncounter(false); return; }
    }
    if (bossState.blindTimer > 0) bossState.blindTimer -= dt;
    if (bossState.postureGraceT > 0) bossState.postureGraceT -= dt;
    else bossState.posture = Math.max(0, bossState.posture - TUNING.postureDecay * dt);

    const fury = (bossState.hp < bossState.maxHp * 0.5 ? TUNING.furyMult : 1.0) * ht.pace;
    const pace = fury * (bossState.blindTimer > 0 ? 0.55 : 1.0);
    const tele = ht.tele;

    let anyClimb = null;

    for (const h of bossState.hands.slice()) {
      const rig = h.rig;
      h.timer += dt * pace;

      if (h.hitFlash > 0) {
        h.hitFlash -= dt;
        setRigFlash(rig, h.hitFlash > 0);
      }

      const mate = bossState.hands.find(o => o.owner === h);
      const targetBabaX = h.phase === 'switch' ? h.hx : mate ? (h.hx + mate.hx) * 0.5 : h.cx + (h.hx - h.cx) * 0.25;
      rig.babaGroup.position.x = lerp(rig.babaGroup.position.x, targetBabaX, clamp(dt * 4.5, 0, 1));
      rig.babaGroup.scale.set(1, 1 + Math.sin(elapsed * 2.5 + h.idx) * 0.018, 1);

      // łapa „wstrzymuje oddech”, gdy bułka po niej biegnie albo stoi na klapce (maks. +1.5 s)
      const holdOn = isHandClimbable(h) && playerUsesHand(h) && h.hold < 1.5;
      if (holdOn) { h.hold += dt; h.timer -= dt * pace; }

      if (h.phase === 'intro') {
        const p = clamp(h.timer / 1.0, 0, 1);
        rig.babaGroup.position.y = lerp(-0.3, 2.05, smoothstep(0, 1, p));
        rig.babaGroup.position.z = lerp(-5.8, -3.55, smoothstep(0, 1, p));
        if (p >= 1) {
          flaps[h.comp].targetAngle = -1.26;
          rig.handRoot.visible = true;
          h.hx = h.cx; h.hy = 1.9; h.hz = -1.8;
          if (bossState.provoked) chooseNextHandMove(h);
          else { h.phase = 'shy'; h.timer = 0; h.shyTarget = null; h.shyPoke = 0; }
        }
      }

      /* --- NIEŚMIAŁE MACANIE: łapa skrada się, waha, dotyka, cofa się i dopiero potem ugniata cudzą bułkę --- */
      else if (h.phase === 'shy') {
        let tg = h.shyTarget;
        if (!tg || bunsAndZombies.indexOf(tg) < 0 || (h.shyStage === 'approach' && tg.state !== 'clean')) {
          if (tg) tg.held = false;
          tg = null; let bd = 1e9;
          for (const b of bunsAndZombies) {
            if (b.state !== 'clean' || b.comp !== h.comp) continue;
            if (Math.hypot(b.x - player.x, b.z - player.z) < 1.4) continue;   // Kajzerki jeszcze nie rusza
            const d = Math.hypot(b.x - h.hx, b.z - (h.hz + 0.6)) + Math.random() * 0.6;
            if (d < bd) { bd = d; tg = b; }
          }
          h.shyTarget = tg; h.shyStage = 'approach'; h.shyT = 0;
          if (!tg) {
            const alt = pickCompWithBuns(h);
            if (alt >= 0) { startHandOut(h, 'switch', alt); continue; }
          }
        }
        h.shyT += dt;
        rig.tremor = 0;
        if (tg) {
          const px = tg.x + 0.05, pz = tg.z - 0.62, top = tg.y + 0.3;   // dłoń nad bułką, palce ją obejmują
          const st = h.shyStage;
          if (st === 'approach') {
            h.hx = lerp(h.hx, px + Math.sin(elapsed * 1.7) * 0.06, clamp(dt * 1.3, 0, 1));
            h.hz = lerp(h.hz, pz, clamp(dt * 1.3, 0, 1));
            h.hy = lerp(h.hy, top + 0.55 + Math.sin(elapsed * 2.3) * 0.04, clamp(dt * 2, 0, 1));
            poseVolumetric3DHand(rig, 'creep', elapsed);
            if (Math.hypot(h.hx - px, h.hz - pz) < 0.12) { h.shyStage = 'hesitate'; h.shyT = 0; h.shyHold = rand(0.5, 0.95); }
          } else if (st === 'hesitate') {
            rig.tremor = 1;                       // zawahanie: drżące palce nad bułką
            h.hy = lerp(h.hy, top + 0.6, clamp(dt * 2, 0, 1));
            poseVolumetric3DHand(rig, 'creep', elapsed * 0.4);
            if (h.shyT > h.shyHold) { h.shyStage = 'touch'; h.shyT = 0; tg.held = true; }
          } else if (st === 'touch') {
            const p = smoothstep(0, 0.9, h.shyT);
            h.hy = lerp(top + 0.6, top, p);
            poseVolumetric3DHand(rig, 'grope', elapsed, 0.45 * p);
            tg.squishT = Math.max(tg.squishT, p * 0.12);
            if (p > 0.5 && tg.state === 'clean' && corruptBunToZombie(tg)) { bossState.victims++; tone(150, 0.25, 'sawtooth', 0.035, 90); }
            if (h.shyT > 0.9) { h.shyStage = 'flinch'; h.shyT = 0; noise(0.12, 0.03, 600, 1.2); }
          } else if (st === 'flinch') {
            // cofa się, jakby się zawstydziła…
            const p = Math.sin(clamp(h.shyT / 0.5, 0, 1) * Math.PI);
            h.hy = top + p * 0.22; h.hz = pz - p * 0.12;
            rig.tremor = 0.6;
            poseVolumetric3DHand(rig, 'grope', elapsed, 0.3);
            if (h.shyT > 0.5) { h.shyStage = 'knead'; h.shyT = 0; }
          } else if (st === 'knead') {
            // …i wraca: powolne ugniatanie opuszkami, bułka ugina się w rytm palców
            const rub = h.shyT * 1.6;
            h.hx = lerp(h.hx, px + Math.cos(rub) * 0.04, clamp(dt * 4, 0, 1));
            h.hz = lerp(h.hz, pz + Math.sin(rub) * 0.04, clamp(dt * 4, 0, 1));
            h.hy = lerp(h.hy, top - 0.03, clamp(dt * 3, 0, 1));
            poseVolumetric3DHand(rig, 'grope', elapsed, 0.85);
            const press = Math.max(0, Math.sin(elapsed * 3.4 - 2 * 0.95));
            tg.squishT = 0.1 + press * 0.2;
            if (press > 0.97 && (h.lastSquelch || 0) < elapsed - 0.4) { h.lastSquelch = elapsed; noise(0.1, 0.035, 420, 1.6); tone(90, 0.08, 'sine', 0.02, 70); }
            if (h.shyT > 1.7 && tg.state === 'clean') { if (corruptBunToZombie(tg)) bossState.victims++; tone(150, 0.25, 'sawtooth', 0.035, 90); }
            if (h.shyT > 2.6) { h.shyStage = 'leave'; h.shyT = 0; tg.held = false; }
          } else {
            h.hy = lerp(h.hy, top + 0.7, clamp(dt * 1.5, 0, 1));
            poseVolumetric3DHand(rig, 'creep', elapsed);
            if (h.shyT > 0.8) h.shyTarget = null;
          }
        } else {
          h.hx = lerp(h.hx, h.cx + Math.sin(elapsed * 0.9) * 0.5, clamp(dt * 1.2, 0, 1));
          h.hy = lerp(h.hy, 1.4, clamp(dt * 2, 0, 1));
          poseVolumetric3DHand(rig, 'creep', elapsed);
        }
        if (bossState.victims >= TUNING.shyVictims) provokeBoss(false);
      }

      else if (h.phase === 'hover') {
        h.hx = lerp(h.hx, h.cx + Math.sin(elapsed * 1.3 + h.idx) * 0.8, clamp(dt * 3, 0, 1));
        h.hz = lerp(h.hz, -0.9, clamp(dt * 3, 0, 1));
        h.hy = lerp(h.hy, 1.45 + Math.sin(elapsed * 2.2) * 0.1, clamp(dt * 4, 0, 1));
        poseVolumetric3DHand(rig, 'spider', elapsed, 0.2);
        if (h.timer > 0.7 && !otherHandAttacking(h)) chooseNextHandMove(h);
      }

      /* --- WEJŚCIE RĘKI POD KLAPKĘ --- */
      else if (h.phase === 'enter') {
        const p = smoothstep(0, 0.7, h.timer);
        h.hx = lerp(h.hx, h.cx, clamp(dt * 6, 0, 1));
        h.hz = lerp(-2.75, -0.9, p); h.hy = lerp(2.35, 1.4, p);
        poseVolumetric3DHand(rig, 'creep', elapsed);
        if (h.timer > 0.7) {
          if (bossState.provoked) chooseNextHandMove(h);
          else { h.phase = 'shy'; h.timer = 0; h.shyTarget = null; }
        }
      }

      /* --- WYCOFANIE SPOD KLAPKI: przełożenie do innej gablotki albo powrót drugiej ręki do baby --- */
      else if (h.phase === 'switch' || h.phase === 'retire') {
        h.swT += dt;
        poseVolumetric3DHand(rig, 'creep', elapsed);
        if (h.swStage === 'out') {
          h.hy = lerp(h.hy, 2.35, clamp(dt * 6, 0, 1));
          h.hz = lerp(h.hz, -2.75, clamp(dt * 6, 0, 1));
          if (h.swT > 0.55) {
            if (!bossState.hands.some(o => o !== h && o.comp === h.comp)) flaps[h.comp].targetAngle = 0.05;
            if (h.phase === 'retire') {
              scene.remove(rig.root); disposeRig(rig);
              bossState.hands.splice(bossState.hands.indexOf(h), 1);
              continue;
            }
            h.comp = h.nextComp; h.cx = COMP_CX[h.comp];
            flaps[h.comp].targetAngle = -1.26;
            h.swStage = 'move'; h.swT = 0;
            noise(0.3, 0.04, 260, 1.2);
          }
        } else if (h.swStage === 'move') {
          h.hx = lerp(h.hx, h.cx, clamp(dt * 4.5, 0, 1));
          if (Math.abs(h.hx - h.cx) < 0.15 || h.swT > 1.1) { h.phase = 'enter'; h.timer = 0; }
        }
      }

      /* --- PLUCIE FLEGMĄ --- */
      else if (h.phase === 'spit_wind') {
        const windDur = 0.95 * tele;
        const p = clamp(h.timer / windDur, 0, 1);
        if (p < 0.7) {
          h.tx = lerp(h.tx, clampHX(h, player.x), clamp(dt * 4, 0, 1));
          h.tz = lerp(h.tz, clamp(player.z, -1.6, 1.8), clamp(dt * 4, 0, 1));
        }
        // łapa odsuwa się na bok, baba bierze wdech
        h.hx = lerp(h.hx, h.cx + (h.tx < h.cx ? 1.2 : -1.2), clamp(dt * 3, 0, 1));
        h.hz = lerp(h.hz, -1.5, clamp(dt * 3, 0, 1));
        h.hy = lerp(h.hy, 1.7, clamp(dt * 3, 0, 1));
        poseVolumetric3DHand(rig, 'creep', elapsed);
        rig.babaGroup.scale.set(1 + p * 0.07, 1 + p * 0.05, 1);
        setTelegraph(rig, h.tx, h.tz, TUNING.puddleR, p, 0x8fb52a);
        if (h.timer >= windDur) {
          const bg = rig.babaGroup.position;
          launchPhlegm(h, bg.x - 0.05, bg.y + 0.4, bg.z + 0.3, h.tx, h.tz);
          hideTelegraph(rig);
          rig.babaGroup.scale.set(1, 1, 1);
          h.phase = 'spit_wait'; h.timer = 0;
        }
      } else if (h.phase === 'spit_wait') {
        poseVolumetric3DHand(rig, 'creep', elapsed);
        if (!phlegm.alive && h.timer > 0.2) {
          if (player.glued > 0) startOpportunist(h, 'glue');
          else chooseNextHandMove(h);
        }
      }

      /* --- OPORTUNISTKA: Kajzerka przyklejona, więc łapa szybko maca bułki obok niej --- */
      else if (h.phase === 'opportunist') {
        let tg = h.oppTarget;
        if (!tg || tg.state !== 'clean' || bunsAndZombies.indexOf(tg) < 0) {
          // tylko bułki z własnej gablotki: przy przyklejonej Kajzerce najbliższe jej, inaczej najbliższe dłoni
          tg = null; let bd = 1e9;
          const glue = h.oppMode !== 'comp';
          for (const b of bunsAndZombies) {
            if (b.state !== 'clean' || b.held || b.comp !== h.comp) continue;
            const d = glue ? Math.hypot(b.x - player.x, b.z - player.z) : Math.hypot(b.x - h.hx, b.z - h.hz - 0.6);
            if (d < bd) { bd = d; tg = b; }
          }
          h.oppTarget = tg; h.oppT = 0;
          if (!tg && !glue) {
            // w tej gablotce nie ma już czego macać: przełożenie ręki albo powrót drugiej ręki
            const alt = pickCompWithBuns(h);
            if (h.second) startHandOut(h, 'retire');
            else if (alt >= 0) startHandOut(h, 'switch', alt);
            else { h.phase = 'hover'; h.timer = 0; }
          } else if (!tg || h.oppCount >= 2 || (glue && player.glued <= 0)) chooseNextHandMove(h);
          if (h.phase !== 'opportunist') tg = null;
        }
        if (tg) {
          const px = tg.x + 0.05, pz = tg.z - 0.62;
          h.hx = lerp(h.hx, px, clamp(dt * 5, 0, 1));
          h.hz = lerp(h.hz, pz, clamp(dt * 5, 0, 1));
          const near = Math.hypot(h.hx - px, h.hz - pz) < 0.18;
          h.hy = lerp(h.hy, near ? tg.y + 0.27 : tg.y + 0.8, clamp(dt * 5, 0, 1));
          poseVolumetric3DHand(rig, near ? 'grope' : 'creep', elapsed * 1.6, 0.9);
          if (near) {
            tg.held = true;
            h.oppT += dt;
            tg.squishT = 0.12 + Math.max(0, Math.sin(elapsed * 5.4 - 1.9)) * 0.2;
            if (h.oppT > 0.8 && tg.state === 'clean') { corruptBunToZombie(tg); tone(150, 0.2, 'sawtooth', 0.035, 90); }
            if (h.oppT > 1.2) { tg.held = false; h.oppTarget = null; h.oppCount++; }
          }
        }
      }

      /* --- 1) ŁUPNIĘCIE PIĘŚCIĄ: wysoki zamach z drżeniem, koło wypełnia się do krawędzi = cios --- */
      else if (h.phase === 'fist_wind') {
        const windDur = 0.68 * tele;
        const p = clamp(h.timer / windDur, 0, 1);
        if (p < 0.7) { // śledzi bułkę do 70% zamachu, potem cel jest zamrożony
          h.tx = lerp(h.tx, clampHX(h, player.x), clamp(dt * 4, 0, 1));
          h.tz = lerp(h.tz, clamp(player.z, -1.2, 1.6), clamp(dt * 4, 0, 1));
        }
        h.hx = lerp(h.hx, h.tx, clamp(dt * 7.5, 0, 1)) + Math.sin(elapsed * 40) * 0.03 * p;
        h.hz = lerp(h.hz, h.tz - 0.2, clamp(dt * 7.5, 0, 1));
        h.hy = lerp(h.hy, 2.0 + p * 0.45, clamp(dt * 7, 0, 1));
        poseVolumetric3DHand(rig, 'fist', elapsed);
        setTelegraph(rig, h.tx, h.tz, FIST_R, p, 0x9e2216);
        if (h.timer >= windDur) { h.phase = 'fist_slam'; h.timer = 0; }
      } else if (h.phase === 'fist_slam') {
        const p = clamp(h.timer / 0.14, 0, 1);
        h.hy = lerp(2.45, 0.16, p * p);
        if (p >= 1) {
          sfx.palmSlam();
          camShake = Math.max(camShake, 0.42);
          hideTelegraph(rig);
          const impX = h.tx, impZ = h.tz;
          spawnBurst(impX, 0.15, impZ, 0xd8b47c, 14);
          spawnPuff(impX, 0.25, impZ, 0xb8a890, 8, 0.8, 0.8, 0.9, 0.3);
          spawnShockwaveRing(impX, impZ, ht.shockR, ht.shockSpeed);

          bunsAndZombies.forEach(b => {
            const bd = Math.hypot(b.x - impX, b.z - impZ);
            if (b.state === 'clean' && bd < 1.38) corruptBunToZombie(b);
            if (bd < 1.9 && bd > 0.01) pushBun(b, (b.x - impX) / bd * 2.4, 3.6, (b.z - impZ) / bd * 2.4);   // podrzut od łupnięcia
          });
          if (Math.hypot(player.x - impX, player.z - impZ) < FIST_R && player.y < 0.95) {
            const a = Math.atan2(player.z - impZ, player.x - impX);
            hurtPlayer(30, 16, Math.cos(a) * 5.5, Math.sin(a) * 5.5, true);
          }
          h.phase = 'fist_recover';   // łapa zostaje na deskach: rampa na klapkę
          h.timer = 0; h.hold = 0;
          h.hx = impX; h.hz = impZ - 0.25;
          flaps[h.comp].targetAngle = -1.26;
        }
      } else if (h.phase === 'fist_recover') {
        anyClimb = anyClimb || h;
        const rampDur = ht.ramp;
        h.hy = 0.12;
        poseVolumetric3DHand(rig, h.timer < 0.25 ? 'fist' : 'planted', elapsed);
        if (h.timer > rampDur - 0.5) h.hx += Math.sin(elapsed * 42) * 0.03; // drży: zaraz się podniesie
        updateClimbGuides(h, getHandClimbSegment(h), elapsed);
        flaps[h.comp].perchZone.material.opacity = 0.45 + 0.35 * Math.sin(elapsed * 10);
        if (h.timer >= rampDur) {
          flaps[h.comp].perchZone.material.opacity = 0;
          if (player.onHand === h) { player.onHand = null; player.vy = 3.8; player.vz = 3.0; player.onGround = false; }
          if (player.onFlap === h.comp) player.onFlap = -1;
          chooseNextHandMove(h);
        }
      }

      /* --- 2) SERIA DZIOBNIĘĆ: celowanie zamraża się w 60%, koło = zasięg --- */
      else if (h.phase === 'flurry') {
        h.subT += dt * pace;
        const aimDur = Math.max(0.34, 0.34 * tele);
        if (h.subT < aimDur) {
          if (h.subT < aimDur * 0.6) {
            const limX = clampHX(h, player.x);
            h.tx = lerp(h.tx, limX, clamp(dt * 9, 0, 1));
            h.tz = lerp(h.tz, clamp(player.z, -1.6, 1.75), clamp(dt * 9, 0, 1));
          }
          h.hx = lerp(h.hx, h.tx + 0.35, clamp(dt * 12, 0, 1));
          h.hz = lerp(h.hz, h.tz - 1.05, clamp(dt * 12, 0, 1));
          h.hy = 1.35;
          poseVolumetric3DHand(rig, 'poke_flurry', elapsed, 0);
          setTelegraph(rig, h.tx, h.tz, JAB_R, h.subT / aimDur, 0xd96b27);
          if (!h.aimSnd) { h.aimSnd = true; tone(520, 0.08, 'triangle', 0.03, 640); }
        } else if (h.subT < aimDur + 0.18) {
          const p = (h.subT - aimDur) / 0.18;
          const jab = Math.sin(p * Math.PI);
          h.hy = lerp(1.35, 0.14, jab);
          poseVolumetric3DHand(rig, 'poke_flurry', elapsed, jab);
          if (p > 0.35 && !h.didStrike) {
            h.didStrike = true;
            hideTelegraph(rig);
            sfx.swing();
            spawnBurst(h.tx, 0.1, h.tz, 0xe6c68a, 6);
            bunsAndZombies.forEach(b => {
              if (b.state === 'clean' && Math.hypot(b.x - h.tx, b.z - h.tz) < 0.9) corruptBunToZombie(b);
            });
            if (Math.hypot(player.x - h.tx, player.z - h.tz) < JAB_R && player.y < 0.95) {
              const a = Math.atan2(player.z - h.tz, player.x - h.tx);
              hurtPlayer(16, 12, Math.cos(a) * 4.5, Math.sin(a) * 4.5, true);
            }
          }
        } else {
          h.flurryLeft--; h.subT = 0; h.didStrike = false; h.aimSnd = false;
          if (h.flurryLeft <= 0) chooseNextHandMove(h);
        }
      }

      /* --- 3) NISKI ZAMACH (strzałka na deskach), od 09:30 chwyt kleszczowy --- */
      else if (h.phase === 'sweep_wind') {
        const windDur = 0.62 * tele;
        const p = clamp(h.timer / windDur, 0, 1);
        h.hx = lerp(h.hx, h.cx - h.sweepDir * 1.9, clamp(dt * 8.5, 0, 1));
        h.hz = lerp(h.hz, h.tz - 0.25, clamp(dt * 8.5, 0, 1));
        h.hy = lerp(h.hy, 0.22, clamp(dt * 8.5, 0, 1));
        rig.handRoot.rotation.z = h.sweepDir * 0.32;
        poseVolumetric3DHand(rig, 'sweep', elapsed);
        rig.sweepArrow.position.set(h.cx, 0.04, h.tz);
        rig.sweepArrow.rotation.z = h.sweepDir > 0 ? 0 : Math.PI;
        rig.sweepMat.opacity = 0.25 + 0.6 * p;
        if (h.timer >= windDur) { h.phase = 'sweep_go'; h.timer = 0; sfx.roll(); }
      } else if (h.phase === 'sweep_go') {
        const p = clamp(h.timer / 0.52, 0, 1);
        h.hx = lerp(h.cx - h.sweepDir * 2.0, h.cx + h.sweepDir * 2.0, p);
        h.hy = 0.18;
        rig.sweepMat.opacity = 0.8 * (1 - p);
        bunsAndZombies.forEach(b => {
          if (Math.abs(b.x - h.hx) < 0.9 && Math.abs(b.z - h.tz) < 0.95) {
            pushBun(b, h.sweepDir * 5.2 - b.vx * 0.5, 1.8, 0);
            if (b.state === 'clean' && Math.random() < 0.6) corruptBunToZombie(b);
          }
        });
        if (Math.abs(player.x - h.hx) < 0.8 && Math.abs(player.z - h.tz) < 0.75 && player.y < 0.75) {
          hurtPlayer(20, 14, h.sweepDir * 6.0, 2.5, true);
        }
        if (p >= 1) {
          rig.handRoot.rotation.z = 0;
          rig.sweepMat.opacity = 0;
          if (ht.grab) {
            h.phase = 'grab_lunge';
            h.timer = 0;
            h.didStrike = false;
            h.tx = clampHX(h, player.x);
            h.tz = clamp(player.z, -1.5, 1.7);
            tone(300, 0.3, 'sawtooth', 0.03, 200);
          } else chooseNextHandMove(h);
        }
      } else if (h.phase === 'grab_lunge') {
        const aimDur = 0.6 * tele;
        if (h.timer < aimDur) {
          if (h.timer < aimDur * 0.5) {
            h.tx = lerp(h.tx, clampHX(h, player.x), clamp(dt * 5, 0, 1));
            h.tz = lerp(h.tz, clamp(player.z, -1.5, 1.7), clamp(dt * 5, 0, 1));
          }
          h.hx = lerp(h.hx, h.tx, clamp(dt * 9.5, 0, 1));
          h.hz = lerp(h.hz, h.tz - 0.45, clamp(dt * 9.5, 0, 1));
          h.hy = 1.25;
          poseVolumetric3DHand(rig, 'spider', elapsed, 0);
          setTelegraph(rig, h.tx, h.tz, GRAB_R, h.timer / aimDur, 0x6a2a8a);
        } else if (h.timer < aimDur + 0.26) {
          const p = (h.timer - aimDur) / 0.26;
          const pinch = Math.sin(p * Math.PI);
          h.hy = lerp(1.25, 0.15, pinch);
          poseVolumetric3DHand(rig, 'pinch', elapsed, pinch);
          if (p > 0.35 && !h.didStrike) {
            h.didStrike = true;
            hideTelegraph(rig);
            if (Math.hypot(player.x - h.tx, player.z - h.tz) < GRAB_R && player.y < 0.95) {
              if (player.parryTimer > 0 || player.iframes > 0) {
                hurtPlayer(18, 14, 0, 4, true);
              } else if (!player.grabbedBy) {
                player.grabbedBy = h; player.struggle = TUNING.grabStart;
                player.onHand = null; player.onFlap = -1;
                h.phase = 'grab_hold'; h.timer = 0; h.pinInfT = 0.5;
                struggleTitle.textContent = 'PRZYCIŚNIĘTA DŁONIĄ!';
                struggleHint.textContent = 'Wyrywaj się: SPACJA / LPM / J, zanim zarazi sąsiadki!';
                struggleBox.hidden = false; sfx.palmSlam();
              }
            }
          }
        } else {
          chooseNextHandMove(h);
        }
      } else if (h.phase === 'grab_hold') {
        // PRZYCIŚNIĘCIE: dłoń przygniata Kajzerkę do desek (bez obrażeń), a palce ugniatają i zarażają sąsiednie bułki
        const pinDur = TUNING.pinDur * (MOBILE ? 1.15 : 1);
        poseVolumetric3DHand(rig, 'grope', elapsed, 1.0);
        h.hy = lerp(h.hy, 0.6, clamp(dt * 8, 0, 1));
        player.x = h.hx + Math.sin(elapsed * 30) * 0.03;
        player.y = player.baseY;
        player.z = h.hz + 0.42;
        player.squash = 0.6 + Math.max(0, Math.sin(elapsed * 3.4 - 1.9)) * 0.1;
        h.pinInfT = (h.pinInfT || 0) - dt;
        if (h.pinInfT <= 0) {
          h.pinInfT = TUNING.pinInfectEvery;
          let tg = null, bd = TUNING.pinReach;
          for (const b of bunsAndZombies) {
            if (b.state !== 'clean') continue;
            const d = Math.hypot(b.x - player.x, b.z - player.z);
            if (d < bd) { bd = d; tg = b; }
          }
          if (tg && corruptBunToZombie(tg)) { tg.squishT = 0.35; tone(150, 0.2, 'sawtooth', 0.04, 90); }
        }
        if (h.timer >= pinDur) releasePin(h);
      }

      /* --- OGŁUSZONA ŁAPA PO PRZEŁAMANIU POSTAWY --- */
      else if (h.phase === 'staggered') {
        anyClimb = anyClimb || h;
        const stayDur = 4.2;
        h.hy = 0.08;
        poseVolumetric3DHand(rig, 'planted', elapsed);
        if (h.timer > stayDur - 0.75) h.hx += Math.sin(elapsed * 38) * 0.035;
        updateClimbGuides(h, getHandClimbSegment(h), elapsed);
        flaps[h.comp].perchZone.material.opacity = 0.5 + 0.35 * Math.sin(elapsed * 10);

        if (h.timer >= stayDur) {
          rig.climbGuideGroup.visible = false;
          flaps[h.comp].perchZone.material.opacity = 0;
          if (player.onHand === h) { player.onHand = null; player.vy = 3.8; player.vz = 3.5; player.onGround = false; }
          if (player.onFlap === h.comp) player.onFlap = -1;
          chooseNextHandMove(h);
        }
      } else if (h.phase === 'guillotined') {
        rig.climbGuideGroup.visible = false;
        const p = clamp(h.timer / 1.0, 0, 1);
        poseVolumetric3DHand(rig, 'shredded', elapsed);
        h.hy = lerp(0.5, 1.85, p);
        h.hz = lerp(-1.2, -2.6, p);
        rig.babaGroup.position.x = h.cx + Math.sin(elapsed * 38) * 0.25;
        if (p >= 1) {
          flaps[h.comp].targetAngle = -1.26;
          chooseNextHandMove(h);
        }
      }

      // Pozycja łapy i rękaw baby
      if (!['switch', 'retire', 'intro'].includes(h.phase)) h.hx = clampHX(h, h.hx);
      if (h.second) h.ttl -= dt;
      rig.handRoot.position.set(h.hx, h.hy, h.hz);
      updateRigLife(rig, h, dt, elapsed);
      updateArmChain(rig);
    }

    if (player.glued > 0) {
      climbBanner.hidden = false;
      climbBanner.className = 'climb-banner guillotine';
      climbBanner.textContent = 'OPLUTA FLEGMĄ! Stukaj [SPACJA / J], żeby się odkleić, zanim baba wymaca sąsiadki';
    } else if (!bossState.provoked) {
      climbBanner.hidden = false;
      climbBanner.className = 'climb-banner';
      climbBanner.textContent = 'Baba nieśmiało maca bułki i zaraża je starobabem. Uderz łapę [LPM / J], zanim zarazi kolejne!';
    } else if (player.leap) {
      climbBanner.hidden = true;
    } else if (player.onFlap >= 0) {
      climbBanner.hidden = false;
      climbBanner.className = 'climb-banner guillotine';
      climbBanner.textContent = 'Teraz! CIOS [LPM / J] albo SKOK zrzuca klapkę-gilotynę na nadgarstek';
    } else if (player.onHand) {
      climbBanner.hidden = false;
      climbBanner.className = 'climb-banner guillotine';
      climbBanner.textContent = 'Biegnij w górę rękawa [W], na górze skok na klapkę sam się wykona';
    } else if (anyClimb) {
      climbBanner.hidden = false;
      climbBanner.className = 'climb-banner';
      climbBanner.textContent = anyClimb.phase === 'fist_recover'
        ? 'Łapa leży na deskach: wbiegnij po rękawie na klapkę-gilotynę!'
        : 'Postawa przełamana! Wbiegnij po łapie na klapkę-gilotynę!';
    } else {
      climbBanner.hidden = true;
    }
  }

  // koniec przyciśnięcia: baba puszcza Kajzerkę bez obrażeń
  function releasePin(h) {
    player.grabbedBy = null;
    struggleBox.hidden = true;
    player.iframes = 0.8;
    player.vy = 4.2; player.vz = 2.0; player.onGround = false; player.squash = 1.3;
    whisper('Baba puściła Kajzerkę… ale sąsiadki już łapią starobab.');
    chooseNextHandMove(h);
  }


  /* ==================== ZWYCIĘSTWO I EKRAN ROZWOJU POSTACI (DARK SOULS LEVEL UP!) ==================== */
  // Klientka odpędzona: nagroda, +1 Para, dostawa świeżych bułek i po chwili następna klientka (bez przerwy)
  function winBossEncounter() {
    if (!bossState || bossState.defeated) return;
    bossState.defeated = true;
    const defeatedCfg = bossState.cfg;
    player.grabbedBy = null; player.onHand = null; player.onFlap = -1; player.leap = null;
    bossState.hands.forEach(h => { hideTelegraph(h.rig); h.rig.sweepMat.opacity = 0; h.rig.climbGuideGroup.visible = false; if (h.shyTarget) h.shyTarget.held = false; });
    slowMo(1.0, 0.4);
    struggleBox.hidden = true; climbBanner.hidden = true;

    const reward = defeatedCfg.rewardCrumbs;
    player.crumbs += reward;
    babasDriven++;
    player.steamCharges = Math.min(player.maxSteam, player.steamCharges + 1);
    sfx.victory();
    whisper(`${defeatedCfg.defeatWhisper} (+${reward} Okruchów, +1 Para)`);
    showSoulsBanner('KLIENTKA ODPĘDZONA', defeatedCfg.title, false);

    setTimeout(() => {
      if (state !== 'play') return;
      clearBossHands();
      bossHud.hidden = true;
      encounterIdx++;
      nextBabaT = lerp(TUNING.babaGapStart, TUNING.babaGapEnd, shiftHeat());
      // dostawa świeżego pieczywa z góry
      const n = Math.min(TUNING.deliveryBuns, TUNING.maxBuns - bunsAndZombies.length);
      for (let i = 0; i < n; i++) {
        const k = (Math.random() * 3) | 0;
        spawnShelfBun(k, COMP_CX[k] + rand(-1.3, 1.3), rand(-1.2, 1.3), true, false);
      }
      if (n > 0) whisper('Dostawa! Na półkę spadają świeże bułki.');
    }, 2400);
  }

  /* ==================== STEROWANIE I WALKA GRACZA ==================== */
  const keys = {};
  let qJump = false, qRoll = false, qAtk = false, qParry = false, qSteam = false, qSkill = false;

  function tapStruggle(v = TUNING.grabTap) {
    if (!player.grabbedBy) return;
    player.struggle += v;
    camShake = 0.18;
    spawnBurst(player.x, player.y, player.z, 0xebc37a, 4);
    if (player.struggle >= 1.0) {
      const h = player.grabbedBy;
      player.grabbedBy = null;
      struggleBox.hidden = true;
      player.iframes = 0.8;
      player.vy = 4.6; player.vz = 4.4;
      player.onGround = false;
      sfx.roll();
      if (h) chooseNextHandMove(h);
      whisper('Wyrwałaś się spod dłoni!');
    }
  }

  function tapGlue() {
    if (player.glued <= 0) return false;
    player.glued -= TUNING.glueTap;
    spawnBurst(player.x, 0.3, player.z, 0xb6c64a, 4, 1.5);
    noise(0.06, 0.04, 900, 1.5);
    return true;
  }
  window.addEventListener('keydown', e => {
    if (e.repeat) return;
    if (state === 'play' && player.glued > 0 && ['Space', 'ShiftLeft', 'ShiftRight', 'KeyJ', 'KeyK', 'KeyA', 'KeyD', 'KeyW', 'KeyS'].includes(e.code)) {
      keys[e.code] = true; tapGlue(); e.preventDefault(); return;
    }
    if (state === 'trailer') {
      if (['Space', 'Enter', 'Escape'].includes(e.code)) { e.preventDefault(); endTrailer(); }
      return;
    }
    keys[e.code] = true;
    if (player.grabbedBy) {
      if (['Space', 'ShiftLeft', 'ShiftRight', 'KeyJ', 'KeyK', 'KeyA', 'KeyD'].includes(e.code)) {
        tapStruggle(); e.preventDefault();
      }
      return;
    }
    if (e.code === 'Space') { qJump = true; e.preventDefault(); }
    if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') { qRoll = true; e.preventDefault(); }
    if (e.code === 'KeyJ' || e.code === 'KeyZ') { qAtk = true; e.preventDefault(); }
    if (e.code === 'KeyK' || e.code === 'KeyF' || e.code === 'KeyX') { qParry = true; e.preventDefault(); }
    if (e.code === 'KeyQ' || e.code === 'KeyC') { qSteam = true; e.preventDefault(); }
    if (e.code === 'KeyR' || e.code === 'KeyE') { qSkill = true; e.preventDefault(); }
    if (e.code === 'Escape' || e.code === 'KeyP') togglePause();
  });
  window.addEventListener('keyup', e => { keys[e.code] = false; });

  canvas.addEventListener('mousedown', e => {
    if (state !== 'play') return;
    ensureAudio();
    if (player.grabbedBy) { tapStruggle(); return; }
    if (tapGlue()) return;
    if (e.button === 0) qAtk = true;
    if (e.button === 2) qParry = true;
  });
  canvas.addEventListener('contextmenu', e => e.preventDefault());

  const stick = { active: false, id: null, dx: 0, dy: 0 };
  const stickZone = $('stickZone'), stickKnob = $('stickKnob');
  function moveStick(ev) {
    const r = stickZone.getBoundingClientRect();
    const maxR = r.width * 0.42;
    let ox = ev.clientX - (r.left + r.width * 0.5), oy = ev.clientY - (r.top + r.height * 0.5);
    const d = Math.hypot(ox, oy);
    if (d > maxR) { ox = (ox / d) * maxR; oy = (oy / d) * maxR; }
    stick.dx = ox / maxR; stick.dy = oy / maxR;
    stickKnob.style.transform = `translate(${ox}px,${oy}px)`;
  }
  stickZone.addEventListener('pointerdown', e => { ensureAudio(); stick.active = true; stick.id = e.pointerId; stickZone.setPointerCapture(e.pointerId); moveStick(e); });
  stickZone.addEventListener('pointermove', e => { if (stick.active && e.pointerId === stick.id) moveStick(e); });
  const endStick = e => { if (!stick.active || (e && e.pointerId !== stick.id)) return; stick.active = false; stick.dx = 0; stick.dy = 0; stickKnob.style.transform = 'translate(0,0)'; };
  stickZone.addEventListener('pointerup', endStick);
  stickZone.addEventListener('pointercancel', endStick);

  $('btnJump').addEventListener('pointerdown', e => { ensureAudio(); if (tapGlue()) { e.preventDefault(); return; } player.grabbedBy ? tapStruggle() : (qJump = true); e.preventDefault(); });
  $('btnRoll').addEventListener('pointerdown', e => { ensureAudio(); if (tapGlue()) { e.preventDefault(); return; } player.grabbedBy ? tapStruggle() : (qRoll = true); e.preventDefault(); });
  $('btnAtk').addEventListener('pointerdown', e => { ensureAudio(); if (tapGlue()) { e.preventDefault(); return; } player.grabbedBy ? tapStruggle() : (qAtk = true); e.preventDefault(); });
  $('btnParry').addEventListener('pointerdown', e => { ensureAudio(); qParry = true; e.preventDefault(); });
  $('btnSteam').addEventListener('pointerdown', e => { ensureAudio(); qSteam = true; e.preventDefault(); });
  $('btnSkill').addEventListener('pointerdown', e => { ensureAudio(); qSkill = true; e.preventDefault(); });

  function showSlashTrail(strong) {
    slashRing.geometry = TRAIL_GEO;
    slashRingMat.color.setHex(TRAIL_STYLE.color);
    slashRingMat.opacity = strong ? 1 : 0.85;
    slashFade = TRAIL_STYLE.fade;
    const phi = Math.atan2(player.lookZ, player.lookX) + (player.comboStep - 1) * 0.25;
    slashRing.rotation.set(-Math.PI * 0.5, 0, -phi);
    slashRing.position.set(player.x, player.y - 0.02, player.z);
    // chmury mąki wzdłuż łuku
    for (let k = -2; k <= 2; k++) {
      const a = phi + k * 0.45;
      spawnPuff(player.x + Math.cos(a) * 0.95, player.y, player.z + Math.sin(a) * 0.95, 0x5e5a52, 1, 0.1, 0.55, 0.7, 0.25);
    }
    if (strong) spawnBurst(player.x + player.lookX, player.y, player.z + player.lookZ, 0xf7f2e8, 6, 2);
  }

  function performAttack() {
    if (player.leap) return;
    if (player.onFlap >= 0) {
      triggerFlapGuillotine(player.onFlap);
      return;
    }

    const cls = player.cls;
    if (player.stamina < cls.atkCost * 0.75) return;
    player.stamina = Math.max(0, player.stamina - cls.atkCost);
    player.atkTimer = cls.atkDur;
    player.atkCooldown = cls.atkDur + 0.08;
    player.comboStep = (player.comboStep + 1) % 3;
    player.squash = 0.75;

    sfx.swing();
    showSlashTrail(player.comboStep === 2);
    const lunge = 3.4;
    player.vx += player.lookX * lunge;
    player.vz += player.lookZ * lunge;

    const dmgMult = player.comboStep === 2 ? 1.32 : 1.0;
    const reach = cls.atkReach;

    // 1) Rozbujanie wiszących szczypiec (większy zasięg, mocniejszy zamach)
    hangingTongs.forEach(tg => {
      if (Math.hypot(player.x - tg.baseX, player.z - tg.baseZ) < 1.7 && player.y > 0.5) {
        const pushDir = player.lookX >= 0 ? 1 : -1;
        tg.velZ = pushDir * 11;
        sfx.tongsClang();
        spawnSparks(tg.baseX, 1.4, tg.baseZ, 6, 0xfff0c0, 3, 2);
      }
    });

    // 2) Zombie-Bułki
    for (let i = bunsAndZombies.length - 1; i >= 0; i--) {
      const b = bunsAndZombies[i];
      const dx = b.x - player.x, dz = b.z - player.z;
      const d = Math.hypot(dx, dz) || 0.001;
      if (d < reach + 0.35) {
        if (isHostile(b)) damageZombie(b, cls.atkDmg * dmgMult, (dx / d) * 5.8, (dz / d) * 5.8);
        else pushBun(b, (dx / d) * 4.2, 2.4, (dz / d) * 4.2);   // czyste bułki i zwłoki tylko odlatują
      }
    }

    // 3) Łapa 3D (czuły punkt: złoty pierścionek)
    if (bossState && !bossState.defeated) {
      for (const h of bossState.hands) {
        if (!h.rig.handRoot.visible) continue;
        let dRing = 99;
        if (h.rig.ringWorldRef && h.rig.ringGroup.visible) {
          h.rig.ringWorldRef.getWorldPosition(tmpVec3);
          dRing = Math.hypot(player.x - tmpVec3.x, player.z - tmpVec3.z);
        }
        const dPalm = Math.hypot(player.x - h.hx, player.z - (h.hz + 0.35));
        if (h.hy < 1.25 || player.y > 0.75 || player.onHand === h) {
          if (dRing < reach + 0.32) {
            damageBoss(cls.atkDmg * dmgMult, cls.postureDmg * TUNING.ringPostureMult, true, h);
            break;
          } else if (dPalm < reach + 0.65) {
            damageBoss(cls.atkDmg * dmgMult, cls.postureDmg, false, h);
            break;
          }
        }
      }
    }
  }

  // [R] Obłok Mąki: oślepia okulary baby i odpycha Zombie-Bułki
  function performClassSkill() {
    const cls = player.cls;
    if (player.skillCd > 0 || player.stamina < cls.skillCost) return;
    player.stamina -= cls.skillCost;
    player.skillCd = cls.skillCd;
    sfx.steam();
    spawnBurst(player.x, player.y + 0.3, player.z, 0xf7f2e8, 20);
    spawnPuff(player.x, player.y + 0.3, player.z, 0x8a857a, 14, 1.0, 1.1, 1.6, 0.6);
    if (bossState) bossState.blindTimer = 3.6;
    bunsAndZombies.forEach(b => {
      if (isHostile(b) && Math.hypot(b.x - player.x, b.z - player.z) < 2.5) {
        damageZombie(b, 20, (b.x - player.x) * 3, (b.z - player.z) * 3);
      }
    });
    whisper('Obłok Mąki oślepił okulary baby!');
  }

  // Wysokość środka bułki stojącej w danym miejscu (podłoga + 0.36)
  function getStaticFloorHeight(x, z) {
    let h = player.baseY;
    for (const dx of DIV_X) {
      if (Math.abs(x - dx) < 0.34) h = Math.max(h, DIV_H + 0.3);
    }
    for (const bg of baguettes) {
      const c = Math.cos(-bg.rotY), s = Math.sin(-bg.rotY);
      const lx = (x - bg.x) * c - (z - bg.z) * s;
      const lz = (x - bg.x) * s + (z - bg.z) * c;
      if (Math.abs(lx) < bg.halfLen && Math.abs(lz) < bg.radius) h = Math.max(h, bg.topY + 0.3);
    }
    return h;
  }

  function sampleClimbableHandHeight(x, z) {
    if (!bossState) return null;
    for (const h of bossState.hands) {
      if (!isHandClimbable(h)) continue;
      const seg = getHandClimbSegment(h);
      const abx = seg.x1 - seg.x0, abz = seg.z1 - seg.z0;
      const lenSq = abx * abx + abz * abz || 0.001;
      const t = clamp(((x - seg.x0) * abx + (z - seg.z0) * abz) / lenSq, 0, 1);
      const cx = seg.x0 + abx * t, cz = seg.z0 + abz * t;
      const width = lerp(1.28, 1.02, t);
      if (Math.hypot(x - cx, z - cz) <= width) {
        return { hand: h, t, surfY: lerp(seg.y0, seg.y1, t) };
      }
    }
    return null;
  }

  // Filmowy skok z rękawa na krawędź klapki-gilotyny (łuk Béziera, slow-mo, najazd kamery)
  function startFlapLeap(hand) {
    const comp = hand.comp;
    player.leap = { t: 0, dur: 0.5, comp, x0: player.x, y0: player.y, z0: player.z, x1: COMP_CX[comp], y1: 2.46, z1: -1.35 };
    player.onHand = null; player.onGround = false;
    player.vx = player.vy = player.vz = 0;
    player.squash = 1.35;
    slowMo(0.55, 0.55);
    focusCamera(COMP_CX[comp] * 0.6, 8.0, COMP_CX[comp] * 0.8, 1.6, -1.2, 0.9);
    sfx.whoosh();
  }

  function updatePlayer(dt, elapsed) {
    const cls = player.cls;

    if (player.grabbedBy) {
      player.struggle = Math.max(0, player.struggle - dt * TUNING.grabDecay);
      struggleI.style.width = `${clamp(player.struggle * 100, 5, 100).toFixed(0)}%`;
      qJump = qRoll = qAtk = qParry = qSteam = qSkill = false;
      heroRoot.position.set(player.x, player.y, player.z);
      const sq = player.squash; heroRoot.scale.set(1 / Math.sqrt(sq), sq, 1 / Math.sqrt(sq));
      heroShadow.position.set(player.x, 0.015, player.z);
      return;
    }

    // OPLUTA FLEGMĄ: przyklejona do desek, bez obrażeń; trzeba się odkleić stukaniem
    if (player.glued > 0) {
      player.glued -= dt;
      player.iframes = Math.max(0, player.iframes - dt);
      qJump = qRoll = qAtk = qParry = qSteam = qSkill = false;
      player.vx = player.vz = 0; player.vy = 0;
      player.y = Math.max(player.baseY, player.y - dt * 4);
      player.squash = 0.78 + Math.sin(elapsed * 9) * 0.04;
      const sq = player.squash;
      heroRoot.position.set(player.x, player.y, player.z);
      heroRoot.scale.set(1 / Math.sqrt(sq), sq, 1 / Math.sqrt(sq));
      gooMesh.visible = true;
      gooMesh.position.set(player.x, player.y - 0.12, player.z);
      gooMesh.scale.set(1.1 + Math.sin(elapsed * 5) * 0.04, 0.55, 1.1);
      setHeroEyesFor(0, 0.02, true, false, 0.08);
      if (player.glued <= 0) {
        gooMesh.visible = false;
        noise(0.2, 0.08, 700, 1.2);
        player.vy = 3.5; player.onGround = false; player.squash = 1.3;
        spawnBurst(player.x, 0.3, player.z, 0xb6c64a, 10, 2);
      }
      return;
    }
    gooMesh.visible = false;

    player.iframes = Math.max(0, player.iframes - dt);
    player.atkTimer = Math.max(0, player.atkTimer - dt);
    player.atkCooldown = Math.max(0, player.atkCooldown - dt);
    player.parryTimer = Math.max(0, player.parryTimer - dt);
    player.parryCooldown = Math.max(0, player.parryCooldown - dt);
    player.skillCd = Math.max(0, player.skillCd - dt);
    player.steamAnim = Math.max(0, player.steamAnim - dt);
    player.hurtEyes = Math.max(0, player.hurtEyes - dt);

    if (qJump) { player.jumpBuf = TUNING.jumpBuffer; qJump = false; }
    player.jumpBuf = Math.max(0, player.jumpBuf - dt);
    if (player.onGround || player.onHand) player.coyote = TUNING.coyoteTime;
    else player.coyote = Math.max(0, player.coyote - dt);

    if (player.rollTimer <= 0 && player.atkTimer <= 0 && player.parryTimer <= 0) {
      const regen = TUNING.staminaRegen;
      player.stamina = Math.min(player.maxStamina, player.stamina + regen * dt);
    }

    if (player.rotActiveTimer > 0) {
      player.rotActiveTimer -= dt;
      player.rot = (player.rotActiveTimer / TUNING.rotActiveDur) * 100;
      player.hp = Math.max(0, player.hp - TUNING.rotActiveDps * dt);
      vignette.classList.add('rot');
      if (player.hp <= 0) { triggerGameOver(false); return; }
      if (player.rotActiveTimer <= 0) { player.rot = 0; vignette.classList.remove('rot'); }
    } else {
      player.rot = Math.max(0, player.rot - TUNING.rotDecay * dt);
      vignette.classList.remove('rot');
    }

    if (qSteam) {
      qSteam = false;
      if (player.steamCharges > 0 && (player.hp < player.maxHp || player.rot > 0 || player.rotActiveTimer > 0)) {
        player.steamCharges--;
        const healAmt = TUNING.steamHeal;
        player.hp = Math.min(player.maxHp, player.hp + healAmt);
        player.rot = 0; player.rotActiveTimer = 0;
        player.steamAnim = 0.4;
        sfx.steam();
        spawnBurst(player.x, player.y + 0.25, player.z, 0xffe8b0, 12);
        spawnPuff(player.x, player.y + 0.2, player.z, 0x6a6660, 10, 0.4, 0.6, 1.1, 1.0);
        popText(player.x, player.y + 1.0, player.z, '+' + healAmt, 'heal');
        whisper(`Gorąca para (+${healAmt} Chrupkości)!`);
      }
    }
    if (qSkill) { qSkill = false; performClassSkill(); }
    if (qParry) {
      qParry = false;
      if (player.parryCooldown <= 0 && player.stamina >= 14) {
        player.stamina -= 14;
        player.parryTimer = cls.parryWin + TUNING.parryBonus;
        player.parryCooldown = 0.55;
        player.squash = 0.82;
        tone(380, 0.08, 'triangle', 0.05, 520);
      }
    }

    if (player.leap) {
      // FILMOWY SKOK NA KLAPKĘ
      const L = player.leap;
      L.t += dt;
      const u = clamp(L.t / L.dur, 0, 1);
      const cxm = (L.x0 + L.x1) * 0.5, cym = Math.max(L.y0, L.y1) + 1.3, czm = (L.z0 + L.z1) * 0.5 + 0.5;
      const a = (1 - u) * (1 - u), b = 2 * (1 - u) * u, c = u * u;
      player.x = a * L.x0 + b * cxm + c * L.x1;
      player.y = a * L.y0 + b * cym + c * L.y1;
      player.z = a * L.z0 + b * czm + c * L.z1;
      player.squash = u < 0.5 ? 1.3 : 0.85;
      player.rollRotX -= dt * 14;
      if (Math.random() < dt * 30) spawnPuff(player.x, player.y, player.z, 0x4a3a28, 1, 0.05, 0.3, 0.4, 0);
      qAtk = false;
      if (u >= 1) {
        player.leap = null;
        player.onFlap = L.comp;
        player.vx = player.vy = player.vz = 0;
        player.squash = 0.6;
        sfx.land(1);
        spawnSparks(player.x, player.y - 0.2, player.z, 6, 0xffe08a, 2, 2);
        whisper('Na krawędzi klapki! Uderz [LPM / J], by zrzucić gilotynę.');
      }
    } else if (player.onFlap >= 0) {
      const f = flaps[player.onFlap];
      player.x = lerp(player.x, f.cx, clamp(dt * 10, 0, 1));
      player.y = 2.46 + Math.sin(elapsed * 14) * 0.04;
      player.z = -1.35;
      if (qAtk || player.jumpBuf > 0) {
        qAtk = false; player.jumpBuf = 0;
        triggerFlapGuillotine(player.onFlap);
      }
    } else {
      let ix = 0, iz = 0;
      if (keys['ArrowLeft'] || keys['KeyA']) ix -= 1;
      if (keys['ArrowRight'] || keys['KeyD']) ix += 1;
      if (keys['ArrowUp'] || keys['KeyW']) iz -= 1;
      if (keys['ArrowDown'] || keys['KeyS']) iz += 1;
      if (stick.active) { ix += stick.dx; iz += stick.dy; }

      const len = Math.hypot(ix, iz);
      if (len > 1) { ix /= len; iz /= len; }
      if (len > 0.12) {
        player.lookX = ix / Math.max(1, len);
        player.lookZ = iz / Math.max(1, len);
      }

      const rollCost = cls.rollCost;
      if (qRoll && player.rollTimer <= 0 && player.stamina >= rollCost) {
        player.stamina -= rollCost;
        player.rollTimer = TUNING.rollDur;
        player.iframes = Math.max(player.iframes, cls.rollIframes);
        const dl = Math.hypot(player.lookX, player.lookZ) || 1;
        player.rollDX = player.lookX / dl;
        player.rollDZ = player.lookZ / dl;
        player.onHand = null;
        player.squash = 0.62;
        sfx.roll();
        spawnPuff(player.x, 0.2, player.z, 0x4a4036, 4, 0.25, 0.4, 0.5, 0.2);
      }
      qRoll = false;

      if (qAtk && player.atkCooldown <= 0) performAttack();
      qAtk = false;

      if (player.rollTimer > 0) {
        player.rollTimer -= dt;
        player.vx = player.rollDX * cls.rollSpd;
        player.vz = player.rollDZ * cls.rollSpd;
      } else if (player.atkTimer <= 0) {
        const spd = cls.speed * (player.steamAnim > 0 ? 0.4 : 1) * (player.slow || 1);
        player.vx = lerp(player.vx, ix * spd, clamp(dt * 14, 0, 1));
        player.vz = lerp(player.vz, iz * spd, clamp(dt * 14, 0, 1));
      }

      // SKOK: bufor (wciśnięty chwilę przed lądowaniem) + coyote time (chwilę po zejściu z krawędzi)
      if (player.jumpBuf > 0 && (player.onGround || player.onHand || player.coyote > 0)) {
        player.jumpBuf = 0; player.coyote = 0;
        const hand = player.onHand;
        if (hand && player.y > 1.05) {
          startFlapLeap(hand);
        } else {
          player.vy = 7.7;
          sfx.jump();
          player.onGround = false;
          player.onHand = null;
          player.squash = 1.3;
          if (player.y < 0.6) spawnPuff(player.x, 0.12, player.z, 0x3e362e, 3, 0.2, 0.35, 0.45, 0.1);
        }
      }

      // Wbieganie po rękawie: W albo wychylenie w stronę klapki
      if (player.onHand && !player.leap) {
        const seg = getHandClimbSegment(player.onHand);
        const dxArm = seg.x1 - player.x, dzArm = seg.z1 - player.z;
        const dArm = Math.hypot(dxArm, dzArm) || 1;
        const along = (ix * dxArm + iz * dzArm) / dArm;
        if (iz < -0.15 || along > 0.4) {
          player.vx = lerp(player.vx, (dxArm / dArm) * cls.speed * 1.25, clamp(dt * 10, 0, 1));
          player.vz = lerp(player.vz, (dzArm / dArm) * cls.speed * 1.25, clamp(dt * 10, 0, 1));
          if (Math.random() < dt * 8) spawnPuff(player.x, player.y - 0.2, player.z, 0x3a3028, 1, 0.1, 0.25, 0.3, 0.1);
        }
      }

      if (!player.leap) {
        player.vy -= TUNING.gravity * dt;

        let nx = player.x + player.vx * dt;
        for (const dx of DIV_X) {
          if (Math.abs(nx - dx) < 0.46 && player.y < DIV_H + 0.14) {
            nx = player.x < dx ? dx - 0.46 : dx + 0.46;
            player.vx = 0;
          }
        }

        player.x = clamp(nx, STAGE_MIN_X + 0.35, STAGE_MAX_X - 0.25);
        player.z = clamp(player.z + player.vz * dt, -TRAY_HALF_D + 0.42, TRAY_HALF_D - 0.42);
        player.y += player.vy * dt;
        if (!player.onGround) player.airVy = Math.min(player.airVy, player.vy);

        const wasGround = player.onGround;
        const handSample = sampleClimbableHandHeight(player.x, player.z);
        const baseFloor = getStaticFloorHeight(player.x, player.z);

        if (handSample && player.vy <= 0.8 && player.y >= handSample.surfY - 0.5 && player.y <= handSample.surfY + 0.58) {
          player.y = handSample.surfY;
          player.vy = 0;
          player.onGround = true;
          player.onHand = handSample.hand;
          if (!wasGround) landFx(0x5a4436);
          if (handSample.t > 0.86) startFlapLeap(handSample.hand);
        } else {
          player.onHand = null;
          if (player.y <= baseFloor) {
            player.y = baseFloor;
            player.vy = 0;
            if (!wasGround) landFx(0x4a3e32);
            player.onGround = true;
          } else {
            player.onGround = false;
          }
        }
      }
    }

    // ===== Wygląd bułki: squash & stretch, oczka, smuga =====
    let sqTarget = 1;
    if (!player.onGround && player.onFlap < 0 && !player.leap) sqTarget = 1 + clamp(player.vy * 0.025, -0.12, 0.18);
    player.squash = lerp(player.squash, sqTarget, clamp(dt * 13, 0, 1));
    player.rollRotZ -= player.vx * dt * 1.4;
    player.rollRotX += player.vz * dt * 1.4;
    heroVisual.group.rotation.set(player.rollRotX, 0, player.rollRotZ);
    player.lean = lerp(player.lean, player.atkTimer > 0 ? 0.28 : 0, clamp(dt * 18, 0, 1));
    heroRoot.rotation.set(player.lookZ * player.lean, 0, -player.lookX * player.lean);

    heroRoot.position.set(player.x, player.y, player.z);
    const sx = 1 / Math.sqrt(player.squash);
    heroRoot.scale.set(sx, player.squash, sx);

    if (slashRingMat.opacity > 0) {
      slashRingMat.opacity = Math.max(0, slashRingMat.opacity - dt * slashFade);
      slashRing.position.x = player.x; slashRing.position.z = player.z;
    }
    parryShieldMat.opacity = player.parryTimer > 0 ? 0.62 : 0.0;
    parryShield.visible = parryShieldMat.opacity > 0;
    parryShield.rotation.y += dt * 6;

    const rotTint = clamp(player.rot / 100, 0, 1);
    const ifrBlink = player.iframes > 0 && ((elapsed * 22) | 0) % 2 === 0;
    if (heroVisual.bodyMat) {
      heroVisual.bodyMat.emissive.setRGB(
        ifrBlink ? 0.22 : 0.02 * rotTint,
        ifrBlink ? 0.18 : 0.18 * rotTint,
        ifrBlink ? 0.08 : 0
      );
    }

    // oczka: mruganie, źrenice śledzą najbliższą łapę, szeroko otwarte po trafieniu i przy niskim HP
    player.blinkT -= dt;
    if (player.blinkT <= 0) { player.blinkT = rand(2.2, 4.5); player.blink = 0.14; }
    player.blink = Math.max(0, player.blink - dt);
    const lidAmt = player.blink > 0 ? Math.sin((player.blink / 0.14) * Math.PI) : (player.atkTimer > 0 ? 0.45 : 0.08);
    const scared = player.hurtEyes > 0 || player.hp < player.maxHp * 0.3;
    eyesGroup.rotation.y = Math.atan2(player.lookX, Math.max(0.25, player.lookZ)) * 0.45;
    const nh = bossState && !bossState.defeated ? nearestHand(player.x, player.z) : null;
    let lookPX = 0, lookPY = 0;
    if (nh && nh.rig.handRoot.visible) {
      const dx = nh.hx - player.x, dy = nh.hy - player.y, dz = nh.hz - player.z;
      const d = Math.hypot(dx, dy, dz) || 1;
      lookPX = clamp(dx / d, -1, 1) * 0.035; lookPY = clamp(dy / d, -1, 1) * 0.03 + clamp(-dz / d, 0, 1) * 0.02;
    }
    heroEyes.forEach(e => {
      e.brow.rotation.z = (player.atkTimer > 0 || player.parryTimer > 0) ? e.side * 0.42 : (scared ? -e.side * 0.4 : e.side * 0.06);
      e.brow.position.y = scared ? 0.17 : 0.148;
      const lid = scared ? Math.max(0, lidAmt - 0.08) : lidAmt;
      e.lid.scale.y = Math.max(0.05, lid * 1.1);
      e.lid.position.y = lerp(0.125, 0.0, lid);
      const ws = scared ? 1.18 : 1;
      e.white.scale.set(ws, 1.08 * ws, 0.76);
      e.pupil.scale.setScalar(scared ? 0.7 : 1);
      e.pupil.position.set(lookPX, lookPY, 0.08);
    });

    const fH = getStaticFloorHeight(player.x, player.z);
    const shadowY = player.onHand ? player.y - 0.34 : fH - player.baseY + 0.015;
    heroShadow.position.set(player.x, shadowY, player.z);
    heroShadow.scale.setScalar(clamp(1 - (player.y - fH) * 0.25, 0.3, 1));
  }

  function landFx(col) {
    const impact = clamp(-player.airVy / 12, 0, 1);
    player.squash = Math.min(player.squash, 1 - 0.18 - impact * 0.32);
    if (impact > 0.3) spawnPuff(player.x, player.y - 0.25, player.z, col, 2 + ((impact * 4) | 0), 0.25, 0.4, 0.5, 0.15);
    sfx.land(impact);
    player.airVy = 0;
  }

  /* ==================== FIZYKA BUŁEK (RAGDOLL): ZDERZENIA, TOCZENIE, GÓRKI, PRZEPYCHANIE ==================== */
  const BUN_R = 0.4;
  function isHostile(b) { return b.state === 'incubating' || b.state === 'zombie'; }
  function pushBun(b, vx, vy, vz) { b.vx += vx; b.vy += vy; b.vz += vz; b.sleep = false; }
  function bunGround() { return 0.32; }
  const _rq = new THREE.Quaternion(), _rax = new THREE.Vector3(), _upQ = new THREE.Quaternion(), _eul = new THREE.Euler();

  function updateZombiesAndProjectiles(dt, elapsed) {
    // Żetony agresji: najwyżej N zombie gryzie naraz, reszta krąży w odległości
    const ht = HT();
    const awake = bunsAndZombies.filter(b => b.state === 'zombie');
    awake.forEach(b => { b.dist = Math.hypot(player.x - b.x, player.z - b.z); });
    awake.sort((a, b) => a.dist - b.dist);
    awake.forEach((b, i) => { b.aggro = i < TUNING.zombieMaxAggro; });

    // 1) AI i siły
    for (let i = 0; i < bunsAndZombies.length; i++) {
      const b = bunsAndZombies[i];
      b.flash = Math.max(0, b.flash - dt);
      b.hopT = Math.max(0, b.hopT - dt);
      b.spreadT = Math.max(0, (b.spreadT || 0) - dt);

      if (b.state === 'incubating') {
        b.timer += dt;
        b.shiver = 0.035 * (b.timer / TUNING.zombieIncubate);
        if (b.timer >= TUNING.zombieIncubate) {
          b.state = 'zombie';
          b.zEyes.visible = true;
          b.shiver = 0;
          pushBun(b, 0, 3.2, 0);          // wstaje podskokiem
          sfx.zombieRise();
          spawnPuff(b.x, 0.4, b.z, 0x3a4a1a, 3, 0.2, 0.5, 0.6, 0.3);
        }
      } else if (b.state === 'zombie') {
        b.sleep = false;
        b.atkCd = Math.max(0, b.atkCd - dt);
        const dx = player.x - b.x, dz = player.z - b.z;
        const d = Math.hypot(dx, dz) || 0.001;
        const zSpd = ht.zSpeed * (b.bloater ? 0.75 : 1);
        let tx = dx / d, tz = dz / d, push = 1;
        if (!b.aggro) {
          b.orbit += dt * 0.6;
          const ox = player.x + Math.cos(b.orbit) * 2.2 - b.x, oz = player.z + Math.sin(b.orbit) * 2.2 - b.z;
          const od = Math.hypot(ox, oz) || 1;
          tx = ox / od; tz = oz / od; push = Math.min(1, od) * 0.7;
        }
        if (b.windup > 0) {
          b.windup -= dt;
          b.zEyes.children.forEach(e => { e.material = ZEYE_ANGRY_MAT; });
          b.crouch = 0.7;
          if (b.windup <= 0) {
            b.zEyes.children.forEach(e => { e.material = b.eyeMat; });
            b.crouch = 1;
            b.atkCd = TUNING.zombieAtkCd;
            pushBun(b, tx * 5, 2.2, tz * 5);   // skok z zębami
            if (d < 1.0 && player.y < 0.85 && !player.onHand && player.onFlap < 0 && !player.leap) {
              hurtPlayer(b.bloater ? TUNING.bloaterBite : TUNING.zombieBite, b.bloater ? TUNING.bloaterRot : TUNING.zombieRot, (dx / d) * 3.6, (dz / d) * 3.6, true);
            }
          }
        } else if (b.grounded) {
          b.vx += tx * zSpd * dt * 7 * push;
          b.vz += tz * zSpd * dt * 7 * push;
          // podskoki kuśtykającego gniota (fizyczne, nie animacja)
          if (b.hopT <= 0 && Math.hypot(b.vx, b.vz) > 0.25) { b.vy = 2.3; b.hopT = rand(0.3, 0.42); }
          if (b.aggro && d < 0.95 && player.y < 0.85 && b.atkCd <= 0 && !player.onHand && player.onFlap < 0) {
            b.windup = TUNING.zombieWindup;
            tone(140, 0.2, 'sawtooth', 0.03, 220);
          }
        }
        b.yaw = Math.atan2(dx, dz);
        b.mesh.material = b.flash > 0 ? BUN_FLASH_MAT : (b.bloater ? BUN_BLOATER_MAT : BUN_ZOMBIE_MAT);
      } else if (b.state === 'corpse') {
        b.ttl -= dt;
      }
    }

    // 2) całkowanie: grawitacja, podłoga, tarcie, ścianki
    for (const b of bunsAndZombies) {
      if (b.sleep) continue;
      b.vy -= 18 * dt;
      b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt;
      const gy = bunGround(b.x);
      if (b.y <= gy) {
        if (b.vy < -3.5) { sfx.breadThud(); spawnPuff(b.x, 0.12, b.z, 0x3e362e, 2, 0.2, 0.35, 0.4, 0.1); }
        b.y = gy;
        b.vy = b.vy < -2.5 ? -b.vy * 0.3 : 0;
        b.grounded = true;
      } else b.grounded = b.y < gy + 0.03;
      const fr = b.grounded ? (b.state === 'zombie' ? 5.5 : 1.8) : 0.15;
      const k = Math.exp(-fr * dt);
      b.vx *= k; b.vz *= k;
      // bułka zostaje w swojej gablotce: przegrody są dla niej ścianą
      const minX = compMinX(b.comp, 0.36), maxX = compMaxX(b.comp, 0.36);
      if (b.x < minX) { b.x = minX; b.vx = Math.abs(b.vx) * 0.4; }
      if (b.x > maxX) { b.x = maxX; b.vx = -Math.abs(b.vx) * 0.4; }
      const zl = TRAY_HALF_D - 0.45;
      if (b.z < -zl) { b.z = -zl; b.vz = Math.abs(b.vz) * 0.4; }
      if (b.z > zl) { b.z = zl; b.vz = -Math.abs(b.vz) * 0.4; }
      // zasypia, gdy leży spokojnie
      if (b.state === 'clean' && b.grounded && Math.abs(b.vx) + Math.abs(b.vz) < 0.04 && Math.abs(b.vy) < 0.05) b.sleep = true;
    }

    // 3) zderzenia bułka-bułka (kule), dwa przebiegi
    const n = bunsAndZombies.length, D = BUN_R * 2;
    for (let it = 0; it < 2; it++) {
      for (let i = 0; i < n; i++) {
        const a = bunsAndZombies[i];
        for (let j = i + 1; j < n; j++) {
          const c = bunsAndZombies[j];
          if (a.sleep && c.sleep) continue;
          const dx = c.x - a.x, dy = c.y - a.y, dz = c.z - a.z;
          const d2 = dx * dx + dy * dy + dz * dz;
          if (d2 >= D * D || d2 < 1e-6) continue;
          const d = Math.sqrt(d2), nx = dx / d, ny = dy / d, nz = dz / d, ov = D - d;
          const rv = (c.vx - a.vx) * nx + (c.vy - a.vy) * ny + (c.vz - a.vz) * nz;
          if (rv < -0.6) { a.sleep = false; c.sleep = false; }
          if (it === 0) {
            const z = a.state === 'zombie' && c.state === 'clean' ? a : (c.state === 'zombie' && a.state === 'clean' ? c : null);
            if (z && z.spreadT <= 0 && bossState && bossState.provoked) {
              z.spreadT = TUNING.spreadCd;
              corruptBunToZombie(z === a ? c : a);
            }
          }
          const wa = a.sleep ? 0 : (c.sleep ? 1 : 0.5), wc = 1 - wa;
          a.x -= nx * ov * wa; a.y -= ny * ov * wa; a.z -= nz * ov * wa;
          c.x += nx * ov * wc; c.y += ny * ov * wc; c.z += nz * ov * wc;
          if (rv < 0) {
            const imp = -(1 + 0.25) * rv * 0.5;
            if (!a.sleep) { a.vx -= imp * nx; a.vy -= imp * ny; a.vz -= imp * nz; }
            if (!c.sleep) { c.vx += imp * nx; c.vy += imp * ny; c.vz += imp * nz; }
          }
        }
      }
    }
    // po zderzeniach jeszcze raz pilnujemy przegród
    for (const b of bunsAndZombies) {
      if (b.sleep) continue;
      b.x = clamp(b.x, compMinX(b.comp, 0.36), compMaxX(b.comp, 0.36));
    }
    // górka traci podporę: śpiąca bułka w powietrzu budzi się i spada
    for (const b of bunsAndZombies) {
      if (!b.sleep || b.y < bunGround(b.x) + 0.08) continue;
      const supported = bunsAndZombies.some(o => o !== b && o.y < b.y - 0.15 && Math.hypot(o.x - b.x, o.y - b.y, o.z - b.z) < D + 0.06);
      if (!supported) { b.sleep = false; b.vx += rand(-0.3, 0.3); b.vz += rand(-0.3, 0.3); }
    }

    // 4) Kajzerka przepycha bułki, łapa rozgarnia je palcami
    if (state === 'play' && !player.grabbedBy && !player.leap) {
      const pv = Math.hypot(player.vx, player.vz);
      for (const b of bunsAndZombies) {
        const dx = b.x - player.x, dy = b.y - player.y, dz = b.z - player.z;
        const d = Math.hypot(dx, dy, dz);
        if (d < 0.84 && d > 0.001) {
          const nx = dx / d, ny = dy / d, nz = dz / d, ov = 0.84 - d;
          b.x += nx * ov * 0.85; b.z += nz * ov * 0.85; b.y += Math.max(0, ny) * ov * 0.5;
          const along = Math.max(0, (player.vx * nx + player.vz * nz));
          pushBun(b, nx * (along * 0.9 + 0.5), Math.max(0, ny) * 1.2 + (player.rollTimer > 0 ? 1.6 : 0), nz * (along * 0.9 + 0.5));
          player.vx *= 0.985; player.vz *= 0.985;
          if (pv > 3 && Math.random() < 0.08) sfx.breadThud();
        }
      }
    }
    if (bossState && !bossState.defeated) {
      for (const h of bossState.hands) {
        if (!h.rig.handRoot.visible || h.hy > 1.35) continue;
        const zones = [[h.hx, h.hy + 0.2, h.hz + 0.25, 0.62], [h.hx, h.hy + 0.05, h.hz + 1.05, 0.5]];
        for (const b of bunsAndZombies) {
          if (b.held) continue;
          for (const [zx, zy, zz, zr] of zones) {
            const dx = b.x - zx, dy = b.y - zy, dz = b.z - zz, d = Math.hypot(dx, dy, dz), R = zr + BUN_R;
            if (d < R && d > 0.001) {
              const ov = R - d;
              b.x += dx / d * ov; b.z += dz / d * ov;
              const gentle = h.phase === 'shy' ? 0.35 : 1.6;
              pushBun(b, dx / d * gentle, 0.4 * gentle, dz / d * gentle);
              // sam dotyk babiej łapy zaraża starobabem
              if (b.state === 'clean' && h.phase !== 'switch' && h.phase !== 'retire' && corruptBunToZombie(b) && !bossState.provoked) bossState.victims++;
            }
          }
        }
      }
    }

    // 5) wygląd: toczenie, koziołki, wstawanie zombie, ugniatanie pod palcami
    for (let i = bunsAndZombies.length - 1; i >= 0; i--) {
      const b = bunsAndZombies[i];
      if (b.state === 'corpse' && b.ttl <= 0) { worldGroup.remove(b.root); bunsAndZombies.splice(i, 1); continue; }
      const sp = Math.hypot(b.vx, b.vz);
      const rolls = b.state === 'clean' || b.state === 'corpse' || b.state === 'incubating' || !b.grounded;
      if (!b.sleep && rolls && sp > 0.02) {
        _rax.set(b.vz, 0, -b.vx).normalize();
        _rq.setFromAxisAngle(_rax, sp * dt / BUN_R);
        b.mesh.quaternion.premultiply(_rq);
      }
      if (!b.grounded && b.spin) { _rax.set(1, 0, 0); _rq.setFromAxisAngle(_rax, b.spin * dt); b.mesh.quaternion.premultiply(_rq); }
      if (b.state === 'zombie' && b.grounded) {
        // zombie podnosi się na „nogi” i patrzy na Kajzerkę
        _eul.set(0, b.yaw || 0, 0);
        _upQ.setFromEuler(_eul);
        b.mesh.quaternion.slerp(_upQ, clamp(dt * 7, 0, 1));
        b.zEyes.rotation.y = b.yaw || 0;
      }
      if (b.grounded) b.spin = 0;
      // ugniatanie: spłaszczenie całej bułki pod naciskiem palców
      b.squish = lerp(b.squish, b.squishT, clamp(dt * 12, 0, 1));
      b.squishT = lerp(b.squishT, 0, clamp(dt * 3, 0, 1));
      const sq = b.squish * (b.crouch !== undefined && b.crouch < 1 ? 1 : 1);
      const cr = b.crouch !== undefined ? b.crouch : 1;
      let fade = 1;
      if (b.state === 'corpse' && b.ttl < 0.6) fade = Math.max(0.01, b.ttl / 0.6);
      b.root.scale.set((1 + sq * 0.2) * fade, (1 - sq * 0.32) * cr * fade, (1 + sq * 0.2) * fade);
      const shv = b.shiver ? Math.sin(elapsed * 32 + i) * b.shiver : 0;
      b.root.position.set(b.x + shv, b.y - sq * 0.08, b.z);
    }

    flaps.forEach(f => {
      f.angle = lerp(f.angle, f.targetAngle, clamp(dt * 13, 0, 1));
      f.pivot.rotation.x = f.angle;
    });
  }

  /* ==================== HUD, START I PĘTLA GŁÓWNA ==================== */
  let state = 'title';
  let elapsed = 0;
  let camShake = 0, camX = 0.4, camY = 3.55, camZ = 9.05, camLX = 0.34, camLY = 0.96, camLZ = -0.55;
  let debugGod = false;

  /* ==================== ZWIASTUN: WYMACANA ŻONA I POCZĄTEK RUCHU OPORU ==================== */
  const TRAILER_KEY = 'szlam-gry:bulki-w-markecie:zwiastun-widziany';
  const cineCap = $('cineCap'), cineTitle = $('cineTitle');
  const TR_CX = COMP_CX[1];
  const TR_HERO = { x: TR_CX - 0.6, z: 0.75 };
  const TR_WIFE = { x: TR_CX + 0.5, z: 0.75 };

  // Żona Kajzerki: mniejsza, jaśniejsza kajzerka z rzęsami, kokardką i ustami
  const wife = (() => {
    const g = new THREE.Group();
    const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, color: 0xffe9d6 });
    const body = new THREE.Mesh(buildKaiserGeo(0.42), mat);
    body.castShadow = true; body.receiveShadow = true;
    g.add(body);
    const dnaMat = new THREE.MeshStandardMaterial({ map: DNA_TEX_ALPHA, transparent: true, opacity: 0, depthWrite: false, roughness: 0.7 });
    const dna = new THREE.Mesh(buildKaiserGeo(0.428), dnaMat);   // skorupa z „babim DNA”, wyłania się przy macaniu
    g.add(dna);
    const lashGeo = new THREE.BoxGeometry(0.012, 0.07, 0.01);
    const wifeEyeMat = new THREE.MeshStandardMaterial({ color: 0xf7f2e8, roughness: 0.14 });
    const eyes = [-1, 1].map(side => {
      const w = new THREE.Group();
      w.position.set(side * 0.14, 0.1, 0.35);
      const white = new THREE.Mesh(EYE_GEO, wifeEyeMat);
      white.scale.set(0.85, 0.95, 0.7);
      const pupil = new THREE.Mesh(PUPIL_GEO, pupilMat);
      pupil.position.z = 0.07; pupil.scale.setScalar(0.85);
      w.add(white, pupil);
      for (let k = -1; k <= 1; k++) {
        const l = new THREE.Mesh(lashGeo, lidMat);
        l.position.set(k * 0.045 + side * 0.015, 0.12, 0.04);
        l.rotation.z = -k * 0.45 - side * 0.15;
        w.add(l);
      }
      g.add(w);
      return { w, white, pupil };
    });
    const bowMat = new THREE.MeshStandardMaterial({ color: 0xc0283a, roughness: 0.4 });
    const bow = new THREE.Group();
    bow.position.set(-0.2, 0.3, 0.12); bow.rotation.z = 0.35;
    const bowCone = new THREE.ConeGeometry(0.09, 0.18, 10);
    [-1, 1].forEach(s => { const c = new THREE.Mesh(bowCone, bowMat); c.rotation.z = s * Math.PI * 0.5; c.position.x = s * 0.09; bow.add(c); });
    bow.add(new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 8), bowMat));
    g.add(bow);
    const lips = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.015, 6, 12, Math.PI), bowMat);
    lips.position.set(0, -0.05, 0.39); lips.rotation.z = Math.PI;
    g.add(lips);
    const shadow = new THREE.Mesh(BLOB_SHADOW_GEO, BLOB_SHADOW_MAT);
    shadow.rotation.x = -Math.PI * 0.5; shadow.scale.setScalar(0.75);
    scene.add(shadow);
    g.visible = false; shadow.visible = false;
    scene.add(g);
    return { g, mat, dnaMat, eyes, wifeEyeMat, shadow };
  })();
  const WIFE_COL = new THREE.Color(0xffe9d6), WIFE_GROPED = new THREE.Color(0x9aa86a);

  const trailer = { t: 0, rig: null, onEnd: null, cap: '', hp: 0, beat: 0, rotPuff: 0, sfxDone: {} };
  const TR_CAPS = [
    [0.4, 2.3, 'Siódma rano. Dział pieczywa luzem.'],
    [2.5, 4.5, 'Kajzerka i jej żona przeleżały razem całą noc na drewnianej półce.'],
    [4.8, 6.6, 'Wtedy krata poszła w górę i przyszła ona.'],
    [6.8, 8.2, 'Starsza pani w berecie.'],
    [8.4, 10.2, 'Najpierw nieśmiało. Dotyka jedną bułkę, potem drugą.'],
    [10.4, 12.1, '„Maca bułki w markecie. Brudne, chciwe paluchy niszczą piękno bez skruchy.”'],
    [12.2, 13.9, '„To jest jak graffiti na blokach, wymieszane z gównem babie DNA.”'],
    [14.0, 15.5, 'Kajzerka nie będzie patrzeć, jak inne padają ofiarami bakterii starobabu.'],
    [15.7, 17.4, 'Żona już nigdy nie będzie taka chrupka jak dawniej. Czas na ruch oporu.']
  ];
  const TR_END = 21.0;
  // szturchnięcia nieśmiałego macania (czas, siła, cel): najpierw sąsiednie bułki, potem żona
  const TR_POKES = [[8.3, 0.6, 0], [8.95, 0.8, 1], [9.45, 0.7, 2], [9.85, 1.0, 2]];
  const TR_VICTIMS = [{ x: TR_CX + 1.3, z: -0.05 }, { x: TR_CX + 1.05, z: 1.35 }];
  const trVictims = [];

  function playTrailer(onEnd) {
    if (!PAINTED.ready) { PAINTED.promise.then(() => playTrailer(onEnd)); return; }
    ensureAudio();
    trailer.t = 0; trailer.hx = undefined; trailer.hz = undefined; trailer.onEnd = onEnd; trailer.cap = ''; trailer.beat = 0; trailer.rotPuff = 0; trailer.sfxDone = {};
    $('titleScreen').hidden = true;
    gameEl.classList.add('cine');
    state = 'trailer';
    currentBossIdx = 0;
    clearBossHands();
    populateCleanBuns();
    // zrób miejsce bohaterkom na środkowej półce
    for (let i = bunsAndZombies.length - 1; i >= 0; i--) {
      const b = bunsAndZombies[i];
      if (Math.hypot(b.x - TR_HERO.x, b.z - TR_HERO.z) < 1.0 || Math.hypot(b.x - TR_WIFE.x, b.z - TR_WIFE.z) < 1.0) {
        worldGroup.remove(b.root); bunsAndZombies.splice(i, 1);
      }
    }
    for (let i = bunsAndZombies.length - 1; i >= 0; i--) {
      const b = bunsAndZombies[i];
      if (TR_VICTIMS.some(v => Math.hypot(b.x - v.x, b.z - v.z) < 0.8)) { worldGroup.remove(b.root); bunsAndZombies.splice(i, 1); }
    }
    trVictims.length = 0;
    TR_VICTIMS.forEach(v => { spawnShelfBun(1, v.x, v.z); trVictims.push(bunsAndZombies[bunsAndZombies.length - 1]); });
    FX.clearAll(); clearPops();
    trailer.rig = createBossRig3DHandAnd2DBaba(MARKET_HOURS[0].hands[0]);
    trailer.rig.babaGroup.position.set(TR_CX, -0.4, -5.8);
    wife.g.visible = true; wife.shadow.visible = true;
    wife.g.position.set(TR_WIFE.x, 0.3, TR_WIFE.z);
    wife.g.scale.set(1, 1, 1); wife.g.rotation.set(0, -0.25, 0);
    wife.mat.color.copy(WIFE_COL); wife.mat.emissive.setHex(0);
    wife.dnaMat.opacity = 0;
    wife.eyes.forEach(e => { e.white.material = wife.wifeEyeMat; e.pupil.visible = true; });
    heroRoot.scale.set(1, 1, 1); heroRoot.rotation.set(0, 0, 0);
    parryShieldMat.opacity = 0; parryShield.visible = false; slashRingMat.opacity = 0;
    heroVisual.group.rotation.set(0, 0, 0);
    camera.position.set(TR_CX, 1.25, 4.3);
    flaps.forEach(f => { f.targetAngle = 0.05; });
  }

  function endTrailer() {
    if (state !== 'trailer') return;
    try { localStorage.setItem(TRAILER_KEY, '1'); } catch (e) {}
    cineCap.className = 'cine-cap'; cineTitle.className = 'cine-title';
    gameEl.classList.remove('cine');
    if (trailer.rig) { scene.remove(trailer.rig.root); disposeRig(trailer.rig); trailer.rig = null; }
    wife.g.visible = false; wife.shadow.visible = false;
    flaps.forEach(f => { f.targetAngle = 0.05; });
    camX = camera.position.x; camY = camera.position.y; camZ = camera.position.z;
    state = 'title';
    const cb = trailer.onEnd; trailer.onEnd = null;
    if (cb) cb();
  }

  // pomocnik: płynna wartość między klatkami kluczowymi [czas, wartość]
  function key(t, frames) {
    if (t <= frames[0][0]) return frames[0][1];
    for (let i = 1; i < frames.length; i++) {
      if (t <= frames[i][0]) {
        const [t0, v0] = frames[i - 1], [t1, v1] = frames[i];
        return lerp(v0, v1, smoothstep(0, 1, (t - t0) / (t1 - t0)));
      }
    }
    return frames[frames.length - 1][1];
  }
  const trLook = new THREE.Vector3(TR_CX, 0.45, 0.6);
  const trLookTarget = new THREE.Vector3();

  function setHeroEyesFor(lookX, lookY, scared, angry, lid) {
    heroEyes.forEach(e => {
      e.brow.rotation.z = angry ? e.side * 0.5 : (scared ? -e.side * 0.42 : e.side * 0.06);
      e.brow.position.y = scared ? 0.17 : 0.148;
      e.lid.scale.y = Math.max(0.05, lid * 1.1);
      e.lid.position.y = lerp(0.125, 0.0, lid);
      const ws = scared ? 1.2 : 1;
      e.white.scale.set(ws, 1.08 * ws, 0.76);
      e.pupil.scale.setScalar(scared ? 0.65 : angry ? 0.8 : 1);
      e.pupil.position.set(lookX, lookY, 0.08);
    });
  }

  function trSfx(name, at, fn) {
    if (trailer.t >= at && !trailer.sfxDone[name]) { trailer.sfxDone[name] = true; fn(); }
  }

  function updateTrailer(dt) {
    const t = (trailer.t += dt);
    const rig = trailer.rig;
    if (t >= TR_END) { endTrailer(); return; }

    // napisy
    const cap = TR_CAPS.find(c => t >= c[0] && t < c[1]);
    const txt = cap ? cap[2] : '';
    if (txt !== trailer.cap) {
      trailer.cap = txt;
      if (txt) { cineCap.textContent = txt; cineCap.className = 'cine-cap on'; }
      else cineCap.className = 'cine-cap';
    }
    cineTitle.className = t > 17.6 ? 'cine-title on' : 'cine-title';

    // klapka i baba za pleksi
    flaps[1].targetAngle = (t > 4.6 && t < 15.9) ? -1.26 : 0.05;
    flaps.forEach(f => { f.angle = lerp(f.angle, f.targetAngle, clamp(dt * 6, 0, 1)); f.pivot.rotation.x = f.angle; });
    const babaUp = key(t, [[4.6, 0], [6.0, 1], [15.4, 1], [16.6, 0]]);
    let babaShake = t > 14.5 && t < 15.6 ? Math.sin(t * 40) * 0.2 : 0;
    rig.babaGroup.position.set(TR_CX + Math.sin(t * 0.8) * 0.05 + babaShake, lerp(-0.3, 2.05, babaUp), lerp(-5.8, -3.55, babaUp));
    trSfx('creak', 4.6, () => { sfx.creak(1.2); noise(0.5, 0.05, 300, 1.5); });

    const wx = TR_WIFE.x, wz = TR_WIFE.z;
    // siła szturchnięcia w danej chwili (krótki dołek palca)
    let poke = 0, wifePoke = 0;
    for (const [pt, ps, tg] of TR_POKES) {
      const d = t - pt;
      if (d > -0.12 && d < 0.2) {
        const v = ps * Math.sin(clamp((d + 0.12) / 0.32, 0, 1) * Math.PI);
        poke = Math.max(poke, v);
        if (tg === 2) wifePoke = Math.max(wifePoke, v);
      }
    }
    // cel nieśmiałego macania: bułka A, bułka B, potem żona
    const pokeTarget = t < 8.62 ? TR_VICTIMS[0] : t < 9.2 ? TR_VICTIMS[1] : TR_WIFE;
    // dotknięte bułki łapią bakterię starobabu na oczach Kajzerki
    trVictims.forEach((b, i) => {
      const at = TR_POKES[i][0] + 0.15;
      if (t > at && b.state === 'clean') {
        b.state = 'tr-infected';
        b.mesh.material = BUN_ZOMBIE_MAT; b.mesh.scale.set(1.22, 0.5, 1.16);
        b.stain.visible = true;
        spawnBurst(b.x, 0.4, b.z, 0x8fd42a, 12, 2.2);
        tone(140, 0.25, 'sawtooth', 0.05, 80);
      }
      if (b.state === 'tr-infected') {
        b.root.position.x = b.x + Math.sin(t * 30 + i) * 0.03;
        if (t > at + 1.4) { b.zEyes.visible = true; b.zEyes.rotation.y = Math.atan2(TR_HERO.x - b.x, TR_HERO.z - b.z); }
      }
    });

    // ŁAPA: skradanie, nieśmiałe szturchanie, pełne macanie, cios Kajzerki, ucieczka
    const handOn = t > 6.0 && t < 16.2;
    rig.handRoot.visible = handOn;
    let hx = TR_CX, hy = 1.9, hz = -1.8, pose = 'spider', amt = 0;
    const lift = key(t, [[10.2, 0], [10.9, 0.45], [13.6, 0.45], [14.5, 0.3]]);
    if (t < 7.9) {
      const p = smoothstep(6.0, 7.9, t);
      hx = lerp(TR_CX + 0.3, wx + 0.25, p); hy = lerp(1.9, 1.15, p); hz = lerp(-1.8, wz - 1.45, p);
      pose = 'spider'; amt = 0.1;
    } else if (t < 10.2) {
      // nieśmiało: wahanie, palec wskazujący, krótkie szturchnięcia i cofanie
      const hesitate = Math.sin(t * 2.3) * 0.08;
      trailer.hx = lerp(trailer.hx === undefined ? wx : trailer.hx, pokeTarget.x + 0.25, clamp(dt * 5, 0, 1));
      trailer.hz = lerp(trailer.hz === undefined ? wz : trailer.hz, pokeTarget.z - 1.45, clamp(dt * 5, 0, 1));
      hx = trailer.hx + hesitate; hy = 1.15 - poke * 0.42; hz = trailer.hz + poke * 0.12 - Math.max(0, Math.sin(t * 1.7)) * 0.1;
      pose = 'grope'; amt = 0.35 + poke * 0.4;
    } else if (t < 14.5) {
      const p = smoothstep(10.2, 10.6, t);
      hx = wx + Math.sin(t * 6) * 0.05 * p; hy = lerp(0.9, 0.62, p) + lift; hz = wz - 1.0; pose = 'grope'; amt = 0.95 * p;
    } else {
      // po ciosie: rozczapierzona łapa ucieka za klapkę
      const p = smoothstep(14.5, 16.0, t);
      hx = lerp(wx, TR_CX, p); hy = lerp(0.9, 2.3, p); hz = lerp(wz - 1.3, -2.4, p); pose = 'shredded'; amt = 0;
    }
    rig.handRoot.position.set(hx, hy, hz);
    poseVolumetric3DHand(rig, pose, t, amt);
    updateRigLife(rig, { hy, phase: 'trailer' }, dt, t);
    updateArmChain(rig);
    TR_POKES.forEach(([pt], i) => trSfx('poke' + i, pt + 0.05, () => { tone(620 + i * 40, 0.08, 'triangle', 0.04, 480); }));
    trSfx('grab', 10.3, () => { sfx.palmSlam(); camShake = 0.3; });

    // ŻONA: wzdryga się przy szturchnięciach, potem ściskana i brudzona babim DNA
    let wy = 0.3, sqY = 1 + Math.sin(t * 2.6) * 0.03, sqXZ = 1, wxNow = wx;
    if (t >= 7.9 && t < 10.2) {
      wy = 0.3 + wifePoke * 0.06; sqY = 1 - wifePoke * 0.18; sqXZ = 1 + wifePoke * 0.08; wxNow = wx - wifePoke * 0.06;
      wife.dnaMat.opacity = smoothstep(8.2, 10.2, t) * 0.18;
    } else if (t >= 10.2 && t < 14.5) {
      wy = 0.3 + lift * 0.35;
      const squeeze = 0.25 + 0.75 * Math.max(0, Math.sin(t * 3.4 - 1.9));   // w rytm dociskających palców
      sqY = 1 - squeeze * 0.3; sqXZ = 1 + squeeze * 0.16;
      wxNow = wx + Math.sin(t * 6) * 0.03;
      trailer.rotPuff -= dt;
      if (trailer.rotPuff <= 0) {
        trailer.rotPuff = 0.35;
        spawnBurst(wx, wy + 0.2, wz, 0x8fd42a, 6, 2);
        spawnPuff(wx, wy, wz, 0x3a4a1a, 2, 0.3, 0.45, 0.7, 0.3);
        tone(110 + Math.random() * 40, 0.15, 'sawtooth', 0.04, 70);
      }
      const dirty = Math.max(0.18, smoothstep(10.4, 13.4, t));
      wife.dnaMat.opacity = dirty;
      wife.mat.color.copy(WIFE_COL).lerp(WIFE_GROPED, dirty);
      wife.mat.emissive.setRGB(0.02 * dirty, 0.06 * dirty, 0);
      if (t > 12.6) wife.eyes.forEach(e => { e.white.material = ZEYE_MAT; e.pupil.visible = false; });
    } else if (t >= 14.5) {
      // upuszczona: spada i leży wymiętolona
      const fall = smoothstep(14.5, 14.8, t);
      wy = lerp(0.6, 0.24, fall); sqY = lerp(0.8, 0.58, fall) + Math.sin(t * 30) * 0.02; sqXZ = 1.3;
    } else {
      wy = 0.3 + Math.abs(Math.sin(t * 2.2)) * 0.03;
    }
    trSfx('drop', 14.75, () => { sfx.breadThud(); spawnPuff(wx, 0.2, wz, 0x4a3e32, 6, 0.4, 0.5, 0.7, 0.2); });
    wife.g.position.set(wxNow, wy, wz);
    wife.g.scale.set(sqXZ, sqY, sqXZ);
    wife.shadow.position.set(wxNow, 0.02, wz);
    wife.eyes.forEach(e => { e.pupil.position.x = t < 6 ? -0.025 : (t < 10.2 ? 0.02 - poke * 0.03 : Math.sin(t * 20) * 0.02); });

    // KAJZERKA: zakochana, przerażona, wreszcie skacze na łapę i wali w knykcie
    let px = TR_HERO.x, py = 0.36 + Math.abs(Math.sin(t * 2.2 + 0.6)) * 0.04, pz = TR_HERO.z;
    let scared = false, angry = false, lid = 0.08, lookX = 0.03, lookY = 0;
    let squash = 1;
    if (t > 6.0 && t < 13.4) { scared = true; px += Math.sin(t * 40) * 0.015; lookY = 0.02; }
    if (t >= 13.4 && t < 13.9) { angry = true; squash = lerp(1, 0.7, smoothstep(13.4, 13.9, t)); lid = 0.08; }   // przysiad przed skokiem
    if (t >= 13.9 && t < 14.5) {
      // skok łukiem na knykcie łapy
      const u = smoothstep(13.9, 14.5, t);
      const tx = wx - 0.05, ty = 1.45, tz = wz - 0.45;
      const cxm = (TR_HERO.x + tx) / 2, cym = 2.3, czm = (TR_HERO.z + tz) / 2 + 0.2;
      const a = (1 - u) * (1 - u), b = 2 * (1 - u) * u, c = u * u;
      px = a * TR_HERO.x + b * cxm + c * tx; py = a * 0.36 + b * cym + c * ty; pz = a * TR_HERO.z + b * czm + c * tz;
      angry = true; lid = 0.08; squash = u < 0.5 ? 1.3 : 0.9;
      heroVisual.group.rotation.x = -u * Math.PI * 2;   // dokładnie jedno salto
    } else if (t >= 14.5 && t < 15.3) {
      heroVisual.group.rotation.x = 0;
      // odbicie i lądowanie przed żoną (osłania ją)
      const u = smoothstep(14.5, 15.3, t);
      const tx = TR_CX - 0.1, tz = 0.95;
      px = lerp(wx - 0.05, tx, u); pz = lerp(wz - 0.45, tz, u); py = lerp(1.45, 0.36, u) + Math.sin(u * Math.PI) * 0.7;
      angry = true; lid = 0.08; squash = u > 0.9 ? 0.75 : 1.1;
    } else if (t >= 15.3) {
      px = TR_CX - 0.1; pz = 0.95; angry = true; lid = 0.08; lookX = 0;
      py = 0.36 + (t > 17.6 ? Math.abs(Math.sin(t * 5)) * 0.25 : 0);
    }
    if (Math.floor(t / 3.1) !== Math.floor((t - dt) / 3.1) && t < 6) lid = 1;  // mrugnięcie
    heroRoot.position.set(px, py, pz);
    heroRoot.scale.set(1 / Math.sqrt(squash), squash, 1 / Math.sqrt(squash));
    eyesGroup.rotation.y = t < 13.4 ? 0.35 : 0;
    setHeroEyesFor(lookX, lookY, scared, angry, lid);
    heroShadow.position.set(px, 0.015, pz);
    heroShadow.scale.setScalar(clamp(1 - (py - 0.36) * 0.25, 0.3, 1));
    // cios w knykcie
    trSfx('strike', 14.5, () => {
      sfx.hitFlesh(true); sfx.swing();
      hitStop = 0; camShake = 0.6;
      kickRig(rig, 2.2);
      setRigFlash(rig, true);
      spawnBurst(wx, 1.3, wz - 0.5, 0xf7f2e8, 22, 3.5);
      spawnPuff(wx, 1.3, wz - 0.5, 0x8a857a, 10, 0.6, 0.8, 1.0, 0.4);
      spawnSparks(wx, 1.3, wz - 0.5, 14, 0xffe08a, 4, 3);
      popText(wx, 1.9, wz - 0.4, 'NIE POZWALAM!', 'break');
    });
    if (t > 14.8) setRigFlash(rig, false);

    // serce bije w strachu
    if (t > 8.3 && t < 13.4) {
      trailer.beat -= dt;
      if (trailer.beat <= 0) { trailer.beat = t < 10.2 ? 0.7 : 0.45; sfx.heartbeat(0.8); }
    }
    trSfx('title', 17.6, () => { sfx.victory(); });

    // kamera: ujęcia
    let cx, cy, cz;
    if (t < 4.6) { cx = TR_CX - 0.05; cy = 1.2; cz = 4.2; trLookTarget.set(TR_CX - 0.05, 0.45, 0.6); }
    else if (t < 8.0) { const p = smoothstep(4.6, 6.4, t); cx = TR_CX; cy = lerp(1.2, 2.5, p); cz = lerp(4.2, 7.4, p); trLookTarget.set(TR_CX, lerp(0.45, 1.3, p), lerp(0.6, -1.0, p)); }
    else if (t < 13.9) { cx = TR_CX + 0.45; cy = 2.75; cz = 5.5; trLookTarget.set(TR_CX + 0.35, 0.55, 0.15); }
    else if (t < 15.5) { cx = TR_CX; cy = 2.9; cz = 6.6; trLookTarget.set(TR_CX + 0.2, 0.8, -0.2); }
    else if (t < 17.6) { const p = smoothstep(15.5, 17.4, t); cx = TR_CX; cy = lerp(1.4, 1.0, p); cz = lerp(4.2, 3.3, p); trLookTarget.set(TR_CX, 0.45, 0.85); }
    else { const p = smoothstep(17.6, 20.5, t); cx = TR_CX; cy = lerp(1.3, 2.6, p); cz = lerp(3.6, 6.8, p); trLookTarget.set(TR_CX, 1.15, 0.2); }
    const k = clamp(dt * 2.6, 0, 1);
    camera.position.x = lerp(camera.position.x, cx, k);
    camera.position.y = lerp(camera.position.y, cy, k);
    camera.position.z = lerp(camera.position.z, cz, k);
    trLook.lerp(trLookTarget, k);
    if (camShake > 0) {
      camShake = Math.max(0, camShake - dt * 2);
      camera.position.x += (Math.random() - 0.5) * camShake * 0.3;
      camera.position.y += (Math.random() - 0.5) * camShake * 0.3;
    }
    camera.lookAt(trLook);
  }

  $('cineSkip').addEventListener('click', endTrailer);
  canvas.addEventListener('pointerdown', () => { if (state === 'trailer') endTrailer(); });

  function startRun() {
    ensureAudio();
    player.cls = HERO;
    player.crumbs = 0;
    healPlayerFull();

    player.rot = 0; player.rotActiveTimer = 0;
    player.x = -1.4; player.y = player.baseY; player.z = 1.0;
    player.vx = player.vy = player.vz = 0;
    player.onGround = true; player.onHand = null; player.onFlap = -1;
    player.grabbedBy = null; player.iframes = 0; player.skillCd = 0;
    player.leap = null; player.airVy = 0;
    player.jumpBuf = 0; player.coyote = 0; player.rollTimer = 0; player.atkTimer = 0;

    while (soulOrbs.length) releaseSoulOrb(soulOrbs.pop());
    FX.clearAll(); clearPops();
    slashRingMat.opacity = 0;
    timeScale = 1; slowMoTimer = 0; camFocus.timer = 0;
    currentBossIdx = 0;
    zombiesSlain = 0;
    elapsed = 0;
    clearBossHands();
    bossHud.hidden = true;
    shiftT = 0; encounterIdx = 0; nextBabaT = 2.5; babasDriven = 0; shelfLostT = 0; reinforceTimer = 11;
    player.glued = 0;
    puddles.forEach(pd => { pd.alive = false; pd.mesh.visible = false; });
    phlegm.alive = false; phlegm.mesh.visible = false;

    populateCleanBuns();
    $('titleScreen').hidden = true;
    $('pauseScreen').hidden = true;
    $('overScreen').hidden = true;
    struggleBox.hidden = true;

    state = 'play';
    whisper('07:00. Krata idzie w górę. Broń półki do zamknięcia sklepu.');
  }

  function togglePause() {
    if (state === 'play') { state = 'pause'; $('pauseScreen').hidden = false; }
    else if (state === 'pause') { state = 'play'; $('pauseScreen').hidden = true; }
  }

  // koniec zmiany: true = 21:00 i półka obroniona, 'shelf' = brak świeżych bułek, false = Kajzerka padła
  function triggerGameOver(result) {
    if (state === 'over') return;
    state = 'over';
    player.grabbedBy = null; player.glued = 0;
    struggleBox.hidden = true; climbBanner.hidden = true; bossHud.hidden = true;
    vignette.classList.remove('rot', 'hit', 'parry');
    const fresh = freshBunCount();
    if (shiftT > bestShift) {
      bestShift = Math.min(shiftT, TUNING.shiftSeconds);
      try { localStorage.setItem(BEST_KEY, String(bestShift)); } catch (e) {}
      updateBestUI();
    }
    const stats = `Odpędzone klientki: ${babasDriven}. Rozbite Zombie-Bułki: ${zombiesSlain}. Okruchy Zakwasu: ${player.crumbs}.`;
    if (result === true) {
      sfx.victory();
      $('overKicker').textContent = '21:00 • ZAMKNIĘCIE SKLEPU';
      $('overTitle').textContent = 'Półka obroniona do zamknięcia!';
      $('overDesc').textContent = `Świeże bułki na półce: ${fresh}. ${stats}`;
    } else if (result === 'shelf') {
      tone(110, 1.2, 'sawtooth', 0.1, 40);
      showSoulsBanner('PÓŁKA STRACONA', 'Starobab dopadł ostatnią świeżą bułkę', true);
      $('overKicker').textContent = `${shiftClock()} • PIĘKNO ZNISZCZONE BEZ SKRUCHY`;
      $('overTitle').textContent = 'Wszystkie bułki wymacane';
      $('overDesc').textContent = `Na półce nie została ani jedna świeża bułka. ${stats}`;
    } else {
      tone(125, 1.0, 'sawtooth', 0.1, 44);
      showSoulsBanner('WYMIĘTOLONA NA GNIOTA', 'Ruch oporu traci bojowniczkę', true);
      $('overKicker').textContent = `${shiftClock()} • PIĘKNO ZNISZCZONE BEZ SKRUCHY`;
      $('overTitle').textContent = 'Wymiętolona na gniota';
      $('overDesc').textContent = `Kajzerka padła o ${shiftClock()}. Świeże bułki na półce: ${fresh}. ${stats}`;
    }
    $('overQuote').textContent = pick(QUOTES);
    $('overBest').textContent = bestShift >= TUNING.shiftSeconds
      ? 'REKORD: PÓŁKA OBRONIONA DO ZAMKNIĘCIA'
      : `REKORD: DO ${clockAt(bestShift)}`;
    $('overScreen').hidden = false;
  }

  function updateHUD() {
    hpI.style.width = `${clamp((player.hp / player.maxHp) * 100, 0, 100).toFixed(1)}%`;
    stI.style.width = `${clamp((player.stamina / player.maxStamina) * 100, 0, 100).toFixed(1)}%`;

    steamCnt.textContent = `×${player.steamCharges}`;
    steamSlot.classList.toggle('cd', player.steamCharges <= 0);

    skillNameEl.textContent = player.skillCd > 0 ? `${player.skillCd.toFixed(1)}s` : player.cls.skillName;
    skillSlot.classList.toggle('cd', player.skillCd > 0 || player.stamina < player.cls.skillCost);

    crumbsTxt.textContent = player.crumbs;
    buildTag.textContent = `ZEGAR ${shiftClock()} • ZAMKNIĘCIE 21:00`;
    zombTag.textContent = `ŚWIEŻE BUŁKI: ${freshBunCount()} • GNIOTY: ${liveZombieCount()}`;

    rotWrap.classList.toggle('on', player.rot > 1 || player.rotActiveTimer > 0);
    rotLbl.classList.toggle('active', player.rotActiveTimer > 0);
    rotLbl.textContent = player.rotActiveTimer > 0 ? '⚠ ZAKAŻENIE STAROBABEM!' : 'BAKTERIA STAROBABU';
    rotI.style.width = `${clamp(player.rot, 0, 100).toFixed(1)}%`;

    if (bossState) {
      bossHpI.style.width = `${clamp((bossState.hp / bossState.maxHp) * 100, 0, 100).toFixed(1)}%`;
      bossPostI.style.width = `${clamp((bossState.posture / bossState.maxPosture) * 100, 0, 100).toFixed(1)}%`;
    }
  }

  $('startB').addEventListener('click', () => {
    let seen = false;
    try { seen = localStorage.getItem(TRAILER_KEY) === '1'; } catch (e) {}
    if (seen) startRun(); else playTrailer(startRun);
  });
  $('trailerB').addEventListener('click', () => playTrailer(() => { $('titleScreen').hidden = false; }));
  $('againB').addEventListener('click', () => { clearBossHands(); $('overScreen').hidden = true; $('titleScreen').hidden = false; state = 'title'; });
  $('restartP').addEventListener('click', () => { clearBossHands(); $('pauseScreen').hidden = true; $('titleScreen').hidden = false; state = 'title'; });
  $('resumeB').addEventListener('click', togglePause);
  $('pauseB').addEventListener('click', togglePause);
  $('modeB').addEventListener('click', () => { MOBILE = !MOBILE; try { localStorage.setItem(MODE_KEY, MOBILE ? 'telefon' : 'komputer'); } catch (e) {} applyModeUI(); });
  $('muteB').addEventListener('click', () => {
    ensureAudio(); muted = !muted;
    $('muteB').textContent = muted ? 'DŹWIĘK: WYŁ' : 'DŹWIĘK: WŁ';
    if (humGain && actx) humGain.gain.setTargetAtTime(muted ? 0 : 0.016, actx.currentTime, 0.15);
  });

  populateCleanBuns();

  let lastT = performance.now();
  let fpsFrames = 0;
  function updateCamera(rdt, now) {
    // KAMERA: podąża za bułką; najazdy z focusCamera()
    const playing = state === 'play';
    const focusX = playing ? player.x : heroRoot.position.x;
    const followX = clamp(focusX * 0.6, -3.2, 1.8);
    let tX = followX;
    let tY = 3.52 + (playing ? Math.max(0, player.y - 0.36) * 0.35 : 0);
    let tZ = 9.05;
    let tLX = tX * 0.86;
    let tLY = 0.96 + (playing ? Math.max(0, player.y - 0.36) * 0.22 : 0);
    let tLZ = -0.55;
    let rate = 5.2;
    if (camFocus.timer > 0) {
      camFocus.timer -= rdt;
      tX = camFocus.x; tZ = camFocus.z; tLX = camFocus.lookX; tLY = camFocus.lookY; tLZ = camFocus.lookZ;
      tY = 2.9 + (9.05 - camFocus.z) * 0.1;
      rate = 4;
    }
    const k = clamp(rdt * rate, 0, 1);
    camX = lerp(camX, tX, k); camY = lerp(camY, tY, k); camZ = lerp(camZ, tZ, k);
    camLX = lerp(camLX, tLX, k); camLY = lerp(camLY, tLY, k); camLZ = lerp(camLZ, tLZ, k);

    let sx = Math.sin(now * 0.0014) * 0.025, sy = Math.cos(now * 0.0018) * 0.02;
    if (camShake > 0) {
      camShake = Math.max(0, camShake - rdt * 2.0);
      sx += (Math.random() - 0.5) * camShake * 0.58;
      sy += (Math.random() - 0.5) * camShake * 0.58;
    }
    camera.position.set(camX + sx, camY + sy, camZ);
    camera.lookAt(camLX, camLY, camLZ);

  }


  function frame(now) {
    const rdt = Math.min(0.05, (now - lastT) / 1000);
    lastT = now;
    fpsFrames++;
    updatePops(rdt);

    if (hitStop > 0) {
      hitStop -= rdt;
      renderer.render(scene, camera);
      requestAnimationFrame(frame);
      return;
    }

    // slow-motion (najazdy kamery, przełamanie)
    if (slowMoTimer > 0) { slowMoTimer -= rdt; timeScale = lerp(timeScale, slowMoScale, clamp(rdt * 14, 0, 1)); }
    else timeScale = lerp(timeScale, 1, clamp(rdt * 5, 0, 1));
    const dt = rdt * (state === 'play' ? timeScale : 1);

    if (state === 'play') {
      elapsed += dt;
      updateShift(dt);
      updatePhlegm(dt);
      if (state === 'play') updatePlayer(dt, elapsed);
      if (state === 'play') updateBoss(dt, elapsed);
      updateArenaTraps(dt, elapsed);
      updateZombiesAndProjectiles(dt, elapsed);
      updateHUD();

      const danger = clamp(Math.max(1 - player.hp / player.maxHp, player.rotActiveTimer > 0 ? 0.85 : 0), 0, 1);
      heartTimer -= dt;
      if (heartTimer <= 0) {
        if (danger > 0.35) sfx.heartbeat(danger);
        heartTimer = lerp(1.0, 0.38, danger);
      }
    } else if (state === 'trailer') {
      updateTrailer(rdt);
    } else if (state === 'title') {
      const t = now * 0.001;
      heroRoot.position.set(-1.2 + Math.sin(t * 0.8) * 0.75, 0.38 + Math.abs(Math.sin(t * 2.2)) * 0.12, 0.85);
      heroVisual.group.rotation.y = Math.sin(t * 0.9) * 0.55;
      heroShadow.position.set(heroRoot.position.x, 0.015, heroRoot.position.z);
      updateArenaTraps(dt, t);
    }
    FX.update(dt);
    const tAmb = now * 0.001;
    updateDust(dt, tAmb);
    updateFoil(dt, tAmb);
    updateVents(dt, tAmb);

    if (state !== 'trailer') updateCamera(rdt, now);

    renderer.render(scene, camera);
    requestAnimationFrame(frame);
  }

  window.G = {
    get state() { return state; },
    get player() { return player; },
    get bossState() { return bossState; },
    get zombies() { return bunsAndZombies; },
    startRun,
    // Haki do testów (konsola przeglądarki)
    debug: {
      setHour(i) { shiftT = (i / 3) * TUNING.shiftSeconds * 0.999; encounterIdx = i; spawnCurrentBoss(); },
      god(on = true) { debugGod = on; },
      provoke() { provokeBoss(true); },
      get scene() { return scene; },
      // przewija zwiastun do chwili `toSec` (testy na wolnym GPU)
      trailerTo(toSec) {
        if (state !== 'trailer') playTrailer(() => { $('titleScreen').hidden = false; });
        while (state === 'trailer' && trailer.t < toSec) { updateTrailer(1 / 60); FX.update(1 / 60); }
        return state === 'trailer' ? trailer.t.toFixed(2) : state;
      },
      teleport(x, y, z) {
        Object.assign(player, { x, y, z, vx: 0, vy: 0, vz: 0, onHand: null, onFlap: -1, leap: null });
      },
      forcePhase(i, phase) {
        const h = bossState && bossState.hands[i];
        if (!h) return 'brak łapy';
        h.rig.handRoot.visible = true;
        h.rig.babaGroup.position.y = 2.05; h.rig.babaGroup.position.z = -3.55;
        hideTelegraph(h.rig);
        h.timer = 0; h.hold = 0; h.didStrike = false;
        if (phase === 'fist_recover' || phase === 'staggered') {
          h.hx = h.cx; h.hz = 0.3; h.hy = 0.12; flaps[h.comp].targetAngle = -1.26;
        }
        bossState.provoked = true;
        h.phase = phase;
        return h.phase;
      },
      handSegment(i) { const h = bossState.hands[i]; return getHandClimbSegment(h); },
      // przelicza logikę gry bez rysowania (testy na wolnym GPU); onFrame(i) może wciskać klawisze
      step(seconds, onFrame) {
        const dt = 1 / 60, n = Math.round(seconds / dt);
        for (let i = 0; i < n && state === 'play'; i++) {
          if (onFrame) onFrame(i);
          if (hitStop > 0) { hitStop -= dt; continue; }
          if (slowMoTimer > 0) { slowMoTimer -= dt; timeScale = slowMoScale; } else timeScale = 1;
          const gdt = dt * timeScale;
          elapsed += gdt;
          updateShift(gdt);
          if (state !== 'play') break;
          updatePhlegm(gdt);
          updatePlayer(gdt, elapsed);
          if (state === 'play') updateBoss(gdt, elapsed);
          updateArenaTraps(gdt, elapsed);
          updateZombiesAndProjectiles(gdt, elapsed);
          FX.update(gdt);
          updateCamera(dt, performance.now());
        }
        updateHUD();
        return state;
      },
      key(code, down) {
        window.dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { code, bubbles: true }));
      },
      mem() { return { geometries: renderer.info.memory.geometries, textures: renderer.info.memory.textures, programs: renderer.info.programs.length, calls: renderer.info.render.calls }; },
      fps(sec = 3) {
        const f0 = fpsFrames, t0 = performance.now();
        return new Promise(res => setTimeout(() => res(((fpsFrames - f0) * 1000 / (performance.now() - t0)).toFixed(1)), sec * 1000));
      }
    }
  };

  requestAnimationFrame(frame);
})();
