/**
 * Battle state creation, deterministic seeded PRNG, snapshot cloning, and win/loss evaluation.
 */

import { HERO_CLASSES, ENEMY_ARCHETYPES } from './unitRosterAndClasses.js';

export function nextSeededRoll(state, max = 100) {
  let t = (state.rngState + 0x6d2b79f5) | 0;
  state.rngState = t;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  const floatVal = ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  return Math.floor(floatVal * max);
}

export function createBattleState(operation) {
  const tiles = operation.tiles.map((row) => row.map((cell) => ({ ...cell })));
  const units = [];
  let uid = 1;

  for (const h of operation.heroes) {
    const cls = HERO_CLASSES[h.cls];
    units.push({
      id: `h${uid++}`,
      side: 'hero',
      cls: h.cls,
      name: cls.name,
      shortName: cls.shortName,
      x: h.x,
      y: h.y,
      hp: cls.maxHp,
      maxHp: cls.maxHp,
      shield: 0,
      moveRange: cls.moveRange,
      heavy: cls.heavy,
      frontArmor: 0,
      abilities: [...cls.abilities],
      moved: false,
      acted: false,
      rooted: 0,
      overwatch: null,
      facing: h.facing ?? { dx: 1, dy: 0 },
      alive: true,
    });
  }

  for (const e of operation.enemies) {
    const arch = ENEMY_ARCHETYPES[e.cls];
    units.push({
      id: `e${uid++}`,
      side: 'enemy',
      cls: e.cls,
      name: arch.name,
      shortName: arch.name,
      x: e.x,
      y: e.y,
      hp: arch.maxHp,
      maxHp: arch.maxHp,
      shield: 0,
      moveRange: arch.moveRange,
      heavy: arch.heavy,
      frontArmor: arch.frontArmor ?? 0,
      abilities: [arch.ability],
      moved: false,
      acted: false,
      rooted: 0,
      overwatch: null,
      facing: e.facing ?? { dx: -1, dy: 0 },
      alive: true,
    });
  }

  const firstHero = units.find((u) => u.side === 'hero');
  return {
    opId: operation.id,
    opNumber: operation.number,
    title: operation.title,
    biome: operation.biome,
    parTurns: operation.parTurns,
    objective: operation.objective,
    cols: operation.cols,
    rows: operation.rows,
    tiles,
    units,
    turn: 1,
    phase: 'hero', // 'hero' | 'enemy' | 'victory' | 'defeat'
    activeUnitId: firstHero ? firstHero.id : null,
    selectedAbilityId: firstHero ? firstHero.abilities[0] : null,
    rngState: operation.seed ?? (operation.number * 7919 + 1337),
    metrics: {
      highGroundDamage: 0,
      comboDamage: 0,
      coverDeflections: 0,
      sluicesOpened: 0,
      kills: 0,
      casualties: 0,
    },
    logs: [
      { kind: 'info', text: `${operation.title}: Claim high ground and open sluice locks.` },
    ],
  };
}

export function cloneStateSnapshot(state) {
  return {
    ...state,
    tiles: state.tiles.map((row) => row.map((cell) => ({ ...cell }))),
    units: state.units.map((u) => ({
      ...u,
      abilities: [...u.abilities],
      overwatch: u.overwatch ? { ...u.overwatch } : null,
      facing: { ...u.facing },
    })),
    metrics: { ...state.metrics },
    logs: state.logs.map((l) => ({ ...l })),
  };
}

export function getUnitAt(state, x, y) {
  return state.units.find((u) => u.alive && u.x === x && u.y === y) ?? null;
}

export function getTile(state, x, y) {
  if (x < 0 || y < 0 || x >= state.cols || y >= state.rows) return null;
  return state.tiles[y][x];
}

export function checkBattleOutcome(state) {
  const heroesAlive = state.units.some((u) => u.alive && u.side === 'hero');
  const enemiesAlive = state.units.some((u) => u.alive && u.side === 'enemy');
  if (!enemiesAlive) {
    state.phase = 'victory';
    return 'victory';
  }
  if (!heroesAlive) {
    state.phase = 'defeat';
    return 'defeat';
  }
  return 'playing';
}

export function pushCombatLog(state, text, kind = 'info') {
  state.logs.push({ kind, text });
  if (state.logs.length > 16) state.logs.shift();
}
