/**
 * DOM HUD updates: portrait turn-order ribbon, compact side forecast card,
 * bottom ability dock, 24-op campaign atlas modal, and right-aligned victory debrief.
 */

import { ABILITY_CATALOG } from './unitRosterAndClasses.js';
import { BIOME_PALETTES, CAMPAIGN_OPERATIONS } from './campaignOperations.js';
import { buildInitiativeQueue } from './turnOrderAndTimeline.js';
import { getTile } from './gameStateStore.js';

function classIconSvg(cls, side) {
  const fill = side === 'hero' ? '#38bdf8' : '#fb7185';
  const trim = side === 'hero' ? '#fde047' : '#fda4af';
  const glyph = {
    shieldbreaker: `<rect x="6" y="7" width="10" height="12" rx="2" fill="${fill}" stroke="#0f1723" stroke-width="1.5"/><path d="M11 9v8M8 13h6" stroke="${trim}" stroke-width="1.6"/>`,
    halberdier: `<path d="M7 20L17 4M15 4l4 3-3 4z" stroke="${trim}" stroke-width="2" fill="${fill}"/>`,
    arbalest: `<path d="M7 6c7 2 7 10 0 12M6 12h13" stroke="${trim}" stroke-width="2" fill="none"/><polygon points="17,10 21,12 17,14" fill="${fill}"/>`,
    stormwright: `<path d="M13 4L8 12h4l-2 8 7-9h-4z" fill="${fill}" stroke="${trim}" stroke-width="1.1"/>`,
    sapper: `<circle cx="12" cy="12" r="6" fill="#d97706" stroke="${trim}" stroke-width="1.5"/><circle cx="10" cy="11" r="1.8" fill="#bae6fd"/><circle cx="14" cy="11" r="1.8" fill="#bae6fd"/>`,
    pikeman: `<path d="M6 20L18 4" stroke="${trim}" stroke-width="2"/><polygon points="15,4 20,3 18,8" fill="${fill}"/>`,
    raider: `<path d="M6 16c3-7 9-9 12-4" stroke="${trim}" stroke-width="2" fill="none"/><circle cx="16" cy="10" r="3" fill="${fill}"/>`,
    shieldman: `<path d="M6 6h12v7c0 4-6 7-6 7s-6-3-6-7z" fill="${fill}" stroke="${trim}" stroke-width="1.5"/>`,
    alchemist: `<circle cx="12" cy="14" r="5" fill="#f97316" stroke="${trim}" stroke-width="1.5"/><rect x="10" y="6" width="4" height="4" fill="#cbd5e1"/>`,
    ballista: `<path d="M5 12c5-4 9-4 14 0M12 6v12" stroke="${trim}" stroke-width="2" fill="none"/><circle cx="8" cy="17" r="2.3" fill="${fill}"/><circle cx="16" cy="17" r="2.3" fill="${fill}"/>`,
    juggernaut: `<path d="M5 8l3-4 4 3 4-3 3 4v10H5z" fill="${fill}" stroke="${trim}" stroke-width="1.5"/>`,
  };
  return `<svg viewBox="0 0 24 24" aria-hidden="true">${glyph[cls] ?? glyph.pikeman}</svg>`;
}

export function renderTurnOrderRibbon(state, onSelectHero) {
  const ribbon = document.getElementById('turn-ribbon');
  const opCode = document.getElementById('op-code');
  const opTitle = document.getElementById('op-title');
  const opObj = document.getElementById('op-objective');
  const turnBadge = document.getElementById('turn-badge');

  opCode.textContent = state.opNumber > 0 ? `OP ${String(state.opNumber).padStart(2, '0')}/24` : 'SKIRMISH';
  opTitle.textContent = state.title;
  const remaining = state.units.filter((u) => u.alive && u.side === 'enemy').length;
  opObj.textContent = remaining > 0 ? `${remaining} Hostile${remaining === 1 ? '' : 's'} Left` : 'Area Secured';

  turnBadge.textContent = state.phase === 'enemy'
    ? `ENEMY TURN · T${state.turn}`
    : `TURN ${state.turn}/${state.parTurns} PAR`;
  turnBadge.classList.toggle('enemy-turn', state.phase === 'enemy');

  const phaseBanner = document.getElementById('phase-banner');
  if (phaseBanner) {
    const activeEnemy = state.phase === 'enemy' ? state.units.find((u) => u.id === state.activeUnitId && u.alive) : null;
    phaseBanner.classList.toggle('hidden', state.phase !== 'enemy');
    if (activeEnemy) {
      phaseBanner.textContent = `ENEMY PHASE · ${activeEnemy.name.toUpperCase()} LOCKING FIRE`;
    }
  }

  const queue = buildInitiativeQueue(state).slice(0, 9);
  ribbon.innerHTML = '';
  for (const u of queue) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `turn-pip ${u.side}${u.id === state.activeUnitId ? ' active' : ''}${u.acted ? ' acted' : ''}`;
    btn.title = `${u.name} (${u.hp}/${u.maxHp} HP)`;
    const hpPct = Math.max(0, Math.min(100, Math.round((u.hp / u.maxHp) * 100)));
    btn.innerHTML = `${classIconSvg(u.cls, u.side)}<div class="pip-hp"><span></span></div>`;
    btn.querySelector('.pip-hp > span').style.width = `${hpPct}%`;
    if (u.side === 'hero' && !u.acted && state.phase === 'hero') {
      btn.addEventListener('click', () => onSelectHero(u.id));
    }
    ribbon.appendChild(btn);
  }
}

