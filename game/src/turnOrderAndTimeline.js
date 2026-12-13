/**
 * Initiative queue ordering, turn cycling, status decay, and overwatch reaction triggers.
 */

import { checkBattleOutcome, getTile, pushCombatLog } from './gameStateStore.js';
import { calculateCombatForecast } from './damageAndHitForecast.js';

export function buildInitiativeQueue(state) {
  const heroes = state.units.filter((u) => u.alive && u.side === 'hero');
  const enemies = state.units.filter((u) => u.alive && u.side === 'enemy');
  const heroQueue = [
    ...heroes.filter((h) => !h.acted),
    ...heroes.filter((h) => h.acted),
  ];
  const enemyQueue = [
    ...enemies.filter((e) => !e.acted),
    ...enemies.filter((e) => e.acted),
  ];
  return state.phase === 'enemy' ? [...enemyQueue, ...heroQueue] : [...heroQueue, ...enemyQueue];
}

export function selectNextReadyHero(state) {
  const next = state.units.find((u) => u.alive && u.side === 'hero' && !u.acted);
  if (next) {
    state.activeUnitId = next.id;
    if (!next.abilities.includes(state.selectedAbilityId)) {
      state.selectedAbilityId = next.abilities[0];
    }
  } else {
    state.activeUnitId = null;
  }
  return next ?? null;
}

export function advanceActiveTurn(state) {
  if (checkBattleOutcome(state) !== 'playing') return state.phase;

  if (state.phase === 'hero') {
    state.phase = 'enemy';
    for (const u of state.units) {
      if (u.side === 'enemy') {
        u.moved = false;
        u.acted = false;
        u.overwatch = null;
      }
    }
    const firstEnemy = state.units.find((u) => u.alive && u.side === 'enemy');
    state.activeUnitId = firstEnemy ? firstEnemy.id : null;
    pushCombatLog(state, `Turn ${state.turn} · Enemy Phase`, 'info');
    return 'enemy';
  }

  state.turn += 1;
  state.phase = 'hero';
  for (const u of state.units) {
    if (!u.alive) continue;
    if (u.rooted > 0) u.rooted -= 1;
    const tile = getTile(state, u.x, u.y);
    if (tile?.fire) {
      u.hp = Math.max(0, u.hp - 3);
      if (u.hp <= 0) {
        u.alive = false;
        if (u.side === 'enemy') state.metrics.kills += 1;
        else state.metrics.casualties += 1;
      }
    }
    if (u.side === 'hero') {
      u.moved = false;
      u.acted = false;
      u.overwatch = null;
    }
  }
  checkBattleOutcome(state);
  selectNextReadyHero(state);
  pushCombatLog(state, `Turn ${state.turn} · Hero Squad Ready`, 'info');
  return state.phase;
}

export function triggerOverwatchReaction(state, movingUnit) {
  const results = [];
  for (const watcher of state.units) {
    if (!watcher.alive || watcher.side === movingUnit.side || !watcher.overwatch) continue;
    const dist = Math.abs(watcher.x - movingUnit.x) + Math.abs(watcher.y - movingUnit.y);
    if (dist <= watcher.overwatch.radius && movingUnit.alive) {
      const abilityId = watcher.abilities[0];
      const forecast = calculateCombatForecast(state, watcher, movingUnit.x, movingUnit.y, abilityId);
      const dmg = watcher.overwatch.damage;
      watcher.overwatch = null;
      movingUnit.hp = Math.max(0, movingUnit.hp - dmg);
      if (movingUnit.hp <= 0) {
        movingUnit.alive = false;
        if (movingUnit.side === 'enemy') state.metrics.kills += 1;
      }
      pushCombatLog(state, `${watcher.shortName} Overwatch intercepts ${movingUnit.shortName} (-${dmg} HP)!`, 'combo');
      results.push({ watcher, target: movingUnit, damage: dmg, forecast });
      break;
    }
  }
  checkBattleOutcome(state);
  return results;
}
