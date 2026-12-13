/**
 * 24 hand-crafted operations across 4 distinct biomes, biome color palettes,
 * seeded skirmish generator, and map integrity verifier.
 */

export const BIOME_PALETTES = {
  sunstone: {
    id: 'sunstone', name: 'Act I · Sunstone Aqueducts',
    skyTop: '#457cb3', skyMid: '#91bdd4', skyHorizon: '#f2cfa0', sunColor: '#fff3c4', hazeColor: 'rgba(253,224,173,0.3)',
    ridgeFar: '#8e7c7d', ridgeNear: '#a5846b', capTop: ['#ebd9b7', '#e2cc9f', '#ebd7ad'], capBevel: '#fff4dc',
    faceLeft: '#c7a474', faceRight: '#9b7750', plinthTop: '#8b6a48', plinthDeep: '#58412f', canalBed: '#b29770',
    waterTop: '#24b8c8', waterDeep: '#0d758c', waterFoam: '#d9fbff', pillarStone: '#d6c19e', pillarShade: '#8e7657',
  },
  ambermill: {
    id: 'ambermill', name: 'Act II · Amber Mill Locks',
    skyTop: '#3e6f8f', skyMid: '#7fb3b8', skyHorizon: '#edd49b', sunColor: '#ffe8a8', hazeColor: 'rgba(246,211,138,0.26)',
    ridgeFar: '#6d7a6f', ridgeNear: '#7d8260', capTop: ['#dfca96', '#d6be85', '#e4cf9c'], capBevel: '#f7ecc9',
    faceLeft: '#b9995d', faceRight: '#8c703e', plinthTop: '#765f37', plinthDeep: '#483a24', canalBed: '#9e8554',
    waterTop: '#1fb6aa', waterDeep: '#0d6e73', waterFoam: '#d4fff9', pillarStone: '#c8b68a', pillarShade: '#7a6d4b',
  },
  basalt: {
    id: 'basalt', name: 'Act III · Basalt Forge Causeway',
    skyTop: '#383045', skyMid: '#7b4c47', skyHorizon: '#e58e49', sunColor: '#ffbf69', hazeColor: 'rgba(249,115,22,0.22)',
    ridgeFar: '#4c383e', ridgeNear: '#5e3c34', capTop: ['#716e7b', '#666370', '#7c7885'], capBevel: '#b3a39a',
    faceLeft: '#534f5c', faceRight: '#3c3845', plinthTop: '#352e38', plinthDeep: '#201a22', canalBed: '#48414b',
    waterTop: '#28a9b8', waterDeep: '#105c70', waterFoam: '#c7f6ff', pillarStone: '#867e88', pillarShade: '#4a434d',
  },
  cloudspire: {
    id: 'cloudspire', name: 'Act IV · Cloudspire Observatory',
    skyTop: '#2e5c9e', skyMid: '#74a8d9', skyHorizon: '#f8e6cb', sunColor: '#fff9e0', hazeColor: 'rgba(224,242,254,0.28)',
    ridgeFar: '#7b97b8', ridgeNear: '#94a9c4', capTop: ['#e7edf5', '#dce5f0', '#eef3fa'], capBevel: '#ffffff',
    faceLeft: '#b4c5db', faceRight: '#859bb8', plinthTop: '#6c82a1', plinthDeep: '#445570', canalBed: '#a4b7cf',
    waterTop: '#32c5e9', waterDeep: '#0e7490', waterFoam: '#e0f7ff', pillarStone: '#d7e2f0', pillarShade: '#7d92b0',
  },
};

const CHAR_TERRAIN = { '.': 'stone', p: 'high_stone', w: 'water', c: 'dry_canal', g: 'gate', h: 'half', f: 'full', o: 'oil', k: 'oil_cask', l: 'lava' };
const UNIT_KEY = {
  V: 'shieldbreaker', K: 'halberdier', A: 'arbalest', S: 'stormwright', M: 'sapper',
  p: 'pikeman', r: 'raider', s: 'shieldman', a: 'alchemist', b: 'ballista', j: 'juggernaut',
};

export function parseOperationGrid(gridStr) {
  const rows = gridStr.split('/');
  const tiles = rows.map((rowStr, y) => {
    const row = [];
    for (let i = 0; i < rowStr.length; i += 2) {
      const x = i / 2;
      const h = Number(rowStr[i]);
      const terrain = CHAR_TERRAIN[rowStr[i + 1] ?? '.'] ?? 'stone';
      row.push({ x, y, h: Number.isFinite(h) ? h : 0, terrain, gateOpen: false, fire: false, oil: terrain === 'oil' });
    }
    return row;
  });
  return { rows: tiles.length, cols: tiles[0]?.length ?? 0, tiles };
}

