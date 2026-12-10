import { BUNDLE_VERSION, CAT_BALANCE, ENEMY_BALANCE } from '../config/unitBalance';
import { resolveMapPath } from '../engine/pathfinding';
import {
  EnemyConfig,
  GameDataBundle,
  GamemodeConfig,
  MapConfig,
  TileType,
  TowerConfig,
  WaveConfig,
  WaveSpawnEntry,
} from '../types/game';

function buildGrid(cols: number, rows: number, layout: string[]): TileType[][] {
  const charMap: Record<string, TileType> = {
    '.': 'ground',
    H: 'hill',
    '#': 'path',
    X: 'blocked',
    T: 'tree',
    R: 'rock',
    O: 'hole',
    L: 'lava',
    W: 'water',
    B: 'bridge',
    S: 'spawn',
    E: 'exit',
  };
  const tiles: TileType[][] = [];
  for (let y = 0; y < rows; y++) {
    const rowStr = layout[y] ?? '';
    const row: TileType[] = [];
    for (let x = 0; x < cols; x++) {
      row.push(charMap[rowStr[x] ?? '.'] ?? 'ground');
    }
    tiles.push(row);
  }
  return tiles;
}

// Verdant Grassland Lvl 1 (16x9 with custom loop route)
const map1Tiles = buildGrid(16, 9, [
  'HHHH...T......HH',
  'H..........X...H',
  '..S#.####HH...HH',
  '...#.#..#HHT....',
  'X..#.#..#HH....X',
  '...#T########E.H',
  '...#....#......H',
  'HH.######....XHH',
  'HHHX......XHHHHH',
]);

const map1CustomWaypoints = [
  { x: 2, y: 2 },
  { x: 3, y: 2 },
  { x: 3, y: 3 },
  { x: 3, y: 4 },
  { x: 3, y: 5 },
  { x: 3, y: 6 },
  { x: 3, y: 7 },
  { x: 4, y: 7 },
  { x: 5, y: 7 },
  { x: 6, y: 7 },
  { x: 7, y: 7 },
  { x: 8, y: 7 },
  { x: 8, y: 6 },
  { x: 8, y: 5 },
  { x: 8, y: 4 },
  { x: 8, y: 3 },
  { x: 8, y: 2 },
  { x: 7, y: 2 },
  { x: 6, y: 2 },
  { x: 5, y: 2 },
  { x: 5, y: 3 },
  { x: 5, y: 4 },
  { x: 5, y: 5 },
  { x: 6, y: 5 },
  { x: 7, y: 5 },
  { x: 8, y: 5 },
  { x: 9, y: 5 },
  { x: 10, y: 5 },
  { x: 11, y: 5 },
  { x: 12, y: 5 },
  { x: 13, y: 5 },
];

// Verdant Grassland Lvl 2 (19x10)
const map2Tiles = buildGrid(19, 10, [
  'HHHHHH..HH..HHHHHHH',
  'H.T.T..T.X..T..T..H',
  '.T..####...####...H',
  '....#..#H..#HH#..T.',
  '...T#..#H..#HH#T...',
  '..S##..#...#..###E.',
  '.......#...#.......',
  '...X...#####..X..T.',
  'H...T..T....T......',
  'HHHHHHHHHHHHHHHHHHH',
]);

// Verdant Grassland Lvl 3 (22x12, 2 Evil Castles)
const map3Tiles = buildGrid(22, 12, [
  'HHHH..HHHHHHH....HHHHH',
  'H........H..T.T...T..H',
  '..S###..T...........T.',
  '.X...#####....X.T....H',
  '....T...HH######..T..H',
  '.X..####HHH....#...X.H',
  '.T..#..#...#########EH',
  '....#..#...#........T.',
  '....#..#...#.T........',
  '..S##..#####......T..H',
  'H...T......T..T......H',
  'HHHH..HHHHHHHHHHHHHHHH',
]);

const map2Resolved = resolveMapPath(map2Tiles);
const map3Resolved = resolveMapPath(map3Tiles);

export const DEFAULT_MAPS: MapConfig[] = [
  {
    id: 'map-grassland-lvl1',
    name: 'Grassland Lvl 1',
    difficultyLabel: 'Easy',
    difficultyStars: 1,
    theme: 'grass',
    cols: 16,
    rows: 9,
    tiles: map1Tiles,
    waypoints: map1CustomWaypoints,
    lanes: [map1CustomWaypoints],
    customWaypoints: map1CustomWaypoints,
  },
  {
    id: 'map-grassland-lvl2',
    name: 'Grassland Lvl 2',
    difficultyLabel: 'Normal',
    difficultyStars: 2,
    theme: 'grass',
    cols: 19,
    rows: 10,
    tiles: map2Tiles,
    waypoints: map2Resolved.waypoints,
    lanes: map2Resolved.lanes,
  },
  {
    id: 'map-grassland-lvl3',
    name: 'Grassland Lvl 3',
    difficultyLabel: 'Hard',
    difficultyStars: 3,
    theme: 'grass',
    cols: 22,
    rows: 12,
    tiles: map3Tiles,
    waypoints: map3Resolved.waypoints,
    lanes: map3Resolved.lanes,
  },
];

