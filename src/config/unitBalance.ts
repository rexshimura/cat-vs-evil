/**
 * ============================================================================
 * CENTRALIZED UNIT BALANCE & SIZE CONFIG
 * ============================================================================
 * Edit any Enemy or Cat Defender's HP, Shield, Speed, Reward, Size (sizePx),
 * Almanac Scale, or Animation Speed right here in one place!
 *
 * NOTE: After changing stats here, reload the game (or bump BUNDLE_VERSION
 * below if you want existing browser localStorage saves to auto-refresh).
 */

export const BUNDLE_VERSION = 22;

/** Global battlefield size multiplier for all enemies (preserves relative sizes in ENEMY_BALANCE) */
export const ENEMY_GLOBAL_SIZE_SCALE = 0.66;

/** Global movement speed multiplier for all enemies (1.0 = normal, < 1.0 = slower & more tactical) */
export const ENEMY_GLOBAL_SPEED_SCALE = 0.72;

export interface EnemyBalanceEntry {
  name: string;
  spriteKey: string;
  hp: number;
  shieldHp?: number;
  /** Movement speed in tiles per second */
  speed: number;
  /** Paws earned when defeated */
  reward: number;
  /** Base HP lost if enemy reaches the Cat Castle */
  leakDamage: number;
  /** Rendered sprite height in pixels on the battlefield */
  sizePx: number;
  /** Zoom scale inside the Field Almanac preview box */
  almanacScale: number;
  /** Walk / crawl / float animation speed multiplier (1.0 = default) */
  animSpeed?: number;
}

