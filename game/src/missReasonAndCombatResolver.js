/**
 * Attack execution, transparent miss diagnostics, knockback collision damage, and support actions.
 */

import { checkBattleOutcome, getTile, getUnitAt, nextSeededRoll, pushCombatLog } from './gameStateStore.js';
import { calculateCombatForecast } from './damageAndHitForecast.js';
import { igniteOilZone, propagateConductedShock, toggleSluiceFloodgate } from './sluiceAndTerrainCombos.js';

export function explainMissCause(forecast, roll) {
  const parts = [`MISS (${roll} > ${forecast.hitChance}%)`];
  for (const chip of forecast.chips) {
    if (chip.kind === 'penalty') {
      parts.push(chip.label.replace(/^-\d+%\s*/, (m) => `${m.trim()} `).trim());
    }
  }
  // Format cleanly like: MISS (71 > 35%) · Full Cover -45% · Uphill -20%
  const causes = forecast.chips
    .filter((c) => c.kind === 'penalty')
    .map((c) => {
      const match = /^(-\d+%)\s+(.*)$/.exec(c.label);
      return match ? `${match[2]} ${match[1]}` : c.label;
    });
  return causes.length > 0 ? `${parts[0]} · ${causes.join(' · ')}` : parts[0];
}

function dealUnitDamage(state, unit, rawDmg) {
  let rem = rawDmg;
  if (unit.shield > 0) {
    const soak = Math.min(unit.shield, rem);
    unit.shield -= soak;
    rem -= soak;
  }
  unit.hp = Math.max(0, unit.hp - rem);
  if (unit.hp <= 0) {
    unit.alive = false;
    if (unit.side === 'enemy') state.metrics.kills += 1;
    else state.metrics.casualties += 1;
  }
  return rawDmg;
}

export function applyKnockbackCollision(state, attacker, target, knockback) {
  if (!knockback || !target.alive) return null;
  if (knockback.secondaryUnit && knockback.secondaryUnit.alive) {
    dealUnitDamage(state, knockback.secondaryUnit, knockback.crashDmg);
    state.metrics.comboDamage += knockback.crashDmg;
  }
  if (!knockback.crash || knockback.intoLava) {
    target.x = knockback.destX;
    target.y = knockback.destY;
    if (knockback.intoLava) {
      target.alive = false;
      target.hp = 0;
      state.metrics.kills += target.side === 'enemy' ? 1 : 0;
    }
  }
  return knockback;
}

