/**
 * Isometric diorama renderer: golden-hour sky & sun shafts, floating stratified plinth,
 * sculpted 3D masonry blocks, recessed sluice canals with animated cascades, magma/oil/fire,
 * and vector shield-pip cover pillars.
 */

import { BIOME_PALETTES } from './campaignOperations.js';
import { getTile } from './gameStateStore.js';
import { drawUnitSilhouette, drawOverheadTacticalBadge } from './unitSpriteArtist.js';
import { drawTranslucentRangeOverlay, drawProjectileArcPreview, drawKnockbackArrow } from './rangeAndForecastOverlays.js';
import { renderFloatingCallouts, renderActiveVfx } from './vfxAndFloatingCallouts.js';

export function computeDioramaLayout(state, width, height) {
  const isDebrief = state.phase === 'victory' || state.phase === 'defeat';
  const usableW = isDebrief ? width * 0.62 : width * 0.8;
  const usableH = height - 120;
  const span = state.cols + state.rows;
  const maxTileW = (usableW * 2) / span;
  const maxTileH = (usableH * 1.54) / span;
  const tileW = Math.round(Math.min(116, maxTileW, maxTileH * 2.08));
  const tileH = Math.round(tileW * 0.47);
  const elevStep = Math.round(tileH * 0.44);
  const centerRatio = isDebrief ? 0.355 : 0.51;
  const originX = Math.round(width * centerRatio + (state.rows - state.cols) * (tileW * 0.25));
  const originY = Math.round(58 + (usableH - span * tileH * 0.5) * 0.52 + elevStep * 1.2);
  return { width, height, tileW, tileH, elevStep, originX, originY };
}

export function tileToScreen(layout, x, y, h = 0) {
  return {
    sx: layout.originX + (x - y) * (layout.tileW * 0.5),
    sy: layout.originY + (x + y) * (layout.tileH * 0.5) - h * layout.elevStep,
  };
}

export function screenToTile(state, layout, px, py) {
  const candidates = [];
  for (let y = 0; y < state.rows; y++) {
    for (let x = 0; x < state.cols; x++) candidates.push({ x, y, h: state.tiles[y][x].h, depth: x + y });
  }
  candidates.sort((a, b) => b.depth - a.depth || b.h - a.h);
  const hw = layout.tileW * 0.5;
  const hh = layout.tileH * 0.5;
  for (const c of candidates) {
    const center = tileToScreen(layout, c.x, c.y, c.h);
    if (Math.abs(px - center.sx) / hw + Math.abs(py - center.sy) / hh <= 1.02) return { x: c.x, y: c.y };
  }
  return null;
}

function traceDiamond(ctx, sx, sy, hw, hh) {
  ctx.beginPath();
  ctx.moveTo(sx, sy - hh);
  ctx.lineTo(sx + hw, sy);
  ctx.lineTo(sx, sy + hh);
  ctx.lineTo(sx - hw, sy);
  ctx.closePath();
}

