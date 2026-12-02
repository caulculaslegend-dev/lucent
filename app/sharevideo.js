/* Makes a share-sized copy of a live wallpaper right in the app (an MP4 small enough to upload), so a
   shared page or a community post plays the real moving wallpaper instead of a small still.
   LucentShareVideo.make(url, { maxSec, maxW, maxBytes, onProgress }) -> { blob, mime, ext, w, h, sec }
   LucentShareVideo.poster(url, maxW) -> JPEG Blob of a full-size frame (for when a copy can't be made) */
(function () {
  'use strict';
  const MAX_BYTES = 23 * 1024 * 1024;

  function mp4Mime() {
    if (!window.MediaRecorder) return '';
    return ['video/mp4;codecs=avc1.640028', 'video/mp4;codecs=avc1.4d0028', 'video/mp4;codecs=avc1.42E01E', 'video/mp4;codecs=avc1', 'video/mp4']
      .find((m) => { try { return MediaRecorder.isTypeSupported(m); } catch { return false; } }) || '';
  }

  function load(url) {
    return new Promise((resolve, reject) => {
      const v = document.createElement('video');
      v.muted = true; v.playsInline = true; v.preload = 'auto'; v.loop = false;
      v.style.cssText = 'position:fixed;left:-9999px;top:0;width:2px;height:2px;opacity:0;pointer-events:none';
      const t = setTimeout(() => reject(new Error("The video didn't load")), 20000);
      v.onloadeddata = () => { clearTimeout(t); resolve(v); };
      v.onerror = () => { clearTimeout(t); reject(new Error("This video format can't be read")); };
      v.src = url;
      document.body.appendChild(v);
    });
  }
  const fit = (w, h, maxW) => { const k = Math.min(1, maxW / Math.max(1, w)); return [Math.max(2, Math.round(w * k / 2) * 2), Math.max(2, Math.round(h * k / 2) * 2)]; };
  const seek = (v, t) => new Promise((res) => { const done = () => { v.removeEventListener('seeked', done); res(); }; v.addEventListener('seeked', done); v.currentTime = t; setTimeout(done, 3000); });

  async function poster(url, maxW = 2560) {
    const v = await load(url);
    try {
      await seek(v, Math.min(1.5, (v.duration || 3) * 0.1));
      const [w, h] = fit(v.videoWidth, v.videoHeight, maxW);
      const c = document.createElement('canvas'); c.width = w; c.height = h;
      c.getContext('2d').drawImage(v, 0, 0, w, h);
      return await new Promise((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error('No frame'))), 'image/jpeg', 0.9));
    } finally { v.remove(); }
  }

  async function record(v, { w, h, sec, bps, mime, onProgress }) {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d', { alpha: false });
    const stream = c.captureStream(30);
    const rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: bps });
    const chunks = [];
    rec.ondataavailable = (e) => { if (e.data && e.data.size) chunks.push(e.data); };
    const stopped = new Promise((res) => { rec.onstop = res; });
    await seek(v, 0);
    let raf = 0; let alive = true;
    const draw = () => { if (!alive) return; g.drawImage(v, 0, 0, w, h); if (v.requestVideoFrameCallback) v.requestVideoFrameCallback(draw); else raf = requestAnimationFrame(draw); };
    g.drawImage(v, 0, 0, w, h);
    rec.start(1000);
    await v.play();
    draw();
    const t0 = performance.now();
    await new Promise((res) => {
      const tick = setInterval(() => {
        const done = v.ended || v.currentTime >= sec - 0.04 || (performance.now() - t0) / 1000 > sec + 8;
        if (onProgress) onProgress(Math.min(1, v.currentTime / sec));
        if (done) { clearInterval(tick); res(); }
      }, 100);
    });
    alive = false; cancelAnimationFrame(raf); v.pause();
    rec.stop(); await stopped;
    stream.getTracks().forEach((t) => t.stop());
    return new Blob(chunks, { type: mime.split(';')[0] });
  }

  async function make(url, opts = {}) {
    const mime = mp4Mime();
    if (!mime) throw new Error("This computer can't make MP4 copies");
    const maxBytes = opts.maxBytes || MAX_BYTES; const maxSec = opts.maxSec || 30;
    const v = await load(url);
    try {
      const sec = Math.max(1, Math.min(maxSec, v.duration && isFinite(v.duration) ? v.duration : maxSec));
      let [w, h] = fit(v.videoWidth, v.videoHeight, opts.maxW || 1920);
      // Aim for ~85% of the size limit; sharp enough for 1080p at typical lengths.
      let bps = Math.min(9e6, Math.max(1.5e6, (maxBytes * 8 * 0.85) / sec));
      for (let attempt = 0; attempt < 3; attempt++) {
        const blob = await record(v, { w, h, sec, bps, mime, onProgress: opts.onProgress });
        if (blob.size && blob.size <= maxBytes) return { blob, mime: 'video/mp4', ext: 'mp4', w, h, sec };
        bps *= Math.max(0.4, (maxBytes / Math.max(1, blob.size)) * 0.85);
        if (attempt === 1) [w, h] = fit(w, h, 1280);
      }
      throw new Error('The video is too big to share');
    } finally { v.remove(); }
  }

  window.LucentShareVideo = { make, poster, supported: () => !!mp4Mime(), MAX_BYTES };
})();
