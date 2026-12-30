(function () {
  'use strict';

  const STORAGE_KEYS = {
    clientId: 'chladni_sp_client_id',
    accessToken: 'chladni_sp_access_token',
    refreshToken: 'chladni_sp_refresh_token',
    expiresAt: 'chladni_sp_expires_at',
    verifier: 'chladni_sp_verifier',
    state: 'chladni_sp_state'
  };

  const SCOPES = 'user-read-currently-playing user-read-playback-state user-modify-playback-state';
  const POLL_INTERVAL_MS = 2500;
  const ID3_READ_LIMIT = 524288; // First 512 KB covers tags & embedded cover art

  function storageGet(key) {
    try {
      return window.localStorage ? window.localStorage.getItem(key) : null;
    } catch (err) {
      return null;
    }
  }

  function storageSet(key, val) {
    try {
      if (window.localStorage) window.localStorage.setItem(key, String(val));
    } catch (err) {}
  }

  function storageRemove(key) {
    try {
      if (window.localStorage) window.localStorage.removeItem(key);
    } catch (err) {}
  }

  function getRedirectUri() {
    return window.location.origin + window.location.pathname;
  }

  function isLocalhostWarning() {
    return window.location.hostname === 'localhost';
  }

  function generateRandomString(length) {
    const charset = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-._~';
    const bytes = new Uint8Array(length);
    if (window.crypto && typeof window.crypto.getRandomValues === 'function') {
      window.crypto.getRandomValues(bytes);
    } else {
      for (let i = 0; i < length; i++) {
        bytes[i] = Math.floor(Math.random() * 256);
      }
    }
    let out = '';
    for (let i = 0; i < length; i++) {
      out += charset[bytes[i] % charset.length];
    }
    return out;
  }

  function base64UrlEncode(arrayBuffer) {
    const bytes = new Uint8Array(arrayBuffer);
    let binary = '';
    for (let i = 0; i < bytes.length; i++) {
      binary += String.fromCharCode(bytes[i]);
    }
    return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }

  async function generateCodeChallenge(verifier) {
    if (!window.crypto || !window.crypto.subtle) {
      throw new Error('Web Crypto API unavailable (use HTTPS or http://127.0.0.1).');
    }
    const encoder = new TextEncoder();
    const data = encoder.encode(verifier);
    const digest = await window.crypto.subtle.digest('SHA-256', data);
    return base64UrlEncode(digest);
  }

  // Zero-dependency ID3v2.3 / ID3v2.4 metadata & cover art parser
  function readSynchsafeInt(bytes, offset) {
    return (
      ((bytes[offset] & 0x7f) << 21) |
      ((bytes[offset + 1] & 0x7f) << 14) |
      ((bytes[offset + 2] & 0x7f) << 7) |
      (bytes[offset + 3] & 0x7f)
    );
  }

  function readUint32BE(bytes, offset) {
    return (
      ((bytes[offset] << 24) >>> 0) +
      (bytes[offset + 1] << 16) +
      (bytes[offset + 2] << 8) +
      bytes[offset + 3]
    );
  }

  function decodeId3Text(bytes, start, end, encoding) {
    if (start >= end) return '';
    const slice = bytes.subarray(start, end);
    let decoded = '';
    try {
      if (encoding === 0) {
        decoded = new TextDecoder('iso-8859-1').decode(slice);
      } else if (encoding === 1) {
        if (slice.length >= 2 && slice[0] === 0xfe && slice[1] === 0xff) {
          decoded = new TextDecoder('utf-16be').decode(slice.subarray(2));
        } else if (slice.length >= 2 && slice[0] === 0xff && slice[1] === 0xfe) {
          decoded = new TextDecoder('utf-16le').decode(slice.subarray(2));
        } else {
          decoded = new TextDecoder('utf-16le').decode(slice);
        }
      } else if (encoding === 2) {
        decoded = new TextDecoder('utf-16be').decode(slice);
      } else {
        decoded = new TextDecoder('utf-8').decode(slice);
      }
    } catch (err) {
      let s = '';
      for (let i = 0; i < slice.length; i++) {
        if (slice[i] !== 0) s += String.fromCharCode(slice[i]);
      }
      decoded = s;
    }
    return decoded.replace(/\0/g, '').trim();
  }

  function findNullTerminator(bytes, start, end, twoByte) {
    if (twoByte) {
      for (let i = start; i + 1 < end; i += 2) {
        if (bytes[i] === 0 && bytes[i + 1] === 0) return i;
      }
      return -1;
    }
    for (let i = start; i < end; i++) {
      if (bytes[i] === 0) return i;
    }
    return -1;
  }

  function parseId3v2Buffer(arrayBuffer, fallbackTitle) {
    const result = {
      title: fallbackTitle || 'Audio Track',
      artist: 'Local File',
      album: '',
      artUrl: null,
      artMime: '',
      artBytes: null
    };

    try {
      const bytes = new Uint8Array(arrayBuffer);
      if (bytes.length < 10) return result;
      // Check "ID3" magic header
      if (bytes[0] !== 0x49 || bytes[1] !== 0x44 || bytes[2] !== 0x33) {
        return result;
      }

      const majorVersion = bytes[3];
      if (majorVersion !== 3 && majorVersion !== 4) return result;

      const flags = bytes[5];
      const tagSize = readSynchsafeInt(bytes, 6);
      const tagEnd = Math.min(bytes.length, 10 + tagSize);
      let pos = 10;

      // Skip optional extended header
      if ((flags & 0x40) !== 0 && pos + 4 <= tagEnd) {
        const extSize = majorVersion === 4 ? readSynchsafeInt(bytes, pos) : readUint32BE(bytes, pos);
        pos += majorVersion === 4 ? extSize : extSize + 4;
      }

      while (pos + 10 <= tagEnd) {
        // Padding reached
        if (bytes[pos] === 0 && bytes[pos + 1] === 0 && bytes[pos + 2] === 0 && bytes[pos + 3] === 0) {
          break;
        }

        const frameId = String.fromCharCode(
          bytes[pos],
          bytes[pos + 1],
          bytes[pos + 2],
          bytes[pos + 3]
        );
        const frameSize =
          majorVersion === 4 ? readSynchsafeInt(bytes, pos + 4) : readUint32BE(bytes, pos + 4);

        const dataStart = pos + 10;
        const dataEnd = Math.min(tagEnd, dataStart + frameSize);
        if (frameSize <= 0 || dataStart >= tagEnd) break;

        if (frameId === 'TIT2' || frameId === 'TPE1' || frameId === 'TALB') {
          const enc = bytes[dataStart];
          const text = decodeId3Text(bytes, dataStart + 1, dataEnd, enc);
          if (text) {
            if (frameId === 'TIT2') result.title = text;
            else if (frameId === 'TPE1') result.artist = text;
            else if (frameId === 'TALB') result.album = text;
          }
        } else if (frameId === 'APIC' && !result.artBytes && dataEnd - dataStart > 4) {
          const enc = bytes[dataStart];
          const mimeEnd = findNullTerminator(bytes, dataStart + 1, dataEnd, false);
          if (mimeEnd !== -1 && mimeEnd + 2 < dataEnd) {
            const mimeRaw = decodeId3Text(bytes, dataStart + 1, mimeEnd, 0) || 'image/jpeg';
            const mime = mimeRaw.indexOf('/') !== -1 ? mimeRaw : 'image/' + mimeRaw;
            const descStart = mimeEnd + 2; // skip null + picture type byte
            const isUtf16 = enc === 1 || enc === 2;
            const descEnd = findNullTerminator(bytes, descStart, dataEnd, isUtf16);
            const imgStart = descEnd !== -1 ? descEnd + (isUtf16 ? 2 : 1) : descStart;
            if (imgStart < dataEnd) {
              result.artMime = mime;
              result.artBytes = bytes.slice(imgStart, dataEnd);
            }
          }
        }

        pos = dataStart + frameSize;
        if (pos <= dataStart) break;
      }
    } catch (err) {
      return result;
    }

    return result;
  }

  async function parseAudioFileMetadata(file) {
    const cleanName = file && file.name ? file.name.replace(/\.[^.]+$/, '') : 'Audio Track';
    const fallback = { title: cleanName, artist: 'Local File', album: '', artUrl: null };
    if (!file || typeof file.slice !== 'function') return fallback;

    try {
      const slice = file.slice(0, ID3_READ_LIMIT);
      const buf = await slice.arrayBuffer();
      const parsed = parseId3v2Buffer(buf, cleanName);
      if (parsed.artBytes && parsed.artBytes.length > 0 && typeof Blob !== 'undefined' && typeof URL !== 'undefined') {
        const blob = new Blob([parsed.artBytes], { type: parsed.artMime || 'image/jpeg' });
        parsed.artUrl = URL.createObjectURL(blob);
      }
      return {
        title: parsed.title,
        artist: parsed.artist,
        album: parsed.album,
        artUrl: parsed.artUrl
      };
    } catch (err) {
      return fallback;
    }
  }

  function createSpotifyClient(callbacks) {
    const cb = callbacks || {};
    let pollTimer = null;
    let backoffUntil = 0;
    let connected = false;
    let isPolling = false;
    let lastTrack = null;

    function emit(payload) {
      if (typeof cb.onUpdate === 'function') {
        cb.onUpdate(payload);
      }
    }

    function clearTokens() {
      storageRemove(STORAGE_KEYS.accessToken);
      storageRemove(STORAGE_KEYS.refreshToken);
      storageRemove(STORAGE_KEYS.expiresAt);
      storageRemove(STORAGE_KEYS.verifier);
      storageRemove(STORAGE_KEYS.state);
      connected = false;
      lastTrack = null;
    }

    function getClientId() {
      return storageGet(STORAGE_KEYS.clientId) || '';
    }

    function setClientId(id) {
      const trimmed = (id || '').trim();
      if (trimmed) storageSet(STORAGE_KEYS.clientId, trimmed);
      else storageRemove(STORAGE_KEYS.clientId);
      return trimmed;
    }

    function clearClientId() {
      storageRemove(STORAGE_KEYS.clientId);
    }

    async function connect(rawClientId) {
      const clientId = setClientId(rawClientId);
      if (!clientId) {
        throw new Error('Enter your Spotify Client ID first.');
      }

      const verifier = generateRandomString(64);
      const stateVal = generateRandomString(24);
      const challenge = await generateCodeChallenge(verifier);

      storageSet(STORAGE_KEYS.verifier, verifier);
      storageSet(STORAGE_KEYS.state, stateVal);

      const authUrl = new URL('https://accounts.spotify.com/authorize');
      authUrl.searchParams.set('client_id', clientId);
      authUrl.searchParams.set('response_type', 'code');
      authUrl.searchParams.set('redirect_uri', getRedirectUri());
      authUrl.searchParams.set('code_challenge_method', 'S256');
      authUrl.searchParams.set('code_challenge', challenge);
      authUrl.searchParams.set('state', stateVal);
      authUrl.searchParams.set('scope', SCOPES);

      window.location.href = authUrl.toString();
    }

    async function exchangeCode(code) {
      const clientId = getClientId();
      const verifier = storageGet(STORAGE_KEYS.verifier);
      if (!clientId || !verifier) {
        throw new Error('Missing PKCE session. Please click Connect again.');
      }

      const body = new URLSearchParams({
        client_id: clientId,
        grant_type: 'authorization_code',
        code: code,
        redirect_uri: getRedirectUri(),
        code_verifier: verifier
      });

      const res = await fetch('https://accounts.spotify.com/api/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: body
      });

      if (!res.ok) {
        throw new Error('Spotify token exchange failed (' + res.status + ').');
      }

      const data = await res.json();
      saveTokenResponse(data);
      storageRemove(STORAGE_KEYS.verifier);
      storageRemove(STORAGE_KEYS.state);
    }

    function saveTokenResponse(data) {
      if (data.access_token) {
        storageSet(STORAGE_KEYS.accessToken, data.access_token);
      }
      if (data.refresh_token) {
        storageSet(STORAGE_KEYS.refreshToken, data.refresh_token);
      }
      if (data.expires_in) {
        const exp = Date.now() + Number(data.expires_in) * 1000;
        storageSet(STORAGE_KEYS.expiresAt, String(exp));
      }
      connected = Boolean(storageGet(STORAGE_KEYS.accessToken));
    }

    async function refreshAccessToken() {
      const clientId = getClientId();
      const refreshToken = storageGet(STORAGE_KEYS.refreshToken);
      if (!clientId || !refreshToken) return false;

      const body = new URLSearchParams({
        client_id: clientId,
        grant_type: 'refresh_token',
        refresh_token: refreshToken
      });

      const res = await fetch('https://accounts.spotify.com/api/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: body
      });

      if (!res.ok) {
        if (res.status === 400 || res.status === 401) {
          clearTokens();
          emit({ connected: false, playing: false, track: null, error: 'Spotify session expired. Reconnect.' });
        }
        return false;
      }

      const data = await res.json();
      saveTokenResponse(data);
      return true;
    }

    async function getValidAccessToken() {
      const token = storageGet(STORAGE_KEYS.accessToken);
      const expiresAt = Number(storageGet(STORAGE_KEYS.expiresAt) || '0');
      if (!token) {
        if (storageGet(STORAGE_KEYS.refreshToken)) {
          const refreshed = await refreshAccessToken();
          if (refreshed) return storageGet(STORAGE_KEYS.accessToken);
        }
        return null;
      }
      if (expiresAt > 0 && Date.now() > expiresAt - 60000) {
        const refreshed = await refreshAccessToken();
        if (!refreshed) return null;
        return storageGet(STORAGE_KEYS.accessToken);
      }
      return token;
    }

    function stopPolling() {
      if (pollTimer !== null) {
        clearInterval(pollTimer);
        pollTimer = null;
      }
    }

    function startPolling() {
      stopPolling();
      pollNowPlaying();
      pollTimer = setInterval(function () {
        if (document.hidden) return;
        pollNowPlaying();
      }, POLL_INTERVAL_MS);
    }

    async function pollNowPlaying() {
      if (isPolling || Date.now() < backoffUntil) return;
      isPolling = true;
      try {
        let token = await getValidAccessToken();
        if (!token) {
          connected = false;
          emit({ connected: false, playing: false, track: null, error: null });
          return;
        }
        connected = true;

        let res = await fetch('https://api.spotify.com/v1/me/player/currently-playing', {
          headers: { Authorization: 'Bearer ' + token }
        });

        if (res.status === 401) {
          const ok = await refreshAccessToken();
          if (!ok) return;
          token = storageGet(STORAGE_KEYS.accessToken);
          res = await fetch('https://api.spotify.com/v1/me/player/currently-playing', {
            headers: { Authorization: 'Bearer ' + token }
          });
        }

        if (res.status === 429) {
          const retrySec = Number(res.headers.get('Retry-After') || '5');
          backoffUntil = Date.now() + Math.max(2, retrySec) * 1000;
          return;
        }

        if (res.status === 204 || res.status === 404) {
          lastTrack = null;
          emit({ connected: true, playing: false, track: null, error: null });
          return;
        }

        if (!res.ok) {
          emit({ connected: true, playing: false, track: lastTrack, error: 'Spotify API error (' + res.status + ')' });
          return;
        }

        const data = await res.json();
        if (!data || !data.item) {
          lastTrack = null;
          emit({ connected: true, playing: false, track: null, error: null });
          return;
        }

        const item = data.item;
        const images = item.album && Array.isArray(item.album.images) ? item.album.images : [];
        // Prefer crisp ~300-640px cover
        let artUrl = null;
        if (images.length > 0) {
          artUrl = images.length > 1 ? images[0].url : images[0].url;
        }

        const artistNames = Array.isArray(item.artists)
          ? item.artists.map(function (a) { return a.name; }).join(', ')
          : '';

        lastTrack = {
          id: item.id || item.name || '',
          title: item.name || 'Unknown Track',
          artist: artistNames || 'Spotify',
          album: item.album && item.album.name ? item.album.name : '',
          artUrl: artUrl,
          isPlaying: Boolean(data.is_playing),
          progressMs: Number(data.progress_ms || 0),
          durationMs: Number(item.duration_ms || 0),
          fetchedAt: performance.now(),
          url: item.external_urls && item.external_urls.spotify ? item.external_urls.spotify : ''
        };

        emit({ connected: true, playing: lastTrack.isPlaying, track: lastTrack, error: null });
      } catch (err) {
        // Network offline / transient error — keep UI quiet
      } finally {
        isPolling = false;
      }
    }

    async function sendPlayerCommand(method, endpoint) {
      const token = await getValidAccessToken();
      if (!token) return false;
      try {
        const res = await fetch('https://api.spotify.com/v1/me/player/' + endpoint, {
          method: method,
          headers: { Authorization: 'Bearer ' + token }
        });
        if (res.status === 403) {
          emit({
            connected: true,
            playing: lastTrack ? lastTrack.isPlaying : false,
            track: lastTrack,
            error: 'Playback controls require Spotify Premium.'
          });
          return false;
        }
        setTimeout(pollNowPlaying, 350);
        return res.ok || res.status === 204;
      } catch (err) {
        return false;
      }
    }

    function togglePlay() {
      const isPlaying = lastTrack ? lastTrack.isPlaying : false;
      if (isPlaying) {
        if (lastTrack) {
          lastTrack.isPlaying = false;
          lastTrack.progressMs += Math.max(0, performance.now() - lastTrack.fetchedAt);
          lastTrack.fetchedAt = performance.now();
          emit({ connected: true, playing: false, track: lastTrack, error: null });
        }
        return sendPlayerCommand('PUT', 'pause');
      }
      if (lastTrack) {
        lastTrack.isPlaying = true;
        lastTrack.fetchedAt = performance.now();
        emit({ connected: true, playing: true, track: lastTrack, error: null });
      }
      return sendPlayerCommand('PUT', 'play');
    }

    function nextTrack() {
      return sendPlayerCommand('POST', 'next');
    }

    function prevTrack() {
      return sendPlayerCommand('POST', 'previous');
    }

    function disconnect() {
      stopPolling();
      clearTokens();
      emit({ connected: false, playing: false, track: null, error: null });
    }

    async function init() {
      const params = new URLSearchParams(window.location.search);
      const urlClientId = params.get('spotify_client_id');
      if (urlClientId) {
        setClientId(urlClientId);
        params.delete('spotify_client_id');
        const nextQuery = params.toString();
        window.history.replaceState({}, document.title, window.location.pathname + (nextQuery ? '?' + nextQuery : ''));
      }
      const code = params.get('code');
      const returnedState = params.get('state');
      const authError = params.get('error');

      if (authError) {
        window.history.replaceState({}, document.title, window.location.pathname);
        emit({ connected: false, playing: false, track: null, error: 'Spotify authorization cancelled.' });
        return;
      }

      if (code) {
        const expectedState = storageGet(STORAGE_KEYS.state);
        window.history.replaceState({}, document.title, window.location.pathname);
        if (expectedState && returnedState && expectedState !== returnedState) {
          emit({ connected: false, playing: false, track: null, error: 'Spotify state mismatch. Retry.' });
          return;
        }
        try {
          await exchangeCode(code);
          startPolling();
        } catch (err) {
          emit({ connected: false, playing: false, track: null, error: err.message });
        }
        return;
      }

      const existing = storageGet(STORAGE_KEYS.accessToken);
      const existingRefresh = storageGet(STORAGE_KEYS.refreshToken);
      if (existing || existingRefresh) {
        connected = true;
        startPolling();
      } else {
        emit({ connected: false, playing: false, track: null, error: null });
      }
    }

    return {
      init: init,
      connect: connect,
      disconnect: disconnect,
      pollNowPlaying: pollNowPlaying,
      togglePlay: togglePlay,
      nextTrack: nextTrack,
      prevTrack: prevTrack,
      getClientId: getClientId,
      setClientId: setClientId,
      clearClientId: clearClientId,
      getRedirectUri: getRedirectUri,
      isLocalhostWarning: isLocalhostWarning,
      isConnected: function () { return connected; },
      getLastTrack: function () { return lastTrack; }
    };
  }

  // ===========================
  // Album Art Color Extraction
  // ===========================
  function rgbToHsl(r, g, b) {
    const rn = r / 255;
    const gn = g / 255;
    const bn = b / 255;
    const max = Math.max(rn, gn, bn);
    const min = Math.min(rn, gn, bn);
    const l = (max + min) * 0.5;
    let h = 0;
    let s = 0;
    if (max !== min) {
      const d = max - min;
      s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
      if (max === rn) h = ((gn - bn) / d + (gn < bn ? 6 : 0)) / 6;
      else if (max === gn) h = ((bn - rn) / d + 2) / 6;
      else h = ((rn - gn) / d + 4) / 6;
    }
    return { h: h, s: s, l: l };
  }

  function hslToRgb(h, s, l) {
    const hue = ((h % 1) + 1) % 1;
    const sat = Math.max(0, Math.min(1, s));
    const lig = Math.max(0, Math.min(1, l));
    if (sat === 0) {
      const v = Math.round(lig * 255);
      return { r: v, g: v, b: v };
    }
    const q = lig < 0.5 ? lig * (1 + sat) : lig + sat - lig * sat;
    const p = 2 * lig - q;
    const hue2rgb = function (t) {
      let tt = t;
      if (tt < 0) tt += 1;
      if (tt > 1) tt -= 1;
      if (tt < 1 / 6) return p + (q - p) * 6 * tt;
      if (tt < 1 / 2) return q;
      if (tt < 2 / 3) return p + (q - p) * (2 / 3 - tt) * 6;
      return p;
    };
    return {
      r: Math.round(hue2rgb(hue + 1 / 3) * 255),
      g: Math.round(hue2rgb(hue) * 255),
      b: Math.round(hue2rgb(hue - 1 / 3) * 255)
    };
  }

  function rgbToHex(r, g, b) {
    const toHex = function (v) {
      const s = Math.max(0, Math.min(255, Math.round(v))).toString(16);
      return s.length < 2 ? '0' + s : s;
    };
    return '#' + toHex(r) + toHex(g) + toHex(b);
  }

  function relativeLuminance(r, g, b) {
    const chan = function (c) {
      const s = c / 255;
      return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
    };
    return 0.2126 * chan(r) + 0.7152 * chan(g) + 0.0722 * chan(b);
  }

  function contrastRatio(rgbA, rgbB) {
    const lA = relativeLuminance(rgbA.r, rgbA.g, rgbA.b);
    const lB = relativeLuminance(rgbB.r, rgbB.g, rgbB.b);
    return (Math.max(lA, lB) + 0.05) / (Math.min(lA, lB) + 0.05);
  }

  function hueDistance(h1, h2) {
    const rawDiff = Math.abs(h1 - h2);
    return Math.min(rawDiff, 1 - rawDiff) * 2; // [0..1]
  }

  function liftForContrast(rgb, plateRgb, minContrast, minLum) {
    const hsl = rgbToHsl(rgb.r, rgb.g, rgb.b);
    let s = hsl.s;
    let l = hsl.l;
    let out = { r: rgb.r, g: rgb.g, b: rgb.b };
    let guard = 0;
    while ((contrastRatio(out, plateRgb) < minContrast || (minLum > 0 && relativeLuminance(out.r, out.g, out.b) < minLum)) && l < 0.92 && guard < 20) {
      l = Math.min(0.92, l + 0.04);
      s = Math.min(0.92, s);
      out = hslToRgb(hsl.h, s, l);
      guard++;
    }
    return out;
  }

  function downsampleAreaRgb(rgbaBytes, srcW, srcH, dstSize) {
    const out = new Uint8Array(dstSize * dstSize * 3);
    const scaleX = srcW / dstSize;
    const scaleY = srcH / dstSize;

    for (let gy = 0; gy < dstSize; gy++) {
      const y0 = Math.floor(gy * scaleY);
      const y1 = Math.max(y0 + 1, Math.min(srcH, Math.ceil((gy + 1) * scaleY)));
      for (let gx = 0; gx < dstSize; gx++) {
        const x0 = Math.floor(gx * scaleX);
        const x1 = Math.max(x0 + 1, Math.min(srcW, Math.ceil((gx + 1) * scaleX)));
        let rSum = 0;
        let gSum = 0;
        let bSum = 0;
        let wSum = 0;
        for (let y = y0; y < y1; y++) {
          const row = y * srcW;
          for (let x = x0; x < x1; x++) {
            const p4 = (row + x) * 4;
            const a = rgbaBytes[p4 + 3];
            if (a <= 16) continue;
            const w = a / 255;
            rSum += rgbaBytes[p4] * w;
            gSum += rgbaBytes[p4 + 1] * w;
            bSum += rgbaBytes[p4 + 2] * w;
            wSum += w;
          }
        }
        const o3 = (gy * dstSize + gx) * 3;
        if (wSum > 0) {
          out[o3] = Math.round(rSum / wSum);
          out[o3 + 1] = Math.round(gSum / wSum);
          out[o3 + 2] = Math.round(bSum / wSum);
        } else {
          out[o3] = 20;
          out[o3 + 1] = 24;
          out[o3 + 2] = 32;
        }
      }
    }
    return out;
  }

  function blurGrid3x3(src, size, passes) {
    let cur = new Uint8Array(src);
    let next = new Uint8Array(src.length);
    for (let p = 0; p < passes; p++) {
      // Horizontal pass
      for (let y = 0; y < size; y++) {
        const row = y * size;
        for (let x = 0; x < size; x++) {
          const xl = x > 0 ? x - 1 : 0;
          const xr = x < size - 1 ? x + 1 : size - 1;
          const iL = (row + xl) * 3;
          const iC = (row + x) * 3;
          const iR = (row + xr) * 3;
          next[iC] = Math.round((cur[iL] + cur[iC] + cur[iR]) / 3);
          next[iC + 1] = Math.round((cur[iL + 1] + cur[iC + 1] + cur[iR + 1]) / 3);
          next[iC + 2] = Math.round((cur[iL + 2] + cur[iC + 2] + cur[iR + 2]) / 3);
        }
      }
      // Vertical pass
      for (let y = 0; y < size; y++) {
        const yu = y > 0 ? y - 1 : 0;
        const yd = y < size - 1 ? y + 1 : size - 1;
        for (let x = 0; x < size; x++) {
          const iU = (yu * size + x) * 3;
          const iC = (y * size + x) * 3;
          const iD = (yd * size + x) * 3;
          cur[iC] = Math.round((next[iU] + next[iC] + next[iD]) / 3);
          cur[iC + 1] = Math.round((next[iU + 1] + next[iC + 1] + next[iD + 1]) / 3);
          cur[iC + 2] = Math.round((next[iU + 2] + next[iC + 2] + next[iD + 2]) / 3);
        }
      }
    }
    return cur;
  }

  function buildSpatialGrids(rgbaBytes, width, height) {
    const artGridSize = 32;
    const washGridSize = 16;

    const rawArt = downsampleAreaRgb(rgbaBytes, width, height, artGridSize);
    const artGrid = new Uint8Array(rawArt.length);
    const brightArtGrid = new Uint8Array(rawArt.length);

    for (let i = 0; i < rawArt.length; i += 3) {
      const r = rawArt[i];
      const g = rawArt[i + 1];
      const b = rawArt[i + 2];
      const lum = relativeLuminance(r, g, b);

      // Gentle dark-floor lift so dark artwork stays visible in SHATTER
      if (lum < 0.10) {
        const lift = (0.10 - lum) * 2.2; // 0..0.22
        artGrid[i] = Math.min(255, Math.round(r + (34 - r) * Math.min(1, lift * 3.5)));
        artGrid[i + 1] = Math.min(255, Math.round(g + (36 - g) * Math.min(1, lift * 3.5)));
        artGrid[i + 2] = Math.min(255, Math.round(b + (42 - b) * Math.min(1, lift * 3.5)));
      } else {
        artGrid[i] = r;
        artGrid[i + 1] = g;
        artGrid[i + 2] = b;
      }

      // Contrast-lifted spatial grid so every region pops clearly as sand
      const hsl = rgbToHsl(r, g, b);
      const bSat = hsl.s < 0.06 ? hsl.s : Math.min(0.95, hsl.s * 1.25);
      const bLig = Math.max(0.38, Math.min(0.86, hsl.l * 0.55 + 0.34));
      const bRgb = hslToRgb(hsl.h, bSat, bLig);
      brightArtGrid[i] = bRgb.r;
      brightArtGrid[i + 1] = bRgb.g;
      brightArtGrid[i + 2] = bRgb.b;
    }

    const rawWash = downsampleAreaRgb(rgbaBytes, width, height, washGridSize);
    const blurredWash = blurGrid3x3(rawWash, washGridSize, 2);
    const plateWashGrid = new Uint8Array(blurredWash.length);

    for (let i = 0; i < blurredWash.length; i += 3) {
      const hsl = rgbToHsl(blurredWash[i], blurredWash[i + 1], blurredWash[i + 2]);
      const wSat = hsl.s < 0.06 ? hsl.s * 0.5 : Math.max(0.12, Math.min(0.68, hsl.s * 0.95));
      const wLig = 0.06 + hsl.l * 0.16; // [0.06..0.22]
      const wRgb = hslToRgb(hsl.h, wSat, wLig);
      plateWashGrid[i] = wRgb.r;
      plateWashGrid[i + 1] = wRgb.g;
      plateWashGrid[i + 2] = wRgb.b;
    }

    return {
      artGridSize: artGridSize,
      washGridSize: washGridSize,
      artGrid: artGrid,
      brightArtGrid: brightArtGrid,
      plateWashGrid: plateWashGrid
    };
  }

  function makeDefaultPalette() {
    const plateRgb = { r: 25, g: 30, b: 39 };
    const sandRgb = { r: 242, g: 229, b: 204 };
    const deepRgb = { r: 12, g: 16, b: 24 };
    const midRgb = { r: 84, g: 132, b: 168 };
    const accent2Rgb = { r: 124, g: 212, b: 224 };
    const hotRgb = { r: 255, g: 220, b: 162 };
    const hotWhiteRgb = { r: 255, g: 243, b: 222 };
    const artGridSize = 32;
    const washGridSize = 16;
    const artGrid = new Uint8Array(artGridSize * artGridSize * 3);
    const brightArtGrid = new Uint8Array(artGridSize * artGridSize * 3);
    const plateWashGrid = new Uint8Array(washGridSize * washGridSize * 3);
    for (let i = 0; i < artGrid.length; i += 3) {
      artGrid[i] = sandRgb.r;
      artGrid[i + 1] = sandRgb.g;
      artGrid[i + 2] = sandRgb.b;
      brightArtGrid[i] = sandRgb.r;
      brightArtGrid[i + 1] = sandRgb.g;
      brightArtGrid[i + 2] = sandRgb.b;
    }
    for (let i = 0; i < plateWashGrid.length; i += 3) {
      plateWashGrid[i] = plateRgb.r;
      plateWashGrid[i + 1] = plateRgb.g;
      plateWashGrid[i + 2] = plateRgb.b;
    }
    return {
      plateHex: '#191e27',
      sandHex: '#f2e5cc',
      deepHex: rgbToHex(deepRgb.r, deepRgb.g, deepRgb.b),
      midHex: rgbToHex(midRgb.r, midRgb.g, midRgb.b),
      accent2Hex: rgbToHex(accent2Rgb.r, accent2Rgb.g, accent2Rgb.b),
      hotHex: rgbToHex(hotRgb.r, hotRgb.g, hotRgb.b),
      plateRgb: plateRgb,
      sandRgb: sandRgb,
      deepRgb: deepRgb,
      midRgb: midRgb,
      accent2Rgb: accent2Rgb,
      hotRgb: hotRgb,
      wavePosRgb: sandRgb,
      waveNegRgb: accent2Rgb,
      sandStops: [
        { r: sandRgb.r, g: sandRgb.g, b: sandRgb.b, hex: '#f2e5cc', weight: 0.34 },
        { r: accent2Rgb.r, g: accent2Rgb.g, b: accent2Rgb.b, hex: rgbToHex(accent2Rgb.r, accent2Rgb.g, accent2Rgb.b), weight: 0.26 },
        { r: midRgb.r, g: midRgb.g, b: midRgb.b, hex: rgbToHex(midRgb.r, midRgb.g, midRgb.b), weight: 0.22 },
        { r: hotRgb.r, g: hotRgb.g, b: hotRgb.b, hex: rgbToHex(hotRgb.r, hotRgb.g, hotRgb.b), weight: 0.18 }
      ],
      thermalStops: [
        [0.00, 0, 0, 0],
        [0.16, deepRgb.r, deepRgb.g, deepRgb.b],
        [0.38, midRgb.r, midRgb.g, midRgb.b],
        [0.62, accent2Rgb.r, accent2Rgb.g, accent2Rgb.b],
        [0.84, sandRgb.r, sandRgb.g, sandRgb.b],
        [1.00, hotWhiteRgb.r, hotWhiteRgb.g, hotWhiteRgb.b]
      ],
      artGridSize: artGridSize,
      washGridSize: washGridSize,
      artGrid: artGrid,
      brightArtGrid: brightArtGrid,
      plateWashGrid: plateWashGrid
    };
  }

  function extractPaletteFromPixels(rgbaBytes, width, height) {
    const totalPixels = Math.max(1, width * height);
    const counts = new Uint32Array(4096);
    const sumR = new Uint32Array(4096);
    const sumG = new Uint32Array(4096);
    const sumB = new Uint32Array(4096);

    let validPixels = 0;
    const len = rgbaBytes.length;
    for (let i = 0; i + 3 < len; i += 4) {
      if (rgbaBytes[i + 3] <= 128) continue;
      const r = rgbaBytes[i];
      const g = rgbaBytes[i + 1];
      const b = rgbaBytes[i + 2];
      const key = ((r >> 4) << 8) | ((g >> 4) << 4) | (b >> 4);
      counts[key]++;
      sumR[key] += r;
      sumG[key] += g;
      sumB[key] += b;
      validPixels++;
    }

    if (validPixels === 0) {
      return makeDefaultPalette();
    }

    const buckets = [];
    for (let k = 0; k < 4096; k++) {
      const c = counts[k];
      if (c === 0) continue;
      const r = sumR[k] / c;
      const g = sumG[k] / c;
      const b = sumB[k] / c;
      const hsl = rgbToHsl(r, g, b);
      buckets.push({ count: c, r: r, g: g, b: b, h: hsl.h, s: hsl.s, l: hsl.l });
    }
    buckets.sort(function (a, b) { return b.count - a.count; });
    const top = buckets.slice(0, 32);

    // Dominant cluster for plate base (prefer strong area weight + mild non-muddy saturation)
    const minPlateCount = Math.max(2, validPixels * 0.01);
    let dom = top[0];
    let bestDomScore = -1;
    for (let i = 0; i < top.length; i++) {
      const c = top[i];
      if (c.count < minPlateCount) continue;
      const area = c.count / validPixels;
      const satBonus = 1 + Math.min(0.35, c.s * 0.45);
      // Avoid picking pure blown-out white background as plate when rich hues exist
      const whitePenalty = c.l > 0.92 && c.s < 0.12 ? 0.52 : 1;
      const score = area * satBonus * whitePenalty;
      if (score > bestDomScore) {
        bestDomScore = score;
        dom = c;
      }
    }

    // Refine dominant hue into a rich anodized dark plate finish
    let plateRgb;
    if (dom.s < 0.08) {
      const plateL = Math.max(0.09, Math.min(0.16, dom.l * 0.25 + 0.09));
      plateRgb = hslToRgb(dom.h, 0.05, plateL);
    } else {
      const plateL = Math.max(0.09, Math.min(0.24, dom.l * 0.45 + 0.08));
      const plateS = Math.min(0.62, Math.max(0.22, dom.s * 0.9));
      plateRgb = hslToRgb(dom.h, plateS, plateL);
    }
    const plateHsl = rgbToHsl(plateRgb.r, plateRgb.g, plateRgb.b);

    // Vibrant contrasting accent for sand / kinetic moving color
    const minAccentCount = Math.max(4, totalPixels * 0.004);
    let bestAccent = null;
    let bestAccentScore = -1;
    for (let i = 0; i < top.length; i++) {
      const c = top[i];
      if (c.count < minAccentCount) continue;
      if (c.s < 0.14) continue;
      const hDist = hueDistance(c.h, plateHsl.h);
      const area = c.count / validPixels;
      const areaWeight = Math.min(1, Math.pow(area / 0.06, 0.38));
      const score = (0.35 + hDist * 0.95) * (0.4 + c.s * 1.1) * (0.55 + areaWeight * 0.45);
      if (score > bestAccentScore) {
        bestAccentScore = score;
        bestAccent = c;
      }
    }

    let sandRgb;
    if (!bestAccent) {
      // Monochrome cover -> crisp luminous warm-white/silver
      sandRgb = { r: 232, g: 237, b: 245 };
    } else {
      const sandS = Math.max(0.45, Math.min(0.92, bestAccent.s));
      let sandL = Math.max(0.66, Math.min(0.82, bestAccent.l * 0.4 + 0.52));
      sandRgb = hslToRgb(bestAccent.h, sandS, sandL);
      // Guarantee bright luminous sand & strong contrast across red/blue hues too
      const pLum = relativeLuminance(plateRgb.r, plateRgb.g, plateRgb.b);
      let sLum = relativeLuminance(sandRgb.r, sandRgb.g, sandRgb.b);
      let contrast = (Math.max(pLum, sLum) + 0.05) / (Math.min(pLum, sLum) + 0.05);
      while ((sLum < 0.43 || contrast < 4.5) && sandL < 0.9) {
        sandL += 0.04;
        sandRgb = hslToRgb(bestAccent.h, Math.min(0.88, sandS), sandL);
        sLum = relativeLuminance(sandRgb.r, sandRgb.g, sandRgb.b);
        contrast = (Math.max(pLum, sLum) + 0.05) / (Math.min(pLum, sLum) + 0.05);
      }
    }
    const sandHsl = rgbToHsl(sandRgb.r, sandRgb.g, sandRgb.b);

    // 1. Deep shadow stop (rich dark tint preserving hue if chromatic)
    let darkestCandidate = dom;
    let lowestL = dom.l;
    for (let i = 0; i < top.length; i++) {
      const c = top[i];
      if (c.count < Math.max(2, validPixels * 0.008)) continue;
      if (c.l < lowestL) {
        lowestL = c.l;
        darkestCandidate = c;
      }
    }
    const deepRgb = hslToRgb(
      darkestCandidate.s >= 0.08 ? darkestCandidate.h : plateHsl.h,
      darkestCandidate.s >= 0.08 ? Math.min(0.55, Math.max(0.22, darkestCandidate.s * 0.8)) : 0.06,
      Math.max(0.05, Math.min(0.12, lowestL * 0.4 + 0.05))
    );

    // 2. Mid stop: strongest distinct chromatic cluster separated from plateHsl
    let midCandidate = null;
    let bestMidScore = -1;
    for (let i = 0; i < top.length; i++) {
      const c = top[i];
      if (c.count < minAccentCount) continue;
      if (c.s < 0.14) continue;
      const hDistPlate = hueDistance(c.h, plateHsl.h);
      if (hDistPlate < 0.14) continue;
      const area = c.count / validPixels;
      const midBonus = 1 - Math.min(1, Math.abs(c.l - 0.5) * 1.4);
      const score = Math.pow(area, 0.35) * (0.4 + c.s) * (0.6 + midBonus * 0.4) * (0.6 + hDistPlate * 0.4);
      if (score > bestMidScore) {
        bestMidScore = score;
        midCandidate = c;
      }
    }
    let midRgb;
    let midCount = validPixels * 0.2;
    if (!bestAccent) {
      midRgb = { r: 132, g: 136, b: 144 };
    } else if (midCandidate) {
      midRgb = hslToRgb(
        midCandidate.h,
        Math.max(0.38, Math.min(0.82, midCandidate.s)),
        Math.max(0.42, Math.min(0.58, midCandidate.l))
      );
      midCount = midCandidate.count;
    } else {
      midRgb = hslToRgb(dom.h, Math.max(0.38, Math.min(0.75, dom.s + 0.18)), 0.48);
    }

    // 3. Secondary bright accent distinct from sandRgb
    let accent2Candidate = null;
    let bestAccent2Score = -1;
    for (let i = 0; i < top.length; i++) {
      const c = top[i];
      if (c.count < minAccentCount) continue;
      if (c.l < 0.10 || (c.l > 0.96 && c.s < 0.08)) continue;
      if (c.s < 0.12) continue;
      const hDistSand = hueDistance(c.h, sandHsl.h);
      if (hDistSand < 0.16) continue;
      const area = c.count / validPixels;
      const score = (0.3 + hDistSand * 0.9) * (0.35 + c.s * 1.05) * Math.min(1, Math.pow(area / 0.05, 0.35));
      if (score > bestAccent2Score) {
        bestAccent2Score = score;
        accent2Candidate = c;
      }
    }
    let accent2Rgb;
    let accent2Count = validPixels * 0.22;
    if (!bestAccent) {
      accent2Rgb = { r: 176, g: 181, b: 190 };
    } else if (accent2Candidate) {
      accent2Rgb = hslToRgb(
        accent2Candidate.h,
        Math.max(0.42, Math.min(0.90, accent2Candidate.s)),
        Math.max(0.58, Math.min(0.80, accent2Candidate.l * 0.45 + 0.44))
      );
      accent2Count = accent2Candidate.count;
    } else {
      accent2Rgb = hslToRgb((sandHsl.h + 0.09) % 1, Math.max(0.48, sandHsl.s * 0.9), 0.68);
    }
    accent2Rgb = liftForContrast(accent2Rgb, plateRgb, 3.8, 0);

    // 4. Hot peak stop (prefer distinct hue/luminance highlight from the cover itself)
    let hotCandidate = null;
    let bestHotScore = -1;
    const accent2Hsl = rgbToHsl(accent2Rgb.r, accent2Rgb.g, accent2Rgb.b);
    for (let i = 0; i < top.length; i++) {
      const c = top[i];
      if (c.count < Math.max(2, totalPixels * 0.004)) continue;
      if (c.l < 0.22) continue;
      const distinctBoost = (hueDistance(c.h, sandHsl.h) > 0.06 && hueDistance(c.h, accent2Hsl.h) > 0.06) ? 1.45 : 0.7;
      const score = (0.35 + c.s * 0.85) * Math.pow(Math.max(0.15, c.l), 0.75) * distinctBoost;
      if (score > bestHotScore) {
        bestHotScore = score;
        hotCandidate = c;
      }
    }
    let hotRgb;
    let hotCount = validPixels * 0.14;
    if (!bestAccent) {
      hotRgb = { r: 246, g: 248, b: 252 };
    } else if (hotCandidate) {
      hotRgb = hslToRgb(
        hotCandidate.h,
        hotCandidate.s < 0.25 ? hotCandidate.s : Math.max(0.50, Math.min(0.95, hotCandidate.s * 1.02)),
        Math.max(0.76, Math.min(0.90, hotCandidate.l * 0.35 + 0.58))
      );
      hotCount = hotCandidate.count;
    } else {
      hotRgb = hslToRgb(sandHsl.h, Math.max(0.60, Math.min(0.95, sandHsl.s)), 0.84);
    }

    // Build 4 distinct readable sandStops for SORTED MIX
    const midLift = liftForContrast(midRgb, plateRgb, 3.4, 0);
    const hotLift = liftForContrast(hotRgb, plateRgb, 3.4, 0);
    const rawStops = [
      { rgb: sandRgb, count: bestAccent ? bestAccent.count : validPixels * 0.34 },
      { rgb: accent2Rgb, count: accent2Count },
      { rgb: midLift, count: midCount },
      { rgb: hotLift, count: hotCount }
    ];

    // Spread near-duplicate stops slightly by hue/luminance so all 4 look distinct
    const pickedHsl = [];
    for (let i = 0; i < rawStops.length; i++) {
      let rgb = rawStops[i].rgb;
      let hsl = rgbToHsl(rgb.r, rgb.g, rgb.b);
      let tooClose = false;
      for (let j = 0; j < pickedHsl.length; j++) {
        const p = pickedHsl[j];
        const hd = hueDistance(hsl.h, p.h);
        const ld = Math.abs(hsl.l - p.l);
        if (hd < 0.07 && ld < 0.10) {
          tooClose = true;
          break;
        }
      }
      if (tooClose) {
        if (!bestAccent || hsl.s < 0.08 || hsl.l > 0.90) {
          const nextL = Math.max(0.36, Math.min(0.94, hsl.l + (i % 2 === 0 ? -0.18 : 0.12)));
          rgb = liftForContrast(hslToRgb(hsl.h, 0.03, nextL), plateRgb, 3.4, 0);
        } else {
          const nextL = hsl.l > 0.72 ? Math.max(0.46, hsl.l - 0.16) : Math.min(0.88, hsl.l + 0.14);
          const nextH = (hsl.h + (i % 2 === 0 ? 0.07 : -0.07) + 1) % 1;
          rgb = liftForContrast(hslToRgb(nextH, hsl.s, nextL), plateRgb, 3.4, 0);
        }
        hsl = rgbToHsl(rgb.r, rgb.g, rgb.b);
      }
      pickedHsl.push(hsl);
      rawStops[i].rgb = rgb;
    }

    // Normalize weights with a 0.12 minimum share per stop and exact sum === 1.0
    const countSum = rawStops.reduce(function (acc, s) { return acc + Math.max(1, s.count); }, 0);
    const minW = 0.12;
    const remPool = 1 - minW * rawStops.length; // 0.52
    const weights = rawStops.map(function (s) {
      return minW + (Math.max(1, s.count) / countSum) * remPool;
    });
    const wSum = weights.reduce(function (a, b) { return a + b; }, 0);
    const sandStops = rawStops.map(function (s, idx) {
      return {
        r: s.rgb.r,
        g: s.rgb.g,
        b: s.rgb.b,
        hex: rgbToHex(s.rgb.r, s.rgb.g, s.rgb.b),
        weight: weights[idx] / wSum
      };
    });

    const hotWhiteRgb = {
      r: Math.round(hotRgb.r + (255 - hotRgb.r) * 0.65),
      g: Math.round(hotRgb.g + (255 - hotRgb.g) * 0.65),
      b: Math.round(hotRgb.b + (255 - hotRgb.b) * 0.65)
    };

    const thermalStops = [
      [0.00, 0, 0, 0],
      [0.16, deepRgb.r, deepRgb.g, deepRgb.b],
      [0.38, midRgb.r, midRgb.g, midRgb.b],
      [0.62, accent2Rgb.r, accent2Rgb.g, accent2Rgb.b],
      [0.84, sandRgb.r, sandRgb.g, sandRgb.b],
      [1.00, hotWhiteRgb.r, hotWhiteRgb.g, hotWhiteRgb.b]
    ];

    const a2Hsl = rgbToHsl(accent2Rgb.r, accent2Rgb.g, accent2Rgb.b);
    const mHsl = rgbToHsl(midRgb.r, midRgb.g, midRgb.b);
    const waveNegRgb = hueDistance(a2Hsl.h, sandHsl.h) >= hueDistance(mHsl.h, sandHsl.h) ? accent2Rgb : midRgb;

    const grids = buildSpatialGrids(rgbaBytes, width, height);

    return {
      plateHex: rgbToHex(plateRgb.r, plateRgb.g, plateRgb.b),
      sandHex: rgbToHex(sandRgb.r, sandRgb.g, sandRgb.b),
      deepHex: rgbToHex(deepRgb.r, deepRgb.g, deepRgb.b),
      midHex: rgbToHex(midRgb.r, midRgb.g, midRgb.b),
      accent2Hex: rgbToHex(accent2Rgb.r, accent2Rgb.g, accent2Rgb.b),
      hotHex: rgbToHex(hotRgb.r, hotRgb.g, hotRgb.b),
      plateRgb: plateRgb,
      sandRgb: sandRgb,
      deepRgb: deepRgb,
      midRgb: midRgb,
      accent2Rgb: accent2Rgb,
      hotRgb: hotRgb,
      wavePosRgb: sandRgb,
      waveNegRgb: waveNegRgb,
      sandStops: sandStops,
      thermalStops: thermalStops,
      artGridSize: grids.artGridSize,
      washGridSize: grids.washGridSize,
      artGrid: grids.artGrid,
      brightArtGrid: grids.brightArtGrid,
      plateWashGrid: grids.plateWashGrid
    };
  }

  function extractColorsFromImageUrl(url) {
    return new Promise(function (resolve, reject) {
      if (!url) {
        reject(new Error('No album art URL available.'));
        return;
      }
      const img = new Image();
      if (url.indexOf('blob:') !== 0 && url.indexOf('data:') !== 0) {
        img.crossOrigin = 'anonymous';
      }
      img.onload = function () {
        try {
          const size = 64;
          const off = document.createElement('canvas');
          off.width = size;
          off.height = size;
          const oCtx = off.getContext('2d', { willReadFrequently: true });
          oCtx.drawImage(img, 0, 0, size, size);
          const data = oCtx.getImageData(0, 0, size, size).data;
          resolve(extractPaletteFromPixels(data, size, size));
        } catch (err) {
          reject(new Error('Cover art blocked by CORS.'));
        }
      };
      img.onerror = function () {
        reject(new Error('Failed to load album art for color extraction.'));
      };
      img.src = url;
    });
  }

  window.Chladni = window.Chladni || {};
  window.Chladni.Spotify = {
    createSpotifyClient: createSpotifyClient,
    parseAudioFileMetadata: parseAudioFileMetadata,
    parseId3v2Buffer: parseId3v2Buffer,
    extractPaletteFromPixels: extractPaletteFromPixels,
    extractColorsFromImageUrl: extractColorsFromImageUrl
  };
})();
