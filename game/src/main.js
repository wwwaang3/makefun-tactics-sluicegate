/**
 * Sluicegate Tactics bootstrap and main GameController orchestrating gameplay,
 * animations, AI enemy resolution, and HUD synchronization.
 */

import { CAMPAIGN_OPERATIONS, createSkirmishOperation } from './campaignOperations.js';
import { createBattleState, getTile, getUnitAt, checkBattleOutcome, pushCombatLog } from './gameStateStore.js';
import { computeReachableTiles, findShortestGridPath, getAbilityTargetTiles } from './gridPathfinder.js';
import { calculateCombatForecast } from './damageAndHitForecast.js';
import { resolveAttackAction } from './missReasonAndCombatResolver.js';
import { advanceActiveTurn, selectNextReadyHero, triggerOverwatchReaction } from './turnOrderAndTimeline.js';
import { computeEnemyThreatMap, planEnemyTurnAction } from './enemyTacticalAI.js';
import { renderDioramaScene, tileToScreen } from './isometricDioramaRenderer.js';
import {
  clearAllVfx,
  spawnComboChainVfx,
  spawnFloodSplashVfx,
  spawnHitCallout,
  spawnMissRicochetVfx,
  updateVfx,
} from './vfxAndFloatingCallouts.js';
import {
  renderBottomAbilityDock,
  renderCampaignAtlas,
  renderCombatLog,
  renderForecastPlaquette,
  renderTurnOrderRibbon,
  renderVictoryLedger,
} from './tacticalHudAndModals.js';
import { bindBoardPointerEvents, executeUndoAction, pushUndoSnapshot } from './inputUndoAndHotkeys.js';
import {
  isAudioMuted,
  playMissRicochetSound,
  playTacticalSfx,
  playVictoryFanfare,
  toggleAudioMute,
} from './proceduralAudioSynth.js';

