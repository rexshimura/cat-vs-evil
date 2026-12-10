import React, { useState } from 'react';
import { ArrowDown, ArrowUp, Layers, RotateCcw, ZoomIn, ZoomOut } from 'lucide-react';
import { ENEMY_BALANCE_BY_SPRITE } from '../../config/unitBalance';
import {
  DEFAULT_MINI_WASP_RIG,
  DEFAULT_RUSHER_RIG,
  DEFAULT_SKULL_BRUTE_RIG,
  DEFAULT_SKULL_SUMMONER_RIG,
  DEFAULT_STEALTH_RIG,
} from '../../engine/VectorArt';
import { EnemyConfig, EnemyModifier, EnemyRigConfig, EnemyTrait, RigLayerPose } from '../../types/game';
import { AdminBattlePreview } from './AdminBattlePreview';
import { EnemySelectDropdown } from './EnemySelectDropdown';
import { NumericInput } from './NumericInput';
import { EnemyAvatar } from '../EnemyAvatar';
import {
  ENEMY_BUNDLES,
  EnemyBundleId,
  EnemySortMode,
  getEnemyBundleId,
  getEnemyBundleMeta,
  sortEnemies,
  SortDirection,
} from './enemyBundles';

const RIG_LAYER_LABELS: Record<string, string> = {
  head: 'Head',
  torso: 'Torso',
  arm_back: 'Back Arm (Skull)',
  arm_front: 'Front Arm',
  club: 'Spiked Club',
  leg_back: 'Back Leg',
  leg_front: 'Front Leg',
  tail: 'Tail',
  shield: 'Shield',
  leg_left: 'Left Leg',
  leg_right: 'Right Leg',
  arm_left: 'Left Sleeve',
  arm_right: 'Right Sleeve',
  staff: 'Bone Staff',
  spirit_skull: 'Spirit Skull Orb',
  arm_dagger: 'Dagger Arm',
  wing_back: 'Back Wing',
  wing_front: 'Front Wing',
  thorax: 'Thorax',
  abdomen: 'Abdomen & Stinger',
};

const RIGGED_SPRITE_KEYS = new Set([
  'skull_brute',
  'skull_summoner',
  'monster_8_rusher',
  'monster_8_stealth',
  'mini_wasp',
]);

function getDefaultRigForSprite(spriteKey?: string): EnemyRigConfig {
  if (spriteKey === 'mini_wasp') return DEFAULT_MINI_WASP_RIG;
  if (spriteKey === 'monster_8_rusher') return DEFAULT_RUSHER_RIG;
  if (spriteKey === 'monster_8_stealth') return DEFAULT_STEALTH_RIG;
  if (spriteKey === 'skull_summoner') return DEFAULT_SKULL_SUMMONER_RIG;
  return DEFAULT_SKULL_BRUTE_RIG;
}

interface Props {
  enemies: EnemyConfig[];
  onChange: (enemies: EnemyConfig[]) => void;
}

const TRAITS: EnemyTrait[] = [
  'normal',
  'quick',
  'heavy',
  'split',
  'boxed',
  'necromancer',
  'shield',
  'shadow',
  'boss',
];

const SPAWN_MODIFIERS: { id: EnemyModifier; label: string; activeClass: string }[] = [
  { id: 'bloated', label: 'Bloated', activeClass: 'border-emerald-600 bg-emerald-600 text-white' },
  { id: 'armored', label: 'Armored', activeClass: 'border-sky-600 bg-sky-600 text-white' },
  { id: 'blessed', label: 'Blessed', activeClass: 'border-amber-500 bg-amber-500 text-zinc-950' },
  { id: 'hidden', label: 'Hidden', activeClass: 'border-purple-600 bg-purple-600 text-white' },
  { id: 'rush', label: 'Rush', activeClass: 'border-rose-600 bg-rose-600 text-white' },
  { id: 'tiny', label: 'Tiny', activeClass: 'border-cyan-600 bg-cyan-600 text-white' },
];