export function resolveAttackAction(state, attacker, targetX, targetY, abilityId, forcedRoll = null) {
  const forecast = calculateCombatForecast(state, attacker, targetX, targetY, abilityId);
  if (!forecast) return null;

  const ab = forecast.ability;
  const targetTile = getTile(state, targetX, targetY);
  attacker.facing = {
    dx: Math.sign(targetX - attacker.x) || attacker.facing.dx,
    dy: Math.sign(targetY - attacker.y) || attacker.facing.dy,
  };
  attacker.acted = true;

  // Support / Overwatch / Teleport abilities
  if (ab.targetSide === 'self') {
    attacker.overwatch = { radius: ab.overwatchRadius, damage: ab.damage, baseHit: ab.baseHit };
    pushCombatLog(state, `${attacker.shortName} enters ${ab.name} stance.`, 'info');
    return { kind: 'overwatch', attacker, forecast };
  }

  if (ab.targetSide === 'tile') {
    attacker.x = targetX;
    attacker.y = targetY;
    pushCombatLog(state, `${attacker.shortName} blinks to (${targetX},${targetY}).`, 'combo');
    return { kind: 'teleport', attacker, targetX, targetY, forecast };
  }

  if (ab.targetSide === 'ally') {
    if (targetTile?.terrain === 'gate') {
      const flood = toggleSluiceFloodgate(state, targetX, targetY);
      checkBattleOutcome(state);
      return { kind: 'sluice', attacker, targetX, targetY, flood, forecast };
    }
    const ally = getUnitAt(state, targetX, targetY);
    if (ally) {
      if (ab.healAmount) ally.hp = Math.min(ally.maxHp, ally.hp + ab.healAmount);
      if (ab.shieldGain) ally.shield += ab.shieldGain;
      pushCombatLog(state, `${attacker.shortName} boosts ${ally.shortName} (${ab.tag}).`, 'info');
    }
    return { kind: 'support', attacker, ally, forecast };
  }

  // Triggering a brass sluice gate directly with a ranged/melee hit
  if (targetTile?.terrain === 'gate') {
    const flood = toggleSluiceFloodgate(state, targetX, targetY);
    checkBattleOutcome(state);
    return { kind: 'sluice', attacker, targetX, targetY, flood, forecast };
  }

  // Oil cask explosion
  if (targetTile?.terrain === 'oil_cask') {
    const ign = igniteOilZone(state, targetX, targetY);
    pushCombatLog(state, `${attacker.shortName} detonates Oil Cask! (${ign.ignited.length} tiles ablaze)`, 'combo');
    checkBattleOutcome(state);
    return { kind: 'oil_blast', attacker, targetX, targetY, ignition: ign, forecast };
  }

  // Standard attack roll
  const roll = forcedRoll !== null ? forcedRoll : nextSeededRoll(state, 100);
  const isHit = roll < forecast.hitChance;

  if (!isHit) {
    state.metrics.coverDeflections += 1;
    const missReason = explainMissCause(forecast, roll);
    pushCombatLog(state, `${attacker.shortName} → ${forecast.target?.shortName ?? 'Target'}: ${missReason}`, 'miss');
    return {
      kind: 'miss',
      attacker,
      target: forecast.target,
      targetX,
      targetY,
      roll,
      missReason,
      forecast,
    };
  }

  // Hit resolution
  const target = forecast.target;
  let totalDealt = 0;
  let shockResult = null;
  let oilResult = null;

  if (target) {
    const baseAndBonus = forecast.totalDamage - (forecast.knockback?.crash ? forecast.knockback.crashDmg : 0);
    totalDealt = dealUnitDamage(state, target, baseAndBonus);
    if (forecast.elevDelta >= 1) state.metrics.highGroundDamage += 3;
    if (forecast.flanked) state.metrics.comboDamage += 4;
    if (ab.applyRoot) target.rooted = Math.max(target.rooted, ab.applyRoot);

    if (forecast.knockback && target.alive) {
      applyKnockbackCollision(state, attacker, target, forecast.knockback);
      if (forecast.knockback.crash) {
        dealUnitDamage(state, target, forecast.knockback.crashDmg);
        totalDealt += forecast.knockback.crashDmg;
        state.metrics.comboDamage += forecast.knockback.crashDmg;
      }
    } else if (forecast.knockback?.crash && !target.alive) {
      totalDealt += forecast.knockback.crashDmg;
    }
  }

  if (ab.element === 'shock' && targetTile?.terrain === 'water') {
    shockResult = propagateConductedShock(state, targetX, targetY, 5, attacker.side);
  }

  if (ab.element === 'oil') {
    for (const [dx, dy] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const ot = getTile(state, targetX + dx, targetY + dy);
      if (ot && ot.terrain !== 'water' && ot.terrain !== 'lava') ot.oil = true;
    }
  }

  if (ab.element === 'fire' && (targetTile?.oil || targetTile?.terrain === 'oil' || targetTile?.terrain === 'oil_cask')) {
    oilResult = igniteOilZone(state, targetX, targetY);
  } else if (ab.element === 'fire' && targetTile && targetTile.terrain !== 'water') {
    targetTile.fire = true;
  }

  const shockExtra = shockResult?.hits.length ? ` · SHOCK CHAIN ×${shockResult.hits.length + 1}!` : '';
  const crashExtra = forecast.knockback?.crash ? ` · ${forecast.knockback.reason}!` : '';
  pushCombatLog(
    state,
    `${attacker.shortName} hits ${target?.shortName ?? 'ground'} for ${totalDealt} DMG${crashExtra}${shockExtra}`,
    shockExtra || crashExtra ? 'combo' : 'info',
  );

  checkBattleOutcome(state);
  return {
    kind: 'hit',
    attacker,
    target,
    targetX,
    targetY,
    roll,
    totalDealt,
    shockResult,
    oilResult,
    forecast,
  };
}
