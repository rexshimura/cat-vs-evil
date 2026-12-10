import { CAT_BALANCE, ENEMY_MODIFIER_BALANCE } from '../config/unitBalance';
import { GridPoint, MapConfig, MapTheme, TileType, TowerConfig } from '../types/game';
import { ActiveEnemy, GameEngine, PlacedTower } from './GameEngine';
import {
  drawCatUnit,
  drawComicExplosion,
  drawEnemyDeath,
  drawEnemyUnit,
  getDemocatGrenadeImage,
  getEnemySpriteHeight,
} from './VectorArt';

export const TILE_SIZE = 64;

interface ThemePalette {
  groundA: string;
  groundB: string;
  groundDetail: string;
  hillTop: string;
  hillEdge: string;
  hillCliff: string;
  pathA: string;
  pathB: string;
  pathPebble: string;
  blockedBg: string;
  blockedAccent: string;
}

const THEMES: Record<MapTheme, ThemePalette> = {
  grass: {
    groundA: '#7eb84c',
    groundB: '#74ae44',
    groundDetail: '#98cf60',
    hillTop: '#8cc958',
    hillEdge: '#b0e37b',
    hillCliff: '#4d7830',
    pathA: '#c4b5a2',
    pathB: '#5c5045',
    pathPebble: '#b3a38f',
    blockedBg: '#5a9435',
    blockedAccent: '#3a6621',
  },
  desert: {
    groundA: '#c7a46c',
    groundB: '#bc9962',
    groundDetail: '#d9b982',
    hillTop: '#ddb77a',
    hillEdge: '#f0cf99',
    hillCliff: '#8f6b3a',
    pathA: '#9e8b76',
    pathB: '#594b3e',
    pathPebble: '#8c7a66',
    blockedBg: '#9e7d4b',
    blockedAccent: '#755a32',
  },
  obsidian: {
    groundA: '#24222c',
    groundB: '#1f1d26',
    groundDetail: '#312f3d',
    hillTop: '#3e3d4c',
    hillEdge: '#5c5b70',
    hillCliff: '#17161e',
    pathA: '#4c4657',
    pathB: '#282330',
    pathPebble: '#3a3444',
    blockedBg: '#4c4b59',
    blockedAccent: '#2b2a34',
  },
};

export interface RenderOptions {
  hoverTile: { gx: number; gy: number } | null;
  placingTower: TowerConfig | null;
  selectedTowerId: string | null;
  timeMs: number;
}

