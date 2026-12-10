import React, { useEffect, useRef } from 'react';
import { ENEMY_BALANCE_BY_SPRITE } from '../config/unitBalance';
import {
  drawCatUnit,
  drawComicExplosion,
  drawEnemyUnit,
  getDemocatGrenadeImage,
  getEnemySpriteHeight,
  getTowerMuzzleOffsets,
} from '../engine/VectorArt';
import { EnemyConfig, TowerConfig } from '../types/game';

interface CatPreviewProps {
  kind: 'cat';
  tower: TowerConfig;
  phase: number;
  mode: 'idle' | 'shoot';
  fullWidth?: boolean;
}

interface EnemyPreviewProps {
  kind: 'enemy';
  enemy: EnemyConfig;
  hitTrigger: number;
  fullWidth?: boolean;
}

type Props = CatPreviewProps | EnemyPreviewProps;

export const AlmanacPreview: React.FC<Props> = (props) => {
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
    let grenadeFrom = { x: 12, y: 0 };
    let boomProg = -1;
    let cashFxAge = -1;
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
    let lastCatKey = '';
    let hitFlashTimer = 0;
    let lastHitTrigger = props.kind === 'enemy' ? props.hitTrigger : 0;

    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      const cur = propsRef.current;
      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          const rect = cur.fullWidth ? canvas.getBoundingClientRect() : null;
          const w = rect && rect.width > 0 ? Math.round(rect.width) : 160;
          const h = rect && rect.height > 0 ? Math.round(rect.height) : 136;
          const dpr = window.devicePixelRatio || 1;
          if (canvas.width !== w * dpr || canvas.height !== h * dpr) {
            canvas.width = w * dpr;
            canvas.height = h * dpr;
          }
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          ctx.clearRect(0, 0, w, h);

          if (cur.kind === 'cat') {
            // Cozy grassy pedestal backdrop
            ctx.fillStyle = '#7eb84c';
            ctx.fillRect(0, h - 34, w, 34);
            ctx.fillStyle = '#5c8f34';
            ctx.fillRect(0, h - 34, w, 4);

            const st = cur.tower.phases[cur.phase] ?? cur.tower.phases[0];
            const isFarm = cur.tower.attackType === 'farm';
            const catKey = `${cur.tower.id}:${cur.phase}:${cur.mode}`;
            if (catKey !== lastCatKey) {
              lastCatKey = catKey;
              fireCooldown = isFarm ? 0.15 : 0.25;
              fireFlash = 0;
              tracerAlpha = 0;
              grenadeProg = -1;
              boomProg = -1;
              cashFxAge = -1;
              previewCoins = [];
              previewParticles = [];
            }

            if (fireFlash > 0) fireFlash = Math.max(0, fireFlash - dt);
            if (tracerAlpha > 0) tracerAlpha = Math.max(0, tracerAlpha - dt * 6);
            if (grenadeProg >= 0) {
              grenadeProg += dt * 2.3;
              if (grenadeProg >= 1) {
                grenadeProg = -1;
                boomProg = 0;
              }
            }
            if (boomProg >= 0) {
              boomProg += dt * 2.8;
              if (boomProg >= 1) boomProg = -1;
            }
            if (cashFxAge >= 0) {
              cashFxAge += dt;
              if (cashFxAge >= 1.35) cashFxAge = -1;
            }

            const cx = cur.mode === 'shoot' && !isFarm ? w * 0.64 : w * 0.5;
            const cy = h * 0.58;
            const scale = 1.38;

            if (cur.mode === 'shoot') {
              fireCooldown -= dt;
              if (fireCooldown <= 0) {
                if (isFarm) {
                  fireCooldown = 1.85;
                  fireFlash = 1.25;
                  cashFxAge = 0;

                  const cashVal = st.waveCash ?? 0;
                  const count =
                    st.coinDropCount !== undefined
                      ? Math.max(0, Math.min(40, Math.round(st.coinDropCount)))
                      : Math.min(7, Math.max(4, Math.round(cashVal / 25)));

                  for (let pIdx = 0; pIdx < 10; pIdx++) {
                    const pAng = (pIdx / 10) * Math.PI * 2 + Math.random() * 0.4;
                    const pSpd = 26 + Math.random() * 32;
                    previewParticles.push({
                      x: cx,
                      y: cy - 6,
                      vx: Math.cos(pAng) * pSpd,
                      vy: Math.sin(pAng) * pSpd * 0.7 - 16,
                      size: 3 + Math.random() * 2.5,
                      color: pIdx % 3 === 0 ? '#ffffff' : pIdx % 2 === 0 ? '#fef08a' : '#facc15',
                      star: pIdx % 2 === 0,
                      age: 0,
                      duration: 0.42 + Math.random() * 0.22,
                    });
                  }

                  for (let i = 0; i < count; i++) {
                    const baseAngle =
                      (i / Math.max(1, count)) * Math.PI * 2 + (Math.random() - 0.5) * 0.55;
                    const dist = 16 + Math.random() * 14;
                    previewCoins.push({
                      startX: cx,
                      startY: cy,
                      landX: cx + Math.cos(baseAngle) * dist,
                      landY: cy + Math.sin(baseAngle) * dist * 0.72 + 8,
                      arcHeight: 16 + Math.random() * 10,
                      dropDur: 0.42 + i * 0.035,
                      holdDur: 0.16,
                      flyDur: 0.46 + i * 0.035,
                      age: 0,
                    });
                  }
                } else {
                  fireCooldown = 1 / Math.max(0.5, st.speed);
                  fireFlash = 0.16;
                  const muzzles = getTowerMuzzleOffsets(cur.tower.id, cur.phase, Math.PI, 64);
                  muzzleIdx = muzzles.length > 1 ? (muzzleIdx + 1) % muzzles.length : 0;
                  const m = muzzles[muzzleIdx];
                  if (cur.tower.id === 'tower-demoman') {
                    grenadeFrom = { x: m.dx * 64, y: m.dy * 64 };
                    grenadeProg = 0;
                  } else {
                    tracerFrom = { x: m.dx * 64, y: m.dy * 64 };
                    tracerAlpha = 1;
                  }
                }
              }
            } else {
              fireFlash = 0;
              tracerAlpha = 0;
              grenadeProg = -1;
              boomProg = -1;
              cashFxAge = -1;
              if (previewCoins.length > 0) previewCoins = [];
              if (previewParticles.length > 0) previewParticles = [];
            }

            ctx.save();
            ctx.translate(cx, cy);
            ctx.scale(scale, scale);
            drawCatUnit(
              ctx,
              cur.tower.id,
              Math.PI, // facing left cleanly
              fireFlash,
              false,
              cur.phase,
              now,
              7,
              muzzleIdx
            );

            // Live spinning thrown grenade + comic explosion for Democat preview
            if (cur.tower.id === 'tower-demoman') {
              const targetX = -56;
              const targetY = 12;
              if (grenadeProg >= 0) {
                const gx = grenadeFrom.x + (targetX - grenadeFrom.x) * grenadeProg;
                const gy =
                  grenadeFrom.y +
                  (targetY - grenadeFrom.y) * grenadeProg -
                  Math.sin(grenadeProg * Math.PI) * 26;
                const grenImg = getDemocatGrenadeImage();
                ctx.save();
                ctx.translate(gx, gy);
                ctx.rotate(grenadeProg * Math.PI * 3.2);
                if (grenImg) {
                  ctx.drawImage(grenImg, -10, -10, 20, 20);
                }
                ctx.restore();
              }
              if (boomProg >= 0) {
                drawComicExplosion(ctx, targetX, targetY, 22, boomProg);
              }
            }

            // Live bullet tracer line when shooting
            if (tracerAlpha > 0) {
              ctx.save();
              ctx.lineCap = 'round';
              ctx.globalAlpha = tracerAlpha * 0.4;
              ctx.strokeStyle = cur.tower.id === 'tower-sniper' ? '#a855f7' : '#fef08a';
              ctx.lineWidth = 4.5;
              ctx.beginPath();
              ctx.moveTo(tracerFrom.x, tracerFrom.y);
              ctx.lineTo(-70, tracerFrom.y);
              ctx.stroke();

              ctx.globalAlpha = tracerAlpha;
              ctx.strokeStyle = '#ffffff';
              ctx.lineWidth = 2;
              ctx.beginPath();
              ctx.moveTo(tracerFrom.x, tracerFrom.y);
              ctx.lineTo(-70, tracerFrom.y);
              ctx.stroke();
              ctx.restore();
            }

            // Floating cash payout text for Farm Cash release animation
            if (isFarm && cashFxAge >= 0) {
              const p = Math.min(1, cashFxAge / 1.35);
              ctx.save();
              ctx.globalAlpha = 1 - p * p;
              ctx.font = '800 13px system-ui, sans-serif';
              ctx.textAlign = 'center';
              ctx.lineJoin = 'round';
              ctx.lineWidth = 3.5;
              ctx.strokeStyle = '#241c29';
              const cashLabel = `+$${st.waveCash ?? 0}`;
              const textY = -28 - p * 22;
              ctx.strokeText(cashLabel, 0, textY);
              ctx.fillStyle = '#facc15';
              ctx.fillText(cashLabel, 0, textY);
              ctx.restore();
            }
            ctx.restore();

            if (isFarm && (previewCoins.length > 0 || previewParticles.length > 0)) {
              const targetHudX = w - 18;
              const targetHudY = 18;

              ctx.save();
              ctx.fillStyle = 'rgba(36, 28, 41, 0.75)';
              ctx.beginPath();
              ctx.arc(targetHudX, targetHudY, 10, 0, Math.PI * 2);
              ctx.fill();
              ctx.strokeStyle = '#facc15';
              ctx.lineWidth = 1.8;
              ctx.stroke();
              if (pawImg && pawImg.complete && pawImg.naturalWidth > 0) {
                ctx.drawImage(pawImg, targetHudX - 7, targetHudY - 7, 14, 14);
              }
              ctx.restore();

              const nextCoins: typeof previewCoins = [];
              for (const c of previewCoins) {
                c.age += dt;
                const totalDur = c.dropDur + c.holdDur + c.flyDur;
                if (c.age >= totalDur) {
                  for (let s = 0; s < 3; s++) {
                    const sAng = Math.random() * Math.PI * 2;
                    const sSpd = 16 + Math.random() * 22;
                    previewParticles.push({
                      x: targetHudX,
                      y: targetHudY,
                      vx: Math.cos(sAng) * sSpd,
                      vy: Math.sin(sAng) * sSpd,
                      size: 2.4 + Math.random() * 1.8,
                      color: s === 0 ? '#ffffff' : '#fde047',
                      star: s !== 2,
                      age: 0,
                      duration: 0.25 + Math.random() * 0.12,
                    });
                  }
                  continue;
                }
                nextCoins.push(c);

                let x = c.landX;
                let y = c.landY;
                let size = 14;
                let alpha = 1;

                if (c.age < c.dropDur) {
                  const cp = c.age / c.dropDur;
                  x = c.startX + (c.landX - c.startX) * cp;
                  const baseY = c.startY + (c.landY - c.startY) * cp;
                  const mainArc = Math.sin(cp * Math.PI) * c.arcHeight;
                  const miniBounce = cp > 0.72 ? Math.sin(((cp - 0.72) / 0.28) * Math.PI) * 3 : 0;
                  y = baseY - mainArc - miniBounce;
                  size = 11 + Math.sin(cp * Math.PI) * 3.5;
                } else if (c.age < c.dropDur + c.holdDur) {
                  const hp = (c.age - c.dropDur) / c.holdDur;
                  y = c.landY - Math.sin(hp * Math.PI) * 2;
                } else {
                  const fp = (c.age - c.dropDur - c.holdDur) / c.flyDur;
                  const ease = fp * fp * (3 - 2 * fp);
                  const ctrlX = (c.landX + targetHudX) * 0.5;
                  const ctrlY = Math.min(c.landY, targetHudY) - 22;
                  const inv = 1 - ease;
                  x = inv * inv * c.landX + 2 * inv * ease * ctrlX + ease * ease * targetHudX;
                  y = inv * inv * c.landY + 2 * inv * ease * ctrlY + ease * ease * targetHudY;
                  size = 14 - ease * 4;
                  alpha = fp > 0.84 ? Math.max(0, 1 - (fp - 0.84) / 0.16) : 1;

                  if (Math.random() < 0.45) {
                    previewParticles.push({
                      x: x + (Math.random() - 0.5) * 4,
                      y: y + (Math.random() - 0.5) * 4,
                      vx: (Math.random() - 0.5) * 10,
                      vy: (Math.random() - 0.5) * 10 - 5,
                      size: 1.8 + Math.random() * 1.5,
                      color: Math.random() < 0.35 ? '#ffffff' : '#fef08a',
                      star: Math.random() < 0.5,
                      age: 0,
                      duration: 0.22 + Math.random() * 0.1,
                    });
                  }
                }

                ctx.save();
                ctx.globalAlpha = alpha;
                if (c.age < c.dropDur + c.holdDur) {
                  const shadowY =
                    c.age < c.dropDur
                      ? c.startY + (c.landY - c.startY) * (c.age / c.dropDur) + 5
                      : c.landY + 5;
                  ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
                  ctx.beginPath();
                  ctx.ellipse(x, shadowY, 5, 2, 0, 0, Math.PI * 2);
                  ctx.fill();
                }
                ctx.shadowColor = 'rgba(0, 0, 0, 0.45)';
                ctx.shadowBlur = 2.5;
                ctx.shadowOffsetY = 1.2;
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
                pt.vy += 35 * dt;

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
          } else {
            // Evil marching/crawling preview on atmospheric moonlit fog + warm sandy trail
            if (cur.hitTrigger !== lastHitTrigger) {
              lastHitTrigger = cur.hitTrigger;
              hitFlashTimer = 0.14;
            }
            if (hitFlashTimer > 0) hitFlashTimer = Math.max(0, hitFlashTimer - dt);

            const trait = cur.enemy.trait;
            const spriteKey = cur.enemy.spriteKey;
            const isInsaneAnomaly = cur.enemy.modeTag === 'insane';
            const hasSprite =
              Boolean(spriteKey) ||
              trait === 'normal' ||
              trait === 'quick' ||
              trait === 'heavy';

            // High-contrast bright parchment-mist sky so both dark-purple Demons & pitch-black Insane anomalies pop cleanly
            const skyGrad = ctx.createLinearGradient(0, 0, 0, h - 28);
            if (isInsaneAnomaly) {
              skyGrad.addColorStop(0, '#cfc5b4');
              skyGrad.addColorStop(0.65, '#e5dccb');
              skyGrad.addColorStop(1, '#d8ccb7');
            } else {
              skyGrad.addColorStop(0, '#dcd2e8');
              skyGrad.addColorStop(0.65, '#efe8f5');
              skyGrad.addColorStop(1, '#e1d7ec');
            }
            ctx.fillStyle = skyGrad;
            ctx.fillRect(0, 0, w, h - 28);

            // Soft spotlight behind the entity
            const glow = ctx.createRadialGradient(w * 0.5, h * 0.44, 6, w * 0.5, h * 0.44, 72);
            if (isInsaneAnomaly) {
              glow.addColorStop(0, 'rgba(255, 250, 240, 0.72)');
              glow.addColorStop(1, 'rgba(255, 250, 240, 0)');
            } else {
              glow.addColorStop(0, 'rgba(255, 252, 255, 0.78)');
              glow.addColorStop(1, 'rgba(255, 252, 255, 0)');
            }
            ctx.fillStyle = glow;
            ctx.fillRect(0, 0, w, h - 28);

            if (isInsaneAnomaly) {
              // Subtle analog-horror scanlines across the misty sky
              ctx.fillStyle = 'rgba(28, 22, 34, 0.045)';
              for (let sy = 2; sy < h - 30; sy += 4) {
                ctx.fillRect(0, sy, w, 1);
              }
            }

            // Warm sandy trail matching in-game roads
            ctx.fillStyle = '#b9a382';
            ctx.fillRect(0, h - 30, w, 3);
            ctx.fillStyle = '#dfd0b4';
            ctx.fillRect(0, h - 27, w, 27);

            // For Summoner Blob, cycle between walking (2.6s) and summoning (2.0s) in Almanac preview
            const isSummonerCasting =
              spriteKey === 'blob_summoner' && (now % 4600) >= 2600;
            // For Box Blob, scroll the sandy road only during its 0.85s shove phase, pausing during its 1.35s rest!
            let effectiveSpeed = isSummonerCasting ? 0 : Math.max(0.75, cur.enemy.speed);
            let scroll = (now * 0.048 * effectiveSpeed) % 36;
            if (spriteKey === 'blob_box') {
              const cycleMs = 2200;
              const fullCycles = Math.floor(now / cycleMs);
              const inCycle = now % cycleMs;
              const shoveProgress = Math.min(1, inCycle / 850);
              // Smoothly advance road during shove (0..850ms) and hold still during rest (850..2200ms)
              const smoothShove = (1 - Math.cos(shoveProgress * Math.PI)) * 0.5;
              scroll = ((fullCycles + smoothShove) * 32) % 36;
            }
            ctx.fillStyle = 'rgba(138, 114, 82, 0.32)';
            for (let x = -36; x < w + 36; x += 36) {
              const rx = x - scroll;
              ctx.beginPath();
              ctx.roundRect(rx, h - 20, 14, 3.5, 2);
              ctx.fill();
              ctx.beginPath();
              ctx.roundRect(rx + 18, h - 11, 10, 3, 1.5);
              ctx.fill();
            }

            // True-to-scale sizing in fullWidth mode so large enemies visibly tower over small ones
            const key = spriteKey ?? trait;
            const unitH = getEnemySpriteHeight(trait, spriteKey, cur.enemy.sizePx);
            const scale = cur.fullWidth
              ? Math.min(1.65, (h - 48) / Math.max(40, unitH))
              : ENEMY_BALANCE_BY_SPRITE[key]?.almanacScale ?? (trait === 'boss' ? 1.55 : 1.85);
            const bob = hasSprite
              ? 0
              : Math.sin(now * 0.012 * Math.max(0.8, cur.enemy.speed)) * 3;
            const cy = hasSprite ? h - 16 - 20 * scale : h * 0.54 + bob;

            ctx.save();
            ctx.translate(w * 0.5, cy);
            ctx.scale(scale, scale);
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

            // Subtle dark vignette framing for Insane Mode anomalies
            if (isInsaneAnomaly) {
              const vig = ctx.createRadialGradient(w * 0.5, h * 0.5, w * 0.28, w * 0.5, h * 0.5, w * 0.68);
              vig.addColorStop(0, 'rgba(0, 0, 0, 0)');
              vig.addColorStop(1, 'rgba(26, 20, 30, 0.28)');
              ctx.fillStyle = vig;
              ctx.fillRect(0, 0, w, h);
            }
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
      style={props.fullWidth ? undefined : { width: 160, height: 136 }}
      className={props.fullWidth ? 'block h-[220px] w-full rounded-xl' : 'block rounded-xl'}
    />
  );
};
