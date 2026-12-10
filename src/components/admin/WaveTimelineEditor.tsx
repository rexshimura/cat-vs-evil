import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Clock,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Trash2,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { ENEMY_GLOBAL_SPEED_SCALE, ENEMY_MODIFIER_BALANCE } from '../../config/unitBalance';
import { drawEnemySpawnBurst, renderMapAtmosphericEffects, renderMapTiles } from '../../engine/PixelRenderer';
import { drawEnemyUnit, getEnemySpriteHeight } from '../../engine/VectorArt';
import { EnemyConfig, EnemyModifier, GridPoint, MapConfig, TileType, WaveConfig, WaveSpawnEntry } from '../../types/game';
import { EnemyAvatar } from '../EnemyAvatar';
import {
  ENEMY_BUNDLES,
  EnemyBundleId,
  EnemySortMode,
  getEnemyBundleId,
  sortEnemies,
  SortDirection,
} from './enemyBundles';

const MODIFIER_OPTIONS: { id: EnemyModifier; label: string; activeCls: string }[] = [
  { id: 'bloated', label: 'Bloated', activeCls: 'border-orange-400 bg-orange-500/25 text-orange-200' },
  { id: 'armored', label: 'Armored', activeCls: 'border-sky-400 bg-sky-500/25 text-sky-200' },
  { id: 'blessed', label: 'Blessed', activeCls: 'border-emerald-400 bg-emerald-500/25 text-emerald-200' },
  { id: 'hidden', label: 'Hidden', activeCls: 'border-purple-400 bg-purple-500/25 text-purple-200' },
  { id: 'rush', label: 'Rush', activeCls: 'border-rose-400 bg-rose-500/25 text-rose-200' },
  { id: 'tiny', label: 'Tiny', activeCls: 'border-teal-400 bg-teal-500/25 text-teal-200' },
];

interface Props {
  wave: WaveConfig;
  enemies: EnemyConfig[];
  onChangeWave: (updated: WaveConfig) => void;
}

const TRACK_COLORS = [
  { bg: 'from-sky-500/30 to-sky-600/20', border: 'border-sky-400/70', accent: 'bg-sky-400' },
  { bg: 'from-amber-500/30 to-amber-600/20', border: 'border-amber-400/70', accent: 'bg-amber-400' },
  { bg: 'from-emerald-500/30 to-emerald-600/20', border: 'border-emerald-400/70', accent: 'bg-emerald-400' },
  { bg: 'from-purple-500/30 to-purple-600/20', border: 'border-purple-400/70', accent: 'bg-purple-400' },
  { bg: 'from-rose-500/30 to-rose-600/20', border: 'border-rose-400/70', accent: 'bg-rose-400' },
];

const SIM_TILE_PX = 48;

const SAMPLE_SIM_WAYPOINTS: GridPoint[] = [
  { x: 0, y: 2 },
  { x: 2, y: 2 },
  { x: 2, y: 1 },
  { x: 5, y: 1 },
  { x: 5, y: 3 },
  { x: 11, y: 3 },
  { x: 11, y: 1 },
  { x: 13, y: 1 },
  { x: 13, y: 2 },
  { x: 15, y: 2 },
];

const SAMPLE_SIM_ROWS: string[] = [
  '.T...HH..W..R.T.',
  '..PPPP...W.PPP..',
  'SPPG.P.T.W.P.PPE',
  '...R.PPPPBPP....',
  '.T.......W..H.T.',
  '...H...T.W...R..',
];

const CHAR_TO_TILE: Record<string, TileType> = {
  '.': 'ground',
  T: 'tree',
  H: 'hill',
  W: 'water',
  R: 'rock',
  P: 'path',
  S: 'spawn',
  E: 'exit',
  B: 'bridge',
  G: 'ground',
};

const SAMPLE_SIM_MAP: MapConfig = {
  id: 'sim-sample',
  name: 'Wave Simulator',
  difficultyLabel: '',
  theme: 'grass',
  cols: 16,
  rows: 6,
  tiles: SAMPLE_SIM_ROWS.map((row) => row.split('').map((ch) => CHAR_TO_TILE[ch] ?? 'ground')),
  waypoints: SAMPLE_SIM_WAYPOINTS,
  connectHills: true,
};

function interpolatePathAtTiles(
  waypoints: GridPoint[],
  distTiles: number
): { x: number; y: number; facingRight: boolean; done: boolean } {
  let remaining = distTiles;
  for (let i = 0; i < waypoints.length - 1; i++) {
    const a = waypoints[i];
    const b = waypoints[i + 1];
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const segLen = Math.hypot(dx, dy);
    if (segLen <= 0) continue;
    if (remaining <= segLen) {
      const f = remaining / segLen;
      return {
        x: (a.x + dx * f + 0.5) * SIM_TILE_PX,
        y: (a.y + dy * f + 0.5) * SIM_TILE_PX,
        facingRight: dx >= 0,
        done: false,
      };
    }
    remaining -= segLen;
  }
  return { x: 0, y: 0, facingRight: true, done: true };
}

function getSpawnDurationMs(sp: WaveSpawnEntry): number {
  if (sp.count <= 1) return Math.max(450, sp.intervalMs);
  return (sp.count - 1) * sp.intervalMs + Math.min(600, sp.intervalMs);
}

