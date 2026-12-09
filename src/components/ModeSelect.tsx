import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Layers,
  Lock,
  Play,
} from 'lucide-react';
import { GamemodeConfig, getMapDifficulty, MapConfig } from '../types/game';
import { FishGemIcon } from './CurrencyIcon';

interface Props {
  map: MapConfig;
  gamemodes: GamemodeConfig[];
  onSelectMode: (mode: GamemodeConfig) => void;
  onBack: () => void;
}

type ModeKey = 'easy' | 'casual' | 'hell' | 'fallen' | 'anomaly';

interface ModeVisual {
  modeKey: ModeKey;
  imageUrl: string;
  glowColor: string;
  accentBadge: string;
  particleColor: string;
  particleGlow: string;
}

interface ModeParticleDef {
  left: string;
  bottom: string;
  size: number;
  dur: number;
  delay: number;
  rot: number;
  isMote?: boolean;
  isBar?: boolean;
  altColor?: string;
}

const MODE_PARTICLES: Record<ModeKey, ModeParticleDef[]> = {
  easy: [
    { left: '22%', bottom: '68%', size: 15, dur: 3.4, delay: -0.3, rot: -18 },
    { left: '74%', bottom: '58%', size: 13, dur: 3.9, delay: -1.4, rot: 22 },
    { left: '25%', bottom: '32%', size: 12, dur: 3.1, delay: -2.0, rot: 14 },
    { left: '72%', bottom: '24%', size: 14, dur: 3.7, delay: -0.8, rot: -24 },
    { left: '30%', bottom: '48%', size: 5, dur: 2.5, delay: -0.5, rot: 0, isMote: true },
    { left: '68%', bottom: '42%', size: 6, dur: 2.9, delay: -1.7, rot: 0, isMote: true },
    { left: '42%', bottom: '18%', size: 4, dur: 2.4, delay: -1.1, rot: 0, isMote: true },
    { left: '61%', bottom: '73%', size: 5, dur: 3.0, delay: -2.2, rot: 0, isMote: true },
  ],
  casual: [
    { left: '20%', bottom: '64%', size: 16, dur: 3.2, delay: -0.6, rot: 10 },
    { left: '75%', bottom: '72%', size: 14, dur: 2.8, delay: -1.5, rot: -12 },
    { left: '77%', bottom: '42%', size: 15, dur: 3.5, delay: -0.2, rot: 18 },
    { left: '24%', bottom: '26%', size: 12, dur: 3.0, delay: -1.9, rot: -8 },
    { left: '31%', bottom: '77%', size: 5, dur: 2.3, delay: -0.9, rot: 0, isMote: true },
    { left: '65%', bottom: '56%', size: 6, dur: 2.7, delay: -1.3, rot: 0, isMote: true },
    { left: '34%', bottom: '17%', size: 5, dur: 2.5, delay: -2.1, rot: 0, isMote: true },
    { left: '63%', bottom: '20%', size: 4, dur: 2.4, delay: -0.4, rot: 0, isMote: true },
  ],
  hell: [
    { left: '24%', bottom: '18%', size: 22, dur: 1.8, delay: -0.2, rot: -8 },
    { left: '72%', bottom: '20%', size: 20, dur: 2.1, delay: -0.9, rot: 10 },
    { left: '34%', bottom: '12%', size: 18, dur: 1.6, delay: -1.4, rot: 6 },
    { left: '62%', bottom: '14%', size: 24, dur: 2.0, delay: -0.5, rot: -12 },
    { left: '20%', bottom: '36%', size: 16, dur: 1.9, delay: -1.1, rot: -14 },
    { left: '76%', bottom: '38%', size: 17, dur: 1.7, delay: -0.7, rot: 15 },
    { left: '46%', bottom: '10%', size: 15, dur: 1.5, delay: -1.7, rot: 4 },
    { left: '28%', bottom: '26%', size: 5, dur: 1.4, delay: -0.3, rot: 0, isMote: true, altColor: '#facc15' },
    { left: '69%', bottom: '28%', size: 6, dur: 1.7, delay: -1.2, rot: 0, isMote: true, altColor: '#fb923c' },
    { left: '39%', bottom: '22%', size: 4, dur: 1.3, delay: -0.8, rot: 0, isMote: true, altColor: '#fef08a' },
    { left: '57%', bottom: '24%', size: 5, dur: 1.6, delay: -1.5, rot: 0, isMote: true, altColor: '#fb923c' },
    { left: '50%', bottom: '18%', size: 4, dur: 1.5, delay: -0.1, rot: 0, isMote: true, altColor: '#facc15' },
  ],
  fallen: [
    { left: '20%', bottom: '92%', size: 14, dur: 3.6, delay: -0.2, rot: 15, altColor: '#e0f2fe' },
    { left: '34%', bottom: '95%', size: 12, dur: 4.1, delay: -1.4, rot: -20, altColor: '#bae6fd' },
    { left: '50%', bottom: '90%', size: 15, dur: 3.8, delay: -2.6, rot: 35, altColor: '#93c5fd' },
    { left: '66%', bottom: '94%', size: 13, dur: 4.3, delay: -0.9, rot: -30, altColor: '#e0f2fe' },
    { left: '78%', bottom: '88%', size: 14, dur: 3.5, delay: -2.0, rot: 10, altColor: '#bae6fd' },
    { left: '26%', bottom: '84%', size: 11, dur: 4.5, delay: -3.1, rot: -15, altColor: '#60a5fa' },
    { left: '72%', bottom: '86%', size: 12, dur: 4.0, delay: -1.7, rot: 25, altColor: '#e0f2fe' },
    { left: '16%', bottom: '90%', size: 5, dur: 3.2, delay: -0.4, rot: 0, isMote: true, altColor: '#e0f2fe' },
    { left: '29%', bottom: '94%', size: 4, dur: 3.7, delay: -1.6, rot: 0, isMote: true, altColor: '#93c5fd' },
    { left: '41%', bottom: '92%', size: 6, dur: 3.0, delay: -0.8, rot: 0, isMote: true, altColor: '#ffffff' },
    { left: '47%', bottom: '96%', size: 4, dur: 3.9, delay: -2.2, rot: 0, isMote: true, altColor: '#bae6fd' },
    { left: '56%', bottom: '91%', size: 5, dur: 3.4, delay: -1.1, rot: 0, isMote: true, altColor: '#ffffff' },
    { left: '63%', bottom: '95%', size: 4, dur: 4.1, delay: -2.8, rot: 0, isMote: true, altColor: '#60a5fa' },
    { left: '70%', bottom: '89%', size: 5, dur: 3.3, delay: -0.5, rot: 0, isMote: true, altColor: '#e0f2fe' },
    { left: '82%', bottom: '93%', size: 4, dur: 3.8, delay: -1.9, rot: 0, isMote: true, altColor: '#bae6fd' },
    { left: '23%', bottom: '86%', size: 4, dur: 3.5, delay: -2.4, rot: 0, isMote: true, altColor: '#ffffff' },
    { left: '60%', bottom: '85%', size: 5, dur: 3.6, delay: -0.1, rot: 0, isMote: true, altColor: '#93c5fd' },
    { left: '38%', bottom: '88%', size: 4, dur: 4.2, delay: -3.0, rot: 0, isMote: true, altColor: '#e0f2fe' },
  ],
  anomaly: [
    { left: '14%', bottom: '82%', size: 28, dur: 0.65, delay: -0.1, rot: 0, isBar: true, altColor: '#a855f7' },
    { left: '64%', bottom: '78%', size: 32, dur: 0.72, delay: -0.4, rot: 0, isBar: true, altColor: '#e879f9' },
    { left: '18%', bottom: '66%', size: 22, dur: 0.58, delay: -0.2, rot: 0, isBar: true, altColor: '#c084fc' },
    { left: '70%', bottom: '62%', size: 26, dur: 0.80, delay: -0.5, rot: 0, isBar: true, altColor: '#9333ea' },
    { left: '12%', bottom: '52%', size: 34, dur: 0.70, delay: -0.3, rot: 0, isBar: true, altColor: '#d8b4fe' },
    { left: '62%', bottom: '48%', size: 30, dur: 0.62, delay: -0.6, rot: 0, isBar: true, altColor: '#a855f7' },
    { left: '20%', bottom: '38%', size: 24, dur: 0.76, delay: -0.15, rot: 0, isBar: true, altColor: '#e879f9' },
    { left: '68%', bottom: '34%', size: 28, dur: 0.68, delay: -0.45, rot: 0, isBar: true, altColor: '#c084fc' },
    { left: '16%', bottom: '24%', size: 26, dur: 0.74, delay: -0.25, rot: 0, isBar: true, altColor: '#9333ea' },
    { left: '64%', bottom: '19%', size: 24, dur: 0.60, delay: -0.55, rot: 0, isBar: true, altColor: '#e879f9' },
    { left: '22%', bottom: '72%', size: 13, dur: 0.85, delay: -0.2, rot: 0, altColor: '#e879f9' },
    { left: '76%', bottom: '68%', size: 15, dur: 0.92, delay: -0.6, rot: 45, altColor: '#a855f7' },
    { left: '24%', bottom: '44%', size: 12, dur: 0.78, delay: -0.4, rot: 0, altColor: '#c084fc' },
    { left: '74%', bottom: '36%', size: 14, dur: 0.88, delay: -0.7, rot: 45, altColor: '#d8b4fe' },
    { left: '34%', bottom: '84%', size: 11, dur: 0.75, delay: -0.3, rot: 0, altColor: '#9333ea' },
    { left: '60%', bottom: '86%', size: 12, dur: 0.82, delay: -0.5, rot: 0, altColor: '#e879f9' },
    { left: '28%', bottom: '22%', size: 10, dur: 0.69, delay: -0.1, rot: 45, altColor: '#a855f7' },
    { left: '70%', bottom: '25%', size: 11, dur: 0.77, delay: -0.6, rot: 0, altColor: '#c084fc' },
    { left: '29%', bottom: '79%', size: 6, dur: 0.55, delay: -0.1, rot: 0, isMote: true, altColor: '#d8b4fe' },
    { left: '67%', bottom: '81%', size: 5, dur: 0.62, delay: -0.4, rot: 0, isMote: true, altColor: '#e879f9' },
    { left: '19%', bottom: '60%', size: 6, dur: 0.58, delay: -0.3, rot: 0, isMote: true, altColor: '#a855f7' },
    { left: '79%', bottom: '56%', size: 5, dur: 0.66, delay: -0.2, rot: 0, isMote: true, altColor: '#c084fc' },
    { left: '26%', bottom: '46%', size: 5, dur: 0.52, delay: -0.5, rot: 0, isMote: true, altColor: '#f0abfc' },
    { left: '73%', bottom: '42%', size: 6, dur: 0.60, delay: -0.15, rot: 0, isMote: true, altColor: '#9333ea' },
    { left: '36%', bottom: '17%', size: 5, dur: 0.64, delay: -0.45, rot: 0, isMote: true, altColor: '#e879f9' },
    { left: '62%', bottom: '18%', size: 6, dur: 0.54, delay: -0.25, rot: 0, isMote: true, altColor: '#d8b4fe' },
  ],
};

