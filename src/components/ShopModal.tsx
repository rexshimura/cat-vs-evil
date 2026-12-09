import React from 'react';
import { Check, Crosshair, Lock, ShoppingBag, Swords, X, Zap } from 'lucide-react';
import { TowerConfig } from '../types/game';
import { CatAvatar } from './CatAvatar';
import { FishGemIcon, PawCoinIcon } from './CurrencyIcon';

interface Props {
  towers: TowerConfig[];
  fish: number;
  unlockedTowerIds: string[];
  onBuyTower: (tower: TowerConfig) => void;
  onClose: () => void;
}

export const ShopModal: React.FC<Props> = ({
  towers,
  fish,
  unlockedTowerIds,
  onBuyTower,
  onClose,
}) => {
  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="ui-wood-frame flex max-h-[86vh] w-full max-w-4xl flex-col"
      >
        <div className="ui-parchment flex min-h-0 flex-1 flex-col overflow-hidden">
          {/* Header */}
          <div className="flex items-center justify-between border-b-2 border-[#c7b089] px-6 py-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-full border-2 border-[#241c29] bg-[#5fa8d3] text-white shadow">
                <ShoppingBag className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-xl font-extrabold text-[#2b211c]">CAT SHOP</h2>
                <p className="text-xs font-medium text-[#6e5a44]">
                  Spend Fish earned from battles to permanently unlock new Cat Defenders!
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="ui-currency-pill flex items-center gap-2 px-3.5 py-1.5 text-sm font-extrabold text-white">
                <FishGemIcon className="h-5 w-5" />
                <span className="font-mono-num">{fish}</span>
              </div>
              <button
                onClick={onClose}
                className="pixel-btn ui-btn-red flex h-9 w-9 items-center justify-center p-0"
                title="Close Shop"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Tower Cards */}
          <div className="grid min-h-0 flex-1 gap-4 overflow-y-auto p-6 sm:grid-cols-2 lg:grid-cols-3">
            {towers.map((tower) => {
              const owned = tower.unlockedByDefault || unlockedTowerIds.includes(tower.id);
              const cost = tower.fishCost ?? 0;
              const canAfford = fish >= cost;
              const p0 = tower.phases[0];

              return (
                <div
                  key={tower.id}
                  className="flex flex-col justify-between rounded-2xl border-2 border-[#876035] bg-[#fbf4e4] p-4 shadow-md"
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="font-extrabold text-[#2b211c]">{tower.name}</span>
                      <span
                        className={`rounded-full border border-[#241c29]/30 px-2 py-0.5 text-[10px] font-bold uppercase ${
                          tower.unitType === 'hill'
                            ? 'bg-purple-200 text-purple-900'
                            : 'bg-emerald-200 text-emerald-900'
                        }`}
                      >
                        {tower.unitType}
                      </span>
                    </div>

                    <div className="my-3 flex justify-center rounded-xl border-2 border-[#d4be96] bg-[#efe1c2] py-3">
                      <CatAvatar towerId={tower.id} size={72} />
                    </div>

                    <p className="text-xs leading-snug text-[#5e4c3a]">{tower.description}</p>

                    <div className="font-mono-num mt-3 flex items-center justify-between rounded-lg bg-[#e6d5b3] px-2.5 py-1.5 text-[11px] font-bold text-[#3b2f23]">
                      <span className="flex items-center gap-1" title="Damage">
                        <Swords className="h-3.5 w-3.5 text-red-700" />
                        {p0.damage}
                      </span>
                      <span className="flex items-center gap-1" title="Speed">
                        <Zap className="h-3.5 w-3.5 text-amber-700" />
                        {p0.speed}/s
                      </span>
                      <span className="flex items-center gap-1" title="Range">
                        <Crosshair className="h-3.5 w-3.5 text-stone-700" />
                        {p0.range}
                      </span>
                      <span className="flex items-center gap-1" title="Deploy Cost (Paws)">
                        <PawCoinIcon className="h-4 w-4" />
                        {tower.price}
                      </span>
                    </div>
                  </div>

                  <div className="mt-4">
                    {owned ? (
                      <div className="flex items-center justify-center gap-1.5 rounded-full border-2 border-[#569138]/40 bg-emerald-100 py-2 text-xs font-extrabold text-emerald-800">
                        <Check className="h-4 w-4" />
                        OWNED
                      </div>
                    ) : (
                      <button
                        disabled={!canAfford}
                        onClick={() => onBuyTower(tower)}
                        className="pixel-btn ui-btn-green flex w-full items-center justify-center gap-2 py-2 text-xs"
                      >
                        {canAfford ? (
                          <FishGemIcon className="h-4 w-4" />
                        ) : (
                          <Lock className="h-3.5 w-3.5" />
                        )}
                        UNLOCK ({cost} FISH)
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
