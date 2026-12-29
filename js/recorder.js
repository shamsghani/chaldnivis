(function () {
  'use strict';

  const MIME_CANDIDATES = [
    'video/webm;codecs=vp9,opus',
    'video/webm;codecs=vp8,opus',
    'video/webm',
    'video/mp4'
  ];

  function pickMimeType() {
    if (typeof MediaRecorder === 'undefined' || typeof MediaRecorder.isTypeSupported !== 'function') {
      return '';
    }
    for (let i = 0; i < MIME_CANDIDATES.length; i++) {
      if (MediaRecorder.isTypeSupported(MIME_CANDIDATES[i])) {
        return MIME_CANDIDATES[i];
      }
    }
    return '';
  }

  function extensionForMime(mime) {
    return mime && mime.indexOf('video/mp4') === 0 ? 'mp4' : 'webm';
  }

  function buildTimestamp() {
    const d = new Date();
    const pad = function (n) {
      return n < 10 ? '0' + n : String(n);
    };
    return (
      d.getFullYear() +
      pad(d.getMonth() + 1) +
      pad(d.getDate()) +
      '-' +
      pad(d.getHours()) +
      pad(d.getMinutes()) +
      pad(d.getSeconds())
    );
  }

  function createRecorder(canvas, getAudioStreamFn, callbacks) {
    const cb = callbacks || {};
    let mediaRecorder = null;
    let canvasStream = null;
    let chunks = [];
    let recording = false;
    let startTime = 0;
    let lastRecording = null;

    function isSupported() {
      return (
        Boolean(canvas) &&
        typeof MediaRecorder !== 'undefined' &&
        typeof canvas.captureStream === 'function'
      );
    }

    function cleanupCanvasStream() {
      if (canvasStream) {
        canvasStream.getTracks().forEach(function (track) {
          track.stop();
        });
        canvasStream = null;
      }
    }

    function start() {
      if (recording) return false;
      if (!isSupported()) {
        if (typeof cb.onError === 'function') {
          cb.onError(new Error('Video recording is not supported in this browser.'));
        }
        return false;
      }

      try {
        canvasStream = canvas.captureStream(60);
      } catch (err) {
        if (typeof cb.onError === 'function') cb.onError(err);
        return false;
      }

      const audioStream = typeof getAudioStreamFn === 'function' ? getAudioStreamFn() : null;
      const combinedStream = new MediaStream();

      canvasStream.getVideoTracks().forEach(function (track) {
        combinedStream.addTrack(track);
      });

      let hasAudio = false;
      if (audioStream && typeof audioStream.getAudioTracks === 'function') {
        audioStream.getAudioTracks().forEach(function (track) {
          if (track.readyState === 'live') {
            combinedStream.addTrack(track);
            hasAudio = true;
          }
        });
      }

      const preferredMime = pickMimeType();
      const options = {
        videoBitsPerSecond: 8000000,
        audioBitsPerSecond: 192000
      };
      if (preferredMime) {
        options.mimeType = preferredMime;
      }

      try {
        mediaRecorder = new MediaRecorder(combinedStream, options);
      } catch (err) {
        cleanupCanvasStream();
        if (typeof cb.onError === 'function') cb.onError(err);
        return false;
      }

      chunks = [];
      recording = true;
      startTime = performance.now();

      mediaRecorder.ondataavailable = function (ev) {
        if (ev.data && ev.data.size > 0) {
          chunks.push(ev.data);
        }
      };

      mediaRecorder.onerror = function (ev) {
        const err = (ev && ev.error) || new Error('MediaRecorder encountered an error.');
        recording = false;
        cleanupCanvasStream();
        if (typeof cb.onError === 'function') cb.onError(err);
      };

      mediaRecorder.onstop = function () {
        const actualMime = mediaRecorder.mimeType || preferredMime || 'video/webm';
        const durationSec = Math.max(0, (performance.now() - startTime) / 1000);
        const blob = new Blob(chunks, { type: actualMime });
        const ext = extensionForMime(actualMime);
        const filename = 'chladni-' + buildTimestamp() + '.' + ext;

        // Only stop canvas video tracks — NEVER stop persistent audio destination tracks!
        cleanupCanvasStream();
        chunks = [];
        recording = false;

        if (blob.size > 0) {
          const url = URL.createObjectURL(blob);
          const link = document.createElement('a');
          link.download = filename;
          link.href = url;
          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);
          setTimeout(function () {
            URL.revokeObjectURL(url);
          }, 10000);
        }

        lastRecording = {
          filename: filename,
          sizeBytes: blob.size,
          durationSec: durationSec,
          hasAudio: hasAudio,
          mimeType: actualMime
        };

        if (typeof cb.onStop === 'function') {
          cb.onStop(lastRecording);
        }
      };

      // 250 ms timeslice ensures short recordings flush cleanly
      mediaRecorder.start(250);
      if (typeof cb.onStart === 'function') {
        cb.onStart({ hasAudio: hasAudio });
      }
      return true;
    }

    function stop() {
      if (!recording || !mediaRecorder) return false;
      if (mediaRecorder.state !== 'inactive') {
        mediaRecorder.stop();
        return true;
      }
      return false;
    }

    function getElapsedSec() {
      if (!recording) return 0;
      return Math.max(0, (performance.now() - startTime) / 1000);
    }

    return {
      isSupported: isSupported,
      isRecording: function () {
        return recording;
      },
      start: start,
      stop: stop,
      getElapsedSec: getElapsedSec,
      getLastRecording: function () {
        return lastRecording;
      }
    };
  }

  window.Chladni = window.Chladni || {};
  window.Chladni.Recorder = {
    createRecorder: createRecorder
  };
})();
