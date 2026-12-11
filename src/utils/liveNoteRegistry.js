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

// A PNG data URL → a smaller JPEG (max 1100px wide), so one look at the note stays well under 300 KB.
export const shrinkToJpeg = (dataUrl, maxW = 1100, quality = 0.72) => new Promise((resolve, reject) => {
  const img = new Image();
  img.onload = () => {
    const scale = Math.min(1, maxW / img.width);
    const c = document.createElement('canvas');
    c.width = Math.round(img.width * scale);
    c.height = Math.round(img.height * scale);
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.drawImage(img, 0, 0, c.width, c.height);
    resolve(c.toDataURL('image/jpeg', quality));
  };
  img.onerror = () => reject(new Error('note image failed'));
  img.src = dataUrl;
});