function op(number, biome, title, objective, parTurns, gridStr, heroCodes, enemyCodes) {
  const parsed = parseOperationGrid(gridStr);
  const unpack = (str, dx) => {
    const out = [];
    for (let i = 0; i < str.length; i += 3) {
      out.push({ cls: UNIT_KEY[str[i]], x: Number(str[i + 1]), y: Number(str[i + 2]), facing: { dx, dy: 0 } });
    }
    return out;
  };
  return {
    id: `op-${String(number).padStart(2, '0')}`,
    number, biome, title, objective, parTurns,
    cols: parsed.cols, rows: parsed.rows, tiles: parsed.tiles,
    heroes: unpack(heroCodes, 1), enemies: unpack(enemyCodes, -1),
    seed: number * 4871 + 911,
  };
}

export const CAMPAIGN_OPERATIONS = [
  // ACT I: SUNSTONE AQUEDUCTS (Ops 1-6)
  op(1, 'sunstone', 'Sunstone Aqueduct', 'Defeat 4 Raiders', 5,
    '2.2.1h1.0c0.0w1./2.2p1.1.0c0h0w1./2.2.1h0c0g0.0w1./2p2.1.0.0.1f0w1./1.1.1.0.0c1.0w1./1.1h0.0.0c0h0w1./1.0.0.0.0c0.0w1./0.0.0.0.0c0.0w0.',
    'A03V24K05S11', 'r43p44r72p56'),
  op(2, 'sunstone', 'Travertine Weir', 'Defeat 4 Sentries', 5,
    '1.1.1.0c0w1.2.2./1.2p1h0c0w1h2p2./1.1.1.0g0w1.1.2./0.0.1.0c0w1.1f1./0.1h1.0c0w1.1.1./0.0.0.0c0w0.1h1./0.1f0.0c0w0.0.1./0.0.0.0c0w0.0.0.',
    'V13A11S05M25', 'p52r61s54r66'),
  op(3, 'sunstone', 'Cistern Spillway', 'Breach Spillway Guard', 6,
    '1.1.0c0c0c0g1.2./1.2p1h0.0c0w1.2./1.1.1.1f0c0w1h2./0.0.1.0.0c0w1.1./0.1h0.0o0c0w1.1./0.0.0.0k0c0w1f1./0.0.1.0.0.0w0.1./0.0.0.0.0.0w0.0.',
    'V13K04A11M05', 's43p44r61a64'),
  op(4, 'sunstone', 'Sunken Arcade', 'Clear 5 Garrison Troops', 6,
    '2.2.1.1h0c0w1.2./2p1.1f0.0c0w1f2./1.1.0.0c0g0w1.1./1.0.0h0c0.0.1h1./1.0.0.0c0.1h1.1./0.0.0k0c0.0.1.2./0.1h0.0c0.0.1.2./0.0.0.0c0.0.0.1.',
    'V13K14A01S06', 'p43r62s64r76p37'),
  op(5, 'sunstone', 'Solar Reservoir', 'Neutralize Siege Line', 6,
    '1.2.2.1.0c0g0w1./1.2p1h1.0c0.0w1./1.1.1.0.0c1f0w2./0.0h0.0.0c0.0w2p/0.0.1f0.0c0h0w1./0.0.0.0o0c0.0w1./0.1h0.0.0c0.0w1./0.0.0.0.0c0.0w0.',
    'V23A11S15M04', 'b73s53p44r71'),
  op(6, 'sunstone', 'Grand Sluice Bastion', 'Defeat Citadel Warden', 7,
    '2.2p1h1.0c0g0w1./2.1.1.0.0c1f0w2./1.1f0.0.0c0.0w2./1.0.0h0.0c0h1.2p/1.0.0.0o0c0.1.2./0.0.1h0k0c0.1f1./0.0.0.0.0c0.0.1./0.0.0.0.0c0.0.0.',
    'V13K14A10S05M16', 'j73s63a64r71p46'),

  // ACT II: AMBER MILL LOCKS (Ops 7-12)
  op(7, 'ambermill', 'Amber Mill Locks', 'Flood Lock & Rout Band', 6,
    '1.1.0w0g1.1.2.2./1.1h0c0c1.2p2.2./1.0.0c0c2f2p2.2./1.0.0c0c0c1.1h1./1.0.0c0c0c1.1.1./0.0h0c0c0o0k1.1./0.0.0c0.0.0.0.1./0.0.0c0.0.0.0.0.',
    'S13A12V14M16', 'r33p34r52a54'),
  op(8, 'ambermill', 'Copper Spillway', 'Seize Twin Locks', 6,
    '1.1.0c0w0g1.1.2./1.2p0c0w0c1h2p2./1.1.0c0.0c1.1.2./0.1h0c0o0c0.1f1./0.0.0c0k0c0h1.1./0.0.0c0.0c0.0.1./0.1f0c0.0c0.0.0./0.0.0.0.0.0.0.0.',
    'K12S03A11V14', 'p42r61s55a64'),
  op(9, 'ambermill', 'Golden Turbine', 'Ignite Oil & Flood', 6,
    '2.1.1.0w0g1.2.2./2p1h0.0w0c1f2.2./1.1.0.0w0c0o1.2./1.0.0h0.0c0k1h1./1.0.0.0o0c0o1.1./0.0.1f0.0c0.0.1./0.1.0.0.0c0.0.0./0.0.0.0.0c0.0.0.',
    'M13S14V22A01', 'a62p43s45r74r56'),
  op(10, 'ambermill', 'Timber Flume', 'Defeat Flume Ambush', 6,
    '1.1.1h0w0g1.1.2./1.2p1.0c0c1h2p2./1.1.0.0c0c1.1.2./0.0.0h0c0c0.1f1./0.1f0.0c0c0h1.1./0.0.0.0c0c0.0.1./0.0.0.0o0k0.0.0./0.0.0.0.0.0.0.0.',
    'V22K24A11S03', 'b72p43r61s55'),
  op(11, 'ambermill', 'Tannery Vats', 'Break Alchemist Guild', 7,
    '2.1.0c0c0g0w1.1./2p1h0c1f0c0w1h2./1.1.0c0o0c0w1.2./1.0.0c0k0c0.1.2p/1.0h0c0o0c0h1.1./0.0.0c0.0c0.0.1./0.1.0c0.0c0.0.0./0.0.0.0.0.0.0.0.',
    'A01M13S15V12K04', 'a62a64s43p45r73'),
  op(12, 'ambermill', 'Millwheel Citadel', 'Defeat Lock Master', 7,
    '2.2p1.0w0g1.2.2./2.1.1h0w0c1f2.2./1.1f0.0w0c0.1h2p/1.0.0.0.0c0.1.2./1.0h0o0.0c0h1.2./0.0.0k0.0c0.1f1./0.0.0.0.0c0.0.1./0.0.0.0.0.0.0.0.',
    'V23K13A10S15M04', 'j72b75s53p44r60'),

  // ACT III: BASALT FORGE CAUSEWAY (Ops 13-18)
  op(13, 'basalt', 'Basalt Forge Causeway', 'Survive Ballista Volley', 6,
    '1.1.0l0l0g0w1.2./1.2p1h0l0c1f2.2./1.1.1.0l0c1.2p2./1.1.1.1.1h1.1.2./1.1h1o1k1.1f1.1./1.1.0l0l1.1h1.1./0.0.0l0l0.0.1.1./0.0.0.0.0.0.0.0.',
    'V23K24A11S03', 'b72a53s33p45'),
  op(14, 'basalt', 'Cinder Trestle', 'Push Foes into Magma', 6,
    '1.1.1.0l0l1.1.2./1.2p1h0l0l1h2p2./1.1.1.1.1.1.1.2./1.1.1f1.1.1f1.1./0.1.1.1o1k1.1.1./0.0.0l0l0l0l0.1./0.0.0.0.0.0.0.0./0.0.0.0.0.0.0.0.',
    'V22K13A11M04', 'p42r61s43a63'),
  op(15, 'basalt', 'Quench Trough', 'Flood & Cool Forge', 6,
    '2.1.0w0g0c1.2.2./2p1h0w0l0c1f2.2./1.1.0w0l0c0.1h2./1.0.1.1.0c0o1.1./1.0h1f1.0c0k1.1./0.0.0.0l0c0.0.1./0.0.0.0l0c0.0.0./0.0.0.0.0.0.0.0.',
    'S13V12A01M15', 'a52p43s64b71'),
  op(16, 'basalt', 'Smelter Bastion', 'Shatter Oil Depot', 7,
    '1.2.2p1h0l0.1.2./1.1.1.1.0l1f1.2./1.1f1o1k1.1.1h2./0.0.1.1.1.1.1.1./0.1h1.1o1k1h1.1./0.0.0l0l0l0.0.1./0.0.0.0.0.0.0.0./0.0.0.0.0.0.0.0.',
    'M13V23A20K15', 'a52s43p64b72r65'),
  op(17, 'basalt', 'Obsidian Lock', 'Control Magma Cross', 7,
    '2.2p1.0w0g1.2.2./2.1.1h0c0c1f2p2./1.1.0l0c0c0l1.2./1.1.1.0c0c1.1h1./1.1h1.0c0c1.1.1./0.0.0l0c0c0l0.1./0.0.0.0.0.0.0.0./0.0.0.0.0.0.0.0.',
    'V23S13A10K15M04', 's43p34a53b71r66'),
  op(18, 'basalt', 'Anvil Throne', 'Slay Forge Juggernaut', 7,
    '2.2.1h0l0l1h2.2./2p1.1.0l0l1.2p2./1.1f1.1.1.1f1.2./1.0.1.1o1k1.1.2./1.0h1.1.1.1h1.1./0.0.0l0l0l0.0.1./0.0.0.0.0.0.0.0./0.0.0.0.0.0.0.0.',
    'V22K24A01S13M04', 'j63b71s42a64p44'),

  // ACT IV: CLOUDSPIRE OBSERVATORY (Ops 19-24)
  op(19, 'cloudspire', 'Cloudspire Landing', 'Secure Marble Deck', 6,
    '2.2p1h0w0g1.2.2./2.1.1.0w0c1h2p2./1.1f0.0w0c1.1.2./1.0.0.0.0c0.1f1./1.0h0.0.0c0h1.1./0.0.0.0.0c0.0.1./0.1f0.0.0c0.0.0./0.0.0.0.0.0.0.0.',
    'A10V23S04K15', 'p43r61s64b72'),
  op(20, 'cloudspire', 'Astrolabe Terrace', 'Storm High Dais', 6,
    '1.1.1h1.0c0g0w2./1.2p1.1f0c0.0w2p/1.2.1.0.0c1h1.2./0.1.0.0h0c1.1f2./0.0.0.0.0c0.1.1./0.1h0.0o0c0.0.1./0.0.0.0k0c0.0.0./0.0.0.0.0.0.0.0.',
    'S14A11V23M16', 'r71a54s43p64r56'),
  op(21, 'cloudspire', 'Aether Aqueduct', 'Dual Canal Overload', 7,
    '2.1.0w0g0c0w1.2./2p1h0c1f0c0w1h2./1.1.0c0.0c0w1.2p/1.0.0c0h0c0.1.2./1.0.0c0.0c0h1f1./0.0h0c0.0c0.0.1./0.0.0c0.0c0.0.0./0.0.0.0.0.0.0.0.',
    'S13V12K14A01M05', 'p42s44a63b72r65'),
  op(22, 'cloudspire', 'Zenith Meridian', 'Break Twin Ballistas', 7,
    '2.2p1.1h0c0g0w2./2.1.1f0.0c1.0w2p/1.1.0.0h0c1f1.2./1.0.0o0k0c0.1.2./1.0h0.0.0c0h1.1./0.0.1f0.0c0.1.2p/0.0.0.0.0c0.0.1./0.0.0.0.0.0.0.0.',
    'V22K24A10S15M03', 'b71b75s53p43a63'),
  op(23, 'cloudspire', 'Celestial Lock', 'Overwhelm Sky Guard', 7,
    '2.2.1h0w0g1.2.3./2p1.1.0w0c1h2p3./1.1f0.0w0c1f2.2./1.0.0.0.0c0.1.2./1.0h0o0k0c0h1.2./0.0.0.0.0c0.1f1./0.0.1h0.0c0.0.1./0.0.0.0.0.0.0.0.',
    'V23K13A01S15M04', 'j63s43a64b72r61'),
  op(24, 'cloudspire', 'Crown Sluice Finale', 'Reclaim the Sky Crown', 8,
    '2.2p1h0w0g1.2.3./2.1.1.0c0c1f2.3p/1.1f0.0c0c0.2h3./1.0.0h0c0c0o1.2./1.0.0.0c0c0k1f2./0.0h0.0c0c0.1.2./0.0.1f0c0c0h1.1./0.0.0.0.0.0.0.0.',
    'V13K14A10S05M16', 'j72b74s52a55p43r60'),
];

