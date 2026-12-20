import { dressFlame } from './flameCollection.js';
import * as T from 'three';
import { equip } from './items.js';
const palette = {
  orange: 0xff8438,
  blue: 0x388de9,
  green: 0x76be3c,
  purple: 0x8050ef,
  red: 0xe64441,
  pink: 0xf669ac,
  teal: 0x19bca5,
  gold: 0xffcc31,
};
// Closed hats sit at y = 0.82. Open accessories leave the flame free.
const closedHats = new Set([
  'cap',
  'hood',
  'helm',
  'wizard',
  'beanie',
  'pirate',
  'chef',
  'gradcap',
  'santa',
  'frog',
  'party',
  'cowboy',
  'tophat',
  'viking',
  'mushroom',
  'beret',
  'bandana',
  'propeller',
]);

export function createHero(look, mood, guard = false) {
  const flame = look.species === 'flame',
    girl = look.species === 'aria';
  const customHat = flame && look.flameHat && look.flameHat !== 'none';
  const customWing = flame && look.flameWing && look.flameWing !== 'none';
  if (customHat || customWing) look = { ...look, ...(customHat && { head: 'none' }), ...(customWing && { back: 'none' }) };
  const covered = customHat || (flame && closedHats.has(look.head));
  const color = flame ? palette[look.flameColor] : look.cloth;
  const coat =
    {
      knight: 0x8998af,
      labcoat: 0xfffbef,
      chef: 0xfffbef,
      ninja: 0x352f48,
      pirate: 0x372743,
      astronaut: 0xdaddef,
      suit: 0x232639,
    }[look.cls] || color;
  const sleeve = ['tee', 'sport', 'dress'].includes(look.cls)
    ? look.skin
    : look.cls === 'student'
      ? 0xffedd6
      : coat;
  const gear =
    look.head === 'headphones'
      ? 'Headphones'
      : look.head === 'halo'
        ? 'Halo'
        : look.face === 'glasses'
          ? 'Glasses'
          : 'None';
  const root = new T.Group();
  // Paint local highlights and soft occlusion into the mesh so GLB viewers retain them.
  function paint(m, fn) {
    const g = m.geometry,
      p = g.attributes.position,
      colors = [];
    for (let i = 0; i < p.count; i++) colors.push(...fn(p.getX(i), p.getY(i), p.getZ(i), i));
    g.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
    m.material.vertexColors = true;
    return m;
  }
  function mesh(p, geo, c, x, y, z) {
    let m = new T.Mesh(
      geo,
      new T.MeshStandardMaterial({
        color: c,
        roughness: c === gold || c === 0xffcd71 ? 0.31 : c === 0x241935 ? 0.23 : 0.59,
      }),
    );
    p.add(m);
    m.position.set(x, y, z);
    return m;
  }
  function ball(p, c, x, y, z, a, b = a, d = a) {
    let m = mesh(p, new T.SphereGeometry(1, 24, 16), c, x, y, z);
    m.scale.set(a, b, d);
    return m;
  }
  function tube(p, c, pts, size) {
    return mesh(
      p,
      new T.TubeGeometry(
        new T.CatmullRomCurve3(pts.map((v) => new T.Vector3(...v))),
        14,
        size,
        7,
        false,
      ),
      c,
      0,
      0,
      0,
    );
  }
  const ink = 0x241935,
    skin = look.skin,
    gold = 0xffba28,
    white = 0xfffbef;
  let head,
    body,
    arms,
    eyes,
    tails = [];
  const dark = 0x352f48,
    trim = look.accent,
    milk = 0xffedd6,
    leather = 0x372743;
  function joint(p, name, x, y, z) {
    let m = new T.Group();
    p.add(m);
    m.name = name;
    m.position.set(x, y, z);
    return m;
  }
  // Rings describe the silhouette from bottom to top, including the offset of each cross section.
  function loft(p, c, rows, power = 1) {
    const g = new T.BufferGeometry(),
      pos = [],
      idx = [],
      N = 32,
      f = (x) => Math.sign(x) * Math.pow(Math.abs(x), power);
    rows.forEach(([y, w, d, x = 0, z = 0], j) => {
      for (let i = 0; i < N; i++) {
        const a = (i * Math.PI * 2) / N,
          k = j * N + i,
          l = j * N + ((i + 1) % N);
        pos.push(x + w * f(Math.sin(a)), y, z + d * f(Math.cos(a)));
        if (j) idx.push(k - N, l - N, k, l - N, l, k);
      }
    });
    for (let i = 1, k = (rows.length - 1) * N; i < N - 1; i++)
      idx.push(0, i + 1, i, k, k + i, k + i + 1);
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    return mesh(p, g, c, 0, 0, 0);
  }
  function star(p, x, y, z, k) {
    const a = new T.Shape();
    for (let i = 0; i < 10; i++) {
      const t = (i * Math.PI) / 5,
        r = k * (i % 2 ? 0.51 : 1);
      a[i ? 'lineTo' : 'moveTo'](Math.sin(t) * r, Math.cos(t) * r);
    }
    a.closePath();
    mesh(
      p,
      new T.ExtrudeGeometry(a, {
        depth: 0.013,
        bevelThickness: 0.007,
        bevelSize: 0.007,
        bevelSegments: 2,
      }),
      trim,
      x,
      y,
      z,
    );
  }
  // A tapered lock with a curved centre line and narrow specular ridge.
  function lock(c, path, width, depth) {
    const curve = new T.CatmullRomCurve3(path.map((v) => new T.Vector3(...v))),
      pos = [],
      idx = [],
      stripe = [];
    for (let i = 0; i <= 16; i++) {
      const t = i / 16,
        v = curve.getPoint(t),
        dir = curve.getTangent(t),
        a = new T.Vector3(-dir.y, dir.x, 0).normalize(),
        b = new T.Vector3().crossVectors(dir, a).normalize(),
        k = (1 - t) ** 0.72 * (0.66 + Math.sin(t * Math.PI));
      for (let j = 0; j < 12; j++) {
        const angle = (j * Math.PI) / 6,
          h = i * 12 + j,
          l = i * 12 + ((j + 1) % 12);
        let u = v
          .clone()
          .addScaledVector(a, Math.cos(angle) * k * width)
          .addScaledVector(b, Math.sin(angle) * k * depth);
        pos.push(...u.toArray());
        if (i) idx.push(h - 12, l - 12, h, l - 12, l, h);
        if (j === 3 && i >= 3 && i < 13) stripe.push(u.toArray());
      }
    }
    let g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    const strand = mesh(head, g, c, 0, 0, 0);
    strand.material.side = T.DoubleSide;
    paint(strand, (x, y, z, i) => {
      const t = Math.floor(i / 12) / 16;
      const band =
        0.62 +
        0.48 * Math.sin(t * 3.14) +
        0.39 * Math.exp(-(((t - 0.45) * 9) ** 2)) +
        0.13 * Math.cos((i * Math.PI) / 2);
      return [band, band, band * 1.04];
    });
    tube(head, c === 0xe6e0f8 ? white : flame ? 0xffd265 : girl ? 0xc05444 : 0x643e47, stripe, 0.007);
  }
  let hands = [],
    happy = [];
  let flames = [],
    sparks = [];

  // Stationary base and independent, upward bursts.
  function ignite(m, side) {
    const g = m.geometry,
      v = g.attributes.position;
    g.morphTargetsRelative = true;
    g.morphAttributes.position = [0, 1].map((j) => {
      const delta = [];
      for (let i = 0; i < v.count; i++) {
        const x = v.getX(i),
          y = v.getY(i),
          z = v.getZ(i);
        const h = Math.max(0, side ? y : y / 1.63);
        const u = covered ? (side ? 0.18 : 0) * h ** 4 : h ** 4;
        delta.push((j ? 0.072 : -0.05) * u - 0.14 * x * u, (j ? 0.155 : 0.245) * u, -0.14 * z * u);
      }
      return new T.Float32BufferAttribute(delta, 3);
    });
    m.name = side < 0 ? 'LeftFlare' : side ? 'RightFlare' : 'CrownFlare';
    m.updateMorphTargets();
    m.material.emissive.setHex(color);
    m.material.emissiveIntensity = 0.18;
    flames.push(m);
  }
  function flicker(t, w) {
    const p = (Math.PI * t) / 2;
    flames.forEach((m, i) => {
      const speed = 6 + i;
      const pulse = (n, offset) =>
        Math.max(0, Math.sin(n * p + offset + 0.72 * Math.sin(3 * p + i))) ** 2;
      const a = pulse(speed, i * 2.3),
        b = pulse(9 - i, 1.4 + i);
      const k = (gear === 'Halo' ? 0.22 : 0.39) * (1 + 0.35 * w);
      m.morphTargetInfluences[0] = a * k;
      m.morphTargetInfluences[1] = b * k;
      m.material.emissiveIntensity = 0.09 + 0.035 * a + 0.021 * b + 0.09 * w;
    });
    sparks.forEach((m, i) => {
      const f = (t * (i % 2 ? 0.75 : 0.5) + i * 0.381966) % 1,
        s = i % 2 ? 1 : -1;
      const a = p * (3 + (i % 3)) + i * 2.45;
      const r = i % 3 === 0 ? 0.47 : 1.08;
      m.position.set(
        s * (r + 0.043 * Math.sin(a) + 0.105 * f),
        0.54 + (r < 1 ? 0.72 : 0) + f * (1.17 + 0.27 * w),
        -0.3 + 0.39 * Math.cos(a),
      );
      m.scale.setScalar(0.001 + Math.sin(f * Math.PI) ** 2 * w);
    });
  }
  const motions = [];
  function hoverHalo(halo) {
    const y = halo.position.y;
    motions.push((t, win) => {
      halo.position.y = y + 0.049 * Math.sin(t * 2.08) + 0.062 * win;
      halo.material.emissive.copy(halo.material.color);
      halo.material.emissiveIntensity = 0.22 + 0.13 * Math.sin(t * 2.08) + 0.26 * win;
    });
    return halo;
  }
  function buddy() {
    hands = [];
    happy = [];
    flames = [];
    sparks = [];
    let y = -0.15;
    let g = new T.SphereGeometry(1, 64, 48),
      v = g.attributes.position;
    for (let j = 0; j < v.count; j++) {
      let a = v.getY(j),
        k = 1.13 * (1 - 0.55 * a - 0.105 * Math.max(0, a) ** 5);
      // Round the crown into the hat, leaving the face and side flares intact.
      const height = a * 1.56 + 0.022 * Math.max(0, a) ** 3;
      const fitted = covered && height > 0.64;
      v.setXYZ(
        j,
        v.getX(j) * k + (covered ? 0 : 0.29 * Math.max(0, a) ** 4),
        fitted ? 0.64 + 0.32 * Math.tanh((height - 0.64) / 0.32) : height,
        v.getZ(j) * k * 0.85,
      );
    }
    g.computeVertexNormals();
    paint(mesh(root, g, color, 0, 0, 0), (x, y) => {
      const t = (y + 1.56) / 3.12;
      return [0.54 + t * 0.89, 0.48 + 0.95 * t, 0.75 + 0.38 * t];
    });

    ignite(root.children[0], 0);
    for (const s of [-1, 1]) {
      const m = ball(root, color, s * 0.82, -0.33, -0.36, 0.54, 1.13, 0.54);
      const v = m.geometry.attributes.position;
      for (let j = 0; j < v.count; j++) {
        const h = Math.max(0, v.getY(j)),
          k = 1 - 0.65 * h * h;
        v.setX(j, v.getX(j) * k + s * 0.19 * h * h);
        v.setZ(j, v.getZ(j) * k);
      }
      m.geometry.computeVertexNormals();
      m.rotation.z = -s * 0.34;
      ignite(m, s);
    }
    for (let i = 0; !covered && i < 3; i++) {
      const a = joint(root, 'Spark' + i, 0, 0, 0);
      const c = new T.Color(color).lerp(new T.Color(0xffffff), 0.25);
      const dot = ball(a, c, 0, 0, 0, 0.026 + 0.01 * (i % 3), 0.069, 0.028);
      dot.material.emissive.copy(c);
      dot.material.emissiveIntensity = 0.55;
      sparks.push(a);
    }
    ball(root, white, 0, -0.56, 0.63, 0.92, 0.96, 0.52);
    for (let s of [-1, 1]) {
      let z = flame ? 1.075 : 0.869;
      let eye = new T.Group();
      eye.name = 'Eye' + s;
      root.add(eye);
      eye.position.set(s * 0.365, y, z);
      eyes.push(eye);
      const smileEye = joint(root, 'Joy' + s, s * 0.365, y, z + 0.049);
      happy.push(smileEye);
      tube(
        smileEye,
        ink,
        [
          [-0.094, -0.025, 0],
          [0, 0.048, 0.011],
          [0.094, -0.025, 0],
        ],
        0.024,
      );
      ball(eye, ink, 0, 0, 0, 0.097, 0.14, 0.068);
      ball(eye, 0x795493, 0, -0.056, 0.054, 0.066, 0.058, 0.019);
      ball(eye, white, -0.026, 0.049, 0.065, 0.029);
      ball(eye, white, 0.036, -0.054, 0.074, 0.012);
      ball(root, 0xff8789, s * 0.55, y - 0.178, z - (flame ? 0.052 : 0.113), 0.126, 0.066, 0.052);
      let h = new T.Group();
      h.name = 'Hand' + s;
      root.add(h);
      hands.push(h);
      h.position.set(s * (flame ? 1.12 : 0.68), flame ? -0.55 : -0.61, 0.23);
      ball(h, color, s * 0.1, -0.17, 0, 0.226, 0.34, 0.25).rotation.z = s * 0.43;
      ball(h, flame ? white : skin, s * 0.23, -0.43, 0.065, 0.198);
    }
    let z = flame ? 1.16 : 0.93;
    tube(
      root,
      ink,
      [
        [-0.129, y - 0.193, z - 0.013],
        [-0.068, y - 0.25, z],
        [0, y - 0.266, z],
        [0.068, y - 0.25, z],
        [0.129, y - 0.193, z - 0.013],
      ],
      0.029,
    );
    if (gear === 'Headphones') {
      let w = flame ? 1.24 : 1.13;
      tube(
        root,
        ink,
        [
          [-w, y, 0],
          [-w * 0.88, y + 0.89, 0],
          [0, y + 1.48, 0],
          [w * 0.88, y + 0.89, 0],
          [w, y, 0],
        ],
        0.103,
      );
      for (let s of [-1, 1]) {
        ball(root, ink, s * w, y, 0, 0.24, 0.45, 0.43);
        ball(root, white, s * (w + 0.125), y, 0, 0.21, 0.387, 0.37);
        mesh(root, new T.TorusGeometry(0.29, 0.015, 10, 48), gold, s * (w + 0.265), y, 0).rotation.y =
          Math.PI / 2;
        ball(root, gold, s * (w + 0.295), y, 0, 0.066, 0.215, 0.215);
      }
    }
    if (gear === 'Halo') {
      let halo = mesh(root, new T.TorusGeometry(0.64, 0.07, 16, 64), gold, 0, flame ? 1.92 : 2.24, 0);
      hoverHalo(halo).rotation.x = 1.36;
      halo.rotation.y = 0.16;
    }
    if (look.face === 'glasses') {
      for (let s of [-1, 1])
        mesh(root, new T.TorusGeometry(0.29, 0.034, 12, 48), ink, s * 0.367, y, z + 0.08);
      tube(
        root,
        ink,
        [
          [-0.085, y, z + 0.08],
          [0, y + 0.04, z + 0.08],
          [0.085, y, z + 0.08],
        ],
        0.03,
      );
    }
  }
  function build() {
    root.traverse((m) => {
      m.geometry?.dispose();
      m.material?.dispose();
    });
    root.clear();
    flames = [];
    sparks = [];
    root.position.y = 0;
    root.rotation.z = 0;
    eyes = [];
    arms = [];
    tails = [];
    if (flame) return buddy();
    body = joint(root, 'Spine', 0, -0.59, 0);
    head = joint(body, 'Head', 0, 1.04, 0);
    const face = loft(
      head,
      skin,
      [
        [-0.12, 0.08, 0.14, 0, 0.32],
        [-0.065, 0.33, 0.4, 0, 0.17],
        [0.05, 0.55, 0.56, 0, 0.075],
        [0.23, 0.701, 0.663],
        [0.48, 0.763, 0.69],
        [0.82, 0.742, 0.65],
        [1.08, 0.58, 0.53],
        [1.24, 0.22, 0.24],
      ],
      0.92,
    );
    paint(face, (x, y, z) => {
      let blush =
        Math.exp(-(((Math.abs(x) - 0.46) / 0.21) ** 2 + ((y - 0.23) / 0.126) ** 2)) *
        Math.max(0, z * 1.8);
      const light = 0.79 + 0.21 * Math.min(1, (y + 0.12) * 4);
      return [light, light * (1 - 0.36 * blush), light * (1 - 0.17 * blush)];
    });
    ball(head, 0xffb487, 0, 0.239, 0.676, 0.048, 0.034, 0.041);
    if (look.mouth === 'smile')
      tube(
        head,
        0x693039,
        [
          [-0.127, 0.115, 0.648],
          [-0.038, 0.094, 0.65],
          [0.066, 0.1, 0.647],
          [0.158, 0.144, 0.644],
        ],
        0.012,
      );
    for (let s of [-1, 1]) {
      ball(head, skin, s * 0.727, 0.28, 0, 0.125, 0.172, 0.11);
      ball(head, 0xd57862, s * 0.758, 0.29, 0.083, 0.058, 0.089, 0.04);
      let e = joint(head, 'Eye' + s, s * 0.308, 0.369, 0.638);
      e.rotation.y = s * 0.4;
      e.rotation.z = s * (girl ? 0.09 : 0.135);
      eyes.push(e);
      ball(e, white, 0, 0, 0, 0.213, 0.147, 0.05);
      ball(e, ink, -s * 0.012, 0.011, 0.026, 0.132, 0.157, 0.047);
      ball(e, look.iris, -s * 0.012, -0.008, 0.049, 0.109, 0.127, 0.039);
      ball(e, flame || girl ? 0xffcb40 : 0x90dd96, -s * 0.012, -0.074, 0.071, 0.084, 0.052, 0.021);
      ball(e, 0x121124, -s * 0.012, 0.021, 0.075, 0.073, 0.102, 0.025);
      ball(e, 0xffffff, -0.045, 0.067, 0.098, 0.034);
      ball(e, white, 0.048, -0.06, 0.094, 0.017);
      ball(e, 0xffffff, -0.009, 0.077, 0.103, 0.012);
      ball(e, 0xffe4c0, 0.027, -0.097, 0.092, 0.009);
      tube(
        e,
        ink,
        [
          [-s * 0.197, 0.043, 0.008],
          [-s * 0.094, 0.142, 0.03],
          [s * 0.055, 0.16, 0.05],
          [s * 0.174, 0.11, 0.038],
          [s * 0.239, 0.138, 0],
        ],
        0.022,
      );
      tube(
        e,
        0x442233,
        [
          [-s * 0.166, -0.077, 0.02],
          [0, -0.145, 0.024],
          [s * 0.166, -0.081, 0.018],
        ],
        0.009,
      );
      if (look.brows === 'soft')
        tube(
          head,
          0x39202a,
          [
            [s * 0.122, girl ? 0.572 : 0.558, 0.706],
            [s * 0.327, girl ? 0.612 : 0.653, 0.653],
            [s * 0.488, girl ? 0.605 : 0.64, 0.552],
          ],
          girl ? 0.022 : 0.031,
        );
    }
    if (girl) {
      for (let s of [-1, 1]) {
        tube(
          head,
          ink,
          [
            [s * 0.445, 0.492, 0.61],
            [s * 0.547, 0.519, 0.54],
            [s * 0.584, 0.571, 0.499],
          ],
          0.018,
        );
        ball(head, trim, s * 0.762, 0.155, 0.077, 0.052, 0.078, 0.05);
      }
    }
    const hairStart = head.children.length;
    if (girl) {
      const red = 0x802c32;
      ball(head, 0x60212d, 0, 0.846, -0.171, 0.862, 0.807, 0.827);
      let tail = joint(head, 'Ponytail', 0, 1.378, -0.699);
      tails.push(tail);
      ball(tail, color, 0, 0, 0, 0.278, 0.204, 0.222);
      for (let s of [-1, 1]) {
        ball(tail, color, s * 0.252, 0.115, 0.077, 0.273, 0.138, 0.116).rotation.z = s * 0.48;
        tube(
          tail,
          trim,
          [
            [s * 0.078, 0.08, 0.211],
            [s * 0.227, 0.212, 0.189],
            [s * 0.43, 0.232, 0.12],
          ],
          0.015,
        );
      }
      star(tail, 0, 0.114, 0.214, 0.104);
      for (let i = -1; i <= 1; i++) {
        const prev = head;
        head = tail;
        lock(
          i ? red : 0xa33930,
          [
            [0, 0, 0],
            [0.36 + i * 0.09, 0.306, -0.362],
            [0.91 + i * 0.183, -0.093, -0.57],
            [1.057 + i * 0.144, -0.862, -0.46],
            [1.421 + i * 0.165, -1.285, -0.388],
          ],
          0.312,
          0.258,
        );
        head = prev;
      }
      for (let s of [-1, 1]) {
        lock(
          red,
          [
            [0, 1.496, 0.103],
            [s * 0.198, 1.219, 0.629],
            [s * 0.502, 0.975, 0.64],
            [s * 0.714, 0.462, 0.346],
          ],
          0.242,
          0.171,
        );
        lock(
          0x70212e,
          [
            [s * 0.413, 1.321, 0.255],
            [s * 0.713, 0.902, 0.338],
            [s * 0.678, 0.438, 0.393],
            [s * 0.761, 0.017, 0.316],
          ],
          0.156,
          0.135,
        );
      }
      lock(
        0x9c3734,
        [
          [0.174, 1.425, 0.403],
          [0.18, 1.145, 0.664],
          [-0.086, 0.905, 0.733],
          [-0.391, 0.719, 0.659],
        ],
        0.158,
        0.101,
      );
      star(head, 0.506, 0.954, 0.79, 0.112);
    } else {
      ball(head, 0x291c29, 0, 0.808, -0.16, 0.851, 0.889, 0.791);
      for (let s of [-1, 1])
        for (let i = 0; i < 5; i++) {
          let z = -0.58 + i * 0.22;
          lock(
            0x35202c,
            [
              [s * 0.38, 1.32, z * 0.58],
              [s * 0.703, 1.05, z],
              [s * 0.762, 0.74, z],
              [s * (i === 4 ? 0.655 : 0.902), i === 4 ? 0.293 : 0.505, z + 0.036],
            ],
            0.162,
            0.15,
          );
        }
      for (let i = -3; i <= 3; i++)
        lock(
          0x372331,
          [
            [i * 0.14, 1.26, -0.4],
            [i * 0.211, 0.87, -0.79 + i * i * 0.036],
            [i * 0.21, 0.48, -0.75 + i * i * 0.032],
            [i * 0.244, 0.05, -0.62 + i * i * 0.015],
          ],
          0.23,
          0.154,
        );
      for (let i = 0; i < 4; i++)
        lock(
          0x382331,
          [
            [0.42, 1.28, -0.23],
            [0.07, 1.577, 0.04],
            [-0.39, 1.52, 0.06 + i * 0.11],
            [-0.68 - i * 0.103, 1.69 - i * 0.193, 0.05 + i * 0.113],
          ],
          0.194,
          0.163,
        );
      lock(
        0x39242f,
        [
          [0.21, 1.5, 0.02],
          [0.56, 1.328, 0.365],
          [0.681, 1.01, 0.465],
          [0.87, 0.792, 0.268],
        ],
        0.239,
        0.22,
      );
      lock(
        0x412630,
        [
          [0.412, 1.337, 0.312],
          [0.498, 1.065, 0.561],
          [0.579, 0.837, 0.535],
          [0.664, 0.538, 0.436],
        ],
        0.148,
        0.113,
      );
      lock(
        0x38222a,
        [
          [0.321, 1.45, 0.13],
          [0.014, 1.325, 0.586],
          [-0.425, 1.017, 0.651],
          [-0.803, 0.867, 0.477],
        ],
        0.265,
        0.164,
      );
      lock(
        0x492934,
        [
          [0.316, 1.436, 0.339],
          [0.114, 1.179, 0.688],
          [-0.286, 0.909, 0.756],
          [-0.624, 0.549, 0.57],
        ],
        0.195,
        0.124,
      );
      lock(
        0xe6e0f8,
        [
          [0.296, 1.397, 0.482],
          [0.31, 1.192, 0.714],
          [0.183, 0.925, 0.766],
          [-0.077, 0.653, 0.741],
        ],
        0.102,
        0.065,
      );
      lock(
        0x382530,
        [
          [0.37, 1.403, 0.385],
          [0.402, 1.11, 0.657],
          [0.335, 0.925, 0.707],
          [0.172, 0.736, 0.735],
        ],
        0.096,
        0.082,
      );
    }
    const normal = look.hair === 'short';
    for (const part of head.children.slice(hairStart)) {
      part.visible = normal;
      if (
        normal &&
        part.material &&
        part.material.color.getHex() !== 0xe6e0f8 &&
        part.material.color.getHex() !== new T.Color(trim).getHex()
      ) {
        const tone = part.material.color.getHSL({}).l;
        part.material.color.set(look.hairColor).multiplyScalar(0.64 + tone * 2);
      }
    }
    if (look.face === 'glasses') {
      for (let s of [-1, 1]) {
        mesh(head, new T.TorusGeometry(0.244, 0.018, 10, 48), ink, s * 0.31, 0.366, 0.797);
        tube(
          head,
          ink,
          [
            [s * 0.55, 0.401, 0.797],
            [s * 0.755, 0.414, 0.35],
            [s * 0.77, 0.417, 0],
          ],
          0.017,
        );
      }
      tube(
        head,
        ink,
        [
          [-0.072, 0.384, 0.79],
          [0, 0.414, 0.79],
          [0.072, 0.384, 0.79],
        ],
        0.02,
      );
    }
    if (gear === 'Headphones') {
      tube(
        head,
        ink,
        [
          [-0.87, 0.417, 0],
          [-0.809, 1.365, 0],
          [0, 1.79, 0],
          [0.809, 1.365, 0],
          [0.87, 0.417, 0],
        ],
        0.068,
      );
      for (let s of [-1, 1]) {
        ball(head, ink, s * 0.843, 0.403, 0, 0.167, 0.292, 0.292);
        ball(head, color, s * 0.956, 0.403, 0, 0.145, 0.245, 0.245);
        ball(head, trim, s * 1.056, 0.403, 0, 0.067, 0.144, 0.144);
      }
    }
    if (gear === 'Halo')
      hoverHalo(
        mesh(head, new T.TorusGeometry(0.57, 0.042, 16, 64), trim, 0, flame ? 2.205 : 1.893, 0),
      ).rotation.x = 1.49;
    loft(body, skin, [
      [0.75, 0.167, 0.167],
      [1.15, 0.175, 0.175],
    ]);
    const jacket = loft(
      body,
      coat,
      [
        [0.034, 0.378, 0.27],
        [0.169, 0.456, 0.321],
        [0.213, 0.43, 0.31],
        [0.524, 0.453, 0.334],
        [0.764, 0.475, 0.31],
        [0.84, 0.324, 0.235],
        [0.855, 0.18, 0.21],
      ],
      0.86,
    );
    paint(jacket, (x, y) => {
      let a = 0.66 + 0.42 * Math.sin(y * 3.9);
      return [a, a, a + 0.06];
    });
    loft(body, dark, [
      [-0.127, 0.34, 0.246],
      [0.111, 0.414, 0.299],
    ]);
    for (let y of [0.032, 0.09, 0.787, 0.853])
      loft(body, milk, [
        [y, 0.398 - (y > 0.5 ? 0.135 : 0), 0.3 - (y > 0.5 ? 0.05 : 0)],
        [y + 0.027, 0.404 - (y > 0.5 ? 0.135 : 0), 0.305 - (y > 0.5 ? 0.05 : 0)],
      ]);
    loft(body, dark, [
      [0.77, 0.253, 0.254],
      [0.916, 0.251, 0.229],
    ]);
    if (look.cls === 'student') {
      tube(
        body,
        trim,
        [
          [0, 0.048, 0.308],
          [0, 0.21, 0.326],
          [0, 0.55, 0.341],
          [0, 0.86, 0.25],
        ],
        0.013,
      );
      if (flame || girl) {
        loft(body, flame ? 0xc43212 : trim, [
          [0.751, 0.351, 0.339],
          [0.846, 0.382, 0.333],
          [0.939, 0.287, 0.284],
        ]);
        for (let s of [-1, 1])
          tube(
            body,
            trim,
            [
              [s * 0.393, 0.699, 0.189],
              [s * 0.223, 0.461, 0.307],
              [0, 0.299, 0.339],
            ],
            0.024,
          );
        star(body, 0, 0.52, 0.359, 0.126);
        loft(body, 0xe65c31, [
          [-0.004, 0.424, 0.326],
          [0.107, 0.425, 0.329],
        ]);
        for (let j = 0; j < 2; j++)
          tube(
            body,
            j ? trim : 0xf07532,
            [
              [0.32, 0.056, 0.263],
              [0.52, -0.032, 0.233],
              [0.718, -0.165 - j * 0.16, 0.111],
              [0.985, -0.145 - j * 0.26, -0.073],
            ],
            j ? 0.037 : 0.059,
          );
      } else {
        star(body, 0.221, 0.498, 0.306, 0.092);
        loft(body, dark, [
          [0.013, 0.417, 0.312],
          [0.125, 0.43, 0.321],
        ]);
        for (let y of [0.047, 0.092])
          loft(body, trim, [
            [y, 0.431, 0.323],
            [y + 0.012, 0.431, 0.323],
          ]);
        ball(body, trim, 0, 0.41, 0.351, 0.026, 0.049, 0.016);
      }
    }
    star(body, 0, 0.524, -0.351, 0.227);
    for (let s of [-1, 1]) {
      if (!girl && look.cls === 'student') {
        tube(
          body,
          dark,
          [
            [s * 0.148, 0.182, 0.316],
            [s * 0.314, 0.321, 0.256],
          ],
          0.026,
        );
        tube(
          body,
          milk,
          [
            [s * 0.154, 0.169, 0.325],
            [s * 0.32, 0.309, 0.265],
          ],
          0.011,
        );
        ball(body, trim, s * 0.303, 0.313, 0.285, 0.021);
      }
      let arm = joint(body, 'Shoulder' + s, s * 0.433, 0.7, 0),
        elbow = joint(arm, 'Elbow' + s, 0, -0.461, 0);
      arms.push({ arm, elbow, s });
      loft(arm, sleeve, [
        [-0.49, 0.15, 0.14],
        [-0.386, 0.186, 0.178],
        [-0.33, 0.168, 0.159],
        [-0.146, 0.189, 0.19],
        [0.014, 0.186, 0.18],
        [0.1, 0.131, 0.126],
        [0.13, 0.056, 0.058],
      ]);
      loft(elbow, sleeve, [
        [-0.39, 0.132, 0.146],
        [-0.26, 0.191, 0.19],
        [-0.104, 0.169, 0.162],
        [-0.031, 0.194, 0.19],
        [0.111, 0.133, 0.128],
      ]);
      loft(elbow, color, [
        [-0.418, 0.157, 0.16],
        [-0.31, 0.166, 0.17],
      ]);
      loft(elbow, trim, [
        [-0.368, 0.17, 0.173],
        [-0.35, 0.17, 0.174],
      ]);
      ball(elbow, leather, 0, -0.51, 0, 0.182, 0.193, 0.197);
      for (let j = 0; j < 4; j++) {
        ball(elbow, skin, -s * 0.092, -0.609, j * 0.077 - 0.112, 0.071, 0.079, 0.039);
        ball(elbow, dark, s * 0.036, -0.617, j * 0.078 - 0.114, 0.094, 0.086, 0.044);
      }
      ball(elbow, leather, -s * 0.144, -0.476, 0.092, 0.083, 0.135, 0.092);
      // Smooth trouser profile, with the ankle centred inside the shoe.
      const spread = guard ? 0.374 : 0.135;
      const depth = guard ? -s * 0.14 : 0;
      const leg = joint(root, 'Leg' + s, s * 0.209, -0.569, 0);
      const profile = [
        [-1.09, 0.176, 0.18, 1, 0],
        [-1.01, 0.186, 0.193, 0.996, 0],
        [-0.84, 0.206, 0.212, 0.895, 0.023],
        [-0.68, 0.201, 0.21, 0.737, 0.063],
        [-0.56, 0.209, 0.224, 0.61, 0.078],
        [-0.36, 0.235, 0.245, 0.33, 0.043],
        [-0.17, 0.243, 0.25, 0.098, 0.012],
        [0.005, 0.223, 0.236, 0, 0],
        [0.114, 0.18, 0.19, 0, 0],
      ];
      const rows = [];
      for (let i = 0; i < profile.length - 1; i++)
        for (let j = 0; j < 5; j++) {
          const a = profile[Math.max(0, i - 1)],
            b = profile[i],
            c = profile[i + 1],
            d = profile[Math.min(profile.length - 1, i + 2)],
            t = j / 5;
          const [y, w, r, k, z] = b.map(
            (v, n) =>
              v +
              0.5 *
                t *
                (c[n] -
                  a[n] +
                  t * (2 * a[n] - 5 * v + 4 * c[n] - d[n] + t * (3 * (v - c[n]) + d[n] - a[n]))),
          );
          rows.push([y, w, r, s * k * spread, z * (guard ? 1 : 0.52) + depth * k]);
        }
      rows.push([0.114, 0.18, 0.19]);
      paint(loft(leg, dark, rows, 0.93), (x, y) => {
        const v = 0.76 + 0.3 * Math.sin(-y * 3) + 0.07 * Math.cos(y * 9);
        return [v, v, v + 0.025];
      });
      const pocket = joint(
        leg,
        'Pocket' + s,
        s * (spread * 0.375 + 0.057),
        -0.398,
        0.24 + depth * 0.375 + (guard ? 0.038 : 0.014),
      );
      pocket.rotation.z = s * spread * 1.22;
      pocket.rotation.x = -(depth + 0.03);
      pocket.rotation.y = s * 0.28;
      loft(
        pocket,
        leather,
        [
          [-0.117, 0.102, 0.027],
          [-0.094, 0.126, 0.035],
          [0.112, 0.126, 0.036],
        ],
        0.52,
      );
      tube(
        pocket,
        trim,
        [
          [-0.106, 0.058, 0.039],
          [0, 0.052, 0.041],
          [0.106, 0.058, 0.039],
        ],
        0.009,
      );
      ball(pocket, color, s * 0.074, 0.006, 0.04, 0.019, 0.042, 0.008);
      const foot = joint(leg, 'Boot' + s, s * spread, -1.448, 0.058 + depth);
      foot.rotation.y = s * (guard ? 0.26 : 0.135);
      loft(
        foot,
        milk,
        [
          [0, 0.245, 0.37, 0, 0.067],
          [0.106, 0.249, 0.384, 0, 0.065],
          [0.206, 0.22, 0.314, 0, 0.063],
          [0.324, 0.196, 0.203, 0, -0.04],
          [0.434, 0.198, 0.205, 0, -0.058],
        ],
        0.68,
      );
      loft(
        foot,
        dark,
        [
          [0, 0.248, 0.382, 0, 0.067],
          [0.043, 0.257, 0.399, 0, 0.066],
        ],
        0.68,
      );
      loft(
        foot,
        milk,
        [
          [0.044, 0.258, 0.398, 0, 0.066],
          [0.099, 0.259, 0.399, 0, 0.066],
        ],
        0.68,
      );
      loft(
        foot,
        color,
        [
          [0.1, 0.253, 0.39, 0, 0.063],
          [0.143, 0.25, 0.38, 0, 0.062],
          [0.212, 0.239, 0.343, 0, 0.054],
          [0.313, 0.225, 0.276, 0, -0.005],
          [0.436, 0.224, 0.241, 0, -0.053],
        ],
        0.71,
      );
      ball(foot, milk, 0, 0.141, 0.334, 0.215, 0.089, 0.128);
      loft(
        foot,
        trim,
        [
          [0.39, 0.228, 0.254, 0, -0.04],
          [0.407, 0.228, 0.251, 0, -0.04],
        ],
        0.71,
      );
      for (let k of [-1, 1]) ball(foot, trim, k * 0.232, 0.261, 0.024, 0.014, 0.059, 0.059);
      for (let j = 0; j < 3; j++)
        tube(
          foot,
          milk,
          [
            [-0.108, 0.226 + j * 0.058, 0.384 - 0.059 * j],
            [0, 0.217 + j * 0.058, 0.414 - 0.062 * j],
            [0.108, 0.226 + j * 0.058, 0.384 - 0.059 * j],
          ],
          0.018,
        );
    }
  }
  function pose(t, w, idle) {
    if (flame) {
      flicker(t, w);
      root.position.y = 0.12 + 0.017 * idle + 0.25 * w;
      root.rotation.z = 0.006 * idle + 0.1 * w * Math.sin(t * 8);
      const smile = T.MathUtils.smoothstep(w, 0.35, 0.57);
      eyes.forEach((e) =>
        e.scale.set(
          1 - 0.999 * smile,
          (1 - 0.999 * smile) * (t % 4.2 < 0.113 ? 0.07 : 1),
          1 - 0.999 * smile,
        ),
      );
      happy.forEach((e) => e.scale.setScalar(0.001 + 0.999 * smile));
      hands.forEach((h, i) => (h.rotation.z = (i ? 1 : -1) * (0.052 * idle + 1.45 * w)));
      return;
    }
    root.rotation.z = 0;
    tails.forEach((m, i) => (m.rotation.z = (i === 2 ? -1 : 1) * (0.089 * idle + 0.156 * w)));
    body.rotation.y = guard ? -0.19 : 0;
    body.position.y = -0.59 + 0.016 * idle;
    head.rotation.y = (guard ? 0.198 : 0) + 0.05 * idle;
    head.rotation.z = (girl ? 0.036 : -0.024) * idle + 0.08 * w;
    head.rotation.x = 0.026 * idle - 0.12 * w;
    for (let { arm, elbow, s } of arms) {
      arm.rotation.order = 'ZXY';
      arm.rotation.z =
        s *
        ((guard ? (s > 0 ? 1.12 : 0.91) : 0.22) +
          0.036 * idle +
          w * (s > 0 ? (guard ? 1.65 : 2.36) : -0.12));
      arm.rotation.x = (guard ? (s > 0 ? -1.035 : -0.78) : -0.09) * (1 - w);
      elbow.rotation.x = (guard ? -(s > 0 ? 1.017 : 1.825) : -0.27) * (1 - w) - 0.3 * w;
      elbow.rotation.z = s * (guard ? 0.16 : -0.07) * (1 - w);
    }
    eyes.forEach((e) => (e.scale.y = (t % 4.2 < 0.113 ? 0.071 : 1) * (e.userData.height || 1)));
  }

  build();
  if (flame) dressFlame({ look, root, flames, motions, ball, mesh, joint, tube, white, ink, gold });
  equip({
    motions,
    look,
    flame,
    root,
    body,
    head,
    arms,
    hands,
    eyes,
    color,
    trim,
    skin,
    ink,
    white,
    gold,
    ball,
    tube,
    joint,
    mesh,
    star,
    loft,
  });
  function update(t, w = 0, travel = false) {
    pose(t, w, Math.sin(t * 3));
    for (const move of motions) move(t, w, travel);
    if (!flame) root.position.y = 0.21 * w;
    if (mood === 'thinking') root.rotation.z += 0.09;
    if (mood === 'urgent') root.rotation.z += 0.04 * Math.sin(t * 16);
  }
  update(1);
  return {
    root,
    update,
    dispose() {
      root.traverse((m) => {
        m.geometry?.dispose();
        m.material?.dispose();
      });
    },
  };
}