export const EnemyEditor: React.FC<Props> = ({ enemies, onChange }) => {
  const [selectedId, setSelectedId] = useState(enemies[0]?.id ?? '');
  const [selectedLayerKey, setSelectedLayerKey] = useState('club');
  const [hitTrigger, setHitTrigger] = useState(0);
  const [previewZoom, setPreviewZoom] = useState(1);
  const [bundleFilter, setBundleFilter] = useState<'all' | EnemyBundleId>('all');
  const [sortMode, setSortMode] = useState<EnemySortMode>('default');
  const [sortDir, setSortDir] = useState<SortDirection>('desc');
  const selected = enemies.find((e) => e.id === selectedId) ?? enemies[0];

  const updateEnemy = (id: string, patch: Partial<EnemyConfig>) => {
    onChange(enemies.map((e) => (e.id === id ? { ...e, ...patch } : e)));
  };

  const getEnemySizePx = (en: EnemyConfig) =>
    en.sizePx ?? ENEMY_BALANCE_BY_SPRITE[en.spriteKey ?? en.trait]?.sizePx ?? (en.trait === 'boss' ? 86 : 52);

  if (!selected) return null;

  return (
    <div className="grid gap-4 lg:grid-cols-[250px_1fr]">
      {/* Almanac-Themed Evil Roster Sidebar */}
      <div className="flex flex-col overflow-hidden rounded-2xl border-[3px] border-[#3d3047] bg-[#efe1c1] shadow-[0_12px_28px_rgba(0,0,0,0.45)]">
        <div className="flex items-center justify-between border-b-2 border-[#241c29] bg-[#4b3e54] px-3 py-2.5">
          <span className="font-pixel text-xs text-[#fff7e2]">EVILS ({enemies.length})</span>
          <span className="rounded-full border border-[#241c29] bg-[#e8b84b] px-2 py-0.5 text-[9px] font-extrabold uppercase text-[#2b211c]">
            ROSTER
          </span>
        </div>

        {/* Bundle Filter & Sort Controls */}
        <div className="space-y-1.5 border-b border-[#c7b089] bg-[#e5d4b0] px-2.5 py-2">
          <div className="flex flex-wrap gap-1">
            <button
              type="button"
              onClick={() => setBundleFilter('all')}
              className={`rounded-full px-2 py-0.5 text-[9px] font-black uppercase transition ${
                bundleFilter === 'all'
                  ? 'bg-[#241c29] text-white'
                  : 'border border-[#c7b089] bg-[#fbf2dd] text-[#5b4836] hover:bg-white'
              }`}
            >
              All
            </button>
            {ENEMY_BUNDLES.map((b) => (
              <button
                key={b.id}
                type="button"
                onClick={() => setBundleFilter(b.id)}
                className={`rounded-full px-2 py-0.5 text-[9px] font-black uppercase transition ${
                  bundleFilter === b.id
                    ? 'bg-[#5b3f8c] text-white'
                    : 'border border-[#c7b089] bg-[#fbf2dd] text-[#5b4836] hover:bg-white'
                }`}
              >
                {b.shortLabel}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-1">
            <span className="text-[9px] font-extrabold uppercase text-[#6e5a44]">Sort:</span>
            {(
              [
                { id: 'default', label: 'Default' },
                { id: 'hp', label: 'HP' },
                { id: 'speed', label: 'Spd' },
                { id: 'both', label: 'Both' },
              ] as { id: EnemySortMode; label: string }[]
            ).map((opt) => {
              const active = sortMode === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    if (active && opt.id !== 'default') {
                      setSortDir((d) => (d === 'desc' ? 'asc' : 'desc'));
                    } else {
                      setSortMode(opt.id);
                    }
                  }}
                  className={`rounded px-1.5 py-0.5 text-[9px] font-extrabold transition ${
                    active
                      ? 'bg-[#4b3e54] text-white'
                      : 'border border-[#c7b089] bg-[#fbf2dd] text-[#5b4836] hover:bg-white'
                  }`}
                >
                  {opt.label}
                  {active && opt.id !== 'default' ? (sortDir === 'desc' ? '↓' : '↑') : ''}
                </button>
              );
            })}
          </div>
        </div>

        <div className="max-h-[620px] overflow-y-auto p-2.5">
          <div className="grid grid-cols-2 gap-2">
          {sortEnemies(
            bundleFilter === 'all'
              ? enemies
              : enemies.filter((e) => getEnemyBundleId(e) === bundleFilter),
            sortMode,
            sortDir
          ).map((en) => {
            const isSel = en.id === selected.id;
            const bundleMeta = getEnemyBundleMeta(en);
            return (
              <button
                key={en.id}
                type="button"
                onClick={() => setSelectedId(en.id)}
                title={`${en.name} · ${bundleMeta.label} · HP ${en.hp}${en.shieldHp ? `+${en.shieldHp}` : ''} · Spd ${en.speed}`}
                className={`group relative flex aspect-square items-center justify-center overflow-hidden rounded-xl border-2 p-2 transition ${
                  isSel
                    ? 'border-[#a63631] bg-gradient-to-b from-[#faf2e1] to-[#e6d5b5] shadow-[0_3px_0_rgba(166,54,49,0.35)] ring-1 ring-[#a63631]/40'
                    : 'border-[#c7b089] bg-gradient-to-b from-[#f3ead8] to-[#dcd0ba] hover:border-[#876035] hover:brightness-105'
                }`}
              >
                <span
                  className={`pointer-events-none absolute right-1 top-1 z-10 rounded-full border px-1.5 py-[1px] text-[7.5px] font-black uppercase leading-tight tracking-wide shadow-sm ${bundleMeta.badgeClass}`}
                >
                  {bundleMeta.shortLabel}
                </span>

                {sortMode !== 'default' && (
                  <span className="font-mono-num pointer-events-none absolute left-1 top-1 z-10 rounded bg-[#241c29]/85 px-1 py-[1px] text-[7.5px] font-bold text-amber-200">
                    {sortMode === 'hp'
                      ? `${en.hp + (en.shieldHp ?? 0)}`
                      : sortMode === 'speed'
                        ? `${en.speed}`
                        : `${en.hp + (en.shieldHp ?? 0)}/${en.speed}`}
                  </span>
                )}

                <EnemyAvatar
                  trait={en.trait}
                  spriteKey={en.spriteKey}
                  hasShield={(en.shieldHp ?? 0) > 0}
                  size={64}
                  animated
                  sizePx={en.sizePx}
                  rigConfig={en.rigConfig}
                />

                <div className="pointer-events-none absolute inset-x-1 bottom-1 z-20 flex justify-center opacity-0 transition-opacity duration-150 group-hover:opacity-100">
                  <span className="max-w-full truncate rounded-md border border-[#140e1a] bg-[#241c29] px-2 py-0.5 text-[10px] font-extrabold text-[#fdf6e7] shadow-[0_2px_6px_rgba(0,0,0,0.45)]">
                    {en.name}
                  </span>
                </div>
              </button>
            );
          })}
          </div>
        </div>
      </div>

      {/* Main Almanac Card */}
      <div className="overflow-hidden rounded-2xl border-[3px] border-[#3d3047] bg-[#efe1c1] text-[#2b211c] shadow-[0_14px_34px_rgba(0,0,0,0.48)]">
        {/* Plum-Wood Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-[#241c29] bg-[#4b3e54] px-4 py-2.5 text-[#fff7e2]">
          <div className="flex items-center gap-2.5">
            <EnemyAvatar
              trait={selected.trait}
              spriteKey={selected.spriteKey}
              hasShield={(selected.shieldHp ?? 0) > 0}
              size={36}
              sizePx={selected.sizePx}
              rigConfig={selected.rigConfig}
            />
            <div>
              <h3 className="font-pixel text-sm tracking-wide">{selected.name}</h3>
              <p className="text-[11px] font-medium text-[#d7c8e2]">
                Almanac Evil & Boss Stat Editor
              </p>
            </div>
          </div>
          <span className="rounded-full border border-[#241c29] bg-[#e8b84b] px-3 py-0.5 text-[10px] font-extrabold uppercase text-[#2b211c]">
            {selected.trait} · {selected.hp} HP
          </span>
        </div>

        <div className="space-y-4 p-4">
          {/* Top Row: Large Live Preview (Left) + Selected Evil Quick Fields (Right) */}
          <div className="grid gap-4 lg:grid-cols-[520px_1fr]">
            <div className="flex flex-col gap-2 rounded-2xl border-2 border-[#876035] bg-[#f7ebd1] p-3 shadow-inner">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#5b4836]">
                  Live Preview
                </span>
                <div className="flex items-center gap-1.5">
                  <div className="flex items-center rounded-lg border border-[#c5ae86] bg-[#fff8e7] p-0.5 text-[10px] font-extrabold text-[#5b4836]">
                    <button
                      type="button"
                      onClick={() => setPreviewZoom((z) => Math.max(0.5, +(z - 0.25).toFixed(2)))}
                      title="Zoom Out"
                      className="rounded px-1 py-0.5 hover:bg-[#efe1c1]"
                    >
                      <ZoomOut className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setPreviewZoom(1)}
                      title="Reset Zoom"
                      className="min-w-[38px] rounded px-1 py-0.5 text-center hover:bg-[#efe1c1]"
                    >
                      {Math.round(previewZoom * 100)}%
                    </button>
                    <button
                      type="button"
                      onClick={() => setPreviewZoom((z) => Math.min(3, +(z + 0.25).toFixed(2)))}
                      title="Zoom In"
                      className="rounded px-1 py-0.5 hover:bg-[#efe1c1]"
                    >
                      <ZoomIn className="h-3 w-3" />
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => setHitTrigger((v) => v + 1)}
                    className="rounded-lg border border-[#991b1b] bg-[#dc2626] px-2.5 py-0.5 text-[10px] font-extrabold uppercase text-white shadow-sm hover:bg-[#ef4444]"
                  >
                    Test Hit
                  </button>
                </div>
              </div>
              <div
                onWheel={(e) => {
                  e.preventDefault();
                  const delta = e.deltaY < 0 ? 0.15 : -0.15;
                  setPreviewZoom((z) => Math.min(3, Math.max(0.5, +(z + delta).toFixed(2))));
                }}
                title="Scroll to zoom"
                className="overflow-hidden rounded-xl border-2 border-[#3d3047] bg-[#241c29] shadow-md"
              >
                <AdminBattlePreview
                  kind="enemy"
                  enemy={selected}
                  hitTrigger={hitTrigger}
                  zoom={previewZoom}
                />
              </div>
            </div>

            <div className="flex flex-col justify-between rounded-2xl border-2 border-[#c5ae86] bg-[#fbf2dd] p-3.5">
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="text-[10px] font-extrabold uppercase tracking-wide text-[#6e5a44]">
                    Name
                  </label>
                  <input
                    type="text"
                    value={selected.name}
                    onChange={(e) => updateEnemy(selected.id, { name: e.target.value })}
                    className="mt-0.5 w-full rounded-lg border border-[#c5ae86] bg-white px-2.5 py-1.5 text-xs font-bold text-[#2b211c]"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-extrabold uppercase tracking-wide text-[#6e5a44]">
                    Trait
                  </label>
                  <select
                    value={selected.trait}
                    onChange={(e) =>
                      updateEnemy(selected.id, { trait: e.target.value as EnemyTrait })
                    }
                    className="mt-0.5 w-full rounded-lg border border-[#c5ae86] bg-white px-2.5 py-1.5 text-xs font-bold uppercase text-[#2b211c]"
                  >
                    {TRAITS.map((tr) => (
                      <option key={tr} value={tr}>
                        {tr}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-[10px] font-extrabold uppercase tracking-wide text-[#6e5a44]">
                    HP
                  </label>
                  <NumericInput
                    min={1}
                    value={selected.hp}
                    onChange={(val) => updateEnemy(selected.id, { hp: val })}
                    className="mt-0.5 w-full rounded-lg border border-[#c5ae86] bg-white px-2.5 py-1.5 text-xs font-extrabold text-rose-700"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-extrabold uppercase tracking-wide text-[#6e5a44]">
                    Shield HP
                  </label>
                  <NumericInput
                    min={0}
                    value={selected.shieldHp ?? 0}
                    onChange={(val) => updateEnemy(selected.id, { shieldHp: val })}
                    className="mt-0.5 w-full rounded-lg border border-[#c5ae86] bg-white px-2.5 py-1.5 text-xs font-extrabold text-sky-700"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-extrabold uppercase tracking-wide text-[#6e5a44]">
                    Speed (tiles/s)
                  </label>
                  <NumericInput
                    min={0.2}
                    step={0.1}
                    value={selected.speed}
                    onChange={(val) => updateEnemy(selected.id, { speed: val })}
                    className="mt-0.5 w-full rounded-lg border border-[#c5ae86] bg-white px-2.5 py-1.5 text-xs font-extrabold text-emerald-700"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-extrabold uppercase tracking-wide text-[#6e5a44]">
                    Reward ($)
                  </label>
                  <NumericInput
                    min={0}
                    value={selected.reward}
                    onChange={(val) => updateEnemy(selected.id, { reward: val })}
                    className="mt-0.5 w-full rounded-lg border border-[#c5ae86] bg-white px-2.5 py-1.5 text-xs font-extrabold text-amber-700"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-extrabold uppercase tracking-wide text-[#6e5a44]">
                    Leak DMG
                  </label>
                  <NumericInput
                    min={1}
                    value={selected.leakDamage}
                    onChange={(val) => updateEnemy(selected.id, { leakDamage: val })}
                    className="mt-0.5 w-full rounded-lg border border-[#c5ae86] bg-white px-2.5 py-1.5 text-xs font-extrabold text-[#2b211c]"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-extrabold uppercase tracking-wide text-[#6e5a44]">
                    Size (px)
                  </label>
                  <NumericInput
                    min={16}
                    max={260}
                    value={getEnemySizePx(selected)}
                    onChange={(val) => updateEnemy(selected.id, { sizePx: val })}
                    className="mt-0.5 w-full rounded-lg border border-[#c5ae86] bg-white px-2.5 py-1.5 text-xs font-extrabold text-purple-700"
                  />
                </div>
                <div className="col-span-2 flex flex-wrap items-center justify-between gap-2 pt-1">
                  <label className="flex cursor-pointer items-center gap-2 text-xs font-bold text-[#5b4836]">
                    <input
                      type="checkbox"
                      checked={Boolean(selected.hidden)}
                      onChange={(e) =>
                        updateEnemy(selected.id, { hidden: e.target.checked })
                      }
                      className="h-4 w-4 accent-[#5b3f8c]"
                    />
                    Hidden / Stealth
                  </label>

                  <div className="flex items-center gap-1">
                    <span className="text-[10px] font-extrabold uppercase text-[#6e5a44]">
                      Boss Tier:
                    </span>
                    {(
                      [
                        { id: undefined, label: 'Normal', cls: 'border-zinc-400 bg-zinc-700 text-white' },
                        { id: 'miniboss', label: 'Miniboss', cls: 'border-fuchsia-600 bg-fuchsia-600 text-white' },
                        { id: 'boss', label: 'Boss', cls: 'border-rose-600 bg-rose-600 text-white' },
                      ] as const
                    ).map((tier) => {
                      const active = (selected.bossTier ?? undefined) === tier.id;
                      return (
                        <button
                          key={tier.label}
                          type="button"
                          onClick={() =>
                            updateEnemy(selected.id, { bossTier: tier.id })
                          }
                          className={`rounded-full border px-2 py-0.5 text-[10px] font-extrabold transition ${
                            active
                              ? tier.cls
                              : 'border-[#c5ae86] bg-white text-[#6e5a44] hover:border-[#876035]'
                          }`}
                        >
                          {tier.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Split / Boxed Death Spawn Configuration */}
                {(selected.trait === 'split' || selected.trait === 'boxed') && (() => {
                  const isSplit = selected.trait === 'split';
                  const childId = isSplit
                    ? selected.splitIntoEnemyId ?? ''
                    : selected.boxContentsEnemyId ?? '';
                  const childCount = isSplit
                    ? selected.splitCount ?? 2
                    : selected.boxCount ?? 1;
                  const childMods: EnemyModifier[] = isSplit
                    ? selected.splitModifiers ?? []
                    : selected.boxModifiers ?? [];

                  const toggleMod = (mod: EnemyModifier) => {
                    const next = childMods.includes(mod)
                      ? childMods.filter((m) => m !== mod)
                      : [...childMods, mod];
                    updateEnemy(
                      selected.id,
                      isSplit ? { splitModifiers: next } : { boxModifiers: next }
                    );
                  };

                  return (
                    <div className="col-span-2 mt-1 space-y-2 rounded-xl border border-[#c5ae86] bg-[#fffaf0] p-2.5">
                      <div className="text-[10px] font-black uppercase tracking-wider text-[#5b4836]">
                        {isSplit ? 'Split On Death — Spawns' : 'Boxed On Death — Contents'}
                      </div>
                      <div className="grid grid-cols-3 gap-2">
                        <div className="col-span-2">
                          <label className="text-[10px] font-bold uppercase text-[#6e5a44]">
                            Evil Comes Out
                          </label>
                          <EnemySelectDropdown
                            enemies={enemies.filter((e) => e.id !== selected.id)}
                            value={childId}
                            onChange={(val) =>
                              updateEnemy(
                                selected.id,
                                isSplit
                                  ? { splitIntoEnemyId: val, splitCount: selected.splitCount ?? 2 }
                                  : { boxContentsEnemyId: val, boxCount: selected.boxCount ?? 1 }
                              )
                            }
                          />
                        </div>
                        <div>
                          <label className="text-[10px] font-bold uppercase text-[#6e5a44]">
                            Count
                          </label>
                          <NumericInput
                            min={1}
                            max={25}
                            value={childCount}
                            onChange={(val) =>
                              updateEnemy(
                                selected.id,
                                isSplit ? { splitCount: val } : { boxCount: val }
                              )
                            }
                            className="mt-0.5 w-full rounded-lg border border-[#c5ae86] bg-white px-2 py-1.5 text-xs font-extrabold text-amber-700"
                          />
                        </div>
                      </div>

                      <div>
                        <div className="mb-1 text-[10px] font-bold uppercase text-[#6e5a44]">
                          Child Modifiers
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {SPAWN_MODIFIERS.map((m) => {
                            const active = childMods.includes(m.id);
                            return (
                              <button
                                key={m.id}
                                type="button"
                                onClick={() => toggleMod(m.id)}
                                className={`rounded-full border px-2.5 py-0.5 text-[10px] font-extrabold transition ${
                                  active
                                    ? m.activeClass
                                    : 'border-[#c5ae86] bg-white text-[#6e5a44] hover:border-[#876035]'
                                }`}
                              >
                                {m.label}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  );
                })()}

                {/* Necromancer Summon Configuration */}
                {selected.trait === 'necromancer' && (() => {
                  const summonCount = selected.summonBurstCount ?? 1;
                  const cooldownSec = selected.summonCooldownSec ?? 6;
                  const intervalSec = selected.summonBurstIntervalSec ?? 0.55;
                  const allAtOnce = intervalSec <= 0;

                  return (
                    <div className="col-span-2 mt-1 space-y-2 rounded-xl border border-[#c5ae86] bg-[#fffaf0] p-2.5">
                      <div className="text-[10px] font-black uppercase tracking-wider text-[#5b4836]">
                        Necromancer Summon Settings
                      </div>
                      <div className="grid grid-cols-3 gap-2">
                        <div className="col-span-3 sm:col-span-2">
                          <label className="text-[10px] font-bold uppercase text-[#6e5a44]">
                            Summoned Evil
                          </label>
                          <EnemySelectDropdown
                            enemies={enemies.filter((e) => e.id !== selected.id)}
                            value={selected.summonEnemyId ?? ''}
                            placeholder="-- Select Minion --"
                            onChange={(val) =>
                              updateEnemy(selected.id, {
                                summonEnemyId: val,
                                summonCooldownSec: selected.summonCooldownSec ?? 6,
                                summonBurstCount: selected.summonBurstCount ?? 1,
                              })
                            }
                          />
                        </div>
                        <div>
                          <label className="text-[10px] font-bold uppercase text-[#6e5a44]">
                            Summons / Cast
                          </label>
                          <NumericInput
                            min={1}
                            max={25}
                            value={summonCount}
                            onChange={(val) =>
                              updateEnemy(selected.id, { summonBurstCount: val })
                            }
                            className="mt-0.5 w-full rounded-lg border border-[#c5ae86] bg-white px-2 py-1.5 text-xs font-extrabold text-purple-700"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-2 pt-0.5">
                        <div>
                          <label className="text-[10px] font-bold uppercase text-[#6e5a44]">
                            Cast Cooldown (s)
                          </label>
                          <NumericInput
                            min={1}
                            max={60}
                            step={0.5}
                            value={cooldownSec}
                            onChange={(val) =>
                              updateEnemy(selected.id, { summonCooldownSec: val })
                            }
                            className="mt-0.5 w-full rounded-lg border border-[#c5ae86] bg-white px-2 py-1.5 text-xs font-extrabold text-[#2b211c]"
                          />
                        </div>

                        <div>
                          <div className="text-[10px] font-bold uppercase text-[#6e5a44]">
                            Spawn Timing
                          </div>
                          <div className="mt-0.5 flex gap-1">
                            <button
                              type="button"
                              onClick={() =>
                                updateEnemy(selected.id, { summonBurstIntervalSec: 0 })
                              }
                              className={`flex-1 rounded-lg border px-2 py-1.5 text-[10px] font-extrabold transition ${
                                allAtOnce
                                  ? 'border-purple-600 bg-purple-600 text-white'
                                  : 'border-[#c5ae86] bg-white text-[#6e5a44] hover:border-[#876035]'
                              }`}
                            >
                              All at Once
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                updateEnemy(selected.id, {
                                  summonBurstIntervalSec: intervalSec > 0 ? intervalSec : 0.55,
                                })
                              }
                              className={`flex-1 rounded-lg border px-2 py-1.5 text-[10px] font-extrabold transition ${
                                !allAtOnce
                                  ? 'border-purple-600 bg-purple-600 text-white'
                                  : 'border-[#c5ae86] bg-white text-[#6e5a44] hover:border-[#876035]'
                              }`}
                            >
                              With Delay
                            </button>
                          </div>
                        </div>
                      </div>

                      {!allAtOnce && (
                        <div>
                          <label className="text-[10px] font-bold uppercase text-[#6e5a44]">
                            Delay Between Each Summon (seconds)
                          </label>
                          <NumericInput
                            min={0.05}
                            max={5}
                            step={0.05}
                            value={intervalSec}
                            onChange={(val) =>
                              updateEnemy(selected.id, { summonBurstIntervalSec: val })
                            }
                            className="mt-0.5 w-32 rounded-lg border border-[#c5ae86] bg-white px-2 py-1.5 text-xs font-extrabold text-purple-700"
                          />
                        </div>
                      )}
                    </div>
                  );
                })()}
              </div>
            </div>
          </div>

          {/* Rig & Layer Animation Editor (for Skull Brute, Skull Summoner, Rusher & rigged units) */}
          {((selected.spriteKey && RIGGED_SPRITE_KEYS.has(selected.spriteKey)) || selected.rigConfig) && (() => {
            const defaultRig = getDefaultRigForSprite(selected.spriteKey);
            const activeRig: EnemyRigConfig =
              selected.rigConfig ?? structuredClone(defaultRig);
            const sortedKeys = Object.keys(activeRig.layers).sort(
              (a, b) => (activeRig.layers[a]?.zIndex ?? 0) - (activeRig.layers[b]?.zIndex ?? 0)
            );
            const currentLayerKey = activeRig.layers[selectedLayerKey]
              ? selectedLayerKey
              : (sortedKeys[0] ?? 'torso');
            const layer: RigLayerPose = activeRig.layers[currentLayerKey];

            const commitRig = (nextRig: EnemyRigConfig) => {
              updateEnemy(selected.id, { rigConfig: nextRig });
            };

            const updateLayer = (patch: Partial<RigLayerPose>) => {
              commitRig({
                ...activeRig,
                layers: {
                  ...activeRig.layers,
                  [currentLayerKey]: { ...layer, ...patch },
                },
              });
            };

            const moveLayer = (key: string, dir: -1 | 1) => {
              const idx = sortedKeys.indexOf(key);
              const swapIdx = idx + dir;
              if (idx < 0 || swapIdx < 0 || swapIdx >= sortedKeys.length) return;
              const nextOrder = [...sortedKeys];
              [nextOrder[idx], nextOrder[swapIdx]] = [nextOrder[swapIdx], nextOrder[idx]];
              const nextLayers = { ...activeRig.layers };
              nextOrder.forEach((k, i) => {
                nextLayers[k] = { ...nextLayers[k], zIndex: i };
              });
              commitRig({ ...activeRig, layers: nextLayers });
            };

            const deg = Math.round((layer.rot * 180) / Math.PI);
            const swingDeg = Math.round(((layer.swingAmp ?? 0) * 180) / Math.PI);

            return (
              <div className="overflow-hidden rounded-2xl border-2 border-[#876035] bg-[#fbf2dd]">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#d9c5a0] bg-[#e5d2ab] px-3.5 py-2">
                  <div className="flex items-center gap-2 text-[11px] font-extrabold uppercase tracking-wider text-[#5b4836]">
                    <Layers className="h-4 w-4 text-[#5b3f8c]" />
                    Rig &amp; Layer Animation Studio (Auto-Saves to Firebase)
                  </div>
                  <div className="flex items-center gap-3">
                    <label className="flex items-center gap-1.5 text-[10px] font-extrabold uppercase text-[#5b4836]">
                      Rig Scale
                      <NumericInput
                        min={0.4}
                        max={2.2}
                        step={0.05}
                        value={activeRig.rigScale ?? 1}
                        onChange={(val) => commitRig({ ...activeRig, rigScale: val })}
                        className="w-14 rounded border border-[#c5ae86] bg-white px-1.5 py-0.5 text-xs font-bold text-[#2b211c]"
                      />
                    </label>
                    <label className="flex items-center gap-1.5 text-[10px] font-extrabold uppercase text-[#5b4836]">
                      Walk Speed
                      <NumericInput
                        min={0}
                        max={3}
                        step={0.1}
                        value={activeRig.walkSpeed ?? 1}
                        onChange={(val) => commitRig({ ...activeRig, walkSpeed: val })}
                        className="w-14 rounded border border-[#c5ae86] bg-white px-1.5 py-0.5 text-xs font-bold text-[#2b211c]"
                      />
                    </label>
                    <button
                      type="button"
                      onClick={() =>
                        commitRig(structuredClone(defaultRig))
                      }
                      className="inline-flex items-center gap-1 rounded-lg border border-[#876035] bg-[#fff8e7] px-2.5 py-1 text-[10px] font-extrabold uppercase text-[#5b4836] hover:bg-white"
                    >
                      <RotateCcw className="h-3 w-3" />
                      Reset Rig
                    </button>
                  </div>
                </div>

                <div className="grid gap-4 p-3.5 md:grid-cols-[230px_1fr]">
                  {/* Layer Stack (Back -> Front) */}
                  <div className="space-y-1">
                    <div className="mb-1 text-[10px] font-extrabold uppercase tracking-wider text-[#6e5a44]">
                      Layers (Back → Front)
                    </div>
                    {sortedKeys.map((k, idx) => {
                      const isSel = k === currentLayerKey;
                      return (
                        <div
                          key={k}
                          onClick={() => setSelectedLayerKey(k)}
                          className={`flex cursor-pointer items-center justify-between rounded-lg border px-2.5 py-1.5 text-xs transition ${
                            isSel
                              ? 'border-[#5b3f8c] bg-[#fff8e7] font-extrabold text-[#2b211c] shadow-sm'
                              : 'border-[#d9c5a0] bg-[#f7ebd1] font-semibold text-[#5b4836] hover:bg-[#fffaf0]'
                          }`}
                        >
                          <span className="truncate">
                            {idx + 1}. {RIG_LAYER_LABELS[k] ?? k}
                          </span>
                          <div className="flex items-center gap-0.5">
                            <button
                              type="button"
                              disabled={idx === 0}
                              onClick={(e) => {
                                e.stopPropagation();
                                moveLayer(k, -1);
                              }}
                              title="Send Backward"
                              className="rounded p-0.5 hover:bg-[#e5d2ab] disabled:opacity-25"
                            >
                              <ArrowUp className="h-3 w-3" />
                            </button>
                            <button
                              type="button"
                              disabled={idx === sortedKeys.length - 1}
                              onClick={(e) => {
                                e.stopPropagation();
                                moveLayer(k, 1);
                              }}
                              title="Bring Forward"
                              className="rounded p-0.5 hover:bg-[#e5d2ab] disabled:opacity-25"
                            >
                              <ArrowDown className="h-3 w-3" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Selected Layer Pose, Resize & Animation Controls */}
                  {layer && (
                    <div className="grid grid-cols-2 gap-3 rounded-xl border border-[#d9c5a0] bg-[#fffaf0] p-3 sm:grid-cols-3">
                      <div>
                        <div className="flex justify-between text-[10px] font-extrabold uppercase text-[#6e5a44]">
                          <span>Pos X</span>
                          <span className="font-mono-num text-[#2b211c]">{Math.round(layer.x)}</span>
                        </div>
                        <input
                          type="range"
                          min={-220}
                          max={240}
                          step={2}
                          value={layer.x}
                          onChange={(e) => updateLayer({ x: Number(e.target.value) })}
                          className="mt-1 w-full accent-[#5b3f8c]"
                        />
                      </div>
                      <div>
                        <div className="flex justify-between text-[10px] font-extrabold uppercase text-[#6e5a44]">
                          <span>Pos Y</span>
                          <span className="font-mono-num text-[#2b211c]">{Math.round(layer.y)}</span>
                        </div>
                        <input
                          type="range"
                          min={-340}
                          max={40}
                          step={2}
                          value={layer.y}
                          onChange={(e) => updateLayer({ y: Number(e.target.value) })}
                          className="mt-1 w-full accent-[#5b3f8c]"
                        />
                      </div>
                      <div>
                        <div className="flex justify-between text-[10px] font-extrabold uppercase text-[#6e5a44]">
                          <span>Layer Size</span>
                          <span className="font-mono-num text-purple-700">{layer.scale.toFixed(2)}×</span>
                        </div>
                        <input
                          type="range"
                          min={0.4}
                          max={1.8}
                          step={0.02}
                          value={layer.scale}
                          onChange={(e) => updateLayer({ scale: Number(e.target.value) })}
                          className="mt-1 w-full accent-[#5b3f8c]"
                        />
                      </div>
                      <div>
                        <div className="flex justify-between text-[10px] font-extrabold uppercase text-[#6e5a44]">
                          <span>Rotation</span>
                          <span className="font-mono-num text-[#2b211c]">{deg}°</span>
                        </div>
                        <input
                          type="range"
                          min={-180}
                          max={180}
                          step={2}
                          value={deg}
                          onChange={(e) =>
                            updateLayer({ rot: (Number(e.target.value) * Math.PI) / 180 })
                          }
                          className="mt-1 w-full accent-[#5b3f8c]"
                        />
                      </div>
                      <div>
                        <div className="flex justify-between text-[10px] font-extrabold uppercase text-[#6e5a44]">
                          <span>Walk Swing</span>
                          <span className="font-mono-num text-sky-700">{swingDeg}°</span>
                        </div>
                        <input
                          type="range"
                          min={-45}
                          max={45}
                          step={1}
                          value={swingDeg}
                          onChange={(e) =>
                            updateLayer({ swingAmp: (Number(e.target.value) * Math.PI) / 180 })
                          }
                          className="mt-1 w-full accent-[#5b3f8c]"
                        />
                      </div>
                      <div>
                        <div className="flex justify-between text-[10px] font-extrabold uppercase text-[#6e5a44]">
                          <span>Step Bob</span>
                          <span className="font-mono-num text-emerald-700">
                            {(layer.bobAmp ?? 0).toFixed(1)}
                          </span>
                        </div>
                        <input
                          type="range"
                          min={-16}
                          max={16}
                          step={0.5}
                          value={layer.bobAmp ?? 0}
                          onChange={(e) => updateLayer({ bobAmp: Number(e.target.value) })}
                          className="mt-1 w-full accent-[#5b3f8c]"
                        />
                      </div>
                    </div>
                  )}
                </div>
              </div>
            );
          })()}

          {/* Bottom: Full Editable Roster Table */}
          <div className="overflow-hidden rounded-2xl border-2 border-[#c5ae86] bg-[#fbf2dd]">
            <div className="border-b border-[#d9c5a0] bg-[#e5d2ab] px-3 py-2 text-[11px] font-extrabold uppercase tracking-wider text-[#5b4836]">
              All Evils & Bosses — Quick Stat Table
            </div>
            <div className="max-h-[420px] overflow-auto">
              <table className="w-full text-left text-xs">
                <thead className="sticky top-0 bg-[#f1e3c4] text-[10px] font-extrabold uppercase text-[#6e5a44]">
                  <tr>
                    <th className="px-3 py-2">Evil Unit</th>
                    <th className="px-2 py-2">Trait</th>
                    <th className="px-2 py-2">HP</th>
                    <th className="px-2 py-2">Shield HP</th>
                    <th className="px-2 py-2">Speed (/s)</th>
                    <th className="px-2 py-2">Reward ($)</th>
                    <th className="px-2 py-2">Leak DMG</th>
                    <th className="px-2 py-2">Size (px)</th>
                    <th className="px-3 py-2 text-center">Hidden</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#dfcca8]">
                  {enemies.map((en) => (
                    <tr
                      key={en.id}
                      onClick={() => setSelectedId(en.id)}
                      className={`cursor-pointer transition ${
                        selected.id === en.id ? 'bg-[#fff8e7]' : 'hover:bg-[#f7ebd1]'
                      }`}
                    >
                      <td className="px-3 py-2">
                        <div className="flex items-center gap-2">
                          <EnemyAvatar
                            trait={en.trait}
                            spriteKey={en.spriteKey}
                            hasShield={(en.shieldHp ?? 0) > 0}
                            size={34}
                          />
                          <input
                            type="text"
                            value={en.name}
                            onChange={(e) => updateEnemy(en.id, { name: e.target.value })}
                            className="w-28 rounded-md border border-[#c5ae86] bg-white px-2 py-1 font-bold text-[#2b211c]"
                          />
                        </div>
                      </td>
                      <td className="px-2 py-2">
                        <select
                          value={en.trait}
                          onChange={(e) =>
                            updateEnemy(en.id, { trait: e.target.value as EnemyTrait })
                          }
                          className="rounded-md border border-[#c5ae86] bg-white px-2 py-1 font-bold uppercase text-[#2b211c]"
                        >
                          {TRAITS.map((tr) => (
                            <option key={tr} value={tr}>
                              {tr}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="px-2 py-2">
                        <NumericInput
                          min={1}
                          value={en.hp}
                          onChange={(val) => updateEnemy(en.id, { hp: val })}
                          className="w-20 rounded-md border border-[#c5ae86] bg-white px-2 py-1 font-bold text-rose-700"
                        />
                      </td>
                      <td className="px-2 py-2">
                        <NumericInput
                          min={0}
                          value={en.shieldHp ?? 0}
                          onChange={(val) => updateEnemy(en.id, { shieldHp: val })}
                          className="w-20 rounded-md border border-[#c5ae86] bg-white px-2 py-1 font-bold text-sky-700"
                        />
                      </td>
                      <td className="px-2 py-2">
                        <NumericInput
                          min={0.2}
                          step={0.1}
                          value={en.speed}
                          onChange={(val) => updateEnemy(en.id, { speed: val })}
                          className="w-16 rounded-md border border-[#c5ae86] bg-white px-2 py-1 font-bold text-emerald-700"
                        />
                      </td>
                      <td className="px-2 py-2">
                        <NumericInput
                          min={0}
                          value={en.reward}
                          onChange={(val) => updateEnemy(en.id, { reward: val })}
                          className="w-16 rounded-md border border-[#c5ae86] bg-white px-2 py-1 font-bold text-amber-700"
                        />
                      </td>
                      <td className="px-2 py-2">
                        <NumericInput
                          min={1}
                          value={en.leakDamage}
                          onChange={(val) => updateEnemy(en.id, { leakDamage: val })}
                          className="w-16 rounded-md border border-[#c5ae86] bg-white px-2 py-1 font-bold text-[#2b211c]"
                        />
                      </td>
                      <td className="px-2 py-2">
                        <NumericInput
                          min={16}
                          max={260}
                          value={getEnemySizePx(en)}
                          onChange={(val) => updateEnemy(en.id, { sizePx: val })}
                          className="w-16 rounded-md border border-[#c5ae86] bg-white px-2 py-1 font-bold text-purple-700"
                        />
                      </td>
                      <td className="px-3 py-2 text-center">
                        <input
                          type="checkbox"
                          checked={Boolean(en.hidden)}
                          onChange={(e) =>
                            updateEnemy(en.id, { hidden: e.target.checked })
                          }
                          className="h-4 w-4 accent-[#5b3f8c]"
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
