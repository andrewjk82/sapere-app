import React, { useLayoutEffect, useRef, useState } from 'react';
import MathGraph from './MathGraph';
import NumberLine from './NumberLine';
import GeometryFigure from './GeometryFigure';
import GeometricDiagram from './GeometricDiagram';
import { parseNumberLineFromText } from '../utils/numberLineParser';
import SvgGraph from './SvgGraph';
import { encodeSvgDataUrl } from '../utils/geometrySvg';
import { toDisplayText } from '../utils/mathPreprocess';
import { insertKeyPointMarkers, keyPointMarkersToHtml } from '../utils/keyPoints';
import { markGlossaryTerms, lookupTerm } from '../utils/conceptSearch';
import GlossaryPopup from './GlossaryPopup';
import { useProfile } from '../context/ProfileContext';
import TrigonometricBoundaryAnglesTable from './TrigonometricBoundaryAnglesTable';

// toDisplayText lives in a React-free module so the seed/seeder LaTeX
// validators (scripts/validateSeeds.mjs, latexValidate.js) can reuse the
// exact same preprocessing the renderer applies.

// Convert markdown tables to HTML before line-splitting so the table
// structure is preserved. Called on the full content string.
const convertMarkdownTables = (str) => {
  if (typeof str !== 'string') return str;
  const tableLineRe = /^\s*\|.+\|\s*$/;
  const separatorRe = /^\s*\|[\s|:\-]+\|\s*$/;
  // Split on real newlines or a lone "\n" escape — NOT TeX commands that
  // start with \n (\neq, \ne, \nu, \nabla, \notin, …). Using /\\+n/ alone
  // turned "\neq" into "eq" (domain keq −2 / range yeq0 in options).
  const rawLines = str.split(/\r?\n|\\n(?![a-zA-Z])/);
  const out = [];
  let i = 0;
  while (i < rawLines.length) {
    const line = rawLines[i];
    if (tableLineRe.test(line) && i + 1 < rawLines.length && separatorRe.test(rawLines[i + 1])) {
      const parseCells = (l) => l.replace(/^\s*\||\|\s*$/g, '').split('|').map(c => c.trim());
      const headers = parseCells(line);
      i += 2;
      const rows = [];
      while (i < rawLines.length && tableLineRe.test(rawLines[i])) {
        rows.push(parseCells(rawLines[i]));
        i++;
      }
      let html = '<div class="math-view-markdown-table-scroll" style="width:100%;min-width:0;max-width:100%;box-sizing:border-box;overflow-x:auto;margin:8px 0"><table class="math-view-markdown-table" style="width:100%;table-layout:fixed;border-collapse:collapse;margin:0 auto;font-family:inherit">';
      html += '<thead><tr>' + headers.map(h => `<th style="border:1px solid #cbd5e1;padding:4px 5px;background:#f1f5f9;text-align:center;white-space:normal">${h}</th>`).join('') + '</tr></thead>';
      if (rows.length) {
        html += '<tbody>' + rows.map(r => '<tr>' + r.map(c => `<td style="border:1px solid #cbd5e1;padding:4px 5px;min-width:0;text-align:center;white-space:normal">${c}</td>`).join('') + '</tr>').join('') + '</tbody>';
      }
      html += '</table></div>';
      out.push(html);
    } else {
      out.push(line);
      i++;
    }
  }
  return out.join('\n');
};