export class GameController {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.state = null;
    this.layout = null;
    this.undoStack = [];
    this.clearedOps = new Set();
    this.currentOp = CAMPAIGN_OPERATIONS[0];
    this.ui = {
      hoveredTile: null,
      reachableTiles: [],
      abilityTargets: [],
      activeForecast: null,
      threatMap: null,
      showThreat: false,
    };
    this.dustMotes = Array.from({ length: 28 }, (_, i) => ({
      x: ((i * 73) % 100) / 100,
      y: ((i * 41) % 100) / 100,
      vx: 0.004 + (i % 5) * 0.0015,
      r: 1.1 + (i % 3) * 0.7,
      alpha: 0.22 + (i % 4) * 0.08,
      phase: i * 0.7,
    }));
    this.lastTime = 0;
    this.enemyTimer = null;
  }

  init() {
    this.bindDomControls();
    bindBoardPointerEvents(
      this.canvas,
      () => ({ state: this.state, layout: this.layout }),
      {
        onHoverTile: (tile) => this.handleHoverTile(tile),
        onClickTile: (x, y) => this.handleClickTile(x, y),
        onAbilityKey: (idx) => this.handleAbilityHotkey(idx),
        onCycleHero: () => this.cycleHero(),
        onUndo: () => this.undo(),
        onEndTurn: () => this.endHeroTurn(),
        onToggleThreat: () => this.toggleThreat(),
        onToggleCampaign: () => this.toggleCampaignModal(),
        onReset: () => this.loadOperation(this.currentOp),
        onToggleAudio: () => this.toggleAudio(),
        onEscape: () => this.closeModals(),
      },
    );
    this.loadOperation(CAMPAIGN_OPERATIONS[0]);
    this.handleResize();
    window.addEventListener('resize', () => this.handleResize());
    requestAnimationFrame((ts) => this.loop(ts));
  }

  handleResize() {
    const w = Math.max(960, window.innerWidth);
    const h = Math.max(600, window.innerHeight);
    this.canvas.width = w;
    this.canvas.height = h;
  }

  bindDomControls() {
    document.getElementById('btn-threat').addEventListener('click', () => this.toggleThreat());
    document.getElementById('btn-campaign').addEventListener('click', () => this.toggleCampaignModal(true));
    document.getElementById('btn-skirmish').addEventListener('click', () => {
      const seed = Number(document.getElementById('skirmish-seed-input')?.value || 4042);
      this.loadOperation(createSkirmishOperation(seed));
    });
    document.getElementById('btn-audio').addEventListener('click', () => this.toggleAudio());
    document.getElementById('btn-undo').addEventListener('click', () => this.undo());
    document.getElementById('btn-end-turn').addEventListener('click', () => this.endHeroTurn());
    document.getElementById('btn-reset').addEventListener('click', () => this.loadOperation(this.currentOp));
    document.getElementById('btn-close-modal').addEventListener('click', () => this.toggleCampaignModal(false));
    document.getElementById('btn-launch-skirmish').addEventListener('click', () => {
      const seed = Number(document.getElementById('skirmish-seed-input')?.value || 4042);
      this.toggleCampaignModal(false);
      this.loadOperation(createSkirmishOperation(seed));
    });
  }

  loadOperation(operation) {
    if (this.enemyTimer) {
      clearTimeout(this.enemyTimer);
      this.enemyTimer = null;
    }
    this.currentOp = operation;
    this.state = createBattleState(operation);
    this.undoStack = [];
    this.ui.hoveredTile = null;
    this.ui.activeForecast = null;
    clearAllVfx();
    this.refreshDerivedUi();
  }

  refreshDerivedUi() {
    const active = this.state.units.find((u) => u.id === this.state.activeUnitId && u.alive);
    if (active && active.side === 'hero' && this.state.phase === 'hero') {
      this.ui.reachableTiles = active.moved ? [] : computeReachableTiles(this.state, active).reachable;
      this.ui.abilityTargets = active.acted ? [] : getAbilityTargetTiles(this.state, active, this.state.selectedAbilityId);
    } else {
      this.ui.reachableTiles = [];
      this.ui.abilityTargets = [];
    }
    const focusEnemyId = this.state.phase === 'enemy' ? this.state.activeUnitId : null;
    this.ui.threatMap = computeEnemyThreatMap(this.state, focusEnemyId);
    this.updateHoverForecast();
    this.syncHud();
  }

  syncHud() {
    renderTurnOrderRibbon(this.state, (heroId) => this.selectHero(heroId));
    renderBottomAbilityDock(this.state, this.undoStack.length > 0, (abId) => this.selectAbility(abId));
    renderForecastPlaquette(this.ui.activeForecast);
    renderCombatLog(this.state);
    renderVictoryLedger(this.state, this.clearedOps, {
      onNext: () => {
        const nextOp = CAMPAIGN_OPERATIONS.find((o) => o.number === this.state.opNumber + 1);
        if (nextOp) this.loadOperation(nextOp);
      },
      onReplay: () => this.loadOperation(this.currentOp),
      onAtlas: () => this.toggleCampaignModal(true),
    });
    document.getElementById('btn-threat').classList.toggle('active', this.ui.showThreat);
    document.getElementById('btn-audio').textContent = isAudioMuted() ? 'SFX Off' : 'SFX On';
  }

  updateHoverForecast() {
    const active = this.state.units.find((u) => u.id === this.state.activeUnitId && u.alive);
    const ht = this.ui.hoveredTile;
    if (!active || active.side !== 'hero' || active.acted || !ht || this.state.phase !== 'hero') {
      this.ui.activeForecast = null;
      return;
    }
    const isValid = this.ui.abilityTargets.some((t) => t.x === ht.x && t.y === ht.y);
    if (!isValid) {
      this.ui.activeForecast = null;
      return;
    }
    this.ui.activeForecast = calculateCombatForecast(this.state, active, ht.x, ht.y, this.state.selectedAbilityId);
  }

  handleHoverTile(tile) {
    const prev = this.ui.hoveredTile;
    if (prev?.x === tile?.x && prev?.y === tile?.y) return;
    this.ui.hoveredTile = tile;
    this.updateHoverForecast();
    renderForecastPlaquette(this.ui.activeForecast);
  }

  selectHero(heroId) {
    const hero = this.state.units.find((u) => u.id === heroId && u.alive && u.side === 'hero' && !u.acted);
    if (!hero || this.state.phase !== 'hero') return;
    this.state.activeUnitId = hero.id;
    this.state.selectedAbilityId = hero.abilities[0];
    playTacticalSfx('ui');
    this.refreshDerivedUi();
  }

  selectAbility(abilityId) {
    const active = this.state.units.find((u) => u.id === this.state.activeUnitId && u.alive);
    if (!active || !active.abilities.includes(abilityId) || active.acted) return;
    this.state.selectedAbilityId = abilityId;
    playTacticalSfx('ui');
    this.refreshDerivedUi();
  }

  handleAbilityHotkey(idx) {
    const active = this.state.units.find((u) => u.id === this.state.activeUnitId && u.alive);
    if (!active || !active.abilities[idx]) return;
    this.selectAbility(active.abilities[idx]);
  }

  cycleHero() {
    if (this.state.phase !== 'hero') return;
    const ready = this.state.units.filter((u) => u.alive && u.side === 'hero' && !u.acted);
    if (ready.length === 0) return;
    const curIdx = ready.findIndex((u) => u.id === this.state.activeUnitId);
    const next = ready[(curIdx + 1) % ready.length];
    this.selectHero(next.id);
  }

  handleClickTile(x, y) {
    if (this.state.phase !== 'hero') return;
    const active = this.state.units.find((u) => u.id === this.state.activeUnitId && u.alive);
    const clickedUnit = getUnitAt(this.state, x, y);

    // Clicking a valid ability target executes the ability
    const isAbilityTarget = active && !active.acted && this.ui.abilityTargets.some((t) => t.x === x && t.y === y);
    if (isAbilityTarget) {
      this.executeHeroAbility(active, x, y, this.state.selectedAbilityId);
      return;
    }

    // Clicking another ready hero switches focus
    if (clickedUnit && clickedUnit.side === 'hero' && !clickedUnit.acted) {
      this.selectHero(clickedUnit.id);
      return;
    }

    // Clicking a reachable blue tile moves the active hero
    if (active && !active.moved && this.ui.reachableTiles.some((t) => t.x === x && t.y === y)) {
      pushUndoSnapshot(this.undoStack, this.state);
      const path = findShortestGridPath(this.state, active, x, y);
      if (path.length > 0) {
        const last = path[path.length - 1];
        active.facing = {
          dx: Math.sign(last.x - active.x) || active.facing.dx,
          dy: Math.sign(last.y - active.y) || active.facing.dy,
        };
        active.x = last.x;
        active.y = last.y;
        active.moved = true;
        playTacticalSfx('move');
        triggerOverwatchReaction(this.state, active);
        this.checkPostActionOutcome();
        this.refreshDerivedUi();
      }
    }
  }

  executeHeroAbility(attacker, targetX, targetY, abilityId, forcedRoll = null) {
    pushUndoSnapshot(this.undoStack, this.state);
    const result = resolveAttackAction(this.state, attacker, targetX, targetY, abilityId, forcedRoll);
    if (!result) return;
    this.emitActionVfx(result);
    this.checkPostActionOutcome();

    if (this.state.phase === 'hero') {
      selectNextReadyHero(this.state);
    }
    this.refreshDerivedUi();
  }

  emitActionVfx(result) {
    const atkTile = getTile(this.state, result.attacker.x, result.attacker.y);
    const tgtTile = getTile(this.state, result.targetX, result.targetY);
    const fromPos = { x: result.attacker.x, y: result.attacker.y, h: atkTile?.h ?? 0 };
    const tgtPos = { x: result.targetX, y: result.targetY, h: tgtTile?.h ?? 0 };

    if (result.kind === 'miss') {
      const covTile = result.forecast.cover?.coverTile;
      const covPos = covTile ? { x: covTile.x, y: covTile.y, h: covTile.h } : tgtPos;
      spawnMissRicochetVfx(fromPos, tgtPos, covPos, result.missReason);
      playMissRicochetSound();
      return;
    }

    if (result.kind === 'sluice' && result.flood) {
      const nodes = result.flood.flooded.map((p) => ({ x: p.x, y: p.y, h: getTile(this.state, p.x, p.y)?.h ?? 0 }));
      spawnFloodSplashVfx(tgtPos, nodes);
      playTacticalSfx('sluice');
      return;
    }

    if (result.kind === 'oil_blast' && result.ignition) {
      const nodes = result.ignition.ignited.map((p) => ({ x: p.x, y: p.y, h: getTile(this.state, p.x, p.y)?.h ?? 0 }));
      spawnComboChainVfx(tgtPos, nodes, `OIL DETONATION!`, 'fire');
      playTacticalSfx('hit');
      return;
    }

    if (result.kind === 'hit') {
      if (result.shockResult?.hits.length) {
        const nodes = result.shockResult.hits.map((h) => ({ x: h.x, y: h.y, h: getTile(this.state, h.x, h.y)?.h ?? 0 }));
        const totalShock = result.totalDealt + result.shockResult.hits.reduce((s, h) => s + h.damage, 0);
        spawnComboChainVfx(tgtPos, nodes, `-${totalShock} SHOCK CHAIN ×${nodes.length + 1}!`, 'shock');
        playTacticalSfx('shock');
      } else {
        const crashTag = result.forecast.knockback?.crash ? ` · +${result.forecast.knockback.crashDmg} CRASH` : '';
        spawnHitCallout(tgtPos, `-${result.totalDealt} DMG${crashTag}`, result.forecast.knockback?.crash ? 'shock' : 'hit');
        playTacticalSfx('hit');
      }
    }
  }

  checkPostActionOutcome() {
    const out = checkBattleOutcome(this.state);
    if (out === 'victory') {
      if (this.state.opNumber > 0) this.clearedOps.add(this.state.opNumber);
      playVictoryFanfare();
    }
  }

  undo() {
    if (this.state.phase !== 'hero') return;
    const prev = executeUndoAction(this.undoStack);
    if (!prev) return;
    this.state = prev;
    clearAllVfx();
    playTacticalSfx('ui');
    this.refreshDerivedUi();
  }

  endHeroTurn() {
    if (this.state.phase !== 'hero') return;
    this.undoStack = [];
    advanceActiveTurn(this.state);
    this.refreshDerivedUi();
    this.runNextEnemyStep();
  }

  runNextEnemyStep() {
    if (this.state.phase !== 'enemy') return;
    const enemy = this.state.units.find((u) => u.alive && u.side === 'enemy' && !u.acted);
    if (!enemy) {
      advanceActiveTurn(this.state);
      this.refreshDerivedUi();
      return;
    }

    this.state.activeUnitId = enemy.id;
    this.refreshDerivedUi();

    this.enemyTimer = setTimeout(() => {
      if (this.state.phase !== 'enemy') return;
      const plan = planEnemyTurnAction(this.state, enemy);
      if (plan.path.length > 0) {
        const dest = plan.path[plan.path.length - 1];
        enemy.x = dest.x;
        enemy.y = dest.y;
        enemy.moved = true;
        playTacticalSfx('move');
        triggerOverwatchReaction(this.state, enemy);
      }

      if (enemy.alive && plan.attackTarget && plan.attackTarget.alive) {
        const res = resolveAttackAction(this.state, enemy, plan.attackTarget.x, plan.attackTarget.y, plan.abilityId);
        if (res) this.emitActionVfx(res);
      } else {
        enemy.acted = true;
        pushCombatLog(this.state, `${enemy.shortName} repositions.`, 'info');
      }

      this.checkPostActionOutcome();
      this.refreshDerivedUi();
      if (this.state.phase === 'enemy') {
        this.runNextEnemyStep();
      }
    }, 360);
  }

  toggleThreat() {
    this.ui.showThreat = !this.ui.showThreat;
    playTacticalSfx('ui');
    this.syncHud();
  }

  toggleAudio() {
    toggleAudioMute();
    this.syncHud();
  }

  toggleCampaignModal(force = null) {
    const modal = document.getElementById('campaign-modal');
    const shouldOpen = force !== null ? force : modal.classList.contains('hidden');
    if (shouldOpen) {
      renderCampaignAtlas(this.state.opNumber, this.clearedOps, (opNum) => {
        const found = CAMPAIGN_OPERATIONS.find((o) => o.number === opNum);
        if (found) {
          this.toggleCampaignModal(false);
          this.loadOperation(found);
        }
      });
      modal.classList.remove('hidden');
    } else {
      modal.classList.add('hidden');
    }
  }

  closeModals() {
    this.toggleCampaignModal(false);
  }

  getTileClientPoint(x, y) {
    if (!this.layout || !this.state) return null;
    const tile = getTile(this.state, x, y);
    if (!tile) return null;
    const pt = tileToScreen(this.layout, x, y, tile.h);
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: rect.left + (pt.sx * rect.width) / this.canvas.width,
      y: rect.top + (pt.sy * rect.height) / this.canvas.height,
    };
  }

  loop(ts) {
    const timeSec = ts * 0.001;
    const dt = Math.min(0.05, Math.max(0.001, timeSec - (this.lastTime || timeSec)));
    this.lastTime = timeSec;

    updateVfx(dt);
    if (this.state) {
      this.layout = renderDioramaScene(this.ctx, this.state, this.ui, timeSec, this.dustMotes);
    }
    requestAnimationFrame((nextTs) => this.loop(nextTs));
  }
}

export function bootstrapTacticsGame() {
  const canvas = document.getElementById('battle-canvas');
  if (!canvas) return null;
  const controller = new GameController(canvas);
  controller.init();
  window.__SLUICEGATE__ = controller;
  return controller;
}

if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => bootstrapTacticsGame());
  } else {
    bootstrapTacticsGame();
  }
}
