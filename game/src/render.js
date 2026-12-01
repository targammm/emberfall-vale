// All drawing for Emberfall Vale: the world through a camera that follows
// the survivor, then the HUD in screen space. One art style throughout —
// flat shapes, warm firelight against a cold night, no image files at all.

import { DAY_SECONDS, FONT, NIGHT_START, PALETTE, VIEW, WORLD } from './config.js';
import { darkness, isNight } from './world.js';
import { RECIPES, canAfford, costLabel } from './craft.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';

/** The camera's top-left corner, centred on the survivor and clamped. */
export function cameraFor(state) {
  const player = state.player;
  return {
    x: Math.max(0, Math.min(WORLD.width - VIEW.width, player.x - VIEW.width / 2)),
    y: Math.max(0, Math.min(WORLD.height - VIEW.height, player.y - VIEW.height / 2)),
  };
}

function lerpColor(a, b, t) {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  return `rgb(${pa.map((v, i) => Math.round(v + (pb[i] - v) * t)).join(',')})`;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function drawSky(ctx, state) {
  const dark = darkness(state);
  const dusk = state.dayTime > 0.45 && state.dayTime < 0.75 ? 1 - Math.abs(state.dayTime - 0.6) / 0.15 : 0;
  let sky = lerpColor(PALETTE.daySky, PALETTE.nightSky, dark);
  if (dusk > 0 && dark < 0.9) sky = lerpColor(sky, PALETTE.duskSky, dusk * 0.45);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  // Sun and moon ride the same arc across the top of the frame.
  const angle = state.dayTime * Math.PI;
  const sunX = 120 + state.dayTime * (VIEW.width - 240);
  const sunY = 150 - Math.sin(angle) * 90;
  ctx.fillStyle = dark > 0.6 ? '#e8ecf4' : '#ffd76e';
  ctx.beginPath();
  ctx.arc(dark > 0.6 ? VIEW.width - sunX : sunX, sunY, dark > 0.6 ? 20 : 30, 0, Math.PI * 2);
  ctx.fill();
}

function drawTree(ctx, node, time) {
  const sway = Math.sin(time * 0.8 + node.sway) * 2;
  ctx.fillStyle = PALETTE.trunk;
  ctx.fillRect(node.x - 4, node.y - 12, 8, 18);
  ctx.fillStyle = PALETTE.pineTop;
  ctx.beginPath();
  ctx.moveTo(node.x + sway, node.y - 62 * node.scale);
  ctx.lineTo(node.x - 26 * node.scale, node.y - 8);
  ctx.lineTo(node.x + 26 * node.scale, node.y - 8);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.pineLight;
  ctx.beginPath();
  ctx.moveTo(node.x + sway, node.y - 62 * node.scale);
  ctx.lineTo(node.x - 15 * node.scale, node.y - 22);
  ctx.lineTo(node.x + 15 * node.scale, node.y - 22);
  ctx.closePath();
  ctx.fill();
  if (node.amount <= 1) {
    ctx.fillStyle = 'rgba(60,44,28,0.8)';
    ctx.fillRect(node.x - 7, node.y - 4, 14, 6);
  }
}

function drawNode(ctx, node, time) {
  if (node.amount <= 0) return;
  if (node.kind === 'tree') drawTree(ctx, node, time);
  else if (node.kind === 'rock') {
    ctx.fillStyle = PALETTE.rockDark;
    ctx.beginPath();
    ctx.ellipse(node.x, node.y, 24 * node.scale, 15 * node.scale, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.rock;
    ctx.beginPath();
    ctx.ellipse(node.x - 4, node.y - 5, 16 * node.scale, 10 * node.scale, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (node.kind === 'bush') {
    ctx.fillStyle = PALETTE.bush;
    ctx.beginPath();
    ctx.arc(node.x, node.y - 8, 17 * node.scale, 0, Math.PI * 2);
    ctx.arc(node.x - 13, node.y - 3, 12 * node.scale, 0, Math.PI * 2);
    ctx.arc(node.x + 13, node.y - 3, 12 * node.scale, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.berry;
    for (let i = 0; i < 5; i += 1) {
      const a = i * 2.4 + node.sway;
      ctx.beginPath();
      ctx.arc(node.x + Math.cos(a) * 11, node.y - 8 + Math.sin(a) * 7, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    ctx.strokeStyle = '#6f9a52';
    ctx.lineWidth = 2;
    for (let i = -2; i <= 2; i += 1) {
      ctx.beginPath();
      ctx.moveTo(node.x + i * 4, node.y + 4);
      ctx.lineTo(node.x + i * 5, node.y - 8 - Math.abs(i));
      ctx.stroke();
    }
  }
}

function drawStructure(ctx, structure, time) {
  const { x, y } = structure;
  if (structure.kind === 'campfire') {
    ctx.fillStyle = '#7a6248';
    ctx.beginPath();
    ctx.ellipse(x, y + 6, 24, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = PALETTE.trunk;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(x - 14, y + 6);
    ctx.lineTo(x + 14, y + 2);
    ctx.moveTo(x - 14, y + 2);
    ctx.lineTo(x + 14, y + 6);
    ctx.stroke();
    const flick = 1 + Math.sin(time * 11 + structure.flicker * 9) * 0.18;
    ctx.fillStyle = PALETTE.fire;
    ctx.beginPath();
    ctx.ellipse(x, y - 7 * flick, 11, 18 * flick, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.fireCore;
    ctx.beginPath();
    ctx.ellipse(x, y - 3, 6, 10 * flick, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (structure.kind === 'shelter') {
    ctx.fillStyle = '#8a6844';
    ctx.fillRect(x - 38, y - 18, 76, 34);
    ctx.fillStyle = '#6e5133';
    ctx.beginPath();
    ctx.moveTo(x - 48, y - 16);
    ctx.lineTo(x, y - 52);
    ctx.lineTo(x + 48, y - 16);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#3a2c1c';
    ctx.fillRect(x - 9, y - 16, 18, 32);
    ctx.fillStyle = PALETTE.fire;
    ctx.fillRect(x - 3, y - 10, 6, 6);
  } else if (structure.kind === 'torch') {
    ctx.strokeStyle = PALETTE.trunk;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(x, y + 12);
    ctx.lineTo(x, y - 20);
    ctx.stroke();
    const flick = 1 + Math.sin(time * 13 + structure.flicker * 7) * 0.2;
    ctx.fillStyle = PALETTE.fire;
    ctx.beginPath();
    ctx.ellipse(x, y - 27, 6, 10 * flick, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawWolf(ctx, wolf, time, dir) {
  ctx.fillStyle = wolf.flashTimer > 0 ? '#a8564e' : PALETTE.wolfFur;
  ctx.beginPath();
  ctx.ellipse(wolf.x, wolf.y, 27, 15, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(wolf.x + dir * 22, wolf.y - 6, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(wolf.x + dir * 16, wolf.y - 14);
  ctx.lineTo(wolf.x + dir * 20, wolf.y - 22);
  ctx.lineTo(wolf.x + dir * 24, wolf.y - 13);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = PALETTE.wolfFur;
  ctx.lineWidth = 4;
  const wag = Math.sin(time * 6 + wolf.wobble) * 3;
  ctx.beginPath();
  ctx.moveTo(wolf.x - dir * 22, wolf.y - 4);
  ctx.lineTo(wolf.x - dir * 34, wolf.y - 10 + wag);
  ctx.stroke();
  const eyeGlow = ctx.createRadialGradient(wolf.x + dir * 25, wolf.y - 8, 1, wolf.x + dir * 25, wolf.y - 8, 9);
  eyeGlow.addColorStop(0, 'rgba(255,81,71,0.85)');
  eyeGlow.addColorStop(1, 'rgba(255,81,71,0)');
  ctx.fillStyle = eyeGlow;
  ctx.fillRect(wolf.x + dir * 25 - 9, wolf.y - 17, 18, 18);
  ctx.fillStyle = PALETTE.wolfEye;
  ctx.beginPath();
  ctx.arc(wolf.x + dir * 25, wolf.y - 8, 3, 0, Math.PI * 2);
  ctx.fill();
  if (wolf.health < 60) {
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(wolf.x - 20, wolf.y - 30, 40, 5);
    ctx.fillStyle = '#d84f4f';
    ctx.fillRect(wolf.x - 20, wolf.y - 30, 40 * (wolf.health / 60), 5);
  }
}

function drawPlayer(ctx, state, time) {
  const player = state.player;
  const bob = Math.sin(time * 7) * 1.5;
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath();
  ctx.ellipse(player.x, player.y + 17, 21, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#3d63a0';
  ctx.fillRect(player.x - 11, player.y - 3 + bob, 22, 20);
  ctx.fillStyle = '#eec39a';
  ctx.beginPath();
  ctx.arc(player.x, player.y - 12 + bob, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#8a5a33';
  ctx.beginPath();
  ctx.arc(player.x, player.y - 15 + bob, 11.5, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(player.x - 11.5, player.y - 15 + bob, 23, 4);
  // Spear in hand once crafted, plain staff before that.
  ctx.strokeStyle = player.spearLevel > 0 ? '#c3ccd4' : '#a97a4c';
  ctx.lineWidth = 4.5;
  const reach = player.swingTimer > 0 ? 46 : 27;
  ctx.beginPath();
  ctx.moveTo(player.x + player.facing * 8, player.y + 2 + bob);
  ctx.lineTo(player.x + player.facing * reach, player.y - 8 + bob);
  ctx.stroke();
  if (player.gatherTarget !== null && player.gatherProgress > 0) {
    ctx.strokeStyle = '#f3ecd9';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(player.x, player.y - 34, 11, -Math.PI / 2, -Math.PI / 2 + player.gatherProgress * Math.PI * 2);
    ctx.stroke();
  }
}

function drawWorld(ctx, state) {
  const cam = cameraFor(state);
  const dark = darkness(state);
  ctx.save();
  ctx.translate(-cam.x, -cam.y);
  ctx.fillStyle = lerpColor(PALETTE.dayGround, PALETTE.nightGround, dark);
  ctx.fillRect(cam.x, cam.y, VIEW.width, VIEW.height);
  ctx.fillStyle = PALETTE.water;
  ctx.beginPath();
  ctx.ellipse(state.pond.x, state.pond.y, state.pond.rx, state.pond.ry, 0, 0, Math.PI * 2);
  ctx.fill();
  const visible = (x, y, pad) => x > cam.x - pad && x < cam.x + VIEW.width + pad && y > cam.y - pad && y < cam.y + VIEW.height + pad;
  const actors = [];
  for (const node of state.nodes) if (visible(node.x, node.y, 70)) actors.push({ y: node.y, draw: () => drawNode(ctx, node, state.elapsed) });
  for (const s of state.structures) if (visible(s.x, s.y, 90)) actors.push({ y: s.y + 10, draw: () => drawStructure(ctx, s, state.elapsed) });
  for (const wolf of state.wolves) if (visible(wolf.x, wolf.y, 60)) actors.push({ y: wolf.y + 8, draw: () => drawWolf(ctx, wolf, state.elapsed, Math.sign(state.player.x - wolf.x) || 1) });
  actors.push({ y: state.player.y + 10, draw: () => drawPlayer(ctx, state, state.elapsed) });
  actors.sort((a, b) => a.y - b.y);
  for (const actor of actors) actor.draw();
  // Night: a cold veil, then warm light pooled around fires and the survivor.
  if (dark > 0.02) {
    ctx.fillStyle = `rgba(9,14,30,${(dark * 0.4).toFixed(3)})`;
    ctx.fillRect(cam.x, cam.y, VIEW.width, VIEW.height);
    ctx.globalCompositeOperation = 'lighter';
    const glow = (x, y, r, strength) => {
      const g = ctx.createRadialGradient(x, y, 4, x, y, r);
      g.addColorStop(0, `rgba(255,166,66,${strength})`);
      g.addColorStop(1, 'rgba(255,166,66,0)');
      ctx.fillStyle = g;
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
    };
    for (const s of state.structures) {
      if (s.kind === 'campfire') glow(s.x, s.y, 165, 0.42 * dark);
      if (s.kind === 'torch') glow(s.x, s.y, 100, 0.3 * dark);
    }
    glow(state.player.x, state.player.y, 80, 0.13 * dark);
    ctx.globalCompositeOperation = 'source-over';
  }
  for (const f of state.floaters) {
    ctx.font = '700 17px ' + FONT;
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    ctx.fillText(f.text, f.x + 1.5, f.y + 1.5);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.restore();
  return cam;
}

function bar(ctx, x, y, w, label, value, max, color) {
  ctx.fillStyle = PALETTE.hudPanel;
  roundRect(ctx, x, y, w + 16, 30, 7);
  ctx.fill();
  ctx.font = '700 13px ' + FONT;
  ctx.textAlign = 'left';
  ctx.fillStyle = PALETTE.hudText;
  ctx.fillText(label, x + 8, y + 20);
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.fillRect(x + 62, y + 9, w - 62, 12);
  ctx.fillStyle = color;
  ctx.fillRect(x + 62, y + 9, (w - 62) * Math.max(0, Math.min(1, value / max)), 12);
  ctx.font = '700 12px ' + FONT;
  ctx.fillStyle = PALETTE.hudText;
  ctx.fillText(`${Math.ceil(value)}`, x + 66 + (w - 62) + 2, y + 20);
}

const SLOT_ITEMS = [
  { item: 'wood', label: 'WOOD', color: '#d9a05b' },
  { item: 'stone', label: 'STONE', color: '#cfd4d9' },
  { item: 'berry', label: 'BERRY', color: '#ff7d9c' },
  { item: 'meat', label: 'MEAT', color: '#ffb27d' },
];

function drawHud(ctx, state) {
  bar(ctx, 18, 16, 240, 'HEALTH', state.player.health, 100, PALETTE.health);
  bar(ctx, 18, 54, 240, 'HUNGER', state.player.hunger, 100, PALETTE.hunger);
  const night = isNight(state);
  const phase = night ? 'NIGHT — wolves hunt' : state.dayTime > 0.45 ? 'DUSK — build now!' : 'DAY — gather & craft';
  ctx.fillStyle = PALETTE.hudPanel;
  roundRect(ctx, 18, 92, 240, 30, 7);
  ctx.fill();
  ctx.font = '700 14px ' + FONT;
  ctx.fillStyle = night ? '#ff9d8a' : PALETTE.hudText;
  ctx.fillText(`DAY ${state.day} · ${phase}`, 26, 113);
  // Inventory slots along the bottom.
  SLOT_ITEMS.forEach((slot, i) => {
    const x = 18 + i * 92;
    ctx.fillStyle = PALETTE.hudPanel;
    roundRect(ctx, x, VIEW.height - 74, 84, 58, 8);
    ctx.fill();
    ctx.fillStyle = slot.color;
    ctx.beginPath();
    ctx.arc(x + 42, VIEW.height - 52, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.font = '700 19px ' + FONT;
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.hudText;
    ctx.fillText(`${state.inventory[slot.item]}`, x + 42, VIEW.height - 24);
    ctx.font = '700 10px ' + FONT;
    ctx.fillStyle = PALETTE.hudMuted;
    ctx.fillText(slot.label, x + 42, VIEW.height - 66);
  });
  ctx.textAlign = 'left';
  // Build menu, bottom right: every recipe, its key, cost and affordability.
  const menuW = 252;
  const menuX = VIEW.width - menuW - 18;
  const menuY = VIEW.height - 74 - RECIPES.length * 27 - 14;
  ctx.fillStyle = PALETTE.hudPanel;
  roundRect(ctx, menuX, menuY, menuW, RECIPES.length * 27 + 40, 8);
  ctx.fill();
  ctx.font = '700 13px ' + FONT;
  ctx.fillStyle = PALETTE.hudText;
  ctx.fillText('BUILD  (keys 1–4)', menuX + 12, menuY + 21);
  RECIPES.forEach((recipe, i) => {
    const y = menuY + 44 + i * 27;
    const ok = canAfford(state.inventory, recipe) && !(recipe.kind === 'spear' && state.player.spearLevel > 0);
    ctx.font = '700 13px ' + FONT;
    ctx.fillStyle = ok ? '#8fd07a' : '#8b8578';
    ctx.fillText(`${i + 1} ${recipe.name}`, menuX + 12, y);
    ctx.font = '12px ' + FONT;
    ctx.fillStyle = PALETTE.hudMuted;
    ctx.fillText(costLabel(recipe), menuX + 128, y);
  });
  drawMinimap(ctx, state);
  ctx.font = '12px ' + FONT;
  ctx.fillStyle = 'rgba(243,236,217,0.85)';
  ctx.fillText('WASD move · E gather · SPACE fight · F eat · 1–4 build', 18, VIEW.height - 88);
}

function drawMinimap(ctx, state) {
  const w = 156;
  const h = 108;
  const x = VIEW.width - w - 18;
  const y = 16;
  ctx.fillStyle = PALETTE.hudPanel;
  roundRect(ctx, x, y, w, h, 8);
  ctx.fill();
  const px = (wx) => x + 6 + (wx / WORLD.width) * (w - 12);
  const py = (wy) => y + 6 + (wy / WORLD.height) * (h - 12);
  for (const s of state.structures) {
    ctx.fillStyle = '#ffb347';
    ctx.fillRect(px(s.x) - 2, py(s.y) - 2, 4, 4);
  }
  for (const wolf of state.wolves) {
    ctx.fillStyle = '#ff5147';
    ctx.beginPath();
    ctx.arc(px(wolf.x), py(wolf.y), 3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(px(state.player.x), py(state.player.y), 3.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.font = '700 10px ' + FONT;
  ctx.fillStyle = PALETTE.hudMuted;
  ctx.fillText('VALE MAP', x + 8, y + h - 6);
  ctx.fillStyle = PALETTE.hudPanel;
  roundRect(ctx, x, y + h + 8, w, 26, 7);
  ctx.fill();
  ctx.font = '700 12px ' + FONT;
  ctx.fillStyle = PALETTE.hudText;
  ctx.fillText(isNight(state) ? `Dawn in ${Math.round((1 - state.dayTime) * DAY_SECONDS)}s` : `Night in ${Math.round((NIGHT_START - state.dayTime) * DAY_SECONDS)}s`, x + 8, y + h + 26);
}

/** Draw one full frame: sky, world, darkness, HUD, and any screen overlay. */
export function drawFrame(ctx, state, screen) {
  drawSky(ctx, state);
  drawWorld(ctx, state);
  if (screen !== SCREEN_TITLE) drawHud(ctx, state);
  if (screen === SCREEN_TITLE) drawTitle(ctx, state);
  if (screen === SCREEN_OVER) drawGameOver(ctx, state);
}

function panel(ctx, w, h) {
  const x = (VIEW.width - w) / 2;
  const y = (VIEW.height - h) / 2;
  ctx.fillStyle = 'rgba(10,16,24,0.82)';
  roundRect(ctx, x, y, w, h, 14);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,179,71,0.5)';
  ctx.lineWidth = 2;
  roundRect(ctx, x, y, w, h, 14);
  ctx.stroke();
  return { x, y };
}

function drawTitle(ctx, state) {
  const { x, y } = panel(ctx, 640, 380);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffb347';
  ctx.font = '800 54px ' + FONT;
  ctx.fillText('EMBERFALL VALE', VIEW.width / 2, y + 84);
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = '600 19px ' + FONT;
  ctx.fillText('Gather by day. Build before dusk. Outlast the wolves.', VIEW.width / 2, y + 122);
  ctx.font = '15px ' + FONT;
  ctx.fillStyle = PALETTE.hudMuted;
  const lines = [
    'Chop pines, mine stone, pick berries — fill your pack while it is light.',
    'Spend it on a campfire, a shelter, torches and a stone spear.',
    'Every night the pack hunts. Firelight is safety. Hunger never sleeps.',
    '',
    'WASD move · E gather · SPACE fight · F eat · 1–4 build',
  ];
  lines.forEach((line, i) => ctx.fillText(line, VIEW.width / 2, y + 168 + i * 26));
  ctx.fillStyle = '#8fd07a';
  ctx.font = '800 22px ' + FONT;
  ctx.fillText('PRESS ENTER TO SURVIVE', VIEW.width / 2, y + 330);
  ctx.textAlign = 'left';
  void state;
}

function drawGameOver(ctx, state) {
  const { y } = panel(ctx, 560, 330);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ff7d6e';
  ctx.font = '800 40px ' + FONT;
  ctx.fillText('THE VALE CLAIMS YOU', VIEW.width / 2, y + 70);
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = '600 18px ' + FONT;
  const lines = [
    `Nights survived: ${state.nightsSurvived}   ·   Days reached: ${state.day}`,
    `Gathered ${state.gatheredTotal} resources · Built ${state.builtTotal} structures · Wolves felled: ${state.kills}`,
  ];
  lines.forEach((line, i) => ctx.fillText(line, VIEW.width / 2, y + 122 + i * 30));
  ctx.fillStyle = '#8fd07a';
  ctx.font = '800 20px ' + FONT;
  ctx.fillText('PRESS ENTER TO TRY AGAIN', VIEW.width / 2, y + 240);
  ctx.textAlign = 'left';
}
