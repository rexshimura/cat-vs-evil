import { ENEMY_GLOBAL_SPEED_SCALE, ENEMY_MODIFIER_BALANCE } from '../config/unitBalance';
import {
  EnemyConfig,
  EnemyModifier,
  GamemodeConfig,
  GridPoint,
  MapConfig,
  TargetMode,
  TowerConfig,
  TowerPhaseStats,
  WaveConfig,
} from '../types/game';
import { soundFX } from './SoundFX';
import { resolveMapPath } from './pathfinding';
import { getTowerMuzzleOffsets } from './VectorArt';

export interface PlacedTower {
  id: string;
  configId: string;
  gx: number;
  gy: number;
  phase: number;
  totalInvested: number;
  targetMode: TargetMode;
  cooldownRemaining: number;
  abilityCooldownRemaining: number;
  buffRemaining: number;
  angle: number;
  fireFlash: number;
  upgradeFlash: number;
  lastMuzzleIndex: number;
  burstRemaining: number;
  burstGapTimer: number;
  damageDealt: number;
  cashGenerated: number;
}

export interface ActiveEnemy {
  id: string;
  configId: string;
  hp: number;
  maxHp: number;
  shieldHp: number;
  maxShieldHp: number;
  x: number; // in tile coordinates (center = tile + 0.5)
  y: number;
  laneIndex: number;
  waypointIndex: number;
  distanceTraveled: number;
  summonTimer: number;
  summonBurstRemaining: number;
  summonBurstGap: number;
  hitFlash: number;
  facingRight: boolean;
  moveAngle: number;
  /** Visual stagger offset across road width (-0.18..+0.18 tiles) to prevent cluttered stacking */
  laneOffset: number;
  /** Per-enemy movement cadence clock (seconds) for burst/pause & box-shove rhythms */
  movePhaseSec: number;
  /** Active enemy mutators/effects ('bloated', 'armored', 'blessed') */
  modifiers: EnemyModifier[];
  /** Countdown timer (seconds) until next Blessed heal-over-time tick */
  regenTimer: number;
}

export interface Projectile {
  id: string;
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  x: number;
  y: number;
  progress: number;
  duration: number;
  kind: 'bullet' | 'sniper' | 'grenade' | 'headshot';
  color: string;
  damage: number;
  splashRadius?: number;
  targetEnemyId?: string;
  sourceTowerId?: string;
}

export interface VisualEffect {
  id: string;
  kind: 'explosion' | 'summon' | 'text' | 'muzzle' | 'death' | 'upgrade' | 'place';
  x: number;
  y: number;
  radius?: number;
  text?: string;
  color: string;
  trait?: EnemyConfig['trait'];
  isBoss?: boolean;
  spriteKey?: string;
  facingRight?: boolean;
  age: number;
  duration: number;
}

export interface WaveRewardBanner {
  title: string;
  subtitle: string;
  pawsReward: number;
  fishReward: number;
  age: number;
  duration: number;
}

interface QueuedSpawn {
  enemyId: string;
  triggerAtMs: number;
  laneIndex: number;
  modifiers?: EnemyModifier[];
}

export type GameStatus = 'idle' | 'playing' | 'victory' | 'defeat';

export class GameEngine {
  public map: MapConfig;
  public lanes: GridPoint[][];
  public gamemode: GamemodeConfig;
  public towerConfigs: Map<string, TowerConfig>;
  public enemyConfigs: Map<string, EnemyConfig>;

  public cash: number;
  public baseHp: number;
  public maxBaseHp: number;
  public currentWaveIndex: number = 0; // 0-based
  public waveActive: boolean = false;
  public status: GameStatus = 'playing';
  public autoWave: boolean = false;
  public godMode: boolean = false;

  public towers: PlacedTower[] = [];
  public enemies: ActiveEnemy[] = [];
  public projectiles: Projectile[] = [];
  public effects: VisualEffect[] = [];
  public pawDrops: Array<{
    id: string;
    gx: number;
    gy: number;
    payout: number;
    coinCount?: number;
  }> = [];

  public kills: number = 0;
  public totalDamageDealt: number = 0;
  public fishEarned: number = 0;

  public waveElapsedMs: number = 0;
  public nextWaveCountdownSec: number = 0;
  public victoryCountdownSec: number = 0;
  public waveBanner: WaveRewardBanner | null = null;

  private spawnQueue: QueuedSpawn[] = [];
  private nextEntityId = 1;

  constructor(
    map: MapConfig,
    gamemode: GamemodeConfig,
    towers: TowerConfig[],
    enemies: EnemyConfig[]
  ) {
    this.map = map;
    if (map.lanes && map.lanes.length > 0) {
      this.lanes = map.lanes;
    } else {
      const resolved = resolveMapPath(map.tiles);
      this.lanes =
        resolved.valid && resolved.lanes.length > 0
          ? resolved.lanes
          : map.waypoints.length > 0
            ? [map.waypoints]
            : [];
    }
    this.gamemode = gamemode;
    this.towerConfigs = new Map(towers.map((t) => [t.id, t]));
    this.enemyConfigs = new Map(enemies.map((e) => [e.id, e]));
    this.cash = gamemode.startingCash;
    this.baseHp = gamemode.baseHp;
    this.maxBaseHp = gamemode.baseHp;
  }

  private genId(prefix: string): string {
    return `${prefix}-${this.nextEntityId++}`;
  }

  public getCurrentWaveConfig(): WaveConfig | null {
    return this.gamemode.waves[this.currentWaveIndex] ?? null;
  }

  /** Developer Mode helper: spawn arbitrary enemies immediately on a chosen castle/lane or all lanes */
  public spawnDevEnemy(
    enemyId: string,
    count = 1,
    lane: number | 'all' = 0,
    modifiers: EnemyModifier[] = []
  ): void {
    const laneCount = Math.max(1, this.lanes.length);
    const safeCount = Math.max(1, Math.min(50, Math.round(count)));
    if (lane === 'all') {
      for (let l = 0; l < laneCount; l++) {
        for (let i = 0; i < safeCount; i++) {
          this.spawnEnemyAtStart(enemyId, l, modifiers);
        }
      }
      return;
    }
    const targetLane = ((lane % laneCount) + laneCount) % laneCount;
    for (let i = 0; i < safeCount; i++) {
      this.spawnEnemyAtStart(enemyId, targetLane, modifiers);
    }
  }

