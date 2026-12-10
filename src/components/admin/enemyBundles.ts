import { EnemyConfig } from '../../types/game';

export type EnemyBundleId = 'gnarling' | 'blob' | 'cryptid' | 'secret';
export type EnemySortMode = 'default' | 'hp' | 'speed' | 'both';
export type SortDirection = 'asc' | 'desc';

export interface EnemyBundleMeta {
  id: EnemyBundleId;
  label: string;
  shortLabel: string;
  badgeClass: string;
}

export const ENEMY_BUNDLES: EnemyBundleMeta[] = [
  {
    id: 'gnarling',
    label: 'Gnarling Bundle',
    shortLabel: 'Gnarling',
    badgeClass: 'bg-emerald-600/90 text-white border-emerald-400/40',
  },
  {
    id: 'blob',
    label: 'Blob Bundle',
    shortLabel: 'Blob',
    badgeClass: 'bg-lime-600/90 text-white border-lime-400/40',
  },
  {
    id: 'cryptid',
    label: 'Cryptid Bundle',
    shortLabel: 'Cryptid',
    badgeClass: 'bg-purple-700/90 text-purple-100 border-purple-400/40',
  },
  {
    id: 'secret',
    label: 'Secret Bundle',
    shortLabel: 'Secret',
    badgeClass: 'bg-rose-900/95 text-rose-200 border-rose-500/40',
  },
];

const SECRET_NAMES = new Set(['the locust', 'the skitterer', 'the husk']);
const BLOB_NAMES = new Set([
  'blob',
  'fast blob',
  'walker',
  'splitting blob',
  'mini blob',
  'box blob',
  'summoner blob',
  'shield blob',
  'fat blob',
  'slender blob',
  'miniboss sludge',
  'boss blob',
]);
const GNARLING_NAMES = new Set([
  'chomper',
  'skull imp',
  'skull brute',
  'skull summoner',
  'wrath',
  'stalker',
  'rusher',
  'stealth',
  'spiked grub',
  'cyclops brute',
  'gloom mosquito',
  'dread wasp',
  'mini wasp',
  'shadow bat',
  'acid demon',
  'winged cyclops',
]);

export function getEnemyBundleId(enemy: EnemyConfig): EnemyBundleId {
  const lowerName = enemy.name.trim().toLowerCase();
  if (enemy.modeTag === 'insane' || SECRET_NAMES.has(lowerName) || enemy.id.startsWith('enemy-insane-')) {
    return 'secret';
  }
  if (enemy.spriteKey?.startsWith('blob_') || BLOB_NAMES.has(lowerName)) {
    return 'blob';
  }
  if (
    GNARLING_NAMES.has(lowerName) ||
    enemy.spriteKey === 'mini_wasp' ||
    /^enemy-m\d+/.test(enemy.id)
  ) {
    return 'gnarling';
  }
  return 'cryptid';
}

export function getEnemyBundleMeta(enemy: EnemyConfig): EnemyBundleMeta {
  const id = getEnemyBundleId(enemy);
  return ENEMY_BUNDLES.find((b) => b.id === id) ?? ENEMY_BUNDLES[0];
}

export function sortEnemies(
  enemies: EnemyConfig[],
  mode: EnemySortMode,
  direction: SortDirection
): EnemyConfig[] {
  if (mode === 'default') return enemies;

  const mult = direction === 'asc' ? 1 : -1;
  const maxHp = Math.max(1, ...enemies.map((e) => e.hp + (e.shieldHp ?? 0)));
  const maxSpeed = Math.max(0.1, ...enemies.map((e) => e.speed));

  return [...enemies].sort((a, b) => {
    const aHp = a.hp + (a.shieldHp ?? 0);
    const bHp = b.hp + (b.shieldHp ?? 0);

    if (mode === 'hp') {
      if (aHp !== bHp) return (aHp - bHp) * mult;
      return (a.speed - b.speed) * mult;
    }
    if (mode === 'speed') {
      if (a.speed !== b.speed) return (a.speed - b.speed) * mult;
      return (aHp - bHp) * mult;
    }
    // 'both': combined normalized HP + Speed score
    const aScore = aHp / maxHp + a.speed / maxSpeed;
    const bScore = bHp / maxHp + b.speed / maxSpeed;
    return (aScore - bScore) * mult;
  });
}
