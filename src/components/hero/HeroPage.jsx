import { tryItem } from '../../utils/flameCollection';
import { useState } from 'react';
import { doc, setDoc } from 'firebase/firestore';
import { db } from '../../firebase/config';
import { useAuth } from '../../context/AuthContext';
import { useProfile } from '../../context/ProfileContext';
import { useToast } from '../../context/ToastContext';
import { ACCENT, CLOTH, DEFAULT, HAIRC, IRIS, OPT, SKIN, heroConfig } from '../../utils/pixelHero';
import { balanceOf, isOwned, priceOf } from '../../utils/heroShop';
import { buyHeroItem } from '../../services/heroShopService';
import { FLAME_ITEMS } from './FlameHero';
import PixelHero from './PixelHero';

// The My Hero page: Wardrobe (what the student owns, colours) and Shop (what coins can buy, tried on before buying).
const GROUPS = {
  flameHat: ['Buddy hats', 'full'], flameWing: ['Buddy wings', 'full'],
  flameSkin: ['Flame finish', 'full'],
  flameCharm: ['Neckwear', 'full'],
  flameAura: ['Aura', 'full'],
  flameBase: ['Platform', 'full'],
  eyes: ['Eyes', 'head'], brows: ['Eyebrows', 'head'], mouth: ['Mouth', 'head'], ears: ['Ears', 'head'], hair: ['Hairstyle', 'head'],
  head: ['Headgear', 'head'], cls: ['Outfit', 'full'], hand: ['In hand', 'full'], off: ['Other hand', 'full'], back: ['On the back', 'full'],
  face: ['Accessories', 'head'], pet: ['Pet', 'full'], flameColor: ['Flame colour', 'full'],
};
const TABS = [
  ['face', 'Face', ['eyes', 'brows', 'mouth', 'face'], [['iris', 'Eye colour', IRIS], ['skin', 'Skin', SKIN]]],
  ['hair', 'Hair', ['hair'], [['hairColor', 'Hair colour', HAIRC]]],
  ['hat', 'Hat', ['head', 'ears'], []],
  ['outfit', 'Outfit', ['cls'], [['cloth', 'Main colour', CLOTH], ['accent', 'Trim colour', ACCENT]]],
  ['gear', 'Gear', ['hand', 'off', 'back'], []],
  ['pet', 'Pet', ['pet'], []],
];

// The flame has its own tabs: only items it can wear (shop ownership is shared with the pixel hero).
const FLAME_TABS = [
  ['special', 'Hats & wings', ['flameHat', 'flameWing'], []],
  ['style', 'Style', ['flameSkin', 'flameCharm'], []],
  ['effects', 'Effects', ['flameAura', 'flameBase'], []],
  ['colour', 'Colour', ['flameColor'], []],
  ['hat', 'Hat', ['head'], []],
  ['face', 'Face', ['face'], []],
  ['gear', 'Gear', ['hand', 'off', 'back'], []],
  ['pet', 'Pet', ['pet'], []],
];

const CLASSIC_FLAME_TABS = FLAME_TABS.slice(2);
const THREE_GEAR = {
  hand: ['pinwheel', 'heartrod', 'sunstick', 'cloverrod', 'skewer'],
  off: ['pearlorb', 'panda', 'macaron', 'melon', 'camera'],
  back: ['sunfan', 'leafpair', 'comets', 'bowsilk', 'cloudpack'],
};

