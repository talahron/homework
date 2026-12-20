import { LatheGeometry, Vector2 } from './three.js';
import { inventory } from './catalog.js';
import {
  group,
  oval,
  flat,
  tube,
  ring,
  solid,
  diamond,
  relief,
  spark,
  glow,
  shadow,
  sweep,
  batch,
  pi,
  tau,
} from './shape.js';

const sides = [-1, 1],
  gold = '#f6d692',
  cream = '#f9e8f3',
  ink = '#453856';
function egg(g, cat, has) {
  const profile = [];
  for (let i = 0; i <= 26; i++) {
    const a = (pi * i) / 26;
    profile.push(new Vector2(0.61 * Math.sin(a) * (1 + 0.16 * Math.cos(a)), 0.75 - 0.75 * Math.cos(a)));
  }
  solid(g, new LatheGeometry(profile, 40), cat ? '#c4b9e3' : '#d4b6d8', 0, 0, 0);
  const skin = (a, y, offset = 0) => {
    const t = (0.75 - y) / 0.75,
      r = 0.61 * Math.sqrt(1 - t * t) * (1 + 0.16 * t) + offset;
    return [Math.sin(a) * r, y, Math.cos(a) * r];
  };
  const ribbon = new LatheGeometry(
    Array.from({ length: 5 }, (_, i) => new Vector2(0.61, i / 4)),
    72,
  );
  for (let k = 0; k <= 72; k++)
    for (let i = 0; i < 5; i++) {
      const a = (tau * k) / 72;
      ribbon.attributes.position.setXYZ(k * 5 + i, ...skin(a, 0.414 + i * 0.043 - 0.066 * Math.cos(5 * a), 0.009));
    }
  ribbon.computeVertexNormals();
  solid(g, ribbon, cat ? '#b2dbe0' : '#94bcb4', 0, 0, 0);
  oval(g, '#eee5f5', ...skin(-0.52, 1.19), 0.1, 0.207, 0.025).rotation.set(-0.5, -0.51, -0.33);
  diamond(g, '#f0d4a2', ...skin(0, 0.78, 0.017), 0.095, 0.135, 0.046);
  for (const d of sides) oval(g, cream, ...skin(0.64 * d, 0.23), 0.046, 0.047, 0.036);
  if (has('crack')) {
    const points = [];
    for (let i = 0; i < 31; i++) {
      const y = 0.94 + 0.15 * Math.abs((i % 10) / 5 - 1);
      points.push(skin((i - 15) * 0.078, y, 0.008));
    }
    tube(g, flat('#786f9a'), 0.023, points, 47);
    spark(g, -0.72, 1.14, 0, 0.14);
    spark(g, 0.66, 1.4, 0, 0.12);
  }
}
function eyes(head, cat, baby, blink) {
  for (const d of sides) {
    const eye = group(head, d * 0.211, baby ? 0.025 : 0, 0.373, true);
    blink.push(eye);
    eye.rotation.y = d * 0.34;
    if (baby) {
      const r = cat ? 0.151 : 0.145;
      oval(eye, cat ? '#56638a' : '#65476e', 0, 0, 0, r, r * 1.26, 0.058);
      oval(eye, cat ? '#e7be76' : '#e2b77c', 0, -0.017, 0.042, 0.103, 0.138, 0.036);
      oval(eye, cat ? '#333c62' : '#503753', 0, 0, 0.067, 0.063, 0.112, 0.028);
      oval(eye, flat('#ffffff'), -0.047, 0.067, 0.089, 0.051, 0.051, 0.022, 10);
      oval(eye, flat('#ffffff'), 0.034, -0.066, 0.092, 0.019, 0.019, 0.012, 8);
      tube(head, cat ? '#6a719c' : '#97618e', 0.013, [
        [0.104 * d, 0.181, 0.372],
        [0.213 * d, 0.224, 0.326],
        [0.36 * d, 0.159, 0.289],
      ]);
      oval(head, cat ? '#eab1c9' : '#efabd0', d * 0.338, -0.19, 0.283, 0.101, 0.054, 0.043).rotation.y = d * 0.58;
    } else {
      relief(
        eye,
        ink,
        0,
        0,
        0,
        [
          [-0.155, 0],
          [0, 0.144, 0.155, 0],
          [0, -0.129, -0.155, 0],
        ],
        0.027,
        0.01,
      );
      relief(
        eye,
        cat ? '#f0cf87' : '#ebc982',
        0,
        0,
        0.026,
        [
          [-0.141, 0],
          [0, 0.112, 0.141, 0],
          [0, -0.1, -0.141, 0],
        ],
        0.02,
        0.005,
      );
      oval(eye, '#303854', 0, 0, 0.046, 0.033, 0.065, 0.015);
      oval(eye, flat('#ffffff'), -0.02, 0.032, 0.065, 0.014, 0.014, 0.008, 8);
      if (!cat)
        tube(
          eye,
          ink,
          0.013,
          [
            [-0.14 * d, 0.005, 0.016],
            [0, 0.072, 0.018],
            [0.145 * d, 0.01, 0],
            [0.197 * d, 0.062, -0.01],
          ],
          9,
        );
    }
  }
}
function face(head, cat, baby, c, has, blink) {
  const skin = oval(head, c, 0, 0, 0, 0.556, baby ? 0.458 : 0.386, 0.41, 24);
  if (cat || baby) {
    // Taper each cheek below the eyes. Keep the shared sphere pristine.
    skin.geometry = skin.geometry.clone();
    const coords = skin.geometry.attributes.position;
    for (let i = 0; i < coords.count; i++)
      coords.setX(i, coords.getX(i) * (1 + (baby ? 0.22 : 0.32) * Math.min(0, coords.getY(i))));
    skin.geometry.computeVertexNormals();
  }
  if (cat) {
    if (baby)
      tube(head, '#f9e6f2', 0.019, [
        [-0.097, 0.411, 0.152],
        [0.055, 0.502, 0.102],
        [0.051, 0.451, 0.146],
        [0.145, 0.41, 0.152],
      ]);
    for (const d of sides) {
      const ear = group(head, d * 0.356, 0.22, 0);
      ear.rotation.z = -d * (baby ? 0.29 : 0.2);
      if (baby) ear.scale.y = 1.19;
      relief(
        ear,
        c,
        0,
        0,
        0,
        baby
          ? [
              [-0.195, -0.066],
              [-0.163, 0.25, 0, 0.395],
              [0.056, 0.436, 0.084, 0.346],
              [0.191, 0.132, 0.202, -0.07],
            ]
          : [
              [-0.195, -0.066],
              [0, 0.412],
              [0.202, -0.07],
            ],
        0.2,
        0.036,
      );
      relief(
        ear,
        baby ? '#efb9d3' : '#e7aeca',
        0,
        0.042,
        0.126,
        [
          [-0.12, -0.025],
          [0, 0.275],
          [0.12, -0.025],
        ],
        0.02,
        0.011,
      );
      oval(
        head,
        baby ? '#f8edf3' : cream,
        d * 0.079,
        baby ? -0.237 : -0.174,
        0.375,
        0.127,
        baby ? 0.104 : 0.089,
        0.068,
      );
      for (let i = 0; i < 2; i++)
        tube(
          head,
          baby ? '#776c97' : '#7385a5',
          0.009,
          [
            [(baby ? 0.324 : 0.164) * d, (baby ? -0.175 : -0.162) - i * 0.04, baby ? 0.332 : 0.42],
            [(baby ? 0.439 : 0.324) * d, -0.15 - i * 0.061, baby ? 0.327 : 0.424],
            [0.53 * d, -0.118 - i * 0.11, baby ? 0.302 : 0.395],
          ],
          6,
        );
    }
    relief(
      head,
      baby ? '#a5749d' : '#876e95',
      0,
      baby ? -0.183 : -0.14,
      0.463,
      [
        [-0.058, 0],
        [0, -0.055],
        [0.058, 0],
      ],
      0.016,
      0.01,
    );
  } else {
    for (const d of sides) {
      sweep(
        head,
        baby ? '#f4daa8' : '#f1dfc6',
        baby
          ? [
              [d * 0.328, 0.194, -0.055],
              [d * 0.416, 0.361, -0.058],
              [d * 0.47, 0.491, -0.087],
              [d * 0.454, 0.638, -0.11],
            ]
          : [
              [d * 0.297, 0.267, -0.052],
              [d * 0.352, 0.477, -0.093],
              [d * 0.34, 0.64, -0.19],
              [d * 0.411, 0.76, -0.237],
            ],
        [0.122, 0.087, 0.042, 0.001],
      );
      const fin = group(head, d * 0.435, 0.068, -0.033);
      fin.rotation.y = d * 0.45;
      relief(
        fin,
        baby ? '#edc0de' : '#efb7d6',
        0,
        0,
        0,
        [
          [0, 0.023],
          [0.266 * d, 0.241, 0.358 * d, 0.087],
          [0.282 * d, -0.092, 0.011 * d, -0.134],
        ],
        0.054,
        0.026,
      );
      if (!baby) oval(fin, '#efb7d6', d * 0.144, -0.107, -0.021, 0.182, 0.065, 0.047).rotation.z = -d * 0.31;
      if (has('earLines'))
        tube(fin, '#fff2e1', 0.019, [
          [d * 0.072, -0.056, 0.059],
          [d * 0.18, -0.034, 0.06],
          [d * 0.304, 0.055, 0.058],
        ]);
    }
    if (has('tuft'))
      sweep(
        head,
        '#f1b7d8',
        [
          [0, 0.37, 0],
          [-0.012, 0.52, 0],
          [0, 0.739, -0.15],
        ],
        [0.121, 0.085, 0],
      );
    const len = baby ? 0.46 : 0.696;
    oval(
      head,
      baby ? '#ffe4f0' : c,
      0,
      baby ? -0.236 : -0.15,
      len - 0.12,
      baby ? 0.334 : 0.25,
      0.142,
      baby ? 0.185 : 0.321,
    );
    if (!baby) oval(head, cream, 0, -0.211, len - 0.095, 0.244, 0.098, 0.258);
    for (const d of sides)
      oval(
        head,
        baby ? '#94688f' : '#795675',
        d * (baby ? 0.058 : 0.081),
        baby ? -0.199 : -0.113,
        len + (baby ? 0.052 : 0.18),
        0.023,
        0.019,
        0.016,
        8,
      );
  }
  eyes(head, cat, baby, blink);
  const mouth = cat ? 0.449 : baby ? 0.523 : 0.894;
  const lip = !baby ? -0.195 : cat ? -0.238 : -0.276;
  for (const d of sides)
    tube(
      head,
      '#755478',
      0.011,
      [
        [0, lip, mouth],
        [d * 0.061, lip - 0.025, mouth - 0.009],
        [d * 0.119, lip + 0.007, mouth - 0.034],
      ],
      7,
    );
  if (has('kittenGem') || has('catFinery') || has('catStar') || has('dragonStar') || has('hatchling')) {
    diamond(
      head,
      baby ? (cat ? '#f0d4a2' : '#f5d99b') : gold,
      0,
      baby ? 0.296 : 0.211,
      0.342,
      baby ? 0.069 : 0.082,
      baby ? 0.103 : 0.128,
      0.061,
    );
  }
}
function wings(g, cat, baby, adult, has) {
  const joints = [];
  for (const d of sides) {
    if (has('budWing') && d === 1) continue;
    // The single juvenile wing lies on the near shoulder. Baby membranes
    // spread below the ear fins so the two silhouettes remain distinct.
    const joint = has('budWing')
      ? group(g, -0.08, 0.783, 0.402, true)
      : group(g, d * (adult ? 0.258 : 0.187), adult ? 0.85 : baby ? 0.624 : 0.67, -0.17, true);
    joints.push({ joint, d });
    const k = has('shortFeathers') ? 0.61 : has('foldedFans') ? 0.72 : has('budWing') ? 0.56 : baby ? 0.595 : 1;
    joint.scale.set(k * (adult && d === -1 ? 1.29 : 1), k, k);
    const wing = group(joint);
    if (d < 0) wing.rotation.y = pi;
    const vein = baby ? (cat ? '#ede8ff' : '#fff0f6') : cat ? '#f0eaff' : '#f5deec';
    if (cat) {
      const feathers = 3;
      for (let i = feathers - 1; i >= 0; i--) {
        const x = 1.39 - i * i * 0.11,
          y = 1.39 - i * 0.48;
        const z = d * i * 0.036;
        relief(
          wing,
          ['#bac2ed', '#aab3de', '#9da6da'][i],
          0,
          0,
          z,
          [
            [0, 0.035],
            [x * 0.58, y + 0.004, x, y],
            [x + 0.06, y - 0.444, x - 0.341, y - 0.534],
            [0.24, -0.124, 0, -0.095],
          ],
          0.064,
          0.023,
        );
        tube(wing, vein, 0.014, [
          [0.06, 0.043, z + d * 0.056],
          [x * 0.53, y * 0.56, z + d * 0.056],
          [x * 0.95, y - 0.073, z + d * 0.056],
        ]);
      }
    } else {
      relief(
        wing,
        baby ? '#edb8d9' : '#e0a4ce',
        0,
        0,
        0,
        [
          [0, 0],
          [0.48, 1.14, 1.377, 1.437],
          [1.14, 1.12, 1.197, 0.819],
          [0.89, 0.927, 0.821, 0.485],
          [0.58, 0.642, 0.462, 0.213],
          [0.159, 0.342, 0, -0.084],
        ],
        0.054,
        0.02,
      );
      const end = baby ? 2 : has('budWing') ? 1 : 3;
      for (const [x, y] of [
        [1.377, 1.437],
        [1.197, 0.819],
        [0.821, 0.485],
      ].slice(0, end))
        tube(wing, vein, 0.017, [
          [0.037, 0.029, 0.062 * d],
          [0.52, y * 0.72, 0.062 * d],
          [x, y, 0.062 * d],
        ]);
      if (end === 3)
        tube(wing, '#ffd8ed', 0.024, [
          [0, 0.047, 0],
          [0.596, 0.939, 0],
          [1.383, 1.455, 0],
        ]);
    }
  }
  return joints;
}
export function createCreature(parent, student, progress) {
  const ids = inventory(student, progress),
    has = (id) => ids.has(id);
  const cat = student === 'beginner',
    baby = has('hatchling') || has('kitten'),
    adult = has('lynx') || has('dragon');
  const root = group(parent, 0, 0, 0, true),
    body = group(root, 0, 0, 0, true),
    head = group(body, 0, 0, 0, true);
  const shade = group(root, 0, 0, 0, true),
    shadowMesh = shadow(shade, 0, 0, adult ? 1.55 : 1.06, 0.72);
  const blink = [],
    legs = [];
  let tail,
    neckJoint,
    joints = [];
  const size = has('egg')
    ? 1.965
    : has('bellyLines')
      ? 1.936
      : baby
        ? 1.76
        : has('budWing')
          ? 1.322
          : adult
            ? 1.514
            : 1.642;
  if (has('egg')) egg(body, cat, has);
  else {
    const c = cat ? '#aab5dc' : baby ? '#ec94c2' : '#d67fb7';
    if (has('catFinery') || has('catStar') || has('dragonStar')) glow(body, '#ffd478', 0, 1.06, -0.49, 3.38, 0.273);
    tail = group(body, adult ? 0.603 : 0.231, adult ? 0.56 : 0.335, -0.21, true);
    const path = [
      [0, 0, 0],
      [0.45, -0.08, -0.085],
      [0.812, -0.012, -0.12],
      [1.007, 0.25, -0.08],
      [0.929, 0.46, 0.016],
      [0.726, 0.436, 0.083],
    ];
    sweep(
      tail,
      c,
      path,
      baby ? [0.113, 0.088, 0.071, 0.069, 0.071, 0.045] : [0.18, 0.111, 0.097, 0.083, 0.073, 0.036],
    );
    if (cat) sweep(tail, baby ? '#eed9ef' : '#f1d7ed', [path[4], path[5], [0.635, 0.336, 0.1]], [0.08, 0.079, 0]);
    if (!cat) {
      const plume = group(tail, 1.027, 0.379, 0.045);
      relief(
        plume,
        baby ? '#efb9db' : '#eab5d2',
        0,
        0,
        0,
        [
          [0, 0],
          [0.047, 0.286, 0.342, 0.316],
          [0.304, 0.051, 0, 0],
        ],
        0.065,
        0.018,
      );
      tube(plume, baby ? '#fff1f7' : '#f5d8df', 0.013, [
        [0.035, 0.027, 0.058],
        [0.128, 0.136, 0.058],
        [0.299, 0.276, 0.058],
      ]);
      if (has('earLines') || has('dragonStar')) spark(plume, 0.296, 0.38, 0.045, 0.112);
    }
    if (baby) tail.scale.setScalar(cat ? 0.832 : 0.981);
    joints = wings(body, cat, baby, adult, has);
    if (adult) {
      oval(body, c, 0, 0.635, 0, 0.91, 0.373, 0.381, 20);
      oval(body, cat ? '#ebd9e9' : '#f7e4eb', 0, 0.531, 0.021, 0.82, 0.303, 0.387);
      const neck = cat
        ? [
            [-0.37, 0.68, 0],
            [-0.554, 0.89, 0.065],
            [-0.588, 1.19, 0.072],
          ]
        : [
            [-0.37, 0.673, 0],
            [-0.696, 0.946, 0.03],
            [-0.795, 1.425, 0.035],
            [-0.918, 1.887, 0.049],
          ];
      neckJoint = group(body, -0.37, 0.68, 0, true);
      const arch = group(neckJoint, 0.37, -0.68, 0);
      arch.add(head);
      sweep(arch, c, neck, cat ? [0.34, 0.249, 0.216] : [0.334, 0.244, 0.177, 0.16]);
      if (!cat)
        sweep(
          arch,
          '#f7d3e4',
          neck.map(([x, y, z], i) => [x - 0.17, y - 0.055, z + 0.063]),
          [0.151, 0.121, 0.079, 0.061],
        );
      head.position.set(...neck.at(-1));
      head.position.y += 0.115;
      head.rotation.y = cat ? -0.15 : -0.64;
      if (!cat) head.scale.set(0.87, 0.81, 0.88);
      if (has('mane'))
        for (let i = 0; i < 4; i++)
          oval(arch, '#e8a4cd', -0.647 + i * 0.066, 1.683 - i * 0.181, -0.08, 0.276, 0.142, 0.069).rotation.z =
            -0.74;
      if (has('stripes'))
        for (let i = 0; i < 3; i++) {
          const x = -0.131 + i * 0.237;
          tube(body, '#e4d5f3', 0.023, [
            [x, 0.954, 0.18],
            [x + 0.027, 0.777, 0.364],
            [x + 0.148, 0.686, 0.392],
          ]);
        }
      if (has('scales'))
        for (let i = 0; i < 6; i++) {
          const x = -0.354 + (i % 3) * 0.282 + (i >= 3 ? 0.029 : 0),
            y = i < 3 ? 0.802 : 0.645;
          tube(body, '#ffe1f0', 0.018, [
            [x, y, 0.36],
            [x + 0.126, y + 0.063, 0.351],
            [x + 0.228, y + 0.046, 0.363],
          ]);
        }
    } else if (baby) {
      // Curved hips lead to narrow shoulders and a long, soft neck.
      const profile = [
        [0, 0.046],
        [0.174, 0.058],
        [0.294, 0.128],
        [0.349, 0.25],
        [0.359, 0.364],
        [0.331, 0.523],
        [0.273, 0.669],
        [0.228, 0.811],
        [0.193, 1.027],
        [0.163, 1.165],
        [0, 1.211],
      ];
      solid(
        body,
        new LatheGeometry(
          profile.map(([r, y]) => new Vector2(r, y)),
          24,
        ),
        c,
        0,
        0,
        0,
        1,
        1,
        0.885,
      );
      oval(body, cat ? '#f6e8f2' : '#fce0ed', 0, 0.574, 0.214, cat ? 0.155 : 0.19, 0.41, 0.118, 20).rotation.x =
        -0.153;
      head.position.set(0, cat ? 1.254 : 1.294, 0.108);
      if (cat) head.scale.set(0.927, 0.934, 0.955);
      if (has('bellyLines'))
        for (let i = 0; i < 3; i++) {
          const y = 0.543 - i * 0.113,
            z = [0.339, 0.351, 0.349][i];
          const width = i === 2 ? 0.09 : 0.126;
          tube(body, '#edb5d5', 0.014, [
            [-width, y, z - 0.033],
            [0, y + 0.035, z],
            [width, y, z - 0.033],
          ]);
        }
    } else {
      oval(body, c, 0, 0.491, 0, 0.398, 0.446, 0.379);
      oval(body, '#f3dfec', 0, 0.394, 0.276, 0.272, 0.305, 0.128);
      head.position.set(0, 1.155, 0.139);
    }
    face(head, cat, baby, c, has, blink);
    if (has('collar') || has('catFinery')) {
      const x = adult ? -0.57 : 0,
        y = adult ? 1.004 : 0.73;
      ring(body, '#8173b5', x, y, 0.064, 0.275, 0.042, 1, true);
      diamond(body, gold, x - 0.014, y - 0.103, 0.411, 0.079, 0.115, 0.041);
    }
    for (const d of sides) {
      for (const front of adult ? [-1, 1] : [1]) {
        const leg = group(
          body,
          adult ? 0.52 * d + 0.135 * front : 0.218 * d,
          adult ? 0.541 : 0.211,
          adult ? 0.187 * front : 0.192,
          true,
        );
        legs.push({ leg, phase: d * front, d });
        if (adult)
          sweep(
            leg,
            c,
            [
              [0, 0, 0],
              [0.013, -0.214, 0],
              [-0.077, -0.414, 0.016],
            ],
            [0.152, 0.098, 0.085],
          );
        if (baby) {
          leg.position.x = (cat ? 0.179 : 0.234) * d;
          leg.position.z = cat ? 0.278 : 0.139;
          if (cat)
            sweep(
              leg,
              c,
              [
                [0, 0.351, -0.098],
                [-0.019 * d, 0.192, -0.007],
                [0, -0.129, 0.035],
              ],
              [0.098, 0.082, 0.071],
            );
          oval(leg, c, 0, -0.117, 0.096, cat ? 0.108 : 0.153, 0.085, 0.156);
          for (const toe of cat ? [0] : [-0.042, 0.042])
            tube(
              leg,
              cat ? '#8491b8' : '#b47aac',
              0.009,
              [
                [toe, -0.065, 0.208],
                [toe, -0.083, 0.239],
                [toe, -0.13, 0.25],
              ],
              5,
            );
        } else
          oval(leg, c, adult ? -0.119 : 0, adult ? -0.438 : -0.095, 0.051, adult ? 0.177 : 0.191, 0.105, 0.152);
        if (!cat && adult)
          for (let i = 0; i < 2; i++)
            sweep(
              leg,
              '#f7e4eb',
              [
                [-0.223, -0.47, 0.057 + i * 0.07],
                [-0.321, -0.51, 0.07 + i * 0.07],
              ],
              [0.033, 0.001],
              6,
            );
      }
      if (baby && !cat) {
        sweep(
          body,
          c,
          [
            [d * 0.189, 0.647, 0.115],
            [d * 0.239, 0.48, 0.213],
            [d * 0.234, 0.291, 0.287],
          ],
          [0.089, 0.08, 0.062],
        );
        oval(body, c, d * 0.234, 0.284, 0.293, 0.081, 0.074, 0.081);
      }
    }
    if (has('hatchling') || has('catFinery') || has('dragonStar') || has('catStar') || has('kittenGem')) {
      if (has('catStar')) spark(tail, 0.978, 0.647, 0.094, 0.119);
      else if (has('dragonStar')) spark(body, 1.11, 2.131, 0.018, 0.12);
      else spark(head, 0.738, 0.561, 0.261, 0.104);
      if (!has('kittenGem')) spark(head, -0.742, 0.501, 0.215, 0.108);
      if (has('catFinery')) spark(body, 1.328, 0.88, 0.177, 0.109);
    }
    if (has('shell'))
      for (const d of sides) {
        relief(
          body,
          cat ? '#e7d9f2' : '#ead7ee',
          d * 0.69,
          0.023,
          0.126,
          [
            [-0.152, 0.027],
            [-0.13, 0.205],
            [0, 0.112],
            [0.108, 0.166],
            [0.176, 0.01],
            [0, -0.031, -0.152, 0.027],
          ],
          0.114,
          0.014,
        );
      }
  }
  batch(body);
  function update(
    t,
    { walk = 0, fly = false, rest = '', altitude = 0, inside = false, hop = 0, weight = 1, swim = 0, sip = 0 } = {},
  ) {
    const sleep = rest === 'sleep' ? weight : 0,
      sit = rest === 'sit' ? weight : sleep,
      stride = Math.sin(t * 10) * walk + swim * 0.55 * Math.sin(t * 7);
    const breath = Math.sin(t * 2.4);
    const scale = size * (inside ? 0.536 : 1) * (1 - 0.286 * sleep) * (1 - 0.649 * swim);
    body.scale.set(scale, scale * (1 + breath * 0.013 - 0.077 * sleep), scale);
    if (neckJoint)
      neckJoint.rotation.z =
        sleep * (cat ? 0.713 : 0.914) + (sit - sleep) * 0.144 + breath * 0.017 + sip * (0.213 + breath * 0.046);
    body.position.y =
      altitude +
      hop +
      0.024 -
      (adult ? scale * (sit * 0.417 + sleep * 0.016) : 0) +
      Math.abs(stride) * 0.079 +
      (fly ? 0.119 * breath : 0);
    body.rotation.z =
      (has('egg') ? 0.216 : 0.043) * stride +
      (sleep * 0.024 - (adult ? 0.242 : 0.068) * (sit - sleep) + breath * 0.019 + swim * breath * 0.046);
    head.rotation.z = breath * 0.055 + (adult ? -0.312 * sleep : 0);
    head.rotation.x = -0.139 + sleep * 0.174 + Math.sin(t * 1.7) * 0.042 + sip * 0.139;
    if (tail) tail.rotation.y = Math.sin(t * 1.94) * 0.227;
    for (const { leg, phase, d } of legs) {
      leg.rotation.x = stride * phase * 0.65;
      leg.rotation.z = adult ? -d * 1.278 * sleep + (sit - sleep) * (d === 1 ? -1.41 : 0.238) : 0;
    }
    for (const { joint, d } of joints) {
      joint.rotation.y =
        d *
        (sit * 0.81 + (1 - sit) * (inside ? 0.665 : 0.26 + Math.sin(t * (fly ? 10 : 2.7)) * (fly ? 0.85 : 0.18)));
      joint.rotation.z =
        d *
        (-sleep * 1.062 -
          (sit - sleep) * 0.489 +
          (1 - sit) * (fly ? 0.05 : has('budWing') ? -0.25 : baby ? -0.236 : -0.069) +
          Math.sin(t * (fly ? 10 : 2.7)) * (fly ? 0.502 : 0.053));
    }
    for (const e of blink) e.scale.y = (t + 1.31) % 4.1 < 0.098 ? 0.09 : 1 - 0.942 * sleep;
    shadowMesh.material.opacity = (0.5 * (1 - sit) * (1 - swim)) / (1 + altitude + hop);
    shade.scale.setScalar(scale);
  }
  update(0);
  const mouth = (out) => head.localToWorld(out.set(0, -0.211, cat ? 0.456 : baby ? 0.53 : 0.898));
  return { root, update, mouth, canFly: has('fans') || has('sails'), egg: has('egg') };
}
