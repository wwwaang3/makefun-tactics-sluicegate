/**
 * Enemy tactical AI scoring, optimal move/attack planning, and threat corridor computation.
 */

import { getTile, getUnitAt } from './gameStateStore.js';
import { computeReachableTiles, findShortestGridPath } from './gridPathfinder.js';
import { calculateCombatForecast } from './damageAndHitForecast.js';
import { evaluateDirectionalCover, traceLineOfSight } from './lineOfSightAndCover.js';
import { ABILITY_CATALOG } from './unitRosterAndClasses.js';

export function scoreTacticalPosition(state, enemy, candX, candY, heroes) {
  const tile = getTile(state, candX, candY);
  if (!tile) return -999;
  let score = tile.h * 6;
  if (tile.fire) score -= 25;
  if (tile.terrain === 'water') score -= 4;

  // Check cover against nearby heroes
  let coverScore = 0;
  let minHeroDist = 99;
  for (const h of heroes) {
    const d = Math.abs(h.x - candX) + Math.abs(h.y - candY);
    minHeroDist = Math.min(minHeroDist, d);
    const cov = evaluateDirectionalCover(state, h.x, h.y, candX, candY);
    coverScore = Math.max(coverScore, cov.penalty * 0.25);
  }
  score += coverScore;

  const ab = ABILITY_CATALOG[enemy.abilities[0]];
  const idealDist = ab && ab.maxRange >= 4 ? ab.maxRange - 1 : 2;
  score -= Math.abs(minHeroDist - idealDist) * 3;
  return score;
}

export function planEnemyTurnAction(state, enemy) {
  const heroes = state.units.filter((u) => u.alive && u.side === 'hero');
  if (heroes.length === 0) return { path: [], attack: null };

  const ab = ABILITY_CATALOG[enemy.abilities[0]];
  const { reachable } = computeReachableTiles(state, enemy);
  const candidates = [{ x: enemy.x, y: enemy.y }, ...reachable];

  let bestPlan = { score: -99999, destX: enemy.x, destY: enemy.y, attackTarget: null };

  for (const pos of candidates) {
    const posScore = scoreTacticalPosition(state, enemy, pos.x, pos.y, heroes);
    const ghost = { ...enemy, x: pos.x, y: pos.y };

    let bestAtkScore = 0;
    let bestTarget = null;
    for (const h of heroes) {
      const dist = Math.abs(h.x - pos.x) + Math.abs(h.y - pos.y);
      if (dist < ab.minRange || dist > ab.maxRange) continue;
      if (!ab.arc && !traceLineOfSight(state, pos.x, pos.y, h.x, h.y)) continue;

      const fc = calculateCombatForecast(state, ghost, h.x, h.y, ab.id);
      if (!fc) continue;
      const expected = (fc.totalDamage * fc.hitChance) / 100 + (fc.lethal ? 22 : 0) + (fc.knockback?.crash ? 6 : 0);
      if (expected > bestAtkScore) {
        bestAtkScore = expected;
        bestTarget = h;
      }
    }

    const total = posScore + bestAtkScore * 3.2;
    if (total > bestPlan.score) {
      bestPlan = { score: total, destX: pos.x, destY: pos.y, attackTarget: bestTarget };
    }
  }

  const path = bestPlan.destX === enemy.x && bestPlan.destY === enemy.y
    ? []
    : findShortestGridPath(state, enemy, bestPlan.destX, bestPlan.destY);

  return {
    path,
    destX: bestPlan.destX,
    destY: bestPlan.destY,
    attackTarget: bestPlan.attackTarget,
    abilityId: ab.id,
  };
}

export function computeEnemyThreatMap(state, focusEnemyId = null) {
  const dangerKeys = new Set();
  const corridorLines = [];
  const enemies = state.units.filter((u) => u.alive && u.side === 'enemy' && (!focusEnemyId || u.id === focusEnemyId));

  for (const enemy of enemies) {
    const ab = ABILITY_CATALOG[enemy.abilities[0]];
    if (!ab) continue;
    const { reachable } = computeReachableTiles(state, enemy);
    const origins = [{ x: enemy.x, y: enemy.y }, ...reachable];

    for (const o of origins) {
      for (let y = 0; y < state.rows; y++) {
        for (let x = 0; x < state.cols; x++) {
          const dist = Math.abs(x - o.x) + Math.abs(y - o.y);
          if (dist >= ab.minRange && dist <= ab.maxRange) {
            dangerKeys.add(`${x},${y}`);
          }
        }
      }
    }

    // Add explicit firing corridor preview from current position toward nearest hero
    const heroes = state.units.filter((u) => u.alive && u.side === 'hero');
    let nearest = null;
    let bestD = 999;
    for (const h of heroes) {
      const d = Math.abs(h.x - enemy.x) + Math.abs(h.y - enemy.y);
      if (d < bestD) {
        bestD = d;
        nearest = h;
      }
    }
    if (nearest && bestD <= ab.maxRange + enemy.moveRange) {
      corridorLines.push({ fromX: enemy.x, fromY: enemy.y, toX: nearest.x, toY: nearest.y, isBallista: enemy.cls === 'ballista' });
    }
  }

  return { dangerKeys, corridorLines };
}
