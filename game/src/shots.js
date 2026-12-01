// Staged screenshot scenes behind ?shot=cover|gather|craft|title. Each one
// arranges the real game state — the same world, rules and HUD a player
// gets — into the moment that best shows that scene, with extra gatherables
// clustered around the survivor so every frame is dense with systems.

import { addFloater, boostDensityNear } from './world.js';
import { SCREEN_PLAY, SCREEN_TITLE } from './render.js';

function placeWolf(state, dx, dy, health) {
  state.wolves.push({
    x: state.player.x + dx,
    y: state.player.y + dy,
    health,
    biteTimer: 0.6,
    flashTimer: 0,
    wobble: dx,
  });
}

function baseScene(state, seed) {
  boostDensityNear(state, state.player.x, state.player.y, seed);
  state.elapsed = 12;
}

/** Night has just fallen on day 2: fire lit, shelter up, the pack closing in. */
function stageCover(state) {
  baseScene(state, 41);
  state.day = 2;
  state.dayTime = 0.68;
  state.nightsSurvived = 1;
  const p = state.player;
  p.health = 82;
  p.hunger = 64;
  p.spearLevel = 1;
  p.facing = 1;
  state.inventory = { wood: 14, stone: 9, berry: 6, meat: 2 };
  state.gatheredTotal = 47;
  state.builtTotal = 3;
  state.kills = 1;
  state.structures.push(
    { kind: 'campfire', x: p.x + 46, y: p.y + 34, flicker: 0.4 },
    { kind: 'shelter', x: p.x - 96, y: p.y - 18, flicker: 0 },
    { kind: 'torch', x: p.x + 128, y: p.y - 52, flicker: 0.8 },
  );
  placeWolf(state, 185, 42, 60);
  placeWolf(state, 232, -52, 38);
  placeWolf(state, -198, 74, 60);
  state.announcedNight = true;
  addFloater(state, p.x + 215, p.y + 20, 'WOLF!', '#ff7d6e');
  addFloater(state, p.x + 40, p.y - 58, 'Campfire keeps them back', '#ffb347');
  return SCREEN_PLAY;
}

/** Mid-morning work: an axe mid-swing on a pine, the pack filling up. */
function stageGather(state) {
  baseScene(state, 97);
  state.dayTime = 0.3;
  const p = state.player;
  p.health = 96;
  p.hunger = 78;
  state.inventory = { wood: 6, stone: 2, berry: 3, meat: 0 };
  state.gatheredTotal = 11;
  let tree = state.nodes.find((n) => n.kind === 'tree' && Math.hypot(n.x - p.x, n.y - p.y) < 380);
  if (!tree) {
    tree = { kind: 'tree', x: p.x + 34, y: p.y - 6, amount: 5, sway: 1.2, scale: 1.1 };
    state.nodes.push(tree);
  }
  if (tree) {
    p.x = tree.x - 30;
    p.y = tree.y + 12;
    p.facing = 1;
    p.gatherTarget = tree;
    p.gatherProgress = 0.65;
  }
  addFloater(state, p.x + 6, p.y - 66, '+1 WOOD', '#d9a05b');
  addFloater(state, p.x - 120, p.y - 90, 'Berries: food for tonight', '#ff7d9c');
  return SCREEN_PLAY;
}

/** Late afternoon: campfire built, shelter going up, night on the clock. */
function stageCraft(state) {
  baseScene(state, 133);
  state.dayTime = 0.5;
  const p = state.player;
  p.health = 100;
  p.hunger = 71;
  p.facing = 1;
  state.inventory = { wood: 12, stone: 6, berry: 4, meat: 1 };
  state.gatheredTotal = 29;
  state.builtTotal = 1;
  state.structures.push(
    { kind: 'campfire', x: p.x - 70, y: p.y + 40, flicker: 0.2 },
    { kind: 'shelter', x: p.x + 58, y: p.y + 22, flicker: 0 },
  );
  addFloater(state, p.x + 58, p.y - 44, 'Shelter built!', '#8fd07a');
  addFloater(state, p.x - 40, p.y - 96, 'Dusk soon — finish before dark', '#e8a33d');
  return SCREEN_PLAY;
}

/** Dawn over a fresh vale, the title laid over the world the player enters. */
function stageTitle(state) {
  baseScene(state, 7);
  state.dayTime = 0.16;
  const p = state.player;
  state.structures.push({ kind: 'campfire', x: p.x + 60, y: p.y + 44, flicker: 0.5 });
  return SCREEN_TITLE;
}

const SCENES = { cover: stageCover, gather: stageGather, craft: stageCraft, title: stageTitle };

/** Set `state` to the named scene and return the screen to draw over it. */
export function stageShot(name, state) {
  const scene = SCENES[name] ?? stageCover;
  return scene(state);
}
