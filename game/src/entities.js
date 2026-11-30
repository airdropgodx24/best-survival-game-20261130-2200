// Living things: the player (movement, hunger, stamina, axe swings) and the
// wolves that come out at night, plus gathering from trees, rocks and bushes.

import {
  WORLD_W, WORLD_H, PLAYER_RADIUS, PLAYER_SPEED, PLAYER_SPRINT,
  MAX_HEALTH, MAX_HUNGER, MAX_STAMINA, HUNGER_PER_SECOND,
  STARVE_DAMAGE_PER_SECOND, STAMINA_SPRINT_PER_SECOND, STAMINA_REGEN_PER_SECOND,
  GATHER_RANGE, GATHER_COOLDOWN, AXE_RANGE, AXE_ARC, AXE_DAMAGE, AXE_COOLDOWN,
  WOLF_RADIUS, WOLF_SPEED, WOLF_HEALTH, WOLF_BITE, WOLF_BITE_COOLDOWN, WOLF_SIGHT,
  CAMPFIRE_LIGHT,
} from './config.js';
import { clamp, dist, angleTo, angleDiff } from './random.js';
import { nearestNode, insidePond } from './world.js';
import { sfx } from './audio.js';

export function createPlayer(x, y) {
  return {
    x, y, r: PLAYER_RADIUS,
    health: MAX_HEALTH, hunger: MAX_HUNGER, stamina: MAX_STAMINA,
    angle: 0, swing: 0, swingCd: 0, gatherCd: 0, hurtFlash: 0,
    stepPhase: 0, torchTime: 0, gathered: 0, kills: 0, alive: true,
  };
}

export function updatePlayer(player, input, world, dt, weather, camX, camY) {
  const mx = input.moveX();
  const my = input.moveY();
  const len = Math.hypot(mx, my) || 1;
  const sprinting = (input.keys.has('shift')) && player.stamina > 1 && (mx !== 0 || my !== 0);
  let speed = PLAYER_SPEED * (sprinting ? PLAYER_SPRINT : 1);
  if (weather.raining) speed *= 0.85;
  if (insidePond(world, player.x, player.y)) speed *= 0.55;
  if (mx !== 0 || my !== 0) {
    player.x = clamp(player.x + (mx / len) * speed * dt, 24, WORLD_W - 24);
    player.y = clamp(player.y + (my / len) * speed * dt, 24, WORLD_H - 24);
    player.stepPhase += dt * (sprinting ? 11 : 8);
    if (sprinting) player.stamina = clamp(player.stamina - STAMINA_SPRINT_PER_SECOND * dt, 0, MAX_STAMINA);
  }
  if (!sprinting) player.stamina = clamp(player.stamina + STAMINA_REGEN_PER_SECOND * dt, 0, MAX_STAMINA);
  if (weather.raining) player.stamina = clamp(player.stamina - 2.2 * dt, 0, MAX_STAMINA);

  const aimX = input.mouseX + camX;
  const aimY = input.mouseY + camY;
  player.angle = angleTo(player.x, player.y, aimX, aimY);

  player.hunger = clamp(player.hunger - HUNGER_PER_SECOND * dt, 0, MAX_HUNGER);
  if (player.hunger <= 0) {
    player.health = clamp(player.health - STARVE_DAMAGE_PER_SECOND * dt, 0, MAX_HEALTH);
  } else if (player.hunger > 70 && player.health < MAX_HEALTH) {
    player.health = clamp(player.health + 0.5 * dt, 0, MAX_HEALTH);
  }
  if (player.torchTime > 0) player.torchTime = Math.max(0, player.torchTime - dt);
  player.swingCd = Math.max(0, player.swingCd - dt);
  player.gatherCd = Math.max(0, player.gatherCd - dt);
  player.hurtFlash = Math.max(0, player.hurtFlash - dt * 2);
  player.swing = Math.max(0, player.swing - dt * 3.2);
  if (player.health <= 0) player.alive = false;
}

