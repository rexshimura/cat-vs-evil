import { describe, expect, it } from 'vitest';
import { resolveMapPath } from '../pathfinding';
import { TileType } from '../../types/game';

describe('resolveMapPath', () => {
  it('finds a valid path from spawn to exit', () => {
    const tiles: TileType[][] = [
      ['spawn', 'path', 'path', 'ground'],
      ['ground', 'hill', 'path', 'ground'],
      ['ground', 'ground', 'path', 'exit'],
    ];
    const res = resolveMapPath(tiles);
    expect(res.valid).toBe(true);
    expect(res.waypoints.length).toBe(6);
    expect(res.waypoints[0]).toEqual({ x: 0, y: 0 });
    expect(res.waypoints[res.waypoints.length - 1]).toEqual({ x: 3, y: 2 });
  });

  it('rejects a map with disconnected spawn and exit', () => {
    const tiles: TileType[][] = [
      ['spawn', 'path', 'ground', 'exit'],
      ['ground', 'ground', 'ground', 'ground'],
    ];
    const res = resolveMapPath(tiles);
    expect(res.valid).toBe(false);
    expect(res.error).toContain('No connected path');
  });

  it('allows enemies to cross water using bridge tiles', () => {
    const tiles: TileType[][] = [
      ['spawn', 'path', 'bridge', 'path', 'exit'],
      ['ground', 'ground', 'water', 'ground', 'ground'],
    ];
    const res = resolveMapPath(tiles);
    expect(res.valid).toBe(true);
    expect(res.waypoints.length).toBe(5);
  });

  it('rejects a map missing spawn or exit', () => {
    const tiles: TileType[][] = [
      ['ground', 'path', 'path', 'exit'],
    ];
    const res = resolveMapPath(tiles);
    expect(res.valid).toBe(false);
    expect(res.error).toContain('Missing Spawn');
  });

  it('resolves multiple lanes when multiple Evil Castles (spawn tiles) exist', () => {
    const tiles: TileType[][] = [
      ['spawn', 'path', 'path', 'ground'],
      ['ground', 'ground', 'path', 'exit'],
      ['spawn', 'path', 'path', 'ground'],
    ];
    const res = resolveMapPath(tiles);
    expect(res.valid).toBe(true);
    expect(res.lanes.length).toBe(2);
    expect(res.lanes[0][0]).toEqual({ x: 0, y: 0 });
    expect(res.lanes[1][0]).toEqual({ x: 0, y: 2 });
    expect(res.lanes[0][res.lanes[0].length - 1]).toEqual({ x: 3, y: 1 });
    expect(res.lanes[1][res.lanes[1].length - 1]).toEqual({ x: 3, y: 1 });
  });
});
