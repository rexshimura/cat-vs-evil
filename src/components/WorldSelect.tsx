import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Compass,
  Lock,
  MapPin,
} from 'lucide-react';
import { MapConfig, MapTheme, THEME_LABELS } from '../types/game';

interface Props {
  maps: MapConfig[];
  onSelectWorld: (theme: MapTheme) => void;
  onBack: () => void;
}

interface WorldDef {
  worldNum: number;
  theme: MapTheme;
  imageUrl: string;
  tagline: string;
  badgeColor: string;
  glowColor: string;
  rockFill: string;
  rockStroke: string;
  rockAccent: string;
  moteColor: string;
}

const WORLDS: WorldDef[] = [
  {
    worldNum: 1,
    theme: 'grass',
    imageUrl: '/assets/worlds/world-grass.png',
    tagline: 'Lush emerald meadows, wind-swayed trees, and sunlit rivers.',
    badgeColor: 'bg-emerald-600 text-white border-emerald-800',
    glowColor: 'rgba(74, 222, 128, 0.22)',
    rockFill: '#8b5e3c',
    rockStroke: '#4a301d',
    rockAccent: '#65a30d',
    moteColor: '#86efac',
  },
  {
    worldNum: 2,
    theme: 'desert',
    imageUrl: '/assets/worlds/world-desert.png',
    tagline: 'Sun-baked canyons, ancient stone ruins, and swirling desert dust.',
    badgeColor: 'bg-amber-600 text-white border-amber-800',
    glowColor: 'rgba(251, 146, 60, 0.22)',
    rockFill: '#b47b48',
    rockStroke: '#5c3a1e',
    rockAccent: '#f59e0b',
    moteColor: '#fcd34d',
  },
  {
    worldNum: 3,
    theme: 'obsidian',
    imageUrl: '/assets/worlds/world-obsidian.png',
    tagline: 'Haunted tombstones, spectral swamps, and eerie midnight fog.',
    badgeColor: 'bg-purple-800 text-white border-purple-950',
    glowColor: 'rgba(167, 139, 250, 0.24)',
    rockFill: '#474359',
    rockStroke: '#1e1b29',
    rockAccent: '#a855f7',
    moteColor: '#c084fc',
  },
];

interface FloatingRockDef {
  left: string;
  bottom: string;
  size: number;
  rot: number;
  dur: number;
  delay: number;
  accent?: boolean;
}

interface FloatingMoteDef {
  left: string;
  bottom: string;
  size: number;
  dur: number;
  delay: number;
}

const ROCKS_BY_THEME: Record<MapTheme, FloatingRockDef[]> = {
  grass: [
    { left: '24%', bottom: '46%', size: 22, rot: -14, dur: 3.8, delay: -0.3, accent: true },
    { left: '72%', bottom: '42%', size: 19, rot: 18, dur: 4.1, delay: -1.6, accent: true },
    { left: '31%', bottom: '28%', size: 17, rot: -22, dur: 3.3, delay: -0.9 },
    { left: '65%', bottom: '23%', size: 21, rot: 12, dur: 3.7, delay: -2.1, accent: true },
    { left: '41%', bottom: '11%', size: 15, rot: 9, dur: 3.0, delay: -0.5 },
    { left: '54%', bottom: '5%', size: 13, rot: -16, dur: 2.8, delay: -1.4 },
  ],
  desert: [
    { left: '22%', bottom: '52%', size: 24, rot: 10, dur: 4.0, delay: -1.2, accent: true },
    { left: '74%', bottom: '48%', size: 20, rot: -15, dur: 3.6, delay: -0.4 },
    { left: '28%', bottom: '34%', size: 18, rot: -8, dur: 3.4, delay: -1.8, accent: true },
    { left: '67%', bottom: '29%', size: 16, rot: 21, dur: 3.9, delay: -0.7 },
    { left: '37%', bottom: '15%', size: 20, rot: 14, dur: 3.2, delay: -2.3 },
    { left: '58%', bottom: '8%', size: 14, rot: -19, dur: 2.9, delay: -1.0, accent: true },
  ],
  obsidian: [
    { left: '21%', bottom: '56%', size: 23, rot: -12, dur: 4.3, delay: -0.8, accent: true },
    { left: '75%', bottom: '50%', size: 21, rot: 16, dur: 3.8, delay: -2.0, accent: true },
    { left: '30%', bottom: '37%', size: 19, rot: 11, dur: 3.5, delay: -1.3 },
    { left: '68%', bottom: '31%', size: 17, rot: -17, dur: 4.0, delay: -0.2, accent: true },
    { left: '39%', bottom: '14%', size: 16, rot: -8, dur: 3.1, delay: -1.7 },
    { left: '56%', bottom: '6%', size: 15, rot: 22, dur: 2.8, delay: -0.6, accent: true },
  ],
};

