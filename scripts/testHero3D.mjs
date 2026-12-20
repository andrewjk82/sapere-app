import { flameCollection, tryItem } from '../src/utils/flameCollection.js';
import { isOwned, priceOf } from '../src/utils/heroShop.js';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { OPT, heroConfig, heroPack } from '../src/utils/pixelHero.js';
import { createHero } from '../src/components/hero/three/model.js';
import { Box3 } from 'three';
const paidItems = new Set();
let count = 0,
  paid = 0;
function measure(look) {
  const m = createHero(look);
  m.update(1);
  m.root.updateMatrixWorld();
  const hash = createHash('sha256');
  m.root.traverseVisible((node) => {
    if (!node.geometry) return;
    hash.update(JSON.stringify([node.matrixWorld.elements, node.material.color]));
    hash.update(node.geometry.attributes.position.array);
    if (node.geometry.attributes.color) hash.update(node.geometry.attributes.color.array);
  });
  const bounds = new Box3().setFromObject(m.root);
  for (const v of [...bounds.min, ...bounds.max]) assert(Number.isFinite(v));
  m.update(1.25, 1);
  m.root.updateMatrixWorld();
  m.root.traverse((n) => assert(n.matrixWorld.elements.every(Number.isFinite)));
  m.dispose();
  return hash.digest('hex');
}
for (const species of ['hero', 'aria', 'flame']) {
  for (const [group, options] of Object.entries(OPT)) {
    if (['species', 'border'].includes(group)) continue;
    if (
      species === 'flame'
        ? !['head', 'face', 'hand', 'off', 'pet', 'back', 'flameSkin', 'flameCharm', 'flameAura', 'flameBase', 'flameHat', 'flameWing', 'flameColor'].includes(group)
        : group.startsWith('flame')
    )
      continue;
    const seen = new Map();
    for (const [id, , price] of options) {
      const look = heroConfig({ species, [group]: id });
      assert.deepEqual(heroConfig(heroPack(look)), look);
      const sig = measure(look);
      assert(!seen.has(sig), species + ' ' + group + ' ' + id + ' matches ' + seen.get(sig));
      seen.set(sig, id);
      count++;
      if (price > 0) {
        paid++;
        paidItems.add(group + ':' + id);
      }
    }
  }
}
for (const [group, options] of Object.entries(OPT))
  for (const [id, , price] of options) {
    if (price > 0) assert(paidItems.has(group + ':' + id));
  }
console.log({ count, paid, uniquePaid: paidItems.size });

// Measure in the same local space as the cap, even when the buddy jumps.
for (const head of ['gradcap', 'headphones']) {
  const model = createHero(heroConfig({ species: 'flame', head }));
  const tip = model.root.getObjectByName('CrownFlare');
  for (let i = 0; i < 90; i++) {
    model.update(i / 30, Math.sin((i * Math.PI) / 90) ** 2);
    const pos = tip.geometry.attributes.position;
    const top = tip.geometry.morphAttributes.position.reduce(
      (y, attr, j) => y + attr.getY(0) * tip.morphTargetInfluences[j],
      pos.getY(0),
    );
    assert(head === 'gradcap' ? top < 1.18 : top > 1.5);
  }
  model.dispose();
}

for (const back of ['angel', 'dragonwings', 'butterfly', 'fairy', 'devil']) {
  for (const species of ['hero', 'aria', 'flame']) {
    const model = createHero(heroConfig({ species, back }));
    const [left, right] = ['WingL', 'WingR'].map((name) => model.root.getObjectByName(name));
    const anchor = left.position.clone();
    const sample = (t) => {
      model.update(t);
      assert(left.position.equals(anchor));
      assert.equal(left.rotation.y, -right.rotation.y);
      assert.equal(left.rotation.z, -right.rotation.z);
      return left.rotation.y;
    };
    const start = sample(0);
    assert.notEqual(start, sample(0.33));
    assert.equal(start, sample(0));
    if (back === 'angel') assert(Math.abs(sample(4) - start) < 1e-7);
    model.dispose();
  }
}

// Inspect animation in model-local coordinates rather than counting the hero's own bob.
for (const [id] of OPT.pet) {
  if (id === 'none') continue;
  const model = createHero(heroConfig({ species: 'flame', pet: id }));
  const pet = model.root.getObjectByName('Pet');
  let min = Infinity,
    max = -Infinity,
    low = Infinity,
    high = -Infinity;
  const hem = pet.getObjectByName('GhostHem')?.geometry.attributes.position;
  const wing = pet.getObjectByName('FlightL');
  const startWing = wing?.rotation.z;
  const startHem = hem?.getY(hem.count - 1);
  for (let frame = 0; frame <= 120; frame++) {
    model.update(frame / 8, 0, true);
    min = Math.min(min, pet.position.x);
    max = Math.max(max, pet.position.x);
    low = Math.min(low, pet.position.y);
    high = Math.max(high, pet.position.y);
  }
  assert(min < -1.4 && max > 1.4, id);
  if (['dragon', 'owl', 'bee', 'unicorn'].includes(id)) {
    assert(high - low > 1.2 && wing, id);
    model.update(0.037, 0, true);
    assert.notEqual(wing.rotation.z, startWing);
  }
  if (id === 'ghost') {
    assert(hem);
    assert.notEqual(hem.getY(hem.count - 1), startHem);
    assert.equal(hem.getY(hem.count - 1), hem.getY(hem.count - 49));
  }
  model.dispose();
}
console.log('Pet travel, wing strokes and ghost hem passed');

for (let i = 1; i <= 12; i++) {
  let outfit = { species: 'flame', head: 'wizard', back: 'angel', pet: 'ghost' };
  for (const [key, options] of Object.entries(flameCollection)) {
    const [id, , cost] = options[i];
    outfit = tryItem(outfit, key, id);
    assert.equal(priceOf(key, id), cost);
    assert.equal(isOwned({}, key, id), i <= 2);
    assert(isOwned({ heroOwned: [key + ':' + id] }, key, id));
  }
  const restored = heroConfig(heroPack(outfit));
  for (const [key, value] of Object.entries(outfit)) assert.equal(restored[key], value);
  assert.equal(restored.head, 'none');
  assert.equal(restored.back, 'none');
  assert.equal(tryItem(restored, 'head', 'wizard').flameHat, 'none');
  assert.equal(tryItem(restored, 'back', 'angel').flameWing, 'none');
  const model = createHero(restored);
  const wings = model.root.children.filter(n => n.name === 'Buddy wing');
  assert.equal(wings.length, 2);
  model.update(0);
  const start = wings[0].rotation.y;
  model.update(0.9);
  assert.notEqual(wings[0].rotation.y, start);
  assert.equal(wings[0].rotation.y, -wings[1].rotation.y);
  model.dispose();
  measure(restored);
}
console.log('12 Flame Buddy outfits, prices and ownership passed');

for (const slot of ['hand', 'off', 'back']) {
  const free = OPT[slot].filter(([id]) => id !== 'none' && isOwned({}, slot, id));
  assert(free.length >= 5, slot + ' needs free starter gear');
}

assert.equal(heroConfig({}).renderMode, '3d');
assert.equal(heroConfig({ renderMode: 'unknown' }).renderMode, '3d');
for (const species of ['hero', 'aria', 'flame']) {
  const classic = heroConfig({ species, renderMode: 'pixel', flameWing: 'mint', pet: 'frog' });
  assert.deepEqual(heroConfig(heroPack(classic)), classic);
}
