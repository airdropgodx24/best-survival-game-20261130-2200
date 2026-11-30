// Emberfall Wilds — shared constants for world size, timing, speeds and costs.

export const VIEW_W = 1280;
export const VIEW_H = 720;
export const WORLD_W = 2400;
export const WORLD_H = 1600;

export const DAY_SECONDS = 240; // one full day + night cycle, in seconds
export const DAY_SHARE = 0.58; // fraction of the cycle that counts as daytime
export const DUSK_START = 0.5; // cycle fraction where dusk begins
export const NIGHT_START = 0.62; // cycle fraction where full night begins
export const DAWN_START = 0.92; // cycle fraction where dawn begins

export const PLAYER_RADIUS = 14;
export const PLAYER_SPEED = 190; // pixels per second
export const PLAYER_SPRINT = 1.45; // multiplier while Shift is held
export const MAX_HEALTH = 100;
export const MAX_HUNGER = 100;
export const MAX_STAMINA = 100;
export const HUNGER_PER_SECOND = 0.32;
export const STARVE_DAMAGE_PER_SECOND = 1.6;
export const STAMINA_SPRINT_PER_SECOND = 14;
export const STAMINA_REGEN_PER_SECOND = 10;

export const GATHER_RANGE = 56;
export const GATHER_COOLDOWN = 0.35;
export const AXE_RANGE = 62;
export const AXE_ARC = 1.9; // radians
export const AXE_DAMAGE = 13;
export const AXE_COOLDOWN = 0.42;

export const TREE_COUNT = 90;
export const ROCK_COUNT = 46;
export const BUSH_COUNT = 42;
export const POND_COUNT = 3;

export const COST_CAMPFIRE = { wood: 3, stone: 2 };
export const COST_TORCH = { wood: 1, fiber: 1 };
export const COST_WALL = { wood: 2 };
export const COOK_BERRIES_PER_MEAL = 2;
export const BERRY_HUNGER = 13;
export const MEAL_HUNGER = 42;
export const CAMPFIRE_LIGHT = 150;
export const TORCH_LIGHT = 120;
export const TORCH_SECONDS = 75;

export const WOLF_RADIUS = 13;
export const WOLF_SPEED = 128;
export const WOLF_HEALTH = 30;
export const WOLF_BITE = 8;
export const WOLF_BITE_COOLDOWN = 0.9;
export const WOLF_SIGHT = 520;
export const MAX_WOLVES = 6;

export const RAIN_CHANCE_PER_SECOND = 0.004;
export const RAIN_MIN_SECONDS = 14;
export const RAIN_MAX_SECONDS = 30;
export const RAIN_SPEED_FACTOR = 0.85;
