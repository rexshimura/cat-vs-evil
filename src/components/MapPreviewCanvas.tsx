import React, { useEffect, useRef } from 'react';
import { renderMapTiles } from '../engine/PixelRenderer';
import { MapConfig } from '../types/game';

interface Props {
  map: MapConfig;
  tileSize?: number;
  className?: string;
}

export const MapPreviewCanvas: React.FC<Props> = ({ map, tileSize = 14, className = '' }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.imageSmoothingEnabled = true;
    renderMapTiles(ctx, map, tileSize);
    if (map.timeOfDay === 'afternoon') {
      ctx.fillStyle =
        map.theme === 'obsidian'
          ? 'rgba(136, 19, 55, 0.16)'
          : map.theme === 'desert'
            ? 'rgba(234, 88, 12, 0.16)'
            : 'rgba(249, 115, 22, 0.13)';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    } else if (map.timeOfDay === 'night') {
      ctx.fillStyle =
        map.theme === 'obsidian'
          ? 'rgba(10, 5, 28, 0.30)'
          : map.theme === 'desert'
            ? 'rgba(24, 15, 48, 0.28)'
            : 'rgba(15, 23, 42, 0.26)';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }
  }, [map, tileSize]);

  return (
    <canvas
      ref={canvasRef}
      width={map.cols * tileSize}
      height={map.rows * tileSize}
      className={`pixel-canvas border-2 border-zinc-700 bg-zinc-900 ${className}`}
    />
  );
};
