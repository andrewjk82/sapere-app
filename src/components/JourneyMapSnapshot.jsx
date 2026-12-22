import { useEffect, useRef } from 'react';

// ── Deterministic pseudo-random (seeded) ─────────────────────────────────────
function seededRand(seed) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) & 0xffffffff;
    return (s >>> 0) / 0xffffffff;
  };
}

// ── Build a static mini-graph layout ─────────────────────────────────────────
function buildMiniGraph(W, H, completedCount = 0, totalYears = 12) {
  const rand = seededRand(42);
  const cx = W / 2, cy = H / 2;

  // Year nodes arranged in a loose sphere around centre
  const YEAR_COLORS = [
    '#818cf8','#a78bfa','#c084fc','#e879f9','#f472b6','#fb7185',
    '#f97316','#eab308','#84cc16','#22c55e','#14b8a6','#06b6d4',
  ];

  const yearNodes = YEAR_COLORS.map((color, i) => {
    const angle = (i / 12) * Math.PI * 2 - Math.PI / 2;
    const r = 52 + (rand() - 0.5) * 14;
    return {
      x: cx + Math.cos(angle) * r,
      y: cy + Math.sin(angle) * r,
      r: 8,
      color,
      done: i < completedCount,
      label: `Y${i + 1}`,
    };
  });

  // Subject nodes — 3–5 per year, clustered around their year node
  const subjNodes = [];
  yearNodes.forEach((yn, yi) => {
    const count = 3 + Math.floor(rand() * 3);
    for (let s = 0; s < count; s++) {
      const angle = rand() * Math.PI * 2;
      const r = 18 + rand() * 12;
      subjNodes.push({
        x: yn.x + Math.cos(angle) * r,
        y: yn.y + Math.sin(angle) * r,
        r: 3.5,
        color: yn.color,
        done: yn.done,
        yi,
      });
    }
  });

  // Student (centre)
  const student = { x: cx, y: cy, r: 11 };

  // Links: student → each year, year → its subjects
  const links = [];
  yearNodes.forEach((yn, i) => {
    links.push({ x1: student.x, y1: student.y, x2: yn.x, y2: yn.y, color: yn.color, done: yn.done, yi: i });
    subjNodes.filter(s => s.yi === i).forEach(s => {
      links.push({ x1: yn.x, y1: yn.y, x2: s.x, y2: s.y, color: yn.color, done: yn.done, yi: i });
    });
  });

  return { student, yearNodes, subjNodes, links };
}

// ── Component ─────────────────────────────────────────────────────────────────
export default function JourneyMapSnapshot({ profile, onClick }) {
  const canvasRef = useRef(null);
  const rafRef    = useRef(null);
  const bornRef   = useRef(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const off = getComputedStyle(canvas).getPropertyValue('--h-map-off') || 'rgba(74,47,42,0.18)'; // years not done yet
    const core = getComputedStyle(canvas).color; // the theme's accent, set in student-home.css

    const completedCount = (profile?.completedChapters?.length || 0);
    const rawYear   = Array.isArray(profile?.assignedYear) ? profile.assignedYear[0] : profile?.assignedYear;
    const yearIdx   = rawYear ? (parseInt(String(rawYear).replace(/\D/g,''), 10) || 1) - 1 : 0;
    // auto-complete past years
    const effectiveDone = Math.max(completedCount > 0 ? yearIdx : 0, 0);

    // Drawn on a 186-unit square and scaled, so the whole map always fits whatever room the card has.
    let w = 0, h = 0, graph = null;
    const fit = () => {
      const scale = Math.min(canvas.offsetWidth, canvas.offsetHeight) / 186 || 1;
      w = canvas.offsetWidth / scale; h = canvas.offsetHeight / scale;
      canvas.width = canvas.offsetWidth * devicePixelRatio;
      canvas.height = canvas.offsetHeight * devicePixelRatio;
      ctx.setTransform(scale * devicePixelRatio, 0, 0, scale * devicePixelRatio, 0, 0);
      graph = buildMiniGraph(w, h, effectiveDone);
    };
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(canvas);
    let tick = 0;
    // When the student opens the app (.is-intro), the years grow out of the centre one after another.
    const grows = canvas.closest('.is-intro') && !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!bornRef.current) bornRef.current = grows ? performance.now() : -1e6;
    let grown = [];
    const gx = (x, yi) => w / 2 + (x - w / 2) * grown[yi];
    const gy = (y, yi) => h / 2 + (y - h / 2) * grown[yi];

    const draw = () => {
      ctx.clearRect(0, 0, w, h);
      const age = performance.now() - bornRef.current;
      grown = graph.yearNodes.map((_, i) => 1 - (1 - Math.min(1, Math.max(0, (age - 700 - i * 80) / 600))) ** 3);

      const pulse = 0.85 + Math.sin(tick * 0.04) * 0.15;

      // Links
      graph.links.forEach(l => {
        ctx.beginPath();
        ctx.moveTo(gx(l.x1, l.yi), gy(l.y1, l.yi));
        ctx.lineTo(gx(l.x2, l.yi), gy(l.y2, l.yi));
        ctx.strokeStyle = l.done
          ? l.color + 'cc'
          : off;
        ctx.lineWidth = l.done ? 1.2 : 0.7;
        ctx.stroke();
      });

      // Subject nodes
      graph.subjNodes.forEach(n => {
        ctx.beginPath();
        ctx.arc(gx(n.x, n.yi), gy(n.y, n.yi), n.r * grown[n.yi], 0, Math.PI * 2);
        ctx.fillStyle = n.done ? n.color + 'cc' : off;
        ctx.fill();
      });

      // Year nodes
      graph.yearNodes.forEach((year, i) => {
        if (!grown[i]) return;
        const n = { ...year, x: gx(year.x, i), y: gy(year.y, i), r: year.r * grown[i] };
        // Glow for completed
        if (n.done) {
          const grd = ctx.createRadialGradient(n.x, n.y, 0, n.x, n.y, n.r * 2.5);
          grd.addColorStop(0, n.color + '55');
          grd.addColorStop(1, n.color + '00');
          ctx.beginPath();
          ctx.arc(n.x, n.y, n.r * 2.5 * pulse, 0, Math.PI * 2);
          ctx.fillStyle = grd;
          ctx.fill();
        }
        ctx.beginPath();
        ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
        ctx.fillStyle = n.done ? n.color : off;
        ctx.fill();
      });

      // Student node — glowing centre
      const glowR = graph.student.r * 2.2 * pulse;
      const grad = ctx.createRadialGradient(
        graph.student.x, graph.student.y, 0,
        graph.student.x, graph.student.y, glowR
      );
      grad.addColorStop(0, 'rgba(129,140,248,0.5)');
      grad.addColorStop(1, 'rgba(129,140,248,0)');
      ctx.beginPath();
      ctx.arc(graph.student.x, graph.student.y, glowR, 0, Math.PI * 2);
      ctx.fillStyle = grad;
      ctx.fill();

      ctx.beginPath();
      ctx.arc(graph.student.x, graph.student.y, graph.student.r, 0, Math.PI * 2);
      ctx.fillStyle = core;
      ctx.fill();

      tick++;
      rafRef.current = requestAnimationFrame(draw);
    };

    draw();
    return () => { observer.disconnect(); cancelAnimationFrame(rafRef.current); };
  }, [profile]);

  return (
    <button type="button" className="home-card home-map" onClick={onClick}>
      <span className="home-label">Journey map</span>
      <span className="home-map__graph"><canvas ref={canvasRef} aria-hidden="true" /></span>
    </button>
  );
}
