/**
 * Line of sight raycasting, directional cover evaluation, flanking, and elevation checks.
 */

import { getTile, getUnitAt } from './gameStateStore.js';

export function computeElevationDelta(attackerTile, defenderTile) {
  if (!attackerTile || !defenderTile) return 0;
  return attackerTile.h - defenderTile.h;
}

export function traceLineOfSight(state, x0, y0, x1, y1) {
  if (x0 === x1 && y0 === y1) return true;
  const startTile = getTile(state, x0, y0);
  const endTile = getTile(state, x1, y1);
  if (!startTile || !endTile) return false;

  const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) * 4;
  const startH = startTile.h + 1.2;
  const endH = endTile.h + 1.0;

  for (let i = 1; i < steps; i++) {
    const t = i / steps;
    const gx = Math.round(x0 + (x1 - x0) * t);
    const gy = Math.round(y0 + (y1 - y0) * t);
    if ((gx === x0 && gy === y0) || (gx === x1 && gy === y1)) continue;
    const mid = getTile(state, gx, gy);
    if (!mid) return false;
    const rayH = startH + (endH - startH) * t;
    const blockerHeight = mid.terrain === 'full' ? mid.h + 2.2 : mid.h + 0.5;
    if (mid.terrain === 'full' && rayH < blockerHeight) return false;
    if (mid.h > startTile.h + 1 && mid.h > endTile.h + 1 && rayH < mid.h + 0.6) return false;
  }
  return true;
}

export function evaluateDirectionalCover(state, attackerX, attackerY, defenderX, defenderY) {
  const dx = defenderX - attackerX;
  const dy = defenderY - attackerY;
  if (dx === 0 && dy === 0) return { type: 'none', penalty: 0, coverTile: null };

  const checks = [];
  if (Math.abs(dx) >= Math.abs(dy)) {
    checks.push({ x: defenderX - Math.sign(dx), y: defenderY });
    if (dy !== 0) checks.push({ x: defenderX, y: defenderY - Math.sign(dy) });
  } else {
    checks.push({ x: defenderX, y: defenderY - Math.sign(dy) });
    if (dx !== 0) checks.push({ x: defenderX - Math.sign(dx), y: defenderY });
  }

  let best = { type: 'none', penalty: 0, coverTile: null };
  for (const c of checks) {
    if (c.x === attackerX && c.y === attackerY) continue;
    const t = getTile(state, c.x, c.y);
    if (!t) continue;
    const defTile = getTile(state, defenderX, defenderY);
    if (t.h + 1 < (defTile?.h ?? 0)) continue;
    if (t.terrain === 'full' && best.penalty < 45) {
      best = { type: 'full', penalty: 45, coverTile: t };
    } else if ((t.terrain === 'half' || t.terrain === 'gate') && best.penalty < 25) {
      best = { type: 'half', penalty: 25, coverTile: t };
    }
  }
  return best;
}

export function isTargetFlanked(state, attacker, defender) {
  if (!defender) return false;
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const ally = getUnitAt(state, defender.x + dx, defender.y + dy);
    if (ally && ally.side === attacker.side && ally.id !== attacker.id) {
      return true;
    }
  }
  return false;
}
