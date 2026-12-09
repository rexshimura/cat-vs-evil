import React, { useEffect, useRef } from 'react';
import { MapTheme, TimeOfDay } from '../types/game';

interface SkyStyle {
  gradient: string;
  celestial: 'sun' | 'moon';
  celestialPos: { top: string; right: string };
  celestialColor: string;
  celestialGlow: string;
  cloudColor: string;
  starsOpacity: number;
}

const SKY_MATRIX: Record<MapTheme, Record<TimeOfDay, SkyStyle>> = {
  grass: {
    day: {
      gradient: 'linear-gradient(180deg, #3b82f6 0%, #7dd3fc 55%, #e0f2fe 100%)',
      celestial: 'sun',
      celestialPos: { top: '8%', right: '10%' },
      celestialColor: '#fef08a',
      celestialGlow: 'rgba(253, 224, 71, 0.55)',
      cloudColor: 'rgba(255, 255, 255, 0.72)',
      starsOpacity: 0,
    },
    afternoon: {
      gradient: 'linear-gradient(180deg, #7c2d12 0%, #ea580c 42%, #fdba74 78%, #fef08a 100%)',
      celestial: 'sun',
      celestialPos: { top: '24%', right: '14%' },
      celestialColor: '#fb923c',
      celestialGlow: 'rgba(249, 115, 22, 0.65)',
      cloudColor: 'rgba(254, 215, 170, 0.52)',
      starsOpacity: 0.18,
    },
    night: {
      gradient: 'linear-gradient(180deg, #020617 0%, #0f172a 55%, #1e293b 100%)',
      celestial: 'moon',
      celestialPos: { top: '10%', right: '12%' },
      celestialColor: '#e2e8f0',
      celestialGlow: 'rgba(148, 163, 184, 0.45)',
      cloudColor: 'rgba(51, 65, 85, 0.35)',
      starsOpacity: 0.9,
    },
  },
  desert: {
    day: {
      gradient: 'linear-gradient(180deg, #0284c7 0%, #38bdf8 48%, #fef3c7 100%)',
      celestial: 'sun',
      celestialPos: { top: '7%', right: '12%' },
      celestialColor: '#fffbeb',
      celestialGlow: 'rgba(253, 224, 71, 0.75)',
      cloudColor: 'rgba(254, 243, 199, 0.45)',
      starsOpacity: 0,
    },
    afternoon: {
      gradient: 'linear-gradient(180deg, #431407 0%, #9a3412 38%, #ea580c 72%, #fed7aa 100%)',
      celestial: 'sun',
      celestialPos: { top: '26%', right: '11%' },
      celestialColor: '#f97316',
      celestialGlow: 'rgba(239, 68, 68, 0.6)',
      cloudColor: 'rgba(251, 146, 60, 0.36)',
      starsOpacity: 0.25,
    },
    night: {
      gradient: 'linear-gradient(180deg, #09051a 0%, #1e1238 55%, #311d52 100%)',
      celestial: 'moon',
      celestialPos: { top: '11%', right: '13%' },
      celestialColor: '#fde68a',
      celestialGlow: 'rgba(251, 191, 36, 0.35)',
      cloudColor: 'rgba(67, 46, 107, 0.32)',
      starsOpacity: 1,
    },
  },
  obsidian: {
    day: {
      gradient: 'linear-gradient(180deg, #1e293b 0%, #475569 52%, #64748b 100%)',
      celestial: 'sun',
      celestialPos: { top: '10%', right: '11%' },
      celestialColor: '#cbd5e1',
      celestialGlow: 'rgba(148, 163, 184, 0.4)',
      cloudColor: 'rgba(30, 41, 59, 0.55)',
      starsOpacity: 0.1,
    },
    afternoon: {
      gradient: 'linear-gradient(180deg, #1e0826 0%, #581c87 38%, #9f1239 74%, #fb7185 100%)',
      celestial: 'sun',
      celestialPos: { top: '22%', right: '13%' },
      celestialColor: '#fb7185',
      celestialGlow: 'rgba(225, 29, 72, 0.58)',
      cloudColor: 'rgba(88, 28, 135, 0.42)',
      starsOpacity: 0.3,
    },
    night: {
      gradient: 'linear-gradient(180deg, #030108 0%, #0f0720 55%, #1e1035 100%)',
      celestial: 'moon',
      celestialPos: { top: '9%', right: '11%' },
      celestialColor: '#c4b5fd',
      celestialGlow: 'rgba(167, 139, 250, 0.5)',
      cloudColor: 'rgba(46, 16, 101, 0.4)',
      starsOpacity: 0.95,
    },
  },
};

