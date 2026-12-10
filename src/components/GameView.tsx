import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Backpack,
  Bug,
  Crosshair,
  Crown,
  FastForward,
  GripHorizontal,
  Heart,
  Lock,
  Maximize2,
  Move,
  Music,
  Pause,
  PawPrint,
  Play,
  RotateCcw,
  Shield,
  ShieldCheck,
  Skull,
  Sparkles,
  Swords,
  Trash2,
  TrendingUp,
  Volume2,
  VolumeX,
  X,
  Zap,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { GameEngine, PlacedTower } from '../engine/GameEngine';
import { renderGame, TILE_SIZE } from '../engine/PixelRenderer';
import { soundFX } from '../engine/SoundFX';
import { WAVE_TYPE_META, resolveWaveType } from '../config/waveTypes';
import { FishGemIcon, PawCoinIcon } from './CurrencyIcon';
import { getModeVisual, ModeParticlesOverlay } from './ModeParticles';
import { EnemySelectDropdown, GlideSelect } from './admin/EnemySelectDropdown';
import {
  EnemyConfig,
  EnemyModifier,
  GamemodeConfig,
  getMapDifficulty,
  MapConfig,
  TargetMode,
  TowerConfig,
} from '../types/game';
import { CatAvatar } from './CatAvatar';
import { SkyBackdrop } from './SkyBackdrop';
import { LoadoutPreset } from '../utils/profile';

interface Props {
  map: MapConfig;
  gamemode: GamemodeConfig;
  towers: TowerConfig[];
  loadouts?: LoadoutPreset[];
  activeLoadoutId?: string;
  onSelectActiveLoadout?: (presetId: string) => void;
  enemies: EnemyConfig[];
  playerFish: number;
  onEarnFish: (amount: number) => void;
  onNextMap?: () => void;
  nextMapName?: string;
  onExit: () => void;
}

const SPEED_OPTIONS = [0, 0.5, 1, 1.5, 2, 3, 4] as const;
type GameSpeed = (typeof SPEED_OPTIONS)[number];
type ActiveGameSpeed = Exclude<GameSpeed, 0>;

const SKILL_HOTKEYS = ['F', 'Q', 'R', 'T', 'G'] as const;

function getSkillIconUrl(towerConfigId: string): string | null {
  if (towerConfigId === 'tower-scout') return '/assets/skills/skill-scout.png';
  if (towerConfigId === 'tower-sniper') return '/assets/skills/skill-sniper.png';
  return null;
}

function getModeStatueUrl(mode: GamemodeConfig): string {
  const key = `${mode.id} ${mode.name}`.toLowerCase();
  if (key.includes('challenge') || key.includes('casual')) return '/assets/modes/casual.png';
  if (key.includes('hell') || key.includes('hard')) return '/assets/modes/hell.png';
  if (key.includes('fallen')) return '/assets/modes/fallen.png';
  if (key.includes('anomaly') || key.includes('insane')) return '/assets/modes/anomaly.png';
  return '/assets/modes/easy.png';
}

const VICTORY_CONFETTI = Array.from({ length: 42 }, (_, i) => {
  const colors = ['#facc15', '#f43f5e', '#38bdf8', '#34d399', '#a855f7', '#fb923c'];
  return {
    id: i,
    left: `${(i * 23.7 + 3) % 98}%`,
    delay: `${((i * 0.17) % 2.4).toFixed(2)}s`,
    duration: `${(2.6 + (i % 5) * 0.45).toFixed(2)}s`,
    color: colors[i % colors.length],
    size: 7 + (i % 4) * 2,
    drift: (i % 2 === 0 ? 1 : -1) * (18 + (i % 4) * 10),
  };
});

interface ActiveSkillSlot {
  hotkey: (typeof SKILL_HOTKEYS)[number];
  groupKey: string;
  towerConfigId: string;
  towerName: string;
  abilityName: string;
  abilityDescription?: string;
  abilityCooldown: number;
  samplePhase: number;
  towers: PlacedTower[];
  readyTowers: PlacedTower[];
  minCooldownRemaining: number;
}

function pickNextSkillTargetInDirection(
  candidates: PlacedTower[],
  current: PlacedTower,
  dirX: number,
  dirY: number
): PlacedTower | null {
  if (candidates.length <= 1) return current;
  let bestForward: PlacedTower | null = null;
  let bestForwardScore = Infinity;
  let bestWrap: PlacedTower | null = null;
  let bestWrapScore = -Infinity;

  for (const cand of candidates) {
    if (cand.id === current.id) continue;
    const dx = cand.gx - current.gx;
    const dy = cand.gy - current.gy;
    const dist = Math.hypot(dx, dy);
    if (dist === 0) continue;
    const dot = dx * dirX + dy * dirY;
    if (dot > 0.01) {
      const cos = dot / dist;
      const score = dist / Math.max(0.25, cos * cos);
      if (score < bestForwardScore) {
        bestForwardScore = score;
        bestForward = cand;
      }
    } else {
      const wrapScore = -dot;
      if (wrapScore > bestWrapScore) {
        bestWrapScore = wrapScore;
        bestWrap = cand;
      }
    }
  }
  return bestForward ?? bestWrap ?? current;
}