export function createSkirmishOperation(seedInput = 4042) {
  let s = (Number(seedInput) || 4042) >>> 0;
  const rand = () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), s | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const biomes = ['sunstone', 'ambermill', 'basalt', 'cloudspire'];
  const biome = biomes[Math.floor(rand() * biomes.length)];
  const cols = 8;
  const rows = 8;
  const tiles = [];
  const canalCol = 3 + Math.floor(rand() * 2);
  for (let y = 0; y < rows; y++) {
    const row = [];
    for (let x = 0; x < cols; x++) {
      let h = x >= 6 ? 2 : x <= 1 ? 1 + (y <= 2 ? 1 : 0) : 0;
      let terrain = 'stone';
      if (x === canalCol) {
        h = 0;
        terrain = y === 1 ? 'gate' : y === 0 ? 'water' : 'dry_canal';
      } else if (x > 1 && x < 6 && rand() < 0.14) {
        terrain = rand() < 0.5 ? 'half' : 'full';
      } else if (biome === 'basalt' && x === 5 && y >= 5) {
        h = 0;
        terrain = 'lava';
      } else if (x === 4 && y === 5) {
        terrain = 'oil_cask';
      }
      row.push({ x, y, h, terrain, gateOpen: false, fire: false, oil: false });
    }
    tiles.push(row);
  }
  const heroes = [{ cls: 'arbalest', x: 1, y: 1 }, { cls: 'shieldbreaker', x: 1, y: 3 }, { cls: 'halberdier', x: 1, y: 4 }, { cls: 'stormwright', x: 0, y: 5 }];
  const enemyPool = ['pikeman', 'raider', 'shieldman', 'alchemist', 'ballista'];
  const spots = [[6, 1], [6, 3], [5, 2], [6, 5], [7, 4]];
  const enemies = spots.slice(0, 4 + Math.floor(rand() * 2)).map(([x, y], i) => {
    tiles[y][x].terrain = 'stone';
    return { cls: enemyPool[(i + Math.floor(rand() * enemyPool.length)) % enemyPool.length], x, y };
  });
  return {
    id: `skirmish-${seedInput}`, number: 0, biome, title: `Skirmish #${seedInput}`,
    objective: `Defeat ${enemies.length} Hostiles`, parTurns: 6, cols, rows, tiles, heroes, enemies,
    seed: Number(seedInput) || 4042,
  };
}