export const DEFAULT_TOWERS: TowerConfig[] = [
  {
    id: 'tower-scout',
    name: 'Scout',
    description: 'Nimble ground unit with a rapid-fire pistol.',
    unitType: 'ground',
    price: 100,
    maxPlacements: 5,
    unlockedByDefault: true,
    attackType: 'single',
    color: '#38bdf8',
    accentColor: '#0284c7',
    phases: [
      {
        phase: 0,
        phaseName: 'Base Pistol',
        upgradeCost: 0,
        damage: 1,
        speed: 1.6,
        range: 3.2,
        canSeeHidden: false,
      },
      {
        phase: 1,
        phaseName: 'Laser Sight',
        upgradeCost: 75,
        damage: 2,
        speed: 1.8,
        range: 3.5,
        canSeeHidden: false,
      },
      {
        phase: 2,
        phaseName: 'Tactical Goggles',
        upgradeCost: 140,
        damage: 3,
        speed: 2.0,
        range: 4.0,
        canSeeHidden: true,
      },
      {
        phase: 3,
        phaseName: 'Dual Pistols & Vest',
        upgradeCost: 240,
        damage: 5,
        speed: 2.8,
        range: 4.2,
        canSeeHidden: true,
      },
      {
        phase: 4,
        phaseName: 'Combat Helmet & Upgraded Duals',
        upgradeCost: 380,
        damage: 9,
        speed: 3.4,
        range: 4.8,
        canSeeHidden: true,
        abilityName: 'Quickdraw Burst',
        abilityDescription: 'Doubles fire rate for 5 seconds.',
        abilityCooldown: 10,
      },
    ],
  },
  {
    id: 'tower-sniper',
    name: 'Sniper',
    description: 'Long-range hill sharpshooter with heavy burst damage.',
    unitType: 'hill',
    price: 250,
    maxPlacements: 4,
    unlockedByDefault: true,
    attackType: 'single',
    color: '#a855f7',
    accentColor: '#7e22ce',
    phases: [
      {
        phase: 0,
        phaseName: 'Base Sniper',
        upgradeCost: 0,
        damage: 8,
        speed: 0.4,
        range: 7.5,
        canSeeHidden: false,
      },
      {
        phase: 1,
        phaseName: 'Heavy Barrel',
        upgradeCost: 160,
        damage: 14,
        speed: 0.45,
        range: 8.2,
        canSeeHidden: false,
      },
      {
        phase: 2,
        phaseName: 'Visor Goggles & Bipod',
        upgradeCost: 260,
        damage: 24,
        speed: 0.52,
        range: 9.0,
        canSeeHidden: true,
      },
      {
        phase: 3,
        phaseName: 'Camo Rifle & Tactical Vest',
        upgradeCost: 420,
        damage: 40,
        speed: 0.6,
        range: 10.0,
        canSeeHidden: true,
        abilityName: 'Headshot',
        abilityDescription: 'Instantly fires a 3x damage piercing round at the strongest enemy.',
        abilityCooldown: 14,
      },
      {
        phase: 4,
        phaseName: 'Combat Helmet & Elite Camo',
        upgradeCost: 680,
        damage: 68,
        speed: 0.72,
        range: 11.0,
        canSeeHidden: true,
        abilityName: 'Headshot',
        abilityDescription: 'Instantly fires a 3x damage piercing round at the strongest enemy.',
        abilityCooldown: 11,
      },
    ],
  },
  {
    id: 'tower-demoman',
    name: 'Bombacat',
    description: 'Ground grenadier dealing heavy explosive splash damage.',
    unitType: 'ground',
    price: 200,
    unlockedByDefault: true,
    attackType: 'aoe',
    color: '#f97316',
    accentColor: '#c2410c',
    phases: [
      {
        phase: 0,
        phaseName: 'Hand Grenade',
        upgradeCost: 0,
        damage: 8,
        speed: 0.4, // ~2.5s cooldown
        range: 3.3,
        splashRadius: 1.4,
        canSeeHidden: false,
      },
      {
        phase: 1,
        phaseName: 'Visor Goggles',
        upgradeCost: 140,
        damage: 14,
        speed: 0.45, // ~2.2s cooldown
        range: 3.6,
        splashRadius: 1.6,
        canSeeHidden: true,
      },
      {
        phase: 2,
        phaseName: 'Goggles & Dual Grenades',
        upgradeCost: 240,
        damage: 18, // 2x burst = 36 AoE
        speed: 0.36, // ~2.8s cooldown after 2-grenade burst (0.7s gap)
        range: 3.9,
        splashRadius: 1.8,
        burstCount: 2,
        burstIntervalSec: 0.7,
        canSeeHidden: true,
      },
      {
        phase: 3,
        phaseName: 'Camo Bandana & Demo Vest',
        upgradeCost: 380,
        damage: 26, // 2x burst = 52 AoE
        speed: 0.4, // ~2.5s cooldown after burst
        range: 4.2,
        splashRadius: 2.0,
        burstCount: 2,
        burstIntervalSec: 0.65,
        canSeeHidden: true,
        abilityName: 'Cluster Barrage',
        abilityDescription: 'Drops 3 high-explosive shells on the densest enemy cluster.',
        abilityCooldown: 18,
      },
      {
        phase: 4,
        phaseName: 'Combat Helmet & Grenade Launcher',
        upgradeCost: 600,
        damage: 40, // 2x burst = 80 AoE
        speed: 0.48, // ~2.1s cooldown after burst
        range: 4.5,
        splashRadius: 2.3,
        burstCount: 2,
        burstIntervalSec: 0.55,
        canSeeHidden: true,
        abilityName: 'Cluster Barrage',
        abilityDescription: 'Drops 3 high-explosive shells on the densest enemy cluster.',
        abilityCooldown: 15,
      },
    ],
  },
  {
    id: 'tower-minigunner',
    name: 'Minigunner',
    description: 'Heavy rapid-fire rotary gunner shredding waves with a hail of bullets.',
    unitType: 'ground',
    price: 550,
    maxPlacements: 4,
    fishCost: 300,
    unlockedByDefault: true,
    attackType: 'single',
    color: '#64748b',
    accentColor: '#f59e0b',
    phases: [
      {
        phase: 0,
        phaseName: 'Rotary Barrel',
        upgradeCost: 0,
        damage: 2,
        speed: 4.5,
        range: 4.0,
        canSeeHidden: false,
      },
      {
        phase: 1,
        phaseName: 'Ballistic Goggles',
        upgradeCost: 300,
        damage: 3,
        speed: 5.5,
        range: 4.3,
        canSeeHidden: true,
      },
      {
        phase: 2,
        phaseName: 'Armored Ammo Vest',
        upgradeCost: 650,
        damage: 5,
        speed: 6.5,
        range: 4.6,
        canSeeHidden: true,
      },
      {
        phase: 3,
        phaseName: 'Combat Helmet',
        upgradeCost: 1200,
        damage: 8,
        speed: 7.5,
        range: 4.9,
        canSeeHidden: true,
      },
      {
        phase: 4,
        phaseName: 'Spec-Ops NVG Rig',
        upgradeCost: 2200,
        damage: 12,
        speed: 9.0,
        range: 5.3,
        canSeeHidden: true,
      },
    ],
  },
  {
    id: 'tower-tycoon',
    name: 'Tycoon',
    description: 'Economy farm cat that generates bonus Paws at the end of every wave. Does not attack.',
    unitType: 'ground',
    price: 250,
    maxPlacements: 6,
    fishCost: 220,
    unlockedByDefault: true,
    attackType: 'farm',
    color: '#eab308',
    accentColor: '#fde047',
    phases: [
      {
        phase: 0,
        phaseName: 'Piggy Bag',
        upgradeCost: 0,
        damage: 0,
        speed: 0,
        range: 0,
        waveCash: 75,
      },
      {
        phase: 1,
        phaseName: 'Business Cat',
        upgradeCost: 220,
        damage: 0,
        speed: 0,
        range: 0,
        waveCash: 160,
      },
      {
        phase: 2,
        phaseName: 'Cash Register',
        upgradeCost: 480,
        damage: 0,
        speed: 0,
        range: 0,
        waveCash: 340,
      },
      {
        phase: 3,
        phaseName: 'Golden Vault',
        upgradeCost: 1050,
        damage: 0,
        speed: 0,
        range: 0,
        waveCash: 700,
      },
    ],
  },
  {
    id: 'tower-ninja',
    name: 'Ninja Cat',
    description: 'Swift ground assassin with built-in Hidden Detection and rapid shuriken bursts.',
    unitType: 'ground',
    price: 220,
    fishCost: 150,
    unlockedByDefault: false,
    attackType: 'single',
    color: '#10b981',
    accentColor: '#065f46',
    phases: [
      { phase: 0, phaseName: 'Shuriken', upgradeCost: 0, damage: 2, speed: 2.4, range: 3.4, canSeeHidden: true },
      { phase: 1, phaseName: 'Twin Stars', upgradeCost: 130, damage: 4, speed: 2.8, range: 3.7, canSeeHidden: true },
      { phase: 2, phaseName: 'Shadow Cloak', upgradeCost: 220, damage: 6, speed: 3.2, range: 4.0, canSeeHidden: true },
      { phase: 3, phaseName: 'Crimson Kunai', upgradeCost: 340, damage: 9, speed: 3.7, range: 4.3, canSeeHidden: true },
      { phase: 4, phaseName: 'Phantom Blades', upgradeCost: 520, damage: 14, speed: 4.2, range: 4.6, canSeeHidden: true },
      { phase: 5, phaseName: 'Grandmaster', upgradeCost: 780, damage: 20, speed: 4.8, range: 5.0, canSeeHidden: true },
    ],
  },
  {
    id: 'tower-wizard',
    name: 'Wizard Cat',
    description: 'High-ground arcane caster launching explosive star-bolts across wide areas.',
    unitType: 'hill',
    price: 320,
    fishCost: 250,
    unlockedByDefault: false,
    attackType: 'aoe',
    color: '#ec4899',
    accentColor: '#9d174d',
    phases: [
      { phase: 0, phaseName: 'Arcane Bolt', upgradeCost: 0, damage: 6, speed: 0.8, range: 5.5, splashRadius: 1.6 },
      { phase: 1, phaseName: 'Starflare', upgradeCost: 190, damage: 10, speed: 0.9, range: 6.0, splashRadius: 1.8 },
      { phase: 2, phaseName: 'Astral Sight', upgradeCost: 310, damage: 15, speed: 1.0, range: 6.5, splashRadius: 2.0, canSeeHidden: true },
      { phase: 3, phaseName: 'Meteor Staff', upgradeCost: 460, damage: 23, speed: 1.1, range: 7.0, splashRadius: 2.2, canSeeHidden: true },
      { phase: 4, phaseName: 'Supernova', upgradeCost: 680, damage: 34, speed: 1.25, range: 7.5, splashRadius: 2.5, canSeeHidden: true },
      { phase: 5, phaseName: 'Archmage', upgradeCost: 980, damage: 50, speed: 1.4, range: 8.2, splashRadius: 2.8, canSeeHidden: true },
    ],
  },
];