function getModeVisual(mode: GamemodeConfig): ModeVisual {
  const key = `${mode.id} ${mode.name}`.toLowerCase();
  if (key.includes('challenge') || key.includes('casual')) {
    return {
      modeKey: 'casual',
      imageUrl: '/assets/modes/casual.png',
      glowColor: 'rgba(251, 191, 36, 0.28)',
      accentBadge: 'border-amber-700 bg-amber-500 text-zinc-950',
      particleColor: '#fde047',
      particleGlow: '#f59e0b',
    };
  }
  if (key.includes('hell') || key.includes('hard')) {
    return {
      modeKey: 'hell',
      imageUrl: '/assets/modes/hell.png',
      glowColor: 'rgba(239, 68, 68, 0.30)',
      accentBadge: 'border-red-900 bg-red-600 text-white',
      particleColor: '#f87171',
      particleGlow: '#dc2626',
    };
  }
  if (key.includes('fallen')) {
    return {
      modeKey: 'fallen',
      imageUrl: '/assets/modes/fallen.png',
      glowColor: 'rgba(29, 78, 216, 0.42)',
      accentBadge: 'border-blue-950 bg-blue-800 text-white',
      particleColor: '#bae6fd',
      particleGlow: '#1d4ed8',
    };
  }
  if (key.includes('anomaly') || key.includes('insane')) {
    return {
      modeKey: 'anomaly',
      imageUrl: '/assets/modes/anomaly.png',
      glowColor: 'rgba(168, 85, 247, 0.32)',
      accentBadge: 'border-purple-950 bg-purple-700 text-white',
      particleColor: '#d8b4fe',
      particleGlow: '#a855f7',
    };
  }
  return {
    modeKey: 'easy',
    imageUrl: '/assets/modes/easy.png',
    glowColor: 'rgba(74, 222, 128, 0.26)',
    accentBadge: 'border-emerald-800 bg-emerald-600 text-white',
    particleColor: '#86efac',
    particleGlow: '#22c55e',
  };
}

