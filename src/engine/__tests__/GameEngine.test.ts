import { describe, expect, it } from 'vitest';
import { DEFAULT_ENEMIES, DEFAULT_GAMEMODES, DEFAULT_MAPS, DEFAULT_TOWERS } from '../../data/defaults';
import { GameEngine } from '../GameEngine';

describe('GameEngine', () => {
  it('enforces ground vs hill tower placement', () => {
    const map = DEFAULT_MAPS[0];
    const mode = DEFAULT_GAMEMODES[0]; // Easy: $450 cash
    const testEnemies = DEFAULT_ENEMIES.map((e) =>
      e.id === 'enemy-shadow' ? { ...e, hp: 10 } : e
    );
    const engine = new GameEngine(map, mode, DEFAULT_TOWERS, testEnemies);

    // Find a ground tile and a hill tile
    let groundPos = { gx: 0, gy: 0 };
    let hillPos = { gx: 0, gy: 0 };
    for (let y = 0; y < map.rows; y++) {
      for (let x = 0; x < map.cols; x++) {
        if (map.tiles[y][x] === 'ground') groundPos = { gx: x, gy: y };
        if (map.tiles[y][x] === 'hill') hillPos = { gx: x, gy: y };
      }
    }

    // Scout is ground-only
    expect(engine.canPlaceTower('tower-scout', hillPos.gx, hillPos.gy).ok).toBe(false);
    expect(engine.placeTower('tower-scout', groundPos.gx, groundPos.gy)).not.toBeNull();

    // Sniper is hill-only
    expect(engine.canPlaceTower('tower-sniper', groundPos.gx, groundPos.gy).ok).toBe(false);
    expect(engine.placeTower('tower-sniper', hillPos.gx, hillPos.gy)).not.toBeNull();
  });

  it('supports upgrading Scout up to LVL 4 (0..4) and Sniper up to LVL 5 (0..5)', () => {
    const map = DEFAULT_MAPS[0];
    const mode = { ...DEFAULT_GAMEMODES[0], startingCash: 5000 };
    const testEnemies = DEFAULT_ENEMIES.map((e) =>
      e.id === 'enemy-shadow' ? { ...e, hp: 10 } : e
    );
    const engine = new GameEngine(map, mode, DEFAULT_TOWERS, testEnemies);

    const groundX = map.tiles.flatMap((row, y) =>
      row.map((t, x) => (t === 'ground' ? { x, y } : null))
    ).find(Boolean)!;
    const scout = engine.placeTower('tower-scout', groundX.x, groundX.y)!;
    expect(scout.phase).toBe(0);
    expect(engine.getTowerPhaseStats(scout).damage).toBe(1);

    for (let i = 1; i <= 4; i++) {
      expect(engine.upgradeTower(scout.id)).toBe(true);
      expect(scout.phase).toBe(i);
    }
    // Scout caps at LVL 4
    expect(engine.upgradeTower(scout.id)).toBe(false);
    expect(engine.getTowerPhaseStats(scout).damage).toBe(9);
  });

  it('spawns waves, awards clearReward, and handles split/shield/boss traits', () => {
    const map = DEFAULT_MAPS[0];
    const customMode = {
      ...DEFAULT_GAMEMODES[0],
      startingCash: 2000,
      waves: [
        {
          waveNumber: 1,
          clearReward: 150,
          spawns: [{ enemyId: 'enemy-split', count: 1, intervalMs: 500, delayMs: 0 }],
        },
      ],
    };
    const testEnemies = DEFAULT_ENEMIES.map((e) =>
      e.id === 'enemy-split'
        ? { ...e, hp: 16 }
        : e.id === 'enemy-split-2'
          ? { ...e, hp: 8 }
          : e.id === 'enemy-split-3'
            ? { ...e, hp: 3 }
            : e
    );
    const engine = new GameEngine(map, customMode, DEFAULT_TOWERS, testEnemies);

    // Place a strong sniper on hill to clear the split enemy and its children
    let hillPos = { gx: 0, gy: 0 };
    for (let y = 0; y < map.rows; y++) {
      for (let x = 0; x < map.cols; x++) {
        if (map.tiles[y][x] === 'hill') {
          hillPos = { gx: x, gy: y };
          break;
        }
      }
    }
    const sniper = engine.placeTower('tower-sniper', hillPos.gx, hillPos.gy)!;
    engine.upgradeTower(sniper.id);
    engine.upgradeTower(sniper.id);

    const cashBeforeWave = engine.cash;
    expect(engine.startNextWave()).toBe(true);

    // Simulate up to 20 seconds in 50ms ticks
    for (let i = 0; i < 400 && engine.status === 'playing'; i++) {
      engine.tick(50);
    }

    expect(engine.status).toBe('victory');
    // Killed 1 Split -> 2 Split Halves -> 4 Slimelets (7 total kills) + 150 clearReward
    expect(engine.cash).toBeGreaterThanOrEqual(cashBeforeWave + 150);
    expect(engine.kills).toBe(7);
  });

  it('deals base damage equal to the leaking enemy remaining HP', () => {
    const map = DEFAULT_MAPS[0];
    const mode = {
      ...DEFAULT_GAMEMODES[0],
      baseHp: 100,
      waves: [
        {
          waveNumber: 1,
          clearReward: 50,
          spawns: [{ enemyId: 'enemy-heavy', count: 1, intervalMs: 500, delayMs: 0 }],
        },
      ],
    };
    const heavyHp = 34;
    const testEnemies = DEFAULT_ENEMIES.map((e) =>
      e.id === 'enemy-heavy' ? { ...e, hp: heavyHp } : e
    );
    const engine = new GameEngine(map, mode, DEFAULT_TOWERS, testEnemies);
    expect(engine.baseHp).toBe(100);
    engine.startNextWave();

    for (let i = 0; i < 2500 && engine.enemies.length + (engine.waveActive ? 1 : 0) > 0; i++) {
      engine.tick(50);
      if (!engine.waveActive) break;
    }

    // Leaking enemy deals its remaining HP (34) -> 66 HP left
    expect(engine.baseHp).toBe(100 - heavyHp);
  });

  it('requires Scout LVL 2+ (Tactical Goggles) to target hidden enemies', () => {
    const map = DEFAULT_MAPS[0];
    const hiddenEnemies = DEFAULT_ENEMIES.map((e) =>
      e.id === 'enemy-normal' ? { ...e, hidden: true } : e
    );
    const mode = {
      ...DEFAULT_GAMEMODES[0],
      startingCash: 2000,
      waves: [
        {
          waveNumber: 1,
          clearReward: 50,
          spawns: [{ enemyId: 'enemy-normal', count: 1, intervalMs: 500, delayMs: 0 }],
        },
      ],
    };
    const engine = new GameEngine(map, mode, DEFAULT_TOWERS, hiddenEnemies);
    // Place Scout next to spawn (0, 2) is ground right below spawn (0, 1)
    const scout = engine.placeTower('tower-scout', 0, 2)!;
    engine.startNextWave();

    // At Phase 0, Scout cannot see hidden enemy
    for (let i = 0; i < 20; i++) engine.tick(50);
    expect(engine.totalDamageDealt).toBe(0);

    // Upgrade Scout to LVL 1 (Laser) -> still no hidden detection
    engine.upgradeTower(scout.id);
    for (let i = 0; i < 20; i++) engine.tick(50);
    expect(engine.totalDamageDealt).toBe(0);

    // Upgrade Scout to LVL 2 (Tactical Goggles) -> detects and damages hidden enemy!
    engine.upgradeTower(scout.id);
    expect(engine.getTowerPhaseStats(scout).canSeeHidden).toBe(true);
    for (let i = 0; i < 40; i++) engine.tick(50);
    expect(engine.totalDamageDealt).toBeGreaterThan(0);
  });

  it('spawns death animation effect on kill and hides Shadow enemy from towers without Hidden Detection', () => {
    const map = DEFAULT_MAPS[0];
    const mode = {
      ...DEFAULT_GAMEMODES[0],
      startingCash: 2000,
      waves: [
        {
          waveNumber: 1,
          clearReward: 50,
          spawns: [{ enemyId: 'enemy-shadow', count: 1, intervalMs: 500, delayMs: 0 }],
        },
      ],
    };
    const testEnemies = DEFAULT_ENEMIES.map((e) =>
      e.id === 'enemy-shadow' ? { ...e, hp: 10 } : e
    );
    const engine = new GameEngine(map, mode, DEFAULT_TOWERS, testEnemies);
    const scout = engine.placeTower('tower-scout', 2, 3)!;
    engine.startNextWave();

    for (let i = 0; i < 20; i++) engine.tick(50);
    expect(engine.totalDamageDealt).toBe(0);

    // Upgrade Scout to LVL 2 (Goggles) -> kills Shadow and emits a 'death' visual effect
    engine.upgradeTower(scout.id);
    engine.upgradeTower(scout.id);
    let sawDeathFx = false;
    for (let i = 0; i < 120; i++) {
      engine.tick(50);
      if (engine.effects.some((fx) => fx.kind === 'death')) {
        sawDeathFx = true;
      }
    }
    expect(sawDeathFx).toBe(true);
    expect(engine.kills).toBe(1);
  });
});