export const DEFAULT_ENEMIES: EnemyConfig[] = [
  // === ACTIVE ROSTER: MONSTERS 1–10 (18-FRAME ANIMATED SPRITES) ===
  {
    id: 'enemy-m6',
    name: 'Chomper',
    trait: 'normal',
    spriteKey: 'monster_6',
    modeTag: 'easy',
    hp: 14,
    speed: 1.05,
    reward: 12,
    leakDamage: 1,
    color: '#78716c',
    accentColor: '#eab308',
  },
  {
    id: 'enemy-m7',
    name: 'Skull Imp',
    trait: 'normal',
    spriteKey: 'monster_7',
    modeTag: 'easy',
    hp: 24,
    speed: 1.0,
    reward: 16,
    leakDamage: 2,
    color: '#7f1d1d',
    accentColor: '#a3e635',
  },
  {
    id: 'enemy-skull-brute',
    name: 'Skull Brute',
    trait: 'heavy',
    spriteKey: 'skull_brute',
    modeTag: 'easy',
    hp: 420,
    speed: 0.58,
    reward: 40,
    leakDamage: 4,
    color: '#450a0a',
    accentColor: '#94a3b8',
  },
  {
    id: 'enemy-skull-summoner',
    name: 'Skull Summoner',
    trait: 'necromancer',
    spriteKey: 'skull_summoner',
    modeTag: 'easy',
    hp: 160,
    speed: 0.38,
    reward: 42,
    leakDamage: 3,
    color: '#581c87',
    accentColor: '#c084fc',
    summonEnemyId: 'enemy-skeleton',
    summonCooldownSec: 7.5,
    summonBurstCount: 4,
    summonBurstIntervalSec: 0.5,
  },
  {
    id: 'enemy-skeleton',
    name: 'Wrath',
    trait: 'quick',
    spriteKey: 'wrath',
    modeTag: 'easy',
    hp: 28,
    speed: 1.45,
    reward: 6,
    leakDamage: 1,
    color: '#4ade80',
    accentColor: '#bbf7d0',
  },
  {
    id: 'enemy-m8',
    name: 'Stalker',
    trait: 'quick',
    spriteKey: 'monster_8',
    modeTag: 'easy',
    hp: 16,
    speed: 1.85,
    reward: 16,
    leakDamage: 2,
    color: '#57534e',
    accentColor: '#d6d3d1',
  },
  {
    id: 'enemy-rusher',
    name: 'Rusher',
    trait: 'quick',
    spriteKey: 'monster_8_rusher',
    modeTag: 'easy',
    hp: 360,
    speed: 2.8,
    reward: 35,
    leakDamage: 3,
    color: '#3f3b38',
    accentColor: '#94a3b8',
  },
  {
    id: 'enemy-stealth',
    name: 'Stealth',
    trait: 'shadow',
    spriteKey: 'monster_8_stealth',
    modeTag: 'easy',
    hp: 45,
    speed: 2.05,
    reward: 24,
    leakDamage: 2,
    color: '#18181b',
    accentColor: '#a855f7',
  },
  {
    id: 'enemy-m9',
    name: 'Spiked Grub',
    trait: 'heavy',
    spriteKey: 'monster_9',
    modeTag: 'easy',
    hp: 110,
    speed: 0.72,
    reward: 32,
    leakDamage: 4,
    color: '#6b7280',
    accentColor: '#18181b',
  },
  {
    id: 'enemy-m10',
    name: 'Cyclops Brute',
    trait: 'shield',
    spriteKey: 'monster_10',
    modeTag: 'easy',
    hp: 65,
    shieldHp: 60,
    speed: 0.88,
    reward: 30,
    leakDamage: 3,
    color: '#7c2d12',
    accentColor: '#22d3ee',
  },
  {
    id: 'enemy-m1',
    name: 'Gloom Mosquito',
    trait: 'quick',
    spriteKey: 'monster_1',
    modeTag: 'easy',
    hp: 12,
    speed: 2.0,
    reward: 14,
    leakDamage: 1,
    color: '#3f6212',
    accentColor: '#a3e635',
  },
  {
    id: 'enemy-m2',
    name: 'Dread Wasp',
    trait: 'split',
    spriteKey: 'monster_2',
    modeTag: 'easy',
    hp: 38,
    speed: 1.35,
    reward: 24,
    leakDamage: 2,
    color: '#b45309',
    accentColor: '#facc15',
    splitIntoEnemyId: 'enemy-mini-wasp',
    splitCount: 2,
  },
  {
    id: 'enemy-mini-wasp',
    name: 'Mini Wasp',
    trait: 'quick',
    spriteKey: 'mini_wasp',
    modeTag: 'easy',
    hp: 24,
    speed: 1.85,
    reward: 12,
    leakDamage: 1,
    sizePx: 42,
    color: '#b45309',
    accentColor: '#facc15',
  },
  {
    id: 'enemy-m3',
    name: 'Shadow Bat',
    trait: 'shadow',
    spriteKey: 'monster_3',
    modeTag: 'easy',
    hp: 20,
    speed: 1.75,
    reward: 20,
    leakDamage: 2,
    hidden: true,
    color: '#44403c',
    accentColor: '#fef08a',
  },
  {
    id: 'enemy-m4',
    name: 'Acid Demon',
    trait: 'boss',
    spriteKey: 'monster_4',
    modeTag: 'easy',
    bossTier: 'miniboss',
    hp: 650,
    shieldHp: 160,
    speed: 0.65,
    reward: 160,
    leakDamage: 15,
    color: '#991b1b',
    accentColor: '#4ade80',
    summonEnemyId: 'enemy-m6',
    summonCooldownSec: 7.5,
  },
  {
    id: 'enemy-m5',
    name: 'Winged Cyclops',
    trait: 'boss',
    spriteKey: 'monster_5',
    modeTag: 'easy',
    bossTier: 'boss',
    hp: 2400,
    shieldHp: 500,
    speed: 0.55,
    reward: 350,
    leakDamage: 25,
    color: '#92400e',
    accentColor: '#facc15',
    summonEnemyId: 'enemy-m1',
    summonCooldownSec: 6.5,
  },

  // === LEGACY ARCHIVE (DEV MODE SUMMON ONLY) ===
  {
    id: 'enemy-blob',
    name: 'Blob',
    trait: 'normal',
    spriteKey: 'blob',
    modeTag: 'easy',
    hp: 10,
    speed: 1.05,
    reward: 10,
    leakDamage: 1,
    color: '#22c55e',
    accentColor: '#ef4444',
  },
  {
    id: 'enemy-blob-fast',
    name: 'Fast Blob',
    trait: 'quick',
    spriteKey: 'blob_fast',
    modeTag: 'easy',
    hp: 7,
    speed: 2.15,
    reward: 12,
    leakDamage: 1,
    color: '#14b8a6',
    accentColor: '#ef4444',
  },
  {
    id: 'enemy-blob-walker',
    name: 'Walker',
    trait: 'normal',
    spriteKey: 'blob_walker',
    modeTag: 'easy',
    hp: 22,
    speed: 0.95,
    reward: 16,
    leakDamage: 2,
    color: '#4d7c0f',
    accentColor: '#dc2626',
  },
  {
    id: 'enemy-blob-split',
    name: 'Splitting Blob',
    trait: 'split',
    spriteKey: 'blob_split',
    modeTag: 'easy',
    hp: 28,
    speed: 1.0,
    reward: 18,
    leakDamage: 2,
    color: '#16a34a',
    accentColor: '#f43f5e',
    splitIntoEnemyId: 'enemy-blob-mini',
    splitCount: 2,
  },
  {
    id: 'enemy-blob-mini',
    name: 'Mini Blob',
    trait: 'quick',
    spriteKey: 'blob_mini',
    modeTag: 'easy',
    hp: 8,
    speed: 1.55,
    reward: 6,
    leakDamage: 1,
    color: '#4ade80',
    accentColor: '#ef4444',
  },
  {
    id: 'enemy-blob-box',
    name: 'Box Blob',
    trait: 'boxed',
    spriteKey: 'blob_box',
    modeTag: 'easy',
    hp: 48,
    speed: 0.85,
    reward: 26,
    leakDamage: 3,
    color: '#84cc16',
    accentColor: '#b45309',
    boxContentsEnemyId: 'enemy-blob',
    burstRandomEnemyIds: ['enemy-blob', 'enemy-blob-fast', 'enemy-blob-walker'],
    burstCount: 3,
  },
  {
    id: 'enemy-blob-summoner',
    name: 'Summoner Blob',
    trait: 'necromancer',
    spriteKey: 'blob_summoner',
    modeTag: 'easy',
    hp: 75,
    speed: 0.82,
    reward: 38,
    leakDamage: 3,
    color: '#3f6212',
    accentColor: '#ef4444',
    summonEnemyId: 'enemy-blob-fast',
    summonCooldownSec: 7.5,
    summonBurstCount: 4,
    summonBurstIntervalSec: 0.55,
  },
  {
    id: 'enemy-blob-shield',
    name: 'Shield Blob',
    trait: 'shield',
    spriteKey: 'blob_shield',
    modeTag: 'easy',
    hp: 45,
    shieldHp: 65,
    speed: 0.88,
    reward: 28,
    leakDamage: 3,
    color: '#15803d',
    accentColor: '#22d3ee',
  },
  {
    id: 'enemy-blob-fat',
    name: 'Fat Blob',
    trait: 'heavy',
    spriteKey: 'blob_fat',
    modeTag: 'easy',
    hp: 130,
    speed: 0.68,
    reward: 34,
    leakDamage: 4,
    color: '#166534',
    accentColor: '#ef4444',
  },
  {
    id: 'enemy-blob-slender',
    name: 'Slender Blob',
    trait: 'shadow',
    spriteKey: 'blob_slender',
    modeTag: 'easy',
    hp: 26,
    speed: 1.75,
    reward: 22,
    leakDamage: 2,
    hidden: true,
    color: '#15803d',
    accentColor: '#fb7185',
  },
  {
    id: 'enemy-blob-sludge',
    name: 'Miniboss Sludge',
    trait: 'boss',
    spriteKey: 'blob_sludge',
    modeTag: 'easy',
    bossTier: 'miniboss',
    hp: 650,
    shieldHp: 180,
    speed: 0.56,
    reward: 160,
    leakDamage: 15,
    color: '#166534',
    accentColor: '#ef4444',
    summonEnemyId: 'enemy-blob',
    summonCooldownSec: 8.5,
  },
  {
    id: 'enemy-blob-boss',
    name: 'Boss Blob',
    trait: 'boss',
    spriteKey: 'blob_boss',
    modeTag: 'easy',
    bossTier: 'boss',
    hp: 2400,
    shieldHp: 500,
    speed: 0.48,
    reward: 350,
    leakDamage: 25,
    color: '#14532d',
    accentColor: '#ef4444',
    summonEnemyId: 'enemy-blob-fast',
    summonCooldownSec: 7.0,
  },

  // === HARD MODE: PURPLE DEMON LEGION ===
  {
    id: 'enemy-normal',
    name: 'Imp',
    trait: 'normal',
    spriteKey: 'imp',
    modeTag: 'hard',
    hp: 6,
    speed: 1.25,
    reward: 12,
    leakDamage: 1,
    color: '#7c3aed',
    accentColor: '#dc2626',
  },
  {
    id: 'enemy-demon',
    name: 'Demon',
    trait: 'normal',
    spriteKey: 'demon',
    modeTag: 'hard',
    hp: 14,
    speed: 1.15,
    reward: 18,
    leakDamage: 2,
    color: '#6d28d9',
    accentColor: '#b91c1c',
  },
  {
    id: 'enemy-anomaly',
    name: 'Anomaly',
    trait: 'normal',
    spriteKey: 'anomaly',
    modeTag: 'hard',
    hp: 20,
    speed: 1.35,
    reward: 24,
    leakDamage: 2,
    color: '#a855f7',
    accentColor: '#f0abfc',
  },
  {
    id: 'enemy-quick',
    name: 'Crawler',
    trait: 'quick',
    spriteKey: 'crawler',
    modeTag: 'hard',
    hp: 5,
    speed: 2.55,
    reward: 14,
    leakDamage: 1,
    color: '#9333ea',
    accentColor: '#ef4444',
  },
  {
    id: 'enemy-heavy',
    name: 'Golem',
    trait: 'heavy',
    spriteKey: 'golem',
    modeTag: 'hard',
    hp: 34,
    speed: 0.82,
    reward: 32,
    leakDamage: 3,
    color: '#4c1d95',
    accentColor: '#f87171',
  },
  {
    id: 'enemy-split',
    name: 'Split',
    trait: 'split',
    spriteKey: 'split',
    modeTag: 'hard',
    hp: 16,
    speed: 1.25,
    reward: 20,
    leakDamage: 2,
    color: '#c026d3',
    accentColor: '#ec4899',
    splitIntoEnemyId: 'enemy-split-2',
    splitCount: 2,
  },
  {
    id: 'enemy-split-2',
    name: 'Split Half',
    trait: 'split',
    spriteKey: 'split2',
    modeTag: 'hard',
    hp: 8,
    speed: 1.45,
    reward: 10,
    leakDamage: 1,
    color: '#a21caf',
    accentColor: '#f472b6',
    splitIntoEnemyId: 'enemy-split-3',
    splitCount: 2,
  },
  {
    id: 'enemy-split-3',
    name: 'Slimelet',
    trait: 'quick',
    spriteKey: 'split3',
    modeTag: 'hard',
    hp: 3,
    speed: 1.9,
    reward: 5,
    leakDamage: 1,
    color: '#9333ea',
    accentColor: '#fb7185',
  },
  {
    id: 'enemy-boxed',
    name: 'Armageddon',
    trait: 'boxed',
    spriteKey: 'armageddon',
    modeTag: 'hard',
    hp: 30,
    speed: 0.9,
    reward: 34,
    leakDamage: 3,
    color: '#ea580c',
    accentColor: '#facc15',
    boxContentsEnemyId: 'enemy-normal',
    burstRandomEnemyIds: ['enemy-normal', 'enemy-demon', 'enemy-anomaly'],
    burstCount: 3,
  },
  {
    id: 'enemy-necromancer',
    name: 'Necromancer',
    trait: 'necromancer',
    spriteKey: 'necromancer',
    modeTag: 'hard',
    hp: 36,
    speed: 0.95,
    reward: 45,
    leakDamage: 4,
    color: '#7e22ce',
    accentColor: '#ef4444',
    summonEnemyId: 'enemy-normal',
    summonCooldownSec: 5.5,
  },
  {
    id: 'enemy-shield',
    name: 'Shield',
    trait: 'shield',
    spriteKey: 'shield',
    modeTag: 'hard',
    hp: 18,
    shieldHp: 24,
    speed: 1.1,
    reward: 32,
    leakDamage: 3,
    color: '#581c87',
    accentColor: '#22d3ee',
  },
  {
    id: 'enemy-shadow',
    name: 'Shadow',
    trait: 'shadow',
    spriteKey: 'shadow',
    modeTag: 'hard',
    hp: 11,
    speed: 1.85,
    reward: 24,
    leakDamage: 3,
    hidden: true,
    color: '#4c1d95',
    accentColor: '#f43f5e',
  },
  {
    id: 'enemy-miniboss',
    name: 'Warden',
    trait: 'boss',
    spriteKey: 'warden',
    modeTag: 'hard',
    bossTier: 'miniboss',
    hp: 210,
    shieldHp: 75,
    speed: 0.58,
    reward: 165,
    leakDamage: 15,
    color: '#7e22ce',
    accentColor: '#dc2626',
    summonEnemyId: 'enemy-demon',
    summonCooldownSec: 9,
  },
  {
    id: 'enemy-boss',
    name: 'Grave Digger',
    trait: 'boss',
    spriteKey: 'gravedigger',
    modeTag: 'hard',
    bossTier: 'boss',
    hp: 460,
    shieldHp: 150,
    speed: 0.66,
    reward: 320,
    leakDamage: 25,
    color: '#991b1b',
    accentColor: '#e879f9',
    summonEnemyId: 'enemy-quick',
    summonCooldownSec: 7.5,
  },

  // === INSANE MODE EXCLUSIVES: ANALOG-HORROR ANOMALIES ===
  {
    id: 'enemy-insane-locust',
    name: 'The Locust',
    trait: 'normal',
    spriteKey: 'normal',
    modeTag: 'insane',
    hp: 24,
    speed: 0.95,
    reward: 26,
    leakDamage: 3,
    color: '#18181b',
    accentColor: '#7f1d1d',
  },
  {
    id: 'enemy-insane-skitterer',
    name: 'The Skitterer',
    trait: 'quick',
    spriteKey: 'quick',
    modeTag: 'insane',
    hp: 16,
    speed: 2.85,
    reward: 30,
    leakDamage: 3,
    color: '#27272a',
    accentColor: '#991b1b',
  },
  {
    id: 'enemy-insane-husk',
    name: 'The Husk',
    trait: 'heavy',
    spriteKey: 'heavy',
    modeTag: 'insane',
    hp: 95,
    speed: 0.85,
    reward: 65,
    leakDamage: 6,
    color: '#18181b',
    accentColor: '#52525b',
  },
];