export const ENEMY_BALANCE: Record<string, EnemyBalanceEntry> = {
  // === ACTIVE ROSTER: MONSTERS 1–10 (18-FRAME ANIMATED SPRITES) ===
  'enemy-m6': {
    name: 'Chomper',
    spriteKey: 'monster_6',
    hp: 14,
    speed: 1.05,
    reward: 12,
    leakDamage: 1,
    sizePx: 48,
    almanacScale: 1.55,
    animSpeed: 1.0,
  },
  'enemy-m7': {
    name: 'Skull Imp',
    spriteKey: 'monster_7',
    hp: 50,
    speed: 1.0,
    reward: 16,
    leakDamage: 2,
    sizePx: 50,
    almanacScale: 1.5,
    animSpeed: 1.0,
  },
  'enemy-skull-brute': {
    name: 'Skull Brute',
    spriteKey: 'skull_brute',
    hp: 420,
    speed: 0.58,
    reward: 40,
    leakDamage: 4,
    sizePx: 74,
    almanacScale: 1.35,
    animSpeed: 0.8,
  },
  'enemy-skull-summoner': {
    name: 'Skull Summoner',
    spriteKey: 'skull_summoner',
    hp: 160,
    speed: 0.38,
    reward: 42,
    leakDamage: 3,
    sizePx: 54,
    almanacScale: 1.45,
    animSpeed: 0.65,
  },
  'enemy-skeleton': {
    name: 'Wrath',
    spriteKey: 'wrath',
    hp: 28,
    speed: 1.45,
    reward: 6,
    leakDamage: 1,
    sizePx: 44,
    almanacScale: 1.48,
    animSpeed: 1.15,
  },
  'enemy-m8': {
    name: 'Stalker',
    spriteKey: 'monster_8',
    hp: 24,
    speed: 1.85,
    reward: 16,
    leakDamage: 2,
    sizePx: 54,
    almanacScale: 1.42,
    animSpeed: 1.15,
  },
  'enemy-rusher': {
    name: 'Rusher',
    spriteKey: 'monster_8_rusher',
    hp: 360,
    speed: 2.8,
    reward: 35,
    leakDamage: 3,
    sizePx: 58,
    almanacScale: 1.42,
    animSpeed: 1.25,
  },
  'enemy-stealth': {
    name: 'Stealth',
    spriteKey: 'monster_8_stealth',
    hp: 45,
    speed: 2.05,
    reward: 24,
    leakDamage: 2,
    sizePx: 54,
    almanacScale: 1.42,
    animSpeed: 1.25,
  },
  'enemy-m9': {
    name: 'Spiked Grub',
    spriteKey: 'monster_9',
    hp: 150,
    speed: 0.72,
    reward: 32,
    leakDamage: 4,
    sizePx: 52,
    almanacScale: 1.35,
    animSpeed: 0.9,
  },
  'enemy-m10': {
    name: 'Cyclops Brute',
    spriteKey: 'monster_10',
    hp: 225,
    shieldHp: 60,
    speed: 0.88,
    reward: 30,
    leakDamage: 3,
    sizePx: 70,
    almanacScale: 1.38,
    animSpeed: 0.95,
  },
  'enemy-m1': {
    name: 'Gloom Mosquito',
    spriteKey: 'monster_1',
    hp: 30,
    speed: 2.0,
    reward: 14,
    leakDamage: 1,
    sizePx: 46,
    almanacScale: 1.55,
    animSpeed: 1.15,
  },
  'enemy-m2': {
    name: 'Dread Wasp',
    spriteKey: 'monster_2',
    hp: 40,
    speed: 1.35,
    reward: 24,
    leakDamage: 2,
    sizePx: 70,
    almanacScale: 1.32,
    animSpeed: 1.05,
  },
  'enemy-mini-wasp': {
    name: 'Mini Wasp',
    spriteKey: 'mini_wasp',
    hp: 24,
    speed: 1.85,
    reward: 12,
    leakDamage: 1,
    sizePx: 42,
    almanacScale: 1.42,
    animSpeed: 1.35,
  },
  'enemy-m3': {
    name: 'Shadow Bat',
    spriteKey: 'monster_3',
    hp: 50,
    speed: 1.75,
    reward: 20,
    leakDamage: 2,
    sizePx: 44,
    almanacScale: 1.6,
    animSpeed: 1.15,
  },
  'enemy-m4': {
    name: 'Acid Demon',
    spriteKey: 'monster_4',
    hp: 5000,
    shieldHp: 200,
    speed: 0.65,
    reward: 160,
    leakDamage: 15,
    sizePx: 100,
    almanacScale: 1.15,
    animSpeed: 0.95,
  },
  'enemy-m5': {
    name: 'Winged Cyclops',
    spriteKey: 'monster_5',
    hp: 15000,
    shieldHp: 800,
    speed: 0.55,
    reward: 350,
    leakDamage: 25,
    sizePx: 150,
    almanacScale: 1.02,
    animSpeed: 0.9,
  },

  // === LEGACY ARCHIVE (DEV MODE ONLY) ===
  'enemy-blob': {
    name: 'Blob',
    spriteKey: 'blob',
    hp: 10,
    speed: 1.05,
    reward: 10,
    leakDamage: 1,
    sizePx: 44,
    almanacScale: 1.85,
    animSpeed: 1.0,
  },
  'enemy-blob-fast': {
    name: 'Fast Blob',
    spriteKey: 'blob_fast',
    hp: 7,
    speed: 2.15,
    reward: 12,
    leakDamage: 1,
    sizePx: 36,
    almanacScale: 2.05,
    animSpeed: 1.0,
  },
  'enemy-blob-walker': {
    name: 'Walker',
    spriteKey: 'blob_walker',
    hp: 22,
    speed: 0.95,
    reward: 16,
    leakDamage: 2,
    sizePx: 54,
    almanacScale: 1.62,
    animSpeed: 1.0,
  },
  'enemy-blob-split': {
    name: 'Splitting Blob',
    spriteKey: 'blob_split',
    hp: 28,
    speed: 1.0,
    reward: 18,
    leakDamage: 2,
    sizePx: 54,
    almanacScale: 1.62,
    animSpeed: 1.0,
  },
  'enemy-blob-mini': {
    name: 'Mini Blob',
    spriteKey: 'blob_mini',
    hp: 8,
    speed: 1.55,
    reward: 6,
    leakDamage: 1,
    sizePx: 28,
    almanacScale: 2.25,
    animSpeed: 1.0,
  },
  'enemy-blob-box': {
    name: 'Box Blob',
    spriteKey: 'blob_box',
    hp: 48,
    speed: 0.85,
    reward: 26,
    leakDamage: 3,
    sizePx: 58,
    almanacScale: 1.5,
    animSpeed: 1.0,
  },
  'enemy-blob-summoner': {
    name: 'Summoner Blob',
    spriteKey: 'blob_summoner',
    hp: 75,
    speed: 0.82,
    reward: 38,
    leakDamage: 3,
    sizePx: 62,
    almanacScale: 1.48,
    animSpeed: 1.0,
  },
  'enemy-blob-shield': {
    name: 'Shield Blob',
    spriteKey: 'blob_shield',
    hp: 45,
    shieldHp: 65,
    speed: 0.88,
    reward: 28,
    leakDamage: 3,
    sizePx: 62,
    almanacScale: 1.48,
    animSpeed: 1.0,
  },
  'enemy-blob-fat': {
    name: 'Fat Blob',
    spriteKey: 'blob_fat',
    hp: 130,
    speed: 0.68,
    reward: 34,
    leakDamage: 4,
    sizePx: 74,
    almanacScale: 1.32,
    animSpeed: 1.0,
  },
  'enemy-blob-slender': {
    name: 'Slender Blob',
    spriteKey: 'blob_slender',
    hp: 26,
    speed: 1.75,
    reward: 22,
    leakDamage: 2,
    sizePx: 68,
    almanacScale: 1.35,
    animSpeed: 1.0,
  },
  'enemy-blob-sludge': {
    name: 'Miniboss Sludge',
    spriteKey: 'blob_sludge',
    hp: 650,
    shieldHp: 180,
    speed: 0.56,
    reward: 160,
    leakDamage: 15,
    sizePx: 94,
    almanacScale: 1.12,
    animSpeed: 0.85,
  },
  'enemy-blob-boss': {
    name: 'Boss Blob',
    spriteKey: 'blob_boss',
    hp: 2400,
    shieldHp: 500,
    speed: 0.48,
    reward: 350,
    leakDamage: 25,
    sizePx: 118,
    almanacScale: 0.92,
    animSpeed: 0.85,
  },

  // === HARD MODE: PURPLE DEMON LEGION ===
  'enemy-normal': {
    name: 'Imp',
    spriteKey: 'imp',
    hp: 8,
    speed: 1.00,
    reward: 10,
    leakDamage: 1,
    sizePx: 40,
    almanacScale: 1.0,
    animSpeed: 1.0,
  },
  'enemy-demon': {
    name: 'Demon',
    spriteKey: 'demon',
    hp: 30,
    speed: 0.80,
    reward: 18,
    leakDamage: 2,
    sizePx: 65,
    almanacScale: 1.0,
    animSpeed: 1.0,
  },
  'enemy-anomaly': {
    name: 'Anomaly',
    spriteKey: 'anomaly',
    hp: 80,
    speed: 1.35,
    reward: 24,
    leakDamage: 2,
    sizePx: 80,
    almanacScale: 1.0,
    animSpeed: 1.0,
  },
  'enemy-quick': {
    name: 'Crawler',
    spriteKey: 'crawler',
    hp: 8,
    speed: 2.55,
    reward: 14,
    leakDamage: 1,
    sizePx: 66,
    almanacScale: 1.0,
    animSpeed: 1.0,
  },
  'enemy-heavy': {
    name: 'Golem',
    spriteKey: 'golem',
    hp: 150,
    speed: 0.82,
    reward: 32,
    leakDamage: 3,
    sizePx: 99,
    almanacScale: 1.0,
    animSpeed: 1.0,
  },
  'enemy-split': {
    name: 'Split',
    spriteKey: 'split',
    hp: 50,
    speed: 0.50,
    reward: 20,
    leakDamage: 2,
    sizePx: 70,
    almanacScale: 1.0,
    animSpeed: 0.7,
  },
  'enemy-split-2': {
    name: 'Split Half',
    spriteKey: 'split2',
    hp: 30,
    speed: 1.45,
    reward: 10,
    leakDamage: 1,
    sizePx: 60,
    almanacScale: 1.0,
    animSpeed: 1.0,
  },
  'enemy-split-3': {
    name: 'Slimelet',
    spriteKey: 'split3',
    hp: 20,
    speed: 1.9,
    reward: 5,
    leakDamage: 1,
    sizePx: 20,
    almanacScale: 1.0,
    animSpeed: 1.0,
  },
  'enemy-boxed': {
    name: 'Armageddon',
    spriteKey: 'armageddon',
    hp: 150,
    speed: 0.9,
    reward: 34,
    leakDamage: 3,
    sizePx: 120,
    almanacScale: 1.0,
    animSpeed: 1.0,
  },
  'enemy-necromancer': {
    name: 'Necromancer',
    spriteKey: 'necromancer',
    hp: 350,
    speed: 0.85,
    reward: 45,
    leakDamage: 4,
    sizePx: 80,
    almanacScale: 1.0,
    animSpeed: 1.0,
  },
  'enemy-shield': {
    name: 'Shield',
    spriteKey: 'shield',
    hp: 1000,
    shieldHp: 24,
    speed: 1.1,
    reward: 32,
    leakDamage: 3,
    sizePx: 80,
    almanacScale: 1.0,
    animSpeed: 1.0,
  },
  'enemy-shadow': {
    name: 'Shadow',
    spriteKey: 'shadow',
    hp: 50,
    speed: 1.85,
    reward: 24,
    leakDamage: 3,
    sizePx: 56,
    almanacScale: 1.0,
    animSpeed: 1.0,
  },
  'enemy-miniboss': {
    name: 'Warden',
    spriteKey: 'warden',
    hp: 5500,
    shieldHp: 500,
    speed: 0.58,
    reward: 165,
    leakDamage: 15,
    sizePx: 120,
    almanacScale: 1.08,
    animSpeed: 0.85,
  },
  'enemy-boss': {
    name: 'Grave Digger',
    spriteKey: 'gravedigger',
    hp: 20000,
    shieldHp: 2000,
    speed: 0.66,
    reward: 320,
    leakDamage: 25,
    sizePx: 200,
    almanacScale: 0.98,
    animSpeed: 0.9,
  },

  // === INSANE MODE EXCLUSIVES: ANALOG-HORROR ANOMALIES ===
  'enemy-insane-locust': {
    name: 'The Locust',
    spriteKey: 'normal',
    hp: 24,
    speed: 0.95,
    reward: 26,
    leakDamage: 3,
    sizePx: 86,
    almanacScale: 1.04,
    animSpeed: 1.0,
  },
  'enemy-insane-skitterer': {
    name: 'The Skitterer',
    spriteKey: 'quick',
    hp: 16,
    speed: 2.85,
    reward: 30,
    leakDamage: 3,
    sizePx: 38,
    almanacScale: 1.56,
    animSpeed: 1.0,
  },
  'enemy-insane-husk': {
    name: 'The Husk',
    spriteKey: 'heavy',
    hp: 95,
    speed: 0.85,
    reward: 65,
    leakDamage: 6,
    sizePx: 56,
    almanacScale: 1.44,
    animSpeed: 1.0,
  },
};