  /** Developer Mode helper: clear all active enemies on the battlefield */
  public clearAllEnemies(): void {
    this.enemies = [];
    this.spawnQueue = [];
  }

  private rollWaveModifiers(waveNumber: number, explicit?: EnemyModifier[]): EnemyModifier[] {
    if (explicit && explicit.length > 0) return [...explicit];
    if (waveNumber < 4) return [];
    const chance = Math.min(0.42, 0.16 + (waveNumber - 4) * 0.015);
    if (Math.random() > chance) return [];
    const pool: EnemyModifier[] =
      waveNumber >= 7
        ? ['bloated', 'armored', 'blessed', 'hidden', 'rush', 'tiny']
        : ['bloated', 'armored', 'blessed', 'rush', 'tiny'];
    const picked = pool[Math.floor(Math.random() * pool.length)];
    // Late waves (15+) have a small chance to roll a second non-conflicting modifier
    if (waveNumber >= 15 && Math.random() < 0.18) {
      const others = pool.filter(
        (m) =>
          m !== picked &&
          !((picked === 'bloated' && m === 'tiny') || (picked === 'tiny' && m === 'bloated'))
      );
      if (others.length > 0) {
        return [picked, others[Math.floor(Math.random() * others.length)]];
      }
    }
    return [picked];
  }

  private enqueueWaveSpawns(wave: WaveConfig, timeOffsetMs = 0): void {
    const laneCount = Math.max(1, this.lanes.length);
    let maxTriggerMs = timeOffsetMs;
    for (const entry of wave.spawns) {
      if (entry.spawnLane === 'all') {
        for (let l = 0; l < laneCount; l++) {
          for (let i = 0; i < entry.count; i++) {
            const t = timeOffsetMs + entry.delayMs + i * entry.intervalMs;
            this.spawnQueue.push({
              enemyId: entry.enemyId,
              triggerAtMs: t,
              laneIndex: l,
              modifiers: this.rollWaveModifiers(wave.waveNumber, entry.modifiers),
            });
            if (t > maxTriggerMs) maxTriggerMs = t;
          }
        }
      } else if (typeof entry.spawnLane === 'number') {
        const targetLane = ((entry.spawnLane % laneCount) + laneCount) % laneCount;
        for (let i = 0; i < entry.count; i++) {
          const t = timeOffsetMs + entry.delayMs + i * entry.intervalMs;
          this.spawnQueue.push({
            enemyId: entry.enemyId,
            triggerAtMs: t,
            laneIndex: targetLane,
            modifiers: this.rollWaveModifiers(wave.waveNumber, entry.modifiers),
          });
          if (t > maxTriggerMs) maxTriggerMs = t;
        }
      } else {
        for (let i = 0; i < entry.count; i++) {
          const t = timeOffsetMs + entry.delayMs + i * entry.intervalMs;
          this.spawnQueue.push({
            enemyId: entry.enemyId,
            triggerAtMs: t,
            laneIndex: i % laneCount,
            modifiers: this.rollWaveModifiers(wave.waveNumber, entry.modifiers),
          });
          if (t > maxTriggerMs) maxTriggerMs = t;
        }
      }
    }

    if (wave.minibossEnemyId) {
      this.spawnQueue.push({
        enemyId: wave.minibossEnemyId,
        triggerAtMs: maxTriggerMs + 1200,
        laneIndex: 0,
      });
    }

    if (wave.bossEnemyId) {
      this.spawnQueue.push({
        enemyId: wave.bossEnemyId,
        triggerAtMs: maxTriggerMs + (wave.minibossEnemyId ? 2200 : 1600),
        laneIndex: 0,
      });
    }

    this.spawnQueue.sort((a, b) => a.triggerAtMs - b.triggerAtMs);
  }

  public startNextWave(): boolean {
    if (this.status !== 'playing' || this.waveActive || this.victoryCountdownSec > 0) return false;
    const wave = this.getCurrentWaveConfig();
    if (!wave) return false;

    this.waveActive = true;
    this.nextWaveCountdownSec = 0;
    this.waveElapsedMs = 0;
    this.spawnQueue = [];
    this.enqueueWaveSpawns(wave, 0);
    soundFX.play('waveStart');
    return true;
  }

  public canSkipWave(): boolean {
    return (
      this.status === 'playing' &&
      this.waveActive &&
      this.waveElapsedMs >= 10000 &&
      this.currentWaveIndex + 1 < this.gamemode.waves.length
    );
  }

  public skipWave(): boolean {
    if (!this.canSkipWave()) return false;
    const skippedWave = this.getCurrentWaveConfig();
    if (skippedWave) {
      const skipReward = Math.round(skippedWave.clearReward * 0.6);
      const tycoonBonus = this.payoutWaveTowers(0.6);
      this.cash += skipReward;
      this.fishEarned += 10;
      this.waveBanner = {
        title: `WAVE ${skippedWave.waveNumber} SKIPPED!`,
        subtitle:
          tycoonBonus > 0
            ? `60% Paws + $${tycoonBonus} Tycoon · Wave ${skippedWave.waveNumber + 1} incoming`
            : `60% Paws bonus · Wave ${skippedWave.waveNumber + 1} incoming`,
        pawsReward: skipReward + tycoonBonus,
        fishReward: 10,
        age: 0,
        duration: 3.4,
      };
    }

    // Rebase any remaining queued spawns from the skipped wave so they finish smoothly
    this.spawnQueue = this.spawnQueue.map((item) => ({
      ...item,
      triggerAtMs: Math.max(0, item.triggerAtMs - this.waveElapsedMs),
    }));

    this.currentWaveIndex += 1;
    this.waveElapsedMs = 0;
    const nextWave = this.getCurrentWaveConfig();
    if (nextWave) {
      this.enqueueWaveSpawns(nextWave, 0);
    }
    soundFX.play('waveStart');
    return true;
  }

  public getTowerPlacementCount(towerConfigId: string): number {
    let count = 0;
    for (const t of this.towers) {
      if (t.configId === towerConfigId) count++;
    }
    return count;
  }