export function verifyAllCampaignMaps() {
  const errors = [];
  const blockedTerrains = new Set(['half', 'full', 'gate', 'oil_cask', 'lava']);
  for (const mission of CAMPAIGN_OPERATIONS) {
    if (mission.cols < 8 || mission.rows < 8) {
      errors.push(`${mission.id}: grid smaller than 8x8`);
      continue;
    }
    const occupied = new Set();
    for (const u of [...mission.heroes, ...mission.enemies]) {
      if (u.x < 0 || u.y < 0 || u.x >= mission.cols || u.y >= mission.rows) {
        errors.push(`${mission.id}: unit ${u.cls} out of bounds at (${u.x},${u.y})`);
        continue;
      }
      const key = `${u.x},${u.y}`;
      if (occupied.has(key)) errors.push(`${mission.id}: overlapping unit at (${key})`);
      occupied.add(key);
      if (blockedTerrains.has(mission.tiles[u.y][u.x].terrain)) {
        errors.push(`${mission.id}: unit ${u.cls} spawned on blocked terrain ${mission.tiles[u.y][u.x].terrain} at (${key})`);
      }
    }
    const start = mission.heroes[0];
    const visited = new Set([`${start.x},${start.y}`]);
    const queue = [{ x: start.x, y: start.y }];
    while (queue.length > 0) {
      const cur = queue.shift();
      const curCell = mission.tiles[cur.y][cur.x];
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = cur.x + dx;
        const ny = cur.y + dy;
        if (nx < 0 || ny < 0 || nx >= mission.cols || ny >= mission.rows) continue;
        const nKey = `${nx},${ny}`;
        if (visited.has(nKey)) continue;
        const nextCell = mission.tiles[ny][nx];
        if (blockedTerrains.has(nextCell.terrain) || Math.abs(nextCell.h - curCell.h) > 1) continue;
        visited.add(nKey);
        queue.push({ x: nx, y: ny });
      }
    }
    for (const e of mission.enemies) {
      if (!visited.has(`${e.x},${e.y}`)) errors.push(`${mission.id}: enemy ${e.cls} at (${e.x},${e.y}) unreachable`);
    }
  }
  return { ok: errors.length === 0, totalOperations: CAMPAIGN_OPERATIONS.length, errors };
}
