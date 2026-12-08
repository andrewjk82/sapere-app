/* eslint-disable react-refresh/only-export-components */
// Flame Buddy as a character: the teardrop flame from before 2026-11-23, with its original mood animations
// (classes in FlameBuddy.css) and hand-drawn versions of some shop items.
import { useEffect, useId, useRef, useState } from 'react';
import '../FlameBuddy.css';

/** What the flame can wear. Ids are the pixel hero's own, so a bought item works on both. */
export const FLAME_ITEMS = {
  head: ['none', 'crown', 'wizard', 'headphones', 'gradcap', 'halo', 'party', 'catears', 'bunny', 'beanie', 'flower', 'bow', 'horns', 'pirate', 'chef', 'santa', 'cowboy', 'tophat', 'viking'],
  face: ['none', 'glasses', 'round', 'shades', 'starshades', 'heartshades', 'monocle', 'patch', 'blush', 'freckles', 'mustache', 'clown'],
  hand: ['none', 'staff', 'wand', 'balloon', 'sword', 'lollipop', 'pencil', 'icecream', 'flag', 'trophy'],
  off: ['none', 'boba', 'apple', 'donut', 'potion', 'shield'],
  back: ['none', 'cape', 'angel', 'devil', 'fairy', 'butterfly', 'balloons'],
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
  pink: { outer: ['#5A0B33', '#A3215E 30', '#E8559A 60', '#FFD6EA'], inner: ['#A3215E', '#E8559A 45', '#FFA8CF 75', '#FFF5FA'], aura: '232,85,154' },
  teal: { outer: ['#053B38', '#0F6B63 30', '#22B5A4 60', '#C9FBF3'], inner: ['#0F6B63', '#22B5A4 45', '#86ECDD 75', '#F2FFFD'], aura: '34,181,164' },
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

const star = (cx, cy, r) => Array.from({ length: 10 }, (_, i) => {
  const a = (Math.PI / 5) * i - Math.PI / 2;
  const d = i % 2 ? r * 0.45 : r;
  return `${(cx + d * Math.cos(a)).toFixed(1)},${(cy + d * Math.sin(a)).toFixed(1)}`;
}).join(' ');
const heart = (x, y, k) => `M${x},${y + 6 * k} C${x - 13 * k},${y - 2 * k} ${x - 7 * k},${y - 11 * k} ${x},${y - 4 * k} C${x + 7 * k},${y - 11 * k} ${x + 13 * k},${y - 2 * k} ${x},${y + 6 * k}Z`;
const BAT = 'M26,84 C12,58 -12,54 -16,64 C-9,68 -12,77 -8,82 C-3,78 0,87 4,92 C8,86 13,93 18,96 C20,90 25,92 26,88Z';
const mirror = (el) => <>{el}<g transform="translate(101 0) scale(-1 1)">{el}</g></>;

// Extra items, by slot. Hats sit on the upper flame, hand items at the right fist, off-hand at the left.
const HEAD = {
  catears: () => mirror(<><path d="M27,60 L22,30 L43,46Z" fill="#ff9f43" stroke="#8a3b12" strokeWidth="1.5" strokeLinejoin="round" /><path d="M28,53 L26,37 L37,46Z" fill="#ffc6d6" /></>),
  bunny: () => <g transform="translate(0 4)">{mirror(<g transform="rotate(-12 38 26)"><ellipse cx="38" cy="22" rx="8" ry="23" fill="#fff" stroke="#c8b8d0" strokeWidth="1.5" /><ellipse cx="38" cy="24" rx="3.6" ry="15" fill="#ffc6d6" /></g>)}</g>,
  beanie: () => <g transform="rotate(-5 50 42)"><path d="M27,54 Q27,24 50,22 Q73,24 73,54Z" fill="#e0413a" /><path d="M38,26 V50 M50,23 V50 M62,26 V50" stroke="#b62f29" strokeWidth="2" /><rect x="24" y="47" width="52" height="11" rx="5.5" fill="#f3f4f6" /><circle cx="50" cy="19" r="6.5" fill="#f3f4f6" /></g>,
  flower: () => <g>{[0, 72, 144, 216, 288].map((a) => <circle key={a} cx={68 + 7 * Math.cos((a * Math.PI) / 180)} cy={42 + 7 * Math.sin((a * Math.PI) / 180)} r="5.5" fill="#ff8fb3" />)}<circle cx="68" cy="42" r="4.5" fill="#ffd23b" /></g>,
  bow: () => <g><path d="M50,42 L33,31 Q29,42 33,53Z M50,42 L67,31 Q71,42 67,53Z" fill="#ec4899" stroke="#9d174d" strokeWidth="1.3" strokeLinejoin="round" /><circle cx="50" cy="42" r="5" fill="#be185d" /></g>,
  horns: () => mirror(<path d="M36,52 Q24,40 27,22 Q34,36 45,44Z" fill="#c0392b" stroke="#7f1d1d" strokeWidth="1.3" strokeLinejoin="round" />),
  pirate: () => <g transform="rotate(-5 50 44)"><path d="M14,54 Q24,30 50,24 Q76,30 86,54 Q50,44 14,54Z" fill="#23242e" /><path d="M20,51 Q50,42 80,51" fill="none" stroke="#f2c13b" strokeWidth="2.5" /><circle cx="50" cy="35" r="5" fill="#fff" /><path d="M45,43 L55,40 M45,40 L55,43" stroke="#fff" strokeWidth="2" /></g>,
  chef: () => <g><g fill="#fff" stroke="#cbd5e1" strokeWidth="1.5"><circle cx="37" cy="33" r="10" /><circle cx="63" cy="33" r="10" /><circle cx="50" cy="26" r="12.5" /></g><rect x="33" y="36" width="34" height="17" rx="3" fill="#fff" stroke="#cbd5e1" strokeWidth="1.5" /></g>,
  santa: () => <g><path d="M27,52 Q36,16 68,20 Q80,24 84,44 Q72,32 73,52Z" fill="#dc2626" /><circle cx="84" cy="46" r="6.5" fill="#fff" /><rect x="23" y="47" width="54" height="11" rx="5.5" fill="#fff" /></g>,
  cowboy: () => <g transform="rotate(-6 50 46)"><path d="M10,52 Q50,64 90,52 Q92,58 84,60 Q50,68 16,60 Q8,58 10,52Z" fill="#8a5a2b" /><path d="M31,54 Q30,26 42,28 Q50,33 58,28 Q70,26 69,54Z" fill="#a8743f" /><path d="M31,47 Q50,51 69,47 L69,52 Q50,56 31,52Z" fill="#5a3a1a" /></g>,
  tophat: () => <g transform="rotate(-6 50 40)"><ellipse cx="50" cy="52" rx="28" ry="6" fill="#1d1b26" /><rect x="35" y="14" width="30" height="38" rx="2" fill="#2b2a36" /><rect x="35" y="40" width="30" height="7" fill="#e0413a" /></g>,
  viking: () => <g><g fill="#f5efe0" stroke="#a8a29e" strokeWidth="1.3">{mirror(<path d="M31,44 Q12,38 14,14 Q22,32 36,36Z" />)}</g><path d="M27,56 Q27,26 50,26 Q73,26 73,56Z" fill="#9ca3af" stroke="#4b5563" strokeWidth="1.5" /><path d="M50,26 V54" stroke="#6b7280" strokeWidth="3" /><rect x="25" y="50" width="50" height="8" rx="4" fill="#b45309" /></g>,
};
const FACE = {
  round: () => <g fill="none" stroke="#8a5a2b" strokeWidth="2.2"><circle cx="35.5" cy="87" r="9.5" /><circle cx="63" cy="87" r="9.5" /><path d="M45,86 Q49,83 53.5,86" /></g>,
  starshades: () => <g><polygon points={star(35.5, 87, 13)} fill="#facc15" stroke="#a16207" strokeWidth="1.3" /><polygon points={star(63, 87, 13)} fill="#facc15" stroke="#a16207" strokeWidth="1.3" /><path d="M45,86 Q49,83 53.5,86" stroke="#a16207" strokeWidth="2.5" fill="none" /></g>,
  heartshades: () => <g><path d={heart(35.5, 87, 1.15)} fill="#ec4899" stroke="#9d174d" strokeWidth="1.3" /><path d={heart(63, 87, 1.15)} fill="#ec4899" stroke="#9d174d" strokeWidth="1.3" /><path d="M45,85 Q49,82 53.5,85" stroke="#9d174d" strokeWidth="2.5" fill="none" /></g>,
  monocle: () => <g><circle cx="63" cy="87" r="10" fill="rgba(255,255,255,.18)" stroke="#d4a017" strokeWidth="2.5" /><path d="M72,92 Q78,106 70,118" fill="none" stroke="#d4a017" strokeWidth="1.3" /></g>,
  patch: () => <g><path d="M22,74 L80,80" stroke="#1d1b26" strokeWidth="2" /><ellipse cx="63" cy="87" rx="10" ry="9" fill="#1d1b26" /></g>,
  freckles: () => <g fill="#8a4a1a" opacity=".55">{[[24, 95], [29, 99], [27, 92], [71, 95], [76, 99], [74, 92]].map(([x, y]) => <circle key={x + y} cx={x} cy={y} r="1.6" />)}</g>,
  mustache: () => <path d="M50,98 Q42,90 33,96 Q36,103 45,101 Q49,100 50,99 Q51,100 55,101 Q64,103 67,96 Q58,90 50,98Z" fill="#3b2a1a" />,
  clown: () => <g><circle cx="50" cy="94" r="6" fill="#ef4444" /><circle cx="48" cy="92" r="1.8" fill="#fff" opacity=".7" /></g>,
};
const HAND = {
  sword: () => <><path d="M90,46 L95,46 L94.5,96 L90.5,96Z M90,46 L92.5,40 L95,46Z" fill="#e2e8f0" stroke="#64748b" strokeWidth="1.2" strokeLinejoin="round" /><rect x="83" y="95" width="19" height="5" rx="2.5" fill="#b45309" /><circle cx="92.5" cy="111" r="3" fill="#f2c13b" /></>,
  lollipop: () => <><path d="M87,104 L92,64" stroke="#f8fafc" strokeWidth="3.5" strokeLinecap="round" /><circle cx="93" cy="54" r="12" fill="#f472b6" /><path d="M93,54 m-7,0 a7,7 0 1,1 7,7 a4,4 0 1,1 -4,-4" fill="none" stroke="#fff" strokeWidth="2.2" /></>,
  pencil: () => <g transform="rotate(18 90 84)"><rect x="86" y="58" width="10" height="44" fill="#fbbf24" stroke="#b45309" strokeWidth="1" /><path d="M86,102 L96,102 L91,113Z" fill="#f5d0a9" /><path d="M89.5,109 L92.5,109 L91,113Z" fill="#334155" /><rect x="86" y="52" width="10" height="7" rx="1.5" fill="#f472b6" /></g>,
  icecream: () => <><path d="M82,88 L98,88 L90,112Z" fill="#d6a15e" stroke="#9a6a2c" strokeWidth="1.2" strokeLinejoin="round" /><circle cx="90" cy="82" r="9" fill="#fbcfe8" /><circle cx="90" cy="72" r="7" fill="#a7f3d0" /><circle cx="90" cy="64" r="2.8" fill="#e0413a" /></>,
  flag: () => <><path d="M89,116 L89,40" stroke="#8a5a2b" strokeWidth="3" strokeLinecap="round" /><path d="M89,40 Q100,36 112,42 L112,60 Q100,54 89,58Z" fill="#3b82f6" /><polygon points={star(100, 49, 5)} fill="#fff" /></>,
  trophy: () => <><path d="M76,74 Q68,74 70,82 Q72,88 80,88 M100,74 Q108,74 106,82 Q104,88 96,88" fill="none" stroke="#d79a10" strokeWidth="2.5" /><path d="M76,70 L100,70 Q100,92 88,94 Q76,92 76,70Z" fill="#ffd23b" stroke="#b47c0a" strokeWidth="1.3" /><rect x="85" y="93" width="6" height="7" fill="#d79a10" /><rect x="79" y="99" width="18" height="6" rx="1.5" fill="#8a5a2b" /></>,
};
const HAND_FIST = { sword: [92, 104], lollipop: [87, 104], pencil: [86, 102], icecream: [90, 108], flag: [89, 100], trophy: [76, 104] };
const OFF = {
  apple: () => <><circle cx="15" cy="104" r="10" fill="#ef4444" /><path d="M15,94 Q16,89 19,87" stroke="#5a3a1a" strokeWidth="2" fill="none" /><path d="M17,92 Q24,86 26,92 Q21,95 17,92Z" fill="#22c55e" /><ellipse cx="11" cy="100" rx="2.5" ry="4" fill="#fff" opacity=".45" /></>,
  donut: () => <><circle cx="15" cy="104" r="8" fill="none" stroke="#d6a15e" strokeWidth="9" /><circle cx="15" cy="104" r="8" fill="none" stroke="#f472b6" strokeWidth="6" /><g stroke="#fff" strokeWidth="1.6" strokeLinecap="round"><path d="M9,98 l2,1 M20,98 l1,2 M10,110 l2,-1 M21,108 l1,-2" /></g></>,
  potion: () => <><rect x="11" y="86" width="10" height="6" rx="1" fill="#8a5a2b" /><path d="M12,92 L20,92 L20,97 Q29,103 25,114 Q16,122 7,114 Q3,103 12,97Z" fill="#a855f7" stroke="#6b21a8" strokeWidth="1.3" /><ellipse cx="11" cy="106" rx="2" ry="4" fill="#fff" opacity=".5" /></>,
  shield: () => <><path d="M3,88 L29,88 L29,103 Q29,118 16,125 Q3,118 3,103Z" fill="#3b82f6" stroke="#1e3a8a" strokeWidth="2" strokeLinejoin="round" /><path d="M16,92 V120 M7,103 H25" stroke="#fbbf24" strokeWidth="3" /></>,
};
const BACK = {
  devil: () => mirror(<path d={BAT} fill="#4c1d95" stroke="#2e1065" strokeWidth="1.3" strokeLinejoin="round" />),
  fairy: () => mirror(<g fill="#a5f3fc" opacity=".75" stroke="#22d3ee" strokeWidth="1.2"><ellipse cx="12" cy="70" rx="13" ry="23" transform="rotate(-35 12 70)" /><ellipse cx="14" cy="100" rx="8" ry="14" transform="rotate(35 14 100)" /></g>),
  butterfly: () => mirror(<g stroke="#7c2d12" strokeWidth="1.3"><ellipse cx="12" cy="70" rx="14" ry="22" transform="rotate(-35 12 70)" fill="#fb923c" /><ellipse cx="14" cy="101" rx="9" ry="14" transform="rotate(35 14 101)" fill="#f472b6" /><circle cx="6" cy="66" r="4" fill="#fff" opacity=".8" /></g>),
  balloons: () => <g><path d="M74,96 Q72,60 66,30 M74,96 Q82,60 88,22 M74,96 Q80,70 100,40" fill="none" stroke="#64748b" strokeWidth="1.2" /><ellipse cx="66" cy="20" rx="10" ry="12" fill="#60a5fa" /><ellipse cx="88" cy="12" rx="10" ry="12" fill="#f472b6" /><ellipse cx="100" cy="30" rx="10" ry="12" fill="#facc15" /></g>,
};

const WING = 'M26,88 C6,56 -16,60 -14,72 C-4,73 -14,82 -9,86 C0,86 -8,96 -1,99 C8,98 4,108 12,108 C20,108 26,100 26,96Z';

function Back({ look, u }) {
  if (look.back === 'cape') return <path d="M30,92 Q8,112 4,130 Q28,122 50,130 Q72,122 96,130 Q92,112 70,92Z" fill={`url(#${u}cape)`} />;
  if (look.back === 'angel') {
    const wing = <path d={WING} fill="#fff" stroke="#b9c6e0" strokeWidth="1.5" />;
    return <>{wing}<g transform="translate(101 0) scale(-1 1)">{wing}</g></>;
  }
  return BACK[look.back]?.() || null;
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
      {HEAD[head]?.()}
      {FACE[face]?.()}
      {HAND[hand] && <>{HAND[hand]()}{fist(...HAND_FIST[hand])}</>}
      {OFF[off] && <>{OFF[off]()}{fist(26, 111)}</>}
    </>
  );
}

