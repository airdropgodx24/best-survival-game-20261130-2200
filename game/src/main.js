// Emberfall Wilds — entry point: game loop, screen state machine, the
// day/night clock, weather, and wiring input to gathering, crafting and combat.

import {
  WORLD_W, WORLD_H, DAY_SECONDS, NIGHT_START, DAWN_START, MAX_WOLVES,
  RAIN_CHANCE_PER_SECOND, RAIN_MIN_SECONDS, RAIN_MAX_SECONDS,
} from './config.js';
import { makeRng, seedFromString } from './random.js';
import { generateWorld } from './world.js';
import { createInput } from './input.js';
import { createPlayer, updatePlayer, tryGather, tryAxeSwing, spawnWolf, updateWolves, updateBushes } from './entities.js';
import {
  createInventory, craftCampfireKit, craftTorch, buildWallAt,
  placeCampfire, lightTorch, eatBerry, eatMeal, cookMeal,
} from './crafting.js';
import { renderGame, darknessAt } from './render.js';
import { readShotParams, applyShotScene } from './shots.js';
import { sfx } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const input = createInput(canvas);
const shotParams = readShotParams();

function newState(seed) {
  const world = generateWorld(seed);
  return {
    screen: 'title',
    showHelp: false,
    shotMode: false,
    world,
    player: createPlayer(WORLD_W / 2, WORLD_H / 2),
    inventory: createInventory(),
    wolves: [],
    floaters: [],
    clock: { t: 0.18, days: 0, wasNight: false },
    weather: { raining: false, until: 0 },
    time: 0,
    camX: 0,
    camY: 0,
    input,
    rng: makeRng(seed ^ 0x9e3779b9),
    spawnTimer: 0,
  };
}

let state = newState(shotParams.shot ? shotParams.seed : seedFromString('emberfall'));
if (shotParams.shot) applyShotScene(shotParams.shot, state);

function restart() {
  const seed = (state.world.seed + 1) >>> 0;
  state = newState(seed);
  state.screen = 'play';
}

function startPlay() {
  state.screen = 'play';
}

function update(dt) {
  state.time += dt;
  const { player, world, clock, weather } = state;
  if (state.screen === 'title') {
    if (input.clicked || input.pressed.has('enter') || input.pressed.has(' ')) startPlay();
    return;
  }
  if (state.screen === 'gameover') {
    if (input.pressed.has('enter') || input.clicked) restart();
    return;
  }
  // clock: t is the fraction of the full cycle; days counts whole cycles
  if (!state.shotMode) {
    const prev = clock.t;
    clock.t += dt / DAY_SECONDS;
    if (clock.t >= 1) { clock.t -= 1; clock.days += 1; sfx.dawn(); }
    const night = clock.t >= NIGHT_START && clock.t < DAWN_START;
    if (night && !clock.wasNight) sfx.wolf();
    clock.wasNight = night;
    void prev;
    // weather episodes
    if (weather.raining) {
      weather.until -= dt;
      if (weather.until <= 0) weather.raining = false;
    } else if (state.rng.chance(RAIN_CHANCE_PER_SECOND * dt * 60)) {
      weather.raining = true;
      weather.until = state.rng.range(RAIN_MIN_SECONDS, RAIN_MAX_SECONDS);
    }
    // wolves arrive through the night
    if (night && state.wolves.length < MAX_WOLVES) {
      state.spawnTimer -= dt;
      if (state.spawnTimer <= 0) {
        state.wolves.push(spawnWolf(world, state.rng));
        state.spawnTimer = state.rng.range(6, 14);
      }
    }
    if (!night && darknessAt(clock.t) < 0.1 && state.wolves.length > 0) {
      state.wolves.length = 0; // dawn drives them off
    }
  }
  updatePlayer(player, input, world, dt, weather, state.camX, state.camY);
  updateWolves(state.wolves, player, world, dt, state.rng);
  updateBushes(world, dt);
  for (const f of world.campfires) f.flicker += dt;
  for (let i = state.floaters.length - 1; i >= 0; i--) {
    state.floaters[i].life -= dt;
    if (state.floaters[i].life <= 0) state.floaters.splice(i, 1);
  }
  // actions
  if (input.pressed.has('h')) state.showHelp = !state.showHelp;
  if (input.clicked || input.pressed.has('e')) {
    if (!tryGather(player, world, state.inventory, state.floaters)) {
      tryAxeSwing(player, state.wolves, state.floaters);
    }
  }
  if (input.pressed.has(' ')) {
    if (!tryAxeSwing(player, state.wolves, state.floaters)) {
      tryGather(player, world, state.inventory, state.floaters);
    }
  }
  if (input.mouseDown && !input.clicked) tryGather(player, world, state.inventory, state.floaters);
  if (input.pressed.has('c')) craftCampfireKit(state.inventory, state.floaters, player);
  if (input.pressed.has('t')) craftTorch(state.inventory, state.floaters, player);
  if (input.pressed.has('f')) placeCampfire(state.inventory, world, player, state.floaters);
  if (input.pressed.has('g')) lightTorch(state.inventory, player, state.floaters);
  if (input.pressed.has('b')) {
    const wx = input.mouseX + state.camX;
    const wy = input.mouseY + state.camY;
    buildWallAt(state.inventory, world, wx, wy, player.angle, state.floaters, player);
  }
  if (input.pressed.has('q')) eatBerry(state.inventory, player, state.floaters);
  if (input.pressed.has('r')) eatMeal(state.inventory, player, state.floaters);
  if (input.pressed.has('v')) cookMeal(state.inventory, world, player, state.floaters);
  if (!player.alive) {
    state.screen = 'gameover';
    sfx.die();
  }
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  update(dt);
  renderGame(ctx, state);
  input.endFrame();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
