(function () {
  'use strict';

  const FFT_SIZE = 2048;
  const BAND_COUNT = 40;
  const BPM = 118;
  const STEP_DURATION = 60 / BPM / 4; // 16th note

  function createMusicEngine() {
    let ctx = null;
    let analyser = null;
    let rawAnalyser = null;
    let playbackGain = null;
    let recordDest = null;
    let silentKeepAlive = null;
    let silentKeepAliveGain = null;
    let fftData = null;
    let rawFftData = null;
    let rawTimeData = null;

    // Persistent <audio> element connected ONCE via createMediaElementSource
    const audioEl = new Audio();
    audioEl.crossOrigin = 'anonymous';
    audioEl.preload = 'auto';
    audioEl.loop = false;
    let mediaElSource = null;
    let currentObjectUrl = null;
    let fileTitle = '';

    // Active stream/demo state
    let sourceType = null; // null | 'file' | 'demo' | 'mic' | 'tab'
    let activeStream = null;
    let streamSource = null;
    let demoGain = null;
    let demoNoiseBuffer = null;
    let demoTimer = null;
    let demoStep = 0;
    let demoNextTime = 0;
    let demoBar = 0;
    let playbackVolume = 0.78;
    let onStateChange = null;

    // Precomputed logarithmic band bin ranges for the 40-bar meter
    let bandBinRanges = null;
    let bassRange = [1, 8];
    let midRange = [8, 84];
    let highRange = [84, 370];
    let snareRange = [16, 148];
    let binFreqStep = 48000 / FFT_SIZE;
    let cachedSampleRate = 0;

    // Output feature buffers
    const bands = new Float32Array(BAND_COUNT);
    const smoothBands = new Float32Array(BAND_COUNT);
    const rawBands = new Float32Array(BAND_COUNT);
    let rawModeWeights = new Float32Array(32);

    // Adaptive AGC, plate ring-down & beat/snare/drop detector state
    let avgBass = 0.16;
    let avgSnare = 0.14;
    let avgLevel = 0.16;
    let longAvgLevel = 0.18;
    let shortLevel = 0;
    let ringLevel = 0;
    let smoothBass = 0;
    let smoothMids = 0;
    let smoothHighs = 0;
    let smoothLevel = 0;
    let smoothCentroid = 0.35;
    let prevRawBass = 0;
    let prevRawSnare = 0;
    let beatCooldown = 0;
    let beatPulse = 0;
    let snareCooldown = 0;
    let snarePulse = 0;
    let dropCooldown = 0;

    function notify(event, detail) {
      if (typeof onStateChange === 'function') {
        onStateChange(event, detail || {});
      }
    }

    function initContextSync() {
      if (!ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) {
          throw new Error('Web Audio API is not supported in this browser.');
        }
        ctx = new AudioCtx();
        analyser = ctx.createAnalyser();
        analyser.fftSize = FFT_SIZE;
        analyser.smoothingTimeConstant = 0.56;
        analyser.minDecibels = -88;
        analyser.maxDecibels = -12;

        // Parallel minimally-smoothed analyser for pure RAW AUDIO modal superposition
        rawAnalyser = ctx.createAnalyser();
        rawAnalyser.fftSize = FFT_SIZE;
        rawAnalyser.smoothingTimeConstant = 0.18;
        rawAnalyser.minDecibels = -85;
        rawAnalyser.maxDecibels = -10;

        playbackGain = ctx.createGain();
        playbackGain.gain.value = playbackVolume;

        // Persistent recording destination + silent keep-alive so MediaRecorder never stalls
        recordDest = ctx.createMediaStreamDestination();
        if (typeof ctx.createConstantSource === 'function') {
          silentKeepAlive = ctx.createConstantSource();
          silentKeepAlive.offset.value = 0;
          silentKeepAliveGain = ctx.createGain();
          silentKeepAliveGain.gain.value = 0;
          silentKeepAlive.connect(silentKeepAliveGain);
          silentKeepAliveGain.connect(recordDest);
          silentKeepAlive.start();
        }
        analyser.connect(recordDest);
        analyser.connect(rawAnalyser);

        fftData = new Uint8Array(analyser.frequencyBinCount);
        rawFftData = new Uint8Array(rawAnalyser.frequencyBinCount);
        rawTimeData = new Float32Array(rawAnalyser.fftSize);
        recomputeBinRanges();
      }
      return ctx;
    }

    function ensureContext() {
      initContextSync();
      if (ctx.state === 'suspended') {
        return ctx.resume().catch(function () {});
      }
      return Promise.resolve();
    }

    function recomputeBinRanges() {
      if (!ctx || !analyser) return;
      const sr = ctx.sampleRate;
      if (sr === cachedSampleRate && bandBinRanges) return;
      cachedSampleRate = sr;

      const binCount = analyser.frequencyBinCount;
      binFreqStep = sr / FFT_SIZE;

      const freqToBin = function (f) {
        return Math.max(1, Math.min(binCount - 1, Math.round(f / binFreqStep)));
      };

      bassRange = [freqToBin(20), freqToBin(160)];
      midRange = [freqToBin(160), freqToBin(1800)];
      highRange = [freqToBin(1800), freqToBin(8000)];
      snareRange = [freqToBin(350), freqToBin(3200)];

      const minF = 30;
      const maxF = 10000;
      const logMin = Math.log(minF);
      const logSpan = Math.log(maxF) - logMin;

      bandBinRanges = new Array(BAND_COUNT);
      for (let i = 0; i < BAND_COUNT; i++) {
        const f0 = Math.exp(logMin + (i / BAND_COUNT) * logSpan);
        const f1 = Math.exp(logMin + ((i + 1) / BAND_COUNT) * logSpan);
        const b0 = freqToBin(f0);
        const b1 = Math.max(b0, freqToBin(f1));
        bandBinRanges[i] = [b0, b1];
      }
    }

    function ensureMediaElementSource() {
      if (!mediaElSource) {
        mediaElSource = ctx.createMediaElementSource(audioEl);
      }
    }

    function disconnectRouting() {
      if (analyser) {
        try {
          analyser.disconnect();
        } catch (e) {}
      }
      if (playbackGain) {
        try {
          playbackGain.disconnect();
        } catch (e) {}
      }
    }

    function stopDemoScheduler() {
      if (demoTimer !== null) {
        clearInterval(demoTimer);
        demoTimer = null;
      }
      if (demoGain) {
        try {
          demoGain.disconnect();
        } catch (e) {}
      }
    }

    function stopActiveStream() {
      if (streamSource) {
        try {
          streamSource.disconnect();
        } catch (e) {}
        streamSource = null;
      }
      if (activeStream) {
        activeStream.getTracks().forEach(function (track) {
          track.onended = null;
          track.stop();
        });
        activeStream = null;
      }
    }

    function stopFilePlayback() {
      try {
        audioEl.pause();
      } catch (e) {}
      if (mediaElSource) {
        try {
          mediaElSource.disconnect();
        } catch (e) {}
      }
    }

    function stop() {
      stopDemoScheduler();
      stopActiveStream();
      stopFilePlayback();
      disconnectRouting();
      if (analyser && recordDest) {
        analyser.connect(recordDest);
      }
      if (analyser && rawAnalyser) {
        analyser.connect(rawAnalyser);
      }
      sourceType = null;
      ringLevel = 0;
      shortLevel = 0;
      beatPulse = 0;
      beatCooldown = 0;
      snarePulse = 0;
      snareCooldown = 0;
      dropCooldown = 0;
      prevRawBass = 0;
      prevRawSnare = 0;
      notify('stopped');
    }

    // Audio File lifecycle events
    audioEl.addEventListener('ended', function () {
      if (!audioEl.loop) {
        notify('ended');
      }
    });
    audioEl.addEventListener('play', function () {
      if (sourceType === 'file') notify('playback');
    });
    audioEl.addEventListener('pause', function () {
      if (sourceType === 'file') notify('playback');
    });

    async function loadFile(file) {
      if (!file) return { ok: false, error: 'No audio file selected.' };
      stop();
      await ensureContext();
      ensureMediaElementSource();

      if (currentObjectUrl) {
        URL.revokeObjectURL(currentObjectUrl);
        currentObjectUrl = null;
      }

      currentObjectUrl = URL.createObjectURL(file);
      fileTitle = file.name ? file.name.replace(/\.[^.]+$/, '') : 'Audio Track';
      audioEl.src = currentObjectUrl;
      audioEl.currentTime = 0;

      // File -> analyser -> rawAnalyser, playbackGain -> destination & recordDest
      mediaElSource.connect(analyser);
      analyser.connect(rawAnalyser);
      analyser.connect(recordDest);
      analyser.connect(playbackGain);
      playbackGain.connect(ctx.destination);
      sourceType = 'file';

      try {
        await audioEl.play();
      } catch (err) {
        notify('loaded', { sourceType: 'file', title: fileTitle });
        return {
          ok: true,
          title: fileTitle,
          message: 'Loaded track. Click Play to start playback.'
        };
      }

      notify('started', { sourceType: 'file', title: fileTitle });
      return { ok: true, title: fileTitle };
    }

    // Procedural Web Audio Demo Beat (~118 BPM, 16-step lookahead scheduler)
    function createNoiseBuffer() {
      if (demoNoiseBuffer) return demoNoiseBuffer;
      const len = Math.floor(ctx.sampleRate * 0.5);
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      demoNoiseBuffer = buf;
      return buf;
    }

    function scheduleKick(time) {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(145, time);
      osc.frequency.exponentialRampToValueAtTime(42, time + 0.11);
      g.gain.setValueAtTime(0.0001, time);
      g.gain.linearRampToValueAtTime(0.88, time + 0.006);
      g.gain.exponentialRampToValueAtTime(0.0008, time + 0.28);
      osc.connect(g);
      g.connect(demoGain);
      osc.start(time);
      osc.stop(time + 0.31);
    }

    function scheduleSnare(time) {
      const noise = ctx.createBufferSource();
      noise.buffer = createNoiseBuffer();
      const hp = ctx.createBiquadFilter();
      hp.type = 'bandpass';
      hp.frequency.setValueAtTime(1600, time);
      hp.Q.setValueAtTime(0.9, time);
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(0.0001, time);
      ng.gain.linearRampToValueAtTime(0.32, time + 0.004);
      ng.gain.exponentialRampToValueAtTime(0.001, time + 0.16);
      noise.connect(hp);
      hp.connect(ng);
      ng.connect(demoGain);
      noise.start(time);
      noise.stop(time + 0.19);

      const body = ctx.createOscillator();
      const bg = ctx.createGain();
      body.type = 'triangle';
      body.frequency.setValueAtTime(210, time);
      body.frequency.exponentialRampToValueAtTime(105, time + 0.07);
      bg.gain.setValueAtTime(0.24, time);
      bg.gain.exponentialRampToValueAtTime(0.001, time + 0.09);
      body.connect(bg);
      bg.connect(demoGain);
      body.start(time);
      body.stop(time + 0.11);
    }

    function scheduleHat(time, open) {
      const noise = ctx.createBufferSource();
      noise.buffer = createNoiseBuffer();
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.setValueAtTime(6800, time);
      const g = ctx.createGain();
      const peak = open ? 0.14 : 0.085;
      const dur = open ? 0.16 : 0.045;
      g.gain.setValueAtTime(0.0001, time);
      g.gain.linearRampToValueAtTime(peak, time + 0.002);
      g.gain.exponentialRampToValueAtTime(0.0008, time + dur);
      noise.connect(hp);
      hp.connect(g);
      g.connect(demoGain);
      noise.start(time);
      noise.stop(time + dur + 0.02);
    }

    function scheduleBass(time, midi, dur) {
      const freq = 440 * Math.pow(2, (midi - 69) / 12);
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      osc1.type = 'sawtooth';
      osc2.type = 'triangle';
      osc1.frequency.setValueAtTime(freq, time);
      osc2.frequency.setValueAtTime(freq * 0.5, time);

      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(620, time);
      lp.frequency.exponentialRampToValueAtTime(160, time + dur);
      lp.Q.setValueAtTime(2.6, time);

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, time);
      g.gain.linearRampToValueAtTime(0.24, time + 0.012);
      g.gain.exponentialRampToValueAtTime(0.001, time + dur);

      osc1.connect(lp);
      osc2.connect(lp);
      lp.connect(g);
      g.connect(demoGain);

      osc1.start(time);
      osc2.start(time);
      osc1.stop(time + dur + 0.02);
      osc2.stop(time + dur + 0.02);
    }

    function scheduleBell(time, midi, dur, gainAmt) {
      const freq = 440 * Math.pow(2, (midi - 69) / 12);
      const osc = ctx.createOscillator();
      const overtone = ctx.createOscillator();
      osc.type = 'triangle';
      overtone.type = 'sine';
      osc.frequency.setValueAtTime(freq, time);
      overtone.frequency.setValueAtTime(freq * 2, time);

      const og = ctx.createGain();
      og.gain.setValueAtTime(0.18, time);

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, time);
      g.gain.linearRampToValueAtTime(gainAmt, time + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0008, time + dur);

      osc.connect(g);
      overtone.connect(og);
      og.connect(g);
      g.connect(demoGain);

      osc.start(time);
      overtone.start(time);
      osc.stop(time + dur + 0.03);
      overtone.stop(time + dur + 0.03);
    }

    // D minor pentatonic chord progression bass & arp notes
    const BASS_ROOTS = [38, 38, 34, 36]; // D2, D2, Bb1, C2
    const ARP_PATTERNS = [
      [62, 65, 69, 74, 72, 69, 65, 67],
      [62, 69, 72, 77, 74, 72, 69, 65],
      [58, 62, 65, 69, 74, 69, 65, 62],
      [60, 64, 67, 72, 74, 72, 67, 64]
    ];

    function scheduleDemoStep(step, bar, time) {
      const root = BASS_ROOTS[bar % BASS_ROOTS.length];
      const arp = ARP_PATTERNS[bar % ARP_PATTERNS.length];

      // Four-on-the-floor kick with occasional syncopated double kick
      if (step === 0 || step === 4 || step === 8 || step === 12 || (bar % 2 === 1 && step === 14)) {
        scheduleKick(time);
      }

      // Crisp snare on 2 and 4
      if (step === 4 || step === 12) {
        scheduleSnare(time);
      }

      // Hi-hats
      if (step % 2 === 0) {
        scheduleHat(time, step === 2 || step === 10);
      } else if (step === 15) {
        scheduleHat(time, false);
      }

      // Rolling bassline
      if (step === 0 || step === 3 || step === 6 || step === 10 || step === 13) {
        const note = step === 6 ? root + 7 : step === 13 ? root + 3 : root;
        scheduleBass(time, note, STEP_DURATION * 1.9);
      }

      // Evolving pentatonic bell arpeggio
      if (step % 2 === 0) {
        const arpIdx = (step / 2 + bar) % arp.length;
        const accent = step === 0 || step === 8 ? 0.14 : 0.09;
        scheduleBell(time, arp[arpIdx], STEP_DURATION * 2.2, accent);
      } else if (bar % 2 === 1 && (step === 7 || step === 11)) {
        scheduleBell(time, arp[(step + bar) % arp.length] + 12, STEP_DURATION * 1.5, 0.06);
      }
    }

    async function startDemo() {
      stop();
      await ensureContext();

      if (!demoGain) {
        demoGain = ctx.createGain();
      }
      demoGain.gain.value = 0.68;

      // Demo -> analyser -> rawAnalyser, playbackGain -> destination & recordDest
      demoGain.connect(analyser);
      analyser.connect(rawAnalyser);
      analyser.connect(recordDest);
      analyser.connect(playbackGain);
      playbackGain.connect(ctx.destination);

      sourceType = 'demo';
      demoStep = 0;
      demoBar = 0;
      demoNextTime = ctx.currentTime + 0.06;

      demoTimer = setInterval(function () {
        if (!ctx || sourceType !== 'demo') return;
        const lookahead = ctx.currentTime + 0.12;
        while (demoNextTime < lookahead) {
          scheduleDemoStep(demoStep, demoBar, demoNextTime);
          demoNextTime += STEP_DURATION;
          demoStep++;
          if (demoStep >= 16) {
            demoStep = 0;
            demoBar++;
          }
        }
      }, 25);

      notify('started', { sourceType: 'demo', title: 'Demo Groove (118 BPM)' });
      return { ok: true, title: 'Demo Groove (118 BPM)' };
    }

    async function startMic() {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        return {
          ok: false,
          error: 'Microphone capture is unavailable in this browser or context (try localhost or HTTPS).'
        };
      }
      stop();
      await ensureContext();

      let stream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          audio: {
            echoCancellation: false,
            noiseSuppression: false,
            autoGainControl: false
          }
        });
      } catch (err) {
        return {
          ok: false,
          error: 'Microphone access was denied or no mic was found.'
        };
      }

      activeStream = stream;
      streamSource = ctx.createMediaStreamSource(stream);
      // NEVER connect microphone to ctx.destination (prevents feedback loop!)
      streamSource.connect(analyser);
      analyser.connect(rawAnalyser);
      analyser.connect(recordDest);
      sourceType = 'mic';

      const track = stream.getAudioTracks()[0];
      if (track) {
        track.onended = function () {
          if (sourceType === 'mic') stop();
        };
      }

      notify('started', { sourceType: 'mic', title: 'Microphone / Line-In' });
      return { ok: true, title: 'Microphone / Line-In' };
    }

    async function startTabAudio() {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getDisplayMedia) {
        return {
          ok: false,
          error: 'Tab/system audio capture is not supported here (try Chrome or Edge on localhost).'
        };
      }
      stop();
      await ensureContext();

      let stream;
      try {
        stream = await navigator.mediaDevices.getDisplayMedia({
          video: true,
          audio: true
        });
      } catch (err) {
        return {
          ok: false,
          error: 'Tab audio capture was cancelled or blocked.'
        };
      }

      const audioTracks = stream.getAudioTracks();
      if (!audioTracks || audioTracks.length === 0) {
        stream.getTracks().forEach(function (t) {
          t.stop();
        });
        return {
          ok: false,
          error: 'No audio track shared — check "Share audio" when picking a tab or screen.'
        };
      }

      // Keep video track alive (stopping it can end tab capture in Chrome), simply don't render it.
      activeStream = stream;
      streamSource = ctx.createMediaStreamSource(stream);
      // NEVER connect captured system/tab audio to ctx.destination (avoids double audio / echo)
      streamSource.connect(analyser);
      analyser.connect(rawAnalyser);
      analyser.connect(recordDest);
      sourceType = 'tab';

      audioTracks[0].onended = function () {
        if (sourceType === 'tab') stop();
      };

      const label = audioTracks[0].label || 'Tab / System Audio';
      notify('started', { sourceType: 'tab', title: label });
      return { ok: true, title: label };
    }

    function avgRange(range, gain) {
      let sum = 0;
      const b0 = range[0];
      const b1 = range[1];
      let count = 0;
      for (let i = b0; i <= b1; i++) {
        sum += fftData[i];
        count++;
      }
      if (count === 0) return 0;
      return Math.min(1, (sum / (count * 255)) * gain);
    }

    function analyze(dt, sensitivity, ringDecaySec) {
      const sens = typeof sensitivity === 'number' ? sensitivity : 1.2;
      const ringTau = Math.max(0.04, Math.min(0.8, typeof ringDecaySec === 'number' ? ringDecaySec : 0.32));
      const active = Boolean(sourceType && analyser && fftData);
      const isPlaying =
        active && (sourceType !== 'file' || (!audioEl.paused && !audioEl.ended));

      if (!active || !isPlaying) {
        // Mechanical plate ring-down decays smoothly even after audio pauses/stops
        const decay = Math.max(0, 1 - dt * 8);
        smoothBass *= decay;
        smoothMids *= decay;
        smoothHighs *= decay;
        smoothLevel *= decay;
        shortLevel *= decay;
        ringLevel *= Math.exp(-dt / ringTau);
        if (ringLevel < 0.002) ringLevel = 0;
        beatPulse *= decay;
        snarePulse *= decay;
        beatCooldown = Math.max(0, beatCooldown - dt);
        snareCooldown = Math.max(0, snareCooldown - dt);
        dropCooldown = Math.max(0, dropCooldown - dt);
        for (let i = 0; i < BAND_COUNT; i++) {
          smoothBands[i] *= decay;
          bands[i] = smoothBands[i];
        }
        return {
          active: active,
          sourceType: sourceType,
          playing: false,
          bass: smoothBass,
          mids: smoothMids,
          highs: smoothHighs,
          level: smoothLevel,
          ringLevel: ringLevel,
          centroid: smoothCentroid,
          isBeat: false,
          beatPulse: beatPulse,
          isSnare: false,
          snarePulse: snarePulse,
          isDrop: false,
          bands: bands
        };
      }

      analyser.getByteFrequencyData(fftData);

      // Raw band energies (weighted slightly for perceptual balance)
      const rawBass = avgRange(bassRange, 1.15);
      const rawMids = avgRange(midRange, 1.4);
      const rawHighs = avgRange(highRange, 1.85);
      const rawSnare = avgRange(snareRange, 1.55);
      const rawLevel = Math.min(1, rawBass * 0.48 + rawMids * 0.36 + rawHighs * 0.28);

      // Adaptive rolling averages for automatic gain control (AGC)
      const agcRate = Math.min(1, dt * 1.1);
      avgBass += (Math.max(0.06, rawBass) - avgBass) * agcRate;
      avgSnare += (Math.max(0.05, rawSnare) - avgSnare) * agcRate;
      avgLevel += (Math.max(0.06, rawLevel) - avgLevel) * agcRate;

      const agcScale = Math.max(0.65, Math.min(2.4, 0.34 / Math.max(0.08, avgLevel)));
      const effectiveGain = sens * (0.62 + 0.38 * agcScale);

      const bVal = Math.min(1, rawBass * effectiveGain);
      const mVal = Math.min(1, rawMids * effectiveGain);
      const hVal = Math.min(1, rawHighs * effectiveGain);
      const lVal = Math.min(1, rawLevel * effectiveGain);

      const smoothUp = Math.min(1, dt * 18);
      const smoothDown = Math.min(1, dt * 8);
      smoothBass += (bVal - smoothBass) * (bVal > smoothBass ? smoothUp : smoothDown);
      smoothMids += (mVal - smoothMids) * (mVal > smoothMids ? smoothUp : smoothDown);
      smoothHighs += (hVal - smoothHighs) * (hVal > smoothHighs ? smoothUp : smoothDown);
      smoothLevel += (lVal - smoothLevel) * (lVal > smoothLevel ? smoothUp : smoothDown);

      // Mechanical plate ring-down: instant attack, exponential decay tail
      ringLevel *= Math.exp(-dt / ringTau);
      const ringPeak = Math.max(smoothLevel, smoothBass * 0.92);
      if (ringPeak > ringLevel) {
        ringLevel = ringPeak;
      }

      // Logarithmic spectral centroid in [0..1]
      const minLog = Math.log(60);
      const logSpan = Math.log(6500) - minLog;
      let weightedSum = 0;
      let weightTotal = 0;
      const startBin = Math.max(1, Math.floor(60 / binFreqStep));
      const endBin = Math.min(fftData.length - 1, Math.ceil(6500 / binFreqStep));

      for (let i = startBin; i <= endBin; i += 2) {
        const mag = fftData[i] / 255;
        if (mag < 0.08) continue;
        const w = mag * mag;
        const f = i * binFreqStep;
        const normLog = (Math.log(f) - minLog) / logSpan;
        weightedSum += normLog * w;
        weightTotal += w;
      }
      if (weightTotal > 0.01) {
        const targetC = Math.max(0, Math.min(1, weightedSum / weightTotal));
        smoothCentroid += (targetC - smoothCentroid) * Math.min(1, dt * 5.5);
      }

      // 40-bar logarithmic spectrum meter
      for (let i = 0; i < BAND_COUNT; i++) {
        const v = avgRange(bandBinRanges[i], 1.15 * effectiveGain);
        const rate = v > smoothBands[i] ? smoothUp : smoothDown;
        smoothBands[i] += (v - smoothBands[i]) * rate;
        bands[i] = smoothBands[i];
      }

      // Beat onset detector with fast bass-flux transient assist
      beatCooldown = Math.max(0, beatCooldown - dt);
      const bassFlux = Math.max(0, rawBass - prevRawBass);
      prevRawBass = rawBass;
      let isBeat = false;
      const beatThreshold = Math.max(0.13, avgBass * 1.24);
      if ((rawBass > beatThreshold || (bassFlux > 0.095 && rawBass > 0.1)) && beatCooldown <= 0) {
        isBeat = true;
        beatCooldown = 0.18;
        beatPulse = 1.0;
      } else {
        beatPulse = Math.max(0, beatPulse - dt / 0.22);
      }

      // Snare / mid-high transient detector (350-3200 Hz)
      snareCooldown = Math.max(0, snareCooldown - dt);
      const snareFlux = Math.max(0, rawSnare - prevRawSnare);
      prevRawSnare = rawSnare;
      let isSnare = false;
      const snareThreshold = Math.max(0.18, avgSnare * 1.38);
      if ((rawSnare > snareThreshold || (snareFlux > 0.11 && rawSnare > 0.14)) && snareCooldown <= 0) {
        isSnare = true;
        snareCooldown = 0.22;
        snarePulse = 1.0;
      } else {
        snarePulse = Math.max(0, snarePulse - dt / 0.2);
      }

      // Build-up -> Drop detector (short ~0.22s energy vs slow ~4s rolling average)
      shortLevel += (rawLevel - shortLevel) * Math.min(1, dt / 0.22);
      longAvgLevel += (rawLevel - longAvgLevel) * Math.min(1, dt / 4.0);
      dropCooldown = Math.max(0, dropCooldown - dt);
      let isDrop = false;
      if (shortLevel > Math.max(0.32, longAvgLevel * 1.52) && rawBass > 0.34 && dropCooldown <= 0) {
        isDrop = true;
        dropCooldown = 4.0;
      }

      return {
        active: true,
        sourceType: sourceType,
        playing: true,
        bass: smoothBass,
        mids: smoothMids,
        highs: smoothHighs,
        level: smoothLevel,
        ringLevel: ringLevel,
        centroid: smoothCentroid,
        isBeat: isBeat,
        beatPulse: beatPulse,
        isSnare: isSnare,
        snarePulse: snarePulse,
        isDrop: isDrop,
        bands: bands
      };
    }

    function avgRangeRaw(range, gain) {
      let sum = 0;
      const b0 = range[0];
      const b1 = range[1];
      let count = 0;
      for (let i = b0; i <= b1; i++) {
        sum += rawFftData[i];
        count++;
      }
      if (count === 0) return 0;
      return Math.min(1, (sum / (count * 255)) * gain);
    }

    // Pure un-AGC'd waveform RMS + direct FFT-bin modal superposition (zero synthetic beat/ring FX)
    function analyzeRaw(modes, gain) {
      const g = typeof gain === 'number' ? gain : 1.0;
      const modeCount = modes ? modes.length : 0;
      if (rawModeWeights.length < modeCount) {
        rawModeWeights = new Float32Array(modeCount);
      }
      const active = Boolean(sourceType && rawAnalyser && rawFftData && rawTimeData);
      const isPlaying =
        active && (sourceType !== 'file' || (!audioEl.paused && !audioEl.ended));

      if (!active || !isPlaying) {
        rawBands.fill(0);
        rawModeWeights.fill(0);
        return {
          active: active,
          playing: false,
          rawRms: 0,
          modeWeights: rawModeWeights,
          dominantIdx: 0,
          bass: 0,
          mids: 0,
          highs: 0,
          beatPulse: 0,
          bands: rawBands
        };
      }

      rawAnalyser.getFloatTimeDomainData(rawTimeData);
      let sumSq = 0;
      for (let i = 0; i < rawTimeData.length; i++) {
        const s = rawTimeData[i];
        sumSq += s * s;
      }
      const rawRms = Math.sqrt(sumSq / rawTimeData.length);

      rawAnalyser.getByteFrequencyData(rawFftData);
      const maxBin = rawFftData.length - 1;
      let dominantIdx = 0;
      let bestWeight = 0;

      for (let k = 0; k < modeCount; k++) {
        const f = modes[k].freq;
        let fLow;
        let fHigh;
        if (k === 0) {
          fLow = 40;
          fHigh = f * 1.12;
        } else {
          const bw = Math.max(12, 0.032 * f);
          fLow = f - bw;
          fHigh = f + bw;
        }
        const b0 = Math.max(1, Math.min(maxBin, Math.floor(fLow / binFreqStep)));
        const b1 = Math.max(b0, Math.min(maxBin, Math.ceil(fHigh / binFreqStep)));

        let peak = 0;
        let binSumSq = 0;
        let count = 0;
        for (let b = b0; b <= b1; b++) {
          const mag = rawFftData[b] / 255;
          if (mag > peak) peak = mag;
          binSumSq += mag * mag;
          count++;
        }
        const binRms = count > 0 ? Math.sqrt(binSumSq / count) : 0;
        const w = Math.min(1.5, (peak * 0.55 + binRms * 0.45) * g);
        rawModeWeights[k] = w;
        if (w > bestWeight) {
          bestWeight = w;
          dominantIdx = k;
        }
      }

      for (let i = 0; i < BAND_COUNT; i++) {
        rawBands[i] = avgRangeRaw(bandBinRanges[i], g);
      }

      return {
        active: true,
        playing: true,
        rawRms: rawRms,
        modeWeights: rawModeWeights,
        dominantIdx: dominantIdx,
        bass: avgRangeRaw(bassRange, g),
        mids: avgRangeRaw(midRange, g),
        highs: avgRangeRaw(highRange, g),
        beatPulse: 0,
        bands: rawBands
      };
    }

    function setPlaybackVolume(v) {
      playbackVolume = Math.max(0, Math.min(1, v));
      if (playbackGain && ctx) {
        playbackGain.gain.setTargetAtTime(playbackVolume, ctx.currentTime, 0.02);
      }
    }

    function togglePlay() {
      if (sourceType !== 'file') return false;
      if (audioEl.paused || audioEl.ended) {
        if (ctx && ctx.state === 'suspended') {
          ctx.resume().catch(function () {});
        }
        audioEl.play().catch(function () {});
        return true;
      }
      audioEl.pause();
      return false;
    }

    function seek(sec) {
      if (sourceType !== 'file' || !isFinite(audioEl.duration)) return;
      audioEl.currentTime = Math.max(0, Math.min(audioEl.duration, sec));
    }

    function setLoop(loop) {
      audioEl.loop = Boolean(loop);
    }

    function getTrackState() {
      if (sourceType === 'file') {
        return {
          title: fileTitle || 'Audio Track',
          currentTime: audioEl.currentTime || 0,
          duration: isFinite(audioEl.duration) ? audioEl.duration : 0,
          playing: !audioEl.paused && !audioEl.ended,
          loop: audioEl.loop
        };
      }
      if (sourceType === 'demo') {
        return { title: 'Demo Groove (118 BPM)', currentTime: 0, duration: 0, playing: true, loop: true };
      }
      if (sourceType === 'mic') {
        return { title: 'Microphone / Line-In', currentTime: 0, duration: 0, playing: true, loop: false };
      }
      if (sourceType === 'tab') {
        return { title: 'Tab / System Audio', currentTime: 0, duration: 0, playing: true, loop: false };
      }
      return { title: '', currentTime: 0, duration: 0, playing: false, loop: false };
    }

    function setOnStateChange(fn) {
      onStateChange = fn;
    }

    function getRecordingStream() {
      try {
        initContextSync();
        if (ctx && ctx.state === 'suspended') {
          ctx.resume().catch(function () {});
        }
        return recordDest ? recordDest.stream : null;
      } catch (err) {
        return null;
      }
    }

    return {
      BAND_COUNT: BAND_COUNT,
      loadFile: loadFile,
      startDemo: startDemo,
      startMic: startMic,
      startTabAudio: startTabAudio,
      stop: stop,
      analyze: analyze,
      analyzeRaw: analyzeRaw,
      setPlaybackVolume: setPlaybackVolume,
      togglePlay: togglePlay,
      seek: seek,
      setLoop: setLoop,
      getTrackState: getTrackState,
      getRecordingStream: getRecordingStream,
      getSourceType: function () {
        return sourceType;
      },
      setOnStateChange: setOnStateChange
    };
  }

  window.Chladni = window.Chladni || {};
  window.Chladni.Music = {
    BAND_COUNT: BAND_COUNT,
    createMusicEngine: createMusicEngine
  };
})();
