import React, { useEffect, useRef } from 'react';
import { drawEnemyUnit, getEnemySpriteHeight } from '../engine/VectorArt';
import { EnemyRigConfig, EnemyTrait } from '../types/game';

interface Props {
  trait: EnemyTrait;
  spriteKey?: string;
  hasShield?: boolean;
  size?: number;
  animated?: boolean;
  sizePx?: number;
  rigConfig?: EnemyRigConfig;
}

export const CUSTOM_VARIANT_KEYS = new Set([
  'monster_8_rusher',
  'monster_8_stealth',
  'skull_brute',
  'skull_summoner',
  'mini_wasp',
]);

export function getEnemySpriteUrl(spriteKey: string): string {
  if (spriteKey === 'monster_8_rusher' || spriteKey === 'monster_8_stealth') {
    return '/assets/evil-sprites/Monster_8/PNG/PNG Sequences/Idle/0_Monster_Idle_000.png';
  }
  if (spriteKey.startsWith('monster_')) {
    const num = spriteKey.replace('monster_', '');
    return `/assets/evil-sprites/Monster_${num}/PNG/PNG Sequences/Idle/0_Monster_Idle_000.png`;
  }
  return `/assets/enemies/${spriteKey}.png`;
}

export const EnemyAvatar: React.FC<Props> = ({
  trait,
  spriteKey,
  hasShield = false,
  size = 56,
  animated = false,
  sizePx,
  rigConfig,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const resolvedKey =
    spriteKey ?? (trait === 'normal' || trait === 'quick' || trait === 'heavy' ? trait : undefined);
  const hasSprite = !animated && Boolean(resolvedKey) && !CUSTOM_VARIANT_KEYS.has(resolvedKey ?? '');

  useEffect(() => {
    if (hasSprite) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    canvas.width = size * dpr;
    canvas.height = size * dpr;

    const isSkullBrute = resolvedKey === 'skull_brute';
    const unitH = getEnemySpriteHeight(trait, resolvedKey, sizePx);
    const scale = isSkullBrute
      ? (size * 0.68) / Math.max(unitH, 52)
      : trait === 'boss'
        ? (size * 0.72) / Math.max(unitH, 68)
        : (size * 0.72) / Math.max(unitH, 38);
    const cy = isSkullBrute
      ? size * 0.88 - 20 * scale
      : size * 0.84 - 20 * scale;

    const drawFrame = (nowMs: number) => {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, size, size);
      ctx.save();
      ctx.translate(size / 2, cy);
      ctx.scale(scale, scale);
      drawEnemyUnit(ctx, trait, false, hasShield, nowMs, true, spriteKey, false, sizePx, rigConfig, true);
      ctx.restore();
    };

    if (!animated) {
      drawFrame(0);
      return;
    }

    let rafId = 0;
    let isVisible = true;
    const tick = (now: number) => {
      if (isVisible) {
        drawFrame(now);
      }
      rafId = requestAnimationFrame(tick);
    };

    const observer =
      typeof IntersectionObserver !== 'undefined'
        ? new IntersectionObserver(
            (entries) => {
              isVisible = entries[0]?.isIntersecting ?? true;
            },
            { threshold: 0.05 }
          )
        : null;
    observer?.observe(canvas);
    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      observer?.disconnect();
    };
  }, [trait, spriteKey, resolvedKey, hasShield, size, hasSprite, animated, sizePx, rigConfig]);

  if (hasSprite && resolvedKey) {
    return (
      <div
        style={{ width: size, height: size }}
        className="flex shrink-0 items-center justify-center overflow-hidden rounded-lg p-0.5"
      >
        <img
          src={getEnemySpriteUrl(resolvedKey)}
          alt={resolvedKey}
          className={`h-full w-full object-contain drop-shadow ${
            resolvedKey === 'quick' || resolvedKey === 'armageddon' || resolvedKey === 'warden'
              ? '-scale-x-100'
              : ''
          }`}
        />
      </div>
    );
  }

  return (
    <canvas
      ref={canvasRef}
      style={{ width: size, height: size }}
      className="shrink-0"
    />
  );
};