// A wide \begin{array}/matrix (e.g. a many-column data table authored as raw
// LaTeX) renders at its natural width regardless of display mode, and a
// horizontal scrollbar (see the .katex/.katex-display overflow rule in
// index.css) isn't discoverable — students just see it cut off at the card
// edge with no visible hint there's more. Scale the whole KaTeX block down
// to fit instead, so the entire table is always visible at once. Only
// engages when content is genuinely wider than its line — ordinary inline
// math is never affected.
const fitWideMath = (target) => {
  target.querySelectorAll('.katex').forEach((katexEl) => {
    katexEl.style.transform = '';
    katexEl.style.transformOrigin = '';
    // index.css caps .katex at max-width:100% with overflow-x:auto as a
    // baseline safety net. That constrains the element's own LAYOUT box
    // (clientWidth), but transform:scale() only affects paint, not layout —
    // so scaling while that cap is still active just repaints the same
    // (still-clipped-at-100%) region smaller, hiding most of the table
    // instead of shrinking the whole thing into view. Lift the cap here so
    // scrollWidth reports the TRUE natural width and the box can lay out at
    // full size before we scale it down.
    katexEl.style.maxWidth = 'none';
    katexEl.style.overflow = 'visible';
    const wrapper = katexEl.closest('[class^="math-view-line-"]');
    if (!wrapper) return;
    wrapper.style.height = '';
    wrapper.style.overflow = '';
    const containerWidth = wrapper.clientWidth;
    const naturalWidth = katexEl.scrollWidth;
    if (containerWidth > 0 && naturalWidth > containerWidth + 1) {
      const scale = containerWidth / naturalWidth;
      const naturalHeight = katexEl.offsetHeight;
      // 'top left', not 'top center': a centered line's text-align:center
      // does NOT split an over-wide inline-block's overflow evenly across
      // both sides — the browser renders it flush against the line's start
      // edge (left, in LTR) with all the overflow spilling off the right.
      // Scaling around the element's own center (which sits well right of
      // the line's actual left edge once it's wider than the line) leaves a
      // gap on the left while the right edge still overflows. Scaling from
      // the left edge — which already lines up with the container's left
      // edge — is what actually pulls the whole table inside the box.
      katexEl.style.transformOrigin = 'top left';
      katexEl.style.transform = `scale(${scale})`;
      wrapper.style.height = `${Math.ceil(naturalHeight * scale)}px`;
      wrapper.style.overflow = 'hidden';
    } else {
      // Fits fine — revert to the CSS defaults (harmless no-op overflow/cap).
      katexEl.style.maxWidth = '';
      katexEl.style.overflow = '';
    }
  });
};