  public canPlaceTower(towerConfigId: string, gx: number, gy: number): { ok: boolean; reason?: string } {
    if (this.status !== 'playing') return { ok: false, reason: 'Game is over.' };
    const cfg = this.towerConfigs.get(towerConfigId);
    if (!cfg) return { ok: false, reason: 'Unknown tower.' };
    const limit = cfg.maxPlacements ?? 0;
    if (limit > 0) {
      const placed = this.getTowerPlacementCount(towerConfigId);
      if (placed >= limit) {
        return { ok: false, reason: `${cfg.name} limit reached (${placed}/${limit}).` };
      }
    }
    if (gx < 0 || gy < 0 || gx >= this.map.cols || gy >= this.map.rows) {
      return { ok: false, reason: 'Out of bounds.' };
    }
    const tile = this.map.tiles[gy][gx];
    if (tile !== cfg.unitType) {
      return {
        ok: false,
        reason: `Requires ${cfg.unitType.toUpperCase()} tile.`,
      };
    }
    if (this.towers.some((t) => t.gx === gx && t.gy === gy)) {
      return { ok: false, reason: 'Tile already occupied.' };
    }
    if (this.cash < cfg.price) {
      return { ok: false, reason: 'Not enough cash.' };
    }
    return { ok: true };
  }

  public placeTower(towerConfigId: string, gx: number, gy: number): PlacedTower | null {
    const check = this.canPlaceTower(towerConfigId, gx, gy);
    if (!check.ok) return null;
    const cfg = this.towerConfigs.get(towerConfigId)!;
    this.cash -= cfg.price;
    const tower: PlacedTower = {
      id: this.genId('twr'),
      configId: cfg.id,
      gx,
      gy,
      phase: 0,
      totalInvested: cfg.price,
      targetMode: 'first',
      cooldownRemaining: 0,
      abilityCooldownRemaining: 0,
      buffRemaining: 0,
      angle: Math.PI,
      fireFlash: 0,
      upgradeFlash: 0,
      lastMuzzleIndex: 0,
      burstRemaining: 0,
      burstGapTimer: 0,
      damageDealt: 0,
      cashGenerated: 0,
    };
    this.towers.push(tower);
    this.effects.push({
      id: this.genId('fx'),
      kind: 'place',
      x: gx + 0.5,
      y: gy + 0.5,
      color: cfg.accentColor || '#6ee7b7',
      age: 0,
      duration: 0.42,
    });
    soundFX.play('place');
    return tower;
  }

  public getTowerPhaseStats(tower: PlacedTower): TowerPhaseStats {
    const cfg = this.towerConfigs.get(tower.configId)!;
    return cfg.phases[tower.phase];
  }

  public upgradeTower(towerId: string): boolean {
    if (this.status !== 'playing') return false;
    const tower = this.towers.find((t) => t.id === towerId);
    if (!tower) return false;
    const cfg = this.towerConfigs.get(tower.configId);
    if (!cfg || tower.phase >= cfg.phases.length - 1) return false;
    const nextPhase = tower.phase + 1;
    const nextStats = cfg.phases[nextPhase];
    if (this.cash < nextStats.upgradeCost) return false;

    this.cash -= nextStats.upgradeCost;
    tower.phase = nextPhase;
    tower.totalInvested += nextStats.upgradeCost;
    tower.upgradeFlash = 0.8;
    this.effects.push({
      id: this.genId('fx'),
      kind: 'upgrade',
      x: tower.gx + 0.5,
      y: tower.gy + 0.5,
      radius: 0.95,
      color: '#fde047',
      age: 0,
      duration: 0.8,
    });
    this.effects.push({
      id: this.genId('fx'),
      kind: 'text',
      x: tower.gx + 0.5,
      y: tower.gy - 0.1,
      text: `LVL ${nextPhase}!`,
      color: '#fef08a',
      age: 0,
      duration: 0.9,
    });
    soundFX.play('upgrade');
    return true;
  }

  public sellTower(towerId: string): number {
    const idx = this.towers.findIndex((t) => t.id === towerId);
    if (idx === -1) return 0;
    const tower = this.towers[idx];
    const refund = Math.floor(tower.totalInvested * 0.7);
    this.cash += refund;
    this.towers.splice(idx, 1);
    soundFX.play('sell');
    return refund;
  }

  public triggerAbility(towerId: string): boolean {
    if (this.status !== 'playing') return false;
    const tower = this.towers.find((t) => t.id === towerId);
    if (!tower || tower.abilityCooldownRemaining > 0) return false;
    const cfg = this.towerConfigs.get(tower.configId);
    if (!cfg) return false;
    const stats = cfg.phases[tower.phase];
    if (!stats.abilityName || !stats.abilityCooldown) return false;

    tower.abilityCooldownRemaining = stats.abilityCooldown;
    soundFX.play('ability');
    const tx = tower.gx + 0.5;
    const ty = tower.gy + 0.5;

    if (cfg.id === 'tower-scout') {
      tower.buffRemaining = tower.phase >= 5 ? 5 : 4;
      this.effects.push({
        id: this.genId('fx'),
        kind: 'text',
        x: tx,
        y: ty - 0.5,
        text: 'QUICKDRAW!',
        color: '#38bdf8',
        age: 0,
        duration: 0.9,
      });
      return true;
    }

    if (cfg.id === 'tower-sniper') {
      const target = this.pickTarget(tower, stats.range, 'strongest');
      if (target) {
        const ang = Math.atan2(target.y - ty, target.x - tx);
        tower.angle = ang;
        tower.fireFlash = 0.16;
        const muzzles = getTowerMuzzleOffsets(cfg.id, tower.phase, ang);
        const m = muzzles[0];
        const dmg = stats.damage * 3;
        this.applyDamage(target, dmg, true, tower.id);
        this.projectiles.push({
          id: this.genId('prj'),
          fromX: tx + m.dx,
          fromY: ty + m.dy,
          toX: target.x,
          toY: target.y,
          x: tx + m.dx,
          y: ty + m.dy,
          progress: 0,
          duration: 0.16,
          kind: 'headshot',
          color: '#e879f9',
          damage: 0,
        });
        this.effects.push({
          id: this.genId('fx'),
          kind: 'text',
          x: target.x,
          y: target.y - 0.6,
          text: `HEADSHOT -${dmg}`,
          color: '#f0abfc',
          age: 0,
          duration: 0.9,
        });
      }
      return true;
    }

    // Demoman or custom AoE/single ability
    const target = this.pickTarget(tower, stats.range, 'first');
    if (target) {
      const radius = (stats.splashRadius ?? 1.6) * 1.3;
      const dmg = Math.round(stats.damage * 1.8);
      this.explodeAt(target.x, target.y, radius, dmg, tower.id);
      this.effects.push({
        id: this.genId('fx'),
        kind: 'text',
        x: target.x,
        y: target.y - 0.6,
        text: 'BARRAGE!',
        color: '#fb923c',
        age: 0,
        duration: 0.9,
      });
    }
    return true;
  }

