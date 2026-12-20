import { tryItem } from '../../src/utils/flameCollection.js';
import { mount } from '../../src/components/hero/three/render.js';
import { OPT, heroConfig, SKIN, HAIRC, CLOTH, ACCENT, IRIS } from '../../src/utils/pixelHero.js';
const $ = (s) => document.querySelector(s);
const looks = [
  heroConfig({
    cloth: '#8050ef',
    iris: '#2fa764',
    head: 'crown',
    hand: 'sword',
    off: 'shield',
    cls: 'knight',
    back: 'angel',
    pet: 'dragon',
  }),
  heroConfig({
    species: 'aria',
    hairColor: '#802c32',
    cls: 'wizard',
    head: 'wizard',
    cloth: '#8159ce',
    iris: '#8a5636',
    hand: 'staff',
    off: 'potion',
    pet: 'cat',
  }),
  heroConfig({ species: 'flame', flameColor: 'orange', head: 'none' }),
];
const colours = { skin: SKIN, hairColor: HAIRC, cloth: CLOTH, accent: ACCENT, iris: IRIS };
const labels = {
  pet: 'Pet',
  head: 'Headgear',
  face: 'Accessories',
  hand: 'In hand',
  off: 'Other hand',
  back: 'Back',
  hair: 'Hair',
  cls: 'Outfit',
  eyes: 'Eyes',
  mouth: 'Mouth',
  brows: 'Brows',
  ears: 'Ears',
  flameSkin: 'Flame finish',
  flameCharm: 'Neckwear',
  flameAura: 'Aura',
  flameHat: 'Buddy hats',
  flameWing: 'Buddy wings',
  flameBase: 'Platform',
  flameColor: 'Flame colour',
  hairColor: 'Hair colour',
  skin: 'Skin',
  cloth: 'Fabric',
  accent: 'Trim',
  iris: 'Eye colour',
};
let rear = true;
let current = 2,
  stop;
function repaint(cheer = false) {
  stop?.();
  $('#guard').hidden = current === 2;
  stop = mount(
    $('canvas'),
    {
      look: looks[current],
      active: true,
      interactive: true,
      rear,
      guard: current !== 2 && $('#guard').checked,
      mood: cheer ? 'cheer' : 'idle',
    },
    () => {
      $('#notice').textContent = 'WebGL 2 unavailable. Try another browser.';
    },
  );
}
function switchHero(i) {
  current = i;
  $('#next').hidden = i !== 2;
  rear = false;
  $('#turn').textContent = rear ? 'Front view' : 'Back view';
  const look = looks[i];
  document.querySelectorAll('nav button').forEach((b, j) => b.setAttribute('aria-pressed', i === j));
  $('#controls').replaceChildren();
  for (const [key, name] of Object.entries(labels)) {
    if (
      i === 2
        ? ![
            'head',
            'face',
            'hand',
            'off',
            'back',
            'pet',
            'flameSkin',
            'flameCharm',
            'flameAura',
            'flameBase',
            'flameHat',
            'flameWing',
            'flameColor',
          ].includes(key)
        : key.startsWith('flame')
    )
      continue;
    const label = document.createElement('label'),
      select = document.createElement('select');
    label.textContent = name;
    const choices = OPT[key] || [...new Set([look[key], ...colours[key]])].map((v) => [v, v]);
    for (const [id, title] of choices) select.add(new Option(title, id));
    select.value = look[key];
    select.onchange = () => {
      Object.assign(look, tryItem(look, key, select.value));
      if (i === 2) return switchHero(i);
      repaint();
    };
    label.append(select);
    $('#controls').append(label);
  }
  repaint();
}
document.querySelectorAll('nav button').forEach((b, i) => (b.onclick = () => switchHero(i)));
const slots = ['flameSkin', 'flameCharm', 'flameAura', 'flameBase', 'flameHat', 'flameWing'];
function nextLook() {
  const index = OPT.flameSkin.findIndex(([id]) => id === looks[2].flameSkin);
  for (const key of slots)
    looks[2] = tryItem(looks[2], key, OPT[key][1 + (index % (OPT[key].length - 1))][0]);
}
nextLook();
$('#next').onclick = () => {
  nextLook();
  switchHero(2);
};
$('#guard').onchange = () => repaint();
$('#cheer').onclick = () => repaint(true);
$('#reset').onclick = () => {
  looks[current] = heroConfig({ species: looks[current].species });
  switchHero(current);
};
switchHero(current);

$('#turn').onclick = () => {
  rear = !rear;
  $('#turn').textContent = rear ? 'Front view' : 'Back view';
  repaint();
};