export const WaveTimelineEditor: React.FC<Props> = ({ wave, enemies, onChangeWave }) => {
  const [selectedIdx, setSelectedIdx] = useState<number>(0);
  const [pxPerSec, setPxPerSec] = useState<number>(64);
  const [playheadMs, setPlayheadMs] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [simSpeed, setSimSpeed] = useState<1 | 2 | 4>(1);
  const [dragOverNewTrack, setDragOverNewTrack] = useState<boolean>(false);
  const [bundleFilter, setBundleFilter] = useState<'all' | EnemyBundleId>('all');
  const [sortMode, setSortMode] = useState<EnemySortMode>('default');
  const [sortDir, setSortDir] = useState<SortDirection>('desc');
  const [contextMenu, setContextMenu] = useState<{
    trackIdx: number;
    x: number;
    y: number;
  } | null>(null);
  const [hoveredUnit, setHoveredUnit] = useState<{
    cfg: EnemyConfig;
    modifiers: EnemyModifier[];
    hp: number;
    shield: number;
    speed: number;
    reward: number;
    clientX: number;
    clientY: number;
  } | null>(null);

  const simCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const simHitboxesRef = useRef<
    {
      x: number;
      y: number;
      r: number;
      cfg: EnemyConfig;
      modifiers: EnemyModifier[];
    }[]
  >([]);
  const timelineScrollRef = useRef<HTMLDivElement | null>(null);
  const playheadRef = useRef(playheadMs);
  playheadRef.current = playheadMs;

  const enemyMap = useMemo(() => new Map(enemies.map((e) => [e.id, e])), [enemies]);

  const maxWaveEndMs = useMemo(() => {
    let maxMs = 4000;
    for (const sp of wave.spawns) {
      maxMs = Math.max(maxMs, sp.delayMs + getSpawnDurationMs(sp));
    }
    if (wave.minibossEnemyId) maxMs += 1200;
    if (wave.bossEnemyId) maxMs += 1500;
    return maxMs;
  }, [wave.spawns, wave.minibossEnemyId, wave.bossEnemyId]);

  const totalTimelineMs = Math.max(10000, Math.ceil((maxWaveEndMs + 3000) / 1000) * 1000);
  const simEndMs = maxWaveEndMs + 6000;

  // Keep selectedIdx valid when spawns change
  const safeSelectedIdx =
    selectedIdx >= 0 && selectedIdx < wave.spawns.length ? selectedIdx : 0;
  const selectedSpawn = wave.spawns[safeSelectedIdx];

  // Reset playhead when switching waves
  useEffect(() => {
    setIsPlaying(false);
    setPlayheadMs(0);
    setSelectedIdx(0);
    setContextMenu(null);
  }, [wave.waveNumber]);

  // Close context menu on outside click or Escape
  useEffect(() => {
    if (!contextMenu) return;
    const onDown = () => setContextMenu(null);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setContextMenu(null);
    };
    window.addEventListener('mousedown', onDown);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('mousedown', onDown);
      window.removeEventListener('keydown', onKey);
    };
  }, [contextMenu]);

  // Playback timer
  useEffect(() => {
    if (!isPlaying) return;
    let rafId = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dtMs = Math.min(80, now - last) * simSpeed;
      last = now;
      setPlayheadMs((prev) => {
        const next = prev + dtMs;
        if (next >= simEndMs) {
          setIsPlaying(false);
          return simEndMs;
        }
        return next;
      });
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [isPlaying, simSpeed, simEndMs]);

  // Render zoomed-out sample map spawn simulator canvas
  useEffect(() => {
    const canvas = simCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    // Draw the full sample map (Evil Castle, winding road, bridge over water, Cat Base)
    renderMapTiles(ctx, SAMPLE_SIM_MAP, SIM_TILE_PX, playheadMs);

    // Collect active spawned enemies at playheadMs along SAMPLE_SIM_WAYPOINTS
    interface ActiveSimUnit {
      x: number;
      y: number;
      facingRight: boolean;
      cfg: EnemyConfig;
      spawnMs: number;
      distTiles: number;
      modifiers: EnemyModifier[];
    }
    const activeUnits: ActiveSimUnit[] = [];
    const nowMs = playheadMs;

    wave.spawns.forEach((sp, trackIdx) => {
      const cfg = enemyMap.get(sp.enemyId);
      if (!cfg) return;
      const mods = sp.modifiers ?? [];
      let speedMod = 1;
      if (mods.includes('bloated')) speedMod *= ENEMY_MODIFIER_BALANCE.bloated.speedMult;
      if (mods.includes('rush')) speedMod *= ENEMY_MODIFIER_BALANCE.rush.speedMult;
      if (mods.includes('tiny')) speedMod *= ENEMY_MODIFIER_BALANCE.tiny.speedMult;
      const speedTilesPerSec = Math.max(0.2, cfg.speed) * ENEMY_GLOBAL_SPEED_SCALE * speedMod;
      const laneOffset = ((trackIdx % 3) - 1) * 4;
      for (let i = 0; i < sp.count; i++) {
        const spawnMs = sp.delayMs + i * sp.intervalMs;
        if (nowMs < spawnMs) continue;
        const elapsedSec = (nowMs - spawnMs) / 1000;
        const distTiles = elapsedSec * speedTilesPerSec;
        const pos = interpolatePathAtTiles(SAMPLE_SIM_WAYPOINTS, distTiles);
        if (!pos.done) {
          activeUnits.push({
            x: pos.x,
            y: pos.y + laneOffset,
            facingRight: pos.facingRight,
            cfg,
            spawnMs,
            distTiles,
            modifiers: mods,
          });
        }
      }
    });

    // End-of-wave miniboss
    if (wave.minibossEnemyId) {
      const miniCfg = enemyMap.get(wave.minibossEnemyId);
      if (miniCfg) {
        const miniSpawnMs = Math.max(0, maxWaveEndMs - (wave.bossEnemyId ? 2000 : 1000));
        if (nowMs >= miniSpawnMs) {
          const speedTilesPerSec = Math.max(0.2, miniCfg.speed) * ENEMY_GLOBAL_SPEED_SCALE;
          const distTiles = ((nowMs - miniSpawnMs) / 1000) * speedTilesPerSec;
          const pos = interpolatePathAtTiles(SAMPLE_SIM_WAYPOINTS, distTiles);
          if (!pos.done) {
            activeUnits.push({
              x: pos.x,
              y: pos.y,
              facingRight: pos.facingRight,
              cfg: miniCfg,
              spawnMs: miniSpawnMs,
              distTiles,
              modifiers: [],
            });
          }
        }
      }
    }

    // End-of-wave boss
    if (wave.bossEnemyId) {
      const bossCfg = enemyMap.get(wave.bossEnemyId);
      if (bossCfg) {
        const bossSpawnMs = Math.max(0, maxWaveEndMs - 1000);
        if (nowMs >= bossSpawnMs) {
          const speedTilesPerSec = Math.max(0.2, bossCfg.speed) * ENEMY_GLOBAL_SPEED_SCALE;
          const distTiles = ((nowMs - bossSpawnMs) / 1000) * speedTilesPerSec;
          const pos = interpolatePathAtTiles(SAMPLE_SIM_WAYPOINTS, distTiles);
          if (!pos.done) {
            activeUnits.push({
              x: pos.x,
              y: pos.y,
              facingRight: pos.facingRight,
              cfg: bossCfg,
              spawnMs: bossSpawnMs,
              distTiles,
              modifiers: [],
            });
          }
        }
      }
    }

    // Spawn burst on Evil Castle when enemies emerge
    const spawnGate = SAMPLE_SIM_WAYPOINTS[0];
    for (const u of activeUnits) {
      if (u.distTiles < 0.55) {
        drawEnemySpawnBurst(
          ctx,
          (spawnGate.x + 0.5) * SIM_TILE_PX,
          (spawnGate.y + 0.5) * SIM_TILE_PX,
          SIM_TILE_PX,
          u.distTiles / 0.55
        );
      }
    }

    // Sort by y for natural depth overlap
    activeUnits.sort((a, b) => a.y - b.y || a.x - b.x);
    simHitboxesRef.current = [];

    for (const u of activeUnits) {
      const spriteH = getEnemySpriteHeight(u.cfg.trait, u.cfg.spriteKey, u.cfg.sizePx);
      const spawnProg = u.distTiles < 0.55 ? Math.max(0, u.distTiles / 0.55) : 1;
      const emergeScale = spawnProg < 1 ? 0.38 + 0.62 * spawnProg : 1;
      let modSize = 1;
      if (u.modifiers.includes('bloated')) modSize *= ENEMY_MODIFIER_BALANCE.bloated.sizeMult;
      if (u.modifiers.includes('tiny')) modSize *= ENEMY_MODIFIER_BALANCE.tiny.sizeMult;
      const scale = Math.min(0.75, 42 / Math.max(36, spriteH)) * emergeScale * modSize;
      const isHidden = u.modifiers.includes('hidden') || Boolean(u.cfg.hidden);
      const hasShield = (u.cfg.shieldHp ?? 0) > 0 || u.modifiers.includes('armored');
      simHitboxesRef.current.push({
        x: u.x,
        y: u.y - 14 * scale,
        r: Math.max(16, (spriteH * scale) * 0.65),
        cfg: u.cfg,
        modifiers: u.modifiers,
      });

      ctx.save();
      let alpha = spawnProg < 1 ? 0.25 + 0.75 * spawnProg : 1;
      if (isHidden) alpha *= 0.48;
      ctx.globalAlpha = alpha;
      ctx.translate(u.x, u.y - 10 * scale);
      ctx.scale(scale, scale);
      drawEnemyUnit(
        ctx,
        u.cfg.trait,
        false,
        hasShield,
        nowMs - u.spawnMs,
        u.facingRight,
        u.cfg.spriteKey,
        false,
        u.cfg.sizePx,
        u.cfg.rigConfig
      );
      ctx.restore();

      // Overhead HP (+ Shield) bar when hovered
      if (
        hoveredUnit &&
        hoveredUnit.cfg.id === u.cfg.id &&
        Math.abs((hoveredUnit.clientX ? 1 : 0)) >= 0
      ) {
        // Drawn below for the closest hovered unit
      }
    }

    renderMapAtmosphericEffects(ctx, SAMPLE_SIM_MAP, SIM_TILE_PX, playheadMs);
  }, [playheadMs, wave.spawns, wave.minibossEnemyId, wave.bossEnemyId, enemyMap, maxWaveEndMs]);

  const updateSpawn = (idx: number, patch: Partial<WaveSpawnEntry>) => {
    const nextSpawns = wave.spawns.map((s, i) => (i === idx ? { ...s, ...patch } : s));
    onChangeWave({ ...wave, spawns: nextSpawns });
  };

  const addSpawnGroup = (enemyId: string, delayMs: number) => {
    const nextSpawns: WaveSpawnEntry[] = [
      ...wave.spawns,
      {
        enemyId,
        count: 5,
        intervalMs: 850,
        delayMs: Math.max(0, Math.round(delayMs / 100) * 100),
      },
    ];
    onChangeWave({ ...wave, spawns: nextSpawns });
    setSelectedIdx(nextSpawns.length - 1);
  };

  const moveTrack = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= wave.spawns.length) return;
    const next = [...wave.spawns];
    [next[idx], next[target]] = [next[target], next[idx]];
    onChangeWave({ ...wave, spawns: next });
    setSelectedIdx(target);
  };

  const startBlockDrag = (
    e: React.MouseEvent,
    idx: number,
    mode: 'move' | 'resize'
  ) => {
    e.stopPropagation();
    e.preventDefault();
    setSelectedIdx(idx);
    const startX = e.clientX;
    const sp = wave.spawns[idx];
    const origDelay = sp.delayMs;
    const origDuration = getSpawnDurationMs(sp);

    const onMove = (ev: MouseEvent) => {
      const dx = ev.clientX - startX;
      const deltaMs = (dx / pxPerSec) * 1000;
      if (mode === 'move') {
        const nextDelay = Math.max(0, Math.round((origDelay + deltaMs) / 100) * 100);
        updateSpawn(idx, { delayMs: nextDelay });
      } else {
        const nextDuration = Math.max(400, origDuration + deltaMs);
        if (sp.count <= 1) {
          updateSpawn(idx, { intervalMs: Math.max(100, Math.round(nextDuration / 50) * 50) });
        } else {
          const nextInterval = Math.max(
            100,
            Math.round(nextDuration / sp.count / 50) * 50
          );
          updateSpawn(idx, { intervalMs: nextInterval });
        }
      }
    };

    const onUp = () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  };

  const handleRulerScrub = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const updateFromClientX = (clientX: number) => {
      const relX = Math.max(0, clientX - rect.left);
      const ms = Math.min(totalTimelineMs, Math.round(((relX / pxPerSec) * 1000) / 50) * 50);
      setPlayheadMs(ms);
    };
    setIsPlaying(false);
    updateFromClientX(e.clientX);
    const onMove = (ev: MouseEvent) => updateFromClientX(ev.clientX);
    const onUp = () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  };

  // Stats summary at playhead
  const totalWaveEnemies =
    wave.spawns.reduce((acc, sp) => acc + sp.count, 0) +
    (wave.minibossEnemyId ? 1 : 0) +
    (wave.bossEnemyId ? 1 : 0);
  const spawnedSoFar =
    wave.spawns.reduce((acc, sp) => {
      if (playheadMs < sp.delayMs) return acc;
      const spawned = Math.min(sp.count, Math.floor((playheadMs - sp.delayMs) / sp.intervalMs) + 1);
      return acc + spawned;
    }, 0) +
    (wave.minibossEnemyId &&
    playheadMs >= Math.max(0, maxWaveEndMs - (wave.bossEnemyId ? 2000 : 1000))
      ? 1
      : 0) +
    (wave.bossEnemyId && playheadMs >= Math.max(0, maxWaveEndMs - 1000) ? 1 : 0);

  const timelineWidthPx = Math.max(640, (totalTimelineMs / 1000) * pxPerSec);
  const rulerSeconds = Array.from(
    { length: Math.floor(totalTimelineMs / 1000) + 1 },
    (_, i) => i
  );

  return (
    <div className="space-y-3">
      {/* Live Road Spawn Simulator */}
      <div className="overflow-hidden rounded-xl border border-zinc-700 bg-zinc-950">
        <canvas
          ref={simCanvasRef}
          width={16 * SIM_TILE_PX}
          height={6 * SIM_TILE_PX}
          onMouseMove={(e) => {
            const canvas = simCanvasRef.current;
            if (!canvas) return;
            const rect = canvas.getBoundingClientRect();
            const cx = ((e.clientX - rect.left) / rect.width) * canvas.width;
            const cy = ((e.clientY - rect.top) / rect.height) * canvas.height;
            let best: (typeof simHitboxesRef.current)[number] | null = null;
            let bestDist = Infinity;
            for (const hb of simHitboxesRef.current) {
              const d = Math.hypot(cx - hb.x, cy - hb.y);
              if (d <= hb.r && d < bestDist) {
                bestDist = d;
                best = hb;
              }
            }
            if (!best) {
              setHoveredUnit(null);
              return;
            }
            const mods = best.modifiers;
            const hp = Math.round(
              best.cfg.hp * (mods.includes('bloated') ? ENEMY_MODIFIER_BALANCE.bloated.hpMult : 1)
            );
            const shield =
              (best.cfg.shieldHp ?? 0) +
              (mods.includes('armored')
                ? Math.max(
                    ENEMY_MODIFIER_BALANCE.armored.minBonusShield,
                    Math.round(hp * ENEMY_MODIFIER_BALANCE.armored.shieldHpFraction)
                  )
                : 0);
            let speedMult = 1;
            if (mods.includes('bloated')) speedMult *= ENEMY_MODIFIER_BALANCE.bloated.speedMult;
            if (mods.includes('rush')) speedMult *= ENEMY_MODIFIER_BALANCE.rush.speedMult;
            if (mods.includes('tiny')) speedMult *= ENEMY_MODIFIER_BALANCE.tiny.speedMult;
            let rewardMult = 1;
            if (mods.includes('bloated')) rewardMult *= ENEMY_MODIFIER_BALANCE.bloated.rewardMult;
            if (mods.includes('armored')) rewardMult *= ENEMY_MODIFIER_BALANCE.armored.rewardMult;
            setHoveredUnit({
              cfg: best.cfg,
              modifiers: mods,
              hp,
              shield,
              speed: +(best.cfg.speed * speedMult).toFixed(2),
              reward: Math.round(best.cfg.reward * rewardMult),
              clientX: e.clientX,
              clientY: e.clientY,
            });
          }}
          onMouseLeave={() => setHoveredUnit(null)}
          className="pixel-canvas block h-auto w-full cursor-crosshair"
        />

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-zinc-800 bg-zinc-900/90 px-3 py-2">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                if (playheadMs >= simEndMs) setPlayheadMs(0);
                setIsPlaying((p) => !p);
              }}
              className={`flex items-center gap-1.5 rounded-lg px-3 py-1 text-xs font-bold text-white transition ${
                isPlaying
                  ? 'bg-amber-600 hover:bg-amber-500'
                  : 'bg-emerald-600 hover:bg-emerald-500'
              }`}
            >
              {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
              {isPlaying ? 'Pause' : 'Simulate Wave'}
            </button>

            <button
              type="button"
              onClick={() => {
                setIsPlaying(false);
                setPlayheadMs(0);
              }}
              className="rounded-lg border border-zinc-700 bg-zinc-800 p-1.5 text-zinc-300 hover:text-white"
              title="Reset Playhead"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>

            <div className="flex items-center rounded-lg border border-zinc-700 bg-zinc-950 p-0.5 text-[11px] font-bold">
              {([1, 2, 4] as const).map((spd) => (
                <button
                  key={spd}
                  type="button"
                  onClick={() => setSimSpeed(spd)}
                  className={`rounded px-2 py-0.5 transition ${
                    simSpeed === spd
                      ? 'bg-sky-600 text-white'
                      : 'text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  {spd}×
                </button>
              ))}
            </div>

            <span className="ml-2 flex items-center gap-1 font-mono text-xs text-amber-300">
              <Clock className="h-3.5 w-3.5" />
              {(playheadMs / 1000).toFixed(1)}s
            </span>
            <span className="text-xs text-zinc-400">
              Spawned: <strong className="text-zinc-100">{spawnedSoFar}</strong> / {totalWaveEnemies}
            </span>
          </div>

          <div className="flex items-center gap-1.5 text-xs">
            <span className="text-[11px] text-zinc-400">Timeline Zoom:</span>
            <button
              type="button"
              onClick={() => setPxPerSec((p) => Math.max(28, p - 12))}
              className="rounded border border-zinc-700 bg-zinc-800 p-1 text-zinc-300 hover:text-white"
              title="Zoom Out Timeline"
            >
              <ZoomOut className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setPxPerSec((p) => Math.min(140, p + 12))}
              className="rounded border border-zinc-700 bg-zinc-800 p-1 text-zinc-300 hover:text-white"
              title="Zoom In Timeline"
            >
              <ZoomIn className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Multi-Track Video-Editor Timeline */}
      <div className="overflow-hidden rounded-xl border border-zinc-700 bg-zinc-950">
        <div className="flex">
          {/* Fixed Left Track Headers */}
          <div className="w-36 shrink-0 border-r border-zinc-800 bg-zinc-900/90">
            <div className="flex h-7 items-center border-b border-zinc-800 px-2.5 text-[10px] font-bold uppercase tracking-wider text-zinc-400">
              Tracks ({wave.spawns.length})
            </div>
            {wave.spawns.map((sp, idx) => {
              const cfg = enemyMap.get(sp.enemyId);
              const isSel = idx === safeSelectedIdx;
              return (
                <div
                  key={idx}
                  onClick={() => setSelectedIdx(idx)}
                  className={`flex h-14 cursor-pointer items-center justify-between border-b border-zinc-800/80 px-2 transition ${
                    isSel ? 'bg-sky-500/15' : 'hover:bg-zinc-800/50'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="text-[10px] font-bold text-zinc-400">Track {idx + 1}</div>
                    <div className="truncate text-[11px] font-bold text-zinc-100">
                      {cfg?.name ?? sp.enemyId}
                    </div>
                  </div>
                  <div className="flex flex-col gap-0.5">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        moveTrack(idx, -1);
                      }}
                      disabled={idx === 0}
                      className="rounded p-0.5 text-zinc-400 hover:bg-zinc-700 hover:text-white disabled:opacity-25"
                      title="Move Track Up"
                    >
                      <ArrowUp className="h-2.5 w-2.5" />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        moveTrack(idx, 1);
                      }}
                      disabled={idx === wave.spawns.length - 1}
                      className="rounded p-0.5 text-zinc-400 hover:bg-zinc-700 hover:text-white disabled:opacity-25"
                      title="Move Track Down"
                    >
                      <ArrowDown className="h-2.5 w-2.5" />
                    </button>
                  </div>
                </div>
              );
            })}
            {wave.minibossEnemyId && (
              <div className="flex h-12 items-center justify-between gap-1 border-b border-zinc-800/80 bg-fuchsia-950/30 px-2">
                <div className="min-w-0">
                  <div className="text-[10px] font-bold text-fuchsia-400">Miniboss Track</div>
                  <div className="truncate text-[11px] font-bold text-fuchsia-200">
                    {enemyMap.get(wave.minibossEnemyId)?.name ?? 'Miniboss'}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onChangeWave({ ...wave, minibossEnemyId: undefined })}
                  className="shrink-0 rounded p-0.5 text-fuchsia-400/70 hover:bg-fuchsia-900/50 hover:text-fuchsia-200"
                  title="Clear Wave Miniboss"
                >
                  ×
                </button>
              </div>
            )}
            {wave.bossEnemyId && (
              <div className="flex h-12 items-center justify-between gap-1 border-b border-zinc-800/80 bg-rose-950/30 px-2">
                <div className="min-w-0">
                  <div className="text-[10px] font-bold text-rose-400">Boss Track</div>
                  <div className="truncate text-[11px] font-bold text-rose-200">
                    {enemyMap.get(wave.bossEnemyId)?.name ?? 'Boss'}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onChangeWave({ ...wave, bossEnemyId: undefined })}
                  className="shrink-0 rounded p-0.5 text-rose-400/70 hover:bg-rose-900/50 hover:text-rose-200"
                  title="Clear Wave Boss"
                >
                  ×
                </button>
              </div>
            )}
            <div className="flex h-10 items-center px-2.5 text-[10px] font-semibold text-zinc-500">
              + Drop Track
            </div>
          </div>

          {/* Scrollable Timeline Ruler & Clips */}
          <div ref={timelineScrollRef} className="relative min-w-0 flex-1 overflow-x-auto select-none">
            <div style={{ width: timelineWidthPx }} className="relative">
              {/* Scrubbable Time Ruler */}
              <div
                onMouseDown={handleRulerScrub}
                className="relative h-7 cursor-ew-resize border-b border-zinc-800 bg-zinc-900/70"
                title="Click or drag to scrub simulation time"
              >
                {rulerSeconds.map((sec) => (
                  <div
                    key={sec}
                    style={{ left: sec * pxPerSec }}
                    className="pointer-events-none absolute top-0 flex h-full flex-col justify-between border-l border-zinc-700/80 pl-1 text-[10px] text-zinc-400"
                  >
                    <span>{sec}s</span>
                  </div>
                ))}
              </div>

              {/* Track Lanes */}
              {wave.spawns.map((sp, idx) => {
                const cfg = enemyMap.get(sp.enemyId);
                const col = TRACK_COLORS[idx % TRACK_COLORS.length];
                const leftPx = (sp.delayMs / 1000) * pxPerSec;
                const durMs = getSpawnDurationMs(sp);
                const widthPx = Math.max(48, (durMs / 1000) * pxPerSec);
                const isSel = idx === safeSelectedIdx;

                return (
                  <div
                    key={idx}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={(e) => {
                      e.preventDefault();
                      const droppedEnemyId = e.dataTransfer.getData('text/plain');
                      if (!droppedEnemyId) return;
                      const rect = e.currentTarget.getBoundingClientRect();
                      const dropMs = Math.max(
                        0,
                        Math.round((((e.clientX - rect.left) / pxPerSec) * 1000) / 100) * 100
                      );
                      updateSpawn(idx, { enemyId: droppedEnemyId, delayMs: dropMs });
                      setSelectedIdx(idx);
                    }}
                    className="relative h-14 border-b border-zinc-800/80 bg-zinc-950/60"
                  >
                    {/* Subtle vertical second gridlines */}
                    {rulerSeconds.map((sec) => (
                      <div
                        key={sec}
                        style={{ left: sec * pxPerSec }}
                        className="pointer-events-none absolute inset-y-0 border-l border-zinc-800/40"
                      />
                    ))}

                    {/* Draggable Enemy Clip Block */}
                    <div
                      onMouseDown={(e) => {
                        if (e.button === 2) return;
                        startBlockDrag(e, idx, 'move');
                      }}
                      onContextMenu={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        setSelectedIdx(idx);
                        setContextMenu({
                          trackIdx: idx,
                          x: Math.min(window.innerWidth - 230, e.clientX),
                          y: Math.min(window.innerHeight - 310, e.clientY),
                        });
                      }}
                      style={{ left: leftPx, width: widthPx }}
                      title="Drag to move · Drag right edge to adjust interval · Right-click for traits & track options"
                      className={`group absolute top-1.5 bottom-1.5 flex cursor-grab items-center gap-1.5 overflow-hidden rounded-lg border bg-gradient-to-r px-1.5 shadow-md active:cursor-grabbing ${
                        col.bg
                      } ${col.border} ${isSel ? 'ring-2 ring-white/80' : ''}`}
                    >
                      {cfg && (
                        <EnemyAvatar
                          trait={cfg.trait}
                          spriteKey={cfg.spriteKey}
                          hasShield={(cfg.shieldHp ?? 0) > 0}
                          size={30}
                          sizePx={cfg.sizePx}
                          rigConfig={cfg.rigConfig}
                        />
                      )}
                      <div className="min-w-0 flex-1 leading-tight">
                        <div className="flex items-center gap-1 truncate text-[11px] font-extrabold text-white">
                          <span className="truncate">{cfg?.name ?? sp.enemyId} ×{sp.count}</span>
                          {sp.modifiers && sp.modifiers.length > 0 && (
                            <span className="shrink-0 rounded bg-black/40 px-1 text-[8px] font-bold uppercase text-amber-200">
                              +{sp.modifiers.length}
                            </span>
                          )}
                        </div>
                        <div className="truncate text-[9px] text-zinc-200/80">
                          {(sp.delayMs / 1000).toFixed(1)}s · {sp.intervalMs}ms
                          {sp.modifiers && sp.modifiers.length > 0 ? ` · ${sp.modifiers.join(', ')}` : ''}
                        </div>
                      </div>

                      {/* Spawn impulse tick dots along bottom of block */}
                      {Array.from({ length: Math.min(20, sp.count) }).map((_, tIdx) => {
                        const relMs = tIdx * sp.intervalMs;
                        const pct = Math.min(96, (relMs / Math.max(1, durMs)) * 100);
                        return (
                          <span
                            key={tIdx}
                            style={{ left: `${pct}%` }}
                            className={`pointer-events-none absolute bottom-0.5 h-1 w-1 rounded-full ${col.accent}`}
                          />
                        );
                      })}

                      {/* Right-edge Resize Handle */}
                      <div
                        onMouseDown={(e) => startBlockDrag(e, idx, 'resize')}
                        className="absolute inset-y-0 right-0 w-2 cursor-ew-resize bg-white/15 opacity-0 transition group-hover:opacity-100"
                        title="Drag to stretch/shrink spawn interval"
                      />
                    </div>
                  </div>
                );
              })}

              {/* Miniboss Track */}
              {wave.minibossEnemyId && (() => {
                const miniCfg = enemyMap.get(wave.minibossEnemyId);
                const miniMs = Math.max(0, maxWaveEndMs - (wave.bossEnemyId ? 2000 : 1000));
                const leftPx = (miniMs / 1000) * pxPerSec;
                return (
                  <div className="relative h-12 border-b border-zinc-800/80 bg-fuchsia-950/15">
                    <div
                      style={{ left: leftPx, width: Math.max(96, pxPerSec * 1.4) }}
                      className="absolute top-1.5 bottom-1.5 flex items-center gap-1.5 rounded-lg border border-fuchsia-400/70 bg-fuchsia-500/25 px-2"
                    >
                      {miniCfg && (
                        <EnemyAvatar
                          trait={miniCfg.trait}
                          spriteKey={miniCfg.spriteKey}
                          hasShield={(miniCfg.shieldHp ?? 0) > 0}
                          size={26}
                          sizePx={miniCfg.sizePx}
                          rigConfig={miniCfg.rigConfig}
                        />
                      )}
                      <span className="truncate text-[11px] font-extrabold text-fuchsia-100">
                        MINIBOSS: {miniCfg?.name}
                      </span>
                    </div>
                  </div>
                );
              })()}

              {/* Boss Track */}
            {wave.bossEnemyId && (() => {
                const bossCfg = enemyMap.get(wave.bossEnemyId);
                const bossMs = Math.max(0, maxWaveEndMs - 1000);
                const leftPx = (bossMs / 1000) * pxPerSec;
                return (
                  <div className="relative h-12 border-b border-zinc-800/80 bg-rose-950/15">
                    <div
                      style={{ left: leftPx, width: Math.max(96, pxPerSec * 1.4) }}
                      className="absolute top-1.5 bottom-1.5 flex items-center gap-1.5 rounded-lg border border-rose-400/70 bg-rose-500/25 px-2"
                    >
                      {bossCfg && (
                        <EnemyAvatar
                          trait={bossCfg.trait}
                          spriteKey={bossCfg.spriteKey}
                          hasShield={(bossCfg.shieldHp ?? 0) > 0}
                          size={26}
                          sizePx={bossCfg.sizePx}
                          rigConfig={bossCfg.rigConfig}
                        />
                      )}
                      <span className="truncate text-[11px] font-extrabold text-rose-100">
                        BOSS: {bossCfg?.name}
                      </span>
                    </div>
                  </div>
                );
              })()}

              {/* Drop-zone lane to add a new track */}
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragOverNewTrack(true);
                }}
                onDragLeave={() => setDragOverNewTrack(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragOverNewTrack(false);
                  const droppedEnemyId = e.dataTransfer.getData('text/plain');
                  if (!droppedEnemyId) return;
                  const rect = e.currentTarget.getBoundingClientRect();
                  const dropMs = Math.max(
                    0,
                    Math.round((((e.clientX - rect.left) / pxPerSec) * 1000) / 100) * 100
                  );
                  addSpawnGroup(droppedEnemyId, dropMs);
                }}
                className={`flex h-10 items-center px-3 text-[11px] transition ${
                  dragOverNewTrack
                    ? 'bg-emerald-500/20 text-emerald-300'
                    : 'bg-zinc-900/30 text-zinc-500'
                }`}
              >
                Drag any enemy block below onto a track or here to add a new timeline track
              </div>

              {/* Vertical Playhead Line */}
              <div
                style={{ left: (playheadMs / 1000) * pxPerSec }}
                className="pointer-events-none absolute inset-y-0 z-20 w-0.5 bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.9)]"
              >
                <div className=" -ml-1.5 h-2.5 w-3.5 rounded-b bg-amber-400" />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Selected Block Inspector */}
      {selectedSpawn && (
        <div className="space-y-2 rounded-xl border border-zinc-700 bg-zinc-900/90 px-3 py-2.5 text-xs">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="font-bold text-sky-300">Track {safeSelectedIdx + 1}:</span>
            <select
              value={selectedSpawn.enemyId}
              onChange={(e) => updateSpawn(safeSelectedIdx, { enemyId: e.target.value })}
              className="rounded border border-zinc-700 bg-zinc-950 px-2 py-1 text-zinc-100"
            >
              {enemies.map((en) => (
                <option key={en.id} value={en.id}>
                  {en.name} ({en.trait})
                </option>
              ))}
            </select>

            <label className="flex items-center gap-1 text-zinc-400">
              Count:
              <input
                type="number"
                min={1}
                value={selectedSpawn.count}
                onChange={(e) =>
                  updateSpawn(safeSelectedIdx, { count: Math.max(1, Number(e.target.value)) })
                }
                className="w-14 rounded border border-zinc-700 bg-zinc-950 px-2 py-1 text-zinc-100"
              />
            </label>

            <label className="flex items-center gap-1 text-zinc-400">
              Interval (ms):
              <input
                type="number"
                min={100}
                step={50}
                value={selectedSpawn.intervalMs}
                onChange={(e) =>
                  updateSpawn(safeSelectedIdx, {
                    intervalMs: Math.max(100, Number(e.target.value)),
                  })
                }
                className="w-18 rounded border border-zinc-700 bg-zinc-950 px-2 py-1 text-zinc-100"
              />
            </label>

            <label className="flex items-center gap-1 text-zinc-400">
              Delay (ms):
              <input
                type="number"
                min={0}
                step={100}
                value={selectedSpawn.delayMs}
                onChange={(e) =>
                  updateSpawn(safeSelectedIdx, {
                    delayMs: Math.max(0, Number(e.target.value)),
                  })
                }
                className="w-18 rounded border border-zinc-700 bg-zinc-950 px-2 py-1 text-zinc-100"
              />
            </label>

            <label className="flex items-center gap-1 text-zinc-400">
              Castle:
              <select
                value={
                  selectedSpawn.spawnLane === undefined
                    ? 'split'
                    : String(selectedSpawn.spawnLane)
                }
                onChange={(e) => {
                  const v = e.target.value;
                  updateSpawn(safeSelectedIdx, {
                    spawnLane:
                      v === 'split' ? undefined : v === 'all' ? 'all' : Number(v),
                  });
                }}
                className="rounded border border-zinc-700 bg-zinc-950 px-2 py-1 text-amber-300"
              >
                <option value="split">Split Castles</option>
                <option value="all">Every Castle (×All)</option>
                <option value="0">Castle #1</option>
                <option value="1">Castle #2</option>
                <option value="2">Castle #3</option>
                <option value="3">Castle #4</option>
              </select>
            </label>

            {wave.spawns.length > 1 && (
              <button
                type="button"
                onClick={() => {
                  const next = wave.spawns.filter((_, i) => i !== safeSelectedIdx);
                  onChangeWave({ ...wave, spawns: next });
                  setSelectedIdx(Math.max(0, safeSelectedIdx - 1));
                }}
                className="ml-auto flex items-center gap-1 rounded border border-rose-500/40 bg-rose-500/10 px-2 py-1 text-rose-300 hover:bg-rose-500/20"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Delete Track
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1.5 border-t border-zinc-800 pt-2">
            <span className="mr-1 text-[10px] font-bold uppercase tracking-wider text-zinc-400">
              Modifiers:
            </span>
            {MODIFIER_OPTIONS.map((mod) => {
              const activeMods = selectedSpawn.modifiers ?? [];
              const isOn = activeMods.includes(mod.id);
              return (
                <button
                  key={mod.id}
                  type="button"
                  onClick={() => {
                    const nextMods = isOn
                      ? activeMods.filter((m) => m !== mod.id)
                      : [...activeMods, mod.id];
                    updateSpawn(safeSelectedIdx, {
                      modifiers: nextMods.length > 0 ? nextMods : undefined,
                    });
                  }}
                  className={`rounded-md border px-2 py-0.5 text-[10px] font-bold uppercase transition ${
                    isOn
                      ? mod.activeCls
                      : 'border-zinc-700 bg-zinc-950 text-zinc-400 hover:border-zinc-500 hover:text-zinc-200'
                  }`}
                >
                  {mod.label}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Draggable Enemy Clip Palette */}
      <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-2.5">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-[11px] font-bold uppercase tracking-wider text-zinc-400">
          <span>Enemy Blocks (Drag onto Timeline or Click to Add at Playhead)</span>
          <div className="flex flex-wrap items-center gap-1.5 normal-case">
            <span className="text-[10px] font-bold uppercase text-zinc-500">Sort:</span>
            {(
              [
                { id: 'default', label: 'Default' },
                { id: 'hp', label: 'HP' },
                { id: 'speed', label: 'Speed' },
                { id: 'both', label: 'HP + Speed' },
              ] as { id: EnemySortMode; label: string }[]
            ).map((opt) => {
              const active = sortMode === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    if (active && opt.id !== 'default') {
                      setSortDir((d) => (d === 'desc' ? 'asc' : 'desc'));
                    } else {
                      setSortMode(opt.id);
                    }
                  }}
                  className={`rounded-md border px-2 py-0.5 text-[10px] font-bold transition ${
                    active
                      ? 'border-sky-400 bg-sky-500/20 text-sky-200'
                      : 'border-zinc-700 bg-zinc-950 text-zinc-400 hover:border-zinc-500 hover:text-zinc-200'
                  }`}
                >
                  {opt.label}
                  {active && opt.id !== 'default' ? (sortDir === 'desc' ? ' ↓' : ' ↑') : ''}
                </button>
              );
            })}
            <span className="ml-1 text-[10px] font-normal text-zinc-500">
              {(playheadMs / 1000).toFixed(1)}s playhead
            </span>
          </div>
        </div>

        {/* Bundle Filter Tabs */}
        <div className="mb-2 flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setBundleFilter('all')}
            className={`rounded-full border px-2.5 py-0.5 text-[10px] font-extrabold transition ${
              bundleFilter === 'all'
                ? 'border-white bg-white text-zinc-950'
                : 'border-zinc-700 bg-zinc-950 text-zinc-300 hover:border-zinc-500'
            }`}
          >
            All ({enemies.length})
          </button>
          {ENEMY_BUNDLES.map((b) => {
            const count = enemies.filter((e) => getEnemyBundleId(e) === b.id).length;
            const active = bundleFilter === b.id;
            return (
              <button
                key={b.id}
                type="button"
                onClick={() => setBundleFilter(b.id)}
                className={`rounded-full border px-2.5 py-0.5 text-[10px] font-extrabold transition ${
                  active
                    ? `${b.badgeClass} ring-1 ring-white/50`
                    : 'border-zinc-700 bg-zinc-950 text-zinc-300 hover:border-zinc-500'
                }`}
              >
                {b.label} ({count})
              </button>
            );
          })}
        </div>

        {(() => {
          const renderChip = (en: EnemyConfig) => (
            <button
              key={en.id}
              type="button"
              draggable
              onDragStart={(e) => {
                e.dataTransfer.setData('text/plain', en.id);
              }}
              onClick={() => addSpawnGroup(en.id, playheadMs)}
              title={`Drag onto timeline or click to add ${en.name} (HP: ${en.hp}${en.shieldHp ? `+${en.shieldHp}` : ''}, Speed: ${en.speed}) at ${(playheadMs / 1000).toFixed(1)}s`}
              className="flex cursor-grab items-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-950 px-2 py-1 text-xs text-zinc-200 transition hover:border-sky-400 hover:bg-zinc-900 active:cursor-grabbing"
            >
              <EnemyAvatar
                trait={en.trait}
                spriteKey={en.spriteKey}
                hasShield={(en.shieldHp ?? 0) > 0}
                size={22}
                sizePx={en.sizePx}
                rigConfig={en.rigConfig}
              />
              <span className="font-semibold">{en.name}</span>
              {sortMode !== 'default' && (
                <span className="font-mono-num text-[9px] text-zinc-400">
                  {sortMode === 'hp'
                    ? `${en.hp + (en.shieldHp ?? 0)}hp`
                    : sortMode === 'speed'
                      ? `${en.speed}s`
                      : `${en.hp + (en.shieldHp ?? 0)}hp·${en.speed}s`}
                </span>
              )}
              <Plus className="h-3 w-3 text-sky-400" />
            </button>
          );

          if (bundleFilter === 'all' && sortMode === 'default') {
            return (
              <div className="max-h-44 space-y-2 overflow-y-auto pr-1">
                {ENEMY_BUNDLES.map((b) => {
                  const group = enemies.filter((e) => getEnemyBundleId(e) === b.id);
                  if (group.length === 0) return null;
                  return (
                    <div key={b.id}>
                      <div className="mb-1 flex items-center gap-1.5">
                        <span
                          className={`rounded-full border px-2 py-0.5 text-[9px] font-black uppercase ${b.badgeClass}`}
                        >
                          {b.label}
                        </span>
                        <span className="text-[10px] text-zinc-500">{group.length}</span>
                      </div>
                      <div className="flex flex-wrap gap-1.5">{group.map(renderChip)}</div>
                    </div>
                  );
                })}
              </div>
            );
          }

          const filtered =
            bundleFilter === 'all'
              ? enemies
              : enemies.filter((e) => getEnemyBundleId(e) === bundleFilter);
          const sorted = sortEnemies(filtered, sortMode, sortDir);

          return (
            <div className="flex max-h-40 flex-wrap gap-1.5 overflow-y-auto pr-1">
              {sorted.map(renderChip)}
            </div>
          );
        })()}
      </div>

      {/* Floating In-Game-Style Hover Tooltip for Simulator Enemies */}
      {hoveredUnit && (() => {
        const flipDown = hoveredUnit.clientY < 110;
        return (
          <div
            style={{
              left: Math.max(70, Math.min(window.innerWidth - 70, hoveredUnit.clientX)),
              top: flipDown ? hoveredUnit.clientY + 16 : hoveredUnit.clientY - 12,
              transform: flipDown ? 'translate(-50%, 0)' : 'translate(-50%, -100%)',
            }}
            className="pointer-events-none fixed z-50 flex w-[132px] flex-col items-center gap-0.5"
          >
            {hoveredUnit.modifiers.length > 0 && (
              <div className="flex flex-wrap items-center justify-center gap-1">
                {hoveredUnit.modifiers.map((mod) => (
                  <span
                    key={mod}
                    className={`rounded-full px-1.5 py-[1px] text-[7.5px] font-black uppercase leading-none text-white shadow ${
                      mod === 'bloated'
                        ? 'bg-orange-600'
                        : mod === 'armored'
                          ? 'bg-sky-600'
                          : mod === 'blessed'
                            ? 'bg-emerald-600'
                            : mod === 'hidden'
                              ? 'bg-purple-600'
                              : mod === 'rush'
                                ? 'bg-rose-600'
                                : 'bg-teal-600'
                    }`}
                  >
                    {mod}
                  </span>
                ))}
              </div>
            )}

            <span className="max-w-full truncate text-[11px] font-black leading-tight text-white [text-shadow:0_1.5px_2px_rgba(0,0,0,0.95),0_0_4px_rgba(0,0,0,0.85)]">
              {hoveredUnit.cfg.name}
            </span>

            {/* Slim HP Bar with exact value */}
            <div className="relative h-3 w-full overflow-hidden rounded-full border border-black/85 bg-zinc-950/90 shadow-[0_2px_4px_rgba(0,0,0,0.65)]">
              <div className="h-full w-full bg-emerald-500" />
              <div className="absolute inset-0 flex items-center justify-center">
                <span className="font-mono-num text-[8.5px] font-black leading-none text-white [text-shadow:0_1px_1.5px_rgba(0,0,0,0.95)]">
                  {hoveredUnit.hp.toLocaleString()} / {hoveredUnit.hp.toLocaleString()}
                </span>
              </div>
            </div>

            {/* Thin cyan Shield Bar underneath (when active) */}
            {hoveredUnit.shield > 0 && (
              <div className="relative h-1.5 w-full overflow-hidden rounded-full border border-black/80 bg-zinc-950/90">
                <div className="h-full w-full bg-gradient-to-r from-sky-500 to-cyan-200" />
              </div>
            )}

            {/* Compact floating stats line */}
            <span className="font-mono-num text-[9px] font-extrabold text-amber-200 [text-shadow:0_1.5px_2px_rgba(0,0,0,0.95),0_0_4px_rgba(0,0,0,0.85)]">
              SPD {hoveredUnit.speed} · +${hoveredUnit.reward} · -{hoveredUnit.cfg.leakDamage}HP
            </span>
          </div>
        );
      })()}

      {/* Right-Click Context Menu on Timeline Clip */}
      {contextMenu && wave.spawns[contextMenu.trackIdx] && (() => {
        const idx = contextMenu.trackIdx;
        const sp = wave.spawns[idx];
        const activeMods = sp.modifiers ?? [];
        const cfg = enemyMap.get(sp.enemyId);
        return (
          <div
            onMouseDown={(e) => e.stopPropagation()}
            style={{ left: contextMenu.x, top: contextMenu.y }}
            className="fixed z-50 w-56 overflow-hidden rounded-xl border border-zinc-700 bg-zinc-950/95 p-1.5 text-xs shadow-2xl backdrop-blur-sm"
          >
            <div className="mb-1 border-b border-zinc-800 px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-zinc-400">
              Track {idx + 1}: {cfg?.name ?? sp.enemyId}
            </div>

            <div className="px-2 py-1 text-[10px] font-bold uppercase text-zinc-500">
              Add / Remove Modifier
            </div>
            <div className="grid grid-cols-2 gap-1 px-1 pb-1.5">
              {MODIFIER_OPTIONS.map((mod) => {
                const isOn = activeMods.includes(mod.id);
                return (
                  <button
                    key={mod.id}
                    type="button"
                    onClick={() => {
                      const nextMods = isOn
                        ? activeMods.filter((m) => m !== mod.id)
                        : [...activeMods, mod.id];
                      updateSpawn(idx, {
                        modifiers: nextMods.length > 0 ? nextMods : undefined,
                      });
                    }}
                    className={`flex items-center justify-between rounded-md border px-2 py-1 text-[11px] font-bold transition ${
                      isOn
                        ? mod.activeCls
                        : 'border-zinc-800 bg-zinc-900 text-zinc-300 hover:border-zinc-600'
                    }`}
                  >
                    <span>{mod.label}</span>
                    {isOn && <span className="text-[10px]">✓</span>}
                  </button>
                );
              })}
            </div>

            {activeMods.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  updateSpawn(idx, { modifiers: undefined });
                  setContextMenu(null);
                }}
                className="mb-1 flex w-full items-center justify-between rounded-lg px-2 py-1.5 text-left text-amber-300 hover:bg-zinc-800"
              >
                <span>Clear All Modifiers</span>
              </button>
            )}

            <div className="border-t border-zinc-800 pt-1">
              <button
                type="button"
                onClick={() => {
                  onChangeWave({ ...wave, minibossEnemyId: sp.enemyId });
                  setContextMenu(null);
                }}
                className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-fuchsia-300 hover:bg-fuchsia-500/15"
              >
                <span className="h-2 w-2 rounded-full bg-fuchsia-400" />
                Set as Wave Miniboss
              </button>
              <button
                type="button"
                onClick={() => {
                  onChangeWave({ ...wave, bossEnemyId: sp.enemyId });
                  setContextMenu(null);
                }}
                className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-amber-300 hover:bg-amber-500/15"
              >
                <span className="h-2 w-2 rounded-full bg-amber-400" />
                Set as Wave Boss
              </button>
              <button
                type="button"
                onClick={() => {
                  const copy: WaveSpawnEntry = {
                    ...sp,
                    modifiers: sp.modifiers ? [...sp.modifiers] : undefined,
                  };
                  const next = [...wave.spawns];
                  next.splice(idx + 1, 0, copy);
                  onChangeWave({ ...wave, spawns: next });
                  setSelectedIdx(idx + 1);
                  setContextMenu(null);
                }}
                className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-sky-300 hover:bg-zinc-800"
              >
                <Plus className="h-3.5 w-3.5" />
                Duplicate Track
              </button>

              {wave.spawns.length > 1 && (
                <button
                  type="button"
                  onClick={() => {
                    const next = wave.spawns.filter((_, i) => i !== idx);
                    onChangeWave({ ...wave, spawns: next });
                    setSelectedIdx(Math.max(0, idx - 1));
                    setContextMenu(null);
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-rose-400 hover:bg-rose-500/15"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Remove Track
                </button>
              )}
            </div>
          </div>
        );
      })()}
    </div>
  );
};
