import React, { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { AttackType, TowerConfig, TowerPhaseStats, TowerUnitType } from '../../types/game';
import { AdminBattlePreview } from './AdminBattlePreview';
import { NumericInput } from './NumericInput';
import { CatAvatar } from '../CatAvatar';

interface Props {
  towers: TowerConfig[];
  onChange: (towers: TowerConfig[]) => void;
}

export const TowerEditor: React.FC<Props> = ({ towers, onChange }) => {
  const [selectedId, setSelectedId] = useState(towers[0]?.id ?? '');
  const [previewPhase, setPreviewPhase] = useState(0);
  const [previewMode, setPreviewMode] = useState<'idle' | 'shoot'>('shoot');
  const selected = towers.find((t) => t.id === selectedId) ?? towers[0];

  const updateTower = (updated: TowerConfig) => {
    onChange(towers.map((t) => (t.id === updated.id ? updated : t)));
  };

  const updatePhase = (phaseIdx: number, patch: Partial<TowerPhaseStats>) => {
    if (!selected) return;
    const nextPhases = selected.phases.map((p, idx) =>
      idx === phaseIdx ? { ...p, ...patch } : p
    ) as TowerConfig['phases'];
    updateTower({ ...selected, phases: nextPhases });
  };

  const handleAddTower = () => {
    const newTower: TowerConfig = {
      id: `tower-custom-${Date.now()}`,
      name: `Unit ${towers.length + 1}`,
      description: 'Custom admin tower.',
      unitType: 'ground',
      price: 150,
      unlockedByDefault: true,
      attackType: 'single',
      color: '#14b8a6',
      accentColor: '#0f766e',
      phases: [
        { phase: 0, upgradeCost: 0, damage: 2, speed: 1.0, range: 3.5 },
        { phase: 1, upgradeCost: 100, damage: 4, speed: 1.2, range: 3.8 },
        { phase: 2, upgradeCost: 180, damage: 6, speed: 1.4, range: 4.1 },
        { phase: 3, upgradeCost: 280, damage: 10, speed: 1.6, range: 4.4 },
        { phase: 4, upgradeCost: 420, damage: 15, speed: 1.9, range: 4.8 },
        { phase: 5, upgradeCost: 650, damage: 22, speed: 2.2, range: 5.2 },
      ],
    };
    onChange([...towers, newTower]);
    setSelectedId(newTower.id);
  };

  const handleDeleteTower = (id: string) => {
    if (towers.length <= 1) return;
    const next = towers.filter((t) => t.id !== id);
    onChange(next);
    setSelectedId(next[0].id);
  };

  if (!selected) return null;
  const clampedPhase = Math.min(previewPhase, selected.phases.length - 1);

  return (
    <div className="grid gap-4 lg:grid-cols-[240px_1fr]">
      {/* Almanac-Themed Cat Roster Sidebar */}
      <div className="overflow-hidden rounded-2xl border-[3px] border-[#3d3047] bg-[#efe1c1] shadow-[0_12px_28px_rgba(0,0,0,0.45)]">
        <div className="flex items-center justify-between border-b-2 border-[#241c29] bg-[#4b3e54] px-3 py-2.5">
          <span className="font-pixel text-xs text-[#fff7e2]">CATS ({towers.length})</span>
          <button
            onClick={handleAddTower}
            className="pixel-btn ui-btn-green flex items-center gap-1 px-2.5 py-1 text-[10px]"
          >
            <Plus className="h-3 w-3" />
            NEW
          </button>
        </div>
        <div className="space-y-1.5 p-2.5">
          {towers.map((t) => {
            const isSel = t.id === selected.id;
            return (
              <div
                key={t.id}
                onClick={() => setSelectedId(t.id)}
                className={`flex cursor-pointer items-center justify-between rounded-xl border-2 px-2.5 py-2 text-xs transition ${
                  isSel
                    ? 'border-[#5b3f8c] bg-[#fff8e7] text-[#2b211c] shadow-sm'
                    : 'border-[#c5ae86] bg-[#fbf2dd] text-[#5b4836] hover:border-[#876035] hover:bg-[#fffaf0]'
                }`}
              >
                <div className="flex items-center gap-2">
                  <CatAvatar towerId={t.id} size={30} />
                  <div>
                    <div className="font-extrabold text-[#2b211c]">{t.name}</div>
                    <div className="text-[10px] font-semibold uppercase text-[#7a634b]">
                      {t.unitType} · {t.price} Paws
                    </div>
                  </div>
                </div>
                {towers.length > 1 && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDeleteTower(t.id);
                    }}
                    className="text-[#8b7355] hover:text-rose-600"
                    title="Delete Cat"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Almanac-Themed Cat Editor Main Panel */}
      <div className="overflow-hidden rounded-2xl border-[3px] border-[#3d3047] bg-[#efe1c1] text-[#2b211c] shadow-[0_14px_34px_rgba(0,0,0,0.48)]">
        {/* Plum-Wood Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-[#241c29] bg-[#4b3e54] px-4 py-2.5 text-[#fff7e2]">
          <div className="flex items-center gap-2.5">
            <CatAvatar towerId={selected.id} size={32} />
            <div>
              <h3 className="font-pixel text-sm tracking-wide">{selected.name}</h3>
              <p className="text-[10px] font-semibold text-[#d7c8e2]">
                Almanac Stat & Upgrade Editor (LVL 0–{selected.phases.length - 1})
              </p>
            </div>
          </div>
          <span className="rounded-full border border-[#241c29] bg-[#e8b84b] px-3 py-0.5 text-[10px] font-extrabold uppercase text-[#2b211c]">
            {selected.unitType} · {selected.attackType === 'farm' ? 'Farm Cash' : selected.attackType}
          </span>
        </div>

        <div className="space-y-4 p-4">
          {/* Top Row: Large Live Preview (Left) + Compact Core Fields (Right) */}
          <div className="grid gap-4 lg:grid-cols-[520px_1fr]">
            {/* Big Almanac Live Preview */}
            <div className="flex flex-col gap-2 rounded-2xl border-2 border-[#876035] bg-[#f7ebd1] p-3 shadow-inner">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#5b4836]">
                  Live Preview · LVL {clampedPhase}
                </span>
                <div className="flex gap-1">
                  <button
                    type="button"
                    onClick={() => setPreviewMode('idle')}
                    className={`rounded-lg border px-2.5 py-0.5 text-[10px] font-extrabold uppercase transition ${
                      previewMode === 'idle'
                        ? 'border-[#166534] bg-[#2f9e44] text-white'
                        : 'border-[#c5ae86] bg-[#fbf2dd] text-[#5b4836] hover:bg-white'
                    }`}
                  >
                    Idle
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewMode('shoot')}
                    className={`rounded-lg border px-2.5 py-0.5 text-[10px] font-extrabold uppercase transition ${
                      previewMode === 'shoot'
                        ? 'border-[#b45309] bg-[#e8b84b] text-[#2b211c]'
                        : 'border-[#c5ae86] bg-[#fbf2dd] text-[#5b4836] hover:bg-white'
                    }`}
                  >
                    {selected.attackType === 'farm' ? 'Give Cash' : 'Shoot'}
                  </button>
                </div>
              </div>

              <div className="overflow-hidden rounded-xl border-2 border-[#3d3047] bg-[#241c29] shadow-md">
                <AdminBattlePreview
                  kind="cat"
                  tower={selected}
                  phase={clampedPhase}
                  mode={previewMode}
                />
              </div>

              <div className="flex flex-wrap gap-1">
                {selected.phases.map((p, idx) => (
                  <button
                    key={p.phase}
                    type="button"
                    onClick={() => setPreviewPhase(idx)}
                    className={`flex-1 rounded-lg border py-1 text-[11px] font-extrabold transition ${
                      clampedPhase === idx
                        ? 'border-[#3d3047] bg-[#4b3e54] text-[#fff7e2] shadow-sm'
                        : 'border-[#c5ae86] bg-[#fbf2dd] text-[#5b4836] hover:bg-white'
                    }`}
                  >
                    LVL {p.phase}
                  </button>
                ))}
              </div>
            </div>

            {/* Compact Right Metadata Card */}
            <div className="flex flex-col justify-between rounded-2xl border-2 border-[#c5ae86] bg-[#fbf2dd] p-3.5">
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="text-[10px] font-extrabold uppercase tracking-wide text-[#6e5a44]">
                    Name
                  </label>
                  <input
                    type="text"
                    value={selected.name}
                    onChange={(e) => updateTower({ ...selected, name: e.target.value })}
                    className="mt-0.5 w-full rounded-lg border border-[#c5ae86] bg-white px-2.5 py-1.5 text-xs font-bold text-[#2b211c]"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-extrabold uppercase tracking-wide text-[#6e5a44]">
                    Base Price (Paws)
                  </label>
                  <NumericInput
                    min={0}
                    value={selected.price}
                    onChange={(val) => updateTower({ ...selected, price: val })}
                    className="mt-0.5 w-full rounded-lg border border-[#c5ae86] bg-white px-2.5 py-1.5 text-xs font-extrabold text-amber-700"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-extrabold uppercase tracking-wide text-[#6e5a44]">
                    Placement Limit (0 = ∞)
                  </label>
                  <NumericInput
                    min={0}
                    max={99}
                    value={selected.maxPlacements ?? 0}
                    onChange={(val) =>
                      updateTower({ ...selected, maxPlacements: val > 0 ? val : 0 })
                    }
                    className="mt-0.5 w-full rounded-lg border border-[#c5ae86] bg-white px-2.5 py-1.5 text-xs font-extrabold text-sky-700"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-extrabold uppercase tracking-wide text-[#6e5a44]">
                    Unit Type
                  </label>
                  <select
                    value={selected.unitType}
                    onChange={(e) =>
                      updateTower({ ...selected, unitType: e.target.value as TowerUnitType })
                    }
                    className="mt-0.5 w-full rounded-lg border border-[#c5ae86] bg-white px-2.5 py-1.5 text-xs font-bold text-[#2b211c]"
                  >
                    <option value="ground">Ground Unit</option>
                    <option value="hill">Hill Unit</option>
                  </select>
                </div>
                <div>
                  <label className="text-[10px] font-extrabold uppercase tracking-wide text-[#6e5a44]">
                    Attack Type
                  </label>
                  <select
                    value={selected.attackType}
                    onChange={(e) =>
                      updateTower({ ...selected, attackType: e.target.value as AttackType })
                    }
                    className="mt-0.5 w-full rounded-lg border border-[#c5ae86] bg-white px-2.5 py-1.5 text-xs font-bold text-[#2b211c]"
                  >
                    <option value="single">Single Target</option>
                    <option value="aoe">AoE Splash</option>
                    <option value="farm">Farm Cash</option>
                  </select>
                </div>
                <div className="col-span-2">
                  <label className="text-[10px] font-extrabold uppercase tracking-wide text-[#6e5a44]">
                    Description
                  </label>
                  <input
                    type="text"
                    value={selected.description}
                    onChange={(e) => updateTower({ ...selected, description: e.target.value })}
                    className="mt-0.5 w-full rounded-lg border border-[#c5ae86] bg-white px-2.5 py-1.5 text-xs text-[#2b211c]"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Bottom Editable Upgrade Phases Table */}
          <div className="overflow-hidden rounded-2xl border-2 border-[#876035] bg-[#fbf2dd]">
            <div className="border-b border-[#c5ae86] bg-[#e6d4b1] px-3 py-2 text-[11px] font-extrabold uppercase tracking-wider text-[#5b4836]">
              Upgrade Phases (0 = Initial Placement, 1–{selected.phases.length - 1} = Upgrades)
            </div>
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-[#c5ae86] bg-[#f3e5c7] text-[11px] font-extrabold uppercase text-[#5b4836]">
                    <th className="px-3 py-2">Phase</th>
                    <th className="px-2 py-2">Cost ($)</th>
                    {selected.attackType === 'farm' ? (
                      <>
                        <th className="px-2 py-2">Amount (Paws)</th>
                        <th className="px-2 py-2" title="Number of Paw coin icons dropped visually per wave">
                          Coin FX
                        </th>
                        <th className="px-2 py-2">Gain (+Δ)</th>
                        <th className="px-2 py-2">Payback (Step / Total)</th>
                        <th className="px-2 py-2">Payout</th>
                      </>
                    ) : (
                      <>
                        <th className="px-2 py-2">Damage</th>
                        <th className="px-2 py-2">Speed (/s)</th>
                        <th className="px-2 py-2">DPS</th>
                        <th className="px-2 py-2">Range</th>
                        {selected.attackType === 'aoe' && <th className="px-2 py-2">Splash</th>}
                        <th className="px-2 py-2 text-center">Hidden Det.</th>
                      </>
                    )}
                    <th className="px-2 py-2">Ability Name</th>
                    <th className="px-3 py-2">Ability CD (s)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#dfcca8]">
                  {selected.phases.map((p, idx) => (
                    <tr
                      key={p.phase}
                      onClick={() => setPreviewPhase(idx)}
                      className={`transition ${
                        clampedPhase === idx ? 'bg-[#fff8e7]' : 'hover:bg-[#f7ebd1]'
                      }`}
                    >
                      <td className="px-3 py-2 font-pixel text-[11px] text-[#5b3f8c]">
                        {p.phase === 0 ? '0 (Base)' : `Upg ${p.phase}`}
                      </td>
                      <td className="px-2 py-2">
                        <NumericInput
                          min={0}
                          disabled={p.phase === 0}
                          value={p.upgradeCost}
                          onChange={(val) => updatePhase(idx, { upgradeCost: val })}
                          className="w-20 rounded-md border border-[#c5ae86] bg-white px-2 py-1 font-bold text-[#2b211c] disabled:bg-[#efe1c1] disabled:opacity-50"
                        />
                      </td>
                      {selected.attackType === 'farm' ? (
                        (() => {
                          const prevCash = idx > 0 ? (selected.phases[idx - 1].waveCash ?? 0) : 0;
                          const currCash = p.waveCash ?? 0;
                          const deltaCash = idx === 0 ? currCash : currCash - prevCash;
                          const stepCost = idx === 0 ? selected.price : p.upgradeCost;
                          const totalCost =
                            selected.price +
                            selected.phases
                              .slice(1, idx + 1)
                              .reduce((sum, ph) => sum + (ph.upgradeCost || 0), 0);
                          const stepWaves = deltaCash > 0 ? (stepCost / deltaCash).toFixed(2) : '∞';
                          const totalWaves = currCash > 0 ? (totalCost / currCash).toFixed(2) : '∞';
                          return (
                            <>
                              <td className="px-2 py-2">
                                <NumericInput
                                  min={0}
                                  step={5}
                                  value={currCash}
                                  onChange={(val) => updatePhase(idx, { waveCash: val })}
                                  className="w-24 rounded-md border border-[#c5ae86] bg-white px-2 py-1 font-bold text-amber-700"
                                />
                              </td>
                              <td className="px-2 py-2">
                                <NumericInput
                                  min={0}
                                  max={40}
                                  step={1}
                                  value={
                                    p.coinDropCount ??
                                    Math.min(7, Math.max(4, Math.round(currCash / 25)))
                                  }
                                  onChange={(val) => updatePhase(idx, { coinDropCount: val })}
                                  className="w-16 rounded-md border border-[#c5ae86] bg-white px-2 py-1 font-bold text-amber-700"
                                />
                              </td>
                              <td className="px-2 py-2">
                                <span className="font-mono-num inline-block rounded-md border border-[#d6c299] bg-[#f3e5c7] px-2 py-1 text-[11px] font-extrabold text-emerald-700">
                                  {deltaCash >= 0 ? `+${deltaCash}` : deltaCash}
                                </span>
                              </td>
                              <td className="px-2 py-2">
                                <span
                                  title={`Step cost ${stepCost} / +${deltaCash} = ${stepWaves} waves | Total ${totalCost} / ${currCash} = ${totalWaves} waves`}
                                  className="font-mono-num inline-block rounded-md border border-[#d6c299] bg-[#f3e5c7] px-2 py-1 text-[11px] font-extrabold text-amber-800"
                                >
                                  {stepWaves}w / {totalWaves}w
                                </span>
                              </td>
                              <td className="px-2 py-2">
                                <span className="inline-block rounded-md border border-[#d6c299] bg-[#f3e5c7] px-2.5 py-1 text-[11px] font-extrabold text-[#5b4836]">
                                  Per Wave
                                </span>
                              </td>
                            </>
                          );
                        })()
                      ) : (
                        <>
                          <td className="px-2 py-2">
                            <NumericInput
                              min={0}
                              step={0.5}
                              value={p.damage}
                              onChange={(val) => updatePhase(idx, { damage: val })}
                              className="w-16 rounded-md border border-[#c5ae86] bg-white px-2 py-1 font-bold text-rose-700"
                            />
                          </td>
                          <td className="px-2 py-2">
                            <NumericInput
                              min={0.1}
                              step={0.05}
                              value={p.speed}
                              onChange={(val) => updatePhase(idx, { speed: val })}
                              className="w-16 rounded-md border border-[#c5ae86] bg-white px-2 py-1 font-bold text-sky-700"
                            />
                          </td>
                          <td className="px-2 py-2">
                            <span className="inline-block rounded-md border border-[#d6c299] bg-[#f3e5c7] px-2 py-1 font-extrabold text-amber-800">
                              {(p.damage * p.speed).toFixed(1)}
                            </span>
                          </td>
                          <td className="px-2 py-2">
                            <NumericInput
                              min={0.5}
                              step={0.1}
                              value={p.range}
                              onChange={(val) => updatePhase(idx, { range: val })}
                              className="w-16 rounded-md border border-[#c5ae86] bg-white px-2 py-1 font-bold text-emerald-700"
                            />
                          </td>
                          {selected.attackType === 'aoe' && (
                            <td className="px-2 py-2">
                              <NumericInput
                                min={0.5}
                                step={0.1}
                                value={p.splashRadius ?? 1.5}
                                onChange={(val) => updatePhase(idx, { splashRadius: val })}
                                className="w-16 rounded-md border border-[#c5ae86] bg-white px-2 py-1 font-bold text-amber-700"
                              />
                            </td>
                          )}
                          <td className="px-2 py-2 text-center">
                            <input
                              type="checkbox"
                              checked={Boolean(p.canSeeHidden)}
                              onChange={(e) =>
                                updatePhase(idx, { canSeeHidden: e.target.checked })
                              }
                              className="h-4 w-4 accent-[#2f9e44]"
                            />
                          </td>
                        </>
                      )}
                      <td className="px-2 py-2">
                        <input
                          type="text"
                          placeholder="None"
                          value={p.abilityName ?? ''}
                          onChange={(e) =>
                            updatePhase(idx, { abilityName: e.target.value || undefined })
                          }
                          className="w-32 rounded-md border border-[#c5ae86] bg-white px-2 py-1 font-medium text-[#2b211c]"
                        />
                      </td>
                      <td className="px-3 py-2">
                        <input
                          type="number"
                          min={0}
                          placeholder="0"
                          value={p.abilityCooldown ?? ''}
                          onChange={(e) =>
                            updatePhase(idx, {
                              abilityCooldown: e.target.value ? Number(e.target.value) : undefined,
                            })
                          }
                          className="w-16 rounded-md border border-[#c5ae86] bg-white px-2 py-1 font-bold text-[#2b211c]"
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
