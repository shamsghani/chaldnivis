(function () {
  'use strict';

  const BASE_CANVAS_SIZE = 800;
  const DEFAULT_DOMAIN_HALF = 1.08;
  const MAX_PARTICLES = 75000;
  const PILE_GRID = 200;
  const GRAIN_DIAMETER = 0.0054;
  const GRAIN_DIAMETER_SQ = GRAIN_DIAMETER * GRAIN_DIAMETER;
  const MAX_CELL_CHECKS = 8;

  const PLATE_THEMES = {
    obsidian: { name: 'Obsidian', hex: '#191e27', r: 25, g: 30, b: 39 },
    black: { name: 'Pitch Black', hex: '#040507', r: 4, g: 5, b: 7, flatBlack: true },
    midnight: { name: 'Midnight', hex: '#0e192d', r: 14, g: 25, b: 45 },
    bronze: { name: 'Bronze', hex: '#261b13', r: 38, g: 27, b: 19 },
    crimson: { name: 'Oxblood', hex: '#251016', r: 37, g: 16, b: 22 },
    forest: { name: 'Forest', hex: '#0e221c', r: 14, g: 34, b: 28 },
    custom: { name: 'Custom', hex: '#1d2430', r: 29, g: 36, b: 48 }
  };

  const THEMES = {
    quartz: { name: 'Quartz', r: 242, g: 229, b: 204, hiR: 255, hiG: 250, hiB: 238 },
    brass: { name: 'Brass', r: 230, g: 179, b: 92, hiR: 255, hiG: 228, hiB: 162 },
    salt: { name: 'Salt', r: 238, g: 243, b: 248, hiR: 255, hiG: 255, hiB: 255 },
    phosphor: { name: 'Phosphor', r: 124, g: 247, b: 228, hiR: 215, hiG: 255, hiB: 248 },
    ember: { name: 'Ember', r: 255, g: 107, b: 53, hiR: 255, hiG: 214, hiB: 102 },
    rose: { name: 'Rose', r: 244, g: 143, b: 177, hiR: 255, hiG: 228, hiB: 238 },
    amethyst: { name: 'Amethyst', r: 184, g: 140, b: 255, hiR: 238, hiG: 224, hiB: 255 },
    cobalt: { name: 'Cobalt', r: 84, g: 160, b: 255, hiR: 207, hiG: 230, hiB: 255 },
    emerald: { name: 'Emerald', r: 76, g: 217, b: 123, hiR: 200, hiG: 255, hiB: 216 },
    onyx: { name: 'Onyx', r: 18, g: 21, b: 28, hiR: 48, hiG: 54, hiB: 68 },
    kinetic: { name: 'Kinetic', r: 4, g: 5, b: 7, hiR: 255, hiG: 255, hiB: 255, isKinetic: true },
    custom: { name: 'Custom', r: 255, g: 196, b: 112, hiR: 255, hiG: 238, hiB: 204 }
  };

  function parseHexColor(hex) {
    if (typeof hex !== 'string') return null;
    const clean = hex.trim().replace('#', '');
    if (clean.length === 3) {
      const r = parseInt(clean[0] + clean[0], 16);
      const g = parseInt(clean[1] + clean[1], 16);
      const b = parseInt(clean[2] + clean[2], 16);
      if (isNaN(r) || isNaN(g) || isNaN(b)) return null;
      return { r: r, g: g, b: b };
    }
    if (clean.length !== 6) return null;
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    if (isNaN(r) || isNaN(g) || isNaN(b)) return null;
    return { r: r, g: g, b: b };
  }

  function clampByte(v) {
    return v < 0 ? 0 : v > 255 ? 255 : Math.round(v);
  }

  function buildLutFromStops(stops, outR, outG, outB) {
    for (let i = 0; i < 256; i++) {
      const t = i / 255;
      let s0 = stops[0];
      let s1 = stops[stops.length - 1];
      for (let j = 0; j < stops.length - 1; j++) {
        if (t >= stops[j][0] && t <= stops[j + 1][0]) {
          s0 = stops[j];
          s1 = stops[j + 1];
          break;
        }
      }
      const span = s1[0] - s0[0] || 1;
      const f = Math.max(0, Math.min(1, (t - s0[0]) / span));
      outR[i] = clampByte(s0[1] + (s1[1] - s0[1]) * f);
      outG[i] = clampByte(s0[2] + (s1[2] - s0[2]) * f);
      outB[i] = clampByte(s0[3] + (s1[3] - s0[3]) * f);
    }
  }

  // Precompute 256-entry perceptual blackbody forged-steel color ramp
  const BLACKBODY_STOPS = [
    [0.00, 0, 0, 0],
    [0.12, 38, 5, 7],
    [0.28, 128, 15, 16],
    [0.50, 224, 66, 14],
    [0.72, 255, 152, 28],
    [0.88, 255, 222, 108],
    [1.00, 255, 250, 232]
  ];
  const BLACKBODY_R = new Uint8Array(256);
  const BLACKBODY_G = new Uint8Array(256);
  const BLACKBODY_B = new Uint8Array(256);
  buildLutFromStops(BLACKBODY_STOPS, BLACKBODY_R, BLACKBODY_G, BLACKBODY_B);

  // Dynamic 256-entry kinetic glow RGB LUT (customizable static -> moving glow -> white-hot peak)
  const KINETIC_R = new Uint8Array(256);
  const KINETIC_G = new Uint8Array(256);
  const KINETIC_B = new Uint8Array(256);

  function rebuildKineticLut(staticRgb, movingRgb) {
    const sr = staticRgb.r;
    const sg = staticRgb.g;
    const sb = staticRgb.b;
    const mr = movingRgb.r;
    const mg = movingRgb.g;
    const mb = movingRgb.b;

    const stops = [
      [0.00, sr, sg, sb],
      [0.18, sr + (mr * 0.52 - sr) * 0.28, sg + (mg * 0.52 - sg) * 0.28, sb + (mb * 0.52 - sb) * 0.28],
      [0.48, mr * 0.88, mg * 0.88, mb * 0.88],
      [0.76, mr + (255 - mr) * 0.38, mg + (255 - mg) * 0.38, mb + (255 - mb) * 0.38],
      [1.00, mr + (255 - mr) * 0.85, mg + (255 - mg) * 0.85, mb + (255 - mb) * 0.85]
    ];

    for (let i = 0; i < 256; i++) {
      const t = i / 255;
      let s0 = stops[0];
      let s1 = stops[stops.length - 1];
      for (let j = 0; j < stops.length - 1; j++) {
        if (t >= stops[j][0] && t <= stops[j + 1][0]) {
          s0 = stops[j];
          s1 = stops[j + 1];
          break;
        }
      }
      const span = s1[0] - s0[0] || 1;
      const f = Math.max(0, Math.min(1, (t - s0[0]) / span));
      KINETIC_R[i] = clampByte(s0[1] + (s1[1] - s0[1]) * f);
      KINETIC_G[i] = clampByte(s0[2] + (s1[2] - s0[2]) * f);
      KINETIC_B[i] = clampByte(s0[3] + (s1[3] - s0[3]) * f);
    }
  }

  let kineticStaticHex = '#040507';
  let kineticMovingHex = '#38e8ff';
  let kineticStaticRgb = { r: 4, g: 5, b: 7 };
  let kineticMovingRgb = { r: 56, g: 232, b: 255 };
  rebuildKineticLut(kineticStaticRgb, kineticMovingRgb);

  function drawRoundedRectPath(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  function createSimulation(canvas, field) {
    const ctx = canvas.getContext('2d', { alpha: false });

    // Dynamic canvas & world domain state
    let canvasW = BASE_CANVAS_SIZE;
    let canvasH = BASE_CANVAS_SIZE;
    let pixelCount = canvasW * canvasH;
    let plateHalfX = 1;
    let plateHalfY = 1;
    let domainHalfX = DEFAULT_DOMAIN_HALF;
    let domainHalfY = DEFAULT_DOMAIN_HALF;
    let plateBoundX = 0.985;
    let plateBoundY = 0.985;

    if (canvas.width !== canvasW || canvas.height !== canvasH) {
      canvas.width = canvasW;
      canvas.height = canvasH;
    }

    // Particle SoA arrays
    const px = new Float32Array(MAX_PARTICLES);
    const py = new Float32Array(MAX_PARTICLES);
    const vx = new Float32Array(MAX_PARTICLES);
    const vy = new Float32Array(MAX_PARTICLES);
    const grainGlow = new Float32Array(MAX_PARTICLES);
    const grainSlot = new Uint8Array(MAX_PARTICLES);
    const grainMobility = new Float32Array(MAX_PARTICLES);
    grainMobility.fill(1.0);
    const grainR = new Uint8Array(MAX_PARTICLES);
    const grainG = new Uint8Array(MAX_PARTICLES);
    const grainB = new Uint8Array(MAX_PARTICLES);

    // Multi-color album art state & dynamic 256-entry LUTs
    const MIX_MOBILITY = [0.86, 0.97, 1.08, 1.20];
    const ART_MOTION_R = new Uint8Array(256);
    const ART_MOTION_G = new Uint8Array(256);
    const ART_MOTION_B = new Uint8Array(256);
    const ART_KINETIC_R = new Uint8Array(256);
    const ART_KINETIC_G = new Uint8Array(256);
    const ART_KINETIC_B = new Uint8Array(256);
    const ART_THERMAL_R = new Uint8Array(256);
    const ART_THERMAL_G = new Uint8Array(256);
    const ART_THERMAL_B = new Uint8Array(256);
    const artMixR = [242, 242, 242, 242];
    const artMixG = [229, 229, 229, 229];
    const artMixB = [204, 204, 204, 204];
    let artColorMode = 'off'; // 'off' | 'motion' | 'mix' | 'shatter' | 'spatial' | 'duo'
    let artData = null;

    const artWashCanvas = document.createElement('canvas');
    artWashCanvas.width = 16;
    artWashCanvas.height = 16;
    const artWashCtx = artWashCanvas.getContext('2d');
    const artWashImg = artWashCtx.createImageData(16, 16);

    // Coarse pile-pressure grid for anti-clump granular avalanching
    const pileCount = new Uint16Array(PILE_GRID * PILE_GRID);

    // Dynamic uniform spatial hash grid for real grain-to-grain collisions
    let plateScale = 1.0;
    let effGrainDiameter = GRAIN_DIAMETER;
    let effGrainDiameterSq = GRAIN_DIAMETER_SQ;
    let collCellSize = GRAIN_DIAMETER;
    let collGridW = Math.ceil((2 * plateHalfX) / collCellSize);
    let collGridH = Math.ceil((2 * plateHalfY) / collCellSize);
    let cellHead = new Int32Array(collGridW * collGridH);
    cellHead.fill(-1);
    const occupiedCells = new Int32Array(MAX_PARTICLES);
    const nextParticle = new Int32Array(MAX_PARTICLES);
    let collisionRelaxFrames = 0;

    function syncCollisionGrid() {
      effGrainDiameter = GRAIN_DIAMETER / plateScale;
      effGrainDiameterSq = effGrainDiameter * effGrainDiameter;
      // Keep cell size >= effGrainDiameter for exact 1-ring detection while bounding grid memory
      collCellSize = Math.max(GRAIN_DIAMETER * 0.45, effGrainDiameter);
      const nextGridW = Math.ceil((2 * plateHalfX) / collCellSize);
      const nextGridH = Math.ceil((2 * plateHalfY) / collCellSize);
      if (nextGridW !== collGridW || nextGridH !== collGridH) {
        collGridW = nextGridW;
        collGridH = nextGridH;
        cellHead = new Int32Array(collGridW * collGridH);
        cellHead.fill(-1);
      }
    }

    // Thermal metal PDE grids (256 x 256)
    const fieldSize = field.size;
    const tempGrid = new Float32Array(fieldSize * fieldSize);
    const tempScratch = new Float32Array(fieldSize * fieldSize);

    // Reusable offscreen layers
    const plateCanvas = document.createElement('canvas');
    plateCanvas.width = canvasW;
    plateCanvas.height = canvasH;
    const plateCtx = plateCanvas.getContext('2d');

    const heatmapCanvas = document.createElement('canvas');
    heatmapCanvas.width = canvasW;
    heatmapCanvas.height = canvasH;
    const heatmapCtx = heatmapCanvas.getContext('2d');

    const heatmapLowCanvas = document.createElement('canvas');
    heatmapLowCanvas.width = fieldSize;
    heatmapLowCanvas.height = fieldSize;
    const heatmapLowCtx = heatmapLowCanvas.getContext('2d');
    const heatmapLowImg = heatmapLowCtx.createImageData(fieldSize, fieldSize);

    const thermalLowCanvas = document.createElement('canvas');
    thermalLowCanvas.width = fieldSize;
    thermalLowCanvas.height = fieldSize;
    const thermalLowCtx = thermalLowCanvas.getContext('2d');
    const thermalLowImg = thermalLowCtx.createImageData(fieldSize, fieldSize);

    const thermalGlowCanvas = document.createElement('canvas');
    thermalGlowCanvas.width = fieldSize;
    thermalGlowCanvas.height = fieldSize;
    const thermalGlowCtx = thermalGlowCanvas.getContext('2d');
    const thermalGlowImg = thermalGlowCtx.createImageData(fieldSize, fieldSize);

    const sandCanvas = document.createElement('canvas');
    sandCanvas.width = canvasW;
    sandCanvas.height = canvasH;
    const sandCtx = sandCanvas.getContext('2d');
    let sandImageData = sandCtx.createImageData(canvasW, canvasH);
    let sandBytes = sandImageData.data;

    let density = new Uint16Array(pixelCount);
    let pixelGlow = new Float32Array(pixelCount);
    let pixelR = new Uint32Array(pixelCount);
    let pixelG = new Uint32Array(pixelCount);
    let pixelB = new Uint32Array(pixelCount);
    let dirtyPixels = new Int32Array(pixelCount);
    let dirtyCount = 0;
    let dirtyHadColor = false;

    // Fast deterministic xorshift32 PRNG
    let rngState = 0x9e3779b9;
    function rand() {
      let x = rngState;
      x ^= x << 13;
      x ^= x >>> 17;
      x ^= x << 5;
      rngState = x >>> 0;
      return rngState * 2.3283064365386963e-10;
    }

    let shape = 'square'; // 'square' | 'circle' | 'screen'
    let viewMode = 'sand'; // 'sand' | 'thermal' | 'hybrid'
    let sandPhysics = 'collisions'; // 'collisions' | 'even' | 'classic'
    let activeCount = 24000;
    let themeKey = 'quartz';
    let plateThemeKey = 'obsidian';
    let showField = false;
    let drive = 1.2;
    let resonanceLock = 1.0;
    let convergeBias = 1.0;
    let visualPulse = 0;
    let sprinkleCursor = 0;

    let plateDirty = true;
    let heatmapDirty = true;
    let lastHeatmapRebuild = 0;

    function worldToPixelX(x) {
      return ((x + domainHalfX) / (domainHalfX * 2)) * canvasW;
    }

    function worldToPixelY(y) {
      return ((y + domainHalfY) / (domainHalfY * 2)) * canvasH;
    }

    function resizeForAspect(aspect) {
      let targetW = BASE_CANVAS_SIZE;
      let targetH = BASE_CANVAS_SIZE;
      let nextHalfX = 1;
      let nextHalfY = 1;
      let nextDomX = DEFAULT_DOMAIN_HALF;
      let nextDomY = DEFAULT_DOMAIN_HALF;

      if (shape === 'screen') {
        const clampedAspect = Math.max(0.45, Math.min(2.6, Number.isFinite(aspect) && aspect > 0 ? aspect : 16 / 9));
        if (clampedAspect >= 1) {
          targetH = 720;
          targetW = Math.min(1280, Math.max(720, Math.round(720 * clampedAspect)));
          nextHalfX = clampedAspect;
          nextHalfY = 1;
        } else {
          targetW = 720;
          targetH = Math.min(1280, Math.max(720, Math.round(720 / clampedAspect)));
          nextHalfX = 1;
          nextHalfY = 1 / clampedAspect;
        }
        // Edge-to-edge plate with zero bezel
        nextDomX = nextHalfX;
        nextDomY = nextHalfY;
      }

      const prevHalfX = plateHalfX;
      const prevHalfY = plateHalfY;
      const aspectChanged = Math.abs(nextHalfX - prevHalfX) > 1e-3 || Math.abs(nextHalfY - prevHalfY) > 1e-3;
      const sizeChanged = targetW !== canvasW || targetH !== canvasH;

      plateHalfX = nextHalfX;
      plateHalfY = nextHalfY;
      domainHalfX = nextDomX;
      domainHalfY = nextDomY;
      plateBoundX = shape === 'screen' ? plateHalfX - 0.012 : 0.985;
      plateBoundY = shape === 'screen' ? plateHalfY - 0.012 : 0.985;

      syncCollisionGrid();

      if (sizeChanged) {
        canvasW = targetW;
        canvasH = targetH;
        pixelCount = canvasW * canvasH;

        canvas.width = canvasW;
        canvas.height = canvasH;
        plateCanvas.width = canvasW;
        plateCanvas.height = canvasH;
        heatmapCanvas.width = canvasW;
        heatmapCanvas.height = canvasH;
        sandCanvas.width = canvasW;
        sandCanvas.height = canvasH;

        sandImageData = sandCtx.createImageData(canvasW, canvasH);
        sandBytes = sandImageData.data;

        density = new Uint16Array(pixelCount);
        pixelGlow = new Float32Array(pixelCount);
        pixelR = new Uint32Array(pixelCount);
        pixelG = new Uint32Array(pixelCount);
        pixelB = new Uint32Array(pixelCount);
        dirtyPixels = new Int32Array(pixelCount);
        dirtyCount = 0;
        dirtyHadColor = false;

        plateDirty = true;
        heatmapDirty = true;
      }

      if (aspectChanged && prevHalfX > 0 && prevHalfY > 0) {
        const sx = plateHalfX / prevHalfX;
        const sy = plateHalfY / prevHalfY;
        for (let i = 0; i < MAX_PARTICLES; i++) {
          px[i] *= sx;
          py[i] *= sy;
          enforceBounds(i);
        }
        collisionRelaxFrames = 8;
        plateDirty = true;
        heatmapDirty = true;
      }
    }

    function clipPlate(targetCtx, p0x, p0y, plateW, plateH, centerX, centerY, radiusPx) {
      if (shape === 'circle') {
        targetCtx.beginPath();
        targetCtx.arc(centerX, centerY, radiusPx, 0, Math.PI * 2);
        targetCtx.clip();
      } else if (shape === 'screen') {
        targetCtx.beginPath();
        targetCtx.rect(p0x, p0y, plateW, plateH);
        targetCtx.clip();
      } else {
        drawRoundedRectPath(targetCtx, p0x, p0y, plateW, plateH, 14);
        targetCtx.clip();
      }
    }

    function rebuildArtWashCanvas() {
      if (!artData || !artData.plateWashGrid) return;
      const gSize = artData.washGridSize || 16;
      if (artWashCanvas.width !== gSize || artWashCanvas.height !== gSize) {
        artWashCanvas.width = gSize;
        artWashCanvas.height = gSize;
      }
      const src = artData.plateWashGrid;
      const dst = artWashImg.data;
      const total = gSize * gSize;
      for (let i = 0; i < total; i++) {
        const s3 = i * 3;
        const d4 = i * 4;
        dst[d4] = src[s3];
        dst[d4 + 1] = src[s3 + 1];
        dst[d4 + 2] = src[s3 + 2];
        dst[d4 + 3] = 255;
      }
      artWashCtx.putImageData(artWashImg, 0, 0);
    }

    function rebuildArtLuts() {
      if (!artData) return;
      const deep = artData.deepRgb || artData.plateRgb;
      const mid = artData.midRgb || artData.sandRgb;
      const sand = artData.sandRgb;
      const acc2 = artData.accent2Rgb || sand;
      const hot = artData.hotRgb || sand;
      const whiteHot = {
        r: Math.round(hot.r + (255 - hot.r) * 0.72),
        g: Math.round(hot.g + (255 - hot.g) * 0.72),
        b: Math.round(hot.b + (255 - hot.b) * 0.72)
      };

      buildLutFromStops([
        [0.00, sand.r, sand.g, sand.b],
        [0.36, acc2.r, acc2.g, acc2.b],
        [0.72, hot.r, hot.g, hot.b],
        [1.00, whiteHot.r, whiteHot.g, whiteHot.b]
      ], ART_MOTION_R, ART_MOTION_G, ART_MOTION_B);

      buildLutFromStops([
        [0.00, deep.r, deep.g, deep.b],
        [0.24, mid.r, mid.g, mid.b],
        [0.54, sand.r, sand.g, sand.b],
        [0.80, hot.r, hot.g, hot.b],
        [1.00, whiteHot.r, whiteHot.g, whiteHot.b]
      ], ART_KINETIC_R, ART_KINETIC_G, ART_KINETIC_B);

      if (artData.thermalStops && artData.thermalStops.length >= 2) {
        buildLutFromStops(artData.thermalStops, ART_THERMAL_R, ART_THERMAL_G, ART_THERMAL_B);
      }

      if (artData.sandStops && artData.sandStops.length >= 4) {
        for (let k = 0; k < 4; k++) {
          artMixR[k] = artData.sandStops[k].r;
          artMixG[k] = artData.sandStops[k].g;
          artMixB[k] = artData.sandStops[k].b;
        }
      }

      rebuildArtWashCanvas();
    }

    function assignMixSlots() {
      if (!artData || !artData.sandStops || artData.sandStops.length < 4) {
        grainSlot.fill(0);
        grainMobility.fill(1.0);
        return;
      }
      const w0 = artData.sandStops[0].weight;
      const w1 = w0 + artData.sandStops[1].weight;
      const w2 = w1 + artData.sandStops[2].weight;
      for (let i = 0; i < MAX_PARTICLES; i++) {
        // Deterministic spatial-independent hash so grain sorting stays even
        let h = Math.imul(i ^ 0x45d9f3b, 0x27d4eb2d);
        h = (h ^ (h >>> 15)) >>> 0;
        const u = h * 2.3283064365386963e-10;
        let slot = 3;
        if (u < w0) slot = 0;
        else if (u < w1) slot = 1;
        else if (u < w2) slot = 2;
        grainSlot[i] = slot;
        grainMobility[i] = MIX_MOBILITY[slot];
      }
    }

    function sampleArtColorAt(nx, ny, grid, gridSize, out) {
      const maxG = gridSize - 1;
      let gx = (((nx + plateHalfX) / (2 * plateHalfX)) * maxG) | 0;
      let gy = (((ny + plateHalfY) / (2 * plateHalfY)) * maxG) | 0;
      if (gx < 0) gx = 0;
      else if (gx > maxG) gx = maxG;
      if (gy < 0) gy = 0;
      else if (gy > maxG) gy = maxG;
      const idx = (gy * gridSize + gx) * 3;
      out[0] = grid[idx];
      out[1] = grid[idx + 1];
      out[2] = grid[idx + 2];
    }

    function sampleArtToGrains() {
      if (!artData || !artData.artGrid) return;
      const grid = artData.artGrid;
      const gridSize = artData.artGridSize || 32;
      const maxG = gridSize - 1;
      const invSpanX = 1 / (2 * plateHalfX);
      const invSpanY = 1 / (2 * plateHalfY);
      for (let i = 0; i < MAX_PARTICLES; i++) {
        let gx = ((px[i] + plateHalfX) * invSpanX * maxG) | 0;
        let gy = ((py[i] + plateHalfY) * invSpanY * maxG) | 0;
        if (gx < 0) gx = 0;
        else if (gx > maxG) gx = maxG;
        if (gy < 0) gy = 0;
        else if (gy > maxG) gy = maxG;
        const idx = (gy * gridSize + gx) * 3;
        grainR[i] = grid[idx];
        grainG[i] = grid[idx + 1];
        grainB[i] = grid[idx + 2];
      }
    }

    function rebuildPlateCanvas() {
      const pCtx = plateCtx;
      const pTheme = PLATE_THEMES[plateThemeKey] || PLATE_THEMES.obsidian;
      const isFlatBlack = Boolean(pTheme.flatBlack);
      const isScreen = shape === 'screen';
      const br = pTheme.r;
      const bg = pTheme.g;
      const bb = pTheme.b;

      pCtx.clearRect(0, 0, canvasW, canvasH);

      // Outer bezel background (skipped in edge-to-edge Screen geometry)
      if (!isScreen) {
        if (isFlatBlack) {
          pCtx.fillStyle = '#020305';
          pCtx.fillRect(0, 0, canvasW, canvasH);
        } else {
          const surR = clampByte(br * 0.45);
          const surG = clampByte(bg * 0.45);
          const surB = clampByte(bb * 0.45);
          const bgGrad = pCtx.createRadialGradient(
            canvasW * 0.5,
            canvasH * 0.45,
            Math.min(canvasW, canvasH) * 0.1,
            canvasW * 0.5,
            canvasH * 0.5,
            Math.max(canvasW, canvasH) * 0.72
          );
          bgGrad.addColorStop(0, 'rgb(' + clampByte(surR + 8) + ',' + clampByte(surG + 8) + ',' + clampByte(surB + 10) + ')');
          bgGrad.addColorStop(1, 'rgb(' + Math.max(4, surR - 4) + ',' + Math.max(4, surG - 4) + ',' + Math.max(6, surB - 4) + ')');
          pCtx.fillStyle = bgGrad;
          pCtx.fillRect(0, 0, canvasW, canvasH);
        }
      }

      const p0x = isScreen ? 0 : worldToPixelX(-plateHalfX);
      const p1x = isScreen ? canvasW : worldToPixelX(plateHalfX);
      const p0y = isScreen ? 0 : worldToPixelY(-plateHalfY);
      const p1y = isScreen ? canvasH : worldToPixelY(plateHalfY);
      const plateW = p1x - p0x;
      const plateH = p1y - p0y;
      const centerX = canvasW * 0.5;
      const centerY = canvasH * 0.5;
      const radiusPx = Math.min(plateW, plateH) * 0.5;

      // Soft drop shadow beneath floating plate
      if (!isScreen && !isFlatBlack) {
        pCtx.save();
        pCtx.shadowColor = 'rgba(0, 0, 0, 0.78)';
        pCtx.shadowBlur = 32;
        pCtx.shadowOffsetY = 10;
        pCtx.fillStyle = 'rgb(' + clampByte(br - 6) + ',' + clampByte(bg - 6) + ',' + clampByte(bb - 6) + ')';
        if (shape === 'circle') {
          pCtx.beginPath();
          pCtx.arc(centerX, centerY, radiusPx, 0, Math.PI * 2);
          pCtx.fill();
        } else {
          drawRoundedRectPath(pCtx, p0x, p0y, plateW, plateH, 14);
          pCtx.fill();
        }
        pCtx.restore();
      }

      // Clip to uninterrupted plate surface (no center post)
      pCtx.save();
      clipPlate(pCtx, p0x, p0y, plateW, plateH, centerX, centerY, radiusPx);

      const useArtWash = Boolean(artData && artData.plateWashGrid && artColorMode !== 'off' && artColorMode !== 'duo');
      if (useArtWash) {
        pCtx.imageSmoothingEnabled = true;
        pCtx.drawImage(artWashCanvas, p0x, p0y, plateW, plateH);
        if (artColorMode === 'shatter') {
          pCtx.fillStyle = 'rgba(4, 5, 8, 0.45)';
          pCtx.fillRect(p0x, p0y, plateW, plateH);
        }
        // Keep brushed-metal grain & studio vignette on top of the ambient wash
        const grainRGB = '255, 255, 255';
        const grainBase = 0.008;
        if (shape === 'circle') {
          pCtx.lineWidth = 1;
          for (let r = 10; r < radiusPx; r += 2) {
            const alpha = grainBase + ((r * 17) % 11) * 0.0018;
            pCtx.strokeStyle = 'rgba(' + grainRGB + ', ' + alpha.toFixed(4) + ')';
            pCtx.beginPath();
            pCtx.arc(centerX, centerY, r, 0, Math.PI * 2);
            pCtx.stroke();
          }
        } else {
          for (let y = Math.floor(p0y); y < Math.ceil(p1y); y += 2) {
            const alpha = grainBase + ((y * 29) % 13) * 0.0016;
            pCtx.fillStyle = 'rgba(' + grainRGB + ', ' + alpha.toFixed(4) + ')';
            pCtx.fillRect(p0x, y, plateW, 1);
          }
        }
        const maxSpan = Math.max(plateW, plateH);
        const vig = pCtx.createRadialGradient(
          centerX,
          centerY,
          maxSpan * 0.25,
          centerX,
          centerY,
          maxSpan * 0.65
        );
        vig.addColorStop(0, 'rgba(0, 0, 0, 0)');
        vig.addColorStop(1, 'rgba(0, 0, 0, 0.34)');
        pCtx.fillStyle = vig;
        pCtx.fillRect(p0x, p0y, plateW, plateH);
      } else if (isFlatBlack) {
        pCtx.fillStyle = '#040507';
        pCtx.fillRect(p0x, p0y, plateW, plateH);
      } else {
        const lum = 0.299 * br + 0.587 * bg + 0.114 * bb;
        const maxSpan = Math.max(plateW, plateH);
        const metalGrad = pCtx.createRadialGradient(
          centerX - plateW * 0.08,
          centerY - plateH * 0.12,
          maxSpan * 0.02,
          centerX,
          centerY,
          maxSpan * 0.76
        );
        metalGrad.addColorStop(0, 'rgb(' + clampByte(br + 14) + ',' + clampByte(bg + 14) + ',' + clampByte(bb + 16) + ')');
        metalGrad.addColorStop(0.55, 'rgb(' + br + ',' + bg + ',' + bb + ')');
        metalGrad.addColorStop(1, 'rgb(' + clampByte(br - 12) + ',' + clampByte(bg - 12) + ',' + clampByte(bb - 12) + ')');
        pCtx.fillStyle = metalGrad;
        pCtx.fillRect(p0x, p0y, plateW, plateH);

        // Subtle brushed-metal grain adapted for light or dark finishes
        const grainRGB = lum > 140 ? '0, 0, 0' : '255, 255, 255';
        const grainBase = lum > 140 ? 0.016 : 0.008;
        if (shape === 'circle') {
          pCtx.lineWidth = 1;
          for (let r = 10; r < radiusPx; r += 2) {
            const alpha = grainBase + ((r * 17) % 11) * 0.0018;
            pCtx.strokeStyle = 'rgba(' + grainRGB + ', ' + alpha.toFixed(4) + ')';
            pCtx.beginPath();
            pCtx.arc(centerX, centerY, r, 0, Math.PI * 2);
            pCtx.stroke();
          }
        } else {
          for (let y = Math.floor(p0y); y < Math.ceil(p1y); y += 2) {
            const alpha = grainBase + ((y * 29) % 13) * 0.0016;
            pCtx.fillStyle = 'rgba(' + grainRGB + ', ' + alpha.toFixed(4) + ')';
            pCtx.fillRect(p0x, y, plateW, 1);
          }
        }

        // Subtle studio vignette across plate edges
        const vig = pCtx.createRadialGradient(
          centerX,
          centerY,
          maxSpan * 0.25,
          centerX,
          centerY,
          maxSpan * 0.65
        );
        vig.addColorStop(0, 'rgba(0, 0, 0, 0)');
        vig.addColorStop(1, lum > 140 ? 'rgba(0, 0, 0, 0.22)' : 'rgba(0, 0, 0, 0.34)');
        pCtx.fillStyle = vig;
        pCtx.fillRect(p0x, p0y, plateW, plateH);
      }

      pCtx.restore();

      // Crisp inner rim highlight (omitted in edge-to-edge Screen geometry)
      if (!isScreen) {
        pCtx.save();
        pCtx.lineWidth = isFlatBlack ? 1 : 2;
        if (isFlatBlack) {
          pCtx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
        } else {
          const rimGrad = pCtx.createLinearGradient(p0x, p0y, p1x, p1y);
          rimGrad.addColorStop(0, 'rgba(255, 255, 255, 0.2)');
          rimGrad.addColorStop(0.5, 'rgba(255, 255, 255, 0.05)');
          rimGrad.addColorStop(1, 'rgba(217, 155, 78, 0.16)');
          pCtx.strokeStyle = rimGrad;
        }
        if (shape === 'circle') {
          pCtx.beginPath();
          pCtx.arc(centerX, centerY, radiusPx - 1, 0, Math.PI * 2);
          pCtx.stroke();
        } else {
          drawRoundedRectPath(pCtx, p0x + 1, p0y + 1, plateW - 2, plateH - 2, 13);
          pCtx.stroke();
        }
        pCtx.restore();
      }

      plateDirty = false;
    }

    function rebuildHeatmapCanvas() {
      const size = field.size;
      const signed = field.signedGrid;
      const data = heatmapLowImg.data;
      const step = 2 / (size - 1);

      const useArtWave = Boolean(artData && artColorMode !== 'off' && artData.wavePosRgb && artData.waveNegRgb);
      const posR = useArtWave ? artData.wavePosRgb.r : 217;
      const posG = useArtWave ? artData.wavePosRgb.g : 148;
      const posB = useArtWave ? artData.wavePosRgb.b : 68;
      const negR = useArtWave ? artData.waveNegRgb.r : 74;
      const negG = useArtWave ? artData.waveNegRgb.g : 132;
      const negB = useArtWave ? artData.waveNegRgb.b : 186;

      for (let iy = 0; iy < size; iy++) {
        const y = -1 + iy * step;
        const y2 = y * y;
        const rowOffset = iy * size;
        for (let ix = 0; ix < size; ix++) {
          const idx = rowOffset + ix;
          const p4 = idx * 4;
          if (shape === 'circle') {
            const x = -1 + ix * step;
            if (x * x + y2 > 0.999) {
              data[p4] = 0;
              data[p4 + 1] = 0;
              data[p4 + 2] = 0;
              data[p4 + 3] = 0;
              continue;
            }
          }
          const z = signed[idx];
          const az = Math.abs(z);
          const alpha = Math.pow(Math.max(0, az - 0.04) / 0.96, 1.05) * 110;
          if (z >= 0) {
            data[p4] = posR;
            data[p4 + 1] = posG;
            data[p4 + 2] = posB;
          } else {
            data[p4] = negR;
            data[p4 + 1] = negG;
            data[p4 + 2] = negB;
          }
          data[p4 + 3] = alpha;
        }
      }

      heatmapLowCtx.putImageData(heatmapLowImg, 0, 0);

      const isScreen = shape === 'screen';
      const p0x = isScreen ? 0 : worldToPixelX(-plateHalfX);
      const p1x = isScreen ? canvasW : worldToPixelX(plateHalfX);
      const p0y = isScreen ? 0 : worldToPixelY(-plateHalfY);
      const p1y = isScreen ? canvasH : worldToPixelY(plateHalfY);
      const plateW = p1x - p0x;
      const plateH = p1y - p0y;
      const centerX = canvasW * 0.5;
      const centerY = canvasH * 0.5;
      const radiusPx = Math.min(plateW, plateH) * 0.5;

      heatmapCtx.clearRect(0, 0, canvasW, canvasH);
      heatmapCtx.save();
      clipPlate(heatmapCtx, p0x, p0y, plateW, plateH, centerX, centerY, radiusPx);
      heatmapCtx.imageSmoothingEnabled = true;
      heatmapCtx.drawImage(heatmapLowCanvas, p0x, p0y, plateW, plateH);
      heatmapCtx.restore();

      heatmapDirty = false;
      lastHeatmapRebuild = performance.now();
    }

    function placeGrainUniform(i) {
      let x = 0;
      let y = 0;
      if (shape === 'circle') {
        const r = Math.sqrt(rand() * 0.96) * 0.985;
        const theta = rand() * Math.PI * 2;
        x = r * Math.cos(theta);
        y = r * Math.sin(theta);
      } else {
        x = (rand() * 2 - 1) * plateBoundX;
        y = (rand() * 2 - 1) * plateBoundY;
      }
      px[i] = x;
      py[i] = y;
      vx[i] = (rand() - 0.5) * 0.004;
      vy[i] = (rand() - 0.5) * 0.004;
    }

    function updateGrainGlow(i, speed, decayMul) {
      const norm = Math.min(1, Math.max(0, (speed - 0.00055) / 0.014));
      const target = norm > 0 ? Math.sqrt(norm) : 0;
      const cur = grainGlow[i];
      if (target > cur) {
        grainGlow[i] = cur + (target - cur) * 0.58;
      } else {
        const next = cur * decayMul;
        grainGlow[i] = next < 0.004 ? 0 : next;
      }
    }

    function scatter() {
      const trackMotion = themeKey === 'kinetic' || Boolean(artData && artColorMode === 'motion');
      for (let i = 0; i < MAX_PARTICLES; i++) {
        placeGrainUniform(i);
        if (trackMotion) {
          grainGlow[i] = 0.65 + rand() * 0.35;
        }
      }
      if (artData && artColorMode === 'shatter') {
        sampleArtToGrains();
      }
      collisionRelaxFrames = 8;
    }

    function enforceBounds(i) {
      let x = px[i];
      let y = py[i];

      if (shape === 'circle') {
        const bound = 0.985;
        const rr2 = x * x + y * y;
        if (rr2 > bound * bound) {
          const r = Math.sqrt(rr2);
          const nx = x / r;
          const ny = y / r;
          x = nx * (bound - 0.003 * rand());
          y = ny * (bound - 0.003 * rand());
          const vn = vx[i] * nx + vy[i] * ny;
          if (vn > 0) {
            vx[i] -= 1.35 * vn * nx;
            vy[i] -= 1.35 * vn * ny;
          }
        }
      } else {
        if (x < -plateBoundX) {
          x = -plateBoundX + rand() * 0.004;
          vx[i] = Math.abs(vx[i]) * 0.35;
        } else if (x > plateBoundX) {
          x = plateBoundX - rand() * 0.004;
          vx[i] = -Math.abs(vx[i]) * 0.35;
        }
        if (y < -plateBoundY) {
          y = -plateBoundY + rand() * 0.004;
          vy[i] = Math.abs(vy[i]) * 0.35;
        } else if (y > plateBoundY) {
          y = plateBoundY - rand() * 0.004;
          vy[i] = -Math.abs(vy[i]) * 0.35;
        }
      }

      px[i] = x;
      py[i] = y;
    }

    function thermalBrushAt(nx, ny, mode) {
      if (shape === 'circle' && nx * nx + ny * ny > 1.0) return;
      if (Math.abs(nx) > plateHalfX || Math.abs(ny) > plateHalfY) return;

      const size = field.size;
      const cx = ((nx + plateHalfX) / (2 * plateHalfX)) * (size - 1);
      const cy = ((ny + plateHalfY) / (2 * plateHalfY)) * (size - 1);
      const brushScale = 1 / Math.pow(plateScale, 0.7);
      const rad = size * 0.075 * brushScale;
      const rad2 = rad * rad;
      const x0 = Math.max(0, Math.floor(cx - rad));
      const x1 = Math.min(size - 1, Math.ceil(cx + rad));
      const y0 = Math.max(0, Math.floor(cy - rad));
      const y1 = Math.min(size - 1, Math.ceil(cy + rad));

      for (let iy = y0; iy <= y1; iy++) {
        const dy = iy - cy;
        const row = iy * size;
        for (let ix = x0; ix <= x1; ix++) {
          const dx = ix - cx;
          const d2 = dx * dx + dy * dy;
          if (d2 >= rad2) continue;
          const f = 1 - Math.sqrt(d2) / rad;
          const falloff = f * f;
          const idx = row + ix;
          if (mode === 'stoke') {
            tempGrid[idx] = Math.min(1.35, tempGrid[idx] + 0.35 * falloff);
          } else {
            tempGrid[idx] *= 1 - 0.45 * falloff;
          }
        }
      }
    }

    function sprinkleAt(nx, ny) {
      if (viewMode === 'thermal') {
        thermalBrushAt(nx, ny, 'stoke');
        return;
      }

      if (shape === 'circle') {
        if (nx * nx + ny * ny > 0.99 * 0.99) return;
      } else if (Math.abs(nx) > plateHalfX || Math.abs(ny) > plateHalfY) {
        return;
      }

      const batch = 180;
      const brushScale = 1 / Math.pow(plateScale, 0.7);
      const spread = 0.042 * brushScale;
      const trackMotion = themeKey === 'kinetic' || Boolean(artData && artColorMode === 'motion');
      const isShatter = Boolean(artData && artColorMode === 'shatter' && artData.artGrid);
      const tmpRgb = isShatter ? [0, 0, 0] : null;
      for (let b = 0; b < batch; b++) {
        const i = sprinkleCursor;
        sprinkleCursor = (sprinkleCursor + 1) % activeCount;

        const gx = ((rand() + rand() + rand()) - 1.5) * spread;
        const gy = ((rand() + rand() + rand()) - 1.5) * spread;
        px[i] = nx + gx;
        py[i] = ny + gy;
        vx[i] = gx * 0.16;
        vy[i] = gy * 0.16;
        if (trackMotion) {
          grainGlow[i] = Math.max(grainGlow[i], 0.72 + rand() * 0.28);
        }
        enforceBounds(i);
        if (isShatter) {
          sampleArtColorAt(px[i], py[i], artData.artGrid, artData.artGridSize || 32, tmpRgb);
          grainR[i] = tmpRgb[0];
          grainG[i] = tmpRgb[1];
          grainB[i] = tmpRgb[2];
        }
      }
      collisionRelaxFrames = 8;
    }

    function stirAt(nx, ny, dvx, dvy) {
      if (viewMode === 'thermal') {
        thermalBrushAt(nx, ny, 'quench');
        return;
      }

      const brushScale = 1 / Math.pow(plateScale, 0.7);
      const radius = 0.135 * brushScale;
      const radius2 = radius * radius;
      const clampedDvx = Math.max(-0.08, Math.min(0.08, dvx));
      const clampedDvy = Math.max(-0.08, Math.min(0.08, dvy));
      const trackMotion = themeKey === 'kinetic' || Boolean(artData && artColorMode === 'motion');

      for (let i = 0; i < activeCount; i++) {
        const dx = px[i] - nx;
        const dy = py[i] - ny;
        const d2 = dx * dx + dy * dy;
        if (d2 >= radius2) continue;

        const d = Math.sqrt(d2) + 1e-4;
        const falloff = 1 - d / radius;
        const f = falloff * falloff;
        const pushR = 0.011 * f;
        vx[i] += clampedDvx * 0.55 * f + (dx / d) * pushR + (rand() - 0.5) * 0.008 * f;
        vy[i] += clampedDvy * 0.55 * f + (dy / d) * pushR + (rand() - 0.5) * 0.008 * f;
        if (trackMotion) {
          const boost = Math.min(1, 0.35 + f * 0.8);
          if (boost > grainGlow[i]) grainGlow[i] = boost;
        }
      }
      collisionRelaxFrames = 8;
    }

    function pulseImpulse(strength) {
      const s = Math.max(0, Math.min(2.5, strength));
      if (s <= 0.005) return;
      const baseKick = 0.016 * s * (1 / Math.pow(plateScale, 0.75));
      const trackMotion = themeKey === 'kinetic' || Boolean(artData && artColorMode === 'motion');
      const glowKick = Math.min(1, s * 0.92);
      const invHalfX = 1 / plateHalfX;
      const invHalfY = 1 / plateHalfY;

      for (let i = 0; i < activeCount; i++) {
        const nx = px[i] * invHalfX;
        const ny = py[i] * invHalfY;
        const distWeight = 0.65 + 0.55 * Math.min(1, Math.sqrt(nx * nx + ny * ny));
        const ang = rand() * 6.283185307179586;
        const mag = baseKick * distWeight * (0.35 + rand() * 0.9);
        vx[i] += Math.cos(ang) * mag;
        vy[i] += Math.sin(ang) * mag;
        if (trackMotion) {
          const g = Math.min(1, glowKick * distWeight * (0.45 + rand() * 0.65));
          if (g > grainGlow[i]) grainGlow[i] = g;
        }
      }
    }

    function stepThermal(dt) {
      const size = field.size;
      const ampGrid = field.ampGrid;
      const heatDrive = drive * (0.42 + 0.58 * resonanceLock) * (1 + visualPulse * 0.45);
      const diffScale = Math.max(0.25, Math.min(1.8, 1 / (plateScale * plateScale)));
      const diffAlpha = Math.min(0.22, dt * 7.5 * diffScale);
      const inv4 = 0.25;
      const stepCoord = 2 / (size - 1);
      const isCircle = shape === 'circle';
      const heatScale = 2.15 * heatDrive * dt;

      for (let iy = 0; iy < size; iy++) {
        const iyUp = iy > 0 ? iy - 1 : 0;
        const iyDn = iy < size - 1 ? iy + 1 : size - 1;
        const row = iy * size;
        const rowUp = iyUp * size;
        const rowDn = iyDn * size;
        const y = -1 + iy * stepCoord;
        const y2 = y * y;

        for (let ix = 0; ix < size; ix++) {
          const idx = row + ix;
          if (isCircle) {
            const x = -1 + ix * stepCoord;
            if (x * x + y2 > 1.0001) {
              tempScratch[idx] = 0;
              continue;
            }
          }

          const ixL = ix > 0 ? ix - 1 : 0;
          const ixR = ix < size - 1 ? ix + 1 : size - 1;
          const cur = tempGrid[idx];
          const avgNbr = (tempGrid[row + ixL] + tempGrid[row + ixR] + tempGrid[rowUp + ix] + tempGrid[rowDn + ix]) * inv4;
          const diffused = cur + (avgNbr - cur) * diffAlpha;

          const coolFactor = Math.max(0, 1 - dt * (1.25 + 1.15 * diffused));
          const amp = ampGrid[idx];
          let next = diffused * coolFactor + amp * amp * heatScale;

          if (next < 0) next = 0;
          else if (next > 1.35) next = 1.35;
          tempScratch[idx] = next;
        }
      }

      tempGrid.set(tempScratch);
    }

    function resolveAgainstList(i, startJ) {
      if (startJ === -1) return;
      const isCircle = shape === 'circle';
      let j = startJ;
      let jCount = 0;
      while (j !== -1 && jCount < MAX_CELL_CHECKS) {
        const dx = px[j] - px[i];
        const dy = py[j] - py[i];
        const d2 = dx * dx + dy * dy;
        if (d2 < effGrainDiameterSq) {
          let nx;
          let ny;
          let dist;
          if (d2 < 1e-10) {
            const ang = rand() * 6.283185307179586;
            nx = Math.cos(ang);
            ny = Math.sin(ang);
            dist = 0;
          } else {
            dist = Math.sqrt(d2);
            const invD = 1 / dist;
            nx = dx * invD;
            ny = dy * invD;
          }

          const corr = 0.48 * (effGrainDiameter - dist);
          const sx = nx * corr;
          const sy = ny * corr;
          const nxi = px[i] - sx;
          const nyi = py[i] - sy;
          const nxj = px[j] + sx;
          const nyj = py[j] + sy;
          px[i] = nxi;
          py[i] = nyi;
          px[j] = nxj;
          py[j] = nyj;

          const vn = (vx[j] - vx[i]) * nx + (vy[j] - vy[i]) * ny;
          if (vn < 0) {
            const imp = -0.56 * vn;
            const ix = nx * imp;
            const iy = ny * imp;
            vx[i] -= ix;
            vy[i] -= iy;
            vx[j] += ix;
            vy[j] += iy;
          }

          if (isCircle) {
            const boundSq = 0.985 * 0.985;
            if (nxi * nxi + nyi * nyi > boundSq) enforceBounds(i);
            if (nxj * nxj + nyj * nyj > boundSq) enforceBounds(j);
          } else {
            if (nxi < -plateBoundX || nxi > plateBoundX || nyi < -plateBoundY || nyi > plateBoundY) {
              enforceBounds(i);
            }
            if (nxj < -plateBoundX || nxj > plateBoundX || nyj < -plateBoundY || nyj > plateBoundY) {
              enforceBounds(j);
            }
          }
        }
        j = nextParticle[j];
        jCount++;
      }
    }

    function resolveCollisions() {
      const invCell = 1 / collCellSize;
      const gw = collGridW;
      const maxX = gw - 1;
      const maxY = collGridH - 1;
      let occupiedCount = 0;

      for (let i = 0; i < activeCount; i++) {
        let cx = ((px[i] + plateHalfX) * invCell) | 0;
        let cy = ((py[i] + plateHalfY) * invCell) | 0;
        if (cx < 0) cx = 0;
        else if (cx > maxX) cx = maxX;
        if (cy < 0) cy = 0;
        else if (cy > maxY) cy = maxY;
        const cIdx = cy * gw + cx;
        const prev = cellHead[cIdx];
        if (prev === -1) occupiedCells[occupiedCount++] = cIdx;
        nextParticle[i] = prev;
        cellHead[cIdx] = i;
      }

      for (let k = 0; k < occupiedCount; k++) {
        const cIdx = occupiedCells[k];
        const cy = (cIdx / gw) | 0;
        const cx = cIdx - cy * gw;
        const hasNextRow = cy < maxY;
        const nextRow = cIdx + gw;

        const headR = cx < maxX ? cellHead[cIdx + 1] : -1;
        const headDL = hasNextRow && cx > 0 ? cellHead[nextRow - 1] : -1;
        const headD = hasNextRow ? cellHead[nextRow] : -1;
        const headDR = hasNextRow && cx < maxX ? cellHead[nextRow + 1] : -1;

        let i = cellHead[cIdx];
        let iCount = 0;
        while (i !== -1 && iCount < MAX_CELL_CHECKS) {
          resolveAgainstList(i, nextParticle[i]);
          resolveAgainstList(i, headR);
          resolveAgainstList(i, headDL);
          resolveAgainstList(i, headD);
          resolveAgainstList(i, headDR);
          i = nextParticle[i];
          iCount++;
        }
      }

      for (let k = 0; k < occupiedCount; k++) {
        cellHead[occupiedCells[k]] = -1;
      }
    }

    function stepParticles(dt) {
      const v = drive * (0.45 + 0.55 * resonanceLock);
      const isCollisions = sandPhysics === 'collisions';
      const isEven = sandPhysics === 'even';
      const isClassic = sandPhysics === 'classic';
      const isKinetic = themeKey === 'kinetic';
      const useArtMotion = Boolean(artData && artColorMode === 'motion');
      const useArtMix = Boolean(artData && artColorMode === 'mix');
      const trackMotion = isKinetic || useArtMotion;
      const glowDecay = Math.exp(-dt * 4.5);

      if (v <= 0.001) {
        if (isCollisions && collisionRelaxFrames > 0) {
          resolveCollisions();
          for (let i = 0; i < activeCount; i++) {
            vx[i] *= 0.25;
            vy[i] *= 0.25;
          }
          collisionRelaxFrames--;
        } else {
          for (let i = 0; i < activeCount; i++) {
            if (vx[i] !== 0 || vy[i] !== 0) {
              vx[i] *= 0.25;
              vy[i] *= 0.25;
              if (Math.abs(vx[i]) < 1e-5) vx[i] = 0;
              if (Math.abs(vy[i]) < 1e-5) vy[i] = 0;
            }
          }
        }
        if (trackMotion) {
          for (let i = 0; i < activeCount; i++) {
            const g = grainGlow[i] * glowDecay;
            grainGlow[i] = g < 0.004 ? 0 : g;
          }
        }
        return;
      }

      const vEff = isClassic ? v : (v <= 1 ? v : 1 + (v - 1) * 1.25);
      const dtScale = Math.max(0.25, Math.min(1.6, dt * 60));
      const motionScale = 1 / Math.pow(plateScale, 0.85);
      const baseBounce = isClassic ? 0.022 : isCollisions ? 0.028 : 0.03;
      const baseDrift = isClassic ? 0.0046 : isCollisions ? 0.0065 : 0.0068;
      const bias = isCollisions ? convergeBias : 1.0;
      const bounceGain = (baseBounce / Math.sqrt(bias)) * dtScale * motionScale;
      const driftGain = baseDrift * bias * dtScale * motionScale;
      const avThreshold = isClassic ? 0.008 : 0.005;
      const velDamp = isClassic ? 0.45 : isCollisions ? 0.48 : 0.5;

      const invSpanX = 1 / (2 * plateHalfX);
      const invSpanY = 1 / (2 * plateHalfY);
      const invHalfX = 1 / plateHalfX;
      const invHalfY = 1 / plateHalfY;

      const pileMax = PILE_GRID - 1;
      const pileActive = isEven && v > 0.015;
      if (pileActive) {
        pileCount.fill(0);
        for (let i = 0; i < activeCount; i++) {
          let cx = ((px[i] + plateHalfX) * invSpanX * PILE_GRID) | 0;
          let cy = ((py[i] + plateHalfY) * invSpanY * PILE_GRID) | 0;
          if (cx < 0) cx = 0;
          else if (cx > pileMax) cx = pileMax;
          if (cy < 0) cy = 0;
          else if (cy > pileMax) cy = pileMax;
          const cIdx = cy * PILE_GRID + cx;
          if (pileCount[cIdx] < 65535) {
            pileCount[cIdx]++;
          }
        }
      }

      const pileLimit = Math.max(3, Math.round(activeCount / 9000));
      const invPileDenom = 1 / (pileLimit * 2.2);

      const size = field.size;
      const maxIdx = size - 1;
      const ampGrid = field.ampGrid;
      const gxGrid = field.gradXGrid;
      const gyGrid = field.gradYGrid;

      for (let i = 0; i < activeCount; i++) {
        const x = px[i];
        const y = py[i];

        let fx = (x + plateHalfX) * invSpanX * maxIdx;
        let fy = (y + plateHalfY) * invSpanY * maxIdx;
        if (fx < 0) fx = 0;
        else if (fx > maxIdx) fx = maxIdx;
        if (fy < 0) fy = 0;
        else if (fy > maxIdx) fy = maxIdx;

        const x0 = fx | 0;
        const y0 = fy | 0;
        const x1 = x0 < maxIdx ? x0 + 1 : x0;
        const y1 = y0 < maxIdx ? y0 + 1 : y0;
        const tx = fx - x0;
        const ty = fy - y0;

        const r0 = y0 * size;
        const r1 = y1 * size;
        const i00 = r0 + x0;
        const i10 = r0 + x1;
        const i01 = r1 + x0;
        const i11 = r1 + x1;

        const w00 = (1 - tx) * (1 - ty);
        const w10 = tx * (1 - ty);
        const w01 = (1 - tx) * ty;
        const w11 = tx * ty;

        const amp = ampGrid[i00] * w00 + ampGrid[i10] * w10 + ampGrid[i01] * w01 + ampGrid[i11] * w11;
        const av = amp * vEff;

        let nvx = vx[i];
        let nvy = vy[i];

        if (av > avThreshold) {
          // Scale gradient by plate half-extents for isotropic rectangular physics
          const gx = (gxGrid[i00] * w00 + gxGrid[i10] * w10 + gxGrid[i01] * w01 + gxGrid[i11] * w11) * invHalfX;
          const gy = (gyGrid[i00] * w00 + gyGrid[i10] * w10 + gyGrid[i01] * w01 + gyGrid[i11] * w11) * invHalfY;

          const angle = rand() * 6.283185307179586;
          const mag = av * bounceGain * (0.35 + rand() * 0.9);
          const mob = useArtMix ? grainMobility[i] : 1.0;
          const kickX = (Math.cos(angle) * mag - gx * av * driftGain) * mob;
          const kickY = (Math.sin(angle) * mag - gy * av * driftGain) * mob;

          nvx = nvx * velDamp + kickX;
          nvy = nvy * velDamp + kickY;
        } else {
          nvx *= 0.25;
          nvy *= 0.25;
        }

        if (pileActive) {
          let cx = ((x + plateHalfX) * invSpanX * PILE_GRID) | 0;
          let cy = ((y + plateHalfY) * invSpanY * PILE_GRID) | 0;
          if (cx < 0) cx = 0;
          else if (cx > pileMax) cx = pileMax;
          if (cy < 0) cy = 0;
          else if (cy > pileMax) cy = pileMax;
          const cIdx = cy * PILE_GRID + cx;
          const c = pileCount[cIdx];

          if (c > pileLimit) {
            const excess = Math.min(1.6, (c - pileLimit) * invPileDenom);
            const rowP = cy * PILE_GRID;
            const cL = cx > 0 ? pileCount[rowP + cx - 1] : c;
            const cR = cx < pileMax ? pileCount[rowP + cx + 1] : c;
            const cU = cy > 0 ? pileCount[cIdx - PILE_GRID] : c;
            const cD = cy < pileMax ? pileCount[cIdx + PILE_GRID] : c;

            const pgx = cR - cL;
            const pgy = cD - cU;
            const invLen = 1 / (Math.hypot(pgx, pgy) + 2.5);
            const pushMag = 0.0038 * excess * dtScale * motionScale;
            const jitterMag = 0.0018 * excess * dtScale * motionScale;

            nvx += -pgx * invLen * pushMag + (rand() - 0.5) * jitterMag;
            nvy += -pgy * invLen * pushMag + (rand() - 0.5) * jitterMag;
          }
        }

        vx[i] = nvx;
        vy[i] = nvy;
        px[i] = x + nvx;
        py[i] = y + nvy;
        if (trackMotion) {
          updateGrainGlow(i, Math.hypot(nvx, nvy), glowDecay);
        }
        enforceBounds(i);
      }

      if (isCollisions) {
        resolveCollisions();
        if (collisionRelaxFrames > 0) collisionRelaxFrames--;
      }
    }

    function step(dt) {
      if (viewMode === 'thermal' || viewMode === 'hybrid') {
        stepThermal(dt);
      }
      if (viewMode !== 'thermal') {
        stepParticles(dt);
      }
    }

    function renderThermalLayer(p0x, p0y, plateW, plateH, centerX, centerY, radiusPx) {
      const size = field.size;
      const tData = thermalLowImg.data;
      const gData = thermalGlowImg.data;
      const stepCoord = 2 / (size - 1);
      const isCircle = shape === 'circle';
      const useArtThermal = Boolean(artData && artColorMode !== 'off');
      const lutR = useArtThermal ? ART_THERMAL_R : BLACKBODY_R;
      const lutG = useArtThermal ? ART_THERMAL_G : BLACKBODY_G;
      const lutB = useArtThermal ? ART_THERMAL_B : BLACKBODY_B;
      const hotRgb = useArtThermal && artData.hotRgb ? artData.hotRgb : null;

      for (let iy = 0; iy < size; iy++) {
        const y = -1 + iy * stepCoord;
        const y2 = y * y;
        const row = iy * size;
        for (let ix = 0; ix < size; ix++) {
          const idx = row + ix;
          const p4 = idx * 4;
          if (isCircle) {
            const x = -1 + ix * stepCoord;
            if (x * x + y2 > 0.999) {
              tData[p4 + 3] = 0;
              gData[p4 + 3] = 0;
              continue;
            }
          }

          const rawT = tempGrid[idx];
          const clamped = rawT > 1 ? 1 : rawT < 0 ? 0 : rawT;
          const lutIdx = (clamped * 255) | 0;
          tData[p4] = lutR[lutIdx];
          tData[p4 + 1] = lutG[lutIdx];
          tData[p4 + 2] = lutB[lutIdx];
          tData[p4 + 3] = clamped > 0.01 ? 255 : 0;

          if (rawT > 0.72) {
            const glowA = Math.min(1, (rawT - 0.72) / 0.55);
            if (hotRgb) {
              const lift = 0.25 + glowA * 0.55;
              gData[p4] = Math.round(hotRgb.r + (255 - hotRgb.r) * lift);
              gData[p4 + 1] = Math.round(hotRgb.g + (255 - hotRgb.g) * lift);
              gData[p4 + 2] = Math.round(hotRgb.b + (255 - hotRgb.b) * lift);
            } else {
              gData[p4] = 255;
              gData[p4 + 1] = Math.round(180 + glowA * 68);
              gData[p4 + 2] = Math.round(80 + glowA * 145);
            }
            gData[p4 + 3] = Math.round(glowA * 92);
          } else {
            gData[p4 + 3] = 0;
          }
        }
      }

      thermalLowCtx.putImageData(thermalLowImg, 0, 0);
      thermalGlowCtx.putImageData(thermalGlowImg, 0, 0);

      ctx.save();
      clipPlate(ctx, p0x, p0y, plateW, plateH, centerX, centerY, radiusPx);
      ctx.imageSmoothingEnabled = true;

      ctx.globalCompositeOperation = 'screen';
      ctx.drawImage(thermalLowCanvas, p0x, p0y, plateW, plateH);

      ctx.globalCompositeOperation = 'lighter';
      ctx.drawImage(thermalGlowCanvas, p0x, p0y, plateW, plateH);
      ctx.restore();
    }

    function renderSandLayer() {
      if (dirtyHadColor) {
        for (let i = 0; i < dirtyCount; i++) {
          const pIdx = dirtyPixels[i];
          density[pIdx] = 0;
          pixelGlow[pIdx] = 0;
          pixelR[pIdx] = 0;
          pixelG[pIdx] = 0;
          pixelB[pIdx] = 0;
          const p4 = pIdx * 4;
          sandBytes[p4] = 0;
          sandBytes[p4 + 1] = 0;
          sandBytes[p4 + 2] = 0;
          sandBytes[p4 + 3] = 0;
        }
      } else {
        for (let i = 0; i < dirtyCount; i++) {
          const pIdx = dirtyPixels[i];
          density[pIdx] = 0;
          pixelGlow[pIdx] = 0;
          const p4 = pIdx * 4;
          sandBytes[p4] = 0;
          sandBytes[p4 + 1] = 0;
          sandBytes[p4 + 2] = 0;
          sandBytes[p4 + 3] = 0;
        }
      }
      dirtyCount = 0;

      const isKinetic = themeKey === 'kinetic';
      const artActive = Boolean(artData && artColorMode !== 'off');
      const isArtMotion = artActive && artColorMode === 'motion';
      const isArtMix = artActive && artColorMode === 'mix';
      const isArtShatter = artActive && artColorMode === 'shatter';
      const isArtSpatial = artActive && artColorMode === 'spatial' && Boolean(artData.brightArtGrid);
      const isArtMulti = isArtMix || isArtShatter || isArtSpatial;
      dirtyHadColor = isArtMulti;
      const trackMotion = isKinetic || isArtMotion;

      const scaleX = canvasW / (domainHalfX * 2);
      const scaleY = canvasH / (domainHalfY * 2);
      const invSpanX = 1 / (2 * plateHalfX);
      const invSpanY = 1 / (2 * plateHalfY);
      const spatialGrid = isArtSpatial ? artData.brightArtGrid : null;
      const spatialSize = isArtSpatial ? (artData.artGridSize || 32) : 32;
      const spatialMax = spatialSize - 1;
      const stampShoulders = sandPhysics === 'collisions' && activeCount <= 32000 && plateScale <= 1.35;

      for (let i = 0; i < activeCount; i++) {
        const x = px[i];
        const y = py[i];
        const ix = ((x + domainHalfX) * scaleX) | 0;
        const iy = ((y + domainHalfY) * scaleY) | 0;
        if (ix >= 0 && ix < canvasW && iy >= 0 && iy < canvasH) {
          const pIdx = iy * canvasW + ix;
          const cur = density[pIdx];
          if (cur === 0 && pixelGlow[pIdx] === 0) {
            dirtyPixels[dirtyCount++] = pIdx;
          }
          if (cur < 65535) {
            density[pIdx] = cur + 1;
          }

          let gr = 0;
          let gg = 0;
          let gb = 0;
          if (isArtMulti) {
            if (isArtMix) {
              const slot = grainSlot[i];
              gr = artMixR[slot];
              gg = artMixG[slot];
              gb = artMixB[slot];
            } else if (isArtShatter) {
              gr = grainR[i];
              gg = grainG[i];
              gb = grainB[i];
            } else {
              let gx = ((x + plateHalfX) * invSpanX * spatialMax) | 0;
              let gy = ((y + plateHalfY) * invSpanY * spatialMax) | 0;
              if (gx < 0) gx = 0;
              else if (gx > spatialMax) gx = spatialMax;
              if (gy < 0) gy = 0;
              else if (gy > spatialMax) gy = spatialMax;
              const sIdx = (gy * spatialSize + gx) * 3;
              gr = spatialGrid[sIdx];
              gg = spatialGrid[sIdx + 1];
              gb = spatialGrid[sIdx + 2];
            }
            pixelR[pIdx] += gr;
            pixelG[pIdx] += gg;
            pixelB[pIdx] += gb;
          }

          if (trackMotion) {
            const g = grainGlow[i];
            if (g > 0) {
              const prevG = pixelGlow[pIdx];
              const nextG = (prevG > g ? prevG : g) + g * 0.18;
              pixelGlow[pIdx] = nextG > 1.25 ? 1.25 : nextG;

              if (isKinetic && g > 0.25) {
                const halo = g * 0.36;
                if (ix > 0) {
                  const lIdx = pIdx - 1;
                  if (density[lIdx] === 0 && pixelGlow[lIdx] === 0) dirtyPixels[dirtyCount++] = lIdx;
                  if (halo > pixelGlow[lIdx]) pixelGlow[lIdx] = halo;
                }
                if (ix + 1 < canvasW) {
                  const rIdx = pIdx + 1;
                  if (density[rIdx] === 0 && pixelGlow[rIdx] === 0) dirtyPixels[dirtyCount++] = rIdx;
                  if (halo > pixelGlow[rIdx]) pixelGlow[rIdx] = halo;
                }
                if (iy > 0) {
                  const uIdx = pIdx - canvasW;
                  if (density[uIdx] === 0 && pixelGlow[uIdx] === 0) dirtyPixels[dirtyCount++] = uIdx;
                  if (halo > pixelGlow[uIdx]) pixelGlow[uIdx] = halo;
                }
                if (iy + 1 < canvasH) {
                  const dIdx = pIdx + canvasW;
                  if (density[dIdx] === 0 && pixelGlow[dIdx] === 0) dirtyPixels[dirtyCount++] = dIdx;
                  if (halo > pixelGlow[dIdx]) pixelGlow[dIdx] = halo;
                }
              }
            }
          }

          if (stampShoulders) {
            if (ix + 1 < canvasW) {
              const rIdx = pIdx + 1;
              if (density[rIdx] === 0 && pixelGlow[rIdx] === 0) {
                dirtyPixels[dirtyCount++] = rIdx;
              }
              if (density[rIdx] === 0) {
                density[rIdx] = 1;
                if (isArtMulti) {
                  pixelR[rIdx] = gr;
                  pixelG[rIdx] = gg;
                  pixelB[rIdx] = gb;
                }
              }
            }
            if (iy + 1 < canvasH) {
              const bIdx = pIdx + canvasW;
              if (density[bIdx] === 0 && pixelGlow[bIdx] === 0) {
                dirtyPixels[dirtyCount++] = bIdx;
              }
              if (density[bIdx] === 0) {
                density[bIdx] = 1;
                if (isArtMulti) {
                  pixelR[bIdx] = gr;
                  pixelG[bIdx] = gg;
                  pixelB[bIdx] = gb;
                }
              }
            }
          }
        }
      }

      const pulseBoost = 1 + visualPulse * 0.14;

      if (isArtMotion) {
        if (isKinetic) {
          const deep = artData.deepRgb || kineticStaticRgb;
          for (let i = 0; i < dirtyCount; i++) {
            const idx = dirtyPixels[i];
            const g = pixelGlow[idx];
            const p4 = idx * 4;
            if (g <= 0.01) {
              sandBytes[p4] = deep.r;
              sandBytes[p4 + 1] = deep.g;
              sandBytes[p4 + 2] = deep.b;
              sandBytes[p4 + 3] = density[idx] > 0 ? 255 : 0;
            } else {
              const clamped = g > 1 ? 1 : g;
              const lutIdx = (clamped * 255) | 0;
              sandBytes[p4] = ART_KINETIC_R[lutIdx];
              sandBytes[p4 + 1] = ART_KINETIC_G[lutIdx];
              sandBytes[p4 + 2] = ART_KINETIC_B[lutIdx];
              sandBytes[p4 + 3] = density[idx] > 0 ? 255 : Math.min(255, Math.round(115 + clamped * 140));
            }
          }
        } else {
          for (let i = 0; i < dirtyCount; i++) {
            const idx = dirtyPixels[i];
            const count = density[idx];
            if (count === 0) continue;
            const g = pixelGlow[idx];
            const lutIdx = ((g > 1 ? 1 : g < 0 ? 0 : g) * 255) | 0;
            const tr = Math.min(255, ART_MOTION_R[lutIdx] * pulseBoost);
            const tg = Math.min(255, ART_MOTION_G[lutIdx] * pulseBoost);
            const tb = Math.min(255, ART_MOTION_B[lutIdx] * pulseBoost);
            const p4 = idx * 4;

            if (count === 1) {
              const tone = 0.86 + ((idx * 17) & 7) * 0.03;
              sandBytes[p4] = Math.min(255, tr * tone);
              sandBytes[p4 + 1] = Math.min(255, tg * tone);
              sandBytes[p4 + 2] = Math.min(255, tb * tone);
              sandBytes[p4 + 3] = 148;
            } else if (count <= 4) {
              sandBytes[p4] = tr;
              sandBytes[p4 + 1] = tg;
              sandBytes[p4 + 2] = tb;
              sandBytes[p4 + 3] = Math.round(188 + (count - 2) * 28);
            } else {
              const lift = Math.min(0.32, (count - 4) * 0.055);
              sandBytes[p4] = Math.min(255, tr + (255 - tr) * lift);
              sandBytes[p4 + 1] = Math.min(255, tg + (255 - tg) * lift);
              sandBytes[p4 + 2] = Math.min(255, tb + (255 - tb) * lift);
              sandBytes[p4 + 3] = 255;
            }
          }
        }
      } else if (isArtMulti) {
        if (isKinetic) {
          const sr = kineticStaticRgb.r;
          const sg = kineticStaticRgb.g;
          const sb = kineticStaticRgb.b;
          const hr = artData.sandRgb.r;
          const hg = artData.sandRgb.g;
          const hb = artData.sandRgb.b;
          for (let i = 0; i < dirtyCount; i++) {
            const idx = dirtyPixels[i];
            const count = density[idx];
            const g = pixelGlow[idx];
            const p4 = idx * 4;
            if (count === 0) {
              if (g > 0.01) {
                const clamped = g > 1 ? 1 : g;
                sandBytes[p4] = hr;
                sandBytes[p4 + 1] = hg;
                sandBytes[p4 + 2] = hb;
                sandBytes[p4 + 3] = Math.min(255, Math.round(90 + clamped * 145));
              }
              continue;
            }
            const invC = 1 / count;
            const ar = pixelR[idx] * invC;
            const ag = pixelG[idx] * invC;
            const ab = pixelB[idx] * invC;
            const cg = g > 1 ? 1 : g < 0 ? 0 : g;
            if (cg <= 0.65) {
              const f = cg / 0.65;
              sandBytes[p4] = Math.min(255, sr + (ar - sr) * f);
              sandBytes[p4 + 1] = Math.min(255, sg + (ag - sg) * f);
              sandBytes[p4 + 2] = Math.min(255, sb + (ab - sb) * f);
            } else {
              const f = ((cg - 0.65) / 0.35) * 0.45;
              sandBytes[p4] = Math.min(255, ar + (255 - ar) * f);
              sandBytes[p4 + 1] = Math.min(255, ag + (255 - ag) * f);
              sandBytes[p4 + 2] = Math.min(255, ab + (255 - ab) * f);
            }
            sandBytes[p4 + 3] = 255;
          }
        } else {
          for (let i = 0; i < dirtyCount; i++) {
            const idx = dirtyPixels[i];
            const count = density[idx];
            if (count === 0) continue;
            const invC = 1 / count;
            const ar = Math.min(255, pixelR[idx] * invC * pulseBoost);
            const ag = Math.min(255, pixelG[idx] * invC * pulseBoost);
            const ab = Math.min(255, pixelB[idx] * invC * pulseBoost);
            const p4 = idx * 4;

            if (count === 1) {
              const tone = 0.92 + ((idx * 17) & 7) * 0.02;
              sandBytes[p4] = Math.min(255, ar * tone);
              sandBytes[p4 + 1] = Math.min(255, ag * tone);
              sandBytes[p4 + 2] = Math.min(255, ab * tone);
              sandBytes[p4 + 3] = 182;
            } else if (count <= 4) {
              sandBytes[p4] = ar;
              sandBytes[p4 + 1] = ag;
              sandBytes[p4 + 2] = ab;
              sandBytes[p4 + 3] = 210 + (count - 2) * 20;
            } else {
              const lift = Math.min(0.32, (count - 4) * 0.055);
              sandBytes[p4] = Math.min(255, ar + (255 - ar) * lift);
              sandBytes[p4 + 1] = Math.min(255, ag + (255 - ag) * lift);
              sandBytes[p4 + 2] = Math.min(255, ab + (255 - ab) * lift);
              sandBytes[p4 + 3] = 255;
            }
          }
        }
      } else if (isKinetic) {
        for (let i = 0; i < dirtyCount; i++) {
          const idx = dirtyPixels[i];
          const g = pixelGlow[idx];
          const p4 = idx * 4;
          if (g <= 0.01) {
            sandBytes[p4] = kineticStaticRgb.r;
            sandBytes[p4 + 1] = kineticStaticRgb.g;
            sandBytes[p4 + 2] = kineticStaticRgb.b;
            sandBytes[p4 + 3] = density[idx] > 0 ? 255 : 0;
          } else {
            const clamped = g > 1 ? 1 : g;
            const lutIdx = (clamped * 255) | 0;
            sandBytes[p4] = KINETIC_R[lutIdx];
            sandBytes[p4 + 1] = KINETIC_G[lutIdx];
            sandBytes[p4 + 2] = KINETIC_B[lutIdx];
            sandBytes[p4 + 3] = density[idx] > 0 ? 255 : Math.min(255, Math.round(115 + clamped * 140));
          }
        }
      } else {
        const theme = THEMES[themeKey] || THEMES.quartz;
        const tr = Math.min(255, theme.r * pulseBoost);
        const tg = Math.min(255, theme.g * pulseBoost);
        const tb = Math.min(255, theme.b * pulseBoost);
        const hr = theme.hiR;
        const hg = theme.hiG;
        const hb = theme.hiB;

        for (let i = 0; i < dirtyCount; i++) {
          const idx = dirtyPixels[i];
          const count = density[idx];
          if (count === 0) continue;
          const p4 = idx * 4;

          if (count === 1) {
            const tone = 0.86 + ((idx * 17) & 7) * 0.03;
            sandBytes[p4] = Math.min(255, tr * tone);
            sandBytes[p4 + 1] = Math.min(255, tg * tone);
            sandBytes[p4 + 2] = Math.min(255, tb * tone);
            sandBytes[p4 + 3] = 148;
          } else if (count <= 4) {
            sandBytes[p4] = tr;
            sandBytes[p4 + 1] = tg;
            sandBytes[p4 + 2] = tb;
            sandBytes[p4 + 3] = Math.round(188 + (count - 2) * 28);
          } else {
            const glow = Math.min(1, (count - 4) * 0.18);
            sandBytes[p4] = Math.min(255, tr + (hr - tr) * glow);
            sandBytes[p4 + 1] = Math.min(255, tg + (hg - tg) * glow);
            sandBytes[p4 + 2] = Math.min(255, tb + (hb - tb) * glow);
            sandBytes[p4 + 3] = 255;
          }
        }
      }

      sandCtx.putImageData(sandImageData, 0, 0);
      ctx.globalCompositeOperation = 'source-over';
      ctx.drawImage(sandCanvas, 0, 0);
    }

    function render() {
      if (plateDirty) rebuildPlateCanvas();

      const isScreen = shape === 'screen';
      const p0x = isScreen ? 0 : worldToPixelX(-plateHalfX);
      const p1x = isScreen ? canvasW : worldToPixelX(plateHalfX);
      const p0y = isScreen ? 0 : worldToPixelY(-plateHalfY);
      const p1y = isScreen ? canvasH : worldToPixelY(plateHalfY);
      const plateW = p1x - p0x;
      const plateH = p1y - p0y;
      const centerX = canvasW * 0.5;
      const centerY = canvasH * 0.5;
      const radiusPx = Math.min(plateW, plateH) * 0.5;

      ctx.globalCompositeOperation = 'source-over';
      ctx.drawImage(plateCanvas, 0, 0);

      if (viewMode === 'sand' && showField) {
        if (heatmapDirty && performance.now() - lastHeatmapRebuild >= 45) {
          rebuildHeatmapCanvas();
        }
        ctx.drawImage(heatmapCanvas, 0, 0);
      }

      if (viewMode === 'thermal' || viewMode === 'hybrid') {
        renderThermalLayer(p0x, p0y, plateW, plateH, centerX, centerY, radiusPx);
      }

      if (viewMode === 'sand' || viewMode === 'hybrid') {
        renderSandLayer();
      }
    }

    function setShape(nextShape, aspect) {
      const normalized =
        nextShape === 'circle' ? 'circle' : nextShape === 'screen' ? 'screen' : 'square';
      const changed = shape !== normalized;
      shape = normalized;
      resizeForAspect(aspect);
      if (changed) {
        plateDirty = true;
        heatmapDirty = true;
        tempGrid.fill(0);
        tempScratch.fill(0);
        scatter();
      }
    }

    function setViewMode(nextMode) {
      const normalized =
        nextMode === 'thermal' ? 'thermal' : nextMode === 'hybrid' ? 'hybrid' : 'sand';
      if (viewMode === normalized) return;
      viewMode = normalized;
      if (normalized === 'sand' && showField) {
        rebuildHeatmapCanvas();
      }
    }

    function setSandPhysics(nextPhysics) {
      const normalized =
        nextPhysics === 'classic' ? 'classic' : nextPhysics === 'even' ? 'even' : 'collisions';
      if (normalized === 'collisions' && sandPhysics !== 'collisions') {
        collisionRelaxFrames = 8;
      }
      sandPhysics = normalized;
    }

    function setConvergeBias(bias) {
      convergeBias = Math.max(0.5, Math.min(2.2, bias));
    }

    function setActiveCount(count) {
      const next = Math.max(6000, Math.min(MAX_PARTICLES, Math.round(count)));
      if (next > activeCount) {
        for (let i = activeCount; i < next; i++) {
          placeGrainUniform(i);
        }
      }
      activeCount = next;
      sprinkleCursor = sprinkleCursor % activeCount;
    }

    function setTheme(key) {
      if (!THEMES[key]) return;
      themeKey = key;
      if (key === 'kinetic') {
        grainGlow.fill(0);
      }
    }

    function setCustomSandColor(hex) {
      const rgb = parseHexColor(hex);
      if (!rgb) return false;
      THEMES.custom.r = rgb.r;
      THEMES.custom.g = rgb.g;
      THEMES.custom.b = rgb.b;
      THEMES.custom.hiR = clampByte(rgb.r + (255 - rgb.r) * 0.55);
      THEMES.custom.hiG = clampByte(rgb.g + (255 - rgb.g) * 0.55);
      THEMES.custom.hiB = clampByte(rgb.b + (255 - rgb.b) * 0.55);
      themeKey = 'custom';
      return true;
    }

    function setKineticColors(staticHex, movingHex) {
      let changed = false;
      if (typeof staticHex === 'string') {
        const sRgb = parseHexColor(staticHex);
        if (sRgb) {
          kineticStaticHex = staticHex.toLowerCase();
          kineticStaticRgb = sRgb;
          THEMES.kinetic.r = sRgb.r;
          THEMES.kinetic.g = sRgb.g;
          THEMES.kinetic.b = sRgb.b;
          changed = true;
        }
      }
      if (typeof movingHex === 'string') {
        const mRgb = parseHexColor(movingHex);
        if (mRgb) {
          kineticMovingHex = movingHex.toLowerCase();
          kineticMovingRgb = mRgb;
          THEMES.kinetic.hiR = mRgb.r;
          THEMES.kinetic.hiG = mRgb.g;
          THEMES.kinetic.hiB = mRgb.b;
          changed = true;
        }
      }
      if (changed) {
        rebuildKineticLut(kineticStaticRgb, kineticMovingRgb);
      }
      return changed;
    }

    function getKineticColors() {
      return { staticHex: kineticStaticHex, movingHex: kineticMovingHex };
    }

    function setPlateTheme(key) {
      if (!PLATE_THEMES[key]) return;
      if (plateThemeKey === key) return;
      plateThemeKey = key;
      plateDirty = true;
    }

    function setCustomPlateColor(hex) {
      const rgb = parseHexColor(hex);
      if (!rgb) return false;
      PLATE_THEMES.custom.hex = hex;
      PLATE_THEMES.custom.r = rgb.r;
      PLATE_THEMES.custom.g = rgb.g;
      PLATE_THEMES.custom.b = rgb.b;
      plateThemeKey = 'custom';
      plateDirty = true;
      return true;
    }

    function setArtPalette(nextArtData) {
      const isNewArt = nextArtData !== artData;
      artData = nextArtData || null;
      if (artData) {
        rebuildArtLuts();
        assignMixSlots();
      } else {
        grainMobility.fill(1.0);
      }
      plateDirty = true;
      heatmapDirty = true;
      if (artData && artColorMode === 'shatter' && isNewArt) {
        scatter();
      }
    }

    function setArtColorMode(nextMode) {
      const valid = nextMode === 'motion' || nextMode === 'mix' || nextMode === 'shatter' || nextMode === 'spatial' || nextMode === 'duo';
      const normalized = valid ? nextMode : 'off';
      const changed = normalized !== artColorMode;
      artColorMode = normalized;
      plateDirty = true;
      heatmapDirty = true;
      if (artData && normalized === 'mix') {
        assignMixSlots();
      } else if (normalized !== 'mix') {
        grainMobility.fill(1.0);
      }
      if (artData && normalized === 'shatter' && changed) {
        scatter();
      }
      if (normalized === 'motion') {
        grainGlow.fill(0.28);
      }
    }

    function getArtColorMode() {
      return artColorMode;
    }

    function setShowField(nextShow) {
      const flag = Boolean(nextShow);
      if (showField === flag) return;
      showField = flag;
      if (showField && heatmapDirty) {
        rebuildHeatmapCanvas();
      }
    }

    function markFieldUpdated() {
      heatmapDirty = true;
    }

    function setDrive(nextDrive) {
      drive = Math.max(0, Math.min(4.5, nextDrive));
    }

    function setPlateScale(nextScale) {
      const clamped = Math.max(0.5, Math.min(2.5, Number.isFinite(nextScale) ? nextScale : 1.0));
      plateScale = clamped;
      syncCollisionGrid();
      if (sandPhysics === 'collisions') {
        collisionRelaxFrames = 8;
      }
    }

    function getPlateScale() {
      return plateScale;
    }

    function setResonanceLock(lock) {
      resonanceLock = Math.max(0, Math.min(1, lock));
    }

    function setVisualPulse(pulse) {
      visualPulse = Math.max(0, Math.min(1, pulse));
    }

    function exportPNG() {
      const link = document.createElement('a');
      link.download = 'chladni-plate.png';
      link.href = canvas.toDataURL('image/png');
      link.click();
    }

    function getDomain() {
      return {
        halfX: domainHalfX,
        halfY: domainHalfY,
        plateHalfX: plateHalfX,
        plateHalfY: plateHalfY,
        width: canvasW,
        height: canvasH
      };
    }

    scatter();

    return {
      CANVAS_SIZE: BASE_CANVAS_SIZE,
      DOMAIN_HALF: DEFAULT_DOMAIN_HALF,
      THEMES: THEMES,
      PLATE_THEMES: PLATE_THEMES,
      PILE_GRID: PILE_GRID,
      worldToPixelX: worldToPixelX,
      worldToPixelY: worldToPixelY,
      getDomain: getDomain,
      resizeForAspect: resizeForAspect,
      scatter: scatter,
      sprinkleAt: sprinkleAt,
      stirAt: stirAt,
      pulseImpulse: pulseImpulse,
      setVisualPulse: setVisualPulse,
      step: step,
      stepThermal: stepThermal,
      render: render,
      setShape: setShape,
      setViewMode: setViewMode,
      getViewMode: function () {
        return viewMode;
      },
      setSandPhysics: setSandPhysics,
      getSandPhysics: function () {
        return sandPhysics;
      },
      setConvergeBias: setConvergeBias,
      setActiveCount: setActiveCount,
      setTheme: setTheme,
      setCustomSandColor: setCustomSandColor,
      setKineticColors: setKineticColors,
      getKineticColors: getKineticColors,
      setPlateTheme: setPlateTheme,
      setCustomPlateColor: setCustomPlateColor,
      setArtPalette: setArtPalette,
      setArtColorMode: setArtColorMode,
      getArtColorMode: getArtColorMode,
      sampleArtToGrains: sampleArtToGrains,
      getPlateTheme: function () {
        return plateThemeKey;
      },
      setShowField: setShowField,
      markFieldUpdated: markFieldUpdated,
      setDrive: setDrive,
      setPlateScale: setPlateScale,
      getPlateScale: getPlateScale,
      setResonanceLock: setResonanceLock,
      exportPNG: exportPNG,
      _debug: {
        px: px,
        py: py,
        vx: vx,
        vy: vy,
        grainGlow: grainGlow,
        grainSlot: grainSlot,
        grainMobility: grainMobility,
        grainR: grainR,
        grainG: grainG,
        grainB: grainB,
        tempGrid: tempGrid,
        pileCount: pileCount,
        getEffGrainDiameter: function () { return effGrainDiameter; }
      }
    };
  }

  window.Chladni = window.Chladni || {};
  window.Chladni.Simulation = {
    CANVAS_SIZE: BASE_CANVAS_SIZE,
    DOMAIN_HALF: DEFAULT_DOMAIN_HALF,
    MAX_PARTICLES: MAX_PARTICLES,
    THEMES: THEMES,
    PLATE_THEMES: PLATE_THEMES,
    createSimulation: createSimulation
  };
})();