export function buildBlobWaveList(
  totalWaves: number,
  minibossWaves: number[],
  mainBossWave: number,
  scaleMult: number
): WaveConfig[] {
  const waves: WaveConfig[] = [];
  for (let w = 1; w <= totalWaves; w++) {
    const progress = w / totalWaves;
    const spawns: WaveSpawnEntry[] = [];
    const baseCount = Math.round((6 + w * 0.6) * scaleMult);
    const interval = Math.max(580, Math.round(1020 - progress * 360));

    if (w <= 3) {
      spawns.push({ enemyId: 'enemy-blob', count: baseCount, intervalMs: interval, delayMs: 0 });
      if (w >= 2) {
        spawns.push({
          enemyId: 'enemy-blob-fast',
          count: Math.max(3, Math.round(w * 1.5)),
          intervalMs: 760,
          delayMs: 2200,
        });
      }
      if (w === 3) {
        spawns.push({
          enemyId: 'enemy-blob-walker',
          count: Math.max(2, Math.round(3 * scaleMult)),
          intervalMs: 1000,
          delayMs: 3400,
        });
      }
    } else {
      const primaryPool =
        progress < 0.28
          ? ['enemy-blob', 'enemy-blob-walker', 'enemy-blob-fast', 'enemy-blob-split']
          : progress < 0.62
            ? ['enemy-blob-walker', 'enemy-blob-split', 'enemy-blob-box', 'enemy-blob-shield', 'enemy-blob-fat']
            : ['enemy-blob-shield', 'enemy-blob-fat', 'enemy-blob-split', 'enemy-blob-box', 'enemy-blob-summoner'];
      const primaryId = primaryPool[w % primaryPool.length];
      spawns.push({
        enemyId: primaryId,
        count: Math.max(4, Math.round(baseCount * 0.62)),
        intervalMs: interval,
        delayMs: 0,
      });

      const secondaryPool =
        progress < 0.4
          ? ['enemy-blob-fast', 'enemy-blob-walker', 'enemy-blob-split', 'enemy-blob-slender']
          : ['enemy-blob-slender', 'enemy-blob-box', 'enemy-blob-fast', 'enemy-blob-summoner'];
      const secondaryId = secondaryPool[(w + 1) % secondaryPool.length];
      spawns.push({
        enemyId: secondaryId,
        count: Math.max(3, Math.round(baseCount * 0.42)),
        intervalMs: Math.max(540, interval - 60),
        delayMs: 2000,
      });

      if (progress >= 0.55) {
        spawns.push({
          enemyId:
            w % 3 === 0 ? 'enemy-blob-summoner' : w % 3 === 1 ? 'enemy-blob-shield' : 'enemy-blob-fat',
          count: Math.max(2, Math.round(2 + progress * 3.5)),
          intervalMs: 1500,
          delayMs: 3400,
        });
      }
    }

    const isMiniboss = minibossWaves.includes(w);
    const isMainBoss = w === mainBossWave;
    const clearReward = Math.round(
      (80 + w * 14 + (isMiniboss ? 140 : 0) + (isMainBoss ? 300 : 0)) *
        (scaleMult > 1 ? 1.05 : 1)
    );

    waves.push({
      waveNumber: w,
      clearReward,
      spawns,
      bossEnemyId: isMainBoss ? 'enemy-blob-boss' : isMiniboss ? 'enemy-blob-sludge' : undefined,
    });
  }
  return waves;
}