export default function HeroPage({ onBack }) {
  const { user } = useAuth();
  const { profile } = useProfile();
  const { showToast } = useToast();
  const [mode, setMode] = useState('wardrobe');     // 'wardrobe' | 'shop'
  const [tab, setTab] = useState('hair');
  const [draft, setDraft] = useState(null);         // null = showing what is saved
  const [trying, setTrying] = useState(null);       // { group, id } tried on in the shop
  const [guard, setGuard] = useState(false);
  const [busy, setBusy] = useState(false);

  const saved = heroConfig(profile?.avatar);
  const look = draft || saved;
  const preview = (key, value) => look.renderMode === 'pixel'
    ? { ...look, [key]: value }
    : tryItem(look, key, value);
  const shown = trying ? preview(trying.group, trying.id) : look;
  const balance = balanceOf(profile);
  const price = trying ? priceOf(trying.group, trying.id) : 0;
  const flame = look.species === 'flame';
  const pixel = look.renderMode === 'pixel';
  const tabs = flame ? (pixel ? CLASSIC_FLAME_TABS : FLAME_TABS) : TABS;
  const current = tabs.find((t) => t[0] === tab) || tabs[0];
  const set = (key, value) => setDraft(preview(key, value));
  const selectHero = (id) => {
    const next = { ...look, species: id };
    // Keep equipped items and previously saved colours when changing bodies.
    if (!profile?.avatar && !draft) {
      if (id === 'flame') next.flameColor = 'purple';
      if (id === 'aria') Object.assign(next, { hairColor: HAIRC[1], cloth: CLOTH[2] });
    }
    setTab(id === 'flame' ? 'special' : 'hair');
    setDraft(next);
    setMode('wardrobe');
    setTrying(null);
  };
  const switchMode = (m) => { setMode(m); setTrying(null); };

  const run = async (work, done) => {
    if (!user?.uid || busy) return;
    setBusy(true);
    try {
      await work();
      setDraft(null);
      setTrying(null);
      showToast(done, 'success');
    } catch (err) {
      console.error('Hero save failed:', err);
      showToast(err?.message === 'not-enough-coins' ? 'Not enough coins yet.' : 'Could not save. Check your connection.', 'error');
    } finally { setBusy(false); }
  };
  const save = () => run(() => setDoc(doc(db, 'users', user.uid), { avatar: look }, { merge: true }), 'Your hero is saved!');
  const buy = () => run(() => buyHeroItem(user.uid, trying.group, trying.id, shown), 'New item unlocked!');

  return (
    <div className="hero-page">
      <header className="hero-top">
        {onBack && <button type="button" className="hero-btn" onClick={onBack}>‹ Back</button>}
        <h1>My Hero</h1>
        <span className="hero-xp" aria-live="polite">🪙 {balance.toLocaleString()} coins</span>
      </header>
      <div className="hero-modes" role="tablist">
        {[['wardrobe', '👕 Wardrobe'], ['shop', '🛍️ Shop']].map(([key, label]) => (
          <button key={key} type="button" role="tab" aria-selected={mode === key} className={`hero-mode${mode === key ? ' is-on' : ''}`} onClick={() => switchMode(key)}>{label}</button>
        ))}
      </div>

      <div className="hero-modes" role="group" aria-label="Character">
        {OPT.species.map(([id, label]) => (
          <button key={id} type="button" aria-pressed={look.species === id} className={`hero-mode${look.species === id ? ' is-on' : ''}`} onClick={() => selectHero(id)}>{label}</button>
        ))}
      </div>

      <div className="hero-modes hero-render" role="group" aria-label="Avatar style">
        {['3d', 'pixel'].map(style => (
          <button key={style} type="button" disabled={busy} aria-pressed={look.renderMode === style}
            className={`hero-mode${look.renderMode === style ? ' is-on' : ''}`}
            onClick={() => { set('renderMode', style); switchMode('wardrobe'); }}>
            {style === '3d' ? '3D' : 'Pixel'}
          </button>
        ))}
      </div>
      <div className="hero-maker">
        <div className="hero-side">
          <div className="hero-stage"><PixelHero config={shown} blinking interactive={!pixel} guard={!flame && guard} label={pixel ? "Your classic avatar" : "Your hero. Drag or use arrow keys to rotate. Press Home to face forward."} /></div>
          <small className="hero-turn">{pixel ? 'Classic view · 3D gear stays saved' : 'Drag to rotate · Double-tap for front view'}</small>
          {!pixel && !flame && <button type="button" className="hero-btn" onClick={() => setGuard(!guard)}>
            {guard ? 'Preview relaxed pose' : 'Preview guard pose'}
          </button>}
          {trying ? (
            <div className="hero-buy">
              <b>{OPT[trying.group].find((o) => o[0] === trying.id)?.[1]} · {price} coins</b>
              {balance < price && <span>You need {price - balance} more coins. Finish Bingo lines to earn them.</span>}
              <button type="button" className="hero-btn hero-btn--primary" disabled={busy || balance < price} onClick={buy}>{busy ? 'Buying…' : 'Buy and wear'}</button>
              <button type="button" className="hero-btn" onClick={() => setTrying(null)}>Not now</button>
            </div>
          ) : mode === 'wardrobe' && (
            <div className="hero-actions">
              <button type="button" className="hero-btn hero-btn--primary" disabled={!draft || busy} onClick={save}>{busy ? 'Saving…' : 'Save my hero'}</button>
              <button type="button" className="hero-btn" onClick={() => setDraft({ ...DEFAULT, renderMode: look.renderMode, species: look.species })}>Start over</button>
            </div>
          )}
        </div>

        <div className="hero-panel">
          <div className="hero-tabs" role="tablist">
            {tabs.map(([key, label]) => <button key={key} type="button" role="tab" aria-selected={current[0] === key} className={`hero-tab${current[0] === key ? ' is-on' : ''}`} onClick={() => { setTab(key); setTrying(null); }}>{label}</button>)}
          </div>
          {current[2].map((group) => {
            const [label, view] = GROUPS[group];
            const items = OPT[group].filter(([id]) => {
              if (pixel && flame && FLAME_ITEMS[group] && !FLAME_ITEMS[group].includes(id)) return false;
              if (pixel && THREE_GEAR[group]?.includes(id)) return false;
              return isOwned(profile, group, id) === (mode === 'wardrobe');
            });
            return (
              <div key={group}>
                <div className="hero-label">{label}</div>
                {items.length === 0 ? <p className="hero-none">{mode === 'shop' ? 'You own everything here 🎉' : 'Nothing yet. Look in the Shop.'}</p> : (
                  <div className="hero-opts">
                    {items.map(([id, name, cost]) => {
                      const on = mode === 'shop' ? trying?.group === group && trying?.id === id : look[group] === id && (pixel || group !== 'flameColor' || look.flameSkin === 'none');
                      return (
                        <button key={id} type="button" className={`hero-opt${on ? ' is-on' : ''}`} aria-pressed={on} onClick={() => (mode === 'shop' ? setTrying({ group, id }) : set(group, id))}>
                          <PixelHero config={preview(group, id)} view={view} rear={group === 'back'} />
                          {name}
                          {mode === 'shop' && <span className={`hero-price${balance < cost ? ' is-short' : ''}`}>🪙 {cost}</span>}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
          {mode === 'wardrobe' && current[3].map(([key, label, colours]) => (
            <div key={key}>
              <div className="hero-label">{label}</div>
              <div className="hero-swatches">
                {colours.map((c) => <button key={c} type="button" className={`hero-sw${look[key] === c ? ' is-on' : ''}`} style={{ background: c }} aria-label={`${label} ${c}`} aria-pressed={look[key] === c} onClick={() => set(key, c)} />)}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