  public tick(dtMs: number): void {
    if (this.status !== 'playing') return;
    const dtSec = dtMs / 1000;

    // 0. Update wave reward banner & auto-wave 5s countdown
    if (this.waveBanner) {
      this.waveBanner.age += dtSec;
      if (this.waveBanner.age >= this.waveBanner.duration) {
        this.waveBanner = null;
      }
    }

    if (!this.waveActive && this.autoWave && this.nextWaveCountdownSec > 0) {
      this.nextWaveCountdownSec = Math.max(0, this.nextWaveCountdownSec - dtSec);
      if (this.nextWaveCountdownSec <= 0) {
        this.startNextWave();
      }
    }

    if (this.victoryCountdownSec > 0) {
      this.victoryCountdownSec = Math.max(0, this.victoryCountdownSec - dtSec);
      if (this.victoryCountdownSec <= 0) {
        this.status = 'victory';
        soundFX.play('victory');
        return;
      }
    }

    // 1. Wave spawning
    if (this.waveActive) {
      this.waveElapsedMs += dtMs;
      while (this.spawnQueue.length > 0 && this.spawnQueue[0].triggerAtMs <= this.waveElapsedMs) {
        const next = this.spawnQueue.shift()!;
        this.spawnEnemyAtStart(next.enemyId, next.laneIndex, next.modifiers);
      }
    }

    // 2. Update enemies
    this.updateEnemies(dtSec);

    // 3. Update towers
    this.updateTowers(dtSec);

    // 4. Update projectiles
    this.updateProjectiles(dtSec);

    // 5. Update visual effects
    this.effects = this.effects.filter((fx) => {
      fx.age += dtSec;
      return fx.age < fx.duration;
    });

    // 6. Check wave completion
    if (this.waveActive && this.spawnQueue.length === 0 && this.enemies.length === 0) {
      const finishedWave = this.getCurrentWaveConfig();
      const isFinalWave = this.currentWaveIndex + 1 >= this.gamemode.waves.length;
      if (finishedWave) {
        const tycoonBonus = this.payoutWaveTowers(1);
        this.cash += finishedWave.clearReward;
        this.fishEarned += 10;
        this.waveBanner = {
          title: isFinalWave
            ? `WAVE ${finishedWave.waveNumber} COMPLETED!`
            : `WAVE ${finishedWave.waveNumber} CLEARED!`,
          subtitle: isFinalWave
            ? 'All waves defeated — Victory in 5s!'
            : tycoonBonus > 0
              ? `+$${tycoonBonus} from Tycoon · ${this.autoWave ? 'Next wave in 5s...' : 'Ready for next wave'}`
              : this.autoWave
                ? 'Next wave starting in 5s...'
                : 'Ready for the next wave',
          pawsReward: finishedWave.clearReward + tycoonBonus,
          fishReward: isFinalWave ? 60 : 10,
          age: 0,
          duration: 3.6,
        };
      }
      this.waveActive = false;
      if (isFinalWave) {
        this.fishEarned += 50;
        this.victoryCountdownSec = 5;
        soundFX.play('waveClear');
      } else {
        soundFX.play('waveClear');
        this.currentWaveIndex += 1;
        if (this.autoWave) {
          this.nextWaveCountdownSec = 5;
        }
      }
    }
  }

  private spawnEnemyAtStart(
    enemyId: string,
    laneIndex = 0,
    modifiers: EnemyModifier[] = []
  ): void {
    const cfg = this.enemyConfigs.get(enemyId);
    const lane = this.lanes[laneIndex] ?? this.lanes[0] ?? this.map.waypoints;
    if (!cfg || !lane || lane.length === 0) return;
    const start = lane[0];
    this.enemies.push(
      this.createEnemyInstance(cfg, start.x + 0.5, start.y + 0.5, 0, laneIndex, modifiers)
    );
    soundFX.play('enemySpawn');
  }

  private createEnemyInstance(
    cfg: EnemyConfig,
    x: number,
    y: number,
    waypointIndex: number,
    laneIndex = 0,
    modifiers: EnemyModifier[] = []
  ): ActiveEnemy {
    const uniqueMods = Array.from(new Set(modifiers));
    const isBloated = uniqueMods.includes('bloated');
    const isTiny = uniqueMods.includes('tiny');
    const isArmored = uniqueMods.includes('armored');

    let hpMult = 1;
    if (isBloated) hpMult *= ENEMY_MODIFIER_BALANCE.bloated.hpMult;
    if (isTiny) hpMult *= ENEMY_MODIFIER_BALANCE.tiny.hpMult;
    const maxHp = Math.max(1, Math.round(cfg.hp * hpMult));
    const bonusShield = isArmored
      ? Math.max(
          ENEMY_MODIFIER_BALANCE.armored.minBonusShield,
          Math.round(cfg.hp * ENEMY_MODIFIER_BALANCE.armored.shieldHpFraction)
        )
      : 0;
    const shield = (cfg.shieldHp ?? 0) + bonusShield;
    const lane = this.lanes[laneIndex] ?? this.lanes[0] ?? this.map.waypoints;
    let initialFacingRight = true;
    let initialMoveAngle = 0;
    if (lane && lane.length > 1) {
      const startIdx = Math.max(0, Math.min(lane.length - 2, waypointIndex));
      const firstDx = lane[startIdx + 1].x - lane[startIdx].x;
      const firstDy = lane[startIdx + 1].y - lane[startIdx].y;
      if (firstDx !== 0 || firstDy !== 0) {
        initialMoveAngle = Math.atan2(firstDy, firstDx);
      }
      for (let i = Math.max(0, waypointIndex); i < lane.length - 1; i++) {
        const segDx = lane[i + 1].x - lane[i].x;
        if (segDx !== 0) {
          initialFacingRight = segDx > 0;
          break;
        }
      }
    }
    const id = this.genId('enm');
    // Subtle road-width stagger (strictly inside sandy path, never spilling onto grass)
    const staggerSlots = [-0.07, 0.07, -0.03, 0.05, -0.05, 0.02];
    const laneOffset =
      cfg.trait === 'boss' ? 0 : staggerSlots[this.nextEntityId % staggerSlots.length];
    return {
      id,
      configId: cfg.id,
      hp: maxHp,
      maxHp,
      shieldHp: shield,
      maxShieldHp: shield,
      x,
      y,
      laneIndex,
      waypointIndex,
      distanceTraveled: waypointIndex,
      summonTimer: cfg.summonCooldownSec ?? 5,
      summonBurstRemaining: 0,
      summonBurstGap: 0,
      hitFlash: 0,
      facingRight: initialFacingRight,
      moveAngle: initialMoveAngle,
      laneOffset,
      movePhaseSec: (this.nextEntityId * 0.37) % 2.2,
      modifiers: uniqueMods,
      regenTimer: ENEMY_MODIFIER_BALANCE.blessed.healIntervalSec,
    };
  }

