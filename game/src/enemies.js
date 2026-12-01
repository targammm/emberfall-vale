// The night pack: wolves that slip out of the dark, hunt the survivor, and
// fall back at dawn. Campfire light is the one thing they will not cross
// unless they are already close enough to taste the survivor.

import { FIRE_SAFE_RADIUS, PACK_CAP, PLAYER, WOLF, WORLD } from './config.js';
import { addFloater, isNight } from './world.js';
import { nearestCampfire } from './craft.js';

/** How many wolves a night sends, growing by one each day survived. */
export function packSizeForNight(day) {
  return Math.min(3 + day, PACK_CAP);
}

function spawnWolf(state) {
  const player = state.player;
  const angle = Math.random() * Math.PI * 2;
  const dist = 520 + Math.random() * 160;
  state.wolves.push({
    x: Math.max(20, Math.min(WORLD.width - 20, player.x + Math.cos(angle) * dist)),
    y: Math.max(20, Math.min(WORLD.height - 20, player.y + Math.sin(angle) * dist)),
    health: WOLF.health,
    biteTimer: 0,
    flashTimer: 0,
    wobble: Math.random() * Math.PI * 2,
  });
}

/** Spawn and steer the pack for one step; dawn empties the field. */
export function updateWolves(state, dt, audio) {
  if (!isNight(state)) {
    if (state.wolves.length > 0) {
      state.wolves = [];
      addFloater(state, state.player.x, state.player.y - 60, 'Dawn — the pack retreats', '#9fc3e8');
    }
    state.wolfSpawnTimer = 3;
    return;
  }
  if (!state.announcedNight) {
    state.announcedNight = true;
    addFloater(state, state.player.x, state.player.y - 60, 'NIGHT — wolves are hunting!', '#ff7d6e');
    if (audio) audio.howl();
  }
  state.wolfSpawnTimer -= dt;
  if (state.wolfSpawnTimer <= 0 && state.wolves.length < packSizeForNight(state.day)) {
    spawnWolf(state);
    state.wolfSpawnTimer = 5.5;
  }
  const player = state.player;
  for (const wolf of state.wolves) {
    const dx = player.x - wolf.x;
    const dy = player.y - wolf.y;
    const dist = Math.hypot(dx, dy) || 1;
    const fire = nearestCampfire(state, wolf.x, wolf.y, FIRE_SAFE_RADIUS);
    const fireBlocks = fire !== null && dist > 90;
    if (!fireBlocks && dist < WOLF.senseRange) {
      wolf.x += (dx / dist) * WOLF.speed * dt;
      wolf.y += (dy / dist) * WOLF.speed * dt + Math.sin(state.elapsed * 3 + wolf.wobble) * 8 * dt;
    }
    if (wolf.biteTimer > 0) wolf.biteTimer -= dt;
    if (wolf.flashTimer > 0) wolf.flashTimer -= dt;
    if (dist < WOLF.radius + PLAYER.radius + 4 && wolf.biteTimer <= 0) {
      wolf.biteTimer = WOLF.biteCooldown;
      player.health -= WOLF.damage;
      addFloater(state, player.x, player.y - 40, `-${WOLF.damage} HP — wolf bite!`, '#ff6e5e');
      if (audio) audio.hurt();
      if (player.health <= 0) {
        player.health = 0;
        state.over = true;
      }
    }
  }
}

/**
 * One swing of the survivor's hands (or spear): every wolf in front takes
 * damage and is knocked back; a dead wolf drops its meat into the pack.
 */
export function resolvePlayerAttack(state, audio) {
  const player = state.player;
  if (player.attackTimer > 0) return;
  player.attackTimer = PLAYER.attackCooldown;
  player.swingTimer = 0.18;
  const damage = PLAYER.attackDamage * (player.spearLevel > 0 ? 2 : 1);
  let hitAny = false;
  for (const wolf of state.wolves) {
    const dx = wolf.x - player.x;
    const dy = wolf.y - player.y;
    const dist = Math.hypot(dx, dy) || 1;
    if (dist > PLAYER.attackRange + WOLF.radius) continue;
    if (Math.sign(dx) !== player.facing && Math.abs(dx) > 14) continue;
    wolf.health -= damage;
    wolf.flashTimer = 0.14;
    wolf.x += (dx / dist) * 26;
    wolf.y += (dy / dist) * 26;
    hitAny = true;
  }
  if (hitAny && audio) audio.hit();
  const survivors = [];
  for (const wolf of state.wolves) {
    if (wolf.health > 0) {
      survivors.push(wolf);
    } else {
      state.kills += 1;
      state.inventory.meat += WOLF.meatDrop;
      addFloater(state, wolf.x, wolf.y - 30, `Wolf down! +${WOLF.meatDrop} MEAT`, '#ffb27d');
      if (audio) audio.pickup();
    }
  }
  state.wolves = survivors;
}
