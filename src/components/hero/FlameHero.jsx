/* eslint-disable react-refresh/only-export-components */
// Flame Buddy as a character: the teardrop flame from before 2026-11-23, with its original mood animations
// (classes in FlameBuddy.css) and hand-drawn versions of some shop items.
import { useEffect, useId, useRef, useState } from 'react';
import '../FlameBuddy.css';

/** What the flame can wear. Ids are the pixel hero's own, so a bought item works on both. */
export const FLAME_ITEMS = {
  head: ['none', 'crown', 'wizard', 'headphones', 'gradcap', 'halo', 'party'],
  face: ['none', 'glasses', 'shades', 'blush'],
  hand: ['none', 'staff', 'wand', 'balloon'],
  off: ['none', 'boba'],
  back: ['none', 'cape', 'angel'],
};

const OUTER = [
  'M30,40 C15.6,61 10,76.4 10,86 C10,97.1 18.3,110 30,110 C41.7,110 50,97.1 50,86 C50,76.4 44.4,61 30,40 Z',
  'M70,28 C55.6,54.4 50,73.8 50,85.8 C50,99.8 58.3,116 70,116 C81.7,116 90,99.8 90,85.8 C90,73.8 84.4,54.4 70,28 Z',
  'M50,6 C26,42 16,68 16,85 C16,105 30,126 50,126 C70,126 84,105 84,85 C84,68 74,42 50,6 Z',
];
const INNER = 'M50,44 C31.3,67.4 24,84.6 24,95.2 C24,107.6 34.8,122 50,122 C65.2,122 76,107.6 76,95.2 C76,84.6 68.7,67.4 50,44 Z';

// [offset, colour] stops, bottom to top.
const PALETTES = {
  orange: { outer: ['#6E1A08', '#C43D12 30', '#F0872A 60', '#FFC93C 85', '#FFE9A8'], inner: ['#C43D12', '#F0872A 40', '#FFD24C 70', '#FFFBEF'], aura: '255,150,40' },
  blue: { outer: ['#061F3D', '#0C3A66 30', '#2E7FCC 60', '#C7E8FF'], inner: ['#0C3A66', '#2E7FCC 45', '#8FCBFF 75', '#F5FBFF'], aura: '60,150,240' },
  green: { outer: ['#1F3D08', '#3B6D11 30', '#7CBF2E 60', '#EFFAC0'], inner: ['#3B6D11', '#7CBF2E 45', '#C7EE7E 75', '#FBFFEF'], aura: '124,191,46' },
  purple: { outer: ['#26084A', '#53189A 30', '#8E48D6 60', '#EBD6FF'], inner: ['#53189A', '#9A55E0 45', '#CFA6F7 75', '#FBF5FF'], aura: '154,85,224' },
  red: { outer: ['#4A0E0E', '#8E1F1F 30', '#D63838 60', '#FFC7B0'], inner: ['#8E1F1F', '#D63838 45', '#FF8A65 75', '#FFF0E6'], aura: '214,56,56' },
  gold: { outer: ['#C99A1E', '#F2C13B 30', '#FFDE7A 60', '#FFFCE8'], inner: ['#F2C13B', '#FFE38A 45', '#FFFFF6'], aura: '255,225,120' },
};
// A mood recolours the flame, as it always did; idle shows the student's own colour.
const MOOD_COLOUR = { thinking: 'blue', urgent: 'red', cheer: 'green', hint: 'gold' };

function Grad({ id, stops }) {
  return (
    <linearGradient id={id} x1="0" y1="1" x2="0" y2="0">
      {stops.map((s, i) => {
        const [colour, at] = s.split(' ');
        return <stop key={colour + at} offset={at ? at / 100 : i / (stops.length - 1)} stopColor={colour} />;
      })}
    </linearGradient>
  );
}

/** Gradients used by the body and the items. */
function Defs({ u, p }) {
  return (
    <defs>
      <Grad id={`${u}o`} stops={p.outer} />
      <Grad id={`${u}i`} stops={p.inner} />
      <Grad id={`${u}gold`} stops={['#d79a10', '#ffd23b', '#fff0a0']} />
      <Grad id={`${u}hat`} stops={['#3550c4', '#6d8cf0']} />
      <Grad id={`${u}cape`} stops={['#7e1f30', '#d9455a']} />
      <Grad id={`${u}party`} stops={['#d97706', '#fbbf24']} />
      <radialGradient id={`${u}sheen`} cx=".35" cy=".3" r=".45"><stop offset="0" stopColor="#fff" stopOpacity=".55" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></radialGradient>
      <radialGradient id={`${u}orb`} cx=".35" cy=".3" r=".8"><stop offset="0" stopColor="#fff" /><stop offset="1" stopColor="#3b82f6" /></radialGradient>
      <radialGradient id={`${u}ball`} cx=".35" cy=".3" r=".8"><stop offset="0" stopColor="#ffc0d2" /><stop offset="1" stopColor="#e0356a" /></radialGradient>
    </defs>
  );
}

