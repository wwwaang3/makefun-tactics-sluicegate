/**
 * Translucent move/attack perimeter overlays, enemy threat corridors,
 * curved projectile trajectory previews, and knockback crash arrows.
 */

import { getTile } from './gameStateStore.js';
import { tileToScreen } from './isometricDioramaRenderer.js';

function drawDiamond(ctx, sx, sy, hw, hh, fillStyle, strokeStyle = null, lineWidth = 1.6) {
  ctx.beginPath();
  ctx.moveTo(sx, sy - hh);
  ctx.lineTo(sx + hw, sy);
  ctx.lineTo(sx, sy + hh);
  ctx.lineTo(sx - hw, sy);
  ctx.closePath();
  if (fillStyle) {
    ctx.fillStyle = fillStyle;
    ctx.fill();
  }
  if (strokeStyle) {
    ctx.strokeStyle = strokeStyle;
    ctx.lineWidth = lineWidth;
    ctx.stroke();
  }
}

export function drawTranslucentRangeOverlay(ctx, state, layout, ui, timeSec) {
  const hw = layout.tileW * 0.5 - 2;
  const hh = layout.tileH * 0.5 - 1;

  // 1. Enemy Threat Overlay (semi-transparent wash + perimeter border preserving tile lines!)
  if (ui.showThreat || state.phase === 'enemy') {
    const dangerSet = ui.threatMap?.dangerKeys;
    if (dangerSet) {
      for (const key of dangerSet) {
        const [xs, ys] = key.split(',');
        const tile = getTile(state, Number(xs), Number(ys));
        if (!tile) continue;
        const { sx, sy } = tileToScreen(layout, tile.x, tile.y, tile.h);
        drawDiamond(ctx, sx, sy, hw, hh, 'rgba(244, 63, 94, 0.2)', 'rgba(251, 113, 133, 0.65)', 1.3);
      }
    }
    // Firing corridors
    for (const line of ui.threatMap?.corridorLines ?? []) {
      const ft = getTile(state, line.fromX, line.fromY);
      const tt = getTile(state, line.toX, line.toY);
      if (!ft || !tt) continue;
      const p0 = tileToScreen(layout, ft.x, ft.y, ft.h);
      const p1 = tileToScreen(layout, tt.x, tt.y, tt.h);
      ctx.save();
      if (line.isBallista) {
        ctx.strokeStyle = 'rgba(249, 115, 22, 0.38)';
        ctx.lineWidth = 8;
        ctx.beginPath(); ctx.moveTo(p0.sx, p0.sy - 20); ctx.lineTo(p1.sx, p1.sy - 22); ctx.stroke();
      }
      ctx.strokeStyle = line.isBallista ? '#fb923c' : 'rgba(244, 63, 94, 0.72)';
      ctx.lineWidth = line.isBallista ? 3.2 : 2;
      ctx.setLineDash([8, 6]);
      ctx.lineDashOffset = -timeSec * 30;
      ctx.beginPath(); ctx.moveTo(p0.sx, p0.sy - 20); ctx.lineTo(p1.sx, p1.sy - 22); ctx.stroke();
      ctx.setLineDash([]);
      if (line.isBallista) {
        ctx.strokeStyle = '#fb7185';
        ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.ellipse(p1.sx, p1.sy + 1, 24, 12, 0, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.restore();
    }
  }

  // 2. Hero Reachable Movement Tiles (outer perimeter contour + translucent sky wash)
  const moveSet = new Set((ui.reachableTiles ?? []).map((t) => `${t.x},${t.y}`));
  for (const pos of ui.reachableTiles ?? []) {
    const tile = getTile(state, pos.x, pos.y);
    if (!tile) continue;
    const { sx, sy } = tileToScreen(layout, tile.x, tile.y, tile.h);
    drawDiamond(ctx, sx, sy, hw, hh, 'rgba(56, 189, 248, 0.23)', null);

    // Draw bright outer perimeter segments only where neighbor isn't reachable
    ctx.strokeStyle = 'rgba(125, 211, 252, 0.85)';
    ctx.lineWidth = 2;
    const edges = [
      { dx: 0, dy: -1, p0: [sx, sy - hh], p1: [sx + hw, sy] },
      { dx: 1, dy: 0, p0: [sx + hw, sy], p1: [sx, sy + hh] },
      { dx: 0, dy: 1, p0: [sx, sy + hh], p1: [sx - hw, sy] },
      { dx: -1, dy: 0, p0: [sx - hw, sy], p1: [sx, sy - hh] },
    ];
    for (const e of edges) {
      if (!moveSet.has(`${pos.x + e.dx},${pos.y + e.dy}`)) {
        ctx.beginPath();
        ctx.moveTo(e.p0[0], e.p0[1]);
        ctx.lineTo(e.p1[0], e.p1[1]);
        ctx.stroke();
      }
    }
  }

  // 3. Valid Ability Targets (warm amber highlight)
  for (const tgt of ui.abilityTargets ?? []) {
    const tile = getTile(state, tgt.x, tgt.y);
    if (!tile) continue;
    const { sx, sy } = tileToScreen(layout, tile.x, tile.y, tile.h);
    const fill = tgt.kind === 'enemy' ? 'rgba(245, 158, 11, 0.24)' : 'rgba(251, 191, 36, 0.14)';
    drawDiamond(ctx, sx, sy, hw - 1, hh - 1, fill, 'rgba(251, 191, 36, 0.88)', 2);
  }

  // 4. Hovered tile reticle
  if (ui.hoveredTile) {
    const ht = getTile(state, ui.hoveredTile.x, ui.hoveredTile.y);
    if (ht) {
      const { sx, sy } = tileToScreen(layout, ht.x, ht.y, ht.h);
      drawDiamond(ctx, sx, sy, hw, hh, null, '#ffffff', 2);
    }
  }
}

export function drawProjectileArcPreview(ctx, state, layout, forecast, timeSec) {
  const active = state.units.find((u) => u.id === state.activeUnitId);
  if (!active) return;
  const atkTile = getTile(state, active.x, active.y);
  const defTile = getTile(state, forecast.targetX, forecast.targetY);
  if (!atkTile || !defTile) return;

  const p0 = tileToScreen(layout, active.x, active.y, atkTile.h);
  const p1 = tileToScreen(layout, forecast.targetX, forecast.targetY, defTile.h);
  const start = { x: p0.sx, y: p0.sy - 30 };
  const end = { x: p1.sx, y: p1.sy - 26 };
  const arcLift = forecast.ability.arc ? 78 : 42;
  const ctrl = { x: (start.x + end.x) * 0.5, y: Math.min(start.y, end.y) - arcLift };

  ctx.save();
  // Soft glow line
  ctx.strokeStyle = forecast.ability.element === 'shock' ? 'rgba(56, 189, 248, 0.45)' : 'rgba(251, 191, 36, 0.45)';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(start.x, start.y);
  ctx.quadraticCurveTo(ctrl.x, ctrl.y, end.x, end.y);
  ctx.stroke();

  // Crisp animated dashed projectile curve
  ctx.strokeStyle = forecast.ability.element === 'shock' ? '#bae6fd' : '#fef08a';
  ctx.lineWidth = 2.4;
  ctx.setLineDash([8, 6]);
  ctx.lineDashOffset = -timeSec * 36;
  ctx.beginPath();
  ctx.moveTo(start.x, start.y);
  ctx.quadraticCurveTo(ctrl.x, ctrl.y, end.x, end.y);
  ctx.stroke();
  ctx.setLineDash([]);

  // Target impact ring
  ctx.strokeStyle = forecast.lethal ? '#fef08a' : '#fb923c';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.ellipse(p1.sx, p1.sy + 1, 22, 11, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

export function drawKnockbackArrow(ctx, state, layout, forecast, timeSec) {
  const kb = forecast.knockback;
  if (!kb) return;
  const fromTile = getTile(state, forecast.targetX, forecast.targetY);
  const destTile = getTile(state, kb.destX, kb.destY);
  if (!fromTile || !destTile) return;

  const p0 = tileToScreen(layout, fromTile.x, fromTile.y, fromTile.h);
  let p1 = tileToScreen(layout, destTile.x, destTile.y, destTile.h);
  if (kb.crash && kb.obstacleTile) {
    const ob = tileToScreen(layout, kb.obstacleTile.x, kb.obstacleTile.y, kb.obstacleTile.h);
    p1 = { sx: (p0.sx + ob.sx) * 0.52, sy: (p0.sy + ob.sy) * 0.52 };
  } else if (kb.crash && kb.destX === forecast.targetX && kb.destY === forecast.targetY) {
    p1 = { sx: p0.sx + 28, sy: p0.sy - 14 };
  }

  ctx.save();
  const pulse = 0.8 + 0.2 * Math.sin(timeSec * 7);
  ctx.strokeStyle = 'rgba(15, 23, 36, 0.88)';
  ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(p0.sx, p0.sy - 14); ctx.lineTo(p1.sx, p1.sy - 14); ctx.stroke();

  ctx.strokeStyle = kb.crash ? `rgba(251, 146, 60, ${pulse})` : 'rgba(56, 189, 248, 0.95)';
  ctx.fillStyle = kb.crash ? '#fde047' : '#7dd3fc';
  ctx.lineWidth = 3.2;
  ctx.beginPath(); ctx.moveTo(p0.sx, p0.sy - 14); ctx.lineTo(p1.sx, p1.sy - 14); ctx.stroke();

  const ang = Math.atan2(p1.sy - p0.sy, p1.sx - p0.sx);
  ctx.beginPath();
  ctx.moveTo(p1.sx, p1.sy - 14);
  ctx.lineTo(p1.sx - Math.cos(ang - 0.52) * 13, p1.sy - 14 - Math.sin(ang - 0.52) * 13);
  ctx.lineTo(p1.sx - Math.cos(ang + 0.52) * 13, p1.sy - 14 - Math.sin(ang + 0.52) * 13);
  ctx.closePath();
  ctx.fill();

  if (kb.crash) {
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4 + timeSec * 1.4;
      const rad = i % 2 === 0 ? 12 : 5.5;
      const vx = p1.sx + Math.cos(a) * rad;
      const vy = p1.sy - 14 + Math.sin(a) * rad;
      if (i === 0) ctx.moveTo(vx, vy);
      else ctx.lineTo(vx, vy);
    }
    ctx.closePath();
    ctx.fill();

    const bx = p1.sx + 10;
    const by = p1.sy + 6;
    ctx.fillStyle = 'rgba(22, 16, 12, 0.92)';
    ctx.strokeStyle = '#fb923c';
    ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.roundRect(bx - 28, by - 9, 58, 17, 4); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fde047';
    ctx.font = '800 9.5px "Avenir Next", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`+${kb.crashDmg} CRASH`, bx + 1, by);
  }
  ctx.restore();
}