export const GameView: React.FC<Props> = ({
  map,
  gamemode,
  towers,
  loadouts,
  activeLoadoutId,
  onSelectActiveLoadout,
  enemies,
  playerFish,
  onEarnFish,
  onNextMap,
  nextMapName,
  onExit,
}) => {
  const engineRef = useRef<GameEngine | null>(null);
  if (!engineRef.current) {
    const eng = new GameEngine(map, gamemode, towers, enemies);
    eng.autoWave = true;
    engineRef.current = eng;
  }
  const awardedFishRef = useRef(0);
  const onEarnFishRef = useRef(onEarnFish);
  onEarnFishRef.current = onEarnFish;

  const stageRef = useRef<HTMLDivElement | null>(null);
  const modalRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pawOverlayCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const pawBadgeIconRef = useRef<HTMLDivElement | null>(null);
  const pawCoinsRef = useRef<
    Array<{
      startX: number;
      startY: number;
      landX: number;
      landY: number;
      arcHeight: number;
      dropDur: number;
      holdDur: number;
      flyDur: number;
      age: number;
      spinSeed: number;
    }>
  >([]);
  const pawParticlesRef = useRef<
    Array<{
      x: number;
      y: number;
      vx: number;
      vy: number;
      size: number;
      color: string;
      star: boolean;
      age: number;
      duration: number;
    }>
  >([]);
  const pawCoinImgRef = useRef<HTMLImageElement | null>(null);
  if (typeof Image !== 'undefined' && !pawCoinImgRef.current) {
    const img = new Image();
    img.src = '/assets/currency/paw-coin.png';
    pawCoinImgRef.current = img;
  }
  const [placingTowerId, setPlacingTowerId] = useState<string | null>(null);
  const [selectedTowerId, setSelectedTowerId] = useState<string | null>(null);
  const [pointerLine, setPointerLine] = useState<{
    x1: number;
    y1: number;
    x2: number;
    y2: number;
  } | null>(null);
  const [camera, setCamera] = useState({ x: 0, y: 0, zoom: 1 });
  const [stageSize, setStageSize] = useState({ w: 0, h: 0 });
  const [isPanning, setIsPanning] = useState(false);
  const panStateRef = useRef<{
    active: boolean;
    moved: boolean;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
  }>({ active: false, moved: false, startX: 0, startY: 0, origX: 0, origY: 0 });
  const suppressClickRef = useRef(false);
  const keysPressedRef = useRef<Set<string>>(new Set());
  const [hoverTile, setHoverTile] = useState<{ gx: number; gy: number } | null>(null);
  const [hoverCursor, setHoverCursor] = useState<{
    wx: number;
    wy: number;
    sx: number;
    sy: number;
  } | null>(null);
  const [speedMult, setSpeedMult] = useState<GameSpeed>(1);
  const [prePauseSpeed, setPrePauseSpeed] = useState<ActiveGameSpeed>(1);

  useEffect(() => {
    if (speedMult === 0) {
      soundFX.pauseBgm();
    } else {
      soundFX.setBgmPlaybackRate(speedMult);
      soundFX.resumeBgm();
    }
  }, [speedMult]);
  const [autoWave, setAutoWave] = useState(true);
  const [sfxMuted, setSfxMuted] = useState(soundFX.sfxMuted);
  const [bgmMuted, setBgmMuted] = useState(soundFX.bgmMuted);
  const [bgmVolume, setBgmVolume] = useState(soundFX.bgmVolume);
  const [actionToast, setActionToast] = useState<{ text: string; tone: 'error' | 'info' } | null>(
    null
  );
  const toastTimerRef = useRef<number | null>(null);
  const [, setHudTick] = useState(0);

  const showToast = (text: string, tone: 'error' | 'info' = 'error') => {
    setActionToast({ text, tone });
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setActionToast(null), 1900);
  };

  // Developer Mode (Alt + P) draggable Almanac-themed panel state
  const [devOpen, setDevOpen] = useState(false);
  const [devPos, setDevPos] = useState({ x: 132, y: 74 });
  const [devEnemyId, setDevEnemyId] = useState(enemies[0]?.id ?? 'enemy-normal');
  const [devSpawnCount, setDevSpawnCount] = useState(3);
  const [devSpawnLane, setDevSpawnLane] = useState<number | 'all'>('all');
  const [devModifiers, setDevModifiers] = useState<EnemyModifier[]>([]);
  const [devCustomPaws, setDevCustomPaws] = useState(1000);
  const devDragRef = useRef<{
    active: boolean;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
  }>({ active: false, startX: 0, startY: 0, origX: 0, origY: 0 });

  const placingTowerIdRef = useRef(placingTowerId);
  placingTowerIdRef.current = placingTowerId;
  const selectedTowerIdRef = useRef(selectedTowerId);
  selectedTowerIdRef.current = selectedTowerId;
  const hoverTileRef = useRef(hoverTile);
  hoverTileRef.current = hoverTile;
  const renderScaleRef = useRef(1);
  const speedRef = useRef(speedMult);
  speedRef.current = speedMult;
  const prePauseSpeedRef = useRef(prePauseSpeed);
  prePauseSpeedRef.current = prePauseSpeed;

  // Right-side stacked skill bar state (slots E, F, R, T, G in order of first acquisition)
  const skillOrderRef = useRef<string[]>([]);
  const [heldSkill, setHeldSkill] = useState<{
    hotkey: string;
    groupKey: string;
    targetTowerId: string;
  } | null>(null);
  const heldSkillRef = useRef(heldSkill);
  heldSkillRef.current = heldSkill;
  const skillBoxRefs = useRef<Record<string, HTMLElement | null>>({});
  const [skillPointerLine, setSkillPointerLine] = useState<{
    x1: number;
    y1: number;
    x2: number;
    y2: number;
    isReady: boolean;
  } | null>(null);
  const skillSlotsRef = useRef<ActiveSkillSlot[]>([]);

  const [allowMidgameLoadoutSwitch, setAllowMidgameLoadoutSwitch] = useState(false);

  // Filter owned towers by the active loadout preset (up to 5 slots) when loadouts are provided
  const activeLoadout =
    loadouts?.find((l) => l.id === activeLoadoutId) ?? loadouts?.[0] ?? null;
  const unlockedTowers = activeLoadout
    ? activeLoadout.towerIds
        .map((id) => towers.find((t) => t.id === id))
        .filter((t): t is TowerConfig => Boolean(t))
        .slice(0, 5)
    : towers;
  const unlockedTowersRef = useRef(unlockedTowers);
  unlockedTowersRef.current = unlockedTowers;

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.altKey && e.key.toLowerCase() === 'p') {
        e.preventDefault();
        setDevOpen((prev) => !prev);
        return;
      }
      if (e.key === 'Escape') {
        setPlacingTowerId(null);
        setSelectedTowerId(null);
        setHeldSkill(null);
        return;
      }

      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'SELECT') return;

      if (e.key === 'Tab') {
        e.preventDefault();
        if (engineRef.current?.status !== 'playing') return;
        if (speedRef.current === 0) {
          setSpeedMult(prePauseSpeedRef.current);
        } else {
          setPrePauseSpeed(speedRef.current);
          setSpeedMult(0);
        }
        return;
      }

      if (
        e.key >= '1' &&
        e.key <= '5' &&
        !e.altKey &&
        !e.ctrlKey &&
        !e.metaKey
      ) {
        const slotIdx = Number(e.key) - 1;
        const tower = unlockedTowersRef.current[slotIdx];
        if (tower) {
          setSelectedTowerId(null);
          setPlacingTowerId((prev) => (prev === tower.id ? null : tower.id));
        }
        return;
      }

      const lower = e.key.toLowerCase();

      // While holding a skill hotkey (E/F/R/T/G), Arrow keys move target between cats in that skill group
      if (
        heldSkillRef.current &&
        ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)
      ) {
        e.preventDefault();
        const held = heldSkillRef.current;
        const slot = skillSlotsRef.current.find((s) => s.groupKey === held.groupKey);
        if (slot && slot.towers.length > 0) {
          const pool = slot.readyTowers.length > 0 ? slot.readyTowers : slot.towers;
          const cur =
            pool.find((t) => t.id === held.targetTowerId) ??
            slot.towers.find((t) => t.id === held.targetTowerId) ??
            pool[0];
          const dirX = e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0;
          const dirY = e.key === 'ArrowUp' ? -1 : e.key === 'ArrowDown' ? 1 : 0;
          const next = pickNextSkillTargetInDirection(pool, cur, dirX, dirY);
          if (next) {
            setHeldSkill({ ...held, targetTowerId: next.id });
          }
        }
        return;
      }

      // Skill hotkeys E, F, R, T, G: hold to aim with pointer line & arrow keys, release to cast
      const upper = lower.toUpperCase();
      if (
        (SKILL_HOTKEYS as readonly string[]).includes(upper) &&
        !e.altKey &&
        !e.ctrlKey &&
        !e.metaKey
      ) {
        const slot = skillSlotsRef.current.find((s) => s.hotkey === upper);
        if (slot && slot.towers.length > 0) {
          e.preventDefault();
          if (e.repeat) return;
          const initialTarget = slot.readyTowers[0] ?? slot.towers[0];
          if (initialTarget) {
            setHeldSkill({
              hotkey: slot.hotkey,
              groupKey: slot.groupKey,
              targetTowerId: initialTarget.id,
            });
          }
          return;
        }
      }

      // Hotkey 'E' fallback to upgrade selected unit when no skill occupies slot E
      if (lower === 'e' && !e.altKey && !e.ctrlKey && !e.metaKey) {
        const selId = selectedTowerIdRef.current;
        const eng = engineRef.current;
        if (selId && eng) {
          const t = eng.towers.find((tw) => tw.id === selId);
          const cfg = t ? eng.towerConfigs.get(t.configId) : null;
          if (t && cfg) {
            if (t.phase >= cfg.phases.length - 1) {
              soundFX.play('error');
              showToast(`${cfg.name} is already at MAX LEVEL!`, 'info');
            } else {
              const nextCost = cfg.phases[t.phase + 1].upgradeCost;
              if (eng.cash < nextCost) {
                soundFX.play('error');
                showToast(
                  `Not enough Paws! Need ${nextCost - eng.cash} more (${nextCost} total).`,
                  'error'
                );
              } else {
                eng.upgradeTower(t.id);
                setHudTick((v) => v + 1);
              }
            }
          }
        }
        return;
      }

      // Hotkey 'X' to sell selected unit
      if (lower === 'x' && !e.altKey && !e.ctrlKey && !e.metaKey) {
        const selId = selectedTowerIdRef.current;
        const eng = engineRef.current;
        if (selId && eng) {
          const refunded = eng.sellTower(selId);
          if (refunded > 0) {
            setSelectedTowerId(null);
            setHudTick((v) => v + 1);
          }
        }
        return;
      }

      if (['w', 'a', 's', 'd', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) {
        keysPressedRef.current.add(lower);
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keysPressedRef.current.delete(e.key.toLowerCase());
      const held = heldSkillRef.current;
      if (held && e.key.toUpperCase() === held.hotkey) {
        const eng = engineRef.current;
        if (eng) {
          eng.triggerAbility(held.targetTowerId);
        }
        setHeldSkill(null);
        setHudTick((v) => v + 1);
      }
    };
    const onWindowBlur = () => {
      keysPressedRef.current.clear();
      setHeldSkill(null);
    };
    const onWindowMouseMove = (e: MouseEvent) => {
      const d = devDragRef.current;
      if (!d.active) return;
      const nx = Math.max(8, Math.min(window.innerWidth - 310, d.origX + (e.clientX - d.startX)));
      const ny = Math.max(8, Math.min(window.innerHeight - 120, d.origY + (e.clientY - d.startY)));
      setDevPos({ x: nx, y: ny });
    };
    const onWindowMouseUp = () => {
      devDragRef.current.active = false;
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onWindowBlur);
    window.addEventListener('mousemove', onWindowMouseMove);
    window.addEventListener('mouseup', onWindowMouseUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onWindowBlur);
      window.removeEventListener('mousemove', onWindowMouseMove);
      window.removeEventListener('mouseup', onWindowMouseUp);
    };
  }, []);

  // Smooth WASD / Arrow-key camera panning
  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    const panLoop = (now: number) => {
      const dt = Math.min(50, now - last) / 1000;
      last = now;
      const keys = keysPressedRef.current;
      let dx = 0;
      let dy = 0;
      if (keys.has('a') || keys.has('arrowleft')) dx += 1;
      if (keys.has('d') || keys.has('arrowright')) dx -= 1;
      if (keys.has('w') || keys.has('arrowup')) dy += 1;
      if (keys.has('s') || keys.has('arrowdown')) dy -= 1;
      if (dx !== 0 || dy !== 0) {
        const speed = 460 * dt;
        setCamera((prev) => {
          const maxPanX = Math.max(180, map.cols * 26 * prev.zoom);
          const maxPanY = Math.max(140, map.rows * 26 * prev.zoom);
          return {
            ...prev,
            x: Math.max(-maxPanX, Math.min(maxPanX, prev.x + dx * speed)),
            y: Math.max(-maxPanY, Math.min(maxPanY, prev.y + dy * speed)),
          };
        });
      }
      raf = requestAnimationFrame(panLoop);
    };
    raf = requestAnimationFrame(panLoop);
    return () => cancelAnimationFrame(raf);
  }, [map.cols, map.rows]);

  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();
    let hudAccum = 0;
    let simVisualTimeMs = 0;

    const loop = (now: number) => {
      const rawDt = Math.min(50, now - lastTime);
      lastTime = now;

      const engine = engineRef.current!;
      const mult = speedRef.current;
      if (mult > 0) {
        // Step in sub-chunks for smooth 2x/3x simulation & visual scenery speed
        const stepMs = rawDt * mult;
        simVisualTimeMs += stepMs;
        engine.tick(stepMs);
        if (engine.fishEarned > awardedFishRef.current) {
          const delta = engine.fishEarned - awardedFishRef.current;
          awardedFishRef.current = engine.fishEarned;
          onEarnFishRef.current(delta);
        }
      }

      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          const rs = renderScaleRef.current;
          ctx.setTransform(rs, 0, 0, rs, 0, 0);
          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = 'high';
          const placingCfg =
            towers.find((t) => t.id === placingTowerIdRef.current) ?? null;
          renderGame(ctx, engine, {
            hoverTile: hoverTileRef.current,
            placingTower: placingCfg,
            selectedTowerId: selectedTowerIdRef.current,
            timeMs: simVisualTimeMs,
          });
        }
      }

      // Spawn & animate Farm Cash paw coin drops -> fly to PAWS HUD badge
      const stageEl = stageRef.current;
      const overlayCanvas = pawOverlayCanvasRef.current;
      if (engine.pawDrops.length > 0 && canvas && stageEl) {
        const drops = engine.pawDrops.splice(0);
        const canvasRect = canvas.getBoundingClientRect();
        const stageRect = stageEl.getBoundingClientRect();
        const zoomScale = canvasRect.width / Math.max(1, engine.map.cols * TILE_SIZE);

        for (const drop of drops) {
          const startX =
            canvasRect.left - stageRect.left + (drop.gx / engine.map.cols) * canvasRect.width;
          const startY =
            canvasRect.top - stageRect.top + (drop.gy / engine.map.rows) * canvasRect.height;
          const count =
            drop.coinCount !== undefined
              ? Math.max(0, Math.min(40, Math.round(drop.coinCount)))
              : Math.min(7, Math.max(4, Math.round(drop.payout / 25)));

          // Burst of golden sparkle particles at the farm when money is released
          for (let pIdx = 0; pIdx < 12; pIdx++) {
            const pAng = (pIdx / 12) * Math.PI * 2 + Math.random() * 0.4;
            const pSpd = (36 + Math.random() * 48) * zoomScale;
            pawParticlesRef.current.push({
              x: startX,
              y: startY - 6 * zoomScale,
              vx: Math.cos(pAng) * pSpd,
              vy: Math.sin(pAng) * pSpd * 0.7 - 22 * zoomScale,
              size: (3.5 + Math.random() * 3.5) * Math.max(0.85, zoomScale),
              color: pIdx % 3 === 0 ? '#ffffff' : pIdx % 2 === 0 ? '#fef08a' : '#facc15',
              star: pIdx % 2 === 0,
              age: 0,
              duration: 0.45 + Math.random() * 0.25,
            });
          }

          for (let i = 0; i < count; i++) {
            const baseAngle = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.55;
            const dist = (22 + Math.random() * 20) * zoomScale;
            pawCoinsRef.current.push({
              startX,
              startY,
              landX: startX + Math.cos(baseAngle) * dist,
              landY: startY + Math.sin(baseAngle) * dist * 0.72 + 8 * zoomScale,
              arcHeight: (22 + Math.random() * 14) * zoomScale,
              dropDur: 0.42 + i * 0.035,
              holdDur: 0.16,
              flyDur: 0.46 + i * 0.035,
              age: 0,
              spinSeed: Math.random() * Math.PI * 2,
            });
          }
        }
      }

      if (overlayCanvas && stageEl) {
        const oCtx = overlayCanvas.getContext('2d');
        if (oCtx) {
          const dpr = window.devicePixelRatio || 1;
          const sw = Math.max(1, Math.round(stageEl.clientWidth));
          const sh = Math.max(1, Math.round(stageEl.clientHeight));
          if (overlayCanvas.width !== sw * dpr || overlayCanvas.height !== sh * dpr) {
            overlayCanvas.width = sw * dpr;
            overlayCanvas.height = sh * dpr;
          }
          oCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
          oCtx.clearRect(0, 0, sw, sh);

          if (pawCoinsRef.current.length > 0 || pawParticlesRef.current.length > 0) {
            const dtSec = Math.min(0.05, rawDt / 1000);
            const stageRect = stageEl.getBoundingClientRect();
            const badgeRect = pawBadgeIconRef.current?.getBoundingClientRect();
            const targetX = badgeRect
              ? badgeRect.left + badgeRect.width * 0.5 - stageRect.left
              : sw - 92;
            const targetY = badgeRect
              ? badgeRect.top + badgeRect.height * 0.5 - stageRect.top
              : 38;
            const coinImg = pawCoinImgRef.current;

            const remaining: typeof pawCoinsRef.current = [];
            for (const c of pawCoinsRef.current) {
              c.age += dtSec;
              const totalDur = c.dropDur + c.holdDur + c.flyDur;
              if (c.age >= totalDur) {
                // Arrival sparkle burst at PAWS HUD badge
                for (let s = 0; s < 3; s++) {
                  const sAng = Math.random() * Math.PI * 2;
                  const sSpd = 24 + Math.random() * 34;
                  pawParticlesRef.current.push({
                    x: targetX,
                    y: targetY,
                    vx: Math.cos(sAng) * sSpd,
                    vy: Math.sin(sAng) * sSpd,
                    size: 3 + Math.random() * 2.5,
                    color: s === 0 ? '#ffffff' : '#fde047',
                    star: s !== 2,
                    age: 0,
                    duration: 0.3 + Math.random() * 0.15,
                  });
                }
                continue;
              }
              remaining.push(c);

              let x = c.landX;
              let y = c.landY;
              let size = 20;
              let alpha = 1;

              if (c.age < c.dropDur) {
                const p = c.age / c.dropDur;
                x = c.startX + (c.landX - c.startX) * p;
                const baseY = c.startY + (c.landY - c.startY) * p;
                const mainArc = Math.sin(p * Math.PI) * c.arcHeight;
                const miniBounce = p > 0.72 ? Math.sin(((p - 0.72) / 0.28) * Math.PI) * 5 : 0;
                y = baseY - mainArc - miniBounce;
                size = 16 + Math.sin(p * Math.PI) * 5;
              } else if (c.age < c.dropDur + c.holdDur) {
                const hp = (c.age - c.dropDur) / c.holdDur;
                y = c.landY - Math.sin(hp * Math.PI) * 2;
                size = 20;
              } else {
                const fp = (c.age - c.dropDur - c.holdDur) / c.flyDur;
                const ease = fp * fp * (3 - 2 * fp);
                const ctrlX = (c.landX + targetX) * 0.5;
                const ctrlY = Math.min(c.landY, targetY) - 48;
                const inv = 1 - ease;
                x = inv * inv * c.landX + 2 * inv * ease * ctrlX + ease * ease * targetX;
                y = inv * inv * c.landY + 2 * inv * ease * ctrlY + ease * ease * targetY;
                size = 20 - ease * 6;
                alpha = fp > 0.84 ? Math.max(0, 1 - (fp - 0.84) / 0.16) : 1;

                // Subtle golden trail sparkle behind flying coin
                if (Math.random() < 0.45) {
                  pawParticlesRef.current.push({
                    x: x + (Math.random() - 0.5) * 6,
                    y: y + (Math.random() - 0.5) * 6,
                    vx: (Math.random() - 0.5) * 14,
                    vy: (Math.random() - 0.5) * 14 - 8,
                    size: 2.2 + Math.random() * 2,
                    color: Math.random() < 0.35 ? '#ffffff' : '#fef08a',
                    star: Math.random() < 0.5,
                    age: 0,
                    duration: 0.25 + Math.random() * 0.12,
                  });
                }
              }

              oCtx.save();
              oCtx.globalAlpha = alpha;
              if (c.age < c.dropDur + c.holdDur) {
                // Soft ground shadow while dropping/resting on grass
                const shadowY =
                  c.age < c.dropDur
                    ? c.startY + (c.landY - c.startY) * (c.age / c.dropDur) + 8
                    : c.landY + 8;
                oCtx.fillStyle = 'rgba(0, 0, 0, 0.28)';
                oCtx.beginPath();
                oCtx.ellipse(x, shadowY, 7, 3, 0, 0, Math.PI * 2);
                oCtx.fill();
              }

              oCtx.shadowColor = 'rgba(0, 0, 0, 0.45)';
              oCtx.shadowBlur = 4;
              oCtx.shadowOffsetY = 2;
              if (coinImg && coinImg.complete && coinImg.naturalWidth > 0) {
                oCtx.drawImage(coinImg, x - size * 0.5, y - size * 0.5, size, size);
              } else {
                oCtx.fillStyle = '#facc15';
                oCtx.beginPath();
                oCtx.arc(x, y, size * 0.42, 0, Math.PI * 2);
                oCtx.fill();
              }
              oCtx.restore();
            }
            pawCoinsRef.current = remaining;

            // Update & render money-giving sparkle particles
            const nextParticles: typeof pawParticlesRef.current = [];
            for (const pt of pawParticlesRef.current) {
              pt.age += dtSec;
              if (pt.age >= pt.duration) continue;
              nextParticles.push(pt);

              pt.x += pt.vx * dtSec;
              pt.y += pt.vy * dtSec;
              pt.vy += 45 * dtSec;

              const pAlpha = Math.max(0, 1 - pt.age / pt.duration);
              const sz = pt.size * (0.55 + 0.45 * pAlpha);

              oCtx.save();
              oCtx.globalAlpha = pAlpha;
              oCtx.translate(pt.x, pt.y);
              oCtx.fillStyle = pt.color;
              if (pt.star) {
                oCtx.beginPath();
                oCtx.moveTo(0, -sz);
                oCtx.quadraticCurveTo(0, 0, sz, 0);
                oCtx.quadraticCurveTo(0, 0, 0, sz);
                oCtx.quadraticCurveTo(0, 0, -sz, 0);
                oCtx.quadraticCurveTo(0, 0, 0, -sz);
                oCtx.fill();
              } else {
                oCtx.beginPath();
                oCtx.arc(0, 0, sz * 0.65, 0, Math.PI * 2);
                oCtx.fill();
              }
              oCtx.restore();
            }
            pawParticlesRef.current = nextParticles;
          }
        }
      }

      hudAccum += rawDt;
      if (hudAccum >= 80) {
        hudAccum = 0;
        setHudTick((v) => v + 1);
      }

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, [towers]);

  const engine = engineRef.current!;
  const prevCashRef = useRef<number>(engine.cash);
  const [displayCash, setDisplayCash] = useState<number>(engine.cash);
  const [pawPopKey, setPawPopKey] = useState<number>(0);
  const [pawDelta, setPawDelta] = useState<{ id: number; amount: number } | null>(null);

  useEffect(() => {
    const prev = prevCashRef.current;
    const cur = engine.cash;
    if (cur === prev) return;
    prevCashRef.current = cur;

    if (cur > prev) {
      const gained = cur - prev;
      setPawPopKey((k) => {
        const next = k + 1;
        setPawDelta({ id: next, amount: gained });
        return next;
      });
      const startVal = displayCash;
      const startTime = performance.now();
      const dur = 240;
      let raf = 0;
      const step = (now: number) => {
        const p = Math.min(1, (now - startTime) / dur);
        setDisplayCash(Math.round(startVal + (cur - startVal) * p));
        if (p < 1) raf = requestAnimationFrame(step);
      };
      raf = requestAnimationFrame(step);
      return () => cancelAnimationFrame(raf);
    } else {
      setDisplayCash(cur);
    }
  }, [engine.cash]);

  const getTileFromEvent = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const scaleX = (map.cols * TILE_SIZE) / rect.width;
    const scaleY = (map.rows * TILE_SIZE) / rect.height;
    const gx = Math.floor(((e.clientX - rect.left) * scaleX) / TILE_SIZE);
    const gy = Math.floor(((e.clientY - rect.top) * scaleY) / TILE_SIZE);
    if (gx < 0 || gy < 0 || gx >= map.cols || gy >= map.rows) return null;
    return { gx, gy };
  };

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (suppressClickRef.current) {
      suppressClickRef.current = false;
      return;
    }
    const pos = getTileFromEvent(e);
    if (!pos) return;

    if (placingTowerId) {
      const placed = engine.placeTower(placingTowerId, pos.gx, pos.gy);
      if (placed) {
        setSelectedTowerId(placed.id);
        setPlacingTowerId(null);
        setHudTick((v) => v + 1);
      }
      return;
    }

    const existing = engine.towers.find((t) => t.gx === pos.gx && t.gy === pos.gy);
    setSelectedTowerId(existing ? existing.id : null);
  };

  const handleRestart = () => {
    engineRef.current = new GameEngine(map, gamemode, towers, enemies);
    engineRef.current.autoWave = autoWave;
    awardedFishRef.current = 0;
    skillOrderRef.current = [];
    setHeldSkill(null);
    setSelectedTowerId(null);
    setPlacingTowerId(null);
    setSpeedMult(1);
    setHudTick((v) => v + 1);
  };

  const selectedTower: PlacedTower | null =
    engine.towers.find((t) => t.id === selectedTowerId) ?? null;

  // Compute active skill slots (up to 5: E, F, R, T, G) ordered by first acquisition
  const groupedSkills = new Map<
    string,
    {
      towerConfigId: string;
      towerName: string;
      abilityName: string;
      abilityDescription?: string;
      abilityCooldown: number;
      samplePhase: number;
      towers: PlacedTower[];
    }
  >();
  for (const t of engine.towers) {
    const cfg = engine.towerConfigs.get(t.configId);
    const stats = cfg?.phases[t.phase];
    if (!cfg || !stats || !stats.abilityName || !stats.abilityCooldown) continue;
    const gKey = t.configId;
    let entry = groupedSkills.get(gKey);
    if (!entry) {
      entry = {
        towerConfigId: t.configId,
        towerName: cfg.name,
        abilityName: stats.abilityName,
        abilityDescription: stats.abilityDescription,
        abilityCooldown: stats.abilityCooldown,
        samplePhase: t.phase,
        towers: [],
      };
      groupedSkills.set(gKey, entry);
    }
    entry.towers.push(t);
    if (t.phase > entry.samplePhase) {
      entry.samplePhase = t.phase;
      entry.abilityName = stats.abilityName;
      entry.abilityDescription = stats.abilityDescription;
      entry.abilityCooldown = stats.abilityCooldown;
    }
  }

  // Keep acquisition order: remove sold-out groups, append newly acquired ones
  const nextOrder = skillOrderRef.current.filter((k) => groupedSkills.has(k));
  for (const k of groupedSkills.keys()) {
    if (!nextOrder.includes(k)) nextOrder.push(k);
  }
  skillOrderRef.current = nextOrder;

  const skillSlots: ActiveSkillSlot[] = nextOrder
    .slice(0, SKILL_HOTKEYS.length)
    .map((groupKey, idx) => {
      const grp = groupedSkills.get(groupKey)!;
      const readyTowers = grp.towers.filter((t) => t.abilityCooldownRemaining <= 0);
      const minCooldownRemaining =
        readyTowers.length > 0
          ? 0
          : Math.min(...grp.towers.map((t) => t.abilityCooldownRemaining));
      return {
        hotkey: SKILL_HOTKEYS[idx],
        groupKey,
        towerConfigId: grp.towerConfigId,
        towerName: grp.towerName,
        abilityName: grp.abilityName,
        abilityDescription: grp.abilityDescription,
        abilityCooldown: grp.abilityCooldown,
        samplePhase: grp.samplePhase,
        towers: grp.towers,
        readyTowers,
        minCooldownRemaining,
      };
    });
  skillSlotsRef.current = skillSlots;
  const selectedTowerCfg = selectedTower
    ? engine.towerConfigs.get(selectedTower.configId) ?? null
    : null;
  const maxPhase = selectedTowerCfg ? selectedTowerCfg.phases.length - 1 : 0;
  const selectedPhaseStats =
    selectedTower && selectedTowerCfg ? selectedTowerCfg.phases[selectedTower.phase] : null;
  const nextPhaseStats =
    selectedTower && selectedTowerCfg && selectedTower.phase < maxPhase
      ? selectedTowerCfg.phases[selectedTower.phase + 1]
      : null;

  const currentWave = engine.getCurrentWaveConfig();

  // Track battlefield stage dimensions so the map canvas fills 100% of the stage edge-to-edge
  useLayoutEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const measure = () => {
      const r = el.getBoundingClientRect();
      setStageSize({ w: r.width, h: r.height });
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Compute canvas CSS size to cover the entire stage (zero empty borders) while preserving exact aspect ratio
  const mapPixelW = map.cols * TILE_SIZE;
  const mapPixelH = map.rows * TILE_SIZE;
  const coverScale =
    stageSize.w > 0 && stageSize.h > 0
      ? Math.max(stageSize.w / mapPixelW, stageSize.h / mapPixelH)
      : 1;
  const canvasCssW = Math.round(mapPixelW * coverScale);
  const canvasCssH = Math.round(mapPixelH * coverScale);
  // Dynamic HD backing scale so zooming in stays razor-sharp (capped safely at 4096px GPU texture limit)
  const dpr = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1;
  const maxSafeScale = Math.min(4096 / Math.max(1, mapPixelW), 4096 / Math.max(1, mapPixelH));
  const renderScale = Math.min(
    maxSafeScale,
    Math.min(3, Math.max(1.5, dpr * coverScale * camera.zoom))
  );
  renderScaleRef.current = renderScale;
  const canvasBackingW = Math.round(mapPixelW * renderScale);
  const canvasBackingH = Math.round(mapPixelH * renderScale);

  // Compute exact SVG connector line from the floating bottom-right upgrade modal to the selected tower
  useLayoutEffect(() => {
    const updateLine = () => {
      if (!selectedTower || !stageRef.current || !canvasRef.current || !modalRef.current) {
        setPointerLine(null);
        return;
      }
      const stageRect = stageRef.current.getBoundingClientRect();
      const canvasRect = canvasRef.current.getBoundingClientRect();
      const modalRect = modalRef.current.getBoundingClientRect();

      const tx =
        canvasRect.left -
        stageRect.left +
        ((selectedTower.gx + 0.5) / map.cols) * canvasRect.width;
      const ty =
        canvasRect.top -
        stageRect.top +
        ((selectedTower.gy + 0.5) / map.rows) * canvasRect.height;

      // Anchor line on the modal's top-left corner or left edge depending on where tower is
      const mx = modalRect.left - stageRect.left;
      const my =
        ty < modalRect.top - stageRect.top
          ? modalRect.top - stageRect.top + 16
          : Math.max(
              modalRect.top - stageRect.top + 18,
              Math.min(modalRect.bottom - stageRect.top - 18, ty)
            );

      setPointerLine({ x1: mx, y1: my, x2: tx, y2: ty });
    };

    updateLine();
    window.addEventListener('resize', updateLine);
    return () => window.removeEventListener('resize', updateLine);
  }, [
    selectedTower?.id,
    selectedTower?.gx,
    selectedTower?.gy,
    selectedTower?.phase,
    map.cols,
    map.rows,
    camera.x,
    camera.y,
    camera.zoom,
    stageSize.w,
    stageSize.h,
  ]);

  // Compute SVG pointer line from the held right-side skill box to the targeted cat
  useLayoutEffect(() => {
    const updateSkillLine = () => {
      if (!heldSkill || !stageRef.current || !canvasRef.current) {
        setSkillPointerLine(null);
        return;
      }
      const boxEl = skillBoxRefs.current[heldSkill.groupKey];
      const targetTower = engineRef.current?.towers.find(
        (t) => t.id === heldSkill.targetTowerId
      );
      if (!boxEl || !targetTower) {
        setSkillPointerLine(null);
        return;
      }
      const stageRect = stageRef.current.getBoundingClientRect();
      const canvasRect = canvasRef.current.getBoundingClientRect();
      const boxRect = boxEl.getBoundingClientRect();

      const x1 = boxRect.left - stageRect.left;
      const y1 = boxRect.top - stageRect.top + boxRect.height / 2;
      const x2 =
        canvasRect.left -
        stageRect.left +
        ((targetTower.gx + 0.5) / map.cols) * canvasRect.width;
      const y2 =
        canvasRect.top -
        stageRect.top +
        ((targetTower.gy + 0.5) / map.rows) * canvasRect.height;

      setSkillPointerLine({
        x1,
        y1,
        x2,
        y2,
        isReady: targetTower.abilityCooldownRemaining <= 0,
      });
    };

    updateSkillLine();
    window.addEventListener('resize', updateSkillLine);
    return () => window.removeEventListener('resize', updateSkillLine);
  }, [
    heldSkill?.groupKey,
    heldSkill?.targetTowerId,
    map.cols,
    map.rows,
    camera.x,
    camera.y,
    camera.zoom,
    stageSize.w,
    stageSize.h,
  ]);

  const clampPan = (nx: number, ny: number, z: number) => {
    const maxPanX = Math.max(180, map.cols * 26 * z);
    const maxPanY = Math.max(140, map.rows * 26 * z);
    return {
      x: Math.max(-maxPanX, Math.min(maxPanX, nx)),
      y: Math.max(-maxPanY, Math.min(maxPanY, ny)),
    };
  };

  const handleStageMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    // Ignore clicks originating inside floating modals/buttons
    if ((e.target as HTMLElement).closest('button')) return;
    // Allow left-drag or middle-drag to pan the map
    if (e.button === 0 || e.button === 1) {
      if (e.button === 1) e.preventDefault();
      panStateRef.current = {
        active: true,
        moved: false,
        startX: e.clientX,
        startY: e.clientY,
        origX: camera.x,
        origY: camera.y,
      };
    }
  };

  const handleStageMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const st = panStateRef.current;
    if (!st.active) return;
    const dx = e.clientX - st.startX;
    const dy = e.clientY - st.startY;
    if (!st.moved && Math.hypot(dx, dy) > 5) {
      st.moved = true;
      setIsPanning(true);
    }
    if (st.moved) {
      setCamera((prev) => {
        const clamped = clampPan(st.origX + dx, st.origY + dy, prev.zoom);
        return { ...prev, ...clamped };
      });
    }
  };

  const handleStageMouseUp = () => {
    if (panStateRef.current.moved) {
      suppressClickRef.current = true;
    }
    panStateRef.current.active = false;
    panStateRef.current.moved = false;
    setIsPanning(false);
  };

  const handleStageWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    const delta = e.deltaY < 0 ? 0.14 : -0.14;
    setCamera((prev) => {
      const nextZoom = Math.max(0.65, Math.min(2.5, Number((prev.zoom + delta).toFixed(2))));
      const clamped = clampPan(prev.x, prev.y, nextZoom);
      return { zoom: nextZoom, ...clamped };
    });
  };

  return (
    <div className="flex h-screen w-screen flex-col gap-2 overflow-hidden p-2">
      {/* Top HUD */}
      <style>{`
        @keyframes hudDiffCatBob {
          0%, 100% { transform: translateY(0px) rotate(-3deg) scale(1); }
          50% { transform: translateY(-3px) rotate(3deg) scale(1.06); }
        }
        @keyframes waveIconNormal {
          0%, 100% { transform: translateY(0px) scale(1); filter: drop-shadow(0 2px 4px rgba(0,0,0,0.65)); }
          50% { transform: translateY(-1.5px) scale(1.04); filter: drop-shadow(0 3px 6px rgba(148,163,184,0.5)); }
        }
        @keyframes waveIconSpecial {
          0%, 100% { transform: translateY(0px) rotate(-2deg) scale(1); filter: drop-shadow(0 0 5px rgba(192,132,252,0.55)); }
          50% { transform: translateY(-2.5px) rotate(2deg) scale(1.07); filter: drop-shadow(0 0 10px rgba(192,132,252,0.9)); }
        }
        @keyframes waveIconMiniboss {
          0%, 100% { transform: scale(1) rotate(-2deg); filter: drop-shadow(0 0 6px rgba(217,70,239,0.6)); }
          50% { transform: scale(1.1) rotate(2deg); filter: drop-shadow(0 0 12px rgba(232,121,249,0.95)); }
        }
        @keyframes waveIconBoss {
          0%, 100% { transform: scale(1) rotate(0deg); filter: drop-shadow(0 0 7px rgba(244,63,94,0.75)); }
          25% { transform: scale(1.1) rotate(-3deg); filter: drop-shadow(0 0 14px rgba(250,204,21,0.9)); }
          50% { transform: scale(1.06) rotate(2deg); filter: drop-shadow(0 0 12px rgba(244,63,94,0.95)); }
          75% { transform: scale(1.12) rotate(-2deg); filter: drop-shadow(0 0 16px rgba(168,85,247,0.95)); }
        }
        @keyframes waveIconHidden {
          0%, 100% { transform: translate(0, 0) scale(1); filter: drop-shadow(0 0 6px rgba(34,211,238,0.8)); opacity: 1; }
          20% { transform: translate(-1.5px, 1px) scale(1.06); filter: drop-shadow(0 0 11px rgba(168,85,247,0.95)); opacity: 0.85; }
          40% { transform: translate(1.5px, -1px) scale(0.98); filter: drop-shadow(0 0 10px rgba(34,211,238,1)); opacity: 1; }
          60% { transform: translate(-1px, -1px) scale(1.08); opacity: 0.78; }
          80% { transform: translate(1px, 1px) scale(1.02); opacity: 1; }
        }
      `}</style>
      <div className="pixel-panel relative flex flex-wrap items-center justify-between gap-3 px-4 py-2.5">
        <div className="flex items-center gap-4">
          <button
            onClick={onExit}
            className="pixel-btn flex items-center gap-1.5 bg-zinc-800 px-3 py-1.5 text-xs text-zinc-200"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            EXIT
          </button>
          <div className="flex items-center gap-2.5">
            {(() => {
              const mapDiff = getMapDifficulty(map);
              return (
                <>
                  <img
                    src={mapDiff.iconUrl}
                    alt={mapDiff.label}
                    title={`Map Difficulty: ${mapDiff.label}`}
                    className="h-9 w-9 shrink-0 object-contain drop-shadow-[0_2px_4px_rgba(0,0,0,0.65)]"
                    style={{ animation: 'hudDiffCatBob 2.4s ease-in-out infinite' }}
                  />
                  <div>
                    <div className="font-pixel text-sm text-amber-400">
                      {map.name} · {gamemode.name}
                    </div>
                    <div className="mt-0.5 flex items-center gap-1.5">
                      <span
                        className={`rounded-full border px-2 py-0.2 text-[9px] font-black uppercase tracking-wider ${mapDiff.badgeClass}`}
                      >
                        {mapDiff.label}
                      </span>
                    </div>
                  </div>
                </>
              );
            })()}
          </div>
        </div>

        {/* Center of Header: Animated Wave Icon + WAVE X / Y + Wave Type Badge */}
        {(() => {
          const wType = resolveWaveType(currentWave, engine.enemyConfigs);
          const wMeta = WAVE_TYPE_META[wType];
          const waveAnim =
            wType === 'boss'
              ? 'waveIconBoss 1.6s ease-in-out infinite'
              : wType === 'miniboss'
                ? 'waveIconMiniboss 1.8s ease-in-out infinite'
                : wType === 'special'
                  ? 'waveIconSpecial 2.4s ease-in-out infinite'
                  : wType === 'hidden'
                    ? 'waveIconHidden 1.2s steps(2, end) infinite'
                    : 'waveIconNormal 2.8s ease-in-out infinite';
          return (
            <div className="flex items-center gap-2.5 rounded-xl border border-zinc-700/70 bg-zinc-900/75 px-3.5 py-1 shadow-inner md:absolute md:left-1/2 md:-translate-x-1/2">
              <img
                src={wMeta.iconPath}
                alt={wMeta.label}
                title={wMeta.label}
                className="h-8 w-8 shrink-0 object-contain"
                style={{ animation: waveAnim }}
              />
              <div className="flex items-center gap-2">
                <span className="font-pixel text-sm tracking-wide text-white">
                  WAVE {Math.min(engine.currentWaveIndex + 1, gamemode.waves.length)} /{' '}
                  {gamemode.waves.length}
                </span>
                <span
                  className={`rounded-full border px-2 py-0.5 text-[9px] font-black tracking-wider ${wMeta.badgeClass}`}
                >
                  {wMeta.shortLabel}
                </span>
              </div>
            </div>
          );
        })()}

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Fish (Persistent Meta Currency) */}
          <div
            className="ui-currency-pill flex h-9 items-center gap-1.5 px-3 text-sm font-extrabold text-sky-200"
            title="Fish — Persistent currency used in Cat Shop to unlock new cats"
          >
            <FishGemIcon className="h-5 w-5" />
            <span className="font-mono-num">{playerFish}</span>
          </div>

          <div className="flex items-center gap-1">
            <button
              onClick={() => {
                const next = !sfxMuted;
                soundFX.sfxMuted = next;
                setSfxMuted(next);
              }}
              className={`pixel-btn flex items-center gap-1 px-2.5 py-1.5 text-xs ${
                sfxMuted ? 'bg-zinc-800 text-zinc-500 opacity-65' : 'bg-zinc-800 text-zinc-200'
              }`}
              title={sfxMuted ? 'Unmute SFX' : 'Mute SFX'}
            >
              {sfxMuted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
              <span className={sfxMuted ? 'line-through' : ''}>SFX</span>
            </button>
            <button
              onClick={() => {
                const next = !bgmMuted;
                soundFX.bgmMuted = next;
                setBgmMuted(next);
              }}
              className={`pixel-btn flex items-center gap-1 px-2.5 py-1.5 text-xs ${
                bgmMuted ? 'bg-zinc-800 text-zinc-500 opacity-65' : 'bg-zinc-800 text-zinc-200'
              }`}
              title={bgmMuted ? 'Unmute BGM' : 'Mute BGM'}
            >
              <Music className="h-3.5 w-3.5" />
              <span className={bgmMuted ? 'line-through' : ''}>BGM</span>
            </button>
            <div
              className="flex items-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-900/90 px-2 py-1"
              title={`BGM Volume: ${Math.round(bgmVolume * 100)}%`}
            >
              <input
                type="range"
                min={0}
                max={100}
                value={bgmMuted ? 0 : Math.round(bgmVolume * 100)}
                onChange={(e) => {
                  const pct = Number(e.target.value);
                  const vol = pct / 100;
                  soundFX.bgmVolume = vol;
                  setBgmVolume(vol);
                  if (pct > 0 && bgmMuted) {
                    soundFX.bgmMuted = false;
                    setBgmMuted(false);
                  }
                }}
                aria-label="BGM Volume"
                className="h-1.5 w-16 cursor-pointer accent-purple-400"
              />
              <span className="font-mono-num w-7 text-right text-[10px] font-bold text-zinc-300">
                {bgmMuted ? '0%' : `${Math.round(bgmVolume * 100)}%`}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Full-Width Battlefield Stage with Floating Bottom Almanac Unit Dock */}
      <div className="relative flex min-h-0 flex-1">
        {/* Full-Stage Pannable & Zoomable Battlefield */}
        <div
          ref={stageRef}
          onMouseDown={handleStageMouseDown}
          onMouseMove={handleStageMouseMove}
          onMouseUp={handleStageMouseUp}
          onMouseLeave={handleStageMouseUp}
          onWheel={handleStageWheel}
          className={`pixel-panel relative flex min-h-0 flex-1 select-none items-center justify-center overflow-hidden bg-zinc-950 ${
            isPanning ? 'cursor-grabbing' : ''
          }`}
        >
          <SkyBackdrop
            theme={map.theme}
            timeOfDay={map.timeOfDay ?? 'day'}
            speedMult={speedMult}
          />
          <div
            className="relative z-10 flex shrink-0 flex-col items-center justify-center"
            style={{
              transform: `translate(${camera.x}px, ${camera.y}px) scale(${camera.zoom})`,
              transformOrigin: 'center center',
            }}
          >
            <div className="flex flex-col items-center">
              {(() => {
                const hasOpenSky = map.tiles.some((row, y) =>
                  row.some(
                    (t, x) =>
                      t === 'hole' &&
                      (x === 0 || y === 0 || x === map.cols - 1 || y === map.rows - 1)
                  )
                );
                return (
                  <>
                    <div
                      className={`relative z-10 overflow-hidden ${hasOpenSky ? '' : 'rounded-[22px]'}`}
                      style={
                        hasOpenSky
                          ? undefined
                          : {
                              border:
                                map.theme === 'desert'
                                  ? '5px solid #4a3016'
                                  : map.theme === 'obsidian'
                                    ? '5px solid #0c0b12'
                                    : '5px solid #4a321e',
                            }
                      }
                    >
                <canvas
                  ref={canvasRef}
                  width={canvasBackingW}
                  height={canvasBackingH}
                  style={{
                    width: `${canvasCssW}px`,
                    height: `${canvasCssH}px`,
                  }}
                  onClick={handleCanvasClick}
                  onContextMenu={(e) => {
                    e.preventDefault();
                    setPlacingTowerId(null);
                  }}
                  onMouseMove={(e) => {
                    setHoverTile(getTileFromEvent(e));
                    const canvas = canvasRef.current;
                    const stage = stageRef.current;
                    if (canvas && stage) {
                      const rect = canvas.getBoundingClientRect();
                      const stageRect = stage.getBoundingClientRect();
                      const wx = ((e.clientX - rect.left) / rect.width) * map.cols;
                      const wy = ((e.clientY - rect.top) / rect.height) * map.rows;
                      setHoverCursor({
                        wx,
                        wy,
                        sx: e.clientX - stageRect.left,
                        sy: e.clientY - stageRect.top,
                      });
                    }
                  }}
                  onMouseLeave={() => {
                    setHoverTile(null);
                    setHoverCursor(null);
                  }}
                  className={`pixel-canvas block shrink-0 ${
                    isPanning ? 'cursor-grabbing' : placingTowerId ? 'cursor-crosshair' : 'cursor-grab'
                  }`}
                />
                {/* Theme-specific Afternoon / Night lighting veil */}
                {!hasOpenSky && (map.timeOfDay ?? 'day') !== 'day' && (
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0"
                    style={{
                      background:
                        map.timeOfDay === 'afternoon'
                          ? map.theme === 'obsidian'
                            ? 'rgba(136, 19, 55, 0.16)'
                            : map.theme === 'desert'
                              ? 'rgba(234, 88, 12, 0.16)'
                              : 'rgba(249, 115, 22, 0.13)'
                          : map.theme === 'obsidian'
                            ? 'rgba(10, 5, 28, 0.30)'
                            : map.theme === 'desert'
                              ? 'rgba(24, 15, 48, 0.28)'
                              : 'rgba(15, 23, 42, 0.26)',
                    }}
                  />
                )}
              </div>
              {/* Smooth, Storybook-Styled Floating Island Underside */}
              {!hasOpenSky && (() => {
                const pal =
                  map.theme === 'desert'
                    ? {
                        lip: '#8f6b3a',
                        upper: '#b88b52',
                        mid: '#875f32',
                        deep: '#523618',
                        chunk: '#704d26',
                      }
                    : map.theme === 'obsidian'
                      ? {
                          lip: '#2e2d3b',
                          upper: '#3b3a4a',
                          mid: '#23222e',
                          deep: '#111017',
                          chunk: '#292836',
                        }
                      : {
                          lip: '#4e7a30',
                          upper: '#7c5838',
                          mid: '#593d25',
                          deep: '#332113',
                          chunk: '#4a321e',
                        };
                return (
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 1200 76"
                    preserveAspectRatio="none"
                    style={{
                      width: `${Math.max(0, canvasCssW - 18)}px`,
                      height: '58px',
                      marginTop: '-12px',
                      filter: 'drop-shadow(0 16px 20px rgba(0,0,0,0.42))',
                    }}
                  >
                    {/* Smooth curved rocky underside */}
                    <path
                      d="M10,0 L1190,0 Q1185,28 1120,34 Q1055,40 1005,54 Q945,62 880,44 Q810,32 745,56 Q675,70 600,52 Q525,36 455,58 Q385,68 320,44 Q250,30 185,50 Q120,60 68,36 Q20,28 10,0 Z"
                      fill={pal.deep}
                    />
                    {/* Mid rock strata */}
                    <path
                      d="M6,0 L1194,0 Q1182,20 1118,24 Q1052,28 1002,38 Q940,44 875,30 Q808,22 742,38 Q672,48 598,36 Q522,24 452,40 Q382,46 318,30 Q248,20 182,34 Q118,42 66,24 Q18,18 6,0 Z"
                      fill={pal.mid}
                    />
                    {/* Upper warm soil band */}
                    <path
                      d="M4,0 L1196,0 Q1180,14 1110,16 Q1040,18 980,22 Q910,24 845,16 Q775,12 705,22 Q635,26 565,18 Q490,14 420,22 Q350,24 280,16 Q210,12 140,20 Q75,22 25,14 Z"
                      fill={pal.upper}
                    />
                    {/* Soft overhanging turf lip */}
                    <path
                      d="M0,0 L1200,0 L1200,7 Q1130,12 1060,8 Q980,13 900,8 Q820,12 740,8 Q660,13 580,8 Q500,12 420,8 Q340,13 260,8 Q180,12 100,8 Q40,11 0,7 Z"
                      fill={pal.lip}
                    />
                    {/* Smooth floating pebbles */}
                    <ellipse cx="198" cy="60" rx="14" ry="5" fill={pal.chunk} />
                    <ellipse cx="485" cy="67" rx="16" ry="5.5" fill={pal.chunk} />
                    <ellipse cx="760" cy="64" rx="13" ry="4.5" fill={pal.chunk} />
                    <ellipse cx="1032" cy="59" rx="14" ry="5" fill={pal.chunk} />
                  </svg>
                );
              })()}
                  </>
                );
              })()}
            </div>
          </div>

          {/* Floating Left-Center Almanac-Themed 5-Slot Unit Dock */}
          <div
            onMouseDown={(e) => e.stopPropagation()}
            className="absolute left-3 top-1/2 z-30 -translate-y-1/2 overflow-visible rounded-2xl border-[3px] border-[#3d3047] bg-[#efe1c1]/95 p-2 shadow-[0_10px_28px_rgba(0,0,0,0.55),inset_0_2px_0_rgba(255,252,240,0.8)] backdrop-blur-sm"
          >
            {loadouts && loadouts.length > 0 && (() => {
              const gameStarted = engine.waveActive || engine.currentWaveIndex > 0;
              const canSwitchLoadout =
                Boolean(onSelectActiveLoadout) && (!gameStarted || allowMidgameLoadoutSwitch);
              return (
                <div className="mb-1.5 flex items-center justify-between gap-1 rounded-xl border border-[#c7b089] bg-[#e5d4b0]/90 p-1">
                  {canSwitchLoadout ? (
                    loadouts.map((preset, idx) => {
                      const isActive = preset.id === activeLoadout?.id;
                      return (
                        <button
                          key={preset.id}
                          onClick={() => {
                            setPlacingTowerId(null);
                            onSelectActiveLoadout?.(preset.id);
                          }}
                          title={`Switch to ${preset.name} (${preset.towerIds.length}/5)`}
                          className={`flex-1 rounded-lg py-0.5 text-[10px] font-black transition ${
                            isActive
                              ? 'bg-[#5b3f8c] text-white shadow-sm'
                              : 'text-[#5b4836] hover:bg-[#fbf2dd]'
                          }`}
                        >
                          L{idx + 1}
                        </button>
                      );
                    })
                  ) : (
                    <div
                      className="flex w-full items-center justify-center gap-1 py-0.5 text-[9px] font-extrabold uppercase tracking-wide text-[#6e5a44]"
                      title="Loadout is locked once the game starts"
                    >
                      <Lock className="h-2.5 w-2.5" />
                      <span>{activeLoadout?.name ?? 'Loadout'}</span>
                    </div>
                  )}
                </div>
              );
            })()}
            <div className="grid grid-rows-5 gap-2">
              {Array.from({ length: 5 }).map((_, slotIdx) => {
                const tower = unlockedTowers[slotIdx] ?? null;

                if (!tower) {
                  return (
                    <div
                      key={`empty-${slotIdx}`}
                      className="flex h-[90px] w-[90px] flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed border-[#c7b089] bg-[#e5d4b0]/70 text-[#8b7355]"
                    >
                      <PawPrint className="h-4 w-4 opacity-40" />
                      <span className="text-[10px] font-extrabold uppercase tracking-wider opacity-75">
                        Slot {slotIdx + 1}
                      </span>
                    </div>
                  );
                }

                const selected = placingTowerId === tower.id;
                const canAfford = engine.cash >= tower.price;
                const limit = tower.maxPlacements ?? 0;
                const placedCount = limit > 0 ? engine.getTowerPlacementCount(tower.id) : 0;
                const atLimit = limit > 0 && placedCount >= limit;
                const p0 = tower.phases[0];

                return (
                  <div key={tower.id} className="group relative">
                    {/* Hover Stat Popover (Pops out to the Right: Damage, Speed, Range) */}
                    <div className="pointer-events-none absolute left-full top-1/2 z-40 ml-3 w-[178px] -translate-x-1 -translate-y-1/2 opacity-0 transition-all duration-150 group-hover:translate-x-0 group-hover:opacity-100">
                      <div className="relative rounded-xl border-2 border-[#3d3047] bg-[#fbf2dd] p-2.5 shadow-[0_8px_20px_rgba(0,0,0,0.45)]">
                        {/* Left-Pointing Speech Triangle */}
                        <div className="absolute -left-[7px] top-1/2 h-3 w-3 -translate-y-1/2 rotate-45 border-b-2 border-l-2 border-[#3d3047] bg-[#fbf2dd]" />
                        <div className="mb-1.5 flex items-center justify-between border-b border-[#d6c29d] pb-1">
                          <span className="text-xs font-extrabold text-[#2b211c]">
                            {tower.name}
                          </span>
                          <span
                            className={`rounded-full px-1.5 py-0.5 text-[8px] font-black uppercase text-white ${
                              tower.unitType === 'hill' ? 'bg-[#7c3aed]' : 'bg-[#2f9e44]'
                            }`}
                          >
                            {tower.unitType === 'hill' ? 'Hill' : 'Ground'}
                          </span>
                        </div>
                        <div className="space-y-1 text-[11px] font-bold text-[#3b2f23]">
                          {p0.waveCash !== undefined ? (
                            <div className="flex items-center justify-between">
                              <span className="flex items-center gap-1 text-[#6e5a44]">
                                <PawCoinIcon className="h-3 w-3" />
                                Income
                              </span>
                              <span className="font-mono-num font-extrabold text-amber-700">
                                +${p0.waveCash}/wave
                              </span>
                            </div>
                          ) : (
                            <>
                              <div className="flex items-center justify-between">
                                <span className="flex items-center gap-1 text-[#6e5a44]">
                                  <Swords className="h-3 w-3 text-rose-500" />
                                  Damage
                                </span>
                                <span className="font-mono-num font-extrabold text-[#2b211c]">
                                  {p0.damage}
                                </span>
                              </div>
                              <div className="flex items-center justify-between">
                                <span className="flex items-center gap-1 text-[#6e5a44]">
                                  <Zap className="h-3 w-3 text-amber-500" />
                                  Speed
                                </span>
                                <span className="font-mono-num font-extrabold text-[#2b211c]">
                                  {p0.speed}/s
                                </span>
                              </div>
                              <div className="flex items-center justify-between">
                                <span className="flex items-center gap-1 text-[#6e5a44]">
                                  <Crosshair className="h-3 w-3 text-sky-600" />
                                  Range
                                </span>
                                <span className="font-mono-num font-extrabold text-[#2b211c]">
                                  {p0.range}
                                </span>
                              </div>
                            </>
                          )}
                          {limit > 0 && (
                            <div className="flex items-center justify-between border-t border-[#d6c29d] pt-1">
                              <span className="text-[#6e5a44]">Placed</span>
                              <span
                                className={`font-mono-num font-extrabold ${
                                  atLimit ? 'text-rose-600' : 'text-[#2b211c]'
                                }`}
                              >
                                {placedCount}/{limit}
                              </span>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* 1:1 Almanac Unit Card */}
                    <button
                      onClick={() => {
                        if (atLimit) {
                          showToast(`${tower.name} limit reached (${placedCount}/${limit})`, 'error');
                          return;
                        }
                        setSelectedTowerId(null);
                        setPlacingTowerId(selected ? null : tower.id);
                      }}
                      className={`relative flex h-[90px] w-[90px] flex-col items-center justify-between rounded-xl border-2 p-1.5 transition-all ${
                        selected
                          ? 'translate-x-1 border-[#5b3f8c] bg-[#fff8e7] shadow-[0_0_0_2px_rgba(91,63,140,0.45),0_8px_16px_rgba(0,0,0,0.3)]'
                          : 'border-[#c5ae86] bg-[#fbf2dd] shadow-[inset_0_1px_0_rgba(255,255,255,0.85),0_2px_4px_rgba(43,33,28,0.18)] hover:translate-x-0.5 hover:border-[#7a5a9e] hover:bg-[#fffaf0]'
                      } ${!canAfford || atLimit ? 'opacity-55' : ''}`}
                    >
                      {limit > 0 && (
                        <span
                          className={`font-mono-num absolute -right-1.5 -top-1.5 z-10 rounded-full border border-[#241c29] px-1.5 py-[1px] text-[8.5px] font-black leading-none text-white shadow ${
                            atLimit ? 'bg-rose-600' : 'bg-[#3d3047]'
                          }`}
                        >
                          {placedCount}/{limit}
                        </span>
                      )}
                      {/* Top Row: Name + Ground/Hill Pill */}
                      <div className="flex w-full items-center justify-between gap-0.5 px-0.5">
                        <span
                          className={`truncate font-extrabold text-[#2b211c] ${
                            tower.name.length > 8 ? 'text-[9px] tracking-tight' : 'text-[10px]'
                          }`}
                        >
                          {tower.name}
                        </span>
                        <span
                          className={`shrink-0 rounded px-1 py-0.5 text-[8px] font-black uppercase leading-none text-white ${
                            tower.unitType === 'hill' ? 'bg-[#7c3aed]' : 'bg-[#2f9e44]'
                          }`}
                        >
                          {tower.unitType === 'hill' ? 'H' : 'G'}
                        </span>
                      </div>

                      {/* Center: Crisp Cat Avatar */}
                      <div className="flex min-h-0 flex-1 items-center justify-center">
                        <CatAvatar towerId={tower.id} size={40} />
                      </div>

                      {/* Bottom Row: High-Visibility Golden Paw Price Pill */}
                      <div
                        className={`font-mono-num flex w-full items-center justify-center gap-1 rounded-lg border-[1.5px] py-0.5 text-xs font-black leading-none shadow-sm ${
                          canAfford
                            ? 'border-[#241c29] bg-gradient-to-b from-[#ffd45c] to-[#e59315] text-white drop-shadow-[0_1px_0_rgba(36,28,41,0.75)]'
                            : 'border-[#a69272] bg-[#d8c7a7] text-[#6b5a45]'
                        }`}
                      >
                        <PawCoinIcon className={`h-3.5 w-3.5 ${canAfford ? '' : 'opacity-50 grayscale'}`} />
                        {tower.price}
                      </div>
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Camera Zoom & Pan Controls (Bottom-Left of Canvas) */}
          <div className="absolute bottom-3 left-3 z-20 flex items-center gap-1 rounded-xl border border-zinc-700/80 bg-[#1f1927]/90 px-2 py-1 text-[11px] text-zinc-200 shadow-lg backdrop-blur-sm">
            <button
              onClick={() =>
                setCamera((prev) => {
                  const z = Math.max(0.65, Number((prev.zoom - 0.2).toFixed(2)));
                  return { zoom: z, ...clampPan(prev.x, prev.y, z) };
                })
              }
              className="rounded p-1 hover:bg-zinc-700/80"
              title="Zoom Out"
            >
              <ZoomOut className="h-3.5 w-3.5" />
            </button>
            <span className="font-mono-num min-w-[38px] text-center text-[10px] font-bold text-amber-300">
              {Math.round(camera.zoom * 100)}%
            </span>
            <button
              onClick={() =>
                setCamera((prev) => {
                  const z = Math.min(2.5, Number((prev.zoom + 0.2).toFixed(2)));
                  return { zoom: z, ...clampPan(prev.x, prev.y, z) };
                })
              }
              className="rounded p-1 hover:bg-zinc-700/80"
              title="Zoom In"
            >
              <ZoomIn className="h-3.5 w-3.5" />
            </button>
            <button
              onClick={() => setCamera({ x: 0, y: 0, zoom: 1 })}
              className="rounded p-1 hover:bg-zinc-700/80"
              title="Reset / Fit Map"
            >
              <Maximize2 className="h-3.5 w-3.5" />
            </button>
            <span className="ml-1 hidden items-center gap-1 border-l border-zinc-700 pl-2 text-[10px] text-zinc-400 sm:flex">
              <Move className="h-3 w-3" />
              Drag / WASD
            </span>
            <div className="ml-1 flex items-center gap-1 border-l border-zinc-700 pl-2">
              <button
                onClick={() => {
                  if (speedMult === 0) {
                    setSpeedMult(prePauseSpeed);
                  } else {
                    setPrePauseSpeed(speedMult);
                    setSpeedMult(0);
                  }
                }}
                className={`flex items-center justify-center rounded-md px-1.5 py-1 text-xs font-bold transition ${
                  speedMult === 0
                    ? 'bg-amber-600 text-white'
                    : 'bg-zinc-800 text-zinc-200 hover:bg-zinc-700'
                }`}
                title="Pause / Resume"
              >
                {speedMult === 0 ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
              </button>
              <div className="flex items-center gap-0.5 rounded-lg border border-zinc-700/80 bg-zinc-950/70 p-0.5">
                {SPEED_OPTIONS.map((sp) => {
                  const active = speedMult === sp;
                  const activeCls =
                    sp === 0
                      ? 'bg-amber-600 text-white'
                      : sp === 0.5
                        ? 'bg-teal-600 text-white'
                        : sp === 1
                          ? 'bg-zinc-200 text-zinc-950'
                          : sp === 1.5
                            ? 'bg-sky-600 text-white'
                            : sp === 2
                              ? 'bg-blue-600 text-white'
                              : sp === 3
                                ? 'bg-purple-600 text-white'
                                : 'bg-rose-600 text-white';
                  return (
                    <button
                      key={sp}
                      onClick={() => {
                        if (sp === 0) {
                          if (speedMult !== 0) setPrePauseSpeed(speedMult);
                          setSpeedMult(0);
                        } else {
                          setPrePauseSpeed(sp);
                          setSpeedMult(sp);
                        }
                      }}
                      className={`font-mono-num rounded px-1.5 py-0.5 text-[10px] font-extrabold transition ${
                        active ? activeCls : 'text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100'
                      }`}
                      title={sp === 0 ? 'Pause (0x)' : `Set speed to ${sp}x`}
                    >
                      x{sp}
                    </button>
                  );
                })}
              </div>
              <label className="ml-1 flex cursor-pointer items-center gap-1.5 border-l border-zinc-700 pl-2 text-[11px] font-bold text-zinc-200">
                <input
                  type="checkbox"
                  checked={autoWave}
                  onChange={(e) => {
                    const enabled = e.target.checked;
                    setAutoWave(enabled);
                    engine.autoWave = enabled;
                    if (!enabled) engine.nextWaveCountdownSec = 0;
                  }}
                  className="accent-emerald-500"
                />
                Auto-Wave
              </label>
            </div>
          </div>

          {/* 5s Timer + Start/Skip Wave Button + Base HP Bar (Bottom-Center of Battlefield) */}
          <div className="pointer-events-none absolute bottom-3 left-1/2 z-20 flex -translate-x-1/2 flex-col items-center gap-2">
            <div className="pointer-events-auto flex flex-col items-center gap-1.5">
              {engine.victoryCountdownSec > 0 && engine.status === 'playing' ? (
                <div className="pointer-events-none flex w-56 flex-col items-center gap-1.5 rounded-xl border-2 border-amber-400/70 bg-black/75 px-4 py-2 shadow-[0_8px_24px_rgba(0,0,0,0.65)] backdrop-blur-sm">
                  <span className="font-pixel text-xs tracking-wide text-amber-300 [text-shadow:0_1.5px_2px_rgba(0,0,0,0.95)]">
                    VICTORY IN {Math.ceil(engine.victoryCountdownSec)}S
                  </span>
                  <div className="h-2 w-full overflow-hidden rounded-full border border-black/80 bg-zinc-900">
                    <div
                      className="h-full rounded-full bg-amber-400 transition-all duration-100"
                      style={{
                        width: `${Math.max(0, Math.min(100, (engine.victoryCountdownSec / 5) * 100))}%`,
                      }}
                    />
                  </div>
                </div>
              ) : (
                <>
                  {!engine.waveActive && engine.nextWaveCountdownSec > 0 && engine.status === 'playing' && (
                    <div className="pointer-events-none flex w-48 flex-col items-center gap-1">
                      <span className="font-mono-num text-[11px] font-black text-amber-300 [text-shadow:0_1.5px_2px_rgba(0,0,0,0.95),0_0_4px_rgba(0,0,0,0.85)]">
                        Next wave in {Math.ceil(engine.nextWaveCountdownSec)}s
                      </span>
                      <div className="h-1.5 w-full overflow-hidden rounded-full border border-black/75 bg-black/45 shadow">
                        <div
                          className="h-full rounded-full bg-yellow-400 transition-all duration-100"
                          style={{
                            width: `${Math.max(0, Math.min(100, (engine.nextWaveCountdownSec / 5) * 100))}%`,
                          }}
                        />
                      </div>
                    </div>
                  )}

                  {engine.canSkipWave() ? (
                    <button
                      onClick={() => {
                        engine.skipWave();
                        setHudTick((v) => v + 1);
                      }}
                      className="pixel-btn ui-btn-gold flex items-center gap-2 px-7 py-2.5 text-sm font-black tracking-wide shadow-[0_8px_20px_rgba(0,0,0,0.6)]"
                      title="Skip ahead to the next wave and claim 60% of this wave's Paws clear reward"
                    >
                      <FastForward className="h-5 w-5" />
                      SKIP WAVE (60%)
                    </button>
                  ) : (
                    <button
                      disabled={engine.waveActive || engine.status !== 'playing'}
                      onClick={() => {
                        engine.startNextWave();
                        setHudTick((v) => v + 1);
                      }}
                      className="pixel-btn ui-btn-green flex items-center gap-2 px-8 py-2.5 text-sm font-black tracking-wide shadow-[0_8px_20px_rgba(0,0,0,0.6)]"
                    >
                      <Swords className="h-5 w-5" />
                      {engine.waveActive ? 'WAVE IN PROGRESS' : 'START WAVE'}
                    </button>
                  )}
                </>
              )}
            </div>

            <div className="ui-hp-frame relative flex h-10 min-w-[268px] items-center overflow-hidden px-4 shadow-[0_6px_18px_rgba(0,0,0,0.5)]">
              <div
                className={`absolute inset-y-0 left-0 transition-all duration-200 ${
                  engine.godMode
                    ? 'bg-gradient-to-b from-[#fcd34d] to-[#d97706]'
                    : 'bg-gradient-to-b from-[#82c65b] to-[#4e8f2f]'
                }`}
                style={{
                  width: `${
                    engine.godMode
                      ? 100
                      : Math.max(0, Math.min(100, (engine.baseHp / engine.maxBaseHp) * 100))
                  }%`,
                }}
              />
              <div className="relative z-10 flex w-full items-center justify-between gap-3 text-sm font-black text-white drop-shadow-[0_1.5px_0_rgba(0,0,0,0.7)]">
                <span className="flex items-center gap-1.5">
                  <Heart className="h-4 w-4 fill-white text-white" />
                  <span className="text-[11px] uppercase tracking-wider opacity-90">Cat Base</span>
                </span>
                <span className="font-mono-num">
                  {engine.godMode ? 'GOD MODE' : `${engine.baseHp} / ${engine.maxBaseHp} HP`}
                </span>
              </div>
            </div>
          </div>

          {/* Top-Center Active Miniboss & Main Boss HP Bars */}
          {(() => {
            const activeBosses = engine.enemies
              .map((en) => ({ en, cfg: engine.enemyConfigs.get(en.configId) }))
              .filter(
                (item): item is { en: (typeof engine.enemies)[number]; cfg: EnemyConfig } =>
                  Boolean(
                    item.cfg &&
                      (item.cfg.bossTier === 'miniboss' ||
                        item.cfg.bossTier === 'boss' ||
                        item.cfg.trait === 'boss')
                  )
              );
            if (activeBosses.length === 0) return null;
            return (
              <div className="pointer-events-none absolute left-1/2 top-2.5 z-30 flex w-full max-w-[300px] -translate-x-1/2 flex-col gap-1.5 px-2">
                {activeBosses.map(({ en, cfg }) => {
                  const isMainBoss = cfg.bossTier === 'boss' || cfg.bossTier !== 'miniboss';
                  const hpPct = Math.max(0, Math.min(100, (en.hp / Math.max(1, en.maxHp)) * 100));
                  const shieldPct =
                    en.maxShieldHp > 0
                      ? Math.max(0, Math.min(100, (en.shieldHp / en.maxShieldHp) * 100))
                      : 0;
                  const hasActiveShield = en.maxShieldHp > 0 && en.shieldHp > 0;
                  return (
                    <div
                      key={en.id}
                      className={`rounded-xl border-2 px-2.5 py-1.5 backdrop-blur-sm ${
                        isMainBoss
                          ? 'border-[#3a161e] bg-[#240e14]/90 shadow-[0_6px_18px_rgba(0,0,0,0.6),0_0_12px_rgba(239,68,68,0.22)]'
                          : 'border-[#2c1e3d] bg-[#1e152b]/90 shadow-[0_6px_16px_rgba(0,0,0,0.58),0_0_10px_rgba(168,85,247,0.2)]'
                      }`}
                    >
                      <div className="mb-1 flex items-center justify-between gap-1.5">
                        <div className="flex min-w-0 items-center gap-1.5">
                          <span
                            className={`inline-flex shrink-0 items-center gap-0.5 rounded-full px-1.5 py-[1px] text-[8px] font-black uppercase tracking-wider text-white ${
                              isMainBoss
                                ? 'bg-gradient-to-b from-[#ef4444] to-[#991b1b]'
                                : 'bg-gradient-to-b from-[#a855f7] to-[#6b21a8]'
                            }`}
                          >
                            {isMainBoss ? (
                              <Crown className="h-2.5 w-2.5 text-amber-200" />
                            ) : (
                              <Skull className="h-2.5 w-2.5 text-fuchsia-100" />
                            )}
                            {isMainBoss ? 'BOSS' : 'MINIBOSS'}
                          </span>
                          <span className="truncate text-[11px] font-extrabold text-white drop-shadow-[0_1px_1px_rgba(0,0,0,0.9)]">
                            {cfg.name}
                          </span>
                        </div>
                        <span
                          className={`font-mono-num shrink-0 text-[10px] font-black ${
                            isMainBoss ? 'text-amber-200' : 'text-fuchsia-200'
                          }`}
                        >
                          {Math.round(hpPct)}%
                        </span>
                      </div>

                      {/* Compact HP Bar */}
                      <div className="relative h-3.5 w-full overflow-hidden rounded-full border border-black/80 bg-[#120c18]">
                        <div
                          className={`h-full transition-all duration-150 ${
                            isMainBoss
                              ? 'bg-gradient-to-r from-[#b91c1c] via-[#ef4444] to-[#f59e0b]'
                              : 'bg-gradient-to-r from-[#7e22ce] via-[#c026d3] to-[#f472b6]'
                          }`}
                          style={{ width: `${hpPct}%` }}
                        />
                        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                          <span className="font-mono-num text-[9.5px] font-black leading-none text-white drop-shadow-[0_1px_1px_rgba(0,0,0,0.95)]">
                            {Math.ceil(en.hp).toLocaleString()} / {en.maxHp.toLocaleString()}
                          </span>
                        </div>
                      </div>

                      {/* Thin Shield Sub-Bar (when active) */}
                      {hasActiveShield && (
                        <div className="mt-1 flex items-center gap-1">
                          <Shield className="h-2.5 w-2.5 shrink-0 text-cyan-300" />
                          <div className="relative h-1.5 flex-1 overflow-hidden rounded-full bg-[#0d1924]">
                            <div
                              className="h-full bg-gradient-to-r from-sky-500 to-cyan-200 transition-all duration-150"
                              style={{ width: `${shieldPct}%` }}
                            />
                          </div>
                          <span className="font-mono-num shrink-0 text-[9px] font-extrabold text-cyan-200">
                            +{Math.ceil(en.shieldHp).toLocaleString()}
                          </span>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            );
          })()}

          {/* Compact Cursor Hover Tooltip for Enemies (Name + Live HP/Shield Bar & Value) */}
          {hoverCursor && !isPanning && (() => {
            let bestEnemy: (typeof engine.enemies)[number] | null = null;
            let bestCfg: EnemyConfig | null = null;
            let bestDist = 0.72;
            for (const en of engine.enemies) {
              const cfg = engine.enemyConfigs.get(en.configId);
              if (!cfg) continue;
              const hitRadius = cfg.trait === 'boss' ? 1.05 : 0.72;
              const d = Math.hypot(en.x - hoverCursor.wx, en.y - hoverCursor.wy);
              if (d <= hitRadius && d < bestDist) {
                bestDist = d;
                bestEnemy = en;
                bestCfg = cfg;
              }
            }
            if (!bestEnemy || !bestCfg) return null;

            const hpPct = Math.max(0, Math.min(100, (bestEnemy.hp / Math.max(1, bestEnemy.maxHp)) * 100));
            const shieldPct =
              bestEnemy.maxShieldHp > 0
                ? Math.max(0, Math.min(100, (bestEnemy.shieldHp / bestEnemy.maxShieldHp) * 100))
                : 0;
            const flipDown = hoverCursor.sy < 72;

            return (
              <div
                style={{
                  left: Math.max(66, Math.min(stageSize.w - 66, hoverCursor.sx)),
                  top: flipDown ? hoverCursor.sy + 16 : hoverCursor.sy - 12,
                  transform: flipDown ? 'translate(-50%, 0)' : 'translate(-50%, -100%)',
                }}
                className="pointer-events-none absolute z-40 flex w-[124px] flex-col items-center gap-0.5"
              >
                {/* Optional modifier tags (Bloated / Armored / Blessed / Hidden / Rush / Tiny) */}
                {bestEnemy.modifiers.length > 0 && (
                  <div className="flex flex-wrap items-center justify-center gap-1">
                    {bestEnemy.modifiers.map((mod) => (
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

                {/* Clean floating enemy name (no box container) */}
                <span className="max-w-full truncate text-[11px] font-black leading-tight text-white [text-shadow:0_1.5px_2px_rgba(0,0,0,0.95),0_0_4px_rgba(0,0,0,0.85)]">
                  {bestCfg.name}
                </span>

                {/* Simple slim HP Bar with exact value */}
                <div className="relative h-3 w-full overflow-hidden rounded-full border border-black/85 bg-zinc-950/90 shadow-[0_2px_4px_rgba(0,0,0,0.65)]">
                  <div
                    className="h-full bg-emerald-500 transition-all duration-75"
                    style={{ width: `${hpPct}%` }}
                  />
                  <div className="absolute inset-0 flex items-center justify-center">
                    <span className="font-mono-num text-[8.5px] font-black leading-none text-white [text-shadow:0_1px_1.5px_rgba(0,0,0,0.95)]">
                      {Math.ceil(bestEnemy.hp).toLocaleString()} / {bestEnemy.maxHp.toLocaleString()}
                    </span>
                  </div>
                </div>

                {/* Thin cyan Shield Bar underneath (when active) */}
                {bestEnemy.maxShieldHp > 0 && bestEnemy.shieldHp > 0 && (
                  <div className="relative h-1.5 w-full overflow-hidden rounded-full border border-black/80 bg-zinc-950/90">
                    <div
                      className="h-full bg-gradient-to-r from-sky-500 to-cyan-200 transition-all duration-75"
                      style={{ width: `${shieldPct}%` }}
                    />
                  </div>
                )}
              </div>
            );
          })()}

          {/* Front-of-Screen Wave Clear / Complete Reward Banner */}
          {engine.waveBanner && (
            <div className="pointer-events-none absolute left-1/2 top-5 z-30 -translate-x-1/2">
              <div className="rounded-2xl border-[3px] border-[#3d3047] bg-[#efe1c1]/95 px-6 py-3 text-center shadow-[0_14px_34px_rgba(0,0,0,0.55),inset_0_2px_0_rgba(255,252,240,0.85)] backdrop-blur-sm">
                <div className="font-pixel text-base tracking-wide text-[#2b211c]">
                  {engine.waveBanner.title}
                </div>
                <div className="mt-1.5 flex items-center justify-center gap-3">
                  <span className="font-mono-num inline-flex items-center gap-1.5 rounded-full border-2 border-[#241c29] bg-gradient-to-b from-[#ffd45c] to-[#e59315] px-3.5 py-1 text-sm font-black text-white drop-shadow-[0_1px_0_rgba(36,28,41,0.75)]">
                    <PawCoinIcon className="h-4 w-4" />+
                    {engine.waveBanner.pawsReward} PAWS
                  </span>
                  <span className="font-mono-num inline-flex items-center gap-1 rounded-full border-2 border-[#241c29] bg-[#4b3e54] px-3 py-1 text-xs font-extrabold text-sky-200">
                    <FishGemIcon className="h-4 w-4" />+{engine.waveBanner.fishReward}
                  </span>
                </div>
                <div className="mt-1.5 text-[11px] font-bold text-[#6e5a44]">
                  {!engine.waveActive && engine.autoWave && engine.nextWaveCountdownSec > 0
                    ? `Next wave starting in ${Math.ceil(engine.nextWaveCountdownSec)}s...`
                    : engine.waveBanner.subtitle}
                </div>
              </div>
            </div>
          )}

          {/* Pointer Line from Held Skill Keycap to Targeted Cat */}
          {skillPointerLine && (
            <svg
              className="pointer-events-none absolute inset-0 z-30 h-full w-full overflow-visible"
              aria-hidden="true"
            >
              <line
                x1={skillPointerLine.x1}
                y1={skillPointerLine.y1}
                x2={skillPointerLine.x2}
                y2={skillPointerLine.y2}
                stroke="#18181b"
                strokeWidth="4.5"
                strokeDasharray="6 4"
                strokeLinecap="round"
                strokeOpacity="0.65"
              />
              <line
                x1={skillPointerLine.x1}
                y1={skillPointerLine.y1}
                x2={skillPointerLine.x2}
                y2={skillPointerLine.y2}
                stroke={skillPointerLine.isReady ? '#e4e4e7' : '#a1a1aa'}
                strokeWidth="2.2"
                strokeDasharray="6 4"
                strokeLinecap="round"
              />
              <circle
                cx={skillPointerLine.x2}
                cy={skillPointerLine.y2}
                r="22"
                fill="none"
                stroke={skillPointerLine.isReady ? '#e4e4e7' : '#a1a1aa'}
                strokeWidth="2.2"
                strokeDasharray="5 3"
              />
              <circle
                cx={skillPointerLine.x2}
                cy={skillPointerLine.y2}
                r="4"
                fill={skillPointerLine.isReady ? '#f4f4f5' : '#d4d4d8'}
                stroke="#18181b"
                strokeWidth="1.5"
              />
              <circle
                cx={skillPointerLine.x1}
                cy={skillPointerLine.y1}
                r="3.5"
                fill={skillPointerLine.isReady ? '#f4f4f5' : '#d4d4d8'}
                stroke="#18181b"
                strokeWidth="1.5"
              />
            </svg>
          )}

          {/* Right-Side Stacked Cat Skill Boxes (up to 5 slots: E, F, R, T, G; hidden when empty) */}
          {skillSlots.length > 0 && engine.status === 'playing' && (
            <div className="pointer-events-none absolute right-4 top-1/2 z-30 flex -translate-y-1/2 flex-col items-end gap-2">
              {skillSlots.map((slot) => {
                const readyCount = slot.readyTowers.length;
                const totalCount = slot.towers.length;
                const allCooling = readyCount === 0;
                const isHeld = heldSkill?.groupKey === slot.groupKey;
                const cdPct =
                  slot.minCooldownRemaining > 0 && slot.abilityCooldown > 0
                    ? Math.min(100, (slot.minCooldownRemaining / slot.abilityCooldown) * 100)
                    : 0;

                return (
                  <div key={slot.groupKey} className="flex items-center gap-2">
                    {/* Outside Left Hotkey Indicator (pointer line anchors here) */}
                    <div
                      ref={(el) => {
                        skillBoxRefs.current[slot.groupKey] = el;
                      }}
                      className={`pointer-events-none flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border-2 text-xs font-black shadow-[0_4px_10px_rgba(0,0,0,0.55)] transition-colors ${
                        allCooling
                          ? 'border-zinc-600 bg-zinc-800 text-zinc-400'
                          : isHeld
                            ? 'border-zinc-200 bg-zinc-600 text-white'
                            : 'border-[#241c29] bg-amber-400 text-[#241c29]'
                      }`}
                    >
                      {slot.hotkey}
                    </div>

                    {/* Solid Square Ability Box */}
                    <button
                      disabled={allCooling}
                      onClick={() => {
                        const target = slot.readyTowers[0];
                        if (!target) return;
                        engine.triggerAbility(target.id);
                        setHudTick((v) => v + 1);
                      }}
                      title={`${slot.towerName} — ${slot.abilityName}${
                        slot.abilityDescription ? `: ${slot.abilityDescription}` : ''
                      }\nPress [${slot.hotkey}] to cast · Hold [${slot.hotkey}] + Arrow keys to pick cat`}
                      className={`pointer-events-auto relative flex h-[68px] w-[68px] flex-col items-center justify-center overflow-visible rounded-xl border-2 p-1 shadow-[0_8px_20px_rgba(0,0,0,0.65)] transition-all ${
                        allCooling
                          ? 'cursor-not-allowed border-zinc-600 bg-zinc-800'
                          : isHeld
                            ? 'scale-105 border-zinc-200 bg-[#2d2438] ring-2 ring-zinc-300/60'
                            : 'border-amber-400 bg-[#231d2b] hover:border-amber-300 hover:bg-[#2d2438]'
                      }`}
                    >
                      {/* Inner clipped layer for cooldown sweep fill */}
                      <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-[10px]">
                        {cdPct > 0 && (
                          <div
                            className="absolute inset-x-0 bottom-0 bg-zinc-950/75 transition-all duration-100"
                            style={{ height: `${cdPct}%` }}
                          />
                        )}
                      </div>

                      {/* Upper-Right Corner Charge Count Badge */}
                      <div
                        className={`font-mono-num absolute -right-1.5 -top-1.5 z-20 flex h-5 min-w-[20px] items-center justify-center rounded-full border-2 px-1 text-[10px] font-black shadow ${
                          allCooling
                            ? 'border-zinc-500 bg-zinc-700 text-zinc-300'
                            : 'border-[#241c29] bg-emerald-500 text-white'
                        }`}
                        title={`${readyCount} of ${totalCount} ready`}
                      >
                        {readyCount}
                      </div>

                      {/* Center Skill Icon (falls back to Cat Avatar for custom units) */}
                      <div
                        className={`relative z-10 flex h-[38px] w-[38px] items-center justify-center ${
                          allCooling ? 'opacity-40 grayscale' : ''
                        }`}
                      >
                        {(() => {
                          const iconUrl = getSkillIconUrl(slot.towerConfigId);
                          return iconUrl ? (
                            <img
                              src={iconUrl}
                              alt={slot.abilityName}
                              className="h-9 w-9 object-contain drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)]"
                            />
                          ) : (
                            <CatAvatar
                              towerId={slot.towerConfigId}
                              phase={slot.samplePhase}
                              size={34}
                            />
                          );
                        })()}
                      </div>

                      {/* Bottom Status / Cooldown */}
                      <div className="font-mono-num relative z-10 mt-0.5 flex items-center justify-center text-[9px] font-black leading-none">
                        {allCooling ? (
                          <span className="text-zinc-300">
                            {slot.minCooldownRemaining.toFixed(1)}s
                          </span>
                        ) : (
                          <span className="text-zinc-100">Ready</span>
                        )}
                      </div>
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {/* Action Feedback Toast (e.g. Not Enough Paws when pressing E) */}
          {actionToast && (
            <div className="pointer-events-none absolute bottom-16 left-1/2 z-40 -translate-x-1/2">
              <div
                className={`flex items-center gap-2 rounded-full border-2 px-4 py-1.5 text-xs font-extrabold shadow-xl ${
                  actionToast.tone === 'error'
                    ? 'border-[#241c29] bg-[#c94141] text-white'
                    : 'border-[#3d3047] bg-[#fbf2dd] text-[#2b211c]'
                }`}
              >
                <PawPrint className="h-3.5 w-3.5" />
                {actionToast.text}
              </div>
            </div>
          )}

          {/* Bold Floating Paw Balance Badge (Upper Right of Canvas) */}
          <canvas
            ref={pawOverlayCanvasRef}
            className="pointer-events-none absolute inset-0 z-[19] h-full w-full"
            aria-hidden="true"
          />
          <style>{`
            @keyframes pawGainPop {
              0% { transform: translateY(0) scale(1); }
              38% { transform: translateY(-7px) scale(1.09); }
              72% { transform: translateY(1.5px) scale(0.98); }
              100% { transform: translateY(0) scale(1); }
            }
            @keyframes pawFloatDelta {
              0% { opacity: 0; transform: translateY(6px) scale(0.88); }
              22% { opacity: 1; transform: translateY(0) scale(1); }
              100% { opacity: 0; transform: translateY(-16px) scale(0.96); }
            }
          `}</style>
          <div className="pointer-events-none absolute right-4 top-4 z-20 flex flex-col items-end">
            <div
              key={pawPopKey}
              style={
                pawPopKey > 0
                  ? { animation: 'pawGainPop 320ms cubic-bezier(0.22, 1, 0.36, 1)' }
                  : undefined
              }
              className="flex items-center gap-2.5 rounded-full border-[3px] border-[#241c29] bg-gradient-to-b from-[#ffcf56] via-[#f59e0b] to-[#d97706] px-4 py-1.5 shadow-[0_6px_16px_rgba(0,0,0,0.5),inset_0_2px_0_rgba(255,255,255,0.55)]"
              title="Paws — Temporary match currency for deploying & upgrading cats"
            >
              <div
                ref={pawBadgeIconRef}
                className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-[#241c29] bg-[#fff5d6] shadow-inner"
              >
                <PawCoinIcon className="h-6 w-6" />
              </div>
              <div className="flex flex-col leading-none">
                <span className="text-[9px] font-black uppercase tracking-widest text-[#522706]">
                  Paws
                </span>
                <span className="font-mono-num text-xl font-black text-white drop-shadow-[0_2px_0_rgba(36,28,41,0.85)]">
                  {displayCash}
                </span>
              </div>
            </div>
            {pawDelta && (
              <span
                key={`delta-${pawDelta.id}`}
                style={{ animation: 'pawFloatDelta 650ms ease-out forwards' }}
                className="font-mono-num mt-1 mr-2 text-xs font-black text-amber-300 [text-shadow:0_2px_3px_rgba(0,0,0,0.95)]"
              >
                +{pawDelta.amount}
              </span>
            )}
          </div>

          {/* SVG Connector Line Pointing from Floating Upgrade Modal to Selected Tower */}
          {selectedTower && pointerLine && (
            <svg className="pointer-events-none absolute inset-0 z-20 h-full w-full overflow-visible">
              {/* Soft subtle backing for contrast over grass */}
              <line
                x1={pointerLine.x1}
                y1={pointerLine.y1}
                x2={pointerLine.x2}
                y2={pointerLine.y2}
                stroke="rgba(24, 18, 30, 0.45)"
                strokeWidth="2.8"
                strokeLinecap="round"
              />
              {/* Thin light-gray dashed pointer line */}
              <line
                x1={pointerLine.x1}
                y1={pointerLine.y1}
                x2={pointerLine.x2}
                y2={pointerLine.y2}
                stroke="#d4d4d8"
                strokeWidth="1.25"
                strokeDasharray="5 4"
                strokeLinecap="round"
              />
              {/* Small light-gray target dot on selected tower */}
              <circle
                cx={pointerLine.x2}
                cy={pointerLine.y2}
                r="3.5"
                fill="#e4e4e7"
                stroke="#27272a"
                strokeWidth="1.5"
              />
              {/* Small light-gray anchor dot on modal edge */}
              <circle
                cx={pointerLine.x1}
                cy={pointerLine.y1}
                r="3"
                fill="#e4e4e7"
                stroke="#27272a"
                strokeWidth="1.5"
              />
            </svg>
          )}

          {/* Difficulty Statue in Bottom-Right Corner (hidden while tower inspector is open) */}
          {!selectedTower && engine.status === 'playing' && (
            <div
              className="pointer-events-none absolute bottom-3 right-4 z-10 flex flex-col items-center"
              title={`${gamemode.name} Mode`}
            >
              <style>{`
                @keyframes hudStatueFloat {
                  0%, 100% { transform: translateY(0px); }
                  50% { transform: translateY(-6px); }
                }
              `}</style>
              <div className="relative flex h-24 w-24 items-center justify-center sm:h-28 sm:w-28">
                <div
                  className="pointer-events-none absolute h-20 w-20 rounded-full blur-2xl"
                  style={{ backgroundColor: getModeVisual(gamemode).glowColor }}
                />
                <div className="pointer-events-none absolute inset-0 z-20">
                  <ModeParticlesOverlay mode={gamemode} />
                </div>
                <img
                  src={getModeStatueUrl(gamemode)}
                  alt={gamemode.name}
                  className="relative z-10 h-20 w-20 object-contain drop-shadow-[0_8px_14px_rgba(0,0,0,0.65)] sm:h-24 sm:w-24"
                  style={{ animation: 'hudStatueFloat 3s ease-in-out infinite' }}
                />
              </div>
            </div>
          )}

          {/* Compact Floating Upgrade Modal (Bottom-Right Corner) */}
          {selectedTower && selectedTowerCfg && selectedPhaseStats && (
            <div
              ref={modalRef}
              className="absolute bottom-4 right-4 z-30 w-[274px] rounded-2xl border-[1.5px] border-zinc-300/75 bg-[#231d2b]/95 p-3 shadow-[0_12px_32px_rgba(0,0,0,0.65)] backdrop-blur-md"
            >
              {/* Header */}
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2">
                  <CatAvatar
                    towerId={selectedTowerCfg.id}
                    phase={selectedTower.phase}
                    size={40}
                  />
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <h3 className="font-pixel truncate text-sm text-amber-300">
                        {selectedTowerCfg.name}
                      </h3>
                      <span className="rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] font-bold text-amber-300">
                        LVL {selectedTower.phase}/{maxPhase}
                      </span>
                    </div>
                    {selectedPhaseStats.phaseName && (
                      <div className="truncate text-[11px] text-zinc-400">
                        {selectedPhaseStats.phaseName}
                      </div>
                    )}
                  </div>
                </div>
                <button
                  onClick={() => setSelectedTowerId(null)}
                  className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border border-zinc-700 bg-zinc-800/80 text-zinc-400 hover:border-zinc-500 hover:text-white"
                  title="Close (Esc)"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>

              {/* Phase Pips */}
              <div
                className="mt-2 grid gap-1"
                style={{
                  gridTemplateColumns: `repeat(${selectedTowerCfg.phases.length}, minmax(0, 1fr))`,
                }}
              >
                {selectedTowerCfg.phases.map((p) => (
                  <div
                    key={p.phase}
                    className={`h-1.5 rounded-full ${
                      p.phase <= selectedTower.phase ? 'bg-amber-400' : 'bg-zinc-800'
                    }`}
                  />
                ))}
              </div>

              {/* Compact Stats Grid */}
              {selectedPhaseStats.waveCash !== undefined ? (
                <div className="mt-2.5 grid grid-cols-1 gap-1.5 rounded-xl bg-black/35 p-2 text-[11px]">
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-zinc-400">INCOME / WAVE</span>
                    <span className="font-mono-num font-bold text-amber-300">
                      +${selectedPhaseStats.waveCash}
                      {nextPhaseStats?.waveCash !== undefined && (
                        <span className="text-emerald-400">→+${nextPhaseStats.waveCash}</span>
                      )}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-1 border-t border-zinc-800/80 pt-1.5 text-[10px]">
                    <span className="text-zinc-400">Total Paws Earned</span>
                    <span className="font-mono-num font-bold text-amber-300">
                      +${selectedTower.cashGenerated.toLocaleString()}
                    </span>
                  </div>
                </div>
              ) : (
                <div className="mt-2.5 grid grid-cols-2 gap-1.5 rounded-xl bg-black/35 p-2 text-[11px]">
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-zinc-400">DMG</span>
                    <span className="font-mono-num font-bold text-zinc-100">
                      {selectedPhaseStats.damage}
                      {nextPhaseStats && (
                        <span className="text-emerald-400">→{nextPhaseStats.damage}</span>
                      )}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-zinc-400">SPD</span>
                    <span className="font-mono-num font-bold text-zinc-100">
                      {selectedPhaseStats.speed}
                      {nextPhaseStats && (
                        <span className="text-emerald-400">→{nextPhaseStats.speed}</span>
                      )}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-zinc-400">RNG</span>
                    <span className="font-mono-num font-bold text-zinc-100">
                      {selectedPhaseStats.range}
                      {nextPhaseStats && (
                        <span className="text-emerald-400">→{nextPhaseStats.range}</span>
                      )}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-zinc-400">DPS</span>
                    <span className="font-mono-num font-bold text-amber-300">
                      {(selectedPhaseStats.damage * selectedPhaseStats.speed).toFixed(1)}
                      {nextPhaseStats && (
                        <span className="text-emerald-400">
                          →{(nextPhaseStats.damage * nextPhaseStats.speed).toFixed(1)}
                        </span>
                      )}
                    </span>
                  </div>
                  {(selectedPhaseStats.canSeeHidden || nextPhaseStats?.canSeeHidden) && (
                    <div className="col-span-2 flex items-center justify-between border-t border-zinc-800/80 pt-1.5 text-[10px]">
                      <span className="text-zinc-400">
                        {selectedPhaseStats.canSeeHidden ? 'Passive' : 'Next Unlock'}
                      </span>
                      <span className="font-bold text-emerald-400">
                        {selectedPhaseStats.canSeeHidden
                          ? 'Hidden Detection Active'
                          : '+ Hidden Detection'}
                      </span>
                    </div>
                  )}
                  <div className="col-span-2 flex items-center justify-between border-t border-zinc-800/80 pt-1.5 text-[10px]">
                    <span className="text-zinc-400">Total Damage Dealt</span>
                    <span className="font-mono-num font-bold text-amber-300">
                      {selectedTower.damageDealt.toLocaleString()}
                    </span>
                  </div>
                </div>
              )}

              {/* Target Priority (hidden for passive economy towers) */}
              {selectedPhaseStats.waveCash === undefined && (
                <div className="mt-2 grid grid-cols-3 gap-1">
                  {(
                    [
                      { id: 'first', label: 'First' },
                      { id: 'last', label: 'Last' },
                      { id: 'strongest', label: 'Strong' },
                      { id: 'weakest', label: 'Weak' },
                      { id: 'closest', label: 'Close' },
                      { id: 'farthest', label: 'Farthest' },
                      { id: 'random', label: 'Random' },
                    ] as { id: TargetMode; label: string }[]
                  ).map((m) => (
                    <button
                      key={m.id}
                      onClick={() => {
                        selectedTower.targetMode = m.id;
                        setHudTick((v) => v + 1);
                      }}
                      className={`rounded-md border px-1 py-1 text-[9px] font-bold uppercase transition ${
                        m.id === 'random' ? 'col-span-3 ' : ''
                      }${
                        selectedTower.targetMode === m.id
                          ? 'border-sky-400 bg-sky-500/25 text-sky-200'
                          : 'border-zinc-700/80 bg-zinc-900/90 text-zinc-400 hover:text-zinc-200'
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
              )}

              {/* Ability */}
              {selectedPhaseStats.abilityName && (
                <button
                  disabled={selectedTower.abilityCooldownRemaining > 0}
                  onClick={() => {
                    engine.triggerAbility(selectedTower.id);
                    setHudTick((v) => v + 1);
                  }}
                  title={selectedPhaseStats.abilityDescription}
                  className="pixel-btn mt-2 flex w-full items-center justify-center gap-1.5 bg-purple-600 py-1.5 text-[11px] text-white"
                >
                  {(() => {
                    const iconUrl = getSkillIconUrl(selectedTowerCfg.id);
                    return iconUrl ? (
                      <img
                        src={iconUrl}
                        alt={selectedPhaseStats.abilityName}
                        className="h-4 w-4 object-contain drop-shadow"
                      />
                    ) : (
                      <Sparkles className="h-3.5 w-3.5" />
                    );
                  })()}
                  {selectedTower.abilityCooldownRemaining > 0
                    ? `${selectedPhaseStats.abilityName} (${selectedTower.abilityCooldownRemaining.toFixed(1)}s)`
                    : selectedPhaseStats.abilityName.toUpperCase()}
                </button>
              )}

              {/* Upgrade & Sell Row */}
              <div className="mt-2.5 flex items-center gap-1.5">
                {nextPhaseStats ? (
                  <button
                    onClick={() => {
                      if (engine.cash < nextPhaseStats.upgradeCost) {
                        soundFX.play('error');
                        showToast(
                          `Not enough Paws! Need ${nextPhaseStats.upgradeCost - engine.cash} more (${nextPhaseStats.upgradeCost} total).`,
                          'error'
                        );
                        return;
                      }
                      engine.upgradeTower(selectedTower.id);
                      setHudTick((v) => v + 1);
                    }}
                    className={`pixel-btn ui-btn-green flex flex-1 items-center justify-center gap-1 py-2 text-[11px] ${
                      engine.cash < nextPhaseStats.upgradeCost ? 'opacity-60' : ''
                    }`}
                    title="Upgrade selected unit (Shortcut: E)"
                  >
                    <TrendingUp className="h-3.5 w-3.5" />
                    UPGRADE ({nextPhaseStats.upgradeCost})
                    <span className="ml-0.5 rounded bg-black/25 px-1 text-[9px] font-bold">E</span>
                  </button>
                ) : (
                  <div className="flex-1 rounded-full border-2 border-amber-400/50 bg-amber-500/15 py-1.5 text-center font-pixel text-[10px] text-amber-300">
                    MAX LEVEL
                  </div>
                )}

                <button
                  onClick={() => {
                    engine.sellTower(selectedTower.id);
                    setSelectedTowerId(null);
                    setHudTick((v) => v + 1);
                  }}
                  title={`Sell for +${Math.floor(selectedTower.totalInvested * 0.7)} Paws (Shortcut: X)`}
                  className="pixel-btn ui-btn-red flex items-center justify-center gap-1 px-2.5 py-2 text-[11px]"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  +{Math.floor(selectedTower.totalInvested * 0.7)}
                  <span className="rounded bg-black/25 px-1 text-[9px] font-bold">X</span>
                </button>
              </div>
            </div>
          )}

          {speedMult === 0 && engine.status === 'playing' && (
            <div
              onMouseDown={(e) => e.stopPropagation()}
              className="absolute inset-0 z-40 flex items-center justify-center bg-black/60 backdrop-blur-sm"
            >
              <div className="storybook-plaque w-full max-w-sm">
                <div className="ui-parchment p-6 text-center">
                  <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full border-2 border-[#241c29] bg-[#e8b84b] text-[#241c29] shadow">
                    <Pause className="h-6 w-6" />
                  </div>
                  <h3 className="font-pixel text-2xl tracking-tight text-[#2b211c]">PAUSED</h3>
                  <p className="mt-1 text-xs font-bold text-[#6e5a44]">
                    {map.name} · Wave {Math.min(engine.currentWaveIndex + 1, gamemode.waves.length)} /{' '}
                    {gamemode.waves.length}
                  </p>

                  <div className="mt-5 flex flex-col gap-2.5">
                    <button
                      onClick={() => setSpeedMult(prePauseSpeed)}
                      className="pixel-btn ui-btn-green flex w-full items-center justify-center gap-2 py-2.5 text-xs"
                    >
                      <Play className="h-4 w-4" />
                      RETURN
                    </button>
                    <button
                      onClick={handleRestart}
                      className="pixel-btn ui-btn-gold flex w-full items-center justify-center gap-2 py-2.5 text-xs"
                    >
                      <RotateCcw className="h-4 w-4" />
                      RESET MATCH
                    </button>
                    <button
                      onClick={onExit}
                      className="pixel-btn ui-btn-red flex w-full items-center justify-center gap-2 py-2.5 text-xs"
                    >
                      <ArrowLeft className="h-4 w-4" />
                      LEAVE
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {engine.status !== 'playing' && (
            <div className="absolute inset-0 z-40 flex items-center justify-center overflow-hidden bg-black/75 backdrop-blur-sm">
              {engine.status === 'victory' ? (
                <div className="relative flex w-full max-w-2xl flex-col items-center justify-center px-4 py-4">
                  {/* Celebratory Falling Confetti & Floating Pill Keyframes */}
                  <style>{`
                    @keyframes victoryConfettiFall {
                      0% {
                        transform: translate3d(0, -12vh, 0) rotate(0deg);
                        opacity: 0;
                      }
                      10% {
                        opacity: 1;
                      }
                      90% {
                        opacity: 1;
                      }
                      100% {
                        transform: translate3d(var(--drift, 20px), 108vh, 0) rotate(540deg);
                        opacity: 0;
                      }
                    }
                    @keyframes victoryPillFloat {
                      0%, 100% { transform: translateY(0px); }
                      50% { transform: translateY(-5px); }
                    }
                    @keyframes victoryStatueBob {
                      0%, 100% { transform: translateY(0px) scale(1); }
                      50% { transform: translateY(-7px) scale(1.02); }
                    }
                  `}</style>
                  <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
                    {VICTORY_CONFETTI.map((c) => (
                      <span
                        key={c.id}
                        style={
                          {
                            left: c.left,
                            top: 0,
                            width: `${c.size}px`,
                            height: `${Math.round(c.size * 0.55)}px`,
                            backgroundColor: c.color,
                            animation: `victoryConfettiFall ${c.duration} linear ${c.delay} infinite`,
                            '--drift': `${c.drift}px`,
                          } as React.CSSProperties
                        }
                        className="absolute rounded-[2px] shadow-sm"
                      />
                    ))}
                  </div>

                  {/* Top Crown + VICTORY Title + Centered Map & Difficulty Status */}
                  <div className="relative z-10 flex flex-col items-center text-center">
                    <div className="mb-2 flex h-14 w-14 items-center justify-center rounded-2xl border-[3px] border-[#241c29] bg-gradient-to-b from-[#fde047] via-[#f59e0b] to-[#d97706] shadow-[0_6px_16px_rgba(0,0,0,0.45),inset_0_2px_0_rgba(255,255,255,0.65)]">
                      <Crown className="h-8 w-8 fill-[#fffbeb] text-[#78350f]" />
                    </div>
                    <h3 className="font-pixel text-4xl tracking-wider text-amber-300 drop-shadow-[0_3px_0_#241c29]">
                      VICTORY!
                    </h3>

                    <div className="mt-2.5 flex flex-col items-center gap-1.5">
                      <div className="inline-flex items-center justify-center rounded-full border-2 border-[#241c29] bg-[#efe1c1] px-4 py-1 shadow-lg">
                        <span className="text-xs font-black uppercase tracking-wider text-[#2b211c]">
                          {map.name}
                        </span>
                      </div>
                      <div className="text-xs font-extrabold text-amber-100/95 drop-shadow-[0_1.5px_2px_rgba(0,0,0,0.9)]">
                        {gamemode.name} Wave · All {gamemode.waves.length} waves defeated!
                      </div>
                    </div>
                  </div>

                  {/* Center Big Statue + Difficulty Particles + 6 Sleek Floating Stat Pills */}
                  <div className="relative z-10 my-3 flex h-[280px] w-full max-w-[640px] items-center justify-center">
                    {/* Difficulty-tinted spotlight aura behind the statue */}
                    <div
                      className="pointer-events-none absolute h-60 w-60 rounded-full blur-3xl"
                      style={{ backgroundColor: getModeVisual(gamemode).glowColor }}
                    />

                    {/* Difficulty-Themed Animated Particles (same as Difficulty Selection) */}
                    <div className="pointer-events-none absolute left-1/2 top-1/2 z-20 h-[260px] w-[260px] -translate-x-1/2 -translate-y-1/2">
                      <ModeParticlesOverlay mode={gamemode} />
                    </div>

                    {/* Connector Lines from 6 Floating Pills to the Statue (Gray) */}
                    <svg
                      viewBox="0 0 640 280"
                      className="pointer-events-none absolute inset-0 h-full w-full"
                      aria-hidden="true"
                    >
                      {/* Top-Left (Kills) -> Statue */}
                      <line
                        x1="172"
                        y1="34"
                        x2="264"
                        y2="112"
                        stroke="#d4d4d8"
                        strokeOpacity="0.85"
                        strokeWidth="1.75"
                        strokeDasharray="5 4"
                      />
                      <circle cx="172" cy="34" r="3" fill="#e4e4e7" stroke="#27272a" strokeWidth="1.5" />
                      <circle cx="264" cy="112" r="3.5" fill="#e4e4e7" stroke="#27272a" strokeWidth="1.5" />

                      {/* Mid-Left (Damage) -> Statue */}
                      <line
                        x1="172"
                        y1="140"
                        x2="254"
                        y2="140"
                        stroke="#d4d4d8"
                        strokeOpacity="0.85"
                        strokeWidth="1.75"
                        strokeDasharray="5 4"
                      />
                      <circle cx="172" cy="140" r="3" fill="#e4e4e7" stroke="#27272a" strokeWidth="1.5" />
                      <circle cx="254" cy="140" r="3.5" fill="#e4e4e7" stroke="#27272a" strokeWidth="1.5" />

                      {/* Bottom-Left (Total Paws) -> Statue */}
                      <line
                        x1="172"
                        y1="246"
                        x2="264"
                        y2="168"
                        stroke="#d4d4d8"
                        strokeOpacity="0.85"
                        strokeWidth="1.75"
                        strokeDasharray="5 4"
                      />
                      <circle cx="172" cy="246" r="3" fill="#e4e4e7" stroke="#27272a" strokeWidth="1.5" />
                      <circle cx="264" cy="168" r="3.5" fill="#e4e4e7" stroke="#27272a" strokeWidth="1.5" />

                      {/* Top-Right (Base HP) -> Statue */}
                      <line
                        x1="468"
                        y1="34"
                        x2="376"
                        y2="112"
                        stroke="#d4d4d8"
                        strokeOpacity="0.85"
                        strokeWidth="1.75"
                        strokeDasharray="5 4"
                      />
                      <circle cx="468" cy="34" r="3" fill="#e4e4e7" stroke="#27272a" strokeWidth="1.5" />
                      <circle cx="376" cy="112" r="3.5" fill="#e4e4e7" stroke="#27272a" strokeWidth="1.5" />

                      {/* Mid-Right (Map Difficulty) -> Statue */}
                      <line
                        x1="468"
                        y1="140"
                        x2="386"
                        y2="140"
                        stroke="#d4d4d8"
                        strokeOpacity="0.85"
                        strokeWidth="1.75"
                        strokeDasharray="5 4"
                      />
                      <circle cx="468" cy="140" r="3" fill="#e4e4e7" stroke="#27272a" strokeWidth="1.5" />
                      <circle cx="386" cy="140" r="3.5" fill="#e4e4e7" stroke="#27272a" strokeWidth="1.5" />

                      {/* Bottom-Right (Fish Earned) -> Statue */}
                      <line
                        x1="468"
                        y1="246"
                        x2="376"
                        y2="168"
                        stroke="#d4d4d8"
                        strokeOpacity="0.85"
                        strokeWidth="1.75"
                        strokeDasharray="5 4"
                      />
                      <circle cx="468" cy="246" r="3" fill="#e4e4e7" stroke="#27272a" strokeWidth="1.5" />
                      <circle cx="376" cy="168" r="3.5" fill="#e4e4e7" stroke="#27272a" strokeWidth="1.5" />
                    </svg>

                    {/* Big Central Difficulty Statue (Outside Any Container) */}
                    <div className="relative z-10 flex flex-col items-center justify-center">
                      <img
                        src={getModeStatueUrl(gamemode)}
                        alt={gamemode.name}
                        className="h-52 w-52 object-contain drop-shadow-[0_14px_26px_rgba(0,0,0,0.75)] sm:h-56 sm:w-56"
                        style={{ animation: 'victoryStatueBob 3s ease-in-out infinite' }}
                      />
                      <div className="-mt-4 h-4 w-32 rounded-full bg-black/45 blur-md" />
                    </div>

                    {/* Floating Pill 1: Kills (Top-Left, icon on right facing statue) */}
                    <div
                      className="absolute left-2 top-2 z-20 flex w-[164px] items-center justify-end gap-2.5 rounded-full border-[2.5px] border-[#241c29] bg-gradient-to-b from-[#fbf2dd] to-[#e4d0a8] px-3 py-1.5 shadow-[0_8px_20px_rgba(0,0,0,0.55),inset_0_2px_0_rgba(255,255,255,0.8)]"
                      style={{ animation: 'victoryPillFloat 2.8s ease-in-out infinite' }}
                    >
                      <div className="min-w-0 text-right leading-tight">
                        <div className="text-[9px] font-black uppercase tracking-wider text-[#7a6345]">
                          Kills
                        </div>
                        <div className="font-mono-num text-sm font-black text-[#2b211c]">
                          {engine.kills.toLocaleString()}
                        </div>
                      </div>
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 border-[#241c29] bg-rose-500 text-white shadow-sm">
                        <Swords className="h-4 w-4" />
                      </div>
                    </div>

                    {/* Floating Pill 2: Damage (Mid-Left, icon on right facing statue) */}
                    <div
                      className="absolute left-2 top-[114px] z-20 flex w-[164px] items-center justify-end gap-2.5 rounded-full border-[2.5px] border-[#241c29] bg-gradient-to-b from-[#fbf2dd] to-[#e4d0a8] px-3 py-1.5 shadow-[0_8px_20px_rgba(0,0,0,0.55),inset_0_2px_0_rgba(255,255,255,0.8)]"
                      style={{ animation: 'victoryPillFloat 2.8s ease-in-out 0.45s infinite' }}
                    >
                      <div className="min-w-0 text-right leading-tight">
                        <div className="text-[9px] font-black uppercase tracking-wider text-[#7a6345]">
                          Damage
                        </div>
                        <div className="font-mono-num text-sm font-black text-[#2b211c]">
                          {engine.totalDamageDealt.toLocaleString()}
                        </div>
                      </div>
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 border-[#241c29] bg-amber-500 text-zinc-950 shadow-sm">
                        <Crosshair className="h-4 w-4" />
                      </div>
                    </div>

                    {/* Floating Pill 3: Total Paws (Bottom-Left, icon on right facing statue) */}
                    <div
                      className="absolute bottom-2 left-2 z-20 flex w-[164px] items-center justify-end gap-2.5 rounded-full border-[2.5px] border-[#241c29] bg-gradient-to-b from-[#fbf2dd] to-[#e4d0a8] px-3 py-1.5 shadow-[0_8px_20px_rgba(0,0,0,0.55),inset_0_2px_0_rgba(255,255,255,0.8)]"
                      style={{ animation: 'victoryPillFloat 2.8s ease-in-out 0.9s infinite' }}
                    >
                      <div className="min-w-0 text-right leading-tight">
                        <div className="text-[9px] font-black uppercase tracking-wider text-[#7a6345]">
                          Total Paws
                        </div>
                        <div className="font-mono-num text-sm font-black text-[#8a5208]">
                          {engine.cash.toLocaleString()}
                        </div>
                      </div>
                      <PawCoinIcon className="h-7 w-7" />
                    </div>

                    {/* Floating Pill 4: Base HP (Top-Right) */}
                    <div
                      className="absolute right-2 top-2 z-20 flex w-[164px] items-center gap-2.5 rounded-full border-[2.5px] border-[#241c29] bg-gradient-to-b from-[#fbf2dd] to-[#e4d0a8] px-3 py-1.5 shadow-[0_8px_20px_rgba(0,0,0,0.55),inset_0_2px_0_rgba(255,255,255,0.8)]"
                      style={{ animation: 'victoryPillFloat 2.8s ease-in-out 0.25s infinite' }}
                    >
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 border-[#241c29] bg-emerald-600 text-white shadow-sm">
                        <Heart className="h-4 w-4 fill-white" />
                      </div>
                      <div className="min-w-0 leading-tight">
                        <div className="flex items-center gap-1 text-[9px] font-black uppercase tracking-wider text-[#7a6345]">
                          <span>Base HP</span>
                          {engine.baseHp === engine.maxBaseHp && !engine.godMode && (
                            <span className="rounded bg-amber-400 px-1 text-[8px] font-black text-[#241c29]">
                              100%
                            </span>
                          )}
                        </div>
                        <div className="font-mono-num text-sm font-black text-emerald-700">
                          {engine.godMode ? 'GOD' : `${engine.baseHp}/${engine.maxBaseHp}`}
                        </div>
                      </div>
                    </div>

                    {/* Floating Pill 5: Map Difficulty (Mid-Right) */}
                    {(() => {
                      const mapDiff = getMapDifficulty(map);
                      return (
                        <div
                          className="absolute right-2 top-[114px] z-20 flex w-[164px] items-center gap-2.5 rounded-full border-[2.5px] border-[#241c29] bg-gradient-to-b from-[#fbf2dd] to-[#e4d0a8] px-3 py-1.5 shadow-[0_8px_20px_rgba(0,0,0,0.55),inset_0_2px_0_rgba(255,255,255,0.8)]"
                          style={{ animation: 'victoryPillFloat 2.8s ease-in-out 0.7s infinite' }}
                        >
                          <img
                            src={mapDiff.iconUrl}
                            alt={mapDiff.label}
                            className="h-8 w-8 shrink-0 object-contain drop-shadow-[0_2px_4px_rgba(0,0,0,0.4)]"
                          />
                          <div className="min-w-0 leading-tight">
                            <div className="text-[9px] font-black uppercase tracking-wider text-[#7a6345]">
                              Map Diff
                            </div>
                            <div className="truncate text-xs font-black uppercase text-[#2b211c]">
                              {mapDiff.label}
                            </div>
                          </div>
                        </div>
                      );
                    })()}

                    {/* Floating Pill 6: Fish Earned (Bottom-Right) */}
                    <div
                      className="absolute bottom-2 right-2 z-20 flex w-[164px] items-center gap-2.5 rounded-full border-[2.5px] border-[#241c29] bg-gradient-to-b from-[#5d4d68] to-[#392d42] px-3 py-1.5 shadow-[0_8px_20px_rgba(0,0,0,0.55),inset_0_2px_0_rgba(255,255,255,0.18)]"
                      style={{ animation: 'victoryPillFloat 2.8s ease-in-out 1.15s infinite' }}
                    >
                      <FishGemIcon className="h-7 w-7" />
                      <div className="min-w-0 leading-tight">
                        <div className="text-[9px] font-black uppercase tracking-wider text-sky-200/80">
                          Fish Earned
                        </div>
                        <div className="font-mono-num text-sm font-black text-sky-200">
                          +{engine.fishEarned}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Bottom Action Buttons */}
                  <div className="relative z-10 mt-2 flex w-full max-w-md flex-col gap-2.5">
                    {onNextMap && (
                      <button
                        onClick={onNextMap}
                        title={nextMapName ? `Continue to ${nextMapName}` : 'Go to Next Map'}
                        className="pixel-btn ui-btn-green flex w-full items-center justify-center gap-2 py-2.5 text-xs font-black tracking-wide shadow-[0_8px_20px_rgba(0,0,0,0.55)]"
                      >
                        <span>GO TO NEXT MAP{nextMapName ? ` · ${nextMapName.toUpperCase()}` : ''}</span>
                        <ArrowRight className="h-4 w-4" />
                      </button>
                    )}
                    <div className="flex gap-3">
                      <button
                        onClick={handleRestart}
                        className="pixel-btn ui-btn-gold flex flex-1 items-center justify-center gap-1.5 py-2.5 text-xs shadow-[0_8px_20px_rgba(0,0,0,0.55)]"
                      >
                        <RotateCcw className="h-4 w-4" />
                        PLAY AGAIN
                      </button>
                      <button
                        onClick={onExit}
                        className="pixel-btn ui-btn-red flex-1 py-2.5 text-xs shadow-[0_8px_20px_rgba(0,0,0,0.55)]"
                      >
                        EXIT
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="storybook-plaque w-full max-w-sm">
                  <div className="ui-parchment p-6 text-center">
                    <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full border-2 border-[#241c29] bg-[#594a63] shadow">
                      <Heart className="h-7 w-7 text-rose-400" />
                    </div>
                    <h3 className="font-pixel text-3xl tracking-tight text-[#2b211c]">
                      Game Over
                    </h3>
                    <p className="mt-1.5 text-sm font-bold text-[#6e5a44]">
                      EVIL WINS! (For Now...)
                    </p>

                    <div className="font-mono-num mt-4 flex justify-around rounded-xl border-2 border-[#c7b089] bg-[#e6d4b1] py-2.5 text-xs font-bold text-[#3b2f23]">
                      <span>Kills: {engine.kills}</span>
                      <span>Damage: {engine.totalDamageDealt}</span>
                    </div>

                    <div className="mt-3 inline-flex items-center gap-2 rounded-full border-2 border-[#241c29] bg-[#4b3e54] px-4 py-1.5 text-xs font-extrabold text-sky-200 shadow">
                      <FishGemIcon className="h-4 w-4" />
                      +{engine.fishEarned} Fish Earned
                    </div>

                    <div className="mt-5 flex gap-3">
                      <button
                        onClick={handleRestart}
                        className="pixel-btn ui-btn-gold flex flex-1 items-center justify-center gap-1.5 py-2.5 text-xs"
                      >
                        <RotateCcw className="h-4 w-4" />
                        RESTART
                      </button>
                      <button
                        onClick={onExit}
                        className="pixel-btn ui-btn-red flex-1 py-2.5 text-xs"
                      >
                        EXIT
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Moveable Almanac-Themed Developer Mode Panel (Toggle with Alt + P) */}
      {devOpen && (
        <div
          style={{ left: `${devPos.x}px`, top: `${devPos.y}px` }}
          onMouseDown={(e) => e.stopPropagation()}
          className="fixed z-50 w-[308px] select-none overflow-visible rounded-2xl border-[3px] border-[#3d3047] bg-[#efe1c1] shadow-[0_18px_42px_rgba(0,0,0,0.65)]"
        >
          {/* Draggable Plum-Wood Header */}
          <div
            onMouseDown={(e) => {
              e.preventDefault();
              devDragRef.current = {
                active: true,
                startX: e.clientX,
                startY: e.clientY,
                origX: devPos.x,
                origY: devPos.y,
              };
            }}
            className="flex cursor-grab items-center justify-between rounded-t-[13px] border-b-2 border-[#241c29] bg-[#4b3e54] px-3 py-2 text-white active:cursor-grabbing"
          >
            <div className="flex items-center gap-2">
              <div className="flex h-6 w-6 items-center justify-center rounded-full border border-[#241c29] bg-[#ffcf56] text-[#241c29]">
                <Bug className="h-3.5 w-3.5" />
              </div>
              <div>
                <div className="font-pixel text-xs tracking-wide text-[#fff7e2]">
                  DEV MODE
                </div>
                <div className="text-[9px] font-bold text-[#d7c8e2]">
                  Drag header · Alt+P to toggle
                </div>
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              <GripHorizontal className="h-4 w-4 text-[#c2b0d1]" />
              <button
                onMouseDown={(e) => e.stopPropagation()}
                onClick={() => setDevOpen(false)}
                className="flex h-6 w-6 items-center justify-center rounded-full border border-[#241c29] bg-[#c94141] text-white hover:bg-[#e05252]"
                title="Close (Alt + P)"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {/* Warm Parchment Controls Body */}
          <div className="space-y-3 p-3 text-[#2b211c]">
            {/* God Mode Section */}
            <div className="flex items-center justify-between rounded-xl border-2 border-[#c8b28a] bg-[#fbf2dd] px-3 py-2">
              <div className="flex items-center gap-2">
                <ShieldCheck
                  className={`h-4 w-4 ${engine.godMode ? 'text-[#2f9e44]' : 'text-[#8b7355]'}`}
                />
                <div>
                  <div className="text-xs font-extrabold">God Mode</div>
                  <div className="text-[10px] font-semibold text-[#6e5a44]">
                    Base takes 0 leak damage
                  </div>
                </div>
              </div>
              <button
                onClick={() => {
                  engine.godMode = !engine.godMode;
                  if (engine.godMode) engine.baseHp = engine.maxBaseHp;
                  setHudTick((v) => v + 1);
                }}
                className={`pixel-btn px-3 py-1 text-[11px] font-extrabold ${
                  engine.godMode ? 'ui-btn-green' : 'ui-btn-gold'
                }`}
              >
                {engine.godMode ? 'ON' : 'OFF'}
              </button>
            </div>

            {/* Allow Switch Loadout Midgame */}
            <div className="flex items-center justify-between rounded-xl border-2 border-[#c8b28a] bg-[#fbf2dd] px-3 py-2">
              <div className="flex items-center gap-2">
                <Backpack
                  className={`h-4 w-4 ${
                    allowMidgameLoadoutSwitch ? 'text-[#5b3f8c]' : 'text-[#8b7355]'
                  }`}
                />
                <div>
                  <div className="text-xs font-extrabold">Switch Loadout Midgame</div>
                  <div className="text-[10px] font-semibold text-[#6e5a44]">
                    Allow switching presets after wave 1
                  </div>
                </div>
              </div>
              <button
                onClick={() => setAllowMidgameLoadoutSwitch((v) => !v)}
                className={`pixel-btn px-3 py-1 text-[11px] font-extrabold ${
                  allowMidgameLoadoutSwitch ? 'ui-btn-green' : 'ui-btn-gold'
                }`}
              >
                {allowMidgameLoadoutSwitch ? 'ON' : 'OFF'}
              </button>
            </div>

            {/* Preview Victory Panel (for testing) */}
            <div className="flex items-center justify-between rounded-xl border-2 border-[#c8b28a] bg-[#fbf2dd] px-3 py-2">
              <div className="flex items-center gap-2">
                <Crown className="h-4 w-4 text-amber-600" />
                <div>
                  <div className="text-xs font-extrabold">Victory Screen</div>
                  <div className="text-[10px] font-semibold text-[#6e5a44]">
                    Preview Victory overlay &amp; stats
                  </div>
                </div>
              </div>
              <button
                onClick={() => {
                  if (engine.kills === 0) engine.kills = 552;
                  if (engine.totalDamageDealt === 0) engine.totalDamageDealt = 153433;
                  if (engine.fishEarned === 0) engine.fishEarned = 300;
                  engine.victoryCountdownSec = 0;
                  engine.waveActive = false;
                  engine.status = 'victory';
                  soundFX.play('victory');
                  setHudTick((v) => v + 1);
                }}
                className="pixel-btn ui-btn-gold px-3 py-1 text-[11px] font-extrabold"
              >
                PREVIEW
              </button>
            </div>

            {/* Add Paws Section */}
            <div className="rounded-xl border-2 border-[#c8b28a] bg-[#fbf2dd] p-2.5">
              <div className="mb-1.5 flex items-center justify-between">
                <span className="flex items-center gap-1 text-[11px] font-extrabold uppercase tracking-wide text-[#5a4633]">
                  <PawCoinIcon className="h-4 w-4" />
                  Add Paws
                </span>
                <span className="font-mono-num text-[11px] font-black text-[#8a5208]">
                  Current: {engine.cash}
                </span>
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {[500, 2000, 10000].map((amt) => (
                  <button
                    key={amt}
                    onClick={() => {
                      engine.cash += amt;
                      setHudTick((v) => v + 1);
                    }}
                    className="pixel-btn ui-btn-gold py-1 text-[11px]"
                  >
                    +{amt >= 1000 ? `${amt / 1000}k` : amt}
                  </button>
                ))}
              </div>
              <div className="mt-2 flex gap-1.5">
                <input
                  type="number"
                  min={1}
                  value={devCustomPaws}
                  onChange={(e) => setDevCustomPaws(Math.max(1, Number(e.target.value)))}
                  className="font-mono-num w-full rounded-lg border-2 border-[#c8b28a] bg-white px-2 py-1 text-xs font-bold text-[#2b211c] outline-none focus:border-[#5b3f8c]"
                />
                <button
                  onClick={() => {
                    engine.cash += devCustomPaws;
                    setHudTick((v) => v + 1);
                  }}
                  className="pixel-btn ui-btn-green shrink-0 px-3 py-1 text-[11px]"
                >
                  ADD
                </button>
              </div>
            </div>

            {/* Spawn Evil Section */}
            <div className="rounded-xl border-2 border-[#c8b28a] bg-[#fbf2dd] p-2.5">
              <div className="mb-1.5 flex items-center justify-between">
                <span className="flex items-center gap-1 text-[11px] font-extrabold uppercase tracking-wide text-[#5a4633]">
                  <Skull className="h-3.5 w-3.5 text-rose-600" />
                  Spawn Evil
                </span>
                <span className="font-mono-num text-[10px] font-bold text-[#6e5a44]">
                  Active: {engine.enemies.length}
                </span>
              </div>

              <div className="space-y-1.5">
                <EnemySelectDropdown
                  enemies={enemies}
                  value={devEnemyId}
                  allowNone={false}
                  onChange={(val) => {
                    if (val) setDevEnemyId(val);
                  }}
                />

                <div className="grid grid-cols-2 gap-1.5">
                  <label className="flex items-center justify-between gap-1 rounded-lg border-2 border-[#c8b28a] bg-white px-2 py-1 text-[11px] font-bold text-[#5a4633]">
                    Qty
                    <input
                      type="number"
                      min={1}
                      max={50}
                      value={devSpawnCount}
                      onChange={(e) =>
                        setDevSpawnCount(Math.max(1, Math.min(50, Number(e.target.value))))
                      }
                      className="font-mono-num w-12 text-right font-extrabold text-[#2b211c] outline-none"
                    />
                  </label>

                  <GlideSelect
                    value={String(devSpawnLane)}
                    options={[
                      { value: 'all', label: 'All Castles' },
                      ...engine.lanes.map((_, idx) => ({
                        value: String(idx),
                        label: `Castle #${idx + 1}`,
                      })),
                    ]}
                    onChange={(v) => setDevSpawnLane(v === 'all' ? 'all' : Number(v))}
                  />
                </div>

                {/* Modifier Toggles: Bloated / Armored / Blessed / Hidden / Rush / Tiny */}
                <div className="grid grid-cols-3 gap-1">
                  {(
                    ['bloated', 'armored', 'blessed', 'hidden', 'rush', 'tiny'] as EnemyModifier[]
                  ).map((mod) => {
                    const active = devModifiers.includes(mod);
                    const activeCls =
                      mod === 'bloated'
                        ? 'border-orange-700 bg-orange-500 text-white'
                        : mod === 'armored'
                          ? 'border-sky-700 bg-sky-500 text-white'
                          : mod === 'blessed'
                            ? 'border-emerald-700 bg-emerald-500 text-white'
                            : mod === 'hidden'
                              ? 'border-purple-700 bg-purple-600 text-white'
                              : mod === 'rush'
                                ? 'border-rose-700 bg-rose-500 text-white'
                                : 'border-teal-700 bg-teal-500 text-white';
                    return (
                      <button
                        key={mod}
                        type="button"
                        onClick={() =>
                          setDevModifiers((prev) =>
                            prev.includes(mod) ? prev.filter((m) => m !== mod) : [...prev, mod]
                          )
                        }
                        className={`rounded-md border px-1.5 py-0.5 text-[9.5px] font-extrabold uppercase transition ${
                          active
                            ? activeCls
                            : 'border-[#c8b28a] bg-white text-[#5a4633] hover:bg-[#f5ead4]'
                        }`}
                      >
                        {mod}
                      </button>
                    );
                  })}
                </div>

                <div className="flex gap-1.5 pt-0.5">
                  <button
                    onClick={() => {
                      engine.spawnDevEnemy(devEnemyId, devSpawnCount, devSpawnLane, devModifiers);
                      setHudTick((v) => v + 1);
                    }}
                    className="pixel-btn ui-btn-purple flex-1 py-1.5 text-[11px]"
                  >
                    SPAWN EVIL
                  </button>
                  <button
                    onClick={() => {
                      engine.clearAllEnemies();
                      setHudTick((v) => v + 1);
                    }}
                    className="pixel-btn ui-btn-red px-2.5 py-1.5 text-[11px]"
                    title="Clear all active enemies"
                  >
                    CLEAR
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
