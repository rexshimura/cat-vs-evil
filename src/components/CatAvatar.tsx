import React, { useEffect, useRef } from 'react';
import { drawCatUnit } from '../engine/VectorArt';

interface Props {
  towerId: string;
  phase?: number;
  size?: number;
}

export const CatAvatar: React.FC<Props> = ({ towerId, phase = 0, size = 44 }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (
      towerId === 'tower-scout' ||
      towerId === 'tower-sniper' ||
      towerId === 'tower-demoman' ||
      towerId === 'tower-minigunner' ||
      towerId === 'tower-tycoon'
    ) {
      return;
    }
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, size, size);

    ctx.save();
    ctx.translate(size / 2, size / 2 + 2);
    const scale = size / 56;
    ctx.scale(scale, scale);
    drawCatUnit(ctx, towerId, -0.15, 0, false, phase);
    ctx.restore();
  }, [towerId, phase, size]);

  if (
    towerId === 'tower-scout' ||
    towerId === 'tower-sniper' ||
    towerId === 'tower-demoman' ||
    towerId === 'tower-minigunner' ||
    towerId === 'tower-tycoon'
  ) {
    const imgIdx = Math.max(0, Math.min(towerId === 'tower-tycoon' ? 3 : 4, phase));
    const folder =
      towerId === 'tower-sniper'
        ? 'sniper'
        : towerId === 'tower-demoman'
          ? 'democat'
          : towerId === 'tower-minigunner'
            ? 'minigunner'
            : towerId === 'tower-tycoon'
              ? 'tycoon'
              : 'scout';
    const label =
      towerId === 'tower-sniper'
        ? 'Sniper'
        : towerId === 'tower-demoman'
          ? 'Bombacat'
          : towerId === 'tower-minigunner'
            ? 'Minigunner'
            : towerId === 'tower-tycoon'
              ? 'Tycoon'
              : 'Scout';
    return (
      <div
        style={{ width: size, height: size }}
        className="flex shrink-0 items-center justify-center overflow-hidden rounded-lg"
      >
        <img
          src={`/assets/${folder}/phase${imgIdx}.png`}
          alt={`${label} Phase ${phase}`}
          className={`h-full w-full object-contain drop-shadow ${
            towerId === 'tower-minigunner' ? '-translate-x-0.5 scale-[1.16]' : ''
          }`}
        />
      </div>
    );
  }

  return (
    <canvas
      ref={canvasRef}
      style={{ width: size, height: size }}
      className="shrink-0 rounded-lg"
    />
  );
};
