import React, { useState } from 'react';
import { Film, Heart, List, Plus, Trash2 } from 'lucide-react';
import { ENEMY_MODIFIER_BALANCE } from '../../config/unitBalance';
import { EnemyConfig, GamemodeConfig, WaveConfig, WaveSpawnEntry } from '../../types/game';
import { WAVE_TYPE_LIST, WAVE_TYPE_META, resolveWaveType } from '../../config/waveTypes';
import { EnemySelectDropdown } from './EnemySelectDropdown';
import { WaveTimelineEditor } from './WaveTimelineEditor';

interface Props {
  gamemodes: GamemodeConfig[];
  enemies: EnemyConfig[];
  onChange: (modes: GamemodeConfig[]) => void;
}

function getModeStatueUrl(mode: GamemodeConfig): string {
  const key = `${mode.id} ${mode.name}`.toLowerCase();
  if (key.includes('challenge') || key.includes('casual')) return '/assets/modes/casual.png';
  if (key.includes('hell') || key.includes('hard')) return '/assets/modes/hell.png';
  if (key.includes('fallen')) return '/assets/modes/fallen.png';
  if (key.includes('anomaly') || key.includes('insane')) return '/assets/modes/anomaly.png';
  return '/assets/modes/easy.png';
}

export const GamemodeEditor: React.FC<Props> = ({ gamemodes, enemies, onChange }) => {
  const [selectedId, setSelectedId] = useState(gamemodes[0]?.id ?? '');
  const [viewMode, setViewMode] = useState<'timeline' | 'list'>('timeline');
  const [selectedWaveIdx, setSelectedWaveIdx] = useState(0);
  const selected = gamemodes.find((m) => m.id === selectedId) ?? gamemodes[0];
  const enemyLookup = new Map(enemies.map((e) => [e.id, e]));
  const safeWaveIdx = selected
    ? Math.min(selectedWaveIdx, Math.max(0, selected.waves.length - 1))
    : 0;
  const activeWave = selected?.waves[safeWaveIdx];

  const updateMode = (updated: GamemodeConfig) => {
    onChange(gamemodes.map((m) => (m.id === updated.id ? updated : m)));
  };

  const handleAddMode = () => {
    const newMode: GamemodeConfig = {
      id: `mode-${Date.now()}`,
      name: `Custom Mode ${gamemodes.length + 1}`,
      description: 'Custom admin-configured gamemode.',
      startingCash: 400,
      baseHp: 100,
      waves: [
        {
          waveNumber: 1,
          clearReward: 100,
          spawns: [
            {
              enemyId: enemies[0]?.id ?? 'enemy-normal',
              count: 8,
              intervalMs: 850,
              delayMs: 0,
            },
          ],
          bossEnemyId: enemies.find((e) => e.trait === 'boss')?.id,
        },
      ],
    };
    onChange([...gamemodes, newMode]);
    setSelectedId(newMode.id);
  };

  const handleDeleteMode = (id: string) => {
    if (gamemodes.length <= 1) return;
    const next = gamemodes.filter((m) => m.id !== id);
    onChange(next);
    setSelectedId(next[0].id);
  };

  const updateWave = (waveIdx: number, updatedWave: WaveConfig) => {
    if (!selected) return;
    const waves = selected.waves.map((w, i) => (i === waveIdx ? updatedWave : w));
    updateMode({ ...selected, waves });
  };

  const addWave = () => {
    if (!selected) return;
    const nextNum = selected.waves.length + 1;
    const newWave: WaveConfig = {
      waveNumber: nextNum,
      clearReward: 100 + nextNum * 25,
      spawns: [
        {
          enemyId: enemies[0]?.id ?? 'enemy-normal',
          count: 6 + nextNum * 2,
          intervalMs: 800,
          delayMs: 0,
        },
      ],
    };
    updateMode({ ...selected, waves: [...selected.waves, newWave] });
  };

  const removeWave = (waveIdx: number) => {
    if (!selected || selected.waves.length <= 1) return;
    const waves = selected.waves
      .filter((_, i) => i !== waveIdx)
      .map((w, i) => ({ ...w, waveNumber: i + 1 }));
    updateMode({ ...selected, waves });
  };

  const getWaveSummary = (w: WaveConfig) => {
    const enemyMap = new Map(enemies.map((e) => [e.id, e]));
    let totalUnits = 0;
    let killCash = 0;
    let totalHp = 0;

    const calcUnitHp = (en: EnemyConfig | undefined, mods?: string[]) => {
      if (!en) return 0;
      let hp = en.hp;
      let shield = en.shieldHp ?? 0;
      if (mods?.includes('bloated')) hp = Math.round(hp * ENEMY_MODIFIER_BALANCE.bloated.hpMult);
      if (mods?.includes('armored')) {
        shield += Math.max(
          ENEMY_MODIFIER_BALANCE.armored.minBonusShield,
          Math.round(hp * ENEMY_MODIFIER_BALANCE.armored.shieldHpFraction)
        );
      }
      return hp + shield;
    };

    for (const sp of w.spawns) {
      const en = enemyMap.get(sp.enemyId);
      totalUnits += sp.count;
      killCash += sp.count * (en?.reward ?? 0);
      totalHp += sp.count * calcUnitHp(en, sp.modifiers);
    }
    if (w.minibossEnemyId) {
      const en = enemyMap.get(w.minibossEnemyId);
      totalUnits += 1;
      killCash += en?.reward ?? 0;
      totalHp += calcUnitHp(en);
    }
    if (w.bossEnemyId) {
      const en = enemyMap.get(w.bossEnemyId);
      totalUnits += 1;
      killCash += en?.reward ?? 0;
      totalHp += calcUnitHp(en);
    }
    return { totalUnits, killCash, totalCash: w.clearReward + killCash, totalHp };
  };

  if (!selected) return null;

  return (
    <div className="space-y-4">
      {/* Top Section: Square Gamemode Statue Cards */}
      <div className="pixel-card p-3">
        <div className="mb-2.5 flex items-center justify-between">
          <span className="font-pixel text-xs text-zinc-300">
            SELECT GAMEMODE ({gamemodes.length})
          </span>
          <button
            onClick={handleAddMode}
            className="pixel-btn flex items-center gap-1 bg-emerald-600 px-2.5 py-1 text-[10px] text-white"
          >
            <Plus className="h-3 w-3" />
            NEW MODE
          </button>
        </div>

        <div className="flex flex-wrap gap-2.5">
          {gamemodes.map((m) => {
            const isSel = m.id === selected.id;
            const statueUrl = getModeStatueUrl(m);
            return (
              <div
                key={m.id}
                onClick={() => {
                  setSelectedId(m.id);
                  setSelectedWaveIdx(0);
                }}
                className={`group relative flex h-28 w-28 cursor-pointer flex-col items-center justify-between rounded-xl border-2 p-2 text-center transition ${
                  isSel
                    ? 'border-sky-400 bg-sky-500/15 text-sky-100 shadow-[0_0_16px_rgba(56,189,248,0.22)]'
                    : 'border-zinc-700 bg-zinc-900/90 text-zinc-300 hover:border-zinc-500 hover:bg-zinc-800/80'
                }`}
              >
                {gamemodes.length > 1 && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDeleteMode(m.id);
                    }}
                    className="absolute right-1.5 top-1.5 rounded p-0.5 text-zinc-500 opacity-0 transition hover:text-rose-400 group-hover:opacity-100"
                    title="Delete Mode"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                )}

                <img
                  src={statueUrl}
                  alt={m.name}
                  className="h-14 w-14 object-contain drop-shadow-[0_4px_6px_rgba(0,0,0,0.65)]"
                />
                <div className="w-full leading-tight">
                  <div className="truncate text-xs font-extrabold">{m.name}</div>
                  <div className="text-[10px] text-zinc-400">{m.waves.length} Waves</div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Bottom Split: Left (Mode Details + Waves List) & Right (Timeline / Wave Editor) */}
      <div className="grid items-start gap-4 lg:grid-cols-[280px_1fr]">
        {/* Left Sidebar: Mode Settings + Waves of Selected Mode */}
        <div className="pixel-card flex flex-col gap-3 p-3.5">
          <div className="space-y-2.5 border-b border-zinc-800 pb-3">
            <div>
              <label className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                Mode Name
              </label>
              <input
                type="text"
                value={selected.name}
                onChange={(e) => updateMode({ ...selected, name: e.target.value })}
                className="mt-1 w-full rounded border border-zinc-700 bg-zinc-900 px-2.5 py-1.5 text-xs font-bold text-zinc-100"
              />
            </div>

            <div>
              <label className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                Description
              </label>
              <textarea
                rows={2}
                value={selected.description}
                onChange={(e) => updateMode({ ...selected, description: e.target.value })}
                className="mt-1 w-full resize-none rounded border border-zinc-700 bg-zinc-900 px-2.5 py-1.5 text-xs text-zinc-300"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                  Start Cash ($)
                </label>
                <input
                  type="number"
                  min={0}
                  value={selected.startingCash}
                  onChange={(e) =>
                    updateMode({ ...selected, startingCash: Math.max(0, Number(e.target.value)) })
                  }
                  className="mt-1 w-full rounded border border-zinc-700 bg-zinc-900 px-2 py-1.5 text-xs font-bold text-amber-300"
                />
              </div>
              <div>
                <label className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                  Base HP
                </label>
                <input
                  type="number"
                  min={1}
                  value={selected.baseHp}
                  onChange={(e) =>
                    updateMode({ ...selected, baseHp: Math.max(1, Number(e.target.value)) })
                  }
                  className="mt-1 w-full rounded border border-zinc-700 bg-zinc-900 px-2 py-1.5 text-xs font-bold text-rose-300"
                />
              </div>
            </div>

            <button
              onClick={() => {
                addWave();
                setSelectedWaveIdx(selected.waves.length);
              }}
              className="pixel-btn flex w-full items-center justify-center gap-1.5 bg-sky-600 py-2 text-xs text-white"
            >
              <Plus className="h-3.5 w-3.5" />
              ADD WAVE
            </button>
          </div>

          {/* Scrollable Waves List for Selected Mode */}
          <div>
            <div className="mb-1.5 flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-zinc-400">
              <span>Waves ({selected.waves.length})</span>
              <span>Click to edit</span>
            </div>
            <div className="max-h-[680px] min-h-[480px] space-y-2 overflow-y-auto pr-1">
              {selected.waves.map((w, idx) => {
                const { totalUnits, killCash, totalCash, totalHp } = getWaveSummary(w);
                const isSel = idx === safeWaveIdx;
                return (
                  <div
                    key={idx}
                    onClick={() => {
                      setSelectedWaveIdx(idx);
                      if (viewMode !== 'timeline') setViewMode('timeline');
                    }}
                    className={`flex cursor-pointer flex-col gap-1.5 rounded-xl border px-3 py-2.5 text-xs transition ${
                      isSel
                        ? 'border-amber-400 bg-amber-500/15 text-amber-100 shadow-[0_0_0_1px_rgba(251,191,36,0.25)]'
                        : 'border-zinc-800 bg-zinc-900/80 text-zinc-300 hover:border-zinc-600 hover:bg-zinc-900'
                    }`}
                  >
                    {/* Header Row: Icon + Wave Title + Badges + Delete */}
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-1.5">
                        {(() => {
                          const wt = resolveWaveType(w, enemyLookup);
                          const wm = WAVE_TYPE_META[wt];
                          return (
                            <img
                              src={wm.iconPath}
                              alt={wm.label}
                              title={wm.label}
                              className="h-4 w-4 shrink-0 object-contain"
                            />
                          );
                        })()}
                        <span className="font-extrabold text-amber-300">Wave {w.waveNumber}</span>
                        {w.minibossEnemyId && (
                          <span className="rounded bg-fuchsia-500/20 px-1.5 py-0.5 text-[9px] font-bold uppercase text-fuchsia-300">
                            Mini
                          </span>
                        )}
                        {w.bossEnemyId && (
                          <span className="rounded bg-rose-500/20 px-1.5 py-0.5 text-[9px] font-bold uppercase text-rose-300">
                            Boss
                          </span>
                        )}
                      </div>

                      <div className="flex shrink-0 items-center gap-1.5">
                        <span className="font-mono-num rounded-md bg-zinc-950/80 px-1.5 py-0.5 text-[10px] font-bold text-zinc-300">
                          {totalUnits}x
                        </span>
                        {selected.waves.length > 1 && (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              removeWave(idx);
                            }}
                            className="rounded p-0.5 text-zinc-500 transition hover:bg-rose-500/15 hover:text-rose-400"
                            title="Delete Wave"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Clean Stat Pills: Total Enemy HP + Total Cash */}
                    <div className="flex flex-wrap items-center justify-between gap-1.5 text-[10px]">
                      <span
                        className="font-mono-num inline-flex items-center gap-1 rounded-md border border-rose-500/25 bg-rose-500/10 px-1.5 py-0.5 font-bold text-rose-300"
                        title="Total Enemy HP (including shields & modifiers)"
                      >
                        <Heart className="h-2.5 w-2.5 fill-rose-400 text-rose-400" />
                        {totalHp.toLocaleString()} HP
                      </span>
                      <span
                        className="font-mono-num rounded-md border border-amber-500/25 bg-amber-500/10 px-1.5 py-0.5 font-bold text-amber-200"
                        title={`Clear +$${w.clearReward} + Kills +$${killCash}`}
                      >
                        Total +${totalCash}
                      </span>
                    </div>

                    {/* Subtle Cash Breakdown */}
                    <div className="font-mono-num flex items-center justify-between text-[10px] text-zinc-400">
                      <span>
                        Clear <span className="font-semibold text-emerald-300">+${w.clearReward}</span>
                      </span>
                      <span>
                        Kills <span className="font-semibold text-sky-300">+${killCash}</span>
                      </span>
                    </div>
                  </div>
                );
              })}
              {selected.waves.length === 0 && (
                <div className="rounded-lg border border-dashed border-zinc-800 p-3 text-center text-xs text-zinc-500">
                  No waves yet. Click + ADD WAVE above.
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right Main Area: Wave Timeline & Simulator / Classic List */}
        <div className="pixel-card space-y-3 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-pixel text-xs text-zinc-200">
              {selected.name.toUpperCase()} — WAVE EDITOR
            </span>

            <div className="flex items-center rounded-lg border border-zinc-700 bg-zinc-950 p-0.5 text-xs">
              <button
                type="button"
                onClick={() => setViewMode('timeline')}
                className={`flex items-center gap-1 rounded-md px-2.5 py-1 font-bold transition ${
                  viewMode === 'timeline'
                    ? 'bg-sky-600 text-white'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                <Film className="h-3.5 w-3.5" />
                Timeline
              </button>
              <button
                type="button"
                onClick={() => setViewMode('list')}
                className={`flex items-center gap-1 rounded-md px-2.5 py-1 font-bold transition ${
                  viewMode === 'list'
                    ? 'bg-sky-600 text-white'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                <List className="h-3.5 w-3.5" />
                List
              </button>
            </div>
          </div>

        {viewMode === 'timeline' && !activeWave && (
          <div className="rounded-xl border border-dashed border-zinc-700 bg-zinc-900/40 p-8 text-center text-xs text-zinc-400">
            No waves in this gamemode yet. Click <strong className="text-sky-300">+ ADD WAVE</strong> on the left to create Wave 1.
          </div>
        )}

        {/* Timeline Mode (Video-Editor Style Multi-Track + Simulator) */}
        {viewMode === 'timeline' && activeWave && (() => {
          const { totalUnits, killCash, totalCash, totalHp } = getWaveSummary(activeWave);
          return (
          <div className="space-y-3 rounded-xl border border-zinc-700 bg-zinc-900/60 p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-pixel text-xs text-amber-300">
                  WAVE {activeWave.waveNumber} TIMELINE
                </span>
                <span className="rounded-md border border-zinc-700 bg-zinc-950 px-2 py-0.5 text-[11px] text-zinc-300">
                  {totalUnits} enemies · <strong className="text-rose-300">{totalHp.toLocaleString()} HP</strong> · Kills <strong className="text-sky-300">+${killCash}</strong> · Total{' '}
                  <strong className="text-amber-200">+${totalCash}</strong>
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-3 text-xs">
                <label className="flex items-center gap-1.5 text-zinc-300">
                  Clear Reward ($):
                  <input
                    type="number"
                    min={0}
                    value={activeWave.clearReward}
                    onChange={(e) =>
                      updateWave(safeWaveIdx, {
                        ...activeWave,
                        clearReward: Math.max(0, Number(e.target.value)),
                      })
                    }
                    className="w-20 rounded border border-zinc-700 bg-zinc-950 px-2 py-1 text-emerald-300"
                  />
                </label>

                <div className="flex items-center gap-1.5 text-zinc-300">
                  <span className="text-fuchsia-300 font-semibold">Miniboss:</span>
                  <div className="w-48">
                    <EnemySelectDropdown
                      enemies={enemies}
                      value={activeWave.minibossEnemyId ?? ''}
                      placeholder="None"
                      onChange={(val) =>
                        updateWave(safeWaveIdx, {
                          ...activeWave,
                          minibossEnemyId: val,
                        })
                      }
                    />
                  </div>
                </div>

                <div className="flex items-center gap-1.5 text-zinc-300">
                  <span className="text-rose-300 font-semibold">Boss:</span>
                  <div className="w-48">
                    <EnemySelectDropdown
                      enemies={enemies}
                      value={activeWave.bossEnemyId ?? ''}
                      placeholder="None"
                      onChange={(val) =>
                        updateWave(safeWaveIdx, {
                          ...activeWave,
                          bossEnemyId: val,
                        })
                      }
                    />
                  </div>
                </div>

                <div className="flex items-center gap-1 rounded-lg border border-zinc-800 bg-zinc-950/90 px-1.5 py-1">
                  <span className="mr-1 text-[10px] font-bold uppercase text-zinc-400">
                    Wave Type:
                  </span>
                  {WAVE_TYPE_LIST.map((wt) => {
                    const currentType = resolveWaveType(activeWave, enemyLookup);
                    const active = currentType === wt.type;
                    return (
                      <button
                        key={wt.type}
                        type="button"
                        onClick={() =>
                          updateWave(safeWaveIdx, {
                            ...activeWave,
                            waveType: wt.type,
                          })
                        }
                        title={wt.label}
                        className={`flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-[10px] font-bold transition ${
                          active
                            ? 'border-amber-400 bg-amber-500/20 text-amber-200 shadow-sm'
                            : 'border-transparent text-zinc-400 hover:border-zinc-700 hover:bg-zinc-800/80 hover:text-zinc-200'
                        }`}
                      >
                        <img
                          src={wt.iconPath}
                          alt={wt.label}
                          className="h-4 w-4 object-contain"
                        />
                        <span className="hidden xl:inline">{wt.shortLabel}</span>
                      </button>
                    );
                  })}
                </div>

                {selected.waves.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removeWave(safeWaveIdx)}
                    className="text-zinc-500 hover:text-rose-400"
                    title="Delete Wave"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>
            </div>

            <WaveTimelineEditor
              wave={activeWave}
              enemies={enemies}
              onChangeWave={(updated) => updateWave(safeWaveIdx, updated)}
            />
          </div>
          );
        })()}

        {/* Waves List */}
        {viewMode === 'list' && (
        <div className="space-y-3">
          {selected.waves.map((wave, wIdx) => (
            <div key={wIdx} className="rounded border border-zinc-700 bg-zinc-900/70 p-3">
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <span className="font-pixel text-xs text-amber-300">
                  WAVE {wave.waveNumber}
                </span>

                <div className="flex flex-wrap items-center gap-3 text-xs">
                  <label className="flex items-center gap-1.5 text-zinc-300">
                    Clear Reward ($):
                    <input
                      type="number"
                      min={0}
                      value={wave.clearReward}
                      onChange={(e) =>
                        updateWave(wIdx, {
                          ...wave,
                          clearReward: Math.max(0, Number(e.target.value)),
                        })
                      }
                      className="w-20 rounded border border-zinc-700 bg-zinc-950 px-2 py-1 text-emerald-300"
                    />
                  </label>

                  <div className="flex items-center gap-1.5 text-zinc-300">
                    <span className="text-fuchsia-300 font-semibold">Miniboss:</span>
                    <div className="w-48">
                      <EnemySelectDropdown
                        enemies={enemies}
                        value={wave.minibossEnemyId ?? ''}
                        placeholder="None"
                        onChange={(val) =>
                          updateWave(wIdx, {
                            ...wave,
                            minibossEnemyId: val,
                          })
                        }
                      />
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 text-zinc-300">
                    <span className="text-rose-300 font-semibold">Boss:</span>
                    <div className="w-48">
                      <EnemySelectDropdown
                        enemies={enemies}
                        value={wave.bossEnemyId ?? ''}
                        placeholder="None"
                        onChange={(val) =>
                          updateWave(wIdx, {
                            ...wave,
                            bossEnemyId: val,
                          })
                        }
                      />
                    </div>
                  </div>

                  {selected.waves.length > 1 && (
                    <button
                      onClick={() => removeWave(wIdx)}
                      className="text-zinc-500 hover:text-rose-400"
                      title="Delete Wave"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>

              {/* Spawns */}
              <div className="space-y-1.5">
                {wave.spawns.map((sp, sIdx) => {
                  const updateSpawn = (patch: Partial<WaveSpawnEntry>) => {
                    const nextSpawns = wave.spawns.map((s, i) =>
                      i === sIdx ? { ...s, ...patch } : s
                    );
                    updateWave(wIdx, { ...wave, spawns: nextSpawns });
                  };

                  return (
                    <div
                      key={sIdx}
                      className="flex flex-wrap items-center gap-2 rounded bg-zinc-950/70 px-2.5 py-1.5 text-xs"
                    >
                      <select
                        value={sp.enemyId}
                        onChange={(e) => updateSpawn({ enemyId: e.target.value })}
                        className="rounded border border-zinc-700 bg-zinc-900 px-2 py-1 text-zinc-100"
                      >
                        {enemies.map((en) => (
                          <option key={en.id} value={en.id}>
                            {en.name} ({en.trait})
                          </option>
                        ))}
                      </select>

                      <label className="flex items-center gap-1 text-zinc-400">
                        Count:
                        <input
                          type="number"
                          min={1}
                          value={sp.count}
                          onChange={(e) =>
                            updateSpawn({ count: Math.max(1, Number(e.target.value)) })
                          }
                          className="w-16 rounded border border-zinc-700 bg-zinc-900 px-2 py-1 text-zinc-100"
                        />
                      </label>

                      <label className="flex items-center gap-1 text-zinc-400">
                        Interval (ms):
                        <input
                          type="number"
                          min={100}
                          step={50}
                          value={sp.intervalMs}
                          onChange={(e) =>
                            updateSpawn({ intervalMs: Math.max(100, Number(e.target.value)) })
                          }
                          className="w-20 rounded border border-zinc-700 bg-zinc-900 px-2 py-1 text-zinc-100"
                        />
                      </label>

                      <label className="flex items-center gap-1 text-zinc-400">
                        Delay (ms):
                        <input
                          type="number"
                          min={0}
                          step={100}
                          value={sp.delayMs}
                          onChange={(e) =>
                            updateSpawn({ delayMs: Math.max(0, Number(e.target.value)) })
                          }
                          className="w-20 rounded border border-zinc-700 bg-zinc-900 px-2 py-1 text-zinc-100"
                        />
                      </label>

                      <label className="flex items-center gap-1 text-zinc-400">
                        Castle:
                        <select
                          value={sp.spawnLane === undefined ? 'split' : String(sp.spawnLane)}
                          onChange={(e) => {
                            const v = e.target.value;
                            updateSpawn({
                              spawnLane:
                                v === 'split' ? undefined : v === 'all' ? 'all' : Number(v),
                            });
                          }}
                          className="rounded border border-zinc-700 bg-zinc-900 px-2 py-1 text-amber-300"
                          title="Choose which Evil Castle(s) spawn this group on multi-lane maps"
                        >
                          <option value="split">Split Castles</option>
                          <option value="all">Every Castle (×All)</option>
                          <option value="0">Castle #1</option>
                          <option value="1">Castle #2</option>
                          <option value="2">Castle #3</option>
                          <option value="3">Castle #4</option>
                        </select>
                      </label>

                      {wave.spawns.length > 1 && (
                        <button
                          onClick={() =>
                            updateWave(wIdx, {
                              ...wave,
                              spawns: wave.spawns.filter((_, i) => i !== sIdx),
                            })
                          }
                          className="ml-auto text-zinc-500 hover:text-rose-400"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>

              <button
                onClick={() =>
                  updateWave(wIdx, {
                    ...wave,
                    spawns: [
                      ...wave.spawns,
                      {
                        enemyId: enemies[0]?.id ?? 'enemy-normal',
                        count: 5,
                        intervalMs: 900,
                        delayMs: 1000,
                      },
                    ],
                  })
                }
                className="mt-2 flex items-center gap-1 text-[11px] text-sky-400 hover:text-sky-300"
              >
                <Plus className="h-3 w-3" />
                Add Spawn Group
              </button>
            </div>
          ))}
        </div>
        )}
      </div>
      </div>
    </div>
  );
};