const MOTES_BY_THEME: Record<MapTheme, FloatingMoteDef[]> = {
  grass: [
    { left: '26%', bottom: '54%', size: 5, dur: 2.8, delay: -0.4 },
    { left: '71%', bottom: '50%', size: 6, dur: 3.2, delay: -1.5 },
    { left: '29%', bottom: '36%', size: 4, dur: 2.5, delay: -0.9 },
    { left: '66%', bottom: '32%', size: 5, dur: 3.0, delay: -2.1 },
    { left: '38%', bottom: '18%', size: 5, dur: 2.6, delay: -1.2 },
    { left: '58%', bottom: '13%', size: 4, dur: 2.4, delay: -0.2 },
    { left: '47%', bottom: '4%', size: 5, dur: 2.9, delay: -1.8 },
  ],
  desert: [
    { left: '20%', bottom: '58%', size: 5, dur: 2.4, delay: -1.1 },
    { left: '76%', bottom: '54%', size: 4, dur: 2.7, delay: -0.3 },
    { left: '33%', bottom: '41%', size: 6, dur: 3.1, delay: -1.7 },
    { left: '64%', bottom: '37%', size: 4, dur: 2.5, delay: -0.6 },
    { left: '42%', bottom: '21%', size: 5, dur: 2.9, delay: -2.0 },
    { left: '55%', bottom: '11%', size: 5, dur: 2.3, delay: -0.8 },
    { left: '49%', bottom: '3%', size: 4, dur: 2.6, delay: -1.4 },
  ],
  obsidian: [
    { left: '19%', bottom: '62%', size: 6, dur: 3.3, delay: -0.5 },
    { left: '77%', bottom: '57%', size: 5, dur: 2.9, delay: -1.9 },
    { left: '27%', bottom: '44%', size: 5, dur: 3.1, delay: -1.0 },
    { left: '70%', bottom: '38%', size: 6, dur: 2.7, delay: -2.2 },
    { left: '36%', bottom: '20%', size: 4, dur: 2.6, delay: -0.3 },
    { left: '60%', bottom: '14%', size: 5, dur: 3.0, delay: -1.5 },
    { left: '46%', bottom: '5%', size: 5, dur: 2.4, delay: -0.9 },
  ],
};

