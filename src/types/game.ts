export type TileType =
  | 'ground'
  | 'hill'
  | 'path'
  | 'blocked'
  | 'tree'
  | 'rock'
  | 'hole'
  | 'lava'
  | 'water'
  | 'bridge'
  | 'spawn'
  | 'exit';

export type MapTheme = 'grass' | 'desert' | 'obsidian';

export type TimeOfDay = 'day' | 'afternoon' | 'night';

export type DifficultyStars = 1 | 2 | 3 | 4 | 5;

export interface DifficultyTier {
  stars: DifficultyStars;
  label: string;
  badgeClass: string;
  iconUrl: string;
}

export const DIFFICULTY_TIERS: Record<DifficultyStars, DifficultyTier> = {
  1: {
    stars: 1,
    label: 'Easy',
    badgeClass: 'bg-emerald-500 text-white border-emerald-700',
    iconUrl: '/assets/difficulty/diff-1.png',
  },
  2: {
    stars: 2,
    label: 'Normal',
    badgeClass: 'bg-sky-600 text-white border-sky-800',
    iconUrl: '/assets/difficulty/diff-2.png',
  },
  3: {
    stars: 3,
    label: 'Hard',
    badgeClass: 'bg-orange-500 text-white border-orange-700',
    iconUrl: '/assets/difficulty/diff-3.png',
  },
  4: {
    stars: 4,
    label: 'Insane',
    badgeClass: 'bg-red-600 text-white border-red-800',
    iconUrl: '/assets/difficulty/diff-4.png',
  },
  5: {
    stars: 5,
    label: 'Nightmare',
    badgeClass: 'bg-zinc-950 text-purple-200 border-purple-700',
    iconUrl: '/assets/difficulty/diff-5.png',
  },
};

export function getMapDifficulty(map: {
  difficultyStars?: DifficultyStars;
  difficultyLabel?: string;
}): DifficultyTier {
  if (map.difficultyStars && DIFFICULTY_TIERS[map.difficultyStars]) {
    return DIFFICULTY_TIERS[map.difficultyStars];
  }
  const lower = (map.difficultyLabel ?? '').toLowerCase();
  if (lower.includes('nightmare')) return DIFFICULTY_TIERS[5];
  if (lower.includes('insane')) return DIFFICULTY_TIERS[4];
  if (lower.includes('hard')) return DIFFICULTY_TIERS[3];
  if (lower.includes('normal')) return DIFFICULTY_TIERS[2];
  return DIFFICULTY_TIERS[1];
}

export const THEME_LABELS: Record<MapTheme, string> = {
  grass: 'Verdant Grassland',
  desert: 'Rodust Dryland',
  obsidian: 'Evil Graveyard',
};

export interface GridPoint {
  x: number;
  y: number;
}

export interface MapConfig {
  id: string;
  name: string;
  difficultyLabel: string;
  difficultyStars?: DifficultyStars;
  theme: MapTheme;
  cols: number;
  rows: number;
  tiles: TileType[][];
  waypoints: GridPoint[];
  lanes?: GridPoint[][];
  customWaypoints?: GridPoint[];
  /** When true (default), adjacent hill tiles merge into connected plateaus; when false, each hill renders as a separate block */
  connectHills?: boolean;
  /** Sky & lighting time of day ('day' default) */
  timeOfDay?: TimeOfDay;
}

export type TowerUnitType = 'ground' | 'hill';
export type AttackType = 'single' | 'aoe' | 'farm';
export type TargetMode =
  | 'first'
  | 'last'
  | 'strongest'
  | 'weakest'
  | 'closest'
  | 'farthest'
  | 'random';

export interface TowerPhaseStats {
  phase: number;
  phaseName?: string;
  upgradeCost: number;
  damage: number;
  speed: number; // attacks per second
  range: number; // in tiles
  splashRadius?: number; // in tiles (for AoE)
  burstCount?: number; // e.g. 2 for Democat double-grenade throw
  burstIntervalSec?: number; // e.g. 0.7s gap between 1st and 2nd grenade throw
  canSeeHidden?: boolean;
  waveCash?: number; // Paws generated per wave clear/skip (for farm cats like Tycoon)
  coinDropCount?: number; // Number of Paw coin icons dropped visually per wave payout
  abilityName?: string;
  abilityDescription?: string;
  abilityCooldown?: number; // seconds
}

