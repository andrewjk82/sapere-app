// Every WorkingOutCanvas on screen registers here so the "show me your note" request from the teacher can
// find the notepad the student is actually using: the visible one touched last (else the last one mounted).
const entries = new Set();
let seq = 0;

export const registerLiveCanvas = (entry) => {
  const e = { ...entry, order: ++seq, touchedAt: 0 };
  entries.add(e);
  return {
    touch: () => { e.touchedAt = Date.now(); },
    unregister: () => { entries.delete(e); },
  };
};

const visible = (e) => {
  const el = e.getElement?.();
  if (!el || !el.isConnected) return false;
  const r = el.getBoundingClientRect();
  return r.width > 0 && r.height > 0;
};

export const currentLiveCanvas = () => {
  const list = [...entries].filter(visible);
  list.sort((a, b) => (b.touchedAt - a.touchedAt) || (b.order - a.order));
  return list[0] || null;
};

// A PNG data URL → a JPEG small enough for one Firestore doc (1 MB limit). A long notepad is scaled by height
// too, and shrunk again until it fits — otherwise the write fails and the teacher gets no picture at all.
const MAX_W = 1100;
const MAX_H = 3000;
const MAX_CHARS = 580_000;   // the Firestore rule for live_notes allows < 600000 characters

export const shrinkToJpeg = (dataUrl) => new Promise((resolve, reject) => {
  const img = new Image();
  img.onload = () => {
    let scale = Math.min(1, MAX_W / img.width, MAX_H / img.height);
    let out = '';
    for (let tries = 0; tries < 4; tries += 1, scale *= 0.7) {
      const c = document.createElement('canvas');
      c.width = Math.max(1, Math.round(img.width * scale));
      c.height = Math.max(1, Math.round(img.height * scale));
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#fff';
      ctx.fillRect(0, 0, c.width, c.height);
      ctx.drawImage(img, 0, 0, c.width, c.height);
      out = c.toDataURL('image/jpeg', 0.72);
      c.width = 0; // give the memory back at once (iPad canvas limit)
      if (out.length <= MAX_CHARS) break;
    }
    if (out.length > MAX_CHARS || !out.startsWith('data:image/jpeg')) reject(new Error('note image failed'));
    else resolve(out);
  };
  img.onerror = () => reject(new Error('note image failed'));
  img.src = dataUrl;
});