export const WorldSelect: React.FC<Props> = ({ maps, onSelectWorld, onBack }) => {
  const [activeIndex, setActiveIndex] = useState(0);
  const [dragOffset, setDragOffset] = useState(0);
  const dragStartX = useRef<number | null>(null);

  const clampedIndex = Math.max(0, Math.min(WORLDS.length - 1, activeIndex));
  const goPrev = () => setActiveIndex((i) => Math.max(0, i - 1));
  const goNext = () => setActiveIndex((i) => Math.min(WORLDS.length - 1, i + 1));

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') goPrev();
      if (e.key === 'ArrowRight') goNext();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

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
    if (dragOffset < -60 && clampedIndex < WORLDS.length - 1) {
      goNext();
    } else if (dragOffset > 60 && clampedIndex > 0) {
      goPrev();
    }
    dragStartX.current = null;
    setDragOffset(0);
  };

  const activeWorld = WORLDS[clampedIndex];

  return (
    <div className="animate-screen-fade relative flex h-screen w-screen flex-col overflow-hidden bg-[#151219] px-6 py-5 select-none">
      <style>{`
        @keyframes worldIslandFloat {
          0%, 100% { transform: translateY(0px); }
          50% { transform: translateY(-10px); }
        }
        @keyframes islandRockFloat {
          0%, 100% { transform: translateY(0px) rotate(var(--rock-rot, 0deg)); }
          50% { transform: translateY(-12px) rotate(calc(var(--rock-rot, 0deg) + 8deg)); }
        }
        @keyframes islandMoteDrift {
          0%, 100% { transform: translateY(0px) scale(0.85); opacity: 0.35; }
          50% { transform: translateY(-16px) scale(1.25); opacity: 0.95; }
        }
      `}</style>
      {/* Dynamic world-tinted ambient backdrop */}
      <div
        className="pointer-events-none absolute inset-0 transition-all duration-500"
        style={{
          background: `radial-gradient(circle at 50% 42%, ${activeWorld.glowColor} 0%, rgba(21, 18, 25, 0.96) 60%, #0e0b12 100%)`,
        }}
      />

      {/* Top Header */}
      <div className="animate-screen-header relative z-10 flex shrink-0 items-center justify-between">
        <div>
          <h2 className="font-pixel text-2xl text-white sm:text-3xl">SELECT WORLD</h2>
          <p className="mt-0.5 text-xs font-medium text-zinc-400">
            Swipe or use arrows to explore worlds ({clampedIndex + 1} of {WORLDS.length})
          </p>
        </div>
        <button
          onClick={onBack}
          className="pixel-btn ui-btn-blue flex items-center gap-2 px-4 py-2 text-xs"
        >
          <ArrowLeft className="h-4 w-4" />
          MENU
        </button>
      </div>

      {/* Swipeable World Island Carousel */}
      <div
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        className="relative z-10 flex min-h-0 flex-1 items-center justify-center overflow-hidden"
      >
        <button
          onClick={goPrev}
          disabled={clampedIndex === 0}
          className="pixel-btn ui-btn-brown absolute left-2 z-30 flex h-12 w-12 items-center justify-center rounded-full disabled:opacity-25 sm:left-6"
          aria-label="Previous world"
        >
          <ChevronLeft className="h-6 w-6" />
        </button>

        <div className="animate-carousel-stage relative flex h-full w-full max-w-5xl items-center justify-center overflow-visible">
          {WORLDS.map((w, idx) => {
            const offset = idx - clampedIndex;
            const isCenter = offset === 0;
            const worldMaps = maps.filter((m) => m.theme === w.theme);
            const hasMaps = worldMaps.length > 0;

            const translateX = offset * 440 + (isCenter ? dragOffset * 0.45 : dragOffset * 0.25);
            const scale = isCenter ? 1 : 0.76;
            const opacity = isCenter ? 1 : 0.45;
            const zIndex = isCenter ? 20 : 10 - Math.abs(offset);

            return (
              <div
                key={w.theme}
                onClick={() => {
                  if (!isCenter) setActiveIndex(idx);
                }}
                style={{
                  transform: `translateX(${translateX}px) scale(${scale})`,
                  opacity,
                  zIndex,
                }}
                className={`absolute flex w-full max-w-[520px] flex-col items-center transition-all duration-300 ease-out ${
                  !isCenter ? 'cursor-pointer hover:opacity-80' : ''
                }`}
              >
                {/* Single Top Pill Tag */}
                <span
                  className={`relative z-20 -mb-2 inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1 text-[11px] font-extrabold uppercase tracking-wider shadow-lg ${w.badgeColor}`}
                >
                  <Compass className="h-3.5 w-3.5" />
                  World {w.worldNum}
                </span>

                {/* Floating 2D World Island Art (Larger) + Separate Bottom Floating Rock Assets */}
                <div className="relative flex h-[440px] w-full items-center justify-center sm:h-[500px]">
                  <div
                    className="relative flex h-full w-full items-center justify-center"
                    style={{
                      animation: `worldIslandFloat 4.2s ease-in-out ${idx * -1.3}s infinite`,
                    }}
                  >
                    <div
                      className="pointer-events-none absolute inset-10 rounded-full blur-3xl"
                      style={{ background: w.glowColor }}
                    />
                    <img
                      src={w.imageUrl}
                      alt={THEME_LABELS[w.theme]}
                      draggable={false}
                      className="relative z-10 h-full w-full object-contain drop-shadow-[0_26px_34px_rgba(0,0,0,0.8)]"
                    />
                  </div>

                  {/* Independent World-Specific Floating Rock Assets & Dust Motes */}
                  <div className="pointer-events-none absolute inset-0 z-20 overflow-visible">
                    {ROCKS_BY_THEME[w.theme].map((r, rIdx) => (
                      <svg
                        key={rIdx}
                        width={r.size}
                        height={r.size}
                        viewBox="0 0 24 24"
                        className="absolute drop-shadow-[0_6px_8px_rgba(0,0,0,0.65)]"
                        style={
                          {
                            left: r.left,
                            bottom: r.bottom,
                            '--rock-rot': `${r.rot}deg`,
                            animation: `islandRockFloat ${r.dur}s ease-in-out ${r.delay}s infinite`,
                          } as React.CSSProperties
                        }
                      >
                        {w.theme === 'grass' && (
                          <>
                            {/* Rounded mossy earth clod */}
                            <path
                              d="M5 11 Q6 5 13 5 Q20 6 20 13 Q19 20 12 20 Q4 19 5 11 Z"
                              fill={w.rockFill}
                              stroke={w.rockStroke}
                              strokeWidth="2"
                              strokeLinejoin="round"
                            />
                            {r.accent && (
                              <path
                                d="M6 10 Q11 4 18 8 Q16 12 11 11 Q8 13 6 10 Z"
                                fill={w.rockAccent}
                              />
                            )}
                          </>
                        )}
                        {w.theme === 'desert' && (
                          <>
                            {/* Flat layered sandstone slab */}
                            <polygon
                              points="3,10 11,6 21,9 19,17 10,19 4,15"
                              fill={w.rockFill}
                              stroke={w.rockStroke}
                              strokeWidth="2"
                              strokeLinejoin="round"
                            />
                            <line
                              x1="5"
                              y1="13"
                              x2="19"
                              y2="12"
                              stroke={r.accent ? w.rockAccent : 'rgba(255,255,255,0.22)'}
                              strokeWidth="1.6"
                            />
                          </>
                        )}
                        {w.theme === 'obsidian' && (
                          <>
                            {/* Sharp jagged obsidian crystal spike */}
                            <polygon
                              points="12,1 19,10 15,22 9,22 5,10"
                              fill={w.rockFill}
                              stroke={w.rockStroke}
                              strokeWidth="2"
                              strokeLinejoin="round"
                            />
                            <polygon
                              points="12,2 18,10 12,15"
                              fill={r.accent ? w.rockAccent : 'rgba(255,255,255,0.2)'}
                              opacity={r.accent ? 0.85 : 0.45}
                            />
                          </>
                        )}
                      </svg>
                    ))}
                    {MOTES_BY_THEME[w.theme].map((m, mIdx) => (
                      <span
                        key={mIdx}
                        className={`absolute ${w.theme === 'obsidian' ? 'rotate-45 rounded-sm' : w.theme === 'desert' ? 'rounded-[2px]' : 'rounded-full'}`}
                        style={{
                          left: m.left,
                          bottom: m.bottom,
                          width: m.size,
                          height: m.size,
                          backgroundColor: w.moteColor,
                          boxShadow: `0 0 10px ${w.moteColor}`,
                          animation: `islandMoteDrift ${m.dur}s ease-in-out ${m.delay}s infinite`,
                        }}
                      />
                    ))}
                  </div>
                </div>

                {/* Clean Boxless Labels + CTA Button Below Island */}
                <div className="-mt-4 flex w-full max-w-[280px] flex-col items-center text-center">
                  <h3 className="text-2xl font-extrabold tracking-tight text-white drop-shadow-[0_3px_10px_rgba(0,0,0,0.9)]">
                    {THEME_LABELS[w.theme]}
                  </h3>
                  <span className="mt-0.5 mb-3 text-xs font-bold uppercase tracking-widest text-zinc-300 drop-shadow-[0_2px_6px_rgba(0,0,0,0.85)]">
                    {hasMaps
                      ? `${worldMaps.length} ${worldMaps.length === 1 ? 'Map' : 'Maps'}`
                      : 'Coming Soon'}
                  </span>

                  {hasMaps ? (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelectWorld(w.theme);
                      }}
                      className="pixel-btn ui-btn-green flex w-full items-center justify-center gap-2 py-2.5 text-xs shadow-[0_10px_24px_rgba(0,0,0,0.65)]"
                    >
                      <MapPin className="h-4 w-4" />
                      ENTER WORLD {w.worldNum}
                    </button>
                  ) : (
                    <div className="flex w-full items-center justify-center gap-2 rounded-full border border-zinc-700/80 bg-zinc-900/75 py-2.5 text-xs font-bold uppercase text-zinc-400">
                      <Lock className="h-3.5 w-3.5" />
                      No Maps Yet
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        <button
          onClick={goNext}
          disabled={clampedIndex === WORLDS.length - 1}
          className="pixel-btn ui-btn-brown absolute right-2 z-30 flex h-12 w-12 items-center justify-center rounded-full disabled:opacity-25 sm:right-6"
          aria-label="Next world"
        >
          <ChevronRight className="h-6 w-6" />
        </button>
      </div>

      {/* Pagination Dots */}
      <div className="animate-controls-in relative z-10 mt-2 flex shrink-0 items-center justify-center gap-2">
        {WORLDS.map((w, idx) => (
          <button
            key={w.theme}
            onClick={() => setActiveIndex(idx)}
            aria-label={`Select World ${w.worldNum}`}
            className={`h-2.5 rounded-full transition-all ${
              idx === clampedIndex ? 'w-8 bg-amber-400' : 'w-2.5 bg-zinc-600 hover:bg-zinc-400'
            }`}
          />
        ))}
      </div>
    </div>
  );
};
