import React, { useState } from 'react';
import { Backpack, Check, Lock, PawPrint, Sparkles, Trash2, X } from 'lucide-react';
import { TowerConfig } from '../types/game';
import { LoadoutPreset, MAX_LOADOUT_SLOTS } from '../utils/profile';
import { CatAvatar } from './CatAvatar';
import { PawCoinIcon } from './CurrencyIcon';

interface Props {
  towers: TowerConfig[];
  unlockedTowerIds: string[];
  loadouts: LoadoutPreset[];
  activeLoadoutId: string;
  onSelectActiveLoadout: (presetId: string) => void;
  onUpdateLoadout: (presetId: string, towerIds: string[]) => void;
  onClose: () => void;
}

export const LoadoutModal: React.FC<Props> = ({
  towers,
  unlockedTowerIds,
  loadouts,
  activeLoadoutId,
  onSelectActiveLoadout,
  onUpdateLoadout,
  onClose,
}) => {
  const [notice, setNotice] = useState<string | null>(null);

  const ownedTowers = towers.filter(
    (t) => t.unlockedByDefault || unlockedTowerIds.includes(t.id)
  );
  const lockedTowers = towers.filter(
    (t) => !t.unlockedByDefault && !unlockedTowerIds.includes(t.id)
  );
  const towerMap = new Map(towers.map((t) => [t.id, t]));

  const currentPreset =
    loadouts.find((l) => l.id === activeLoadoutId) ?? loadouts[0];
  const equippedIds = currentPreset?.towerIds ?? [];

  const showNotice = (msg: string) => {
    setNotice(msg);
    setTimeout(() => setNotice((prev) => (prev === msg ? null : prev)), 2200);
  };

  const handleToggleEquip = (towerId: string) => {
    if (!currentPreset) return;
    if (equippedIds.includes(towerId)) {
      onUpdateLoadout(
        currentPreset.id,
        equippedIds.filter((id) => id !== towerId)
      );
      setNotice(null);
      return;
    }
    if (equippedIds.length >= MAX_LOADOUT_SLOTS) {
      showNotice('Loadout is full (5/5) — unequip a cat first.');
      return;
    }
    onUpdateLoadout(currentPreset.id, [...equippedIds, towerId]);
    setNotice(null);
  };

  const handleUnequipSlot = (towerId: string) => {
    if (!currentPreset) return;
    onUpdateLoadout(
      currentPreset.id,
      equippedIds.filter((id) => id !== towerId)
    );
    setNotice(null);
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm select-none"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="ui-wood-frame flex max-h-[88vh] w-full max-w-4xl flex-col"
      >
        <div className="ui-parchment flex min-h-0 flex-1 flex-col overflow-hidden">
          {/* Header */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-[#c7b089] px-6 py-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-full border-2 border-[#241c29] bg-[#8b5cf6] text-white shadow">
                <Backpack className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-xl font-extrabold text-[#2b211c]">CAT LOADOUT</h2>
                <p className="text-xs font-medium text-[#6e5a44]">
                  Equip up to 5 owned Cat Defenders · Switch between 3 saved preset loadouts
                </p>
              </div>
            </div>

            <button
              onClick={onClose}
              className="pixel-btn ui-btn-red flex h-9 w-9 items-center justify-center p-0"
              title="Close Loadout"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* 3 Preset Loadout Tabs */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#d6c29d] bg-[#efe1c2] px-6 py-3">
            <div className="flex flex-wrap items-center gap-2">
              {loadouts.map((preset) => {
                const isActive = preset.id === currentPreset?.id;
                return (
                  <button
                    key={preset.id}
                    onClick={() => {
                      onSelectActiveLoadout(preset.id);
                      setNotice(null);
                    }}
                    className={`pixel-btn flex items-center gap-2 px-3.5 py-2 text-xs font-extrabold ${
                      isActive ? 'ui-btn-purple' : 'ui-btn-gold opacity-80'
                    }`}
                  >
                    <span>{preset.name}</span>
                    <span className="font-mono-num rounded-full bg-black/25 px-1.5 py-0.5 text-[10px]">
                      {preset.towerIds.length}/{MAX_LOADOUT_SLOTS}
                    </span>
                    {isActive && (
                      <span className="inline-flex items-center gap-0.5 rounded-full bg-emerald-500 px-1.5 py-0.5 text-[9px] font-black uppercase text-white">
                        <Check className="h-2.5 w-2.5" />
                        Current
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {equippedIds.length > 0 && currentPreset && (
              <button
                onClick={() => onUpdateLoadout(currentPreset.id, [])}
                className="inline-flex items-center gap-1 rounded-lg border border-[#c7b089] bg-[#fbf4e4] px-2.5 py-1.5 text-[11px] font-bold text-[#6e5a44] transition hover:border-rose-400 hover:bg-rose-50 hover:text-rose-700"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Clear Preset
              </button>
            )}
          </div>

          {/* Body */}
          <div className="min-h-0 flex-1 space-y-5 overflow-y-auto p-6">
            {/* 5 Equipped Slots */}
            <div>
              <div className="mb-2.5 flex items-center justify-between">
                <span className="text-xs font-extrabold uppercase tracking-wider text-[#5b4836]">
                  {currentPreset?.name} · Equipped Slots ({equippedIds.length}/{MAX_LOADOUT_SLOTS})
                </span>
                {notice ? (
                  <span className="text-xs font-extrabold text-rose-600">{notice}</span>
                ) : (
                  <span className="text-[11px] font-semibold text-[#7a634b]">
                    Click an equipped cat to remove it
                  </span>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
                {Array.from({ length: MAX_LOADOUT_SLOTS }).map((_, idx) => {
                  const towerId = equippedIds[idx];
                  const tower = towerId ? towerMap.get(towerId) : null;

                  if (!tower) {
                    return (
                      <div
                        key={`slot-${idx}`}
                        className="flex h-[126px] flex-col items-center justify-center gap-1.5 rounded-2xl border-2 border-dashed border-[#c7b089] bg-[#efe1c2]/65 text-[#8b7355]"
                      >
                        <PawPrint className="h-5 w-5 opacity-45" />
                        <span className="text-[11px] font-extrabold uppercase tracking-wider opacity-80">
                          Slot {idx + 1}
                        </span>
                      </div>
                    );
                  }

                  return (
                    <button
                      key={tower.id}
                      onClick={() => handleUnequipSlot(tower.id)}
                      title={`Click to unequip ${tower.name}`}
                      className="group relative flex h-[126px] flex-col items-center justify-between rounded-2xl border-2 border-[#5b3f8c] bg-[#fbf4e4] p-2.5 shadow-md transition hover:-translate-y-0.5 hover:border-rose-500"
                    >
                      <span className="absolute -right-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full border border-[#241c29] bg-[#5b3f8c] text-white shadow group-hover:bg-rose-600">
                        <X className="h-3 w-3" />
                      </span>
                      <div className="flex w-full items-center justify-between gap-1">
                        <span className="truncate text-[11px] font-extrabold text-[#2b211c]">
                          {tower.name}
                        </span>
                        <span
                          className={`shrink-0 rounded px-1 py-0.5 text-[8px] font-black uppercase text-white ${
                            tower.unitType === 'hill' ? 'bg-[#7c3aed]' : 'bg-[#2f9e44]'
                          }`}
                        >
                          {tower.unitType === 'hill' ? 'H' : 'G'}
                        </span>
                      </div>
                      <CatAvatar towerId={tower.id} size={56} />
                      <span className="font-mono-num inline-flex items-center gap-1 text-[11px] font-extrabold text-amber-700">
                        <PawCoinIcon className="h-3.5 w-3.5" />
                        {tower.price}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Owned Cats Inventory */}
            <div>
              <div className="mb-2.5 flex items-center justify-between">
                <span className="text-xs font-extrabold uppercase tracking-wider text-[#5b4836]">
                  Owned Cats Inventory ({ownedTowers.length})
                </span>
                <span className="text-[11px] font-semibold text-[#7a634b]">
                  Click any owned cat to equip or unequip
                </span>
              </div>

              <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-4">
                {ownedTowers.map((tower) => {
                  const isEquipped = equippedIds.includes(tower.id);
                  return (
                    <button
                      key={tower.id}
                      onClick={() => handleToggleEquip(tower.id)}
                      className={`flex flex-col justify-between rounded-2xl border-2 p-3 text-left transition ${
                        isEquipped
                          ? 'border-[#5b3f8c] bg-[#f3eaff] shadow-md'
                          : 'border-[#876035] bg-[#fbf4e4] shadow-sm hover:-translate-y-0.5 hover:bg-[#fffaf0]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="truncate text-sm font-extrabold text-[#2b211c]">
                          {tower.name}
                        </span>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[9px] font-black uppercase text-white ${
                            tower.unitType === 'hill' ? 'bg-[#7c3aed]' : 'bg-[#2f9e44]'
                          }`}
                        >
                          {tower.unitType}
                        </span>
                      </div>

                      <div className="my-2.5 flex justify-center rounded-xl border border-[#d4be96] bg-[#efe1c2] py-2">
                        <CatAvatar towerId={tower.id} size={58} />
                      </div>

                      <div className="flex items-center justify-between">
                        <span className="font-mono-num inline-flex items-center gap-1 text-xs font-extrabold text-amber-700">
                          <PawCoinIcon className="h-3.5 w-3.5" />
                          {tower.price}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-black uppercase ${
                            isEquipped
                              ? 'bg-[#5b3f8c] text-white'
                              : 'bg-[#e2cfa8] text-[#4b3826]'
                          }`}
                        >
                          {isEquipped ? (
                            <>
                              <Check className="h-3 w-3" />
                              Equipped
                            </>
                          ) : (
                            <>
                              <Sparkles className="h-3 w-3" />
                              Equip
                            </>
                          )}
                        </span>
                      </div>
                    </button>
                  );
                })}

                {lockedTowers.map((tower) => (
                  <div
                    key={tower.id}
                    className="flex flex-col justify-between rounded-2xl border-2 border-dashed border-[#c7b089] bg-[#efe1c2]/55 p-3 opacity-65"
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="truncate text-sm font-extrabold text-[#5b4836]">
                        {tower.name}
                      </span>
                      <Lock className="h-3.5 w-3.5 text-[#7a634b]" />
                    </div>
                    <div className="my-2.5 flex justify-center rounded-xl border border-[#d4be96] bg-[#e5d4b0]/70 py-2 grayscale">
                      <CatAvatar towerId={tower.id} size={58} />
                    </div>
                    <div className="text-center text-[10px] font-extrabold uppercase tracking-wide text-[#7a634b]">
                      Unlock in Shop
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