export function buildWaveList(
  totalWaves: number,
  minibossWaves: number[],
  mainBossWave: number,
  scaleMult: number
): WaveConfig[] {
  const waves: WaveConfig[] = [];
  for (let w = 1; w <= totalWaves; w++) {
    const progress = w / totalWaves;
    const spawns: WaveSpawnEntry[] = [];
    const baseCount = Math.round((6 + w * 0.65) * scaleMult);
    const interval = Math.max(560, Math.round(980 - progress * 360));

    if (w <= 3) {
      spawns.push({ enemyId: 'enemy-normal', count: baseCount, intervalMs: interval, delayMs: 0 });
      if (w >= 2) {
        spawns.push({
          enemyId: 'enemy-quick',
          count: Math.max(3, Math.round(w * 1.5)),
          intervalMs: 700,
          delayMs: 2000,
        });
      }
      if (w === 3) {
        spawns.push({
          enemyId: 'enemy-demon',
          count: Math.max(2, Math.round(3 * scaleMult)),
          intervalMs: 950,
          delayMs: 3200,
        });
      }
    } else {
      // Primary squad (Demon Legion progression)
      const primaryPool =
        progress < 0.28
          ? ['enemy-normal', 'enemy-demon', 'enemy-quick', 'enemy-heavy']
          : progress < 0.62
            ? ['enemy-demon', 'enemy-anomaly', 'enemy-heavy', 'enemy-split', 'enemy-boxed', 'enemy-shield']
            : ['enemy-anomaly', 'enemy-shield', 'enemy-heavy', 'enemy-split', 'enemy-boxed', 'enemy-necromancer'];
      const primaryId = primaryPool[w % primaryPool.length];
      spawns.push({
        enemyId: primaryId,
        count: Math.max(4, Math.round(baseCount * 0.65)),
        intervalMs: interval,
        delayMs: 0,
      });

      // Secondary squad
      const secondaryPool =
        progress < 0.4
          ? ['enemy-quick', 'enemy-demon', 'enemy-split', 'enemy-shadow']
          : ['enemy-shadow', 'enemy-anomaly', 'enemy-boxed', 'enemy-quick', 'enemy-necromancer'];
      const secondaryId = secondaryPool[(w + 1) % secondaryPool.length];
      spawns.push({
        enemyId: secondaryId,
        count: Math.max(3, Math.round(baseCount * 0.45)),
        intervalMs: Math.max(450, interval - 80),
        delayMs: 1800,
      });

      // Late-game 3rd support squad
      if (progress >= 0.55) {
        spawns.push({
          enemyId: w % 3 === 0 ? 'enemy-necromancer' : w % 3 === 1 ? 'enemy-shield' : 'enemy-boxed',
          count: Math.max(2, Math.round(2 + progress * 4)),
          intervalMs: 1400,
          delayMs: 3200,
        });
      }
    }

    const isMiniboss = minibossWaves.includes(w);
    const isMainBoss = w === mainBossWave;
    const clearReward = Math.round(
      (80 + w * 14 + (isMiniboss ? 140 : 0) + (isMainBoss ? 300 : 0)) *
        (scaleMult > 1 ? 1.05 : 1)
    );

    waves.push({
      waveNumber: w,
      clearReward,
      spawns,
      bossEnemyId: isMainBoss ? 'enemy-boss' : isMiniboss ? 'enemy-miniboss' : undefined,
    });
  }
  return waves;
}

