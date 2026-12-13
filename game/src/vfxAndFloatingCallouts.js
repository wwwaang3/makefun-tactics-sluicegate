/**
 * VFX animations (ricochet sparks, branching shock chains, water splashes) and
 * collision-free sky-offset floating callouts that never cover unit faces.
 */

import { tileToScreen } from './isometricDioramaRenderer.js';

const activeEffects = [];
const activeCallouts = [];

export function clearAllVfx() {
  activeEffects.length = 0;
  activeCallouts.length = 0;
}

export function spawnMissRicochetVfx(fromPos, targetPos, coverPos, missReasonText) {
  const impact = coverPos ?? targetPos;
  activeEffects.push({
    kind: 'ricochet',
    from: fromPos,
    impact,
    bounce: { x: impact.x + 0.85, y: impact.y - 0.85, h: (impact.h ?? 0) + 1.4 },
    ttl: 2.2,
    maxTtl: 2.2,
  });

  activeCallouts.push({
    anchor: impact,
    text: missReasonText,
    tone: 'miss',
    offsetX: 0,
    offsetY: -86,
    ttl: 4.5,
    maxTtl: 4.5,
  });
}

export function spawnComboChainVfx(originPos, chainPositions, headlineText, tone = 'shock') {
  if (chainPositions.length > 0) {
    activeEffects.push({
      kind: tone === 'fire' ? 'fire_burst' : 'shock_chain',
      origin: originPos,
      nodes: chainPositions,
      ttl: 2.1,
      maxTtl: 2.1,
    });
  }
  const focus = chainPositions[chainPositions.length - 1] ?? originPos;
  activeCallouts.push({
    anchor: focus,
    text: headlineText,
    tone: tone === 'fire' ? 'fire' : 'shock',
    offsetX: 0,
    offsetY: -82,
    ttl: 4.2,
    maxTtl: 4.2,
  });
}

export function spawnFloodSplashVfx(gatePos, floodedPositions) {
  activeEffects.push({
    kind: 'flood_surge',
    origin: gatePos,
    nodes: floodedPositions,
    ttl: 2.0,
    maxTtl: 2.0,
  });
  activeCallouts.push({
    anchor: gatePos,
    text: 'SLUICEGATE OPEN · CANAL FLOODED!',
    tone: 'shock',
    offsetX: 0,
    offsetY: -78,
    ttl: 3.6,
    maxTtl: 3.6,
  });
}

export function spawnHitCallout(pos, text, tone = 'hit') {
  activeCallouts.push({
    anchor: pos,
    text,
    tone,
    offsetX: 0,
    offsetY: -78,
    ttl: 3.2,
    maxTtl: 3.2,
  });
}

export function updateVfx(dt) {
  for (let i = activeEffects.length - 1; i >= 0; i--) {
    activeEffects[i].ttl -= dt;
    if (activeEffects[i].ttl <= 0) activeEffects.splice(i, 1);
  }
  for (let i = activeCallouts.length - 1; i >= 0; i--) {
    activeCallouts[i].ttl -= dt;
    if (activeCallouts[i].ttl <= 0) activeCallouts.splice(i, 1);
  }
}