  private updateEnemies(dtSec: number): void {
    if (this.lanes.length === 0 && this.map.waypoints.length === 0) return;

    const leakedIds = new Set<string>();
    const newlySummoned: ActiveEnemy[] = [];

    for (const enemy of this.enemies) {
      const cfg = this.enemyConfigs.get(enemy.configId);
      if (!cfg) continue;
      const waypoints: GridPoint[] =
        this.lanes[enemy.laneIndex] ?? this.lanes[0] ?? this.map.waypoints;
      if (!waypoints || waypoints.length === 0) continue;

      if (enemy.hitFlash > 0) {
        enemy.hitFlash = Math.max(0, enemy.hitFlash - dtSec);
      }

      // Blessed modifier: heals over time periodically with emerald +HP tick
      if (enemy.modifiers.includes('blessed') && enemy.hp > 0 && enemy.hp < enemy.maxHp) {
        enemy.regenTimer -= dtSec;
        if (enemy.regenTimer <= 0) {
          enemy.regenTimer = ENEMY_MODIFIER_BALANCE.blessed.healIntervalSec;
          const healAmt = Math.max(
            1,
            Math.round(enemy.maxHp * ENEMY_MODIFIER_BALANCE.blessed.healFractionPerTick)
          );
          const actualHeal = Math.min(enemy.maxHp - enemy.hp, healAmt);
          if (actualHeal > 0) {
            enemy.hp += actualHeal;
            this.effects.push({
              id: this.genId('fx'),
              kind: 'text',
              x: enemy.x + (Math.random() - 0.5) * 0.16,
              y: enemy.y - 0.45,
              text: `+${actualHeal}`,
              color: '#4ade80',
              age: 0,
              duration: 0.55,
            });
          }
        }
      }

      // Necromancer / Summoner Blob / Boss summon ability
      let pausedForSummon = false;
      if (
        (cfg.trait === 'necromancer' || cfg.trait === 'boss') &&
        cfg.summonEnemyId &&
        cfg.summonCooldownSec
      ) {
        if (enemy.summonBurstRemaining > 0) {
          pausedForSummon = true;
          enemy.summonBurstGap -= dtSec;
          if (enemy.summonBurstGap <= 0) {
            enemy.summonBurstRemaining -= 1;
            enemy.summonBurstGap = cfg.summonBurstIntervalSec ?? 0.55;
            const summonCfg = this.enemyConfigs.get(cfg.summonEnemyId);
            if (summonCfg) {
              const offsetX = (Math.random() - 0.5) * 0.28;
              const offsetY = (Math.random() - 0.5) * 0.28;
              newlySummoned.push(
                this.createEnemyInstance(
                  summonCfg,
                  enemy.x + offsetX,
                  enemy.y + offsetY,
                  enemy.waypointIndex,
                  enemy.laneIndex
                )
              );
              this.effects.push({
                id: this.genId('fx'),
                kind: 'summon',
                x: enemy.x,
                y: enemy.y,
                radius: 0.72,
                color: cfg.modeTag === 'easy' ? '#4ade80' : '#c084fc',
                age: 0,
                duration: 0.45,
              });
            }
          }
        } else {
          enemy.summonTimer -= dtSec;
          if (enemy.summonTimer <= 0) {
            enemy.summonTimer = cfg.summonCooldownSec;
            const burst = Math.max(1, cfg.summonBurstCount ?? 1);
            const intervalSec = cfg.summonBurstIntervalSec ?? 0.55;
            if (burst > 1 && intervalSec > 0) {
              // Stops while summoning minions one by one with configured delay
              enemy.summonBurstRemaining = burst;
              enemy.summonBurstGap = 0.05;
              pausedForSummon = true;
            } else {
              // Spawn all minions at once (burst >= 1 with intervalSec === 0, or burst === 1)
              const summonCfg = this.enemyConfigs.get(cfg.summonEnemyId);
              if (summonCfg) {
                for (let i = 0; i < burst; i++) {
                  const offsetX = (Math.random() - 0.5) * 0.35;
                  const offsetY = (Math.random() - 0.5) * 0.35;
                  newlySummoned.push(
                    this.createEnemyInstance(
                      summonCfg,
                      enemy.x + offsetX,
                      enemy.y + offsetY,
                      enemy.waypointIndex,
                      enemy.laneIndex
                    )
                  );
                }
                this.effects.push({
                  id: this.genId('fx'),
                  kind: 'summon',
                  x: enemy.x,
                  y: enemy.y,
                  radius: 0.78,
                  color: cfg.modeTag === 'easy' ? '#4ade80' : '#c084fc',
                  age: 0,
                  duration: 0.45,
                });
              }
            }
          }
        }
      }

      if (pausedForSummon) continue;

      // Move toward next waypoint
      const nextIndex = enemy.waypointIndex + 1;
      if (nextIndex >= waypoints.length) {
        leakedIds.add(enemy.id);
        if (!this.godMode) {
          const leakDmg = Math.max(1, Math.ceil(enemy.hp + enemy.shieldHp));
          this.baseHp = Math.max(0, this.baseHp - leakDmg);
          if (this.baseHp <= 0) {
            this.status = 'defeat';
            soundFX.play('defeat');
          } else {
            soundFX.play('leak');
          }
        }
        continue;
      }

      const targetX = waypoints[nextIndex].x + 0.5;
      const targetY = waypoints[nextIndex].y + 0.5;
      const dx = targetX - enemy.x;
      const dy = targetY - enemy.y;
      if (Math.abs(dx) > 0.005) {
        enemy.facingRight = dx > 0;
      }
      if (Math.abs(dx) > 0.001 || Math.abs(dy) > 0.001) {
        enemy.moveAngle = Math.atan2(dy, dx);
      }
      enemy.movePhaseSec += dtSec;

      // Cadence multiplier for authentic stop-and-go Blob movement
      let cadenceMult = 1;
      if (cfg.spriteKey === 'blob_box') {
        // Shove forward smoothly (0..0.85s), then long heavy rest pause (0.85..2.2s)
        const cyc = enemy.movePhaseSec % 2.2;
        if (cyc < 0.85) {
          cadenceMult = Math.sin((cyc / 0.85) * Math.PI) * 3.1;
        } else {
          cadenceMult = 0;
        }
      } else if (cfg.spriteKey === 'blob' || cfg.spriteKey === 'blob_mini') {
        // Short surge (0..0.7s), brief pause (0.7..1.25s)
        const cyc = enemy.movePhaseSec % 1.25;
        cadenceMult = cyc < 0.7 ? Math.sin((cyc / 0.7) * Math.PI) * 2.15 : 0;
      } else if (cfg.spriteKey === 'blob_fast') {
        // Rapid short bursts (0..0.5s) and quick pauses (0.5..0.8s)
        const cyc = enemy.movePhaseSec % 0.8;
        cadenceMult = cyc < 0.5 ? Math.sin((cyc / 0.5) * Math.PI) * 2.0 : 0.08;
      } else if (cfg.spriteKey === 'monster_8_rusher') {
        // Rushes in for 3s (0..2.0s sprint, 2.0..3.0s decel), stops for 2s (3.0..5.0s), then walks slowly afterwards
        const tAlive = enemy.movePhaseSec;
        if (tAlive < 2.0) {
          cadenceMult = 1.6;
        } else if (tAlive < 3.0) {
          const decel = 1 - (tAlive - 2.0) / 1.0;
          cadenceMult = 1.6 * decel * decel;
        } else if (tAlive < 5.0) {
          cadenceMult = 0;
        } else {
          cadenceMult = 0.22;
        }
      }

      let modSpeedMult = 1;
      if (enemy.modifiers.includes('bloated')) modSpeedMult *= ENEMY_MODIFIER_BALANCE.bloated.speedMult;
      if (enemy.modifiers.includes('rush')) modSpeedMult *= ENEMY_MODIFIER_BALANCE.rush.speedMult;
      if (enemy.modifiers.includes('tiny')) modSpeedMult *= ENEMY_MODIFIER_BALANCE.tiny.speedMult;
      const dist = Math.hypot(dx, dy);
      const step = cfg.speed * ENEMY_GLOBAL_SPEED_SCALE * cadenceMult * modSpeedMult * dtSec;

      if (dist <= step) {
        enemy.x = targetX;
        enemy.y = targetY;
        enemy.waypointIndex = nextIndex;
        enemy.distanceTraveled += dist;
      } else if (dist > 0) {
        enemy.x += (dx / dist) * step;
        enemy.y += (dy / dist) * step;
        enemy.distanceTraveled += step;
      }
    }

    if (leakedIds.size > 0) {
      this.enemies = this.enemies.filter((e) => !leakedIds.has(e.id));
    }
    if (newlySummoned.length > 0) {
      this.enemies.push(...newlySummoned);
    }
  }

