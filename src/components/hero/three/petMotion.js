import * as T from 'three';

// Movement family, round-trip seconds and stride / wing beats per second.
const patterns = {
  bee: ['fly', 5, 6],
  dragon: ['fly', 8, 1.5],
  owl: ['fly', 10, 1.1],
  unicorn: ['fly', 9, 1.45],
  ghost: ['drift', 8, 0.5],
  flamelet: ['drift', 6, 0.84],
  bunny: ['hop', 6, 1.67],
  frog: ['hop', 7, 1.14],
  slime: ['hop', 8, 1.5],
  chick: ['hop', 6.5, 2.15],
  penguin: ['waddle', 9, 1.34],
  duck: ['waddle', 7, 1.71],
  pig: ['waddle', 8.4, 1.43],
  mouse: ['dash', 4, 4],
  hamster: ['dash', 5, 3.6],
  hedgehog: ['dash', 7.5, 2.13],
  octopus: ['swim', 9, 0.89],
  axolotl: ['swim', 7, 1.14],
  robot: ['march', 7, 1.71],
  turtle: ['crawl', 15, 0.8],
  koala: ['crawl', 12, 1],
  panda: ['waddle', 11, 1.09],
  dog: ['trot', 6, 2.33],
  cat: ['trot', 7.5, 1.87],
  fox: ['trot', 5.5, 2.55],
  lion: ['trot', 9, 1.33],
  sheep: ['trot', 8.5, 1.65],
};
const tau = 2 * Math.PI;

// Seamless cloth: the neck stays attached, while two waves travel around the hem.
function ghostSkirt(pet) {
  const rows = 9,
    cols = 48,
    geo = new T.CylinderGeometry(0.318, 0.4, 0.43, cols, rows, true);
  const cloth = new T.Mesh(geo, new T.MeshStandardMaterial({ color: 0xfffbef, side: T.DoubleSide }));
  cloth.name = 'GhostHem';
  pet.add(cloth);
  const v = geo.attributes.position;
  geo.boundingSphere = new T.Sphere(new T.Vector3(), 0.8);
  return (t, dir) => {
    for (let j = 0; j <= rows; j++) {
      const u = j / rows,
        free = u * u;
      for (let i = 0; i <= cols; i++) {
        const a = (tau * (i % cols)) / cols;
        const wave = Math.sin(5 * a - t * tau * 0.75) + 0.42 * Math.sin(3 * a + t * tau * 0.5);
        const r = 0.319 + 0.064 * free + 0.032 * free * wave;
        v.setXYZ(
          j * (cols + 1) + i,
          r * Math.sin(a) - dir * 0.113 * free,
          0.063 - 0.421 * u + 0.084 * free * wave,
          0.886 * r * Math.cos(a),
        );
      }
    }
    v.needsUpdate = true;
    geo.computeVertexNormals();
  };
}

export function animatePet({ pet, id, motions, ball, joint, feet, arms, tentacles }) {
  const [kind, seconds, hz] = patterns[id];
  const wings = [];
  const cloth = id === 'ghost' ? ghostSkirt(pet) : null;
  if (kind === 'fly') {
    for (const side of [-1, 1]) {
      const wing = joint(pet, side === 1 ? 'FlightR' : 'FlightL', side * 0.222, 0.077, -0.088);
      wings.push({ wing, side });
      const col = { bee: 0xc8f5ff, dragon: 0x218859, owl: 0x9e6338, unicorn: 0xffc2eb }[id];
      const span = id === 'bee' ? 0.38 : 0.504;
      for (let j = 0; j < (id === 'bee' ? 2 : 3); j++) {
        const length = span * (1 - j * 0.14);
        const feather = ball(
          wing,
          col,
          side * length * 0.51,
          0.11 - j * 0.108,
          0,
          length * 0.611,
          0.099,
          0.063,
        );
        feather.rotation.z = side * (0.39 - j * 0.29);
      }
    }
  }
  motions.push((t, win, travel) => {
    const path = (t * tau) / seconds;
    const beat = t * tau * hz;
    const pace = kind === 'dash' ? path + 0.22 * Math.sin(2 * path) : path;
    const dir = travel ? -Math.tanh(3.4 * Math.sin(pace)) : 0;
    const x = travel ? Math.cos(pace) : 1;
    const stride = Math.sin(beat);
    const power = Math.abs(dir);
    const fly = kind === 'fly',
      drift = kind === 'drift';
    const jump = kind === 'hop' ? Math.max(0, stride) ** 1.45 : 0;
    const bob = kind === 'crawl' ? 0.012 : kind === 'waddle' ? 0.054 : 0.035;
    let y = -1.62 + bob * power * Math.abs(stride);
    if (fly || drift) {
      // Climb on either side and sweep below the face when crossing the hero.
      y = -1.44 + (fly ? 1.54 : 1.03) * x * x + (fly ? 0.083 : 0.142) * Math.sin(beat);
    } else if (kind === 'hop') y = -1.62 + (id === 'frog' ? 0.399 : 0.263) * jump;
    else if (kind === 'swim') y = -1.48 + 0.115 * stride;
    const squash = kind === 'hop' ? (id === 'slime' ? 0.19 : 0.08) * stride : 0;
    pet.scale.set(1 - squash * 0.45, 1 + squash, 1 - squash * 0.45);
    pet.position.set(x * (fly ? 1.667 : 1.52), y + 0.13 * win, travel ? 1.71 - 0.46 * x * x : 0.87);
    pet.rotation.y = dir * (drift ? 0.31 : 0.674) - 0.19 * x;
    pet.rotation.z = fly
      ? -0.128 * dir
      : drift
        ? 0.075 * stride
        : (kind === 'waddle' ? 0.214 : 0.054) * stride * power;
    pet.rotation.x = kind === 'swim' ? 0.117 * Math.cos(beat) : fly ? 0.09 * Math.cos(path * 2) : 0;
    cloth?.(t, dir);
    wings.forEach(({ wing, side }) => {
      wing.rotation.z = side * ((id === 'bee' ? 0.39 : 0.23) + 0.709 * stride);
      wing.rotation.y = side * 0.25 * Math.cos(beat);
    });
    feet.forEach(({ foot, side }) => {
      const step = fly || kind === 'hop' ? 0 : stride * side * power;
      foot.position.z = 0.081 + step * (kind === 'march' ? 0.154 : 0.09);
      foot.position.y = -0.304 + 0.074 * Math.max(0, step);
      foot.rotation.x = step * 0.4;
    });
    arms.forEach(({ arm, side }) => (arm.rotation.z = side * (0.64 + 0.25 * Math.cos(beat))));
    tentacles.forEach((leg, i) => {
      leg.position.y = -0.224 + 0.082 * Math.sin(beat + (i * tau) / tentacles.length);
    });
  });
}