const WING = 'M26,88 C6,56 -16,60 -14,72 C-4,73 -14,82 -9,86 C0,86 -8,96 -1,99 C8,98 4,108 12,108 C20,108 26,100 26,96Z';

function Back({ look, u }) {
  if (look.back === 'cape') return <path d="M30,92 Q8,112 4,130 Q28,122 50,130 Q72,122 96,130 Q92,112 70,92Z" fill={`url(#${u}cape)`} />;
  if (look.back === 'angel') {
    const wing = <path d={WING} fill="#fff" stroke="#b9c6e0" strokeWidth="1.5" />;
    return <>{wing}<g transform="translate(101 0) scale(-1 1)">{wing}</g></>;
  }
  return null;
}

function Front({ look, u }) {
  const { head, face, hand, off } = look;
  const fist = (x, y) => <circle cx={x} cy={y} r="6.5" fill={`url(#${u}i)`} stroke="rgba(120,40,0,.35)" />;
  return (
    <>
      {face === 'shades' && <g fill="#1d1b26"><rect x="23" y="79" width="24" height="17" rx="7" /><rect x="53" y="79" width="24" height="17" rx="7" /><path d="M45,84 Q50,81 55,84" stroke="#1d1b26" strokeWidth="3" fill="none" /><path d="M28,90 l8,-8 M58,90 l8,-8" stroke="#9fb4e8" strokeWidth="2.5" strokeLinecap="round" /></g>}
      {face === 'glasses' && <g fill="none" stroke="#3b2a4a" strokeWidth="2.5"><circle cx="35.5" cy="87" r="11" /><circle cx="63" cy="87" r="11" /><path d="M46.5,86 Q49,83 52,86" /></g>}
      {face === 'blush' && <g fill="#ff6b8a" opacity=".6"><ellipse cx="27" cy="97" rx="7" ry="4" /><ellipse cx="72" cy="97" rx="7" ry="4" /></g>}

      {head === 'crown' && <g transform="rotate(-6 50 45)"><path d="M28,52 L25,26 L39,38 L50,19 L61,38 L75,26 L72,52 Q50,60 28,52Z" fill={`url(#${u}gold)`} stroke="#9a6a08" strokeWidth="1.5" strokeLinejoin="round" /><circle cx="50" cy="46" r="4" fill="#e0413a" /><circle cx="37" cy="46" r="2.6" fill="#3b82f6" /><circle cx="63" cy="46" r="2.6" fill="#3b82f6" /></g>}
      {head === 'wizard' && <g transform="rotate(-7 50 50)"><ellipse cx="50" cy="54" rx="40" ry="9" fill="#2c3f9e" /><path d="M27,53 Q42,26 50,2 Q58,-8 74,2 Q60,6 62,18 L73,53 Q50,61 27,53Z" fill={`url(#${u}hat)`} /><path d="M31,45 Q50,52 69,44 L72,52 Q50,60 27,53Z" fill="#f2c13b" /><path d="M47,24 l2,5 5,.5-4,3.5 1,5-4-3-4,3 1-5-4-3.5 5-.5z" fill="#ffe27a" /></g>}
      {head === 'headphones' && <g><path d="M22,84 Q16,34 50,34 Q84,34 78,84" fill="none" stroke="#2b2f3a" strokeWidth="6" strokeLinecap="round" /><rect x="13" y="74" width="15" height="27" rx="7" fill="#6366f1" /><rect x="72" y="74" width="15" height="27" rx="7" fill="#6366f1" /></g>}
      {head === 'gradcap' && <g transform="rotate(-6 50 42)"><path d="M32,42 Q50,34 68,42 L68,55 Q50,63 32,55Z" fill="#23242e" /><path d="M50,22 L92,40 L50,58 L8,40Z" fill="#343748" /><path d="M50,40 L78,46 L79,66" fill="none" stroke="#f2c13b" strokeWidth="2.5" /><path d="M75,64 h8 l2,10 h-12z" fill="#f2c13b" /></g>}
      {head === 'halo' && <ellipse cx="50" cy="-2" rx="23" ry="7" fill="none" stroke="#ffd93b" strokeWidth="5" />}
      {head === 'party' && <g transform="rotate(10 50 40)"><path d="M31,51 L50,2 L69,51 Q50,59 31,51Z" fill={`url(#${u}party)`} /><path d="M39,31 L61,27 M34,45 L66,40" stroke="#fff" strokeWidth="4" /><circle cx="50" cy="2" r="6" fill="#ff8fb3" /></g>}

      {hand === 'staff' && <><path d="M90,52 L86,126" stroke="#8a5a2b" strokeWidth="4.5" strokeLinecap="round" /><circle cx="90.5" cy="46" r="8" fill={`url(#${u}orb)`} />{fist(87, 100)}</>}
      {hand === 'wand' && <><path d="M84,102 L98,74" stroke="#8a5a2b" strokeWidth="4" strokeLinecap="round" /><path d="M99,58 l3.5,9 9.5,1 -7,6.5 2,9.5 -8,-5 -8,5 2,-9.5 -7,-6.5 9.5,-1z" fill={`url(#${u}gold)`} stroke="#c8920c" />{fist(86, 100)}</>}
      {hand === 'balloon' && <><path d="M84,108 Q96,80 93,52" fill="none" stroke="#64748b" strokeWidth="1.3" /><ellipse cx="93" cy="32" rx="15" ry="19" fill={`url(#${u}ball)`} /><path d="M90,50 h7 l-3.5,5z" fill="#c02a55" />{fist(83, 108)}</>}
      {off === 'boba' && <><g transform="translate(2 4)"><path d="M17,92 L22,74" stroke="#e8436f" strokeWidth="3.5" strokeLinecap="round" /><path d="M6,91 L28,91 L25,122 Q17,126 9,122Z" fill="#efd3ab" stroke="#b98a55" /><rect x="4" y="88" width="26" height="5" rx="2.5" fill="#fff" /><g fill="#4a2e1a"><circle cx="12" cy="116" r="2.6" /><circle cx="19" cy="118" r="2.6" /><circle cx="22" cy="111" r="2.6" /><circle cx="15" cy="109" r="2.6" /></g></g>{fist(28, 111)}</>}
    </>
  );
}

