// The survivor: movement, hunger, gathering and eating. Combat with wolves
// lives in enemies.js; building lives in craft.js. Everything here reads the
// one state object created in world.js.

import { PLAYER, WORLD } from './config.js';
import { addFloater, isNight, nearestNode } from './world.js';
import { nearestCampfire } from './craft.js';

const GATHER_YIELD = {
  tree: { item: 'wood', label: '+1 WOOD', color: '#d9a05b' },
  rock: { item: 'stone', label: '+1 STONE', color: '#cfd4d9' },
  bush: { item: 'berry', label: '+1 BERRIES', color: '#ff7d9c' },
};

function clampToWorld(player) {
  player.x = Math.max(24, Math.min(WORLD.width - 24, player.x));
  player.y = Math.max(24, Math.min(WORLD.height - 24, player.y));
}

function pushOutOfNodes(state) {
  const player = state.player;
  for (const node of state.nodes) {
    if (node.amount <= 0 || (node.kind !== 'tree' && node.kind !== 'rock')) continue;
    const dist = Math.hypot(node.x - player.x, node.y - player.y);
    const minDist = node.kind === 'tree' ? 20 : 24;
    if (dist > 0.01 && dist < minDist) {
      player.x = node.x + ((player.x - node.x) / dist) * minDist;
      player.y = node.y + ((player.y - node.y) / dist) * minDist;
    }
  }
}

/** Move the survivor with the input axes, slower in the pond, and face travel. */
export function movePlayer(state, axes, dt) {
  const player = state.player;
  const length = Math.hypot(axes.x, axes.y);
  player.moving = length > 0;
  if (length === 0) return;
  const nx = axes.x / Math.max(1, length);
  const ny = axes.y / Math.max(1, length);
  const inPond = Math.abs((player.x - state.pond.x) / state.pond.rx) ** 2 + Math.abs((player.y - state.pond.y) / state.pond.ry) ** 2 < 1;
  const speed = PLAYER.speed * (inPond ? 0.55 : 1);
  player.x += nx * speed * dt;
  player.y += ny * speed * dt;
  if (nx !== 0) player.facing = nx > 0 ? 1 : -1;
  clampToWorld(player);
  pushOutOfNodes(state);
}

/**
 * Hold the gather key beside a tree, rock or bush: each filled progress bar
 * takes one unit off the node and into the inventory.
 */
export function gatherPlayer(state, gathering, dt, audio) {
  const player = state.player;
  const target = nearestNode(state, player.x, player.y, ['tree', 'rock', 'bush'], PLAYER.gatherRange + 18);
  player.gatherTarget = target;
  if (!gathering || target === null) {
    player.gatherProgress = 0;
    return;
  }
  player.gatherProgress += dt / PLAYER.gatherSeconds;
  if (audio && Math.random() < dt * 6) audio.chop();
  if (player.gatherProgress < 1) return;
  player.gatherProgress = 0;
  target.amount -= 1;
  const yieldDef = GATHER_YIELD[target.kind];
  state.inventory[yieldDef.item] += 1;
  state.gatheredTotal += 1;
  addFloater(state, target.x, target.y - 42, yieldDef.label, yieldDef.color);
  if (audio) audio.pickup();
}

/** Eat the best food carried: meat restores more hunger than berries. */
export function eatBestFood(state, audio) {
  const player = state.player;
  if (player.hunger > PLAYER.maxHunger - 6) {
    addFloater(state, player.x, player.y - 44, 'Too full to eat', '#c9bd9d');
    return;
  }
  if (state.inventory.meat > 0) {
    state.inventory.meat -= 1;
    player.hunger = Math.min(PLAYER.maxHunger, player.hunger + 46);
    addFloater(state, player.x, player.y - 44, '+46 FOOD (meat)', '#ffb27d');
  } else if (state.inventory.berry > 0) {
    state.inventory.berry -= 1;
    player.hunger = Math.min(PLAYER.maxHunger, player.hunger + 27);
    addFloater(state, player.x, player.y - 44, '+27 FOOD (berries)', '#ff7d9c');
  } else {
    addFloater(state, player.x, player.y - 44, 'No food! Gather berries', '#e8a33d');
    return;
  }
  if (audio) audio.eat();
}

/** Hunger drain, starvation, campfire warmth and slow recovery for one step. */
export function survivePlayer(state, dt) {
  const player = state.player;
  const sheltered = state.structures.some(
    (s) => s.kind === 'shelter' && Math.hypot(s.x - player.x, s.y - player.y) < 90,
  );
  if (!sheltered) player.hunger -= PLAYER.hungerPerSecond * dt * (isNight(state) ? 1.25 : 1);
  if (player.hunger <= 0) {
    player.hunger = 0;
    player.health -= PLAYER.starvePerSecond * dt;
  }
  const fire = nearestCampfire(state, player.x, player.y, 120);
  if (fire !== null && player.hunger > 5) {
    player.health = Math.min(PLAYER.maxHealth, player.health + PLAYER.campfireHealPerSecond * dt);
  } else if (player.hunger > 72) {
    player.health = Math.min(PLAYER.maxHealth, player.health + 0.7 * dt);
  }
  if (player.attackTimer > 0) player.attackTimer -= dt;
  if (player.swingTimer > 0) player.swingTimer -= dt;
  if (player.health <= 0) {
    player.health = 0;
    state.over = true;
  }
}