function buildMonsterWaveList(
  totalWaves: number,
  minibossWaves: number[],
  mainBossWave: number,
  scaleMult: number
): WaveConfig[] {
  const waves: WaveConfig[] = [];
  for (let w = 1; w <= totalWaves; w++) {
    const progress = w / totalWaves;
    const spawns: WaveSpawnEntry[] = [];
    const baseCount = Math.round((6 + w * 0.6) * scaleMult);
    const interval = Math.max(560, Math.round(1000 - progress * 360));

    if (w <= 3) {
      spawns.push({ enemyId: 'enemy-m6', count: baseCount, intervalMs: interval, delayMs: 0 });
      if (w >= 2) {
        spawns.push({
          enemyId: 'enemy-m1',
          count: Math.max(3, Math.round(w * 1.5)),
          intervalMs: 760,
          delayMs: 2200,
        });
      }
      if (w === 3) {
        spawns.push({
          enemyId: 'enemy-m7',
          count: Math.max(2, Math.round(3 * scaleMult)),
          intervalMs: 950,
          delayMs: 3200,
        });
      }
    } else {
      const primaryPool =
        progress < 0.3
          ? ['enemy-m6', 'enemy-m7', 'enemy-m8', 'enemy-m1']
          : progress < 0.65
            ? ['enemy-m7', 'enemy-m8', 'enemy-m9', 'enemy-m2', 'enemy-m10']
            : ['enemy-m9', 'enemy-m10', 'enemy-m2', 'enemy-m8', 'enemy-m3'];
      const primaryId = primaryPool[w % primaryPool.length];
      spawns.push({
        enemyId: primaryId,
        count: Math.max(4, Math.round(baseCount * 0.62)),
        intervalMs: interval,
        delayMs: 0,
      });

      const secondaryPool =
        progress < 0.4
          ? ['enemy-m1', 'enemy-m8', 'enemy-m3', 'enemy-m2']
          : ['enemy-m3', 'enemy-m2', 'enemy-m10', 'enemy-m9'];
      const secondaryId = secondaryPool[(w + 1) % secondaryPool.length];
      spawns.push({
        enemyId: secondaryId,
        count: Math.max(3, Math.round(baseCount * 0.42)),
        intervalMs: Math.max(540, interval - 60),
        delayMs: 2000,
      });

      if (progress >= 0.55) {
        spawns.push({
          enemyId: w % 2 === 0 ? 'enemy-m10' : 'enemy-m9',
          count: Math.max(2, Math.round(2 + progress * 3.5)),
          intervalMs: 1450,
          delayMs: 3400,
        });
      }
    }

    const isMiniboss = minibossWaves.includes(w);
    const isMainBoss = w === mainBossWave;
    const clearReward = Math.round(
      (80 + w * 14 + (isMiniboss ? 140 : 0) + (isMainBoss ? 300 : 0)) *
        (scaleMult > 1 ? 1.05 : 1)
    );

    waves.push({
      waveNumber: w,
      clearReward,
      spawns,
      bossEnemyId: isMainBoss ? 'enemy-m5' : isMiniboss ? 'enemy-m4' : undefined,
    });
  }
  return waves;
}