export function tryGather(player, world, inventory, floaters) {
  if (player.gatherCd > 0) return false;
  const node = nearestNode(world, player.x, player.y, GATHER_RANGE + 20);
  if (!node) return false;
  player.gatherCd = GATHER_COOLDOWN;
  player.swing = 1;
  if (node.kind === 'tree') {
    node.hp -= 1;
    inventory.wood += 1;
    player.gathered += 1;
    floaters.push({ x: node.x, y: node.y - 26, text: '+1 wood', life: 1 });
    sfx.chop();
    if (node.hp <= 0) {
      inventory.fiber += 1;
      floaters.push({ x: node.x, y: node.y - 44, text: '+1 fiber', life: 1 });
      world.trees.splice(world.trees.indexOf(node), 1);
    }
  } else if (node.kind === 'rock') {
    node.hp -= 1;
    inventory.stone += 1;
    player.gathered += 1;
    floaters.push({ x: node.x, y: node.y - 26, text: '+1 stone', life: 1 });
    sfx.mine();
    if (node.hp <= 0) world.rocks.splice(world.rocks.indexOf(node), 1);
  } else if (node.kind === 'bush') {
    node.berries -= 1;
    inventory.berries += 1;
    player.gathered += 1;
    floaters.push({ x: node.x, y: node.y - 24, text: '+1 berries', life: 1 });
    sfx.pick();
    if (node.berries <= 0) node.regrow = 45;
  }
  return true;
}

export function tryAxeSwing(player, wolves, floaters) {
  if (player.swingCd > 0) return false;
  player.swingCd = AXE_COOLDOWN;
  player.swing = 1;
  sfx.swing();
  let hitAny = false;
  for (const w of wolves) {
    const d = dist(player.x, player.y, w.x, w.y);
    if (d > AXE_RANGE + w.r) continue;
    const a = angleTo(player.x, player.y, w.x, w.y);
    if (Math.abs(angleDiff(a, player.angle)) > AXE_ARC / 2) continue;
    w.hp -= AXE_DAMAGE;
    w.flash = 1;
    w.x += Math.cos(a) * 14;
    w.y += Math.sin(a) * 14;
    floaters.push({ x: w.x, y: w.y - 24, text: '-' + AXE_DAMAGE, life: 0.8 });
    hitAny = true;
  }
  if (hitAny) sfx.hit();
  return true;
}

export function spawnWolf(world, rng) {
  const side = rng.int(0, 3);
  let x = 40; let y = 40;
  if (side === 0) { x = rng.range(40, WORLD_W - 40); y = 36; }
  if (side === 1) { x = rng.range(40, WORLD_W - 40); y = WORLD_H - 36; }
  if (side === 2) { x = 36; y = rng.range(40, WORLD_H - 40); }
  if (side === 3) { x = WORLD_W - 36; y = rng.range(40, WORLD_H - 40); }
  return {
    x, y, r: WOLF_RADIUS, hp: WOLF_HEALTH, maxHp: WOLF_HEALTH,
    angle: 0, biteCd: 0, flash: 0, phase: rng.range(0, 6), wander: rng.range(0, Math.PI * 2),
  };
}

export function updateWolves(wolves, player, world, dt, rng) {
  for (let i = wolves.length - 1; i >= 0; i--) {
    const w = wolves[i];
    if (w.hp <= 0) {
      player.kills += 1;
      wolves.splice(i, 1);
      continue;
    }
    w.flash = Math.max(0, w.flash - dt * 3);
    w.biteCd = Math.max(0, w.biteCd - dt);
    w.phase += dt * 9;
    const d = dist(w.x, w.y, player.x, player.y);
    // Wolves shy away from campfire light: they stop at the edge of the glow.
    let blocked = false;
    for (const f of world.campfires) {
      const fd = dist(w.x, w.y, f.x, f.y);
      const pd = dist(player.x, player.y, f.x, f.y);
      if (pd < CAMPFIRE_LIGHT && fd < CAMPFIRE_LIGHT + 26) blocked = true;
    }
    if (d < WOLF_SIGHT && !blocked) {
      w.angle = angleTo(w.x, w.y, player.x, player.y);
      w.x += Math.cos(w.angle) * WOLF_SPEED * dt;
      w.y += Math.sin(w.angle) * WOLF_SPEED * dt;
    } else if (!blocked) {
      w.wander += (rng.next() - 0.5) * 0.6;
      w.angle = w.wander;
      w.x += Math.cos(w.angle) * WOLF_SPEED * 0.4 * dt;
      w.y += Math.sin(w.angle) * WOLF_SPEED * 0.4 * dt;
    }
    w.x = clamp(w.x, 20, WORLD_W - 20);
    w.y = clamp(w.y, 20, WORLD_H - 20);
    if (d < w.r + player.r + 4 && w.biteCd <= 0 && player.alive) {
      w.biteCd = WOLF_BITE_COOLDOWN;
      player.health = clamp(player.health - WOLF_BITE, 0, MAX_HEALTH);
      player.hurtFlash = 1;
      sfx.hurt();
      if (player.health <= 0) player.alive = false;
    }
  }
}

export function updateBushes(world, dt) {
  for (const b of world.bushes) {
    if (b.regrow > 0) {
      b.regrow -= dt;
      if (b.regrow <= 0) b.berries = 3;
    }
  }
}
