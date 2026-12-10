import React, { useEffect, useRef } from 'react';
import { CAT_BALANCE, ENEMY_BALANCE_BY_SPRITE } from '../../config/unitBalance';
import { renderMapAtmosphericEffects, renderMapTiles, TILE_SIZE } from '../../engine/PixelRenderer';
import { soundFX } from '../../engine/SoundFX';
import {
  drawCatUnit,
  drawComicExplosion,
  drawEnemyUnit,
  getDemocatGrenadeImage,
  getEnemySpriteHeight,
  getTowerMuzzleOffsets,
} from '../../engine/VectorArt';
import { EnemyConfig, MapConfig, TowerConfig } from '../../types/game';

interface CatPreviewProps {
  kind: 'cat';
  tower: TowerConfig;
  phase: number;
  mode: 'idle' | 'shoot';
  zoom?: number;
}

interface EnemyPreviewProps {
  kind: 'enemy';
  enemy: EnemyConfig;
  hitTrigger: number;
  zoom?: number;
}

type Props = CatPreviewProps | EnemyPreviewProps;

export const AdminBattlePreview: React.FC<Props> = (props) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const propsRef = useRef(props);
  propsRef.current = props;

  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();
    let fireCooldown = 0.25;
    let fireFlash = 0;
    let muzzleIdx = 0;
    let tracerAlpha = 0;
    let tracerFrom = { x: 0, y: 0 };
    let grenadeProg = -1;
    let grenadeFrom = { x: 0, y: 0 };
    let boomProg = -1;
    let dummyHitFlash = 0;
    let dmgPop: { age: number; text: string } | null = null;
    const pawImg = typeof Image !== 'undefined' ? new Image() : null;
    if (pawImg) pawImg.src = '/assets/currency/paw-coin.png';
    let previewCoins: Array<{
      startX: number;
      startY: number;
      landX: number;
      landY: number;
      arcHeight: number;
      dropDur: number;
      holdDur: number;
      flyDur: number;
      age: number;
    }> = [];
    let previewParticles: Array<{
      x: number;
      y: number;
      vx: number;
      vy: number;
      size: number;
      color: string;
      star: boolean;
      age: number;
      duration: number;
    }> = [];
    let hitFlashTimer = 0;
    let lastHitTrigger = props.kind === 'enemy' ? props.hitTrigger : 0;
    let roadScroll = 0;
    let lastEnemyId = props.kind === 'enemy' ? props.enemy.id : '';

    const cols = 6;
    const rows = 3;
    const width = cols * TILE_SIZE;
    const height = rows * TILE_SIZE;

    const row0Base = ['tree', 'ground', 'hill', 'hill', 'ground', 'blocked'] as const;
    const row1Base = ['path', 'path', 'path', 'path', 'path', 'path'] as const;
    const row2Base = ['blocked', 'ground', 'ground', 'rock', 'ground', 'tree'] as const;

    const enemyScrollMap: MapConfig = {
      id: 'admin-enemy-preview',
      name: '',
      difficultyLabel: '',
      theme: 'grass',
      cols: cols * 3,
      rows,
      tiles: [
        [...row0Base, ...row0Base, ...row0Base],
        [...row1Base, ...row1Base, ...row1Base],
        [...row2Base, ...row2Base, ...row2Base],
      ],
      waypoints: [],
      connectHills: true,
    };

    const enemyViewportMap: MapConfig = {
      id: 'admin-enemy-preview-fx',
      name: '',
      difficultyLabel: '',
      theme: 'grass',
      cols,
      rows,
      tiles: [[...row0Base], [...row1Base], [...row2Base]],
      waypoints: [],
      connectHills: true,
    };

    const roadLoopCanvas = document.createElement('canvas');
    roadLoopCanvas.width = width;
    roadLoopCanvas.height = height;
    const roadLoopCtx = roadLoopCanvas.getContext('2d');
    if (roadLoopCtx) {
      roadLoopCtx.save();
      roadLoopCtx.translate(-width, 0);
      renderMapTiles(roadLoopCtx, enemyScrollMap, TILE_SIZE, 0);
      roadLoopCtx.restore();
    }

    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.clearRect(0, 0, width, height);
          const cur = propsRef.current;

          if (cur.kind === 'cat') {
            const standTile = cur.tower.unitType === 'hill' ? 'hill' : 'ground';
            const miniMap: MapConfig = {
              id: 'admin-cat-preview',
              name: '',
              difficultyLabel: '',
              theme: 'grass',
              cols,
              rows,
              tiles: [
                ['tree', 'ground', 'blocked', 'ground', 'path', 'ground'],
                ['ground', standTile, 'ground', 'ground', 'path', 'blocked'],
                ['blocked', 'ground', 'rock', 'ground', 'path', 'tree'],
              ],
              waypoints: [],
              connectHills: true,
            };

            renderMapTiles(ctx, miniMap, TILE_SIZE, now);

            const cx = 1.5 * TILE_SIZE;
            const cy = 1.5 * TILE_SIZE;
            const targetX = 4.5 * TILE_SIZE;
            const targetY = 1.5 * TILE_SIZE;

            const phaseStats =
              cur.tower.phases[Math.min(cur.phase, cur.tower.phases.length - 1)] ??
              cur.tower.phases[0];
            const isAoE = cur.tower.attackType === 'aoe';
            const isFarm = cur.tower.attackType === 'farm';
            const isSniper = cur.tower.id === 'tower-sniper';
            const rate = Math.max(0.25, phaseStats?.speed ?? 1);

            if (cur.mode === 'shoot') {
              fireCooldown -= dt;
              if (fireCooldown <= 0) {
                if (isFarm) {
                  fireCooldown = 1.85;
                  fireFlash = 1.25;
                  const cashVal = phaseStats?.waveCash ?? 0;
                  dmgPop = { age: 0, text: `+$${cashVal}` };
                  soundFX.play('waveClear');

                  const count =
                    phaseStats?.coinDropCount !== undefined
                      ? Math.max(0, Math.min(40, Math.round(phaseStats.coinDropCount)))
                      : Math.min(7, Math.max(4, Math.round(cashVal / 25)));

                  for (let pIdx = 0; pIdx < 12; pIdx++) {
                    const pAng = (pIdx / 12) * Math.PI * 2 + Math.random() * 0.4;
                    const pSpd = 34 + Math.random() * 44;
                    previewParticles.push({
                      x: cx,
                      y: cy - 6,
                      vx: Math.cos(pAng) * pSpd,
                      vy: Math.sin(pAng) * pSpd * 0.7 - 20,
                      size: 3.5 + Math.random() * 3,
                      color: pIdx % 3 === 0 ? '#ffffff' : pIdx % 2 === 0 ? '#fef08a' : '#facc15',
                      star: pIdx % 2 === 0,
                      age: 0,
                      duration: 0.45 + Math.random() * 0.25,
                    });
                  }

                  for (let i = 0; i < count; i++) {
                    const baseAngle = (i / Math.max(1, count)) * Math.PI * 2 + (Math.random() - 0.5) * 0.55;
                    const dist = 20 + Math.random() * 18;
                    previewCoins.push({
                      startX: cx,
                      startY: cy,
                      landX: cx + Math.cos(baseAngle) * dist,
                      landY: cy + Math.sin(baseAngle) * dist * 0.72 + 8,
                      arcHeight: 20 + Math.random() * 12,
                      dropDur: 0.42 + i * 0.035,
                      holdDur: 0.16,
                      flyDur: 0.46 + i * 0.035,
                      age: 0,
                    });
                  }
                } else {
                  fireCooldown = 1 / rate;
                  fireFlash = 1;
                  const muzzles = getTowerMuzzleOffsets(cur.tower.id, cur.phase, 0);
                  const m = muzzles[muzzleIdx % muzzles.length];
                  muzzleIdx++;
                  const mx = cx + m.dx * TILE_SIZE;
                  const my = cy + m.dy * TILE_SIZE;

                  if (isAoE) {
                    grenadeProg = 0;
                    grenadeFrom = { x: mx, y: my };
                    soundFX.play('demomanShoot');
                  } else {
                    tracerAlpha = 1;
                    tracerFrom = { x: mx, y: my };
                    dummyHitFlash = 0.14;
                    dmgPop = { age: 0, text: `-${phaseStats?.damage ?? 1}` };
                    soundFX.play(isSniper ? 'sniperShoot' : 'scoutShoot');
                  }
                }
              }
            } else {
              fireCooldown = 0.2;
              if (previewCoins.length > 0) previewCoins = [];
              if (previewParticles.length > 0) previewParticles = [];
            }

            if (fireFlash > 0) fireFlash = Math.max(0, fireFlash - dt * (isFarm ? 1.0 : 6.5));
            if (tracerAlpha > 0) tracerAlpha = Math.max(0, tracerAlpha - dt / 0.085);
            if (dummyHitFlash > 0) dummyHitFlash = Math.max(0, dummyHitFlash - dt);
            const popDuration = isFarm ? 1.15 : 0.55;
            if (dmgPop) {
              dmgPop.age += dt;
              if (dmgPop.age >= popDuration) dmgPop = null;
            }

            // Exact in-game range preview ring (hidden for passive farm units)
            if (!isFarm) {
              const rangePx = Math.max(0.5, phaseStats?.range ?? 3) * TILE_SIZE;
              ctx.save();
              ctx.beginPath();
              ctx.arc(cx, cy, rangePx, 0, Math.PI * 2);
              ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
              ctx.fill();
              ctx.strokeStyle = 'rgba(255, 255, 255, 0.36)';
              ctx.lineWidth = 1.5;
              ctx.setLineDash([6, 5]);
              ctx.stroke();

              if (isAoE) {
                const splashPx = Math.max(0.5, phaseStats?.splashRadius ?? 1.5) * TILE_SIZE;
                ctx.beginPath();
                ctx.arc(targetX, targetY, splashPx, 0, Math.PI * 2);
                ctx.fillStyle = 'rgba(251, 146, 60, 0.09)';
                ctx.fill();
                ctx.strokeStyle = 'rgba(251, 146, 60, 0.48)';
                ctx.lineWidth = 1.5;
                ctx.setLineDash([4, 4]);
                ctx.stroke();
              }
              ctx.restore();
            }

            // Dummy Enemy standing on the road at (4.5, 1.5)
            ctx.fillStyle = 'rgba(0, 0, 0, 0.26)';
            ctx.beginPath();
            ctx.ellipse(targetX, targetY + 10, 15, 5.5, 0, 0, Math.PI * 2);
            ctx.fill();

            ctx.save();
            ctx.translate(targetX, targetY - 10);
            drawEnemyUnit(ctx, 'normal', dummyHitFlash > 0, false, now, false, 'blob_green');
            ctx.restore();

            // Draw Cat at exact in-game scale
            const catScale = CAT_BALANCE[cur.tower.id]?.sizeScale ?? 1;
            ctx.save();
            ctx.translate(cx, cy);
            if (catScale !== 1) ctx.scale(catScale, catScale);
            drawCatUnit(ctx, cur.tower.id, 0, fireFlash, false, cur.phase, now, muzzleIdx);
            ctx.restore();

            // Projectiles (exact in-game line bullet tracer)
            if (tracerAlpha > 0) {
              const lineColor = isSniper ? cur.tower.color : '#fef08a';
              const coreWidth = isSniper ? 2.6 : 2;
              ctx.save();
              ctx.lineCap = 'round';
              ctx.globalAlpha = tracerAlpha * 0.35;
              ctx.strokeStyle = lineColor;
              ctx.lineWidth = coreWidth * 2.5;
              ctx.beginPath();
              ctx.moveTo(tracerFrom.x, tracerFrom.y);
              ctx.lineTo(targetX, targetY);
              ctx.stroke();

              ctx.globalAlpha = tracerAlpha;
              ctx.strokeStyle = '#ffffff';
              ctx.lineWidth = coreWidth;
              ctx.beginPath();
              ctx.moveTo(tracerFrom.x, tracerFrom.y);
              ctx.lineTo(targetX, targetY);
              ctx.stroke();
              ctx.restore();
            }

            if (grenadeProg >= 0) {
              grenadeProg += dt * 2.2;
              if (grenadeProg >= 1) {
                grenadeProg = -1;
                boomProg = 0;
                dummyHitFlash = 0.16;
                dmgPop = { age: 0, text: `-${phaseStats?.damage ?? 1}` };
                soundFX.play('explosion');
              } else {
                const gx = grenadeFrom.x + (targetX - grenadeFrom.x) * grenadeProg;
                const gy =
                  grenadeFrom.y +
                  (targetY - grenadeFrom.y) * grenadeProg -
                  Math.sin(grenadeProg * Math.PI) * 34;
                const grenImg = getDemocatGrenadeImage();
                ctx.save();
                ctx.translate(gx, gy);
                ctx.rotate(grenadeProg * Math.PI * 3.4);
                if (grenImg) {
                  ctx.drawImage(grenImg, -12, -12, 24, 24);
                } else {
                  ctx.fillStyle = '#27272a';
                  ctx.beginPath();
                  ctx.arc(0, 0, 6.5, 0, Math.PI * 2);
                  ctx.fill();
                }
                ctx.restore();
              }
            }

            if (boomProg >= 0) {
              boomProg += dt * 3.1;
              if (boomProg >= 1) {
                boomProg = -1;
              } else {
                drawComicExplosion(ctx, targetX, targetY, 46, boomProg);
              }
            }

            if (dmgPop) {
              const p = dmgPop.age / popDuration;
              const popX = isFarm ? cx : targetX;
              const popY = isFarm ? cy - 28 : targetY - 24;
              ctx.save();
              ctx.globalAlpha = Math.max(0, 1 - p);
              ctx.font = '800 13px "Plus Jakarta Sans", sans-serif';
              ctx.textAlign = 'center';
              ctx.fillStyle = 'rgba(0,0,0,0.75)';
              ctx.fillText(dmgPop.text, popX + 1, popY - p * 18 + 1);
              ctx.fillStyle = isFarm ? '#facc15' : '#fde047';
              ctx.fillText(dmgPop.text, popX, popY - p * 18);
              ctx.restore();
            }

            if (isFarm && (previewCoins.length > 0 || previewParticles.length > 0)) {
              const targetHudX = width - 26;
              const targetHudY = 20;

              // Mini PAWS target pill in top-right of preview
              ctx.save();
              ctx.fillStyle = 'rgba(36, 28, 41, 0.75)';
              ctx.beginPath();
              ctx.arc(targetHudX, targetHudY, 13, 0, Math.PI * 2);
              ctx.fill();
              ctx.strokeStyle = '#facc15';
              ctx.lineWidth = 2;
              ctx.stroke();
              if (pawImg && pawImg.complete && pawImg.naturalWidth > 0) {
                ctx.drawImage(pawImg, targetHudX - 9, targetHudY - 9, 18, 18);
              }
              ctx.restore();

              const nextCoins: typeof previewCoins = [];
              for (const c of previewCoins) {
                c.age += dt;
                const totalDur = c.dropDur + c.holdDur + c.flyDur;
                if (c.age >= totalDur) {
                  for (let s = 0; s < 3; s++) {
                    const sAng = Math.random() * Math.PI * 2;
                    const sSpd = 20 + Math.random() * 28;
                    previewParticles.push({
                      x: targetHudX,
                      y: targetHudY,
                      vx: Math.cos(sAng) * sSpd,
                      vy: Math.sin(sAng) * sSpd,
                      size: 2.8 + Math.random() * 2,
                      color: s === 0 ? '#ffffff' : '#fde047',
                      star: s !== 2,
                      age: 0,
                      duration: 0.28 + Math.random() * 0.14,
                    });
                  }
                  continue;
                }
                nextCoins.push(c);

                let x = c.landX;
                let y = c.landY;
                let size = 16;
                let alpha = 1;

                if (c.age < c.dropDur) {
                  const cp = c.age / c.dropDur;
                  x = c.startX + (c.landX - c.startX) * cp;
                  const baseY = c.startY + (c.landY - c.startY) * cp;
                  const mainArc = Math.sin(cp * Math.PI) * c.arcHeight;
                  const miniBounce = cp > 0.72 ? Math.sin(((cp - 0.72) / 0.28) * Math.PI) * 4 : 0;
                  y = baseY - mainArc - miniBounce;
                  size = 13 + Math.sin(cp * Math.PI) * 4;
                } else if (c.age < c.dropDur + c.holdDur) {
                  const hp = (c.age - c.dropDur) / c.holdDur;
                  y = c.landY - Math.sin(hp * Math.PI) * 2;
                } else {
                  const fp = (c.age - c.dropDur - c.holdDur) / c.flyDur;
                  const ease = fp * fp * (3 - 2 * fp);
                  const ctrlX = (c.landX + targetHudX) * 0.5;
                  const ctrlY = Math.min(c.landY, targetHudY) - 32;
                  const inv = 1 - ease;
                  x = inv * inv * c.landX + 2 * inv * ease * ctrlX + ease * ease * targetHudX;
                  y = inv * inv * c.landY + 2 * inv * ease * ctrlY + ease * ease * targetHudY;
                  size = 16 - ease * 5;
                  alpha = fp > 0.84 ? Math.max(0, 1 - (fp - 0.84) / 0.16) : 1;

                  if (Math.random() < 0.45) {
                    previewParticles.push({
                      x: x + (Math.random() - 0.5) * 5,
                      y: y + (Math.random() - 0.5) * 5,
                      vx: (Math.random() - 0.5) * 12,
                      vy: (Math.random() - 0.5) * 12 - 6,
                      size: 2 + Math.random() * 1.8,
                      color: Math.random() < 0.35 ? '#ffffff' : '#fef08a',
                      star: Math.random() < 0.5,
                      age: 0,
                      duration: 0.24 + Math.random() * 0.1,
                    });
                  }
                }

                ctx.save();
                ctx.globalAlpha = alpha;
                if (c.age < c.dropDur + c.holdDur) {
                  const shadowY =
                    c.age < c.dropDur
                      ? c.startY + (c.landY - c.startY) * (c.age / c.dropDur) + 6
                      : c.landY + 6;
                  ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
                  ctx.beginPath();
                  ctx.ellipse(x, shadowY, 6, 2.5, 0, 0, Math.PI * 2);
                  ctx.fill();
                }
                ctx.shadowColor = 'rgba(0, 0, 0, 0.45)';
                ctx.shadowBlur = 3;
                ctx.shadowOffsetY = 1.5;
                if (pawImg && pawImg.complete && pawImg.naturalWidth > 0) {
                  ctx.drawImage(pawImg, x - size * 0.5, y - size * 0.5, size, size);
                } else {
                  ctx.fillStyle = '#facc15';
                  ctx.beginPath();
                  ctx.arc(x, y, size * 0.42, 0, Math.PI * 2);
                  ctx.fill();
                }
                ctx.restore();
              }
              previewCoins = nextCoins;

              const nextParticles: typeof previewParticles = [];
              for (const pt of previewParticles) {
                pt.age += dt;
                if (pt.age >= pt.duration) continue;
                nextParticles.push(pt);

                pt.x += pt.vx * dt;
                pt.y += pt.vy * dt;
                pt.vy += 40 * dt;

                const pAlpha = Math.max(0, 1 - pt.age / pt.duration);
                const sz = pt.size * (0.55 + 0.45 * pAlpha);

                ctx.save();
                ctx.globalAlpha = pAlpha;
                ctx.translate(pt.x, pt.y);
                ctx.fillStyle = pt.color;
                if (pt.star) {
                  ctx.beginPath();
                  ctx.moveTo(0, -sz);
                  ctx.quadraticCurveTo(0, 0, sz, 0);
                  ctx.quadraticCurveTo(0, 0, 0, sz);
                  ctx.quadraticCurveTo(0, 0, -sz, 0);
                  ctx.quadraticCurveTo(0, 0, 0, -sz);
                  ctx.fill();
                } else {
                  ctx.beginPath();
                  ctx.arc(0, 0, sz * 0.65, 0, Math.PI * 2);
                  ctx.fill();
                }
                ctx.restore();
              }
              previewParticles = nextParticles;
            }

            renderMapAtmosphericEffects(ctx, miniMap, TILE_SIZE, now);
          } else {
            // In-game infinite treadmill road preview for Evil units
            if (cur.enemy.id !== lastEnemyId) {
              lastEnemyId = cur.enemy.id;
              roadScroll = 0;
            }
            if (cur.hitTrigger !== lastHitTrigger) {
              lastHitTrigger = cur.hitTrigger;
              hitFlashTimer = 0.14;
            }
            if (hitFlashTimer > 0) hitFlashTimer = Math.max(0, hitFlashTimer - dt);

            const baseSpeed = Math.max(0.1, cur.enemy.speed || 1);
            const cadenceMult = cur.enemy.spriteKey === 'monster_8_rusher' ? 1.4 : 1;
            const moveSpeed = baseSpeed * cadenceMult;
            roadScroll = (roadScroll + moveSpeed * TILE_SIZE * dt) % width;

            const z = Math.max(0.5, Math.min(3, cur.zoom ?? 1));
            const ex = 3 * TILE_SIZE;
            const ey = 1.5 * TILE_SIZE;

            ctx.save();
            ctx.fillStyle = '#7eb84c';
            ctx.fillRect(0, 0, width, height);
            ctx.translate(ex, ey - 8);
            ctx.scale(z, z);
            ctx.translate(-ex, -(ey - 8));

            if (z < 1) {
              ctx.drawImage(roadLoopCanvas, -roadScroll - width, 0);
            }
            ctx.drawImage(roadLoopCanvas, -roadScroll, 0);
            ctx.drawImage(roadLoopCanvas, width - roadScroll, 0);
            if (z < 1) {
              ctx.drawImage(roadLoopCanvas, width * 2 - roadScroll, 0);
            }

            const trait = cur.enemy.trait;
            const spriteKey = cur.enemy.spriteKey;
            const targetH = getEnemySpriteHeight(trait, spriteKey, cur.enemy.sizePx);
            const isSummonerCasting = spriteKey === 'blob_summoner' && now % 4600 >= 2600;
            const isHidden = Boolean(cur.enemy.hidden);

            const key = spriteKey ?? trait;
            const balanceScale = ENEMY_BALANCE_BY_SPRITE[key]?.sizePx
              ? 1
              : 1;
            void balanceScale;

            // Ground shadow
            ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
            ctx.beginPath();
            ctx.ellipse(ex, ey + 9, Math.max(12, targetH * 0.34), 5, 0, 0, Math.PI * 2);
            ctx.fill();

            ctx.save();
            ctx.translate(ex, ey - 11);
            if (isHidden) ctx.globalAlpha = 0.52;
            drawEnemyUnit(
              ctx,
              trait,
              hitFlashTimer > 0 ? Math.min(1, hitFlashTimer / 0.14) : 0,
              (cur.enemy.shieldHp ?? 0) > 0,
              now,
              true,
              spriteKey,
              isSummonerCasting,
              cur.enemy.sizePx,
              cur.enemy.rigConfig,
              true
            );
            ctx.restore();

            renderMapAtmosphericEffects(ctx, enemyViewportMap, TILE_SIZE, now);
            ctx.restore();
          }
        }
      }
      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, []);

  return (
    <canvas
      ref={canvasRef}
      width={6 * TILE_SIZE}
      height={3 * TILE_SIZE}
      className="pixel-canvas block h-auto w-full"
    />
  );
};