export const DEFAULT_GAMEMODES: GamemodeConfig[] = [
  {
    id: 'mode-easy',
    name: 'Easy',
    description: '15 waves of Monsters 1–10 with Acid Demon Miniboss (W8) and Winged Cyclops Boss (W15).',
    startingCash: 450,
    baseHp: 100,
    waves: buildMonsterWaveList(15, [8], 15, 0.9),
  },
  {
    id: 'mode-casual',
    name: 'Challenge',
    description: '25 waves of Monsters 1–10 with Acid Demon Miniboss (W15) and Winged Cyclops Boss (W25).',
    startingCash: 380,
    baseHp: 100,
    waves: buildMonsterWaveList(25, [15], 25, 1.08),
  },
  {
    id: 'mode-hell',
    name: 'Hell',
    description: '40 intense waves of Monsters 1–10 with faster squads, 2 Minibosses (W15 & W30) and Winged Cyclops Boss (W40).',
    startingCash: 420,
    baseHp: 100,
    waves: buildMonsterWaveList(40, [15, 30], 40, 1.25),
  },
  {
    id: 'mode-fallen',
    name: 'Fallen',
    description: '50 relentless waves with hardened enemies, 3 Minibosses (W15, W30 & W40) and Winged Cyclops Boss (W50).',
    startingCash: 400,
    baseHp: 80,
    waves: buildMonsterWaveList(50, [15, 30, 40], 50, 1.45),
  },
  {
    id: 'mode-anomaly',
    name: 'Anomaly',
    description: '51 waves of extreme chaos for master Cat Commanders.',
    startingCash: 280,
    baseHp: 100,
    waves: buildMonsterWaveList(51, [15, 30, 42], 51, 1.75),
    comingSoon: true,
  },
];

