import React from 'react';
import { GamemodeConfig } from '../types/game';

export type ModeKey = 'easy' | 'casual' | 'hell' | 'fallen' | 'anomaly';

export interface ModeVisual {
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

export function getModeVisual(mode: GamemodeConfig): ModeVisual {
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

export const MODE_PARTICLE_KEYFRAMES = `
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
    55% { transform: translateY(110px) translateX(8px) rotate(calc(var(--p-rot, 0deg) + 22deg)) scale(1.05); opacity: 0.9; }
    85% { opacity: 0.65; }
    100% { transform: translateY(210px) translateX(-4px) rotate(calc(var(--p-rot, 0deg) + 45deg)) scale(0.55); opacity: 0; }
  }
  @keyframes modeGlitchJitter {
    0%, 100% { transform: translate(0px, 0px) scaleX(1); opacity: 0.9; }
    20% { transform: translate(-7px, 3px) scaleX(1.35); opacity: 0.35; }
    40% { transform: translate(6px, -4px) scaleX(0.7); opacity: 1; }
    60% { transform: translate(-4px, -6px) scaleX(1.2); opacity: 0.2; }
    80% { transform: translate(8px, 2px) scaleX(0.85); opacity: 0.95; }
  }
`;

export const ModeParticlesOverlay: React.FC<{ mode: GamemodeConfig }> = ({ mode }) => {
  const visual = getModeVisual(mode);
  return (
    <div className="pointer-events-none absolute inset-0 overflow-visible">
      <style>{MODE_PARTICLE_KEYFRAMES}</style>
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
              <path d="M12 2 C18 6 20 14 12 22 C4 14 6 6 12 2 Z" fill={color} />
            )}
            {visual.modeKey === 'casual' && (
              <path
                d="M12 1 L14.8 9.2 L23 12 L14.8 14.8 L12 23 L9.2 14.8 L1 12 L9.2 9.2 Z"
                fill={color}
              />
            )}
            {visual.modeKey === 'hell' && (
              <>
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
                <polygon
                  points="12,1 16,9 22,12 16,15 12,23 8,15 2,12 8,9"
                  fill={color}
                  opacity="0.9"
                />
                <polygon points="12,4 14.5,12 12,20 9.5,12" fill="#ffffff" opacity="0.65" />
              </>
            )}
            {visual.modeKey === 'anomaly' && (
              <rect x="4" y="4" width="16" height="16" rx="1" fill={color} />
            )}
          </svg>
        );
      })}
    </div>
  );
};
