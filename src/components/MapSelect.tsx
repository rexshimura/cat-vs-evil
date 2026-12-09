import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  MapPin,
  Moon,
  Route,
  ShieldAlert,
  Sun,
  Sunset,
} from 'lucide-react';
import { getMapDifficulty, MapConfig, THEME_LABELS } from '../types/game';
import { MapPreviewCanvas } from './MapPreviewCanvas';

interface Props {
  maps: MapConfig[];
  worldTitle?: string;
  onSelectMap: (map: MapConfig) => void;
  onBack: () => void;
}

export const MapSelect: React.FC<Props> = ({ maps, worldTitle, onSelectMap, onBack }) => {
  const [activeIndex, setActiveIndex] = useState(0);
  const [dragOffset, setDragOffset] = useState(0);
  const dragStartX = useRef<number | null>(null);

  const clampedIndex = Math.max(0, Math.min(maps.length - 1, activeIndex));

  const goPrev = () => setActiveIndex((i) => Math.max(0, i - 1));
  const goNext = () => setActiveIndex((i) => Math.min(maps.length - 1, i + 1));

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') goPrev();
      if (e.key === 'ArrowRight') goNext();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [maps.length]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    // Ignore drags starting on buttons
    if ((e.target as HTMLElement).closest('button')) return;
    dragStartX.current = e.clientX;
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragStartX.current === null) return;
    setDragOffset(e.clientX - dragStartX.current);
  };

  const handlePointerUp = () => {
    if (dragStartX.current === null) return;
    if (dragOffset < -60 && clampedIndex < maps.length - 1) {
      goNext();
    } else if (dragOffset > 60 && clampedIndex > 0) {
      goPrev();
    }
    dragStartX.current = null;
    setDragOffset(0);
  };

  return (
    <div className="animate-screen-fade relative flex h-screen w-screen flex-col overflow-hidden bg-[#151219] px-6 py-5 select-none">
      <style>{`
        @keyframes diffCatBob {
          0%, 100% { transform: translateY(0px) rotate(-3deg) scale(1); }
          50% { transform: translateY(-6px) rotate(3deg) scale(1.05); }
        }
      `}</style>
      {/* Warm ambient backdrop */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 45%, rgba(110, 88, 128, 0.25) 0%, rgba(21, 18, 25, 0.96) 65%, #0e0b12 100%)',
        }}
      />

      {/* Top Header */}
      <div className="animate-screen-header relative z-10 flex shrink-0 items-center justify-between">
        <div>
          {worldTitle && (
            <p className="text-xs font-bold uppercase tracking-widest text-amber-400">
              {worldTitle}
            </p>
          )}
          <h2 className="font-pixel text-2xl text-white sm:text-3xl">SELECT BATTLEFIELD</h2>
          <p className="mt-0.5 text-xs font-medium text-zinc-400">
            Swipe or use arrows to browse battlefields ({clampedIndex + 1} of {maps.length})
          </p>
        </div>
        <button
          onClick={onBack}
          className="pixel-btn ui-btn-blue flex items-center gap-2 px-4 py-2 text-xs"
        >
          <ArrowLeft className="h-4 w-4" />
          WORLDS
        </button>
      </div>

      {/* Swipeable Card Carousel */}
      <div
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerUp}
        className="relative z-10 flex min-h-0 flex-1 cursor-grab items-center justify-center active:cursor-grabbing"
      >
        {/* Left Arrow */}
        <button
          onClick={goPrev}
          disabled={clampedIndex === 0}
          className="pixel-btn ui-btn-purple absolute left-2 z-30 flex h-12 w-12 items-center justify-center sm:left-8"
          title="Previous Map"
        >
          <ChevronLeft className="h-6 w-6" />
        </button>

        {/* Cards Stage */}
        <div className="animate-carousel-stage relative flex h-full w-full max-w-5xl items-center justify-center overflow-visible">
          {maps.map((map, idx) => {
            const offset = idx - clampedIndex;
            if (Math.abs(offset) > 2) return null;

            const isCenter = offset === 0;
            const valid = map.waypoints.length >= 2;
            const tod = map.timeOfDay ?? 'day';

            const translateX = offset * 470 + (isCenter ? dragOffset * 0.45 : dragOffset * 0.25);
            const scale = isCenter ? 1 : Math.abs(offset) === 1 ? 0.84 : 0.7;
            const opacity = isCenter ? 1 : Math.abs(offset) === 1 ? 0.55 : 0.2;
            const zIndex = isCenter ? 20 : 10 - Math.abs(offset);

            return (
              <div
                key={map.id}
                onClick={() => {
                  if (!isCenter) setActiveIndex(idx);
                }}
                style={{
                  transform: `translateX(${translateX}px) scale(${scale})`,
                  opacity,
                  zIndex,
                }}
                className={`ui-wood-frame absolute w-full max-w-[610px] transition-all duration-300 ease-out ${
                  !isCenter ? 'cursor-pointer hover:opacity-80' : ''
                }`}
              >
                <div className="ui-parchment relative flex flex-col p-4">
                  {/* Prominent Upper-Right Difficulty Badge: Label Above + Large Cat Icon */}
                  {(() => {
                    const diff = getMapDifficulty(map);
                    return (
                      <div className="pointer-events-none absolute -right-4 -top-5 z-30 flex flex-col items-center">
                        <span
                          className={`rounded-full border-2 px-3.5 py-0.5 text-xs font-extrabold uppercase tracking-wider shadow-lg ${diff.badgeClass}`}
                        >
                          {diff.label}
                        </span>
                        <img
                          src={diff.iconUrl}
                          alt={diff.label}
                          className="-mt-1.5 h-20 w-20 object-contain drop-shadow-[0_8px_14px_rgba(0,0,0,0.72)]"
                          style={{
                            animation: `diffCatBob 2.4s ease-in-out ${idx * -0.5}s infinite`,
                          }}
                        />
                      </div>
                    );
                  })()}

                  {/* Large Focused Map Preview with Overlay Tags in Bottom-Right */}
                  <div className="relative mb-3.5 flex items-center justify-center overflow-hidden rounded-xl border-2 border-[#876035] bg-[#241c29] p-1 shadow-inner">
                    <MapPreviewCanvas
                      map={map}
                      tileSize={32}
                      className="h-auto w-full rounded-lg border-0"
                    />
                    <div className="pointer-events-none absolute bottom-2.5 right-2.5 flex items-center gap-1.5">
                      {map.customWaypoints && map.customWaypoints.length >= 2 && (
                        <span className="inline-flex items-center gap-1 rounded-full border border-white/20 bg-zinc-950/75 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-purple-200 shadow backdrop-blur-sm">
                          <Route className="h-3 w-3 text-purple-300" />
                          Loop Route
                        </span>
                      )}
                      <span className="inline-flex items-center gap-1 rounded-full border border-white/20 bg-zinc-950/75 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-zinc-100 shadow backdrop-blur-sm">
                        {tod === 'afternoon' ? (
                          <Sunset className="h-3 w-3 text-orange-300" />
                        ) : tod === 'night' ? (
                          <Moon className="h-3 w-3 text-indigo-300" />
                        ) : (
                          <Sun className="h-3 w-3 text-amber-300" />
                        )}
                        {tod}
                      </span>
                    </div>
                  </div>

                  {/* Title & Theme Tag Right Above CTA */}
                  <div className="mb-3 flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-2xl font-extrabold tracking-tight text-[#2b211c]">
                        {map.name}
                      </h3>
                      <div className="mt-1 flex flex-wrap items-center gap-2">
                        <span className="rounded-full border border-[#876035]/40 bg-[#e6d4b1] px-2.5 py-0.5 text-[11px] font-bold uppercase text-[#5b4836]">
                          {THEME_LABELS[map.theme] ?? map.theme}
                        </span>
                      </div>
                    </div>

                    <span className="font-mono-num rounded-lg bg-[#e6d4b1] px-2.5 py-1 text-xs font-extrabold text-[#5b4836]">
                      #{idx + 1}
                    </span>
                  </div>

                  {/* Action CTA */}
                  {valid ? (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelectMap(map);
                      }}
                      className="pixel-btn ui-btn-green flex w-full items-center justify-center gap-2 py-3 text-sm"
                    >
                      <MapPin className="h-4 w-4" />
                      SELECT {map.name.toUpperCase()}
                    </button>
                  ) : (
                    <div className="flex items-center justify-center gap-2 rounded-full border-2 border-red-400 bg-red-100 py-2.5 text-xs font-extrabold text-red-800">
                      <ShieldAlert className="h-4 w-4" />
                      Invalid Path — Fix in Admin Studio
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Right Arrow */}
        <button
          onClick={goNext}
          disabled={clampedIndex === maps.length - 1}
          className="pixel-btn ui-btn-purple absolute right-2 z-30 flex h-12 w-12 items-center justify-center sm:right-8"
          title="Next Map"
        >
          <ChevronRight className="h-6 w-6" />
        </button>
      </div>

      {/* Bottom Pagination Dots */}
      <div className="animate-controls-in relative z-10 mt-2 flex shrink-0 items-center justify-center gap-2">
        {maps.map((m, idx) => (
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