// Apply centralized unitBalance.ts overrides and tag all non-Monster_1..10 enemies as Legacy
for (const enemy of DEFAULT_ENEMIES) {
  const bal = ENEMY_BALANCE[enemy.id];
  if (bal) {
    enemy.name = bal.name;
    enemy.spriteKey = bal.spriteKey;
    enemy.hp = bal.hp;
    if (bal.shieldHp !== undefined) enemy.shieldHp = bal.shieldHp;
    enemy.speed = bal.speed;
    enemy.reward = bal.reward;
    enemy.leakDamage = bal.leakDamage;
    if (bal.sizePx !== undefined) enemy.sizePx = bal.sizePx;
  }
  if (
    !enemy.spriteKey?.startsWith('monster_') &&
    enemy.spriteKey !== 'skull_brute' &&
    enemy.spriteKey !== 'skull_summoner' &&
    enemy.spriteKey !== 'wrath'
  ) {
    enemy.modeTag = 'legacy';
  }
}

for (const tower of DEFAULT_TOWERS) {
  const bal = CAT_BALANCE[tower.id];
  if (bal) {
    tower.name = bal.name;
    tower.price = bal.price;
    tower.fishCost = bal.fishCost;
  }
}

export function createDefaultBundle(): GameDataBundle {
  return {
    version: BUNDLE_VERSION,
    maps: structuredClone(DEFAULT_MAPS),
    gamemodes: structuredClone(DEFAULT_GAMEMODES),
    towers: structuredClone(DEFAULT_TOWERS),
    enemies: structuredClone(DEFAULT_ENEMIES),
  };
}
