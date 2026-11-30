// All drawing: the island, creatures, day/night light, weather, the HUD
// (health, hunger, stamina, clock, hotbar, minimap) and the menu screens.

import {
  VIEW_W, VIEW_H, WORLD_W, WORLD_H, MAX_HEALTH, MAX_HUNGER, MAX_STAMINA,
  CAMPFIRE_LIGHT, TORCH_LIGHT, COST_CAMPFIRE, COST_TORCH, COST_WALL,
} from './config.js';
import { clamp } from './random.js';
import { HOTBAR, costText } from './crafting.js';

export function darknessAt(t) {
  // t is the cycle fraction 0..1; returns 0 (full day) .. 0.78 (deep night)
  if (t < 0.5) return 0;
  if (t < 0.62) return (t - 0.5) / 0.12 * 0.78;
  if (t < 0.92) return 0.78;
  return 0.78 * (1 - (t - 0.92) / 0.08);
}

export function phaseName(t) {
  if (t < 0.5) return 'Day';
  if (t < 0.62) return 'Dusk';
  if (t < 0.92) return 'Night';
  return 'Dawn';
}

function drawGround(ctx, world, camX, camY, time) {
  ctx.fillStyle = '#3f6b35';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = 'rgba(255,255,255,0.04)';
  const tile = 80;
  const ox = -((camX % tile) + tile) % tile;
  const oy = -((camY % tile) + tile) % tile;
  for (let x = ox; x < VIEW_W; x += tile) {
    for (let y = oy; y < VIEW_H; y += tile) {
      if ((((x + camX) / tile) + ((y + camY) / tile)) % 2 === 0) ctx.fillRect(x, y, tile, tile);
    }
  }
  ctx.fillStyle = '#4c7a3e';
  for (const g of world.tufts) {
    const sx = g.x - camX;
    const sy = g.y - camY;
    if (sx < -20 || sy < -20 || sx > VIEW_W + 20 || sy > VIEW_H + 20) continue;
    ctx.fillRect(sx, sy, 3 * g.s, 7 * g.s);
    ctx.fillRect(sx + 4 * g.s, sy + 2, 3 * g.s, 5 * g.s);
  }
  for (const p of world.ponds) {
    const sx = p.x - camX;
    const sy = p.y - camY;
    if (sx < -p.r * 2 || sy < -p.r * 2 || sx > VIEW_W + p.r * 2 || sy > VIEW_H + p.r * 2) continue;
    ctx.fillStyle = '#2e6f9e';
    ctx.beginPath();
    ctx.ellipse(sx, sy, p.r, p.r * 0.72, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    ctx.beginPath();
    ctx.ellipse(sx - p.r * 0.25, sy - p.r * 0.2, p.r * 0.4, p.r * 0.2, -0.4, 0, Math.PI * 2);
    ctx.fill();
    void time;
  }
}

function drawTree(ctx, n, sx, sy, time) {
  const sway = Math.sin(time * 1.2 + n.sway) * 2;
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.beginPath(); ctx.ellipse(sx, sy + 12, 20, 7, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#6b4423';
  ctx.fillRect(sx - 4, sy - 4, 8, 18);
  const greens = ['#2e5d2a', '#356b2f', '#3f7a36'];
  for (let i = 0; i < 3; i++) {
    ctx.fillStyle = greens[i];
    ctx.beginPath();
    ctx.arc(sx + sway * (i + 1) * 0.5, sy - 12 - i * 9, 20 - i * 4, 0, Math.PI * 2);
    ctx.fill();
  }
  if (n.hp < n.maxHp) drawPips(ctx, sx, sy - 46, n.hp, n.maxHp, '#a9713f');
}

function drawRock(ctx, n, sx, sy) {
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.beginPath(); ctx.ellipse(sx, sy + 10, 18, 6, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#8b949d';
  ctx.beginPath();
  ctx.moveTo(sx - 16, sy + 10);
  ctx.lineTo(sx - 10, sy - 8);
  ctx.lineTo(sx + 2, sy - 14);
  ctx.lineTo(sx + 14, sy - 4);
  ctx.lineTo(sx + 16, sy + 10);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#a7b0b8';
  ctx.beginPath();
  ctx.moveTo(sx - 10, sy - 8); ctx.lineTo(sx + 2, sy - 14); ctx.lineTo(sx + 6, sy - 2); ctx.lineTo(sx - 4, sy);
  ctx.closePath(); ctx.fill();
  if (n.hp < n.maxHp) drawPips(ctx, sx, sy - 26, n.hp, n.maxHp, '#9aa3ab');
}

function drawBush(ctx, n, sx, sy) {
  ctx.fillStyle = 'rgba(0,0,0,0.2)';
  ctx.beginPath(); ctx.ellipse(sx, sy + 8, 15, 5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#2f6b33';
  ctx.beginPath(); ctx.arc(sx, sy, 14, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#3a7d3f';
  ctx.beginPath(); ctx.arc(sx - 5, sy - 4, 9, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e0527a';
  const spots = [[-6, -2], [5, -6], [0, 5], [8, 3]];
  for (let i = 0; i < n.berries && i < spots.length; i++) {
    ctx.beginPath(); ctx.arc(sx + spots[i][0], sy + spots[i][1], 3, 0, Math.PI * 2); ctx.fill();
  }
}

function drawPips(ctx, x, y, hp, maxHp, color) {
  ctx.fillStyle = 'rgba(0,0,0,0.5)';
  ctx.fillRect(x - maxHp * 5, y, maxHp * 10, 5);
  ctx.fillStyle = color;
  ctx.fillRect(x - maxHp * 5, y, hp * 10, 5);
}

function drawCampfire(ctx, f, sx, sy, time) {
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath(); ctx.ellipse(sx, sy + 8, 18, 6, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#7d858d';
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    ctx.beginPath(); ctx.arc(sx + Math.cos(a) * 13, sy + Math.sin(a) * 8, 4.5, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = '#6b4423';
  ctx.save(); ctx.translate(sx, sy); ctx.rotate(0.5); ctx.fillRect(-11, -2.5, 22, 5); ctx.restore();
  ctx.save(); ctx.translate(sx, sy); ctx.rotate(-0.5); ctx.fillRect(-11, -2.5, 22, 5); ctx.restore();
  const fl = 1 + Math.sin(time * 11 + f.flicker) * 0.18;
  ctx.fillStyle = '#e8862e';
  ctx.beginPath(); ctx.ellipse(sx, sy - 8 * fl, 7, 11 * fl, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#f7c948';
  ctx.beginPath(); ctx.ellipse(sx, sy - 6 * fl, 4, 7 * fl, 0, 0, Math.PI * 2); ctx.fill();
}

function drawWall(ctx, w, sx, sy) {
  ctx.save();
  ctx.translate(sx, sy);
  ctx.rotate(w.angle);
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.fillRect(-w.len / 2, 3, w.len, 7);
  ctx.fillStyle = '#8a5a2b';
  ctx.fillRect(-w.len / 2, -5, w.len, 10);
  ctx.fillStyle = '#a9713f';
  for (let i = 0; i < 4; i++) ctx.fillRect(-w.len / 2 + 3 + i * 11, -5, 3, 10);
  ctx.restore();
}

function drawPlayer(ctx, p, sx, sy, time) {
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath(); ctx.ellipse(sx, sy + 12, 13, 5, 0, 0, Math.PI * 2); ctx.fill();
  const bob = Math.abs(Math.sin(p.stepPhase)) * 2;
  // legs
  ctx.fillStyle = '#4a3b2a';
  const legSwing = Math.sin(p.stepPhase) * 5;
  ctx.fillRect(sx - 7, sy + 4 - bob, 5, 9 + legSwing * 0.3);
  ctx.fillRect(sx + 2, sy + 4 - bob, 5, 9 - legSwing * 0.3);
  // body (ember cloak)
  ctx.fillStyle = p.hurtFlash > 0.3 ? '#c94f4f' : '#b5532a';
  ctx.beginPath(); ctx.ellipse(sx, sy - 2 - bob, 11, 12, 0, 0, Math.PI * 2); ctx.fill();
  // head
  ctx.fillStyle = '#e8b98a';
  ctx.beginPath(); ctx.arc(sx, sy - 15 - bob, 7.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#5d3a1a';
  ctx.beginPath(); ctx.arc(sx, sy - 17 - bob, 7.5, Math.PI, Math.PI * 2); ctx.fill();
  // axe toward aim, swings when gathering or fighting
  const swingA = p.angle + (p.swing > 0 ? Math.sin(p.swing * Math.PI) * 1.4 - 0.7 : 0.35);
  const hx = sx + Math.cos(swingA) * 16;
  const hy = sy - 4 - bob + Math.sin(swingA) * 16;
  ctx.strokeStyle = '#7a4a21';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(sx + Math.cos(swingA) * 6, sy - 4 - bob + Math.sin(swingA) * 6); ctx.lineTo(hx, hy); ctx.stroke();
  ctx.fillStyle = '#c7ccd1';
  ctx.save(); ctx.translate(hx, hy); ctx.rotate(swingA);
  ctx.beginPath(); ctx.moveTo(0, -6); ctx.lineTo(8, -2); ctx.lineTo(8, 5); ctx.lineTo(0, 4); ctx.closePath(); ctx.fill();
  ctx.restore();
  if (p.torchTime > 0) {
    const tx = sx - Math.cos(p.angle) * 12;
    const ty = sy - 8 - bob - Math.sin(p.angle) * 12;
    ctx.strokeStyle = '#7a4a21'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(sx, sy - 4 - bob); ctx.lineTo(tx, ty); ctx.stroke();
    ctx.fillStyle = '#f7c948';
    ctx.beginPath(); ctx.ellipse(tx, ty - 5, 4, 7 + Math.sin(time * 12) * 1.5, 0, 0, Math.PI * 2); ctx.fill();
  }
}

function drawWolf(ctx, w, sx, sy) {
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath(); ctx.ellipse(sx, sy + 9, 15, 5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.save();
  ctx.translate(sx, sy);
  ctx.rotate(w.angle);
  const body = w.flash > 0.3 ? '#e8e8e8' : '#5a5f66';
  const dark = w.flash > 0.3 ? '#c9c9c9' : '#43484f';
  // tail
  ctx.fillStyle = dark;
  ctx.save(); ctx.translate(-14, 0); ctx.rotate(Math.sin(w.phase * 0.7) * 0.3); ctx.fillRect(-9, -2.5, 10, 5); ctx.restore();
  // legs
  ctx.fillStyle = dark;
  const lp = Math.sin(w.phase) * 4;
  ctx.fillRect(-10 + lp * 0.4, 5, 4, 7);
  ctx.fillRect(6 - lp * 0.4, 5, 4, 7);
  // body
  ctx.fillStyle = body;
  ctx.beginPath(); ctx.ellipse(0, 0, 16, 9, 0, 0, Math.PI * 2); ctx.fill();
  // head + snout + ears
  ctx.beginPath(); ctx.arc(15, 0, 8, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = dark;
  ctx.beginPath(); ctx.moveTo(20, -3); ctx.lineTo(29, 0); ctx.lineTo(20, 3); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(10, -6); ctx.lineTo(13, -13); ctx.lineTo(16, -6); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(10, 6); ctx.lineTo(13, 13); ctx.lineTo(16, 6); ctx.closePath(); ctx.fill();
  // glowing eyes at night
  ctx.fillStyle = '#ffd23e';
  ctx.beginPath(); ctx.arc(18, -3.5, 1.8, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(18, 3.5, 1.8, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  if (w.hp < w.maxHp) drawPips(ctx, sx, sy - 26, Math.ceil(w.hp / 6), 5, '#d84a6b');
}

function drawLightMask(ctx, lights, darkness) {
  if (darkness <= 0.01) return;
  ctx.save();
  ctx.fillStyle = 'rgba(8,12,34,' + darkness.toFixed(3) + ')';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.globalCompositeOperation = 'destination-out';
  for (const l of lights) {
    const g = ctx.createRadialGradient(l.x, l.y, 8, l.x, l.y, l.r);
    g.addColorStop(0, 'rgba(0,0,0,0.95)');
    g.addColorStop(0.55, 'rgba(0,0,0,0.55)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(l.x, l.y, l.r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

function bar(ctx, x, y, w, h, frac, color, label, valueText) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(x - 2, y - 2, w + 4, h + 4);
  ctx.fillStyle = '#2b2b2b';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w * clamp(frac, 0, 1), h);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(label, x + 4, y + h - 3);
  ctx.textAlign = 'right';
  ctx.fillText(valueText, x + w - 4, y + h - 3);
  ctx.textAlign = 'left';
}

function drawHud(ctx, state) {
  const { player, inventory, clock, weather } = state;
  // status bars, top left
  bar(ctx, 16, 14, 220, 16, player.health / MAX_HEALTH, '#d64545', 'Health', Math.ceil(player.health) + '');
  bar(ctx, 16, 38, 220, 16, player.hunger / MAX_HUNGER, '#e8862e', 'Hunger', Math.ceil(player.hunger) + '');
  bar(ctx, 16, 62, 220, 16, player.stamina / MAX_STAMINA, '#57b24a', 'Stamina', Math.ceil(player.stamina) + '');
  // day clock, top centre
  const day = Math.floor(clock.days) + 1;
  const t = clock.t;
  const phase = phaseName(t);
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(VIEW_W / 2 - 130, 10, 260, 44);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 17px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('Day ' + day + '  ·  ' + phase, VIEW_W / 2, 30);
  ctx.font = '12px system-ui, sans-serif';
  const score = Math.floor(clock.days) * 100 + player.gathered;
  ctx.fillText('Score ' + score + '  ·  gathered ' + player.gathered + '  ·  wolves ' + player.kills, VIEW_W / 2, 48);
  // sun / moon dial
  const dialX = VIEW_W / 2 + 96;
  const dialY = 32;
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.arc(dialX, dialY, 13, 0, Math.PI * 2); ctx.stroke();
  const sunA = t * Math.PI * 2 - Math.PI / 2;
  ctx.fillStyle = '#f7c948';
  ctx.beginPath(); ctx.arc(dialX + Math.cos(sunA) * 10, dialY + Math.sin(sunA) * 10, 4.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#dfe6f2';
  ctx.beginPath(); ctx.arc(dialX - Math.cos(sunA) * 10, dialY - Math.sin(sunA) * 10, 3.5, 0, Math.PI * 2); ctx.fill();
  // weather + hint, top right
  ctx.textAlign = 'right';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(weather.raining ? 'Rain — you are slowed' : 'Clear skies', VIEW_W - 16, 28);
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.fillText('H help · C campfire · T torch · B wall', VIEW_W - 16, 46);
  ctx.textAlign = 'left';
  // hotbar, bottom centre
  const slotW = 86;
  const slotH = 58;
  const totalW = HOTBAR.length * slotW + (HOTBAR.length - 1) * 8;
  let hx = (VIEW_W - totalW) / 2;
  const hy = VIEW_H - slotH - 12;
  ctx.font = 'bold 12px system-ui, sans-serif';
  for (const slot of HOTBAR) {
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    ctx.fillRect(hx, hy, slotW, slotH);
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(hx, hy, slotW, slotH);
    ctx.fillStyle = slot.color;
    ctx.beginPath(); ctx.arc(hx + 16, hy + 18, 8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.fillText(slot.label, hx + 29, hy + 23);
    ctx.font = 'bold 17px system-ui, sans-serif';
    ctx.fillText('x' + (inventory[slot.key] || 0), hx + 10, hy + 48);
    hx += slotW + 8;
  }
  // meals + craft costs, bottom left
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(12, VIEW_H - 92, 300, 80);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillText('Cooked meals: x' + inventory.meal + '  (R eat, V cook at fire)', 20, VIEW_H - 72);
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillText('Craft: campfire ' + costText(COST_CAMPFIRE) + ' · torch ' + costText(COST_TORCH), 20, VIEW_H - 52);
  ctx.fillText('Wall ' + costText(COST_WALL) + ' · F place fire · G light torch · Q eat berry', 20, VIEW_H - 34);
  // minimap, bottom right
  const mmW = 168;
  const mmH = 112;
  const mmX = VIEW_W - mmW - 14;
  const mmY = VIEW_H - mmH - 14;
  ctx.fillStyle = 'rgba(20,40,20,0.75)';
  ctx.fillRect(mmX, mmY, mmW, mmH);
  ctx.strokeStyle = 'rgba(255,255,255,0.4)';
  ctx.strokeRect(mmX, mmY, mmW, mmH);
  const sx = mmW / WORLD_W;
  const sy = mmH / WORLD_H;
  ctx.fillStyle = '#2e6f9e';
  for (const p of state.world.ponds) { ctx.beginPath(); ctx.arc(mmX + p.x * sx, mmY + p.y * sy, Math.max(3, p.r * sx), 0, Math.PI * 2); ctx.fill(); }
  ctx.fillStyle = '#e8862e';
  for (const f of state.world.campfires) { ctx.beginPath(); ctx.arc(mmX + f.x * sx, mmY + f.y * sy, 3.5, 0, Math.PI * 2); ctx.fill(); }
  ctx.fillStyle = '#ff4d4d';
  for (const w of state.wolves) { ctx.beginPath(); ctx.arc(mmX + w.x * sx, mmY + w.y * sy, 3, 0, Math.PI * 2); ctx.fill(); }
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(mmX + player.x * sx, mmY + player.y * sy, 4, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#000000';
  ctx.beginPath(); ctx.arc(mmX + player.x * sx, mmY + player.y * sy, 4, 0, Math.PI * 2); ctx.stroke();
}

function drawRain(ctx, time, rngLike) {
  ctx.strokeStyle = 'rgba(180,210,255,0.5)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  for (let i = 0; i < 110; i++) {
    const x = ((i * 137.5 + time * 260) % (VIEW_W + 40)) - 20;
    const y = ((i * 89.3 + time * 520) % (VIEW_H + 40)) - 20;
    ctx.moveTo(x, y);
    ctx.lineTo(x - 4, y + 13);
  }
  ctx.stroke();
  void rngLike;
}

function drawTitle(ctx, state) {
  ctx.fillStyle = '#14261a';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = '#1d3a24';
  for (let i = 0; i < 40; i++) {
    const x = (i * 173) % VIEW_W;
    const y = (i * 211) % VIEW_H;
    ctx.beginPath(); ctx.arc(x, y, 26, 0, Math.PI * 2); ctx.fill();
  }
  ctx.textAlign = 'center';
  ctx.fillStyle = '#f7c948';
  ctx.font = 'bold 64px system-ui, sans-serif';
  ctx.fillText('Emberfall Wilds', VIEW_W / 2, 200);
  ctx.fillStyle = '#ffffff';
  ctx.font = '20px system-ui, sans-serif';
  ctx.fillText('Gather by day. Build before dark. Survive the wolves at night.', VIEW_W / 2, 244);
  ctx.font = '16px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  const lines = [
    'WASD / arrows move · mouse aims · click or E gathers · Space or click swings the axe',
    'C craft campfire kit (3 wood + 2 stone) · F place it · T craft torch · G light it · B build wall',
    'Q eat berries · V cook at a campfire · R eat a cooked meal · Shift sprint · H help',
  ];
  lines.forEach((l, i) => ctx.fillText(l, VIEW_W / 2, 300 + i * 26));
  ctx.fillStyle = '#e8862e';
  ctx.fillRect(VIEW_W / 2 - 175, 420, 350, 54);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillText('Click or press Enter to start', VIEW_W / 2, 455);
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.7)';
  ctx.fillText('Seed ' + state.world.seed + ' · every island is grown from its seed', VIEW_W / 2, 510);
  ctx.textAlign = 'left';
}

function drawGameOver(ctx, state) {
  ctx.fillStyle = 'rgba(10,8,8,0.82)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#e05252';
  ctx.font = 'bold 56px system-ui, sans-serif';
  ctx.fillText('The wilds took you', VIEW_W / 2, 260);
  ctx.fillStyle = '#ffffff';
  ctx.font = '20px system-ui, sans-serif';
  const days = Math.floor(state.clock.days);
  ctx.fillText('You survived ' + days + ' day' + (days === 1 ? '' : 's') + ' · gathered ' + state.player.gathered + ' · wolves felled ' + state.player.kills, VIEW_W / 2, 310);
  ctx.fillText('Final score: ' + (days * 100 + state.player.gathered), VIEW_W / 2, 344);
  ctx.fillStyle = '#e8862e';
  ctx.fillRect(VIEW_W / 2 - 130, 400, 260, 54);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillText('Press Enter to try again', VIEW_W / 2, 435);
  ctx.textAlign = 'left';
}

function drawHelp(ctx) {
  ctx.fillStyle = 'rgba(0,0,0,0.72)';
  ctx.fillRect(VIEW_W / 2 - 330, 120, 660, 440);
  ctx.strokeStyle = 'rgba(255,255,255,0.4)';
  ctx.strokeRect(VIEW_W / 2 - 330, 120, 660, 440);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('How to survive', VIEW_W / 2, 158);
  ctx.textAlign = 'left';
  ctx.font = '15px system-ui, sans-serif';
  const lines = [
    'Move with WASD or arrow keys. Aim with the mouse. Hold Shift to sprint.',
    'Walk to a tree, rock or berry bush and click (or press E) to gather.',
    'Trees give wood and fiber. Rocks give stone. Bushes give berries.',
    'Hunger falls all day. Eat berries with Q, or cook them at a campfire',
    'with V for a meal worth far more (R to eat it). Starving costs health.',
    'Press C to craft a campfire kit (3 wood + 2 stone), F to place it.',
    'Press T to craft a torch (1 wood + 1 fiber), G to light it for light.',
    'Press B to build a wooden wall at the mouse (2 wood).',
    'At dusk wolves come out. Fight with Space or clicks, or stay inside',
    'campfire light — wolves will not cross the glow. Rain slows you down.',
    'Score = 100 per day survived + everything you gather. Press H to close.',
  ];
  lines.forEach((l, i) => ctx.fillText(l, VIEW_W / 2 - 300, 196 + i * 26));
}

export function renderGame(ctx, state) {
  const { world, player, wolves, clock, weather, floaters, time } = state;
  if (state.screen === 'title') { drawTitle(ctx, state); return; }
  const camX = clamp(player.x - VIEW_W / 2, 0, Math.max(0, WORLD_W - VIEW_W));
  const camY = clamp(player.y - VIEW_H / 2, 0, Math.max(0, WORLD_H - VIEW_H));
  state.camX = camX;
  state.camY = camY;
  drawGround(ctx, world, camX, camY, time);
  const drawables = [];
  for (const n of world.bushes) drawables.push({ y: n.y, draw: () => drawBush(ctx, n, n.x - camX, n.y - camY) });
  for (const n of world.rocks) drawables.push({ y: n.y, draw: () => drawRock(ctx, n, n.x - camX, n.y - camY) });
  for (const w of world.walls) drawables.push({ y: w.y, draw: () => drawWall(ctx, w, w.x - camX, w.y - camY) });
  for (const f of world.campfires) drawables.push({ y: f.y, draw: () => drawCampfire(ctx, f, f.x - camX, f.y - camY, time) });
  for (const n of world.trees) drawables.push({ y: n.y, draw: () => drawTree(ctx, n, n.x - camX, n.y - camY, time) });
  for (const w of wolves) drawables.push({ y: w.y, draw: () => drawWolf(ctx, w, w.x - camX, w.y - camY) });
  drawables.push({ y: player.y, draw: () => drawPlayer(ctx, player, player.x - camX, player.y - camY, time) });
  drawables.sort((a, b) => a.y - b.y);
  for (const d of drawables) d.draw();
  // floating gain text
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.textAlign = 'center';
  for (const f of floaters) {
    ctx.fillStyle = 'rgba(255,255,255,' + clamp(f.life, 0, 1).toFixed(2) + ')';
    ctx.fillText(f.text, f.x - camX, f.y - camY - (1 - f.life) * 18);
  }
  ctx.textAlign = 'left';
  // night darkness with holes cut for campfires and the torch
  const darkness = darknessAt(clock.t);
  if (darkness > 0.01) {
    const off = renderGame._night || (renderGame._night = document.createElement('canvas'));
    off.width = VIEW_W; off.height = VIEW_H;
    const octx = off.getContext('2d');
    octx.clearRect(0, 0, VIEW_W, VIEW_H);
    const lights = [];
    for (const f of world.campfires) lights.push({ x: f.x - camX, y: f.y - camY, r: CAMPFIRE_LIGHT });
    if (player.torchTime > 0) lights.push({ x: player.x - camX, y: player.y - camY, r: TORCH_LIGHT });
    lights.push({ x: player.x - camX, y: player.y - camY, r: 64 });
    drawLightMask(octx, lights, darkness);
    ctx.drawImage(off, 0, 0);
    // warm glow over fires
    for (const f of world.campfires) {
      const gx = f.x - camX;
      const gy = f.y - camY;
      const g = ctx.createRadialGradient(gx, gy, 6, gx, gy, CAMPFIRE_LIGHT);
      g.addColorStop(0, 'rgba(255,170,60,0.22)');
      g.addColorStop(1, 'rgba(255,170,60,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(gx, gy, CAMPFIRE_LIGHT, 0, Math.PI * 2); ctx.fill();
    }
  }
  if (weather.raining) drawRain(ctx, time, null);
  if (player.hurtFlash > 0) {
    ctx.fillStyle = 'rgba(200,30,30,' + (player.hurtFlash * 0.22).toFixed(3) + ')';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }
  drawHud(ctx, state);
  if (state.showHelp) drawHelp(ctx);
  if (state.screen === 'gameover') drawGameOver(ctx, state);
  // crosshair at the mouse
  ctx.strokeStyle = 'rgba(255,255,255,0.8)';
  ctx.lineWidth = 1.5;
  const mx = state.input.mouseX;
  const my = state.input.mouseY;
  ctx.beginPath();
  ctx.moveTo(mx - 8, my); ctx.lineTo(mx - 3, my);
  ctx.moveTo(mx + 3, my); ctx.lineTo(mx + 8, my);
  ctx.moveTo(mx, my - 8); ctx.lineTo(mx, my - 3);
  ctx.moveTo(mx, my + 3); ctx.lineTo(mx, my + 8);
  ctx.stroke();
}
