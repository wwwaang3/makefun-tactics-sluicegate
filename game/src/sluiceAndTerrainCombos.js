/**
 * Interactive brass sluice gates, canal flooding currents, conducted water shock chains, and oil ignition.
 */

import { getTile, getUnitAt, pushCombatLog } from './gameStateStore.js';

export function getConnectedWaterTiles(state, startX, startY) {
  const start = getTile(state, startX, startY);
  if (!start || start.terrain !== 'water') return [];
  const visited = new Set([`${startX},${startY}`]);
  const queue = [{ x: startX, y: startY }];
  const list = [];
  while (queue.length > 0) {
    const cur = queue.shift();
    list.push(getTile(state, cur.x, cur.y));
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = cur.x + dx;
      const ny = cur.y + dy;
      const key = `${nx},${ny}`;
      if (visited.has(key)) continue;
      const t = getTile(state, nx, ny);
      if (t && t.terrain === 'water') {
        visited.add(key);
        queue.push({ x: nx, y: ny });
      }
    }
  }
  return list;
}

export function toggleSluiceFloodgate(state, gateX, gateY) {
  const gateTile = getTile(state, gateX, gateY);
  if (!gateTile || gateTile.terrain !== 'gate') return null;

  gateTile.gateOpen = true;
  state.metrics.sluicesOpened += 1;

  const flooded = [];
  const pushed = [];
  const visited = new Set([`${gateX},${gateY}`]);
  const queue = [{ x: gateX, y: gateY, dirX: 0, dirY: 1 }];

  while (queue.length > 0) {
    const cur = queue.shift();
    for (const [dx, dy] of [[0, 1], [1, 0], [-1, 0], [0, -1]]) {
      const nx = cur.x + dx;
      const ny = cur.y + dy;
      const key = `${nx},${ny}`;
      if (visited.has(key)) continue;
      const nt = getTile(state, nx, ny);
      if (!nt) continue;
      if (nt.terrain === 'dry_canal') {
        visited.add(key);
        nt.terrain = 'water';
        nt.fire = false;
        nt.oil = false;
        flooded.push({ x: nx, y: ny, dirX: dx, dirY: dy });
        queue.push({ x: nx, y: ny, dirX: dx, dirY: dy });
      }
    }
  }

  // Current surge pushes lighter units at most 1 tile along the channel flow
  const alreadyPushed = new Set();
  for (const cell of flooded) {
    const occ = getUnitAt(state, cell.x, cell.y);
    if (!occ || occ.heavy || alreadyPushed.has(occ.id)) continue;
    const pushX = cell.x + cell.dirX;
    const pushY = cell.y + cell.dirY;
    const dest = getTile(state, pushX, pushY);
    if (dest && !['half', 'full', 'gate', 'oil_cask', 'lava'].includes(dest.terrain) && !getUnitAt(state, pushX, pushY)) {
      occ.x = pushX;
      occ.y = pushY;
      alreadyPushed.add(occ.id);
      pushed.push({ unit: occ, fromX: cell.x, fromY: cell.y, toX: pushX, toY: pushY });
    }
  }

  pushCombatLog(
    state,
    `Sluicegate opened! Flooded ${flooded.length} canal tiles${pushed.length ? `, swept ${pushed.length} unit(s)` : ''}.`,
    'combo',
  );
  return { gateX, gateY, flooded, pushed };
}

export function propagateConductedShock(state, originX, originY, bonusDamage = 5, attackerSide = 'hero') {
  const wetTiles = getConnectedWaterTiles(state, originX, originY);
  if (wetTiles.length === 0) return { hits: [], tiles: [] };

  const hits = [];
  for (const tile of wetTiles) {
    if (tile.x === originX && tile.y === originY) continue;
    const occ = getUnitAt(state, tile.x, tile.y);
    if (!occ || occ.side === attackerSide) continue;
    let dmg = bonusDamage;
    if (occ.shield > 0) {
      const absorbed = Math.min(occ.shield, dmg);
      occ.shield -= absorbed;
      dmg -= absorbed;
    }
    occ.hp = Math.max(0, occ.hp - dmg);
    state.metrics.comboDamage += bonusDamage;
    if (occ.hp <= 0) {
      occ.alive = false;
      state.metrics.kills += 1;
    }
    hits.push({ unit: occ, x: tile.x, y: tile.y, damage: bonusDamage, killed: !occ.alive });
  }
  return { hits, tiles: wetTiles };
}

export function igniteOilZone(state, originX, originY) {
  const origin = getTile(state, originX, originY);
  if (!origin) return { ignited: [], hits: [] };
  const ignited = [];
  const hits = [];
  const queue = [{ x: originX, y: originY }];
  const seen = new Set([`${originX},${originY}`]);

  while (queue.length > 0) {
    const cur = queue.shift();
    const tile = getTile(state, cur.x, cur.y);
    if (!tile) continue;
    if (tile.terrain === 'oil_cask') tile.terrain = 'stone';
    tile.oil = false;
    if (tile.terrain !== 'water') tile.fire = true;
    ignited.push({ x: cur.x, y: cur.y });

    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = cur.x + dx;
      const ny = cur.y + dy;
      const key = `${nx},${ny}`;
      if (seen.has(key)) continue;
      const nt = getTile(state, nx, ny);
      if (nt && (nt.oil || nt.terrain === 'oil' || nt.terrain === 'oil_cask')) {
        seen.add(key);
        queue.push({ x: nx, y: ny });
      }
    }
  }

  for (const pos of ignited) {
    const occ = getUnitAt(state, pos.x, pos.y);
    if (occ) {
      const dmg = 5;
      occ.hp = Math.max(0, occ.hp - dmg);
      state.metrics.comboDamage += dmg;
      if (occ.hp <= 0) {
        occ.alive = false;
        if (occ.side === 'enemy') state.metrics.kills += 1;
        else state.metrics.casualties += 1;
      }
      hits.push({ unit: occ, x: pos.x, y: pos.y, damage: dmg, killed: !occ.alive });
    }
  }
  return { ignited, hits };
}