/** Quick lookup from spriteKey -> EnemyBalanceEntry */
export const ENEMY_BALANCE_BY_SPRITE: Record<string, EnemyBalanceEntry> = Object.fromEntries(
  Object.values(ENEMY_BALANCE).map((entry) => [entry.spriteKey, entry])
);

export interface CatBalanceEntry {
  name: string;
  /** Paws cost to place in-match */
  price: number;
  /** Fish cost to permanently unlock in Shop (0 = unlocked by default) */
  fishCost: number;
  /** Visual scale multiplier on the battlefield (1.0 = default) */
  sizeScale: number;
}

/**
 * NOTE FOR FUTURE CAT UNITS:
 * All cat unit sprite assets MUST share identical cat body measurements (keep the
 * cat body/head/ears tightly cropped to the same proportions so every cat renders
 * at the exact same size on the 64px tile grid; if a sprite has extra hat/padding,
 * compensate its `targetH` in `VectorArt.ts` `drawCatUnit`).
 * Standard battlefield `sizeScale` for all cats is `0.7`.
 */
export const CAT_BALANCE: Record<string, CatBalanceEntry> = {
  'tower-scout': { name: 'Scout', price: 100, fishCost: 0, sizeScale: 0.7 },
  'tower-sniper': { name: 'Sniper', price: 240, fishCost: 0, sizeScale: 0.7 },
  'tower-demoman': { name: 'Bombacat', price: 220, fishCost: 0, sizeScale: 0.7 },
  'tower-minigunner': { name: 'Minigunner', price: 550, fishCost: 300, sizeScale: 0.7 },
  'tower-tycoon': { name: 'Tycoon', price: 250, fishCost: 220, sizeScale: 0.7 },
  'tower-support': { name: 'Support', price: 260, fishCost: 120, sizeScale: 0.7 },
  'tower-ninja': { name: 'Ninja Cat', price: 320, fishCost: 180, sizeScale: 0.7 },
};

/** Centralized tuning for Enemy Modifiers (Bloated, Armored, Blessed, Hidden, Rush, Tiny) */
export const ENEMY_MODIFIER_BALANCE = {
  bloated: {
    label: 'Bloated',
    hpMult: 1.75,
    sizeMult: 1.28,
    speedMult: 0.88,
    rewardMult: 1.35,
  },
  armored: {
    label: 'Armored',
    shieldHpFraction: 0.85,
    minBonusShield: 20,
    rewardMult: 1.3,
  },
  blessed: {
    label: 'Blessed',
    healFractionPerTick: 0.05,
    healIntervalSec: 1.2,
    rewardMult: 1.3,
  },
  hidden: {
    label: 'Hidden',
    rewardMult: 1.25,
  },
  rush: {
    label: 'Rush',
    speedMult: 1.55,
    rewardMult: 1.25,
  },
  tiny: {
    label: 'Tiny',
    hpMult: 0.55,
    sizeMult: 0.68,
    speedMult: 1.35,
    rewardMult: 1.15,
  },
} as const;
