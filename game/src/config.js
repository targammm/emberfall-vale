// Emberfall Vale tuning: every number the rules use lives here, in one place.
// The view is a fixed 1280x720 logical frame; the world is bigger than the view
// and the camera follows the survivor through it.

export const VIEW = { width: 1280, height: 720 };

export const WORLD = { width: 2600, height: 1800 };

/** Fixed simulation step in seconds: 60 updates a second at any display rate. */
export const STEP = 1 / 60;

/** One full day-and-night cycle, in seconds of play. Night is the last 40%. */
export const DAY_SECONDS = 150;
export const NIGHT_START = 0.6;

export const PLAYER = {
  radius: 16,
  speed: 238,
  maxHealth: 100,
  maxHunger: 100,
  hungerPerSecond: 100 / 210,
  starvePerSecond: 4.5,
  gatherRange: 56,
  gatherSeconds: 0.55,
  attackRange: 62,
  attackDamage: 34,
  attackCooldown: 0.38,
  campfireHealPerSecond: 3.2,
};

export const WOLF = {
  radius: 15,
  speed: 121,
  health: 60,
  damage: 9,
  biteCooldown: 1.1,
  senseRange: 430,
  meatDrop: 2,
};

/** How many of each gatherable the world generator scatters, before density boosts. */
export const NODES = { tree: 150, rock: 70, bush: 64, grass: 260 };

/** The largest the night pack ever grows, however many days are survived. */
export const PACK_CAP = 9;

/** Wolves will not willingly cross this much campfire light to reach prey. */
export const FIRE_SAFE_RADIUS = 130;

export const PALETTE = {
  daySky: '#79a6d2',
  duskSky: '#e08e4f',
  nightSky: '#131c2e',
  dayGround: '#5d8148',
  nightGround: '#2c4630',
  water: '#3e6f8e',
  trunk: '#6b4a2f',
  pineTop: '#2f6136',
  pineLight: '#3f7d43',
  rock: '#8d9299',
  rockDark: '#6d7278',
  berry: '#c93a5e',
  bush: '#477a3a',
  fire: '#ffb347',
  fireCore: '#ff7847',
  wood: '#a9743f',
  hudPanel: 'rgba(16,24,32,0.78)',
  hudText: '#f3ecd9',
  hudMuted: '#c9bd9d',
  health: '#d84f4f',
  hunger: '#e8a33d',
  wolfFur: '#5a6376',
  wolfEye: '#ff5147',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** localStorage key for the best survival streak between visits. */
export const BEST_KEY = 'emberfall-vale.best-days';