const STARS = [
  { x: 6, y: 9, s: 2 },
  { x: 14, y: 18, s: 1.5 },
  { x: 22, y: 7, s: 2.5 },
  { x: 31, y: 14, s: 1.5 },
  { x: 40, y: 6, s: 2 },
  { x: 48, y: 20, s: 2 },
  { x: 56, y: 11, s: 1.5 },
  { x: 64, y: 8, s: 2.5 },
  { x: 73, y: 17, s: 2 },
  { x: 81, y: 6, s: 1.5 },
  { x: 92, y: 22, s: 2 },
  { x: 10, y: 34, s: 1.5 },
  { x: 88, y: 38, s: 2 },
  { x: 5, y: 55, s: 2 },
  { x: 95, y: 58, s: 1.5 },
];

export const SkyBackdrop: React.FC<{
  theme: MapTheme;
  timeOfDay: TimeOfDay;
  speedMult?: number;
}> = ({ theme, timeOfDay, speedMult = 1 }) => {
  const sky = SKY_MATRIX[theme]?.[timeOfDay] ?? SKY_MATRIX.grass.day;
  const cloudsRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = cloudsRef.current;
    if (!el || typeof el.getAnimations !== 'function') return;
    const anims = el.getAnimations({ subtree: true });
    for (const anim of anims) {
      if (speedMult <= 0) {
        anim.pause();
      } else {
        anim.playbackRate = speedMult;
        if (anim.playState === 'paused') anim.play();
      }
    }
  }, [speedMult]);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden"
      style={{ background: sky.gradient }}
    >
      <style>{`
        @keyframes skyCloudDrift {
          0% { transform: translateX(-220px); }
          100% { transform: translateX(calc(100vw + 220px)); }
        }
      `}</style>
      {/* Stars (night & dusk) */}
      {sky.starsOpacity > 0 &&
        STARS.map((st, idx) => (
          <span
            key={idx}
            className="absolute rounded-full bg-white"
            style={{
              left: `${st.x}%`,
              top: `${st.y}%`,
              width: `${st.s}px`,
              height: `${st.s}px`,
              opacity: sky.starsOpacity * (idx % 2 === 0 ? 0.9 : 0.55),
              boxShadow: '0 0 6px rgba(255,255,255,0.8)',
            }}
          />
        ))}

      {/* Sun or Moon */}
      <div
        className="absolute rounded-full"
        style={{
          top: sky.celestialPos.top,
          right: sky.celestialPos.right,
          width: sky.celestial === 'moon' ? '64px' : '74px',
          height: sky.celestial === 'moon' ? '64px' : '74px',
          background: sky.celestialColor,
          boxShadow: `0 0 42px 14px ${sky.celestialGlow}, 0 0 90px 28px ${sky.celestialGlow}`,
        }}
      >
        {sky.celestial === 'moon' && (
          <>
            <span
              className="absolute rounded-full bg-black/10"
              style={{ width: '14px', height: '14px', top: '14px', left: '16px' }}
            />
            <span
              className="absolute rounded-full bg-black/10"
              style={{ width: '9px', height: '9px', top: '34px', left: '34px' }}
            />
            <span
              className="absolute rounded-full bg-black/10"
              style={{ width: '7px', height: '7px', top: '20px', left: '42px' }}
            />
          </>
        )}
      </div>

      {/* Soft drifting sky clouds */}
      <div ref={cloudsRef} className="pointer-events-none absolute inset-0">
        {[
          { top: '9%', w: 135, h: 34, dur: 46, delay: -8 },
          { top: '16%', w: 170, h: 40, dur: 62, delay: -28 },
          { top: '7%', w: 115, h: 28, dur: 54, delay: -42 },
          { top: '24%', w: 145, h: 32, dur: 70, delay: -15 },
          { top: '32%', w: 105, h: 24, dur: 58, delay: -35 },
        ].map((c, i) => (
          <div
            key={i}
            className="absolute left-0 rounded-full blur-[1px]"
            style={{
              top: c.top,
              width: `${c.w}px`,
              height: `${c.h}px`,
              background: sky.cloudColor,
              animation: `skyCloudDrift ${c.dur}s linear ${c.delay}s infinite`,
              willChange: 'transform',
            }}
          />
        ))}
      </div>
    </div>
  );
};
