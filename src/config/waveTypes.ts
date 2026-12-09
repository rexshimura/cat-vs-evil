import { EnemyConfig, WaveConfig, WaveType } from '../types/game';

export interface WaveTypeMeta {
  type: WaveType;
  label: string;
  shortLabel: string;
  iconPath: string;
  badgeClass: string;
}

export const WAVE_TYPE_LIST: WaveTypeMeta[] = [
  {
    type: 'normal',
    label: 'Normal Wave',
    shortLabel: 'NORMAL',
    iconPath: '/assets/waves/wave-normal.png',
    badgeClass: 'border-slate-500/70 bg-slate-800/85 text-slate-200',
  },
  {
    type: 'special',
    label: 'Special Wave',
    shortLabel: 'SPECIAL',
    iconPath: '/assets/waves/wave-special.png',
    badgeClass: 'border-purple-400/60 bg-purple-950/80 text-purple-200',
  },
  {
    type: 'miniboss',
    label: 'Miniboss Wave',
    shortLabel: 'MINIBOSS',
    iconPath: '/assets/waves/wave-miniboss.png',
    badgeClass: 'border-fuchsia-400/70 bg-fuchsia-950/85 text-fuchsia-200',
  },
  {
    type: 'boss',
    label: 'Boss Wave',
    shortLabel: 'BOSS',
    iconPath: '/assets/waves/wave-boss.png',
    badgeClass: 'border-amber-400/75 bg-purple-950/90 text-amber-200',
  },
  {
    type: 'hidden',
    label: 'Hidden Wave',
    shortLabel: 'HIDDEN',
    iconPath: '/assets/waves/wave-hidden.png',
    badgeClass: 'border-cyan-400/75 bg-zinc-950/90 text-cyan-200',
  },
];

export const WAVE_TYPE_META: Record<WaveType, WaveTypeMeta> = Object.fromEntries(
  WAVE_TYPE_LIST.map((m) => [m.type, m])
) as Record<WaveType, WaveTypeMeta>;

export function resolveWaveType(
  wave: WaveConfig | null | undefined,
  enemyLookup?: Map<string, EnemyConfig> | ((id: string) => EnemyConfig | undefined)
): WaveType {
  if (!wave) return 'normal';
  if (wave.waveType) return wave.waveType;

  const getEnemy = (id: string) =>
    enemyLookup instanceof Map ? enemyLookup.get(id) : enemyLookup?.(id);

  if (wave.bossEnemyId) {
    const bossCfg = getEnemy(wave.bossEnemyId);
    if (bossCfg?.bossTier === 'miniboss') return 'miniboss';
    return 'boss';
  }
  if (wave.minibossEnemyId) {
    return 'miniboss';
  }

  let hasMiniboss = false;
  for (const sp of wave.spawns) {
    const cfg = getEnemy(sp.enemyId);
    if (cfg?.trait === 'boss' || cfg?.bossTier === 'boss') return 'boss';
    if (cfg?.bossTier === 'miniboss') hasMiniboss = true;
  }

  if (hasMiniboss) return 'miniboss';
  return 'normal';
}
