/**
 * Multi-part vector-painted unit silhouettes, iconic class equipment,
 * team selection rings, and overhead tactical HP/Lethal badges.
 */

export function drawClassEquipment(ctx, unit, sx, sy) {
  const isHero = unit.side === 'hero';
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#0f1723';
  ctx.lineWidth = 1.8;

  if (unit.cls === 'shieldbreaker') {
    // Broad warhammer raised right, tower shield left
    ctx.fillStyle = '#94a3b8';
    ctx.beginPath();
    ctx.moveTo(sx + 10, sy - 20);
    ctx.lineTo(sx + 17, sy - 46);
    ctx.stroke();
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(sx + 11, sy - 50, 13, 9);
    ctx.strokeRect(sx + 11, sy - 50, 13, 9);

    // Kite/Tower Shield
    ctx.fillStyle = '#1d4ed8';
    ctx.beginPath();
    ctx.moveTo(sx - 18, sy - 38);
    ctx.lineTo(sx - 4, sy - 38);
    ctx.lineTo(sx - 5, sy - 16);
    ctx.lineTo(sx - 11, sy - 9);
    ctx.lineTo(sx - 17, sy - 16);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Gold sun crest & shield boss highlight
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(sx - 11, sy - 34);
    ctx.lineTo(sx - 11, sy - 16);
    ctx.moveTo(sx - 15, sy - 26);
    ctx.lineTo(sx - 7, sy - 26);
    ctx.stroke();
    ctx.fillStyle = '#fef08a';
    ctx.beginPath(); ctx.arc(sx - 11, sy - 26, 2.2, 0, Math.PI * 2); ctx.fill();
  } else if (unit.cls === 'halberdier') {
    // Long diagonal crimson-tasseled halberd
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(sx - 10, sy - 4);
    ctx.lineTo(sx + 16, sy - 56);
    ctx.stroke();

    ctx.fillStyle = '#e2e8f0';
    ctx.strokeStyle = '#0f1723';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(sx + 14, sy - 53);
    ctx.lineTo(sx + 21, sy - 62);
    ctx.lineTo(sx + 22, sy - 44);
    ctx.lineTo(sx + 12, sy - 46);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Crimson tassel
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.moveTo(sx + 11, sy - 44);
    ctx.lineTo(sx + 17, sy - 38);
    ctx.lineTo(sx + 9, sy - 37);
    ctx.closePath();
    ctx.fill();
  } else if (unit.cls === 'arbalest') {
    // Hooded cloak + drawn recurve bow/arbalest
    ctx.fillStyle = '#0f766e';
    ctx.beginPath();
    ctx.moveTo(sx - 13, sy - 38);
    ctx.lineTo(sx - 19, sy - 14);
    ctx.lineTo(sx - 6, sy - 12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Bow limbs
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(sx + 9, sy - 29, 14, -Math.PI * 0.45, Math.PI * 0.45);
    ctx.stroke();

    // Glowing nocked sunbolt
    ctx.strokeStyle = '#fef08a';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(sx + 4, sy - 29);
    ctx.lineTo(sx + 24, sy - 31);
    ctx.stroke();
  } else if (unit.cls === 'stormwright') {
    // Crescent lightning staff + crackling cyan orb
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(sx + 12, sy - 4);
    ctx.lineTo(sx + 14, sy - 52);
    ctx.stroke();

    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(sx + 14, sy - 55, 7, Math.PI * 0.25, Math.PI * 1.65);
    ctx.stroke();

    ctx.fillStyle = '#bae6fd';
    ctx.beginPath();
    ctx.arc(sx + 14, sy - 55, 3.6, 0, Math.PI * 2);
    ctx.fill();
  } else if (unit.cls === 'sapper') {
    // Bronze mortar backpack + heavy brass wrench
    ctx.fillStyle = '#b45309';
    ctx.fillRect(sx - 16, sy - 42, 9, 19);
    ctx.strokeRect(sx - 16, sy - 42, 9, 19);
    ctx.fillStyle = '#fbbf24';
    ctx.fillRect(sx + 10, sy - 38, 5, 22);
    ctx.strokeRect(sx + 10, sy - 38, 5, 22);
    ctx.beginPath();
    ctx.arc(sx + 12, sy - 40, 5.5, 0.4, Math.PI * 1.6);
    ctx.fill();
    ctx.stroke();
  } else if (unit.cls === 'pikeman') {
    ctx.strokeStyle = '#713f12';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(sx + 10, sy - 4);
    ctx.lineTo(sx - 14, sy - 56);
    ctx.stroke();
    ctx.fillStyle = '#cbd5e1';
    ctx.beginPath();
    ctx.moveTo(sx - 14, sy - 56);
    ctx.lineTo(sx - 18, sy - 64);
    ctx.lineTo(sx - 10, sy - 59);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (unit.cls === 'raider') {
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(sx - 12, sy - 32);
    ctx.quadraticCurveTo(sx - 22, sy - 46, sx - 11, sy - 48);
    ctx.stroke();
    ctx.fillStyle = '#e2e8f0';
    ctx.beginPath();
    ctx.arc(sx - 11, sy - 48, 3, 0, Math.PI * 2);
    ctx.fill();
  } else if (unit.cls === 'shieldman') {
    ctx.fillStyle = '#64748b';
    ctx.beginPath();
    ctx.roundRect(sx - 20, sy - 42, 16, 30, 3);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#f43f5e';
    ctx.fillRect(sx - 16, sy - 35, 8, 12);
  } else if (unit.cls === 'alchemist') {
    ctx.fillStyle = '#f97316';
    ctx.beginPath();
    ctx.arc(sx - 14, sy - 30, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.arc(sx - 14, sy - 32, 2.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (unit.cls === 'juggernaut') {
    ctx.fillStyle = '#334155';
    ctx.fillRect(sx - 20, sy - 46, 10, 32);
    ctx.strokeRect(sx - 20, sy - 46, 10, 32);
    ctx.fillStyle = '#e11d48';
    ctx.beginPath();
    ctx.moveTo(sx - 20, sy - 46);
    ctx.lineTo(sx - 24, sy - 58);
    ctx.lineTo(sx - 14, sy - 48);
    ctx.closePath();
    ctx.fill();
  }

  if (!isHero && unit.cls === 'ballista') {
    // Wheeled Siege Ballista silhouette
    ctx.fillStyle = '#78350f';
    ctx.fillRect(sx - 16, sy - 22, 32, 10);
    ctx.strokeRect(sx - 16, sy - 22, 32, 10);

    // Bow arms
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(sx - 22, sy - 32);
    ctx.quadraticCurveTo(sx, sy - 20, sx + 22, sy - 32);
    ctx.stroke();

    // Taut string & siege bolt
    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(sx - 22, sy - 32);
    ctx.lineTo(sx, sy - 16);
    ctx.lineTo(sx + 22, sy - 32);
    ctx.stroke();

    ctx.strokeStyle = '#fda4af';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(sx - 18, sy - 26);
    ctx.lineTo(sx + 4, sy - 20);
    ctx.stroke();

    // Twin spoked wooden wheels
    for (const wx of [sx - 12, sx + 12]) {
      ctx.fillStyle = '#92400e';
      ctx.strokeStyle = '#0f1723';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(wx, sy - 9, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#e2e8f0';
      ctx.beginPath();
      ctx.arc(wx, sy - 9, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

export function drawUnitSilhouette(ctx, layout, unit, sx, sy, opts) {
  const { isActive, isHovered, timeSec } = opts;
  const isHero = unit.side === 'hero';
  const bob = Math.sin(timeSec * 2.8 + unit.x * 1.3 + unit.y) * 1.4;

  ctx.save();
  // Ground contact shadow
  ctx.fillStyle = 'rgba(8, 12, 20, 0.36)';
  ctx.beginPath();
  ctx.ellipse(sx, sy + 2, 18, 9, 0, 0, Math.PI * 2);
  ctx.fill();

  // Team selection ring + gold active halo
  const ringColor = isActive ? '#fbbf24' : isHero ? '#38bdf8' : '#fb7185';
  ctx.strokeStyle = ringColor;
  ctx.lineWidth = isActive ? 2.8 : isHovered ? 2.4 : 1.8;
  ctx.beginPath();
  ctx.ellipse(sx, sy + 1, 21, 10.5, 0, 0, Math.PI * 2);
  ctx.stroke();

  if (isActive) {
    ctx.fillStyle = 'rgba(251, 191, 36, 0.16)';
    ctx.fill();
  }

  const uy = sy + bob;

  if (unit.cls === 'ballista') {
    drawClassEquipment(ctx, unit, sx, uy);
    ctx.restore();
    return;
  }

  // Body proportions (~56-64px tall)
  const scale = unit.cls === 'juggernaut' ? 1.18 : 1.04;
  ctx.translate(sx, uy);
  ctx.scale(scale, scale);

  const primary = isHero
    ? unit.cls === 'arbalest'
      ? '#0d9488'
      : unit.cls === 'stormwright'
        ? '#0284c7'
        : unit.cls === 'sapper'
          ? '#d97706'
          : '#2563eb'
    : unit.cls === 'alchemist'
      ? '#ea580c'
      : '#be123c';

  const trim = isHero ? '#fde047' : '#fda4af';

  ctx.strokeStyle = '#0f1723';
  ctx.lineWidth = 2;

  // Sculpted 3/4 stance boots
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(-8, -14, 6, 13);
  ctx.strokeRect(-8, -14, 6, 13);
  ctx.fillStyle = '#334155';
  ctx.fillRect(1, -15, 7, 15);
  ctx.strokeRect(1, -15, 7, 15);

  // Armored torso + waist belt + tunic hem
  ctx.fillStyle = primary;
  ctx.beginPath();
  ctx.moveTo(-12, -37);
  ctx.lineTo(12, -37);
  ctx.lineTo(10, -13);
  ctx.lineTo(-10, -13);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#475569';
  ctx.fillRect(-10, -21, 20, 4);
  ctx.strokeRect(-10, -21, 20, 4);
  ctx.fillStyle = trim;
  ctx.fillRect(-2, -21, 4, 4);

  // Shoulder pauldrons with rim sheen
  ctx.fillStyle = trim;
  ctx.beginPath();
  ctx.ellipse(-10, -35, 5.4, 4.2, -0.3, 0, Math.PI * 2);
  ctx.ellipse(10, -35, 5.4, 4.2, 0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.arc(-10, -36, 3.2, Math.PI, 0);
  ctx.arc(10, -36, 3.2, Math.PI, 0);
  ctx.stroke();
  ctx.strokeStyle = '#0f1723';
  ctx.lineWidth = 2;

  // Head & expressive brow shadow
  ctx.fillStyle = '#f1c27d';
  ctx.beginPath();
  ctx.arc(0, -45, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(-3.5, -45.5, 2, 2);
  ctx.fillRect(1.5, -45.5, 2, 2);

  if (unit.cls === 'halberdier') {
    // Plumed helm
    ctx.fillStyle = '#cbd5e1';
    ctx.beginPath();
    ctx.arc(0, -47, 7.5, Math.PI, 0);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.moveTo(-2, -53);
    ctx.quadraticCurveTo(4, -66, 11, -54);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (unit.cls === 'arbalest' || unit.cls === 'raider' || unit.cls === 'alchemist') {
    // Pointed hood + brim shadow
    ctx.fillStyle = primary;
    ctx.beginPath();
    ctx.moveTo(-8, -44);
    ctx.lineTo(0, -57);
    ctx.lineTo(8, -44);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = 'rgba(15,23,36,0.55)';
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(-6, -45); ctx.quadraticCurveTo(0, -47, 6, -45); ctx.stroke();
    ctx.strokeStyle = '#0f1723';
    ctx.lineWidth = 2;
  } else if (unit.cls === 'stormwright') {
    // Horned arcane crown collar
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.moveTo(-7, -49);
    ctx.lineTo(-10, -59);
    ctx.lineTo(-2, -51);
    ctx.lineTo(2, -51);
    ctx.lineTo(10, -59);
    ctx.lineTo(7, -49);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (unit.cls === 'sapper') {
    // Brass goggles helm
    ctx.fillStyle = '#b45309';
    ctx.beginPath();
    ctx.arc(0, -47, 7.5, Math.PI, 0);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#7dd3fc';
    ctx.fillRect(-5, -48, 4, 3);
    ctx.fillRect(1, -48, 4, 3);
  } else if (unit.cls === 'juggernaut') {
    // Horned dread helm
    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.arc(0, -47, 8, Math.PI, 0);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#e2e8f0';
    ctx.beginPath();
    ctx.moveTo(-7, -49);
    ctx.lineTo(-14, -60);
    ctx.lineTo(-4, -52);
    ctx.moveTo(7, -49);
    ctx.lineTo(14, -60);
    ctx.lineTo(4, -52);
    ctx.fill();
    ctx.stroke();
  } else {
    // Visor crest helm
    ctx.fillStyle = isHero ? '#e2e8f0' : '#475569';
    ctx.beginPath();
    ctx.arc(0, -47, 7.5, Math.PI, 0);
    ctx.fill();
    ctx.stroke();
  }

  ctx.setTransform(1, 0, 0, 1, 0, 0);
  drawClassEquipment(ctx, unit, sx, uy);

  if (unit.acted && isHero) {
    ctx.fillStyle = 'rgba(15, 23, 36, 0.35)';
    ctx.beginPath();
    ctx.arc(sx, uy - 24, 14, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function drawOverheadTacticalBadge(ctx, unit, sx, sy, previewDmg = 0, isLethal = false, timeSec = 0) {
  const barW = 38;
  const barH = 6;
  const x = Math.round(sx - barW / 2);
  const y = Math.round(sy - (unit.cls === 'juggernaut' ? 76 : 66));

  ctx.save();
  // Backing plate
  ctx.fillStyle = 'rgba(10, 15, 25, 0.88)';
  ctx.strokeStyle = isLethal ? '#fde047' : 'rgba(255, 255, 255, 0.25)';
  ctx.lineWidth = isLethal ? 1.8 : 1;
  ctx.beginPath();
  ctx.roundRect(x - 2, y - 2, barW + 4, barH + 4, 3);
  ctx.fill();
  ctx.stroke();

  const ratio = Math.max(0, unit.hp / unit.maxHp);
  const fillW = Math.round(barW * ratio);
  ctx.fillStyle = unit.side === 'hero' ? '#38bdf8' : '#f43f5e';
  ctx.fillRect(x, y, fillW, barH);

  // Pulsing forecast cut preview inside HP bar + segment ticks
  const afterHp = previewDmg > 0 ? Math.max(0, unit.hp - Math.max(0, previewDmg - unit.shield)) : unit.hp;
  if (previewDmg > 0) {
    const afterW = Math.round(barW * (afterHp / unit.maxHp));
    const pulse = 0.55 + 0.45 * Math.sin(timeSec * 8);
    ctx.fillStyle = `rgba(253, 224, 71, ${pulse})`;
    ctx.fillRect(x + afterW, y, fillW - afterW, barH);
  }
  ctx.fillStyle = 'rgba(10, 15, 25, 0.55)';
  const ticks = Math.max(2, Math.round(unit.maxHp / 8));
  for (let t = 1; t < ticks; t++) {
    ctx.fillRect(x + Math.round((barW * t) / ticks), y, 1, barH);
  }

  if (unit.shield > 0) {
    ctx.fillStyle = '#93c5fd';
    ctx.fillRect(x, y - 4, Math.min(barW, unit.shield * 4), 2.5);
  }

  if (unit.overwatch) {
    ctx.fillStyle = '#fbbf24';
    ctx.beginPath();
    ctx.arc(x + barW + 6, y + 3, 3.2, 0, Math.PI * 2);
    ctx.fill();
  }

  if (isLethal) {
    const label = `LETHAL ${unit.hp}→${afterHp}`;
    ctx.font = '800 9px "Avenir Next", system-ui, sans-serif';
    const w = Math.round(ctx.measureText(label).width + 10);
    ctx.fillStyle = 'rgba(20, 14, 18, 0.92)';
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.roundRect(sx - w * 0.5, y - 18, w, 14, 4); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fef08a';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, sx, y - 10.5);
  }
  ctx.restore();
}
