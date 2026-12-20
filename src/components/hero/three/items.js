import { animatePet } from './petMotion.js';
import * as T from 'three';

// Coordinates are local to each socket. All objects inherit their owner's pose.
export function equip({
  look: l,
  motions,
  flame,
  root,
  body,
  head,
  arms,
  hands,
  eyes,
  color: c,
  trim: a,
  skin,
  ink: k,
  white: w,
  gold: g,
  ball,
  tube,
  joint,
  mesh,
  star,
  loft,
}) {
  // Register only equipped items. Use absolute time so rendering at different
  // frame rates and reusing the static shop pose cannot accumulate drift.
  function glow(node, rate, strength = 0.24) {
    node.material.emissive.copy(node.material.color);
    motions.push((t, win) => {
      node.material.emissiveIntensity = strength * (0.55 + 0.45 * Math.sin(rate * t) + win);
    });
    return node;
  }
  function sway(node, axis, amplitude, rate, delay = 0) {
    const base = node.rotation[axis];
    motions.push((t, win) => {
      node.rotation[axis] = base + amplitude * (1 + 0.25 * win) * Math.sin(rate * t + delay);
    });
  }
  const red = 0xec4246,
    pink = 0xff8cb5,
    blue = 0x4497f4,
    green = 0x44b86b,
    brown = 0x925531,
    leather = 0x372743,
    silver = 0xc4d4e0,
    h = l.hairColor;
  const both = (fn) => [-1, 1].forEach(fn);
  const box = (p, col, x, y, z, u, v, d) => mesh(p, new T.BoxGeometry(u, v, d), col, x, y, z);
  const cone = (p, col, x, y, z, r, height, top = 0) =>
    mesh(p, new T.CylinderGeometry(top, r, height, 24), col, x, y, z);
  const ring = (p, col, x, y, z, r, t) => mesh(p, new T.TorusGeometry(r, t, 8, 32), col, x, y, z);
  function heart(p, x, y, z, size) {
    both((s) => {
      ball(p, red, x + s * size * 0.34, y, z, size * 0.56, size * 0.87, size * 0.21).rotation.z =
        -s * 0.68;
    });
  }
  function ears(p, col, span, y, z, height, sharp = false) {
    both((s) => {
      const m = sharp
        ? cone(p, col, s * span, y, z, 0.15, height)
        : ball(p, col, s * span, y, z, 0.135, height / 2, 0.122);
      m.rotation.z = -s * 0.26;
      ball(p, pink, s * span, y - 0.02, z + 0.099, 0.065, height * 0.26, 0.04).rotation.z = -s * 0.26;
    });
  }
  if (!flame) {
    if (l.ears === 'elf')
      both((s) => (cone(head, skin, s * 0.834, 0.38, 0, 0.12, 0.394).rotation.z = -s * 0.92));
    eyes.forEach((p, i) => {
      const e = l.eyes;
      if (e === 'sleepy' || e === 'wide') p.userData.height = e === 'wide' ? 1.16 : 0.55;
      if (['happy', 'dot', 'wink'].includes(e) && (e !== 'wink' || i)) {
        p.children.forEach((m) => (m.visible = false));
        if (e === 'dot') ball(p, k, 0, 0, 0.04, 0.065, 0.091, 0.04);
        else
          tube(
            p,
            k,
            [
              [-0.153, -0.015, 0.05],
              [0, 0.074, 0.06],
              [0.153, -0.015, 0.05],
            ],
            0.023,
          );
      }
      if (e === 'star') star(p, 0, 0, 0.107, 0.117);
      if (e === 'heart') heart(p, 0, 0, 0.116, 0.132);
      if (e === 'cat') ball(p, k, 0, 0, 0.108, 0.023, 0.11, 0.014);
    });
    if (['angry', 'sad', 'thick'].includes(l.brows))
      both((s) => {
        const dy = { angry: 0.082, sad: -0.066, thick: 0.025 }[l.brows];
        tube(
          head,
          k,
          [
            [0.12 * s, 0.59 - dy, 0.713],
            [0.315 * s, 0.637, 0.667],
            [0.5 * s, 0.596 + dy, 0.551],
          ],
          l.brows === 'thick' ? 0.054 : 0.032,
        );
      });
    const m = l.mouth;
    if (['open', 'o', 'grin', 'tongue', 'fangs'].includes(m)) {
      ball(head, k, 0, 0.117, 0.661, m === 'o' ? 0.064 : 0.148, m === 'grin' ? 0.06 : 0.089, 0.022);
      if (m === 'grin') ball(head, w, 0, 0.124, 0.678, 0.135, 0.045, 0.016);
      if (m === 'open' || m === 'tongue')
        ball(
          head,
          pink,
          0,
          m === 'tongue' ? 0.045 : 0.079,
          0.687,
          0.076,
          m === 'tongue' ? 0.08 : 0.036,
          0.018,
        );
      if (m === 'fangs') both((s) => cone(head, w, s * 0.079, 0.133, 0.689, 0, 0.1, 0.044));
    }
    if (m === 'flat' || m === 'smirk')
      tube(
        head,
        k,
        [
          [-0.125, 0.103, 0.656],
          [0.06, 0.103, 0.666],
          [0.145, m === 'flat' ? 0.103 : 0.161, 0.655],
        ],
        0.014,
      );
    if (m === 'cat')
      both((s) =>
        tube(
          head,
          k,
          [
            [0, 0.139, 0.67],
            [s * 0.074, 0.092, 0.667],
            [s * 0.144, 0.132, 0.657],
          ],
          0.013,
        ),
      );
    const hair = l.hair;
    if (hair !== 'short' && hair !== 'bald') {
      ball(head, h, 0, 0.957, -0.111, 0.859, 0.68, 0.819);
      ball(head, h, 0, 0.68, -0.3, 0.81, 0.755, 0.59);
      if (hair === 'spiky' || hair === 'mohawk') {
        for (let i = -3; i <= 3; i++) {
          let crest = hair === 'mohawk';
          cone(
            head,
            h,
            crest ? 0 : i * 0.224,
            1.56 - 0.031 * i * i,
            crest ? i * 0.186 : 0,
            0.238,
            0.682,
          ).rotation.z = crest ? 0 : -i * 0.23;
        }
      } else if (hair === 'afro' || hair === 'curly') {
        for (let i = 0; i < 15; i++) {
          const t = (i * Math.PI * 2) / 15;
          ball(
            head,
            h,
            0.71 * Math.cos(t),
            1.198 + 0.094 * Math.sin(i * 3),
            0.567 * Math.sin(t),
            hair === 'afro' ? 0.419 : 0.239,
          );
        }
      } else {
        for (let i = -2; i <= 2; i++)
          ball(
            head,
            h,
            i * 0.284,
            1.105 - 0.032 * i * i,
            0.574 - 0.046 * i * i,
            0.208,
            0.347,
            0.168,
          ).rotation.z = hair === 'side' ? -1 : hair === 'hime' ? 0 : -0.4;
      }
      if (['bob', 'hime', 'long'].includes(hair))
        both((s) => {
          const len = { bob: 0.537, hime: 0.762, long: 1.031 }[hair];
          ball(head, h, s * 0.728, 0.985 - len, 0.036, 0.177, len, 0.369);
        });
      if (hair === 'long' || hair === 'hime') ball(head, h, 0, 0.23, -0.528, 0.81, 1.144, 0.35);
      if (hair === 'side') ball(head, h, -0.669, 0.644, 0.376, 0.165, 0.533, 0.179).rotation.z = -0.39;
      if (hair === 'ponytail')
        ball(head, h, 0.72, 0.701, -0.737, 0.279, 0.934, 0.268).rotation.z = 0.499;
      if (hair === 'bun') ball(head, h, 0, 1.66, -0.421, 0.412);
      if (['buns', 'twintails', 'braids'].includes(hair))
        both((s) => {
          ball(head, a, s * 0.776, 1.054, -0.19, 0.16);
          if (hair === 'buns') ball(head, h, s * 0.817, 1.31, -0.1, 0.365);
          if (hair === 'twintails')
            ball(head, h, s * 0.983, 0.435, -0.219, 0.243, 0.754, 0.269).rotation.z = s * 0.22;
          if (hair === 'braids')
            for (let j = 0; j < 8; j++)
              ball(head, j === 7 ? a : h, s * (0.803 + 0.059 * (j % 2)), 0.89 - j * 0.167, 0.126, 0.14);
        });
    }
  }
  const f = joint(flame ? root : head, 'Accessory', 0, flame ? -0.15 : 0.369, flame ? 1.185 : 0.806);
  if (flame) f.scale.setScalar(1.14);
  const face = l.face;
  both((s) => {
    const x = s * 0.312;
    if (['round', 'monocle', 'goggles'].includes(face) && (face !== 'monocle' || s > 0))
      ring(f, face === 'monocle' ? g : k, x, 0, 0, 0.238, face === 'goggles' ? 0.066 : 0.019);
    if (face === 'shades' || (face === 'patch' && s < 0)) ball(f, k, x, 0, 0, 0.273, 0.186, 0.036);
    if (face === 'starshades') star(f, x, 0, 0, 0.275);
    if (face === 'heartshades') heart(f, x, 0, 0, 0.246);
    if (face === 'blush')
      ball(f, pink, s * 0.469, -0.183, -0.182, 0.128, 0.064, 0.059).rotation.y = s * 0.65;
    if (face === 'freckles')
      for (let i = 0; i < 3; i++)
        ball(f, brown, s * (0.34 + i * 0.067), -0.166 - 0.031 * (i % 2), -0.131 - i * 0.035, 0.022);
    if (face === 'mustache')
      ball(f, brown, s * 0.103, -0.17, -0.087, 0.129, 0.058, 0.053).rotation.z = -s * 0.21;
    if (face === 'whiskers')
      for (let i = -1; i <= 1; i++)
        tube(
          f,
          k,
          [
            [s * 0.33, -0.15 + i * 0.045, -0.11],
            [s * 0.63, -0.16 + i * 0.085, -0.134],
          ],
          0.012,
        );
  });
  if (['round', 'goggles', 'shades', 'heartshades', 'starshades'].includes(face))
    box(f, k, 0, 0, 0, 0.225, 0.037, 0.032);
  if (face === 'mask') ball(f, k, 0, -0.213, -0.192, 0.49, 0.205, 0.165);
  if (face === 'clown') ball(f, red, 0, -0.122, -0.077, 0.118);
  if (face === 'bandaid')
    box(f, 0xffc483, 0.426, -0.198, -0.175, 0.199, 0.079, 0.034).rotation.set(0, 0.56, 0.31);
  if (face === 'starsticker') star(f, 0.419, -0.173, -0.156, 0.084);
  if (['starshades', 'starsticker', 'heartshades', 'monocle'].includes(face))
    f.children.forEach((node) => glow(node, 2.31, 0.15));
  const hat = joint(flame ? root : head, 'Headwear', 0, flame ? 0.82 : 1.205, 0);
  if (flame) hat.scale.setScalar(1.1);
  const id = l.head;
  const brim = (col, r = 0.948) => cone(hat, col, 0, 0, 0, r, 0.077, r);
  const cap = (col) => ball(hat, col, 0, 0.134, 0, 0.917, 0.523, 0.891);
  if (id === 'crown' || id === 'tiara' || id === 'circlet') {
    cone(hat, g, 0, 0.012, 0, 0.93, id === 'crown' ? 0.29 : 0.098, 0.938);
    glow(ball(hat, red, 0, 0.059, 0.942, 0.1), 1.85);
    if (id !== 'circlet')
      for (let i = 0; i < 8; i++) {
        const t = (i * Math.PI) / 4;
        cone(
          hat,
          g,
          0.891 * Math.sin(t),
          0.242,
          0.891 * Math.cos(t),
          0.185,
          id === 'tiara' ? 0.36 : 0.68,
        );
      }
  }
  if (id === 'cap') {
    cap(c);
    ball(hat, c, 0, 0, 0.813, 0.717, 0.066, 0.478);
    star(hat, 0, 0.246, 0.874, 0.137);
  }
  if (id === 'headband' || id === 'bandana') {
    if (id === 'bandana') cap(red);
    brim(id === 'bandana' ? red : a);
    both((s) => (ball(hat, a, 0.951, s * 0.121, 0, 0.323, 0.083, 0.08).rotation.z = s * 0.42));
  }
  if (id === 'hood' || id === 'helm') {
    cap(id === 'helm' ? silver : c);
    both((s) => ball(hat, id === 'helm' ? silver : c, s * 0.801, -0.24, 0, 0.155, 0.487, 0.405));
    brim(id === 'helm' ? g : a);
  }
  if (['wizard', 'party', 'santa'].includes(id)) {
    const col = id === 'santa' ? red : id === 'wizard' ? 0x654acc : c;
    brim(id === 'santa' ? w : col, id === 'wizard' ? 1.154 : 0.922);
    loft(hat, col, [
      [-0.038, 0.956, 0.956],
      [0.21, 0.834, 0.834],
      [0.47, 0.631, 0.631],
      [1.12, 0.017, 0.017],
    ]);
    ball(hat, id === 'santa' ? w : g, 0, 1.107, 0, 0.132);
    star(hat, 0, 0.29, 0.783, 0.128);
  }
  if (id === 'catears' || id === 'bunny')
    ears(
      hat,
      id === 'bunny' ? w : k,
      0.625,
      0.436,
      0.012,
      id === 'bunny' ? 1.047 : 0.55,
      id === 'catears',
    );
  if (id === 'beanie') {
    cap(c);
    brim(a);
    ball(hat, a, 0, 0.683, 0, 0.185);
  }
  if (id === 'flower')
    for (let i = 0; i < 6; i++)
      ball(
        hat,
        i === 5 ? g : pink,
        0.592 + (i === 5 ? 0 : 0.197 * Math.cos(i * 1.257)),
        0.067 + (i === 5 ? 0 : 0.197 * Math.sin(i * 1.257)),
        i === 5 ? 0.789 : 0.724,
        0.128,
      );
  if (id === 'bow') {
    both((s) => (ball(hat, red, s * 0.227, 0.393, 0.484, 0.288, 0.195, 0.133).rotation.z = s * 0.34));
    ball(hat, g, 0, 0.393, 0.61, 0.127);
  }
  if (id === 'horns' || id === 'viking') {
    if (id === 'viking') cap(silver);
    both(
      (s) =>
        (cone(hat, id === 'viking' ? w : red, s * 0.787, 0.349, 0, 0.19, 0.69).rotation.z = -s * 0.65),
    );
  }
  if (id === 'pirate') {
    brim(k);
    box(hat, k, 0, 0.229, 0, 1.57, 0.517, 1.326);
    star(hat, 0, 0.24, 0.829, 0.177);
  }
  if (id === 'chef') {
    brim(w);
    for (let i = -1; i < 2; i++) ball(hat, w, i * 0.475, 0.435, 0, 0.471, 0.455, 0.761);
  }
  if (id === 'gradcap') {
    box(hat, k, 0, 0.41, 0, 1.89, 0.106, 1.89).rotation.y = 0.785;
    cone(hat, k, 0, 0.199, 0, 0.793, 0.43, 0.793);
    const tassel = joint(hat, 'Tassel', 0.862, 0.451, 0.46);
    box(tassel, g, 0, -0.344, 0, 0.048, 0.689, 0.048);
    sway(tassel, 'z', 0.153, 2.35);
  }
  if (id === 'frog') {
    cap(green);
    both((s) => {
      ball(hat, w, s * 0.414, 0.51, 0.39, 0.207);
      ball(hat, k, s * 0.414, 0.51, 0.567, 0.089);
    });
  }
  if (id === 'cowboy' || id === 'tophat') {
    const col = id === 'cowboy' ? brown : k;
    brim(col, 1.088);
    cone(hat, col, 0, 0.36, 0, 0.705, 0.8, 0.698);
    cone(hat, a, 0, 0.165, 0, 0.722, 0.138, 0.72);
  }
  if (id === 'mushroom') {
    ball(hat, red, 0, 0.271, 0, 1.066, 0.542, 1.035);
    for (let i = 0; i < 8; i++)
      ball(hat, w, 0.879 * Math.sin(i * 0.785), 0.5, 0.862 * Math.cos(i * 0.785), 0.147);
  }
  if (id === 'beret') ball(hat, c, 0.066, 0.174, 0, 0.924, 0.412, 0.921).rotation.z = 0.21;
  if (id === 'antennae')
    both((s) => {
      tube(
        hat,
        k,
        [
          [s * 0.228, 0, 0],
          [s * 0.52, 0.813, 0],
        ],
        0.027,
      );
      ball(hat, a, s * 0.52, 0.813, 0, 0.125);
    });
  if (id === 'propeller') {
    cap(c);
    box(hat, g, 0, 0.73, 0, 0.066, 0.3, 0.066);
    const rotor = joint(hat, 'Rotor', 0, 0.864, 0);
    both((s) => ball(rotor, red, s * 0.36, 0, 0, 0.407, 0.043, 0.15));
    motions.push((t, win) => {
      rotor.rotation.y = t * 3.6 + win * 0.85;
    });
  }
  if (!flame) {
    const outfit = l.cls;
    const belt = (col, y = 0.14) => (cone(body, col, 0, y, 0, 0.476, 0.112, 0.474).scale.z = 0.765);
    const buttons = () => {
      for (let j = 0; j < 4; j++) ball(body, g, 0.072, 0.238 + j * 0.144, 0.343, 0.033);
    };
    if (['wizard', 'cleric', 'dress', 'labcoat'].includes(outfit)) {
      const long = outfit !== 'dress';
      cone(
        body,
        { cleric: w, labcoat: w }[outfit] || c,
        0,
        long ? -0.341 : -0.052,
        0,
        long ? 0.807 : 0.67,
        long ? 1.048 : 0.536,
        0.436,
      ).scale.z = 0.734;
      belt(a);
      if (outfit === 'cleric') {
        box(body, g, 0, 0.524, 0.36, 0.069, 0.38, 0.044);
        box(body, g, 0, 0.568, 0.36, 0.247, 0.064, 0.044);
      }
      if (outfit === 'wizard') for (let i = -1; i <= 1; i++) star(body, 0.317 * i, -0.577, 0.512, 0.081);
      if (outfit === 'dress') both((s) => ball(body, a, s * 0.102, 0.166, 0.375, 0.113, 0.077, 0.041));
      if (outfit === 'labcoat') {
        buttons();
        box(body, blue, -0.21, 0.546, 0.311, 0.135, 0.105, 0.049);
      }
    }
    if (outfit === 'knight') {
      both((s) => ball(body, silver, s * 0.449, 0.707, 0, 0.27, 0.226, 0.327));
      star(body, 0, 0.528, 0.369, 0.187);
      belt(brown);
    }
    if (outfit === 'ranger' || outfit === 'pirate') {
      belt(outfit === 'pirate' ? red : brown);
      box(body, brown, 0, 0.477, 0.351, 0.112, 0.855, 0.048).rotation.z = -0.744;
      box(body, g, 0, 0.148, 0.379, 0.171, 0.147, 0.047);
    }
    if (outfit === 'sport') {
      both((s) => box(body, w, s * 0.245, 0.462, 0.306, 0.043, 0.56, 0.042));
      box(body, w, 0, 0.496, 0.341, 0.064, 0.297, 0.029);
    }
    if (outfit === 'tee') star(body, 0, 0.483, 0.354, 0.163);
    if (outfit === 'hoodie') {
      ball(body, c, 0, 0.781, -0.129, 0.55, 0.262, 0.479);
      box(body, c, 0, 0.269, 0.327, 0.49, 0.179, 0.067);
      both((s) => box(body, w, s * 0.127, 0.6, 0.35, 0.025, 0.34, 0.024));
    }
    if (outfit === 'chef' || outfit === 'suit') {
      buttons();
      both((s) => ball(body, outfit === 'chef' ? red : k, s * 0.103, 0.714, 0.35, 0.115, 0.075, 0.052));
    }
    if (outfit === 'ninja') {
      belt(red);
      box(body, red, 0, 0.745, 0.299, 0.641, 0.098, 0.106);
    }
    if (outfit === 'astronaut') {
      box(body, silver, 0, 0.483, 0.344, 0.483, 0.331, 0.104);
      [red, blue, green].forEach((v, i) => ball(body, v, (i - 1) * 0.125, 0.518, 0.414, 0.042));
    }
    if (outfit === 'hero') {
      star(body, 0, 0.517, 0.352, 0.218);
      belt(g);
    }
    if (outfit === 'pyjamas') {
      buttons();
      for (let i = 0; i < 3; i++) star(body, -0.177, 0.282 + i * 0.192, 0.33, 0.051);
    }
  }
  if (['bunny', 'catears', 'antennae', 'bow', 'flower'].includes(id))
    sway(hat, 'z', id === 'bunny' ? 0.082 : 0.043, 2.26);
  if (['santa', 'beanie', 'party', 'wizard'].includes(id)) {
    const pom = hat.children.find(
      (child) => child.geometry?.type === 'SphereGeometry' && child.position.y > 0.6,
    );
    if (pom) {
      const y = pom.position.y;
      motions.push((t) => {
        pom.position.y = y + 0.018 * Math.sin(t * 3.4);
      });
    }
  }
  const back = joint(flame ? root : body, 'Back', 0, flame ? -0.35 : 0.52, flame ? -0.83 : -0.36);
  if (flame) back.scale.setScalar(1.26);
  const b = l.back;
  if (['sunfan', 'leafpair', 'comets', 'bowsilk', 'cloudpack'].includes(b)) {
    sway(back, 'z', 0.055, 1.8);
    both((s) => {
      const side = joint(back, 'Panel', s * 0.28, 0, -0.18);
      sway(side, 'y', s * 0.21, 1.95);
      if (b === 'leafpair' || b === 'sunfan') {
        const leaf = b === 'leafpair';
        for (let j = 0; j < (leaf ? 3 : 5); j++) {
          const angle = 1.15 - j * (leaf ? 0.66 : 0.39);
          const feather = joint(side, 'Blade', 0, 0, -j * 0.038);
          feather.rotation.z = s * angle;
          ball(feather, leaf ? [green, 0x94df48, 0x19bba0][j] : j % 2 ? 0xff872b : g,
            s * 0.72, 0, 0, 0.74, leaf ? 0.245 : 0.155, 0.09);
          if (leaf) box(feather, w, s * 0.69, 0, -0.084, 1.11, 0.022, 0.016);
        }
      }
      if (b === 'comets') {
        for (let j = 0; j < 3; j++) {
          const x = s * (1.07 + j * 0.06), y = 1.06 - j * 0.51;
          tube(side, [blue, pink, w][j], [[0,0,0],[x*0.56,y*0.28,0],[x,y,0]], 0.046);
          star(side, x, y, -0.03, 0.21);
        }
      }
      if (b === 'bowsilk') {
        ball(side, red, s * 0.54, 0.29, 0, 0.68, 0.43, 0.18).rotation.z = s * 0.46;
        box(side, pink, s * 0.19, -0.38, 0, 0.32, 1.09, 0.11).rotation.z = s * 0.52;
      }
      if (b === 'cloudpack') {
        for (let j = 0; j < 3; j++) {
          ball(side, w, s * j * 0.46, 0.44 - j * 0.14, 0, 0.43 - j * 0.056);
          ball(side, blue, s * j * 0.46, -0.27 - j * 0.099, 0, 0.081, 0.15, 0.081);
        }
      }
    });
    ball(back, b === 'bowsilk' ? g : w, 0, 0.099, -0.37, 0.33);
  }

  if (b === 'cape') sway(back, 'x', 0.089, 1.87);
  if (b === 'quiver' || b === 'backpack') sway(back, 'z', 0.024, 2.1);
  if (b === 'rainbow') sway(back, 'z', 0.035, 1.52);
  if (b === 'cape')
    loft(
      back,
      red,
      [
        [-1.686, 0.864, 0.089, 0, -0.351],
        [-0.7, 0.622, 0.109, 0, -0.229],
        [0.313, 0.376, 0.1],
      ],
      0.58,
    );
  if (b === 'backpack') {
    box(back, c, 0, -0.036, -0.138, 1.22, 1.137, 0.446);
    box(back, a, 0, -0.238, -0.41, 0.947, 0.433, 0.111);
  }
  if (b === 'quiver') {
    cone(back, brown, 0.404, 0.14, -0.22, 0.169, 1.38, 0.212).rotation.z = -0.591;
    for (let j = 0; j < 3; j++)
      box(back, a, 0.832 + 0.083 * j, 0.82, -0.22, 0.041, 0.677, 0.044).rotation.z = -0.59;
  }
  if (['angel', 'fairy', 'devil', 'dragonwings', 'butterfly'].includes(b))
    both((s) => {
      // Each wing pivots independently around its inner edge, never the torso.
      const pivot = joint(back, s < 0 ? 'WingL' : 'WingR', s * 0.34, 0, 0);
      const panel = joint(pivot, 'WingPanel', -s * 0.34, 0, 0);
      const [period, fold, lift] = {
        angel: [4, 0.31, 0.165],
        fairy: [1.45, 0.39, 0.085],
        butterfly: [2.55, 0.52, 0.092],
        devil: [3.5, 0.32, 0.12],
        dragonwings: [4.65, 0.37, 0.14],
      }[b];
      const rate = (2 * Math.PI) / period;
      motions.push((t, win) => {
        const phase = t * rate;
        pivot.rotation.y =
          s * (0.36 + fold * (0.9 * Math.sin(phase) + 0.1 * Math.sin(2 * phase)) - 0.1 * win);
        pivot.rotation.z = s * (lift * Math.sin(phase - 0.74) + 0.13 * win);
      });
      const col = {
        angel: w,
        fairy: 0x99f2ff,
        devil: 0x582784,
        dragonwings: green,
        butterfly: 0xff9333,
      }[b];
      if (b === 'devil' || b === 'dragonwings') {
        const shape = new T.Shape();
        [
          [0, 0],
          [0.763, 0.896],
          [1.643, 1.076],
          [1.391, 0.36],
          [1.681, -0.253],
          [1.033, -0.039],
          [0.674, -0.449],
          [0, -0.214],
        ].forEach(([x, y], i) => shape[i ? 'lineTo' : 'moveTo'](x * s, y));
        mesh(
          panel,
          new T.ExtrudeGeometry(shape, {
            depth: 0.062,
            bevelThickness: 0.025,
            bevelSize: 0.02,
            bevelSegments: 2,
          }),
          col,
          0,
          0,
          -0.119,
        );
        tube(
          panel,
          a,
          [
            [0, 0, 0],
            [s * 0.763, 0.896, 0],
            [s * 1.643, 1.076, 0],
          ],
          0.033,
        );
      } else if (b === 'angel')
        for (let i = 0; i < 5; i++) {
          const rootX = s * (0.98 - 0.114 * i),
            rootY = 0.489 - 0.153 * i;
          const angle = s * (0.758 - 0.175 * i),
            len = 0.79 - 0.062 * i;
          const feather = joint(
            panel,
            'Feather' + i,
            rootX - len * Math.cos(angle) * s,
            rootY - len * Math.sin(angle) * s,
            0,
          );
          const plume = ball(feather, w, s * len, 0, 0, 0.79 - 0.062 * i, 0.154, 0.124);
          plume.name = 'Plume';
          motions.push((t) => {
            feather.rotation.z = angle + s * 0.052 * Math.sin(t * rate - 1.06 - i * 0.22);
          });
        }
      else {
        for (let j of [-1, 1])
          ball(panel, col, s * 0.909, j * 0.538, 0, 0.446, 0.841, 0.106).rotation.z = -s * j * 0.76;
        if (b === 'butterfly') both((j) => ball(panel, k, s * 1.234, j * 0.796, 0.09, 0.124));
      }
    });
  if (b === 'jetpack')
    both((s) => {
      cone(back, silver, s * 0.53, 0, -0.111, 0.222, 0.95, 0.221);
      const jet = glow(cone(back, g, s * 0.53, -0.707, -0.111, 0, 0.445, 0.175), 11);
      motions.push((t, win) => {
        jet.scale.y = 1 + 0.115 * Math.sin(12 * t + s) + 0.49 * win;
        jet.position.y = -0.4845 - 0.2225 * jet.scale.y;
      });
    });
  if (b === 'tail' || b === 'foxtail') {
    sway(back, 'y', b === 'tail' ? 0.29 : 0.205, b === 'tail' ? 2.6 : 1.92);
    motions.push((t) => {
      back.rotation.z = 0.116 * Math.sin(2 * t);
      back.position.x = -0.718 * Math.sin(back.rotation.z) * back.scale.x;
    });
    tube(
      back,
      b === 'tail' ? k : 0xe97e32,
      [
        [0, -0.718, 0],
        [0.735, -0.802, -0.162],
        [1.107, -0.521, -0.2],
        [1.258, 0.056, -0.226],
      ],
      b === 'tail' ? 0.079 : 0.219,
    );
    if (b === 'foxtail') ball(back, w, 1.259, 0.082, -0.237, 0.203, 0.305, 0.199);
  }
  if (b === 'rainbow')
    [red, g, green, blue, c].forEach((v, i) =>
      mesh(back, new T.TorusGeometry(1.832 - i * 0.109, 0.061, 8, 48, Math.PI), v, 0, 0, -0.267),
    );
  if (b === 'balloons')
    [red, blue, g].forEach((v, i) => {
      const line = joint(back, 'Balloon' + i, 0, 0, 0);
      sway(line, 'z', 0.066, 1.65 + i * 0.11, i);
      const x = -1.45 + i * 0.41,
        y = 1.25 + (i % 2) * 0.529;
      tube(
        line,
        w,
        [
          [0, 0, 0],
          [x, y, -0.263],
        ],
        0.016,
      );
      ball(line, v, x, y, -0.263, 0.347, 0.443, 0.345);
    });
  function teddy(p, col) {
    ball(p, col, 0, 0, 0, 0.23, 0.264, 0.203);
    ball(p, col, 0, 0.288, 0, 0.305, 0.261, 0.247);
    both((s) => {
      ball(p, col, s * 0.224, 0.48, 0, 0.119);
      ball(p, k, s * 0.115, 0.299, 0.238, 0.029);
      ball(p, col, s * 0.207, -0.14, 0.108, 0.105);
    });
    ball(p, k, 0, 0.226, 0.244, 0.038);
  }
  for (let i = 0; i < 2; i++) {
    const id = i ? l.hand : l.off;
    if (id === 'none') continue;
    const s = i ? 1 : -1;
    const p = joint(
      flame ? hands[i] : arms[i].elbow,
      id,
      flame ? s * 0.24 : s * 0.147,
      flame ? -0.441 : -0.539,
      flame ? 0.232 : 0.22,
    );
    p.rotation.z = -s * 0.217;
    if (['pinwheel', 'heartrod', 'sunstick', 'cloverrod', 'skewer'].includes(id)) {
      sway(p, 'z', 0.073, 2);
      cone(p, brown, 0, 0.23, 0, 0.037, 0.96, 0.037);
      const top = joint(p, 'Tip', 0, 0.73, 0);
      if (id === 'pinwheel') {
        for (let j = 0; j < 4; j++) {
          const vane = joint(top, 'Vane', 0, 0, 0);
          vane.rotation.z = j * Math.PI / 2;
          box(vane, [pink, g, green, blue][j], 0.083, 0.17, 0, 0.17, 0.33, 0.051).rotation.z = -0.34;
        }
        ball(top, w, 0, 0, 0.05, 0.087);
        motions.push(t => { top.rotation.z = -2.2 * t; });
      }
      if (id === 'heartrod') {
        heart(top, 0, 0, 0, 0.35);
        motions.push(t => top.scale.setScalar(1 + 0.078 * Math.sin(4*t)));
      }
      if (id === 'sunstick') {
        glow(ring(top, 0xff8424, 0, 0, 0, 0.32, 0.041), 3);
        star(top, 0, 0, 0, 0.253);
      }
      if (id === 'cloverrod') both(x => both(y => ball(top, y > 0 ? green : 0x93d149, x*0.131, y*0.131, 0, 0.158)));
      if (id === 'skewer') [green,w,pink].forEach((col,j) => ball(top, col, 0, j*0.293-0.36, 0, 0.171));
    }
    if (['pearlorb','panda','macaron','melon','camera'].includes(id)) {
      const prop = joint(p, 'Palm', 0, 0.25, 0.15);
      sway(prop, 'z', 0.08, 1.92);
      if (id === 'pearlorb') {
        glow(ball(prop, 0x47e3db, 0, 0, 0, 0.25), 2.8);
        ring(prop, g, 0, 0, 0, 0.36, 0.036).rotation.x = 1.23;
        ball(prop, w, -0.08, 0.1, 0.206, 0.055);
      }
      if (id === 'panda') {
        ball(prop, w, 0, 0, 0, 0.32, 0.28, 0.25);
        both(d => {
          ball(prop, k, d*0.224, 0.205, 0, 0.12);
          ball(prop, k, d*0.129, 0.026, 0.213, 0.079, 0.093, 0.049);
          ball(prop, w, d*0.12, 0.054, 0.255, 0.022);
        });
        ball(prop, k, 0, -0.064, 0.248, 0.038);
      }
      if (id === 'macaron') {
        both(d => ball(prop, pink, 0, d*0.109, 0, 0.32, 0.114, 0.32));
        cone(prop, w, 0, 0, 0, 0.305, 0.097, 0.305);
      }
      if (id === 'melon') {
        ball(prop, green, 0, 0, 0, 0.31);
        for(let j=0;j<6;j++) ring(prop, 0x185838, 0,0,0,0.306,0.014).rotation.y = j*Math.PI/6;
      }
      if (id === 'camera') {
        box(prop, blue, 0,0,0,0.64,0.414,0.24);
        box(prop, red,-0.19,0.236,0,0.12,0.067,0.1);
        ring(prop, silver,0,0,0.137,0.147,0.035);
        ball(prop,k,0,0,0.147,0.136,0.136,0.067);
        glow(box(prop,w,0.228,0.132,0.123,0.12,0.064,0.026),4);
      }
    }

    // Move rigid tools from the grip; fragile and heavy items travel less.
    const swing = {
      balloon: [0.103, 1.83],
      lantern: [0.136, 2.19],
      flowers: [0.062, 1.87],
      flag: [0.048, 1.76],
      guitar: [0.046, 2.95],
      racket: [0.046, 2.14],
      mic: [0.056, 2.39],
      hammer: [0.024, 1.54],
      sword: [0.032, 1.82],
      shield: [0.031, 1.54],
      book: [0.035, 1.49],
      pencil: [0.06, 2.66],
      teddy: [0.072, 2.07],
      umbrella: [0.037, 1.75],
      brush: [0.069, 2.91],
      bow: [0.028, 1.81],
      carrot: [0.035, 2.12],
      icecream: [0.019, 1.94],
      boba: [0.022, 2.07],
      cupcake: [0.021, 1.82],
    }[id];
    if (swing) sway(p, 'z', ...swing);
    const stick = (col = brown, y = 0.326, height = 1.28) => cone(p, col, 0, y, 0, 0.044, height, 0.044);
    const orb = (col, y = 0.29, r = 0.247) => ball(p, col, 0, y, 0, r);
    if (id === 'book') {
      box(p, c, 0, 0.14, 0, 0.53, 0.665, 0.177);
      box(p, w, 0, 0.141, 0, 0.54, 0.609, 0.123);
      star(p, 0, 0.182, 0.103, 0.096);
    }
    if (id === 'sword') {
      stick();
      box(p, g, 0, 0.182, 0, 0.568, 0.098, 0.121);
      cone(p, silver, 0, 0.863, 0, 0.111, 1.31, 0.024);
    }
    if (id === 'wand' || id === 'sparkler') {
      stick();
      star(p, 0, 1, 0.012, 0.237);
      if (id === 'sparkler')
        for (let j = 0; j < 7; j++) ball(p, red, 0.349 * Math.sin(j), 1 + 0.349 * Math.cos(j), 0, 0.044);
    }
    if (id === 'staff') {
      stick(brown, 0.429, 2.197);
      orb(a, 1.55, 0.214);
    }
    if (id === 'bow') {
      stick(w);
      tube(
        p,
        brown,
        [
          [0, -0.313, 0],
          [0.292, 0.286, 0],
          [0, 0.972, 0],
        ],
        0.05,
      );
    }
    if (id === 'balloon') {
      stick(w, 0.765, 1.733);
      ball(p, red, 0, 1.812, 0, 0.432, 0.558, 0.427);
    }
    if (id === 'lollipop') {
      stick(w);
      orb(pink, 0.989);
      ring(p, w, 0, 0.989, 0.2, 0.134, 0.026);
    }
    if (id === 'pencil') {
      stick(g);
      cone(p, brown, 0, 1.06, 0, 0.064, 0.2);
      orb(pink, -0.31, 0.061);
    }
    if (id === 'flowers') {
      for (let j = -1; j <= 1; j++) {
        tube(
          p,
          green,
          [
            [0, 0, 0],
            [j * 0.24, 0.766, 0],
          ],
          0.024,
        );
        ball(p, j ? pink : red, j * 0.24, 0.774, 0, 0.148);
      }
    }
    if (id === 'icecream') {
      cone(p, brown, 0, 0.15, 0, 0.039, 0.48, 0.178);
      orb(pink, 0.49, 0.213);
    }
    if (id === 'guitar') {
      ball(p, brown, 0, 0.134, 0, 0.303, 0.358, 0.117);
      box(p, brown, 0, 0.719, 0, 0.127, 0.944, 0.099);
      ball(p, k, 0, 0.203, 0.117, 0.103, 0.103, 0.012);
    }
    if (id === 'flag') {
      stick();
      box(p, red, 0.278, 0.75, 0, 0.55, 0.397, 0.044);
    }
    if (id === 'torch') {
      stick();
      cone(p, red, 0, 1.158, 0, 0.193, 0.506);
      orb(g, 0.983, 0.122);
    }
    if (id === 'racket' || id === 'magnifier') {
      stick(k, 0.189, 0.674);
      ring(p, silver, 0, 0.813, 0, 0.31, 0.048);
      if (id === 'racket')
        for (let j = -2; j <= 2; j++) box(p, w, j * 0.099, 0.818, 0, 0.014, 0.527, 0.015);
      else ball(p, 0x8cd7ff, 0, 0.813, 0, 0.284, 0.284, 0.035);
    }
    if (id === 'trophy') {
      stick(g, 0.133, 0.49);
      cone(p, g, 0, 0.557, 0, 0.09, 0.428, 0.324);
      both((j) => ring(p, g, j * 0.253, 0.559, 0, 0.137, 0.031));
    }
    if (id === 'lightsaber') {
      stick(k, 0.021, 0.452);
      stick(0x2eeaff, 0.88, 1.312).material.emissive.set(0x20beff);
    }
    if (id === 'carrot') {
      cone(p, 0xff7920, 0, 0.273, 0, 0.029, 0.5, 0.177);
      orb(green, 0.601, 0.117);
    }
    if (id === 'umbrella') {
      stick(k, 0.612, 1.342);
      cone(p, blue, 0, 1.333, 0, 0.718, 0.461);
    }
    if (id === 'hammer') {
      stick();
      box(p, silver, 0, 0.81, 0, 0.637, 0.314, 0.327);
    }
    if (id === 'mic') {
      stick(k, 0.189, 0.598);
      orb(silver, 0.51, 0.15);
    }
    if (id === 'brush') {
      stick();
      cone(p, pink, 0, 1.123, 0, 0.118, 0.348);
    }
    if (id === 'shield') {
      ball(p, c, 0, 0.149, 0, 0.398, 0.482, 0.077);
      star(p, 0, 0.19, 0.089, 0.183);
    }
    if (id === 'potion') {
      orb(0xad4afa, 0.24);
      cone(p, brown, 0, 0.496, 0, 0.103, 0.145, 0.092);
    }
    if (id === 'ball') {
      orb(w);
      orb(k, 0.285, 0.094).position.z = 0.234;
    }
    if (id === 'teddy') teddy(p, brown);
    if (id === 'boba') {
      cone(p, 0xf5bb89, 0, 0.206, 0, 0.142, 0.456, 0.199);
      stick(red, 0.581, 0.347);
      for (let j = -1; j <= 1; j++) ball(p, k, j * 0.09, 0.087, 0.129, 0.042);
    }
    if (id === 'lantern') {
      box(p, g, 0, 0.219, 0, 0.342, 0.396, 0.31);
      cone(p, k, 0, 0.487, 0, 0.302, 0.164);
      ring(p, k, 0, 0.604, 0, 0.102, 0.023);
    }
    if (id === 'apple') {
      orb(red);
      orb(green, 0.562, 0.076);
    }
    if (id === 'gem') mesh(p, new T.OctahedronGeometry(0.323), 0x35cbfd, 0, 0.266, 0);
    if (id === 'donut') ring(p, pink, 0, 0.231, 0, 0.218, 0.097);
    if (id === 'game' || id === 'calculator') {
      let u = id === 'game';
      box(p, u ? blue : k, 0, 0.206, 0, u ? 0.647 : 0.376, u ? 0.33 : 0.54, 0.142);
      box(p, 0xa1e4de, 0, u ? 0.217 : 0.359, 0.083, 0.263, 0.138, 0.032);
      for (let j = 0; j < 6; j++)
        ball(
          p,
          w,
          u ? (j % 2 ? 0.241 : -0.241) : ((j % 3) - 1) * 0.108,
          u ? 0.14 + Math.floor(j / 2) * 0.078 : 0.093 + Math.floor(j / 3) * 0.112,
          0.081,
          0.028,
        );
    }
    if (id === 'cupcake') {
      cone(p, blue, 0, 0.131, 0, 0.144, 0.242, 0.225);
      orb(pink, 0.31, 0.234);
      orb(red, 0.551, 0.055);
    }
    if (id === 'globe') {
      orb(blue);
      ring(p, g, 0, 0.29, 0, 0.302, 0.025);
      const earth = joint(p, 'Earth', 0, 0.29, 0);
      ball(earth, green, 0.069, 0.028, 0.214, 0.124, 0.09, 0.04);
      ball(earth, green, -0.063, -0.025, -0.223, 0.102, 0.132, 0.04);
      motions.push((t) => {
        earth.rotation.y = 0.64 * t;
      });
    }
    if (
      [
        'wand',
        'staff',
        'sparkler',
        'lightsaber',
        'trophy',
        'lantern',
        'potion',
        'gem',
        'torch',
        'magnifier',
        'game',
        'calculator',
      ].includes(id)
    ) {
      const light = {
        wand: 1,
        staff: 1,
        sparkler: 1,
        lightsaber: 1,
        trophy: 1,
        lantern: 0,
        potion: 0,
        gem: 0,
        torch: 1,
        magnifier: 2,
        game: 1,
        calculator: 1,
      }[id];
      glow(p.children[light], id === 'torch' ? 11 : 2.52, id === 'lightsaber' ? 0.65 : 0.29);
    }
    if (id === 'torch') {
      const fire = p.children[1];
      motions.push((t) => {
        fire.scale.y = 1 + 0.12 * Math.sin(t * 13) + 0.047 * Math.cos(t * 18);
        fire.position.y = 0.905 + 0.253 * fire.scale.y;
      });
    }
    if (id === 'sparkler')
      p.children.slice(2).forEach((dot, i) => {
        motions.push((t) => dot.scale.setScalar(0.012 + 0.039 * Math.sin(t * 4 + i) ** 2));
      });
    if (id === 'gem')
      motions.push((t) => {
        p.rotation.y = t * 0.87;
      });
    if (['donut', 'apple', 'ball', 'lollipop'].includes(id)) sway(p, 'y', 0.24, 1.69);
  }
  if (l.pet === 'none') return null;
  const idPet = l.pet;
  const colours = {
    chick: g,
    cat: 0xffac57,
    dog: brown,
    bunny: w,
    slime: green,
    frog: green,
    penguin: k,
    fox: 0xfc7726,
    ghost: w,
    dragon: green,
    turtle: green,
    owl: brown,
    panda: w,
    unicorn: w,
    hamster: 0xd0a06a,
    bee: g,
    octopus: pink,
    axolotl: pink,
    pig: pink,
    mouse: silver,
    hedgehog: brown,
    koala: silver,
    lion: g,
    sheep: w,
    duck: g,
    robot: silver,
    flamelet: c,
  };
  const u = colours[idPet];
  const feet = [],
    armsPet = [],
    tentacles = [];
  if (!u) throw Error('Unknown pet ' + idPet);
  const pet = joint(root, 'Pet', flame ? 1.44 : 1.12, -1.62, 0.722);
  const is = (...ids) => ids.includes(idPet);
  if (is('robot')) {
    box(pet, u, 0, 0.13, 0, 0.612, 0.449, 0.492);
    box(pet, k, 0, 0.137, 0.245, 0.488, 0.229, 0.027);
    box(pet, k, 0, 0.429, 0, 0.037, 0.192, 0.037);
    glow(ball(pet, red, 0, 0.52, 0, 0.063), 4.5, 0.55);
  } else {
    ball(pet, u, 0, 0.114, 0, 0.347, 0.307, 0.31);
    if (!is('ghost'))
      ball(pet, is('penguin', 'chick', 'fox', 'hamster') ? w : u, 0, -0.136, 0, 0.263, 0.228, 0.251);
  }
  both((s) => {
    if (is('panda', 'owl', 'penguin'))
      ball(pet, idPet === 'panda' ? k : w, s * 0.138, 0.149, 0.236, 0.131, 0.145, 0.073);
    ball(
      pet,
      is('robot', 'panda') ? 0x6eeafa : k,
      s * 0.131,
      0.141,
      is('robot') ? 0.263 : is('owl', 'penguin', 'panda') ? 0.316 : 0.296,
      0.041,
      0.056,
      0.031,
    );
    if (!is('ghost', 'slime', 'octopus', 'bee', 'flamelet')) {
      const foot = ball(
        pet,
        is('duck', 'penguin', 'chick') ? 0xff8627 : u,
        s * 0.16,
        -0.304,
        0.081,
        0.11,
        0.075,
        0.125,
      );
      feet.push({ foot, side: s });
    }
    if (is('panda', 'mouse', 'koala', 'hamster', 'pig'))
      ball(pet, idPet === 'panda' ? k : u, s * 0.26, 0.346, 0, idPet === 'koala' ? 0.17 : 0.123);
    if (is('dog')) ball(pet, leather, s * 0.314, 0.171, 0, 0.118, 0.235, 0.122);
    if (is('penguin', 'duck', 'chick', 'ghost')) {
      const arm = ball(pet, u, s * 0.329, -0.077, -0.014, 0.103, 0.19, 0.08);
      armsPet.push({ arm, side: s });
    }
    if (is('axolotl'))
      for (let j = -1; j < 2; j++)
        ball(pet, red, s * 0.39, 0.121 + j * 0.142, 0, 0.147, 0.047, 0.071).rotation.z = s * j * 0.389;
    if (is('frog')) {
      ball(pet, u, s * 0.188, 0.333, 0, 0.141);
      ball(pet, k, s * 0.188, 0.355, 0.121, 0.048);
    }
  });
  if (is('cat', 'fox', 'dragon', 'bunny', 'unicorn'))
    ears(
      pet,
      idPet === 'dragon' ? g : u,
      0.209,
      0.414,
      0,
      idPet === 'bunny' ? 0.439 : 0.272,
      idPet !== 'bunny',
    );
  if (is('chick', 'duck', 'penguin', 'owl'))
    ball(pet, 0xff9523, 0, 0.027, 0.312, is('duck') ? 0.17 : 0.077, 0.043, 0.074);
  if (is('pig')) {
    ball(pet, 0xef6291, 0, 0.034, 0.294, 0.134, 0.081, 0.078);
    both((s) => ball(pet, k, s * 0.055, 0.046, 0.371, 0.016));
  }
  if (is('koala', 'cat', 'dog', 'mouse', 'hamster', 'fox', 'hedgehog', 'lion', 'sheep', 'panda'))
    ball(pet, k, 0, 0.043, 0.319, 0.051, is('koala') ? 0.084 : 0.039, 0.031);
  if (is('unicorn')) cone(pet, g, 0, 0.479, 0.121, 0.077, 0.309);
  if (is('flamelet')) cone(pet, c, 0, 0.423, 0, 0.293, 0.469).rotation.z = -0.225;
  if (is('turtle')) ball(pet, 0x255735, 0, -0.069, -0.141, 0.379, 0.31, 0.326);
  if (is('bee')) cone(pet, k, 0, -0.134, 0, 0.28, 0.098, 0.28);
  if (is('slime')) ball(pet, w, -0.11, 0.314, 0.214, 0.039);
  if (is('lion', 'sheep', 'hedgehog', 'octopus'))
    for (let j = 0; j < 10; j++) {
      const t = (j * Math.PI) / 5;
      if (is('octopus'))
        tentacles.push(
          ball(pet, pink, 0.27 * Math.sin(t), -0.224, 0.238 * Math.cos(t), 0.102, 0.134, 0.106),
        );
      else
        ball(
          pet,
          is('lion') ? 0xdd7221 : is('sheep') ? w : leather,
          0.341 * Math.sin(t),
          0.116 + 0.307 * Math.cos(t),
          -0.049,
          0.112,
        );
    }
  animatePet({ pet, id: idPet, motions, ball, joint, feet, arms: armsPet, tentacles });
  return pet;
}
