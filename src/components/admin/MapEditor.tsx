import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  PaintBucket,
  Paintbrush,
  Plus,
  Redo2,
  Route,
  Save,
  Square,
  Trash2,
  Undo2,
  XCircle,
} from 'lucide-react';
import { findWalkableSegment, resolveMapPath } from '../../engine/pathfinding';
import { drawPathOverlay, renderMapAtmosphericEffects, renderMapTiles } from '../../engine/PixelRenderer';
import {
  DIFFICULTY_TIERS,
  DifficultyStars,
  getMapDifficulty,
  GridPoint,
  MapConfig,
  MapTheme,
  THEME_LABELS,
  TileType,
  TimeOfDay,
} from '../../types/game';
import GlideSelect from '../ui/GlideSelect';

interface Props {
  maps: MapConfig[];
  onChange: (maps: MapConfig[]) => void;
}

const EDITOR_TILE_PX = 64;
const BRUSH_SIZES = [1, 2, 3, 4, 5, 6] as const;

function getBrushBounds(gx: number, gy: number, size: number, cols: number, rows: number) {
  const minOffset = -Math.floor((size - 1) / 2);
  const maxOffset = Math.ceil((size - 1) / 2);
  return {
    minX: Math.max(0, gx + minOffset),
    maxX: Math.min(cols - 1, gx + maxOffset),
    minY: Math.max(0, gy + minOffset),
    maxY: Math.min(rows - 1, gy + maxOffset),
  };
}

interface BrushDef {
  type: TileType;
  label: string;
  hint: string;
  swatch: string;
  ringColor: string;
}

const TilePreviewIcon: React.FC<{
  tile: TileType;
  theme: MapTheme;
  sizeClass?: string;
}> = ({ tile, theme, sizeClass = 'h-8 w-8' }) => {
  const ref = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const draw = () => {
      const miniMap: MapConfig = {
        id: 'preview',
        name: 'preview',
        difficultyLabel: '',
        theme,
        cols: 1,
        rows: 1,
        tiles: [[tile]],
        waypoints: [],
        connectHills: false,
      };
      ctx.clearRect(0, 0, 64, 64);
      renderMapTiles(ctx, miniMap, 64, 0);
    };

    draw();
    if (tile === 'spawn' || tile === 'exit') {
      const timer = window.setTimeout(draw, 250);
      return () => window.clearTimeout(timer);
    }
  }, [tile, theme]);

  return (
    <canvas
      ref={ref}
      width={64}
      height={64}
      className={`${sizeClass} shrink-0 rounded-md border border-black/50 shadow-inner`}
    />
  );
};

function getBrushesForTheme(theme: MapTheme): BrushDef[] {
  const blockedDef: BrushDef =
    theme === 'desert'
      ? { type: 'blocked', label: 'Dead Bush', hint: 'Dryland scrub', swatch: '#8c6942', ringColor: '#d9b982' }
      : theme === 'obsidian'
        ? { type: 'blocked', label: 'Graveyard', hint: 'Random graves', swatch: '#525260', ringColor: '#a78bfa' }
        : { type: 'blocked', label: 'Bush', hint: 'Obstacle', swatch: '#3a6621', ringColor: '#86efac' };

  const treeDef: BrushDef =
    theme === 'desert'
      ? { type: 'tree', label: 'Dead Tree', hint: 'Gnarled trunk', swatch: '#6b4c30', ringColor: '#d4ac74' }
      : theme === 'obsidian'
        ? { type: 'tree', label: 'Dead Tree', hint: 'Haunted tree', swatch: '#352f3d', ringColor: '#c4b5fd' }
        : { type: 'tree', label: 'Tree', hint: 'Windy tree', swatch: '#2d6a2d', ringColor: '#86efac' };

  const rockDef: BrushDef =
    theme === 'desert'
      ? { type: 'rock', label: 'Stone', hint: 'Stone structure', swatch: '#b88f5a', ringColor: '#f0cf99' }
      : theme === 'obsidian'
        ? { type: 'rock', label: 'Crypt Stone', hint: 'Grave monument', swatch: '#484857', ringColor: '#a78bfa' }
        : { type: 'rock', label: 'Rock', hint: 'Mossy boulder', swatch: '#71717a', ringColor: '#d4d4d8' };

  const groundDef: BrushDef =
    theme === 'desert'
      ? { type: 'ground', label: 'Sand', hint: 'Ground unit', swatch: '#c7a46c', ringColor: '#f0cf99' }
      : theme === 'obsidian'
        ? { type: 'ground', label: 'Grave Soil', hint: 'Ground unit', swatch: '#2b2936', ringColor: '#a1a1aa' }
        : { type: 'ground', label: 'Grass', hint: 'Ground unit', swatch: '#7eb84c', ringColor: '#a3e635' };

  return [
    { type: 'path', label: 'Path', hint: 'Enemy road', swatch: '#c4b5a2', ringColor: '#e7e5e4' },
    { type: 'hill', label: 'Hill', hint: 'Sniper perch', swatch: '#8cc958', ringColor: '#bef264' },
    { type: 'water', label: 'Water', hint: 'Pond / river', swatch: '#38bdf8', ringColor: '#7dd3fc' },
    { type: 'lava', label: 'Lava', hint: 'Molten pit', swatch: '#f97316', ringColor: '#fde047' },
    { type: 'hole', label: 'Hole', hint: 'Deep pit', swatch: '#141218', ringColor: '#a1a1aa' },
    { type: 'bridge', label: 'Bridge', hint: 'Cross water/pit', swatch: '#b87c46', ringColor: '#fbbf24' },
    blockedDef,
    treeDef,
    rockDef,
    groundDef,
    { type: 'spawn', label: 'Evil Castle', hint: 'Enemy spawn', swatch: '#dc2626', ringColor: '#f87171' },
    { type: 'exit', label: 'Cat Base', hint: 'Your base', swatch: '#10b981', ringColor: '#34d399' },
  ];
}

const isWalkableTile = (t: TileType) =>
  t === 'spawn' || t === 'path' || t === 'bridge' || t === 'exit';

