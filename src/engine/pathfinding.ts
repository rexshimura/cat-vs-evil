import { GridPoint, TileType } from '../types/game';

export interface PathResult {
  valid: boolean;
  waypoints: GridPoint[];
  lanes: GridPoint[][];
  error?: string;
}

const DIRS: GridPoint[] = [
  { x: 1, y: 0 },
  { x: -1, y: 0 },
  { x: 0, y: 1 },
  { x: 0, y: -1 },
];

/**
 * Resolves valid orthogonal paths from every `spawn` (Evil Castle) tile through `path`/`bridge` tiles to `exit`.
 * Supports single-lane and multi-lane (multi-castle) maps.
 */
export function resolveMapPath(tiles: TileType[][]): PathResult {
  const rows = tiles.length;
  const cols = rows > 0 ? tiles[0].length : 0;
  if (rows === 0 || cols === 0) {
    return { valid: false, waypoints: [], lanes: [], error: 'Map has no tiles.' };
  }

  const spawns: GridPoint[] = [];
  let exit: GridPoint | null = null;

  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      if (tiles[y][x] === 'spawn') {
        spawns.push({ x, y });
      } else if (tiles[y][x] === 'exit') {
        if (exit) {
          return {
            valid: false,
            waypoints: [],
            lanes: [],
            error: 'Multiple Exit tiles found (only 1 allowed).',
          };
        }
        exit = { x, y };
      }
    }
  }

  if (spawns.length === 0) {
    return { valid: false, waypoints: [], lanes: [], error: 'Missing Spawn tile.' };
  }
  if (!exit) {
    return { valid: false, waypoints: [], lanes: [], error: 'Missing Exit tile.' };
  }

  const key = (p: GridPoint) => `${p.x},${p.y}`;
  const lanes: GridPoint[][] = [];

  for (let i = 0; i < spawns.length; i++) {
    const spawn = spawns[i];
    const queue: GridPoint[] = [spawn];
    const visited = new Set<string>([key(spawn)]);
    const parent = new Map<string, GridPoint>();
    let found: GridPoint[] | null = null;

    while (queue.length > 0) {
      const cur = queue.shift()!;
      if (cur.x === exit.x && cur.y === exit.y) {
        const path: GridPoint[] = [];
        let step: GridPoint | undefined = cur;
        while (step) {
          path.unshift(step);
          step = parent.get(key(step));
        }
        found = path;
        break;
      }

      for (const d of DIRS) {
        const nx = cur.x + d.x;
        const ny = cur.y + d.y;
        if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) continue;
        const t = tiles[ny][nx];
        if (t !== 'path' && t !== 'bridge' && t !== 'exit' && t !== 'spawn') continue;
        const nk = `${nx},${ny}`;
        if (visited.has(nk)) continue;
        visited.add(nk);
        parent.set(nk, cur);
        queue.push({ x: nx, y: ny });
      }
    }

    if (!found) {
      return {
        valid: false,
        waypoints: [],
        lanes: [],
        error:
          spawns.length > 1
            ? `No connected path from Evil Castle #${i + 1} to Exit.`
            : 'No connected path from Spawn to Exit.',
      };
    }
    lanes.push(found);
  }

  return { valid: true, waypoints: lanes[0], lanes };
}

/**
 * Finds the shortest walkable segment between two road tiles (`spawn`, `path`, `bridge`, `exit`).
 */
export function findWalkableSegment(
  tiles: TileType[][],
  from: GridPoint,
  to: GridPoint
): GridPoint[] | null {
  const rows = tiles.length;
  const cols = rows > 0 ? tiles[0].length : 0;
  const isWalkable = (t: TileType) =>
    t === 'spawn' || t === 'path' || t === 'bridge' || t === 'exit';

  if (from.x === to.x && from.y === to.y) return [from];

  const key = (p: GridPoint) => `${p.x},${p.y}`;
  const queue: GridPoint[] = [from];
  const visited = new Set<string>([key(from)]);
  const parent = new Map<string, GridPoint>();

  while (queue.length > 0) {
    const cur = queue.shift()!;
    if (cur.x === to.x && cur.y === to.y) {
      const seg: GridPoint[] = [];
      let step: GridPoint | undefined = cur;
      while (step) {
        seg.unshift(step);
        step = parent.get(key(step));
      }
      return seg;
    }

    for (const d of DIRS) {
      const nx = cur.x + d.x;
      const ny = cur.y + d.y;
      if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) continue;
      if (!isWalkable(tiles[ny][nx])) continue;
      const nk = `${nx},${ny}`;
      if (visited.has(nk)) continue;
      visited.add(nk);
      parent.set(nk, cur);
      queue.push({ x: nx, y: ny });
    }
  }
  return null;
}