  private payoutWaveTowers(multiplier = 1): number {
    let totalBonus = 0;
    for (const tower of this.towers) {
      const cfg = this.towerConfigs.get(tower.configId);
      const stats = cfg?.phases[tower.phase];
      if (!stats?.waveCash || stats.waveCash <= 0) continue;
      const payout = Math.round(stats.waveCash * multiplier);
      if (payout <= 0) continue;
      totalBonus += payout;
      this.cash += payout;
      tower.cashGenerated += payout;
      tower.fireFlash = 1.25;
      this.pawDrops.push({
        id: this.genId('paw'),
        gx: tower.gx + 0.5,
        gy: tower.gy + 0.5,
        payout,
        coinCount: stats.coinDropCount,
      });
      this.effects.push({
        id: this.genId('fx'),
        kind: 'text',
        x: tower.gx + 0.5,
        y: tower.gy + 0.15,
        text: `+$${payout}`,
        color: '#facc15',
        age: 0,
        duration: 1.35,
      });
    }
    return totalBonus;
  }

  private updateTowers(dtSec: number): void {
    for (const tower of this.towers) {
      const cfg = this.towerConfigs.get(tower.configId);
      if (!cfg) continue;
      const stats = cfg.phases[tower.phase];

      if (tower.fireFlash > 0) tower.fireFlash = Math.max(0, tower.fireFlash - dtSec);
      if (tower.upgradeFlash > 0) tower.upgradeFlash = Math.max(0, tower.upgradeFlash - dtSec);
      if (tower.buffRemaining > 0) tower.buffRemaining = Math.max(0, tower.buffRemaining - dtSec);
      if (tower.abilityCooldownRemaining > 0) {
        tower.abilityCooldownRemaining = Math.max(0, tower.abilityCooldownRemaining - dtSec);
      }

      // Passive economy/farm towers (e.g. Tycoon) do not shoot or rotate
      if (stats.damage <= 0 || stats.speed <= 0 || stats.range <= 0) {
        continue;
      }

      const effectiveSpeed = tower.buffRemaining > 0 ? stats.speed * 2 : stats.speed;
      const reloadTime = 1 / Math.max(0.05, effectiveSpeed);

      // Handle multi-throw burst (e.g. Democat: 1st throw -> 0.7s gap -> 2nd throw -> ~2s cooldown)
      if (tower.burstRemaining > 0) {
        tower.burstGapTimer -= dtSec;
        if (tower.burstGapTimer > 0) continue;

        const burstTarget = this.pickTarget(tower, stats.range, tower.targetMode);
        if (!burstTarget) {
          tower.burstRemaining = 0;
          tower.cooldownRemaining = reloadTime;
          continue;
        }

        const tx = tower.gx + 0.5;
        const ty = tower.gy + 0.5;
        tower.angle = Math.atan2(burstTarget.y - ty, burstTarget.x - tx);
        tower.fireFlash = cfg.id === 'tower-demoman' && tower.phase < 4 ? 0.28 : 0.16;
        const muzzles = getTowerMuzzleOffsets(cfg.id, tower.phase, tower.angle);
        const activeIdx = muzzles.length > 1 ? (tower.lastMuzzleIndex + 1) % muzzles.length : 0;
        tower.lastMuzzleIndex = activeIdx;
        const muzzle = muzzles[activeIdx];

        if (cfg.attackType === 'aoe') {
          soundFX.play('demomanShoot');
          this.projectiles.push({
            id: this.genId('prj'),
            fromX: tx + muzzle.dx,
            fromY: ty + muzzle.dy,
            toX: burstTarget.x,
            toY: burstTarget.y,
            x: tx + muzzle.dx,
            y: ty + muzzle.dy,
            progress: 0,
            duration: 0.24,
            kind: 'grenade',
            color: cfg.color,
            damage: stats.damage,
            splashRadius: stats.splashRadius ?? 1.5,
          });
        }

        tower.burstRemaining -= 1;
        if (tower.burstRemaining > 0) {
          tower.burstGapTimer = stats.burstIntervalSec ?? 0.7;
        } else {
          tower.cooldownRemaining = reloadTime;
        }
        continue;
      }

      if (tower.cooldownRemaining > 0) {
        tower.cooldownRemaining -= dtSec;
      }
      if (tower.cooldownRemaining > 0) continue;

      const target = this.pickTarget(tower, stats.range, tower.targetMode);
      if (!target) continue;

      const tx = tower.gx + 0.5;
      const ty = tower.gy + 0.5;
      tower.angle = Math.atan2(target.y - ty, target.x - tx);
      tower.fireFlash = cfg.id === 'tower-demoman' && tower.phase < 4 ? 0.28 : 0.16;

      if (stats.burstCount && stats.burstCount > 1) {
        tower.burstRemaining = stats.burstCount - 1;
        tower.burstGapTimer = stats.burstIntervalSec ?? 0.7;
        tower.cooldownRemaining = 0;
      } else {
        tower.cooldownRemaining = reloadTime;
      }

      const muzzles = getTowerMuzzleOffsets(cfg.id, tower.phase, tower.angle);
      const activeIdx = muzzles.length > 1 ? (tower.lastMuzzleIndex + 1) % muzzles.length : 0;
      tower.lastMuzzleIndex = activeIdx;
      const muzzle = muzzles[activeIdx];

      if (cfg.attackType === 'aoe') {
        soundFX.play('demomanShoot');
        this.projectiles.push({
          id: this.genId('prj'),
          fromX: tx + muzzle.dx,
          fromY: ty + muzzle.dy,
          toX: target.x,
          toY: target.y,
          x: tx + muzzle.dx,
          y: ty + muzzle.dy,
          progress: 0,
          duration: 0.24,
          kind: 'grenade',
          color: cfg.color,
          damage: stats.damage,
          splashRadius: stats.splashRadius ?? 1.5,
          sourceTowerId: tower.id,
        });
      } else {
        const isSniper = cfg.id === 'tower-sniper';
        soundFX.play(isSniper ? 'sniperShoot' : 'scoutShoot');
        this.applyDamage(target, stats.damage, false, tower.id);
        this.projectiles.push({
          id: this.genId('prj'),
          fromX: tx + muzzle.dx,
          fromY: ty + muzzle.dy,
          toX: target.x,
          toY: target.y,
          x: tx + muzzle.dx,
          y: ty + muzzle.dy,
          progress: 0,
          duration: isSniper ? 0.14 : 0.09,
          kind: isSniper ? 'sniper' : 'bullet',
          color: cfg.color,
          damage: 0,
        });
      }
    }
  }

