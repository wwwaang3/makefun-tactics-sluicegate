/**
 * Grid pathfinding, shortest path reconstruction, and ability target tile filtering.
 */

import { getTile, getUnitAt } from './gameStateStore.js';
import { ABILITY_CATALOG } from './unitRosterAndClasses.js';
import { traceLineOfSight } from './lineOfSightAndCover.js';

const IMPASSABLE = new Set(['half', 'full', 'gate', 'oil_cask', 'lava']);

export function isTileWalkable(state, x, y, ignoreUnitId = null) {
  const tile = getTile(state, x, y);
  if (!tile) return false;
  if (IMPASSABLE.has(tile.terrain)) return false;
  const occ = getUnitAt(state, x, y);
  if (occ && occ.id !== ignoreUnitId) return false;
  return true;
}

export function computeReachableTiles(state, unit) {
  const maxMove = Math.max(0, unit.moveRange - (unit.rooted > 0 ? 2 : 0));
  const distMap = new Map();
  const parentMap = new Map();
  const startKey = `${unit.x},${unit.y}`;
  distMap.set(startKey, 0);
  const queue = [{ x: unit.x, y: unit.y, cost: 0 }];

  while (queue.length > 0) {
    queue.sort((a, b) => a.cost - b.cost);
    const cur = queue.shift();
    const curTile = getTile(state, cur.x, cur.y);
    if (!curTile) continue;

    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = cur.x + dx;
      const ny = cur.y + dy;
      const nTile = getTile(state, nx, ny);
      if (!nTile || IMPASSABLE.has(nTile.terrain)) continue;
      if (Math.abs(nTile.h - curTile.h) > 1) continue;

      const occ = getUnitAt(state, nx, ny);
      if (occ && occ.side !== unit.side) continue;

      const stepCost = 1;
      const nextCost = cur.cost + stepCost;
      if (nextCost > maxMove) continue;

      const nKey = `${nx},${ny}`;
      const prevBest = distMap.get(nKey);
      if (prevBest === undefined || nextCost < prevBest) {
        distMap.set(nKey, nextCost);
        parentMap.set(nKey, `${cur.x},${cur.y}`);
        queue.push({ x: nx, y: ny, cost: nextCost });
      }
    }
  }

  const reachable = [];
  for (const [key, cost] of distMap.entries()) {
    if (key === startKey) continue;
    const [xStr, yStr] = key.split(',');
    const x = Number(xStr);
    const y = Number(yStr);
    if (getUnitAt(state, x, y)) continue;
    reachable.push({ x, y, cost });
  }
  return { reachable, parentMap, distMap };
}

export function findShortestGridPath(state, unit, destX, destY) {
  const { parentMap, distMap } = computeReachableTiles(state, unit);
  const destKey = `${destX},${destY}`;
  if (!distMap.has(destKey) || getUnitAt(state, destX, destY)) return [];

  const path = [];
  let curKey = destKey;
  const startKey = `${unit.x},${unit.y}`;
  while (curKey && curKey !== startKey) {
    const [xStr, yStr] = curKey.split(',');
    path.unshift({ x: Number(xStr), y: Number(yStr) });
    curKey = parentMap.get(curKey);
  }
  return path;
}

export function getAbilityTargetTiles(state, unit, abilityId) {
  const ab = ABILITY_CATALOG[abilityId];
  if (!ab) return [];
  const targets = [];

  for (let y = 0; y < state.rows; y++) {
    for (let x = 0; x < state.cols; x++) {
      const dist = Math.abs(x - unit.x) + Math.abs(y - unit.y);
      if (dist < ab.minRange || dist > ab.maxRange) continue;
      const tile = getTile(state, x, y);
      if (!tile) continue;

      if (ab.targetSide === 'self') {
        if (x === unit.x && y === unit.y) targets.push({ x, y, kind: 'self' });
        continue;
      }

      if (ab.targetSide === 'tile') {
        if (!IMPASSABLE.has(tile.terrain) && !getUnitAt(state, x, y)) {
          targets.push({ x, y, kind: 'tile' });
        }
        continue;
      }

      const occ = getUnitAt(state, x, y);
      if (ab.targetSide === 'ally') {
        if (occ && occ.side === unit.side) {
          targets.push({ x, y, kind: 'ally', unit: occ });
        } else if (abilityId === 'wrench_overclock' && tile.terrain === 'gate') {
          targets.push({ x, y, kind: 'gate' });
        }
        continue;
      }

      if (!ab.arc && !traceLineOfSight(state, unit.x, unit.y, x, y)) continue;

      if (occ && occ.side !== unit.side) {
        targets.push({ x, y, kind: 'enemy', unit: occ });
      } else if (tile.terrain === 'gate' || tile.terrain === 'oil_cask') {
        targets.push({ x, y, kind: tile.terrain });
      } else if (ab.aoeCross || ab.element === 'oil' || ab.element === 'fire') {
        targets.push({ x, y, kind: 'ground' });
      }
    }
  }
  return targets;
}