// `keyPoints` (optional, [{ text, note }]) highlights parts of the content — see
// utils/keyPoints.js; `onKeyPointClick(index, markElement)` fires when one is tapped.
const MathView = ({ content, graphData: rawGraphData, style, align, keyPoints, onKeyPointClick, glossary = false, glossaryYear = '' }) => {
  const containerRef = useRef(null);
  const [glPop, setGlPop] = useState(null); // { entry, rect }
  const { profile: glProfile } = useProfile();
  const hasKeyPoints = typeof content === 'string' && Array.isArray(keyPoints) && keyPoints.length > 0;
  const keyPointsSig = hasKeyPoints ? JSON.stringify(keyPoints) : '';

  // Pre-process: convert markdown tables to HTML before line-splitting
  const markedContent = hasKeyPoints ? insertKeyPointMarkers(content, keyPoints) : content;
  const processedContent = typeof markedContent === 'string' ? convertMarkdownTables(markedContent) : markedContent;

  let lines = [];
  if (typeof processedContent === 'string') {
    // If it looks like block HTML (contains block tags), don't split by newline, treat as one block
    if (/<(div|p|ul|ol|table|svg|h[1-6]|pre)[>\s]/i.test(processedContent)) {
      lines = [processedContent];
    } else {
      // Only split on newlines that are OUTSIDE of math blocks.
      // (?<!\\)\$ excludes a backslash-escaped \$ (a literal dollar sign,
      // e.g. money amounts like "\$20") from counting as a math delimiter —
      // without this, two escaped dollar signs anywhere in the same string
      // (e.g. "\$20 notes and \$10 notes") were mistaken for one open/close
      // pair and everything between them got shoved through as "math",
      // producing garbled \text{...} output for plain-English option text.
      const mathBlockRegex = /(\$\$[\s\S]*?\$\$|(?<!\\)\$[\s\S]*?(?<!\\)\$|\\\([\s\S]*?\\\)|\\\[[\s\S]*?\\\])/g;
      const parts = processedContent.split(mathBlockRegex);
    let currentLine = "";
    for (let i = 0; i < parts.length; i++) {
      if (i % 2 === 0) {
        // Plain text part: split by real newlines, or a \n newline escape that is
        // NOT the start of a longer TeX control word (\neq, \ne, \nu, \nabla, …).
        // Using /\\+n/ alone sliced "\neq" into "" + "eq" and "\infty" paths
        // that left "eq" / broken infinity in solution explanations.
        const textParts = parts[i].split(/\r?\n|\\n(?![a-zA-Z])/);
        for (let j = 0; j < textParts.length; j++) {
          if (j > 0) {
            lines.push(currentLine);
            currentLine = "";
          }
          currentLine += textParts[j];
        }
      } else {
        // Math block: keep it intact on the current line
        currentLine += parts[i];
      }
    }
    lines.push(currentLine);
    }
  } else {
    lines = [processedContent];
  }

  // Auto-split trailing DISPLAY math at the end of a single-line question so it
  // can be centered on its own row (e.g. "Solve:\n$$x=5$$").
  //
  // Do NOT split on inline \(...\) / $...$ — MCQ options like
  // "Domain: \([-1,1]\), Range: \((0,\\infty)\)" must stay one line. The old
  // regex matched the first colon + first \( and left "Domain:" alone with the
  // rest centered below (MathView centers pure-math continuation lines).
  if (lines.length === 1 && typeof lines[0] === 'string') {
    const match =
      lines[0].match(/^(.*?:)(?:\s+)(\$\$[\s\S]+?\$\$|\\\[[\s\S]+?\\\])([.?!]*)$/) ||
      lines[0].match(/^(.*?(?::|,)?)(?:\s+)(\$\$[\s\S]+?\$\$|\\\[[\s\S]+?\\\])([.?!]*)$/);
    if (match) {
      lines = [match[1].trim(), (match[2] + match[3]).trim()];
    }
  }

  // graphData may arrive as an object OR as a JSON string (it is stringified
  // for the Question Bank editor and can survive that way through some save
  // paths). Normalise to an object so the diagram always renders.
  let graphData = rawGraphData;
  if (typeof rawGraphData === 'string' && rawGraphData.trim()) {
    try { graphData = JSON.parse(rawGraphData); } catch { graphData = null; }
  }
  const diagramSvg = graphData?.diagramSvg || graphData?.svgSnapshot || graphData?.svg;
  const isInlineSvg = typeof diagramSvg === 'string' && diagramSvg.trim().startsWith('<svg');
  const diagramSvgSrc = isInlineSvg
    ? encodeSvgDataUrl(diagramSvg)
    : diagramSvg;

  const activeNumberLine = graphData?.numberLine || parseNumberLineFromText(content);

  // The effect fully owns the math div's DOM: it injects the raw content AND
  // runs KaTeX. We deliberately do NOT use dangerouslySetInnerHTML here —
  // React re-applying it on re-render would stomp KaTeX's rendered output back
  // to raw "$3$" text without re-triggering this effect.
  useLayoutEffect(() => {
    const el = containerRef.current;
    if (!el) return undefined;

    const rendered = lines.map((line) => {
      const html = toDisplayText(line, '', { currencyHtml: true });
      return hasKeyPoints ? keyPointMarkersToHtml(html) : html;
    });
    // A marker that toDisplayText pulled inside maths (rare currency/\text edge cases) can't
    // become a highlight — rather than show marker text, drop the highlights for this render.
    const safe = hasKeyPoints && rendered.some((h) => h.includes('QZKP'))
      ? lines.map((line) => toDisplayText(line.replace(/QZKPOPEN\d+QZKPMID|QZKPCLOSE/g, ''), '', { currencyHtml: true }))
      : rendered;
    lines.forEach((line, idx) => {
      const childEl = el.querySelector(`.math-view-line-${idx}`);
      if (childEl) {
        childEl.innerHTML = safe[idx];
      }
    });

    // Inline diagram SVGs sometimes place labels (e.g. the angle "α") right on
    // the viewBox edge, where the default SVG overflow:hidden clips them.
    // Let question diagrams overflow so edge labels stay visible.
    el.querySelectorAll('svg').forEach((svg) => { svg.style.overflow = 'visible'; });

    // SVG <text> elements don't go through KaTeX, so authors who write
    // "\theta" or "60^\circ" inside inline SVG would see the literal LaTeX
    // string. We post-process every text node inside any rendered SVG and
    // swap the common LaTeX greek/math commands for their unicode glyph.
    // This is a pure visual fix — the underlying string in the DB is left
    // alone so it remains editable.
    const LATEX_TO_UNICODE = [
      [/\\theta\b/g, 'θ'], [/\\Theta\b/g, 'Θ'],
      [/\\alpha\b/g, 'α'], [/\\beta\b/g, 'β'],
      [/\\gamma\b/g, 'γ'], [/\\Gamma\b/g, 'Γ'],
      [/\\delta\b/g, 'δ'], [/\\Delta\b/g, 'Δ'],
      [/\\phi\b/g, 'φ'], [/\\Phi\b/g, 'Φ'],
      [/\\varphi\b/g, 'φ'],
      [/\\pi\b/g, 'π'], [/\\Pi\b/g, 'Π'],
      [/\\mu\b/g, 'μ'], [/\\lambda\b/g, 'λ'],
      [/\\omega\b/g, 'ω'], [/\\Omega\b/g, 'Ω'],
      [/\\sigma\b/g, 'σ'], [/\\Sigma\b/g, 'Σ'],
      [/\\epsilon\b/g, 'ε'], [/\\rho\b/g, 'ρ'],
      [/\\circ\b/g, '°'], [/\^\s*\\?circ\b/g, '°'],
      [/\\pm\b/g, '±'], [/\\mp\b/g, '∓'],
      [/\\times\b/g, '×'], [/\\div\b/g, '÷'],
      [/\\le\b|\\leq\b/g, '≤'], [/\\ge\b|\\geq\b/g, '≥'],
      [/\\neq\b|\\ne\b/g, '≠'], [/\\approx\b/g, '≈'],
      [/\\cdot\b/g, '·'], [/\\sqrt\b/g, '√'],
      [/\\infty\b/g, '∞'],
    ];
    el.querySelectorAll('svg text').forEach((node) => {
      let original = node.textContent;
      if (!original) return;

      // Clean up math delimiters if they leaked into SVG text nodes
      original = original.replace(/^\$|\$$/g, '');

      // Replace \sqrt{...} with √(...)
      original = original.replace(/\\sqrt\s*\{([^}]+)\}/g, '√$1');
      original = original.replace(/\\sqrt\s*([a-zA-Z0-9])/g, '√$1');

      if (original.indexOf('\\') < 0) {
        node.textContent = original;
        return;
      }

      let next = original;
      LATEX_TO_UNICODE.forEach(([re, glyph]) => { next = next.replace(re, glyph); });
      if (next !== original) node.textContent = next;
    });

    let cancelled = false;
    let retryTimer = null;
    const renderMath = () => {
      if (cancelled || !containerRef.current) return;
      const target = containerRef.current;
      if (window.renderMathInElement) {
        try {
          window.renderMathInElement(target, {
            delimiters: [
              { left: '$$', right: '$$', display: true },
              { left: '$',  right: '$',  display: false },
              { left: '\\(', right: '\\)', display: false },
              { left: '\\[', right: '\\]', display: true },
            ],
            macros: {
              "\\hexagon": "\\text{⬡}"
            },
            throwOnError: false,
          });
          fitWideMath(target);
          if (glossary) markGlossaryTerms(target, glossaryYear || glProfile?.year || '');
        } catch (err) {
          console.warn('KaTeX render error:', err);
        }
      } else {
        // KaTeX auto-render script not loaded yet — retry shortly.
        retryTimer = setTimeout(renderMath, 150);
      }
    };
    renderMath();

    // The KaTeX_Main webfont (loaded via @font-face in katex.css) usually
    // hasn't finished downloading yet on a fresh page load, so the very
    // first fitWideMath() run measures glyph widths using the fallback
    // font — typically narrower than KaTeX_Main. The scale computed from
    // that undersized measurement isn't aggressive enough once the real
    // font swaps in and the table reflows wider, leaving a column or two
    // still cut off. Re-measure once the font is actually ready.
    if (document.fonts?.ready) {
      document.fonts.ready.then(() => { if (!cancelled && containerRef.current) fitWideMath(containerRef.current); });
    }

    // Re-fit on viewport/container resize (e.g. rotating a phone, resizing a
    // split-screen panel) — the scale computed at render time is stale once
    // the available width changes.
    const handleResize = () => { if (containerRef.current) fitWideMath(containerRef.current); };
    window.addEventListener('resize', handleResize);

    return () => {
      cancelled = true;
      if (retryTimer) clearTimeout(retryTimer);
      window.removeEventListener('resize', handleResize);
    };
  }, [content, rawGraphData, keyPointsSig, glossary]);

  const hasText = lines.some((l) => String(l || '').trim().length > 0);
  const combinedStyle = {
    fontFamily: '"Lora", "Georgia", "Times New Roman", serif',
    letterSpacing: '0',
    lineHeight: 1.65,
    fontWeight: 'inherit',
    ...style,
  };
  // minHeight on empty text (graph-only MathView) left a tall blank band above
  // the figure in solution steps. Keep layout props on the outer shell only.
  const {
    minHeight: outerMinHeight,
    height: outerHeight,
    maxHeight: outerMaxHeight,
    width: outerWidth,
    maxWidth: outerMaxWidth,
    margin: outerMargin,
    marginTop: outerMarginTop,
    marginBottom: outerMarginBottom,
    alignSelf: outerAlignSelf,
    flex: outerFlex,
    ...textStyle
  } = combinedStyle;

  return (
    <div style={{
      display: 'flex',
      flexDirection: 'column',
      minWidth: 0,
      boxSizing: 'border-box',
      minHeight: outerMinHeight,
      height: outerHeight,
      maxHeight: outerMaxHeight,
      width: outerWidth,
      maxWidth: outerMaxWidth,
      margin: outerMargin,
      marginTop: outerMarginTop,
      marginBottom: outerMarginBottom,
      alignSelf: outerAlignSelf,
      flex: outerFlex,
    }}>
      {/* Question text first, then the figure — questions refer to the
          diagram as "below". */}
      {hasText && (
        <div
          ref={containerRef}
          style={{ ...textStyle, width: '100%', minWidth: 0, maxWidth: '100%', boxSizing: 'border-box' }}
          onClick={(onKeyPointClick || glossary) ? (e) => {
            const gl = glossary ? e.target.closest?.('.sapere-gl') : null;
            if (gl) {
              const entry = lookupTerm(gl.dataset.term, glossaryYear || glProfile?.year || '');
              if (entry) { setGlPop({ entry, rect: gl.getBoundingClientRect() }); e.stopPropagation(); }
              return;
            }
            if (!onKeyPointClick) return;
            const mark = e.target.closest?.('mark.sapere-kp');
            if (mark) onKeyPointClick(Number(mark.dataset.kp), mark);
          } : undefined}
        >
          {lines.map((line, idx) => {
            const hasDisplayMath = /\\+\[|\$\$/.test(String(line));
            const isPureMath = /^\s*(?:\$\$|\\+\[|\$|\\+\()[\s\S]+?(?:\$\$|\\+\]|\$|\\+\))[\s,;:?.!]*$/.test(String(line).trim());
            // Center any line that's display/pure math, including the first line —
            // a workingOut block made entirely of stacked equations (no prose stem)
            // had its first equation stuck left-aligned while later ones centered
            // (2026-09-05, "가운데 정렬" report). The old idx>0 gate was meant only
            // for the "Solve: $$x=5$$" case where line 0 is prose — that line never
            // matches hasDisplayMath/isPureMath on its own, so dropping idx>0 here
            // doesn't affect it.
            const isCentered = hasDisplayMath || isPureMath;
            return (
              <div
                key={idx}
                className={`math-view-line-${idx}`}
                style={{
                  textAlign: align || (isCentered ? 'center' : 'inherit'),
                  width: '100%',
                  display: 'block',
                  marginTop: idx > 0 ? '8px' : '0px'
                }}
              />
            );
          })}
        </div>
      )}
      {!hasText && <div ref={containerRef} style={{ display: 'none' }} />}
      {isInlineSvg && !graphData?.geometry ? (
        <div
          dangerouslySetInnerHTML={{ __html: diagramSvg }}
          style={{
            width: '100%',
            maxWidth: '680px',
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            marginTop: hasText ? '12px' : '0',
            alignSelf: 'center',
            marginLeft: 'auto',
            marginRight: 'auto',
          }}
        />
      ) : diagramSvgSrc && !graphData?.geometry ? (
        <img
          src={diagramSvgSrc}
          alt="Diagram"
          style={{ width: 'auto', maxHeight: '320px', objectFit: 'contain', marginTop: hasText ? '12px' : '0', alignSelf: 'center', display: 'block', marginLeft: 'auto', marginRight: 'auto' }}
        />
      ) : (
        <>
          {graphData?.geometry ? (
            <GeometryFigure {...graphData.geometry} />
          ) : (
            <>
              {graphData?.trigonometricBoundaryAngles && <TrigonometricBoundaryAnglesTable />}
              {graphData && (graphData.equations?.length > 0 || graphData.points?.length > 0) && !graphData.html && !graphData.diagram && !graphData.jsxGraph && !activeNumberLine && <MathGraph {...graphData} />}
              {activeNumberLine && <NumberLine {...activeNumberLine} />}
              {graphData?.diagram && <GeometricDiagram {...graphData.diagram} />}
              {graphData?.jsxGraph && <SvgGraph data={graphData.jsxGraph} />}
              {graphData?.html && <div dangerouslySetInnerHTML={{ __html: graphData.html }} style={{ marginTop: '8px' }} />}
            </>
          )}
        </>
      )}
      {glPop && <GlossaryPopup entry={glPop.entry} rect={glPop.rect} onClose={() => setGlPop(null)} />}
    </div>
  );
};

export default MathView;
export { toDisplayText };