export function drawWaterAndAtmosphere(ctx, layout, palette, timeSec, dustMotes) {
  const { width, height } = layout;
  const sky = ctx.createLinearGradient(0, 0, 0, height);
  sky.addColorStop(0, palette.skyTop);
  sky.addColorStop(0.54, palette.skyMid);
  sky.addColorStop(1, palette.skyHorizon);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, width, height);

  const sunX = width * 0.22;
  const sunY = height * 0.19;
  const sunGrad = ctx.createRadialGradient(sunX, sunY, 12, sunX, sunY, width * 0.42);
  sunGrad.addColorStop(0, palette.sunColor);
  sunGrad.addColorStop(0.24, palette.hazeColor);
  sunGrad.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = sunGrad;
  ctx.fillRect(0, 0, width, height);

  ctx.save();
  ctx.globalAlpha = 0.08;
  ctx.fillStyle = palette.sunColor;
  for (let i = 0; i < 4; i++) {
    const bx = width * (0.08 + i * 0.16);
    ctx.beginPath();
    ctx.moveTo(bx, 0); ctx.lineTo(bx + 90, 0); ctx.lineTo(bx + 360, height); ctx.lineTo(bx + 210, height);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  const drawRidge = (pts, color, alpha) => {
    ctx.fillStyle = color;
    ctx.globalAlpha = alpha;
    ctx.beginPath();
    ctx.moveTo(0, height * pts[0]);
    for (let i = 1; i < pts.length; i += 2) ctx.lineTo(width * pts[i], height * pts[i + 1]);
    ctx.lineTo(width, height);
    ctx.lineTo(0, height);
    ctx.closePath();
    ctx.fill();
  };
  drawRidge([0.72, 0.14, 0.56, 0.29, 0.63, 0.47, 0.51, 0.68, 0.62, 0.85, 0.53, 1, 0.65], palette.ridgeFar, 0.46);
  drawRidge([0.82, 0.19, 0.67, 0.38, 0.74, 0.61, 0.65, 0.82, 0.73, 1, 0.68], palette.ridgeNear, 0.52);
  ctx.globalAlpha = 1;

  ctx.fillStyle = palette.sunColor;
  for (const m of dustMotes) {
    const mx = ((m.x + timeSec * m.vx) % 1) * width;
    const my = ((m.y + Math.sin(timeSec * 0.6 + m.phase) * 0.025) % 1) * height;
    ctx.globalAlpha = m.alpha * (0.65 + 0.35 * Math.sin(timeSec * 1.4 + m.phase));
    ctx.beginPath();
    ctx.arc(mx, my, m.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  const vig = ctx.createLinearGradient(0, height * 0.76, 0, height);
  vig.addColorStop(0, 'rgba(12,18,28,0)');
  vig.addColorStop(1, 'rgba(10,15,24,0.34)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, height * 0.76, width, height * 0.24);
}

function drawShieldPip(ctx, sx, sy, type) {
  ctx.save();
  const r = type === 'full' ? 9 : 7.5;
  ctx.translate(sx, sy);
  ctx.fillStyle = 'rgba(15, 23, 36, 0.85)';
  ctx.strokeStyle = type === 'full' ? '#fbbf24' : '#7dd3fc';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(0, -r); ctx.lineTo(r * 0.85, -r * 0.55); ctx.lineTo(r * 0.72, r * 0.45);
  ctx.lineTo(0, r * 1.05); ctx.lineTo(-r * 0.72, r * 0.45); ctx.lineTo(-r * 0.85, -r * 0.55);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = type === 'full' ? '#fbbf24' : '#7dd3fc';
  ctx.beginPath();
  if (type === 'full') {
    ctx.moveTo(0, -r * 0.55); ctx.lineTo(r * 0.46, -r * 0.25); ctx.lineTo(r * 0.38, r * 0.28);
    ctx.lineTo(0, r * 0.62); ctx.lineTo(-r * 0.38, r * 0.28); ctx.lineTo(-r * 0.46, -r * 0.25);
  } else {
    ctx.moveTo(0, -r * 0.58); ctx.lineTo(0, r * 0.68); ctx.lineTo(-r * 0.44, r * 0.28); ctx.lineTo(-r * 0.52, -r * 0.32);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawCoverPillar(ctx, layout, tile, palette, sx, sy) {
  const isFull = tile.terrain === 'full';
  const pw = layout.tileW * (isFull ? 0.24 : 0.28);
  const ph = layout.tileH * (isFull ? 0.24 : 0.28);
  const hPx = isFull ? 40 : 18;

  ctx.save();
  ctx.fillStyle = 'rgba(15, 18, 28, 0.24)';
  ctx.beginPath();
  ctx.ellipse(sx + 4, sy + 2, pw * 1.1, ph * 0.85, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = palette.pillarStone;
  ctx.beginPath();
  ctx.moveTo(sx - pw, sy - hPx); ctx.lineTo(sx, sy + ph - hPx); ctx.lineTo(sx, sy + ph); ctx.lineTo(sx - pw, sy);
  ctx.closePath(); ctx.fill();

  ctx.fillStyle = palette.pillarShade;
  ctx.beginPath();
  ctx.moveTo(sx, sy + ph - hPx); ctx.lineTo(sx + pw, sy - hPx); ctx.lineTo(sx + pw, sy); ctx.lineTo(sx, sy + ph);
  ctx.closePath(); ctx.fill();

  ctx.fillStyle = palette.capBevel;
  traceDiamond(ctx, sx, sy - hPx, pw, ph);
  ctx.fill();

  ctx.strokeStyle = '#181c28';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(sx, sy - ph - hPx); ctx.lineTo(sx + pw, sy - hPx); ctx.lineTo(sx + pw, sy);
  ctx.lineTo(sx, sy + ph); ctx.lineTo(sx - pw, sy); ctx.lineTo(sx - pw, sy - hPx);
  ctx.closePath(); ctx.stroke();

  if (isFull) {
    ctx.strokeStyle = 'rgba(224, 179, 92, 0.65)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(sx - pw * 0.88, sy - hPx * 0.66);
    ctx.lineTo(sx, sy + ph * 0.88 - hPx * 0.66);
    ctx.lineTo(sx + pw * 0.88, sy - hPx * 0.66);
    ctx.stroke();
  }
  drawShieldPip(ctx, sx + pw * 0.95, sy - hPx * 0.72, isFull ? 'full' : 'half');
  ctx.restore();
}

function drawBrassSluiceGate(ctx, layout, tile, sx, sy, timeSec) {
  ctx.save();
  const w = layout.tileW * 0.28;
  const h = 34;
  ctx.fillStyle = '#5c4d3c';
  ctx.strokeStyle = '#181d2a';
  ctx.lineWidth = 1.5;
  for (const side of [-1, 1]) {
    ctx.fillRect(sx + side * w * 0.68 - 5, sy - h, 10, h + 4);
    ctx.strokeRect(sx + side * w * 0.68 - 5, sy - h, 10, h + 4);
  }
  const gateDrop = tile.gateOpen ? 10 : 28;
  ctx.fillStyle = tile.gateOpen ? '#22d3ee' : '#8b5e34';
  ctx.fillRect(sx - w * 0.56, sy - h + 4, w * 1.12, gateDrop);
  ctx.strokeRect(sx - w * 0.56, sy - h + 4, w * 1.12, gateDrop);

  ctx.translate(sx, sy - h - 4);
  ctx.rotate(tile.gateOpen ? timeSec * 1.8 : 0.25);
  ctx.fillStyle = '#eab308';
  ctx.strokeStyle = '#422006';
  ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.arc(0, 0, 9, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3;
    ctx.beginPath(); ctx.moveTo(Math.cos(a) * 6, Math.sin(a) * 6); ctx.lineTo(Math.cos(a) * 12, Math.sin(a) * 12); ctx.stroke();
  }
  ctx.restore();
}

function drawOilCask(ctx, sx, sy) {
  ctx.save();
  ctx.fillStyle = 'rgba(10,12,20,0.28)';
  ctx.beginPath(); ctx.ellipse(sx, sy + 2, 13, 7, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#92400e';
  ctx.strokeStyle = '#18181b';
  ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.roundRect(sx - 10, sy - 22, 20, 22, 5); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#f59e0b';
  ctx.fillRect(sx - 10, sy - 14, 20, 4);
  ctx.fillStyle = '#fde68a';
  ctx.beginPath(); ctx.ellipse(sx, sy - 21, 8, 3.5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

export function drawSculptedTileBlock(ctx, state, layout, tile, palette, timeSec) {
  const hw = layout.tileW * 0.5;
  const hh = layout.tileH * 0.5;
  const { sx, sy } = tileToScreen(layout, tile.x, tile.y, tile.h);
  const edgeL = tile.y === state.rows - 1;
  const edgeR = tile.x === state.cols - 1;
  const drop = tile.h * layout.elevStep + (edgeL || edgeR ? 38 : 16);

  ctx.fillStyle = palette.faceLeft;
  ctx.beginPath();
  ctx.moveTo(sx - hw, sy); ctx.lineTo(sx, sy + hh); ctx.lineTo(sx, sy + hh + drop); ctx.lineTo(sx - hw, sy + drop);
  ctx.closePath(); ctx.fill();

  ctx.fillStyle = palette.faceRight;
  ctx.beginPath();
  ctx.moveTo(sx, sy + hh); ctx.lineTo(sx + hw, sy); ctx.lineTo(sx + hw, sy + drop); ctx.lineTo(sx, sy + hh + drop);
  ctx.closePath(); ctx.fill();

  if (edgeL || edgeR) {
    ctx.fillStyle = palette.plinthDeep;
    ctx.beginPath();
    if (edgeL) {
      ctx.moveTo(sx - hw, sy + drop - 16); ctx.lineTo(sx, sy + hh + drop - 16);
      ctx.lineTo(sx, sy + hh + drop); ctx.lineTo(sx - hw, sy + drop);
    }
    if (edgeR) {
      ctx.moveTo(sx, sy + hh + drop - 16); ctx.lineTo(sx + hw, sy + drop - 16);
      ctx.lineTo(sx + hw, sy + drop); ctx.lineTo(sx, sy + hh + drop);
    }
    ctx.closePath(); ctx.fill();
  }

  ctx.strokeStyle = 'rgba(20, 18, 22, 0.24)';
  ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(sx - hw, sy + 11); ctx.lineTo(sx, sy + hh + 11); ctx.lineTo(sx + hw, sy + 11); ctx.stroke();

  if (edgeL && tile.x % 2 === 1) {
    ctx.fillStyle = 'rgba(15, 20, 30, 0.34)';
    ctx.beginPath();
    ctx.arc(sx - hw * 0.48, sy + hh * 0.5 + drop - 4, 8, Math.PI, 0);
    ctx.lineTo(sx - hw * 0.48 + 8, sy + hh * 0.5 + drop + 6);
    ctx.lineTo(sx - hw * 0.48 - 8, sy + hh * 0.5 + drop + 6);
    ctx.closePath(); ctx.fill();
  }

  let topFill = palette.capTop[(tile.x * 7 + tile.y * 13) % palette.capTop.length];
  if (tile.terrain === 'dry_canal') topFill = palette.canalBed;
  else if (tile.terrain === 'lava') topFill = '#ea580c';
  else if (tile.terrain === 'water') topFill = palette.waterTop;

  ctx.fillStyle = topFill;
  traceDiamond(ctx, sx, sy, hw, hh);
  ctx.fill();

  if (tile.terrain === 'water') {
    const wg = ctx.createLinearGradient(sx, sy - hh, sx, sy + hh);
    wg.addColorStop(0, palette.waterTop);
    wg.addColorStop(1, palette.waterDeep);
    ctx.fillStyle = wg;
    traceDiamond(ctx, sx, sy, hw - 5, hh - 3);
    ctx.fill();

    const wave = Math.sin(timeSec * 3.2 + tile.x * 0.9 + tile.y * 0.7) * 3;
    ctx.strokeStyle = palette.waterFoam;
    ctx.globalAlpha = 0.55;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(sx - 16, sy - 2 + wave * 0.4);
    ctx.quadraticCurveTo(sx, sy - 6 - wave * 0.5, sx + 16, sy + 1 + wave * 0.4);
    ctx.stroke();
    ctx.globalAlpha = 1;

    if (edgeL || edgeR) {
      const wfGrad = ctx.createLinearGradient(sx, sy, sx, sy + hh + drop);
      wfGrad.addColorStop(0, palette.waterFoam);
      wfGrad.addColorStop(0.4, palette.waterTop);
      wfGrad.addColorStop(1, 'rgba(36, 184, 200, 0)');
      ctx.fillStyle = wfGrad;
      const sideSign = edgeL ? -1 : 1;
      ctx.beginPath();
      ctx.moveTo(sx + sideSign * 4, sy + hh - 4);
      ctx.lineTo(sx + sideSign * (hw * 0.55), sy + hh * 0.45);
      ctx.lineTo(sx + sideSign * (hw * 0.55), sy + hh * 0.45 + drop + 12);
      ctx.lineTo(sx + sideSign * 4, sy + hh + drop + 14);
      ctx.closePath(); ctx.fill();
    }
  } else if (tile.terrain === 'lava') {
    const pulse = 0.75 + 0.25 * Math.sin(timeSec * 2.6 + tile.x + tile.y);
    const lg = ctx.createRadialGradient(sx, sy, 4, sx, sy, hw * 0.7);
    lg.addColorStop(0, `rgba(254, 240, 138, ${pulse})`);
    lg.addColorStop(0.5, '#f97316');
    lg.addColorStop(1, '#9a3412');
    ctx.fillStyle = lg;
    traceDiamond(ctx, sx, sy, hw - 5, hh - 3);
    ctx.fill();
  } else if (tile.terrain === 'high_stone') {
    ctx.strokeStyle = 'rgba(224, 179, 92, 0.72)';
    ctx.lineWidth = 1.6;
    traceDiamond(ctx, sx, sy, hw - 10, hh - 5);
    ctx.stroke();
  } else {
    ctx.strokeStyle = 'rgba(40, 32, 24, 0.14)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(sx - hw * 0.45, sy - hh * 0.45); ctx.lineTo(sx + hw * 0.45, sy + hh * 0.45);
    ctx.stroke();
  }

  if (tile.oil) {
    ctx.fillStyle = 'rgba(120, 53, 15, 0.72)';
    ctx.strokeStyle = 'rgba(245, 158, 11, 0.65)';
    ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.ellipse(sx, sy, hw * 0.48, hh * 0.46, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }

  ctx.strokeStyle = 'rgba(24, 20, 18, 0.42)';
  ctx.lineWidth = 1.1;
  traceDiamond(ctx, sx, sy, hw, hh);
  ctx.stroke();

  ctx.strokeStyle = palette.capBevel;
  ctx.globalAlpha = 0.48;
  ctx.beginPath(); ctx.moveTo(sx - hw + 1, sy); ctx.lineTo(sx, sy - hh + 1); ctx.lineTo(sx + hw - 1, sy); ctx.stroke();
  ctx.globalAlpha = 1;

  if (tile.fire) {
    for (let f = -1; f <= 1; f++) {
      const flicker = Math.sin(timeSec * 9 + f * 2 + tile.x) * 3;
      ctx.fillStyle = f === 0 ? '#fde047' : '#f97316';
      ctx.beginPath();
      ctx.moveTo(sx + f * 9 - 5, sy + 2);
      ctx.quadraticCurveTo(sx + f * 9, sy - 20 + flicker, sx + f * 9 + 5, sy + 2);
      ctx.fill();
    }
  }
}

export function renderDioramaScene(ctx, state, ui, timeSec, dustMotes) {
  const layout = computeDioramaLayout(state, ctx.canvas.width, ctx.canvas.height);
  const palette = BIOME_PALETTES[state.biome] ?? BIOME_PALETTES.sunstone;
  drawWaterAndAtmosphere(ctx, layout, palette, timeSec, dustMotes);

  const order = [];
  for (let y = 0; y < state.rows; y++) {
    for (let x = 0; x < state.cols; x++) order.push(getTile(state, x, y));
  }
  order.sort((a, b) => (a.x + a.y) - (b.x + b.y) || a.h - b.h);
  for (const tile of order) drawSculptedTileBlock(ctx, state, layout, tile, palette, timeSec);

  drawTranslucentRangeOverlay(ctx, state, layout, ui, timeSec);

  const unitByPos = new Map();
  for (const u of state.units) if (u.alive) unitByPos.set(`${u.x},${u.y}`, u);

  for (const tile of order) {
    const { sx, sy } = tileToScreen(layout, tile.x, tile.y, tile.h);
    if (tile.terrain === 'half' || tile.terrain === 'full') drawCoverPillar(ctx, layout, tile, palette, sx, sy);
    else if (tile.terrain === 'gate') drawBrassSluiceGate(ctx, layout, tile, sx, sy, timeSec);
    else if (tile.terrain === 'oil_cask') drawOilCask(ctx, sx, sy);

    const unit = unitByPos.get(`${tile.x},${tile.y}`);
    if (unit) {
      drawUnitSilhouette(ctx, layout, unit, sx, sy, {
        isActive: unit.id === state.activeUnitId,
        isHovered: ui.hoveredTile && ui.hoveredTile.x === unit.x && ui.hoveredTile.y === unit.y,
        timeSec,
      });
    }
  }

  if (ui.activeForecast) {
    drawProjectileArcPreview(ctx, state, layout, ui.activeForecast, timeSec);
    drawKnockbackArrow(ctx, state, layout, ui.activeForecast, timeSec);
  }

  for (const unit of state.units) {
    if (!unit.alive) continue;
    const tile = getTile(state, unit.x, unit.y);
    const { sx, sy } = tileToScreen(layout, unit.x, unit.y, tile?.h ?? 0);
    const previewDmg = ui.activeForecast?.target?.id === unit.id ? ui.activeForecast.totalDamage : 0;
    drawOverheadTacticalBadge(ctx, unit, sx, sy, previewDmg, ui.activeForecast?.lethal && previewDmg > 0, timeSec);
  }

  renderActiveVfx(ctx, layout, timeSec);
  renderFloatingCallouts(ctx, layout, timeSec);
  return layout;
}
