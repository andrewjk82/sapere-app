// Photos, screenshots and scans for notebook pages: decode, shrink, re-encode as JPEG (kept on the device, so small),
// and the scan's perspective correction (four corners → a flat rectangle) with an optional "document" clean-up.
export const IMAGE_MAX_SIDE = 1400;
const QUALITY = 0.8;

export const loadImageEl = (src) => new Promise((resolve, reject) => {
  const img = new Image();
  img.onload = () => resolve(img);
  img.onerror = () => reject(new Error('image-load'));
  img.src = src;
});

export const fileToDataUrl = (file) => new Promise((resolve, reject) => {
  const r = new FileReader();
  r.onload = () => resolve(String(r.result));
  r.onerror = () => reject(new Error('file-read'));
  r.readAsDataURL(file);
});

const toJpeg = (canvas) => ({ src: canvas.toDataURL('image/jpeg', QUALITY), ar: canvas.height / canvas.width });

/** Any image file / data URL → { src: JPEG data URL (≤ IMAGE_MAX_SIDE), ar: height / width }. */
export const prepareImage = async (input, maxSide = IMAGE_MAX_SIDE) => {
  const src = typeof input === 'string' ? input : await fileToDataUrl(input);
  const img = await loadImageEl(src);
  const w0 = img.naturalWidth || 1;
  const h0 = img.naturalHeight || 1;
  const k = Math.min(1, maxSide / Math.max(w0, h0));
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w0 * k));
  c.height = Math.max(1, Math.round(h0 * k));
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.drawImage(img, 0, 0, c.width, c.height);
  return toJpeg(c);
};

// ---- scan: homography from the output rectangle to the photo's quadrilateral -------------------
// Solve the 8 unknowns of H (h33 = 1) mapping (x, y) → (u, v) for 4 point pairs (Gaussian elimination).
const homography = (from, to) => {
  const A = []; const b = [];
  for (let i = 0; i < 4; i++) {
    const [x, y] = from[i]; const [u, v] = to[i];
    A.push([x, y, 1, 0, 0, 0, -u * x, -u * y]); b.push(u);
    A.push([0, 0, 0, x, y, 1, -v * x, -v * y]); b.push(v);
  }
  const n = 8;
  for (let c = 0; c < n; c++) {
    let p = c;
    for (let r = c + 1; r < n; r++) if (Math.abs(A[r][c]) > Math.abs(A[p][c])) p = r;
    [A[c], A[p]] = [A[p], A[c]]; [b[c], b[p]] = [b[p], b[c]];
    const d = A[c][c] || 1e-12;
    for (let r = 0; r < n; r++) {
      if (r === c) continue;
      const f = A[r][c] / d;
      if (!f) continue;
      for (let k = c; k < n; k++) A[r][k] -= f * A[c][k];
      b[r] -= f * b[c];
    }
  }
  return b.map((v, i) => v / A[i][i]);
};

const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);

/**
 * Flatten the part of `img` inside `quad` (four [x, y] points in image pixels: top-left, top-right, bottom-right,
 * bottom-left) into a rectangle. mode 'document' = greyscale with a whitened background and darker ink; 'photo' = as is.
 */
export const warpScan = (img, quad, mode = 'document', maxSide = IMAGE_MAX_SIDE) => {
  const [tl, tr, br, bl] = quad;
  let W = Math.max(dist(tl, tr), dist(bl, br));
  let H = Math.max(dist(tl, bl), dist(tr, br));
  const k = Math.min(1, maxSide / Math.max(W, H));
  W = Math.max(2, Math.round(W * k)); H = Math.max(2, Math.round(H * k));

  const sc = document.createElement('canvas');
  sc.width = img.naturalWidth; sc.height = img.naturalHeight;
  const sctx = sc.getContext('2d');
  sctx.drawImage(img, 0, 0);
  const src = sctx.getImageData(0, 0, sc.width, sc.height).data;
  const sw = sc.width; const sh = sc.height;

  const h = homography([[0, 0], [W, 0], [W, H], [0, H]], [tl, tr, br, bl]);
  const out = document.createElement('canvas');
  out.width = W; out.height = H;
  const octx = out.getContext('2d');
  const od = octx.createImageData(W, H);
  const d = od.data;
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const den = h[6] * x + h[7] * y + 1;
      const u = (h[0] * x + h[1] * y + h[2]) / den;
      const v = (h[3] * x + h[4] * y + h[5]) / den;
      const o = (y * W + x) * 4;
      // Bilinear sample.
      const x0 = Math.floor(u); const y0 = Math.floor(v);
      if (x0 < 0 || y0 < 0 || x0 >= sw - 1 || y0 >= sh - 1) { d[o] = d[o + 1] = d[o + 2] = 255; d[o + 3] = 255; continue; }
      const fx = u - x0; const fy = v - y0;
      const i00 = (y0 * sw + x0) * 4; const i10 = i00 + 4; const i01 = i00 + sw * 4; const i11 = i01 + 4;
      for (let c = 0; c < 3; c++) {
        d[o + c] = (src[i00 + c] * (1 - fx) + src[i10 + c] * fx) * (1 - fy) + (src[i01 + c] * (1 - fx) + src[i11 + c] * fx) * fy;
      }
      d[o + 3] = 255;
    }
  }
  if (mode === 'document') cleanDocument(d, W, H);
  octx.putImageData(od, 0, 0);
  return toJpeg(out);
};

// Greyscale; paper becomes white, ink darker: stretch so the page's bright level (90th percentile) maps to white.
const cleanDocument = (d) => {
  const hist = new Uint32Array(256);
  for (let i = 0; i < d.length; i += 4) {
    const g = (d[i] * 0.299 + d[i + 1] * 0.587 + d[i + 2] * 0.114) | 0;
    d[i] = g; hist[g] += 1;
  }
  const total = d.length / 4;
  let acc = 0; let paper = 255; let ink = 0;
  for (let g = 0; g < 256; g++) { acc += hist[g]; if (acc >= total * 0.02 && !ink) ink = g; if (acc >= total * 0.9) { paper = g; break; } }
  const lo = Math.min(ink, paper - 40);
  const span = Math.max(30, paper - lo);
  for (let i = 0; i < d.length; i += 4) {
    let g = ((d[i] - lo) / span) * 255;
    g = g >= 235 ? 255 : g < 0 ? 0 : g * 0.92;  // lift the paper to white, deepen the ink a little
    d[i] = d[i + 1] = d[i + 2] = g;
  }
};
