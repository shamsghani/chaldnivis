(function () {
  'use strict';

  const Physics = window.Chladni.Physics;
  const AudioEngine = window.Chladni.Audio;
  const MusicEngine = window.Chladni.Music.createMusicEngine();
  const Simulation = window.Chladni.Simulation;

  // DOM References — Canvases
  const plateCanvas = document.getElementById('plateCanvas');
  const spectrumCanvas = document.getElementById('spectrumCanvas');
  const spectrumCtx = spectrumCanvas.getContext('2d');
  const musicVizCanvas = document.getElementById('musicVizCanvas');
  const musicVizCtx = musicVizCanvas.getContext('2d');

  // Status Telemetry
  const hudFreq = document.getElementById('hudFreq');
  const hudMode = document.getElementById('hudMode');
  const hudLockLed = document.getElementById('hudLockLed');
  const hudLockLabel = document.getElementById('hudLockLabel');
  const hudGrains = document.getElementById('hudGrains');
  const hudPlateSwatch = document.getElementById('hudPlateSwatch');
  const hudPlateLabel = document.getElementById('hudPlateLabel');
  const hudSandSwatch = document.getElementById('hudSandSwatch');
  const hudSandLabel = document.getElementById('hudSandLabel');
  const stageCaption = document.getElementById('stageCaption');

  // Stage Controls
  const btnToolToggle = document.getElementById('btnToolToggle');
  const btnScatter = document.getElementById('btnScatter');
  const btnPlayPause = document.getElementById('btnPlayPause');
  const btnCinema = document.getElementById('btnCinema');
  const btnFsExit = document.getElementById('btnFsExit');
  const btnSavePng = document.getElementById('btnSavePng');
  const btnRecord = document.getElementById('btnRecord');
  const recLabel = document.getElementById('recLabel');
  const stageHint = document.getElementById('stageHint');
  const stageFrame = document.querySelector('.stage-frame');
  const dropOverlay = document.getElementById('dropOverlay');

  // Unified Collapsible Sections & Filter
  const settingsFilter = document.getElementById('settingsFilter');
  const btnClearFilter = document.getElementById('btnClearFilter');
  const filterEmpty = document.getElementById('filterEmpty');
  const audioToneBlock = document.getElementById('audioToneBlock');
  const driverSectionTitle = document.getElementById('driverSectionTitle');
  const sectionEls = {
    driver: document.getElementById('secDriver'),
    physics: document.getElementById('secPhysics'),
    surface: document.getElementById('secSurface'),
    presets: document.getElementById('secPresets')
  };
  const sectionBodies = {
    driver: document.getElementById('bodyDriver'),
    physics: document.getElementById('bodyPhysics'),
    surface: document.getElementById('bodySurface'),
    presets: document.getElementById('bodyPresets')
  };
  const sectionCarets = {
    driver: document.getElementById('caretDriver'),
    physics: document.getElementById('caretPhysics'),
    surface: document.getElementById('caretSurface'),
    presets: document.getElementById('caretPresets')
  };
  const sectionSummaries = {
    driver: document.getElementById('summaryDriver'),
    physics: document.getElementById('summaryPhysics'),
    surface: document.getElementById('summarySurface'),
    presets: document.getElementById('summaryPresets')
  };
  const sectionToggleBtns = Array.prototype.slice.call(document.querySelectorAll('[data-section-toggle]'));
  const settingItems = Array.prototype.slice.call(document.querySelectorAll('.setting-item'));

  // Plate Scale Controls
  const scaleSlider = document.getElementById('scaleSlider');
  const scaleReadout = document.getElementById('scaleReadout');
  const scalePrev = document.getElementById('scalePrev');
  const scaleNext = document.getElementById('scaleNext');

  // Driver Sub-tabs
  const driverFreq = document.getElementById('driverFreq');
  const driverMode = document.getElementById('driverMode');
  const driverMusic = document.getElementById('driverMusic');
  const freqControls = document.getElementById('freqControls');
  const modeControls = document.getElementById('modeControls');
  const musicControls = document.getElementById('musicControls');

  // Frequency Controls
  const freqSlider = document.getElementById('freqSlider');
  const freqReadout = document.getElementById('freqReadout');
  const freqPrev = document.getElementById('freqPrev');
  const freqNext = document.getElementById('freqNext');
  const btnSnapResonance = document.getElementById('btnSnapResonance');
  const nearestModeLabel = document.getElementById('nearestModeLabel');

  // Direct Mode Controls
  const modeMSlider = document.getElementById('modeMSlider');
  const modeNSlider = document.getElementById('modeNSlider');
  const modeMLabel = document.getElementById('modeMLabel');
  const modeNLabel = document.getElementById('modeNLabel');
  const modeMReadout = document.getElementById('modeMReadout');
  const modeNReadout = document.getElementById('modeNReadout');
  const modeMPrev = document.getElementById('modeMPrev');
  const modeMNext = document.getElementById('modeMNext');
  const modeNPrev = document.getElementById('modeNPrev');
  const modeNNext = document.getElementById('modeNNext');

  const squareSymmetryGroup = document.getElementById('squareSymmetryGroup');
  const symPrev = document.getElementById('symPrev');
  const symNext = document.getElementById('symNext');
  const mixSlider = document.getElementById('mixSlider');
  const mixReadout = document.getElementById('mixReadout');

  const circleRotationGroup = document.getElementById('circleRotationGroup');
  const rotationSlider = document.getElementById('rotationSlider');
  const rotationReadout = document.getElementById('rotationReadout');
  const rotPrev = document.getElementById('rotPrev');
  const rotNext = document.getElementById('rotNext');

  // Music Controls
  const audioFileInput = document.getElementById('audioFileInput');
  const srcFile = document.getElementById('srcFile');
  const srcDemo = document.getElementById('srcDemo');
  const srcMic = document.getElementById('srcMic');
  const srcTab = document.getElementById('srcTab');
  const musicStatus = document.getElementById('musicStatus');
  const musicPlayerCard = document.getElementById('musicPlayerCard');
  const playerDot = document.getElementById('playerDot');
  const musicTrackTitle = document.getElementById('musicTrackTitle');
  const btnMusicStop = document.getElementById('btnMusicStop');
  const musicFileTransport = document.getElementById('musicFileTransport');
  const btnMusicPlayPause = document.getElementById('btnMusicPlayPause');
  const musicSeek = document.getElementById('musicSeek');
  const musicTimeReadout = document.getElementById('musicTimeReadout');
  const btnMusicLoop = document.getElementById('btnMusicLoop');
  const musicVolumeRow = document.getElementById('musicVolumeRow');
  const musicVolumeSlider = document.getElementById('musicVolumeSlider');
  const musicVolumeReadout = document.getElementById('musicVolumeReadout');
  const meterBass = document.getElementById('meterBass');
  const meterMid = document.getElementById('meterMid');
  const meterHigh = document.getElementById('meterHigh');
  const meterBeatLed = document.getElementById('meterBeatLed');

  const musicStylePrev = document.getElementById('musicStylePrev');
  const musicStyleNext = document.getElementById('musicStyleNext');
  const musicStyleReadout = document.getElementById('musicStyleReadout');
  const rawAudioNote = document.getElementById('rawAudioNote');
  const musicSensLabel = document.getElementById('musicSensLabel');
  const musicSensSlider = document.getElementById('musicSensSlider');
  const musicSensReadout = document.getElementById('musicSensReadout');
  const musicSensPrev = document.getElementById('musicSensPrev');
  const musicSensNext = document.getElementById('musicSensNext');
  const plateRingRow = document.getElementById('plateRingRow');
  const plateRingSlider = document.getElementById('plateRingSlider');
  const plateRingReadout = document.getElementById('plateRingReadout');
  const plateRingPrev = document.getElementById('plateRingPrev');
  const plateRingNext = document.getElementById('plateRingNext');
  const beatHoldRow = document.getElementById('beatHoldRow');
  const beatHoldSlider = document.getElementById('beatHoldSlider');
  const beatHoldReadout = document.getElementById('beatHoldReadout');
  const beatHoldPrev = document.getElementById('beatHoldPrev');
  const beatHoldNext = document.getElementById('beatHoldNext');
  const kickScatterRow = document.getElementById('kickScatterRow');
  const kickScatterSlider = document.getElementById('kickScatterSlider');
  const kickScatterReadout = document.getElementById('kickScatterReadout');
  const kickScatterPrev = document.getElementById('kickScatterPrev');
  const kickScatterNext = document.getElementById('kickScatterNext');

  // Physics Controls
  const shapePrev = document.getElementById('shapePrev');
  const shapeNext = document.getElementById('shapeNext');
  const shapeReadout = document.getElementById('shapeReadout');
  const sandPhysicsPrev = document.getElementById('sandPhysicsPrev');
  const sandPhysicsNext = document.getElementById('sandPhysicsNext');
  const sandPhysicsReadout = document.getElementById('sandPhysicsReadout');
  const driveSlider = document.getElementById('driveSlider');
  const driveReadout = document.getElementById('driveReadout');
  const drivePrev = document.getElementById('drivePrev');
  const driveNext = document.getElementById('driveNext');
  const densitySlider = document.getElementById('densitySlider');
  const densityReadout = document.getElementById('densityReadout');
  const densityPrev = document.getElementById('densityPrev');
  const densityNext = document.getElementById('densityNext');
  const audioToggle = document.getElementById('audioToggle');
  const audioTogglePrev = document.getElementById('audioTogglePrev');
  const audioToggleNext = document.getElementById('audioToggleNext');
  const volumeWrap = document.getElementById('volumeWrap');
  const volumeSlider = document.getElementById('volumeSlider');
  const volumeReadout = document.getElementById('volumeReadout');
  const volumePrev = document.getElementById('volumePrev');
  const volumeNext = document.getElementById('volumeNext');

  // Surface Controls
  const viewModePrev = document.getElementById('viewModePrev');
  const viewModeNext = document.getElementById('viewModeNext');
  const viewModeReadout = document.getElementById('viewModeReadout');
  const fieldToggleRow = document.getElementById('fieldToggleRow');
  const fieldToggle = document.getElementById('fieldToggle');
  const fieldTogglePrev = document.getElementById('fieldTogglePrev');
  const fieldToggleNext = document.getElementById('fieldToggleNext');
  const artColorsToggle = document.getElementById('artColorsToggle');
  const artColorsPrev = document.getElementById('artColorsPrev');
  const artColorsNext = document.getElementById('artColorsNext');
  const artColorModeRow = document.getElementById('artColorModeRow');
  const artModePrev = document.getElementById('artModePrev');
  const artModeNext = document.getElementById('artModeNext');
  const artModeReadout = document.getElementById('artModeReadout');
  const artModeDesc = document.getElementById('artModeDesc');
  const artSwatches = [
    document.getElementById('artSw0'),
    document.getElementById('artSw1'),
    document.getElementById('artSw2'),
    document.getElementById('artSw3'),
    document.getElementById('artSw4')
  ];
  const sandMaterialGroup = document.getElementById('sandMaterialGroup');
  const plateThemeName = document.getElementById('plateThemeName');
  const customPlateColor = document.getElementById('customPlateColor');
  const plateSwatchButtons = Array.prototype.slice.call(document.querySelectorAll('[data-plate-theme]'));
  const themeName = document.getElementById('themeName');
  const customSandColor = document.getElementById('customSandColor');
  const swatchButtons = Array.prototype.slice.call(document.querySelectorAll('[data-theme]'));
  const kineticSwatchSq = document.getElementById('kineticSwatchSq');
  const kineticColorsGroup = document.getElementById('kineticColorsGroup');
  const kineticStaticColor = document.getElementById('kineticStaticColor');
  const kineticStaticHex = document.getElementById('kineticStaticHex');
  const kineticMovingColor = document.getElementById('kineticMovingColor');
  const kineticMovingHex = document.getElementById('kineticMovingHex');

  // Presets
  const presetGrid = document.getElementById('presetGrid');
  const presetShapeLabel = document.getElementById('presetShapeLabel');

  // Help Drawer
  const btnHelpToggle = document.getElementById('btnHelpToggle');
  const btnHelpClose = document.getElementById('btnHelpClose');
  const helpDrawer = document.getElementById('helpDrawer');
  const helpChevron = document.getElementById('helpChevron');

  // Now Playing / Spotify Dock
  const npIdleBar = document.getElementById('npIdleBar');
  const npIdleLabel = document.getElementById('npIdleLabel');
  const btnSpotifyEditId = document.getElementById('btnSpotifyEditId');
  const btnSpotifySetup = document.getElementById('btnSpotifySetup');
  const btnSpotifyDisconnectIdle = document.getElementById('btnSpotifyDisconnectIdle');
  const npSetupBox = document.getElementById('npSetupBox');
  const btnSpotifyClearId = document.getElementById('btnSpotifyClearId');
  const btnSpotifyCancel = document.getElementById('btnSpotifyCancel');
  const spotifyClientIdInput = document.getElementById('spotifyClientIdInput');
  const btnSpotifyAuth = document.getElementById('btnSpotifyAuth');
  const spotifyRedirectUri = document.getElementById('spotifyRedirectUri');
  const btnCopyRedirectUri = document.getElementById('btnCopyRedirectUri');
  const spotifyLocalhostWarn = document.getElementById('spotifyLocalhostWarn');
  const spotifySetupError = document.getElementById('spotifySetupError');
  const npCard = document.getElementById('npCard');
  const npLiveDot = document.getElementById('npLiveDot');
  const npSourceLabel = document.getElementById('npSourceLabel');
  const btnNpCollapse = document.getElementById('btnNpCollapse');
  const btnNpDisconnect = document.getElementById('btnNpDisconnect');
  const npArtImg = document.getElementById('npArtImg');
  const npArtFallback = document.getElementById('npArtFallback');
  const npTitle = document.getElementById('npTitle');
  const npArtist = document.getElementById('npArtist');
  const npProgressFill = document.getElementById('npProgressFill');
  const npProgressTime = document.getElementById('npProgressTime');
  const npControls = document.getElementById('npControls');
  const btnNpPrev = document.getElementById('btnNpPrev');
  const btnNpPlayPause = document.getElementById('btnNpPlayPause');
  const btnNpNext = document.getElementById('btnNpNext');
  const btnNpMatchColors = document.getElementById('btnNpMatchColors');
  const npMatchSwatches = [
    document.getElementById('npMatchSw0'),
    document.getElementById('npMatchSw1'),
    document.getElementById('npMatchSw2'),
    document.getElementById('npMatchSw3')
  ];
  const npMatchLabel = document.getElementById('npMatchLabel');
  const btnNpArtMode = document.getElementById('btnNpArtMode');
  const npCardError = document.getElementById('npCardError');

  const SHAPE_ORDER = ['square', 'circle', 'screen'];
  const PHYSICS_ORDER = ['collisions', 'even', 'classic'];
  const PHYSICS_LABELS = { collisions: 'COLLISIONS', even: 'ANTI-CLUMP', classic: 'CLASSIC' };
  const VIEW_ORDER = ['sand', 'thermal', 'hybrid'];
  const ART_MODE_ORDER = ['motion', 'mix', 'shatter', 'spatial', 'duo'];
  const ART_MODE_LABELS = {
    motion: 'MOTION',
    mix: 'SORTED MIX',
    shatter: 'SHATTER',
    spatial: 'SPATIAL',
    duo: '2-COLOR'
  };
  const ART_MODE_DESCS = {
    motion: '4-STOP VELOCITY RAMP + PLATE WASH',
    mix: '4-COLOR MASS-SORTED SAND BLEND',
    shatter: 'ALBUM ART SAND PAINTING SHATTER',
    spatial: 'LIVE COVER PROJECTION ON GRAINS',
    duo: 'DOMINANT PLATE + ACCENT SAND'
  };
  const STYLE_ORDER = ['morph', 'edm', 'bands', 'sweep', 'raw'];
  const STYLE_LABELS = {
    morph: 'BEAT MORPH',
    edm: 'EDM',
    bands: '3-BAND',
    sweep: 'SWEEP',
    raw: 'RAW AUDIO'
  };

  // Application State
  const state = {
    shape: 'square',
    driverMode: 'frequency', // 'frequency' | 'mode' | 'music'
    freq: 852,
    m: 3,
    n: 5,
    mix: 1,
    rotation: 0,
    drive: 1.2,
    plateScale: 1.0,
    density: 24000,
    sandPhysics: 'collisions', // 'collisions' | 'even' | 'classic'
    theme: 'quartz',
    plateTheme: 'obsidian',
    prevPlateTheme: 'obsidian',
    artColorSync: false,
    artColorMode: 'motion', // 'motion' | 'mix' | 'shatter' | 'spatial' | 'duo'
    kineticStaticHex: '#040507',
    kineticMovingHex: '#38e8ff',
    viewMode: 'sand', // 'sand' | 'thermal' | 'hybrid'
    showField: false,
    tool: 'sprinkle',
    running: true,
    fullscreen: false,
    activePresetId: 'starburst',
    resonanceLock: 1,
    effectiveFreq: 852,
    dominantMode: { freq: 852, m: 3, n: 5, mix: 1 },
    musicStyle: 'morph', // 'morph' | 'edm' | 'bands' | 'sweep'
    musicSensitivity: 1.4,
    plateRingMs: 320,
    beatHold: 4,
    kickScatter: 0.6
  };

  let lastCollisionDensity = 24000;
  let lastDustDensity = 45000;

  // Core engine instances
  const field = Physics.createField();
  const sim = Simulation.createSimulation(plateCanvas, field);

  // Cached grids for zero-trig/Bessel real-time music morphing
  const GRID_CELLS = Physics.GRID_SIZE * Physics.GRID_SIZE;
  const musicState = {
    gridA: new Float32Array(GRID_CELLS),
    gridB: new Float32Array(GRID_CELLS),
    modeA: null,
    modeB: null,
    morphT: 1,
    morphDuration: 0.42,
    beatCount: 0,
    snareFlipGate: 0,
    gridBass: new Float32Array(GRID_CELLS),
    gridMid: new Float32Array(GRID_CELLS),
    gridHigh: new Float32Array(GRID_CELLS),
    bandModes: [null, null, null],
    bandSwapSlot: 0,
    bandBeatCount: 0,
    sweepFreq: 852,
    lastSweepFreq: -1,
    rawModeGrids: null,
    rawModeShape: null,
    rawModeScale: 1.0,
    lastHudTime: 0,
    seeking: false,
    dragDepth: 0
  };

  function ensureRawModeGrids(shapeKey) {
    if (
      musicState.rawModeGrids &&
      musicState.rawModeShape === shapeKey &&
      Math.abs(musicState.rawModeScale - state.plateScale) < 1e-4
    ) {
      return musicState.rawModeGrids;
    }
    const modes = Physics.getModes(shapeKey);
    const grids = new Array(modes.length);
    for (let i = 0; i < modes.length; i++) {
      grids[i] = new Float32Array(GRID_CELLS);
      Physics.computeSingleModeGrid(shapeKey, modes[i], state.rotation, grids[i], state.plateScale);
    }
    musicState.rawModeGrids = grids;
    musicState.rawModeShape = shapeKey;
    musicState.rawModeScale = state.plateScale;
    return grids;
  }

  const SPEC_SAMPLES = 240;
  const specFreqs = new Float32Array(SPEC_SAMPLES);
  for (let i = 0; i < SPEC_SAMPLES; i++) {
    specFreqs[i] = Physics.FREQ_MIN + (i / (SPEC_SAMPLES - 1)) * (Physics.FREQ_MAX - Physics.FREQ_MIN);
  }
  let specValues = Physics.evaluateSpectrum(state.shape === 'circle' ? 'circle' : 'square', specFreqs);

  function toHexColor(r, g, b) {
    const h = function (n) {
      const s = Math.max(0, Math.min(255, Math.round(n))).toString(16);
      return s.length < 2 ? '0' + s : s;
    };
    return '#' + h(r) + h(g) + h(b);
  }

  function formatTime(sec) {
    if (!isFinite(sec) || sec < 0) return '0:00';
    const whole = Math.floor(sec);
    const m = Math.floor(whole / 60);
    const s = whole % 60;
    return m + ':' + (s < 10 ? '0' : '') + s;
  }

  function cycleList(list, current, delta) {
    const idx = list.indexOf(current);
    const next = (idx + delta + list.length) % list.length;
    return list[next];
  }

  function showMusicStatus(message, isError) {
    if (!message) {
      musicStatus.hidden = true;
      musicStatus.textContent = '';
      musicStatus.classList.remove('is-error');
      return;
    }
    musicStatus.hidden = false;
    musicStatus.textContent = message;
    musicStatus.classList.toggle('is-error', Boolean(isError));
  }

  function updateSurfaceHUD() {
    const pt = Simulation.PLATE_THEMES[state.plateTheme] || Simulation.PLATE_THEMES.obsidian;
    const st = Simulation.THEMES[state.theme] || Simulation.THEMES.quartz;
    const plateHex = toHexColor(pt.r, pt.g, pt.b);
    const sandHex = state.theme === 'kinetic' ? state.kineticMovingHex : toHexColor(st.r, st.g, st.b);
    const artActive = Boolean(state.artColorSync && lastExtractedPalette);

    hudPlateSwatch.style.background = plateHex;
    if (artActive) {
      hudPlateLabel.textContent =
        state.artColorMode === 'duo'
          ? lastExtractedPalette.plateHex.toUpperCase()
          : 'ART WASH';
    } else {
      hudPlateLabel.textContent = plateThemeName.textContent;
    }

    if (state.theme === 'kinetic') {
      hudSandSwatch.style.background = state.kineticStaticHex;
      hudSandSwatch.style.borderColor = state.kineticMovingHex;
      kineticSwatchSq.style.background = state.kineticStaticHex;
      kineticSwatchSq.style.borderColor = state.kineticMovingHex;
    } else {
      hudSandSwatch.style.background = toHexColor(st.r, st.g, st.b);
      hudSandSwatch.style.borderColor = 'rgba(255,255,255,0.45)';
    }

    if (artActive) {
      hudSandLabel.textContent = 'ART: ' + (ART_MODE_LABELS[state.artColorMode] || 'MOTION');
      const p = lastExtractedPalette;
      const sw5 = [
        p.deepHex || p.plateHex,
        p.plateHex,
        p.midHex || p.sandHex,
        p.accent2Hex || p.sandHex,
        p.sandHex
      ];
      for (let i = 0; i < artSwatches.length; i++) {
        if (artSwatches[i]) artSwatches[i].style.background = sw5[i];
      }
      const sw4 =
        p.sandStops && p.sandStops.length >= 4
          ? [p.sandStops[0].hex, p.sandStops[1].hex, p.sandStops[2].hex, p.sandStops[3].hex]
          : [p.plateHex, p.midHex || p.sandHex, p.accent2Hex || p.sandHex, p.sandHex];
      for (let i = 0; i < npMatchSwatches.length; i++) {
        if (npMatchSwatches[i]) npMatchSwatches[i].style.background = sw4[i];
      }
    } else {
      hudSandLabel.textContent = themeName.textContent;
      const fallback5 = [plateHex, plateHex, sandHex, sandHex, sandHex];
      for (let i = 0; i < artSwatches.length; i++) {
        if (artSwatches[i]) artSwatches[i].style.background = fallback5[i];
      }
      const fallback4 = [plateHex, plateHex, sandHex, sandHex];
      for (let i = 0; i < npMatchSwatches.length; i++) {
        if (npMatchSwatches[i]) npMatchSwatches[i].style.background = fallback4[i];
      }
    }

    const dom = sim.getDomain();
    stageCaption.textContent =
      dom.width +
      '×' +
      dom.height +
      ' // ' +
      state.shape.toUpperCase() +
      ' // ' +
      state.plateScale.toFixed(2) +
      '× // ' +
      PHYSICS_LABELS[state.sandPhysics];
    updateSectionSummaries();
  }

  // Monochrome WALLHACK Terminal Spectrum Renderer
  function renderSpectrum() {
    const w = spectrumCanvas.width;
    const h = spectrumCanvas.height;
    const sCtx = spectrumCtx;

    sCtx.clearRect(0, 0, w, h);
    sCtx.fillStyle = '#000000';
    sCtx.fillRect(0, 0, w, h);

    sCtx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
    sCtx.lineWidth = 1;
    for (let gy = 0.25; gy < 1; gy += 0.25) {
      const y = Math.round(h * gy) + 0.5;
      sCtx.beginPath();
      sCtx.moveTo(0, y);
      sCtx.lineTo(w, y);
      sCtx.stroke();
    }

    const padTop = 8;
    const padBottom = 4;
    const usableH = h - padTop - padBottom;

    sCtx.beginPath();
    sCtx.moveTo(0, h - padBottom);
    for (let i = 0; i < SPEC_SAMPLES; i++) {
      const x = (i / (SPEC_SAMPLES - 1)) * w;
      const y = h - padBottom - Math.pow(specValues[i], 0.85) * usableH;
      sCtx.lineTo(x, y);
    }
    sCtx.lineTo(w, h - padBottom);
    sCtx.closePath();
    sCtx.fillStyle = 'rgba(255, 255, 255, 0.14)';
    sCtx.fill();

    sCtx.beginPath();
    for (let i = 0; i < SPEC_SAMPLES; i++) {
      const x = (i / (SPEC_SAMPLES - 1)) * w;
      const y = h - padBottom - Math.pow(specValues[i], 0.85) * usableH;
      if (i === 0) sCtx.moveTo(x, y);
      else sCtx.lineTo(x, y);
    }
    sCtx.strokeStyle = '#ffffff';
    sCtx.lineWidth = 1.25;
    sCtx.stroke();

    const modes = Physics.getModes(state.shape === 'circle' ? 'circle' : 'square');
    for (let i = 0; i < modes.length; i++) {
      const x = ((modes[i].freq - Physics.FREQ_MIN) / (Physics.FREQ_MAX - Physics.FREQ_MIN)) * w;
      sCtx.fillStyle = 'rgba(255, 255, 255, 0.28)';
      sCtx.fillRect(Math.round(x), h - padBottom - 4, 1, 4);
    }

    const curX = ((state.freq - Physics.FREQ_MIN) / (Physics.FREQ_MAX - Physics.FREQ_MIN)) * w;
    const isLocked = state.resonanceLock > 0.72;
    sCtx.strokeStyle = isLocked ? '#22c55e' : '#ffffff';
    sCtx.lineWidth = 1.5;
    sCtx.beginPath();
    sCtx.moveTo(curX, 0);
    sCtx.lineTo(curX, h);
    sCtx.stroke();

    sCtx.fillStyle = isLocked ? '#22c55e' : '#ffffff';
    sCtx.fillRect(Math.round(curX) - 2, 2, 5, 5);
  }

  // Monochrome WALLHACK Terminal Live Audio Meter
  function renderMusicMeter(features) {
    const w = musicVizCanvas.width;
    const h = musicVizCanvas.height;
    const mCtx = musicVizCtx;

    mCtx.clearRect(0, 0, w, h);
    mCtx.fillStyle = '#000000';
    mCtx.fillRect(0, 0, w, h);

    mCtx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
    mCtx.lineWidth = 1;
    mCtx.beginPath();
    mCtx.moveTo(0, Math.round(h * 0.5) + 0.5);
    mCtx.lineTo(w, Math.round(h * 0.5) + 0.5);
    mCtx.stroke();

    const bands = features.bands;
    const count = bands.length;
    const gap = 2;
    const barW = (w - gap * (count + 1)) / count;
    const usableH = h - 8;

    for (let i = 0; i < count; i++) {
      const val = Math.max(0.03, Math.min(1, bands[i]));
      const bh = val * usableH;
      const x = gap + i * (barW + gap);
      const y = h - 4 - bh;
      const alpha = Math.min(1, 0.45 + val * 0.55);
      mCtx.fillStyle = 'rgba(255, 255, 255, ' + alpha.toFixed(2) + ')';
      mCtx.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.floor(barW)), Math.round(bh));
    }

    if (features.beatPulse > 0.08) {
      mCtx.fillStyle = features.beatPulse > 0.5 ? '#22c55e' : 'rgba(255, 255, 255, 0.65)';
      mCtx.fillRect(0, h - 2, w, 2);
    }

    meterBass.textContent = String(Math.round(features.bass * 100));
    meterMid.textContent = String(Math.round(features.mids * 100));
    meterHigh.textContent = String(Math.round(features.highs * 100));
    meterBeatLed.classList.toggle('hit', features.beatPulse > 0.45);
  }

  function updateHUD(beatPulse) {
    const roundedFreq = Math.round(state.effectiveFreq);
    hudFreq.textContent = roundedFreq + ' HZ';
    freqReadout.textContent = Math.round(state.freq) + ' HZ';

    const dom = state.dominantMode;
    const modeText = Physics.formatModeLabel(
      state.shape === 'circle' ? 'circle' : 'square',
      dom.m,
      dom.n,
      typeof dom.mix === 'number' ? dom.mix : state.mix
    );
    hudMode.textContent = modeText;

    hudLockLed.classList.remove('locked', 'partial', 'live');
    if (state.driverMode === 'music') {
      const src = MusicEngine.getSourceType();
      const spConnected = Boolean(npState && npState.spotifyConnected);
      const spPlaying = Boolean(spConnected && npState.spotifyTrack && npState.spotifyTrack.isPlaying);
      if (src) {
        hudLockLabel.textContent = spPlaying ? 'SPOTIFY LIVE' : 'MUSIC LIVE';
        if ((beatPulse || 0) > 0.35) {
          hudLockLed.classList.add('locked');
        } else {
          hudLockLed.classList.add('partial');
        }
      } else if (spConnected) {
        hudLockLabel.textContent = spPlaying ? 'SPOTIFY READY' : 'SPOTIFY IDLE';
        if (spPlaying) {
          hudLockLed.classList.add('partial');
        }
      } else {
        hudLockLabel.textContent = 'MUSIC IDLE';
      }
    } else if (state.driverMode === 'mode') {
      hudLockLabel.textContent = 'MODE LOCK';
      hudLockLed.classList.add('locked');
    } else {
      const lockPct = Math.round(state.resonanceLock * 100);
      hudLockLabel.textContent = 'LOCK ' + lockPct + '%';
      if (state.resonanceLock >= 0.75) {
        hudLockLed.classList.add('locked');
      } else if (state.resonanceLock >= 0.3) {
        hudLockLed.classList.add('partial');
      }
    }

    hudGrains.textContent = state.density.toLocaleString();

    const nearest = Physics.findNearestMode(state.shape === 'circle' ? 'circle' : 'square', state.freq);
    nearestModeLabel.textContent =
      'NEAREST: ' + Physics.formatModeLabel(state.shape === 'circle' ? 'circle' : 'square', nearest.m, nearest.n, nearest.mix);
    updateSectionSummaries();
  }

  function syncAudioEngine() {
    if (state.driverMode === 'music') {
      AudioEngine.update({ freq: state.effectiveFreq, drive: 0, resonanceLock: 0, running: false });
      return;
    }
    AudioEngine.update({
      freq: state.effectiveFreq,
      drive: state.drive,
      resonanceLock: state.resonanceLock,
      running: state.running
    });
  }

  function syncPlayerCard() {
    const src = MusicEngine.getSourceType();
    srcFile.classList.toggle('active', src === 'file');
    srcDemo.classList.toggle('active', src === 'demo');
    srcMic.classList.toggle('active', src === 'mic');
    srcTab.classList.toggle('active', src === 'tab');

    if (!src) {
      musicPlayerCard.hidden = true;
      return;
    }

    const track = MusicEngine.getTrackState();
    musicPlayerCard.hidden = false;
    musicTrackTitle.textContent = track.title;
    playerDot.classList.toggle('live', track.playing);

    const isFile = src === 'file';
    musicFileTransport.hidden = !isFile;
    musicVolumeRow.hidden = !(src === 'file' || src === 'demo');

    if (isFile) {
      btnMusicPlayPause.textContent = track.playing ? 'PAUSE' : 'PLAY';
      btnMusicLoop.setAttribute('aria-pressed', track.loop ? 'true' : 'false');
      if (!musicState.seeking && track.duration > 0) {
        musicSeek.max = String(track.duration);
        musicSeek.value = String(track.currentTime);
      }
      musicTimeReadout.textContent = formatTime(track.currentTime) + ' / ' + formatTime(track.duration);
    }
  }

  function pickModeByCentroid(centroid, avoidMode) {
    const modes = Physics.getModes(state.shape === 'circle' ? 'circle' : 'square');
    const maxIdx = modes.length - 1;
    const center = Math.max(0, Math.min(maxIdx, Math.round(centroid * maxIdx * 0.92)));
    const spread = Math.max(2, Math.floor(modes.length * 0.22));
    const low = Math.max(0, center - spread);
    const high = Math.min(maxIdx, center + spread);

    for (let attempt = 0; attempt < 8; attempt++) {
      const idx = low + Math.floor(Math.random() * (high - low + 1));
      const candidate = modes[idx];
      if (!avoidMode || candidate.freq !== avoidMode.freq) {
        return candidate;
      }
    }
    return modes[(center + 1) % modes.length];
  }

  function pickModeFromBand(bandIndex, avoidMode) {
    const modes = Physics.getModes(state.shape === 'circle' ? 'circle' : 'square');
    const third = Math.floor(modes.length / 3);
    const start = bandIndex === 0 ? 0 : bandIndex === 1 ? third : third * 2;
    const end = bandIndex === 2 ? modes.length : start + third;
    const span = Math.max(1, end - start);

    for (let attempt = 0; attempt < 6; attempt++) {
      const candidate = modes[start + Math.floor(Math.random() * span)];
      if (!avoidMode || candidate.freq !== avoidMode.freq) {
        return candidate;
      }
    }
    return modes[start];
  }

  function initMusicBasisGrids() {
    const shapeKey = state.shape === 'circle' ? 'circle' : 'square';
    const modes = Physics.getModes(shapeKey);
    const initialMode =
      state.dominantMode && state.dominantMode.freq
        ? Physics.findNearestMode(shapeKey, state.dominantMode.freq)
        : modes[Math.floor(modes.length * 0.45)];
    musicState.modeA = initialMode;
    musicState.modeB = initialMode;
    musicState.morphT = 1;
    musicState.morphDuration = 0.42;
    musicState.beatCount = 0;
    musicState.snareFlipGate = 0;
    Physics.computeSingleModeGrid(shapeKey, initialMode, state.rotation, musicState.gridA, state.plateScale);
    musicState.gridB.set(musicState.gridA);

    musicState.bandModes[0] = pickModeFromBand(0, null);
    musicState.bandModes[1] = pickModeFromBand(1, null);
    musicState.bandModes[2] = pickModeFromBand(2, null);
    Physics.computeSingleModeGrid(shapeKey, musicState.bandModes[0], state.rotation, musicState.gridBass, state.plateScale);
    Physics.computeSingleModeGrid(shapeKey, musicState.bandModes[1], state.rotation, musicState.gridMid, state.plateScale);
    Physics.computeSingleModeGrid(shapeKey, musicState.bandModes[2], state.rotation, musicState.gridHigh, state.plateScale);
    musicState.bandBeatCount = 0;
    musicState.bandSwapSlot = 0;

    musicState.sweepFreq = state.freq;
    musicState.lastSweepFreq = -1;

    Physics.blendFields([musicState.gridA], [1], shapeKey, field);
    sim.markFieldUpdated();
  }

  function rebuildField() {
    const shapeKey = state.shape === 'circle' ? 'circle' : 'square';
    const info = Physics.computeField(
      {
        shape: shapeKey,
        driverMode: state.driverMode === 'mode' ? 'mode' : 'frequency',
        freq: state.freq,
        m: state.m,
        n: state.n,
        mix: state.mix,
        rotation: state.rotation,
        scale: state.plateScale
      },
      field
    );

    state.resonanceLock = info.resonanceLock;
    state.dominantMode = info.dominantMode;
    state.effectiveFreq = info.effectiveFreq;

    sim.setResonanceLock(info.resonanceLock);
    sim.markFieldUpdated();

    updateHUD(0);
    renderSpectrum();
    syncAudioEngine();
  }

  function renderPresets() {
    const shapeKey = state.shape === 'circle' ? 'circle' : 'square';
    const presets = Physics.getPresets(shapeKey);
    presetShapeLabel.textContent = shapeKey === 'circle' ? 'CIRCLE' : state.shape === 'screen' ? 'SCREEN' : 'SQUARE';
    presetGrid.innerHTML = '';

    for (let i = 0; i < presets.length; i++) {
      const p = presets[i];
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'preset-btn' + (state.activePresetId === p.id ? ' active' : '');
      btn.dataset.presetId = p.id;

      const nameSpan = document.createElement('span');
      nameSpan.className = 'preset-name';
      nameSpan.textContent = p.name;

      const tagSpan = document.createElement('span');
      tagSpan.className = 'preset-tag';
      tagSpan.textContent = p.freq + ' HZ';

      btn.appendChild(nameSpan);
      btn.appendChild(tagSpan);

      btn.addEventListener('click', function () {
        applyPreset(p);
      });

      presetGrid.appendChild(btn);
    }
  }

  function syncPresetHighlight() {
    const buttons = presetGrid.querySelectorAll('.preset-btn');
    for (let i = 0; i < buttons.length; i++) {
      buttons[i].classList.toggle('active', buttons[i].dataset.presetId === state.activePresetId);
    }
  }

  function syncModeSliders() {
    if (state.shape === 'circle') {
      modeMSlider.min = '0';
      modeMSlider.max = '8';
      modeNSlider.min = '1';
      modeNSlider.max = '6';
      modeMLabel.textContent = 'MODE M (DIAMETERS)';
      modeNLabel.textContent = 'MODE N (CIRCLES)';
      state.m = Math.max(0, Math.min(8, state.m));
      state.n = Math.max(1, Math.min(6, state.n));
      squareSymmetryGroup.hidden = true;
      circleRotationGroup.hidden = false;
    } else {
      modeMSlider.min = '1';
      modeMSlider.max = '9';
      modeNSlider.min = '1';
      modeNSlider.max = '9';
      modeMLabel.textContent = 'MODE M (NODAL X)';
      modeNLabel.textContent = 'MODE N (NODAL Y)';
      state.m = Math.max(1, Math.min(9, state.m));
      state.n = Math.max(1, Math.min(9, state.n));
      squareSymmetryGroup.hidden = false;
      circleRotationGroup.hidden = true;
    }

    modeMSlider.value = String(state.m);
    modeNSlider.value = String(state.n);
    modeMReadout.textContent = String(state.m);
    modeNReadout.textContent = String(state.n);

    mixSlider.value = String(state.mix);
    mixReadout.textContent = (state.mix >= 0 ? '+' : '') + state.mix.toFixed(2);

    rotationSlider.value = String(state.rotation);
    rotationReadout.textContent = state.rotation + '°';
  }

  function applyPreset(preset) {
    state.freq = preset.freq;
    state.m = preset.m;
    state.n = preset.n;
    state.mix = preset.mix;
    state.activePresetId = preset.id;

    freqSlider.value = String(state.freq);
    syncModeSliders();
    syncPresetHighlight();

    if (state.driverMode === 'music') {
      if (!MusicEngine.getSourceType()) {
        setDriverMode('frequency');
        return;
      }
      if (state.musicStyle === 'morph' || state.musicStyle === 'edm') {
        triggerMusicMorphTo(preset, 0.36);
        musicState.beatCount = 0;
      } else {
        musicState.sweepFreq = preset.freq;
        musicState.lastSweepFreq = -1;
      }
      state.dominantMode = preset;
      state.effectiveFreq = preset.freq;
      updateHUD(0.6);
    } else {
      rebuildField();
    }
  }

  const SECTIONS_STORAGE_KEY = 'chladni_sections_v1';
  const sectionState = { driver: true, physics: true, surface: true, presets: false };
  try {
    const rawSec = window.localStorage && window.localStorage.getItem(SECTIONS_STORAGE_KEY);
    if (rawSec) {
      const parsed = JSON.parse(rawSec);
      if (parsed && typeof parsed === 'object') {
        ['driver', 'physics', 'surface', 'presets'].forEach(function (k) {
          if (typeof parsed[k] === 'boolean') sectionState[k] = parsed[k];
        });
      }
    }
  } catch (err) {}

  function saveSectionState() {
    try {
      if (window.localStorage) {
        window.localStorage.setItem(SECTIONS_STORAGE_KEY, JSON.stringify(sectionState));
      }
    } catch (err) {}
  }

  function applySectionState() {
    ['driver', 'physics', 'surface', 'presets'].forEach(function (k) {
      const open = Boolean(sectionState[k]);
      const sec = sectionEls[k];
      const body = sectionBodies[k];
      const caret = sectionCarets[k];
      if (!sec || !body) return;
      sec.hidden = false;
      sec.classList.toggle('is-open', open);
      body.hidden = !open;
      if (caret) caret.textContent = open ? '[-]' : '[+]';
      const btn = sec.querySelector('.section-toggle');
      if (btn) btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
  }

  function updateSectionSummaries() {
    if (!sectionSummaries.driver) return;
    if (driverSectionTitle) {
      driverSectionTitle.textContent =
        state.driverMode === 'music'
          ? '01 // MUSIC'
          : state.driverMode === 'mode'
            ? '01 // MODES'
            : '01 // FREQUENCY';
    }
    if (state.driverMode === 'music') {
      const src = MusicEngine.getSourceType();
      sectionSummaries.driver.textContent = src ? src.toUpperCase() : STYLE_LABELS[state.musicStyle] || 'IDLE';
    } else if (state.driverMode === 'mode') {
      sectionSummaries.driver.textContent = Physics.formatModeLabel(
        state.shape === 'circle' ? 'circle' : 'square',
        state.m,
        state.n,
        state.mix
      );
    } else {
      sectionSummaries.driver.textContent = Math.round(state.freq) + ' HZ';
    }

    if (sectionSummaries.physics) {
      sectionSummaries.physics.textContent =
        state.plateScale.toFixed(2) + '× · ' + Math.round(state.density / 1000) + 'K';
    }
    if (sectionSummaries.surface) {
      const artOn = Boolean(state.artColorSync && typeof lastExtractedPalette !== 'undefined' && lastExtractedPalette);
      const colLabel = artOn
        ? 'ART: ' + (ART_MODE_LABELS[state.artColorMode] || 'MOTION')
        : plateThemeName.textContent;
      sectionSummaries.surface.textContent = state.viewMode.toUpperCase() + ' · ' + colLabel;
    }
    if (sectionSummaries.presets) {
      sectionSummaries.presets.textContent = state.activePresetId ? state.activePresetId.toUpperCase() : 'CUSTOM';
    }
  }

  function openSection(key, scrollIntoView) {
    if (!(key in sectionState)) return;
    sectionState[key] = true;
    saveSectionState();
    applySectionState();
    if (scrollIntoView && sectionEls[key] && typeof sectionEls[key].scrollIntoView === 'function') {
      sectionEls[key].scrollIntoView({ block: 'nearest' });
    }
  }

  function toggleSection(key) {
    if (!(key in sectionState)) return;
    sectionState[key] = !sectionState[key];
    saveSectionState();
    applySectionState();
  }

  // Backward-compatible wrapper for existing call sites (handleAudioFile, SpotifyClient)
  function setPrimaryTab(tabKey) {
    openSection(tabKey, true);
  }

  sectionToggleBtns.forEach(function (btn) {
    btn.addEventListener('click', function () {
      if (settingsFilter && settingsFilter.value.trim()) return;
      toggleSection(btn.dataset.sectionToggle);
    });
  });

  function applySettingsFilter() {
    if (!settingsFilter) return;
    const raw = settingsFilter.value || '';
    const q = raw.trim().toLowerCase();
    btnClearFilter.hidden = !raw;

    if (!q) {
      settingItems.forEach(function (el) { el.hidden = false; });
      if (filterEmpty) filterEmpty.hidden = true;
      // Restore active driver pane visibility
      freqControls.hidden = state.driverMode !== 'frequency';
      modeControls.hidden = state.driverMode !== 'mode';
      musicControls.hidden = state.driverMode !== 'music';
      if (audioToneBlock) audioToneBlock.hidden = state.driverMode === 'music';
      applySectionState();
      return;
    }

    const terms = q.split(/\s+/);
    let totalMatches = 0;

    // Expose all driver panes while searching so hidden settings stay discoverable
    freqControls.hidden = false;
    modeControls.hidden = false;
    musicControls.hidden = false;
    if (audioToneBlock) audioToneBlock.hidden = false;

    ['driver', 'physics', 'surface', 'presets'].forEach(function (k) {
      const sec = sectionEls[k];
      const body = sectionBodies[k];
      const caret = sectionCarets[k];
      if (!sec || !body) return;
      const items = Array.prototype.slice.call(sec.querySelectorAll('.setting-item'));
      let secMatches = 0;
      items.forEach(function (item) {
        const hay = ((item.getAttribute('data-search') || '') + ' ' + (item.textContent || '')).toLowerCase();
        const hit = terms.every(function (t) { return hay.indexOf(t) !== -1; });
        item.hidden = !hit;
        if (hit) secMatches++;
      });
      sec.hidden = secMatches === 0;
      body.hidden = secMatches === 0;
      if (caret) caret.textContent = secMatches > 0 ? '[-]' : '[+]';
      totalMatches += secMatches;
    });

    if (filterEmpty) filterEmpty.hidden = totalMatches > 0;
  }

  if (settingsFilter) {
    settingsFilter.addEventListener('input', applySettingsFilter);
    settingsFilter.addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape' && settingsFilter.value) {
        ev.preventDefault();
        settingsFilter.value = '';
        applySettingsFilter();
      }
    });
  }
  if (btnClearFilter) {
    btnClearFilter.addEventListener('click', function () {
      settingsFilter.value = '';
      applySettingsFilter();
      settingsFilter.focus();
    });
  }

  applySectionState();

  function measureStageAspect() {
    if (!stageFrame) return window.innerWidth / Math.max(1, window.innerHeight);
    const rect = stageFrame.getBoundingClientRect();
    if (rect.width > 10 && rect.height > 10) {
      return rect.width / rect.height;
    }
    return window.innerWidth / Math.max(1, window.innerHeight);
  }

  function syncScreenAspect() {
    if (state.shape !== 'screen') return;
    sim.resizeForAspect(measureStageAspect());
    updateSurfaceHUD();
  }

  let resizeTimer = null;
  window.addEventListener('resize', function () {
    if (state.shape !== 'screen') return;
    if (resizeTimer !== null) clearTimeout(resizeTimer);
    resizeTimer = setTimeout(syncScreenAspect, 60);
  });

  function setShape(nextShape) {
    const normalized =
      nextShape === 'circle' ? 'circle' : nextShape === 'screen' ? 'screen' : 'square';
    if (state.shape === normalized) return;

    state.shape = normalized;
    shapeReadout.textContent = normalized.toUpperCase();
    document.body.classList.toggle('shape-screen', normalized === 'screen');

    requestAnimationFrame(function () {
      const aspect = normalized === 'screen' ? measureStageAspect() : 1;
      sim.setShape(normalized, aspect);
      updateSurfaceHUD();
    });
    sim.setShape(normalized, normalized === 'screen' ? measureStageAspect() : 1);

    const physShape = normalized === 'circle' ? 'circle' : 'square';
    specValues = Physics.evaluateSpectrum(physShape, specFreqs);

    const defaultPreset =
      physShape === 'circle' ? Physics.getPresets('circle')[2] : Physics.getPresets('square')[3];
    state.freq = defaultPreset.freq;
    state.m = defaultPreset.m;
    state.n = defaultPreset.n;
    state.mix = defaultPreset.mix;
    state.activePresetId = defaultPreset.id;
    state.dominantMode = defaultPreset;
    state.effectiveFreq = defaultPreset.freq;
    freqSlider.value = String(state.freq);

    syncModeSliders();
    renderPresets();
    updateSurfaceHUD();

    if (state.driverMode === 'music') {
      initMusicBasisGrids();
      updateHUD(0);
      renderSpectrum();
    } else {
      rebuildField();
    }
  }

  function setDriverMode(nextMode) {
    const normalized =
      nextMode === 'mode' ? 'mode' : nextMode === 'music' ? 'music' : 'frequency';
    state.driverMode = normalized;

    driverFreq.classList.toggle('active', normalized === 'frequency');
    driverMode.classList.toggle('active', normalized === 'mode');
    driverMusic.classList.toggle('active', normalized === 'music');

    freqControls.hidden = normalized !== 'frequency';
    modeControls.hidden = normalized !== 'mode';
    musicControls.hidden = normalized !== 'music';
    if (audioToneBlock) audioToneBlock.hidden = normalized === 'music';
    openSection('driver', false);
    if (settingsFilter && settingsFilter.value.trim()) {
      settingsFilter.value = '';
      applySettingsFilter();
    }
    updateSectionSummaries();

    if (normalized === 'mode' && state.dominantMode) {
      state.m = state.dominantMode.m;
      state.n = state.dominantMode.n;
      if (state.shape !== 'circle' && typeof state.dominantMode.mix === 'number') {
        state.mix = state.dominantMode.mix;
      }
      syncModeSliders();
    }

    if (normalized === 'music') {
      syncAudioEngine();
      initMusicBasisGrids();
      syncPlayerCard();
      updateHUD(0);
      renderMusicMeter({
        bass: 0,
        mids: 0,
        highs: 0,
        beatPulse: 0,
        bands: new Float32Array(window.Chladni.Music.BAND_COUNT)
      });
    } else {
      sim.setDrive(state.drive);
      sim.setConvergeBias(1.0);
      sim.setVisualPulse(0);
      rebuildField();
    }
  }

  function setMusicStyle(nextStyle) {
    const normalized =
      STYLE_ORDER.indexOf(nextStyle) !== -1 ? nextStyle : 'morph';
    state.musicStyle = normalized;
    musicStyleReadout.textContent = STYLE_LABELS[normalized];

    const isRaw = normalized === 'raw';
    plateRingRow.hidden = isRaw;
    kickScatterRow.hidden = isRaw;
    beatHoldRow.hidden = normalized === 'sweep' || isRaw;
    rawAudioNote.hidden = !isRaw;
    musicSensLabel.textContent = isRaw ? 'PREAMP GAIN' : 'SENSITIVITY';

    if (normalized !== 'edm') {
      sim.setConvergeBias(1.0);
    }

    if (state.driverMode === 'music') {
      if (isRaw) {
        ensureRawModeGrids(state.shape === 'circle' ? 'circle' : 'square');
      } else if (normalized === 'sweep') {
        musicState.lastSweepFreq = -1;
      } else if (normalized === 'morph' || normalized === 'edm') {
        musicState.morphT = 1;
        musicState.beatCount = 0;
        musicState.snareFlipGate = 0;
        Physics.blendFields([musicState.gridA], [1], state.shape === 'circle' ? 'circle' : 'square', field);
        sim.markFieldUpdated();
      }
    }
  }

  function updateStageHint() {
    if (state.viewMode === 'thermal') {
      stageHint.textContent =
        state.tool === 'sprinkle' ? '> DRAG ON PLATE TO STOKE HEAT' : '> DRAG ON PLATE TO QUENCH METAL';
    } else {
      stageHint.textContent =
        state.tool === 'sprinkle' ? '> DRAG ON PLATE TO SPRINKLE SAND' : '> DRAG ON PLATE TO BRUSH SAND';
    }
    btnToolToggle.textContent = 'TOOL: ' + state.tool.toUpperCase();
  }

  function setTool(nextTool) {
    state.tool = nextTool === 'stir' ? 'stir' : 'sprinkle';
    updateStageHint();
  }

  function setViewMode(nextMode) {
    const normalized =
      nextMode === 'thermal' ? 'thermal' : nextMode === 'hybrid' ? 'hybrid' : 'sand';
    state.viewMode = normalized;
    sim.setViewMode(normalized);
    viewModeReadout.textContent = normalized.toUpperCase();

    sandMaterialGroup.hidden = normalized === 'thermal';
    fieldToggleRow.classList.toggle('is-disabled', normalized !== 'sand');
    updateStageHint();
    updateSectionSummaries();
  }

  function cycleViewMode() {
    setViewMode(cycleList(VIEW_ORDER, state.viewMode, 1));
  }

  function setSandPhysics(nextPhysics) {
    const normalized =
      nextPhysics === 'classic' ? 'classic' : nextPhysics === 'even' ? 'even' : 'collisions';
    const prevPhysics = state.sandPhysics;
    state.sandPhysics = normalized;
    sim.setSandPhysics(normalized);
    sandPhysicsReadout.textContent = PHYSICS_LABELS[normalized];

    if (prevPhysics !== normalized) {
      const targetDensity = normalized === 'collisions' ? lastCollisionDensity : lastDustDensity;
      if (state.density !== targetDensity) {
        state.density = targetDensity;
        densitySlider.value = String(state.density);
        densityReadout.textContent = state.density.toLocaleString();
        hudGrains.textContent = state.density.toLocaleString();
        sim.setActiveCount(state.density);
      }
    }
    updateSurfaceHUD();
  }

  function setRunning(nextRunning) {
    state.running = Boolean(nextRunning);
    btnPlayPause.textContent = state.running ? 'PAUSE' : 'PLAY';
    btnPlayPause.classList.toggle('is-paused', !state.running);
    syncAudioEngine();
  }

  let fsIdleTimer = null;

  function scheduleFullscreenHide() {
    if (fsIdleTimer !== null) clearTimeout(fsIdleTimer);
    if (!state.fullscreen) return;
    document.body.classList.add('fs-ui-visible');
    document.body.classList.remove('cursor-idle');
    fsIdleTimer = setTimeout(function () {
      if (!state.fullscreen) return;
      document.body.classList.remove('fs-ui-visible');
      document.body.classList.add('cursor-idle');
      fsIdleTimer = null;
    }, 2000);
  }

  function applyFullscreenVisuals(active) {
    state.fullscreen = active;
    document.body.classList.toggle('fullscreen-mode', active);
    btnCinema.classList.toggle('is-active', active);
    if (active) {
      document.body.classList.remove('fs-ui-visible');
      document.body.classList.add('cursor-idle');
    } else {
      if (fsIdleTimer !== null) {
        clearTimeout(fsIdleTimer);
        fsIdleTimer = null;
      }
      document.body.classList.remove('fs-ui-visible', 'cursor-idle');
    }
    requestAnimationFrame(syncScreenAspect);
  }

  function toggleFullscreen(forceState) {
    const next = typeof forceState === 'boolean' ? forceState : !state.fullscreen;
    applyFullscreenVisuals(next);

    if (next) {
      if (document.documentElement.requestFullscreen && !document.fullscreenElement) {
        document.documentElement.requestFullscreen().catch(function () {});
      }
    } else if (document.fullscreenElement && document.exitFullscreen) {
      document.exitFullscreen().catch(function () {});
    }
  }

  window.addEventListener('pointermove', function () {
    if (!state.fullscreen) return;
    scheduleFullscreenHide();
  });

  document.addEventListener('fullscreenchange', function () {
    if (!document.fullscreenElement && state.fullscreen) {
      applyFullscreenVisuals(false);
    } else {
      requestAnimationFrame(syncScreenAspect);
    }
  });

  function setAudioEnabled(nextFlag) {
    const active = AudioEngine.setEnabled(nextFlag);
    audioToggle.setAttribute('aria-checked', active ? 'true' : 'false');
    audioToggle.textContent = active ? 'ON' : 'OFF';
    volumeWrap.classList.toggle('is-disabled', !active);
    syncAudioEngine();
  }

  function toggleAudio() {
    setAudioEnabled(!AudioEngine.isEnabled());
  }

  function setFieldOverlay(nextFlag) {
    state.showField = Boolean(nextFlag);
    fieldToggle.setAttribute('aria-checked', state.showField ? 'true' : 'false');
    fieldToggle.textContent = state.showField ? 'ON' : 'OFF';
    sim.setShowField(state.showField);
  }

  function toggleFieldOverlay() {
    setFieldOverlay(!state.showField);
  }

  function setHelpOpen(open) {
    helpDrawer.hidden = !open;
    btnHelpToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    helpChevron.textContent = open ? 'v' : '^';
  }

  btnHelpToggle.addEventListener('click', function () {
    setHelpOpen(helpDrawer.hidden);
  });
  btnHelpClose.addEventListener('click', function () {
    setHelpOpen(false);
  });

  async function handleAudioFile(file) {
    if (!file) return;
    setPrimaryTab('driver');
    if (state.driverMode !== 'music') {
      setDriverMode('music');
    }
    showMusicStatus('LOADING ' + file.name.toUpperCase() + '...', false);
    const metaPromise =
      window.Chladni.Spotify && typeof window.Chladni.Spotify.parseAudioFileMetadata === 'function'
        ? window.Chladni.Spotify.parseAudioFileMetadata(file)
        : Promise.resolve(null);
    const res = await MusicEngine.loadFile(file);
    if (!res.ok) {
      showMusicStatus((res.error || 'COULD NOT PLAY AUDIO FILE.').toUpperCase(), true);
    } else if (res.message) {
      showMusicStatus(res.message.toUpperCase(), false);
    } else {
      showMusicStatus('', false);
    }
    syncPlayerCard();
    const meta = await metaPromise;
    if (meta && MusicEngine.getSourceType() === 'file') {
      setLocalNowPlaying(meta);
    }
  }

  MusicEngine.setOnStateChange(function (ev) {
    syncPlayerCard();
    if (ev === 'stopped' && npState.source === 'file') {
      clearLocalNowPlaying();
    }
    updateHUD(0);
  });

  // Now Playing / Spotify PKCE Integration
  const npState = {
    source: null, // null | 'spotify' | 'file' | 'preview'
    collapsed: false,
    spotifyConnected: false,
    spotifyAutoSwitched: false,
    spotifyTrack: null,
    localMeta: null,
    previewTrack: null,
    lastProgressUpdate: 0,
    lastLocalArtUrl: null
  };

  function showNpSetupError(msg) {
    if (!msg) {
      npSetupErrorSet('');
      return;
    }
    npSetupErrorSet(msg);
  }

  function npSetupErrorSet(msg) {
    spotifySetupError.hidden = !msg;
    spotifySetupError.textContent = msg;
  }

  function showNpCardError(msg) {
    npCardError.hidden = !msg;
    npCardError.textContent = msg || '';
  }

  function renderNowPlayingDock() {
    // Priority: active local file -> preview -> live Spotify track
    const fileActive = MusicEngine.getSourceType() === 'file' && Boolean(npState.localMeta);
    const previewActive = Boolean(npState.previewTrack);
    const spActive = Boolean(npState.spotifyTrack);

    if (fileActive) {
      npState.source = 'file';
      npIdleBar.hidden = true;
      npSetupBox.hidden = true;
      npCard.hidden = false;
      npSourceLabel.textContent = 'LOCAL FILE';
      const ts = MusicEngine.getTrackState();
      npLiveDot.classList.toggle('live', ts.playing);
      npTitle.textContent = npState.localMeta.title || ts.title || 'Audio Track';
      npArtist.textContent = npState.localMeta.artist || 'Local File';
      if (npState.localMeta.artUrl) {
        npArtImg.src = npState.localMeta.artUrl;
        npArtImg.hidden = false;
        npArtFallback.hidden = true;
      } else {
        npArtImg.hidden = true;
        npArtFallback.hidden = false;
      }
      npControls.hidden = false;
      btnNpPrev.hidden = true;
      btnNpNext.hidden = true;
      btnNpPlayPause.textContent = ts.playing ? '||' : '>';
      showNpCardError('');
      if (state.artColorSync) applyArtColorsForCurrentTrack();
      return;
    }

    if (previewActive) {
      npState.source = 'preview';
      npIdleBar.hidden = true;
      npSetupBox.hidden = true;
      npCard.hidden = false;
      npSourceLabel.textContent = 'SPOTIFY';
      npLiveDot.classList.toggle('live', Boolean(npState.previewTrack.isPlaying));
      npTitle.textContent = npState.previewTrack.title || '';
      npArtist.textContent = npState.previewTrack.artist || '';
      if (npState.previewTrack.artUrl) {
        npArtImg.src = npState.previewTrack.artUrl;
        npArtImg.hidden = false;
        npArtFallback.hidden = true;
      } else {
        npArtImg.hidden = true;
        npArtFallback.hidden = false;
      }
      npControls.hidden = false;
      btnNpPrev.hidden = false;
      btnNpNext.hidden = false;
      btnNpPlayPause.textContent = npState.previewTrack.isPlaying ? '||' : '>';
      showNpCardError('');
      if (state.artColorSync) applyArtColorsForCurrentTrack();
      return;
    }

    if (spActive) {
      npState.source = 'spotify';
      npIdleBar.hidden = true;
      npSetupBox.hidden = true;
      npCard.hidden = false;
      npSourceLabel.textContent = 'SPOTIFY';
      npLiveDot.classList.toggle('live', npState.spotifyTrack.isPlaying);
      npTitle.textContent = npState.spotifyTrack.title;
      npArtist.textContent = npState.spotifyTrack.artist;
      if (npState.spotifyTrack.artUrl) {
        if (npArtImg.src !== npState.spotifyTrack.artUrl) {
          npArtImg.src = npState.spotifyTrack.artUrl;
        }
        npArtImg.hidden = false;
        npArtFallback.hidden = true;
      } else {
        npArtImg.hidden = true;
        npArtFallback.hidden = false;
      }
      npControls.hidden = false;
      btnNpPrev.hidden = false;
      btnNpNext.hidden = false;
      btnNpPlayPause.textContent = npState.spotifyTrack.isPlaying ? '||' : '>';
      if (state.artColorSync) applyArtColorsForCurrentTrack();
      return;
    }

    // Idle / Disconnected state
    npState.source = null;
    npCard.hidden = true;
    if (!npSetupBox.hidden) {
      npIdleBar.hidden = true;
      return;
    }
    npIdleBar.hidden = false;
    if (npState.spotifyConnected) {
      npIdleLabel.textContent = '◆ SPOTIFY: IDLE';
      btnSpotifyEditId.hidden = true;
      btnSpotifySetup.hidden = true;
      btnSpotifyDisconnectIdle.hidden = false;
    } else {
      const hasSavedId = Boolean(SpotifyClient.getClientId());
      npIdleLabel.textContent = hasSavedId ? 'SPOTIFY [SAVED]' : 'SPOTIFY';
      btnSpotifyEditId.hidden = !hasSavedId;
      btnSpotifySetup.hidden = false;
      btnSpotifyDisconnectIdle.hidden = true;
    }
  }

  function setLocalNowPlaying(meta) {
    if (npState.lastLocalArtUrl && npState.lastLocalArtUrl !== meta.artUrl) {
      URL.revokeObjectURL(npState.lastLocalArtUrl);
    }
    npState.lastLocalArtUrl = meta.artUrl || null;
    npState.localMeta = meta;
    renderNowPlayingDock();
  }

  function clearLocalNowPlaying() {
    if (npState.lastLocalArtUrl) {
      URL.revokeObjectURL(npState.lastLocalArtUrl);
      npState.lastLocalArtUrl = null;
    }
    npState.localMeta = null;
    renderNowPlayingDock();
  }

  function updateNowPlayingProgress(now) {
    if (npCard.hidden) return;
    if (now - npState.lastProgressUpdate < 250) return;
    npState.lastProgressUpdate = now;

    if (npState.source === 'file') {
      const ts = MusicEngine.getTrackState();
      const dur = ts.duration > 0 ? ts.duration : 0;
      const pct = dur > 0 ? Math.min(100, (ts.currentTime / dur) * 100) : 0;
      npProgressFill.style.width = pct.toFixed(1) + '%';
      npProgressTime.textContent = formatTime(ts.currentTime) + ' / ' + formatTime(dur);
      btnNpPlayPause.textContent = ts.playing ? '||' : '>';
      npLiveDot.classList.toggle('live', ts.playing);
      return;
    }

    const tr = npState.source === 'preview' ? npState.previewTrack : npState.spotifyTrack;
    if (!tr) return;
    const elapsedMs = tr.isPlaying
      ? Math.min(tr.durationMs || Infinity, tr.progressMs + Math.max(0, now - tr.fetchedAt))
      : tr.progressMs;
    const pct = tr.durationMs > 0 ? Math.min(100, (elapsedMs / tr.durationMs) * 100) : 0;
    npProgressFill.style.width = pct.toFixed(1) + '%';
    npProgressTime.textContent = formatTime(elapsedMs / 1000) + ' / ' + formatTime(tr.durationMs / 1000);
  }

  const SpotifyClient = window.Chladni.Spotify.createSpotifyClient({
    onUpdate: function (payload) {
      const wasConnected = npState.spotifyConnected;
      npState.spotifyConnected = Boolean(payload.connected);
      npState.spotifyTrack = payload.track || null;

      if (npState.spotifyConnected && !npState.spotifyAutoSwitched) {
        npState.spotifyAutoSwitched = true;
        setPrimaryTab('driver');
        setDriverMode('music');
        if (!MusicEngine.getSourceType()) {
          showMusicStatus(
            payload.playing
              ? '◆ SPOTIFY PLAYING — CLICK TAB OR MIC TO CAPTURE AUDIO'
              : '◆ SPOTIFY CONNECTED — CLICK TAB OR MIC TO CAPTURE AUDIO',
            false
          );
        }
      } else if (!npState.spotifyConnected) {
        npState.spotifyAutoSwitched = false;
        if (wasConnected && !payload.error && musicStatus.textContent.indexOf('◆ SPOTIFY ') === 0) {
          showMusicStatus('', false);
        }
      }

      if (payload.error && npState.source === 'spotify') {
        showNpCardError(payload.error.toUpperCase());
      } else if (payload.error && !payload.connected) {
        npIdleBar.hidden = true;
        npSetupBox.hidden = false;
        btnSpotifyClearId.hidden = !SpotifyClient.getClientId();
        showNpSetupError(payload.error.toUpperCase());
      } else {
        showNpCardError('');
      }
      renderNowPlayingDock();
      updateHUD(0);
    }
  });

  function openSpotifySetupBox() {
    const savedId = SpotifyClient.getClientId();
    spotifyClientIdInput.value = savedId;
    btnSpotifyClearId.hidden = !savedId;
    showNpSetupError('');
    npIdleBar.hidden = true;
    npSetupBox.hidden = false;
    spotifyClientIdInput.focus();
  }

  spotifyRedirectUri.textContent = SpotifyClient.getRedirectUri();
  spotifyLocalhostWarn.hidden = !SpotifyClient.isLocalhostWarning();
  spotifyClientIdInput.value = SpotifyClient.getClientId();
  btnSpotifyClearId.hidden = !spotifyClientIdInput.value;

  spotifyClientIdInput.addEventListener('input', function () {
    const saved = SpotifyClient.setClientId(spotifyClientIdInput.value);
    btnSpotifyClearId.hidden = !saved;
  });

  spotifyClientIdInput.addEventListener('keydown', function (ev) {
    if (ev.key === 'Enter') {
      ev.preventDefault();
      btnSpotifyAuth.click();
    }
  });

  btnSpotifySetup.addEventListener('click', async function () {
    const savedId = SpotifyClient.getClientId();
    if (savedId) {
      try {
        await SpotifyClient.connect(savedId);
      } catch (err) {
        openSpotifySetupBox();
        showNpSetupError(((err && err.message) || 'FAILED TO START AUTHORIZATION.').toUpperCase());
      }
      return;
    }
    openSpotifySetupBox();
  });

  btnSpotifyEditId.addEventListener('click', function () {
    openSpotifySetupBox();
  });

  btnSpotifyClearId.addEventListener('click', function () {
    SpotifyClient.clearClientId();
    spotifyClientIdInput.value = '';
    btnSpotifyClearId.hidden = true;
    showNpSetupError('');
    renderNowPlayingDock();
  });

  btnSpotifyCancel.addEventListener('click', function () {
    npSetupBox.hidden = true;
    showNpSetupError('');
    renderNowPlayingDock();
  });

  btnCopyRedirectUri.addEventListener('click', function () {
    const uri = SpotifyClient.getRedirectUri();
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(uri).then(function () {
        btnCopyRedirectUri.textContent = 'COPIED';
        setTimeout(function () { btnCopyRedirectUri.textContent = 'COPY'; }, 1400);
      }).catch(function () {});
    }
  });

  btnSpotifyAuth.addEventListener('click', async function () {
    showNpSetupError('');
    try {
      await SpotifyClient.connect(spotifyClientIdInput.value);
    } catch (err) {
      showNpSetupError(((err && err.message) || 'FAILED TO START AUTHORIZATION.').toUpperCase());
    }
  });

  btnSpotifyDisconnectIdle.addEventListener('click', function () {
    SpotifyClient.disconnect();
    renderNowPlayingDock();
  });

  btnNpCollapse.addEventListener('click', function () {
    npState.collapsed = !npState.collapsed;
    npCard.classList.toggle('is-collapsed', npState.collapsed);
    btnNpCollapse.setAttribute('aria-expanded', npState.collapsed ? 'false' : 'true');
    btnNpCollapse.textContent = npState.collapsed ? '+' : '_';
  });

  btnNpDisconnect.addEventListener('click', function () {
    if (npState.source === 'file') {
      clearLocalNowPlaying();
    } else if (npState.source === 'preview') {
      npState.previewTrack = null;
      renderNowPlayingDock();
    } else {
      SpotifyClient.disconnect();
      renderNowPlayingDock();
    }
  });

  btnNpPrev.addEventListener('click', function () {
    if (npState.source === 'spotify') SpotifyClient.prevTrack();
  });
  btnNpPlayPause.addEventListener('click', function () {
    if (npState.source === 'file') {
      MusicEngine.togglePlay();
      syncPlayerCard();
      renderNowPlayingDock();
    } else if (npState.source === 'spotify') {
      SpotifyClient.togglePlay();
    } else if (npState.source === 'preview' && npState.previewTrack) {
      npState.previewTrack.isPlaying = !npState.previewTrack.isPlaying;
      npState.previewTrack.fetchedAt = performance.now();
      renderNowPlayingDock();
    }
  });
  btnNpNext.addEventListener('click', function () {
    if (npState.source === 'spotify') SpotifyClient.nextTrack();
  });

  // Verification helper to preview the Now Playing card without a live OAuth session
  window.Chladni._previewNowPlaying = function (track) {
    npState.previewTrack = track
      ? Object.assign({ fetchedAt: performance.now(), isPlaying: true, progressMs: 74000, durationMs: 222000 }, track)
      : null;
    renderNowPlayingDock();
  };

  SpotifyClient.init();

  // Wire Driver Sub-tabs
  driverFreq.addEventListener('click', function () { setDriverMode('frequency'); });
  driverMode.addEventListener('click', function () { setDriverMode('mode'); });
  driverMusic.addEventListener('click', function () { setDriverMode('music'); });

  // Frequency controls
  function setFreq(val) {
    state.freq = Math.max(Physics.FREQ_MIN, Math.min(Physics.FREQ_MAX, Math.round(val)));
    freqSlider.value = String(state.freq);
    state.activePresetId = null;
    syncPresetHighlight();
    rebuildField();
  }
  freqSlider.addEventListener('input', function () { setFreq(Number(freqSlider.value)); });
  freqPrev.addEventListener('click', function () { setFreq(state.freq - 10); });
  freqNext.addEventListener('click', function () { setFreq(state.freq + 10); });

  btnSnapResonance.addEventListener('click', function () {
    const nearest = Physics.findNearestMode(state.shape === 'circle' ? 'circle' : 'square', state.freq);
    state.freq = nearest.freq;
    state.m = nearest.m;
    state.n = nearest.n;
    if (state.shape !== 'circle') state.mix = nearest.mix;
    freqSlider.value = String(state.freq);
    syncModeSliders();
    rebuildField();
  });

  // Direct Mode controls
  function setModeM(val) {
    const min = Number(modeMSlider.min);
    const max = Number(modeMSlider.max);
    state.m = Math.max(min, Math.min(max, Math.round(val)));
    modeMSlider.value = String(state.m);
    modeMReadout.textContent = String(state.m);
    state.activePresetId = null;
    syncPresetHighlight();
    rebuildField();
  }
  function setModeN(val) {
    const min = Number(modeNSlider.min);
    const max = Number(modeNSlider.max);
    state.n = Math.max(min, Math.min(max, Math.round(val)));
    modeNSlider.value = String(state.n);
    modeNReadout.textContent = String(state.n);
    state.activePresetId = null;
    syncPresetHighlight();
    rebuildField();
  }
  modeMSlider.addEventListener('input', function () { setModeM(Number(modeMSlider.value)); });
  modeMPrev.addEventListener('click', function () { setModeM(state.m - 1); });
  modeMNext.addEventListener('click', function () { setModeM(state.m + 1); });
  modeNSlider.addEventListener('input', function () { setModeN(Number(modeNSlider.value)); });
  modeNPrev.addEventListener('click', function () { setModeN(state.n - 1); });
  modeNNext.addEventListener('click', function () { setModeN(state.n + 1); });

  function setMix(val) {
    state.mix = Math.max(-1, Math.min(1, Number(val)));
    mixSlider.value = String(state.mix);
    mixReadout.textContent = (state.mix >= 0 ? '+' : '') + state.mix.toFixed(2);
    state.activePresetId = null;
    syncPresetHighlight();
    rebuildField();
  }
  mixSlider.addEventListener('input', function () { setMix(Number(mixSlider.value)); });
  symPrev.addEventListener('click', function () { setMix(-1); });
  symNext.addEventListener('click', function () { setMix(1); });

  function setRotation(val) {
    state.rotation = Math.max(0, Math.min(180, Math.round(val)));
    rotationSlider.value = String(state.rotation);
    rotationReadout.textContent = state.rotation + '°';
    musicState.rawModeShape = null;
    rebuildField();
  }
  rotationSlider.addEventListener('input', function () { setRotation(Number(rotationSlider.value)); });
  rotPrev.addEventListener('click', function () { setRotation(state.rotation - 15); });
  rotNext.addEventListener('click', function () { setRotation(state.rotation + 15); });

  // Music UI wiring
  srcFile.addEventListener('click', function () {
    audioFileInput.value = '';
    audioFileInput.click();
  });
  audioFileInput.addEventListener('change', function () {
    const file = audioFileInput.files && audioFileInput.files[0];
    if (file) handleAudioFile(file);
  });
  srcDemo.addEventListener('click', async function () {
    showMusicStatus('', false);
    const res = await MusicEngine.startDemo();
    if (!res.ok) showMusicStatus((res.error || 'COULD NOT START DEMO BEAT.').toUpperCase(), true);
    syncPlayerCard();
  });
  srcMic.addEventListener('click', async function () {
    showMusicStatus('REQUESTING MICROPHONE ACCESS...', false);
    const res = await MusicEngine.startMic();
    if (!res.ok) showMusicStatus((res.error || 'MICROPHONE ACCESS FAILED.').toUpperCase(), true);
    else showMusicStatus('MIC ACTIVE (MONITORING MUTED TO AVOID FEEDBACK).', false);
    syncPlayerCard();
  });
  srcTab.addEventListener('click', async function () {
    showMusicStatus('PICK A TAB OR SCREEN AND CHECK "SHARE AUDIO".', false);
    const res = await MusicEngine.startTabAudio();
    if (!res.ok) showMusicStatus((res.error || 'TAB AUDIO CAPTURE FAILED.').toUpperCase(), true);
    else showMusicStatus('', false);
    syncPlayerCard();
  });
  btnMusicStop.addEventListener('click', function () {
    MusicEngine.stop();
    showMusicStatus('', false);
    syncPlayerCard();
  });
  btnMusicPlayPause.addEventListener('click', function () {
    MusicEngine.togglePlay();
    syncPlayerCard();
  });
  btnMusicLoop.addEventListener('click', function () {
    const track = MusicEngine.getTrackState();
    MusicEngine.setLoop(!track.loop);
    syncPlayerCard();
  });
  musicSeek.addEventListener('pointerdown', function () { musicState.seeking = true; });
  musicSeek.addEventListener('pointerup', function () { musicState.seeking = false; });
  musicSeek.addEventListener('input', function () {
    const sec = Number(musicSeek.value);
    MusicEngine.seek(sec);
    const track = MusicEngine.getTrackState();
    musicTimeReadout.textContent = formatTime(sec) + ' / ' + formatTime(track.duration);
  });
  musicVolumeSlider.addEventListener('input', function () {
    const pct = Number(musicVolumeSlider.value);
    musicVolumeReadout.textContent = pct + '%';
    MusicEngine.setPlaybackVolume(pct / 100);
  });

  musicStylePrev.addEventListener('click', function () { setMusicStyle(cycleList(STYLE_ORDER, state.musicStyle, -1)); });
  musicStyleNext.addEventListener('click', function () { setMusicStyle(cycleList(STYLE_ORDER, state.musicStyle, 1)); });

  function setSensitivityPct(pct) {
    const clamped = Math.max(40, Math.min(300, Math.round(pct)));
    state.musicSensitivity = clamped / 100;
    musicSensSlider.value = String(clamped);
    musicSensReadout.textContent = clamped + '%';
  }
  musicSensSlider.addEventListener('input', function () { setSensitivityPct(Number(musicSensSlider.value)); });
  musicSensPrev.addEventListener('click', function () { setSensitivityPct(Math.round(state.musicSensitivity * 100) - 10); });
  musicSensNext.addEventListener('click', function () { setSensitivityPct(Math.round(state.musicSensitivity * 100) + 10); });

  function setPlateRing(ms) {
    const clamped = Math.max(50, Math.min(700, Math.round(ms)));
    state.plateRingMs = clamped;
    plateRingSlider.value = String(clamped);
    plateRingReadout.textContent = clamped + ' MS';
  }
  plateRingSlider.addEventListener('input', function () { setPlateRing(Number(plateRingSlider.value)); });
  plateRingPrev.addEventListener('click', function () { setPlateRing(state.plateRingMs - 20); });
  plateRingNext.addEventListener('click', function () { setPlateRing(state.plateRingMs + 20); });

  function setBeatHold(val) {
    const clamped = Math.max(1, Math.min(8, Math.round(val)));
    state.beatHold = clamped;
    beatHoldSlider.value = String(clamped);
    beatHoldReadout.textContent = clamped + (clamped === 1 ? ' BEAT' : ' BEATS');
  }
  beatHoldSlider.addEventListener('input', function () { setBeatHold(Number(beatHoldSlider.value)); });
  beatHoldPrev.addEventListener('click', function () { setBeatHold(state.beatHold - 1); });
  beatHoldNext.addEventListener('click', function () { setBeatHold(state.beatHold + 1); });

  function setKickScatterPct(pct) {
    const clamped = Math.max(0, Math.min(100, Math.round(pct)));
    state.kickScatter = clamped / 100;
    kickScatterSlider.value = String(clamped);
    kickScatterReadout.textContent = clamped + '%';
  }
  kickScatterSlider.addEventListener('input', function () { setKickScatterPct(Number(kickScatterSlider.value)); });
  kickScatterPrev.addEventListener('click', function () { setKickScatterPct(Math.round(state.kickScatter * 100) - 5); });
  kickScatterNext.addEventListener('click', function () { setKickScatterPct(Math.round(state.kickScatter * 100) + 5); });

  // Physics tab wiring
  shapePrev.addEventListener('click', function () { setShape(cycleList(SHAPE_ORDER, state.shape, -1)); });
  shapeNext.addEventListener('click', function () { setShape(cycleList(SHAPE_ORDER, state.shape, 1)); });
  sandPhysicsPrev.addEventListener('click', function () { setSandPhysics(cycleList(PHYSICS_ORDER, state.sandPhysics, -1)); });
  sandPhysicsNext.addEventListener('click', function () { setSandPhysics(cycleList(PHYSICS_ORDER, state.sandPhysics, 1)); });

  function setPlateScalePct(pct) {
    const clamped = Math.max(50, Math.min(250, Math.round(pct / 5) * 5));
    state.plateScale = clamped / 100;
    scaleSlider.value = String(clamped);
    scaleReadout.textContent = state.plateScale.toFixed(2) + '×';
    sim.setPlateScale(state.plateScale);

    if (state.driverMode === 'music') {
      const shapeKey = state.shape === 'circle' ? 'circle' : 'square';
      musicState.rawModeShape = null;
      if (musicState.modeA) {
        Physics.computeSingleModeGrid(shapeKey, musicState.modeA, state.rotation, musicState.gridA, state.plateScale);
      }
      if (musicState.modeB) {
        Physics.computeSingleModeGrid(shapeKey, musicState.modeB, state.rotation, musicState.gridB, state.plateScale);
      }
      if (musicState.bandModes[0]) {
        Physics.computeSingleModeGrid(shapeKey, musicState.bandModes[0], state.rotation, musicState.gridBass, state.plateScale);
      }
      if (musicState.bandModes[1]) {
        Physics.computeSingleModeGrid(shapeKey, musicState.bandModes[1], state.rotation, musicState.gridMid, state.plateScale);
      }
      if (musicState.bandModes[2]) {
        Physics.computeSingleModeGrid(shapeKey, musicState.bandModes[2], state.rotation, musicState.gridHigh, state.plateScale);
      }
      if (state.musicStyle === 'sweep') {
        musicState.lastSweepFreq = -1;
      } else if (state.musicStyle === 'raw') {
        ensureRawModeGrids(shapeKey);
      } else {
        const t = musicState.morphT;
        const ease = t * t * (3 - 2 * t);
        Physics.blendFields([musicState.gridA, musicState.gridB], [1 - ease, ease], shapeKey, field);
        sim.markFieldUpdated();
      }
    } else {
      rebuildField();
    }
    updateSurfaceHUD();
  }
  scaleSlider.addEventListener('input', function () { setPlateScalePct(Number(scaleSlider.value)); });
  scalePrev.addEventListener('click', function () { setPlateScalePct(Math.round(state.plateScale * 100) - 10); });
  scaleNext.addEventListener('click', function () { setPlateScalePct(Math.round(state.plateScale * 100) + 10); });

  function setDrivePct(pct) {
    const clamped = Math.max(0, Math.min(350, Math.round(pct)));
    state.drive = clamped / 100;
    driveSlider.value = String(clamped);
    driveReadout.textContent = clamped + '%';
    if (state.driverMode !== 'music') {
      sim.setDrive(state.drive);
    }
    syncAudioEngine();
  }
  driveSlider.addEventListener('input', function () { setDrivePct(Number(driveSlider.value)); });
  drivePrev.addEventListener('click', function () { setDrivePct(Math.round(state.drive * 100) - 10); });
  driveNext.addEventListener('click', function () { setDrivePct(Math.round(state.drive * 100) + 10); });

  function setDensity(val) {
    const clamped = Math.max(6000, Math.min(75000, Math.round(val / 1000) * 1000));
    state.density = clamped;
    if (state.sandPhysics === 'collisions') lastCollisionDensity = clamped;
    else lastDustDensity = clamped;
    densitySlider.value = String(clamped);
    densityReadout.textContent = clamped.toLocaleString();
    hudGrains.textContent = clamped.toLocaleString();
    sim.setActiveCount(clamped);
    updateSectionSummaries();
  }
  densitySlider.addEventListener('input', function () { setDensity(Number(densitySlider.value)); });
  densityPrev.addEventListener('click', function () { setDensity(state.density - 2000); });
  densityNext.addEventListener('click', function () { setDensity(state.density + 2000); });

  audioToggle.addEventListener('click', toggleAudio);
  audioTogglePrev.addEventListener('click', toggleAudio);
  audioToggleNext.addEventListener('click', toggleAudio);

  function setToneVolPct(pct) {
    const clamped = Math.max(0, Math.min(100, Math.round(pct)));
    volumeSlider.value = String(clamped);
    volumeReadout.textContent = clamped + '%';
    AudioEngine.setVolume(clamped / 100);
    syncAudioEngine();
  }
  volumeSlider.addEventListener('input', function () { setToneVolPct(Number(volumeSlider.value)); });
  volumePrev.addEventListener('click', function () { setToneVolPct(Number(volumeSlider.value) - 5); });
  volumeNext.addEventListener('click', function () { setToneVolPct(Number(volumeSlider.value) + 5); });

  // Surface tab wiring
  viewModePrev.addEventListener('click', function () { setViewMode(cycleList(VIEW_ORDER, state.viewMode, -1)); });
  viewModeNext.addEventListener('click', function () { setViewMode(cycleList(VIEW_ORDER, state.viewMode, 1)); });
  fieldToggle.addEventListener('click', toggleFieldOverlay);
  fieldTogglePrev.addEventListener('click', toggleFieldOverlay);
  fieldToggleNext.addEventListener('click', toggleFieldOverlay);

  // Album Art Color Sync & Kinetic Static/Moving Color Controls
  const ART_SYNC_KEY = 'chladni_art_color_sync';
  const ART_MODE_KEY = 'chladni_art_color_mode';
  try {
    state.artColorSync = window.localStorage && window.localStorage.getItem(ART_SYNC_KEY) === '1';
    const savedMode = window.localStorage && window.localStorage.getItem(ART_MODE_KEY);
    if (savedMode && ART_MODE_ORDER.indexOf(savedMode) !== -1) {
      state.artColorMode = savedMode;
    }
  } catch (err) {}

  let savedManualColors = null;
  let lastExtractedArtUrl = null;
  let lastExtractedPalette = null;
  let extractRequestId = 0;

  function syncArtColorsUI() {
    const on = Boolean(state.artColorSync);
    const modeLabel = ART_MODE_LABELS[state.artColorMode] || 'MOTION';
    btnNpMatchColors.setAttribute('aria-pressed', on ? 'true' : 'false');
    npMatchLabel.textContent = on ? 'ART: ON' : 'ART COLORS: OFF';
    btnNpArtMode.hidden = !on;
    btnNpArtMode.textContent = modeLabel;
    artColorsToggle.setAttribute('aria-checked', on ? 'true' : 'false');
    artColorsToggle.textContent = on ? 'ON' : 'OFF';
    artColorModeRow.classList.toggle('is-disabled', !on);
    artModeReadout.textContent = modeLabel;
    artModeDesc.textContent = ART_MODE_DESCS[state.artColorMode] || '';
    updateSurfaceHUD();
  }

  function setArtColorModeUI(nextMode) {
    const normalized = ART_MODE_ORDER.indexOf(nextMode) !== -1 ? nextMode : 'motion';
    state.artColorMode = normalized;
    try {
      if (window.localStorage) window.localStorage.setItem(ART_MODE_KEY, normalized);
    } catch (err) {}
    if (!state.artColorSync) {
      setArtColorSync(true);
      return;
    }
    sim.setArtColorMode(state.artColorMode);
    syncArtColorsUI();
  }

  function snapshotManualColors() {
    const pt = Simulation.PLATE_THEMES[state.plateTheme] || Simulation.PLATE_THEMES.obsidian;
    const st = Simulation.THEMES[state.theme] || Simulation.THEMES.quartz;
    savedManualColors = {
      plateTheme: state.plateTheme,
      plateHex: toHexColor(pt.r, pt.g, pt.b),
      theme: state.theme,
      sandHex: toHexColor(st.r, st.g, st.b),
      kineticStaticHex: state.kineticStaticHex,
      kineticMovingHex: state.kineticMovingHex
    };
  }

  function setKineticColorsUI(staticHex, movingHex, fromArtSync) {
    if (typeof staticHex === 'string') {
      state.kineticStaticHex = staticHex.toLowerCase();
      kineticStaticColor.value = state.kineticStaticHex;
      kineticStaticHexLabelUpdate();
    }
    if (typeof movingHex === 'string') {
      state.kineticMovingHex = movingHex.toLowerCase();
      kineticMovingColor.value = state.kineticMovingHex;
      kineticMovingHexLabelUpdate();
    }
    sim.setKineticColors(state.kineticStaticHex, state.kineticMovingHex);
    if (!fromArtSync && state.artColorSync) {
      disableArtSyncSilent();
    }
    updateSurfaceHUD();
  }

  function kineticStaticHexLabelUpdate() {
    kineticStaticHex.textContent = state.kineticStaticHex.toUpperCase();
  }

  function kineticMovingHexLabelUpdate() {
    kineticMovingHex.textContent = state.kineticMovingHex.toUpperCase();
  }

  function applyCustomSandUI(hex, fromArtSync) {
    state.theme = 'custom';
    sim.setCustomSandColor(hex);
    customSandColor.value = hex;
    themeName.textContent = hex.toUpperCase();
    kineticColorsGroup.hidden = true;
    swatchButtons.forEach(function (b) {
      b.classList.remove('active');
    });
    if (!fromArtSync && state.artColorSync) {
      disableArtSyncSilent();
    }
    updateSurfaceHUD();
  }

  function applyPalette(palette) {
    if (!palette) return;
    sim.setArtPalette(palette);
    sim.setArtColorMode(state.artColorMode);
    setPlateThemeUI('custom', palette.plateHex, true);
    if (state.theme === 'kinetic') {
      setKineticColorsUI(palette.deepHex || palette.plateHex, palette.sandHex, true);
    } else {
      applyCustomSandUI(palette.sandHex, true);
    }
    syncArtColorsUI();
  }

  function getActiveArtUrl() {
    if (npState.source === 'file' && npState.localMeta && npState.localMeta.artUrl) {
      return npState.localMeta.artUrl;
    }
    if (npState.source === 'preview' && npState.previewTrack && npState.previewTrack.artUrl) {
      return npState.previewTrack.artUrl;
    }
    if (npState.spotifyTrack && npState.spotifyTrack.artUrl) {
      return npState.spotifyTrack.artUrl;
    }
    return null;
  }

  function applyArtColorsForCurrentTrack() {
    if (!state.artColorSync) return;
    const url = getActiveArtUrl();
    if (!url) return;
    if (url === lastExtractedArtUrl && lastExtractedPalette) {
      applyPalette(lastExtractedPalette);
      return;
    }
    const reqId = ++extractRequestId;
    window.Chladni.Spotify.extractColorsFromImageUrl(url)
      .then(function (palette) {
        if (reqId !== extractRequestId || !state.artColorSync) return;
        lastExtractedArtUrl = url;
        lastExtractedPalette = palette;
        applyPalette(palette);
        showNpCardError('');
      })
      .catch(function (err) {
        if (reqId !== extractRequestId || !state.artColorSync) return;
        showNpCardError(((err && err.message) || 'COULD NOT EXTRACT COVER COLORS.').toUpperCase());
      });
  }

  function disableArtSyncSilent() {
    state.artColorSync = false;
    extractRequestId++;
    sim.setArtColorMode('off');
    sim.setArtPalette(null);
    try {
      if (window.localStorage) window.localStorage.setItem(ART_SYNC_KEY, '0');
    } catch (err) {}
    syncArtColorsUI();
  }

  function setArtColorSync(nextOn) {
    const flag = Boolean(nextOn);
    if (flag === state.artColorSync) return;
    if (flag) {
      snapshotManualColors();
      state.artColorSync = true;
      try {
        if (window.localStorage) window.localStorage.setItem(ART_SYNC_KEY, '1');
      } catch (err) {}
      syncArtColorsUI();
      applyArtColorsForCurrentTrack();
    } else {
      disableArtSyncSilent();
      if (savedManualColors) {
        const snap = savedManualColors;
        savedManualColors = null;
        setPlateThemeUI(snap.plateTheme, snap.plateTheme === 'custom' ? snap.plateHex : undefined, true);
        if (snap.theme === 'custom') {
          applyCustomSandUI(snap.sandHex, true);
        } else {
          state.theme = snap.theme;
          sim.setTheme(snap.theme);
          const t = Simulation.THEMES[snap.theme];
          themeName.textContent = t ? t.name.toUpperCase() : snap.theme.toUpperCase();
          if (t) customSandColor.value = toHexColor(t.r, t.g, t.b);
          kineticColorsGroup.hidden = snap.theme !== 'kinetic';
          swatchButtons.forEach(function (b) {
            b.classList.toggle('active', b.dataset.theme === snap.theme);
          });
        }
        setKineticColorsUI(snap.kineticStaticHex, snap.kineticMovingHex, true);
        updateSurfaceHUD();
      }
    }
  }

  btnNpMatchColors.addEventListener('click', function () { setArtColorSync(!state.artColorSync); });
  btnNpArtMode.addEventListener('click', function () {
    setArtColorModeUI(cycleList(ART_MODE_ORDER, state.artColorMode, 1));
  });
  artColorsToggle.addEventListener('click', function () { setArtColorSync(!state.artColorSync); });
  artColorsPrev.addEventListener('click', function () { setArtColorSync(!state.artColorSync); });
  artColorsNext.addEventListener('click', function () { setArtColorSync(!state.artColorSync); });
  artModePrev.addEventListener('click', function () {
    setArtColorModeUI(cycleList(ART_MODE_ORDER, state.artColorMode, -1));
  });
  artModeNext.addEventListener('click', function () {
    setArtColorModeUI(cycleList(ART_MODE_ORDER, state.artColorMode, 1));
  });

  kineticStaticColor.addEventListener('input', function () {
    setKineticColorsUI(kineticStaticColor.value, null, false);
  });
  kineticMovingColor.addEventListener('input', function () {
    setKineticColorsUI(null, kineticMovingColor.value, false);
  });

  function setPlateThemeUI(key, customHex, fromArtSync) {
    state.plateTheme = key;
    if (key === 'custom' && customHex) {
      sim.setCustomPlateColor(customHex);
      customPlateColor.value = customHex;
      plateThemeName.textContent = customHex.toUpperCase();
    } else {
      sim.setPlateTheme(key);
      const t = Simulation.PLATE_THEMES[key];
      plateThemeName.textContent = t ? t.name.toUpperCase() : key.toUpperCase();
      if (t && t.hex) customPlateColor.value = t.hex;
    }
    plateSwatchButtons.forEach(function (b) {
      b.classList.toggle('active', b.dataset.plateTheme === key);
    });
    if (!fromArtSync && state.artColorSync) {
      disableArtSyncSilent();
    }
    updateSurfaceHUD();
  }

  plateSwatchButtons.forEach(function (btn) {
    btn.addEventListener('click', function () {
      setPlateThemeUI(btn.dataset.plateTheme, undefined, false);
    });
  });

  customPlateColor.addEventListener('input', function () {
    setPlateThemeUI('custom', customPlateColor.value, false);
  });

  swatchButtons.forEach(function (btn) {
    btn.addEventListener('click', function () {
      const key = btn.dataset.theme;
      const prevTheme = state.theme;
      state.theme = key;
      sim.setTheme(key);
      const t = Simulation.THEMES[key];
      themeName.textContent = t ? t.name.toUpperCase() : key.toUpperCase();
      if (t && key !== 'kinetic') {
        customSandColor.value = toHexColor(t.r, t.g, t.b);
      } else if (key === 'kinetic') {
        customSandColor.value = state.kineticMovingHex;
      }
      kineticColorsGroup.hidden = key !== 'kinetic';
      swatchButtons.forEach(function (b) {
        b.classList.toggle('active', b.dataset.theme === key);
      });

      if (key === 'kinetic' && prevTheme !== 'kinetic') {
        if (state.artColorSync && lastExtractedPalette) {
          applyPalette(lastExtractedPalette);
        } else {
          state.prevPlateTheme = state.plateTheme;
          setPlateThemeUI('black', undefined, true);
        }
      } else if (prevTheme === 'kinetic' && key !== 'kinetic' && state.plateTheme === 'black' && !state.artColorSync) {
        setPlateThemeUI(state.prevPlateTheme || 'obsidian', undefined, true);
      }
      if (key !== 'kinetic' && state.artColorSync) {
        disableArtSyncSilent();
      }
      updateSurfaceHUD();
    });
  });

  customSandColor.addEventListener('input', function () {
    const hex = customSandColor.value;
    const prevTheme = state.theme;
    applyCustomSandUI(hex, false);
    if (prevTheme === 'kinetic' && state.plateTheme === 'black') {
      setPlateThemeUI(state.prevPlateTheme || 'obsidian', undefined, true);
    }
  });

  // Stage actions wiring
  btnToolToggle.addEventListener('click', function () {
    setTool(state.tool === 'sprinkle' ? 'stir' : 'sprinkle');
  });
  btnScatter.addEventListener('click', function () {
    sim.scatter();
  });
  btnPlayPause.addEventListener('click', function () {
    setRunning(!state.running);
  });
  btnCinema.addEventListener('click', function () {
    toggleFullscreen();
  });
  btnFsExit.addEventListener('click', function () {
    toggleFullscreen(false);
  });
  btnSavePng.addEventListener('click', function () {
    sim.exportPNG();
  });

  // Video + Audio Recorder setup
  let recSavedTimer = null;
  let lastRecLabelTime = 0;

  function getActiveAudioStream() {
    if (state.driverMode === 'music') {
      return MusicEngine.getRecordingStream();
    }
    if (AudioEngine.isEnabled()) {
      return AudioEngine.getRecordingStream();
    }
    return null;
  }

  const recorder = window.Chladni.Recorder.createRecorder(plateCanvas, getActiveAudioStream, {
    onStart: function () {
      if (recSavedTimer !== null) {
        clearTimeout(recSavedTimer);
        recSavedTimer = null;
      }
      btnRecord.classList.remove('is-saved');
      btnRecord.classList.add('is-recording');
      btnRecord.title = 'Stop recording and save video';
      recLabel.textContent = '0:00';
      lastRecLabelTime = performance.now();
    },
    onStop: function () {
      btnRecord.classList.remove('is-recording');
      btnRecord.classList.add('is-saved');
      btnRecord.title = 'Record visualization video with audio';
      recLabel.textContent = 'SAVED';
      if (recSavedTimer !== null) clearTimeout(recSavedTimer);
      recSavedTimer = setTimeout(function () {
        btnRecord.classList.remove('is-saved');
        recLabel.textContent = 'REC';
        recSavedTimer = null;
      }, 2200);
    },
    onError: function (err) {
      btnRecord.classList.remove('is-recording', 'is-saved');
      recLabel.textContent = 'REC';
      if (state.driverMode === 'music') {
        showMusicStatus(((err && err.message) || 'RECORDING FAILED.').toUpperCase(), true);
      }
    }
  });

  if (!recorder.isSupported()) {
    btnRecord.disabled = true;
    btnRecord.title = 'Video recording is not supported in this browser';
  }

  btnRecord.addEventListener('click', function () {
    if (recorder.isRecording()) recorder.stop();
    else recorder.start();
  });

  window.Chladni._recorder = recorder;

  // Full-window drag-and-drop audio file handler
  function hasFiles(ev) {
    return ev.dataTransfer && Array.prototype.indexOf.call(ev.dataTransfer.types, 'Files') !== -1;
  }

  window.addEventListener('dragenter', function (ev) {
    if (!hasFiles(ev)) return;
    ev.preventDefault();
    musicState.dragDepth++;
    dropOverlay.classList.add('is-visible');
    dropOverlay.setAttribute('aria-hidden', 'false');
  });
  window.addEventListener('dragover', function (ev) {
    if (!hasFiles(ev)) return;
    ev.preventDefault();
  });
  window.addEventListener('dragleave', function (ev) {
    if (!hasFiles(ev)) return;
    musicState.dragDepth = Math.max(0, musicState.dragDepth - 1);
    if (musicState.dragDepth === 0) {
      dropOverlay.classList.remove('is-visible');
      dropOverlay.setAttribute('aria-hidden', 'true');
    }
  });
  window.addEventListener('drop', function (ev) {
    if (!hasFiles(ev)) return;
    ev.preventDefault();
    musicState.dragDepth = 0;
    dropOverlay.classList.remove('is-visible');
    dropOverlay.setAttribute('aria-hidden', 'true');
    const file = ev.dataTransfer.files && ev.dataTransfer.files[0];
    if (file) handleAudioFile(file);
  });

  // Spectrum Canvas Scrubbing
  let spectrumDragging = false;
  function tuneFromSpectrumEvent(ev) {
    const rect = spectrumCanvas.getBoundingClientRect();
    const t = Math.max(0, Math.min(1, (ev.clientX - rect.left) / rect.width));
    let nextFreq = Physics.FREQ_MIN + t * (Physics.FREQ_MAX - Physics.FREQ_MIN);
    const nearest = Physics.findNearestMode(state.shape === 'circle' ? 'circle' : 'square', nextFreq);
    if (Math.abs(nextFreq - nearest.freq) < 20) nextFreq = nearest.freq;
    else nextFreq = Math.round(nextFreq);
    setFreq(nextFreq);
  }
  spectrumCanvas.addEventListener('pointerdown', function (ev) {
    spectrumDragging = true;
    spectrumCanvas.setPointerCapture(ev.pointerId);
    tuneFromSpectrumEvent(ev);
  });
  spectrumCanvas.addEventListener('pointermove', function (ev) {
    if (!spectrumDragging) return;
    tuneFromSpectrumEvent(ev);
  });
  spectrumCanvas.addEventListener('pointerup', function () { spectrumDragging = false; });
  spectrumCanvas.addEventListener('pointercancel', function () { spectrumDragging = false; });

  // Plate Canvas Pointer Interactions
  const pointer = { active: false, x: 0, y: 0, prevX: 0, prevY: 0 };

  function pointerToPlateCoords(ev) {
    const rect = plateCanvas.getBoundingClientRect();
    const dom = sim.getDomain();
    const u = (ev.clientX - rect.left) / rect.width;
    const v = (ev.clientY - rect.top) / rect.height;
    return {
      x: u * (dom.halfX * 2) - dom.halfX,
      y: v * (dom.halfY * 2) - dom.halfY
    };
  }

  plateCanvas.addEventListener('pointerdown', function (ev) {
    const pos = pointerToPlateCoords(ev);
    pointer.active = true;
    pointer.x = pos.x;
    pointer.y = pos.y;
    pointer.prevX = pos.x;
    pointer.prevY = pos.y;
    plateCanvas.setPointerCapture(ev.pointerId);
    if (state.tool === 'sprinkle') sim.sprinkleAt(pos.x, pos.y);
    else sim.stirAt(pos.x, pos.y, 0, 0);
  });
  plateCanvas.addEventListener('pointermove', function (ev) {
    if (!pointer.active) return;
    const pos = pointerToPlateCoords(ev);
    const dvx = pos.x - pointer.x;
    const dvy = pos.y - pointer.y;
    pointer.prevX = pointer.x;
    pointer.prevY = pointer.y;
    pointer.x = pos.x;
    pointer.y = pos.y;
    if (state.tool === 'sprinkle') sim.sprinkleAt(pos.x, pos.y);
    else sim.stirAt(pos.x, pos.y, dvx, dvy);
  });
  function endPlatePointer() { pointer.active = false; }
  plateCanvas.addEventListener('pointerup', endPlatePointer);
  plateCanvas.addEventListener('pointercancel', endPlatePointer);

  // Keyboard shortcuts
  window.addEventListener('keydown', function (ev) {
    const tag = ev.target && ev.target.tagName ? ev.target.tagName.toLowerCase() : '';
    const isTextInput = tag === 'input' && ev.target.type !== 'range' && ev.target.type !== 'checkbox' && ev.target.type !== 'color';
    if (tag === 'button' || tag === 'input' || tag === 'textarea' || tag === 'select') {
      if (ev.code !== 'Space' || tag === 'button' || tag === 'textarea' || tag === 'select' || isTextInput) return;
    }

    if (ev.code === 'Space') {
      ev.preventDefault();
      setRunning(!state.running);
    } else if (ev.key === 'r' || ev.key === 'R') {
      sim.scatter();
    } else if (ev.key === 'm' || ev.key === 'M') {
      toggleAudio();
    } else if (ev.key === 'h' || ev.key === 'H') {
      toggleFieldOverlay();
    } else if (ev.key === 'f' || ev.key === 'F') {
      toggleFullscreen();
    } else if (ev.key === 'Escape' && state.fullscreen) {
      toggleFullscreen(false);
    } else if (ev.key === 'v' || ev.key === 'V') {
      cycleViewMode();
    }
  });

  function triggerMusicMorphTo(nextMode, durationSec) {
    const shapeKey = state.shape === 'circle' ? 'circle' : 'square';
    if (musicState.morphT < 1) {
      Physics.blendFields(
        [musicState.gridA, musicState.gridB],
        [1 - musicState.morphT, musicState.morphT],
        shapeKey,
        field
      );
      musicState.gridA.set(field.signedGrid);
    } else {
      musicState.gridA.set(musicState.gridB);
    }
    musicState.modeA = musicState.modeB;
    musicState.modeB = nextMode;
    Physics.computeSingleModeGrid(shapeKey, nextMode, state.rotation, musicState.gridB, state.plateScale);
    musicState.morphT = 0;
    musicState.morphDuration = durationSec || 0.42;
    state.dominantMode = nextMode;
    state.effectiveFreq = nextMode.freq;
  }

  function updateMusicDriver(dt, now) {
    const shapeKey = state.shape === 'circle' ? 'circle' : 'square';

    // Pure RAW AUDIO path: direct PCM RMS + un-AGC'd FFT eigenmode superposition
    if (state.musicStyle === 'raw') {
      const modes = Physics.getModes(shapeKey);
      const grids = ensureRawModeGrids(shapeKey);
      const raw = MusicEngine.analyzeRaw(modes, state.musicSensitivity);
      renderMusicMeter(raw);

      sim.setConvergeBias(1.0);
      sim.setVisualPulse(0);
      sim.setResonanceLock(1.0);

      const rawDrive =
        raw.playing && raw.rawRms > 0.002
          ? state.drive * Math.min(3.5, raw.rawRms * 4.5 * state.musicSensitivity)
          : 0;
      sim.setDrive(rawDrive);

      if (raw.playing) {
        // Select top 6 physically excited eigenmodes above noise floor
        const activeIndices = [];
        for (let k = 0; k < modes.length; k++) {
          const w = raw.modeWeights[k];
          if (w > 0.025) activeIndices.push(k);
        }
        activeIndices.sort(function (a, b) {
          return raw.modeWeights[b] - raw.modeWeights[a];
        });
        const topCount = Math.min(6, activeIndices.length);
        if (topCount > 0) {
          const topGrids = new Array(topCount);
          const topWeights = new Array(topCount);
          for (let i = 0; i < topCount; i++) {
            const idx = activeIndices[i];
            topGrids[i] = grids[idx];
            topWeights[i] = raw.modeWeights[idx];
          }
          Physics.blendFields(topGrids, topWeights, shapeKey, field);
          sim.markFieldUpdated();
          state.dominantMode = modes[raw.dominantIdx];
          state.effectiveFreq = modes[raw.dominantIdx].freq;
        }
      }

      if (now - musicState.lastHudTime > 80) {
        musicState.lastHudTime = now;
        updateHUD(raw.playing && raw.rawRms > 0.02 ? 0.6 : 0);
        if (MusicEngine.getSourceType() === 'file') {
          const track = MusicEngine.getTrackState();
          if (!musicState.seeking && track.duration > 0) {
            musicSeek.max = String(track.duration);
            musicSeek.value = String(track.currentTime);
          }
          musicTimeReadout.textContent = formatTime(track.currentTime) + ' / ' + formatTime(track.duration);
        }
      }
      return;
    }

    const features = MusicEngine.analyze(dt, state.musicSensitivity, state.plateRingMs / 1000);
    renderMusicMeter(features);

    const effectiveEnergy = Math.max(features.level, features.ringLevel);
    if ((!features.active || !features.playing) && features.ringLevel < 0.015) {
      sim.setDrive(0);
      sim.setConvergeBias(1.0);
      sim.setVisualPulse(0);
      sim.setResonanceLock(1);
    } else if (effectiveEnergy < 0.015) {
      sim.setDrive(0);
      sim.setConvergeBias(1.0);
      sim.setVisualPulse(0);
      sim.setResonanceLock(1);
    } else {
      const musicDrive =
        state.drive * Math.min(3.6, 0.22 + effectiveEnergy * 1.65 + features.beatPulse * 1.15);
      sim.setDrive(musicDrive);
      if (state.musicStyle === 'edm') {
        sim.setVisualPulse(Math.min(1, features.beatPulse * 0.85 + features.highs * 0.45));
      } else {
        sim.setVisualPulse(features.beatPulse);
      }
      sim.setResonanceLock(0.8 + 0.2 * features.beatPulse);
    }

    if (features.playing) {
      if (state.musicStyle === 'morph') {
        sim.setConvergeBias(1.0);
        if (features.isBeat) {
          musicState.beatCount++;
          if (musicState.beatCount >= state.beatHold) {
            musicState.beatCount = 0;
            const nextMode = pickModeByCentroid(features.centroid, musicState.modeB);
            triggerMusicMorphTo(nextMode, 0.42);
            sim.pulseImpulse(state.kickScatter * (0.75 + 1.1 * features.bass));
          } else {
            sim.pulseImpulse(state.kickScatter * (0.45 + 0.75 * features.bass));
          }
        }

        if (musicState.morphT < 1) {
          musicState.morphT = Math.min(1, musicState.morphT + dt / musicState.morphDuration);
          const t = musicState.morphT;
          const ease = t * t * (3 - 2 * t);
          Physics.blendFields([musicState.gridA, musicState.gridB], [1 - ease, ease], shapeKey, field);
          sim.markFieldUpdated();
          if (musicState.morphT >= 1) {
            musicState.gridA.set(musicState.gridB);
            musicState.modeA = musicState.modeB;
          }
        }
      } else if (state.musicStyle === 'edm') {
        if (features.isBeat) {
          musicState.beatCount++;
          if (musicState.snareFlipGate > 0) musicState.snareFlipGate--;
          sim.setConvergeBias(0.85);
          sim.pulseImpulse(state.kickScatter * (0.55 + 0.85 * features.bass));
        } else if (features.beatPulse < 0.45 && features.ringLevel > 0.08) {
          sim.setConvergeBias(1.75);
        } else {
          sim.setConvergeBias(1.0);
        }

        const phraseBeats = state.beatHold * 2;
        if (features.isDrop || musicState.beatCount >= phraseBeats) {
          musicState.beatCount = 0;
          musicState.snareFlipGate = 1;
          const nextMode = pickModeByCentroid(features.centroid, musicState.modeB);
          triggerMusicMorphTo(nextMode, 0.3);
          sim.pulseImpulse(state.kickScatter * (1.0 + 1.1 * features.bass));
        } else if (features.isSnare && musicState.snareFlipGate <= 0 && musicState.modeB) {
          musicState.snareFlipGate = 2;
          const cur = musicState.modeB;
          let flipped;
          if (shapeKey === 'circle') {
            const delta = Math.random() < 0.5 ? 1 : -1;
            const nextM = Math.max(1, Math.min(7, cur.m + delta));
            const mVal = nextM === cur.m ? (cur.m === 1 ? 2 : 6) : nextM;
            flipped = { freq: Physics.nominalFrequency('circle', mVal, cur.n, 0), m: mVal, n: cur.n, mix: 0 };
          } else {
            const nextMix = cur.m === cur.n ? 1 : (cur.mix >= 0 ? -1 : 1);
            flipped = { freq: Physics.nominalFrequency('square', cur.m, cur.n, nextMix), m: cur.m, n: cur.n, mix: nextMix };
          }
          triggerMusicMorphTo(flipped, 0.22);
        }

        if (musicState.morphT < 1) {
          musicState.morphT = Math.min(1, musicState.morphT + dt / musicState.morphDuration);
          const t = musicState.morphT;
          const ease = t * t * (3 - 2 * t);
          Physics.blendFields([musicState.gridA, musicState.gridB], [1 - ease, ease], shapeKey, field);
          sim.markFieldUpdated();
          if (musicState.morphT >= 1) {
            musicState.gridA.set(musicState.gridB);
            musicState.modeA = musicState.modeB;
          }
        }
      } else if (state.musicStyle === 'bands') {
        if (features.isBeat) {
          musicState.bandBeatCount++;
          sim.pulseImpulse(state.kickScatter * (0.45 + 0.75 * features.bass));
          if (musicState.bandBeatCount >= state.beatHold * 2) {
            musicState.bandBeatCount = 0;
            const slot = musicState.bandSwapSlot;
            musicState.bandSwapSlot = (slot + 1) % 3;
            const next = pickModeFromBand(slot, musicState.bandModes[slot]);
            musicState.bandModes[slot] = next;
            const targetGrid =
              slot === 0 ? musicState.gridBass : slot === 1 ? musicState.gridMid : musicState.gridHigh;
            Physics.computeSingleModeGrid(shapeKey, next, state.rotation, targetGrid, state.plateScale);
          }
        }

        const wB = 0.15 + features.bass * 1.1;
        const wM = 0.12 + features.mids * 1.0;
        const wH = 0.08 + features.highs * 1.0;
        Physics.blendFields(
          [musicState.gridBass, musicState.gridMid, musicState.gridHigh],
          [wB, wM, wH],
          shapeKey,
          field
        );
        sim.markFieldUpdated();

        const domSlot = wB >= wM && wB >= wH ? 0 : wM >= wH ? 1 : 2;
        if (musicState.bandModes[domSlot]) {
          state.dominantMode = musicState.bandModes[domSlot];
          state.effectiveFreq = musicState.bandModes[domSlot].freq;
        }
      } else if (state.musicStyle === 'sweep') {
        const targetFreq =
          Physics.FREQ_MIN + features.centroid * (Physics.FREQ_MAX - Physics.FREQ_MIN);
        musicState.sweepFreq += (targetFreq - musicState.sweepFreq) * Math.min(1, dt * 3.5);
        if (Math.abs(musicState.sweepFreq - musicState.lastSweepFreq) > 3) {
          musicState.lastSweepFreq = musicState.sweepFreq;
          const info = Physics.computeField(
            { shape: shapeKey, driverMode: 'frequency', freq: musicState.sweepFreq, rotation: state.rotation, scale: state.plateScale },
            field
          );
          state.dominantMode = info.dominantMode;
          state.effectiveFreq = info.effectiveFreq;
          sim.markFieldUpdated();
        }
        if (features.isBeat) {
          sim.pulseImpulse(state.kickScatter * (0.45 + 0.75 * features.bass));
        }
      }
    }

    if (now - musicState.lastHudTime > 80) {
      musicState.lastHudTime = now;
      updateHUD(features.beatPulse);
      if (MusicEngine.getSourceType() === 'file') {
        const track = MusicEngine.getTrackState();
        if (!musicState.seeking && track.duration > 0) {
          musicSeek.max = String(track.duration);
          musicSeek.value = String(track.currentTime);
        }
        musicTimeReadout.textContent = formatTime(track.currentTime) + ' / ' + formatTime(track.duration);
      }
    }
  }

  // Initial setup
  syncModeSliders();
  renderPresets();
  sim.setDrive(state.drive);
  sim.setPlateScale(state.plateScale);
  sim.setActiveCount(state.density);
  sim.setTheme(state.theme);
  sim.setShowField(state.showField);
  sim.setSandPhysics(state.sandPhysics);
  sim.setKineticColors(state.kineticStaticHex, state.kineticMovingHex);
  kineticStaticHexLabelUpdate();
  kineticMovingHexLabelUpdate();
  syncArtColorsUI();
  setViewMode(state.viewMode);
  updateSurfaceHUD();
  rebuildField();

  // Main animation loop
  let lastTime = performance.now();
  function tick(now) {
    const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
    lastTime = now;

    if (state.driverMode === 'music') {
      updateMusicDriver(dt, now);
    }

    if (pointer.active && state.tool === 'sprinkle') {
      sim.sprinkleAt(pointer.x, pointer.y);
    }

    if (state.running) {
      sim.step(dt);
    }

    sim.render();

    if (recorder.isRecording() && now - lastRecLabelTime >= 250) {
      lastRecLabelTime = now;
      recLabel.textContent = formatTime(recorder.getElapsedSec());
    }

    updateNowPlayingProgress(now);

    requestAnimationFrame(tick);
  }

  requestAnimationFrame(tick);
})();
