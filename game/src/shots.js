// Screenshot staging: ?shot=day|gather|night|threat&seed=N arranges a
// deterministic scene (gathered stock, a lit campfire, a wolf on screen)
// so the entry's screenshots show the whole survival loop at a glance.

import { addCampfire, addWall } from './world.js';

export function readShotParams() {
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  const seedText = params.get('seed');
  const seed = seedText ? (parseInt(seedText, 10) >>> 0) : 7;
  return { shot, seed };
}

export function applyShotScene(shot, state) {
  const { player, inventory, world, wolves, clock } = state;
  if (shot === 'day') {
    clock.t = 0.22;
    inventory.wood = 4; inventory.stone = 2; inventory.berries = 3; inventory.fiber = 2;
    player.gathered = 9;
    player.health = 100; player.hunger = 86; player.stamina = 92;
    player.x = 1200; player.y = 820; player.angle = -0.5;
  } else if (shot === 'gather') {
    clock.t = 0.3;
    inventory.wood = 9; inventory.stone = 6; inventory.berries = 5; inventory.fiber = 4;
    inventory.campfireKit = 1;
    player.gathered = 24;
    player.health = 94; player.hunger = 71; player.stamina = 78;
    player.x = 1120; player.y = 760; player.angle = 0.4;
    player.swing = 0.7;
  } else if (shot === 'night') {
    clock.t = 0.78;
    inventory.wood = 5; inventory.stone = 3; inventory.berries = 2; inventory.fiber = 1;
    inventory.meal = 1; inventory.torch = 1;
    player.gathered = 31;
    player.health = 88; player.hunger = 64; player.stamina = 84;
    player.x = 1180; player.y = 800; player.angle = 2.6;
    addCampfire(world, 1216, 828);
    addWall(world, 1130, 870, 0.2);
    addWall(world, 1174, 876, 0.2);
  } else if (shot === 'threat') {
    clock.t = 0.74;
    inventory.wood = 3; inventory.stone = 1; inventory.berries = 1; inventory.fiber = 2;
    player.gathered = 18;
    player.health = 62; player.hunger = 47; player.stamina = 55;
    player.x = 1150; player.y = 790; player.angle = 0.1;
    player.swing = 0.8; player.hurtFlash = 0.5; player.torchTime = 40;
    addCampfire(world, 1080, 850);
    wolves.push({
      x: 1222, y: 772, r: 13, hp: 17, maxHp: 30,
      angle: Math.PI, biteCd: 0, flash: 0, phase: 1.2, wander: 3.1,
    });
    wolves.push({
      x: 1208, y: 818, r: 13, hp: 30, maxHp: 30,
      angle: Math.PI, biteCd: 0, flash: 0, phase: 3.4, wander: 3.1,
    });
  }
  state.shotMode = true;
  state.screen = 'play';
}