export function renderForecastPlaquette(forecast) {
  const card = document.getElementById('forecast-card');
  if (!forecast) {
    card.classList.add('hidden');
    return;
  }
  card.classList.remove('hidden');

  document.getElementById('fc-ability').textContent = forecast.ability.name.toUpperCase();
  document.getElementById('fc-lethal').classList.toggle('hidden', !forecast.lethal);
  document.getElementById('fc-dmg').textContent = forecast.totalDamage > 0 ? `${forecast.totalDamage} DMG` : forecast.ability.tag || 'UTILITY';
  document.getElementById('fc-hit').textContent = `${forecast.hitChance}% HIT`;

  const tgtName = forecast.target
    ? forecast.target.name
    : forecast.ability.targetSide === 'tile'
      ? 'Destination Tile'
      : 'Brass Sluice / Obstacle';
  document.getElementById('fc-target-name').textContent = tgtName;

  const hpRemEl = document.getElementById('fc-hp-rem');
  const hpCutEl = document.getElementById('fc-hp-cut');
  const hpTextEl = document.getElementById('fc-hp-text');

  if (forecast.target) {
    const after = Math.max(0, forecast.target.hp - Math.max(0, forecast.totalDamage - forecast.target.shield));
    hpTextEl.textContent = `${forecast.target.hp} → ${after}`;
    const remPct = Math.round((after / forecast.target.maxHp) * 100);
    const cutPct = Math.max(0, Math.round(((forecast.target.hp - after) / forecast.target.maxHp) * 100));
    hpRemEl.style.width = `${remPct}%`;
    hpCutEl.style.width = `${cutPct}%`;
  } else {
    hpTextEl.textContent = '100% TRIGGER';
    hpRemEl.style.width = '100%';
    hpCutEl.style.width = '0%';
  }

  const chipsEl = document.getElementById('fc-chips');
  chipsEl.innerHTML = '';
  for (const c of forecast.chips) {
    const span = document.createElement('span');
    span.className = `fc-chip ${c.kind || ''}`;
    span.textContent = c.label;
    chipsEl.appendChild(span);
  }
}

export function renderBottomAbilityDock(state, canUndo, onSelectAbility) {
  const active = state.units.find((u) => u.id === state.activeUnitId && u.alive);
  const portraitEl = document.getElementById('active-portrait');
  const nameEl = document.getElementById('active-name');
  const metaEl = document.getElementById('active-meta');
  const barEl = document.getElementById('ability-bar');

  if (!active) {
    portraitEl.innerHTML = '';
    nameEl.textContent = state.phase === 'enemy' ? 'Enemy Phase' : 'Squad Ready';
    metaEl.textContent = state.phase === 'enemy' ? 'Resolving hostiles...' : 'End Turn to advance';
    barEl.innerHTML = '';
  } else {
    portraitEl.innerHTML = classIconSvg(active.cls, active.side);
    const tile = getTile(state, active.x, active.y);
    nameEl.textContent = active.name;
    metaEl.textContent = `HP ${active.hp}/${active.maxHp}${active.shield ? ` (+${active.shield})` : ''} · MOV ${active.moveRange} · H${tile?.h ?? 0}`;

    barEl.innerHTML = '';
    active.abilities.forEach((abId, idx) => {
      const ab = ABILITY_CATALOG[abId];
      if (!ab) return;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `ability-btn${state.selectedAbilityId === abId ? ' selected' : ''}`;
      btn.disabled = active.acted || state.phase !== 'hero';
      btn.innerHTML = `
        <div class="ab-top">
          <span><span class="ab-key">[${idx + 1}]</span>${ab.name}</span>
          <span class="ab-tag">${ab.damage > 0 ? `${ab.damage} DMG` : ab.tag}</span>
        </div>
        <div class="ab-sub">${ab.tag} · R${ab.minRange}-${ab.maxRange}</div>
      `;
      btn.addEventListener('click', () => onSelectAbility(abId));
      barEl.appendChild(btn);
    });
  }

  document.getElementById('btn-undo').disabled = !canUndo || state.phase !== 'hero';
  document.getElementById('btn-end-turn').disabled = state.phase !== 'hero';
}

