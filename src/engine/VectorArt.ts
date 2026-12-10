import { ENEMY_BALANCE_BY_SPRITE, ENEMY_GLOBAL_SIZE_SCALE } from '../config/unitBalance';
import { EnemyRigConfig, EnemyTrait } from '../types/game';

/**
 * Returns exact muzzle tip offset(s) in tile units (relative to tower center)
 * matching each cat sprite's gun barrel tip(s).
 */
export function getTowerMuzzleOffsets(
  towerId: string,
  phase: number,
  angle: number,
  tileSize = 64
): { dx: number; dy: number }[] {
  const facingLeft = Math.abs(angle) > Math.PI / 2;

  if (towerId === 'tower-scout') {
    const dir = facingLeft ? 1 : -1; // sprites face left by default; flip X when aiming right
    const byPhase: Record<number, { px: number; py: number }[]> = {
      0: [{ px: -18.5, py: -4.5 }],
      1: [{ px: -16.5, py: -3.5 }],
      2: [{ px: -15.5, py: -3.5 }],
      3: [
        { px: -20.5, py: -4.5 },
        { px: -6.5, py: -3.0 },
      ],
      4: [
        { px: -22.0, py: -5.8 },
        { px: -7.0, py: -4.2 },
      ],
    };
    const pts = byPhase[Math.max(0, Math.min(4, phase))] ?? byPhase[0];
    return pts.map((p) => ({
      dx: (p.px * dir) / tileSize,
      dy: p.py / tileSize,
    }));
  }

  if (towerId === 'tower-sniper') {
    const dir = facingLeft ? 1 : -1; // sprites face left by default; flip X when aiming right
    const byPhase: Record<number, { px: number; py: number }[]> = {
      0: [{ px: -31.0, py: -2.8 }],
      1: [{ px: -32.2, py: -2.9 }],
      2: [{ px: -32.5, py: -3.2 }],
      3: [{ px: -32.6, py: -3.0 }],
      4: [{ px: -33.0, py: -2.9 }],
    };
    const pts = byPhase[Math.max(0, Math.min(4, phase))] ?? byPhase[0];
    return pts.map((p) => ({
      dx: (p.px * dir) / tileSize,
      dy: p.py / tileSize,
    }));
  }

  if (towerId === 'tower-minigunner') {
    const dir = facingLeft ? 1 : -1;
    const byPhase: Record<number, { px: number; py: number }[]> = {
      0: [{ px: -21.9, py: 3.5 }],
      1: [{ px: -21.9, py: 4.4 }],
      2: [{ px: -22.2, py: 5.4 }],
      3: [{ px: -22.5, py: 6.4 }],
      4: [{ px: -23.9, py: 7.7 }],
    };
    const pts = byPhase[Math.max(0, Math.min(4, phase))] ?? byPhase[0];
    return pts.map((p) => ({
      dx: (p.px * dir) / tileSize,
      dy: p.py / tileSize,
    }));
  }

  if (towerId === 'tower-demoman') {
    const dir = facingLeft ? 1 : -1;
    const byPhase: Record<number, { px: number; py: number }[]> = {
      0: [{ px: -12.0, py: 2.0 }],
      1: [{ px: -12.0, py: 2.0 }],
      2: [{ px: -17.0, py: 1.0 }],
      3: [{ px: -15.0, py: -1.0 }],
      4: [{ px: -24.5, py: -1.0 }],
    };
    const pts = byPhase[Math.max(0, Math.min(4, phase))] ?? byPhase[0];
    return pts.map((p) => ({
      dx: (p.px * dir) / tileSize,
      dy: p.py / tileSize,
    }));
  }

  // Vector cat weapons pivot at (0, +5px) and rotate along `angle`
  const barrelLen = 21;
  return [
    {
      dx: (Math.cos(angle) * barrelLen) / tileSize,
      dy: (5 + Math.sin(angle) * barrelLen) / tileSize,
    },
  ];
}

const scoutIdleSprites: Record<number, HTMLImageElement> = {};
const scoutShootSprites: Record<string, HTMLImageElement> = {};
const sniperIdleSprites: Record<number, HTMLImageElement> = {};
const sniperShootSprites: Record<number, HTMLImageElement> = {};
const democatIdleSprites: Record<number, HTMLImageElement> = {};
const democatShootSprites: Record<number, HTMLImageElement> = {};
const minigunnerIdleSprites: Record<number, HTMLImageElement> = {};
const minigunnerShootSprites: Record<number, HTMLImageElement> = {};
const tycoonIdle1Sprites: Record<number, HTMLImageElement> = {};
const tycoonIdle2Sprites: Record<number, HTMLImageElement> = {};
const tycoonIdle3Sprites: Record<number, HTMLImageElement> = {};
const tycoonCashSprites: Record<number, HTMLImageElement> = {};
let democatGrenadeSprite: HTMLImageElement | null = null;
const enemySprites: Record<string, HTMLImageElement> = {};

const ALL_ENEMY_SPRITE_KEYS = [
  // Easy & Casual: Green Blob Army
  'blob',
  'blob_fast',
  'blob_walker',
  'blob_split',
  'blob_mini',
  'blob_box',
  'blob_box_0',
  'blob_box_1',
  'blob_box_2',
  'blob_box_3',
  'blob_summoner',
  'blob_summoner_walk_0',
  'blob_summoner_walk_1',
  'blob_summoner_walk_2',
  'blob_summoner_walk_3',
  'blob_summoner_cast_0',
  'blob_summoner_cast_1',
  'blob_summoner_cast_2',
  'blob_summoner_cast_3',
  'blob_shield',
  'blob_fat',
  'blob_slender',
  'blob_sludge',
  'blob_boss',
  'blob_boss_0',
  'blob_boss_1',
  'blob_boss_2',
  'blob_boss_3',
  // Hard Mode: Purple Demon Legion
  'imp',
  'demon',
  'anomaly',
  'crawler',
  'golem',
  'split',
  'split2',
  'split3',
  'armageddon',
  'necromancer',
  'shield',
  'shadow',
  'warden',
  'gravedigger',
  // Insane Mode: Analog-Horror Anomalies
  'normal',
  'quick',
  'heavy',
] as const;

const monsterSeqSprites: Record<string, HTMLImageElement> = {};

interface MonsterRigMeta {
  num: number;
  isFlyer: boolean;
  cxFrac: number;
  bottomFrac: number;
  bodyHFrac: number;
}

const MONSTER_META: Record<string, MonsterRigMeta> = {
  monster_1: { num: 1, isFlyer: true, cxFrac: 0.43, bottomFrac: 0.71, bodyHFrac: 0.70 },
  monster_2: { num: 2, isFlyer: true, cxFrac: 0.425, bottomFrac: 0.68, bodyHFrac: 0.62 },
  monster_3: { num: 3, isFlyer: true, cxFrac: 0.34, bottomFrac: 0.54, bodyHFrac: 0.49 },
  monster_4: { num: 4, isFlyer: true, cxFrac: 0.49, bottomFrac: 0.73, bodyHFrac: 0.70 },
  monster_5: { num: 5, isFlyer: true, cxFrac: 0.495, bottomFrac: 0.41, bodyHFrac: 0.39 },
  monster_6: { num: 6, isFlyer: false, cxFrac: 0.62, bottomFrac: 0.83, bodyHFrac: 0.69 },
  monster_7: { num: 7, isFlyer: false, cxFrac: 0.555, bottomFrac: 0.81, bodyHFrac: 0.66 },
  monster_7_brute: { num: 7, isFlyer: false, cxFrac: 0.555, bottomFrac: 0.81, bodyHFrac: 0.66 },
  monster_7_summoner: { num: 7, isFlyer: false, cxFrac: 0.555, bottomFrac: 0.81, bodyHFrac: 0.66 },
  monster_7_skeleton: { num: 7, isFlyer: false, cxFrac: 0.555, bottomFrac: 0.81, bodyHFrac: 0.66 },
  monster_8: { num: 8, isFlyer: false, cxFrac: 0.525, bottomFrac: 0.88, bodyHFrac: 0.70 },
  monster_8_rusher: { num: 8, isFlyer: false, cxFrac: 0.525, bottomFrac: 0.88, bodyHFrac: 0.70 },
  monster_8_stealth: { num: 8, isFlyer: false, cxFrac: 0.525, bottomFrac: 0.88, bodyHFrac: 0.70 },
  monster_9: { num: 9, isFlyer: false, cxFrac: 0.495, bottomFrac: 0.95, bodyHFrac: 0.67 },
  monster_10: { num: 10, isFlyer: false, cxFrac: 0.515, bottomFrac: 0.82, bodyHFrac: 0.65 },
};

function getMonsterSeqFrame(
  num: number,
  seq: 'Fly' | 'Walking' | 'Dying' | 'Idle',
  frameIdx: number
): HTMLImageElement | null {
  if (typeof Image === 'undefined') return null;
  const idx = ((frameIdx % 18) + 18) % 18;
  const pad = String(idx).padStart(3, '0');
  const cacheKey = `${num}_${seq}_${pad}`;
  if (!monsterSeqSprites[cacheKey]) {
    const img = new Image();
    img.src = `/assets/evil-sprites/Monster_${num}/PNG/PNG Sequences/${seq}/0_Monster_${seq}_${pad}.png`;
    monsterSeqSprites[cacheKey] = img;
  }
  const img = monsterSeqSprites[cacheKey];
  if (img.complete && img.naturalWidth > 0) return img;
  // Fallback to frame 000 if still streaming
  if (idx !== 0) {
    const f0 = monsterSeqSprites[`${num}_${seq}_000`];
    if (f0 && f0.complete && f0.naturalWidth > 0) return f0;
  }
  return null;
}

function getEnemyImage(spriteKey?: string): HTMLImageElement | null {
  if (typeof Image === 'undefined' || !spriteKey) return null;
  if (spriteKey.startsWith('monster_')) {
    const meta = MONSTER_META[spriteKey];
    if (!meta) return null;
    return getMonsterSeqFrame(meta.num, meta.isFlyer ? 'Fly' : 'Walking', 0);
  }
  if (!enemySprites[spriteKey]) {
    const img = new Image();
    img.src = `/assets/enemies/${spriteKey}.png`;
    enemySprites[spriteKey] = img;
  }
  const img = enemySprites[spriteKey];
  return img.complete && img.naturalWidth > 0 ? img : null;
}

export type BrutePartName =
  | 'head'
  | 'torso'
  | 'arm_back'
  | 'arm_front'
  | 'club'
  | 'leg_back'
  | 'leg_front';

export const BRUTE_PART_DIMENSIONS: Record<BrutePartName, { w: number; h: number }> = {
  head: { w: 185, h: 222 },
  torso: { w: 229, h: 251 },
  arm_back: { w: 166, h: 280 },
  arm_front: { w: 199, h: 143 },
  club: { w: 207, h: 247 },
  leg_back: { w: 114, h: 161 },
  leg_front: { w: 122, h: 150 },
};

export const DEFAULT_SKULL_BRUTE_RIG: EnemyRigConfig = {
  rigScale: 1,
  walkSpeed: 1,
  layers: {
    leg_back: { x: -36, y: -94, scale: 0.88, rot: 0, zIndex: 0, swingAmp: 0.24, bobAmp: 6, pivotX: -54, pivotY: -18 },
    leg_front: { x: 42, y: -90, scale: 0.88, rot: 0, zIndex: 1, swingAmp: -0.24, bobAmp: -6, pivotX: -44, pivotY: -16 },
    arm_back: { x: -86, y: -224, scale: 0.98, rot: 0, zIndex: 2, swingAmp: -0.14, bobAmp: 2.4, pivotX: -118, pivotY: -36 },
    club: { x: 162, y: -214, scale: 1, rot: -1.18, zIndex: 3, swingAmp: 0.12, bobAmp: 2.4, pivotX: -34, pivotY: -206 },
    torso: { x: -4, y: -170, scale: 0.96, rot: 0, zIndex: 4, swingAmp: 0, bobAmp: 2.4, pivotX: -112, pivotY: -116 },
    head: { x: 12, y: -172, scale: 1.2, rot: 0, zIndex: 5, swingAmp: 0.022, bobAmp: 2.6, pivotX: -92, pivotY: -140 },
    arm_front: { x: 64, y: -210, scale: 0.98, rot: 0, zIndex: 6, swingAmp: 0.12, bobAmp: 2.4, pivotX: -28, pivotY: -54 },
  },
};

const brutePartSprites: Partial<Record<BrutePartName, HTMLImageElement>> = {};

function getBrutePartImage(part: BrutePartName): HTMLImageElement | null {
  if (typeof Image === 'undefined') return null;
  if (!brutePartSprites[part]) {
    const img = new Image();
    img.src = `/assets/enemies/skull_brute_parts/${part}.png`;
    brutePartSprites[part] = img;
  }
  const img = brutePartSprites[part]!;
  return img.complete && img.naturalWidth > 0 ? img : null;
}

type RusherPartName = 'head' | 'torso' | 'shield' | 'leg_front' | 'leg_back' | 'tail';

const RUSHER_PART_DIMENSIONS: Record<RusherPartName, { w: number; h: number }> = {
  head: { w: 465, h: 337 },
  torso: { w: 365, h: 405 },
  shield: { w: 259, h: 318 },
  leg_front: { w: 267, h: 262 },
  leg_back: { w: 251, h: 226 },
  tail: { w: 313, h: 136 },
};

export const DEFAULT_RUSHER_RIG: EnemyRigConfig = {
  rigScale: 1,
  walkSpeed: 1,
  layers: {
    tail: { x: -95, y: -225, scale: 1, rot: -0.08, zIndex: 0, swingAmp: 0.16, bobAmp: 0, pivotX: -288, pivotY: -61 },
    leg_back: { x: -30, y: -205, scale: 1, rot: 0, zIndex: 1, swingAmp: -0.52, bobAmp: 0, pivotX: -171, pivotY: -18 },
    torso: { x: 0, y: -355, scale: 1, rot: 0, zIndex: 2, swingAmp: 0, bobAmp: 0, pivotX: -175, pivotY: -194 },
    leg_front: { x: 22, y: -205, scale: 1, rot: 0, zIndex: 3, swingAmp: 0.52, bobAmp: 0, pivotX: -67, pivotY: -18 },
    head: { x: 26, y: -545, scale: 1, rot: 0, zIndex: 4, swingAmp: 0.05, bobAmp: 0, pivotX: -167, pivotY: -222 },
    shield: { x: 105, y: -340, scale: 1, rot: -0.04, zIndex: 5, swingAmp: 0.08, bobAmp: 0, pivotX: -124, pivotY: -153 },
  },
};

const rusherPartSprites: Partial<Record<RusherPartName, HTMLImageElement>> = {};

function getRusherPartImage(part: RusherPartName): HTMLImageElement | null {
  if (typeof Image === 'undefined') return null;
  if (!rusherPartSprites[part]) {
    const img = new Image();
    img.src = `/assets/enemies/rusher/${part}.png`;
    rusherPartSprites[part] = img;
  }
  const img = rusherPartSprites[part]!;
  return img.complete && img.naturalWidth > 0 ? img : null;
}

type SummonerPartName =
  | 'head'
  | 'torso'
  | 'spirit_skull'
  | 'arm_left'
  | 'staff'
  | 'arm_right'
  | 'leg_left'
  | 'leg_right';

const SUMMONER_PART_DIMENSIONS: Record<SummonerPartName, { w: number; h: number }> = {
  head: { w: 252, h: 240 },
  torso: { w: 210, h: 154 },
  spirit_skull: { w: 147, h: 182 },
  arm_left: { w: 102, h: 91 },
  staff: { w: 113, h: 156 },
  arm_right: { w: 80, h: 102 },
  leg_left: { w: 54, h: 79 },
  leg_right: { w: 53, h: 78 },
};

export const DEFAULT_SKULL_SUMMONER_RIG: EnemyRigConfig = {
  rigScale: 1,
  walkSpeed: 1,
  layers: {
    leg_left: { x: -34, y: -62, scale: 1, rot: 0, zIndex: 0, swingAmp: 0.1, bobAmp: 0, pivotX: -27, pivotY: -12 },
    leg_right: { x: 34, y: -62, scale: 1, rot: 0, zIndex: 1, swingAmp: -0.1, bobAmp: 0, pivotX: -26.5, pivotY: -12 },
    arm_left: { x: -86, y: -158, scale: 1, rot: 0, zIndex: 2, swingAmp: 0.08, bobAmp: 0, pivotX: -87, pivotY: -41 },
    torso: { x: 0, y: -135, scale: 1, rot: 0, zIndex: 3, swingAmp: 0, bobAmp: 0, pivotX: -105, pivotY: -77 },
    head: { x: 4, y: -262, scale: 1, rot: 0, zIndex: 4, swingAmp: 0.03, bobAmp: 0, pivotX: -126, pivotY: -120 },
    staff: { x: 108, y: -162, scale: 1, rot: 0, zIndex: 5, swingAmp: 0.06, bobAmp: 0, pivotX: -54, pivotY: -86 },
    arm_right: { x: 82, y: -136, scale: 1, rot: 0, zIndex: 6, swingAmp: -0.06, bobAmp: 0, pivotX: -30, pivotY: -43 },
    spirit_skull: { x: -134, y: -242, scale: 1, rot: 0, zIndex: 7, swingAmp: 0.05, bobAmp: 10, pivotX: -73.5, pivotY: -91 },
  },
};

type MiniWaspPartName =
  | 'wing_back'
  | 'abdomen'
  | 'thorax'
  | 'leg_back'
  | 'leg_front'
  | 'head'
  | 'wing_front';

const MINI_WASP_PART_DIMENSIONS: Record<MiniWaspPartName, { w: number; h: number }> = {
  wing_back: { w: 128, h: 95 },
  abdomen: { w: 169, h: 197 },
  thorax: { w: 138, h: 121 },
  leg_back: { w: 50, h: 71 },
  leg_front: { w: 55, h: 83 },
  head: { w: 162, h: 141 },
  wing_front: { w: 127, h: 95 },
};

export const DEFAULT_MINI_WASP_RIG: EnemyRigConfig = {
  rigScale: 1,
  walkSpeed: 1,
  layers: {
    wing_back: { x: -10, y: -200, scale: 0.78, rot: 0.34, zIndex: 0, swingAmp: 0.44, bobAmp: 4, pivotX: -116, pivotY: -84 },
    abdomen: { x: -64, y: -110, scale: 1, rot: -0.08, zIndex: 1, swingAmp: 0.04, bobAmp: 8, pivotX: -84, pivotY: -101 },
    leg_back: { x: 34, y: -108, scale: 0.9, rot: 0.08, zIndex: 2, swingAmp: 0.14, bobAmp: 8, pivotX: -20, pivotY: -12 },
    thorax: { x: -18, y: -158, scale: 0.96, rot: 0, zIndex: 3, swingAmp: 0.02, bobAmp: 8, pivotX: -69, pivotY: -63 },
    leg_front: { x: 10, y: -96, scale: 0.96, rot: 0, zIndex: 4, swingAmp: -0.14, bobAmp: 8, pivotX: -22, pivotY: -12 },
    head: { x: 52, y: -194, scale: 0.95, rot: 0, zIndex: 5, swingAmp: 0.03, bobAmp: 8, pivotX: -83, pivotY: -73 },
    wing_front: { x: -38, y: -194, scale: 0.96, rot: -0.1, zIndex: 6, swingAmp: -0.48, bobAmp: 4, pivotX: -122, pivotY: -88 },
  },
};

const miniWaspPartSprites: Partial<Record<MiniWaspPartName, HTMLImageElement>> = {};

function getMiniWaspPartImage(part: MiniWaspPartName): HTMLImageElement | null {
  if (typeof Image === 'undefined') return null;
  if (!miniWaspPartSprites[part]) {
    const img = new Image();
    img.src = `/assets/enemies/mini_wasp_parts/${part}.png`;
    miniWaspPartSprites[part] = img;
  }
  const img = miniWaspPartSprites[part]!;
  return img.complete && img.naturalWidth > 0 ? img : null;
}

const summonerPartSprites: Partial<Record<SummonerPartName, HTMLImageElement>> = {};

function getSummonerPartImage(part: SummonerPartName): HTMLImageElement | null {
  if (typeof Image === 'undefined') return null;
  if (!summonerPartSprites[part]) {
    const img = new Image();
    img.src = `/assets/enemies/skull_summoner_parts/${part}.png`;
    summonerPartSprites[part] = img;
  }
  const img = summonerPartSprites[part]!;
  return img.complete && img.naturalWidth > 0 ? img : null;
}

type StealthPartName =
  | 'head'
  | 'torso'
  | 'leg_back'
  | 'leg_front'
  | 'tail'
  | 'arm_dagger'
  | 'arm_front';

const STEALTH_PART_DIMENSIONS: Record<StealthPartName, { w: number; h: number }> = {
  head: { w: 267, h: 178 },
  torso: { w: 214, h: 204 },
  leg_back: { w: 140, h: 127 },
  leg_front: { w: 136, h: 128 },
  tail: { w: 151, h: 66 },
  arm_dagger: { w: 93, h: 128 },
  arm_front: { w: 111, h: 67 },
};

export const DEFAULT_STEALTH_RIG: EnemyRigConfig = {
  rigScale: 1,
  walkSpeed: 1,
  layers: {
    tail: { x: -75, y: -118, scale: 1, rot: -0.05, zIndex: 0, swingAmp: 0.14, bobAmp: 0, pivotX: -140, pivotY: -33 },
    leg_back: { x: -24, y: -108, scale: 1, rot: 0, zIndex: 1, swingAmp: -0.45, bobAmp: 0, pivotX: -96, pivotY: -14 },
    arm_front: { x: 64, y: -165, scale: 1, rot: 0.05, zIndex: 2, swingAmp: -0.22, bobAmp: 0, pivotX: -18, pivotY: -30 },
    torso: { x: 0, y: -185, scale: 1, rot: 0, zIndex: 3, swingAmp: 0, bobAmp: 0, pivotX: -107, pivotY: -102 },
    leg_front: { x: 18, y: -108, scale: 1, rot: 0, zIndex: 4, swingAmp: 0.45, bobAmp: 0, pivotX: -36, pivotY: -14 },
    head: { x: 18, y: -292, scale: 1, rot: 0, zIndex: 5, swingAmp: 0.04, bobAmp: 0, pivotX: -110, pivotY: -115 },
    arm_dagger: { x: -20, y: -162, scale: 1, rot: 0.08, zIndex: 6, swingAmp: 0.24, bobAmp: 0, pivotX: -34, pivotY: -22 },
  },
};

