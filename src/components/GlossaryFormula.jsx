// A key formula for a glossary term, typeset with KaTeX (loaded globally, see utils/katexGlobal.js).
export default function GlossaryFormula({ tex, size = '0.95em' }) {
  if (!tex || typeof window === 'undefined' || !window.katex) return null;
  let html = '';
  try { html = window.katex.renderToString(tex, { throwOnError: false, displayMode: false }); } catch { return null; }
  return (
    <div style={{ marginTop: 6, padding: '6px 10px', background: '#eef2ff', border: '1px solid #c7d2fe', borderRadius: 10, fontSize: size, overflowX: 'auto', maxWidth: '100%' }}>
      <span style={{ display: 'block', fontSize: '0.62rem', fontWeight: 900, letterSpacing: '0.08em', textTransform: 'uppercase', color: '#6366f1', marginBottom: 2 }}>Formula</span>
      <span dangerouslySetInnerHTML={{ __html: html }} />
    </div>
  );
}