export function renderMapTiles(
  ctx: CanvasRenderingContext2D,
  map: MapConfig,
  tileSize: number,
  timeMs = 0
): void {
  ctx.imageSmoothingEnabled = true;
  const pal = THEMES[map.theme] ?? THEMES.grass;
  const r = Math.max(2, tileSize * 0.12);
  const isRoad = (t: TileType) => t === 'path' || t === 'spawn' || t === 'exit';
  const tileAt = (x: number, y: number): TileType | null =>
    x >= 0 && y >= 0 && x < map.cols && y < map.rows ? map.tiles[y][x] : null;
  const bridgeSurface = (x: number, y: number): 'water' | 'hole' | 'lava' => {
    const neighbors = [tileAt(x - 1, y), tileAt(x + 1, y), tileAt(x, y - 1), tileAt(x, y + 1)];
    if (neighbors.includes('water')) return 'water';
    if (neighbors.includes('lava')) return 'lava';
    if (neighbors.includes('hole')) return 'hole';
    return 'water';
  };
  const isWaterAt = (x: number, y: number) => {
    const t = tileAt(x, y);
    return t === 'water' || (t === 'bridge' && bridgeSurface(x, y) === 'water');
  };
  const isHoleAt = (x: number, y: number) => {
    const t = tileAt(x, y);
    return t === 'hole' || (t === 'bridge' && bridgeSurface(x, y) === 'hole');
  };
  const isLavaAt = (x: number, y: number) => {
    const t = tileAt(x, y);
    return t === 'lava' || (t === 'bridge' && bridgeSurface(x, y) === 'lava');
  };

  // Pass 1: Base terrain (ground, hill, animated bushes)
  for (let y = 0; y < map.rows; y++) {
    for (let x = 0; x < map.cols; x++) {
      const tile: TileType = map.tiles[y][x];
      const ox = x * tileSize;
      const oy = y * tileSize;
      const alt = (x + y) % 2 === 0;

      // Always paint base ground first so rounded road corners sit naturally on grass/sand
      ctx.fillStyle = alt ? pal.groundA : pal.groundB;
      ctx.fillRect(ox, oy, tileSize, tileSize);

      if (tile === 'ground') {
        const hash = (x * 31 + y * 17) % 11;
        // Soft sunlit grass patch
        ctx.fillStyle = pal.groundDetail;
        ctx.globalAlpha = 0.35;
        ctx.beginPath();
        ctx.ellipse(
          ox + tileSize * (0.35 + (hash % 3) * 0.14),
          oy + tileSize * (0.4 + ((hash + 1) % 3) * 0.12),
          tileSize * 0.28,
          tileSize * 0.2,
          0.3,
          0,
          Math.PI * 2
        );
        ctx.fill();
        ctx.globalAlpha = 1;

        if (tileSize >= 28 && map.theme === 'grass') {
          // Hand-drawn outlined grass tufts (matching reference tileset)
          const drawOutlinedTuft = (tx: number, ty: number, scale: number) => {
            ctx.save();
            ctx.translate(tx, ty);
            ctx.scale(scale, scale);
            ctx.fillStyle = '#8ccf55';
            ctx.strokeStyle = '#2d471d';
            ctx.lineWidth = 1.6;
            ctx.lineJoin = 'round';
            ctx.beginPath();
            ctx.moveTo(-6, 3);
            ctx.quadraticCurveTo(-7, -4, -9, -5);
            ctx.quadraticCurveTo(-4, -3, -3, 1);
            ctx.quadraticCurveTo(-1, -7, 0, -9);
            ctx.quadraticCurveTo(2, -5, 2, 1);
            ctx.quadraticCurveTo(5, -5, 8, -6);
            ctx.quadraticCurveTo(7, -1, 5, 3);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
            ctx.restore();
          };

          if (hash % 3 === 0) {
            drawOutlinedTuft(ox + tileSize * 0.26, oy + tileSize * 0.28, 0.85);
            drawOutlinedTuft(ox + tileSize * 0.74, oy + tileSize * 0.76, 0.95);
          } else if (hash % 3 === 1) {
            drawOutlinedTuft(ox + tileSize * 0.72, oy + tileSize * 0.26, 0.8);
          } else {
            drawOutlinedTuft(ox + tileSize * 0.28, oy + tileSize * 0.74, 0.85);
          }

          // Tiny yellow & sky-blue wildflowers
          if (hash % 2 === 0) {
            const drawFlower = (fx: number, fy: number, petal: string) => {
              ctx.fillStyle = petal;
              ctx.beginPath();
              ctx.arc(fx - 2, fy, 1.7, 0, Math.PI * 2);
              ctx.arc(fx + 2, fy, 1.7, 0, Math.PI * 2);
              ctx.arc(fx, fy - 2, 1.7, 0, Math.PI * 2);
              ctx.arc(fx, fy + 2, 1.7, 0, Math.PI * 2);
              ctx.fill();
              ctx.fillStyle = '#fef08a';
              ctx.beginPath();
              ctx.arc(fx, fy, 1.2, 0, Math.PI * 2);
              ctx.fill();
            };
            drawFlower(ox + tileSize * 0.75, oy + tileSize * 0.34, '#fde047');
            if (hash % 4 === 0) {
              drawFlower(ox + tileSize * 0.28, oy + tileSize * 0.68, '#7dd3fc');
            }
          }
        } else if (tileSize >= 28 && map.theme === 'desert') {
          // Subtle desert sand ripples and dry pebbles
          ctx.strokeStyle = 'rgba(138, 104, 58, 0.28)';
          ctx.lineWidth = 1.3;
          ctx.lineCap = 'round';
          if (hash % 2 === 0) {
            ctx.beginPath();
            ctx.moveTo(ox + tileSize * 0.2, oy + tileSize * 0.34);
            ctx.quadraticCurveTo(ox + tileSize * 0.44, oy + tileSize * 0.28, ox + tileSize * 0.68, oy + tileSize * 0.36);
            ctx.stroke();
          }
          if (hash % 3 === 0) {
            ctx.fillStyle = 'rgba(120, 90, 50, 0.35)';
            ctx.beginPath();
            ctx.ellipse(ox + tileSize * 0.72, oy + tileSize * 0.72, 2.6, 1.8, 0.4, 0, Math.PI * 2);
            ctx.ellipse(ox + tileSize * 0.64, oy + tileSize * 0.76, 1.7, 1.2, -0.2, 0, Math.PI * 2);
            ctx.fill();
          }
        } else if (tileSize >= 28 && map.theme === 'obsidian') {
          // Evil Graveyard soil details: eerie dark-moss tufts, cracked pebbles & tiny bone shards
          if (hash % 3 === 0) {
            const tx = ox + tileSize * (hash % 2 === 0 ? 0.28 : 0.72);
            const ty = oy + tileSize * (hash % 2 === 0 ? 0.74 : 0.3);
            ctx.save();
            ctx.translate(tx, ty);
            ctx.scale(0.8, 0.8);
            ctx.fillStyle = '#47554b';
            ctx.strokeStyle = '#131318';
            ctx.lineWidth = 1.5;
            ctx.lineJoin = 'round';
            ctx.beginPath();
            ctx.moveTo(-5, 3);
            ctx.quadraticCurveTo(-7, -3, -8, -5);
            ctx.quadraticCurveTo(-3, -2, -2, 1);
            ctx.quadraticCurveTo(0, -6, 1, -8);
            ctx.quadraticCurveTo(3, -3, 3, 1);
            ctx.quadraticCurveTo(6, -4, 8, -5);
            ctx.quadraticCurveTo(6, 0, 4, 3);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
            ctx.restore();
          }
          if (hash % 5 === 0) {
            // Tiny weathered pebble or bone fleck on graveyard ground
            ctx.fillStyle = hash === 5 ? 'rgba(212, 212, 216, 0.25)' : 'rgba(92, 90, 110, 0.38)';
            ctx.beginPath();
            ctx.ellipse(ox + tileSize * 0.72, oy + tileSize * 0.66, 2.4, 1.3, 0.35, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      } else if (tile === 'hill' && map.connectHills === false) {
        // Soft drop shadow
        ctx.fillStyle = 'rgba(0, 0, 0, 0.26)';
        ctx.beginPath();
        ctx.roundRect(ox + 3, oy + 7, tileSize - 6, tileSize - 6, r);
        ctx.fill();

        // Cliff base with crisp storybook outline
        ctx.fillStyle = pal.hillCliff;
        ctx.strokeStyle = map.theme === 'grass' ? '#2d471d' : '#18181b';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(ox + 3, oy + 4, tileSize - 6, tileSize - 6, r);
        ctx.fill();
        ctx.stroke();

        // Elevated plateau top
        ctx.fillStyle = pal.hillTop;
        ctx.beginPath();
        ctx.roundRect(ox + 4, oy + 3, tileSize - 8, tileSize - 12, r * 0.85);
        ctx.fill();

        // Subtle sunlit top bevel
        ctx.strokeStyle = pal.hillEdge;
        ctx.lineWidth = Math.max(1.2, tileSize * 0.035);
        ctx.beginPath();
        ctx.roundRect(ox + 5.5, oy + 4.5, tileSize - 11, tileSize - 15, r * 0.7);
        ctx.stroke();
      } else if (tile === 'blocked') {
        drawBlockedProp(ctx, map.theme, pal, ox, oy, tileSize, timeMs, x, y);
      } else if (tile === 'tree') {
        drawTreeProp(ctx, map.theme, ox, oy, tileSize, timeMs, x, y);
      } else if (tile === 'rock') {
        drawRockProp(ctx, map.theme, ox, oy, tileSize, x, y);
      }

      // Ultra-subtle tile grid line on non-road tiles
      if (!isRoad(tile)) {
        ctx.strokeStyle = 'rgba(0, 0, 0, 0.07)';
        ctx.lineWidth = 1;
        ctx.strokeRect(ox + 0.5, oy + 0.5, tileSize - 1, tileSize - 1);
      }
    }
  }

  // Pass 1.4: Conditional Connected Hills (auto-tiling adjacent `hill` tiles into unified plateaus)
  if (map.connectHills !== false) {
    const isHill = (x: number, y: number) =>
      x >= 0 && y >= 0 && x < map.cols && y < map.rows && map.tiles[y][x] === 'hill';
    const r = Math.max(4, tileSize * 0.16);
    const pad = 3;
    const cliffLip = 7;
    const outlineColor = map.theme === 'grass' ? '#2d471d' : '#18181b';

    const buildTileRect = (x: number, y: number, topInset: number, botInset: number) => {
      const top = y === 0 || isHill(x, y - 1);
      const right = x === map.cols - 1 || isHill(x + 1, y);
      const bottom = y === map.rows - 1 || isHill(x, y + 1);
      const left = x === 0 || isHill(x - 1, y);
      const rx = x * tileSize + (left ? 0 : pad);
      const ry = y * tileSize + (top ? 0 : topInset);
      const rw = tileSize - (left ? 0 : pad) - (right ? 0 : pad);
      const rh = tileSize - (top ? 0 : topInset) - (bottom ? 0 : botInset);
      const radii: [number, number, number, number] = [
        !top && !left ? r : 0,
        !top && !right ? r : 0,
        !bottom && !right ? r : 0,
        !bottom && !left ? r : 0,
      ];
      return { rx, ry, rw, rh, radii, top, right, bottom, left };
    };

    // 1. Unified ground shadow under hills
    ctx.fillStyle = 'rgba(0, 0, 0, 0.24)';
    for (let y = 0; y < map.rows; y++) {
      for (let x = 0; x < map.cols; x++) {
        if (!isHill(x, y)) continue;
        const { rx, ry, rw, rh, radii } = buildTileRect(x, y, 7, -1);
        ctx.beginPath();
        ctx.roundRect(rx, ry, rw, rh, radii);
        ctx.fill();
      }
    }

    // 2. Outer dark cliff outline pass
    ctx.fillStyle = outlineColor;
    for (let y = 0; y < map.rows; y++) {
      for (let x = 0; x < map.cols; x++) {
        if (!isHill(x, y)) continue;
        const { rx, ry, rw, rh, radii } = buildTileRect(x, y, 2, 0);
        ctx.beginPath();
        ctx.roundRect(rx - 2, ry - 1, rw + 4, rh + 3, radii);
        ctx.fill();
      }
    }

    // 3. Unified cliff base fill (erases internal seams between connected hills)
    ctx.fillStyle = pal.hillCliff;
    for (let y = 0; y < map.rows; y++) {
      for (let x = 0; x < map.cols; x++) {
        if (!isHill(x, y)) continue;
        const { rx, ry, rw, rh, radii } = buildTileRect(x, y, 3, 1);
        ctx.beginPath();
        ctx.roundRect(rx, ry, rw, rh, radii);
        ctx.fill();
      }
    }

    // 4. Unified elevated plateau top (exposes cliff lip only on non-connected bottom edges)
    ctx.fillStyle = pal.hillTop;
    for (let y = 0; y < map.rows; y++) {
      for (let x = 0; x < map.cols; x++) {
        if (!isHill(x, y)) continue;
        const { rx, ry, rw, rh, radii, left, right, top } = buildTileRect(x, y, 3, cliffLip);
        ctx.beginPath();
        ctx.roundRect(
          rx + (left ? 0 : 1),
          ry + (top ? 0 : 0.5),
          rw - (left ? 0 : 1) - (right ? 0 : 1),
          rh,
          radii
        );
        ctx.fill();
      }
    }

    // 4.5 Subtle hill plateau surface texture & exposed cliff strata details
    for (let y = 0; y < map.rows; y++) {
      for (let x = 0; x < map.cols; x++) {
        if (!isHill(x, y)) continue;
        const ox = x * tileSize;
        const oy = y * tileSize;
        const hash = (x * 29 + y * 17) % 7;

        // Soft sunlit plateau patch
        if (tileSize >= 24 && hash % 2 === 0) {
          ctx.fillStyle = pal.hillEdge;
          ctx.globalAlpha = 0.2;
          ctx.beginPath();
          ctx.ellipse(
            ox + tileSize * (0.38 + (hash % 3) * 0.12),
            oy + tileSize * (0.36 + ((hash + 1) % 3) * 0.1),
            tileSize * 0.24,
            tileSize * 0.16,
            0.25,
            0,
            Math.PI * 2
          );
          ctx.fill();
          ctx.globalAlpha = 1;
        }

        // Tiny subtle grass/pebble accent on hill top
        if (tileSize >= 32 && hash === 0) {
          ctx.fillStyle = pal.hillCliff;
          ctx.globalAlpha = 0.28;
          ctx.beginPath();
          ctx.arc(ox + tileSize * 0.7, oy + tileSize * 0.62, 2.2, 0, Math.PI * 2);
          ctx.arc(ox + tileSize * 0.77, oy + tileSize * 0.65, 1.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalAlpha = 1;
        }

        // Vertical cliff strata ticks on exposed bottom cliff face
        const bottom = y === map.rows - 1 || isHill(x, y + 1);
        if (!bottom && tileSize >= 28) {
          ctx.strokeStyle = 'rgba(0, 0, 0, 0.22)';
          ctx.lineWidth = 1.4;
          ctx.lineCap = 'round';
          const cy = oy + tileSize - cliffLip * 0.55;
          ctx.beginPath();
          ctx.moveTo(ox + tileSize * 0.3, cy - 1.5);
          ctx.lineTo(ox + tileSize * 0.3, cy + 2);
          ctx.moveTo(ox + tileSize * 0.68, cy - 1.5);
          ctx.lineTo(ox + tileSize * 0.68, cy + 2);
          ctx.stroke();
        }
      }
    }

    // 5. Crisp sunlit top edge highlight along exposed top borders + subtle tile grid hint
    ctx.strokeStyle = pal.hillEdge;
    ctx.lineWidth = Math.max(1.4, tileSize * 0.036);
    ctx.lineCap = 'round';
    for (let y = 0; y < map.rows; y++) {
      for (let x = 0; x < map.cols; x++) {
        if (!isHill(x, y)) continue;
        const top = y === 0 || isHill(x, y - 1);
        const left = x === 0 || isHill(x - 1, y);
        const right = x === map.cols - 1 || isHill(x + 1, y);
        if (!top) {
          const lx = x * tileSize + (left ? 0 : pad + r * 0.55);
          const rx = (x + 1) * tileSize - (right ? 0 : pad + r * 0.55);
          const hy = y * tileSize + 5;
          ctx.beginPath();
          ctx.moveTo(lx, hy);
          ctx.lineTo(rx, hy);
          ctx.stroke();
        }
      }
    }
  }

  // Pass 1.5: Seamlessly connected Water, Deep Hole (chasm), and Lava pools
  const strokeConnectedSegments = (
    pred: (x: number, y: number) => boolean,
    color: string,
    width: number,
    yOffset = 0,
    compositeOp: GlobalCompositeOperation = 'source-over'
  ) => {
    ctx.save();
    ctx.globalCompositeOperation = compositeOp;
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = width;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    const halfW = width / 2;
    const filletR = tileSize - halfW;
    const drawInnerFillet = (
      px: number,
      py: number,
      ax1: number,
      ay1: number,
      ox: number,
      oy: number,
      ax2: number,
      ay2: number,
      startAngle: number
    ) => {
      if (filletR <= 0) return;
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(ax1, ay1);
      ctx.arc(ox, oy, filletR, startAngle, startAngle - Math.PI / 2, true);
      ctx.lineTo(ax2, ay2);
      ctx.closePath();
      ctx.fill();
    };

    for (let y = 0; y < map.rows; y++) {
      for (let x = 0; x < map.cols; x++) {
        const cx = (x + 0.5) * tileSize;
        const cy = (y + 0.5) * tileSize + yOffset;

        // Smooth concave (inner) corners for L-shaped 2x2 neighborhoods
        if (x + 1 < map.cols && y + 1 < map.rows) {
          const tl = pred(x, y);
          const tr = pred(x + 1, y);
          const bl = pred(x, y + 1);
          const br = pred(x + 1, y + 1);
          if (tl && tr && bl && !br) {
            drawInnerFillet(cx, cy, cx + tileSize, cy, cx + tileSize, cy + tileSize, cx, cy + tileSize, -Math.PI / 2);
          } else if (tl && tr && !bl && br) {
            drawInnerFillet(cx + tileSize, cy, cx + tileSize, cy + tileSize, cx, cy + tileSize, cx, cy, 0);
          } else if (tl && !tr && bl && br) {
            drawInnerFillet(cx, cy + tileSize, cx, cy, cx + tileSize, cy, cx + tileSize, cy + tileSize, Math.PI);
          } else if (!tl && tr && bl && br) {
            drawInnerFillet(cx + tileSize, cy + tileSize, cx, cy + tileSize, cx, cy, cx + tileSize, cy, Math.PI / 2);
          }
        }

        if (!pred(x, y)) continue;

        ctx.beginPath();
        ctx.arc(cx, cy, halfW, 0, Math.PI * 2);
        ctx.fill();

        if (x + 1 < map.cols && pred(x + 1, y)) {
          ctx.beginPath();
          ctx.moveTo(cx, cy);
          ctx.lineTo(cx + tileSize, cy);
          ctx.stroke();
        }
        if (y + 1 < map.rows && pred(x, y + 1)) {
          ctx.beginPath();
          ctx.moveTo(cx, cy);
          ctx.lineTo(cx, cy + tileSize);
          ctx.stroke();
        }

        // Extend flush to map borders so rivers/lava/pits connect cleanly to the edge
        const borderExt = tileSize * 0.55;
        if (x === 0) {
          ctx.beginPath();
          ctx.moveTo(cx, cy);
          ctx.lineTo(cx - borderExt, cy);
          ctx.stroke();
        }
        if (x === map.cols - 1) {
          ctx.beginPath();
          ctx.moveTo(cx, cy);
          ctx.lineTo(cx + borderExt, cy);
          ctx.stroke();
        }
        if (y === 0) {
          ctx.beginPath();
          ctx.moveTo(cx, cy);
          ctx.lineTo(cx, cy - borderExt);
          ctx.stroke();
        }
        if (y === map.rows - 1) {
          ctx.beginPath();
          ctx.moveTo(cx, cy);
          ctx.lineTo(cx, cy + borderExt);
          ctx.stroke();
        }

        // Kiss adjacent hill outlines cleanly without leaving a grass sliver
        const hillExt = tileSize * 0.065;
        if (tileAt(x - 1, y) === 'hill') {
          ctx.beginPath();
          ctx.moveTo(cx, cy);
          ctx.lineTo(cx - hillExt, cy);
          ctx.stroke();
        }
        if (tileAt(x + 1, y) === 'hill') {
          ctx.beginPath();
          ctx.moveTo(cx, cy);
          ctx.lineTo(cx + hillExt, cy);
          ctx.stroke();
        }
        if (tileAt(x, y - 1) === 'hill') {
          ctx.beginPath();
          ctx.moveTo(cx, cy);
          ctx.lineTo(cx, cy - hillExt);
          ctx.stroke();
        }
        if (tileAt(x, y + 1) === 'hill') {
          ctx.beginPath();
          ctx.moveTo(cx, cy);
          ctx.lineTo(cx, cy + hillExt);
          ctx.stroke();
        }

        // Fill diagonal interior cleanly when 2x2 block exists
        if (
          x + 1 < map.cols &&
          y + 1 < map.rows &&
          pred(x + 1, y) &&
          pred(x, y + 1) &&
          pred(x + 1, y + 1)
        ) {
          ctx.fillRect(cx, cy, tileSize, tileSize);
        }

        // Fill flush between adjacent border tiles so no notches appear along map edges
        const topEdge = Math.min(0, cy - borderExt);
        if (y === 0 && x + 1 < map.cols && pred(x + 1, y)) {
          ctx.fillRect(cx, topEdge, tileSize, cy - topEdge);
        }
        if (y === map.rows - 1 && x + 1 < map.cols && pred(x + 1, y)) {
          ctx.fillRect(cx, cy, tileSize, borderExt);
        }
        if (x === 0 && y + 1 < map.rows && pred(x, y + 1)) {
          ctx.fillRect(cx - borderExt, cy, borderExt, tileSize);
        }
        if (x === map.cols - 1 && y + 1 < map.rows && pred(x, y + 1)) {
          ctx.fillRect(cx, cy, borderExt, tileSize);
        }

        // Fill outer map corner quadrants when a tile sits on a map corner
        if (x === 0 && y === 0) {
          ctx.fillRect(cx - borderExt, topEdge, borderExt, cy - topEdge);
        }
        if (x === map.cols - 1 && y === 0) {
          ctx.fillRect(cx, topEdge, borderExt, cy - topEdge);
        }
        if (x === 0 && y === map.rows - 1) {
          ctx.fillRect(cx - borderExt, cy, borderExt, borderExt);
        }
        if (x === map.cols - 1 && y === map.rows - 1) {
          ctx.fillRect(cx, cy, borderExt, borderExt);
        }
      }
    }
    ctx.restore();
  };

  // 1.5a: Deep Hole / Chasm with 3D stepped inner cliff wall & abyssal void (or open sky if border-connected)
  const openHoleGrid: boolean[][] = Array.from({ length: map.rows }, () =>
    Array.from({ length: map.cols }, () => false)
  );
  if (map.cols > 1 && map.rows > 1) {
    const queue: [number, number][] = [];
    for (let y = 0; y < map.rows; y++) {
      for (let x = 0; x < map.cols; x++) {
        const onBorder = x === 0 || y === 0 || x === map.cols - 1 || y === map.rows - 1;
        if (onBorder && isHoleAt(x, y)) {
          openHoleGrid[y][x] = true;
          queue.push([x, y]);
        }
      }
    }
    while (queue.length > 0) {
      const [cx, cy] = queue.shift()!;
      for (const [nx, ny] of [
        [cx + 1, cy],
        [cx - 1, cy],
        [cx, cy + 1],
        [cx, cy - 1],
      ]) {
        if (nx < 0 || ny < 0 || nx >= map.cols || ny >= map.rows) continue;
        if (openHoleGrid[ny][nx] || !isHoleAt(nx, ny)) continue;
        openHoleGrid[ny][nx] = true;
        queue.push([nx, ny]);
      }
    }
  }
  const isOpenHoleAt = (x: number, y: number) =>
    x >= 0 && y >= 0 && x < map.cols && y < map.rows && openHoleGrid[y][x];
  const isClosedHoleAt = (x: number, y: number) => isHoleAt(x, y) && !isOpenHoleAt(x, y);

  const holePal =
    map.theme === 'desert'
      ? { rim: '#87643b', wallTop: '#593f22', wallDeep: '#2e1f11', voidCore: '#080605' }
      : map.theme === 'obsidian'
        ? { rim: '#2c2938', wallTop: '#1e1b29', wallDeep: '#12101a', voidCore: '#050408' }
        : { rim: '#4f3f2d', wallTop: '#33271b', wallDeep: '#1c150f', voidCore: '#060608' };

  strokeConnectedSegments(isHoleAt, holePal.rim, tileSize * 0.94, 0);
  strokeConnectedSegments(isHoleAt, holePal.wallTop, tileSize * 0.86, tileSize * 0.02);
  strokeConnectedSegments(isHoleAt, holePal.wallDeep, tileSize * 0.74, tileSize * 0.08);
  strokeConnectedSegments(isClosedHoleAt, holePal.voidCore, tileSize * 0.58, tileSize * 0.13);
  strokeConnectedSegments(isOpenHoleAt, '#000000', tileSize * 0.58, tileSize * 0.13, 'destination-out');

  // Subtle vertical cliff strata & faint abyssal mist inside `hole` tiles
  for (let y = 0; y < map.rows; y++) {
    for (let x = 0; x < map.cols; x++) {
      if (map.tiles[y][x] !== 'hole') continue;
      const cx = (x + 0.5) * tileSize;
      const cy = (y + 0.5) * tileSize;
      // Top inner cliff crags when bordered by non-hole above (skip map top edge y === 0)
      if (y > 0 && !isHoleAt(x, y - 1) && tileSize >= 24) {
        ctx.strokeStyle = 'rgba(0, 0, 0, 0.35)';
        ctx.lineWidth = Math.max(1.2, tileSize * 0.025);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(cx - tileSize * 0.16, cy - tileSize * 0.34);
        ctx.lineTo(cx - tileSize * 0.14, cy - tileSize * 0.2);
        ctx.moveTo(cx + tileSize * 0.12, cy - tileSize * 0.35);
        ctx.lineTo(cx + tileSize * 0.11, cy - tileSize * 0.18);
        ctx.stroke();
      }
      // Faint drifting abyssal wisp deep inside enclosed pits only
      if (!isOpenHoleAt(x, y)) {
        const drift = Math.sin(timeMs * 0.0018 + x * 1.9 + y * 2.7);
        ctx.fillStyle = 'rgba(120, 120, 150, 0.06)';
        ctx.beginPath();
        ctx.ellipse(cx + drift * 3, cy + tileSize * 0.14, tileSize * 0.18, tileSize * 0.09, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // 1.5b: Molten Lava Pools
  strokeConnectedSegments(isLavaAt, '#2b1614', tileSize * 0.94, 0); // cooled basalt crust rim
  strokeConnectedSegments(isLavaAt, '#991b1b', tileSize * 0.86, 0); // deep crimson edge
  strokeConnectedSegments(isLavaAt, '#ea580c', tileSize * 0.74, 0); // molten orange magma
  strokeConnectedSegments(isLavaAt, '#f97316', tileSize * 0.56, 0); // bright core

  // Animated glowing magma veins & rising bubbles on `lava` tiles
  for (let y = 0; y < map.rows; y++) {
    for (let x = 0; x < map.cols; x++) {
      if (map.tiles[y][x] !== 'lava') continue;
      const cx = (x + 0.5) * tileSize;
      const cy = (y + 0.5) * tileSize;
      const pulse = Math.sin(timeMs * 0.004 + x * 2.3 + y * 1.9);

      ctx.strokeStyle = `rgba(254, 240, 138, ${(0.45 + 0.25 * pulse).toFixed(2)})`;
      ctx.lineWidth = Math.max(1.5, tileSize * 0.04);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(cx - tileSize * 0.18, cy - tileSize * 0.08 + pulse * 2);
      ctx.quadraticCurveTo(cx, cy - tileSize * 0.16 - pulse * 2, cx + tileSize * 0.16, cy - tileSize * 0.04);
      ctx.stroke();

      // Bubbling magma pop
      const bPhase = ((timeMs * 0.0014 + x * 0.37 + y * 0.53) % 1);
      const bRadius = tileSize * (0.04 + bPhase * 0.06);
      ctx.fillStyle = `rgba(253, 224, 71, ${(1 - bPhase) * 0.75})`;
      ctx.beginPath();
      ctx.arc(cx + ((x % 2 === 0 ? 1 : -1) * tileSize * 0.12), cy + tileSize * 0.1, bRadius, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // 1.5c: Sparkling Water Ponds
  const waterColors =
    map.theme === 'obsidian'
      ? { rim: '#152226', shore: '#1e393c', center: '#2a4f4d', ripple: 'rgba(167, 243, 208, 0.28)' }
      : map.theme === 'desert'
        ? { rim: '#225259', shore: '#207582', center: '#38a8b5', ripple: 'rgba(224, 247, 250, 0.45)' }
        : { rim: '#1e4d5c', shore: '#1c7ca0', center: '#38bdf8', ripple: 'rgba(224, 242, 254, 0.55)' };

  strokeConnectedSegments(isWaterAt, waterColors.rim, tileSize * 0.94); // dark pond outline
  strokeConnectedSegments(isWaterAt, waterColors.shore, tileSize * 0.86); // deeper shoreline water
  strokeConnectedSegments(isWaterAt, waterColors.center, tileSize * 0.72); // bright center

  // Animated water ripples & lily pads (or eerie mist/reeds in Evil Graveyard)
  for (let y = 0; y < map.rows; y++) {
    for (let x = 0; x < map.cols; x++) {
      if (map.tiles[y][x] !== 'water') continue;
      const cx = (x + 0.5) * tileSize;
      const cy = (y + 0.5) * tileSize;
      const shimmer = Math.sin(timeMs * 0.0035 + x * 2.1 + y * 1.7);

      // Gentle sparkle wave lines
      ctx.strokeStyle = waterColors.ripple;
      ctx.lineWidth = Math.max(1.2, tileSize * 0.03);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(cx - tileSize * 0.18 + shimmer * 3, cy - tileSize * 0.1);
      ctx.lineTo(cx + tileSize * 0.08 + shimmer * 3, cy - tileSize * 0.1);
      ctx.moveTo(cx - tileSize * 0.05 - shimmer * 2.5, cy + tileSize * 0.14);
      ctx.lineTo(cx + tileSize * 0.18 - shimmer * 2.5, cy + tileSize * 0.14);
      ctx.stroke();

      // Occasional cute lily pad (grass) or spectral swamp bubble/dead reed (obsidian)
      if ((x * 7 + y * 13) % 4 === 0 && tileSize >= 28) {
        if (map.theme === 'obsidian') {
          const bx = cx + tileSize * 0.14;
          const by = cy - tileSize * 0.12 + shimmer * 1.2;
          ctx.fillStyle = 'rgba(167, 243, 208, 0.25)';
          ctx.strokeStyle = 'rgba(94, 234, 212, 0.45)';
          ctx.lineWidth = 1.1;
          ctx.beginPath();
          ctx.arc(bx, by, tileSize * 0.07, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        } else if (map.theme === 'grass') {
          const lx = cx + tileSize * 0.16;
          const ly = cy - tileSize * 0.14 + shimmer * 1.2;
          ctx.fillStyle = '#4ade80';
          ctx.strokeStyle = '#166534';
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.arc(lx, ly, tileSize * 0.11, 0.25, Math.PI * 1.9);
          ctx.lineTo(lx, ly);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }
      }
    }
  }

  // Pass 2: Seamlessly connected continuous Road with grass-blended soft shoulder
  const strokeRoadSegments = (color: string, width: number) => {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = width;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    for (let y = 0; y < map.rows; y++) {
      for (let x = 0; x < map.cols; x++) {
        if (!isRoad(map.tiles[y][x])) continue;
        const cx = (x + 0.5) * tileSize;
        const cy = (y + 0.5) * tileSize;

        ctx.beginPath();
        ctx.arc(cx, cy, width / 2, 0, Math.PI * 2);
        ctx.fill();

        if (x + 1 < map.cols && isRoad(map.tiles[y][x + 1])) {
          ctx.beginPath();
          ctx.moveTo(cx, cy);
          ctx.lineTo(cx + tileSize, cy);
          ctx.stroke();
        }
        if (y + 1 < map.rows && isRoad(map.tiles[y + 1][x])) {
          ctx.beginPath();
          ctx.moveTo(cx, cy);
          ctx.lineTo(cx, cy + tileSize);
          ctx.stroke();
        }

        // Extend road flush into adjacent bridge tiles (bridge draws on top in Pass 3)
        const bridgeStub = tileSize * 0.52;
        ctx.save();
        ctx.lineCap = 'butt';
        if (x + 1 < map.cols && map.tiles[y][x + 1] === 'bridge') {
          ctx.beginPath();
          ctx.moveTo(cx, cy);
          ctx.lineTo(cx + bridgeStub, cy);
          ctx.stroke();
        }
        if (x - 1 >= 0 && map.tiles[y][x - 1] === 'bridge') {
          ctx.beginPath();
          ctx.moveTo(cx, cy);
          ctx.lineTo(cx - bridgeStub, cy);
          ctx.stroke();
        }
        if (y + 1 < map.rows && map.tiles[y + 1][x] === 'bridge') {
          ctx.beginPath();
          ctx.moveTo(cx, cy);
          ctx.lineTo(cx, cy + bridgeStub);
          ctx.stroke();
        }
        if (y - 1 >= 0 && map.tiles[y - 1][x] === 'bridge') {
          ctx.beginPath();
          ctx.moveTo(cx, cy);
          ctx.lineTo(cx, cy - bridgeStub);
          ctx.stroke();
        }
        ctx.restore();
      }
    }
    ctx.restore();
  };

  // Soft, low-contrast storybook dirt/stone trail so enemies pop clearly against the path
  const borderCol =
    map.theme === 'grass' ? '#857456' : map.theme === 'desert' ? '#7a5c3e' : '#2a2736';
  const baseCol =
    map.theme === 'grass' ? '#d8c8a8' : map.theme === 'desert' ? '#d4b48c' : '#4a4659';
  const centerCol =
    map.theme === 'grass' ? '#e3d5b8' : map.theme === 'desert' ? '#dfc39e' : '#58536a';

  strokeRoadSegments(borderCol, tileSize * 0.8);
  strokeRoadSegments(baseCol, tileSize * 0.72);
  strokeRoadSegments(centerCol, tileSize * 0.48);

  // Subtle, low-contrast flat stepping pebbles (no harsh dark outlines)
  if (tileSize >= 20) {
    const pebbleDark =
      map.theme === 'obsidian' ? 'rgba(255, 255, 255, 0.08)' : 'rgba(128, 108, 76, 0.18)';
    const pebbleLight =
      map.theme === 'obsidian' ? 'rgba(255, 255, 255, 0.05)' : 'rgba(255, 250, 238, 0.34)';

    const drawSoftPebble = (
      sx: number,
      sy: number,
      sw: number,
      sh: number,
      rot: number,
      fill: string
    ) => {
      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(rot);
      ctx.fillStyle = fill;
      ctx.beginPath();
      ctx.roundRect(-sw / 2, -sh / 2, sw, sh, Math.min(sw, sh) * 0.45);
      ctx.fill();
      ctx.restore();
    };

    for (let y = 0; y < map.rows; y++) {
      for (let x = 0; x < map.cols; x++) {
        if (!isRoad(map.tiles[y][x])) continue;
        const cx = (x + 0.5) * tileSize;
        const cy = (y + 0.5) * tileSize;
        const seed = (x * 13 + y * 29) % 4;
        const u = tileSize;

        // 3 gentle low-contrast surface pebbles per tile
        drawSoftPebble(
          cx - u * 0.17,
          cy - u * 0.14,
          u * 0.22,
          u * 0.14,
          -0.12 + seed * 0.05,
          pebbleDark
        );
        drawSoftPebble(
          cx + u * 0.16,
          cy + u * 0.13,
          u * 0.2,
          u * 0.13,
          0.14 - seed * 0.04,
          pebbleDark
        );
        drawSoftPebble(
          cx + u * (seed % 2 === 0 ? 0.12 : -0.11),
          cy + u * (seed < 2 ? -0.15 : 0.15),
          u * 0.15,
          u * 0.09,
          0.06,
          pebbleLight
        );
      }
    }
  }

  // Delicate, soft grass-edge wisps along grass-bordered road edges (subtle & clean)
  if (tileSize >= 28 && map.theme === 'grass') {
    const drawEdgeTuft = (tx: number, ty: number, seed: number) => {
      const sway = Math.sin(timeMs * 0.0028 + seed) * 0.9;
      ctx.save();
      ctx.translate(tx, ty);
      ctx.strokeStyle = 'rgba(82, 132, 46, 0.55)';
      ctx.lineWidth = 1.4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-2, 1);
      ctx.quadraticCurveTo(-3 + sway, -2.5, -1.5 + sway, -4);
      ctx.moveTo(1.5, 1);
      ctx.quadraticCurveTo(2.5 + sway, -2, 3.5 + sway, -3.5);
      ctx.stroke();
      ctx.restore();
    };

    for (let y = 0; y < map.rows; y++) {
      for (let x = 0; x < map.cols; x++) {
        if (!isRoad(map.tiles[y][x])) continue;
        const ox = x * tileSize;
        const oy = y * tileSize;
        const seed = x * 11 + y * 17;

        if (y > 0 && map.tiles[y - 1][x] === 'ground') {
          drawEdgeTuft(ox + tileSize * 0.28, oy + tileSize * 0.12, seed);
          drawEdgeTuft(ox + tileSize * 0.72, oy + tileSize * 0.12, seed + 3);
        }
        if (y + 1 < map.rows && map.tiles[y + 1][x] === 'ground') {
          drawEdgeTuft(ox + tileSize * 0.3, oy + tileSize * 0.88, seed + 5);
          drawEdgeTuft(ox + tileSize * 0.72, oy + tileSize * 0.88, seed + 7);
        }
        if (x > 0 && map.tiles[y][x - 1] === 'ground') {
          drawEdgeTuft(ox + tileSize * 0.12, oy + tileSize * 0.32, seed + 9);
          drawEdgeTuft(ox + tileSize * 0.12, oy + tileSize * 0.7, seed + 11);
        }
        if (x + 1 < map.cols && map.tiles[y][x + 1] === 'ground') {
          drawEdgeTuft(ox + tileSize * 0.88, oy + tileSize * 0.32, seed + 13);
          drawEdgeTuft(ox + tileSize * 0.88, oy + tileSize * 0.7, seed + 15);
        }
      }
    }
  }

  // Pass 3: Wooden Bridges over water + Spawn/Exit bases on top of the road
  const isWalkable = (t: TileType) =>
    t === 'path' || t === 'bridge' || t === 'spawn' || t === 'exit';

  for (let y = 0; y < map.rows; y++) {
    for (let x = 0; x < map.cols; x++) {
      const tile = map.tiles[y][x];
      const ox = x * tileSize;
      const oy = y * tileSize;

      if (tile === 'bridge') {
        const up = y > 0 && isWalkable(map.tiles[y - 1][x]);
        const down = y + 1 < map.rows && isWalkable(map.tiles[y + 1][x]);
        const left = x > 0 && isWalkable(map.tiles[y][x - 1]);
        const right = x + 1 < map.cols && isWalkable(map.tiles[y][x + 1]);
        drawWoodenBridge(ctx, ox + tileSize / 2, oy + tileSize / 2, tileSize, { up, down, left, right }, map.theme);
      } else if (tile === 'spawn') {
        drawEnemyBase(ctx, ox + tileSize / 2, oy + tileSize / 2, tileSize, timeMs);
      } else if (tile === 'exit') {
        drawCatBase(ctx, ox + tileSize / 2, oy + tileSize / 2, tileSize, timeMs);
      }
    }
  }
}

interface BridgeNeighbors {
  up: boolean;
  down: boolean;
  left: boolean;
  right: boolean;
}

function drawWoodenBridge(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  tileSize: number,
  neighbors: BridgeNeighbors,
  theme: MapTheme = 'grass'
): void {
  const { up, down, left, right } = neighbors;
  const vertCount = (up ? 1 : 0) + (down ? 1 : 0);
  const horizCount = (left ? 1 : 0) + (right ? 1 : 0);
  const isCorner = vertCount === 1 && horizCount === 1;
  const isJunction = vertCount + horizCount >= 3;

  const s = tileSize / 64;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(s, s);

  const isGraveyard = theme === 'obsidian';
  // Soft, low-contrast weathered wood palette so enemies remain clearly readable
  const plankA = isGraveyard ? '#6b6373' : '#d6bc98';
  const plankB = isGraveyard ? '#605868' : '#ccb08a';
  const plankStroke = isGraveyard ? 'rgba(22, 18, 28, 0.35)' : 'rgba(112, 82, 50, 0.32)';
  const railFill = isGraveyard ? '#494250' : '#a8845d';
  const railStroke = isGraveyard ? 'rgba(18, 15, 22, 0.65)' : 'rgba(92, 65, 38, 0.65)';
  const postFill = isGraveyard ? '#8b8394' : '#e2cba9';
  const grainColor = isGraveyard ? 'rgba(220, 220, 235, 0.08)' : 'rgba(255, 248, 235, 0.22)';

  const drawPost = (px: number, py: number) => {
    ctx.fillStyle = postFill;
    ctx.strokeStyle = railStroke;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.arc(px, py, 3.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  };

  if (isCorner) {
    // Rotate so the two connected arms are UP (-Y) and RIGHT (+X), pivoting around (32, -32)
    let rot = 0;
    if (down && right) rot = Math.PI / 2;
    else if (down && left) rot = Math.PI;
    else if (up && left) rot = -Math.PI / 2;
    ctx.rotate(rot);

    const pivX = 32;
    const pivY = -32;

    // Drop shadow under curved bridge
    ctx.fillStyle = 'rgba(0, 0, 0, 0.2)';
    ctx.beginPath();
    ctx.arc(pivX, pivY + 4, 54, Math.PI / 2, Math.PI, false);
    ctx.arc(pivX, pivY + 4, 10, Math.PI, Math.PI / 2, true);
    ctx.closePath();
    ctx.fill();

    // 4 radial wooden planks sweeping from UP (PI) to RIGHT (PI/2)
    const plankCount = 4;
    const step = (Math.PI / 2) / plankCount;
    const gap = 0.01;
    for (let i = 0; i < plankCount; i++) {
      const aStart = Math.PI - i * step - (i === 0 ? 0 : gap);
      const aEnd = Math.PI - (i + 1) * step + (i === plankCount - 1 ? 0 : gap);
      ctx.fillStyle = i % 2 === 0 ? plankA : plankB;
      ctx.strokeStyle = plankStroke;
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.arc(pivX, pivY, 54, aEnd, aStart, false);
      ctx.arc(pivX, pivY, 10, aStart, aEnd, true);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Subtle wood grain highlight near outer edge of plank
      ctx.strokeStyle = grainColor;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(pivX, pivY, 47, aEnd + 0.03, aStart - 0.03, false);
      ctx.stroke();
    }

    // Inner & outer curved railings
    const drawCurvedRail = (rInner: number, rOuter: number) => {
      ctx.fillStyle = railFill;
      ctx.strokeStyle = railStroke;
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.arc(pivX, pivY, rOuter, Math.PI / 2, Math.PI, false);
      ctx.arc(pivX, pivY, rInner, Math.PI, Math.PI / 2, true);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    };
    drawCurvedRail(7, 12);
    drawCurvedRail(52, 57);

    // 1 centered post on the tight inner rail; 2 evenly spaced posts on the outer rail
    drawPost(pivX + Math.cos(Math.PI * 0.75) * 9.5, pivY + Math.sin(Math.PI * 0.75) * 9.5);
    for (const ang of [Math.PI * 0.84, Math.PI * 0.66]) {
      drawPost(pivX + Math.cos(ang) * 54.5, pivY + Math.sin(ang) * 54.5);
    }

    ctx.restore();
    return;
  }

  if (isJunction) {
    // 3-way or 4-way bridge hub: draw deck spanning connected arms + corner posts
    const x0 = left ? -32 : -22;
    const x1 = right ? 32 : 22;
    const y0 = up ? -32 : -22;
    const y1 = down ? 32 : 22;

    ctx.fillStyle = 'rgba(0, 0, 0, 0.2)';
    ctx.fillRect(x0, y0 + 4, x1 - x0, y1 - y0 + 2);

    const plankCount = 4;
    const span = x1 - x0;
    const plankW = span / plankCount;
    for (let i = 0; i < plankCount; i++) {
      const px = x0 + i * plankW;
      ctx.fillStyle = i % 2 === 0 ? plankA : plankB;
      ctx.strokeStyle = plankStroke;
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.roundRect(px + 0.5, y0, plankW - 1, y1 - y0, 2);
      ctx.fill();
      ctx.stroke();
    }

    ctx.fillStyle = railFill;
    ctx.strokeStyle = railStroke;
    ctx.lineWidth = 1.3;
    if (!up) {
      ctx.fillRect(x0, -25, x1 - x0, 5);
      ctx.strokeRect(x0, -25, x1 - x0, 5);
    }
    if (!down) {
      ctx.fillRect(x0, 20, x1 - x0, 5);
      ctx.strokeRect(x0, 20, x1 - x0, 5);
    }
    if (!left) {
      ctx.fillRect(-25, y0, 5, y1 - y0);
      ctx.strokeRect(-25, y0, 5, y1 - y0);
    }
    if (!right) {
      ctx.fillRect(20, y0, 5, y1 - y0);
      ctx.strokeRect(20, y0, 5, y1 - y0);
    }

    for (const px of [-22.5, 22.5]) {
      for (const py of [-22.5, 22.5]) {
        drawPost(px, py);
      }
    }

    ctx.restore();
    return;
  }

  // Straight horizontal or vertical bridge
  const vertical = vertCount > 0 && horizCount === 0;
  if (vertical) ctx.rotate(Math.PI / 2);

  // Water shadow under bridge
  ctx.fillStyle = 'rgba(0, 0, 0, 0.2)';
  ctx.fillRect(-32, -20, 64, 46);

  // Wooden planks
  const plankCount = 4;
  const plankW = 64 / plankCount;
  for (let i = 0; i < plankCount; i++) {
    const px = -32 + i * plankW;
    ctx.fillStyle = i % 2 === 0 ? plankA : plankB;
    ctx.strokeStyle = plankStroke;
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.roundRect(px + 0.5, -22, plankW - 1, 44, 2);
    ctx.fill();
    ctx.stroke();

    // Subtle wood grain highlight
    ctx.fillStyle = grainColor;
    ctx.fillRect(px + 2.5, -18, plankW - 5, 4);
  }

  // Top & bottom wooden railings + posts
  ctx.fillStyle = railFill;
  ctx.strokeStyle = railStroke;
  ctx.lineWidth = 1.3;
  ctx.fillRect(-32, -25, 64, 5);
  ctx.strokeRect(-32, -25, 64, 5);
  ctx.fillRect(-32, 20, 64, 5);
  ctx.strokeRect(-32, 20, 64, 5);

  for (const postX of [-26, 0, 26]) {
    for (const postY of [-24, 22]) {
      drawPost(postX, postY);
    }
  }

  ctx.restore();
}

function drawBlockedProp(
  ctx: CanvasRenderingContext2D,
  theme: MapTheme,
  pal: ThemePalette,
  ox: number,
  oy: number,
  tileSize: number,
  timeMs: number,
  gx: number,
  gy: number
): void {
  const cx = ox + tileSize * 0.5;
  const cy = oy + tileSize * 0.55;
  const s = tileSize / 64;

  if (theme === 'obsidian') {
    // Evil Graveyard: Randomized tombstone / grave looks per tile
    const variant = Math.abs(gx * 19 + gy * 37 + gx * gy * 7) % 5;
    const tilt = ((gx * 13 + gy * 7) % 3 - 1) * 0.055;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(s, s);

    // Grave dirt mound + shadow (soft shaded, no heavy outline)
    ctx.fillStyle = 'rgba(0, 0, 0, 0.34)';
    ctx.beginPath();
    ctx.ellipse(0, 14, 22, 8, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#2d2733';
    ctx.beginPath();
    ctx.ellipse(0, 11, 17, 6.5, 0, Math.PI, Math.PI * 2);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#3d3545';
    ctx.beginPath();
    ctx.ellipse(-2, 10.5, 11, 4.5, 0, Math.PI, Math.PI * 2);
    ctx.closePath();
    ctx.fill();

    ctx.rotate(tilt);

    if (variant === 0) {
      // Classic arched RIP stone headstone with moss
      ctx.fillStyle = '#40404e';
      ctx.beginPath();
      ctx.moveTo(-13, 10);
      ctx.lineTo(-13, -8);
      ctx.arc(0, -8, 13, Math.PI, 0, false);
      ctx.lineTo(13, 10);
      ctx.closePath();
      ctx.fill();

      // Inner bevel & RIP lines
      ctx.fillStyle = '#606072';
      ctx.beginPath();
      ctx.moveTo(-10, 8);
      ctx.lineTo(-10, -7);
      ctx.arc(0, -7, 10, Math.PI, 0, false);
      ctx.lineTo(10, 8);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = '#31313d';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-5, -5);
      ctx.lineTo(5, -5);
      ctx.moveTo(-6, -1);
      ctx.lineTo(6, -1);
      ctx.stroke();

      // Moss patch
      ctx.fillStyle = '#3f5c43';
      ctx.beginPath();
      ctx.arc(-9, 7, 4, 0, Math.PI * 2);
      ctx.arc(-5, 9, 3, 0, Math.PI * 2);
      ctx.fill();
    } else if (variant === 1) {
      // Tall Gothic Cross tombstone (soft shaded)
      ctx.fillStyle = '#3a3a47';
      ctx.beginPath();
      ctx.roundRect(-10, 4, 20, 7, 2.5);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-4, 5);
      ctx.lineTo(-4, -8);
      ctx.lineTo(-12, -8);
      ctx.lineTo(-12, -15);
      ctx.lineTo(-4, -15);
      ctx.lineTo(-4, -24);
      ctx.lineTo(4, -24);
      ctx.lineTo(4, -15);
      ctx.lineTo(12, -15);
      ctx.lineTo(12, -8);
      ctx.lineTo(4, -8);
      ctx.lineTo(4, 5);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#575769';
      ctx.beginPath();
      ctx.roundRect(-3, -22.5, 4.5, 25, 1.5);
      ctx.roundRect(-10.5, -13.5, 18, 4, 1.5);
      ctx.fill();
    } else if (variant === 2) {
      // Twin small crooked headstones + flickering grave candle
      for (const [hx, hy, hw, hh, r] of [
        [-10, 9, 12, 18, -0.08],
        [9, 10, 11, 16, 0.1],
      ] as const) {
        ctx.save();
        ctx.translate(hx, hy);
        ctx.rotate(r);
        ctx.fillStyle = '#3d3d4a';
        ctx.beginPath();
        ctx.roundRect(-hw / 2, -hh, hw, hh, [5, 5, 1, 1]);
        ctx.fill();
        ctx.fillStyle = '#585869';
        ctx.beginPath();
        ctx.roundRect(-hw / 2 + 1.5, -hh + 1.5, hw - 4, hh - 3, [4, 4, 1, 1]);
        ctx.fill();
        ctx.restore();
      }
      // Flickering candle between stones
      const flicker = 0.75 + 0.25 * Math.sin(timeMs * 0.01 + gx * 3);
      ctx.fillStyle = '#e4e4e7';
      ctx.fillRect(-1.5, 4, 3, 6);
      ctx.fillStyle = `rgba(251, 191, 36, ${0.45 * flicker})`;
      ctx.beginPath();
      ctx.arc(0, 1, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.ellipse(0, 2, 2, 3.2, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (variant === 3) {
      // Cracked obelisk grave monument
      ctx.fillStyle = '#363642';
      ctx.beginPath();
      ctx.moveTo(-11, 10);
      ctx.lineTo(-8, -14);
      ctx.lineTo(-2, -23);
      ctx.lineTo(5, -16);
      ctx.lineTo(9, 10);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#505061';
      ctx.beginPath();
      ctx.moveTo(-9, 9);
      ctx.lineTo(-6.5, -13);
      ctx.lineTo(-2, -21);
      ctx.lineTo(0, 9);
      ctx.closePath();
      ctx.fill();

      // Tiny skull at base
      ctx.fillStyle = '#d4d4d8';
      ctx.beginPath();
      ctx.arc(8, 9, 3.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#18181b';
      ctx.fillRect(6.8, 8.2, 1.1, 1.1);
      ctx.fillRect(8.8, 8.2, 1.1, 1.1);
    } else {
      // Crooked weathered wooden cross + iron fence posts
      ctx.fillStyle = '#4a372a';
      ctx.beginPath();
      ctx.roundRect(-3, -22, 6, 32, 1.5);
      ctx.roundRect(-11, -14, 22, 5.5, 1.5);
      ctx.fill();
      ctx.fillStyle = '#6b513e';
      ctx.beginPath();
      ctx.roundRect(-2, -21, 3, 29, 1);
      ctx.roundRect(-10, -13, 18, 3, 1);
      ctx.fill();

      // Small iron fence posts flanking
      ctx.strokeStyle = '#383842';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-16, 11);
      ctx.lineTo(-16, 0);
      ctx.moveTo(16, 11);
      ctx.lineTo(16, 0);
      ctx.moveTo(-18, 4);
      ctx.lineTo(18, 4);
      ctx.stroke();
    }

    ctx.restore();
    return;
  }

  if (theme === 'desert') {
    // Rodust Dryland: 4 randomized Dead Bush / Dryland Scrub variants
    const variant = Math.abs(gx * 23 + gy * 41 + gx * gy * 11) % 4;
    const shudder = Math.sin(timeMs * 0.004 + gx * 2.1 + gy * 1.3) * 0.035;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(s, s);

    ctx.fillStyle = 'rgba(0, 0, 0, 0.24)';
    ctx.beginPath();
    ctx.ellipse(0, 12, 20, 7, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.translate(0, 10);
    ctx.rotate(shudder);
    ctx.translate(0, -10);

    if (variant === 0) {
      // Scraggly thorny dry bush
      ctx.strokeStyle = '#5c4228';
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(0, 10);
      ctx.quadraticCurveTo(-8, 2, -16, -6);
      ctx.moveTo(-6, 4);
      ctx.quadraticCurveTo(-13, -3, -10, -14);
      ctx.moveTo(0, 10);
      ctx.quadraticCurveTo(2, -2, 0, -16);
      ctx.moveTo(0, 10);
      ctx.quadraticCurveTo(9, 2, 16, -5);
      ctx.moveTo(6, 3);
      ctx.quadraticCurveTo(13, -5, 9, -13);
      ctx.stroke();

      ctx.strokeStyle = '#8c6942';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-12, -2);
      ctx.lineTo(-18, -9);
      ctx.moveTo(10, -1);
      ctx.lineTo(17, -8);
      ctx.stroke();

      ctx.fillStyle = '#a38352';
      for (const [lx, ly, r] of [
        [-13, -7, 3.2],
        [12, -6, 3],
        [0, -14, 3.5],
      ]) {
        ctx.beginPath();
        ctx.arc(lx, ly, r, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (variant === 1) {
      // Round tumbleweed-style dryland scrub
      ctx.fillStyle = '#6e4f30';
      ctx.beginPath();
      ctx.arc(0, -1, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#8c6942';
      ctx.beginPath();
      ctx.arc(-4, -4, 9.5, 0, Math.PI * 2);
      ctx.arc(5, 1, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#b08b5a';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(0, -1, 10, 0.4, 2.5);
      ctx.arc(-2, -3, 7, 3.2, 5.4);
      ctx.stroke();
    } else if (variant === 2) {
      // Low sprawling brittlebush with dry ochre puffs
      ctx.fillStyle = '#6b5335';
      ctx.beginPath();
      ctx.arc(-10, 3, 10, 0, Math.PI * 2);
      ctx.arc(10, 4, 9, 0, Math.PI * 2);
      ctx.arc(0, -2, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#997a4d';
      ctx.beginPath();
      ctx.arc(-8, 1, 7, 0, Math.PI * 2);
      ctx.arc(8, 2, 6.5, 0, Math.PI * 2);
      ctx.arc(0, -4, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#bda06c';
      ctx.beginPath();
      ctx.arc(-3, -6, 4, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Prickly desert agave / cactus-scrub cluster
      ctx.fillStyle = '#5a633c';
      for (const [ang, len] of [
        [-0.55, 22],
        [-0.2, 26],
        [0.18, 25],
        [0.55, 21],
      ] as const) {
        ctx.save();
        ctx.translate(0, 9);
        ctx.rotate(ang);
        ctx.beginPath();
        ctx.ellipse(0, -len * 0.5, 4.5, len * 0.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      ctx.fillStyle = '#7b8754';
      ctx.beginPath();
      ctx.ellipse(-2, -2, 3.5, 11, -0.15, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
    return;
  }

  // Verdant Grassland: 4 randomized swaying leafy bush variants
  const variant = Math.abs(gx * 23 + gy * 41 + gx * gy * 11) % 4;
  const sway = Math.sin(timeMs * 0.0026 + gx * 1.7 + gy * 2.3);
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(s, s);

  // Ground shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.24)';
  ctx.beginPath();
  ctx.ellipse(0, 12, 22, 8, 0, 0, Math.PI * 2);
  ctx.fill();

  // Swaying foliage anchored near base
  ctx.translate(0, 10);
  ctx.rotate(sway * 0.065);
  ctx.scale(1 + sway * 0.028, 1 - sway * 0.02);
  ctx.translate(0, -10);

  if (variant === 0) {
    // Classic 3-puff leafy bush
    ctx.fillStyle = pal.blockedAccent;
    ctx.beginPath();
    ctx.arc(-11, 2, 13, 0, Math.PI * 2);
    ctx.arc(11, 3, 12, 0, Math.PI * 2);
    ctx.arc(0, -5, 15, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = pal.blockedBg;
    ctx.beginPath();
    ctx.arc(-9, -1, 10, 0, Math.PI * 2);
    ctx.arc(9, 0, 9.5, 0, Math.PI * 2);
    ctx.arc(0, -8, 12, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = pal.groundDetail;
    ctx.beginPath();
    ctx.arc(-5, -9, 5.5, 0, Math.PI * 2);
    ctx.arc(7, -4, 4, 0, Math.PI * 2);
    ctx.fill();
  } else if (variant === 1) {
    // Wide berry bush with tiny red berries
    ctx.fillStyle = pal.blockedAccent;
    ctx.beginPath();
    ctx.arc(-13, 3, 11.5, 0, Math.PI * 2);
    ctx.arc(13, 3, 11.5, 0, Math.PI * 2);
    ctx.arc(0, -2, 14, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = pal.blockedBg;
    ctx.beginPath();
    ctx.arc(-11, 0, 9, 0, Math.PI * 2);
    ctx.arc(11, 0, 9, 0, Math.PI * 2);
    ctx.arc(0, -5, 11.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#f43f5e';
    for (const [bx, by] of [
      [-8, -2],
      [6, -5],
      [10, 3],
      [-2, 4],
    ]) {
      ctx.beginPath();
      ctx.arc(bx, by, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (variant === 2) {
    // Flowering shrub with tiny yellow & sky-blue blossoms
    ctx.fillStyle = '#335c1d';
    ctx.beginPath();
    ctx.arc(-9, 1, 12, 0, Math.PI * 2);
    ctx.arc(10, 2, 11, 0, Math.PI * 2);
    ctx.arc(1, -7, 14, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#5da336';
    ctx.beginPath();
    ctx.arc(-7, -1, 9.5, 0, Math.PI * 2);
    ctx.arc(8, 0, 8.5, 0, Math.PI * 2);
    ctx.arc(1, -9, 11.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.arc(-5, -8, 2.4, 0, Math.PI * 2);
    ctx.arc(6, -3, 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#bae6fd';
    ctx.beginPath();
    ctx.arc(1, -13, 2.3, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Asymmetrical twin-mound bush with bright sunlit tips
    ctx.fillStyle = pal.blockedAccent;
    ctx.beginPath();
    ctx.arc(-10, 3, 11, 0, Math.PI * 2);
    ctx.arc(7, 1, 14, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = pal.blockedBg;
    ctx.beginPath();
    ctx.arc(-9, 0, 8.5, 0, Math.PI * 2);
    ctx.arc(6, -2, 11.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = pal.groundDetail;
    ctx.beginPath();
    ctx.arc(4, -7, 6, 0, Math.PI * 2);
    ctx.arc(-9, -3, 4, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function drawTreeProp(
  ctx: CanvasRenderingContext2D,
  theme: MapTheme,
  ox: number,
  oy: number,
  tileSize: number,
  timeMs: number,
  gx: number,
  gy: number
): void {
  const cx = ox + tileSize * 0.5;
  const cy = oy + tileSize * 0.62;
  const s = tileSize / 64;
  const sway = Math.sin(timeMs * 0.0024 + gx * 1.5 + gy * 2.1);
  const variant = Math.abs(gx * 31 + gy * 17 + gx * gy * 7) % 4;

  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(s, s);

  // Soft ground shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.24)';
  ctx.beginPath();
  ctx.ellipse(0, 13, 21, 7.5, 0, 0, Math.PI * 2);
  ctx.fill();

  if (theme === 'desert' || theme === 'obsidian') {
    // 4 randomized Dead Tree (Rodust Dryland) or Haunted Dead Tree (Evil Graveyard) variants
    const isGrave = theme === 'obsidian';
    const barkBase = isGrave ? '#272230' : '#5e4128';
    const barkMid = isGrave ? '#3a3345' : '#7a5636';
    const barkLight = isGrave ? '#554d63' : '#9c734c';

    ctx.translate(0, 10);
    ctx.rotate(sway * 0.02);
    ctx.translate(0, -10);

    if (variant === 0) {
      // Gnarled 3-branch dead tree
      ctx.fillStyle = barkBase;
      ctx.beginPath();
      ctx.moveTo(-10, 12);
      ctx.quadraticCurveTo(-5, 4, -5, -8);
      ctx.lineTo(-16, -20);
      ctx.lineTo(-12, -23);
      ctx.lineTo(-4, -14);
      ctx.lineTo(-2, -28);
      ctx.lineTo(3, -28);
      ctx.lineTo(4, -15);
      ctx.lineTo(14, -22);
      ctx.lineTo(17, -18);
      ctx.lineTo(6, -7);
      ctx.quadraticCurveTo(5, 4, 10, 12);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = barkMid;
      ctx.beginPath();
      ctx.moveTo(-7, 11);
      ctx.quadraticCurveTo(-3.5, 3, -3.5, -8);
      ctx.lineTo(-14, -19);
      ctx.lineTo(-11, -21);
      ctx.lineTo(-3, -13);
      ctx.lineTo(-1.5, -26);
      ctx.lineTo(2, -26);
      ctx.lineTo(3, -14);
      ctx.lineTo(12, -20);
      ctx.lineTo(14, -18);
      ctx.lineTo(4.5, -7);
      ctx.quadraticCurveTo(3.5, 3, 6.5, 11);
      ctx.closePath();
      ctx.fill();
    } else if (variant === 1) {
      // Crooked leaning snag with broken limb
      ctx.fillStyle = barkBase;
      ctx.beginPath();
      ctx.moveTo(-9, 12);
      ctx.quadraticCurveTo(-8, 0, -2, -14);
      ctx.lineTo(-15, -23);
      ctx.lineTo(-11, -26);
      ctx.lineTo(1, -18);
      ctx.lineTo(8, -29);
      ctx.lineTo(12, -26);
      ctx.lineTo(5, -12);
      ctx.quadraticCurveTo(4, 2, 9, 12);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = barkMid;
      ctx.beginPath();
      ctx.moveTo(-6, 11);
      ctx.quadraticCurveTo(-5, 0, 0, -14);
      ctx.lineTo(8, -26);
      ctx.lineTo(10, -24);
      ctx.lineTo(3, -11);
      ctx.quadraticCurveTo(2, 2, 6, 11);
      ctx.closePath();
      ctx.fill();
    } else if (variant === 2) {
      // Tall forked gothic/desert tree with high spread limbs
      ctx.fillStyle = barkBase;
      ctx.beginPath();
      ctx.moveTo(-8, 12);
      ctx.lineTo(-4, -10);
      ctx.lineTo(-17, -25);
      ctx.lineTo(-13, -27);
      ctx.lineTo(-1, -14);
      ctx.lineTo(12, -28);
      ctx.lineTo(16, -25);
      ctx.lineTo(4, -9);
      ctx.lineTo(8, 12);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = barkMid;
      ctx.beginPath();
      ctx.moveTo(-5, 11);
      ctx.lineTo(-2.5, -9);
      ctx.lineTo(-14, -24);
      ctx.lineTo(-12, -25);
      ctx.lineTo(-0.5, -13);
      ctx.lineTo(11, -25);
      ctx.lineTo(13, -24);
      ctx.lineTo(2.5, -8);
      ctx.lineTo(5, 11);
      ctx.closePath();
      ctx.fill();
    } else {
      // Stump-like split hollow deadwood
      ctx.fillStyle = barkBase;
      ctx.beginPath();
      ctx.moveTo(-12, 12);
      ctx.quadraticCurveTo(-7, 2, -6, -12);
      ctx.lineTo(-12, -21);
      ctx.lineTo(-6, -23);
      ctx.lineTo(-1, -13);
      ctx.lineTo(4, -24);
      ctx.lineTo(10, -21);
      ctx.lineTo(6, -10);
      ctx.quadraticCurveTo(8, 2, 12, 12);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = barkMid;
      ctx.beginPath();
      ctx.moveTo(-8, 11);
      ctx.quadraticCurveTo(-4, 2, -4, -11);
      ctx.lineTo(-9, -20);
      ctx.lineTo(-5, -21);
      ctx.lineTo(0, -11);
      ctx.lineTo(5, -21);
      ctx.lineTo(8, -19);
      ctx.lineTo(4, -9);
      ctx.quadraticCurveTo(5, 2, 8, 11);
      ctx.closePath();
      ctx.fill();
    }

    // Soft bark highlight
    ctx.strokeStyle = barkLight;
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-2, 9);
    ctx.quadraticCurveTo(-2, -2, -1, -12);
    ctx.stroke();

    if (isGrave) {
      // Hanging cobweb/moss wisp + subtle eerie wisp
      ctx.strokeStyle = 'rgba(196, 181, 253, 0.28)';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(-12, -19);
      ctx.quadraticCurveTo(-9, -12, -12, -6);
      ctx.moveTo(11, -18);
      ctx.quadraticCurveTo(8, -11, 11, -5);
      ctx.stroke();
    }

    ctx.restore();
    return;
  }

  // Verdant Grassland: 4 randomized soft-shaded storybook tree variants
  const drawSoftTrunk = (wBottom: number, wTop: number, h: number, tint = false) => {
    ctx.fillStyle = tint ? '#705844' : '#5c371c';
    ctx.beginPath();
    ctx.moveTo(-wBottom, 12);
    ctx.quadraticCurveTo(-wTop, 2, -wTop, -h);
    ctx.lineTo(wTop, -h);
    ctx.quadraticCurveTo(wTop, 2, wBottom, 12);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = tint ? '#947860' : '#7d4d2a';
    ctx.beginPath();
    ctx.moveTo(-wBottom * 0.7, 11.5);
    ctx.quadraticCurveTo(-wTop * 0.7, 2, -wTop * 0.7, -h);
    ctx.lineTo(wTop * 0.5, -h);
    ctx.quadraticCurveTo(wTop * 0.5, 2, wBottom * 0.55, 11.5);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = tint ? '#b59a82' : '#9c653b';
    ctx.beginPath();
    ctx.roundRect(-wTop * 0.5, -h + 1, Math.max(2, wTop * 0.45), h + 9, 1.2);
    ctx.fill();
  };

  if (variant === 0) {
    // Classic round 3-puff storybook oak
    drawSoftTrunk(8.5, 5, 8);
    ctx.translate(0, -6);
    ctx.rotate(sway * 0.065);
    ctx.scale(1 + sway * 0.025, 1 - sway * 0.02);

    ctx.fillStyle = '#366923';
    ctx.beginPath();
    ctx.arc(-11, -3, 12.5, 0, Math.PI * 2);
    ctx.arc(11, -3, 12.5, 0, Math.PI * 2);
    ctx.arc(0, -14, 15.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#559c36';
    ctx.beginPath();
    ctx.arc(-9.5, -5, 10.5, 0, Math.PI * 2);
    ctx.arc(9.5, -5, 10.5, 0, Math.PI * 2);
    ctx.arc(0, -16, 13.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#7ed14d';
    ctx.beginPath();
    ctx.arc(-4.5, -18, 8.5, 0, Math.PI * 2);
    ctx.arc(6.5, -9, 6, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#a7e874';
    ctx.beginPath();
    ctx.arc(-5, -21, 4.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (variant === 1) {
    // Layered pine / conifer tree
    drawSoftTrunk(6.5, 4, 6);
    ctx.translate(0, -4);
    ctx.rotate(sway * 0.055);

    const tiers = [
      { y: -2, w: 20, h: 15, dark: '#275922', mid: '#3f8532', light: '#65b848' },
      { y: -12, w: 16, h: 14, dark: '#2d6626', mid: '#489639', light: '#73c953' },
      { y: -21, w: 11, h: 13, dark: '#34752b', mid: '#54a842', light: '#8ce065' },
    ];
    for (const tier of tiers) {
      ctx.fillStyle = tier.dark;
      ctx.beginPath();
      ctx.moveTo(0, tier.y - tier.h);
      ctx.lineTo(tier.w, tier.y + 4);
      ctx.quadraticCurveTo(0, tier.y + 8, -tier.w, tier.y + 4);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = tier.mid;
      ctx.beginPath();
      ctx.moveTo(0, tier.y - tier.h + 1);
      ctx.lineTo(tier.w * 0.78, tier.y + 2);
      ctx.quadraticCurveTo(0, tier.y + 5, -tier.w * 0.85, tier.y + 2);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = tier.light;
      ctx.beginPath();
      ctx.moveTo(-1, tier.y - tier.h + 2);
      ctx.lineTo(2, tier.y);
      ctx.lineTo(-tier.w * 0.5, tier.y + 1);
      ctx.closePath();
      ctx.fill();
    }
  } else if (variant === 2) {
    // Tall slender birch-like tree with twin canopies
    drawSoftTrunk(6, 3.5, 10, true);
    ctx.translate(0, -8);
    ctx.rotate(sway * 0.07);

    ctx.fillStyle = '#3c7324';
    ctx.beginPath();
    ctx.arc(-8, -6, 11, 0, Math.PI * 2);
    ctx.arc(8, -10, 11.5, 0, Math.PI * 2);
    ctx.arc(0, -18, 12.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#63ad39';
    ctx.beginPath();
    ctx.arc(-7, -8, 9, 0, Math.PI * 2);
    ctx.arc(7, -12, 9.5, 0, Math.PI * 2);
    ctx.arc(0, -19, 10.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#9be364';
    ctx.beginPath();
    ctx.arc(-2, -21, 5.5, 0, Math.PI * 2);
    ctx.arc(7, -14, 4.5, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Broad blossom-dappled orchard tree
    drawSoftTrunk(9, 5.5, 7);
    ctx.translate(0, -5);
    ctx.rotate(sway * 0.06);

    ctx.fillStyle = '#386b24';
    ctx.beginPath();
    ctx.arc(-13, -4, 12, 0, Math.PI * 2);
    ctx.arc(13, -4, 12, 0, Math.PI * 2);
    ctx.arc(0, -13, 15, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#5ba337';
    ctx.beginPath();
    ctx.arc(-11, -6, 10, 0, Math.PI * 2);
    ctx.arc(11, -6, 10, 0, Math.PI * 2);
    ctx.arc(0, -15, 13, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#87d953';
    ctx.beginPath();
    ctx.arc(-5, -17, 7, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#fda4af';
    for (const [fx, fy] of [
      [-9, -7],
      [8, -9],
      [-1, -18],
      [4, -3],
    ]) {
      ctx.beginPath();
      ctx.arc(fx, fy, 2.3, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.restore();
}

function drawRockProp(
  ctx: CanvasRenderingContext2D,
  theme: MapTheme,
  ox: number,
  oy: number,
  tileSize: number,
  gx: number,
  gy: number
): void {
  const cx = ox + tileSize * 0.5;
  const cy = oy + tileSize * 0.56;
  const s = tileSize / 64;
  const variant = Math.abs(gx * 13 + gy * 29 + gx * gy * 5) % 4;

  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(s, s);

  // Soft ground shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.24)';
  ctx.beginPath();
  ctx.ellipse(0, 12, 22, 7.5, 0, 0, Math.PI * 2);
  ctx.fill();

  if (theme === 'desert') {
    // Rodust Dryland: Soft-shaded Desert Stone Structures (no heavy dark outlines)
    if (variant === 0) {
      // Sandstone monolith / obelisk
      ctx.fillStyle = '#8a6539';
      ctx.beginPath();
      ctx.moveTo(-12, 12);
      ctx.lineTo(-9, -16);
      ctx.lineTo(0, -24);
      ctx.lineTo(9, -16);
      ctx.lineTo(12, 12);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#b88f5a';
      ctx.beginPath();
      ctx.moveTo(-10, 11);
      ctx.lineTo(-8, -15);
      ctx.lineTo(0, -22);
      ctx.lineTo(4, -14);
      ctx.lineTo(5, 11);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#d9b279';
      ctx.beginPath();
      ctx.moveTo(-8, 9);
      ctx.lineTo(-6, -13);
      ctx.lineTo(0, -20);
      ctx.lineTo(0, 9);
      ctx.closePath();
      ctx.fill();
    } else if (variant === 1) {
      // Twin weathered stone ruins pillars
      ctx.fillStyle = '#856035';
      ctx.beginPath();
      ctx.roundRect(-16, -12, 12, 24, 3);
      ctx.roundRect(2, -19, 13, 31, 3);
      ctx.fill();

      ctx.fillStyle = '#b88f5a';
      ctx.beginPath();
      ctx.roundRect(-15, -12, 9, 23, 2.5);
      ctx.roundRect(3, -19, 10, 30, 2.5);
      ctx.fill();

      ctx.fillStyle = '#d4ac74';
      ctx.beginPath();
      ctx.roundRect(-14, -11, 4, 18, 2);
      ctx.roundRect(4, -18, 5, 24, 2);
      ctx.fill();
    } else if (variant === 2) {
      // Stacked desert stone cairn
      for (const [rx, ry, rw, rh, dark, light] of [
        [-17, 2, 34, 10, '#856035', '#ad844f'],
        [-13, -8, 26, 11, '#99703f', '#c49b64'],
        [-7, -18, 14, 10, '#ad844f', '#d9b279'],
      ] as const) {
        ctx.fillStyle = dark;
        ctx.beginPath();
        ctx.roundRect(rx, ry, rw, rh, 4);
        ctx.fill();
        ctx.fillStyle = light;
        ctx.beginPath();
        ctx.roundRect(rx + 1.5, ry + 1, rw - 5, rh - 3, 3);
        ctx.fill();
      }
    } else {
      // Half-buried sandstone arch / broken temple block
      ctx.fillStyle = '#825d33';
      ctx.beginPath();
      ctx.roundRect(-17, -14, 34, 26, 5);
      ctx.fill();
      ctx.fillStyle = '#b38852';
      ctx.beginPath();
      ctx.roundRect(-15, -13, 28, 23, 4);
      ctx.fill();
      ctx.fillStyle = '#5c3f1e';
      ctx.beginPath();
      ctx.roundRect(-7, -3, 14, 15, [7, 7, 0, 0]);
      ctx.fill();
      ctx.fillStyle = '#d9b279';
      ctx.beginPath();
      ctx.roundRect(-13, -12, 22, 4.5, 2);
      ctx.fill();
    }

    ctx.restore();
    return;
  }

  if (theme === 'obsidian') {
    // Evil Graveyard: Soft-shaded Crypt Stone Structures (no heavy black outlines)
    if (variant === 0) {
      // Gothic Crypt Shrine with glowing violet rune
      ctx.fillStyle = '#2c2c38';
      ctx.beginPath();
      ctx.roundRect(-15, -10, 30, 22, 3);
      ctx.fill();

      ctx.fillStyle = '#404050';
      ctx.beginPath();
      ctx.roundRect(-13.5, -9, 24, 20, 2.5);
      ctx.fill();

      // Pointed crypt roof
      ctx.fillStyle = '#24242e';
      ctx.beginPath();
      ctx.moveTo(-18, -10);
      ctx.lineTo(0, -24);
      ctx.lineTo(18, -10);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#363645';
      ctx.beginPath();
      ctx.moveTo(-14, -10);
      ctx.lineTo(0, -22);
      ctx.lineTo(2, -10);
      ctx.closePath();
      ctx.fill();

      // Dark doorway + glowing spectral gem
      ctx.fillStyle = '#14141b';
      ctx.beginPath();
      ctx.roundRect(-6, -2, 12, 14, [6, 6, 0, 0]);
      ctx.fill();
      ctx.fillStyle = '#a78bfa';
      ctx.beginPath();
      ctx.arc(0, -14, 2.5, 0, Math.PI * 2);
      ctx.fill();
    } else if (variant === 1) {
      // Ruined cemetery stone pillar with moss
      ctx.fillStyle = '#32323f';
      ctx.beginPath();
      ctx.roundRect(-12, 5, 24, 7, 2.5);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-8, 5);
      ctx.lineTo(-8, -17);
      ctx.lineTo(-1, -21);
      ctx.lineTo(8, -13);
      ctx.lineTo(8, 5);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#4c4c5e';
      ctx.beginPath();
      ctx.moveTo(-6.5, 4);
      ctx.lineTo(-6.5, -16);
      ctx.lineTo(-1, -19);
      ctx.lineTo(3, -13);
      ctx.lineTo(3, 4);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#3f5c43';
      ctx.beginPath();
      ctx.arc(-6, 4, 4, 0, Math.PI * 2);
      ctx.arc(6, -8, 3, 0, Math.PI * 2);
      ctx.fill();
    } else if (variant === 2) {
      // Stone sarcophagus / grave monument
      ctx.fillStyle = '#30303c';
      ctx.beginPath();
      ctx.roundRect(-17, -4, 34, 15, 3.5);
      ctx.fill();
      ctx.fillStyle = '#474757';
      ctx.beginPath();
      ctx.roundRect(-15, -3, 28, 12, 3);
      ctx.fill();

      ctx.fillStyle = '#3b3b4a';
      ctx.beginPath();
      ctx.roundRect(-14, -12, 28, 9, 3.5);
      ctx.fill();
      ctx.fillStyle = '#5a5a6e';
      ctx.beginPath();
      ctx.roundRect(-12, -11, 22, 6.5, 2.5);
      ctx.fill();
    } else {
      // Obsidian obelisk with faint spectral teal rune
      ctx.fillStyle = '#252530';
      ctx.beginPath();
      ctx.moveTo(-11, 12);
      ctx.lineTo(-7, -18);
      ctx.lineTo(0, -25);
      ctx.lineTo(7, -18);
      ctx.lineTo(11, 12);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#3a3a4a';
      ctx.beginPath();
      ctx.moveTo(-9, 10);
      ctx.lineTo(-5.5, -17);
      ctx.lineTo(0, -23);
      ctx.lineTo(1, 10);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#5eead4';
      ctx.beginPath();
      ctx.arc(0, -7, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
    return;
  }

  // Verdant Grassland: Soft-shaded mossy boulders (no heavy dark outlines!)
  if (variant === 0) {
    // Large shaded mossy boulder
    ctx.fillStyle = '#525866';
    ctx.beginPath();
    ctx.moveTo(-18, 10);
    ctx.quadraticCurveTo(-19, -8, -4, -14);
    ctx.quadraticCurveTo(13, -15, 18, 4);
    ctx.quadraticCurveTo(17, 12, 0, 12);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#777e8c';
    ctx.beginPath();
    ctx.moveTo(-15, 7);
    ctx.quadraticCurveTo(-16, -7, -3, -12.5);
    ctx.quadraticCurveTo(10, -13, 14, 2);
    ctx.quadraticCurveTo(10, 8, -2, 8);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#9ca3af';
    ctx.beginPath();
    ctx.ellipse(-4, -5, 8.5, 4.5, -0.25, 0, Math.PI * 2);
    ctx.fill();

    // Soft layered moss cap
    ctx.fillStyle = '#4d852b';
    ctx.beginPath();
    ctx.ellipse(-5, -10, 7.5, 3.6, -0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#74b843';
    ctx.beginPath();
    ctx.ellipse(-6, -11, 4.5, 2, -0.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (variant === 1) {
    // Twin soft-shaded boulders
    ctx.fillStyle = '#4c5563';
    ctx.beginPath();
    ctx.ellipse(-7, 2.5, 13, 10, -0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#6c7787';
    ctx.beginPath();
    ctx.ellipse(-8, 1, 11, 8, -0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#94a3b8';
    ctx.beginPath();
    ctx.ellipse(-10, -2, 6, 3.5, -0.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#5c6675';
    ctx.beginPath();
    ctx.ellipse(9, 5.5, 10, 8, 0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#818c9c';
    ctx.beginPath();
    ctx.ellipse(8, 4, 8.2, 6.2, 0.15, 0, Math.PI * 2);
    ctx.fill();

    // Moss patch
    ctx.fillStyle = '#5a9435';
    ctx.beginPath();
    ctx.ellipse(-9, -4.5, 5.5, 2.6, -0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#7bc248';
    ctx.beginPath();
    ctx.ellipse(-9.5, -5, 3.2, 1.5, -0.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (variant === 2) {
    // Trio of flat stepping boulders
    for (const [rx, ry, rw, rh, dark, light] of [
      [-9, 5, 12, 7.5, '#525b6b', '#7b8699'],
      [8, 6, 11, 6.5, '#47505e', '#6d788a'],
      [0, -2, 13, 8, '#5c6675', '#8f9aad'],
    ] as const) {
      ctx.fillStyle = dark;
      ctx.beginPath();
      ctx.ellipse(rx, ry, rw, rh, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = light;
      ctx.beginPath();
      ctx.ellipse(rx - 1, ry - 1.5, rw * 0.78, rh * 0.72, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#65a30d';
    ctx.beginPath();
    ctx.ellipse(-2, -6, 6, 2.6, -0.15, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Tall jagged mossy crag
    ctx.fillStyle = '#4b5563';
    ctx.beginPath();
    ctx.moveTo(-16, 11);
    ctx.lineTo(-10, -11);
    ctx.lineTo(1, -18);
    ctx.lineTo(13, -6);
    ctx.lineTo(16, 11);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#717b8a';
    ctx.beginPath();
    ctx.moveTo(-13, 10);
    ctx.lineTo(-8, -10);
    ctx.lineTo(0, -16);
    ctx.lineTo(4, 10);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#9ca3af';
    ctx.beginPath();
    ctx.moveTo(-7, -8);
    ctx.lineTo(0, -15);
    ctx.lineTo(1, -2);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#5a9435';
    ctx.beginPath();
    ctx.ellipse(-6, 7, 6, 3, 0.1, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

export function renderMapAtmosphericEffects(
  ctx: CanvasRenderingContext2D,
  map: MapConfig,
  tileSize: number,
  timeMs = 0
): void {
  const width = map.cols * tileSize;
  const height = map.rows * tileSize;
  const t = timeMs * 0.001;

  ctx.save();
  if (map.theme === 'grass') {
    // Verdant Grassland: Windy effect (sweeping wind-gust ribbons + drifting sunlit leaves)
    ctx.lineCap = 'round';
    for (let i = 0; i < 6; i++) {
      const speed = 135 + (i % 3) * 40;
      const gx = ((t * speed + i * 260) % (width + 260)) - 130;
      const baseY = ((i * 137 + 60) % Math.max(80, height - 40)) + Math.sin(t * 1.4 + i) * 14;
      const len = 70 + (i % 3) * 28;
      const alpha = 0.14 + 0.08 * Math.sin(t * 2 + i);

      ctx.strokeStyle = `rgba(255, 255, 255, ${alpha.toFixed(3)})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(gx, baseY);
      ctx.quadraticCurveTo(gx + len * 0.5, baseY - 10, gx + len, baseY + 2);
      ctx.stroke();
    }

    // Drifting leaves / pollen motes
    for (let i = 0; i < 12; i++) {
      const lx = ((t * (75 + (i % 4) * 18) + i * 113) % (width + 40)) - 20;
      const ly = ((t * 18 + i * 89 + Math.sin(t * 2.2 + i) * 22) % (height + 20)) - 10;
      ctx.save();
      ctx.translate(lx, ly);
      ctx.rotate(t * 2.5 + i);
      ctx.fillStyle = i % 3 === 0 ? 'rgba(254, 240, 138, 0.5)' : 'rgba(163, 230, 53, 0.55)';
      ctx.beginPath();
      ctx.ellipse(0, 0, 4.2, 2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  } else if (map.theme === 'desert') {
    // Rodust Dryland: Dusty atmospheric haze + blowing sand streaks & dust motes
    const haze = ctx.createLinearGradient(0, 0, width, height);
    haze.addColorStop(0, 'rgba(217, 174, 110, 0.08)');
    haze.addColorStop(0.5, 'rgba(232, 194, 136, 0.14)');
    haze.addColorStop(1, 'rgba(194, 146, 82, 0.12)');
    ctx.fillStyle = haze;
    ctx.fillRect(0, 0, width, height);

    ctx.lineCap = 'round';
    for (let i = 0; i < 8; i++) {
      const speed = 155 + (i % 3) * 35;
      const dx = ((t * speed + i * 210) % (width + 240)) - 120;
      const dy = ((i * 97 + 45) % Math.max(80, height - 30)) + Math.sin(t * 1.1 + i) * 10;
      const len = 85 + (i % 3) * 30;
      ctx.strokeStyle = 'rgba(245, 222, 179, 0.22)';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(dx, dy);
      ctx.quadraticCurveTo(dx + len * 0.5, dy - 6, dx + len, dy + 4);
      ctx.stroke();
    }

    // Swirling dust motes
    for (let i = 0; i < 18; i++) {
      const mx = ((t * (90 + (i % 5) * 20) + i * 87) % (width + 30)) - 15;
      const my = ((t * 12 + i * 67 + Math.sin(t * 1.8 + i) * 18) % (height + 20)) - 10;
      ctx.fillStyle = 'rgba(253, 230, 180, 0.38)';
      ctx.beginPath();
      ctx.arc(mx, my, 1.5 + (i % 3) * 0.7, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (map.theme === 'obsidian') {
    // Evil Graveyard: Eerie drifting fog wisps + floating spectral fireflies
    const fogGrad = ctx.createRadialGradient(
      width * 0.5,
      height * 0.5,
      width * 0.2,
      width * 0.5,
      height * 0.5,
      width * 0.72
    );
    fogGrad.addColorStop(0, 'rgba(15, 15, 25, 0)');
    fogGrad.addColorStop(1, 'rgba(10, 8, 18, 0.28)');
    ctx.fillStyle = fogGrad;
    ctx.fillRect(0, 0, width, height);

    for (let i = 0; i < 6; i++) {
      const fx = ((t * (26 + i * 4) + i * 240) % (width + 260)) - 130;
      const fy = ((i * 127 + 50) % Math.max(80, height - 40)) + Math.sin(t * 0.6 + i) * 12;
      const rx = 85 + (i % 3) * 25;
      const ry = 22 + (i % 2) * 8;
      const mist = ctx.createRadialGradient(fx, fy, 4, fx, fy, rx);
      mist.addColorStop(0, 'rgba(167, 139, 250, 0.08)');
      mist.addColorStop(1, 'rgba(167, 139, 250, 0)');
      ctx.fillStyle = mist;
      ctx.beginPath();
      ctx.ellipse(fx, fy, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Spectral wisps / fireflies
    for (let i = 0; i < 14; i++) {
      const wx = ((i * 131 + Math.sin(t * 0.8 + i) * 35) % width + width) % width;
      const wy = ((i * 97 + Math.cos(t * 0.9 + i * 1.3) * 28) % height + height) % height;
      const pulse = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t * 3 + i * 2.1));
      ctx.fillStyle = i % 2 === 0 ? `rgba(110, 231, 183, ${0.45 * pulse})` : `rgba(192, 132, 252, ${0.45 * pulse})`;
      ctx.beginPath();
      ctx.arc(wx, wy, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

export function drawPathOverlay(
  ctx: CanvasRenderingContext2D,
  waypoints: GridPoint[],
  tileSize: number,
  timeMs = 0
): void {
  if (waypoints.length < 2) return;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.setLineDash([tileSize * 0.22, tileSize * 0.16]);
  ctx.lineDashOffset = -(timeMs * 0.025);

  const trace = () => {
    ctx.beginPath();
    waypoints.forEach((wp, i) => {
      const px = (wp.x + 0.5) * tileSize;
      const py = (wp.y + 0.5) * tileSize;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
  };

  // Subtle dark shadow under gray line for readability on cobblestone
  ctx.strokeStyle = 'rgba(24, 24, 27, 0.55)';
  ctx.lineWidth = Math.max(4, tileSize * 0.11);
  trace();
  ctx.stroke();

  // Crisp gray dashed path line
  ctx.strokeStyle = 'rgba(212, 212, 216, 0.92)';
  ctx.lineWidth = Math.max(2.5, tileSize * 0.075);
  trace();
  ctx.stroke();
  ctx.setLineDash([]);

  // Draw directional gray arrowheads every 2 segments
  for (let i = 0; i < waypoints.length - 1; i += 2) {
    const a = waypoints[i];
    const b = waypoints[i + 1];
    const mx = ((a.x + b.x) / 2 + 0.5) * tileSize;
    const my = ((a.y + b.y) / 2 + 0.5) * tileSize;
    const ang = Math.atan2(b.y - a.y, b.x - a.x);
    const sz = Math.max(5.5, tileSize * 0.16);
    ctx.save();
    ctx.translate(mx, my);
    ctx.rotate(ang);
    ctx.fillStyle = '#e4e4e7';
    ctx.strokeStyle = 'rgba(24, 24, 27, 0.7)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(sz, 0);
    ctx.lineTo(-sz * 0.7, -sz * 0.65);
    ctx.lineTo(-sz * 0.7, sz * 0.65);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
}

let evilCastleImg: HTMLImageElement | null = null;
let catCastleImg: HTMLImageElement | null = null;

function getCastleSprite(kind: 'evil' | 'cat'): HTMLImageElement | null {
  if (typeof Image === 'undefined') return null;
  if (kind === 'evil') {
    if (!evilCastleImg) {
      evilCastleImg = new Image();
      evilCastleImg.src = '/assets/castles/evil-castle.png';
    }
    return evilCastleImg.complete && evilCastleImg.naturalWidth > 0 ? evilCastleImg : null;
  }
  if (!catCastleImg) {
    catCastleImg = new Image();
    catCastleImg.src = '/assets/castles/cat-castle.png';
  }
  return catCastleImg.complete && catCastleImg.naturalWidth > 0 ? catCastleImg : null;
}

// Preload both castle PNGs immediately in browser
if (typeof Image !== 'undefined') {
  getCastleSprite('evil');
  getCastleSprite('cat');
}

export function drawEnemySpawnBurst(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  tileSize: number,
  progress: number
): void {
  if (progress < 0 || progress >= 1) return;
  const s = tileSize / 64;
  const inv = 1 - progress;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(s, s);
  ctx.globalCompositeOperation = 'lighter';

  // Gate portal flare
  const flare = ctx.createRadialGradient(0, 12, 2, 0, 12, 34);
  flare.addColorStop(0, `rgba(255, 210, 120, ${(inv * 0.72).toFixed(3)})`);
  flare.addColorStop(0.45, `rgba(239, 68, 68, ${(inv * 0.48).toFixed(3)})`);
  flare.addColorStop(1, 'rgba(239, 68, 68, 0)');
  ctx.fillStyle = flare;
  ctx.beginPath();
  ctx.arc(0, 12, 34, 0, Math.PI * 2);
  ctx.fill();

  // Expanding crimson shockwave ring on ground
  const ringRx = 10 + progress * 28;
  const ringRy = 4 + progress * 10;
  ctx.strokeStyle = `rgba(251, 146, 60, ${(inv * 0.85).toFixed(3)})`;
  ctx.lineWidth = Math.max(1.2, 2.8 * inv);
  ctx.beginPath();
  ctx.ellipse(0, 22, ringRx, ringRy, 0, 0, Math.PI * 2);
  ctx.stroke();

  // Rising ember sparks bursting from the portcullis
  for (let i = 0; i < 6; i++) {
    const ang = -Math.PI * 0.85 + (i / 5) * Math.PI * 0.7;
    const dist = 8 + progress * (18 + (i % 2) * 8);
    const sx = Math.cos(ang) * dist;
    const sy = 14 + Math.sin(ang) * dist - progress * 8;
    ctx.fillStyle = i % 2 === 0
      ? `rgba(254, 240, 138, ${(inv * 0.9).toFixed(3)})`
      : `rgba(248, 113, 113, ${(inv * 0.85).toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(sx, sy, Math.max(1.2, 2.6 * inv), 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function drawEnemyBase(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  tileSize: number,
  timeMs = 0
): void {
  const s = tileSize / 64;
  const img = getCastleSprite('evil');

  if (img) {
    const t = timeMs * 0.001;
    const pulse = 0.5 + 0.5 * Math.sin(t * 3.4);
    const flicker = 0.5 + 0.5 * Math.sin(t * 11.5) * Math.cos(t * 6.3);
    const breath = Math.sin(t * 2.4);

    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(s, s);

    // 1. Ground shadow + pulsing crimson hellfire underglow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.44)';
    ctx.beginPath();
    ctx.ellipse(0, 26, 36, 10, 0, 0, Math.PI * 2);
    ctx.fill();

    const underGlow = ctx.createRadialGradient(0, 22, 4, 0, 22, 34);
    underGlow.addColorStop(0, `rgba(239, 68, 68, ${0.26 + flicker * 0.18})`);
    underGlow.addColorStop(1, 'rgba(239, 68, 68, 0)');
    ctx.fillStyle = underGlow;
    ctx.beginPath();
    ctx.ellipse(0, 22, 34, 13, 0, 0, Math.PI * 2);
    ctx.fill();

    // 2. Rising cursed purple-gray smoke wisps behind spires
    for (let i = 0; i < 4; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const phase = (t * 0.42 + i * 0.27) % 1;
      const sx = side * 26 + Math.sin(t * 2.2 + i * 2) * 5;
      const sy = -36 - phase * 24;
      const sr = 4.5 + phase * 6.5;
      const alpha = Math.sin(phase * Math.PI) * 0.34;
      ctx.fillStyle = `rgba(92, 68, 96, ${alpha})`;
      ctx.beginPath();
      ctx.arc(sx, sy, sr, 0, Math.PI * 2);
      ctx.fill();
    }

    // 3. Animated Evil Castle sprite (subtle grounded thrum)
    const targetH = 84;
    const targetW = (img.naturalWidth / img.naturalHeight) * targetH;
    ctx.save();
    ctx.translate(0, 27);
    ctx.scale(1 - breath * 0.01, 1 + breath * 0.014);
    ctx.drawImage(img, -targetW / 2, -targetH, targetW, targetH);

    // 4. Flickering furnace glow inside portcullis gate
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const gateGlow = ctx.createRadialGradient(0, -16, 2, 0, -16, 20);
    gateGlow.addColorStop(0, `rgba(255, 135, 30, ${0.22 + flicker * 0.22})`);
    gateGlow.addColorStop(0.6, `rgba(220, 38, 38, ${0.12 + flicker * 0.12})`);
    gateGlow.addColorStop(1, 'rgba(220, 38, 38, 0)');
    ctx.fillStyle = gateGlow;
    ctx.beginPath();
    ctx.arc(0, -16, 20, 0, Math.PI * 2);
    ctx.fill();

    // 5. Pulsing glowing fiery red eyes
    for (const ex of [-8.2, 8.2]) {
      const eyeGlow = ctx.createRadialGradient(ex, -41.5, 0.5, ex, -41.5, 7.5);
      eyeGlow.addColorStop(0, `rgba(255, 220, 120, ${0.4 + pulse * 0.45})`);
      eyeGlow.addColorStop(0.45, `rgba(239, 68, 68, ${0.35 + pulse * 0.35})`);
      eyeGlow.addColorStop(1, 'rgba(239, 68, 68, 0)');
      ctx.fillStyle = eyeGlow;
      ctx.beginPath();
      ctx.arc(ex, -41.5, 7.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // 6. Rising hot glowing embers from the furnace gate
    for (let i = 0; i < 5; i++) {
      const p = (t * 0.85 + i * 0.21) % 1;
      const ex = Math.sin(t * 4 + i * 1.9) * 8;
      const ey = -6 - p * 26;
      const alpha = Math.sin(p * Math.PI) * 0.9;
      ctx.fillStyle = p < 0.5 ? `rgba(254, 240, 138, ${alpha})` : `rgba(251, 146, 60, ${alpha})`;
      ctx.beginPath();
      ctx.arc(ex, ey, 1.3 + (1 - p) * 0.8, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
    ctx.restore();
    return;
  }

  const wave = Math.sin(timeMs * 0.006) * 2.5;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(s, s);

  // Soft shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
  ctx.beginPath();
  ctx.ellipse(0, 24, 30, 8, 0, 0, Math.PI * 2);
  ctx.fill();

  // Flanking gothic side towers
  const towerGrad = ctx.createLinearGradient(0, -28, 0, 22);
  towerGrad.addColorStop(0, '#3f3f46');
  towerGrad.addColorStop(1, '#18181b');
  ctx.fillStyle = towerGrad;
  ctx.strokeStyle = '#09090b';
  ctx.lineWidth = 2;

  for (const dir of [-1, 1]) {
    ctx.beginPath();
    ctx.roundRect(dir * 16 - 8, -22, 16, 44, 3);
    ctx.fill();
    ctx.stroke();

    // Pointed dark iron spire roof
    ctx.fillStyle = '#7f1d1d';
    ctx.beginPath();
    ctx.moveTo(dir * 16 - 10, -21);
    ctx.lineTo(dir * 16, -34);
    ctx.lineTo(dir * 16 + 10, -21);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = towerGrad;
  }

  // Central Evil Keep body
  const wallGrad = ctx.createLinearGradient(0, -20, 0, 22);
  wallGrad.addColorStop(0, '#52525b');
  wallGrad.addColorStop(1, '#18181b');
  ctx.fillStyle = wallGrad;
  ctx.beginPath();
  ctx.roundRect(-18, -16, 36, 38, 4);
  ctx.fill();
  ctx.stroke();

  // Battlements on central keep
  ctx.fillStyle = '#27272a';
  for (const bx of [-15, -4, 7]) {
    ctx.beginPath();
    ctx.roundRect(bx, -22, 8, 7, 1.5);
    ctx.fill();
    ctx.stroke();
  }

  // Fluttering crimson war banner
  ctx.strokeStyle = '#a1a1aa';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(0, -22);
  ctx.lineTo(0, -35);
  ctx.stroke();
  ctx.fillStyle = '#dc2626';
  ctx.beginPath();
  ctx.moveTo(0, -35);
  ctx.quadraticCurveTo(8, -34 + wave, 14, -31 + wave * 0.6);
  ctx.lineTo(0, -27);
  ctx.closePath();
  ctx.fill();

  // Fiery glowing portal archway with iron portcullis bars
  const glowPulse = 0.85 + Math.sin(timeMs * 0.008) * 0.15;
  const gateGrad = ctx.createRadialGradient(0, 10, 2, 0, 10, 16);
  gateGrad.addColorStop(0, `rgba(254, 202, 202, ${glowPulse})`);
  gateGrad.addColorStop(0.5, '#dc2626');
  gateGrad.addColorStop(1, '#450a0a');
  ctx.fillStyle = gateGrad;
  ctx.strokeStyle = '#09090b';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 6, 11, Math.PI, 0);
  ctx.lineTo(11, 22);
  ctx.lineTo(-11, 22);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Iron portcullis bars
  ctx.strokeStyle = '#18181b';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-4, -4);
  ctx.lineTo(-4, 22);
  ctx.moveTo(4, -4);
  ctx.lineTo(4, 22);
  ctx.moveTo(-10, 8);
  ctx.lineTo(10, 8);
  ctx.stroke();

  // Glowing angry skull/eyes crest above gate
  ctx.fillStyle = '#f87171';
  ctx.beginPath();
  ctx.moveTo(-7, -11);
  ctx.lineTo(-1.5, -8);
  ctx.lineTo(-6, -7);
  ctx.closePath();
  ctx.moveTo(7, -11);
  ctx.lineTo(1.5, -8);
  ctx.lineTo(6, -7);
  ctx.closePath();
  ctx.fill();

  ctx.restore();
}

function drawCatBase(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  tileSize: number,
  timeMs = 0
): void {
  const s = tileSize / 64;
  const img = getCastleSprite('cat');

  if (img) {
    const t = timeMs * 0.001;
    const breath = Math.sin(t * 2.8);
    const shimmer = 0.5 + 0.5 * Math.sin(t * 3.1);

    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(s, s);

    // 1. Soft ground shadow + warm welcoming golden glow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.34)';
    ctx.beginPath();
    ctx.ellipse(0, 26, 35, 9.5, 0, 0, Math.PI * 2);
    ctx.fill();

    const aura = ctx.createRadialGradient(0, 18, 4, 0, 18, 36);
    aura.addColorStop(0, `rgba(253, 224, 71, ${0.18 + shimmer * 0.14})`);
    aura.addColorStop(1, 'rgba(253, 224, 71, 0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.ellipse(0, 18, 36, 15, 0, 0, Math.PI * 2);
    ctx.fill();

    // 2. Animated Cat Castle sprite (gentle cheerful ground-anchored breathing)
    const targetH = 84;
    const targetW = (img.naturalWidth / img.naturalHeight) * targetH;
    ctx.save();
    ctx.translate(0, 27);
    ctx.scale(1 - breath * 0.01, 1 + breath * 0.015);
    ctx.drawImage(img, -targetW / 2, -targetH, targetW, targetH);

    // 3. Soft sunlit warmth over the golden doors
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const doorGlow = ctx.createRadialGradient(0, -17, 2, 0, -17, 19);
    doorGlow.addColorStop(0, `rgba(254, 240, 138, ${0.14 + shimmer * 0.14})`);
    doorGlow.addColorStop(1, 'rgba(254, 240, 138, 0)');
    ctx.fillStyle = doorGlow;
    ctx.beginPath();
    ctx.arc(0, -17, 19, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.restore();

    // 4. Floating twinkling golden star sparkles around the cat-ear towers & emerald crest
    const sparkleSpots = [
      { bx: -26, by: -26, phase: 0.0 },
      { bx: 27, by: -22, phase: 1.6 },
      { bx: -14, by: -44, phase: 3.1 },
      { bx: 18, by: -42, phase: 4.5 },
    ];
    for (const sp of sparkleSpots) {
      const tw = 0.5 + 0.5 * Math.sin(t * 4.2 + sp.phase);
      const bob = Math.sin(t * 2.2 + sp.phase) * 2.5;
      const sx = sp.bx;
      const sy = sp.by + bob;
      const sz = 1.6 + tw * 2.6;
      ctx.save();
      ctx.translate(sx, sy);
      ctx.fillStyle = `rgba(255, 250, 210, ${0.35 + tw * 0.65})`;
      ctx.beginPath();
      ctx.moveTo(0, -sz);
      ctx.quadraticCurveTo(0, 0, sz, 0);
      ctx.quadraticCurveTo(0, 0, 0, sz);
      ctx.quadraticCurveTo(0, 0, -sz, 0);
      ctx.quadraticCurveTo(0, 0, 0, -sz);
      ctx.fill();
      ctx.restore();
    }

    ctx.restore();
    return;
  }

  const wave = Math.sin(timeMs * 0.0055) * 2.2;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(s, s);

  // Soft shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.34)';
  ctx.beginPath();
  ctx.ellipse(0, 24, 30, 8, 0, 0, Math.PI * 2);
  ctx.fill();

  // Twin side castle towers with cute pointed cat-ear roofs!
  for (const dir of [-1, 1]) {
    ctx.fillStyle = '#f4f4f5';
    ctx.strokeStyle = '#18181b';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(dir * 16 - 8, -16, 16, 38, 3);
    ctx.fill();
    ctx.stroke();

    // Cute cat-ear turret roof
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(dir * 16 - 9, -15);
    ctx.lineTo(dir * 16 + dir * 2, -31);
    ctx.lineTo(dir * 16 + 9, -15);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Soft pink inner ear
    ctx.fillStyle = '#fda4af';
    ctx.beginPath();
    ctx.moveTo(dir * 16 - 5, -16);
    ctx.lineTo(dir * 16 + dir * 1.5, -26);
    ctx.lineTo(dir * 16 + 5, -16);
    ctx.closePath();
    ctx.fill();

    // Cozy warm glowing window
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.arc(dir * 16, -2, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 1.2;
    ctx.stroke();
  }

  // Central Cream-Stone Citadel body
  const wallGrad = ctx.createLinearGradient(0, -16, 0, 22);
  wallGrad.addColorStop(0, '#ffffff');
  wallGrad.addColorStop(1, '#e4e4e7');
  ctx.fillStyle = wallGrad;
  ctx.strokeStyle = '#18181b';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(-17, -14, 34, 36, 5);
  ctx.fill();
  ctx.stroke();

  // Emerald & gold bastion crown roof
  ctx.fillStyle = '#10b981';
  ctx.beginPath();
  ctx.roundRect(-19, -18, 38, 7, 3);
  ctx.fill();
  ctx.stroke();

  // Fluttering gold pennant flag on center spire
  ctx.strokeStyle = '#78716c';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(0, -18);
  ctx.lineTo(0, -32);
  ctx.stroke();
  ctx.fillStyle = '#f59e0b';
  ctx.beginPath();
  ctx.moveTo(0, -32);
  ctx.quadraticCurveTo(7, -31 + wave, 13, -28 + wave * 0.6);
  ctx.lineTo(0, -24);
  ctx.closePath();
  ctx.fill();

  // Warm wooden double-door archway
  const doorGrad = ctx.createLinearGradient(0, 2, 0, 22);
  doorGrad.addColorStop(0, '#f59e0b');
  doorGrad.addColorStop(1, '#b45309');
  ctx.fillStyle = doorGrad;
  ctx.beginPath();
  ctx.arc(0, 7, 10, Math.PI, 0);
  ctx.lineTo(10, 22);
  ctx.lineTo(-10, 22);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Center door seam & gold handles
  ctx.strokeStyle = '#78350f';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(0, -3);
  ctx.lineTo(0, 22);
  ctx.stroke();
  ctx.fillStyle = '#fef08a';
  ctx.beginPath();
  ctx.arc(-3, 12, 1.4, 0, Math.PI * 2);
  ctx.arc(3, 12, 1.4, 0, Math.PI * 2);
  ctx.fill();

  // Golden paw-print emblem above the gate
  ctx.fillStyle = '#10b981';
  ctx.beginPath();
  ctx.arc(0, -4.5, 2.8, 0, Math.PI * 2);
  ctx.arc(-3.8, -7.2, 1.3, 0, Math.PI * 2);
  ctx.arc(0, -8.5, 1.3, 0, Math.PI * 2);
  ctx.arc(3.8, -7.2, 1.3, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

export function renderGame(
  ctx: CanvasRenderingContext2D,
  engine: GameEngine,
  opts: RenderOptions
): void {
  ctx.imageSmoothingEnabled = true;
  const { map } = engine;
  const width = map.cols * TILE_SIZE;
  const height = map.rows * TILE_SIZE;
  ctx.clearRect(0, 0, width, height);

  // 1. Environment Tiles (with animated bushes & grass tufts)
  renderMapTiles(ctx, map, TILE_SIZE, opts.timeMs);

  // 1b. Evil Castle spawn burst when enemies emerge from a spawn gate
  for (const enemy of engine.enemies) {
    if (enemy.distanceTraveled < 0.55) {
      const wp = map.lanes?.[enemy.laneIndex]?.[0] ?? map.waypoints[0];
      const sx = wp ? (wp.x + 0.5) * TILE_SIZE : enemy.x * TILE_SIZE;
      const sy = wp ? (wp.y + 0.5) * TILE_SIZE : enemy.y * TILE_SIZE;
      drawEnemySpawnBurst(ctx, sx, sy, TILE_SIZE, enemy.distanceTraveled / 0.55);
    }
  }

  // 2. Placement highlights
  if (opts.placingTower) {
    for (let y = 0; y < map.rows; y++) {
      for (let x = 0; x < map.cols; x++) {
        const check = engine.canPlaceTower(opts.placingTower.id, x, y);
        if (map.tiles[y][x] === opts.placingTower.unitType) {
          ctx.fillStyle = check.ok ? 'rgba(16, 185, 129, 0.22)' : 'rgba(239, 68, 68, 0.22)';
          ctx.beginPath();
          ctx.roundRect(x * TILE_SIZE + 3, y * TILE_SIZE + 3, TILE_SIZE - 6, TILE_SIZE - 6, 8);
          ctx.fill();
        }
      }
    }

    if (opts.hoverTile) {
      const { gx, gy } = opts.hoverTile;
      const check = engine.canPlaceTower(opts.placingTower.id, gx, gy);
      const cx = (gx + 0.5) * TILE_SIZE;
      const cy = (gy + 0.5) * TILE_SIZE;
      const rangePx = opts.placingTower.phases[0].range * TILE_SIZE;

      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, rangePx, 0, Math.PI * 2);
      ctx.fillStyle = check.ok ? 'rgba(161, 161, 170, 0.16)' : 'rgba(239, 68, 68, 0.12)';
      ctx.fill();
      ctx.strokeStyle = check.ok ? 'rgba(212, 212, 216, 0.72)' : 'rgba(239, 68, 68, 0.85)';
      ctx.lineWidth = 2;
      ctx.setLineDash([7, 5]);
      ctx.stroke();
      ctx.restore();

      ctx.strokeStyle = check.ok ? '#34d399' : '#f87171';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.roundRect(gx * TILE_SIZE + 3, gy * TILE_SIZE + 3, TILE_SIZE - 6, TILE_SIZE - 6, 8);
      ctx.stroke();

      // Live translucent preview of the cat unit about to be placed (exact same scale as placed unit)
      ctx.save();
      ctx.translate(cx, cy);
      const previewScale = CAT_BALANCE[opts.placingTower.id]?.sizeScale ?? 1;
      if (previewScale !== 1) ctx.scale(previewScale, previewScale);
      ctx.globalAlpha = check.ok ? 0.88 : 0.42;
      drawCatUnit(ctx, opts.placingTower.id, Math.PI, 0, false, 0, opts.timeMs, 0);
      ctx.restore();
    }
  }

  // 3. Selected tower range ring
  if (opts.selectedTowerId) {
    const sel = engine.towers.find((t) => t.id === opts.selectedTowerId);
    if (sel) {
      const stats = engine.getTowerPhaseStats(sel);
      const cx = (sel.gx + 0.5) * TILE_SIZE;
      const cy = (sel.gy + 0.5) * TILE_SIZE;
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, stats.range * TILE_SIZE, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(161, 161, 170, 0.16)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(212, 212, 216, 0.72)';
      ctx.lineWidth = 2;
      ctx.setLineDash([7, 5]);
      ctx.stroke();
      ctx.restore();
    }
  }

  // 4. Cat Towers
  for (const tower of engine.towers) {
    drawTower(ctx, engine, tower, tower.id === opts.selectedTowerId, opts.timeMs);
  }

  // 5. Enemies (Y-depth sorted so staggered squads overlap cleanly from back to front)
  const sortedEnemies = [...engine.enemies].sort(
    (a, b) => a.y + a.laneOffset * 0.65 - (b.y + b.laneOffset * 0.65)
  );
  for (const enemy of sortedEnemies) {
    drawEnemy(ctx, engine, enemy, opts.timeMs);
  }

  // 6. Projectiles
  for (const p of engine.projectiles) {
    const fx = p.fromX * TILE_SIZE;
    const fy = p.fromY * TILE_SIZE;
    const tx = p.toX * TILE_SIZE;
    const ty = p.toY * TILE_SIZE;

    if (p.kind === 'grenade') {
      const arcLift = Math.sin(p.progress * Math.PI) * 34;
      const gx = p.x * TILE_SIZE;
      const gy = p.y * TILE_SIZE;
      const py = gy - arcLift;

      // Ground shadow under arcing grenade
      ctx.save();
      const shadowScale = Math.max(0.45, 1 - (arcLift / 34) * 0.45);
      ctx.fillStyle = `rgba(0, 0, 0, ${0.28 * shadowScale})`;
      ctx.beginPath();
      ctx.ellipse(gx, gy + 5, 9 * shadowScale, 4 * shadowScale, 0, 0, Math.PI * 2);
      ctx.fill();

      // Trailing smoke/spark motes behind thrown grenade
      const prevProg = Math.max(0, p.progress - 0.12);
      const trailX = (p.fromX + (p.toX - p.fromX) * prevProg) * TILE_SIZE;
      const trailY =
        (p.fromY + (p.toY - p.fromY) * prevProg) * TILE_SIZE - Math.sin(prevProg * Math.PI) * 34;
      ctx.fillStyle = 'rgba(255, 237, 213, 0.55)';
      ctx.beginPath();
      ctx.arc(trailX, trailY, 3.2, 0, Math.PI * 2);
      ctx.fill();

      // Separate thrown chibi grenade asset spinning smoothly through the air!
      const grenImg = getDemocatGrenadeImage();
      const spinDir = p.toX >= p.fromX ? 1 : -1;
      ctx.translate(gx, py);
      ctx.rotate(p.progress * Math.PI * 3.4 * spinDir);
      if (grenImg) {
        const size = 24;
        ctx.drawImage(grenImg, -size / 2, -size / 2, size, size);
      } else {
        ctx.fillStyle = '#27272a';
        ctx.beginPath();
        ctx.arc(0, 0, 6.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(-1, -1, 4, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    } else {
      // Gun tracer line starting accurately at the exact gun barrel muzzle (fx, fy)
      const alpha = Math.max(0, 1 - p.progress);
      const isHeadshot = p.kind === 'headshot';
      const isSniper = p.kind === 'sniper';
      const lineColor = isHeadshot ? '#e879f9' : isSniper ? p.color : '#fef08a';
      const coreWidth = isHeadshot ? 4.5 : isSniper ? 2.6 : 2;

      ctx.save();
      ctx.lineCap = 'round';
      // Soft outer glow
      ctx.globalAlpha = alpha * 0.35;
      ctx.strokeStyle = lineColor;
      ctx.lineWidth = coreWidth * 2.5;
      ctx.beginPath();
      ctx.moveTo(fx, fy);
      ctx.lineTo(tx, ty);
      ctx.stroke();

      // Crisp inner tracer line
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = isHeadshot ? '#f5d0fe' : '#ffffff';
      ctx.lineWidth = coreWidth;
      ctx.beginPath();
      ctx.moveTo(fx, fy);
      ctx.lineTo(tx, ty);
      ctx.stroke();
      ctx.restore();
    }
  }

  // 7. Visual Effects
  for (const fx of engine.effects) {
    const t = fx.age / fx.duration;
    const alpha = Math.max(0, 1 - t);
    const px = fx.x * TILE_SIZE;
    const py = fx.y * TILE_SIZE;

    ctx.save();
    ctx.globalAlpha = alpha;
    if (fx.kind === 'explosion') {
      const hitRadiusPx = (fx.radius ?? 1.4) * TILE_SIZE;
      const r = hitRadiusPx * 0.58;
      drawComicExplosion(ctx, px, py, r, t, hitRadiusPx);
    } else if (fx.kind === 'place') {
      // Crisp landing ring + outward dust puffs when deploying a cat
      const ringR = (0.24 + t * 0.52) * TILE_SIZE;
      ctx.strokeStyle = `rgba(167, 243, 208, ${Math.max(0, 1 - t)})`;
      ctx.lineWidth = Math.max(1.5, 3.5 * (1 - t));
      ctx.beginPath();
      ctx.ellipse(px, py + 12, ringR, ringR * 0.48, 0, 0, Math.PI * 2);
      ctx.stroke();

      for (let i = 0; i < 8; i++) {
        const ang = (i / 8) * Math.PI * 2 + 0.2;
        const dist = (0.15 + t * 0.48) * TILE_SIZE;
        const dx = px + Math.cos(ang) * dist;
        const dy = py + 10 + Math.sin(ang) * dist * 0.48 - t * 10;
        const puffR = (1 - t) * (i % 2 === 0 ? 5.5 : 3.8);
        ctx.fillStyle =
          i % 2 === 0
            ? `rgba(255, 251, 235, ${0.75 * (1 - t)})`
            : `rgba(110, 231, 183, ${0.7 * (1 - t)})`;
        ctx.beginPath();
        ctx.arc(dx, dy, Math.max(0.8, puffR), 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (fx.kind === 'upgrade') {
      // Expanding golden shockwave ring + 8 rising twinkling star sparkles
      const ringR = (0.3 + t * 0.85) * TILE_SIZE;
      ctx.strokeStyle = `rgba(254, 240, 138, ${Math.max(0, 1 - t)})`;
      ctx.lineWidth = Math.max(1.5, 4.5 * (1 - t));
      ctx.beginPath();
      ctx.arc(px, py + 4, ringR, 0, Math.PI * 2);
      ctx.stroke();

      for (let i = 0; i < 8; i++) {
        const ang = (i / 8) * Math.PI * 2 + t * 1.4;
        const dist = (0.25 + t * 0.65) * TILE_SIZE;
        const sx = px + Math.cos(ang) * dist;
        const sy = py + Math.sin(ang) * dist * 0.65 - t * 26;
        const sz = (1 - t) * 6.5;
        ctx.save();
        ctx.translate(sx, sy);
        ctx.fillStyle = i % 2 === 0 ? '#fef08a' : '#ffffff';
        ctx.beginPath();
        ctx.moveTo(0, -sz);
        ctx.quadraticCurveTo(0, 0, sz, 0);
        ctx.quadraticCurveTo(0, 0, 0, sz);
        ctx.quadraticCurveTo(0, 0, -sz, 0);
        ctx.quadraticCurveTo(0, 0, 0, -sz);
        ctx.fill();
        ctx.restore();
      }
    } else if (fx.kind === 'summon') {
      const r = (fx.radius ?? 1) * TILE_SIZE * (0.35 + 0.65 * t);
      const grad = ctx.createRadialGradient(px, py, 2, px, py, r);
      grad.addColorStop(0, '#fef08a');
      grad.addColorStop(0.55, fx.color);
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(px, py, r, 0, Math.PI * 2);
      ctx.fill();
    } else if (fx.kind === 'death' && fx.trait) {
      ctx.save();
      ctx.translate(px, py - 11);
      drawEnemyDeath(
        ctx,
        fx.trait,
        fx.color,
        Math.min(1, t),
        fx.spriteKey,
        fx.facingRight ?? true,
        fx.isBoss
      );
      ctx.restore();
    } else if (fx.kind === 'text' && fx.text) {
      ctx.font = '700 13px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(0,0,0,0.75)';
      ctx.fillText(fx.text, px + 1, py - t * 22 + 1);
      ctx.fillStyle = fx.color;
      ctx.fillText(fx.text, px, py - t * 22);
    }
    ctx.restore();
  }

  // 8. Screen-wide theme atmospheric effects (windy leaves, dusty sandstorm, graveyard mist)
  renderMapAtmosphericEffects(ctx, map, TILE_SIZE, opts.timeMs);
}

function drawTower(
  ctx: CanvasRenderingContext2D,
  engine: GameEngine,
  tower: PlacedTower,
  selected: boolean,
  timeMs: number
): void {
  const cfg = engine.towerConfigs.get(tower.configId);
  if (!cfg) return;
  const cx = (tower.gx + 0.5) * TILE_SIZE;
  const cy = (tower.gy + 0.5) * TILE_SIZE;

  ctx.save();
  ctx.translate(cx, cy);

  if (selected) {
    ctx.strokeStyle = 'rgba(228, 228, 231, 0.92)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 2, 26, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Radiant golden upgrade aura & light beam when the cat levels up
  if (tower.upgradeFlash > 0) {
    const u = Math.min(1, tower.upgradeFlash / 0.8);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const aura = ctx.createRadialGradient(0, -2, 4, 0, -2, 38);
    aura.addColorStop(0, `rgba(255, 251, 210, ${0.75 * u})`);
    aura.addColorStop(0.5, `rgba(250, 204, 21, ${0.45 * u})`);
    aura.addColorStop(1, 'rgba(250, 204, 21, 0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, -2, 38, 0, Math.PI * 2);
    ctx.fill();

    // Soft rising golden light pillar
    const beam = ctx.createLinearGradient(0, 22, 0, -48);
    beam.addColorStop(0, `rgba(254, 240, 138, ${0.42 * u})`);
    beam.addColorStop(1, 'rgba(254, 240, 138, 0)');
    ctx.fillStyle = beam;
    ctx.fillRect(-18 * u, -48, 36 * u, 70);
    ctx.restore();
  }

  const catScale = CAT_BALANCE[cfg.id]?.sizeScale ?? 1;
  ctx.save();
  if (catScale !== 1) ctx.scale(catScale, catScale);
  drawCatUnit(
    ctx,
    cfg.id,
    tower.angle,
    tower.fireFlash,
    tower.buffRemaining > 0,
    tower.phase,
    timeMs,
    tower.gx * 13 + tower.gy * 7,
    tower.lastMuzzleIndex
  );
  ctx.restore();

  // Clean gold upgrade dots (1..5), tucked neatly beneath the scaled cat
  if (tower.phase > 0) {
    const startX = -((tower.phase - 1) * 6.5) / 2;
    for (let i = 0; i < tower.phase; i++) {
      ctx.fillStyle = '#facc15';
      ctx.strokeStyle = '#18181b';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.arc(startX + i * 6.5, 20.5, 2.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }

  ctx.restore();
}

function drawEnemy(
  ctx: CanvasRenderingContext2D,
  engine: GameEngine,
  enemy: ActiveEnemy,
  timeMs: number
): void {
  const cfg = engine.enemyConfigs.get(enemy.configId);
  if (!cfg) return;
  // Apply subtle road-width stagger so crowded waves form readable columns instead of stacking flat
  const lane = engine.lanes[enemy.laneIndex] ?? engine.lanes[0];
  let offX = 0;
  let offY = 0;
  if (enemy.laneOffset !== 0 && lane && lane.length > 1) {
    const nextIdx = Math.min(lane.length - 1, Math.max(1, enemy.waypointIndex + 1));
    const prevIdx = Math.max(0, nextIdx - 1);
    const segDx = lane[nextIdx].x - lane[prevIdx].x;
    const segDy = lane[nextIdx].y - lane[prevIdx].y;
    if (Math.abs(segDx) >= Math.abs(segDy)) {
      offY = enemy.laneOffset * TILE_SIZE;
    } else {
      offX = enemy.laneOffset * TILE_SIZE;
    }
  }

  const cx = enemy.x * TILE_SIZE + offX;
  const hasCustomSprite =
    Boolean(cfg.spriteKey) ||
    cfg.trait === 'normal' ||
    cfg.trait === 'quick' ||
    cfg.trait === 'heavy';
  // Custom sprites handle their own grounded walk/crawl/stomp vertical motion
  const bob = hasCustomSprite
    ? 0
    : Math.sin(timeMs * 0.012 + enemy.distanceTraveled * 4) * 2.5;
  // Center feet cleanly inside the sandy road (subtract 11px so y=+20 foot anchor sits near road center)
  const cy = enemy.y * TILE_SIZE + offY + bob - 11;
  const isBoss = cfg.trait === 'boss';

  const facingRight = enemy.facingRight;

  const isBloated = enemy.modifiers.includes('bloated');
  const isTiny = enemy.modifiers.includes('tiny');
  const isArmored = enemy.modifiers.includes('armored');
  const isBlessed = enemy.modifiers.includes('blessed');
  const isRush = enemy.modifiers.includes('rush');
  const isHidden = Boolean(cfg.hidden) || enemy.modifiers.includes('hidden');
  let modScale = 1;
  if (isBloated) modScale *= ENEMY_MODIFIER_BALANCE.bloated.sizeMult;
  if (isTiny) modScale *= ENEMY_MODIFIER_BALANCE.tiny.sizeMult;
  const baseSpriteH = hasCustomSprite
    ? getEnemySpriteHeight(cfg.trait, cfg.spriteKey, cfg.sizePx)
    : 34;
  const effSpriteH = Math.round(baseSpriteH * modScale);

  ctx.save();
  ctx.translate(cx, cy);

  // Rush: fiery amber-red speed lines streaming behind sprinting unit along its exact movement direction
  if (isRush) {
    const tSec = timeMs * 0.001;
    const backAng = (enemy.moveAngle ?? (facingRight ? 0 : Math.PI)) + Math.PI;
    const bx = Math.cos(backAng);
    const by = Math.sin(backAng);
    const px = -by;
    const py = bx;
    const bodyCy = 16 - effSpriteH * 0.45;
    ctx.save();
    ctx.lineCap = 'round';
    for (let i = 0; i < 4; i++) {
      const p = (tSec * 6.5 + i * 0.25) % 1;
      const dist = 8 + p * 22;
      const perpOffset = (i - 1.5) * Math.max(4.5, effSpriteH * 0.16);
      const sx = bx * dist + px * perpOffset;
      const sy = bodyCy + by * dist + py * perpOffset;
      const len = 10 + (1 - p) * 8;
      ctx.strokeStyle =
        i % 2 === 0
          ? `rgba(251, 146, 60, ${((1 - p) * 0.85).toFixed(3)})`
          : `rgba(244, 63, 94, ${((1 - p) * 0.75).toFixed(3)})`;
      ctx.lineWidth = 2.4 - i * 0.3;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx + bx * len, sy + by * len);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Bloated: subtle pulsing heavy crimson-orange ground ring
  if (isBloated) {
    const bPulse = 0.28 + Math.sin(timeMs * 0.006) * 0.12;
    ctx.save();
    ctx.strokeStyle = `rgba(249, 115, 22, ${bPulse.toFixed(3)})`;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(0, 20, Math.max(16, effSpriteH * 0.44), 6.8, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Blessed: soft golden-emerald ground radiance behind the unit
  if (isBlessed) {
    const gPulse = 0.24 + Math.sin(timeMs * 0.005) * 0.1;
    ctx.save();
    const aura = ctx.createRadialGradient(0, 20 - effSpriteH * 0.45, 4, 0, 20 - effSpriteH * 0.45, effSpriteH * 0.72);
    aura.addColorStop(0, `rgba(134, 239, 172, ${gPulse.toFixed(3)})`);
    aura.addColorStop(0.6, `rgba(250, 204, 21, ${(gPulse * 0.5).toFixed(3)})`);
    aura.addColorStop(1, 'rgba(74, 222, 128, 0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, 20 - effSpriteH * 0.45, effSpriteH * 0.72, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  if (isHidden) {
    ctx.globalAlpha = 0.48;
  }
  const spawnProg = enemy.distanceTraveled < 0.55 ? Math.max(0, enemy.distanceTraveled / 0.55) : 1;
  if (spawnProg < 1) {
    ctx.globalAlpha *= 0.25 + 0.75 * spawnProg;
  }
  // Desync animation phase slightly per enemy so packs don't move in robotic unison;
  // Rusher uses its exact movePhaseSec so leg speed (fast -> stop -> slow) stays synced with movement
  const animTime =
    cfg.spriteKey === 'monster_8_rusher'
      ? enemy.movePhaseSec * 1000
      : timeMs + ((enemy.id.charCodeAt(enemy.id.length - 1) || 0) * 137);
  ctx.save();
  const emergeScale = spawnProg < 1 ? 0.38 + 0.62 * spawnProg : 1;
  const totalScale = modScale * emergeScale;
  if (totalScale !== 1) {
    // Scale anchored at feet (y = 20) so Bloated/spawning enemies grow upward cleanly off the road
    ctx.translate(0, 20);
    ctx.scale(totalScale, totalScale);
    ctx.translate(0, -20);
  }
  drawEnemyUnit(
    ctx,
    cfg.trait,
    enemy.hitFlash > 0 ? Math.min(1, enemy.hitFlash / 0.14) : 0,
    enemy.shieldHp > 0,
    animTime,
    facingRight,
    cfg.spriteKey,
    enemy.summonBurstRemaining > 0,
    cfg.sizePx,
    cfg.rigConfig
  );
  ctx.restore();

  // Armored: yellow holographic energy barrier dome & orbiting specular star glint
  if (isArmored && enemy.shieldHp > 0) {
    const tSec = timeMs * 0.001;
    const shY = 20 - effSpriteH * 0.48;
    const shR = Math.max(16, effSpriteH * 0.52);
    ctx.save();
    // Translucent shining yellow holographic dome
    const dome = ctx.createRadialGradient(-shR * 0.3, shY - shR * 0.3, 2, 0, shY, shR);
    dome.addColorStop(0, 'rgba(254, 249, 195, 0.26)');
    dome.addColorStop(0.7, 'rgba(250, 204, 21, 0.14)');
    dome.addColorStop(1, 'rgba(234, 179, 8, 0.42)');
    ctx.fillStyle = dome;
    ctx.beginPath();
    ctx.arc(0, shY, shR, 0, Math.PI * 2);
    ctx.fill();

    // Subtle holographic scanline sweep inside the dome
    ctx.save();
    ctx.beginPath();
    ctx.arc(0, shY, shR - 1, 0, Math.PI * 2);
    ctx.clip();
    const scanOffset = ((tSec * 24) % (shR * 2)) - shR;
    ctx.strokeStyle = 'rgba(254, 240, 138, 0.32)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-shR, shY + scanOffset);
    ctx.lineTo(shR, shY + scanOffset);
    ctx.stroke();
    ctx.restore();

    ctx.strokeStyle = 'rgba(253, 224, 71, 0.9)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(0, shY, shR, 0, Math.PI * 2);
    ctx.stroke();

    // Bright shining 4-point specular star gliding around the shield rim
    const glintAng = tSec * 2.6;
    const gx = Math.cos(glintAng) * shR;
    const gy = shY + Math.sin(glintAng) * shR;
    const starS = 5.5 + Math.sin(tSec * 9) * 1.5;
    ctx.fillStyle = '#fef9c3';
    ctx.beginPath();
    ctx.moveTo(gx, gy - starS);
    ctx.lineTo(gx + starS * 0.28, gy - starS * 0.28);
    ctx.lineTo(gx + starS, gy);
    ctx.lineTo(gx + starS * 0.28, gy + starS * 0.28);
    ctx.lineTo(gx, gy + starS);
    ctx.lineTo(gx - starS * 0.28, gy + starS * 0.28);
    ctx.lineTo(gx - starS, gy);
    ctx.lineTo(gx - starS * 0.28, gy - starS * 0.28);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Blessed: radiant golden halo floating above head + rising emerald-gold healing sparkles
  if (isBlessed) {
    const tSec = timeMs * 0.001;
    const haloY = 20 - effSpriteH - 4 + Math.sin(tSec * 4.2) * 1.8;
    ctx.save();
    ctx.strokeStyle = 'rgba(250, 204, 21, 0.92)';
    ctx.lineWidth = 2.1;
    ctx.beginPath();
    ctx.ellipse(0, haloY, Math.max(9, effSpriteH * 0.24), 3.2, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Rising soft emerald/gold healing sparkles
    for (let i = 0; i < 3; i++) {
      const sp = (tSec * 0.85 + i * 0.33) % 1;
      const sx = Math.sin(tSec * 3 + i * 2.3) * (effSpriteH * 0.34);
      const sy = 16 - sp * (effSpriteH + 6);
      const sAlpha = Math.sin(sp * Math.PI) * 0.85;
      ctx.fillStyle = i % 2 === 0 ? `rgba(74, 222, 128, ${sAlpha.toFixed(3)})` : `rgba(254, 240, 138, ${sAlpha.toFixed(3)})`;
      ctx.fillRect(sx - 1, sy - 3, 2, 6);
      ctx.fillRect(sx - 3, sy - 1, 6, 2);
    }
    ctx.restore();
  }

  if (isHidden) {
    ctx.globalAlpha = 1;
  }

  // De-cluttered HP & Shield bars: only show on damaged enemies or bosses/minibosses
  const isDamaged = enemy.hp < enemy.maxHp || enemy.shieldHp < enemy.maxShieldHp;
  if (isDamaged || isBoss) {
    const barW = isBoss ? 46 : cfg.trait === 'heavy' || isBloated ? 36 : 28;
    const barY = hasCustomSprite
      ? Math.round(20 - effSpriteH - (isBlessed ? 12 : 7))
      : isBoss
        ? -34
        : -22;

    ctx.fillStyle = 'rgba(9, 9, 11, 0.85)';
    ctx.beginPath();
    ctx.roundRect(-barW / 2 - 1, barY - 1, barW + 2, 5.5, 2.5);
    ctx.fill();

    const hpRatio = Math.max(0, Math.min(1, enemy.hp / enemy.maxHp));
    ctx.fillStyle = '#22c55e';
    if (hpRatio > 0) {
      ctx.beginPath();
      ctx.roundRect(-barW / 2, barY, Math.max(2.5, barW * hpRatio), 3.5, 1.8);
      ctx.fill();
    }

    if (enemy.maxShieldHp > 0 && enemy.shieldHp > 0) {
      const shRatio = Math.max(0, Math.min(1, enemy.shieldHp / enemy.maxShieldHp));
      ctx.fillStyle = 'rgba(9, 9, 11, 0.85)';
      ctx.beginPath();
      ctx.roundRect(-barW / 2 - 1, barY - 5.5, barW + 2, 4.5, 2);
      ctx.fill();
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.roundRect(-barW / 2, barY - 4.5, Math.max(2.5, barW * shRatio), 2.5, 1.2);
      ctx.fill();
    }
  }

  ctx.restore();
}