export function renderCombatLog(state) {
  const el = document.getElementById('combat-log');
  el.innerHTML = '';
  const recent = state.logs.slice(-2);
  for (const item of recent) {
    const line = document.createElement('div');
    line.className = `log-line ${item.kind}`;
    line.textContent = item.text;
    el.appendChild(line);
  }
}

export function renderVictoryLedger(state, clearedOps, handlers) {
  const panel = document.getElementById('victory-panel');
  if (state.phase !== 'victory' && state.phase !== 'defeat') {
    panel.classList.add('hidden');
    return;
  }
  panel.classList.remove('hidden');
  const isWin = state.phase === 'victory';
  const rank = !isWin
    ? 'SQUAD ROUTED'
    : state.turn <= state.parTurns && state.metrics.casualties === 0
      ? 'GOLD S-RANK'
      : state.metrics.casualties === 0
        ? 'SILVER A-RANK'
        : 'VICTORY B-RANK';

  const cellsHtml = CAMPAIGN_OPERATIONS.map((m) => {
    const isCleared = clearedOps.has(m.number);
    const isCur = m.number === state.opNumber;
    return `<div class="vic-op-cell${isCleared ? ' cleared' : ''}${isCur ? ' current' : ''}">OP ${String(m.number).padStart(2, '0')}</div>`;
  }).join('');

  panel.innerHTML = `
    <div class="vic-eyebrow">${isWin ? 'Operation Accomplished' : 'Tactical Setback'}</div>
    <div class="vic-head">
      <div class="vic-title">${isWin ? 'OPERATION CLEARED' : 'OPERATION FAILED'}</div>
      <div class="vic-rank${isWin ? '' : ' defeat'}">${rank}</div>
    </div>
    <div class="vic-stats">
      <div class="vic-stat">
        <div class="vic-stat-k">Turn Par</div>
        <div class="vic-stat-v">${state.turn} / ${state.parTurns} PAR</div>
      </div>
      <div class="vic-stat">
        <div class="vic-stat-k">Squad Casualties</div>
        <div class="vic-stat-v">${state.metrics.casualties} Casualties</div>
      </div>
      <div class="vic-stat">
        <div class="vic-stat-k">High Ground & Combos</div>
        <div class="vic-stat-v">+${state.metrics.highGroundDamage + state.metrics.comboDamage} DMG</div>
      </div>
      <div class="vic-stat">
        <div class="vic-stat-k">Cover Deflections</div>
        <div class="vic-stat-v">${state.metrics.coverDeflections} Blocked</div>
      </div>
    </div>
    <div class="vic-progress-title">24-Operation Campaign Progression (${clearedOps.size}/24 Cleared)</div>
    <div class="vic-op-grid">${cellsHtml}</div>
    <div class="vic-actions">
      ${isWin && state.opNumber > 0 && state.opNumber < 24 ? '<button id="vic-next" class="action-btn primary" type="button">Next Operation →</button>' : ''}
      <button id="vic-replay" class="action-btn" type="button">Replay</button>
      <button id="vic-atlas" class="action-btn" type="button">Campaign Atlas</button>
    </div>
  `;

  panel.querySelector('#vic-next')?.addEventListener('click', handlers.onNext);
  panel.querySelector('#vic-replay')?.addEventListener('click', handlers.onReplay);
  panel.querySelector('#vic-atlas')?.addEventListener('click', handlers.onAtlas);
}

export function renderCampaignAtlas(currentOpNumber, clearedOps, onChooseOp) {
  const grid = document.getElementById('campaign-grid');
  grid.innerHTML = '';
  const biomeOrder = ['sunstone', 'ambermill', 'basalt', 'cloudspire'];

  for (const bId of biomeOrder) {
    const pal = BIOME_PALETTES[bId];
    const group = document.createElement('div');
    group.className = 'biome-group';
    group.innerHTML = `<div class="biome-title">${pal.name}</div><div class="op-list"></div>`;
    const list = group.querySelector('.op-list');

    for (const op of CAMPAIGN_OPERATIONS.filter((o) => o.biome === bId)) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `op-card${op.number === currentOpNumber ? ' current' : ''}${clearedOps.has(op.number) ? ' cleared' : ''}`;
      btn.innerHTML = `
        <div class="op-card-num">OP ${String(op.number).padStart(2, '0')} · PAR ${op.parTurns}${clearedOps.has(op.number) ? ' ★' : ''}</div>
        <div class="op-card-name">${op.title}</div>
        <div class="op-card-meta">${op.objective}</div>
      `;
      btn.addEventListener('click', () => onChooseOp(op.number));
      list.appendChild(btn);
    }
    grid.appendChild(group);
  }
}
