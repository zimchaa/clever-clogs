export const canRecord = () => !!(window.isSecureContext && navigator.mediaDevices?.getUserMedia && window.MediaRecorder);
export async function shrink(file, max = 1000) {
  const url = URL.createObjectURL(file); const img = new Image(); img.src = url;
  try { await img.decode(); } finally { setTimeout(() => URL.revokeObjectURL(url), 5000); }
  const k = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight)); const c = document.createElement('canvas');
  c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
  return { data: c.toDataURL('image/jpeg', 0.82), rgb: middle(c) };
}
export async function squareFace(file) {
  const { data } = await shrink(file, 900); const img = new Image(); img.src = data; await img.decode();
  const s = Math.min(img.width, img.height), c = document.createElement('canvas'); c.width = c.height = 320;
  c.getContext('2d').drawImage(img, (img.width - s) / 2, (img.height - s) / 2.4, s, s, 0, 0, 320, 320); return c.toDataURL('image/jpeg', 0.85);
}
function middle(c) { // average colour of the central patch
  const s = Math.max(4, Math.round(Math.min(c.width, c.height) * 0.22)); const d = c.getContext('2d').getImageData((c.width - s) / 2, (c.height - s) / 2, s, s).data; const t = [0, 0, 0];
  for (let i = 0; i < d.length; i += 4) for (let j = 0; j < 3; j++) t[j] += d[i + j]; return t.map((x) => Math.round(x / (d.length / 4)));
}
/** Records up to `ms`, and always hands back a small mono WAV because every TV browser can play one. */
export async function record(ms, onStop) {
  const stream = await navigator.mediaDevices.getUserMedia({ audio: true }); const rec = new MediaRecorder(stream); const bits = [];
  rec.ondataavailable = (e) => e.data.size && bits.push(e.data);
  const done = new Promise((r) => { rec.onstop = r; }); rec.start();
  const stop = () => rec.state !== 'inactive' && rec.stop(); const timer = setTimeout(stop, ms);
  const result = done.then(async () => {
    clearTimeout(timer); stream.getTracks().forEach((t) => t.stop()); onStop?.();
    const ac = new (window.AudioContext || window.webkitAudioContext)(); const buf = await ac.decodeAudioData(await new Blob(bits, { type: rec.mimeType }).arrayBuffer()); ac.close();
    const off = new OfflineAudioContext(1, Math.max(1, Math.ceil(Math.min(buf.duration, ms / 1000 + 0.5) * 16000)), 16000); const s = off.createBufferSource(); s.buffer = buf; s.connect(off.destination); s.start();
    return wav((await off.startRendering()).getChannelData(0));
  });
  return { stop, result };
}
function wav(f) {
  let peak = 0.02; for (const x of f) peak = Math.max(peak, Math.abs(x)); const g = 0.92 / peak;
  const v = new DataView(new ArrayBuffer(44 + f.length * 2)), str = (o, s) => [...s].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
  str(0, 'RIFF'); v.setUint32(4, 36 + f.length * 2, true); str(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, 16000, true); v.setUint32(28, 32000, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); str(36, 'data'); v.setUint32(40, f.length * 2, true);
  for (let i = 0; i < f.length; i++) v.setInt16(44 + i * 2, Math.max(-1, Math.min(1, f[i] * g)) * 32767, true);
  let s = ''; const b = new Uint8Array(v.buffer); for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192)); return 'data:audio/wav;base64,' + btoa(s);
}
