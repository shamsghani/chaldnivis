(function () {
  'use strict';

  const GRID_SIZE = 256;
  const FREQ_MIN = 100;
  const FREQ_MAX = 2400;
  const TWO_PI = Math.PI * 2;

  // 128-point midpoint quadrature for Bessel function J_m(x)
  // Avoids factorial overflow and alternating-series cancellation across m in [0..10], x in [0..100] (including scaled plates).
  const BESSEL_STEPS = 128;
  const BESSEL_DT = Math.PI / BESSEL_STEPS;
  const BESSEL_SIN = new Float64Array(BESSEL_STEPS);
  const BESSEL_TAU = new Float64Array(BESSEL_STEPS);
  for (let k = 0; k < BESSEL_STEPS; k++) {
    const tau = (k + 0.5) * BESSEL_DT;
    BESSEL_TAU[k] = tau;
    BESSEL_SIN[k] = Math.sin(tau);
  }

  function besselJ(m, x) {
    let sum = 0;
    for (let k = 0; k < BESSEL_STEPS; k++) {
      sum += Math.cos(m * BESSEL_TAU[k] - x * BESSEL_SIN[k]);
    }
    return sum / BESSEL_STEPS;
  }

  // Resonant mode catalogs spanning ~140 Hz to ~2300 Hz
  const SQUARE_MODES = [
    { freq: 148, m: 1, n: 2, mix: -1, label: 'Cross' },
    { freq: 196, m: 1, n: 2, mix: 1, label: 'Diamond' },
    { freq: 262, m: 1, n: 3, mix: -1, label: 'Arch' },
    { freq: 334, m: 2, n: 3, mix: -1, label: 'Window' },
    { freq: 392, m: 2, n: 3, mix: 1, label: 'Ribbon' },
    { freq: 458, m: 1, n: 4, mix: 1, label: 'Compass' },
    { freq: 528, m: 2, n: 4, mix: -1, label: 'Vault' },
    { freq: 616, m: 3, n: 4, mix: -1, label: 'Weave' },
    { freq: 688, m: 3, n: 4, mix: 1, label: 'Clover' },
    { freq: 760, m: 1, n: 5, mix: -1, label: 'Lyre' },
    { freq: 812, m: 2, n: 5, mix: 1, label: 'Cathedral' },
    { freq: 852, m: 3, n: 5, mix: 1, label: 'Starburst' },
    { freq: 924, m: 3, n: 5, mix: -1, label: 'Labyrinth' },
    { freq: 1036, m: 4, n: 5, mix: -1, label: 'Gridwork' },
    { freq: 1122, m: 2, n: 6, mix: -1, label: 'Chalice' },
    { freq: 1218, m: 3, n: 6, mix: 1, label: 'Lattice' },
    { freq: 1326, m: 4, n: 6, mix: -1, label: 'Filigree' },
    { freq: 1456, m: 5, n: 6, mix: 1, label: 'Quilt' },
    { freq: 1582, m: 3, n: 7, mix: -1, label: 'Prism' },
    { freq: 1696, m: 4, n: 7, mix: 1, label: 'Pavilion' },
    { freq: 1838, m: 5, n: 7, mix: -1, label: 'Tapestry' },
    { freq: 1994, m: 6, n: 7, mix: 1, label: 'Mesh' },
    { freq: 2132, m: 5, n: 8, mix: -1, label: 'Mosaic' },
    { freq: 2280, m: 6, n: 8, mix: 1, label: 'Aurora' }
  ];

  const CIRCLE_MODES = [
    { freq: 142, m: 0, n: 1, mix: 0, label: 'Halo' },
    { freq: 218, m: 1, n: 1, mix: 0, label: 'Split' },
    { freq: 294, m: 2, n: 1, mix: 0, label: 'Petal' },
    { freq: 372, m: 0, n: 2, mix: 0, label: 'Bullseye' },
    { freq: 446, m: 3, n: 1, mix: 0, label: 'Trefoil' },
    { freq: 518, m: 1, n: 2, mix: 0, label: 'Shell' },
    { freq: 598, m: 4, n: 1, mix: 0, label: 'Compass' },
    { freq: 678, m: 2, n: 2, mix: 0, label: 'Lotus' },
    { freq: 760, m: 5, n: 1, mix: 0, label: 'Starfish' },
    { freq: 842, m: 0, n: 3, mix: 0, label: 'Ripple' },
    { freq: 916, m: 3, n: 2, mix: 0, label: 'Rosette' },
    { freq: 998, m: 6, n: 1, mix: 0, label: 'Daisy' },
    { freq: 1084, m: 1, n: 3, mix: 0, label: 'Orbit' },
    { freq: 1172, m: 4, n: 2, mix: 0, label: 'Crown' },
    { freq: 1264, m: 7, n: 1, mix: 0, label: 'Sunburst' },
    { freq: 1358, m: 2, n: 3, mix: 0, label: 'Bloom' },
    { freq: 1458, m: 5, n: 2, mix: 0, label: 'Mandala' },
    { freq: 1564, m: 0, n: 4, mix: 0, label: 'Target' },
    { freq: 1672, m: 3, n: 3, mix: 0, label: 'Chrysanthemum' },
    { freq: 1786, m: 6, n: 2, mix: 0, label: 'Aster' },
    { freq: 1904, m: 4, n: 3, mix: 0, label: 'Turbine' },
    { freq: 2028, m: 7, n: 2, mix: 0, label: 'Gear' },
    { freq: 2152, m: 5, n: 3, mix: 0, label: 'Kaleido' },
    { freq: 2276, m: 6, n: 4, mix: 0, label: 'Nova' }
  ];

  const PRESETS = {
    square: [
      { id: 'cross', name: 'Cross', freq: 148, m: 1, n: 2, mix: -1 },
      { id: 'clover', name: 'Clover', freq: 688, m: 3, n: 4, mix: 1 },
      { id: 'cathedral', name: 'Cathedral', freq: 812, m: 2, n: 5, mix: 1 },
      { id: 'starburst', name: 'Starburst', freq: 852, m: 3, n: 5, mix: 1 },
      { id: 'labyrinth', name: 'Labyrinth', freq: 924, m: 3, n: 5, mix: -1 },
      { id: 'lattice', name: 'Lattice', freq: 1218, m: 3, n: 6, mix: 1 },
      { id: 'filigree', name: 'Filigree', freq: 1326, m: 4, n: 6, mix: -1 },
      { id: 'tapestry', name: 'Tapestry', freq: 1838, m: 5, n: 7, mix: -1 }
    ],
    circle: [
      { id: 'bullseye', name: 'Bullseye', freq: 372, m: 0, n: 2, mix: 0 },
      { id: 'lotus', name: 'Lotus', freq: 678, m: 2, n: 2, mix: 0 },
      { id: 'rosette', name: 'Rosette', freq: 916, m: 3, n: 2, mix: 0 },
      { id: 'crown', name: 'Crown', freq: 1172, m: 4, n: 2, mix: 0 },
      { id: 'bloom', name: 'Bloom', freq: 1358, m: 2, n: 3, mix: 0 },
      { id: 'mandala', name: 'Mandala', freq: 1458, m: 5, n: 2, mix: 0 },
      { id: 'turbine', name: 'Turbine', freq: 1904, m: 4, n: 3, mix: 0 },
      { id: 'kaleido', name: 'Kaleido', freq: 2152, m: 5, n: 3, mix: 0 }
    ]
  };

  function getModes(shape) {
    return shape === 'circle' ? CIRCLE_MODES : SQUARE_MODES;
  }

  function getPresets(shape) {
    return shape === 'circle' ? PRESETS.circle : PRESETS.square;
  }

  function modeGamma(freq) {
    return Math.max(14, 0.038 * freq);
  }

  function formatModeLabel(shape, m, n, mix) {
    if (shape === 'circle') {
      return '(' + m + ', ' + n + ')';
    }
    if (mix < -0.15) return '(' + m + ', ' + n + ')\u2212';
    if (mix > 0.15) return '(' + m + ', ' + n + ')+';
    return '(' + m + ', ' + n + ')~';
  }

  function findNearestMode(shape, freq) {
    const modes = getModes(shape);
    let best = modes[0];
    let bestDist = Infinity;
    for (let i = 0; i < modes.length; i++) {
      const d = Math.abs(freq - modes[i].freq);
      if (d < bestDist) {
        bestDist = d;
        best = modes[i];
      }
    }
    return best;
  }

  function nominalFrequency(shape, m, n, mix) {
    const modes = getModes(shape);
    for (let i = 0; i < modes.length; i++) {
      const mode = modes[i];
      if (shape === 'circle') {
        if (mode.m === m && mode.n === n) return mode.freq;
      } else {
        const samePair = (mode.m === m && mode.n === n) || (mode.m === n && mode.n === m);
        const sameSign = (mix >= 0 && mode.mix >= 0) || (mix < 0 && mode.mix < 0);
        if (samePair && sameSign) return mode.freq;
      }
    }
    if (shape === 'circle') {
      const est = 120 + (m * 0.9 + n * 1.4) * (m * 0.9 + n * 1.4) * 18;
      return Math.round(Math.max(FREQ_MIN, Math.min(FREQ_MAX, est)));
    }
    const symOffset = mix >= 0 ? 18 : 0;
    const est = 90 + (m * m + n * n) * 28 + symOffset;
    return Math.round(Math.max(FREQ_MIN, Math.min(FREQ_MAX, est)));
  }

  function createField() {
    const total = GRID_SIZE * GRID_SIZE;
    return {
      size: GRID_SIZE,
      signedGrid: new Float32Array(total),
      ampGrid: new Float32Array(total),
      gradXGrid: new Float32Array(total),
      gradYGrid: new Float32Array(total),
      shape: 'square'
    };
  }

  // Reusable radial lookup table for circular Bessel eigenfunctions
  const radialLUT = new Float32Array(GRID_SIZE);

  // Reusable coordinate tables for square cosines
  const cosU1 = new Float32Array(GRID_SIZE);
  const cosU2 = new Float32Array(GRID_SIZE);
  const cosV1 = new Float32Array(GRID_SIZE);
  const cosV2 = new Float32Array(GRID_SIZE);

  function addSquareMode(signedGrid, m, n, mix, weight, scale) {
    let a = 1;
    let b = mix;
    // Guard degenerate m === n with opposing sign so field never vanishes identically
    if (m === n && Math.abs(a + b) < 0.05) {
      a = 1;
      b = 1;
    }

    const s = (typeof scale === 'number' && scale > 0) ? Math.max(0.4, Math.min(3.0, scale)) : 1;
    const nPi = n * Math.PI;
    const mPi = m * Math.PI;
    const invMax = 1 / (GRID_SIZE - 1);

    for (let i = 0; i < GRID_SIZE; i++) {
      // Map normalized x, y in [-1, 1] -> centered scaled coordinate u in [0, 1] (at s=1 identical to [0..1])
      const u = s === 1 ? i * invMax : 0.5 + (i * invMax - 0.5) * s;
      cosU1[i] = Math.cos(nPi * u);
      cosU2[i] = Math.cos(mPi * u);
      cosV1[i] = Math.cos(mPi * u);
      cosV2[i] = Math.cos(nPi * u);
    }

    for (let iy = 0; iy < GRID_SIZE; iy++) {
      const rowOffset = iy * GRID_SIZE;
      const cv1 = cosV1[iy];
      const cv2 = cosV2[iy];
      for (let ix = 0; ix < GRID_SIZE; ix++) {
        signedGrid[rowOffset + ix] += weight * (a * cosU1[ix] * cv1 + b * cosU2[ix] * cv2);
      }
    }
  }

  function addCircleMode(signedGrid, m, n, phaseRad, weight, scale) {
    const s = (typeof scale === 'number' && scale > 0) ? Math.max(0.4, Math.min(3.0, scale)) : 1;
    const k = Math.PI * (n + m * 0.5 + 0.15) * s;
    const invLut = 1 / (GRID_SIZE - 1);
    for (let i = 0; i < GRID_SIZE; i++) {
      const r = i * invLut;
      radialLUT[i] = besselJ(m, k * r);
    }

    const step = 2 / (GRID_SIZE - 1);
    for (let iy = 0; iy < GRID_SIZE; iy++) {
      const y = -1 + iy * step;
      const y2 = y * y;
      const rowOffset = iy * GRID_SIZE;
      for (let ix = 0; ix < GRID_SIZE; ix++) {
        const x = -1 + ix * step;
        const r2 = x * x + y2;
        if (r2 > 1.0001) continue;
        const r = Math.sqrt(r2);
        const fIdx = Math.min(r, 1) * (GRID_SIZE - 1);
        const i0 = Math.floor(fIdx);
        const i1 = i0 < GRID_SIZE - 1 ? i0 + 1 : i0;
        const frac = fIdx - i0;
        const rad = radialLUT[i0] + (radialLUT[i1] - radialLUT[i0]) * frac;
        const ang = m === 0 ? 1 : Math.cos(m * Math.atan2(y, x) + phaseRad);
        signedGrid[rowOffset + ix] += weight * rad * ang;
      }
    }
  }

  function computeField(params, outField) {
    const shape = params.shape === 'circle' ? 'circle' : 'square';
    const driverMode = params.driverMode === 'mode' ? 'mode' : 'frequency';
    const scale = (typeof params.scale === 'number' && params.scale > 0) ? params.scale : 1;
    const signedGrid = outField.signedGrid;
    const ampGrid = outField.ampGrid;
    const gradXGrid = outField.gradXGrid;
    const gradYGrid = outField.gradYGrid;

    signedGrid.fill(0);
    outField.shape = shape;

    let resonanceLock = 1;
    let dominantMode = null;
    let activeModes = [];
    let effectiveFreq = params.freq || 852;

    if (driverMode === 'frequency') {
      const modes = getModes(shape);
      const scored = new Array(modes.length);
      for (let i = 0; i < modes.length; i++) {
        const mode = modes[i];
        const g = modeGamma(mode.freq);
        const df = effectiveFreq - mode.freq;
        const w = (g * g) / (df * df + g * g);
        scored[i] = { mode: mode, weight: w };
      }
      scored.sort(function (a, b) {
        return b.weight - a.weight;
      });

      const top = scored.slice(0, 4);
      dominantMode = top[0].mode;
      resonanceLock = Math.max(0, Math.min(1, top[0].weight));

      // Keep active mode contribution significant even slightly off-resonance
      let weightSum = 0;
      for (let i = 0; i < top.length; i++) {
        weightSum += top[i].weight;
      }
      const norm = weightSum > 1e-6 ? 1 / weightSum : 1;

      for (let i = 0; i < top.length; i++) {
        const entry = top[i];
        const w = entry.weight * norm;
        if (w < 0.015) continue;
        activeModes.push({ mode: entry.mode, weight: entry.weight });
        if (shape === 'circle') {
          const rotRad = ((params.rotation || 0) * Math.PI) / 180;
          addCircleMode(signedGrid, entry.mode.m, entry.mode.n, rotRad, w, scale);
        } else {
          addSquareMode(signedGrid, entry.mode.m, entry.mode.n, entry.mode.mix, w, scale);
        }
      }
    } else {
      const m = params.m;
      const n = params.n;
      const mix = typeof params.mix === 'number' ? params.mix : 1;
      const rotRad = ((params.rotation || 0) * Math.PI) / 180;

      if (shape === 'circle') {
        addCircleMode(signedGrid, m, n, rotRad, 1, scale);
      } else {
        addSquareMode(signedGrid, m, n, mix, 1, scale);
      }

      effectiveFreq = nominalFrequency(shape, m, n, mix);
      dominantMode = { freq: effectiveFreq, m: m, n: n, mix: mix };
      activeModes = [{ mode: dominantMode, weight: 1 }];
      resonanceLock = 1;
    }

    // Normalize signedGrid inside the plate to [-1, 1] and compute ampGrid
    let maxAbs = 0;
    const step = 2 / (GRID_SIZE - 1);
    for (let iy = 0; iy < GRID_SIZE; iy++) {
      const y = -1 + iy * step;
      const y2 = y * y;
      const rowOffset = iy * GRID_SIZE;
      for (let ix = 0; ix < GRID_SIZE; ix++) {
        const idx = rowOffset + ix;
        if (shape === 'circle') {
          const x = -1 + ix * step;
          if (x * x + y2 > 1.0001) {
            signedGrid[idx] = 0;
            continue;
          }
        }
        const av = Math.abs(signedGrid[idx]);
        if (av > maxAbs) maxAbs = av;
      }
    }

    if (maxAbs < 1e-5) maxAbs = 1;
    const invMaxAbs = 1 / maxAbs;

    for (let i = 0; i < signedGrid.length; i++) {
      const s = signedGrid[i] * invMaxAbs;
      signedGrid[i] = s;
      ampGrid[i] = Math.abs(s);
    }

    // Central-difference gradient of ampGrid (clamped at boundaries)
    const inv2Step = 1 / (2 * step);
    for (let iy = 0; iy < GRID_SIZE; iy++) {
      const iyPrev = iy > 0 ? iy - 1 : 0;
      const iyNext = iy < GRID_SIZE - 1 ? iy + 1 : GRID_SIZE - 1;
      const dySpan = iyNext === iyPrev ? step : (iyNext - iyPrev) * step;
      const rowOffset = iy * GRID_SIZE;
      const rowPrev = iyPrev * GRID_SIZE;
      const rowNext = iyNext * GRID_SIZE;

      for (let ix = 0; ix < GRID_SIZE; ix++) {
        const ixPrev = ix > 0 ? ix - 1 : 0;
        const ixNext = ix < GRID_SIZE - 1 ? ix + 1 : GRID_SIZE - 1;
        const dxSpan = ixNext === ixPrev ? step : (ixNext - ixPrev) * step;

        const gx = (ampGrid[rowOffset + ixNext] - ampGrid[rowOffset + ixPrev]) / (dxSpan || (2 / inv2Step));
        const gy = (ampGrid[rowNext + ix] - ampGrid[rowPrev + ix]) / (dySpan || (2 / inv2Step));
        gradXGrid[rowOffset + ix] = gx;
        gradYGrid[rowOffset + ix] = gy;
      }
    }

    return {
      resonanceLock: resonanceLock,
      dominantMode: dominantMode,
      activeModes: activeModes,
      effectiveFreq: effectiveFreq
    };
  }

  function computeSingleModeGrid(shape, mode, rotationDeg, outSignedGrid, scale) {
    const normalizedShape = shape === 'circle' ? 'circle' : 'square';
    const s = (typeof scale === 'number' && scale > 0) ? scale : 1;
    outSignedGrid.fill(0);
    if (normalizedShape === 'circle') {
      const rotRad = ((rotationDeg || 0) * Math.PI) / 180;
      addCircleMode(outSignedGrid, mode.m, mode.n, rotRad, 1, s);
    } else {
      const mix = typeof mode.mix === 'number' ? mode.mix : 1;
      addSquareMode(outSignedGrid, mode.m, mode.n, mix, 1, s);
    }

    // Normalize inside plate to [-1, 1]
    let maxAbs = 0;
    const step = 2 / (GRID_SIZE - 1);
    const total = GRID_SIZE * GRID_SIZE;
    if (normalizedShape === 'circle') {
      for (let iy = 0; iy < GRID_SIZE; iy++) {
        const y = -1 + iy * step;
        const y2 = y * y;
        const rowOffset = iy * GRID_SIZE;
        for (let ix = 0; ix < GRID_SIZE; ix++) {
          const idx = rowOffset + ix;
          const x = -1 + ix * step;
          if (x * x + y2 > 1.0001) {
            outSignedGrid[idx] = 0;
            continue;
          }
          const av = Math.abs(outSignedGrid[idx]);
          if (av > maxAbs) maxAbs = av;
        }
      }
    } else {
      for (let i = 0; i < total; i++) {
        const av = Math.abs(outSignedGrid[i]);
        if (av > maxAbs) maxAbs = av;
      }
    }

    if (maxAbs < 1e-5) maxAbs = 1;
    const invMax = 1 / maxAbs;
    for (let i = 0; i < total; i++) {
      outSignedGrid[i] *= invMax;
    }
    return outSignedGrid;
  }

  function blendFields(grids, weights, shape, outField) {
    const normalizedShape = shape === 'circle' ? 'circle' : 'square';
    const signedGrid = outField.signedGrid;
    const ampGrid = outField.ampGrid;
    const gradXGrid = outField.gradXGrid;
    const gradYGrid = outField.gradYGrid;
    const total = GRID_SIZE * GRID_SIZE;
    const count = grids.length;
    outField.shape = normalizedShape;

    // Combine cached mode grids with zero trig/Bessel calls
    signedGrid.fill(0);
    for (let k = 0; k < count; k++) {
      const w = weights[k];
      if (!w || Math.abs(w) < 1e-5) continue;
      const g = grids[k];
      for (let i = 0; i < total; i++) {
        signedGrid[i] += w * g[i];
      }
    }

    // Normalize inside plate and populate ampGrid
    let maxAbs = 0;
    const step = 2 / (GRID_SIZE - 1);
    if (normalizedShape === 'circle') {
      for (let iy = 0; iy < GRID_SIZE; iy++) {
        const y = -1 + iy * step;
        const y2 = y * y;
        const rowOffset = iy * GRID_SIZE;
        for (let ix = 0; ix < GRID_SIZE; ix++) {
          const idx = rowOffset + ix;
          const x = -1 + ix * step;
          if (x * x + y2 > 1.0001) {
            signedGrid[idx] = 0;
            continue;
          }
          const av = Math.abs(signedGrid[idx]);
          if (av > maxAbs) maxAbs = av;
        }
      }
    } else {
      for (let i = 0; i < total; i++) {
        const av = Math.abs(signedGrid[i]);
        if (av > maxAbs) maxAbs = av;
      }
    }

    if (maxAbs < 1e-5) maxAbs = 1;
    const invMax = 1 / maxAbs;
    for (let i = 0; i < total; i++) {
      const s = signedGrid[i] * invMax;
      signedGrid[i] = s;
      ampGrid[i] = Math.abs(s);
    }

    // Central-difference gradient of ampGrid (clamped at boundaries)
    const inv2Step = 1 / (2 * step);
    for (let iy = 0; iy < GRID_SIZE; iy++) {
      const iyPrev = iy > 0 ? iy - 1 : 0;
      const iyNext = iy < GRID_SIZE - 1 ? iy + 1 : GRID_SIZE - 1;
      const dySpan = iyNext === iyPrev ? step : (iyNext - iyPrev) * step;
      const rowOffset = iy * GRID_SIZE;
      const rowPrev = iyPrev * GRID_SIZE;
      const rowNext = iyNext * GRID_SIZE;

      for (let ix = 0; ix < GRID_SIZE; ix++) {
        const ixPrev = ix > 0 ? ix - 1 : 0;
        const ixNext = ix < GRID_SIZE - 1 ? ix + 1 : GRID_SIZE - 1;
        const dxSpan = ixNext === ixPrev ? step : (ixNext - ixPrev) * step;

        gradXGrid[rowOffset + ix] = (ampGrid[rowOffset + ixNext] - ampGrid[rowOffset + ixPrev]) / (dxSpan || (2 / inv2Step));
        gradYGrid[rowOffset + ix] = (ampGrid[rowNext + ix] - ampGrid[rowPrev + ix]) / (dySpan || (2 / inv2Step));
      }
    }
  }

  function evaluateSpectrum(shape, freqs) {
    const modes = getModes(shape);
    const out = new Float32Array(freqs.length);
    for (let i = 0; i < freqs.length; i++) {
      const f = freqs[i];
      let best = 0;
      for (let j = 0; j < modes.length; j++) {
        const mode = modes[j];
        const g = modeGamma(mode.freq);
        const df = f - mode.freq;
        const w = (g * g) / (df * df + g * g);
        if (w > best) best = w;
      }
      out[i] = best;
    }
    return out;
  }

  window.Chladni = window.Chladni || {};
  window.Chladni.Physics = {
    GRID_SIZE: GRID_SIZE,
    FREQ_MIN: FREQ_MIN,
    FREQ_MAX: FREQ_MAX,
    SQUARE_MODES: SQUARE_MODES,
    CIRCLE_MODES: CIRCLE_MODES,
    PRESETS: PRESETS,
    besselJ: besselJ,
    getModes: getModes,
    getPresets: getPresets,
    formatModeLabel: formatModeLabel,
    findNearestMode: findNearestMode,
    nominalFrequency: nominalFrequency,
    createField: createField,
    computeField: computeField,
    computeSingleModeGrid: computeSingleModeGrid,
    blendFields: blendFields,
    evaluateSpectrum: evaluateSpectrum
  };
})();
