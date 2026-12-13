/**
 * Live combat damage, hit chance, knockback crash chain, and UI forecast breakdown calculation.
 */

import { getTile, getUnitAt } from './gameStateStore.js';
import { ABILITY_CATALOG } from './unitRosterAndClasses.js';
import { computeElevationDelta, evaluateDirectionalCover, isTargetFlanked } from './lineOfSightAndCover.js';
import { getConnectedWaterTiles } from './sluiceAndTerrainCombos.js';

const CRASH_TERRAIN = new Set(['full', 'half', 'gate', 'oil_cask']);

export function previewKnockbackChain(state, attacker, targetX, targetY, knockbackSteps) {
  if (!knockbackSteps) return { destX: targetX, destY: targetY, crash: false, crashDmg: 0, reason: null, secondaryUnit: null, intoLava: false };
  const dx = targetX - attacker.x;
  const dy = targetY - attacker.y;
  let stepX = 0;
  let stepY = 0;
  if (Math.abs(dx) >= Math.abs(dy)) stepX = Math.sign(dx);
  else stepY = Math.sign(dy);

  if (knockbackSteps < 0) {
    stepX = -stepX;
    stepY = -stepY;
  }

  const originTile = getTile(state, targetX, targetY);
  const nx = targetX + stepX;
  const ny = targetY + stepY;
  const nextTile = getTile(state, nx, ny);

  if (!nextTile) {
    return { destX: targetX, destY: targetY, crash: true, crashDmg: 4, reason: 'Edge Wall', secondaryUnit: null, intoLava: false };
  }
  if (CRASH_TERRAIN.has(nextTile.terrain) || nextTile.h > (originTile?.h ?? 0) + 1) {
    return { destX: targetX, destY: targetY, crash: true, crashDmg: 4, reason: 'Wall Crash', secondaryUnit: null, intoLava: false, obstacleTile: nextTile };
  }
  const other = getUnitAt(state, nx, ny);
  if (other && other.id !== attacker.id) {
    return { destX: targetX, destY: targetY, crash: true, crashDmg: 4, reason: `Crash vs ${other.shortName}`, secondaryUnit: other, intoLava: false };
  }
  if (nextTile.terrain === 'lava') {
    return { destX: nx, destY: ny, crash: true, crashDmg: 6, reason: 'Magma Plunge', secondaryUnit: null, intoLava: true };
  }
  return { destX: nx, destY: ny, crash: false, crashDmg: 0, reason: null, secondaryUnit: null, intoLava: false };
}

export function calculateCombatForecast(state, attacker, targetX, targetY, abilityId) {
  const ab = ABILITY_CATALOG[abilityId];
  const atkTile = getTile(state, attacker.x, attacker.y);
  const defTile = getTile(state, targetX, targetY);
  const target = getUnitAt(state, targetX, targetY);

  if (!ab || !atkTile || !defTile) return null;

  if (ab.targetSide === 'ally' || ab.targetSide === 'self' || ab.targetSide === 'tile') {
    return {
      ability: ab,
      target,
      targetX,
      targetY,
      totalDamage: 0,
      hitChance: 100,
      lethal: false,
      chips: [{ label: ab.tag || ab.name, kind: 'bonus' }],
      knockback: null,
      cover: { type: 'none', penalty: 0 },
      shockChainCount: 0,
    };
  }

  if (!target && (defTile.terrain === 'gate' || defTile.terrain === 'oil_cask')) {
    return {
      ability: ab,
      target: null,
      targetX,
      targetY,
      totalDamage: ab.damage,
      hitChance: 100,
      lethal: false,
      chips: [{ label: defTile.terrain === 'gate' ? 'Opens Sluice Flood' : 'Ignites 3x3 Oil', kind: 'bonus' }],
      knockback: null,
      cover: { type: 'none', penalty: 0 },
      shockChainCount: 0,
    };
  }

  const chips = [];
  let totalDamage = ab.damage;
  let hitChance = ab.baseHit;

  const elevDelta = computeElevationDelta(atkTile, defTile);
  if (elevDelta >= 1) {
    totalDamage += 3;
    hitChance += 15;
    chips.push({ label: '+3 DMG / +15% High Ground', kind: 'bonus' });
  } else if (elevDelta <= -1) {
    hitChance -= 20;
    chips.push({ label: '-20% Uphill', kind: 'penalty' });
  }

  const flanked = target ? isTargetFlanked(state, attacker, target) : false;
  if (flanked) {
    totalDamage += 4;
    hitChance += 20;
    chips.push({ label: '+4 DMG / +20% Flank', kind: 'bonus' });
  }

  let cover = evaluateDirectionalCover(state, attacker.x, attacker.y, targetX, targetY);
  if (ab.arc && cover.type === 'half') {
    cover = { type: 'none', penalty: 0, coverTile: null };
    chips.push({ label: 'Arc Ignores Half Cover', kind: 'info' });
  }
  if (cover.penalty > 0 && !flanked) {
    const netPenalty = Math.max(0, cover.penalty - (ab.coverPierce ?? 0));
    hitChance -= netPenalty;
    chips.push({
      label: `-${netPenalty}% ${cover.type === 'full' ? 'Full Cover' : 'Half Cover'}`,
      kind: 'penalty',
    });
  } else if (cover.penalty > 0 && flanked) {
    chips.push({ label: 'Flank Bypasses Cover', kind: 'info' });
  }

  if (target && target.frontArmor > 0 && !flanked) {
    hitChance -= target.frontArmor;
    chips.push({ label: `-${target.frontArmor}% Shield Armor`, kind: 'penalty' });
  }

  let shockChainCount = 0;
  if (ab.element === 'shock' && defTile.terrain === 'water') {
    const wetTiles = getConnectedWaterTiles(state, targetX, targetY);
    const wetTargets = wetTiles.filter((wt) => {
      const u = getUnitAt(state, wt.x, wt.y);
      return u && u.side !== attacker.side;
    });
    shockChainCount = wetTargets.length;
    totalDamage += 5;
    chips.push({ label: `+5 Shock Chain ×${Math.max(1, shockChainCount)}`, kind: 'bonus' });
  }

  if (ab.element === 'fire' && (defTile.oil || defTile.terrain === 'oil' || defTile.terrain === 'oil_cask')) {
    totalDamage += 5;
    chips.push({ label: '+5 Oil Ignition', kind: 'bonus' });
  }

  const knockback = target && ab.knockback !== 0
    ? previewKnockbackChain(state, attacker, targetX, targetY, ab.knockback)
    : null;
  if (knockback?.crash) {
    totalDamage += knockback.crashDmg;
    chips.push({ label: `+${knockback.crashDmg} ${knockback.reason}`, kind: 'bonus' });
  }

  hitChance = Math.max(10, Math.min(100, hitChance));
  const effectiveHp = target ? target.hp + target.shield : 0;
  const lethal = Boolean(target && totalDamage >= effectiveHp);

  return {
    ability: ab,
    target,
    targetX,
    targetY,
    totalDamage,
    hitChance,
    lethal,
    chips,
    knockback,
    cover,
    elevDelta,
    flanked,
    shockChainCount,
  };
}

export function formatHitBreakdown(forecast) {
  if (!forecast) return '';
  return forecast.chips.map((c) => c.label).join(' · ');
}
