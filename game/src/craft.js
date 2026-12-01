// Building: four recipes turn gathered wood and stone into the things that
// keep the survivor alive after dark. A campfire heals and holds wolves back,
// a shelter is a safe roof for the night, a torch pushes the dark away, and a
// spear makes every hit land harder.

import { addFloater } from './world.js';

export const RECIPES = [
  { key: 'Digit1', kind: 'campfire', name: 'Campfire', cost: { wood: 5, stone: 2 }, hint: 'heals you, wolves keep back' },
  { key: 'Digit2', kind: 'shelter', name: 'Shelter', cost: { wood: 10, stone: 4 }, hint: 'a roof: no starving inside' },
  { key: 'Digit3', kind: 'torch', name: 'Torch', cost: { wood: 3 }, hint: 'a ring of light that travels' },
  { key: 'Digit4', kind: 'spear', name: 'Stone Spear', cost: { wood: 4, stone: 2 }, hint: 'double attack damage, for good' },
];

/** True when the inventory can pay a recipe's cost. */
export function canAfford(inventory, recipe) {
  return Object.entries(recipe.cost).every(([item, amount]) => (inventory[item] ?? 0) >= amount);
}

/** A short cost label such as "5 wood · 2 stone" for the build menu. */
export function costLabel(recipe) {
  return Object.entries(recipe.cost).map(([item, amount]) => `${amount} ${item}`).join(' · ');
}

function payCost(inventory, recipe) {
  for (const [item, amount] of Object.entries(recipe.cost)) inventory[item] -= amount;
}

/** Where a new structure stands: a step in front of the survivor. */
export function buildSpot(state) {
  const player = state.player;
  return { x: player.x + player.facing * 44, y: player.y + 26 };
}

/**
 * Try to build recipe `index` for the survivor. Returns true when it was
 * built; when it cannot be paid for, a floater names what is missing.
 */
export function tryBuild(state, index, audio) {
  const recipe = RECIPES[index];
  if (recipe === undefined) return false;
  const player = state.player;
  if (recipe.kind === 'spear' && player.spearLevel > 0) {
    addFloater(state, player.x, player.y - 44, 'Spear already crafted', '#e8a33d');
    return false;
  }
  if (!canAfford(state.inventory, recipe)) {
    addFloater(state, player.x, player.y - 44, `Need ${costLabel(recipe)}`, '#e8a33d');
    return false;
  }
  payCost(state.inventory, recipe);
  if (recipe.kind === 'spear') {
    player.spearLevel = 1;
  } else {
    const spot = buildSpot(state);
    // Flicker phase from the spot itself, so the same build always burns the same way.
    const flicker = ((Math.round(spot.x) * 7 + Math.round(spot.y) * 13) % 100) / 100;
    state.structures.push({ kind: recipe.kind, x: spot.x, y: spot.y, flicker });
  }
  state.builtTotal += 1;
  addFloater(state, player.x, player.y - 52, `${recipe.name} built!`, '#8fd07a');
  if (audio) audio.craft();
  return true;
}

/** The campfire nearest to a point, within `range`, or null. */
export function nearestCampfire(state, x, y, range) {
  let best = null;
  let bestDist = range;
  for (const structure of state.structures) {
    if (structure.kind !== 'campfire') continue;
    const dist = Math.hypot(structure.x - x, structure.y - y);
    if (dist < bestDist) {
      bestDist = dist;
      best = structure;
    }
  }
  return best;
}
