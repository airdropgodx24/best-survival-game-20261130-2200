// Inventory and crafting: gather wood, stone, berries and fiber, then spend
// them on campfires, torches and walls, and cook berries into better meals.

import {
  COST_CAMPFIRE, COST_TORCH, COST_WALL, COOK_BERRIES_PER_MEAL,
  BERRY_HUNGER, MEAL_HUNGER, TORCH_SECONDS, MAX_HUNGER,
} from './config.js';
import { clamp } from './random.js';
import { addCampfire, addWall, nearCampfire } from './world.js';
import { sfx } from './audio.js';

export const HOTBAR = [
  { key: 'wood', label: 'Wood', color: '#a9713f' },
  { key: 'stone', label: 'Stone', color: '#9aa3ab' },
  { key: 'berries', label: 'Berries', color: '#d84a6b' },
  { key: 'fiber', label: 'Fiber', color: '#7fae4c' },
  { key: 'campfireKit', label: 'Campfire', color: '#e8862e' },
  { key: 'torch', label: 'Torch', color: '#e8c832' },
];

export function createInventory() {
  return { wood: 0, stone: 0, berries: 0, fiber: 0, campfireKit: 0, torch: 0, meal: 0 };
}

export function canAfford(inventory, cost) {
  for (const k of Object.keys(cost)) {
    if ((inventory[k] || 0) < cost[k]) return false;
  }
  return true;
}

export function payCost(inventory, cost) {
  for (const k of Object.keys(cost)) inventory[k] -= cost[k];
}

export function costText(cost) {
  return Object.entries(cost).map(([k, v]) => v + ' ' + k).join(' + ');
}

export function craftCampfireKit(inventory, floaters, player) {
  if (!canAfford(inventory, COST_CAMPFIRE)) { sfx.denied(); return false; }
  payCost(inventory, COST_CAMPFIRE);
  inventory.campfireKit += 1;
  floaters.push({ x: player.x, y: player.y - 34, text: 'Campfire kit crafted', life: 1.4 });
  sfx.craft();
  return true;
}

export function craftTorch(inventory, floaters, player) {
  if (!canAfford(inventory, COST_TORCH)) { sfx.denied(); return false; }
  payCost(inventory, COST_TORCH);
  inventory.torch += 1;
  floaters.push({ x: player.x, y: player.y - 34, text: 'Torch crafted', life: 1.4 });
  sfx.craft();
  return true;
}

export function buildWallAt(inventory, world, x, y, angle, floaters, player) {
  if (!canAfford(inventory, COST_WALL)) { sfx.denied(); return false; }
  payCost(inventory, COST_WALL);
  addWall(world, x, y, angle);
  floaters.push({ x: player.x, y: player.y - 34, text: 'Wall built', life: 1.2 });
  sfx.craft();
  return true;
}

export function placeCampfire(inventory, world, player, floaters) {
  if (inventory.campfireKit <= 0) { sfx.denied(); return false; }
  inventory.campfireKit -= 1;
  const x = player.x + Math.cos(player.angle) * 30;
  const y = player.y + Math.sin(player.angle) * 30;
  addCampfire(world, x, y);
  floaters.push({ x, y: y - 30, text: 'Campfire lit', life: 1.4 });
  sfx.craft();
  return true;
}

export function lightTorch(inventory, player, floaters) {
  if (inventory.torch <= 0) { sfx.denied(); return false; }
  inventory.torch -= 1;
  player.torchTime = TORCH_SECONDS;
  floaters.push({ x: player.x, y: player.y - 34, text: 'Torch lit', life: 1.2 });
  sfx.craft();
  return true;
}

export function eatBerry(inventory, player, floaters) {
  if (inventory.berries <= 0) { sfx.denied(); return false; }
  inventory.berries -= 1;
  player.hunger = clamp(player.hunger + BERRY_HUNGER, 0, MAX_HUNGER);
  floaters.push({ x: player.x, y: player.y - 34, text: '+' + BERRY_HUNGER + ' hunger', life: 1.2 });
  sfx.eat();
  return true;
}

export function eatMeal(inventory, player, floaters) {
  if (inventory.meal <= 0) { sfx.denied(); return false; }
  inventory.meal -= 1;
  player.hunger = clamp(player.hunger + MEAL_HUNGER, 0, MAX_HUNGER);
  floaters.push({ x: player.x, y: player.y - 34, text: '+' + MEAL_HUNGER + ' hunger', life: 1.2 });
  sfx.eat();
  return true;
}

export function cookMeal(inventory, world, player, floaters) {
  if (!nearCampfire(world, player.x, player.y, 70)) { sfx.denied(); return false; }
  if (inventory.berries < COOK_BERRIES_PER_MEAL) { sfx.denied(); return false; }
  inventory.berries -= COOK_BERRIES_PER_MEAL;
  inventory.meal += 1;
  floaters.push({ x: player.x, y: player.y - 34, text: 'Cooked meal ready', life: 1.4 });
  sfx.cook();
  return true;
}