const stealthPartSprites: Partial<Record<StealthPartName, HTMLImageElement>> = {};

function getStealthPartImage(part: StealthPartName): HTMLImageElement | null {
  if (typeof Image === 'undefined') return null;
  if (!stealthPartSprites[part]) {
    const img = new Image();
    img.src = `/assets/enemies/stealth_parts/${part}.png`;
    stealthPartSprites[part] = img;
  }
  const img = stealthPartSprites[part]!;
  return img.complete && img.naturalWidth > 0 ? img : null;
}

export function getDemocatGrenadeImage(): HTMLImageElement | null {
  if (typeof Image === 'undefined') return null;
  if (!democatGrenadeSprite) {
    democatGrenadeSprite = new Image();
    democatGrenadeSprite.src = '/assets/democat/grenade.png';
  }
  return democatGrenadeSprite.complete && democatGrenadeSprite.naturalWidth > 0
    ? democatGrenadeSprite
    : null;
}

export function drawComicExplosion(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  progress: number,
  hitRadiusPx?: number
): void {
  const t = Math.max(0, Math.min(1, progress));
  const easeOut = 1 - Math.pow(1 - t, 3);
  const baseR = Math.max(12, radius);

  ctx.save();
  ctx.translate(x, y);

  // 0. Exact splash hit-radius landing indicator on the ground
  if (hitRadiusPx && hitRadiusPx > 0) {
    const zoneAlpha = Math.max(0, (1 - t) * 0.72);
    if (zoneAlpha > 0.02) {
      ctx.save();
      ctx.fillStyle = `rgba(249, 115, 22, ${(zoneAlpha * 0.16).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(0, 0, hitRadiusPx, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = `rgba(254, 215, 170, ${(zoneAlpha * 0.9).toFixed(3)})`;
      ctx.lineWidth = Math.max(1.2, 2.4 * (1 - t * 0.5));
      ctx.setLineDash([6, 5]);
      ctx.beginPath();
      ctx.arc(0, 0, hitRadiusPx, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  // 1. Expanding ground/air shockwave ring
  const ringR = baseR * (0.28 + easeOut * 0.92);
  const ringAlpha = Math.max(0, (1 - t) * 0.85);
  if (ringAlpha > 0.02) {
    ctx.strokeStyle = `rgba(254, 240, 138, ${ringAlpha.toFixed(3)})`;
    ctx.lineWidth = Math.max(1.2, 4.5 * (1 - t));
    ctx.beginPath();
    ctx.arc(0, 0, ringR, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = `rgba(249, 115, 22, ${(ringAlpha * 0.65).toFixed(3)})`;
    ctx.lineWidth = Math.max(1, 7 * (1 - t));
    ctx.beginPath();
    ctx.arc(0, 0, ringR * 0.9, 0, Math.PI * 2);
    ctx.stroke();
  }

  // 2. Billowing smoke puffs drifting outward and slightly upward
  const smokeFade = Math.max(0, 1 - Math.pow(t, 1.6));
  if (smokeFade > 0.02) {
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + (i % 2 === 0 ? 0.25 : -0.15);
      const dist = baseR * (0.22 + easeOut * (i % 2 === 0 ? 0.64 : 0.48));
      const sx = Math.cos(a) * dist;
      const sy = Math.sin(a) * dist * 0.86 - t * 14;
      const puffR = baseR * (0.26 + Math.sin(Math.min(1, t * 1.4) * Math.PI) * 0.22);
      const warm = Math.max(0, 1 - t * 2.2);
      const rCol = Math.round(62 + warm * 90);
      const gCol = Math.round(54 + warm * 45);
      const bCol = Math.round(64 + warm * 10);
      ctx.fillStyle = `rgba(${rCol}, ${gCol}, ${bCol}, ${(0.58 * smokeFade).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(sx, sy, puffR, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // 3. Soft glowing radial fireball core (blooms fast, then fades cleanly)
  const fireFade = Math.max(0, 1 - Math.pow(t, 1.35));
  if (fireFade > 0.02) {
    const fireR = baseR * (0.35 + Math.sin(Math.min(1, t * 1.6) * (Math.PI / 2)) * 0.58);
    const grad = ctx.createRadialGradient(0, 0, fireR * 0.06, 0, 0, fireR);
    grad.addColorStop(0, `rgba(255, 255, 255, ${fireFade.toFixed(3)})`);
    grad.addColorStop(0.28, `rgba(254, 240, 138, ${(fireFade * 0.95).toFixed(3)})`);
    grad.addColorStop(0.58, `rgba(249, 115, 22, ${(fireFade * 0.85).toFixed(3)})`);
    grad.addColorStop(0.84, `rgba(220, 38, 38, ${(fireFade * 0.45).toFixed(3)})`);
    grad.addColorStop(1, 'rgba(220, 38, 38, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, fireR, 0, Math.PI * 2);
    ctx.fill();
  }

  // 4. Radial hot ember streaks shooting outward
  const sparkFade = Math.max(0, 1 - t * 1.15);
  if (sparkFade > 0.02) {
    ctx.lineCap = 'round';
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 + 0.18;
      const headDist = baseR * (0.3 + easeOut * (0.82 + (i % 3) * 0.12));
      const tailDist = Math.max(0, headDist - baseR * 0.22 * (1 - t));
      ctx.strokeStyle =
        i % 2 === 0
          ? `rgba(254, 240, 138, ${sparkFade.toFixed(3)})`
          : `rgba(251, 146, 60, ${sparkFade.toFixed(3)})`;
      ctx.lineWidth = Math.max(1.2, 2.6 * (1 - t * 0.6));
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * tailDist, Math.sin(a) * tailDist);
      ctx.lineTo(Math.cos(a) * headDist, Math.sin(a) * headDist);
      ctx.stroke();
    }
  }

  ctx.restore();
}

function getScoutImage(phase: number, shooting: boolean, muzzleIdx = 0): HTMLImageElement | null {
  if (typeof Image === 'undefined') return null;
  const idx = Math.max(0, Math.min(4, phase));
  if (!shooting) {
    if (!scoutIdleSprites[idx]) {
      const img = new Image();
      img.src = `/assets/scout/phase${idx}.png`;
      scoutIdleSprites[idx] = img;
    }
    const idle = scoutIdleSprites[idx];
    return idle.complete && idle.naturalWidth > 0 ? idle : null;
  }

  // Dual-pistol phases (3 & 4) use alternating per-pistol shoot sprites (`_shoot_0` / `_shoot_1`)
  const key = idx >= 3 ? `${idx}_${muzzleIdx % 2}` : `${idx}`;
  if (!scoutShootSprites[key]) {
    const img = new Image();
    img.src =
      idx >= 3
        ? `/assets/scout/phase${idx}_shoot_${muzzleIdx % 2}.png`
        : `/assets/scout/phase${idx}_shoot.png`;
    scoutShootSprites[key] = img;
  }
  const img = scoutShootSprites[key];
  if (img.complete && img.naturalWidth > 0) return img;
  const idle = scoutIdleSprites[idx];
  return idle && idle.complete && idle.naturalWidth > 0 ? idle : null;
}

function getSniperImage(phase: number, shooting: boolean): HTMLImageElement | null {
  if (typeof Image === 'undefined') return null;
  const idx = Math.max(0, Math.min(4, phase));
  if (!shooting) {
    if (!sniperIdleSprites[idx]) {
      const img = new Image();
      img.src = `/assets/sniper/phase${idx}.png`;
      sniperIdleSprites[idx] = img;
    }
    const idle = sniperIdleSprites[idx];
    return idle.complete && idle.naturalWidth > 0 ? idle : null;
  }

  if (!sniperShootSprites[idx]) {
    const img = new Image();
    img.src = `/assets/sniper/phase${idx}_shoot.png`;
    sniperShootSprites[idx] = img;
  }
  const img = sniperShootSprites[idx];
  if (img.complete && img.naturalWidth > 0) return img;
  const idle = sniperIdleSprites[idx];
  return idle && idle.complete && idle.naturalWidth > 0 ? idle : null;
}

function getDemocatImage(phase: number, shooting: boolean): HTMLImageElement | null {
  if (typeof Image === 'undefined') return null;
  const idx = Math.max(0, Math.min(4, phase));
  if (!shooting) {
    if (!democatIdleSprites[idx]) {
      const img = new Image();
      img.src = `/assets/democat/phase${idx}.png`;
      democatIdleSprites[idx] = img;
    }
    const idle = democatIdleSprites[idx];
    return idle.complete && idle.naturalWidth > 0 ? idle : null;
  }

  if (!democatShootSprites[idx]) {
    const img = new Image();
    img.src = `/assets/democat/phase${idx}_shoot.png`;
    democatShootSprites[idx] = img;
  }
  const img = democatShootSprites[idx];
  if (img.complete && img.naturalWidth > 0) return img;
  const idle = democatIdleSprites[idx];
  return idle && idle.complete && idle.naturalWidth > 0 ? idle : null;
}

function getMinigunnerImage(phase: number, shooting: boolean): HTMLImageElement | null {
  if (typeof Image === 'undefined') return null;
  const idx = Math.max(0, Math.min(4, phase));
  if (!shooting) {
    if (!minigunnerIdleSprites[idx]) {
      const img = new Image();
      img.src = `/assets/minigunner/phase${idx}.png`;
      minigunnerIdleSprites[idx] = img;
    }
    const idle = minigunnerIdleSprites[idx];
    return idle.complete && idle.naturalWidth > 0 ? idle : null;
  }

  if (!minigunnerShootSprites[idx]) {
    const img = new Image();
    img.src = `/assets/minigunner/phase${idx}_shoot.png`;
    minigunnerShootSprites[idx] = img;
  }
  const img = minigunnerShootSprites[idx];
  if (img.complete && img.naturalWidth > 0) return img;
  const idle = minigunnerIdleSprites[idx];
  return idle && idle.complete && idle.naturalWidth > 0 ? idle : null;
}

function getTycoonImage(
  phase: number,
  givingCash: boolean,
  timeMs = 0,
  animSeed = 0
): HTMLImageElement | null {
  const idx = Math.max(0, Math.min(3, phase));
  if (!tycoonIdle1Sprites[idx]) {
    const img = new Image();
    img.src = `/assets/tycoon/phase${idx}.png`;
    tycoonIdle1Sprites[idx] = img;
  }
  if (!tycoonIdle2Sprites[idx]) {
    const img = new Image();
    img.src = `/assets/tycoon/phase${idx}_idle2.png`;
    tycoonIdle2Sprites[idx] = img;
  }
  if (idx >= 2 && !tycoonIdle3Sprites[idx]) {
    const img = new Image();
    img.src = `/assets/tycoon/phase${idx}_idle3.png`;
    tycoonIdle3Sprites[idx] = img;
  }
  if (!tycoonCashSprites[idx]) {
    const img = new Image();
    img.src = `/assets/tycoon/phase${idx}_cash.png`;
    tycoonCashSprites[idx] = img;
  }

  if (givingCash) {
    const cashImg = tycoonCashSprites[idx];
    if (cashImg.complete && cashImg.naturalWidth > 0) return cashImg;
  }

  const idle1 = tycoonIdle1Sprites[idx];
  const idle2 = tycoonIdle2Sprites[idx];
  const idle3 = tycoonIdle3Sprites[idx];

  if (idx >= 2) {
    const step = Math.floor((timeMs + animSeed * 170) / 400) % 4;
    const candidate = step === 1 ? idle2 : step === 3 ? idle3 : idle1;
    if (candidate && candidate.complete && candidate.naturalWidth > 0) return candidate;
  } else {
    const step = Math.floor((timeMs + animSeed * 170) / 520) % 2;
    const candidate = step === 1 ? idle2 : idle1;
    if (candidate && candidate.complete && candidate.naturalWidth > 0) return candidate;
  }
  return idle1.complete && idle1.naturalWidth > 0 ? idle1 : null;
}

// Preload all Scout, Sniper, Democat & Enemy sprites immediately in browser
if (typeof Image !== 'undefined') {
  getDemocatGrenadeImage();
  for (const key of ALL_ENEMY_SPRITE_KEYS) {
    getEnemyImage(key);
  }
  for (const part of Object.keys(MINI_WASP_PART_DIMENSIONS) as MiniWaspPartName[]) {
    getMiniWaspPartImage(part);
  }
  // Preload ALL 18 frames of Monster_1..10 Fly/Walking & Dying sequences for zero stutter
  for (const meta of Object.values(MONSTER_META)) {
    const moveSeq = meta.isFlyer ? 'Fly' : 'Walking';
    for (let f = 0; f < 18; f++) {
      getMonsterSeqFrame(meta.num, moveSeq, f);
      getMonsterSeqFrame(meta.num, 'Dying', f);
    }
  }
  for (let i = 0; i <= 4; i++) {
    getScoutImage(i, false, 0);
    getScoutImage(i, true, 0);
    if (i >= 3) getScoutImage(i, true, 1);
    getSniperImage(i, false);
    getSniperImage(i, true);
    getDemocatImage(i, false);
    getDemocatImage(i, true);
    getMinigunnerImage(i, false);
    getMinigunnerImage(i, true);
    if (i <= 3) {
      getTycoonImage(i, false, 0);
      getTycoonImage(i, true, 0);
    }
  }
}

/**
 * Draws a cute, smooth 2D illustrated Cat Unit centered at (0, 0) within roughly [-24..24].
 */
export function drawCatUnit(
  ctx: CanvasRenderingContext2D,
  towerId: string,
  angle: number,
  fireFlash: number,
  buffActive: boolean,
  phase = 0,
  timeMs = 0,
  animSeed = 0,
  lastMuzzleIndex = 0
): void {
  const facingLeft = Math.abs(angle) > Math.PI / 2;

  // Soft ground shadow
  ctx.save();
  ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
  ctx.beginPath();
  ctx.ellipse(0, 19, 18, 6, 0, 0, Math.PI * 2);
  ctx.fill();

  // Buff aura ring
  if (buffActive) {
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 2, 25, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Use custom Scout, Sniper, Democat, Minigunner & Tycoon PNG assets for idle & shooting/throwing/cash states
  if (
    towerId === 'tower-scout' ||
    towerId === 'tower-sniper' ||
    towerId === 'tower-demoman' ||
    towerId === 'tower-minigunner' ||
    towerId === 'tower-tycoon'
  ) {
    const isSniper = towerId === 'tower-sniper';
    const isDemo = towerId === 'tower-demoman';
    const isMini = towerId === 'tower-minigunner';
    const isTycoon = towerId === 'tower-tycoon';
    const isShooting = fireFlash > 0.01;
    const img = isSniper
      ? getSniperImage(phase, isShooting)
      : isDemo
        ? getDemocatImage(phase, isShooting)
        : isMini
          ? getMinigunnerImage(phase, isShooting)
          : isTycoon
            ? getTycoonImage(phase, isShooting, timeMs, animSeed)
            : getScoutImage(phase, isShooting, lastMuzzleIndex);
    if (img) {
      // NOTE FOR FUTURE CATS: Keep cat body/head/ears measurement identical across all cat PNGs
      // (base LVL 0 targetH = 51 for tight-cropped sprites; increase only to offset extra hat/padding).
      const sniperH = [51, 51, 51.8, 51.6, 56];
      const demoH = [51, 51, 51.6, 52, 56];
      const miniH = [51, 51, 51.5, 52, 55.5];
      const tycoonH = [53.5, 54.5, 56.5, 58.5];
      const scoutH = [51, 51, 51.4, 51.4, 55];
      const idx = Math.max(0, Math.min(isTycoon ? 3 : 4, phase));
      const targetH = isSniper
        ? sniperH[idx]
        : isDemo
          ? demoH[idx]
          : isMini
            ? miniH[idx]
            : isTycoon
              ? tycoonH[idx]
              : scoutH[idx];
      const targetW = (img.naturalWidth / img.naturalHeight) * targetH * (isMini ? 1.12 : 1);

      // Idle breathing (upright, grounded at paws)
      const idlePhase = timeMs * 0.0055 + animSeed;
      const breath = Math.sin(idlePhase);

      if (isTycoon) {
        const cashPulse = isShooting ? Math.min(1, fireFlash / 0.3) : 0;
        const hopY = isShooting ? -Math.abs(Math.sin(timeMs * 0.018 + animSeed)) * 5.5 * cashPulse : 0;
        const bounce = isShooting ? Math.sin(timeMs * 0.032 + animSeed) * 0.045 * cashPulse : 0;

        if (isShooting) {
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          ctx.fillStyle = `rgba(250, 204, 21, ${0.26 * cashPulse})`;
          ctx.beginPath();
          ctx.arc(0, -6, 26, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        ctx.save();
        const anchorY = 19;
        ctx.translate(0, anchorY + hopY);
        ctx.scale(1 + breath * 0.022 + bounce, 1 - breath * 0.028 - bounce);
        ctx.drawImage(img, -targetW / 2, -targetH, targetW, targetH);
        ctx.restore();
        ctx.restore();
        return;
      }

      // Action motion (0..1): Democat LVL 0-3 does a snappy forward throw lunge; LVL 4 & guns recoil back
      const action = Math.max(0, Math.min(1, fireFlash / 0.16));
      const actionEase = action * action;
      const isThrowing = isDemo && phase < 4;

      const recoilScale = isSniper || isDemo ? 0.08 : isMini ? 0.015 : 0.06;
      const recoilScaleY = isSniper || isDemo ? 0.07 : isMini ? 0.015 : 0.06;
      const scaleX = isThrowing
        ? 1 + breath * 0.025 + actionEase * 0.07
        : 1 + breath * 0.025 - actionEase * recoilScale;
      const scaleY = isThrowing
        ? 1 - breath * 0.032 - actionEase * 0.05
        : 1 - breath * 0.032 + actionEase * recoilScaleY;

      ctx.save();
      // Uploaded sprites naturally face LEFT; flip horizontally when aiming RIGHT
      if (!facingLeft) ctx.scale(-1, 1);

      // Anchor at bottom paws (y = 0 in local space)
      const anchorY = 19;
      const kickX = isThrowing
        ? -actionEase * 5.5
        : actionEase * (isSniper || isDemo ? 5.5 : isMini ? 1.5 : 4);
      const hopY = isThrowing ? -Math.sin(action * Math.PI) * 3.5 : 0;
      ctx.translate(kickX, anchorY + hopY);
      ctx.scale(scaleX, scaleY);

      // Center paws over shadow (Sniper, Democat & Minigunner sprites include left muzzle padding)
      const offsetX = isSniper ? -3.5 : isDemo ? -3.2 : isMini ? -3.2 : 0;
      ctx.drawImage(img, -targetW / 2 + offsetX, -targetH, targetW, targetH);

      ctx.restore();
      ctx.restore();
      return;
    }
  }

  // Flip body horizontally if aiming left
  const isShooting = fireFlash > 0.01;
  const tailWiggle = Math.sin(timeMs * 0.008 + animSeed) * 4;
  ctx.save();
  if (facingLeft) ctx.scale(-1, 1);

  if (towerId === 'tower-sniper') {
    drawSniperCatBody(ctx, isShooting, tailWiggle);
  } else if (towerId === 'tower-demoman') {
    drawDemomanCatBody(ctx, isShooting, tailWiggle);
  } else if (towerId === 'tower-ninja') {
    drawNinjaCatBody(ctx, isShooting, tailWiggle);
  } else if (towerId === 'tower-wizard') {
    drawWizardCatBody(ctx, isShooting, tailWiggle);
  } else {
    drawScoutCatBody(ctx, isShooting, tailWiggle);
  }
  ctx.restore();

  // Aiming weapon (rotates cleanly toward target)
  ctx.save();
  ctx.translate(0, 5);
  ctx.rotate(angle);
  if (facingLeft) ctx.scale(1, -1);

  if (towerId === 'tower-sniper') {
    drawSniperRifle(ctx, fireFlash);
  } else if (towerId === 'tower-demoman') {
    drawGrenadeLauncher(ctx, fireFlash);
  } else if (towerId === 'tower-ninja') {
    drawShuriken(ctx, fireFlash);
  } else if (towerId === 'tower-wizard') {
    drawWizardStaff(ctx, fireFlash);
  } else {
    drawScoutPistol(ctx, fireFlash);
  }
  ctx.restore();

  ctx.restore();
}

function drawCatEars(
  ctx: CanvasRenderingContext2D,
  furColor: string,
  innerColor: string,
  yOffset = -10
): void {
  const drawEar = (dir: -1 | 1) => {
    ctx.beginPath();
    ctx.moveTo(dir * 5, yOffset - 2);
    ctx.lineTo(dir * 13, yOffset - 12);
    ctx.lineTo(dir * 14, yOffset + 1);
    ctx.closePath();
    ctx.fillStyle = furColor;
    ctx.fill();
    ctx.lineWidth = 1.8;
    ctx.strokeStyle = '#18181b';
    ctx.stroke();

    // Inner pink ear
    ctx.beginPath();
    ctx.moveTo(dir * 7, yOffset - 2);
    ctx.lineTo(dir * 11.5, yOffset - 8.5);
    ctx.lineTo(dir * 12, yOffset);
    ctx.closePath();
    ctx.fillStyle = innerColor;
    ctx.fill();
  };
  drawEar(-1);
  drawEar(1);
}

function drawCatFaceDetails(
  ctx: CanvasRenderingContext2D,
  muzzleColor: string,
  eyeColor = '#18181b',
  monocle = false,
  isShooting = false
): void {
  // Cute cheeks / muzzle
  ctx.fillStyle = muzzleColor;
  ctx.beginPath();
  ctx.ellipse(0, -1, 7.5, 4.5, 0, 0, Math.PI * 2);
  ctx.fill();

  if (isShooting) {
    // Cute closed "> <" squint eyes while shooting!
    ctx.strokeStyle = '#18181b';
    ctx.lineWidth = 1.9;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(-6.5, -6.8);
    ctx.lineTo(-3, -5);
    ctx.lineTo(-6.5, -3.2);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(6.5, -6.8);
    ctx.lineTo(3, -5);
    ctx.lineTo(6.5, -3.2);
    ctx.stroke();
  } else {
    // Left eye
    ctx.fillStyle = eyeColor;
    ctx.beginPath();
    ctx.arc(-4.5, -5, 2.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(-5.2, -5.8, 0.9, 0, Math.PI * 2);
    ctx.fill();

    // Right eye (or glowing sniper monocle)
    if (monocle) {
      ctx.fillStyle = '#22d3ee';
      ctx.beginPath();
      ctx.arc(4.8, -5, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = 1.4;
      ctx.strokeStyle = '#0e7490';
      ctx.stroke();
      ctx.fillStyle = '#ecfeff';
      ctx.beginPath();
      ctx.arc(4, -5.8, 1.1, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = eyeColor;
      ctx.beginPath();
      ctx.arc(4.5, -5, 2.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(3.8, -5.8, 0.9, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Tiny pink nose
  ctx.fillStyle = '#fb7185';
  ctx.beginPath();
  ctx.moveTo(-1.8, -2.2);
  ctx.lineTo(1.8, -2.2);
  ctx.lineTo(0, -0.5);
  ctx.closePath();
  ctx.fill();

  // Cute cat ":3" mouth
  ctx.strokeStyle = '#27272a';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(-1.8, 0.2, 1.8, 0, Math.PI * 0.85);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(1.8, 0.2, 1.8, Math.PI * 0.15, Math.PI);
  ctx.stroke();

  // Whiskers
  ctx.strokeStyle = 'rgba(24,24,27,0.45)';
  ctx.lineWidth = 1;
  for (const dir of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(dir * 9, -2.5);
    ctx.lineTo(dir * 14, -3.5);
    ctx.moveTo(dir * 9, -0.5);
    ctx.lineTo(dir * 14, 0.5);
    ctx.stroke();
  }
}

function drawScoutCatBody(
  ctx: CanvasRenderingContext2D,
  isShooting = false,
  tailWiggle = 0
): void {
  // Wiggling Tail
  ctx.strokeStyle = '#d97706';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-9, 11);
  ctx.quadraticCurveTo(-18, 6 + tailWiggle * 0.4, -15 + tailWiggle * 0.6, -2 + tailWiggle * 0.3);
  ctx.stroke();

  // Body (tactical vest)
  ctx.fillStyle = '#27272a';
  ctx.beginPath();
  ctx.roundRect(-10, 3, 20, 14, 7);
  ctx.fill();
  ctx.lineWidth = 1.8;
  ctx.strokeStyle = '#18181b';
  ctx.stroke();

  // Sky-blue scarf/collar
  ctx.fillStyle = '#38bdf8';
  ctx.beginPath();
  ctx.roundRect(-9, 2, 18, 4, 2);
  ctx.fill();

  // Ears
  drawCatEars(ctx, '#f59e0b', '#fda4af', -10);

  // Head
  const headGrad = ctx.createRadialGradient(-3, -9, 2, 0, -5, 14);
  headGrad.addColorStop(0, '#fcd34d');
  headGrad.addColorStop(1, '#f59e0b');
  ctx.fillStyle = headGrad;
  ctx.beginPath();
  ctx.ellipse(0, -5, 13, 10.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 1.8;
  ctx.strokeStyle = '#18181b';
  ctx.stroke();

  // Tactical Cap
  ctx.fillStyle = '#0284c7';
  ctx.beginPath();
  ctx.ellipse(0, -12, 11.5, 5, 0, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // Cap brim pointing forward
  ctx.fillStyle = '#38bdf8';
  ctx.beginPath();
  ctx.roundRect(-2, -13.5, 15, 3.2, 2);
  ctx.fill();
  ctx.stroke();

  drawCatFaceDetails(ctx, '#fef3c7', '#18181b', false, isShooting);
}

function drawSniperCatBody(
  ctx: CanvasRenderingContext2D,
  isShooting = false,
  tailWiggle = 0
): void {
  // Wiggling Tail
  ctx.strokeStyle = '#3f3f46';
  ctx.lineWidth = 3.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-9, 11);
  ctx.quadraticCurveTo(-18, 8 + tailWiggle * 0.4, -16 + tailWiggle * 0.6, tailWiggle * 0.4);
  ctx.stroke();

  // Hooded cloak body
  const cloakGrad = ctx.createLinearGradient(0, 2, 0, 18);
  cloakGrad.addColorStop(0, '#7e22ce');
  cloakGrad.addColorStop(1, '#4c1d95');
  ctx.fillStyle = cloakGrad;
  ctx.beginPath();
  ctx.roundRect(-11, 2, 22, 15, 7);
  ctx.fill();
  ctx.lineWidth = 1.8;
  ctx.strokeStyle = '#18181b';
  ctx.stroke();

  // White tuxedo chest patch
  ctx.fillStyle = '#f4f4f5';
  ctx.beginPath();
  ctx.ellipse(1, 7, 4.5, 5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Ears
  drawCatEars(ctx, '#3f3f46', '#c084fc', -10);

  // Head (sleek tuxedo cat)
  ctx.fillStyle = '#3f3f46';
  ctx.beginPath();
  ctx.ellipse(0, -5, 13, 10.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 1.8;
  ctx.strokeStyle = '#18181b';
  ctx.stroke();

  // Violet hood rim
  ctx.strokeStyle = '#9333ea';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, -5, 12.5, Math.PI * 0.9, Math.PI * 2.1);
  ctx.stroke();

  drawCatFaceDetails(ctx, '#f4f4f5', '#18181b', true, isShooting);
}

function drawDemomanCatBody(
  ctx: CanvasRenderingContext2D,
  isShooting = false,
  tailWiggle = 0
): void {
  // Wiggling Tail
  ctx.strokeStyle = '#ea580c';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-9, 11);
  ctx.quadraticCurveTo(-17, 7 + tailWiggle * 0.4, -15 + tailWiggle * 0.6, -1 + tailWiggle * 0.3);
  ctx.stroke();

  // Heavy blast vest
  ctx.fillStyle = '#27272a';
  ctx.beginPath();
  ctx.roundRect(-11, 2, 22, 15, 7);
  ctx.fill();
  ctx.lineWidth = 1.8;
  ctx.strokeStyle = '#18181b';
  ctx.stroke();

  // Orange hazard chest stripe
  ctx.fillStyle = '#f97316';
  ctx.fillRect(-8, 6, 16, 4);

  // Ears
  drawCatEars(ctx, '#ea580c', '#fda4af', -10);

  // Head
  const headGrad = ctx.createRadialGradient(-2, -8, 2, 0, -5, 14);
  headGrad.addColorStop(0, '#fb923c');
  headGrad.addColorStop(1, '#ea580c');
  ctx.fillStyle = headGrad;
  ctx.beginPath();
  ctx.ellipse(0, -5, 13, 10.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 1.8;
  ctx.strokeStyle = '#18181b';
  ctx.stroke();

  // Blast Helmet + Goggles
  ctx.fillStyle = '#9a3412';
  ctx.beginPath();
  ctx.ellipse(0, -11.5, 12.5, 6, 0, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // Goggles on helmet
  ctx.fillStyle = '#facc15';
  ctx.beginPath();
  ctx.roundRect(-7, -15, 6, 4, 2);
  ctx.roundRect(1, -15, 6, 4, 2);
  ctx.fill();
  ctx.lineWidth = 1.2;
  ctx.stroke();

  drawCatFaceDetails(ctx, '#ffedd5', '#18181b', false, isShooting);
}

function drawScoutPistol(ctx: CanvasRenderingContext2D, fireFlash: number): void {
  ctx.fillStyle = '#cbd5e1';
  ctx.strokeStyle = '#18181b';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(6, -3, 13, 5, 1.5);
  ctx.fill();
  ctx.stroke();
  // Grip
  ctx.fillStyle = '#52525b';
  ctx.beginPath();
  ctx.roundRect(6, 1, 4, 5, 1);
  ctx.fill();
  ctx.stroke();

  if (fireFlash > 0) {
    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.arc(21, -0.5, 5, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawSniperRifle(ctx: CanvasRenderingContext2D, fireFlash: number): void {
  ctx.strokeStyle = '#18181b';
  ctx.lineWidth = 1.5;
  // Long barrel
  ctx.fillStyle = '#a1a1aa';
  ctx.beginPath();
  ctx.roundRect(4, -2.5, 24, 4, 1.5);
  ctx.fill();
  ctx.stroke();
  // Receiver
  ctx.fillStyle = '#3f3f46';
  ctx.beginPath();
  ctx.roundRect(0, -3.5, 12, 6, 2);
  ctx.fill();
  ctx.stroke();
  // Scope
  ctx.fillStyle = '#22d3ee';
  ctx.beginPath();
  ctx.roundRect(5, -6.5, 8, 3, 1.5);
  ctx.fill();
  ctx.stroke();

  if (fireFlash > 0) {
    ctx.fillStyle = '#e879f9';
    ctx.beginPath();
    ctx.arc(30, -0.5, 6, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawGrenadeLauncher(ctx: CanvasRenderingContext2D, fireFlash: number): void {
  ctx.strokeStyle = '#18181b';
  ctx.lineWidth = 1.5;
  // Wide barrel
  ctx.fillStyle = '#52525b';
  ctx.beginPath();
  ctx.roundRect(5, -4.5, 16, 8, 2.5);
  ctx.fill();
  ctx.stroke();
  // Drum magazine
  ctx.fillStyle = '#f97316';
  ctx.beginPath();
  ctx.arc(10, 3, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // Muzzle ring
  ctx.fillStyle = '#facc15';
  ctx.fillRect(18, -4.5, 3, 8);

  if (fireFlash > 0) {
    ctx.fillStyle = '#fb923c';
    ctx.beginPath();
    ctx.arc(24, -0.5, 7, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawNinjaCatBody(
  ctx: CanvasRenderingContext2D,
  isShooting = false,
  tailWiggle = 0
): void {
  ctx.strokeStyle = '#18181b';
  ctx.lineWidth = 3.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-9, 11);
  ctx.quadraticCurveTo(-17, 7 + tailWiggle * 0.4, -15 + tailWiggle * 0.6, -1 + tailWiggle * 0.3);
  ctx.stroke();

  ctx.fillStyle = '#18181b';
  ctx.beginPath();
  ctx.roundRect(-10, 3, 20, 14, 7);
  ctx.fill();
  ctx.strokeStyle = '#09090b';
  ctx.lineWidth = 1.8;
  ctx.stroke();

  // Emerald ninja sash
  ctx.fillStyle = '#10b981';
  ctx.fillRect(-9, 5, 18, 4);

  drawCatEars(ctx, '#27272a', '#6ee7b7', -10);

  ctx.fillStyle = '#27272a';
  ctx.beginPath();
  ctx.ellipse(0, -5, 13, 10.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Emerald headband
  ctx.fillStyle = '#10b981';
  ctx.fillRect(-12, -12, 24, 4);
  ctx.strokeRect(-12, -12, 24, 4);

  drawCatFaceDetails(ctx, '#e4e4e7', '#10b981', false, isShooting);
}

function drawWizardCatBody(
  ctx: CanvasRenderingContext2D,
  isShooting = false,
  tailWiggle = 0
): void {
  ctx.strokeStyle = '#f4f4f5';
  ctx.lineWidth = 3.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-9, 11);
  ctx.quadraticCurveTo(-17, 7 + tailWiggle * 0.4, -15 + tailWiggle * 0.6, -1 + tailWiggle * 0.3);
  ctx.stroke();

  ctx.fillStyle = '#9d174d';
  ctx.strokeStyle = '#18181b';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.roundRect(-11, 2, 22, 15, 7);
  ctx.fill();
  ctx.stroke();

  drawCatEars(ctx, '#f4f4f5', '#f9a8d4', -10);

  ctx.fillStyle = '#f4f4f5';
  ctx.beginPath();
  ctx.ellipse(0, -5, 13, 10.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Pointed Wizard Hat
  ctx.fillStyle = '#db2777';
  ctx.beginPath();
  ctx.ellipse(0, -12, 15, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-10, -13);
  ctx.lineTo(1, -27);
  ctx.lineTo(10, -13);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  drawCatFaceDetails(ctx, '#fce7f3', '#ec4899', false, isShooting);
}

function drawShuriken(ctx: CanvasRenderingContext2D, fireFlash: number): void {
  ctx.fillStyle = '#e2e8f0';
  ctx.strokeStyle = '#18181b';
  ctx.lineWidth = 1.3;
  ctx.save();
  ctx.translate(15, 0);
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const r = i % 2 === 0 ? 6.5 : 2.5;
    const a = (i * Math.PI) / 4;
    if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  if (fireFlash > 0) {
    ctx.fillStyle = '#6ee7b7';
    ctx.beginPath();
    ctx.arc(6, 0, 4.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawWizardStaff(ctx: CanvasRenderingContext2D, fireFlash: number): void {
  ctx.strokeStyle = '#78350f';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(2, 4);
  ctx.lineTo(22, -4);
  ctx.stroke();

  ctx.fillStyle = fireFlash > 0 ? '#fef08a' : '#f472b6';
  ctx.strokeStyle = '#18181b';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(23, -4.5, fireFlash > 0 ? 6.5 : 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
}

export function getEnemySpriteHeight(
  trait: EnemyTrait,
  spriteKey?: string,
  sizePxOverride?: number
): number {
  if (sizePxOverride !== undefined) {
    return Math.round(sizePxOverride * ENEMY_GLOBAL_SIZE_SCALE);
  }
  const key = spriteKey ?? trait;
  const bal = ENEMY_BALANCE_BY_SPRITE[key];
  if (bal) return Math.round(bal.sizePx * ENEMY_GLOBAL_SIZE_SCALE);
  return trait === 'boss' ? 56 : 44;
}

/**
 * Draws a menacing, animated 2D illustrated Evil Enemy centered at (0, 0).
 */
export function drawEnemyUnit(
  ctx: CanvasRenderingContext2D,
  trait: EnemyTrait,
  hitFlash: boolean | number,
  hasShield: boolean,
  timeMs: number,
  facingRight: boolean = false,
  spriteKey?: string,
  isSummoning: boolean = false,
  sizePxOverride?: number,
  rigConfigOverride?: EnemyRigConfig,
  isPreview: boolean = false
): void {
  const hitAmount =
    typeof hitFlash === 'number'
      ? Math.max(0, Math.min(1, hitFlash))
      : hitFlash
        ? 0.85
        : 0;

  if (hitAmount <= 0) {
    drawEnemyUnitBody(
      ctx,
      trait,
      false,
      hasShield,
      timeMs,
      facingRight,
      spriteKey,
      isSummoning,
      sizePxOverride,
      rigConfigOverride,
      isPreview
    );
    return;
  }

  const targetH = getEnemySpriteHeight(trait, spriteKey, sizePxOverride);
  const squashX = 1 + 0.16 * hitAmount;
  const squashY = 1 - 0.13 * hitAmount;
  const recoilTilt = (facingRight ? -1 : 1) * 0.09 * hitAmount;
  const shakeX = Math.sin(hitAmount * 42) * 2.2 * hitAmount;

  ctx.save();
  ctx.translate(shakeX, 20);
  ctx.rotate(recoilTilt);
  ctx.scale(squashX, squashY);
  ctx.translate(0, -20);
  ctx.filter = `brightness(${(1 + hitAmount * 1.45).toFixed(2)}) contrast(${(1 + hitAmount * 0.2).toFixed(2)})`;
  drawEnemyUnitBody(
    ctx,
    trait,
    true,
    hasShield,
    timeMs,
    facingRight,
    spriteKey,
    isSummoning,
    sizePxOverride,
    rigConfigOverride,
    isPreview
  );
  ctx.restore();

  // Crisp white-gold impact flash star & flying sparks
  const sparkProgress = 1 - hitAmount; // 0 at impact -> 1 at end
  const impactY = 20 - targetH * 0.48;
  const starSize = Math.max(8, targetH * 0.24) * (0.55 + sparkProgress * 0.75);
  ctx.save();
  ctx.globalAlpha = Math.max(0, hitAmount * 0.92);
  ctx.translate(shakeX, impactY);

  // 4-point impact flare
  ctx.fillStyle = '#fffbeb';
  ctx.beginPath();
  ctx.moveTo(0, -starSize);
  ctx.lineTo(starSize * 0.24, -starSize * 0.24);
  ctx.lineTo(starSize, 0);
  ctx.lineTo(starSize * 0.24, starSize * 0.24);
  ctx.lineTo(0, starSize);
  ctx.lineTo(-starSize * 0.24, starSize * 0.24);
  ctx.lineTo(-starSize, 0);
  ctx.lineTo(-starSize * 0.24, -starSize * 0.24);
  ctx.closePath();
  ctx.fill();

  // 4 small radiating hit sparks
  for (let i = 0; i < 4; i++) {
    const ang = (i * Math.PI) / 2 + Math.PI / 4;
    const dist = Math.max(8, targetH * 0.34) * (0.35 + sparkProgress * 0.9);
    const sx = Math.cos(ang) * dist;
    const sy = Math.sin(ang) * dist;
    ctx.fillStyle = i % 2 === 0 ? '#fde047' : '#ffffff';
    ctx.beginPath();
    ctx.arc(sx, sy, Math.max(1.2, 2.8 * hitAmount), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawEnemyUnitBody(
  ctx: CanvasRenderingContext2D,
  trait: EnemyTrait,
  hitFlash: boolean,
  hasShield: boolean,
  timeMs: number,
  facingRight: boolean = false,
  spriteKey?: string,
  isSummoning: boolean = false,
  sizePxOverride?: number,
  rigConfigOverride?: EnemyRigConfig,
  isPreview: boolean = false
): void {
  const resolvedKey = spriteKey ?? (trait === 'normal' || trait === 'quick' || trait === 'heavy' ? trait : undefined);
  const customImg = getEnemyImage(resolvedKey);
  if (customImg && resolvedKey) {
    const t = timeMs * 0.001;
    const targetH = getEnemySpriteHeight(trait, resolvedKey, sizePxOverride);
    const targetW = (customImg.naturalWidth / customImg.naturalHeight) * targetH;

    // Articulated walking legs + dangling arms for Insane Mode's The Locust ('normal')
    if (resolvedKey === 'normal') {
      const wPhase = t * 3.8; // Slow, deliberate creepy stalk
      const stride = Math.sin(wPhase);
      const lift = Math.abs(stride);
      const twitchCycle = (t * 0.68) % 1;
      const isTwitching = twitchCycle < 0.085;
      const twitchX = isTwitching ? Math.sin(t * 82) * 1.9 : 0;
      const glitchGhost = isTwitching ? (Math.sin(t * 64) >= 0 ? 3.0 : -3.0) : 0;

      const bodyBob = -lift * 2.4;
      const bodyRot = stride * 0.045 + (isTwitching ? 0.03 : 0);
      const shadowScale = 1 - lift * 0.08;

      const iw = customImg.naturalWidth;
      const ih = customImg.naturalHeight;
      const hipSy = Math.round(ih * 0.547); // y ≈ 175 in 320px sprite
      const leftArmSxEnd = Math.round(iw * 0.22); // x ≈ 20 in 91px sprite
      const midLegSx = Math.round(iw * 0.429); // x ≈ 39 in 91px sprite
      const rightArmSxStart = Math.round(iw * 0.692); // x ≈ 63 in 91px sprite

      const sxToDx = (sx: number) => (sx / iw) * targetW - targetW / 2;
      const syToDy = (sy: number) => (sy / ih) * targetH - targetH;
      const hipDy = syToDy(hipSy);

      const drawArticulatedLocust = (alpha: number, dxExtra: number, dyExtra: number) => {
        ctx.save();
        ctx.globalAlpha *= alpha;
        ctx.translate(twitchX + dxExtra, 20 + bodyBob + dyExtra);

        // 1. Left leg + foot pivoting from left hip
        const lHipX = sxToDx(iw * 0.315);
        const lAngle = stride * 0.34;
        const lLift = Math.max(0, Math.cos(wPhase)) * -3.4;
        ctx.save();
        ctx.translate(lHipX, hipDy + lLift);
        ctx.rotate(lAngle);
        ctx.drawImage(
          customImg,
          leftArmSxEnd,
          hipSy - 2,
          midLegSx - leftArmSxEnd,
          ih - (hipSy - 2),
          sxToDx(leftArmSxEnd) - lHipX,
          -1,
          ((midLegSx - leftArmSxEnd) / iw) * targetW,
          ((ih - (hipSy - 2)) / ih) * targetH
        );
        ctx.restore();

        // 2. Right leg + foot pivoting from right hip (opposite phase)
        const rHipX = sxToDx(iw * 0.545);
        const rAngle = -stride * 0.34;
        const rLift = Math.max(0, -Math.cos(wPhase)) * -3.4;
        ctx.save();
        ctx.translate(rHipX, hipDy + rLift);
        ctx.rotate(rAngle);
        ctx.drawImage(
          customImg,
          midLegSx,
          hipSy - 2,
          rightArmSxStart - midLegSx,
          ih - (hipSy - 2),
          sxToDx(midLegSx) - rHipX,
          -1,
          ((rightArmSxStart - midLegSx) / iw) * targetW,
          ((ih - (hipSy - 2)) / ih) * targetH
        );
        ctx.restore();

        // 3. Upper torso, head, and gently swinging long forearms
        ctx.save();
        ctx.translate(0, hipDy);
        ctx.rotate(bodyRot);

        // Left dangling forearm
        const lArmPivotX = sxToDx(iw * 0.11);
        ctx.save();
        ctx.translate(lArmPivotX, 0);
        ctx.rotate(-stride * 0.13);
        ctx.drawImage(
          customImg,
          0,
          hipSy - 2,
          leftArmSxEnd,
          ih - (hipSy - 2),
          -targetW / 2 - lArmPivotX,
          -1,
          (leftArmSxEnd / iw) * targetW,
          ((ih - (hipSy - 2)) / ih) * targetH
        );
        ctx.restore();

        // Right dangling forearm
        const rArmPivotX = sxToDx(iw * 0.82);
        ctx.save();
        ctx.translate(rArmPivotX, 0);
        ctx.rotate(stride * 0.13);
        ctx.drawImage(
          customImg,
          rightArmSxStart,
          hipSy - 2,
          iw - rightArmSxStart,
          ih - (hipSy - 2),
          sxToDx(rightArmSxStart) - rArmPivotX,
          -1,
          ((iw - rightArmSxStart) / iw) * targetW,
          ((ih - (hipSy - 2)) / ih) * targetH
        );
        ctx.restore();

        // Head + upper torso (drawn over hip seam cleanly)
        ctx.drawImage(
          customImg,
          0,
          0,
          iw,
          hipSy + 4,
          -targetW / 2,
          -hipDy - targetH,
          targetW,
          ((hipSy + 4) / ih) * targetH
        );
        ctx.restore();
        ctx.restore();
      };

      ctx.save();
      // Grounded shadow
      ctx.fillStyle = 'rgba(12, 10, 16, 0.42)';
      ctx.beginPath();
      ctx.ellipse(0, 20, Math.max(12, targetW * 0.48) * shadowScale, 5.2 * shadowScale, 0, 0, Math.PI * 2);
      ctx.fill();

      // Analog-horror ghost echo during micro-twitch
      if (glitchGhost !== 0) {
        drawArticulatedLocust(0.26, glitchGhost, -0.8);
      }

      drawArticulatedLocust(1, 0, 0);

      // Drifting dark void motes around The Locust
      ctx.fillStyle = 'rgba(18, 14, 24, 0.42)';
      for (let i = 0; i < 3; i++) {
        const mp = (t * 0.7 + i * 0.37) % 1;
        const mx = Math.sin(t * 2.4 + i * 2.4) * 12;
        const my = 20 - targetH * (0.2 + mp * 0.65);
        const mr = (1 - mp) * 2.1 + 0.5;
        ctx.globalAlpha = Math.sin(mp * Math.PI) * 0.55;
        ctx.beginPath();
        ctx.arc(mx, my, mr, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      if (hitFlash) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        drawArticulatedLocust(0.55, -1.8, 0);
        ctx.fillStyle = 'rgba(248, 113, 113, 0.38)';
        ctx.beginPath();
        ctx.ellipse(0, 20 - targetH * 0.5, targetW * 0.5, targetH * 0.48, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      ctx.restore();
      return;
    }

    // === ARTICULATED 4-LEGGED ARACHNID SCURRY FOR CRAWLER ===
    if (resolvedKey === 'crawler') {
      const iw = customImg.naturalWidth;
      const ih = customImg.naturalHeight;
      const hipY = 0.62;
      const hipSy = Math.round(ih * hipY);
      const sxToDx = (sx: number) => (sx / iw) * targetW - targetW / 2;
      const syToDy = (sy: number) => (sy / ih) * targetH - targetH;
      const hipDy = syToDy(hipSy);

      const gPhase = t * 14.5;
      const bodyBob = -Math.abs(Math.sin(gPhase)) * 3.0;
      const bodyPitch = Math.cos(gPhase) * 0.08;
      const shadowScale = 1 - Math.abs(Math.sin(gPhase)) * 0.14;

      const legBands: { x0: number; x1: number; pivotX: number; phaseOff: number }[] = [
        { x0: 0.0, x1: 0.22, pivotX: 0.17, phaseOff: 0 },
        { x0: 0.22, x1: 0.48, pivotX: 0.33, phaseOff: Math.PI },
        { x0: 0.48, x1: 0.76, pivotX: 0.60, phaseOff: Math.PI * 0.5 },
        { x0: 0.76, x1: 1.0, pivotX: 0.84, phaseOff: Math.PI * 1.5 },
      ];

      ctx.save();
      // Ground shadow
      ctx.fillStyle = 'rgba(12, 10, 16, 0.36)';
      ctx.beginPath();
      ctx.ellipse(0, 20, Math.max(13, targetW * 0.4) * shadowScale, 4.8 * shadowScale, 0, 0, Math.PI * 2);
      ctx.fill();

      // Face walking direction (crawler.png faces right by default)
      if (!facingRight) {
        ctx.scale(-1, 1);
      }

      // Trailing violet-dark rush wisps
      ctx.save();
      ctx.strokeStyle = 'rgba(139, 92, 246, 0.45)';
      ctx.lineCap = 'round';
      for (let i = 0; i < 3; i++) {
        const wispPhase = (t * 7.5 + i * 0.33) % 1;
        const wx = -(12 + wispPhase * 16);
        const wy = 2 + i * 4.5 + Math.sin(t * 20 + i * 2) * 2;
        ctx.globalAlpha = (1 - wispPhase) * 0.52;
        ctx.lineWidth = 2.1 - i * 0.4;
        ctx.beginPath();
        ctx.moveTo(wx, wy);
        ctx.lineTo(wx - (8 + (1 - wispPhase) * 5), wy - 1.2);
        ctx.stroke();
      }
      ctx.restore();

      const drawCrawler = (alpha: number, dxOff: number) => {
        ctx.save();
        ctx.globalAlpha *= alpha;
        ctx.translate(dxOff, 20 + bodyBob);

        // Draw all 4 pumping spider legs (generous overlap tucked cleanly under carapace)
        for (const leg of legBands) {
          const lp = gPhase + leg.phaseOff;
          const swing = Math.sin(lp) * 0.2;
          const lift = Math.max(0, Math.cos(lp)) * -2.6;
          const sx0 = Math.round(iw * leg.x0);
          const sx1 = Math.round(iw * leg.x1);
          const pDx = sxToDx(iw * leg.pivotX);
          const legTopSy = Math.max(0, hipSy - Math.round(ih * 0.08));
          const legTopDy = syToDy(legTopSy) - hipDy;
          ctx.save();
          ctx.translate(pDx, hipDy + lift);
          ctx.rotate(swing);
          ctx.drawImage(
            customImg,
            sx0,
            legTopSy,
            Math.max(1, sx1 - sx0),
            ih - legTopSy,
            sxToDx(sx0) - pDx,
            legTopDy,
            ((sx1 - sx0) / iw) * targetW,
            ((ih - legTopSy) / ih) * targetH
          );
          ctx.restore();
        }

        // Draw upper carapace & head cleanly over leg joints
        ctx.save();
        ctx.translate(0, hipDy);
        ctx.rotate(bodyPitch);
        ctx.drawImage(
          customImg,
          0,
          0,
          iw,
          hipSy + 4,
          -targetW / 2,
          -hipDy - targetH,
          targetW,
          ((hipSy + 4) / ih) * targetH
        );
        ctx.restore();
        ctx.restore();
      };

      drawCrawler(1, 0);

      if (hitFlash) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        drawCrawler(0.55, -1.5);
        ctx.fillStyle = 'rgba(248, 113, 113, 0.34)';
        ctx.beginPath();
        ctx.ellipse(0, 20 - targetH * 0.5, targetW * 0.45, targetH * 0.48, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      ctx.restore();
      return;
    }

    // Helper: 3D perspective orbiting yellow holographic shield panels (back layer behind sprite, front layer in front)
    const drawOrbitingShield = (layer: 'back' | 'front', centerY: number, rx: number, ry: number) => {
      if (!hasShield) return;
      ctx.save();
      const panelCount = 3;
      const baseAngle = t * 2.0;
      const effRx = Math.max(12, Math.min(rx * 0.74, 21));
      const effRy = Math.max(5, ry * 0.78);

      // Subtle tilted golden-yellow holographic energy ring
      ctx.strokeStyle = layer === 'back' ? 'rgba(234, 179, 8, 0.26)' : 'rgba(253, 224, 71, 0.52)';
      ctx.lineWidth = layer === 'back' ? 1.3 : 1.6;
      ctx.beginPath();
      if (layer === 'back') {
        ctx.ellipse(0, centerY, effRx, effRy, 0, Math.PI, Math.PI * 2);
      } else {
        ctx.ellipse(0, centerY, effRx, effRy, 0, 0, Math.PI);
      }
      ctx.stroke();

      // Orbiting translucent yellow holographic shield plates
      for (let i = 0; i < panelCount; i++) {
        const a = baseAngle + (i * Math.PI * 2) / panelCount;
        const sinA = Math.sin(a);
        const isFront = sinA >= 0;
        if ((layer === 'front') !== isFront) continue;

        const sx = Math.cos(a) * effRx;
        const sy = centerY + sinA * effRy;
        const depthScale = 0.72 + (sinA + 1) * 0.18;
        const pw = 4.2 * depthScale;
        const ph = 5.4 * depthScale;

        ctx.save();
        ctx.translate(sx, sy);
        ctx.globalAlpha = isFront ? 0.92 : 0.42;

        // Soft golden holographic aura
        ctx.fillStyle = 'rgba(250, 204, 21, 0.28)';
        ctx.beginPath();
        ctx.arc(0, 0, ph * 1.18, 0, Math.PI * 2);
        ctx.fill();

        // Holographic shield silhouette (flat-top crest with tapered bottom)
        ctx.fillStyle = isFront ? 'rgba(253, 224, 71, 0.46)' : 'rgba(202, 138, 4, 0.42)';
        ctx.strokeStyle = isFront ? '#fef08a' : '#ca8a04';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(-pw, -ph * 0.65);
        ctx.lineTo(0, -ph * 0.9);
        ctx.lineTo(pw, -ph * 0.65);
        ctx.lineTo(pw * 0.85, ph * 0.25);
        ctx.lineTo(0, ph * 0.95);
        ctx.lineTo(-pw * 0.85, ph * 0.25);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Holographic scanline bars inside the shield plate
        if (isFront) {
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
          ctx.lineWidth = 0.85;
          ctx.beginPath();
          ctx.moveTo(-pw * 0.58, -ph * 0.22);
          ctx.lineTo(pw * 0.58, -ph * 0.22);
          ctx.moveTo(-pw * 0.44, ph * 0.14);
          ctx.lineTo(pw * 0.44, ph * 0.14);
          ctx.stroke();
        }
        ctx.restore();
      }
      ctx.restore();
    };

    // === MINI WASP: 7-PART ARTICULATED FLYING HORNET RIG ===
    if (resolvedKey === 'mini_wasp') {
      const wParts: Record<MiniWaspPartName, HTMLImageElement | null> = {
        wing_back: getMiniWaspPartImage('wing_back'),
        abdomen: getMiniWaspPartImage('abdomen'),
        thorax: getMiniWaspPartImage('thorax'),
        leg_back: getMiniWaspPartImage('leg_back'),
        leg_front: getMiniWaspPartImage('leg_front'),
        head: getMiniWaspPartImage('head'),
        wing_front: getMiniWaspPartImage('wing_front'),
      };
      const allWaspLoaded = (Object.values(wParts) as (HTMLImageElement | null)[]).every(
        (img) => img !== null
      );
      if (allWaspLoaded) {
        const rig = rigConfigOverride ?? DEFAULT_MINI_WASP_RIG;
        const rigScale = rig.rigScale ?? 1;
        const walkMult = rig.walkSpeed ?? 1;
        const s = (targetH / 320) * rigScale;
        const hoverBob = Math.sin(t * 5.2 * walkMult);
        const wingFlutter = Math.sin(t * 28 * walkMult);

        ctx.save();
        // Ground shadow beneath hovering wasp
        ctx.fillStyle = 'rgba(12, 10, 18, 0.30)';
        ctx.beginPath();
        ctx.ellipse(
          0,
          20,
          Math.max(10, targetH * 0.44 * (1 - hoverBob * 0.06)),
          4.8,
          0,
          0,
          Math.PI * 2
        );
        ctx.fill();

        if (!facingRight) {
          ctx.scale(-1, 1);
        }
        ctx.translate(0, 20);

        const waspOrder: MiniWaspPartName[] = [
          'wing_back',
          'abdomen',
          'leg_back',
          'thorax',
          'leg_front',
          'head',
          'wing_front',
        ];
        const sortedWasp = [...waspOrder].sort((a, b) => {
          const za = rig.layers[a]?.zIndex ?? DEFAULT_MINI_WASP_RIG.layers[a].zIndex;
          const zb = rig.layers[b]?.zIndex ?? DEFAULT_MINI_WASP_RIG.layers[b].zIndex;
          return za - zb;
        });

        for (const partName of sortedWasp) {
          const img = wParts[partName]!;
          const def = DEFAULT_MINI_WASP_RIG.layers[partName];
          const layer = rig.layers[partName] ?? def;
          const dims = MINI_WASP_PART_DIMENSIONS[partName];
          const isWing = partName === 'wing_back' || partName === 'wing_front';
          const swing = (isWing ? wingFlutter : hoverBob) * (layer.swingAmp ?? 0);
          const bob = hoverBob * (layer.bobAmp ?? 8) * s;
          const px = layer.pivotX ?? def.pivotX ?? -dims.w * 0.5;
          const py = layer.pivotY ?? def.pivotY ?? -dims.h * 0.5;

          ctx.save();
          ctx.translate(layer.x * s, layer.y * s + bob);
          ctx.rotate(layer.rot + swing);
          ctx.scale(layer.scale, layer.scale);
          ctx.drawImage(img, px * s, py * s, dims.w * s, dims.h * s);
          ctx.restore();
        }

        ctx.restore();
        return;
      }
    }

    // === RUSHER: 6-PART ARTICULATED SHIELDED SPRINTER RIG ===
    if (resolvedKey === 'monster_8_rusher') {
      const rParts: Record<RusherPartName, HTMLImageElement | null> = {
        tail: getRusherPartImage('tail'),
        leg_back: getRusherPartImage('leg_back'),
        torso: getRusherPartImage('torso'),
        leg_front: getRusherPartImage('leg_front'),
        head: getRusherPartImage('head'),
        shield: getRusherPartImage('shield'),
      };
      const allRusherLoaded = (Object.values(rParts) as (HTMLImageElement | null)[]).every(
        (img) => img !== null
      );
      if (allRusherLoaded) {
        const rig = rigConfigOverride ?? DEFAULT_RUSHER_RIG;
        const rigScale = rig.rigScale ?? 1;
        const walkMult = rig.walkSpeed ?? 1;

        // Cadence: 3s rush-in (0..2.0s fast sprint, 2.0..3.0s decel), 2s stop (3.0..5.0s), then slow walk (5.0s+)
        let speedRatio = 1.0;
        let runPhase = t * 16 * walkMult;
        if (!isPreview) {
          if (t < 2.0) {
            speedRatio = 1.0;
            runPhase = t * 16 * walkMult;
          } else if (t < 3.0) {
            const decel = 1 - (t - 2.0);
            speedRatio = decel * decel;
            runPhase = (32 + 16 * ((1 - decel * decel * decel) / 3)) * walkMult;
          } else if (t < 5.0) {
            speedRatio = 0;
            runPhase = 0;
          } else {
            speedRatio = 0.28;
            runPhase = (t - 5.0) * 3.8 * walkMult;
          }
        }
        const stride = speedRatio === 0 ? 0 : Math.sin(runPhase) * Math.min(1, speedRatio * 1.15);
        const bounce = speedRatio === 0 ? 0 : Math.abs(Math.cos(runPhase)) * 18 * Math.min(1, speedRatio);
        const lean = speedRatio > 0.5 ? 0.09 : speedRatio > 0 ? 0.03 : 0;
        const s = (targetH / 760) * rigScale;

        ctx.save();
        // Ground shadow
        ctx.fillStyle = 'rgba(12, 10, 18, 0.36)';
        ctx.beginPath();
        ctx.ellipse(0, 20, Math.max(12, targetH * 0.46), 5.4, 0, 0, Math.PI * 2);
        ctx.fill();

        if (!facingRight) {
          ctx.scale(-1, 1);
        }
        ctx.translate(0, 20);

        // Speed lines behind Rusher while sprinting
        if (speedRatio > 0.65) {
          ctx.save();
          ctx.strokeStyle = 'rgba(40, 28, 24, 0.45)';
          ctx.lineWidth = Math.max(1.2, 2.5 * s);
          ctx.lineCap = 'round';
          for (let i = 0; i < 3; i++) {
            const ly = -targetH * (0.28 + i * 0.16);
            const lx = -targetH * (0.48 + ((t * 12 + i * 0.35) % 0.25));
            ctx.beginPath();
            ctx.moveTo(lx, ly);
            ctx.lineTo(lx - targetH * 0.24, ly);
            ctx.stroke();
          }
          ctx.restore();
        }

        ctx.save();
        ctx.translate(0, -bounce * s);
        ctx.rotate(lean);

        const rusherOrder: RusherPartName[] = ['tail', 'leg_back', 'torso', 'leg_front', 'head', 'shield'];
        const sortedRusher = [...rusherOrder].sort((a, b) => {
          const za = rig.layers[a]?.zIndex ?? DEFAULT_RUSHER_RIG.layers[a].zIndex;
          const zb = rig.layers[b]?.zIndex ?? DEFAULT_RUSHER_RIG.layers[b].zIndex;
          return za - zb;
        });

        for (const partName of sortedRusher) {
          const img = rParts[partName]!;
          const def = DEFAULT_RUSHER_RIG.layers[partName];
          const layer = rig.layers[partName] ?? def;
          const dims = RUSHER_PART_DIMENSIONS[partName];
          const swing = stride * (layer.swingAmp ?? 0);
          const bob = stride * (layer.bobAmp ?? 0) * s;
          const px = layer.pivotX ?? def.pivotX ?? -dims.w * 0.5;
          const py = layer.pivotY ?? def.pivotY ?? -dims.h * 0.5;

          ctx.save();
          ctx.translate(layer.x * s, layer.y * s + bob);
          ctx.rotate(layer.rot + swing);
          ctx.scale(layer.scale, layer.scale);
          ctx.drawImage(img, px * s, py * s, dims.w * s, dims.h * s);
          if (partName === 'torso') {
            ctx.strokeStyle = '#5c3c22';
            ctx.lineWidth = Math.max(2, 16 * s);
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(-140 * s, -95 * s);
            ctx.quadraticCurveTo(-20 * s, -70 * s, 95 * s, -85 * s);
            ctx.moveTo(-155 * s, 55 * s);
            ctx.quadraticCurveTo(-20 * s, 85 * s, 105 * s, 60 * s);
            ctx.stroke();
          }
          ctx.restore();
        }

        ctx.restore(); // bounce + lean

        if (hitFlash) {
          ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
          ctx.beginPath();
          ctx.ellipse(10 * s, -360 * s, 210 * s, 320 * s, 0, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.restore();
        return;
      }
    }

    // === STEALTH: 7-PART ARTICULATED HOODED ASSASSIN RIG ===
    if (resolvedKey === 'monster_8_stealth') {
      const stParts: Record<StealthPartName, HTMLImageElement | null> = {
        tail: getStealthPartImage('tail'),
        leg_back: getStealthPartImage('leg_back'),
        arm_front: getStealthPartImage('arm_front'),
        torso: getStealthPartImage('torso'),
        leg_front: getStealthPartImage('leg_front'),
        head: getStealthPartImage('head'),
        arm_dagger: getStealthPartImage('arm_dagger'),
      };
      const allStealthLoaded = (Object.values(stParts) as (HTMLImageElement | null)[]).every(
        (img) => img !== null
      );
      if (allStealthLoaded) {
        const rig = rigConfigOverride ?? DEFAULT_STEALTH_RIG;
        const rigScale = rig.rigScale ?? 1;
        const walkMult = rig.walkSpeed ?? 1;
        const runPhase = t * 10.5 * walkMult;
        const stride = Math.sin(runPhase);
        const bounce = Math.abs(Math.cos(runPhase)) * 10;
        const s = (targetH / 390) * rigScale;

        ctx.save();
        ctx.fillStyle = 'rgba(12, 10, 18, 0.36)';
        ctx.beginPath();
        ctx.ellipse(0, 20, Math.max(11, targetH * 0.44), 5.2, 0, 0, Math.PI * 2);
        ctx.fill();

        if (!facingRight) {
          ctx.scale(-1, 1);
        }
        ctx.translate(0, 20);

        ctx.save();
        ctx.translate(0, -bounce * s);
        ctx.rotate(0.06);

        const stealthOrder: StealthPartName[] = [
          'tail',
          'leg_back',
          'arm_front',
          'torso',
          'leg_front',
          'head',
          'arm_dagger',
        ];
        const sortedStealth = [...stealthOrder].sort((a, b) => {
          const za = rig.layers[a]?.zIndex ?? DEFAULT_STEALTH_RIG.layers[a].zIndex;
          const zb = rig.layers[b]?.zIndex ?? DEFAULT_STEALTH_RIG.layers[b].zIndex;
          return za - zb;
        });

        for (const partName of sortedStealth) {
          const img = stParts[partName]!;
          const def = DEFAULT_STEALTH_RIG.layers[partName];
          const layer = rig.layers[partName] ?? def;
          const dims = STEALTH_PART_DIMENSIONS[partName];
          const swing = stride * (layer.swingAmp ?? 0);
          const bob = stride * (layer.bobAmp ?? 0) * s;
          const px = layer.pivotX ?? def.pivotX ?? -dims.w * 0.5;
          const py = layer.pivotY ?? def.pivotY ?? -dims.h * 0.5;

          ctx.save();
          ctx.translate(layer.x * s, layer.y * s + bob);
          ctx.rotate(layer.rot + swing);
          ctx.scale(layer.scale, layer.scale);
          ctx.drawImage(img, px * s, py * s, dims.w * s, dims.h * s);
          ctx.restore();
        }

        ctx.restore();

        if (hitFlash) {
          ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
          ctx.beginPath();
          ctx.ellipse(6 * s, -195 * s, 110 * s, 165 * s, 0, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.restore();
        return;
      }
    }

    // === MONSTER_1..10: 18-FRAME HAND-ANIMATED FLY / WALK SEQUENCES ===
    if (resolvedKey.startsWith('monster_')) {
      const meta = MONSTER_META[resolvedKey];
      if (meta) {
        const isRusher = resolvedKey === 'monster_8_rusher';
        const animMult = ENEMY_BALANCE_BY_SPRITE[resolvedKey]?.animSpeed ?? 1.0;
        const moveSeq = meta.isFlyer ? 'Fly' : 'Walking';
        // Rusher: rushes in for 3s (0..2.0s sprint, 2.0..3.0s decel), stops for 2s (3.0..5.0s), then walks slowly
        // In preview mode, keep it continuously rushing/running
        let rusherFrame = Math.floor(t * 18 * animMult * (isPreview ? 1.35 : 1)) % 18;
        if (isRusher && !isPreview) {
          const cyc = t % 9.0;
          if (cyc >= 3.0 && cyc < 5.0) {
            rusherFrame = 0;
          } else if (cyc >= 5.0) {
            rusherFrame = Math.floor(t * 18 * animMult * 0.35) % 18;
          } else if (cyc >= 2.0) {
            const decel = 1 - (cyc - 2.0) / 1.0;
            rusherFrame = Math.floor(t * 18 * animMult * Math.max(0.25, decel)) % 18;
          }
        }
        const rawFrame = isRusher ? rusherFrame : Math.floor(t * 18 * animMult) % 18;
        const frameImg =
          getMonsterSeqFrame(meta.num, moveSeq, rawFrame) ??
          getMonsterSeqFrame(meta.num, moveSeq, rawFrame - (rawFrame % 2)) ??
          customImg;

        // Scale so the visible body height matches targetH accurately despite transparent sequence padding
        const fullH = targetH / meta.bodyHFrac;
        const fullW = (frameImg.naturalWidth / frameImg.naturalHeight) * fullH;
        const drawX = -fullW * meta.cxFrac;
        const flyHoverY = meta.isFlyer ? -10 + Math.sin(t * 4.5) * 2.5 : 0;
        const drawY = -fullH * meta.bottomFrac;

        const shieldCy = 20 + flyHoverY - targetH * 0.48;
        const shieldRx = Math.max(20, targetH * 0.62);
        const shieldRy = Math.max(8, targetH * 0.16);

        ctx.save();
        // Ground shadow (softer/smaller for flyers)
        ctx.fillStyle = meta.isFlyer ? 'rgba(12, 10, 18, 0.24)' : 'rgba(12, 10, 18, 0.36)';
        ctx.beginPath();
        ctx.ellipse(
          0,
          20,
          Math.max(11, targetH * (meta.isFlyer ? 0.34 : 0.44)),
          meta.isFlyer ? 4.2 : 5.4,
          0,
          0,
          Math.PI * 2
        );
        ctx.fill();

        drawOrbitingShield('back', shieldCy, shieldRx, shieldRy);

        if (!facingRight) {
          ctx.scale(-1, 1);
        }

        ctx.translate(0, 20 + flyHoverY);
        const isSkullBrute = resolvedKey === 'monster_7_brute';
        const isSkullSummoner = resolvedKey === 'monster_7_summoner';
        const isSkeleton = resolvedKey === 'monster_7_skeleton';
        const isStealth = resolvedKey === 'monster_8_stealth';

        if (isRusher) {
          ctx.filter = 'brightness(0.62) contrast(1.18) saturate(0.82)';
        } else if (isStealth) {
          ctx.filter = 'grayscale(0.95) brightness(0.46) contrast(1.18)';
        } else if (isSkullBrute) {
          ctx.filter = 'brightness(0.55) contrast(1.22) saturate(1.1)';
        } else if (isSkullSummoner) {
          ctx.filter = 'hue-rotate(-30deg) brightness(0.86) saturate(1.35)';
        } else if (isSkeleton) {
          ctx.filter = 'grayscale(0.95) brightness(1.42) contrast(1.25)';
        }
        ctx.drawImage(frameImg, drawX, drawY, fullW, fullH);
        if (isRusher || isStealth || isSkullBrute || isSkullSummoner || isSkeleton) {
          ctx.filter = 'none';
        }
        if (isStealth) {
          const eyeX = drawX + fullW * 0.526;
          const eyeY = drawY + fullH * 0.265;
          const eyeR = Math.max(2.1, targetH * 0.045);
          ctx.save();
          ctx.shadowColor = '#ef4444';
          ctx.shadowBlur = Math.max(4, targetH * 0.14);
          ctx.fillStyle = '#ef4444';
          ctx.beginPath();
          ctx.ellipse(eyeX, eyeY, eyeR * 1.15, eyeR * 0.82, -0.15, 0, Math.PI * 2);
          ctx.fill();
          ctx.shadowBlur = 0;
          ctx.fillStyle = '#fecaca';
          ctx.beginPath();
          ctx.arc(eyeX + eyeR * 0.18, eyeY - eyeR * 0.1, eyeR * 0.36, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
        if (isSkullSummoner) {
          const walkBob = Math.sin((rawFrame / 18) * Math.PI * 4) * (targetH * 0.035);
          const armSwing = Math.sin((rawFrame / 18) * Math.PI * 2) * 0.16;
          const orbPulse = 0.85 + Math.sin(t * 7) * 0.15;

          // Ceremonial golden-violet crown ornament between horns + chest amulet
          ctx.save();
          ctx.translate(0, walkBob);
          ctx.fillStyle = '#eab308';
          ctx.strokeStyle = '#1e1b29';
          ctx.lineWidth = Math.max(1.3, targetH * 0.028);
          ctx.beginPath();
          ctx.moveTo(-targetH * 0.12, -targetH * 0.80);
          ctx.lineTo(-targetH * 0.07, -targetH * 0.94);
          ctx.lineTo(0, -targetH * 0.85);
          ctx.lineTo(targetH * 0.07, -targetH * 0.95);
          ctx.lineTo(targetH * 0.12, -targetH * 0.80);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          // Glowing gem on forehead ornament
          ctx.fillStyle = '#c084fc';
          ctx.beginPath();
          ctx.arc(targetH * 0.02, -targetH * 0.84, Math.max(2.2, targetH * 0.045), 0, Math.PI * 2);
          ctx.fill();

          // Gold collar ornament on chest
          ctx.strokeStyle = '#facc15';
          ctx.lineWidth = Math.max(1.8, targetH * 0.04);
          ctx.beginPath();
          ctx.arc(targetH * 0.04, -targetH * 0.38, targetH * 0.16, 0.25, Math.PI - 0.25);
          ctx.stroke();
          ctx.restore();

          // Soul-staff anchored to hand, bobbing and swaying with the walk cycle
          ctx.save();
          ctx.translate(targetH * 0.24, -targetH * 0.34 + walkBob);
          ctx.rotate(armSwing + 0.08);
          ctx.strokeStyle = '#4c1d95';
          ctx.lineWidth = Math.max(2.2, targetH * 0.055);
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(0, targetH * 0.28);
          ctx.lineTo(0, -targetH * 0.52);
          ctx.stroke();

          // Golden crescent prongs at staff top
          ctx.strokeStyle = '#eab308';
          ctx.lineWidth = Math.max(1.6, targetH * 0.036);
          ctx.beginPath();
          ctx.arc(0, -targetH * 0.54, Math.max(4, targetH * 0.11), 0.15 * Math.PI, 0.85 * Math.PI);
          ctx.stroke();

          ctx.fillStyle = isSummoning ? '#f0abfc' : '#a855f7';
          ctx.shadowColor = '#c084fc';
          ctx.shadowBlur = isSummoning ? 14 : 8;
          ctx.beginPath();
          ctx.arc(0, -targetH * 0.58, Math.max(4, targetH * 0.095 * orbPulse), 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
        if (isRusher) {
          // Big heavy tower shield held on the front
          const shX = targetH * 0.14;
          const shW = Math.max(14, targetH * 0.34);
          const shH = Math.max(26, targetH * 0.84);
          const shTop = -targetH * 0.88;
          ctx.save();
          ctx.beginPath();
          ctx.moveTo(shX, shTop + 4);
          ctx.lineTo(shX + shW * 0.72, shTop);
          ctx.lineTo(shX + shW, shTop + shH * 0.22);
          ctx.lineTo(shX + shW * 0.94, shTop + shH * 0.78);
          ctx.lineTo(shX + shW * 0.36, shTop + shH);
          ctx.lineTo(shX, shTop + shH * 0.86);
          ctx.closePath();
          const shGrad = ctx.createLinearGradient(shX, shTop, shX + shW, shTop + shH);
          shGrad.addColorStop(0, '#64748b');
          shGrad.addColorStop(0.5, '#334155');
          shGrad.addColorStop(1, '#1e293b');
          ctx.fillStyle = shGrad;
          ctx.fill();
          ctx.lineWidth = Math.max(2, targetH * 0.048);
          ctx.strokeStyle = '#0f172a';
          ctx.lineJoin = 'round';
          ctx.stroke();

          // Metallic rim highlight & riveted center boss
          ctx.strokeStyle = '#cbd5e1';
          ctx.lineWidth = Math.max(1.2, targetH * 0.025);
          ctx.beginPath();
          ctx.moveTo(shX + shW * 0.18, shTop + shH * 0.12);
          ctx.lineTo(shX + shW * 0.68, shTop + shH * 0.09);
          ctx.lineTo(shX + shW * 0.82, shTop + shH * 0.28);
          ctx.stroke();

          ctx.fillStyle = '#94a3b8';
          ctx.strokeStyle = '#0f172a';
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.arc(shX + shW * 0.56, shTop + shH * 0.48, Math.max(3, shW * 0.19), 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }

        if (hitFlash) {
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          ctx.globalAlpha = 0.58;
          ctx.drawImage(frameImg, drawX - 1.5, drawY, fullW, fullH);
          ctx.fillStyle = 'rgba(248, 113, 113, 0.34)';
          ctx.beginPath();
          ctx.ellipse(0, -targetH * 0.5, targetH * 0.42, targetH * 0.46, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        ctx.restore();
        drawOrbitingShield('front', shieldCy, shieldRx, shieldRy);
        return;
      }
    }

    // === SKULL SUMMONER (STABLE FLOAT), WRATH (FLOAT + ERRATIC JAW) & SKULL BRUTE (MENACING LEG WALK) ===
    if (resolvedKey === 'skull_summoner' || resolvedKey === 'wrath' || resolvedKey === 'skull_brute') {
      const isSummoner = resolvedKey === 'skull_summoner';
      const isWrath = resolvedKey === 'wrath';
      const isFloating = isSummoner || isWrath;
      const animMult = ENEMY_BALANCE_BY_SPRITE[resolvedKey]?.animSpeed ?? (isSummoner ? 0.65 : isWrath ? 1.15 : 0.8);

      const hoverY = isFloating
        ? (isWrath ? -8 : -7) + Math.sin(t * (isWrath ? 2.8 : 2.0)) * (isWrath ? 1.8 : 1.5)
        : 0;
      const wPhase = t * 5.6 * animMult;
      const stride = Math.sin(wPhase);
      const lift = Math.abs(stride);
      const bodyBob = isFloating ? hoverY : -lift * 0.7;
      const tilt = isFloating
        ? Math.sin(t * (isWrath ? 2.4 : 1.5)) * (isWrath ? 0.025 : 0.014)
        : stride * 0.022;

      const shieldCy = 20 + (isFloating ? hoverY * 0.6 : 0) - targetH * 0.48;
      const shieldRx = Math.max(20, targetH * 0.6);
      const shieldRy = Math.max(8, targetH * 0.16);

      ctx.save();
      ctx.fillStyle = isFloating ? 'rgba(12, 10, 18, 0.25)' : 'rgba(12, 10, 18, 0.34)';
      ctx.beginPath();
      ctx.ellipse(
        0,
        20,
        Math.max(10, targetW * (isFloating ? 0.28 : 0.34)),
        isFloating ? 4.4 : 5.4,
        0,
        0,
        Math.PI * 2
      );
      ctx.fill();

      drawOrbitingShield('back', shieldCy, shieldRx, shieldRy);

      if (!facingRight) {
        ctx.scale(-1, 1);
      }

      ctx.translate(0, 20 + bodyBob);
      ctx.rotate(tilt);

      if (isWrath) {
        // Split Wrath at the jaw line so the lower jaw chatters/snaps erratically
        const iw = customImg.naturalWidth;
        const ih = customImg.naturalHeight;
        const splitFrac = 0.72;
        const sySplit = Math.round(ih * splitFrac);
        const destSplitY = -targetH * (1 - splitFrac);

        // Upper skull + green flames
        ctx.drawImage(
          customImg,
          0,
          0,
          iw,
          sySplit,
          -targetW * 0.5,
          -targetH,
          targetW,
          targetH * splitFrac
        );

        // Erratic chattering jaw
        const chatter = Math.sin(t * 27) * 0.45 + Math.sin(t * 43) * 0.35 + Math.cos(t * 17) * 0.2;
        const jawOpen = chatter > -0.15 ? Math.abs(Math.sin(t * 31)) * (targetH * 0.095) : 0;
        const jawTilt = Math.sin(t * 37) * 0.075;
        ctx.save();
        ctx.translate(0, destSplitY + jawOpen);
        ctx.rotate(jawTilt);
        ctx.drawImage(
          customImg,
          0,
          sySplit,
          iw,
          ih - sySplit,
          -targetW * 0.5,
          0,
          targetW,
          targetH * (1 - splitFrac)
        );
        ctx.restore();
      } else if (!isSummoner) {
        // Skull Brute: data-driven 7-part articulated rig (respects Admin Studio layer/pose/resize edits)
        const rig = rigConfigOverride ?? DEFAULT_SKULL_BRUTE_RIG;
        const partOrder: BrutePartName[] = [
          'leg_back',
          'leg_front',
          'arm_back',
          'club',
          'torso',
          'head',
          'arm_front',
        ];
        const parts: Record<BrutePartName, HTMLImageElement | null> = {
          head: getBrutePartImage('head'),
          torso: getBrutePartImage('torso'),
          arm_back: getBrutePartImage('arm_back'),
          arm_front: getBrutePartImage('arm_front'),
          club: getBrutePartImage('club'),
          leg_back: getBrutePartImage('leg_back'),
          leg_front: getBrutePartImage('leg_front'),
        };

        const allLoaded = partOrder.every((p) => parts[p] !== null);
        if (allLoaded) {
          const rigScale = rig.rigScale ?? 1;
          const walkMult = rig.walkSpeed ?? 1;
          const bPhase = wPhase * walkMult;
          const bStride = Math.sin(bPhase);
          const s = (targetH / 330) * rigScale;

          const sortedLayers = [...partOrder].sort((a, b) => {
            const za = rig.layers[a]?.zIndex ?? DEFAULT_SKULL_BRUTE_RIG.layers[a].zIndex;
            const zb = rig.layers[b]?.zIndex ?? DEFAULT_SKULL_BRUTE_RIG.layers[b].zIndex;
            return za - zb;
          });

          for (const partName of sortedLayers) {
            const img = parts[partName]!;
            const def = DEFAULT_SKULL_BRUTE_RIG.layers[partName];
            const layer = rig.layers[partName] ?? def;
            const dims = BRUTE_PART_DIMENSIONS[partName];
            const swing = bStride * (layer.swingAmp ?? 0);
            const bob =
              partName === 'leg_back' || partName === 'leg_front'
                ? (bStride * (layer.bobAmp ?? 0) > 0 ? -Math.abs(bStride * (layer.bobAmp ?? 0)) * s : 0)
                : -Math.abs(bStride) * (layer.bobAmp ?? 0) * s;
            const px = layer.pivotX ?? def.pivotX ?? -dims.w * 0.5;
            const py = layer.pivotY ?? def.pivotY ?? -dims.h * 0.5;

            ctx.save();
            ctx.translate(layer.x * s, layer.y * s + bob);
            ctx.rotate(layer.rot + swing);
            ctx.scale(layer.scale, layer.scale);
            ctx.drawImage(img, px * s, py * s, dims.w * s, dims.h * s);
            ctx.restore();
          }
        } else {
          ctx.drawImage(customImg, -targetW * 0.5, -targetH, targetW, targetH);
        }
      } else {
        // Skull Summoner: 8-part articulated floating necromancer rig
        const sParts: Record<SummonerPartName, HTMLImageElement | null> = {
          leg_left: getSummonerPartImage('leg_left'),
          leg_right: getSummonerPartImage('leg_right'),
          arm_left: getSummonerPartImage('arm_left'),
          torso: getSummonerPartImage('torso'),
          head: getSummonerPartImage('head'),
          staff: getSummonerPartImage('staff'),
          arm_right: getSummonerPartImage('arm_right'),
          spirit_skull: getSummonerPartImage('spirit_skull'),
        };
        const allSummonerLoaded = (Object.values(sParts) as (HTMLImageElement | null)[]).every(
          (img) => img !== null
        );
        if (allSummonerLoaded) {
          const rig = rigConfigOverride ?? DEFAULT_SKULL_SUMMONER_RIG;
          const rigScale = rig.rigScale ?? 1;
          const walkMult = rig.walkSpeed ?? 1;
          const s = (targetH / 390) * rigScale;
          const castLift = isSummoning ? -14 * s : 0;
          const castTilt = isSummoning ? -0.18 : 0;
          const floatSwing = Math.sin(t * 2.4 * walkMult);

          const summonerOrder: SummonerPartName[] = [
            'leg_left',
            'leg_right',
            'arm_left',
            'torso',
            'head',
            'staff',
            'arm_right',
            'spirit_skull',
          ];
          const sortedSummoner = [...summonerOrder].sort((a, b) => {
            const za = rig.layers[a]?.zIndex ?? DEFAULT_SKULL_SUMMONER_RIG.layers[a].zIndex;
            const zb = rig.layers[b]?.zIndex ?? DEFAULT_SKULL_SUMMONER_RIG.layers[b].zIndex;
            return za - zb;
          });

          for (const partName of sortedSummoner) {
            const img = sParts[partName]!;
            const def = DEFAULT_SKULL_SUMMONER_RIG.layers[partName];
            const layer = rig.layers[partName] ?? def;
            const dims = SUMMONER_PART_DIMENSIONS[partName];
            const swing =
              (partName === 'spirit_skull' ? Math.sin(t * 2.1 * walkMult) : floatSwing) *
              (layer.swingAmp ?? 0) +
              (partName === 'staff' ? castTilt : partName === 'arm_right' ? castTilt * 0.5 : 0);
            const bob =
              (partName === 'spirit_skull'
                ? Math.sin(t * 3.4 * walkMult) * (layer.bobAmp ?? 0) * s + castLift
                : floatSwing * (layer.bobAmp ?? 0) * s) +
              (partName === 'staff' ? castLift : partName === 'arm_left' || partName === 'arm_right' ? castLift * 0.5 : 0);
            const px = layer.pivotX ?? def.pivotX ?? -dims.w * 0.5;
            const py = layer.pivotY ?? def.pivotY ?? -dims.h * 0.5;

            ctx.save();
            ctx.translate(layer.x * s, layer.y * s + bob);
            ctx.rotate(layer.rot + swing);
            ctx.scale(layer.scale, layer.scale);
            ctx.drawImage(img, px * s, py * s, dims.w * s, dims.h * s);
            ctx.restore();
          }
        } else {
          ctx.drawImage(customImg, -targetW * 0.5, -targetH, targetW, targetH);
        }
      }

      // Pulsing green spirit aura on Summoner's floating skulls & Wrath
      if (isFloating) {
        const pulse = 0.25 + Math.sin(t * 6.5) * 0.15 + (isSummoning ? 0.25 : 0);
        const gx = isWrath ? 0 : -targetW * 0.26;
        const gy = isWrath ? -targetH * 0.46 : -targetH * 0.62;
        const grad = ctx.createRadialGradient(gx, gy, 2, gx, gy, targetW * (isWrath ? 0.45 : 0.28));
        grad.addColorStop(0, `rgba(110, 231, 183, ${pulse.toFixed(3)})`);
        grad.addColorStop(1, 'rgba(52, 211, 153, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(gx, gy, targetW * (isWrath ? 0.45 : 0.28), 0, Math.PI * 2);
        ctx.fill();
      }

      if (hitFlash) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = 0.55;
        ctx.drawImage(customImg, -targetW * 0.5 - 1, -targetH, targetW, targetH);
        ctx.restore();
      }

      ctx.restore();
      drawOrbitingShield('front', shieldCy, shieldRx, shieldRy);
      return;
    }

    // === GREEN BLOB ARMY ANIMATIONS (LEGACY) ===
    if (resolvedKey.startsWith('blob')) {
      const animMult = ENEMY_BALANCE_BY_SPRITE[resolvedKey]?.animSpeed ?? 1.0;
      let activeImg = customImg;

      // Box Blob: buttery-smooth crossfaded 4-frame shove -> long rest pause cycle (2.2s)
      if (resolvedKey === 'blob_box') {
        const cycleDur = 2.2 / Math.max(0.4, animMult);
        const cyc = (t % cycleDur) / cycleDur; // 0..1
        const isShoving = cyc < 0.39; // ~0.85s shove, ~1.35s long rest pause
        const shoveP = isShoving ? cyc / 0.39 : 0;

        // Smoothly crossfade across frames 0 -> 1 -> 2 -> 3 -> 0 during shove; rest softly on frame 0 during pause
        const framePos = isShoving ? shoveP * 4 : 0;
        const idxA = Math.floor(framePos) % 4;
        const idxB = (idxA + 1) % 4;
        const blend = isShoving ? framePos - Math.floor(framePos) : 0;
        const imgA = getEnemyImage(`blob_box_${idxA}`) ?? customImg;
        const imgB = getEnemyImage(`blob_box_${idxB}`) ?? imgA;

        // Lock dimensions to frame 0 so the heavy wooden crate never jitters or resizes between frames
        const refImg = getEnemyImage('blob_box_0') ?? customImg;
        const lockedW = (refImg.naturalWidth / refImg.naturalHeight) * targetH;

        const shoveEase = isShoving ? Math.sin(shoveP * Math.PI) : 0;
        const restBreath = isShoving ? 0 : Math.sin(((cyc - 0.39) / 0.61) * Math.PI * 2) * 0.025;
        const pushX = shoveEase * 3.2;
        const pushScaleX = 1 + shoveEase * 0.055 - restBreath;
        const pushScaleY = 1 - shoveEase * 0.045 + restBreath;

        ctx.save();
        // Grounded shadow
        ctx.fillStyle = 'rgba(14, 26, 16, 0.36)';
        ctx.beginPath();
        ctx.ellipse(pushX * 0.5, 20, Math.max(14, lockedW * 0.44), 5.6, 0, 0, Math.PI * 2);
        ctx.fill();

        if (!facingRight) ctx.scale(-1, 1);

        // Soft sliding dust puffs kicked up behind crate during active shove
        if (isShoving && shoveEase > 0.25) {
          ctx.fillStyle = `rgba(110, 92, 68, ${(shoveEase * 0.42).toFixed(3)})`;
          for (let i = 0; i < 3; i++) {
            const dp = (shoveP * 1.4 + i * 0.28) % 1;
            const dx = -lockedW * 0.15 - dp * 14;
            const dy = 19 - dp * 5 + (i - 1) * 1.6;
            ctx.beginPath();
            ctx.arc(dx, dy, (1 - dp) * 2.8 + 0.8, 0, Math.PI * 2);
            ctx.fill();
          }
        }

        ctx.translate(pushX, 20);
        ctx.scale(pushScaleX, pushScaleY);

        // Smooth crossfade between frame A and frame B
        if (blend > 0.01 && imgA !== imgB) {
          ctx.save();
          ctx.globalAlpha = 1 - blend;
          ctx.drawImage(imgA, -lockedW / 2, -targetH, lockedW, targetH);
          ctx.globalAlpha = blend;
          ctx.drawImage(imgB, -lockedW / 2, -targetH, lockedW, targetH);
          ctx.restore();
        } else {
          ctx.drawImage(imgA, -lockedW / 2, -targetH, lockedW, targetH);
        }

        if (hitFlash) {
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          ctx.globalAlpha = 0.55;
          ctx.drawImage(imgA, -lockedW / 2 - 1.5, -targetH, lockedW, targetH);
          ctx.fillStyle = 'rgba(248, 113, 113, 0.34)';
          ctx.beginPath();
          ctx.ellipse(0, -targetH * 0.5, lockedW * 0.45, targetH * 0.48, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        ctx.restore();
        return;
      }

      // Boss Blob uses its 4-frame animated sprite sheet (blob_boss_0..3)
      if (resolvedKey === 'blob_boss') {
        const frameIdx = Math.floor(t * 2.8 * animMult) % 4;
        const fImg = getEnemyImage(`blob_boss_${frameIdx}`);
        if (fImg) activeImg = fImg;
      } else if (resolvedKey === 'blob_summoner') {
        // Summoner Blob uses 4-frame walking cycle and 4-frame summoning cycle
        const frameIdx = Math.floor(t * (isSummoning ? 4.4 : 4.2) * animMult) % 4;
        const fImg = getEnemyImage(
          isSummoning ? `blob_summoner_cast_${frameIdx}` : `blob_summoner_walk_${frameIdx}`
        );
        if (fImg) activeImg = fImg;
      } else if (resolvedKey === 'blob_box') {
        // Box Blob uses its 4-frame crate-pushing cycle
        const frameIdx = Math.floor(t * 4.0 * animMult) % 4;
        const fImg = getEnemyImage(`blob_box_${frameIdx}`);
        if (fImg) activeImg = fImg;
      }

      const activeW = (activeImg.naturalWidth / activeImg.naturalHeight) * targetH;
      let offsetX = 0;
      const hopY = 0; // All blobs stay grounded and slide smoothly (no bouncing)
      let rot = 0;
      let scaleX = 1;
      let scaleY = 1;
      let shadowScale = 1;

      if (resolvedKey === 'blob_fast') {
        // Rapid short grounded burst-slides and brief coiled pauses
        const cyc = (t * 2.8 * animMult) % 1;
        if (cyc < 0.58) {
          const p = cyc / 0.58;
          const burst = Math.sin(p * Math.PI);
          offsetX = burst * 4.2;
          scaleX = 1 + burst * 0.16;
          scaleY = 1 - burst * 0.11;
          rot = burst * 0.05;
          shadowScale = 1 + burst * 0.12;
        } else {
          const p = (cyc - 0.58) / 0.42;
          const coil = Math.sin(p * Math.PI);
          scaleX = 1 - coil * 0.08;
          scaleY = 1 + coil * 0.07;
        }
      } else if (resolvedKey === 'blob' || resolvedKey === 'blob_mini') {
        // Smooth grounded slime-slide surge & relax (no bounce)
        const cyc = (t * (resolvedKey === 'blob_mini' ? 2.6 : 1.9) * animMult) % 1;
        if (cyc < 0.6) {
          const p = cyc / 0.6;
          const surge = Math.sin(p * Math.PI);
          offsetX = surge * 2.8;
          scaleX = 1 + surge * 0.13;
          scaleY = 1 - surge * 0.09;
          rot = surge * 0.04;
          shadowScale = 1 + surge * 0.1;
        } else {
          const p = (cyc - 0.6) / 0.4;
          const settle = Math.sin(p * Math.PI);
          scaleX = 1 - settle * 0.06;
          scaleY = 1 + settle * 0.05;
        }
      } else if (resolvedKey === 'blob_slender') {
        // Tall stretched-out swaying slime-glide (grounded)
        const p = t * 5.8 * animMult;
        const sway = Math.sin(p);
        offsetX = sway * 1.6;
        rot = sway * 0.095;
        scaleX = 1 + Math.cos(p) * 0.05;
        scaleY = 1 - Math.cos(p) * 0.05;
      } else if (resolvedKey === 'blob_boss') {
        // Grounded heavy oozing mountain rumble synchronized with 4-frame roar/slam cycle
        const p = t * 2.8 * animMult * Math.PI * 2;
        const rumble = Math.sin(p);
        scaleX = 1 + rumble * 0.04;
        scaleY = 1 - rumble * 0.03;
      } else {
        // Steady grounded oozing slither (Walker, Split, Box, Summoner, Shield, Fat, Miniboss Sludge)
        const freq =
          resolvedKey === 'blob_fat' || resolvedKey === 'blob_sludge' ? 3.2 : 4.8;
        const p = t * freq * animMult;
        const wave = Math.sin(p);
        scaleX = 1 + wave * 0.085;
        scaleY = 1 - wave * 0.065;
        rot = Math.cos(p) * 0.032;
        offsetX = wave * 1.6;
        shadowScale = 1 + wave * 0.07;
      }

      const shieldCy = 20 - targetH * 0.42;
      const shieldRx = Math.max(20, activeW * 0.48);
      const shieldRy = Math.max(8, targetH * 0.15);

      ctx.save();
      // Grounded dark-green slime shadow
      ctx.fillStyle = 'rgba(14, 26, 16, 0.36)';
      ctx.beginPath();
      ctx.ellipse(0, 20, Math.max(12, activeW * 0.42) * shadowScale, (resolvedKey === 'blob_boss' ? 8 : 5.2) * shadowScale, 0, 0, Math.PI * 2);
      ctx.fill();

      // Back half of 3D orbiting shield crystals
      drawOrbitingShield('back', shieldCy, shieldRx, shieldRy);

      // Face walking direction (all Blob sprites face right by default)
      if (!facingRight) {
        ctx.scale(-1, 1);
      }

      ctx.translate(offsetX, 20 + hopY);
      ctx.rotate(rot);
      ctx.scale(scaleX, scaleY);

      ctx.drawImage(activeImg, -activeW / 2, -targetH, activeW, targetH);

      // Summoner Blob & Miniboss Sludge glowing crimson eye pulse
      if (resolvedKey === 'blob_summoner' || resolvedKey === 'blob_sludge') {
        const pulse = 0.35 + Math.sin(t * 6.0) * 0.2;
        const ex = activeW * 0.06;
        const ey = -targetH * 0.56;
        const eg = ctx.createRadialGradient(ex, ey, 1, ex, ey, 14);
        eg.addColorStop(0, `rgba(248, 113, 113, ${pulse.toFixed(3)})`);
        eg.addColorStop(1, 'rgba(239, 68, 68, 0)');
        ctx.fillStyle = eg;
        ctx.beginPath();
        ctx.arc(ex, ey, 14, 0, Math.PI * 2);
        ctx.fill();
      }

      if (hitFlash) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = 0.55;
        ctx.drawImage(activeImg, -activeW / 2 - 1.5, -targetH, activeW, targetH);
        ctx.fillStyle = 'rgba(248, 113, 113, 0.34)';
        ctx.beginPath();
        ctx.ellipse(0, -targetH * 0.5, activeW * 0.45, targetH * 0.48, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      ctx.restore();

      // Front half of 3D orbiting shield crystals
      drawOrbitingShield('front', shieldCy, shieldRx, shieldRy);
      return;
    }

    // === SEAMLESS BIPEDAL WALK RIGS (ZERO RECTANGULAR CUTOUTS) ===
    interface BipedLegRig {
      hipY: number;
      leftStart: number;
      midX: number;
      rightEnd: number;
      leftPivot: number;
      rightPivot: number;
      freq: number;
      swingRad: number;
      footLift: number;
      bodyBob: number;
      bodyRot: number;
      heavyStomp?: boolean;
      baseFacesLeft?: boolean;
      /** Use continuous whole-sprite elastic stride wave (zero seams on compact round bodies) */
      elasticWholeBody?: boolean;
    }

    const animMult = ENEMY_BALANCE_BY_SPRITE[resolvedKey]?.animSpeed ?? 1.0;

    const BIPED_RIGS: Record<string, BipedLegRig> = {
      imp: {
        hipY: 0.84,
        leftStart: 0.08,
        midX: 0.46,
        rightEnd: 0.90,
        leftPivot: 0.26,
        rightPivot: 0.68,
        freq: 8.6 * animMult,
        swingRad: 0.16,
        footLift: 2.2,
        bodyBob: 3.8,
        bodyRot: 0.095,
        elasticWholeBody: true,
      },
      demon: {
        hipY: 0.75,
        leftStart: 0.22,
        midX: 0.55,
        rightEnd: 0.88,
        leftPivot: 0.38,
        rightPivot: 0.70,
        freq: 6.8 * animMult,
        swingRad: 0.18,
        footLift: 2.6,
        bodyBob: 2.8,
        bodyRot: 0.075,
      },
      anomaly: {
        hipY: 0.74,
        leftStart: 0.16,
        midX: 0.52,
        rightEnd: 0.90,
        leftPivot: 0.34,
        rightPivot: 0.70,
        freq: 6.4 * animMult,
        swingRad: 0.17,
        footLift: 2.5,
        bodyBob: 2.6,
        bodyRot: 0.075,
      },
      golem: {
        hipY: 0.78,
        leftStart: 0.24,
        midX: 0.54,
        rightEnd: 0.80,
        leftPivot: 0.38,
        rightPivot: 0.68,
        freq: 3.8 * animMult,
        swingRad: 0.15,
        footLift: 2.4,
        bodyBob: 2.8,
        bodyRot: 0.07,
        heavyStomp: true,
      },
      armageddon: {
        hipY: 0.85,
        leftStart: 0.14,
        midX: 0.48,
        rightEnd: 0.82,
        leftPivot: 0.30,
        rightPivot: 0.66,
        freq: 4.0 * animMult,
        swingRad: 0.14,
        footLift: 2.0,
        bodyBob: 3.0,
        bodyRot: 0.075,
        heavyStomp: true,
        baseFacesLeft: true,
        elasticWholeBody: true,
      },
      shield: {
        hipY: 0.86,
        leftStart: 0.06,
        midX: 0.42,
        rightEnd: 0.98,
        leftPivot: 0.24,
        rightPivot: 0.68,
        freq: 5.4 * animMult,
        swingRad: 0.14,
        footLift: 2.0,
        bodyBob: 2.6,
        bodyRot: 0.06,
        elasticWholeBody: true,
      },
      warden: {
        hipY: 0.83,
        leftStart: 0.24,
        midX: 0.56,
        rightEnd: 0.81,
        leftPivot: 0.38,
        rightPivot: 0.70,
        freq: 2.6 * animMult,
        swingRad: 0.15,
        footLift: 2.2,
        bodyBob: 2.5,
        bodyRot: 0.065,
        heavyStomp: true,
        baseFacesLeft: true,
      },
      gravedigger: {
        hipY: 0.82,
        leftStart: 0.15,
        midX: 0.37,
        rightEnd: 0.57,
        leftPivot: 0.25,
        rightPivot: 0.47,
        freq: 2.8 * animMult,
        swingRad: 0.15,
        footLift: 2.4,
        bodyBob: 2.6,
        bodyRot: 0.06,
        heavyStomp: true,
      },
    };

    const bipedRig = BIPED_RIGS[resolvedKey];
    if (bipedRig) {
      const iw = customImg.naturalWidth;
      const ih = customImg.naturalHeight;
      const hipSy = Math.round(ih * bipedRig.hipY);
      const legOverlapSy = Math.round(ih * 0.09);
      const legStartSy = Math.max(0, hipSy - legOverlapSy);
      const lStartSx = Math.round(iw * bipedRig.leftStart);
      const midSx = Math.round(iw * bipedRig.midX);
      const rEndSx = Math.round(iw * bipedRig.rightEnd);

      const sxToDx = (sx: number) => (sx / iw) * targetW - targetW / 2;
      const syToDy = (sy: number) => (sy / ih) * targetH - targetH;
      const hipDy = syToDy(hipSy);
      const legTopDy = syToDy(legStartSy) - hipDy;

      const phase = t * bipedRig.freq;
      const stride = Math.sin(phase);
      const lift = Math.abs(stride);
      const stompImpact = bipedRig.heavyStomp ? Math.pow(1 - lift, 4) : 0;
      const stompSide = Math.cos(phase) >= 0 ? 1 : -1;

      const isAnomaly = resolvedKey === 'anomaly';
      const anomalyJitterX =
        isAnomaly && (t * 1.35) % 1 < 0.09 ? Math.sin(t * 78) * 2.0 : 0;
      const bodyBob = -lift * bipedRig.bodyBob;
      const bodyRot = stride * bipedRig.bodyRot;
      const squashX = 1 + stompImpact * 0.07 - lift * 0.03;
      const squashY = 1 - stompImpact * 0.06 + lift * 0.035;
      const shadowScale = 1 + stompImpact * 0.1 - lift * 0.08;

      const shieldCy = 20 - targetH * 0.42;
      const shieldRx = Math.max(20, targetW * 0.54);
      const shieldRy = Math.max(8, targetH * 0.15);

      ctx.save();
      // Ground shadow
      const shadowRx = Math.max(12, targetW * (resolvedKey === 'gravedigger' ? 0.34 : 0.40)) * shadowScale;
      const shadowRy = (bipedRig.heavyStomp ? 7.2 : 5.2) * shadowScale;
      ctx.fillStyle = 'rgba(12, 10, 16, 0.36)';
      ctx.beginPath();
      ctx.ellipse(0, 20, shadowRx, shadowRy, 0, 0, Math.PI * 2);
      ctx.fill();

      // Back half of 3D orbiting shield shards (behind unit)
      drawOrbitingShield('back', shieldCy, shieldRx, shieldRy);

      // Heavy stomp footfall dust puffs
      if (bipedRig.heavyStomp && stompImpact > 0.22) {
        const puffAlpha = Math.min(0.5, (stompImpact - 0.22) * 0.85);
        const spread = (1 - stompImpact) * 10 + 4;
        ctx.fillStyle = `rgba(38, 30, 44, ${puffAlpha.toFixed(3)})`;
        for (let i = -1; i <= 1; i++) {
          const px = stompSide * 9 + i * (6 + spread * 0.42);
          const py = 19 - Math.abs(i) * 1.4 - (1 - stompImpact) * 4;
          const pr = (3.2 - Math.abs(i) * 0.55) * (0.7 + stompImpact * 0.4);
          ctx.beginPath();
          ctx.arc(px, py, pr, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Face walking direction (Armageddon faces left in source art, all others face right)
      const flipBiped = bipedRig.baseFacesLeft ? facingRight : !facingRight;
      if (flipBiped) {
        ctx.scale(-1, 1);
      }

      const drawBiped = (alpha: number, dxOff: number) => {
        ctx.save();
        ctx.globalAlpha *= alpha;
        ctx.translate(anomalyJitterX + dxOff, 20 + bodyBob);
        ctx.scale(squashX, squashY);

        if (bipedRig.elasticWholeBody) {
          // 100% seamless elastic stride wave for compact bodies (zero seams or gaps!)
          ctx.rotate(bodyRot);
          const strips = 12;
          for (let s = 0; s < strips; s++) {
            const f0 = s / strips;
            const f1 = (s + 1) / strips;
            const sy0 = Math.floor(f0 * ih);
            const sy1 = Math.min(ih, Math.ceil(f1 * ih) + 1);
            const sh = Math.max(1, sy1 - sy0);
            const dy0 = -targetH + (sy0 / ih) * targetH;
            const dh = (sh / ih) * targetH;
            // Subtle S-curve elastic sway from head/arms down to stepping feet
            const shearDx = Math.sin(phase - f0 * 1.9) * (1.8 * Math.sin(f0 * Math.PI));
            ctx.drawImage(
              customImg,
              0,
              sy0,
              iw,
              sh,
              -targetW / 2 + shearDx,
              dy0,
              targetW,
              dh
            );
          }
          ctx.restore();
          return;
        }

        // Open-legged seamless rig: generously tucked legs behind an intact upper body (zero cutout holes!)
        // 1. Left leg tucked cleanly under torso
        const lHipX = sxToDx(iw * bipedRig.leftPivot);
        const lAngle = stride * bipedRig.swingRad;
        const lLift = Math.max(0, Math.cos(phase)) * -bipedRig.footLift;
        ctx.save();
        ctx.translate(lHipX, hipDy + lLift);
        ctx.rotate(lAngle);
        ctx.drawImage(
          customImg,
          lStartSx,
          legStartSy,
          Math.max(1, midSx - lStartSx),
          ih - legStartSy,
          sxToDx(lStartSx) - lHipX,
          legTopDy,
          ((midSx - lStartSx) / iw) * targetW,
          ((ih - legStartSy) / ih) * targetH
        );
        ctx.restore();

        // 2. Right leg tucked cleanly under torso (opposite phase)
        const rHipX = sxToDx(iw * bipedRig.rightPivot);
        const rAngle = -stride * bipedRig.swingRad;
        const rLift = Math.max(0, -Math.cos(phase)) * -bipedRig.footLift;
        ctx.save();
        ctx.translate(rHipX, hipDy + rLift);
        ctx.rotate(rAngle);
        ctx.drawImage(
          customImg,
          midSx,
          legStartSy,
          Math.max(1, rEndSx - midSx),
          ih - legStartSy,
          sxToDx(midSx) - rHipX,
          legTopDy,
          ((rEndSx - midSx) / iw) * targetW,
          ((ih - legStartSy) / ih) * targetH
        );
        ctx.restore();

        // 3. Intact upper torso + arms + weapons rocking naturally (zero holes!)
        ctx.save();
        ctx.translate(0, hipDy);
        ctx.rotate(bodyRot);

        // Left outer lower region (e.g. Demon tail, Golem left fist, Warden chain)
        if (lStartSx > 0) {
          ctx.drawImage(
            customImg,
            0,
            hipSy - 3,
            lStartSx,
            ih - (hipSy - 3),
            -targetW / 2,
            -2,
            (lStartSx / iw) * targetW,
            ((ih - (hipSy - 3)) / ih) * targetH
          );
        }

        // Right outer lower region (e.g. Golem right fist, Warden flail, Grave Digger lantern)
        if (rEndSx < iw) {
          ctx.drawImage(
            customImg,
            rEndSx,
            hipSy - 3,
            iw - rEndSx,
            ih - (hipSy - 3),
            sxToDx(rEndSx),
            -2,
            ((iw - rEndSx) / iw) * targetW,
            ((ih - (hipSy - 3)) / ih) * targetH
          );
        }

        // Full intact upper body overlapping leg tops smoothly
        ctx.drawImage(
          customImg,
          0,
          0,
          iw,
          hipSy + 4,
          -targetW / 2,
          -hipDy - targetH,
          targetW,
          ((hipSy + 4) / ih) * targetH
        );
        ctx.restore();
        ctx.restore();
      };

      drawBiped(1, 0);

      // Anomaly: crackling magenta/violet lightning arcs & floating crystal shimmer
      if (isAnomaly) {
        ctx.save();
        ctx.translate(0, 20 + bodyBob);
        const cPulse = 0.55 + Math.sin(t * 7.5) * 0.35;
        ctx.fillStyle = `rgba(232, 121, 249, ${(cPulse * 0.45).toFixed(3)})`;
        ctx.beginPath();
        ctx.ellipse(0, -targetH * 0.86, targetW * 0.42, targetH * 0.16, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = 'rgba(240, 171, 252, 0.88)';
        ctx.lineWidth = 1.6;
        ctx.lineCap = 'round';
        for (let b = 0; b < 2; b++) {
          const seed = Math.floor(t * 14) + b * 7;
          const side = b === 0 ? -1 : 1;
          const bx = side * (targetW * 0.34);
          const by = -targetH * (0.42 + ((seed * 19) % 10) * 0.03);
          ctx.beginPath();
          ctx.moveTo(bx, by);
          ctx.lineTo(bx + side * 4.5, by - 4 + ((seed * 13) % 5));
          ctx.lineTo(bx + side * 1.5, by - 9);
          ctx.lineTo(bx + side * 6.0, by - 13);
          ctx.stroke();
        }
        ctx.restore();
      }

      // Grave Digger: pulsing magenta soul-lantern glow following weapon sway
      if (resolvedKey === 'gravedigger') {
        ctx.save();
        const lGlow = 0.42 + Math.sin(t * 5.2) * 0.22;
        const swayY = Math.sin(phase - 0.45) * 3.5;
        const lx = targetW * 0.2;
        const ly = 20 + bodyBob - targetH * 0.22 + swayY;
        const grad = ctx.createRadialGradient(lx, ly, 2, lx, ly, 16);
        grad.addColorStop(0, `rgba(244, 114, 182, ${lGlow.toFixed(3)})`);
        grad.addColorStop(1, 'rgba(244, 114, 182, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(lx, ly, 16, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Hit-flash overlay
      if (hitFlash) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        drawBiped(0.55, -1.5);
        ctx.fillStyle = 'rgba(248, 113, 113, 0.34)';
        ctx.beginPath();
        ctx.ellipse(0, 20 - targetH * 0.5, targetW * 0.45, targetH * 0.48, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Un-flip before drawing front 3D orbiting shield shards so orbit direction stays consistent
      if (flipBiped) {
        ctx.scale(-1, 1);
      }
      drawOrbitingShield('front', shieldCy, shieldRx, shieldRy);

      ctx.restore();
      return;
    }

    // === SPLIT (1ST STAGE): SEAMLESS ELASTIC SLIDING OOZE (ZERO CUTS, NO BOUNCE) ===
    if (resolvedKey === 'split') {
      const iw = customImg.naturalWidth;
      const ih = customImg.naturalHeight;
      const sPhase = t * 5.2 * animMult;
      const slideStretchX = 1 + Math.sin(sPhase) * 0.065;
      const slideStretchY = 1 - Math.sin(sPhase) * 0.045;
      const slideTilt = Math.sin(sPhase * 0.5) * 0.035;

      ctx.save();
      // Grounded slime shadow (flat, sliding)
      ctx.fillStyle = 'rgba(24, 12, 36, 0.34)';
      ctx.beginPath();
      ctx.ellipse(0, 20, targetW * 0.46 * slideStretchX, 5.5, 0, 0, Math.PI * 2);
      ctx.fill();

      if (!facingRight) ctx.scale(-1, 1);

      const drawSlidingSplit = (alpha: number, dxOff: number) => {
        ctx.save();
        ctx.globalAlpha *= alpha;
        ctx.translate(dxOff, 20);
        ctx.rotate(slideTilt);
        ctx.scale(slideStretchX, slideStretchY);

        // Smooth 12-strip undulating gelatinous slide wave (100% seamless!)
        const strips = 12;
        for (let s = 0; s < strips; s++) {
          const f0 = s / strips;
          const f1 = (s + 1) / strips;
          const sy0 = Math.floor(f0 * ih);
          const sy1 = Math.min(ih, Math.ceil(f1 * ih) + 1);
          const sh = Math.max(1, sy1 - sy0);
          const dy0 = -targetH + (sy0 / ih) * targetH;
          const dh = (sh / ih) * targetH;
          const waveDx = Math.sin(sPhase * 1.15 - f0 * 3.6) * ((1 - f0) * 2.4);
          ctx.drawImage(customImg, 0, sy0, iw, sh, -targetW / 2 + waveDx, dy0, targetW, dh);
        }
        ctx.restore();
      };

      drawSlidingSplit(1, 0);

      if (hitFlash) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        drawSlidingSplit(0.55, -1.5);
        ctx.fillStyle = 'rgba(248, 113, 113, 0.34)';
        ctx.beginPath();
        ctx.ellipse(0, 20 - targetH * 0.5, targetW * 0.45, targetH * 0.48, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      ctx.restore();
      return;
    }

    // === SHADOW: ETHEREAL FLOATING WITH ANIMATED WAVING SMOKY TAIL ===
    if (resolvedKey === 'shadow') {
      const iw = customImg.naturalWidth;
      const ih = customImg.naturalHeight;
      const fPhase = t * 4.2;
      const hopY = -6.5 + Math.sin(fPhase) * 4.0;
      const bodyRot = Math.sin(fPhase * 0.75) * 0.06;
      const shadowScale = 0.72 + Math.sin(fPhase) * 0.12;

      ctx.save();
      // Soft ethereal ground shadow
      ctx.fillStyle = 'rgba(24, 12, 38, 0.26)';
      ctx.beginPath();
      ctx.ellipse(0, 20, Math.max(11, targetW * 0.42) * shadowScale, 4.8 * shadowScale, 0, 0, Math.PI * 2);
      ctx.fill();

      if (!facingRight) ctx.scale(-1, 1);

      // Rising dark-violet mist particles behind tail
      for (let i = 0; i < 4; i++) {
        const mp = (t * 0.85 + i * 0.25) % 1;
        const mx = -4 - mp * 12 + Math.sin(t * 4 + i * 2) * 3.5;
        const my = 12 - mp * targetH * 0.7;
        const mr = (1 - mp) * 3.5 + 1.0;
        ctx.fillStyle = `rgba(88, 28, 135, ${(Math.sin(mp * Math.PI) * 0.42).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(mx, my, mr, 0, Math.PI * 2);
        ctx.fill();
      }

      const drawWavingShadow = (alpha: number, dxOff: number) => {
        ctx.save();
        ctx.globalAlpha *= alpha;
        ctx.translate(dxOff, 20 + hopY);
        ctx.rotate(bodyRot);

        // Upper body (head, chest, claws) above y = 0.52
        const tailStartFrac = 0.52;
        const tailStartSy = Math.round(ih * tailStartFrac);
        ctx.drawImage(
          customImg,
          0,
          0,
          iw,
          tailStartSy + 2,
          -targetW / 2,
          -targetH,
          targetW,
          ((tailStartSy + 2) / ih) * targetH
        );

        // Lower smoky tail: 10 overlapping horizontal strips displaced by a travelling sine wave!
        const strips = 10;
        const remSy = ih - tailStartSy;
        for (let s = 0; s < strips; s++) {
          const f0 = s / strips;
          const f1 = (s + 1) / strips;
          const sy0 = tailStartSy + Math.floor(f0 * remSy);
          const sy1 = Math.min(ih, tailStartSy + Math.ceil(f1 * remSy) + 1);
          const sh = Math.max(1, sy1 - sy0);
          const dy0 = -targetH + (sy0 / ih) * targetH;
          const dh = (sh / ih) * targetH;
          // Amplitude grows smoothly down toward the wispy tail tip
          const waveDx = Math.sin(t * 7.4 - f0 * 4.6) * (f0 * f0 * 8.5 + f0 * 2.2);
          ctx.drawImage(
            customImg,
            0,
            sy0,
            iw,
            sh,
            -targetW / 2 + waveDx,
            dy0,
            targetW,
            dh
          );
        }
        ctx.restore();
      };

      drawWavingShadow(1, 0);

      if (hitFlash) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        drawWavingShadow(0.55, -1.5);
        ctx.fillStyle = 'rgba(248, 113, 113, 0.34)';
        ctx.beginPath();
        ctx.ellipse(0, 20 + hopY - targetH * 0.5, targetW * 0.45, targetH * 0.48, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      ctx.restore();
      return;
    }

    const isInsaneQuick = resolvedKey === 'quick';
    const isInsaneHeavy = resolvedKey === 'heavy';
    const isHeavyStomp = isInsaneHeavy;
    const isSlime = resolvedKey === 'split2' || resolvedKey === 'split3';
    const isNecromancer = resolvedKey === 'necromancer';
    const isFloater = isNecromancer;

    let offsetX = 0;
    let hopY = 0;
    let rot = 0;
    let scaleX = 1;
    let scaleY = 1;
    let shadowScale = 1;
    let stompImpact = 0;
    let stompSide = 1;

    if (isInsaneQuick) {
      // Frantic spider-gallop crawl
      const gPhase = t * 14.5;
      const cosG = Math.cos(gPhase);
      const pounce = Math.max(0, Math.sin(gPhase));
      offsetX = -Math.sin(gPhase) * 2.6;
      hopY = -pounce * 5.2;
      rot = -cosG * 0.11;
      scaleX = 1 + cosG * 0.11;
      scaleY = 1 - cosG * 0.10;
      shadowScale = 1 - pounce * 0.16;
    } else if (isHeavyStomp) {
      // Weighty 2-step stomp with crisp ground-impact squash
      const sPhase = t * 3.6;
      const stride = Math.sin(sPhase);
      const lift = Math.abs(stride);
      stompImpact = Math.pow(1 - lift, 4);
      stompSide = Math.cos(sPhase) >= 0 ? 1 : -1;
      offsetX = stride * 2.0;
      hopY = -lift * 3.0;
      rot = stride * 0.065;
      scaleX = 1 + stompImpact * 0.10;
      scaleY = 1 - stompImpact * 0.09;
      shadowScale = 1 + stompImpact * 0.12 - lift * 0.06;
    } else if (isSlime) {
      // Bouncy gelatinous slime squish
      const bPhase = t * (resolvedKey === 'split3' ? 9.5 : 6.4);
      const bounce = Math.abs(Math.sin(bPhase));
      const squish = Math.cos(bPhase * 2);
      hopY = -bounce * (resolvedKey === 'split3' ? 7.0 : 4.5);
      scaleX = 1 + squish * 0.11;
      scaleY = 1 - squish * 0.10;
      rot = Math.sin(bPhase) * 0.06;
      shadowScale = 1 - bounce * 0.16;
    } else if (isFloater) {
      // Smooth eerie floating glide (Necromancer)
      const fPhase = t * 3.4;
      hopY = -6.0 + Math.sin(fPhase) * 4.2;
      rot = Math.sin(fPhase * 0.75) * 0.045;
      scaleX = 1 + Math.cos(fPhase) * 0.035;
      scaleY = 1 - Math.cos(fPhase) * 0.035;
      shadowScale = 0.72 + Math.sin(fPhase) * 0.12;
    }

    ctx.save();

    // Grounded shadow under unit
    const shadowRx = Math.max(12, targetW * (isInsaneQuick ? 0.36 : 0.40)) * shadowScale;
    const shadowRy = (isHeavyStomp ? 7.2 : isInsaneQuick ? 4.5 : 5.0) * shadowScale;
    ctx.fillStyle = isFloater ? 'rgba(24, 12, 38, 0.28)' : 'rgba(12, 10, 16, 0.36)';
    ctx.beginPath();
    ctx.ellipse(0, 20, shadowRx, shadowRy, 0, 0, Math.PI * 2);
    ctx.fill();

    // Back half of 3D orbiting shield shards
    drawOrbitingShield('back', 20 - targetH * 0.42, Math.max(20, targetW * 0.54), Math.max(8, targetH * 0.15));

    // Heavy footfall dust puffs on stomp impact
    if (isHeavyStomp && stompImpact > 0.22) {
      const puffAlpha = Math.min(0.5, (stompImpact - 0.22) * 0.85);
      const spread = (1 - stompImpact) * 10 + 4;
      ctx.fillStyle = `rgba(34, 28, 36, ${puffAlpha.toFixed(3)})`;
      for (let i = -1; i <= 1; i++) {
        const px = stompSide * 10 + i * (6 + spread * 0.45);
        const py = 19 - Math.abs(i) * 1.5 - (1 - stompImpact) * 4;
        const pr = (3.4 - Math.abs(i) * 0.6) * (0.7 + stompImpact * 0.4);
        ctx.beginPath();
        ctx.arc(px, py, pr, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Directional flip: Insane 'quick' faces left by default; Demon Legion sprites face right by default
    const shouldFlip = isInsaneQuick ? facingRight : !isInsaneHeavy && !facingRight;
    if (shouldFlip) {
      ctx.scale(-1, 1);
    }

    // Trailing ink wisps for Insane Skitterer
    if (isInsaneQuick) {
      ctx.save();
      ctx.strokeStyle = 'rgba(20, 16, 26, 0.36)';
      ctx.lineCap = 'round';
      for (let i = 0; i < 3; i++) {
        const wispPhase = (t * 7 + i * 0.33) % 1;
        const wx = 12 + wispPhase * 16;
        const wy = 4 + i * 5 + Math.sin(t * 18 + i * 2) * 2;
        ctx.globalAlpha = (1 - wispPhase) * 0.5;
        ctx.lineWidth = 2.2 - i * 0.4;
        ctx.beginPath();
        ctx.moveTo(wx, wy);
        ctx.lineTo(wx + (8 + (1 - wispPhase) * 5), wy - 1.5);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Anchor at feet (y = 20)
    ctx.translate(offsetX, 20 + hopY);
    ctx.rotate(rot);
    ctx.scale(scaleX, scaleY);

    ctx.drawImage(customImg, -targetW / 2, -targetH, targetW, targetH);

    // Necromancer: pulsing crimson soul-orb aura at staff tip + rising soul wisps
    if (isNecromancer) {
      ctx.save();
      const orbX = targetW * 0.32;
      const orbY = -targetH * 0.84;
      const pulse = 0.45 + Math.sin(t * 5.8) * 0.25;
      const orbGrad = ctx.createRadialGradient(orbX, orbY, 1, orbX, orbY, 13);
      orbGrad.addColorStop(0, `rgba(248, 113, 113, ${pulse.toFixed(3)})`);
      orbGrad.addColorStop(1, 'rgba(220, 38, 38, 0)');
      ctx.fillStyle = orbGrad;
      ctx.beginPath();
      ctx.arc(orbX, orbY, 13, 0, Math.PI * 2);
      ctx.fill();

      for (let i = 0; i < 3; i++) {
        const wp = (t * 0.9 + i * 0.33) % 1;
        const wx = -targetW * 0.2 + Math.sin(t * 3.5 + i * 2.1) * 9;
        const wy = -targetH * (0.25 + wp * 0.65);
        ctx.fillStyle = `rgba(244, 63, 94, ${(Math.sin(wp * Math.PI) * 0.55).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(wx, wy, (1 - wp) * 2.2 + 0.7, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // Hit-flash overlay
    if (hitFlash) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.58;
      ctx.drawImage(customImg, -targetW / 2 - 1.5, -targetH, targetW, targetH);
      ctx.fillStyle = 'rgba(248, 113, 113, 0.34)';
      ctx.beginPath();
      ctx.ellipse(0, -targetH * 0.5, targetW * 0.45, targetH * 0.48, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    ctx.restore();

    // Front half of 3D orbiting shield shards
    drawOrbitingShield('front', 20 - targetH * 0.42, Math.max(20, targetW * 0.54), Math.max(8, targetH * 0.15));
    return;
  }

  const isBoss = trait === 'boss';
  const r = isBoss ? 22 : trait === 'heavy' ? 16 : trait === 'quick' ? 11.5 : 13.5;

  // Per-trait lively squash-and-stretch march animation
  const speedFreq = trait === 'quick' ? 0.018 : trait === 'heavy' || isBoss ? 0.007 : 0.011;
  const wave = Math.sin(timeMs * speedFreq);
  const scaleX = 1 + wave * (trait === 'split' ? 0.08 : 0.045);
  const scaleY = 1 - wave * (trait === 'split' ? 0.08 : 0.045);

  ctx.save();

  // Soft shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.34)';
  ctx.beginPath();
  ctx.ellipse(0, r + 2, r * 0.92 * scaleX, r * 0.34, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.scale(scaleX, scaleY);

  if (trait === 'boxed') {
    // Cursed Mimic Crate rattling with glowing red eyes & fangs
    const rattle = Math.sin(timeMs * 0.016) * 0.06;
    ctx.rotate(rattle);
    ctx.fillStyle = hitFlash ? '#ffffff' : '#92400e';
    ctx.strokeStyle = '#1c0f05';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.roundRect(-r, -r, r * 2, r * 2, 4);
    ctx.fill();
    ctx.stroke();

    if (!hitFlash) {
      ctx.fillStyle = '#b45309';
      ctx.fillRect(-r + 3, -r + 3, r * 2 - 6, r * 2 - 6);
      // Iron corner studs
      ctx.fillStyle = '#3f3f46';
      for (const sx of [-r + 3, r - 6]) {
        for (const sy of [-r + 3, r - 6]) {
          ctx.fillRect(sx, sy, 3, 3);
        }
      }
      // Dark chomping slit
      const jawOpen = 6 + Math.abs(wave) * 2.5;
      ctx.fillStyle = '#09090b';
      ctx.fillRect(-r + 3.5, -jawOpen / 2, r * 2 - 7, jawOpen);
      // Glowing evil red eyes
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.arc(-4.5, -0.5, 2.2, 0, Math.PI * 2);
      ctx.arc(4.5, -0.5, 2.2, 0, Math.PI * 2);
      ctx.fill();
      // Tiny white fangs
      ctx.fillStyle = '#f4f4f5';
      ctx.beginPath();
      ctx.moveTo(-7, -jawOpen / 2);
      ctx.lineTo(-5, -jawOpen / 2 + 3);
      ctx.lineTo(-3, -jawOpen / 2);
      ctx.moveTo(3, -jawOpen / 2);
      ctx.lineTo(5, -jawOpen / 2 + 3);
      ctx.lineTo(7, -jawOpen / 2);
      ctx.fill();
    }
  } else if (trait === 'boss') {
    // Terrifying Crimson Overlord with pulsing dark aura, demon horns & golden crown
    const pulse = 1 + Math.sin(timeMs * 0.008) * 0.09;
    ctx.strokeStyle = 'rgba(220, 38, 38, 0.55)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, (r + 6) * pulse, 0, Math.PI * 2);
    ctx.stroke();

    // Curved black demon horns
    ctx.fillStyle = '#18181b';
    ctx.strokeStyle = '#09090b';
    ctx.lineWidth = 2;
    for (const dir of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(dir * 12, -r + 5);
      ctx.quadraticCurveTo(dir * 27, -r - 2, dir * 23, -r - 15);
      ctx.quadraticCurveTo(dir * 18, -r - 5, dir * 8, -r + 1);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // Armored crimson body
    const grad = ctx.createRadialGradient(-5, -6, 3, 0, 0, r);
    grad.addColorStop(0, hitFlash ? '#ffffff' : '#ef4444');
    grad.addColorStop(1, hitFlash ? '#ffffff' : '#7f1d1d');
    ctx.fillStyle = grad;
    ctx.strokeStyle = '#18181b';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.roundRect(-r, -r + 2, r * 2, r * 2 - 2, 10);
    ctx.fill();
    ctx.stroke();

    // Jagged Golden Crown
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.moveTo(-11, -r + 3);
    ctx.lineTo(-13, -r - 8);
    ctx.lineTo(-5, -r - 2);
    ctx.lineTo(0, -r - 12);
    ctx.lineTo(5, -r - 2);
    ctx.lineTo(13, -r - 8);
    ctx.lineTo(11, -r + 3);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Dark visor + furious slanted glowing gold eyes
    ctx.fillStyle = '#09090b';
    ctx.beginPath();
    ctx.roundRect(-14, -7, 28, 10, 4);
    ctx.fill();
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.moveTo(-11, -5);
    ctx.lineTo(-3, -2);
    ctx.lineTo(-10, 0.5);
    ctx.closePath();
    ctx.moveTo(11, -5);
    ctx.lineTo(3, -2);
    ctx.lineTo(10, 0.5);
    ctx.closePath();
    ctx.fill();

    // Wicked fanged grin
    ctx.fillStyle = '#09090b';
    ctx.beginPath();
    ctx.roundRect(-10, 6, 20, 6, 2);
    ctx.fill();
    ctx.fillStyle = '#f4f4f5';
    for (const fx of [-7, -2, 3, 7]) {
      ctx.beginPath();
      ctx.moveTo(fx - 1.5, 6);
      ctx.lineTo(fx, 10);
      ctx.lineTo(fx + 1.5, 6);
      ctx.fill();
    }
  } else if (trait === 'necromancer') {
    // Floating Dark Lich with billowing hood & twin orbiting arcane flames
    const floatY = Math.sin(timeMs * 0.006) * 2.5;
    ctx.translate(0, floatY);

    const grad = ctx.createLinearGradient(0, -r, 0, r);
    grad.addColorStop(0, hitFlash ? '#ffffff' : '#7e22ce');
    grad.addColorStop(1, hitFlash ? '#ffffff' : '#2e1065');
    ctx.fillStyle = grad;
    ctx.strokeStyle = '#09090b';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(0, -r - 4);
    ctx.quadraticCurveTo(r + 3, -2, r, r + 1);
    ctx.lineTo(r * 0.4, r - 3);
    ctx.lineTo(0, r + 2);
    ctx.lineTo(-r * 0.4, r - 3);
    ctx.lineTo(-r, r + 1);
    ctx.quadraticCurveTo(-r - 3, -2, 0, -r - 4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Pitch-black hood face + sinister glowing magenta-red eyes
    ctx.fillStyle = '#09090b';
    ctx.beginPath();
    ctx.ellipse(0, -2, 8, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f0abfc';
    ctx.beginPath();
    ctx.moveTo(-5.5, -4);
    ctx.lineTo(-1.2, -2);
    ctx.lineTo(-5, -0.5);
    ctx.closePath();
    ctx.moveTo(5.5, -4);
    ctx.lineTo(1.2, -2);
    ctx.lineTo(5, -0.5);
    ctx.closePath();
    ctx.fill();

    // Twin orbiting arcane orbs
    for (let i = 0; i < 2; i++) {
      const a = timeMs * 0.006 + i * Math.PI;
      const orbX = Math.cos(a) * (r + 4);
      const orbY = Math.sin(a) * 5 - 3;
      ctx.fillStyle = '#e879f9';
      ctx.beginPath();
      ctx.arc(orbX, orbY, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (trait === 'heavy') {
    // Spiked Iron Juggernaut with glowing molten visor
    const grad = ctx.createLinearGradient(-r, -r, r, r);
    grad.addColorStop(0, hitFlash ? '#ffffff' : '#64748b');
    grad.addColorStop(1, hitFlash ? '#ffffff' : '#1e293b');
    ctx.fillStyle = grad;
    ctx.strokeStyle = '#09090b';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.roundRect(-r, -r, r * 2, r * 2, 6);
    ctx.fill();
    ctx.stroke();

    // Shoulder spikes
    ctx.fillStyle = '#cbd5e1';
    for (const dir of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(dir * (r - 2), -r + 4);
      ctx.lineTo(dir * (r + 5), -r - 3);
      ctx.lineTo(dir * (r - 6), -r);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // Angry glowing orange visor slit
    ctx.fillStyle = '#09090b';
    ctx.beginPath();
    ctx.roundRect(-11, -6, 22, 7, 2.5);
    ctx.fill();
    ctx.fillStyle = '#f97316';
    ctx.beginPath();
    ctx.moveTo(-9, -4.5);
    ctx.lineTo(-2, -2);
    ctx.lineTo(-8, -0.5);
    ctx.closePath();
    ctx.moveTo(9, -4.5);
    ctx.lineTo(2, -2);
    ctx.lineTo(8, -0.5);
    ctx.closePath();
    ctx.fill();
  } else if (trait === 'split') {
    // Wicked pulsing Twin-Core Parasite
    const sep = 4 + Math.sin(timeMs * 0.012) * 1.4;
    const grad = ctx.createRadialGradient(-3, -4, 2, 0, 0, r);
    grad.addColorStop(0, hitFlash ? '#ffffff' : '#f472b6');
    grad.addColorStop(1, hitFlash ? '#ffffff' : '#9d174d');
    ctx.fillStyle = grad;
    ctx.strokeStyle = '#3b0722';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(-sep, 0, r * 0.72, r * 0.86, 0, 0, Math.PI * 2);
    ctx.ellipse(sep, 0, r * 0.72, r * 0.86, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Sinister yellow-red eyes on both lobes
    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.arc(-sep - 1, -2, 2.5, 0, Math.PI * 2);
    ctx.arc(sep + 1, -2, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#09090b';
    ctx.beginPath();
    ctx.arc(-sep - 1, -2, 1.2, 0, Math.PI * 2);
    ctx.arc(sep + 1, -2, 1.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (trait === 'quick') {
    // Flapping crimson-amber Demon Imp
    const flap = Math.sin(timeMs * 0.025) * 6;
    ctx.fillStyle = '#9a3412';
    ctx.strokeStyle = '#18181b';
    ctx.lineWidth = 1.6;
    for (const dir of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(dir * 6, -2);
      ctx.lineTo(dir * 18, -9 + flap);
      ctx.lineTo(dir * 14, 3 + flap * 0.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    const grad = ctx.createRadialGradient(-2, -3, 2, 0, 0, r);
    grad.addColorStop(0, hitFlash ? '#ffffff' : '#fde047');
    grad.addColorStop(1, hitFlash ? '#ffffff' : '#d97706');
    ctx.fillStyle = grad;
    ctx.strokeStyle = '#451a03';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Sharp glowing red eyes
    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    ctx.moveTo(-6, -3.5);
    ctx.lineTo(-1.5, -1);
    ctx.lineTo(-5.5, 0.5);
    ctx.closePath();
    ctx.moveTo(6, -3.5);
    ctx.lineTo(1.5, -1);
    ctx.lineTo(5.5, 0.5);
    ctx.closePath();
    ctx.fill();
  } else if (trait === 'shadow') {
    // Stealthy Shadow Phantom with jagged spectral cloak & glowing violet-red eyes
    const drift = Math.sin(timeMs * 0.012) * 2;
    const grad = ctx.createRadialGradient(-2, -4, 2, 0, 0, r + 2);
    grad.addColorStop(0, hitFlash ? '#ffffff' : '#6366f1');
    grad.addColorStop(1, hitFlash ? '#ffffff' : '#1e1b4b');
    ctx.fillStyle = grad;
    ctx.strokeStyle = '#09090b';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, -2, r * 0.92, Math.PI, 0);
    ctx.lineTo(r * 0.92, r * 0.75 + drift * 0.4);
    ctx.lineTo(r * 0.4, r * 0.4);
    ctx.lineTo(0, r * 0.9 - drift * 0.4);
    ctx.lineTo(-r * 0.4, r * 0.4);
    ctx.lineTo(-r * 0.92, r * 0.75 + drift * 0.4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Glowing stealth eyes
    ctx.fillStyle = '#f43f5e';
    ctx.beginPath();
    ctx.moveTo(-6.5, -4);
    ctx.lineTo(-1.5, -1.5);
    ctx.lineTo(-6, 0);
    ctx.closePath();
    ctx.moveTo(6.5, -4);
    ctx.lineTo(1.5, -1.5);
    ctx.lineTo(6, 0);
    ctx.closePath();
    ctx.fill();
  } else {
    // Normal (Horned Evil Goblin-Slime) & Shield (Horned Cyber-Knight)
    const palette =
      trait === 'shield'
        ? ['#22d3ee', '#0e7490', '#083344']
        : ['#4ade80', '#15803d', '#052e16'];

    // Little dark demon horns
    ctx.fillStyle = '#18181b';
    for (const dir of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(dir * 5, -r + 3);
      ctx.lineTo(dir * 11, -r - 5);
      ctx.lineTo(dir * 10, -r + 4);
      ctx.closePath();
      ctx.fill();
    }

    const grad = ctx.createRadialGradient(-3, -4, 2, 0, 0, r);
    grad.addColorStop(0, hitFlash ? '#ffffff' : palette[0]);
    grad.addColorStop(1, hitFlash ? '#ffffff' : palette[1]);
    ctx.fillStyle = grad;
    ctx.strokeStyle = palette[2];
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Angry slanted eyes
    ctx.fillStyle = '#09090b';
    ctx.beginPath();
    ctx.arc(-4.2, -1.5, 2.4, 0, Math.PI * 2);
    ctx.arc(4.2, -1.5, 2.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.arc(-4.2, -1.5, 1.1, 0, Math.PI * 2);
    ctx.arc(4.2, -1.5, 1.1, 0, Math.PI * 2);
    ctx.fill();

    // Furious angled eyebrows
    ctx.strokeStyle = '#09090b';
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-7.5, -5.5);
    ctx.lineTo(-1.8, -3.2);
    ctx.moveTo(7.5, -5.5);
    ctx.lineTo(1.8, -3.2);
    ctx.stroke();

    // Wicked little fanged mouth
    ctx.strokeStyle = '#09090b';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-4.5, 4.5);
    ctx.quadraticCurveTo(0, 2.2, 4.5, 4.5);
    ctx.stroke();
  }

  // Translucent pulsing yellow holographic shield bubble for Shield / Boss with active shield
  if (hasShield) {
    const shPulse = 1 + Math.sin(timeMs * 0.009) * 0.04;
    ctx.strokeStyle = '#facc15';
    ctx.fillStyle = 'rgba(250, 204, 21, 0.16)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(0, 0, (r + 4.5) * shPulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore();
}

/**
 * Dramatic enemy death animation:
 * 1) Knockback recoil + crimson/white hit-flash collapse of the exact defeated sprite
 * 2) Expanding grounded shockwave ring + rising dark smoke puffs
 * 3) Unit-specific debris (slime splats, slate-rock chunks, magma embers, or arcane shards)
 * 4) Rising glowing soul wisp (plus dramatic crimson-gold soul pillar for Bosses)
 */
export function drawEnemyDeath(
  ctx: CanvasRenderingContext2D,
  trait: EnemyTrait,
  color: string,
  progress: number, // 0..1
  spriteKey?: string,
  facingRight: boolean = true,
  isBossOverride?: boolean
): void {
  const t = Math.max(0, Math.min(1, progress));
  const isBoss = isBossOverride ?? trait === 'boss';
  const targetH = getEnemySpriteHeight(trait, spriteKey);
  const blastY = 20 - targetH * 0.45;
  const blastR = isBoss ? 68 : Math.max(24, targetH * 0.68);

  if (isBoss) {
    // === DISTINCT 3-PHASE BOSS DEATH ANIMATION ===
    // Phase 1 (0..0.44): Violent tremor, crimson/white destabilization flashes, & 4 crackling mini-blasts
    if (t < 0.44) {
      const p1 = t / 0.44;
      const shakeAmp = 2.5 + p1 * 7.5;
      const shakeX = Math.sin(t * 115) * shakeAmp;
      const shakeY = Math.cos(t * 92) * (shakeAmp * 0.45);
      const scaleJitter = 1 + Math.sin(t * 45) * 0.06 + p1 * 0.14;

      ctx.save();
      ctx.globalAlpha = 1 - Math.max(0, (p1 - 0.78) / 0.22) * 0.35;
      ctx.translate(shakeX, 20 + shakeY);
      ctx.scale(scaleJitter, scaleJitter);
      ctx.translate(0, -20);
      drawEnemyUnit(ctx, trait, Math.floor(t * 28) % 2 === 0, false, 0, facingRight, spriteKey);
      ctx.restore();

      // Glowing crimson-gold overload aura around the boss
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const auraGrad = ctx.createRadialGradient(shakeX, blastY + shakeY, 4, shakeX, blastY + shakeY, blastR * (0.45 + p1 * 0.45));
      auraGrad.addColorStop(0, `rgba(250, 204, 21, ${(0.25 + p1 * 0.4).toFixed(3)})`);
      auraGrad.addColorStop(0.55, `rgba(244, 63, 94, ${(0.22 + p1 * 0.3).toFixed(3)})`);
      auraGrad.addColorStop(1, 'rgba(244, 63, 94, 0)');
      ctx.fillStyle = auraGrad;
      ctx.beginPath();
      ctx.arc(shakeX, blastY + shakeY, blastR * (0.45 + p1 * 0.45), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // 4 staggered crackling mini-explosions across the boss body
      const miniBlasts = [
        { start: 0.08, ox: -16, oy: -12, col: '#fb7185' },
        { start: 0.17, ox: 18, oy: -4, col: '#facc15' },
        { start: 0.26, ox: -10, oy: 10, col: '#fb923c' },
        { start: 0.34, ox: 14, oy: -16, col: '#fef08a' },
      ];
      for (const mb of miniBlasts) {
        if (t >= mb.start && t < mb.start + 0.14) {
          const mt = (t - mb.start) / 0.14;
          const mx = shakeX + mb.ox;
          const my = blastY + shakeY + mb.oy;
          ctx.save();
          ctx.globalAlpha = 1 - mt;
          ctx.strokeStyle = mb.col;
          ctx.lineWidth = 2.6 * (1 - mt * 0.5);
          ctx.beginPath();
          ctx.arc(mx, my, 8 + mt * 22, 0, Math.PI * 2);
          ctx.stroke();

          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(mx, my, Math.max(1, (1 - mt) * 10), 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }
    }

    // Phase 2 (0.42..1.0): Implosion flash -> Mega Crimson-Gold Nova, Double Shockwave & Rising Soul Pillar
    if (t >= 0.42) {
      const et = (t - 0.42) / 0.58; // 0..1
      const fade = Math.max(0, 1 - et * et);

      // Brief blinding white-gold core flash (et < 0.16)
      if (et < 0.16) {
        const ft = et / 0.16;
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = 1 - ft * 0.4;
        ctx.fillStyle = '#fffbeb';
        ctx.beginPath();
        ctx.arc(0, blastY, (1 - ft * 0.3) * 34 + ft * 26, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Double grounded shockwave rings (outer gold + inner crimson)
      ctx.save();
      const ringR1 = blastR * (0.3 + Math.pow(et, 0.55) * 1.45);
      ctx.strokeStyle = '#facc15';
      ctx.globalAlpha = (1 - et) * 0.9;
      ctx.lineWidth = 4.6 * (1 - et * 0.5);
      ctx.beginPath();
      ctx.ellipse(0, 18, ringR1, ringR1 * 0.38, 0, 0, Math.PI * 2);
      ctx.stroke();

      if (et > 0.08) {
        const et2 = (et - 0.08) / 0.92;
        const ringR2 = blastR * (0.2 + Math.pow(et2, 0.6) * 1.25);
        ctx.strokeStyle = '#f43f5e';
        ctx.globalAlpha = (1 - et2) * 0.85;
        ctx.lineWidth = 3.2 * (1 - et2 * 0.5);
        ctx.beginPath();
        ctx.ellipse(0, 18, ringR2, ringR2 * 0.36, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();

      // Towering crimson-gold soul pillar
      if (et < 0.85) {
        const pAlpha = Math.sin((et / 0.85) * Math.PI) * 0.78;
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const pillarW = (1 - et * 0.45) * 52;
        const pillarH = 125 + et * 95;
        const grad = ctx.createLinearGradient(0, 20, 0, 20 - pillarH);
        grad.addColorStop(0, `rgba(244, 63, 94, ${pAlpha.toFixed(3)})`);
        grad.addColorStop(0.45, `rgba(250, 204, 21, ${(pAlpha * 0.85).toFixed(3)})`);
        grad.addColorStop(1, 'rgba(250, 204, 21, 0)');
        ctx.fillStyle = grad;
        ctx.fillRect(-pillarW / 2, 20 - pillarH, pillarW, pillarH);
        ctx.restore();
      }

      // Rotating 12-spike golden-crimson star burst
      if (et < 0.58) {
        const bt = et / 0.58;
        const burstAlpha = Math.max(0, 1 - bt * bt);
        const burstScale = 0.45 + Math.sin(Math.min(1, bt * 1.45) * (Math.PI / 2)) * 0.95;
        const spikes = 12;

        const drawStar = (scale: number, fill: string, stroke?: string) => {
          ctx.beginPath();
          for (let k = 0; k < spikes * 2; k++) {
            const ang = (k * Math.PI) / spikes + bt * 0.45;
            const rad = (k % 2 === 0 ? 1.0 : 0.46) * blastR * burstScale * scale;
            const px = Math.cos(ang) * rad;
            const py = blastY + Math.sin(ang) * rad;
            if (k === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.closePath();
          ctx.fillStyle = fill;
          ctx.fill();
          if (stroke) {
            ctx.strokeStyle = stroke;
            ctx.lineWidth = 2.6;
            ctx.lineJoin = 'round';
            ctx.stroke();
          }
        };

        ctx.save();
        ctx.globalAlpha = burstAlpha;
        drawStar(1.0, '#f43f5e', '#2b1b24');
        drawStar(0.76, '#f97316');
        drawStar(0.5, '#facc15');
        drawStar(0.28, '#fffbeb');
        ctx.restore();
      }

      // Billowing dark & ember smoke clouds
      ctx.save();
      const smokeCount = 14;
      for (let i = 0; i < smokeCount; i++) {
        const a = (i / smokeCount) * Math.PI * 2 + 0.25;
        const dist = blastR * (0.2 + Math.pow(et, 0.65) * 1.1);
        const sx = Math.cos(a) * dist;
        const sy = blastY + Math.sin(a) * dist * 0.72 - et * 28;
        const sr = 16 * (0.55 + et * 0.8) * (1 - et * 0.45);
        ctx.fillStyle =
          i % 2 === 0
            ? `rgba(228, 228, 231, ${(fade * 0.42).toFixed(3)})`
            : `rgba(63, 63, 70, ${(fade * 0.55).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(sx, sy, Math.max(1.2, sr), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // Phase 3 (et >= 0.12): Ascending Boss Soul Orb + 36 Swirling Golden/Crimson Embers
      if (et >= 0.12) {
        const st = (et - 0.12) / 0.88;
        const soulY = blastY - 12 - st * 82;
        const soulAlpha = Math.sin(st * Math.PI) * 0.95;

        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = soulAlpha;
        const soulGrad = ctx.createRadialGradient(0, soulY, 2, 0, soulY, 22);
        soulGrad.addColorStop(0, '#fffbeb');
        soulGrad.addColorStop(0.4, '#facc15');
        soulGrad.addColorStop(0.75, '#f43f5e');
        soulGrad.addColorStop(1, 'rgba(244, 63, 94, 0)');
        ctx.fillStyle = soulGrad;
        ctx.beginPath();
        ctx.arc(0, soulY, 22, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      ctx.save();
      const particleCount = 36;
      for (let i = 0; i < particleCount; i++) {
        const seed = (i * 137.5 * Math.PI) / 180;
        const speed = 78 * (0.45 + (i % 6) * 0.14);
        const vx = Math.cos(seed) * speed;
        const vy0 = Math.sin(seed) * speed * 0.65 - 48;
        const swirl = Math.sin(et * 7 + i) * 5 * et;
        const px = vx * et + swirl;
        const py = blastY + vy0 * et + 0.5 * 36 * et * et - et * 22;
        ctx.globalAlpha = Math.max(0, 1 - Math.pow(et, 1.35));

        if (i % 3 === 0) {
          ctx.fillStyle = '#facc15';
          ctx.beginPath();
          ctx.arc(px, py, Math.max(0.9, 5.0 * (1 - et * 0.5)), 0, Math.PI * 2);
          ctx.fill();
        } else if (i % 3 === 1) {
          ctx.fillStyle = '#fb7185';
          ctx.beginPath();
          ctx.arc(px, py, Math.max(0.8, 4.2 * (1 - et * 0.5)), 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillStyle = color;
          ctx.beginPath();
          ctx.arc(px, py, Math.max(0.7, 3.6 * (1 - et * 0.55)), 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
    }
    return;
  }

  // 1. Brief white-hot destabilizing swell (0..0.18) right before popping into an explosion
  if (t < 0.2) {
    const sw = t / 0.2;
    const swellScale = 1 + sw * 0.28;
    ctx.save();
    ctx.globalAlpha = 1 - sw * 0.35;
    ctx.translate(0, 20);
    ctx.scale(swellScale, swellScale);
    ctx.translate(0, -20);
    drawEnemyUnit(ctx, trait, true, false, 0, facingRight, spriteKey);
    ctx.restore();
  }

  // 2. Main Explosion Phase (0.08..1.0)
  if (t >= 0.08) {
    const et = (t - 0.08) / 0.92; // 0..1
    const fade = Math.max(0, 1 - et * et);

    // 2a. Grounded double shockwave rings on the road
    ctx.save();
    const ringR = blastR * (0.35 + Math.pow(et, 0.6) * 1.15);
    ctx.strokeStyle = isBoss ? '#facc15' : '#fb923c';
    ctx.globalAlpha = (1 - et) * 0.85;
    ctx.lineWidth = isBoss ? 4.2 : 2.6;
    ctx.beginPath();
    ctx.ellipse(0, 18, ringR, ringR * 0.38, 0, 0, Math.PI * 2);
    ctx.stroke();

    if (et < 0.65) {
      const innerT = et / 0.65;
      ctx.strokeStyle = '#ffffff';
      ctx.globalAlpha = (1 - innerT) * 0.75;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(0, blastY, blastR * (0.2 + innerT * 0.95), 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();

    // 2b. Boss mega-explosion rising crimson-gold blast pillar
    if (isBoss && et < 0.85) {
      const pAlpha = Math.sin((et / 0.85) * Math.PI) * 0.72;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const pillarW = (1 - et * 0.4) * 42;
      const pillarH = 100 + et * 65;
      const grad = ctx.createLinearGradient(0, 20, 0, 20 - pillarH);
      grad.addColorStop(0, `rgba(244, 63, 94, ${pAlpha.toFixed(3)})`);
      grad.addColorStop(0.5, `rgba(250, 204, 21, ${(pAlpha * 0.8).toFixed(3)})`);
      grad.addColorStop(1, 'rgba(250, 204, 21, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(-pillarW / 2, 20 - pillarH, pillarW, pillarH);
      ctx.restore();
    }

    // 2c. Soft billowing dust clouds expanding outward as the enemy dissolves
    ctx.save();
    const smokeCount = isBoss ? 12 : 8;
    for (let i = 0; i < smokeCount; i++) {
      const a = (i / smokeCount) * Math.PI * 2 + 0.35;
      const dist = blastR * (0.18 + Math.pow(et, 0.65) * 0.95);
      const sx = Math.cos(a) * dist;
      const sy = blastY + Math.sin(a) * dist * 0.72 - et * 20;
      const sr = (isBoss ? 15 : 10) * (0.5 + et * 0.75) * (1 - et * 0.45);
      ctx.fillStyle =
        i % 2 === 0
          ? `rgba(228, 228, 231, ${(fade * 0.45).toFixed(3)})`
          : `rgba(63, 63, 70, ${(fade * 0.52).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(sx, sy, Math.max(1.2, sr), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // 2d. Boss-only fiery burst (regular enemies dissolve purely into dust & particles)
    if (isBoss && et < 0.68) {
      const bt = et / 0.68;
      const burstAlpha = Math.max(0, 1 - bt * bt);
      const burstScale = 0.45 + Math.sin(Math.min(1, bt * 1.45) * (Math.PI / 2)) * 0.82;
      const spikes = 12;

      const drawStar = (scale: number, fill: string, stroke?: string) => {
        ctx.beginPath();
        for (let k = 0; k < spikes * 2; k++) {
          const ang = (k * Math.PI) / spikes + bt * 0.35;
          const rad = (k % 2 === 0 ? 1.0 : 0.48) * blastR * burstScale * scale;
          const px = Math.cos(ang) * rad;
          const py = blastY + Math.sin(ang) * rad;
          if (k === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fillStyle = fill;
        ctx.fill();
        if (stroke) {
          ctx.strokeStyle = stroke;
          ctx.lineWidth = 2.6;
          ctx.lineJoin = 'round';
          ctx.stroke();
        }
      };

      ctx.save();
      ctx.globalAlpha = burstAlpha;
      drawStar(1.0, '#f97316', '#2b1b24');
      drawStar(0.74, '#facc15');
      drawStar(0.44, '#fffbeb');
      ctx.restore();
    }

    // 2e. Swirling enemy-colored dust motes, drifting ash particles & sparkles rising away
    ctx.save();
    const particleCount = isBoss ? 28 : 18;
    for (let i = 0; i < particleCount; i++) {
      const seed = (i * 137.5 * Math.PI) / 180;
      const speed = (isBoss ? 68 : 44) * (0.45 + (i % 5) * 0.16);
      const vx = Math.cos(seed) * speed;
      const vy0 = Math.sin(seed) * speed * 0.7 - (isBoss ? 38 : 26);
      const swirl = Math.sin(et * 6 + i) * 4 * et;
      const px = vx * et + swirl;
      const py = blastY + vy0 * et + 0.5 * 45 * et * et - et * 14;
      ctx.globalAlpha = Math.max(0, 1 - Math.pow(et, 1.35));

      if (i % 3 === 0) {
        // Soft enemy-colored dust speck
        const r = (isBoss ? 5.2 : 3.6) * (1 - et * 0.55);
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(px, py, Math.max(0.8, r), 0, Math.PI * 2);
        ctx.fill();
      } else if (i % 3 === 1) {
        // Pale ash / dust puff mote
        const r = (isBoss ? 4.2 : 2.8) * (1 - et * 0.5);
        ctx.fillStyle = '#e4e4e7';
        ctx.beginPath();
        ctx.arc(px, py, Math.max(0.7, r), 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Tiny glowing disintegration wisp
        const r = (isBoss ? 3.2 : 2.1) * (1 - et * 0.6);
        ctx.fillStyle = isBoss ? '#facc15' : '#fde68a';
        ctx.beginPath();
        ctx.arc(px, py, Math.max(0.6, r), 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }
}
