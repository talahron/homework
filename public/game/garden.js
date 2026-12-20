import { box, cone, diamond, flat, glow, group, oval, pi, ring, shadow, spark, tau, tube } from './shape.js';
import { flowerColor } from './catalog.js';

export function flower(g, c) {
  tube(
    g,
    '#79a594',
    0.033,
    [
      [0, 0, 0],
      [-0.023, 0.411, 0],
      [0.052, 0.721, 0],
    ],
    8,
  );
  for (const d of [-1, 1])
    oval(g, '#91b9aa', d * 0.142, 0.31 + d * 0.063, 0, 0.191, 0.079, 0.066, 9).rotation.z = d * 0.638;
  const petals = group(g, 0.052, 0.733, 0);
  petals.rotation.x = -0.34;
  for (let i = 0; i < 5; i++) {
    const a = (tau * i) / 5;
    oval(petals, c, 0.139 * Math.sin(a), 0.139 * Math.cos(a), 0, 0.127, 0.183, 0.081, 10).rotation.z = -a;
  }
  oval(petals, '#ffe1a3', 0, 0, 0.083, 0.117, 0.117, 0.081, 10);
}
function fir(g, space) {
  cone(g, '#9b8f91', 0, 0.529, 0, 0.148, 0.194, 1.06, 9);
  for (let k = 0; k < 3; k++) {
    const crown = cone(
      g,
      space ? '#8e87c1' : '#648b85',
      0,
      1.031 + 0.718 * k,
      0,
      0.012,
      1.222 - k * 0.16,
      1.618,
      10,
    );
    crown.rotation.y = k * 0.257;
  }
  for (const [x, y, z, c] of [
    [-0.517, 0.857, 0.604, '#e8d3a5'],
    [0.422, 1.532, 0.518, '#e8d3a5'],
    [0.151, 0.488, 0.983, '#dbe4d5'],
  ])
    oval(g, c, x, y, z, 0.095, 0.095, 0.095, 9);
}
function crystals(g, c) {
  for (const d of [-1, 1]) {
    const gem = group(g, d * 0.24, 0, 0);
    gem.rotation.z = -d * 0.183;
    const h = d > 0 ? 0.886 : 0.549;
    cone(g, c, 0, h / 2, 0, 0.258, 0.192, h, 6);
    cone(g, c, 0, h + 0.235, 0, 0.003, 0.258, 0.471, 6);
    diamond(g, '#e0f0f7', 0.103, h * 0.667, 0.177, 0.039, h * 0.474, 0.084);
  }
  spark(g, 0.491, 1.44, 0, 0.119);
  glow(g, c, 0.333, 0.836, 0.21, 1.573, 0.44);
}
function mushroom(g, space, d) {
  const x = 0.273 * d,
    y = d > 0 ? 0.697 : 0.462;
  const c = space ? (d > 0 ? '#8ecbd4' : '#bda4e3') : d > 0 ? '#d7bc95' : '#d79bb0';
  box(g, d > 0 ? '#eadce8' : '#e8dfdc', x, y / 2, 0, 0.143, y, 0.144, 0.07);
  oval(g, c, x, y, 0, 0.391, 0.249, 0.367, 16);
  oval(g, '#f7edcc', x - 0.09, y + 0.171, 0.242, 0.054, 0.052, 0.046, 8);
  if (d > 0) oval(g, '#f7edcc', x + 0.117, y + 0.137, 0.274, 0.045, 0.042, 0.041, 8);
}
function butterfly(g, space, animations, spot) {
  for (const d of [-1, 1]) {
    const side = group(g, 0, 0, 0, true),
      c = space ? '#c6aff3' : '#efc9a4';
    oval(side, c, 0.269 * d, 0.162, 0, 0.333, 0.183, 0.048).rotation.z = d * 0.664;
    oval(side, c, 0.235 * d, -0.131, 0, 0.206, 0.144, 0.046).rotation.z = -d * 0.552;
    oval(side, '#fff5da', 0.274 * d, 0.1, 0.054, 0.056, 0.057, 0.022, 9);
    tube(
      g,
      '#7f7895',
      0.016,
      [
        [0, 0.102, 0],
        [0.035 * d, 0.256, 0],
        [d * 0.133, 0.318, 0],
      ],
      7,
    );
    animations.push((t) => {
      side.rotation.y = d * Math.sin(t * 9) * 0.93;
    });
  }
  oval(g, '#7f7895', 0, -0.051, 0, 0.045, 0.219, 0.04);
  animations.push((t, player) => {
    const follow = t - spot.last < 6;
    g.position.x += ((follow ? player.x + 2.902 : spot.x + Math.sin(t) * 0.441) - g.position.x) * 0.082;
    g.position.z += ((follow ? player.z + 0.576 : spot.z) - g.position.z) * 0.082;
    g.position.y = (follow ? 2.54 : 3.25) + Math.cos(t * 1.924) * 0.213;
  });
}
export function buildGarden({ world, has, space, spots, animations }) {
  function plant(id, x, z, scale, label, kind = 'chime', height = 0.55, radius = 0.41) {
    const spot = { id, x, z, label, kind, height, radius, y: 0, floor: 0, last: -20 };
    const g = group(world, x, 0, z, true);
    g.scale.setScalar(scale);
    spots.push(spot);
    if (kind !== 'butterfly' && kind !== 'splash' && kind !== 'swim')
      shadow(world, x, z, scale * 0.645, scale * 0.387);
    if (['chime', 'shake', 'water', 'pick'].includes(kind))
      animations.push((t) => {
        const active = t - spot.last < 1;
        g.rotation.z = Math.sin(t * (active ? 16 : 1.76) + x) * (active ? 0.247 : kind === 'pick' ? 0.079 : 0.027);
        const life = t - spot.last;
        if (kind === 'pick' || kind === 'water') {
          const bend = spot.previous === 'pick' ? 0.43 : -0.179;
          g.scale.y = scale * (1 - (life < 1.68 ? bend * Math.sin((pi * life) / 1.68) : 0));
        }
        if (kind === 'chime')
          g.scale.y = scale * (1 + 0.029 * Math.sin(t * 2 + x) + (active ? 0.185 * Math.sin(life * pi) : 0));
      });
    return { g, spot };
  }
  if (has('sprout')) {
    const { g } = plant('sprout', 12.233, 3.36, 1.13, 'להשקות', 'water');
    oval(g, space ? '#8b7db7' : '#8fae8a', 0, 0.054, 0, 0.492, 0.069, 0.298);
    tube(g, '#678e89', 0.043, [
      [0, 0, 0],
      [-0.036, 0.451, 0],
      [0.013, 0.837, 0],
    ]);
    oval(g, space ? '#acb3d6' : '#78b79b', -0.203, 0.492, 0, 0.286, 0.155, 0.096).rotation.z = -0.663;
    oval(g, space ? '#d7a9d3' : '#a0c8a1', 0.216, 0.693, 0, 0.304, 0.152, 0.091).rotation.z = 0.342;
  }
  const flowers = [
    ['bloom', 12.233, 3.36, 0.75],
    ['rose', 8.48, 4.87, 0.73],
    ['violet', 10.071, 3.42, 0.54],
    ['tall', 16.174, 4.548, 1.01],
    ...Array.from({ length: 7 }, (_, i) => [
      'border' + i,
      -15.486 + i * 2.316,
      5.031 + Math.sin(i * 0.318) * 3.655 - (i % 2) * 0.847,
      0.67,
    ]),
  ];
  for (const [id, x, z, s] of flowers)
    if (has(id)) {
      const { g, spot } = plant(id, x, z, s * 1.154, id.startsWith('border') ? 'לנגן' : 'לקטוף', 'pick');
      spot.color = flowerColor(id, space);
      spot.note = id.startsWith('border') ? Number(id.slice(6)) : flowers.findIndex((row) => row[0] === id);
      flower(g, spot.color);
    }
  if (has('mushrooms')) {
    const { g } = plant('mushrooms', 5.41, 6.505, 0.937, 'לקפוץ', 'bounce', 0.518, 0.618);
    mushroom(g, space, -1);
    mushroom(g, space, 1);
  }
  for (const [id, x, z, s] of [
    ['firEast', 17.04, -3.64, 0.58],
    ['firWest', -3.981, -5.644, 0.51],
    ['firBack', 10.51, -7.774, 0.66],
  ]) {
    if (has(id)) {
      const water = id === 'firEast';
      fir(plant(id, x, z, s * 1.413, water ? 'להשקות' : 'לנער', water ? 'water' : 'shake', 1.182, 0.676).g, space);
    }
  }
  for (const [id, x, z, s, c] of [
    ['crystals', 17.74, 2.105, 0.92, space ? '#91dcd6' : '#9abbdc'],
    ['geodes', 0.18, 8.636, 0.65, '#d0b9df'],
  ])
    if (has(id)) crystals(plant(id, x, z, s, 'לנגן').g, c);
  if (has('pond')) {
    const { g, spot } = plant('pond', 14.197, 8.149, 1, 'לשחות', 'swim', 0.116, 0.875);
    oval(g, space ? '#8b81b9' : '#7da6a0', 0, 0.058, 0, 1.147, 0.097, 0.687, 32);
    oval(g, space ? '#8ebbd1' : '#8cc5c7', 0, 0.121, 0, 1.032, 0.071, 0.582, 32);
    const reflection = oval(g, '#c0e1e2', 0, 0.184, -0.107, 0.654, 0.025, 0.195, 20);
    animations.push((t) => {
      reflection.scale.x = 0.6 + 0.079 * Math.sin(t * 2);
      reflection.position.x = 0.072 * Math.cos(t * 1.84);
    });
    for (const d of [-1, 1]) {
      const z = 0.216 + d * 0.084;
      tube(
        g,
        flat('#d4f1e9'),
        0.019,
        [
          [d * 0.367 - 0.127, 0.211, z],
          [0.367 * d, 0.211, z - 0.046],
          [d * 0.367 + 0.137, 0.211, z],
        ],
        6,
      );
    }
    oval(g, '#aac6ad', 0.442, 0.197, -0.211, 0.236, 0.031, 0.147);
    const lily = group(g, 0.442, 0.214, -0.211);
    lily.scale.setScalar(0.433);
    flower(lily, '#ecc7d1');
    const ripple = ring(g, flat('#edfeff', 0.67), 0, 0.217, 0, 0.829, 0.018, 0.625, true);
    animations.push((t) => {
      ripple.visible = t - spot.last < 1;
      ripple.scale.setScalar(0.129 + ((t - spot.last) % 1));
      ripple.scale.y *= 0.625;
    });
  }
  if (has('arch')) {
    const { g } = plant('arch', 13, -3.5, 1, 'לעבור', 'pass', 1.16, 0.877);
    const pts = [[-0.931, 0, 0]];
    for (let i = 0; i < 7; i++) {
      const a = (pi * i) / 6,
        x = -0.931 * Math.cos(a),
        y = 1.157 + 0.931 * Math.sin(a);
      pts.push([x, y, 0]);
      oval(g, ['#ebaacb', '#e6d69f', '#b8a9e3'][i % 3], x, y, 0.044, 0.171, 0.171, 0.132);
      oval(g, '#fff1bf', x, y, 0.169, 0.063, 0.063, 0.045, 9);
    }
    pts.push([0.931, 0, 0]);
    tube(g, space ? '#91bdc5' : '#81a68c', 0.103, pts, 32, 10);
  }
  if (has('butterfly')) {
    const { g, spot } = plant('butterfly', 13.331, -3.64, 0.946, 'בואי איתי', 'butterfly', 3.21, 0.54);
    butterfly(g, space, animations, spot);
  }
  if (has('falls')) {
    const { g } = plant('falls', 15.092, 8.375, 1, 'להשפריץ', 'splash', 0, 0.643);
    const pts = [
      [0, 0.046, 0],
      [0.117, 0.065, 0.26],
      [0.171, -0.307, 0.624],
      [0.119, -1.205, 0.827],
      [-0.188, -2.194, 1.124],
    ];
    tube(g, space ? '#b4a1ef' : '#83c8d4', 0.214, pts, 28, 10);
    tube(
      g,
      '#d6f1ee',
      0.052,
      pts.map(([x, y, z]) => [x - 0.069, y + 0.092, z + 0.169]),
      28,
    );
    for (let i = 0; i < 6; i++) {
      const drop = oval(g, flat('#d6f1ee'), 0, 0, 0, 0.035, 0.081, 0.034, 8);
      animations.push((t) => {
        const f = (t + i / 6) % 1;
        drop.position.set(0.43 * Math.sin(i * 6.7) - f * 0.161, -f * 2.253, 0.576 + 0.641 * f);
      });
    }
  }
  if (has('glints'))
    for (const [x, y, z, s] of [
      [16.91, 3.693, -3.56, 0.183],
      [10.88, 3.941, -7.42, 0.15],
      [17.896, 1.77, 2.105, 0.218],
      [18.45, 1.359, 1.927, 0.136],
    ])
      spark(world, x, y, z, s);
}