const body = (u) => OUTER.map((d) => <path key={d} d={d} fill={`url(#${u}o)`} />);
const sheen = (u) => <ellipse cx="38" cy="75" rx="8" ry="14" fill={`url(#${u}sheen)`} opacity=".6" />;

/** The living flame: separate layers so the flicker stays on the compositor. Drawn at 96×114 and scaled to fit. */
function Alive({ look, mood, u, p }) {
  const ref = useRef(null);
  const [scale, setScale] = useState(1);
  useEffect(() => {
    const watch = new ResizeObserver(([entry]) => setScale(entry.contentRect.width / 96));
    watch.observe(ref.current);
    return () => watch.disconnect();
  }, []);
  const box = { viewBox: '0 0 100 130', width: 62, height: 80, overflow: 'visible', 'aria-hidden': true };
  return (
    <div ref={ref} className="flame-hero" style={{ height: 114 * scale }}>
      <div className="flame-hero__box" style={{ transform: `scale(${scale})` }}>
        <div className="flame-hero__shadow" />
        <div className={`fb-flame ${mood}`}>
          <div className="fb-flame-wrap">
            <div className="fb-aura" style={{ background: `radial-gradient(circle, rgba(${p.aura},.35) 0%, rgba(${p.aura},.12) 45%, rgba(${p.aura},0) 72%)` }} />
            <div className="fb-ember fb-ember1" />
            <div className="fb-ember fb-ember2" />
            <div className="fb-ember fb-ember3" />
            <svg {...box} className="flame-hero__item"><Defs u={u} p={p} /><Back look={look} u={u} /></svg>
            <svg {...box} className="fb-glow"><g style={{ filter: 'blur(3px)' }}>{body(u)}</g></svg>
            <svg {...box} className="fb-outer">{body(u)}</svg>
            <svg {...box} className="fb-inner"><path d={INNER} fill={`url(#${u}i)`} /></svg>
            <svg {...box} className="flame-hero__item">{sheen(u)}</svg>
            <div className="fb-sparkle fb-sparkle1" />
            <div className="fb-sparkle fb-sparkle2" />
            <div className="fb-sparkle fb-sparkle3" />
            <div className="fb-face">
              <div className="fb-eye fb-eyeL"><div className="fb-highlight" /></div>
              <div className="fb-eye fb-eyeR"><div className="fb-highlight" /></div>
              <div className="fb-mouth" />
            </div>
            <svg {...box} className="flame-hero__item"><Front look={look} u={u} /></svg>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function FlameHero({ look, mood, view = 'full', animated = false, className = '', label }) {
  const id = useId().replace(/[^a-z0-9]/gi, '');
  const wanted = MOOD_COLOUR[mood] || look.flameColor;
  const colour = PALETTES[wanted] ? wanted : 'orange';
  const p = PALETTES[colour];
  // The colour is part of the gradient ids: browsers keep the old paint if only the stops change.
  const u = `fh${id}${colour}`;
  if (animated) return <Alive look={look} mood={mood || 'idle'} u={u} p={p} />;
  // Still picture for thumbnails and boards.
  return (
    <svg viewBox={view === 'head' ? '-24 -14 148 148' : '-18 -20 136 160'} className={`hero-canvas ${className}`.trim()} role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      <Defs u={u} p={p} />
      <Back look={look} u={u} />
      {body(u)}
      <path d={INNER} fill={`url(#${u}i)`} />
      {sheen(u)}
      {[35.5, 63].map((x) => <g key={x}><circle cx={x} cy="87" r="4.8" fill="#4a2a10" /><circle cx={x - 1.5} cy="85.2" r="1.7" fill="#fff8e8" /></g>)}
      <path d="M43,99 Q50,106 57,99" fill="none" stroke="rgba(60,20,0,.6)" strokeWidth="3.2" strokeLinecap="round" />
      <Front look={look} u={u} />
    </svg>
  );
}
