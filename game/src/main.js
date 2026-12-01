// Emberfall Vale entry point: boot the canvas, wire input to the rules, and
// run a fixed-step loop. With ?shot=<scene>&seed=<n> it stages one
// deterministic scene instead of playing, and flags when it is ready.

import { BEST_KEY, STEP, VIEW } from './config.js';
import { createAudio } from './audio.js';
import { createInput } from './input.js';
import { advanceClock, createWorld, updateFloaters } from './world.js';
import { eatBestFood, gatherPlayer, movePlayer, survivePlayer } from './player.js';
import { resolvePlayerAttack, updateWolves } from './enemies.js';
import { RECIPES, tryBuild } from './craft.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE, drawFrame } from './render.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
const input = createInput(window);
const audio = createAudio();

function fitCanvas() {
  const scale = Math.min(window.innerWidth / VIEW.width, window.innerHeight / VIEW.height);
  canvas.width = Math.round(VIEW.width * scale * (window.devicePixelRatio || 1));
  canvas.height = Math.round(VIEW.height * scale * (window.devicePixelRatio || 1));
  canvas.style.width = `${Math.round(VIEW.width * scale)}px`;
  canvas.style.height = `${Math.round(VIEW.height * scale)}px`;
  canvas.style.left = `${Math.round((window.innerWidth - VIEW.width * scale) / 2)}px`;
  canvas.style.top = `${Math.round((window.innerHeight - VIEW.height * scale) / 2)}px`;
  canvas.style.position = 'fixed';
}
window.addEventListener('resize', fitCanvas);
fitCanvas();

function draw(state, screen) {
  ctx.setTransform(canvas.width / VIEW.width, 0, 0, canvas.height / VIEW.height, 0, 0);
  drawFrame(ctx, state, screen);
}

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seed = Number(params.get('seed') ?? '1') || 1;

if (shotName !== null) {
  const state = createWorld(seed);
  const screen = stageShot(shotName, state);
  let frames = 0;
  const renderShot = () => {
    state.elapsed += STEP;
    draw(state, screen);
    frames += 1;
    if (frames < 4) requestAnimationFrame(renderShot);
    else window.__shotReady = true;
  };
  requestAnimationFrame(renderShot);
} else {
  playGame();
}

function playGame() {
  let screen = SCREEN_TITLE;
  let state = createWorld((Date.now() % 100000) + 1);
  let best = 0;
  try {
    best = Number(window.localStorage.getItem(BEST_KEY) ?? 0) || 0;
  } catch {
    best = 0;
  }
  let accumulator = 0;
  let lastTime = performance.now();

  function stepOnce() {
    if (screen === SCREEN_TITLE) {
      state.elapsed += STEP;
      if (input.wasTapped('Enter')) {
        audio.unlock();
        state = createWorld((Date.now() % 100000) + 1);
        screen = SCREEN_PLAY;
      }
      return;
    }
    if (screen === SCREEN_OVER) {
      if (input.wasTapped('Enter')) {
        state = createWorld((Date.now() % 100000) + 1);
        screen = SCREEN_PLAY;
      }
      return;
    }
    if (advanceClock(state, STEP)) audio.dawn();
    movePlayer(state, input.axes(), STEP);
    gatherPlayer(state, input.isHeld('KeyE'), STEP, audio);
    if (input.isHeld('Space') || input.mouse.down) resolvePlayerAttack(state, audio);
    if (input.wasTapped('KeyF') || input.wasTapped('KeyQ')) eatBestFood(state, audio);
    RECIPES.forEach((recipe, index) => {
      if (input.wasTapped(recipe.key)) tryBuild(state, index, audio);
    });
    updateWolves(state, STEP, audio);
    survivePlayer(state, STEP);
    updateFloaters(state, STEP);
    if (state.over) {
      screen = SCREEN_OVER;
      if (state.nightsSurvived > best) {
        best = state.nightsSurvived;
        try {
          window.localStorage.setItem(BEST_KEY, String(best));
        } catch {
          /* private mode: the streak simply is not kept */
        }
      }
      status.textContent = `Game over. Nights survived: ${state.nightsSurvived}.`;
    }
  }

  function frame(now) {
    accumulator += Math.min(0.1, (now - lastTime) / 1000);
    lastTime = now;
    while (accumulator >= STEP) {
      stepOnce();
      accumulator -= STEP;
    }
    draw(state, screen);
    input.endFrame();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
