// The vale itself: a seeded world of pine trees, rocks, berry bushes and
// grass, plus everything the survivor owns and builds. One state object is
// created here and passed to every other module; nothing is global.

import { DAY_SECONDS, NODES, NIGHT_START, PLAYER, WORLD } from './config.js';
import { createRandom, randRange } from './random.js';

/** Build a fresh world for `seed`, with the survivor at its centre clearing. */
export function createWorld(seed) {
  const random = createRandom(seed * 7919 + 13);
  const nodes = [];
  const centre = { x: WORLD.width / 2, y: WORLD.height / 2 };

  function scatter(kind, count, minGap) {
    for (let i = 0; i < count; i += 1) {
      const x = randRange(random, 40, WORLD.width - 40);
      const y = randRange(random, 40, WORLD.height - 40);
      if (Math.hypot(x - centre.x, y - centre.y) < minGap) continue;
      nodes.push({
        kind,
        x,
        y,
        amount: kind === 'tree' ? 5 : kind === 'rock' ? 4 : kind === 'bush' ? 3 : 1,
        sway: randRange(random, 0, Math.PI * 2),
        scale: randRange(random, 0.85, 1.2),
      });
    }
  }

  scatter('tree', NODES.tree, 120);
  scatter('rock', NODES.rock, 110);
  scatter('bush', NODES.bush, 100);
  scatter('grass', NODES.grass, 30);

  return {
    seed,
    elapsed: 0,
    dayTime: 0.22,
    day: 1,
    over: false,
    player: {
      x: centre.x,
      y: centre.y,
      health: PLAYER.maxHealth,
      hunger: PLAYER.maxHunger,
      facing: 1,
      gatherProgress: 0,
      gatherTarget: null,
      attackTimer: 0,
      swingTimer: 0,
      spearLevel: 0,
    },
    inventory: { wood: 0, stone: 0, berry: 2, meat: 0 },
    nodes,
    structures: [],
    wolves: [],
    floaters: [],
    gatheredTotal: 0,
    builtTotal: 0,
    kills: 0,
    nightsSurvived: 0,
    wolfSpawnTimer: 4,
    announcedNight: false,
    pond: { x: centre.x - 620, y: centre.y - 430, rx: 210, ry: 120 },
  };
}

/** The day clock: 0 at dawn, NIGHT_START at dusk, 1 at the next dawn. */
export function dayPhase(state) {
  return state.dayTime;
}

/** True while the sun is down and the wolf pack hunts. */
export function isNight(state) {
  return state.dayTime >= NIGHT_START;
}

/** Darkness from 0 (full day) to 1 (deep night), easing through dusk and dawn. */
export function darkness(state) {
  const t = state.dayTime;
  if (t < 0.52) return 0;
  if (t < NIGHT_START) return (t - 0.52) / (NIGHT_START - 0.52);
  if (t < 0.92) return 1;
  return 1 - (t - 0.92) / 0.08;
}

/** Advance the day clock; returns true on the step a new day begins. */
export function advanceClock(state, dt) {
  state.elapsed += dt;
  state.dayTime += dt / DAY_SECONDS;
  if (state.dayTime < 1) return false;
  state.dayTime -= 1;
  state.day += 1;
  state.nightsSurvived += 1;
  state.announcedNight = false;
  return true;
}

/** The nearest node of the wanted kinds within `range` of a point, or null. */
export function nearestNode(state, x, y, kinds, range) {
  let best = null;
  let bestDist = range;
  for (const node of state.nodes) {
    if (node.amount <= 0 || !kinds.includes(node.kind)) continue;
    const dist = Math.hypot(node.x - x, node.y - y);
    if (dist < bestDist) {
      bestDist = dist;
      best = node;
    }
  }
  return best;
}

/** Add a floating label (pickup text, warnings) that drifts up and fades. */
export function addFloater(state, x, y, text, color) {
  state.floaters.push({ x, y, text, color, life: 1.15 });
}

/** Age every floater and drop the spent ones. */
export function updateFloaters(state, dt) {
  for (const floater of state.floaters) {
    floater.life -= dt;
    floater.y -= 34 * dt;
  }
  state.floaters = state.floaters.filter((floater) => floater.life > 0);
}

/** Scatter extra gatherables in a ring around a point (screenshot staging). */
export function boostDensityNear(state, x, y, seed) {
  const random = createRandom(seed);
  const kinds = ['tree', 'tree', 'rock', 'bush', 'tree', 'bush', 'rock', 'grass', 'grass'];
  for (let i = 0; i < kinds.length; i += 1) {
    const angle = (i / kinds.length) * Math.PI * 2 + randRange(random, -0.2, 0.2);
    const dist = randRange(random, 100, 280);
    state.nodes.push({
      kind: kinds[i],
      x: x + Math.cos(angle) * dist,
      y: y + Math.sin(angle) * dist * 0.8,
      amount: kinds[i] === 'tree' ? 5 : kinds[i] === 'rock' ? 4 : kinds[i] === 'bush' ? 3 : 1,
      sway: randRange(random, 0, Math.PI * 2),
      scale: randRange(random, 0.95, 1.25),
    });
  }
}