export function renderActiveVfx(ctx, layout, timeSec) {
  for (const fx of activeEffects) {
    const alpha = Math.min(1, fx.ttl / 0.45);
    ctx.save();
    ctx.globalAlpha = alpha;

    if (fx.kind === 'ricochet') {
      const p0 = tileToScreen(layout, fx.from.x, fx.from.y, fx.from.h ?? 0);
      const pi = tileToScreen(layout, fx.impact.x, fx.impact.y, fx.impact.h ?? 0);
      const pb = tileToScreen(layout, fx.bounce.x, fx.bounce.y, fx.bounce.h ?? 1);
      const iy = pi.sy - 30;

      // Incoming deflected trail
      ctx.strokeStyle = 'rgba(253, 224, 71, 0.72)';
      ctx.lineWidth = 2.4;
      ctx.setLineDash([6, 5]);
      ctx.beginPath();
      ctx.moveTo(p0.sx, p0.sy - 28);
      ctx.lineTo(pi.sx, iy);
      ctx.stroke();
      ctx.setLineDash([]);

      // Deflected splintered arrow bouncing off cover
      ctx.strokeStyle = '#fb7185';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(pi.sx, iy);
      ctx.quadraticCurveTo((pi.sx + pb.sx) * 0.5, iy - 34, pb.sx, pb.sy - 16);
      ctx.stroke();

      // Starburst sparks at cover deflection point
      for (let s = 0; s < 8; s++) {
        const ang = (s * Math.PI) / 4 + timeSec * 2;
        const r1 = 5;
        const r2 = 16;
        ctx.strokeStyle = s % 2 === 0 ? '#fef08a' : '#fb923c';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(pi.sx + Math.cos(ang) * r1, iy + Math.sin(ang) * r1);
        ctx.lineTo(pi.sx + Math.cos(ang) * r2, iy + Math.sin(ang) * r2);
        ctx.stroke();
      }
    } else if (fx.kind === 'shock_chain') {
      const originPt = tileToScreen(layout, fx.origin.x, fx.origin.y, fx.origin.h ?? 0);
      for (const node of fx.nodes) {
        const np = tileToScreen(layout, node.x, node.y, node.h ?? 0);
        const mx1 = originPt.sx + (np.sx - originPt.sx) * 0.33 + Math.sin(timeSec * 24 + node.x) * 10;
        const my1 = originPt.sy + (np.sy - originPt.sy) * 0.33 - 26;
        const mx2 = originPt.sx + (np.sx - originPt.sx) * 0.66 - Math.cos(timeSec * 22 + node.y) * 10;
        const my2 = originPt.sy + (np.sy - originPt.sy) * 0.66 - 20;

        ctx.strokeStyle = 'rgba(56, 189, 248, 0.65)';
        ctx.lineWidth = 7;
        ctx.beginPath();
        ctx.moveTo(originPt.sx, originPt.sy - 20);
        ctx.lineTo(mx1, my1);
        ctx.lineTo(mx2, my2);
        ctx.lineTo(np.sx, np.sy - 20);
        ctx.stroke();

        ctx.strokeStyle = '#e0f2fe';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(originPt.sx, originPt.sy - 20);
        ctx.lineTo(mx1, my1);
        ctx.lineTo(mx2, my2);
        ctx.lineTo(np.sx, np.sy - 20);
        ctx.stroke();
      }
    } else if (fx.kind === 'flood_surge') {
      ctx.fillStyle = 'rgba(186, 230, 253, 0.65)';
      for (const node of fx.nodes) {
        const np = tileToScreen(layout, node.x, node.y, node.h ?? 0);
        ctx.beginPath();
        ctx.ellipse(np.sx, np.sy, 16, 8, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }
}

export function renderFloatingCallouts(ctx, layout) {
  if (activeCallouts.length === 0) return;

  ctx.save();
  ctx.font = '800 11.5px "Avenir Next", "Segoe UI", system-ui, sans-serif';
  const placedBoxes = [];

  for (const c of activeCallouts) {
    const pt = tileToScreen(layout, c.anchor.x, c.anchor.y, c.anchor.h ?? 0);
    const textW = ctx.measureText(c.text).width;
    const boxW = Math.round(textW + 20);
    const boxH = 24;

    // Position pill cleanly in open sky/airspace ABOVE pillars & unit heads, avoiding collisions
    let cx = Math.max(boxW * 0.5 + 14, Math.min(layout.width - boxW * 0.5 - 14, pt.sx + c.offsetX));
    let cy = Math.max(66 + boxH * 0.5, pt.sy + c.offsetY);

    for (const prev of placedBoxes) {
      const overlapX = Math.abs(cx - prev.cx) < (boxW + prev.boxW) * 0.52;
      const overlapY = Math.abs(cy - prev.cy) < boxH + 8;
      if (overlapX && overlapY) {
        cy = prev.cy - boxH - 10;
      }
    }
    placedBoxes.push({ cx, cy, boxW });

    const left = Math.round(cx - boxW * 0.5);
    const top = Math.round(cy - boxH * 0.5);
    const alpha = Math.min(1, c.ttl / 0.5);
    ctx.globalAlpha = alpha;

    // Thin leader line down to deflection/impact point
    ctx.strokeStyle = c.tone === 'miss' ? 'rgba(251, 113, 133, 0.72)' : 'rgba(125, 211, 252, 0.72)';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(cx, top + boxH);
    ctx.lineTo(pt.sx, pt.sy - 34);
    ctx.stroke();

    // Pill background
    ctx.fillStyle = c.tone === 'miss'
      ? 'rgba(46, 15, 26, 0.92)'
      : c.tone === 'shock'
        ? 'rgba(12, 34, 54, 0.92)'
        : 'rgba(15, 23, 36, 0.92)';
    ctx.strokeStyle = c.tone === 'miss'
      ? '#fb7185'
      : c.tone === 'shock'
        ? '#38bdf8'
        : '#fbbf24';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(left, top, boxW, boxH, 6);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = c.tone === 'miss' ? '#ffe4e6' : c.tone === 'shock' ? '#e0f2fe' : '#fef08a';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(c.text, cx, cy + 0.5);
  }
  ctx.restore();
}
