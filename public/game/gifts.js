import { flower, kindOf, mushroom } from './garden.js';
import { children, flowerColor } from './catalog.js';
import { rig } from './rig.js';
import { origin } from './route.js';
import { batch, blend, flat, group, halo, leaf, lit, oval, prism, release, ring, spark } from './shape.js';
import { sources, giftId, freePoint, validateGifts } from './gift-rules.js';

// A tied stem or a single cut crystal, with the creator's ribbon. A gold
// halo on the ground distinguishes gifts from permanent garden scenery.
function model(scene, gift) {
  const space = gift.creator === 'beginner',
    root = group(scene),
    g = group(root);
  if (sources[gift.source] === 'flower') {
    const bloom = group(g);
    bloom.scale.setScalar(1.22);
    flower(bloom, flowerColor(gift.source, space), kindOf(gift.source));
  } else if (sources[gift.source] === 'mushroom') {
    mushroom(group(g, -0.3, 0, 0), space, 1);
  } else {
    const c = gift.source === 'geodes' ? '#d79bf0' : space ? '#6fe6ea' : '#7fb4f5';
    const cut = { c: [blend(c, '#4a35a8', 0.45), blend(c, '#ffffff', 0.35)], glow: 0.3, shine: 0.45 };
    prism(g, cut, [0, 0, 0], [0.02, 1.14, 0], 0.26);
    prism(g, cut, [0.16, 0, 0.05], [0.33, 0.62, 0.1], 0.14);
    prism(g, cut, [-0.16, 0, 0.05], [-0.32, 0.5, 0.1], 0.12);
    halo(g, c, 0, 0.6, -0.1, 1.7, 0.3);
  }
  // A satin bow with two tails and a golden knot.
  const ribbon = space ? ['#6f45c4', '#c9a2ff'] : ['#d93f86', '#ffa3c6'];
  for (const d of [-1, 1]) {
    leaf(g, { c: ribbon, glow: 0.15 }, [0, 0.31, 0.29], [0.36 * d, 0.42, 0.24], 0.13, { steps: 4, shape: 1.3, cup: 0.6 });
    leaf(g, { c: [ribbon[1], ribbon[0]], glow: 0.15 }, [0, 0.29, 0.3], [0.2 * d, -0.02, 0.33], 0.06, { steps: 3, shape: 0.7, blunt: 0.6 });
  }
  oval(g, { c: ['#d9944a', '#ffeaa0'], shine: 1 }, 0, 0.31, 0.32, 0.085, 0.085, 0.06, 10);
  batch(g);
  // A gold halo on the ground marks a present.
  const base = group(root);
  ring(base, lit('#ffe680'), 0, 0.038, 0, 0.52, 0.026, 1, true, 4, 28);
  ring(base, lit('#fffbe8'), 0, 0.036, 0, 0.6, 0.011, 1, true, 4, 28);
  halo(base, '#ffd978', 0, 0.12, 0, 1.9, 0.3);
  batch(base);
  const twinkle = group(root, 0.42, 1.12, 0);
  spark(twinkle, 0, 0, 0, 0.12);
  batch(twinkle);
  return { root, g, base, twinkle };
}