export const ModeSelect: React.FC<Props> = ({ map, gamemodes, onSelectMode, onBack }) => {
  const [activeIndex, setActiveIndex] = useState(0);
  const [dragOffset, setDragOffset] = useState(0);
  const dragStartX = useRef<number | null>(null);

  const clampedIndex = Math.max(0, Math.min(gamemodes.length - 1, activeIndex));

  const goPrev = () => setActiveIndex((i) => Math.max(0, i - 1));
  const goNext = () => setActiveIndex((i) => Math.min(gamemodes.length - 1, i + 1));

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') goPrev();
      if (e.key === 'ArrowRight') goNext();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [gamemodes.length]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button')) return;
    dragStartX.current = e.clientX;
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragStartX.current === null) return;
    setDragOffset(e.clientX - dragStartX.current);
  };

  const handlePointerUp = () => {
    if (dragStartX.current === null) return;
    if (dragOffset < -60 && clampedIndex < gamemodes.length - 1) {
      goNext();
    } else if (dragOffset > 60 && clampedIndex > 0) {
      goPrev();
    }
    dragStartX.current = null;
    setDragOffset(0);
  };

  const activeMode = gamemodes[clampedIndex];
  const activeVisual = activeMode ? getModeVisual(activeMode) : getModeVisual({ id: 'easy', name: 'Easy', description: '', startingCash: 0, baseHp: 0, waves: [] });

  return (
    <div className="animate-screen-fade relative flex h-screen w-screen flex-col overflow-hidden bg-[#151219] px-6 py-5 select-none">
      <style>{`
        @keyframes modeStatueFloat {
          0%, 100% { transform: translateY(0px); }
          50% { transform: translateY(-10px); }
        }
        @keyframes modeParticleDrift {
          0%, 100% { transform: translateY(0px) rotate(var(--p-rot, 0deg)) scale(0.9); opacity: 0.45; }
          50% { transform: translateY(-16px) rotate(calc(var(--p-rot, 0deg) + 12deg)) scale(1.15); opacity: 1; }
        }
        @keyframes modeFlameRise {
          0% { transform: translateY(10px) translateX(0px) rotate(var(--p-rot, 0deg)) scale(0.75); opacity: 0; }
          20% { opacity: 0.95; }
          60% { transform: translateY(-28px) translateX(4px) rotate(calc(var(--p-rot, 0deg) - 6deg)) scale(1.12); opacity: 0.9; }
          100% { transform: translateY(-64px) translateX(-3px) rotate(calc(var(--p-rot, 0deg) + 8deg)) scale(0.45); opacity: 0; }
        }
        @keyframes modeFrostFall {
          0% { transform: translateY(0px) translateX(-5px) rotate(var(--p-rot, 0deg)) scale(0.8); opacity: 0; }
          15% { opacity: 0.95; }
          55% { transform: translateY(130px) translateX(8px) rotate(calc(var(--p-rot, 0deg) + 22deg)) scale(1.05); opacity: 0.9; }
          85% { opacity: 0.65; }
          100% { transform: translateY(250px) translateX(-4px) rotate(calc(var(--p-rot, 0deg) + 45deg)) scale(0.55); opacity: 0; }
        }
        @keyframes modeDarkBlueAura {
          0%, 100% { transform: scale(0.92); opacity: 0.55; }
          50% { transform: scale(1.14); opacity: 0.95; }
        }
        @keyframes modeGlitchJitter {
          0%, 100% { transform: translate(0px, 0px) scaleX(1); opacity: 0.9; }
          20% { transform: translate(-7px, 3px) scaleX(1.35); opacity: 0.35; }
          40% { transform: translate(6px, -4px) scaleX(0.7); opacity: 1; }
          60% { transform: translate(-4px, -6px) scaleX(1.2); opacity: 0.2; }
          80% { transform: translate(8px, 2px) scaleX(0.85); opacity: 0.95; }
        }
      `}</style>
      {/* Difficulty-tinted ambient backdrop */}
      <div
        className="pointer-events-none absolute inset-0 transition-all duration-500"
        style={{
          background: `radial-gradient(circle at 50% 42%, ${activeVisual.glowColor} 0%, rgba(21, 18, 25, 0.96) 62%, #0e0b12 100%)`,
        }}
      />

      {/* Top Header */}
      <div className="animate-screen-header relative z-10 flex shrink-0 items-center justify-between">
        <div>
          <div className="flex items-center gap-2">
            <p className="text-xs font-bold uppercase tracking-widest text-amber-400">
              Map: {map.name}
            </p>
            {(() => {
              const diff = getMapDifficulty(map);
              return (
                <span
                  className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-extrabold uppercase ${diff.badgeClass}`}
                >
                  <img
                    src={diff.iconUrl}
                    alt={diff.label}
                    className="h-3.5 w-3.5 object-contain"
                  />
                  {diff.label}
                </span>
              );
            })()}
          </div>
          <h2 className="font-pixel mt-0.5 text-2xl text-white sm:text-3xl">SELECT GAMEMODE</h2>
        </div>
        <button
          onClick={onBack}
          className="pixel-btn ui-btn-blue flex items-center gap-2 px-4 py-2 text-xs"
        >
          <ArrowLeft className="h-4 w-4" />
          MAPS
        </button>
      </div>

      {/* Swipeable Gamemode Card Carousel */}
      <div
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerUp}
        className="relative z-10 flex min-h-0 flex-1 cursor-grab items-center justify-center active:cursor-grabbing"
      >
        <button
          onClick={goPrev}
          disabled={clampedIndex === 0}
          className="pixel-btn ui-btn-purple absolute left-2 z-30 flex h-12 w-12 items-center justify-center sm:left-8"
          title="Previous Mode"
        >
          <ChevronLeft className="h-6 w-6" />
        </button>

        <div className="animate-carousel-stage relative flex h-full w-full max-w-5xl items-center justify-center overflow-visible">
          {gamemodes.map((mode, idx) => {
            const offset = idx - clampedIndex;
            if (Math.abs(offset) > 2) return null;

            const isCenter = offset === 0;
            const visual = getModeVisual(mode);
            const isComingSoon = Boolean(mode.comingSoon);
            const maxFishReward = mode.waves.length * 10 + 50;

            const translateX = offset * 430 + (isCenter ? dragOffset * 0.45 : dragOffset * 0.25);
            const scale = isCenter ? 1 : Math.abs(offset) === 1 ? 0.76 : 0.62;
            const opacity = isCenter ? 1 : Math.abs(offset) === 1 ? 0.45 : 0.16;
            const zIndex = isCenter ? 20 : 10 - Math.abs(offset);

            return (
              <div
                key={mode.id}
                onClick={() => {
                  if (!isCenter) setActiveIndex(idx);
                }}
                style={{
                  transform: `translateX(${translateX}px) scale(${scale})`,
                  opacity,
                  zIndex,
                }}
                className={`absolute flex w-full max-w-[460px] flex-col items-center transition-all duration-300 ease-out ${
                  !isCenter ? 'cursor-pointer hover:opacity-80' : ''
                }`}
              >
                {/* Top Pills: Number of Waves & Fish You Get */}
                <div className="relative z-20 mb-1 flex flex-wrap items-center justify-center gap-2">
                  {isComingSoon ? (
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-purple-950 bg-purple-700 px-3.5 py-1 text-[11px] font-extrabold uppercase tracking-wider text-white shadow-lg">
                      <Lock className="h-3.5 w-3.5" />
                      Coming Soon
                    </span>
                  ) : (
                    <>
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider shadow-lg ${visual.accentBadge}`}
                      >
                        <Layers className="h-3.5 w-3.5" />
                        {mode.waves.length} Waves
                      </span>
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-sky-900 bg-sky-600 px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider text-white shadow-lg">
                        <FishGemIcon className="h-4 w-4" />
                        +{maxFishReward} Fish
                      </span>
                    </>
                  )}
                </div>

                {/* Large Floating Sculpted Cat Difficulty Statue + Theme Particles */}
                <div className="relative flex h-[340px] w-full items-center justify-center sm:h-[400px]">
                  <div
                    className="relative flex h-full w-full items-center justify-center"
                    style={{
                      animation: `modeStatueFloat 4.2s ease-in-out ${idx * -1.1}s infinite`,
                    }}
                  >
                    <div
                      className="pointer-events-none absolute inset-10 rounded-full blur-3xl"
                      style={{
                        background:
                          visual.modeKey === 'fallen'
                            ? 'radial-gradient(circle, rgba(30,64,175,0.68) 0%, rgba(23,37,84,0.45) 55%, rgba(15,23,42,0) 100%)'
                            : visual.glowColor,
                        animation:
                          visual.modeKey === 'fallen'
                            ? 'modeDarkBlueAura 3.2s ease-in-out infinite'
                            : undefined,
                      }}
                    />
                    <img
                      src={visual.imageUrl}
                      alt={mode.name}
                      draggable={false}
                      className="relative z-10 h-full w-full object-contain drop-shadow-[0_26px_34px_rgba(0,0,0,0.85)]"
                    />
                  </div>

                  {/* Independent Difficulty-Themed Floating Particles */}
                  <div className="pointer-events-none absolute inset-0 z-20 overflow-visible">
                    {MODE_PARTICLES[visual.modeKey].map((p, pIdx) => {
                      const color = p.altColor ?? visual.particleColor;
                      const anim =
                        visual.modeKey === 'hell'
                          ? `modeFlameRise ${p.dur}s ease-out ${p.delay}s infinite`
                          : visual.modeKey === 'fallen'
                            ? `modeFrostFall ${p.dur}s ease-in-out ${p.delay}s infinite`
                            : visual.modeKey === 'anomaly'
                              ? `modeGlitchJitter ${p.dur}s steps(2, end) ${p.delay}s infinite`
                              : `modeParticleDrift ${p.dur}s ease-in-out ${p.delay}s infinite`;

                      if (p.isBar) {
                        return (
                          <span
                            key={pIdx}
                            className="absolute rounded-[1px]"
                            style={
                              {
                                left: p.left,
                                bottom: p.bottom,
                                width: p.size,
                                height: 3,
                                backgroundColor: color,
                                boxShadow: `0 0 8px ${color}`,
                                animation: anim,
                              } as React.CSSProperties
                            }
                          />
                        );
                      }

                      if (p.isMote) {
                        return (
                          <span
                            key={pIdx}
                            className={`absolute ${visual.modeKey === 'anomaly' ? 'rounded-[1px]' : 'rounded-full'}`}
                            style={
                              {
                                left: p.left,
                                bottom: p.bottom,
                                width: p.size,
                                height: p.size,
                                backgroundColor: color,
                                boxShadow: `0 0 10px ${visual.particleGlow}`,
                                '--p-rot': `${p.rot}deg`,
                                animation: anim,
                              } as React.CSSProperties
                            }
                          />
                        );
                      }

                      return (
                        <svg
                          key={pIdx}
                          width={p.size}
                          height={p.size}
                          viewBox="0 0 24 24"
                          className="absolute"
                          style={
                            {
                              left: p.left,
                              bottom: p.bottom,
                              filter: `drop-shadow(0 0 6px ${visual.particleGlow})`,
                              '--p-rot': `${p.rot}deg`,
                              animation: anim,
                            } as React.CSSProperties
                          }
                        >
                          {visual.modeKey === 'easy' && (
                            <path
                              d="M12 2 C18 6 20 14 12 22 C4 14 6 6 12 2 Z"
                              fill={color}
                            />
                          )}
                          {visual.modeKey === 'casual' && (
                            <path
                              d="M12 1 L14.8 9.2 L23 12 L14.8 14.8 L12 23 L9.2 14.8 L1 12 L9.2 9.2 Z"
                              fill={color}
                            />
                          )}
                          {visual.modeKey === 'hell' && (
                            <>
                              {/* Outer crimson flame tongue + bright inner fire core */}
                              <path
                                d="M12 1 C16 7 20 11 18 17 C16.5 21 14 23 12 23 C10 23 7.5 21 6 17 C4 11 9 7 12 1 Z"
                                fill="#ef4444"
                              />
                              <path
                                d="M12 8 C14.5 12 15.5 15 14.5 18.5 C13.8 20.5 12.8 21.5 12 21.5 C11.2 21.5 10.2 20.5 9.5 18.5 C8.5 15 9.8 12 12 8 Z"
                                fill="#facc15"
                              />
                            </>
                          )}
                          {visual.modeKey === 'fallen' && (
                            <>
                              {/* Sharp cold icy crystal / frost shard */}
                              <polygon
                                points="12,1 16,9 22,12 16,15 12,23 8,15 2,12 8,9"
                                fill={color}
                                opacity="0.9"
                              />
                              <polygon
                                points="12,4 14.5,12 12,20 9.5,12"
                                fill="#ffffff"
                                opacity="0.65"
                              />
                            </>
                          )}
                          {visual.modeKey === 'anomaly' && (
                            <rect
                              x="4"
                              y="4"
                              width="16"
                              height="16"
                              rx="1"
                              fill={color}
                            />
                          )}
                        </svg>
                      );
                    })}
                  </div>
                </div>

                {/* Boxless Difficulty Label + Essential Info + CTA Button */}
                <div className="-mt-2 flex w-full max-w-[280px] flex-col items-center text-center">
                  <h3 className="text-2xl font-extrabold tracking-tight text-white drop-shadow-[0_3px_10px_rgba(0,0,0,0.9)]">
                    {mode.name}
                  </h3>
                  <span className="mt-0.5 mb-3 text-xs font-bold uppercase tracking-widest text-zinc-300 drop-shadow-[0_2px_6px_rgba(0,0,0,0.85)]">
                    {isComingSoon
                      ? 'Extreme Chaos'
                      : `${mode.startingCash} Paws · ${mode.baseHp} HP`}
                  </span>

                  {isComingSoon ? (
                    <button
                      disabled
                      className="pixel-btn flex w-full cursor-not-allowed items-center justify-center gap-2 bg-[#6d5c78] py-2.5 text-xs text-[#e8dcf2] opacity-80"
                    >
                      <Lock className="h-3.5 w-3.5" />
                      COMING SOON
                    </button>
                  ) : (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelectMode(mode);
                      }}
                      className="pixel-btn ui-btn-green flex w-full items-center justify-center gap-2 py-2.5 text-xs shadow-[0_10px_24px_rgba(0,0,0,0.65)]"
                    >
                      <Play className="h-4 w-4 fill-white" />
                      DEPLOY IN {mode.name.toUpperCase()}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        <button
          onClick={goNext}
          disabled={clampedIndex === gamemodes.length - 1}
          className="pixel-btn ui-btn-purple absolute right-2 z-30 flex h-12 w-12 items-center justify-center sm:right-8"
          title="Next Mode"
        >
          <ChevronRight className="h-6 w-6" />
        </button>
      </div>

      {/* Bottom Pagination Dots */}
      <div className="animate-controls-in relative z-10 mt-2 flex shrink-0 items-center justify-center gap-2">
        {gamemodes.map((m, idx) => (
          <button
            key={m.id}
            onClick={() => setActiveIndex(idx)}
            title={m.name}
            className={`h-2.5 rounded-full transition-all ${
              idx === clampedIndex ? 'w-8 bg-amber-400' : 'w-2.5 bg-zinc-600 hover:bg-zinc-400'
            }`}
          />
        ))}
      </div>
    </div>
  );
};