function findTileOfType(tiles: TileType[][], target: TileType): GridPoint | null {
  for (let y = 0; y < tiles.length; y++) {
    for (let x = 0; x < tiles[y].length; x++) {
      if (tiles[y][x] === target) return { x, y };
    }
  }
  return null;
}

function getActiveWaypoints(map: MapConfig): {
  valid: boolean;
  waypoints: GridPoint[];
  lanes: GridPoint[][];
  isCustom: boolean;
  error?: string;
} {
  if (map.customWaypoints && map.customWaypoints.length >= 2) {
    const first = map.customWaypoints[0];
    const last = map.customWaypoints[map.customWaypoints.length - 1];
    const allWalkable = map.customWaypoints.every(
      (p) =>
        p.y >= 0 &&
        p.y < map.rows &&
        p.x >= 0 &&
        p.x < map.cols &&
        isWalkableTile(map.tiles[p.y][p.x])
    );
    const startsAtSpawn = map.tiles[first.y]?.[first.x] === 'spawn';
    const endsAtExit = map.tiles[last.y]?.[last.x] === 'exit';
    if (allWalkable && startsAtSpawn && endsAtExit) {
      return {
        valid: true,
        waypoints: map.customWaypoints,
        lanes: [map.customWaypoints],
        isCustom: true,
      };
    }
    return {
      valid: false,
      waypoints: map.customWaypoints,
      lanes: [map.customWaypoints],
      isCustom: true,
      error: !endsAtExit
        ? 'Finish custom route on Cat Base.'
        : 'Custom route crosses a non-road tile.',
    };
  }
  const auto = resolveMapPath(map.tiles);
  return { ...auto, isCustom: false };
}