  private pickTarget(
    tower: PlacedTower,
    range: number,
    mode: TargetMode
  ): ActiveEnemy | null {
    const tx = tower.gx + 0.5;
    const ty = tower.gy + 0.5;
    const stats = this.getTowerPhaseStats(tower);
    const inRange = this.enemies.filter((e) => {
      const eCfg = this.enemyConfigs.get(e.configId);
      const isHidden = Boolean(eCfg?.hidden) || e.modifiers.includes('hidden');
      if (isHidden && !stats.canSeeHidden) return false;
      return Math.hypot(e.x - tx, e.y - ty) <= range;
    });
    if (inRange.length === 0) return null;
    if (mode === 'random') {
      return inRange[Math.floor(Math.random() * inRange.length)];
    }

    inRange.sort((a, b) => {
      switch (mode) {
        case 'first':
          return b.distanceTraveled - a.distanceTraveled;
        case 'last':
          return a.distanceTraveled - b.distanceTraveled;
        case 'strongest':
          return b.hp + b.shieldHp - (a.hp + a.shieldHp);
        case 'weakest':
          return a.hp + a.shieldHp - (b.hp + b.shieldHp);
        case 'closest':
          return Math.hypot(a.x - tx, a.y - ty) - Math.hypot(b.x - tx, b.y - ty);
        case 'farthest':
          return Math.hypot(b.x - tx, b.y - ty) - Math.hypot(a.x - tx, a.y - ty);
        default:
          return 0;
      }
    });
    return inRange[0];
  }

  private updateProjectiles(dtSec: number): void {
    const remaining: Projectile[] = [];
    for (const p of this.projectiles) {
      p.progress += dtSec / p.duration;
      if (p.progress >= 1) {
        if (p.kind === 'grenade' && p.damage > 0) {
          this.explodeAt(p.toX, p.toY, p.splashRadius ?? 1.5, p.damage, p.sourceTowerId);
        }
        continue;
      }
      p.x = p.fromX + (p.toX - p.fromX) * p.progress;
      p.y = p.fromY + (p.toY - p.fromY) * p.progress;
      remaining.push(p);
    }
    this.projectiles = remaining;
  }

  private explodeAt(
    x: number,
    y: number,
    radius: number,
    damage: number,
    sourceTowerId?: string
  ): void {
    soundFX.play('explosion');
    this.effects.push({
      id: this.genId('fx'),
      kind: 'explosion',
      x,
      y,
      radius,
      color: '#f97316',
      age: 0,
      duration: 0.28,
    });
    const targets = [...this.enemies].filter((e) => Math.hypot(e.x - x, e.y - y) <= radius);
    for (const target of targets) {
      this.applyDamage(target, damage, false, sourceTowerId);
    }
  }

