// Print a notebook: its pages as images, one per sheet, through the browser's print dialog (which also offers
// "Save as PDF", so the same button covers paper and PDF). A hidden iframe keeps the student in the app and avoids
// pop-up blockers; the document title becomes the suggested PDF file name.
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// Page images come from our own canvas export (data URLs), but the document is built from strings: only inline images
// are allowed through, and the value is escaped like the title.
const safeSrc = (v) => (/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(String(v)) ? esc(v) : '');

export const printNotePages = (images, title = 'Notes') => new Promise((resolve, reject) => {
  if (!images?.length) { reject(new Error('empty')); return; }
  const frame = document.createElement('iframe');
  frame.setAttribute('aria-hidden', 'true');
  frame.setAttribute('sandbox', 'allow-same-origin allow-modals');   // no allow-scripts: nothing in the page can run
  frame.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0;visibility:hidden';
  const cleanup = () => window.setTimeout(() => frame.remove(), 1000);

  frame.onload = () => {
    const doc = frame.contentDocument;
    const imgs = [...doc.images];
    let left = imgs.length;
    let printed = false;
    const go = () => {
      if (printed) return;
      printed = true;
      try {
        frame.contentWindow.focus();
        frame.contentWindow.addEventListener('afterprint', cleanup);
        frame.contentWindow.print();
        window.setTimeout(cleanup, 120000);   // some browsers never fire afterprint
        resolve();
      } catch (e) { cleanup(); reject(e); }
    };
    if (!left) { go(); return; }
    imgs.forEach((im) => {
      const done = () => { left -= 1; if (left <= 0) go(); };
      if (im.complete) done(); else { im.onload = done; im.onerror = done; }
    });
    window.setTimeout(go, 8000);                  // don't wait forever on a slow decode
  };

  frame.srcdoc = `<!doctype html><html><head><meta charset="utf-8"><title>${esc(title)}</title>
<style>
  @page { size: A4; margin: 0; }
  html, body { margin: 0; padding: 0; background: #fff; }
  .sheet { width: 210mm; height: 297mm; page-break-after: always; break-after: page; overflow: hidden; }
  .sheet:last-child { page-break-after: auto; break-after: auto; }
  .sheet img { display: block; width: 100%; height: 100%; object-fit: contain; }
</style></head><body>${images.map((src) => `<div class="sheet"><img src="${safeSrc(src)}" alt=""></div>`).join('')}</body></html>`;
  document.body.appendChild(frame);
});
