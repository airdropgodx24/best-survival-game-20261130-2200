// World generation: a seeded island of trees, rocks, berry bushes and ponds,
// plus the built objects (campfires and walls) the player adds while playing.

import { WORLD_W, WORLD_H, TREE_COUNT, ROCK_COUNT, BUSH_COUNT, POND_COUNT } from './config.js';
import { makeRng } from './random.js';

let nextId = 1;

function scatter(rng, count, minGap, placed) {
  const out = [];
  let guard = 0;
  while (out.length < count && guard < count * 40) {
    guard++;
    const x = rng.range(60, WORLD_W - 60);
    const y = rng.range(60, WORLD_H - 60);
    let ok = true;
    for (const p of placed) {
      const dx = p.x - x;
      const dy = p.y - y;
      if (dx * dx + dy * dy < minGap * minGap) { ok = false; break; }
    }
    if (!ok) continue;
    const node = { x, y };
    out.push(node);
    placed.push(node);
  }
  return out;
}

export function generateWorld(seed) {
  const rng = makeRng(seed);
  const placed = [];
  const ponds = [];
  for (let i = 0; i < POND_COUNT; i++) {
    const pond = {
      id: nextId++, kind: 'pond',
      x: rng.range(260, WORLD_W - 260),
      y: rng.range(220, WORLD_H - 220),
      r: rng.range(70, 120),
    };
    ponds.push(pond);
    placed.push({ x: pond.x, y: pond.y });
  }
  const trees = scatter(rng, TREE_COUNT, 54, placed).map((p) => ({
    id: nextId++, kind: 'tree', x: p.x, y: p.y,
    r: 16, hp: 4, maxHp: 4, sway: rng.range(0, Math.PI * 2), shade: rng.range(0.85, 1.1),
  }));
  const rocks = scatter(rng, ROCK_COUNT, 48, placed).map((p) => ({
    id: nextId++, kind: 'rock', x: p.x, y: p.y,
    r: 15, hp: 4, maxHp: 4, seed: rng.range(0, 100),
  }));
  const bushes = scatter(rng, BUSH_COUNT, 44, placed).map((p) => ({
    id: nextId++, kind: 'bush', x: p.x, y: p.y,
    r: 13, berries: rng.int(2, 4), regrow: 0, seed: rng.range(0, 100),
  }));
  const tufts = [];
  for (let i = 0; i < 260; i++) {
    tufts.push({ x: rng.range(10, WORLD_W - 10), y: rng.range(10, WORLD_H - 10), s: rng.range(0.6, 1.4) });
  }
  return {
    seed,
    ponds,
    trees,
    rocks,
    bushes,
    tufts,
    campfires: [],
    walls: [],
    pickups: [],
  };
}

export function nearestNode(world, x, y, range) {
  let best = null;
  let bestD = range;
  const lists = [world.trees, world.rocks, world.bushes];
  for (const list of lists) {
    for (const n of list) {
      if (n.kind === 'bush' && n.berries <= 0) continue;
      const d = Math.hypot(n.x - x, n.y - y) - n.r;
      if (d < bestD) { bestD = d; best = n; }
    }
  }
  return best;
}

export function addCampfire(world, x, y) {
  const fire = { id: nextId++, kind: 'campfire', x, y, r: 16, fuel: 180, flicker: Math.random() * 10 };
  world.campfires.push(fire);
  return fire;
}

export function addWall(world, x, y, angle) {
  const wall = { id: nextId++, kind: 'wall', x, y, angle, hp: 40, len: 44 };
  world.walls.push(wall);
  return wall;
}

export function addPickup(world, x, y, item, count) {
  const p = { id: nextId++, kind: 'pickup', x, y, item, count, bob: Math.random() * Math.PI * 2 };
  world.pickups.push(p);
  return p;
}

export function nearCampfire(world, x, y, range) {
  for (const f of world.campfires) {
    if (Math.hypot(f.x - x, f.y - y) <= range) return f;
  }
  return null;
}

export function insidePond(world, x, y) {
  for (const p of world.ponds) {
    if (Math.hypot(p.x - x, p.y - y) < p.r) return true;
  }
  return false;
}
