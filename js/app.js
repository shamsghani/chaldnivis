(function () {
  'use strict';

  const Physics = window.Chladni.Physics;
  const AudioEngine = window.Chladni.Audio;
  const MusicEngine = window.Chladni.Music.createMusicEngine();
  const Simulation = window.Chladni.Simulation;

  // DOM References
  const plateCanvas = document.getElementById('plateCanvas');
  const spectrumCanvas = document.getElementById('spectrumCanvas');
  const spectrumCtx = spectrumCanvas.getContext('2d');
  const musicVizCanvas = document.getElementById('musicVizCanvas');
  const musicVizCtx = musicVizCanvas.getContext('2d');

  // HUD
  const hudFreq = document.getElementById('hudFreq');
  const hudMode = document.getElementById('hudMode');
  const hudLockLed = document.getElementById('hudLockLed');
  const hudLockLabel = document.getElementById('hudLockLabel');
  const hudGrains = document.getElementById('hudGrains');

  // Toolbar
  const toolSprinkle = document.getElementById('toolSprinkle');
  const toolStir = document.getElementById('toolStir');
  const btnScatter = document.getElementById('btnScatter');
  const btnPlayPause = document.getElementById('btnPlayPause');
  const btnCinema = document.getElementById('btnCinema');
  const btnSavePng = document.getElementById('btnSavePng');
  const btnRecord = document.getElementById('btnRecord');
  const recLabel = document.getElementById('recLabel');
  const stageHint = document.getElementById('stageHint');
  const dropOverlay = document.getElementById('dropOverlay');

  // Panel controls
  const shapeSquare = document.getElementById('shapeSquare');
  const shapeCircle = document.getElementById('shapeCircle');
  const driverFreq = document.getElementById('driverFreq');
  const driverMode = document.getElementById('driverMode');
  const driverMusic = document.getElementById('driverMusic');
  const freqControls = document.getElementById('freqControls');
  const modeControls = document.getElementById('modeControls');
  const musicControls = document.getElementById('musicControls');

  const freqSlider = document.getElementById('freqSlider');
  const freqReadout = document.getElementById('freqReadout');
  const btnSnapResonance = document.getElementById('btnSnapResonance');
  const nearestModeLabel = document.getElementById('nearestModeLabel');

  const modeMSlider = document.getElementById('modeMSlider');
  const modeNSlider = document.getElementById('modeNSlider');
  const modeMLabel = document.getElementById('modeMLabel');
  const modeNLabel = document.getElementById('modeNLabel');
  const modeMReadout = document.getElementById('modeMReadout');
  const modeNReadout = document.getElementById('modeNReadout');

  const squareSymmetryGroup = document.getElementById('squareSymmetryGroup');
  const symMinus = document.getElementById('symMinus');
  const symPlus = document.getElementById('symPlus');
  const mixSlider = document.getElementById('mixSlider');
  const mixReadout = document.getElementById('mixReadout');

  const circleRotationGroup = document.getElementById('circleRotationGroup');
  const rotationSlider = document.getElementById('rotationSlider');
  const rotationReadout = document.getElementById('rotationReadout');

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
  const styleMorph = document.getElementById('styleMorph');
  const styleEdm = document.getElementById('styleEdm');
  const styleBands = document.getElementById('styleBands');
  const styleSweep = document.getElementById('styleSweep');
  const musicSensSlider = document.getElementById('musicSensSlider');
  const musicSensReadout = document.getElementById('musicSensReadout');
  const plateRingSlider = document.getElementById('plateRingSlider');
  const plateRingReadout = document.getElementById('plateRingReadout');
  const beatHoldRow = document.getElementById('beatHoldRow');
  const beatHoldSlider = document.getElementById('beatHoldSlider');
  const beatHoldReadout = document.getElementById('beatHoldReadout');
  const kickScatterSlider = document.getElementById('kickScatterSlider');
  const kickScatterReadout = document.getElementById('kickScatterReadout');

  const presetGrid = document.getElementById('presetGrid');
  const presetShapeLabel = document.getElementById('presetShapeLabel');

  const driveSlider = document.getElementById('driveSlider');
  const driveReadout = document.getElementById('driveReadout');
  const densitySlider = document.getElementById('densitySlider');
  const densityReadout = document.getElementById('densityReadout');
  const sandPhysicsReadout = document.getElementById('sandPhysicsReadout');
  const physicsCollisions = document.getElementById('physicsCollisions');
  const physicsEven = document.getElementById('physicsEven');
  const physicsClassic = document.getElementById('physicsClassic');

  const audioToggle = document.getElementById('audioToggle');
  const volumeWrap = document.getElementById('volumeWrap');
  const volumeSlider = document.getElementById('volumeSlider');
  const volumeReadout = document.getElementById('volumeReadout');

  const viewSand = document.getElementById('viewSand');
  const viewThermal = document.getElementById('viewThermal');
  const viewHybrid = document.getElementById('viewHybrid');
  const sandMaterialGroup = document.getElementById('sandMaterialGroup');
  const fieldToggleRow = document.getElementById('fieldToggleRow');
  const themeName = document.getElementById('themeName');
  const swatchButtons = Array.prototype.slice.call(document.querySelectorAll('.swatch-btn'));
  const fieldToggle = document.getElementById('fieldToggle');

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
    density: 24000,
    sandPhysics: 'collisions', // 'collisions' | 'even' | 'classic'
    theme: 'quartz',
    viewMode: 'sand', // 'sand' | 'thermal' | 'hybrid'
    showField: false,
    tool: 'sprinkle',
    running: true,
    cinema: false,
    activePresetId: 'starburst',
    resonanceLock: 1,
    effectiveFreq: 852,
    dominantMode: { freq: 852, m: 3, n: 5, mix: 1 },
    // Music reactive settings
    musicStyle: 'morph', // 'morph' | 'edm' | 'bands' | 'sweep'
    musicSensitivity: 1.4,
    plateRingMs: 320,
    beatHold: 4,
    kickScatter: 0.6
  };

  // Remember per-physics preferred grain densities for smooth 60 FPS switching
  let lastCollisionDensity = 24000;
  let lastDustDensity = 45000;

  // Core engine instances
  const field = Physics.createField();
  const sim = Simulation.createSimulation(plateCanvas, field);

  // Cached grids for zero-trig/Bessel real-time music morphing
  const GRID_CELLS = Physics.GRID_SIZE * Physics.GRID_SIZE;
  const musicState = {
    // Beat Morph double buffer
    gridA: new Float32Array(GRID_CELLS),
    gridB: new Float32Array(GRID_CELLS),
    modeA: null,
    modeB: null,
    morphT: 1,
    morphDuration: 0.42,
    beatCount: 0,
    snareFlipGate: 0,
    // 3-Band basis grids
    gridBass: new Float32Array(GRID_CELLS),
    gridMid: new Float32Array(GRID_CELLS),
    gridHigh: new Float32Array(GRID_CELLS),
    bandModes: [null, null, null],
    bandSwapSlot: 0,
    bandBeatCount: 0,
    // Sweep tracker
    sweepFreq: 852,
    lastSweepFreq: -1,
    // UI throttle
    lastHudTime: 0,
    seeking: false,
    dragDepth: 0
  };

  // Precompute spectrum curve frequencies for crisp rendering
  const SPEC_SAMPLES = 240;
  const specFreqs = new Float32Array(SPEC_SAMPLES);
  for (let i = 0; i < SPEC_SAMPLES; i++) {
    specFreqs[i] = Physics.FREQ_MIN + (i / (SPEC_SAMPLES - 1)) * (Physics.FREQ_MAX - Physics.FREQ_MIN);
  }
  let specValues = Physics.evaluateSpectrum(state.shape, specFreqs);

  function formatTime(sec) {
    if (!isFinite(sec) || sec < 0) return '0:00';
    const whole = Math.floor(sec);
    const m = Math.floor(whole / 60);
    const s = whole % 60;
    return m + ':' + (s < 10 ? '0' : '') + s;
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

  function renderSpectrum() {
    const w = spectrumCanvas.width;
    const h = spectrumCanvas.height;
    const sCtx = spectrumCtx;

    sCtx.clearRect(0, 0, w, h);
    sCtx.fillStyle = '#0c0f15';
    sCtx.fillRect(0, 0, w, h);

    sCtx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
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

    const grad = sCtx.createLinearGradient(0, padTop, 0, h);
    grad.addColorStop(0, 'rgba(217, 155, 78, 0.42)');
    grad.addColorStop(1, 'rgba(217, 155, 78, 0.02)');

    sCtx.beginPath();
    sCtx.moveTo(0, h - padBottom);
    for (let i = 0; i < SPEC_SAMPLES; i++) {
      const x = (i / (SPEC_SAMPLES - 1)) * w;
      const y = h - padBottom - Math.pow(specValues[i], 0.85) * usableH;
      sCtx.lineTo(x, y);
    }
    sCtx.lineTo(w, h - padBottom);
    sCtx.closePath();
    sCtx.fillStyle = grad;
    sCtx.fill();

    sCtx.beginPath();
    for (let i = 0; i < SPEC_SAMPLES; i++) {
      const x = (i / (SPEC_SAMPLES - 1)) * w;
      const y = h - padBottom - Math.pow(specValues[i], 0.85) * usableH;
      if (i === 0) sCtx.moveTo(x, y);
      else sCtx.lineTo(x, y);
    }
    sCtx.strokeStyle = 'rgba(233, 180, 110, 0.78)';
    sCtx.lineWidth = 1.4;
    sCtx.stroke();

    const modes = Physics.getModes(state.shape);
    for (let i = 0; i < modes.length; i++) {
      const x = ((modes[i].freq - Physics.FREQ_MIN) / (Physics.FREQ_MAX - Physics.FREQ_MIN)) * w;
      sCtx.fillStyle = 'rgba(255, 255, 255, 0.16)';
      sCtx.fillRect(Math.round(x), h - padBottom - 4, 1, 4);
    }

    const curX = ((state.freq - Physics.FREQ_MIN) / (Physics.FREQ_MAX - Physics.FREQ_MIN)) * w;
    sCtx.strokeStyle = state.resonanceLock > 0.72 ? '#58d68d' : '#f4c67c';
    sCtx.lineWidth = 1.8;
    sCtx.beginPath();
    sCtx.moveTo(curX, 2);
    sCtx.lineTo(curX, h - 2);
    sCtx.stroke();

    sCtx.fillStyle = state.resonanceLock > 0.72 ? '#58d68d' : '#f4c67c';
    sCtx.beginPath();
    sCtx.arc(curX, 5, 3, 0, Math.PI * 2);
    sCtx.fill();
  }

  function renderMusicMeter(features) {
    const w = musicVizCanvas.width;
    const h = musicVizCanvas.height;
    const mCtx = musicVizCtx;

    mCtx.clearRect(0, 0, w, h);
    mCtx.fillStyle = '#0c0f15';
    mCtx.fillRect(0, 0, w, h);

    // Subtle baseline grid
    mCtx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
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

      const t = i / (count - 1);
      // Warm amber bass -> brass mids -> pale phosphor/gold highs
      const r = Math.round(230 - t * 35);
      const g = Math.round(145 + t * 72 + features.beatPulse * 28);
      const b = Math.round(70 + t * 115 + features.beatPulse * 20);
      mCtx.fillStyle = 'rgba(' + Math.min(255, r) + ',' + Math.min(255, g) + ',' + Math.min(255, b) + ',0.88)';
      mCtx.fillRect(x, y, barW, bh);
    }

    // Subtle bottom beat glow bar
    if (features.beatPulse > 0.05) {
      mCtx.fillStyle = 'rgba(255, 207, 112, ' + (features.beatPulse * 0.55).toFixed(3) + ')';
      mCtx.fillRect(0, h - 2, w, 2);
    }

    meterBass.textContent = String(Math.round(features.bass * 100));
    meterMid.textContent = String(Math.round(features.mids * 100));
    meterHigh.textContent = String(Math.round(features.highs * 100));
    meterBeatLed.classList.toggle('hit', features.beatPulse > 0.45);
  }

  function updateHUD(beatPulse) {
    const roundedFreq = Math.round(state.effectiveFreq);
    hudFreq.textContent = roundedFreq + ' Hz';
    freqReadout.textContent = Math.round(state.freq) + ' Hz';

    const dom = state.dominantMode;
    const modeText = Physics.formatModeLabel(
      state.shape,
      dom.m,
      dom.n,
      typeof dom.mix === 'number' ? dom.mix : state.mix
    );
    hudMode.textContent = modeText;

    hudLockLed.classList.remove('locked', 'partial');
    if (state.driverMode === 'music') {
      const src = MusicEngine.getSourceType();
      hudLockLabel.textContent = src ? 'MUSIC LIVE' : 'MUSIC IDLE';
      if (src && (beatPulse || 0) > 0.4) {
        hudLockLed.classList.add('locked');
      } else if (src) {
        hudLockLed.classList.add('partial');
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

    const nearest = Physics.findNearestMode(state.shape, state.freq);
    nearestModeLabel.textContent =
      'Nearest: ' + Physics.formatModeLabel(state.shape, nearest.m, nearest.n, nearest.mix);
  }

  function syncAudioEngine() {
    // Always mute the manual sine wave oscillator when in Music Mode so it never clashes
    if (state.driverMode === 'music') {
      AudioEngine.update({
        freq: state.effectiveFreq,
        drive: 0,
        resonanceLock: 0,
        running: false
      });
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
      btnMusicPlayPause.textContent = track.playing ? 'Pause' : 'Play';
      btnMusicLoop.setAttribute('aria-pressed', track.loop ? 'true' : 'false');
      if (!musicState.seeking && track.duration > 0) {
        musicSeek.max = String(track.duration);
        musicSeek.value = String(track.currentTime);
      }
      musicTimeReadout.textContent = formatTime(track.currentTime) + ' / ' + formatTime(track.duration);
    }
  }

  // Pick a resonant mode biased by spectral centroid without repeating current mode
  function pickModeByCentroid(centroid, avoidMode) {
    const modes = Physics.getModes(state.shape);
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
    const modes = Physics.getModes(state.shape);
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
    const modes = Physics.getModes(state.shape);
    // Beat Morph pair
    const initialMode =
      state.dominantMode && state.dominantMode.freq
        ? Physics.findNearestMode(state.shape, state.dominantMode.freq)
        : modes[Math.floor(modes.length * 0.45)];
    musicState.modeA = initialMode;
    musicState.modeB = initialMode;
    musicState.morphT = 1;
    musicState.morphDuration = 0.42;
    musicState.beatCount = 0;
    musicState.snareFlipGate = 0;
    Physics.computeSingleModeGrid(state.shape, initialMode, state.rotation, musicState.gridA);
    musicState.gridB.set(musicState.gridA);

    // 3-Band basis trio
    musicState.bandModes[0] = pickModeFromBand(0, null);
    musicState.bandModes[1] = pickModeFromBand(1, null);
    musicState.bandModes[2] = pickModeFromBand(2, null);
    Physics.computeSingleModeGrid(state.shape, musicState.bandModes[0], state.rotation, musicState.gridBass);
    Physics.computeSingleModeGrid(state.shape, musicState.bandModes[1], state.rotation, musicState.gridMid);
    Physics.computeSingleModeGrid(state.shape, musicState.bandModes[2], state.rotation, musicState.gridHigh);
    musicState.bandBeatCount = 0;
    musicState.bandSwapSlot = 0;

    // Sweep tracker
    musicState.sweepFreq = state.freq;
    musicState.lastSweepFreq = -1;

    // Show clean initial field immediately
    Physics.blendFields([musicState.gridA], [1], state.shape, field);
    sim.markFieldUpdated();
  }

  function rebuildField() {
    const info = Physics.computeField(
      {
        shape: state.shape,
        driverMode: state.driverMode === 'mode' ? 'mode' : 'frequency',
        freq: state.freq,
        m: state.m,
        n: state.n,
        mix: state.mix,
        rotation: state.rotation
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
    const presets = Physics.getPresets(state.shape);
    presetShapeLabel.textContent = state.shape === 'circle' ? 'Circle' : 'Square';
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
      tagSpan.textContent = p.freq + ' Hz';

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
      modeMLabel.textContent = 'Mode m (diameters)';
      modeNLabel.textContent = 'Mode n (circles)';
      state.m = Math.max(0, Math.min(8, state.m));
      state.n = Math.max(1, Math.min(6, state.n));
      squareSymmetryGroup.hidden = true;
      circleRotationGroup.hidden = false;
    } else {
      modeMSlider.min = '1';
      modeMSlider.max = '9';
      modeNSlider.min = '1';
      modeNSlider.max = '9';
      modeMLabel.textContent = 'Mode m (nodal X)';
      modeNLabel.textContent = 'Mode n (nodal Y)';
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
    symMinus.classList.toggle('active', state.mix < 0);
    symPlus.classList.toggle('active', state.mix >= 0);

    rotationSlider.value = String(state.rotation);
    rotationReadout.textContent = state.rotation + '\u00b0';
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
      if (state.musicStyle === 'morph') {
        if (musicState.morphT < 1) {
          Physics.blendFields(
            [musicState.gridA, musicState.gridB],
            [1 - musicState.morphT, musicState.morphT],
            state.shape,
            field
          );
          musicState.gridA.set(field.signedGrid);
        }
        musicState.modeB = preset;
        Physics.computeSingleModeGrid(state.shape, preset, state.rotation, musicState.gridB);
        musicState.morphT = 0;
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

  function setShape(nextShape) {
    const normalized = nextShape === 'circle' ? 'circle' : 'square';
    if (state.shape === normalized) return;

    state.shape = normalized;
    shapeSquare.classList.toggle('active', normalized === 'square');
    shapeCircle.classList.toggle('active', normalized === 'circle');

    sim.setShape(normalized);
    specValues = Physics.evaluateSpectrum(normalized, specFreqs);

    const defaultPreset =
      normalized === 'circle' ? Physics.getPresets('circle')[2] : Physics.getPresets('square')[3];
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

    if (normalized === 'mode' && state.dominantMode) {
      state.m = state.dominantMode.m;
      state.n = state.dominantMode.n;
      if (state.shape === 'square' && typeof state.dominantMode.mix === 'number') {
        state.mix = state.dominantMode.mix;
      }
      syncModeSliders();
    }

    if (normalized === 'music') {
      syncAudioEngine();
      initMusicBasisGrids();
      syncPlayerCard();
      updateHUD(0);
      // Render an idle spectrum frame right away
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
      nextStyle === 'bands'
        ? 'bands'
        : nextStyle === 'sweep'
        ? 'sweep'
        : nextStyle === 'edm'
        ? 'edm'
        : 'morph';
    state.musicStyle = normalized;
    styleMorph.classList.toggle('active', normalized === 'morph');
    styleEdm.classList.toggle('active', normalized === 'edm');
    styleBands.classList.toggle('active', normalized === 'bands');
    styleSweep.classList.toggle('active', normalized === 'sweep');
    beatHoldRow.hidden = normalized === 'sweep';

    if (normalized !== 'edm') {
      sim.setConvergeBias(1.0);
    }

    if (state.driverMode === 'music') {
      if (normalized === 'sweep') {
        musicState.lastSweepFreq = -1;
      } else if (normalized === 'morph' || normalized === 'edm') {
        musicState.morphT = 1;
        musicState.beatCount = 0;
        musicState.snareFlipGate = 0;
        Physics.blendFields([musicState.gridA], [1], state.shape, field);
        sim.markFieldUpdated();
      }
    }
  }

  function updateStageHint() {
    if (state.viewMode === 'thermal') {
      stageHint.textContent =
        state.tool === 'sprinkle' ? 'Drag on plate to stoke heat' : 'Drag on plate to quench metal';
    } else {
      stageHint.textContent =
        state.tool === 'sprinkle' ? 'Drag on plate to sprinkle sand' : 'Drag on plate to brush sand';
    }
  }

  function setTool(nextTool) {
    state.tool = nextTool === 'stir' ? 'stir' : 'sprinkle';
    toolSprinkle.classList.toggle('active', state.tool === 'sprinkle');
    toolStir.classList.toggle('active', state.tool === 'stir');
    updateStageHint();
  }

  function setViewMode(nextMode) {
    const normalized =
      nextMode === 'thermal' ? 'thermal' : nextMode === 'hybrid' ? 'hybrid' : 'sand';
    state.viewMode = normalized;
    sim.setViewMode(normalized);

    viewSand.classList.toggle('active', normalized === 'sand');
    viewThermal.classList.toggle('active', normalized === 'thermal');
    viewHybrid.classList.toggle('active', normalized === 'hybrid');

    sandMaterialGroup.hidden = normalized === 'thermal';
    fieldToggleRow.hidden = normalized !== 'sand';
    updateStageHint();
  }

  function cycleViewMode() {
    const order = ['sand', 'thermal', 'hybrid'];
    const idx = order.indexOf(state.viewMode);
    setViewMode(order[(idx + 1) % order.length]);
  }

  function setRunning(nextRunning) {
    state.running = Boolean(nextRunning);
    btnPlayPause.innerHTML = state.running ? 'Pause <kbd>Space</kbd>' : 'Play <kbd>Space</kbd>';
    btnPlayPause.classList.toggle('is-paused', !state.running);
    syncAudioEngine();
  }

  function toggleCinema(forceState) {
    const next = typeof forceState === 'boolean' ? forceState : !state.cinema;
    state.cinema = next;
    document.body.classList.toggle('cinema-mode', state.cinema);
    btnCinema.classList.toggle('is-active', state.cinema);
    btnCinema.innerHTML = state.cinema ? 'Exit <kbd>F</kbd>' : 'Cinema <kbd>F</kbd>';

    if (state.cinema) {
      if (document.documentElement.requestFullscreen && !document.fullscreenElement) {
        document.documentElement.requestFullscreen().catch(function () {});
      }
    } else if (document.fullscreenElement && document.exitFullscreen) {
      document.exitFullscreen().catch(function () {});
    }
  }

  document.addEventListener('fullscreenchange', function () {
    if (!document.fullscreenElement && state.cinema) {
      // Keep graceful sync if user hits Esc from fullscreen
      state.cinema = false;
      document.body.classList.remove('cinema-mode');
      btnCinema.classList.remove('is-active');
      btnCinema.innerHTML = 'Cinema <kbd>F</kbd>';
    }
  });

  function toggleAudio() {
    const next = !AudioEngine.isEnabled();
    const active = AudioEngine.setEnabled(next);
    audioToggle.setAttribute('aria-checked', active ? 'true' : 'false');
    volumeWrap.hidden = !active;
    syncAudioEngine();
  }

  function toggleFieldOverlay() {
    state.showField = !state.showField;
    fieldToggle.setAttribute('aria-checked', state.showField ? 'true' : 'false');
    sim.setShowField(state.showField);
  }

  async function handleAudioFile(file) {
    if (!file) return;
    if (state.driverMode !== 'music') {
      setDriverMode('music');
    }
    showMusicStatus('Loading ' + file.name + '…', false);
    const res = await MusicEngine.loadFile(file);
    if (!res.ok) {
      showMusicStatus(res.error || 'Could not play that audio file.', true);
    } else if (res.message) {
      showMusicStatus(res.message, false);
    } else {
      showMusicStatus('', false);
    }
    syncPlayerCard();
  }

  // Music engine callbacks
  MusicEngine.setOnStateChange(function () {
    syncPlayerCard();
    updateHUD(0);
  });

  // Wire UI Events
  shapeSquare.addEventListener('click', function () {
    setShape('square');
  });
  shapeCircle.addEventListener('click', function () {
    setShape('circle');
  });

  driverFreq.addEventListener('click', function () {
    setDriverMode('frequency');
  });
  driverMode.addEventListener('click', function () {
    setDriverMode('mode');
  });
  driverMusic.addEventListener('click', function () {
    setDriverMode('music');
  });

  freqSlider.addEventListener('input', function () {
    state.freq = Number(freqSlider.value);
    state.activePresetId = null;
    syncPresetHighlight();
    rebuildField();
  });

  btnSnapResonance.addEventListener('click', function () {
    const nearest = Physics.findNearestMode(state.shape, state.freq);
    state.freq = nearest.freq;
    state.m = nearest.m;
    state.n = nearest.n;
    if (state.shape === 'square') state.mix = nearest.mix;
    freqSlider.value = String(state.freq);
    syncModeSliders();
    rebuildField();
  });

  modeMSlider.addEventListener('input', function () {
    state.m = Number(modeMSlider.value);
    modeMReadout.textContent = String(state.m);
    state.activePresetId = null;
    syncPresetHighlight();
    rebuildField();
  });

  modeNSlider.addEventListener('input', function () {
    state.n = Number(modeNSlider.value);
    modeNReadout.textContent = String(state.n);
    state.activePresetId = null;
    syncPresetHighlight();
    rebuildField();
  });

  symMinus.addEventListener('click', function () {
    state.mix = -1;
    state.activePresetId = null;
    syncModeSliders();
    syncPresetHighlight();
    rebuildField();
  });

  symPlus.addEventListener('click', function () {
    state.mix = 1;
    state.activePresetId = null;
    syncModeSliders();
    syncPresetHighlight();
    rebuildField();
  });

  mixSlider.addEventListener('input', function () {
    state.mix = Number(mixSlider.value);
    mixReadout.textContent = (state.mix >= 0 ? '+' : '') + state.mix.toFixed(2);
    symMinus.classList.toggle('active', state.mix < 0);
    symPlus.classList.toggle('active', state.mix >= 0);
    state.activePresetId = null;
    syncPresetHighlight();
    rebuildField();
  });

  rotationSlider.addEventListener('input', function () {
    state.rotation = Number(rotationSlider.value);
    rotationReadout.textContent = state.rotation + '\u00b0';
    rebuildField();
  });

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
    if (!res.ok) showMusicStatus(res.error || 'Could not start demo beat.', true);
    syncPlayerCard();
  });

  srcMic.addEventListener('click', async function () {
    showMusicStatus('Requesting microphone access…', false);
    const res = await MusicEngine.startMic();
    if (!res.ok) {
      showMusicStatus(res.error || 'Microphone access failed.', true);
    } else {
      showMusicStatus('Listening to microphone (output muted to avoid feedback).', false);
    }
    syncPlayerCard();
  });

  srcTab.addEventListener('click', async function () {
    showMusicStatus('Pick a tab or screen and check "Share audio".', false);
    const res = await MusicEngine.startTabAudio();
    if (!res.ok) {
      showMusicStatus(res.error || 'Tab audio capture failed.', true);
    } else {
      showMusicStatus('', false);
    }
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

  musicSeek.addEventListener('pointerdown', function () {
    musicState.seeking = true;
  });
  musicSeek.addEventListener('pointerup', function () {
    musicState.seeking = false;
  });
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

  styleMorph.addEventListener('click', function () {
    setMusicStyle('morph');
  });
  styleEdm.addEventListener('click', function () {
    setMusicStyle('edm');
  });
  styleBands.addEventListener('click', function () {
    setMusicStyle('bands');
  });
  styleSweep.addEventListener('click', function () {
    setMusicStyle('sweep');
  });

  musicSensSlider.addEventListener('input', function () {
    const pct = Number(musicSensSlider.value);
    state.musicSensitivity = pct / 100;
    musicSensReadout.textContent = pct + '%';
  });

  plateRingSlider.addEventListener('input', function () {
    state.plateRingMs = Number(plateRingSlider.value);
    plateRingReadout.textContent = state.plateRingMs + ' ms';
  });

  beatHoldSlider.addEventListener('input', function () {
    state.beatHold = Number(beatHoldSlider.value);
    beatHoldReadout.textContent = state.beatHold + (state.beatHold === 1 ? ' beat' : ' beats');
  });

  kickScatterSlider.addEventListener('input', function () {
    const pct = Number(kickScatterSlider.value);
    state.kickScatter = pct / 100;
    kickScatterReadout.textContent = pct + '%';
  });

  driveSlider.addEventListener('input', function () {
    const pct = Number(driveSlider.value);
    state.drive = pct / 100;
    driveReadout.textContent = pct + '%';
    if (state.driverMode !== 'music') {
      sim.setDrive(state.drive);
    }
    syncAudioEngine();
  });

  densitySlider.addEventListener('input', function () {
    state.density = Number(densitySlider.value);
    if (state.sandPhysics === 'collisions') {
      lastCollisionDensity = state.density;
    } else {
      lastDustDensity = state.density;
    }
    densityReadout.textContent = state.density.toLocaleString();
    sim.setActiveCount(state.density);
    hudGrains.textContent = state.density.toLocaleString();
  });

  function setSandPhysics(nextPhysics) {
    const normalized =
      nextPhysics === 'classic' ? 'classic' : nextPhysics === 'even' ? 'even' : 'collisions';
    const prevPhysics = state.sandPhysics;
    state.sandPhysics = normalized;
    sim.setSandPhysics(normalized);
    physicsCollisions.classList.toggle('active', normalized === 'collisions');
    physicsEven.classList.toggle('active', normalized === 'even');
    physicsClassic.classList.toggle('active', normalized === 'classic');
    sandPhysicsReadout.textContent =
      normalized === 'classic' ? 'Classic' : normalized === 'even' ? 'Anti-Clump' : 'Collisions';

    // Smoothly swap to each physics mode's preferred grain density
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
  }

  physicsCollisions.addEventListener('click', function () {
    setSandPhysics('collisions');
  });

  physicsEven.addEventListener('click', function () {
    setSandPhysics('even');
  });

  physicsClassic.addEventListener('click', function () {
    setSandPhysics('classic');
  });

  audioToggle.addEventListener('click', toggleAudio);
  volumeSlider.addEventListener('input', function () {
    const pct = Number(volumeSlider.value);
    volumeReadout.textContent = pct + '%';
    AudioEngine.setVolume(pct / 100);
    syncAudioEngine();
  });

  viewSand.addEventListener('click', function () {
    setViewMode('sand');
  });
  viewThermal.addEventListener('click', function () {
    setViewMode('thermal');
  });
  viewHybrid.addEventListener('click', function () {
    setViewMode('hybrid');
  });

  swatchButtons.forEach(function (btn) {
    btn.addEventListener('click', function () {
      const key = btn.dataset.theme;
      state.theme = key;
      sim.setTheme(key);
      themeName.textContent = Simulation.THEMES[key] ? Simulation.THEMES[key].name : key;
      swatchButtons.forEach(function (b) {
        b.classList.toggle('active', b.dataset.theme === key);
      });
    });
  });

  fieldToggle.addEventListener('click', toggleFieldOverlay);

  toolSprinkle.addEventListener('click', function () {
    setTool('sprinkle');
  });
  toolStir.addEventListener('click', function () {
    setTool('stir');
  });
  btnScatter.addEventListener('click', function () {
    sim.scatter();
  });
  btnPlayPause.addEventListener('click', function () {
    setRunning(!state.running);
  });
  btnCinema.addEventListener('click', function () {
    toggleCinema();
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
      recLabel.textContent = 'Saved';
      if (recSavedTimer !== null) clearTimeout(recSavedTimer);
      recSavedTimer = setTimeout(function () {
        btnRecord.classList.remove('is-saved');
        recLabel.textContent = 'Record';
        recSavedTimer = null;
      }, 2200);
    },
    onError: function (err) {
      btnRecord.classList.remove('is-recording', 'is-saved');
      recLabel.textContent = 'Record';
      if (state.driverMode === 'music') {
        showMusicStatus((err && err.message) || 'Recording failed.', true);
      }
    }
  });

  if (!recorder.isSupported()) {
    btnRecord.disabled = true;
    btnRecord.title = 'Video recording is not supported in this browser';
  }

  btnRecord.addEventListener('click', function () {
    if (recorder.isRecording()) {
      recorder.stop();
    } else {
      recorder.start();
    }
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
    if (file) {
      handleAudioFile(file);
    }
  });

  // Spectrum Canvas Scrubbing
  let spectrumDragging = false;
  function tuneFromSpectrumEvent(ev) {
    const rect = spectrumCanvas.getBoundingClientRect();
    const t = Math.max(0, Math.min(1, (ev.clientX - rect.left) / rect.width));
    let nextFreq = Physics.FREQ_MIN + t * (Physics.FREQ_MAX - Physics.FREQ_MIN);

    const nearest = Physics.findNearestMode(state.shape, nextFreq);
    if (Math.abs(nextFreq - nearest.freq) < 20) {
      nextFreq = nearest.freq;
    } else {
      nextFreq = Math.round(nextFreq);
    }

    state.freq = nextFreq;
    state.activePresetId = null;
    freqSlider.value = String(state.freq);
    syncPresetHighlight();
    rebuildField();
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
  spectrumCanvas.addEventListener('pointerup', function () {
    spectrumDragging = false;
  });
  spectrumCanvas.addEventListener('pointercancel', function () {
    spectrumDragging = false;
  });

  // Plate Canvas Pointer Interactions (Sprinkle / Stir)
  const pointer = {
    active: false,
    x: 0,
    y: 0,
    prevX: 0,
    prevY: 0
  };

  function pointerToPlateCoords(ev) {
    const rect = plateCanvas.getBoundingClientRect();
    const u = (ev.clientX - rect.left) / rect.width;
    const v = (ev.clientY - rect.top) / rect.height;
    return {
      x: u * (Simulation.DOMAIN_HALF * 2) - Simulation.DOMAIN_HALF,
      y: v * (Simulation.DOMAIN_HALF * 2) - Simulation.DOMAIN_HALF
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

    if (state.tool === 'sprinkle') {
      sim.sprinkleAt(pos.x, pos.y);
    } else {
      sim.stirAt(pos.x, pos.y, 0, 0);
    }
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

    if (state.tool === 'sprinkle') {
      sim.sprinkleAt(pos.x, pos.y);
    } else {
      sim.stirAt(pos.x, pos.y, dvx, dvy);
    }
  });

  function endPlatePointer() {
    pointer.active = false;
  }
  plateCanvas.addEventListener('pointerup', endPlatePointer);
  plateCanvas.addEventListener('pointercancel', endPlatePointer);

  // Keyboard shortcuts
  window.addEventListener('keydown', function (ev) {
    const tag = ev.target && ev.target.tagName ? ev.target.tagName.toLowerCase() : '';
    if (tag === 'button' || tag === 'input' || tag === 'textarea' || tag === 'select') {
      if (ev.code !== 'Space' || tag === 'button' || tag === 'textarea' || tag === 'select') return;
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
      toggleCinema();
    } else if (ev.key === 'v' || ev.key === 'V') {
      cycleViewMode();
    }
  });

  function triggerMusicMorphTo(nextMode, durationSec) {
    if (musicState.morphT < 1) {
      Physics.blendFields(
        [musicState.gridA, musicState.gridB],
        [1 - musicState.morphT, musicState.morphT],
        state.shape,
        field
      );
      musicState.gridA.set(field.signedGrid);
    } else {
      musicState.gridA.set(musicState.gridB);
    }
    musicState.modeA = musicState.modeB;
    musicState.modeB = nextMode;
    Physics.computeSingleModeGrid(state.shape, nextMode, state.rotation, musicState.gridB);
    musicState.morphT = 0;
    musicState.morphDuration = durationSec || 0.42;
    state.dominantMode = nextMode;
    state.effectiveFreq = nextMode.freq;
  }

  // Reactive Music Frame Update
  function updateMusicDriver(dt, now) {
    const features = MusicEngine.analyze(dt, state.musicSensitivity, state.plateRingMs / 1000);
    renderMusicMeter(features);

    // Plate ring-down bridges short percussive hits so sand finishes snapping between kicks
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
          Physics.blendFields(
            [musicState.gridA, musicState.gridB],
            [1 - ease, ease],
            state.shape,
            field
          );
          sim.markFieldUpdated();
          if (musicState.morphT >= 1) {
            musicState.gridA.set(musicState.gridB);
            musicState.modeA = musicState.modeB;
          }
        }
      } else if (state.musicStyle === 'edm') {
        // Kick-pop -> decay-snap convergence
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

        // Phrase hold or automatic Drop explosion
        const phraseBeats = state.beatHold * 2;
        if (features.isDrop || musicState.beatCount >= phraseBeats) {
          musicState.beatCount = 0;
          musicState.snareFlipGate = 1;
          const nextMode = pickModeByCentroid(features.centroid, musicState.modeB);
          triggerMusicMorphTo(nextMode, 0.3);
          sim.pulseImpulse(state.kickScatter * (1.0 + 1.1 * features.bass));
        } else if (features.isSnare && musicState.snareFlipGate <= 0 && musicState.modeB) {
          // Snare symmetry flip (throttled to at most once every 2 beats)
          musicState.snareFlipGate = 2;
          const cur = musicState.modeB;
          let flipped;
          if (state.shape === 'circle') {
            const delta = Math.random() < 0.5 ? 1 : -1;
            const nextM = Math.max(1, Math.min(7, cur.m + delta));
            const mVal = nextM === cur.m ? (cur.m === 1 ? 2 : 6) : nextM;
            flipped = {
              freq: Physics.nominalFrequency('circle', mVal, cur.n, 0),
              m: mVal,
              n: cur.n,
              mix: 0
            };
          } else {
            const nextMix = cur.m === cur.n ? 1 : (cur.mix >= 0 ? -1 : 1);
            flipped = {
              freq: Physics.nominalFrequency('square', cur.m, cur.n, nextMix),
              m: cur.m,
              n: cur.n,
              mix: nextMix
            };
          }
          triggerMusicMorphTo(flipped, 0.22);
        }

        if (musicState.morphT < 1) {
          musicState.morphT = Math.min(1, musicState.morphT + dt / musicState.morphDuration);
          const t = musicState.morphT;
          const ease = t * t * (3 - 2 * t);
          Physics.blendFields(
            [musicState.gridA, musicState.gridB],
            [1 - ease, ease],
            state.shape,
            field
          );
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
            Physics.computeSingleModeGrid(state.shape, next, state.rotation, targetGrid);
          }
        }

        const wB = 0.15 + features.bass * 1.1;
        const wM = 0.12 + features.mids * 1.0;
        const wH = 0.08 + features.highs * 1.0;
        Physics.blendFields(
          [musicState.gridBass, musicState.gridMid, musicState.gridHigh],
          [wB, wM, wH],
          state.shape,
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
            {
              shape: state.shape,
              driverMode: 'frequency',
              freq: musicState.sweepFreq,
              rotation: state.rotation
            },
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

    // Throttle DOM HUD & seek bar updates (~12 Hz)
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
  sim.setActiveCount(state.density);
  sim.setTheme(state.theme);
  sim.setShowField(state.showField);
  sim.setSandPhysics(state.sandPhysics);
  setViewMode(state.viewMode);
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

    requestAnimationFrame(tick);
  }

  requestAnimationFrame(tick);
})();