// A hat covers the top of the flame: nothing of the body shows above this line (viewBox y), or the tips stick out
// around the hat and it looks like it floats behind the flame.
const HAT_CUT = { crown: 50, wizard: 51, gradcap: 47, party: 51, beanie: 51, chef: 49, santa: 51, pirate: 48, cowboy: 56, tophat: 52, viking: 52 };
// The part kept, as path data: a low dome under the hat. k and dx convert viewBox units to the live flame's pixels.
const underHat = (y, k = 1, dx = 0) => {
  const pt = (px, py) => `${(px * k + dx).toFixed(2)},${(py * k).toFixed(2)}`;
  return `M${pt(-40, y + 6)} L${pt(18, y + 6)} Q${pt(50, y - 8)} ${pt(82, y + 6)} L${pt(140, y + 6)} L${pt(140, 200)} L${pt(-40, 200)}Z`;
};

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
  const cut = HAT_CUT[look.head];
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
            {/* Clipped on a still wrapper, so the flicker cannot push the flame out past the hat. */}
            <div className="flame-hero__body" style={cut ? { clipPath: `path('${underHat(cut, 80 / 130, 0.23)}')` } : undefined}>
              <svg {...box} className="fb-glow"><g style={{ filter: 'blur(3px)' }}>{body(u)}</g></svg>
              <svg {...box} className="fb-outer">{body(u)}</svg>
              <svg {...box} className="fb-inner"><path d={INNER} fill={`url(#${u}i)`} /></svg>
            </div>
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
      {HAT_CUT[look.head] && <clipPath id={`${u}cut`}><path d={underHat(HAT_CUT[look.head])} /></clipPath>}
      <g clipPath={HAT_CUT[look.head] ? `url(#${u}cut)` : undefined}>
        {body(u)}
        <path d={INNER} fill={`url(#${u}i)`} />
      </g>
      {sheen(u)}
      {[35.5, 63].map((x) => <g key={x}><circle cx={x} cy="87" r="4.8" fill="#4a2a10" /><circle cx={x - 1.5} cy="85.2" r="1.7" fill="#fff8e8" /></g>)}
      <path d="M43,99 Q50,106 57,99" fill="none" stroke="rgba(60,20,0,.6)" strokeWidth="3.2" strokeLinecap="round" />
      <Front look={look} u={u} />
    </svg>
  );
}