export const MapEditor: React.FC<Props> = ({ maps, onChange }) => {
  const [selectedId, setSelectedId] = useState(maps[0]?.id ?? '');
  const savedMap = maps.find((m) => m.id === selectedId) ?? maps[0];
  const [selectedWorld, setSelectedWorld] = useState<MapTheme>(() => savedMap?.theme ?? 'grass');

  const [draft, setDraft] = useState<MapConfig>(() => structuredClone(savedMap));
  const [dirty, setDirty] = useState(false);
  const [savedToast, setSavedToast] = useState(false);

  const [brush, setBrush] = useState<TileType>('path');
  const [brushSize, setBrushSize] = useState<number>(1);
  const [paintTool, setPaintTool] = useState<'brush' | 'fill' | 'rect'>('brush');
  const [hoveredBrush, setHoveredBrush] = useState<BrushDef | null>(null);
  const [toolMode, setToolMode] = useState<'paint' | 'route'>('paint');
  const [showPathLine, setShowPathLine] = useState(true);
  const [hoverTile, setHoverTile] = useState<{ gx: number; gy: number } | null>(null);
  const [, setHistoryTick] = useState(0);

  const pointerActionRef = useRef<'none' | 'place' | 'erase' | 'route' | 'rect-place' | 'rect-erase'>('none');
  const rectStartRef = useRef<{ gx: number; gy: number } | null>(null);
  const undoStackRef = useRef<TileType[][][]>([]);
  const redoStackRef = useRef<TileType[][][]>([]);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const draftRef = useRef(draft);
  draftRef.current = draft;
  const hoverTileRef = useRef(hoverTile);
  hoverTileRef.current = hoverTile;
  const showPathRef = useRef(showPathLine);
  showPathRef.current = showPathLine;
  const toolModeRef = useRef(toolMode);
  toolModeRef.current = toolMode;
  const brushRef = useRef(brush);
  brushRef.current = brush;
  const brushSizeRef = useRef(brushSize);
  brushSizeRef.current = brushSize;
  const paintToolRef = useRef(paintTool);
  paintToolRef.current = paintTool;

  const pushUndoSnapshot = () => {
    const curTiles = draftRef.current?.tiles;
    if (!curTiles) return;
    undoStackRef.current.push(curTiles.map((r) => [...r]));
    if (undoStackRef.current.length > 40) undoStackRef.current.shift();
    redoStackRef.current = [];
    setHistoryTick((t) => t + 1);
  };

  const handleUndo = () => {
    const prevTiles = undoStackRef.current.pop();
    if (!prevTiles) return;
    redoStackRef.current.push(draftRef.current.tiles.map((r) => [...r]));
    setDraft((prev) => {
      const next: MapConfig = { ...prev, tiles: prevTiles };
      const route = getActiveWaypoints(next);
      return { ...next, waypoints: route.waypoints, lanes: route.lanes };
    });
    setDirty(true);
    setSavedToast(false);
    setHistoryTick((t) => t + 1);
  };

  const handleRedo = () => {
    const nextTiles = redoStackRef.current.pop();
    if (!nextTiles) return;
    undoStackRef.current.push(draftRef.current.tiles.map((r) => [...r]));
    setDraft((prev) => {
      const next: MapConfig = { ...prev, tiles: nextTiles };
      const route = getActiveWaypoints(next);
      return { ...next, waypoints: route.waypoints, lanes: route.lanes };
    });
    setDirty(true);
    setSavedToast(false);
    setHistoryTick((t) => t + 1);
  };

  useEffect(() => {
    if (savedMap) {
      setDraft(structuredClone(savedMap));
      setDirty(false);
      undoStackRef.current = [];
      redoStackRef.current = [];
      setHistoryTick((t) => t + 1);
    }
  }, [selectedId]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      const isTyping = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        handleSave();
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        if (isTyping) return;
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
        if (isTyping) return;
        e.preventDefault();
        handleRedo();
        return;
      }
      if (!isTyping && !e.ctrlKey && !e.metaKey && !e.altKey) {
        const num = Number(e.key);
        if (num >= 1 && num <= 6) {
          setBrushSize(num);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  useEffect(() => {
    let rafId = 0;
    const render = (now: number) => {
      const canvas = canvasRef.current;
      const cur = draftRef.current;
      if (canvas && cur) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.imageSmoothingEnabled = true;
          ctx.clearRect(0, 0, canvas.width, canvas.height);
          renderMapTiles(ctx, cur, EDITOR_TILE_PX, now);
          renderMapAtmosphericEffects(ctx, cur, EDITOR_TILE_PX, now);
          if (cur.timeOfDay === 'afternoon') {
            ctx.fillStyle =
              cur.theme === 'obsidian' ? 'rgba(136, 19, 55, 0.16)' : 'rgba(249, 115, 22, 0.13)';
            ctx.fillRect(0, 0, canvas.width, canvas.height);
          } else if (cur.timeOfDay === 'night') {
            ctx.fillStyle =
              cur.theme === 'obsidian' ? 'rgba(10, 5, 28, 0.28)' : 'rgba(15, 23, 42, 0.28)';
            ctx.fillRect(0, 0, canvas.width, canvas.height);
          }

          if (showPathRef.current || toolModeRef.current === 'route') {
            const routeInfo = getActiveWaypoints(cur);
            const lanesToDraw =
              routeInfo.lanes.length > 0
                ? routeInfo.lanes
                : routeInfo.waypoints.length >= 2
                  ? [routeInfo.waypoints]
                  : [];
            for (const lane of lanesToDraw) {
              if (lane.length >= 2) {
                drawPathOverlay(ctx, lane, EDITOR_TILE_PX, now);
              }
            }
            // Number each Evil Castle when multiple castles exist
            if (lanesToDraw.length > 1) {
              lanesToDraw.forEach((lane, idx) => {
                const sp = lane[0];
                if (!sp) return;
                const cx = (sp.x + 0.5) * EDITOR_TILE_PX;
                const cy = (sp.y + 0.18) * EDITOR_TILE_PX;
                ctx.save();
                ctx.fillStyle = '#dc2626';
                ctx.strokeStyle = '#ffffff';
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.arc(cx, cy, 12, 0, Math.PI * 2);
                ctx.fill();
                ctx.stroke();
                ctx.fillStyle = '#ffffff';
                ctx.font = 'bold 12px sans-serif';
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillText(String(idx + 1), cx, cy + 0.5);
                ctx.restore();
              });
            }
            if (
              toolModeRef.current === 'route' &&
              cur.customWaypoints &&
              cur.customWaypoints.length > 0
            ) {
              const tip = cur.customWaypoints[cur.customWaypoints.length - 1];
              ctx.save();
              ctx.strokeStyle = '#ffffff';
              ctx.lineWidth = 3;
              ctx.beginPath();
              ctx.arc(
                (tip.x + 0.5) * EDITOR_TILE_PX,
                (tip.y + 0.5) * EDITOR_TILE_PX,
                EDITOR_TILE_PX * 0.24,
                0,
                Math.PI * 2
              );
              ctx.stroke();
              ctx.restore();
            }
          }

          // Clear hovered tile / brush footprint / rect preview
          const ht = hoverTileRef.current;
          if (ht) {
            const themeBrushes = getBrushesForTheme(cur.theme);
            const activeDef = themeBrushes.find((b) => b.type === brushRef.current);
            const ring =
              toolModeRef.current === 'route' ? '#ffffff' : activeDef?.ringColor ?? '#ffffff';

            const isRectDragging =
              (pointerActionRef.current === 'rect-place' ||
                pointerActionRef.current === 'rect-erase') &&
              rectStartRef.current;

            let minX = ht.gx;
            let maxX = ht.gx;
            let minY = ht.gy;
            let maxY = ht.gy;

            if (isRectDragging && rectStartRef.current) {
              minX = Math.min(rectStartRef.current.gx, ht.gx);
              maxX = Math.max(rectStartRef.current.gx, ht.gx);
              minY = Math.min(rectStartRef.current.gy, ht.gy);
              maxY = Math.max(rectStartRef.current.gy, ht.gy);
            } else if (
              toolModeRef.current === 'paint' &&
              paintToolRef.current === 'brush' &&
              brushRef.current !== 'exit'
            ) {
              const b = getBrushBounds(ht.gx, ht.gy, brushSizeRef.current, cur.cols, cur.rows);
              minX = b.minX;
              maxX = b.maxX;
              minY = b.minY;
              maxY = b.maxY;
            }

            const ox = minX * EDITOR_TILE_PX;
            const oy = minY * EDITOR_TILE_PX;
            const pw = (maxX - minX + 1) * EDITOR_TILE_PX;
            const ph = (maxY - minY + 1) * EDITOR_TILE_PX;

            ctx.save();
            if (toolModeRef.current === 'paint' && activeDef) {
              ctx.fillStyle =
                pointerActionRef.current === 'rect-erase' ? '#7eb84c' : activeDef.swatch;
              ctx.globalAlpha = 0.28;
              ctx.beginPath();
              ctx.roundRect(ox + 3, oy + 3, pw - 6, ph - 6, 8);
              ctx.fill();
              ctx.globalAlpha = 1;
            }
            ctx.strokeStyle =
              pointerActionRef.current === 'rect-erase' ? '#f87171' : ring;
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.roundRect(ox + 2, oy + 2, pw - 4, ph - 4, 8);
            ctx.stroke();
            ctx.restore();
          }
        }
      }
      rafId = requestAnimationFrame(render);
    };
    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const updateDraft = (next: MapConfig) => {
    const route = getActiveWaypoints(next);
    setDraft({ ...next, waypoints: route.waypoints, lanes: route.lanes });
    setDirty(true);
    setSavedToast(false);
  };

  const handleResizeMap = (newColsRaw: number, newRowsRaw: number) => {
    const newCols = Math.max(10, Math.min(36, Math.round(newColsRaw)));
    const newRows = Math.max(8, Math.min(24, Math.round(newRowsRaw)));
    if (newCols === draft.cols && newRows === draft.rows) return;
    const nextTiles: TileType[][] = Array.from({ length: newRows }, (_, y) =>
      Array.from({ length: newCols }, (_, x) => draft.tiles[y]?.[x] ?? 'ground')
    );
    updateDraft({
      ...draft,
      cols: newCols,
      rows: newRows,
      tiles: nextTiles,
      customWaypoints: undefined,
    });
  };

  const handleSave = () => {
    const route = getActiveWaypoints(draftRef.current);
    const auto = resolveMapPath(draftRef.current.tiles);
    const finalized: MapConfig = {
      ...draftRef.current,
      waypoints: route.valid ? route.waypoints : auto.waypoints,
      lanes: route.valid ? route.lanes : auto.lanes,
    };
    onChange(maps.map((m) => (m.id === finalized.id ? finalized : m)));
    setDraft(finalized);
    setDirty(false);
    setSavedToast(true);
    setTimeout(() => setSavedToast(false), 2200);
  };

  const getTileFromEvent = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const gx = Math.floor(((e.clientX - rect.left) * scaleX) / EDITOR_TILE_PX);
    const gy = Math.floor(((e.clientY - rect.top) * scaleY) / EDITOR_TILE_PX);
    if (gx < 0 || gy < 0 || gx >= draft.cols || gy >= draft.rows) return null;
    return { gx, gy };
  };

  const applyTileRect = (
    minX: number,
    maxX: number,
    minY: number,
    maxY: number,
    targetTile: TileType
  ) => {
    setDraft((prev) => {
      let changed = false;
      const nextTiles = prev.tiles.map((row, y) =>
        row.map((cell, x) => {
          const inRect = x >= minX && x <= maxX && y >= minY && y <= maxY;
          if (inRect) {
            if (cell !== targetTile) changed = true;
            return targetTile;
          }
          // Only 1 Cat Base (exit) allowed, but MULTIPLE Evil Castles (spawn) are supported!
          if (targetTile === 'exit' && cell === 'exit') {
            changed = true;
            return 'ground';
          }
          return cell;
        })
      );
      if (!changed) return prev;
      const next: MapConfig = { ...prev, tiles: nextTiles };
      const route = getActiveWaypoints(next);
      return { ...next, waypoints: route.waypoints, lanes: route.lanes };
    });
    setDirty(true);
    setSavedToast(false);
  };

  const applyTileAt = (gx: number, gy: number, targetTile: TileType) => {
    const size = targetTile === 'exit' ? 1 : brushSize;
    const { minX, maxX, minY, maxY } = getBrushBounds(gx, gy, size, draft.cols, draft.rows);
    applyTileRect(minX, maxX, minY, maxY, targetTile);
  };

  const applyFloodFill = (gx: number, gy: number, targetTile: TileType) => {
    if (targetTile === 'exit') {
      applyTileRect(gx, gx, gy, gy, targetTile);
      return;
    }
    setDraft((prev) => {
      const origin = prev.tiles[gy]?.[gx];
      if (!origin || origin === targetTile) return prev;
      const nextTiles = prev.tiles.map((r) => [...r]);
      const queue: [number, number][] = [[gx, gy]];
      const visited = new Set<string>([`${gx},${gy}`]);
      while (queue.length > 0) {
        const [cx, cy] = queue.shift()!;
        nextTiles[cy][cx] = targetTile;
        const dirs = [
          [cx + 1, cy],
          [cx - 1, cy],
          [cx, cy + 1],
          [cx, cy - 1],
        ];
        for (const [nx, ny] of dirs) {
          if (nx < 0 || ny < 0 || nx >= prev.cols || ny >= prev.rows) continue;
          const key = `${nx},${ny}`;
          if (visited.has(key) || nextTiles[ny][nx] !== origin) continue;
          visited.add(key);
          queue.push([nx, ny]);
        }
      }
      const next: MapConfig = { ...prev, tiles: nextTiles };
      const route = getActiveWaypoints(next);
      return { ...next, waypoints: route.waypoints, lanes: route.lanes };
    });
    setDirty(true);
    setSavedToast(false);
  };

  const appendRouteAt = (gx: number, gy: number) => {
    setDraft((prev) => {
      if (!isWalkableTile(prev.tiles[gy][gx])) return prev;
      const spawn = findTileOfType(prev.tiles, 'spawn');
      if (!spawn) return prev;

      const current =
        prev.customWaypoints && prev.customWaypoints.length > 0
          ? [...prev.customWaypoints]
          : [spawn];
      const last = current[current.length - 1];
      if (last.x === gx && last.y === gy) return prev;

      const manhattan = Math.abs(last.x - gx) + Math.abs(last.y - gy);
      let nextWaypoints: GridPoint[];
      if (manhattan === 1) {
        nextWaypoints = [...current, { x: gx, y: gy }];
      } else {
        const seg = findWalkableSegment(prev.tiles, last, { x: gx, y: gy });
        if (!seg) return prev;
        nextWaypoints = [...current, ...seg.slice(1)];
      }

      return { ...prev, customWaypoints: nextWaypoints, waypoints: nextWaypoints };
    });
    setDirty(true);
    setSavedToast(false);
  };

  const undoRouteStep = () => {
    setDraft((prev) => {
      if (!prev.customWaypoints || prev.customWaypoints.length <= 1) {
        const auto = resolveMapPath(prev.tiles);
        return { ...prev, customWaypoints: undefined, waypoints: auto.waypoints };
      }
      const popped = prev.customWaypoints.slice(0, -1);
      return { ...prev, customWaypoints: popped, waypoints: popped };
    });
    setDirty(true);
    setSavedToast(false);
  };

  const handleEnterRouteMode = () => {
    setToolMode('route');
    setShowPathLine(true);
    if (!draft.customWaypoints || draft.customWaypoints.length === 0) {
      const spawn = findTileOfType(draft.tiles, 'spawn');
      if (spawn) {
        setDraft((prev) => ({ ...prev, customWaypoints: [spawn] }));
      }
    }
  };

  const handleClearCustomRoute = () => {
    const auto = resolveMapPath(draft.tiles);
    setDraft((prev) => ({ ...prev, customWaypoints: undefined, waypoints: auto.waypoints }));
    setDirty(true);
  };

  const handleCanvasDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const pos = getTileFromEvent(e);
    if (!pos) return;

    if (toolMode === 'route') {
      if (e.button === 2) {
        e.preventDefault();
        undoRouteStep();
      } else if (e.button === 0) {
        pointerActionRef.current = 'route';
        appendRouteAt(pos.gx, pos.gy);
      }
      return;
    }

    if (e.button !== 0 && e.button !== 2) return;
    const isErase = e.button === 2;
    if (isErase) e.preventDefault();
    const targetTile: TileType = isErase ? 'ground' : brush;

    if (paintTool === 'fill') {
      pushUndoSnapshot();
      applyFloodFill(pos.gx, pos.gy, targetTile);
      return;
    }

    if (paintTool === 'rect') {
      rectStartRef.current = pos;
      pointerActionRef.current = isErase ? 'rect-erase' : 'rect-place';
      return;
    }

    pushUndoSnapshot();
    pointerActionRef.current = isErase ? 'erase' : 'place';
    applyTileAt(pos.gx, pos.gy, targetTile);
  };

  const handleCanvasMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const pos = getTileFromEvent(e);
    setHoverTile(pos);
    if (!pos) return;

    if (pointerActionRef.current === 'route') {
      appendRouteAt(pos.gx, pos.gy);
    } else if (pointerActionRef.current === 'place') {
      applyTileAt(pos.gx, pos.gy, brush);
    } else if (pointerActionRef.current === 'erase') {
      applyTileAt(pos.gx, pos.gy, 'ground');
    }
  };

  const handleCanvasUp = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (
      (pointerActionRef.current === 'rect-place' ||
        pointerActionRef.current === 'rect-erase') &&
      rectStartRef.current
    ) {
      const end = getTileFromEvent(e) ?? hoverTileRef.current ?? rectStartRef.current;
      const start = rectStartRef.current;
      const targetTile: TileType =
        pointerActionRef.current === 'rect-erase' ? 'ground' : brush;
      pushUndoSnapshot();
      if (targetTile === 'exit') {
        applyTileRect(end.gx, end.gx, end.gy, end.gy, targetTile);
      } else {
        applyTileRect(
          Math.min(start.gx, end.gx),
          Math.max(start.gx, end.gx),
          Math.min(start.gy, end.gy),
          Math.max(start.gy, end.gy),
          targetTile
        );
      }
    }
    rectStartRef.current = null;
    pointerActionRef.current = 'none';
  };

  const handleAddMap = () => {
    const cols = 16;
    const rows = 10;
    const tiles: TileType[][] = Array.from({ length: rows }, () =>
      Array.from({ length: cols }, () => 'ground')
    );
    tiles[4][0] = 'spawn';
    for (let x = 1; x < cols - 1; x++) tiles[4][x] = 'path';
    tiles[4][cols - 1] = 'exit';
    tiles[3][7] = 'water';
    tiles[4][7] = 'bridge';
    tiles[5][7] = 'water';
    tiles[5][8] = 'water';
    tiles[2][5] = 'hill';
    tiles[6][10] = 'hill';

    const newMap: MapConfig = {
      id: `map-${Date.now()}`,
      name: `New Map ${maps.length + 1}`,
      difficultyLabel: DIFFICULTY_TIERS[1].label,
      difficultyStars: 1,
      theme: selectedWorld,
      cols,
      rows,
      tiles,
      waypoints: resolveMapPath(tiles).waypoints,
    };
    onChange([...maps, newMap]);
    setSelectedId(newMap.id);
  };

  const handleDeleteMap = (id: string) => {
    if (maps.length <= 1) return;
    const next = maps.filter((m) => m.id !== id);
    onChange(next);
    const sameWorld = next.find((m) => m.theme === selectedWorld);
    const fallback = sameWorld ?? next[0];
    setSelectedWorld(fallback.theme);
    setSelectedId(fallback.id);
  };

  const handleMoveMapInWorld = (dir: -1 | 1) => {
    const worldIndices: number[] = [];
    maps.forEach((m, i) => {
      if (m.theme === selectedWorld) worldIndices.push(i);
    });
    const pos = worldIndices.findIndex((i) => maps[i].id === draft.id);
    if (pos < 0) return;
    const targetPos = pos + dir;
    if (targetPos < 0 || targetPos >= worldIndices.length) return;

    const next = [...maps];
    const a = worldIndices[pos];
    const b = worldIndices[targetPos];
    [next[a], next[b]] = [next[b], next[a]];
    onChange(next);
  };

  if (!draft) return null;
  const routeCheck = getActiveWaypoints(draft);
  const themeBrushes = getBrushesForTheme(draft.theme);
  const activeBrushDef = themeBrushes.find((b) => b.type === brush) ?? themeBrushes[0];

  return (
    <div className="grid h-full min-h-0 gap-3 lg:grid-cols-[270px_1fr]">
      {/* Fixed Left Sidebar: Map Selector, Settings & Visual Tile Palette */}
      <div className="pixel-card flex min-h-0 flex-col justify-between gap-3 overflow-y-auto p-3.5">
        <div className="space-y-3">
          {/* World & Active Map Picker (GlideSelect) */}
          <div className="space-y-2">
            <div>
              <span className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                World
              </span>
              <GlideSelect
                className="w-full"
                size="md"
                menuWidth={240}
                surfaceColor="#18181b"
                highlightColor="#3f3f46"
                accentColor="#fbbf24"
                value={selectedWorld}
                options={(['grass', 'desert', 'obsidian'] as MapTheme[]).map((theme, idx) => {
                  const count = maps.filter((m) => m.theme === theme).length;
                  return {
                    value: theme,
                    label: `W${idx + 1} · ${THEME_LABELS[theme]}`,
                    tag: `${count} ${count === 1 ? 'map' : 'maps'}`,
                  };
                })}
                onChange={(val) => {
                  const nextWorld = val as MapTheme;
                  setSelectedWorld(nextWorld);
                  const firstInWorld = maps.find((m) => m.theme === nextWorld);
                  if (firstInWorld) {
                    setSelectedId(firstInWorld.id);
                  }
                }}
                ariaLabel="Select World"
              />
            </div>

            <div>
              {(() => {
                const worldMaps = maps.filter((m) => m.theme === selectedWorld);
                const worldIdx = worldMaps.findIndex((m) => m.id === draft.id);
                return (
                  <>
                    <div className="mb-1 flex items-center justify-between">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                        Active Map
                      </span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => handleMoveMapInWorld(-1)}
                          disabled={worldIdx <= 0}
                          className="rounded-md border border-zinc-700 bg-zinc-900 p-1 text-zinc-300 hover:border-zinc-500 hover:text-white disabled:opacity-30"
                          title="Move Map Up (Earlier in World)"
                        >
                          <ArrowUp className="h-3 w-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleMoveMapInWorld(1)}
                          disabled={worldIdx < 0 || worldIdx >= worldMaps.length - 1}
                          className="rounded-md border border-zinc-700 bg-zinc-900 p-1 text-zinc-300 hover:border-zinc-500 hover:text-white disabled:opacity-30"
                          title="Move Map Down (Later in World)"
                        >
                          <ArrowDown className="h-3 w-3" />
                        </button>
                        <button
                          onClick={handleAddMap}
                          className="flex items-center gap-1 rounded-md bg-emerald-600 px-2 py-0.5 text-[10px] font-bold text-white hover:bg-emerald-500"
                        >
                          <Plus className="h-3 w-3" />
                          New
                        </button>
                        {maps.length > 1 && (
                          <button
                            onClick={() => handleDeleteMap(draft.id)}
                            className="rounded-md border border-zinc-700 bg-zinc-900 p-1 text-zinc-400 hover:border-rose-500 hover:text-rose-400"
                            title="Delete Map"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        )}
                      </div>
                    </div>
                    <GlideSelect
                      className="w-full"
                      size="md"
                      menuWidth={240}
                      surfaceColor="#18181b"
                      highlightColor="#3f3f46"
                      accentColor="#34d399"
                      disabled={worldMaps.length === 0}
                      placeholder="No maps in this world"
                      value={worldMaps.some((m) => m.id === draft.id) ? draft.id : ''}
                      options={worldMaps.map((m, idx) => ({
                        value: m.id,
                        label: `${idx + 1}. ${m.name}`,
                        tag: getMapDifficulty(m).label,
                      }))}
                      onChange={(val) => setSelectedId(val)}
                      ariaLabel="Select Active Map"
                    />
                  </>
                );
              })()}
            </div>
          </div>

          {/* Map Metadata */}
          <div className="grid grid-cols-2 gap-2">
            <div className="col-span-2">
              <label className="text-[10px] font-bold uppercase text-zinc-400">Map Name</label>
              <input
                type="text"
                value={draft.name}
                onChange={(e) => updateDraft({ ...draft, name: e.target.value })}
                className="mt-0.5 w-full rounded-lg border border-zinc-700 bg-zinc-900 px-2.5 py-1 text-xs text-white"
              />
            </div>
            <div className="col-span-2">
              <div className="flex items-center justify-between">
                <label className="text-[10px] font-bold uppercase text-zinc-400">Difficulty</label>
                {(() => {
                  const tier = getMapDifficulty(draft);
                  return (
                    <span
                      className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-extrabold uppercase ${tier.badgeClass}`}
                    >
                      <img src={tier.iconUrl} alt={tier.label} className="h-3.5 w-3.5 object-contain" />
                      {tier.label}
                    </span>
                  );
                })()}
              </div>
              <div className="mt-1 flex items-center gap-1 rounded-lg border border-zinc-700 bg-zinc-900 px-1.5 py-1">
                {([1, 2, 3, 4, 5] as DifficultyStars[]).map((n) => {
                  const tier = DIFFICULTY_TIERS[n];
                  const isActive = getMapDifficulty(draft).stars === n;
                  return (
                    <button
                      key={n}
                      type="button"
                      onClick={() =>
                        updateDraft({
                          ...draft,
                          difficultyStars: n,
                          difficultyLabel: tier.label,
                        })
                      }
                      title={tier.label}
                      className={`flex-1 rounded-md py-0.5 transition ${
                        isActive
                          ? 'bg-white/15 ring-1 ring-white/60'
                          : 'opacity-50 hover:bg-zinc-800 hover:opacity-90'
                      }`}
                    >
                      <img
                        src={tier.iconUrl}
                        alt={tier.label}
                        className="mx-auto h-5 w-5 object-contain"
                      />
                    </button>
                  );
                })}
              </div>
            </div>
            <div className="col-span-2">
              <label className="mb-0.5 block text-[10px] font-bold uppercase text-zinc-400">
                Theme
              </label>
              <GlideSelect
                className="w-full"
                size="sm"
                menuWidth={220}
                surfaceColor="#18181b"
                highlightColor="#3f3f46"
                accentColor="#fbbf24"
                value={draft.theme}
                options={(['grass', 'desert', 'obsidian'] as MapTheme[]).map((t, idx) => ({
                  value: t,
                  label: THEME_LABELS[t],
                  tag: `World ${idx + 1}`,
                }))}
                onChange={(val) => {
                  const nextTheme = val as MapTheme;
                  setSelectedWorld(nextTheme);
                  updateDraft({ ...draft, theme: nextTheme });
                }}
                ariaLabel="Select Map Theme"
              />
            </div>
            <div>
              <label className="text-[10px] font-bold uppercase text-zinc-400">Cols (10–36)</label>
              <input
                type="number"
                min={10}
                max={36}
                value={draft.cols}
                onChange={(e) => handleResizeMap(Number(e.target.value), draft.rows)}
                className="mt-0.5 w-full rounded-lg border border-zinc-700 bg-zinc-900 px-2 py-1 text-xs text-sky-300"
              />
            </div>
            <div>
              <label className="text-[10px] font-bold uppercase text-zinc-400">Rows (8–24)</label>
              <input
                type="number"
                min={8}
                max={24}
                value={draft.rows}
                onChange={(e) => handleResizeMap(draft.cols, Number(e.target.value))}
                className="mt-0.5 w-full rounded-lg border border-zinc-700 bg-zinc-900 px-2 py-1 text-xs text-sky-300"
              />
            </div>
            <div className="col-span-2 flex gap-1">
              {[
                { label: '16×10', c: 16, r: 10 },
                { label: '24×14', c: 24, r: 14 },
                { label: '30×18', c: 30, r: 18 },
              ].map((p) => (
                <button
                  key={p.label}
                  onClick={() => handleResizeMap(p.c, p.r)}
                  className={`flex-1 rounded-md border py-1 text-[10px] font-bold transition ${
                    draft.cols === p.c && draft.rows === p.r
                      ? 'border-sky-400 bg-sky-500/20 text-sky-200'
                      : 'border-zinc-700 bg-zinc-900 text-zinc-400 hover:border-zinc-500 hover:text-zinc-200'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
            <div className="col-span-2">
              <label className="text-[10px] font-bold uppercase text-zinc-400">Time of Day</label>
              <div className="mt-0.5 flex gap-1">
                {(
                  [
                    { id: 'day', label: '☀️ Day' },
                    { id: 'afternoon', label: '🌅 Afternoon' },
                    { id: 'night', label: '🌙 Night' },
                  ] as { id: TimeOfDay; label: string }[]
                ).map((tod) => {
                  const active = (draft.timeOfDay ?? 'day') === tod.id;
                  return (
                    <button
                      key={tod.id}
                      type="button"
                      onClick={() => updateDraft({ ...draft, timeOfDay: tod.id })}
                      className={`flex-1 rounded-md border py-1 text-[10px] font-bold transition ${
                        active
                          ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                          : 'border-zinc-700 bg-zinc-900 text-zinc-400 hover:border-zinc-500 hover:text-zinc-200'
                      }`}
                    >
                      {tod.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Visual Tile Palette (Compact Tile-Only Grid + Hover Info) */}
          <div>
            <div className="mb-1.5 flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-zinc-400">
              <span>Select Tile to Paint</span>
              <span className="text-[10px] font-medium normal-case text-zinc-500">
                Hover for info
              </span>
            </div>
            <div
              className="grid grid-cols-4 gap-1.5"
              onMouseLeave={() => setHoveredBrush(null)}
            >
              {themeBrushes.map((b) => {
                const isSelected = toolMode === 'paint' && brush === b.type;
                return (
                  <button
                    key={b.type}
                    type="button"
                    onClick={() => {
                      setToolMode('paint');
                      setBrush(b.type);
                    }}
                    onMouseEnter={() => setHoveredBrush(b)}
                    onFocus={() => setHoveredBrush(b)}
                    onBlur={() => setHoveredBrush(null)}
                    title={`${b.label} — ${b.hint}`}
                    aria-label={`${b.label}: ${b.hint}`}
                    className={`relative flex aspect-square items-center justify-center rounded-xl border-2 p-1.5 transition ${
                      isSelected
                        ? 'border-white bg-white/15 shadow-md'
                        : 'border-zinc-800 bg-zinc-900/90 hover:border-zinc-500 hover:bg-zinc-800/80'
                    }`}
                  >
                    <TilePreviewIcon tile={b.type} theme={draft.theme} sizeClass="h-full w-full" />
                    {isSelected && (
                      <span className="absolute right-1 top-1 h-2 w-2 rounded-full bg-red-500 ring-1 ring-black/60" />
                    )}
                  </button>
                );
              })}
            </div>
            <div className="mt-1.5 flex min-h-[28px] items-center justify-between rounded-lg border border-zinc-800/90 bg-zinc-950/80 px-2.5 py-1 text-xs">
              {(() => {
                const info = hoveredBrush ?? activeBrushDef;
                return (
                  <>
                    <span className="font-bold text-amber-300">{info.label}</span>
                    <span className="truncate pl-2 text-[11px] text-zinc-400">{info.hint}</span>
                  </>
                );
              })()}
            </div>
          </div>

          {/* Brush Size & Paint Tools */}
          <div className="border-t border-zinc-800 pt-2.5">
            <div className="mb-1.5 flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-zinc-400">
              <span>Brush Size & Tools</span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={handleUndo}
                  disabled={undoStackRef.current.length === 0}
                  title="Undo (Ctrl+Z)"
                  className="rounded-md border border-zinc-700 bg-zinc-900 p-1 text-zinc-300 hover:border-zinc-500 hover:text-white disabled:opacity-35"
                >
                  <Undo2 className="h-3 w-3" />
                </button>
                <button
                  type="button"
                  onClick={handleRedo}
                  disabled={redoStackRef.current.length === 0}
                  title="Redo (Ctrl+Y)"
                  className="rounded-md border border-zinc-700 bg-zinc-900 p-1 text-zinc-300 hover:border-zinc-500 hover:text-white disabled:opacity-35"
                >
                  <Redo2 className="h-3 w-3" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-6 gap-1">
              {BRUSH_SIZES.map((sz) => {
                const active = toolMode === 'paint' && paintTool === 'brush' && brushSize === sz;
                return (
                  <button
                    key={sz}
                    type="button"
                    onClick={() => {
                      setToolMode('paint');
                      setPaintTool('brush');
                      setBrushSize(sz);
                    }}
                    title={`${sz}×${sz} Brush (Key ${sz})`}
                    className={`rounded-lg border py-1 text-[11px] font-bold transition ${
                      active
                        ? 'border-amber-400 bg-amber-400/20 text-amber-200'
                        : 'border-zinc-700 bg-zinc-900 text-zinc-300 hover:border-zinc-500 hover:text-white'
                    }`}
                  >
                    {sz}×{sz}
                  </button>
                );
              })}
            </div>

            <div className="mt-1.5 grid grid-cols-3 gap-1.5">
              {(
                [
                  { id: 'brush', label: 'Brush', icon: Paintbrush, hint: 'Paint N×N area' },
                  { id: 'rect', label: 'Box', icon: Square, hint: 'Drag rectangle' },
                  { id: 'fill', label: 'Fill', icon: PaintBucket, hint: 'Flood fill area' },
                ] as const
              ).map((t) => {
                const Icon = t.icon;
                const active = toolMode === 'paint' && paintTool === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => {
                      setToolMode('paint');
                      setPaintTool(t.id);
                    }}
                    title={t.hint}
                    className={`flex items-center justify-center gap-1 rounded-lg border py-1.5 text-[11px] font-bold transition ${
                      active
                        ? 'border-white bg-white text-black'
                        : 'border-zinc-700 bg-zinc-900 text-zinc-300 hover:border-zinc-500 hover:text-white'
                    }`}
                  >
                    <Icon className="h-3 w-3" />
                    {t.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Custom Loop Route Tool */}
          <div className="border-t border-zinc-800 pt-2.5">
            <div className="mb-1.5 text-[11px] font-bold uppercase tracking-wider text-zinc-400">
              Enemy Path & Loops
            </div>
            <div className="flex gap-1.5">
              <button
                onClick={handleEnterRouteMode}
                className={`flex flex-1 items-center justify-center gap-1.5 rounded-xl border-2 py-2 text-xs font-bold transition ${
                  toolMode === 'route'
                    ? 'border-white bg-white text-black'
                    : 'border-zinc-700 bg-zinc-900 text-zinc-200 hover:border-zinc-500'
                }`}
              >
                <Route className="h-3.5 w-3.5" />
                Draw Loop
              </button>
              {draft.customWaypoints && (
                <button
                  onClick={handleClearCustomRoute}
                  className="rounded-xl border border-zinc-700 bg-zinc-900 px-2.5 py-2 text-xs font-semibold text-zinc-300 hover:border-zinc-500 hover:text-white"
                  title="Revert to automatic shortest path"
                >
                  Auto
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Save Button at Bottom of Sidebar */}
        <div className="border-t border-zinc-800 pt-2.5">
          <button
            onClick={handleSave}
            className="pixel-btn flex w-full items-center justify-center gap-2 bg-emerald-600 py-2.5 text-xs text-white"
          >
            <Save className="h-4 w-4" />
            {savedToast ? 'SAVED!' : dirty ? 'SAVE MAP *' : 'SAVE MAP'}
          </button>
        </div>
      </div>

      {/* Fixed Right Area: Active Tool Banner + Full-Fit Canvas (No Scrollbars!) */}
      <div className="pixel-card flex min-h-0 flex-col gap-2 p-3">
        {/* Top Banner: Crystal-Clear Selected Tool + Path Status */}
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 rounded-xl border border-zinc-800 bg-zinc-950/80 px-3.5 py-2">
          <div className="flex items-center gap-2.5">
            {toolMode === 'route' ? (
              <>
                <div className="flex h-6 w-6 items-center justify-center rounded-md bg-white text-black">
                  <Route className="h-4 w-4" />
                </div>
                <span className="text-xs font-bold text-white">
                  DRAWING ROUTE / LOOP
                  <span className="ml-2 font-normal text-zinc-400">
                    Left-drag along road · Right-click to undo
                  </span>
                </span>
              </>
            ) : (
              <>
                <TilePreviewIcon
                  tile={activeBrushDef.type}
                  theme={draft.theme}
                  sizeClass="h-7 w-7 border-white"
                />
                <span className="text-xs font-bold text-white">
                  SELECTED: <span className="text-amber-300">{activeBrushDef.label}</span>
                  <span className="ml-1.5 rounded bg-zinc-800 px-1.5 py-0.5 text-[10px] font-bold text-zinc-200">
                    {paintTool === 'fill'
                      ? 'FILL'
                      : paintTool === 'rect'
                        ? 'BOX'
                        : `${activeBrushDef.type === 'exit' ? 1 : brushSize}×${activeBrushDef.type === 'exit' ? 1 : brushSize}`}
                  </span>
                  <span className="ml-2 font-normal text-zinc-400">
                    ({activeBrushDef.hint}) · Left-click place · Right-click erase
                  </span>
                </span>
              </>
            )}
          </div>

          <div className="flex items-center gap-3 text-xs">
            <label className="flex cursor-pointer items-center gap-1.5 text-zinc-300">
              <input
                type="checkbox"
                checked={draft.connectHills !== false}
                onChange={(e) => updateDraft({ ...draft, connectHills: e.target.checked })}
                className="accent-emerald-400"
              />
              Connect Hills
            </label>

            <label className="flex cursor-pointer items-center gap-1.5 text-zinc-300">
              <input
                type="checkbox"
                checked={showPathLine}
                onChange={(e) => setShowPathLine(e.target.checked)}
                className="accent-zinc-300"
              />
              Path Line
            </label>

            <div
              className={`flex items-center gap-1 font-semibold ${
                routeCheck.valid ? 'text-emerald-400' : 'text-rose-400'
              }`}
            >
              {routeCheck.valid ? (
                <>
                  <CheckCircle2 className="h-4 w-4" />
                  {routeCheck.isCustom
                    ? `Custom Loop (${routeCheck.waypoints.length})`
                    : routeCheck.lanes.length > 1
                      ? `Valid · ${routeCheck.lanes.length} Castles`
                      : `Valid (${routeCheck.waypoints.length})`}
                </>
              ) : (
                <>
                  <XCircle className="h-4 w-4" />
                  {routeCheck.error}
                </>
              )}
            </div>
          </div>
        </div>

        {/* Fixed Full-Fit Canvas Container (Zero Scroll) */}
        <div className="flex min-h-0 flex-1 items-center justify-center overflow-hidden rounded-xl border border-zinc-800 bg-zinc-950 p-2 select-none">
          <canvas
            ref={canvasRef}
            width={draft.cols * EDITOR_TILE_PX}
            height={draft.rows * EDITOR_TILE_PX}
            onMouseDown={handleCanvasDown}
            onMouseMove={handleCanvasMove}
            onMouseUp={handleCanvasUp}
            onMouseLeave={() => {
              rectStartRef.current = null;
              pointerActionRef.current = 'none';
              setHoverTile(null);
            }}
            onContextMenu={(e) => e.preventDefault()}
            className="pixel-canvas max-h-full max-w-full cursor-crosshair rounded-lg object-contain shadow-2xl"
          />
        </div>
      </div>
    </div>
  );
};