  private applyDamage(
    enemy: ActiveEnemy,
    amount: number,
    pierceShield: boolean,
    sourceTowerId?: string
  ): void {
    if (enemy.hp <= 0) return;
    let remaining = amount;

    if (!pierceShield && enemy.shieldHp > 0) {
      const absorbed = Math.min(enemy.shieldHp, remaining);
      enemy.shieldHp -= absorbed;
      remaining -= absorbed;
    }

    if (remaining > 0) {
      enemy.hp -= remaining;
    }
    enemy.hitFlash = 0.14;
    this.totalDamageDealt += amount;
    if (sourceTowerId) {
      const srcTower = this.towers.find((t) => t.id === sourceTowerId);
      if (srcTower) srcTower.damageDealt += amount;
    }

    this.effects.push({
      id: this.genId('fx'),
      kind: 'text',
      x: enemy.x + (Math.random() - 0.5) * 0.2,
      y: enemy.y - 0.35,
      text: `-${amount}`,
      color: pierceShield ? '#f0abfc' : '#fef08a',
      age: 0,
      duration: 0.45,
    });

    if (enemy.hp <= 0) {
      this.handleEnemyDeath(enemy);
    }
  }

  private handleEnemyDeath(enemy: ActiveEnemy): void {
    const idx = this.enemies.findIndex((e) => e.id === enemy.id);
    if (idx === -1) return;
    this.enemies.splice(idx, 1);

    const cfg = this.enemyConfigs.get(enemy.configId);
    if (!cfg) return;

    let rewardMult = 1;
    if (enemy.modifiers.includes('bloated')) rewardMult *= ENEMY_MODIFIER_BALANCE.bloated.rewardMult;
    if (enemy.modifiers.includes('armored')) rewardMult *= ENEMY_MODIFIER_BALANCE.armored.rewardMult;
    if (enemy.modifiers.includes('blessed')) rewardMult *= ENEMY_MODIFIER_BALANCE.blessed.rewardMult;
    if (enemy.modifiers.includes('hidden')) rewardMult *= ENEMY_MODIFIER_BALANCE.hidden.rewardMult;
    if (enemy.modifiers.includes('rush')) rewardMult *= ENEMY_MODIFIER_BALANCE.rush.rewardMult;
    if (enemy.modifiers.includes('tiny')) rewardMult *= ENEMY_MODIFIER_BALANCE.tiny.rewardMult;
    this.cash += Math.round(cfg.reward * rewardMult);
    this.kills += 1;

    // Compute visual staggered position so death animation starts at the exact pixel the enemy stood
    let deathX = enemy.x;
    let deathY = enemy.y;
    const dLane = this.lanes[enemy.laneIndex] ?? this.lanes[0];
    if (enemy.laneOffset !== 0 && dLane && dLane.length > 1) {
      const nextIdx = Math.min(dLane.length - 1, Math.max(1, enemy.waypointIndex + 1));
      const prevIdx = Math.max(0, nextIdx - 1);
      const segDx = dLane[nextIdx].x - dLane[prevIdx].x;
      const segDy = dLane[nextIdx].y - dLane[prevIdx].y;
      if (Math.abs(segDx) >= Math.abs(segDy)) {
        deathY += enemy.laneOffset;
      } else {
        deathX += enemy.laneOffset;
      }
    }

    const isBoss = cfg.trait === 'boss' || cfg.bossTier === 'boss';
    if (isBoss) {
      soundFX.play('bossDeath');
    }

    this.effects.push({
      id: this.genId('fx'),
      kind: 'death',
      x: deathX,
      y: deathY,
      color: cfg.color,
      trait: cfg.trait,
      isBoss,
      spriteKey: cfg.spriteKey,
      facingRight: enemy.facingRight,
      age: 0,
      duration: isBoss ? 2.8 : 0.62,
    });

    // Split trait
    if (cfg.trait === 'split' && cfg.splitIntoEnemyId && (cfg.splitCount ?? 0) > 0) {
      const childCfg = this.enemyConfigs.get(cfg.splitIntoEnemyId);
      if (childCfg) {
        const count = cfg.splitCount ?? 2;
        const mods = cfg.splitModifiers ?? [];
        for (let i = 0; i < count; i++) {
          const offset = (i - (count - 1) / 2) * 0.25;
          this.enemies.push(
            this.createEnemyInstance(
              childCfg,
              enemy.x + offset,
              enemy.y + offset * 0.5,
              enemy.waypointIndex,
              enemy.laneIndex,
              mods
            )
          );
        }
      }
    }

    // Boxed / Armageddon burst trait
    if (cfg.burstRandomEnemyIds && cfg.burstRandomEnemyIds.length > 0 && (cfg.burstCount ?? 0) > 0) {
      const count = cfg.burstCount ?? 3;
      const mods = cfg.boxModifiers ?? [];
      this.effects.push({
        id: this.genId('fx'),
        kind: 'explosion',
        x: enemy.x,
        y: enemy.y,
        radius: 1.25,
        color: '#f97316',
        age: 0,
        duration: 0.34,
      });
      for (let i = 0; i < count; i++) {
        const pickId =
          cfg.burstRandomEnemyIds[Math.floor(Math.random() * cfg.burstRandomEnemyIds.length)];
        const innerCfg = this.enemyConfigs.get(pickId);
        if (innerCfg) {
          const offset = (i - (count - 1) / 2) * 0.28;
          this.enemies.push(
            this.createEnemyInstance(
              innerCfg,
              enemy.x + offset,
              enemy.y + (i % 2 === 0 ? -0.1 : 0.1),
              enemy.waypointIndex,
              enemy.laneIndex,
              mods
            )
          );
        }
      }
    } else if (cfg.trait === 'boxed' && cfg.boxContentsEnemyId) {
      const innerCfg = this.enemyConfigs.get(cfg.boxContentsEnemyId);
      if (innerCfg) {
        const count = Math.max(1, cfg.boxCount ?? 1);
        const mods = cfg.boxModifiers ?? [];
        for (let i = 0; i < count; i++) {
          const offset = count > 1 ? (i - (count - 1) / 2) * 0.24 : 0;
          this.enemies.push(
            this.createEnemyInstance(
              innerCfg,
              enemy.x + offset,
              enemy.y + (count > 1 ? (i % 2 === 0 ? -0.08 : 0.08) : 0),
              enemy.waypointIndex,
              enemy.laneIndex,
              mods
            )
          );
        }
      }
    }
  }
}
