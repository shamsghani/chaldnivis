(function () {
  'use strict';

  let ctx = null;
  let mainOsc = null;
  let harmonicOsc = null;
  let harmonicGain = null;
  let filter = null;
  let masterGain = null;
  let recordDest = null;
  let silentKeepAlive = null;
  let silentKeepAliveGain = null;
  let enabled = false;
  let volume = 0.28;

  function ensureContext() {
    if (ctx) return true;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return false;

    ctx = new AudioCtx();

    mainOsc = ctx.createOscillator();
    mainOsc.type = 'sine';
    mainOsc.frequency.value = 440;

    harmonicOsc = ctx.createOscillator();
    harmonicOsc.type = 'sine';
    harmonicOsc.frequency.value = 880;

    harmonicGain = ctx.createGain();
    harmonicGain.gain.value = 0.12;

    filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 2600;
    filter.Q.value = 0.7;

    masterGain = ctx.createGain();
    masterGain.gain.value = 0;

    mainOsc.connect(filter);
    harmonicOsc.connect(harmonicGain);
    harmonicGain.connect(filter);
    filter.connect(masterGain);
    masterGain.connect(ctx.destination);

    // Persistent recording destination + silent keep-alive so MediaRecorder never stalls
    recordDest = ctx.createMediaStreamDestination();
    masterGain.connect(recordDest);
    if (typeof ctx.createConstantSource === 'function') {
      silentKeepAlive = ctx.createConstantSource();
      silentKeepAlive.offset.value = 0;
      silentKeepAliveGain = ctx.createGain();
      silentKeepAliveGain.gain.value = 0;
      silentKeepAlive.connect(silentKeepAliveGain);
      silentKeepAliveGain.connect(recordDest);
      silentKeepAlive.start();
    }

    mainOsc.start();
    harmonicOsc.start();
    return true;
  }

  function setEnabled(nextEnabled) {
    enabled = Boolean(nextEnabled);
    if (enabled) {
      if (!ensureContext()) {
        enabled = false;
        return false;
      }
      if (ctx.state === 'suspended') {
        ctx.resume().catch(function () {});
      }
    } else if (ctx && masterGain) {
      masterGain.gain.setTargetAtTime(0, ctx.currentTime, 0.04);
    }
    return enabled;
  }

  function setVolume(nextVol) {
    volume = Math.max(0, Math.min(1, nextVol));
  }

  function update(params) {
    if (!ctx || !masterGain || !mainOsc || !harmonicOsc) return;
    const now = ctx.currentTime;
    const freq = Math.max(80, Math.min(2600, params.freq || 440));
    const drive = Math.max(0, Math.min(1.5, params.drive || 0));
    const lock = Math.max(0, Math.min(1, params.resonanceLock || 0));
    const running = Boolean(params.running);

    mainOsc.frequency.setTargetAtTime(freq, now, 0.03);
    harmonicOsc.frequency.setTargetAtTime(Math.min(freq * 2, 5200), now, 0.03);

    if (!enabled || !running || drive <= 0.001) {
      masterGain.gain.setTargetAtTime(0, now, 0.045);
      return;
    }

    // Equal-loudness attenuation so higher tones stay pleasant and gentle
    const eq = 1 / Math.pow(Math.max(freq, 150) / 220, 0.55);
    const resScale = 0.7 + 0.3 * lock;
    const targetGain = Math.min(0.32, volume * 0.36 * (drive / 1.0) * eq * resScale);
    masterGain.gain.setTargetAtTime(targetGain, now, 0.04);
  }

  function isEnabled() {
    return enabled;
  }

  function getRecordingStream() {
    if (!ensureContext()) return null;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(function () {});
    }
    return recordDest ? recordDest.stream : null;
  }

  window.Chladni = window.Chladni || {};
  window.Chladni.Audio = {
    setEnabled: setEnabled,
    setVolume: setVolume,
    update: update,
    isEnabled: isEnabled,
    getRecordingStream: getRecordingStream
  };
})();