export interface TowerConfig {
  id: string;
  name: string;
  description: string;
  unitType: TowerUnitType;
  price: number; // Paws cost in-match
  /** Max units of this cat allowed on the field at once (undefined or 0 = unlimited) */
  maxPlacements?: number;
  fishCost?: number; // Fish cost to permanently unlock in Shop (0 = free starter)
  unlockedByDefault: boolean;
  attackType: AttackType;
  color: string;
  accentColor: string;
  phases: TowerPhaseStats[];
}

export type EnemyTrait =
  | 'normal'
  | 'quick'
  | 'heavy'
  | 'split'
  | 'boxed'
  | 'necromancer'
  | 'shield'
  | 'shadow'
  | 'boss';

export type EnemyModifier = 'bloated' | 'armored' | 'blessed' | 'hidden' | 'rush' | 'tiny';

export interface RigLayerPose {
  x: number;
  y: number;
  scale: number;
  rot: number;
  zIndex: number;
  swingAmp?: number;
  bobAmp?: number;
  pivotX?: number;
  pivotY?: number;
}

export interface EnemyRigConfig {
  rigScale?: number;
  walkSpeed?: number;
  layers: Record<string, RigLayerPose>;
}

export interface EnemyConfig {
  id: string;
  name: string;
  trait: EnemyTrait;
  /** Sprite filename key under /assets/enemies/<spriteKey>.png */
  spriteKey?: string;
  /** 'easy'/'hard'/'insane' for active rosters, 'legacy' for archived Dev-Mode-only enemies */
  modeTag?: 'easy' | 'hard' | 'insane' | 'legacy';
  hp: number;
  shieldHp?: number;
  speed: number; // tiles per second
  reward: number; // cash on kill
  leakDamage: number; // base HP lost on exit
  sizePx?: number; // base sprite height in pixels before ENEMY_GLOBAL_SIZE_SCALE
  rigConfig?: EnemyRigConfig;
  hidden?: boolean; // requires tower with canSeeHidden (e.g. Scout LVL 2+ Goggles)
  bossTier?: 'miniboss' | 'boss'; // triggers top-of-screen Boss / Miniboss HP bar
  color: string;
  accentColor: string;
  splitIntoEnemyId?: string;
  splitCount?: number;
  splitModifiers?: EnemyModifier[];
  boxContentsEnemyId?: string;
  boxCount?: number;
  boxModifiers?: EnemyModifier[];
  /** Spawns burstCount random enemies chosen from this list upon death (e.g. Armageddon / Box Blob) */
  burstRandomEnemyIds?: string[];
  burstCount?: number;
  summonEnemyId?: string;
  summonCooldownSec?: number;
  /** Number of minions summoned one-by-one per cast (e.g. 4 for Summoner Blob) */
  summonBurstCount?: number;
  /** Seconds between each minion in a summon burst while paused */
  summonBurstIntervalSec?: number;
}

export interface WaveSpawnEntry {
  enemyId: string;
  count: number;
  intervalMs: number;
  delayMs: number;
  /** undefined = split across all Evil Castles, 'all' = spawn full count from every castle, 0/1/2... = specific castle index */
  spawnLane?: number | 'all';
  /** Optional enemy modifiers applied to spawned enemies (e.g. 'bloated', 'armored', 'blessed') */
  modifiers?: EnemyModifier[];
}

export type WaveType = 'normal' | 'special' | 'miniboss' | 'boss' | 'hidden';

export interface WaveConfig {
  waveNumber: number;
  clearReward: number;
  spawns: WaveSpawnEntry[];
  minibossEnemyId?: string;
  bossEnemyId?: string;
  waveType?: WaveType;
}

export interface GamemodeConfig {
  id: string;
  name: string;
  description: string;
  startingCash: number;
  baseHp: number;
  waves: WaveConfig[];
  comingSoon?: boolean;
}

export interface GameDataBundle {
  version: number;
  maps: MapConfig[];
  gamemodes: GamemodeConfig[];
  towers: TowerConfig[];
  enemies: EnemyConfig[];
}