export function giftsLayer(send, toast, note, reduced) {
  let player,
    scene,
    marker,
    skin,
    offered,
    pending = false,
    rows = [],
    held,
    selected;
  const meshes = new Map();
  const byId = new Map();
  function merge(snapshot) {
    // Poll and POST responses may arrive out of order. IDs never disappear,
    // and every move increments a version on that one ID.
    for (const row of validateGifts(snapshot)) {
      if ((byId.get(row.id)?.version || 0) >= row.version) continue;
      byId.set(row.id, row);
    }
    rows = [...byId.values()];
    held = rows.find((g) => g.holder === player);
    const fresh = rows.filter((row) => !meshes.has(row.id));
    if (!fresh.length) return;
    for (const row of fresh) {
      const present = model(scene, row);
      if (row.island) present.root.position.set(origin[row.island] + row.x, 0, row.z);
      meshes.set(row.id, present);
    }
    // All presents share a few draw calls. They are carried from one island to
    // the other, so together they are never out of view.
    if (skin) {
      skin.userData.undo();
      release(skin);
    }
    skin = rig(scene, rows.map(({ id }) => meshes.get(id).root));
    for (const mesh of skin.children) mesh.frustumCulled = false;
  }
  function mount(nextScene, next) {
    if (player !== next.player) byId.clear();
    player = next.player;
    scene = nextScene;
    meshes.clear();
    skin = null;
    offered = selected = null;
    marker = ring(scene, flat('#fff3a4', 0.99), 0, 0.05, 0, 0.617, 0.043, 1, true);
    marker.visible = false;
    merge(next.gifts ?? []);
  }
  function offer(spot, area, t) {
    if (!send || area !== player || held || !Object.hasOwn(sources, spot.id) || byId.has(giftId(player, spot.id)))
      return;
    if (spot.kind === 'chime') offered = { spot, until: t + 4.3 };
  }
  function cancel() {
    offered = null;
  }
  function ground(area, here) {
    // Use a visible patch just in front of the player. Keep the held gift
    // when there is no space, rather than moving it somewhere unexpected.
    for (const [dx, dz] of [
      [0, 1.22],
      [0.91, 0.91],
      [-0.91, 0.91],
      [1.24, 0],
      [-1.24, 0],
      [0, -1.16],
      [0, 0],
    ]) {
      const x = Math.round((here.x + dx) * 100) / 100,
        z = Math.round((here.z + dz) * 100) / 100;
      if (freePoint(rows, area, x, z)) return { island: area, x, z };
    }
  }
  function draw({ t, area, islands, here, pet, altitude, inside, flying, crossing, active, spot }) {
    const time = reduced ? 0 : t;
    let near = null,
      best = 1.52;
    for (const row of rows) {
      const { root, g, base, twinkle } = meshes.get(row.id);
      const land = islands[row.island];
      const carrying = row.holder === player;
      root.visible = carrying || !!land?.world.visible;
      if (!root.visible) continue;
      base.visible = !carrying;
      twinkle.scale.setScalar(0.9 + 0.33 * Math.sin(time * 4.4));
      if (carrying) {
        const pos = pet.root.position;
        const scale = inside ? 0.72 : 1.26;
        root.position.set(
          pos.x + 0.12 * scale,
          pos.y + altitude + scale * (pet.egg ? 0.466 : 0.617) + Math.sin(3.2 * time) * 0.046,
          pos.z + scale * 1.091,
        );
        root.scale.setScalar(scale);
        g.rotation.z = 0.188 + Math.sin(time * 3.2) * 0.049;
      } else {
        root.position.set(land.x + row.x, 0, row.z);
        root.scale.setScalar(1.12);
        g.rotation.z = Math.sin(time * 1.85 + row.x) * 0.063;
        if (area === player && row.island === area) {
          const d = Math.hypot(row.x - here.x, row.z - here.z);
          if (d < best) {
            near = row;
            best = d;
          }
        }
      }
    }
    marker.visible = false;
    selected = null;
    if (pending) return { icon: 'wait', label: 'רגע' };
    if (held) {
      const point = inside || here.floor || flying || altitude > 0.21 || crossing ? null : ground(area, here);
      if (point) {
        marker.visible = true;
        marker.position.set(islands[area].x + point.x, 0.047, point.z);
        selected = { op: 'put', id: held.id, version: held.version, ...point };
      }
      return { icon: point ? 'place' : 'carry', label: point ? 'להניח' : flying ? 'לנחות' : 'ביד' };
    }
    if (
      offered &&
      t < offered.until &&
      area === player &&
      !byId.has(giftId(player, offered.spot.id)) &&
      Math.hypot(here.x - offered.spot.x, here.z - offered.spot.z) < 1.7
    ) {
      selected = { op: 'make', source: offered.spot.id };
      return { icon: 'gift', label: 'לקחת' };
    }
    if (!active && !flying && !inside && !crossing && near) {
      selected = { op: 'take', id: near.id, version: near.version };
      return { icon: 'gift', label: 'להרים' };
    }
    if (send && !active && !inside && !crossing && !flying && area === player && ['flower', 'mushroom'].includes(sources[spot?.id])) {
      const existing = byId.get(giftId(player, spot.id));
      if (existing) {
        selected = { existing };
        return { icon: 'gift', label: 'כבר יש', garden: true };
      }
      selected = { op: 'make', source: spot.id };
      return { icon: 'gift', label: 'לקחת', garden: true };
    }
    return null;
  }
  async function act() {
    if (pending || !send) return;
    if (!selected) {
      if (held) toast('חפשי דשא פנוי');
      return;
    }
    if (selected.existing) {
      const { island, holder } = selected.existing;
      toast(holder ? 'המתנה ביד של ' + children[holder] : 'אפשר להרים באי של ' + children[island]);
      return;
    }
    const command = selected,
      who = player;
    pending = true;
    selected = offered = null;
    try {
      const result = await send(command);
      // After sunset nothing moves any more, and nobody needs to hear why.
      if (who !== player || result.error === 'asleep') return;
      merge(result.gifts);
      if (result.error) {
        toast(result.error === 'occupied' ? 'נסי ליד' : 'המתנה התעדכנה');
        return;
      }
      note(7);
      toast(
        command.op === 'put'
          ? command.island === player
            ? 'כאן!'
            : 'מתנה ל' + children[command.island] + ' ♡'
          : 'אפשר ללכת עם המתנה',
      );
    } catch {
      toast('נבדוק שוב כשיהיה חיבור');
    } finally {
      pending = false;
    }
  }
  function targets(area) {
    return held || pending || area !== player ? [] : rows.filter((g) => g.island === area);
  }
  return {
    mount,
    merge,
    offer,
    cancel,
    draw,
    act,
    targets,
    get held() {
      return held;
    },
    get pending() {
      return pending;
    },
    get rows() {
      return rows;
    },
  };
}
