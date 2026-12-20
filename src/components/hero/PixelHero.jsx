import { useEffect, useMemo, useRef, useState } from 'react';
import { draw, heroConfig, HERO_MOODS } from '../../utils/pixelHero';
import { useProfile } from '../../context/ProfileContext';
import './hero.css';
import FlameHero from './FlameHero';

/** One drawing of a hero. `config` = the saved avatar; `mood` overrides the face. */
export default function PixelHero(props) {
  return props.config?.renderMode === 'pixel' ? <LegacyHero {...props} /> : <ThreeHero {...props} />;
}

function ThreeHero(props) {
  const { config, mood, rear, view = 'full', blinking, walkPet, interactive, guard, className = '', label } = props;
  const ref = useRef(null);
  const [failed, setFailed] = useState(false);
  const key = JSON.stringify(config || null);
  useEffect(() => {
    if (failed) return;
    let cancelled = false;
    let detach;
    const fallback = () => { if (!cancelled) setFailed(true); };
    import('./three/render.js').then(({ mount }) => {
      if (cancelled) return;
      const look = heroConfig(JSON.parse(key));
      if (mood && mood !== 'idle') Object.assign(look, HERO_MOODS[mood]);
      detach = mount(ref.current, {
        look, mood, rear, view, interactive, guard, walkPet, active: blinking || walkPet || interactive,
      }, fallback);
    }).catch(fallback);
    return () => { cancelled = true; detach?.(); };
  }, [key, mood, rear, view, blinking, walkPet, interactive, guard, failed]);

  if (failed) return <LegacyHero {...props} />;
  return <canvas key="three" ref={ref} width={160} height={160}
    className={`hero-canvas hero-three ${className}`} role={label ? 'img' : undefined}
    aria-label={label} aria-hidden={!label} tabIndex={interactive ? 0 : undefined} />;
}

function LegacyHero({ config, mood, view = 'full', blinking = false, walkPet = false, className = '', label }) {
  const ref = useRef(null);
  const petRef = useRef(null);
  const [blink, setBlink] = useState(false);
  const key = JSON.stringify(config || null);
  const look = useMemo(() => ({ ...heroConfig(JSON.parse(key)), ...(mood ? HERO_MOODS[mood] : null) }), [key, mood]);

  useEffect(() => {
    if (!blinking) return undefined;
    let timer;
    const tick = () => {
      timer = window.setTimeout(() => {
        if (document.visibilityState !== 'hidden') setBlink(true);
        timer = window.setTimeout(() => { setBlink(false); tick(); }, 180);
      }, 2600 + Math.random() * 2400);
    };
    tick();
    return () => window.clearTimeout(timer);
  }, [blinking]);

  const flame = look.species === 'flame';
  const walking = walkPet && view === 'full' && look.pet !== 'none';
  useEffect(() => { if (ref.current) draw(ref.current, walking ? { ...look, pet: 'none' } : look, view, blink, 0); }, [look, view, blink, walking, flame]);
  useEffect(() => { if (petRef.current) draw(petRef.current, look, 'pet', false, 0); }, [look, walking, flame, view]);
  const body = flame
    ? <FlameHero look={look} mood={mood} view={view} animated={view === 'full' && (blinking || walkPet)} className={className} label={label} />
    : <canvas ref={ref} className={`hero-canvas ${className}`.trim()} role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true} />;
  if (!walking && flame && view === 'full' && look.pet !== 'none') {
    return <div className="hero-walk">{body}<span className="hero-pet hero-pet--still" aria-hidden="true"><canvas ref={petRef} className="hero-canvas" /></span></div>;
  }
  if (!walking) return body;
  // The pet strolls back and forth in front of the hero.
  return (
    <div className="hero-walk">
      {body}
      <span className={`hero-pet hero-pet--${PET_MOTION[look.pet] || 'trot'}`} aria-hidden="true"><canvas ref={petRef} className="hero-canvas" /></span>
    </div>
  );
}

// How each pet moves while it walks (classes in hero.css). Unlisted pets trot.
const PET_MOTION = {
  bunny: 'bound', frog: 'bound', slime: 'bound', chick: 'bound',
  penguin: 'waddle', duck: 'waddle',
  ghost: 'float', flamelet: 'float', bee: 'float', dragon: 'float', owl: 'float', unicorn: 'float',
  turtle: 'crawl', hedgehog: 'crawl', koala: 'crawl',
  mouse: 'scurry', hamster: 'scurry',
  octopus: 'wiggle', axolotl: 'wiggle',
  robot: 'robot',
};

/** The signed-in student's own hero. */
export function MyHero(props) {
  const { profile } = useProfile();
  return <PixelHero config={profile?.avatar} {...props} />;
}
