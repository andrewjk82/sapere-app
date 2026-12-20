import * as T from 'three';

const palettes = {
  sunrise: [0xc02753, 0xff7844, 0xffec7a],
  lagoon: [0x1e378f, 0x009abe, 0x65ffe0],
  blossom: [0x9c306d, 0xf479aa, 0xffe4ef],
  aurora: [0x4722aa, 0x1bb697, 0xc4fa79],
  galaxy: [0x180f51, 0x5421ac, 0x5dceff],
  lava: [0x3f142b, 0xe02c13, 0xffbe18],
  matcha: [0x176652, 0x98cb50, 0xffedbd],
  storm: [0x25154c, 0x4750ac, 0xebceff],
  sorbet: [0xfe6393, 0xff995f, 0xfff0bf],
  frost: [0x4762cc, 0x79cfff, 0xedffff],
  tiger: [0xff7b14, 0xff9424, 0xffd15e],
  prism: [0xff4c8c, 0xff9748, 0xffe058, 0x45e8ba, 0x408dfc, 0xad68fc],
};
export function dressFlame({ look, root, flames, motions, ball, mesh, joint, tube, white, ink, gold }) {
  const { flameSkin: skin, flameCharm: charm, flameAura: aura, flameBase: base } = look;
  const pink = 0xff6791,
    red = 0xe13454,
    mint = 0x42e1bc,
    teal = 0x138777,
    navy = 0x28235c,
    cyan = 0x6edfff,
    violet = 0x955aff;
  const tau = Math.PI * 2;
  const group = (name, y, z = 0) => joint(root, name, 0, y, z);
  const box = (p, c, x, y, z, a, b, d) => mesh(p, new T.BoxGeometry(a, b, d), c, x, y, z);
  const disc = (p, c, y, r, h) => mesh(p, new T.CylinderGeometry(r, r, h, 48), c, 0, y, 0);
  const ring = (p, c, y, r, d) => {
    const m = mesh(p, new T.TorusGeometry(r, d, 8, 48), c, 0, y, 0);
    m.rotation.x = Math.PI / 2;
    return m;
  };
  const gem = (p, c, x, y, z, r) => mesh(p, new T.OctahedronGeometry(r), c, x, y, z);
  const sides = (fn) => [-1, 1].forEach(fn);
  function around(n, fn) {
    for (let i = 0; i < n; i++) {
      const a = (tau * i) / n;
      fn(Math.sin(a), Math.cos(a), i, a);
    }
  }
  function heart(p, r) {
    sides(
      (s) => (ball(p, red, s * 0.36 * r, 0, 0, r * 0.55, r * 0.91, r * 0.38).rotation.z = -s * 0.69),
    );
  }
  function flower(p, x, y, z, r) {
    around(6, (u, v) => ball(p, white, x + u * r, y + v * r, z, r * 0.58, r * 0.58, r * 0.34));
    ball(p, gold, x, y, z + r * 0.12, r * 0.67);
  }
  if (skin !== 'none') {
    const stops = palettes[skin].map((n) => new T.Color(n));
    for (const [index, m] of flames.entries()) {
      const g = m.geometry,
        pos = g.attributes.position,
        cols = [];
      m.material.color.set(0xffffff);
      m.material.emissive.copy(stops[0]);
      const col = new T.Color();
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i),
          y = pos.getY(i),
          z = pos.getZ(i);
        const wave = Math.sin(6 * x + 3 * z + 4 * y);
        let h = index ? 0.43 + 0.48 * y : 0.54 + 0.37 * y;
        if (skin === 'lava' || skin === 'aurora') h += 0.19 * wave;
        if (skin === 'storm') h += 0.14 * Math.abs(Math.sin(8 * x + 4 * y));
        if (skin === 'prism' || skin === 'sorbet') h += 0.11 * x;
        const f = T.MathUtils.clamp(h, 0, 0.9999) * (stops.length - 1),
          j = Math.floor(f);
        col.copy(stops[j]).lerp(stops[j + 1], f - j);
        if (skin === 'tiger' && Math.cos(15 * y + 4 * Math.abs(x) + 3 * z) > 0.41 && Math.abs(x) > 0.54)
          col.set(ink);
        if (skin === 'galaxy' && Math.sin(i * 173.31 + index * 7) > 0.996) col.set(white);
        cols.push(col.r, col.g, col.b);
      }
      g.setAttribute('color', new T.Float32BufferAttribute(cols, 3));
      m.material.vertexColors = true;
    }
    for (const hand of root.children.filter((n) => n.name.startsWith('Hand')))
      hand.children[0].material.color.copy(stops[1]);
  }
  if (charm !== 'none') {
    const collar = group('FlameCharm', -1.007);
    const badge = joint(collar, 'Pendant', 0, 0, 1.14);
    const band = ring(
      collar,
      charm === 'scarf' ? red : charm === 'sailor' ? navy : gold,
      0,
      1.075,
      ['scarf', 'sailor'].includes(charm) ? 0.107 : 0.027,
    );
    band.scale.y = 1.034;
    motions.push((t) => {
      badge.rotation.z = 0.068 * Math.sin(2.3 * t);
    });
    if (charm === 'bowtie' || charm === 'bat') {
      sides((s) => {
        ball(badge, charm === 'bat' ? ink : red, s * 0.17, 0, 0, 0.194, 0.137, 0.08).rotation.z =
          0.22 * s;
        if (charm === 'bat') gem(badge, violet, s * 0.327, 0.074, 0, 0.122);
      });
      ball(badge, gold, 0, 0, 0.073, 0.086);
    }
    if (charm === 'scarf') {
      for (let i = 0; i < 2; i++) {
        const tail = joint(collar, 'Scarf' + i, 0.424, 0.004, 1.066);
        box(tail, red, 0, -0.199, 0, 0.164, 0.426, 0.087);
        box(tail, white, 0, -0.337, 0.045, 0.166, 0.046, 0.016);
        motions.push((t) => (tail.rotation.z = 0.24 + i * 0.61 + 0.115 * Math.sin(t * 2.4 + i)));
      }
    }
    if (charm === 'bell') {
      ball(badge, gold, 0, -0.076, 0, 0.153);
      ball(badge, ink, 0, -0.124, 0.147, 0.032);
      box(badge, ink, 0, -0.087, 0.148, 0.018, 0.075, 0.016);
    }
    if (charm === 'heart') heart(badge, 0.186);
    if (charm === 'sailor') {
      sides((s) => (box(badge, navy, s * 0.12, 0, 0, 0.14, 0.371, 0.092).rotation.z = -s * 0.79));
      ball(badge, red, 0, -0.113, 0.083, 0.099);
    }
    if (charm === 'crystal') {
      const m = gem(badge, cyan, 0, -0.086, 0, 0.178);
      m.scale.y = 1.3;
      motions.push((t) => (m.rotation.y = t));
    }
    if (charm === 'bloom') around(14, (x, z) => flower(collar, 1.11 * x, 0, 1.132 * z, 0.089));
    if (charm === 'pearls')
      around(28, (x, z, i) => ball(collar, i % 4 ? white : pink, 1.09 * x, 0, 1.135 * z, 0.097));
    if (charm === 'medal' || charm === 'compass') {
      ball(badge, gold, 0, -0.055, 0, 0.196, 0.196, 0.059);
      if (charm === 'medal') {
        box(badge, navy, 0, -0.055, 0.061, 0.044, 0.213, 0.022);
        box(badge, navy, -0.02, 0.043, 0.061, 0.084, 0.034, 0.022);
      } else {
        ball(badge, navy, 0, -0.055, 0.053, 0.159, 0.159, 0.022);
        const n = box(badge, red, 0, -0.055, 0.084, 0.044, 0.267, 0.021);
        motions.push((t) => (n.rotation.z = 0.59 * Math.sin(t * 1.3)));
      }
    }
    if (charm === 'royal') {
      around(22, (x, z) => ball(collar, white, 1.069 * x, 0, 1.116 * z, 0.158, 0.136, 0.154));
      gem(badge, red, 0, -0.043, 0.166, 0.156);
    }
  }
  if (aura !== 'none') {
    const p = group('FlameAura', 0);
    const fall = ['petals', 'leaves', 'snow'].includes(aura);
    const count = aura === 'fireflies' ? 14 : aura === 'planets' ? 5 : 8;
    for (let i = 0; i < count; i++) {
      const m = joint(p, 'Particle' + i, 0, 0, 0);
      if (aura === 'bubbles') {
        mesh(m, new T.TorusGeometry(0.107, 0.016, 8, 18), cyan, 0, 0, 0);
        ball(m, white, -0.047, 0.052, 0, 0.025);
      }
      if (aura === 'stars') {
        box(m, gold, 0, 0, 0, 0.045, 0.252, 0.043);
        box(m, gold, 0, 0, 0, 0.203, 0.046, 0.043);
        gem(m, white, 0, 0, 0, 0.07);
      }
      if (aura === 'snow')
        for (let j = 0; j < 3; j++)
          box(m, cyan, 0, 0, 0, 0.021, 0.231, 0.021).rotation.z = (j * Math.PI) / 3;
      if (aura === 'hearts') heart(m, 0.113);
      if (aura === 'fireflies') {
        const lamp = ball(m, 0xe6ff6d, 0, 0, 0, 0.048);
        lamp.material.emissive.set(0xaaff42);
      }
      if (aura === 'planets') {
        ball(m, [red, cyan, violet, mint, gold][i], 0, 0, 0, 0.128);
        ring(m, white, 0, 0.187, 0.018).rotation.x = 1.13;
      }
      if (aura === 'bolts')
        tube(
          m,
          gold,
          [
            [0.067, 0.154, 0],
            [-0.062, 0, 0],
            [0.049, 0.009, 0],
            [-0.052, -0.146, 0],
          ],
          0.026,
        );
      if (aura === 'petals' || aura === 'leaves')
        ball(
          m,
          fall && aura === 'petals' ? pink : i % 2 ? gold : 0xe86418,
          0,
          0,
          0,
          0.062,
          0.143,
          0.025,
        );
      if (aura === 'music') {
        ball(m, navy, -0.04, -0.091, 0, 0.085, 0.055, 0.04);
        box(m, navy, 0.031, 0.015, 0, 0.029, 0.236, 0.027);
        box(m, violet, 0.075, 0.104, 0, 0.114, 0.055, 0.034);
      }
      if (aura === 'diamonds') gem(m, cyan, 0, 0, 0, 0.123).scale.y = 1.57;
      if (aura === 'moons')
        mesh(m, new T.TorusGeometry(0.103, 0.035, 8, 22, Math.PI * 1.38), gold, 0, 0, 0).rotation.z =
          0.93;
      motions.push((t, win) => {
        const phase = (t * (fall ? 0.178 : 0.137) + i * 0.618) % 1;
        const s = i % 2 ? 1 : -1,
          angle = t * 0.96 + i * 2.39;
        const r = 1.78 + 0.221 * Math.sin(angle) + win * 0.102;
        m.position.set(s * r, (fall ? 1 - phase : phase) * 3.53 - 1.45, 0.503 * Math.cos(angle));
        m.rotation.z = 0.52 * Math.sin(angle) + (aura === 'leaves' ? angle : 0);
        m.rotation.y = aura === 'diamonds' ? t * 2 : Math.sin(angle) * 0.44;
        m.scale.setScalar(
          0.001 + Math.sin(phase * Math.PI) ** 0.56 * (0.88 + 0.18 * Math.cos(3 * angle) + win * 0.32),
        );
      });
    }
  }
  if (base !== 'none') {
    const p = group('FlameBase', -1.965);
    motions.push((t, win) => {
      p.position.y = -1.965 - root.position.y + 0.12;
      p.rotation.z = -root.rotation.z;
      p.rotation.y = ['portal', 'vinyl'].includes(base)
        ? t * 0.56
        : 0.04 * Math.sin(t * 1.12) + win * 0.08;
    });
    if (base === 'puff')
      around(12, (x, z, i) =>
        ball(p, white, 1.048 * x, 0, 0.714 * z, 0.497, 0.18 + 0.083 * (i % 3), 0.414),
      );
    if (base === 'grass') {
      disc(p, 0x835638, -0.069, 1.391, 0.183);
      disc(p, 0x79c65d, 0.047, 1.409, 0.108);
      around(9, (x, z) => flower(p, 1.28 * x, 0.132, 1.28 * z, 0.075));
    }
    if (base === 'lotus') {
      disc(p, teal, 0, 1.324, 0.127);
      around(12, (x, z, i, a) => {
        const m = ball(p, i % 2 ? pink : 0xffbbdc, x, 0.12, z, 0.236, 0.132, 0.55);
        m.rotation.order = 'YXZ';
        m.rotation.set(-0.265, a, 0);
      });
    }
    if (base === 'ice') {
      disc(p, cyan, 0, 1.29, 0.18);
      around(
        12,
        (x, z, i) =>
          (gem(p, i % 2 ? white : cyan, 1.2 * x, 0.055, 1.2 * z, 0.218).scale.y = 1 + (i % 3) * 0.31),
      );
    }
    if (base === 'moon') {
      ball(p, 0x9c9ab9, 0, -0.103, 0, 1.387, 0.308, 1.387);
      around(8, (x, z, i) => ringAt(x, z, i));
    }
    function ringAt(x, z, i) {
      const r = ring(p, 0x747295, 0.104, 0.092 + 0.044 * (i % 3), 0.031);
      r.position.set(x * 0.956, 0.122, z * 0.956);
    }
    if (base === 'magma') {
      disc(p, ink, 0, 1.339, 0.186);
      ring(p, red, 0.105, 1.18, 0.054);
      around(13, (x, z, i) => gem(p, i % 2 ? 0xff7923 : red, 1.323 * x, 0.019, 1.323 * z, 0.143));
    }
    if (base === 'cake') {
      disc(p, pink, -0.022, 1.288, 0.295);
      disc(p, white, 0.131, 1.33, 0.098);
      around(12, (x, z) => ball(p, red, x * 1.19, 0.222, z * 1.19, 0.103));
    }
    if (base === 'portal') {
      disc(p, navy, -0.034, 1.377, 0.13);
      ring(p, cyan, 0.051, 1.388, 0.047);
      ring(p, violet, 0.073, 0.943, 0.033);
      around(8, (x, z) => gem(p, mint, 1.163 * x, 0.068, 1.163 * z, 0.091));
    }
    if (base === 'vinyl') {
      disc(p, ink, 0, 1.479, 0.121);
      disc(p, red, 0.063, 0.515, 0.022);
      for (let j = 0; j < 4; j++) ring(p, 0x51446b, 0.064, 0.74 + 0.174 * j, 0.014);
      box(p, white, 0.97, 0.082, 0, 0.569, 0.015, 0.046);
    }
    if (base === 'treasure') {
      disc(p, gold, 0, 1.31, 0.169);
      around(16, (x, z, i) => {
        const coin = disc(p, i % 2 ? gold : 0xffdf67, 0.122, 0.224, 0.107);
        coin.position.x = 1.257 * x;
        coin.position.z = 1.257 * z;
      });
    }
    if (base === 'reef') {
      disc(p, 0xffd997, 0, 1.295, 0.137);
      around(10, (x, z, i) => {
        for (let j = -1; j <= 1; j++)
          ball(
            p,
            i % 2 ? 0xff816c : mint,
            1.29 * x + j * 0.095,
            0.146,
            1.29 * z,
            0.067,
            0.17 + 0.071 * (j === 0),
            0.064,
          ).rotation.z = -j * 0.41;
      });
    }
    if (base === 'books')
      for (let j = 0; j < 3; j++) {
        const book = joint(p, 'Book' + j, 0, j * 0.161 - 0.135, 0);
        book.rotation.y = j * 0.21 - 0.2;
        box(book, [red, navy, teal][j], 0, 0, 0, 2.343, 0.156, 1.633);
        box(book, white, 0, 0, 0, 2.351, 0.099, 1.643);
      }
  }
  const hat = look.flameHat,
    wing = look.flameWing;
  const hats = {
    berry: red,
    sprout: teal,
    bunny: 0xffc0db,
    polar: white,
    cosmos: navy,
    oni: ink,
    frog: 0x80cd41,
    mage: violet,
    peach: 0xffab87,
    shark: 0x3588cb,
    tiger: 0xff9327,
    cake: 0xff81ab,
  };
  if (hats[hat]) {
    const h = group('Buddy hat', 0.85),
      c = hats[hat];
    ball(h, c, 0, 0.16, 0, 0.86, 0.47, 0.78);
    ring(h, c, 0, 0.775, 0.09);
    const top = joint(h, 'Topper', 0, 0.52, 0);
    motions.push((t) => {
      top.rotation.z = 0.055 * Math.sin(2 * t);
    });
    if (['berry', 'sprout', 'peach'].includes(hat)) {
      tube(
        top,
        teal,
        [
          [0, 0, 0],
          [0.01, 0.19, 0],
          [-0.04, 0.31, 0],
        ],
        0.04,
      );
      sides((s) => {
        ball(top, s < 0 ? mint : 0x76cc30, s * 0.21, 0.24, 0, 0.28, 0.12, 0.12).rotation.z = s * 0.38;
      });
      if (hat === 'berry')
        for (let i = -3; i <= 3; i++)
          ball(h, gold, i * 0.19, 0.23 + 0.07 * (i % 2), 0.775 - 0.032 * i * i, 0.034, 0.059, 0.031);
    }
    if (['bunny', 'polar', 'tiger'].includes(hat))
      sides((s) => {
        const ear = joint(top, 'Ear', s * 0.49, -0.11, 0),
          size = hat === 'bunny' ? 0.54 : 0.24;
        ball(ear, c, 0, size * 0.64, 0, 0.217, size, 0.155);
        ball(ear, hat === 'tiger' ? ink : pink, 0, size * 0.64, 0.089, 0.14, size * 0.72, 0.08);
        motions.push((t) => {
          ear.rotation.z = -s * (0.34 + 0.085 * Math.sin(2.5 * t));
        });
        if (hat === 'tiger')
          for (let j = 0; j < 2; j++)
            ball(h, ink, s * (0.35 + j * 0.18), 0.31, 0.66 - j * 0.12, 0.047, 0.16, 0.062).rotation.z =
              s * 0.38;
      });
    if (hat === 'frog')
      sides((s) => {
        ball(h, c, s * 0.45, 0.5, 0.24, 0.26);
        ball(h, white, s * 0.45, 0.51, 0.39, 0.2);
        ball(h, ink, s * 0.45, 0.51, 0.55, 0.106);
        ball(h, white, s * 0.42, 0.55, 0.64, 0.034);
      });
    if (hat === 'cosmos') {
      const orbit = ring(h, gold, 0.18, 1.09, 0.058);
      orbit.rotation.y = 0.24;
      const planet = ball(h, cyan, 0, 0, 0, 0.135);
      motions.push((t) =>
        planet.position.set(1.09 * Math.sin(t), 0.18 - 0.26 * Math.sin(t), 1.09 * Math.cos(t)),
      );
    }
    if (hat === 'oni')
      sides((s) => {
        const horn = mesh(h, new T.ConeGeometry(0.224, 0.87, 24), red, s * 0.63, 0.58, 0);
        horn.rotation.z = -s * 0.49;
        ball(h, gold, s * 0.5, 0.29, 0, 0.24, 0.112, 0.24);
      });
    if (hat === 'mage') {
      disc(h, navy, 0.04, 1.14, 0.092);
      mesh(h, new T.ConeGeometry(0.74, 1.1, 32), violet, 0, 0.65, 0);
      gem(h, cyan, 0, 1.22, 0, 0.166);
      gem(h, gold, 0, 0.24, 0.79, 0.146);
    }
    if (hat === 'shark') {
      const fin = mesh(top, new T.ConeGeometry(0.35, 0.65, 3), c, 0, 0.21, 0);
      fin.scale.x = 0.29;
      fin.rotation.x = -0.37;
      sides((s) => ball(h, ink, s * 0.45, 0.23, 0.665, 0.07));
    }
    if (hat === 'cake') {
      around(12, (u, v) => ball(h, white, u * 0.62, 0.28, v * 0.62, 0.21));
      ball(top, red, 0, 0.19, 0, 0.235);
      tube(
        top,
        teal,
        [
          [0, 0.32, 0],
          [0.04, 0.51, 0],
          [0.18, 0.59, 0],
        ],
        0.025,
      );
    }
  }
  const colors = {
    petal: [red, pink, 0xffbacd],
    mint: [teal, 0x54bb57, mint],
    sakura: [0xb13174, pink, white],
    ice: [0x5690fa, cyan, white],
    orbit: [navy, violet, gold],
    inferno: [red, 0xff6d16, gold],
    clover: [teal, 0x66ce38, 0xb1ee49],
    volt: [violet, cyan, gold],
    ribbon: [red, 0xfc6177, 0xffb787],
    ocean: [0x1855ad, 0x30bbcf, mint],
    monarch: [ink, 0xff8419, gold],
    rainbow: [red, 0xff822a, gold, mint, cyan, violet],
  };
  if (colors[wing])
    sides((s) => {
      const p = joint(root, 'Buddy wing', s * 0.53, -0.32, -0.77),
        cs = colors[wing];
      motions.push((t) => {
        p.rotation.y = s * (0.21 + 0.25 * Math.sin(1.74 * t));
        p.rotation.z = s * 0.075 * Math.cos(1.74 * t);
      });
      const plume = (c, x, y, w, r, a, z = 0) => {
        ball(p, c, s * x, y, z, w, r, 0.107).rotation.z = s * a;
      };
      if (['monarch', 'sakura', 'ribbon'].includes(wing)) {
        for (const d of [-1, 1]) {
          const y = d === 1 ? 0.73 : -0.23,
            x = d === 1 ? 1.01 : 0.923,
            w = d === 1 ? 0.894 : 0.67,
            a = d === 1 ? 0.8 : -0.45;
          plume(cs[0], x, y, w, 0.48, a);
          for (const z of [-0.065, 0.065]) plume(cs[1], x, y, w * 0.84, 0.396, a, z);
          for (const z of [-0.17, 0.17])
            for (let j = 0; j < 3; j++) ball(p, cs[2], s * (x + j * 0.14), y + j * 0.12 * d, z, 0.068);
        }
      } else if (wing === 'orbit') {
        for (let j = 0; j < 3; j++) {
          const x = 1.76 - j * 0.14,
            y = 1.1 - j * 0.56;
          tube(
            p,
            cs[j],
            [
              [0, 0, 0],
              [s * 0.9, y * 0.26, 0],
              [s * x, y, 0],
            ],
            0.072,
          );
          gem(p, gold, s * x, y, 0, 0.183);
        }
      } else if (wing === 'clover') {
        for (let j = 0; j < 4; j++)
          plume(
            cs[j % 3],
            1.03 + 0.41 * Math.cos(j * 1.57),
            0.44 + 0.41 * Math.sin(j * 1.57),
            0.48,
            0.37,
            j * 1.57,
          );
        gem(p, gold, s * 1.03, 0.44, 0.12, 0.19);
      } else {
        const n = wing === 'rainbow' ? 6 : wing === 'mint' ? 3 : 5;
        for (let j = 0; j < n; j++) {
          const f = j / (n - 1),
            a = 0.84 - 1.32 * f,
            w = 1.01 - 0.24 * f,
            x = 0.17 + w * Math.cos(a),
            y = w * Math.sin(a);
          const c = cs[j % cs.length];
          if (['ice', 'volt'].includes(wing)) {
            const blade = gem(p, c, s * x, y, j * 0.049, 1);
            blade.scale.set(w, 0.276, 0.155);
            blade.rotation.z = s * a;
            if (wing === 'volt') gem(p, gold, s * (x + 0.48), y + 0.21, 0.23, 0.118);
          } else {
            plume(c, x, y, w, wing === 'petal' ? 0.34 : 0.236, a, j * 0.065);
            if (wing === 'ocean' || wing === 'inferno')
              plume(cs[2], x, y, w * 0.9, 0.034, a, j * 0.065 + 0.099);
          }
        }
      }
    });
}
