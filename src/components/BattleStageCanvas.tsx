import React, { useEffect, useRef } from 'react';
import {
  ARENA_BG_URL,
  ENEMY_ART_URLS,
  UNIT_ART_MAP,
  UNIT_ATTACK_ART_MAP,
  WaveEnemyArtSpec
} from '../assets/artAssets';
import { ArmySlotUnit, CombatStepEvent } from '../types/game';

export interface BattleStageCanvasProps {
  act: 1 | 2 | 3;
  waveIndex: number;
  army: (ArmySlotUnit | null)[];
  shield: number;
  enemyHp: number;
  enemyArt: WaveEnemyArtSpec;
  activeStep: CombatStepEvent | null;
}

const LOGICAL_W = 640;
const LOGICAL_H = 310;
const FLOOR_Y = 282;

/** 5 个出战席位的逻辑站位（原画朝右，前后错落排开） */
const ALLY_SLOTS: { x: number; y: number; phase: number }[] = [
  { x: 56, y: FLOOR_Y - 10, phase: 0.2 },
  { x: 116, y: FLOOR_Y - 24, phase: 1.4 },
  { x: 176, y: FLOOR_Y - 8, phase: 2.3 },
  { x: 234, y: FLOOR_Y - 22, phase: 3.1 },
  { x: 294, y: FLOOR_Y - 6, phase: 4.0 }
];

const BOSS_POS = { x: 518, y: FLOOR_Y - 4 };

/** 模块级图片缓存，避免切页或切波次闪烁 */
const IMAGE_CACHE = new Map<string, HTMLImageElement>();

function getCachedImage(url: string): HTMLImageElement {
  const existing = IMAGE_CACHE.get(url);
  if (existing) return existing;
  const img = new Image();
  img.src = url;
  IMAGE_CACHE.set(url, img);
  return img;
}

interface ActorRuntime {
  dx: number;
  dy: number;
  sx: number;
  sy: number;
  rot: number;
  hitFlash: number;
  buffGlow: number;
  attackPose: boolean;
}

interface Afterimage {
  url: string;
  x: number;
  y: number;
  h: number;
  sx: number;
  sy: number;
  alpha: number;
  life: number;
  maxLife: number;
  tint: string;
}

interface CrescentSlash {
  cx: number;
  cy: number;
  r: number;
  a0: number;
  a1: number;
  width: number;
  color: string;
  edgeColor: string;
  life: number;
  maxLife: number;
  tilt: number;
  scaleY: number;
}

interface ArrowProj {
  x: number;
  y: number;
  vx: number;
  vy: number;
  trail: { x: number; y: number }[];
  targetX: number;
  done: boolean;
  isLast: boolean;
}

interface LightningBolt {
  pts: { x: number; y: number }[];
  life: number;
  maxLife: number;
}

interface RuneCircle {
  x: number;
  y: number;
  rx: number;
  ry: number;
  life: number;
  maxLife: number;
  rot: number;
}

interface ShockRing {
  x: number;
  y: number;
  r: number;
  maxR: number;
  color: string;
  width: number;
  life: number;
  maxLife: number;
  flatY: number;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
  grav: number;
  kind: 'shard' | 'ink';
}

interface FloatText {
  text: string;
  x: number;
  y: number;
  vy: number;
  size: number;
  color: string;
  stroke: string;
  life: number;
  maxLife: number;
  scale: number;
  crit: boolean;
}

interface ActiveAnim {
  kind:
    | 'unit_devourer'
    | 'unit_shield'
    | 'unit_ranger'
    | 'unit_mage'
    | 'unit_banner'
    | 'combo'
    | 'enemy_block'
    | 'enemy_hit';
  slotIndex: number;
  elapsed: number;
  duration: number;
  dmgValue: number;
  triggered: Set<string>;
}

interface AmbientAsh {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  a: number;
}

function makeActorState(): ActorRuntime {
  return { dx: 0, dy: 0, sx: 1, sy: 1, rot: 0, hitFlash: 0, buffGlow: 0, attackPose: false };
}

function getUnitDrawHeight(unit: ArmySlotUnit): number {
  const base = unit.unitId === 'banner' ? 128 : 112;
  return base + (unit.promotionId ? 8 : 0);
}

function getEnemyDrawHeight(enemyArt: WaveEnemyArtSpec): number {
  // 把 182px DOM 体系下的 96~144px 映射到 640×310 逻辑舞台坐标
  return Math.round(enemyArt.heightPx * 1.4);
}

export const BattleStageCanvas: React.FC<BattleStageCanvasProps> = ({
  act,
  waveIndex,
  army,
  shield,
  enemyHp,
  enemyArt,
  activeStep
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const propsRef = useRef({ act, waveIndex, army, shield, enemyHp, enemyArt });
  propsRef.current = { act, waveIndex, army, shield, enemyHp, enemyArt };

  const prevEnemyHpRef = useRef<number>(enemyHp);
  const prevWaveKeyRef = useRef<string>(`${act}-${waveIndex}`);

  // 持久化动画引擎状态（避免 React 重渲染打断 RAF）
  const simRef = useRef<{
    time: number;
    hitstop: number;
    shakeMag: number;
    shakeDirX: number;
    shakeDirY: number;
    camZoom: number;
    camFocusX: number;
    camFocusY: number;
    spotlight: number;
    spotSlots: Set<number>;
    spotBoss: boolean;
    flashAlpha: number;
    shieldFlash: number;
    enemyKoAlpha: number;
    actors: ActorRuntime[];
    boss: { dx: number; dy: number; knockX: number; hitFlash: number };
    activeAnim: ActiveAnim | null;
    afterimages: Afterimage[];
    slashes: CrescentSlash[];
    arrows: ArrowProj[];
    bolts: LightningBolt[];
    runeCircles: RuneCircle[];
    rings: ShockRing[];
    particles: Particle[];
    floatTexts: FloatText[];
    ambientAsh: AmbientAsh[];
  } | null>(null);

  if (simRef.current === null) {
    const ash: AmbientAsh[] = [];
    for (let i = 0; i < 22; i++) {
      ash.push({
        x: Math.random() * LOGICAL_W,
        y: Math.random() * LOGICAL_H,
        vx: -8 - Math.random() * 10,
        vy: -12 - Math.random() * 16,
        r: 1 + Math.random() * 1.6,
        a: 0.12 + Math.random() * 0.22
      });
    }
    simRef.current = {
      time: 0,
      hitstop: 0,
      shakeMag: 0,
      shakeDirX: 1,
      shakeDirY: 0.65,
      camZoom: 1,
      camFocusX: LOGICAL_W * 0.5,
      camFocusY: LOGICAL_H * 0.55,
      spotlight: 0,
      spotSlots: new Set<number>(),
      spotBoss: false,
      flashAlpha: 0,
      shieldFlash: 0,
      enemyKoAlpha: enemyHp <= 0 ? 1 : 0,
      actors: [0, 1, 2, 3, 4].map(() => makeActorState()),
      boss: { dx: 0, dy: 0, knockX: 0, hitFlash: 0 },
      activeAnim: null,
      afterimages: [],
      slashes: [],
      arrows: [],
      bolts: [],
      runeCircles: [],
      rings: [],
      particles: [],
      floatTexts: [],
      ambientAsh: ash
    };
  }

  // 预热图片缓存（含全部 5 张攻击爆发姿势图与 7 张敌方立绘，出招零闪烁）
  useEffect(() => {
    getCachedImage(ARENA_BG_URL);
    Object.values(UNIT_ART_MAP).forEach((u) => getCachedImage(u));
    Object.values(UNIT_ATTACK_ART_MAP).forEach((u) => getCachedImage(u));
    Object.values(ENEMY_ART_URLS).forEach((u) => getCachedImage(u));
    getCachedImage(enemyArt.url);
  }, [enemyArt.url]);

  // 检测波次切换，重置残余特效
  useEffect(() => {
    const key = `${act}-${waveIndex}`;
    if (prevWaveKeyRef.current !== key && simRef.current) {
      prevWaveKeyRef.current = key;
      const sim = simRef.current;
      sim.activeAnim = null;
      sim.afterimages = [];
      sim.slashes = [];
      sim.arrows = [];
      sim.bolts = [];
      sim.runeCircles = [];
      sim.rings = [];
      sim.particles = [];
      sim.floatTexts = [];
      sim.spotlight = 0;
      sim.camZoom = 1;
      sim.hitstop = 0;
      sim.enemyKoAlpha = enemyHp <= 0 ? 1 : 0;
      sim.actors = [0, 1, 2, 3, 4].map(() => makeActorState());
      sim.boss = { dx: 0, dy: 0, knockX: 0, hitFlash: 0 };
    }
  }, [act, waveIndex, enemyHp]);

  // 检测敌方 HP 归零瞬间（含秒算），爆散灰烬暗红火星
  useEffect(() => {
    const prev = prevEnemyHpRef.current;
    prevEnemyHpRef.current = enemyHp;
    const sim = simRef.current;
    if (!sim) return;

    if (prev > 0 && enemyHp <= 0) {
      sim.hitstop = Math.max(sim.hitstop, 0.085);
      sim.shakeMag = Math.max(sim.shakeMag, 16);
      sim.flashAlpha = Math.max(sim.flashAlpha, 0.65);
      sim.boss.hitFlash = 1;
      const colors = ['#e6e2d8', '#c43642', '#6a1720', '#2b2e37'];
      for (let i = 0; i < 42; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 70 + Math.random() * 290;
        const maxLife = 0.45 + Math.random() * 0.5;
        sim.particles.push({
          x: BOSS_POS.x + (Math.random() - 0.5) * 70,
          y: BOSS_POS.y - 80 + (Math.random() - 0.5) * 90,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 60,
          size: 2.5 + Math.random() * 5,
          color: colors[i % colors.length],
          life: maxLife,
          maxLife,
          grav: 210,
          kind: i % 3 === 0 ? 'ink' : 'shard'
        });
      }
      sim.rings.push({
        x: BOSS_POS.x,
        y: BOSS_POS.y - 80,
        r: 12,
        maxR: 155,
        color: '#c43642',
        width: 4,
        life: 0.45,
        maxLife: 0.45,
        flatY: 0.9
      });
    }
  }, [enemyHp]);

  // 响应战斗步骤，派发对应演出
  useEffect(() => {
    if (!activeStep || !simRef.current) return;
    const sim = simRef.current;
    const { army: curArmy } = propsRef.current;

    const resetActorsSoft = () => {
      sim.actors.forEach((a) => {
        a.dx = 0;
        a.dy = 0;
        a.sx = 1;
        a.sy = 1;
        a.rot = 0;
        a.attackPose = false;
      });
    };

    if (activeStep.damageEnemy > 0) {
      resetActorsSoft();
      sim.activeAnim = {
        kind: 'combo',
        slotIndex: -1,
        elapsed: 0,
        duration: 0.72,
        dmgValue: activeStep.damageEnemy,
        triggered: new Set()
      };
      return;
    }

    if (activeStep.sourceType === 'enemy' && activeStep.label.includes('反击')) {
      resetActorsSoft();
      const blocked = activeStep.damageSelf === 0 && activeStep.deltaShield < 0;
      sim.activeAnim = {
        kind: blocked ? 'enemy_block' : 'enemy_hit',
        slotIndex: -1,
        elapsed: 0,
        duration: 0.56,
        dmgValue: activeStep.damageSelf,
        triggered: new Set()
      };
      return;
    }

    if (activeStep.sourceType === 'unit' && typeof activeStep.slotIndex === 'number') {
      const idx = activeStep.slotIndex;
      const u = curArmy[idx];
      if (!u) return;
      resetActorsSoft();
      sim.activeAnim = {
        kind: `unit_${u.unitId}` as ActiveAnim['kind'],
        slotIndex: idx,
        elapsed: 0,
        duration: u.unitId === 'ranger' ? 0.58 : 0.46,
        dmgValue: 0,
        triggered: new Set()
      };
      return;
    }

    // 小丑牌触发乘区连跳时，给我方阵地一个克制的增幅光环反馈
    if (activeStep.sourceType === 'joker' && activeStep.impactLevel === 'mult') {
      sim.shakeMag = Math.max(sim.shakeMag, 5);
      sim.rings.push({
        x: 185,
        y: FLOOR_Y - 56,
        r: 10,
        maxR: 138,
        color: activeStep.multiplyMult > 1 ? '#c43642' : '#b59a5b',
        width: 3,
        life: 0.34,
        maxLife: 0.34,
        flatY: 0.5
      });
      const colors = ['#b59a5b', '#c43642', '#e6e2d8'];
      for (let i = 0; i < 12; i++) {
        sim.particles.push({
          x: 70 + Math.random() * 230,
          y: FLOOR_Y - 26 - Math.random() * 45,
          vx: (Math.random() - 0.5) * 60,
          vy: -70 - Math.random() * 110,
          size: 2.2 + Math.random() * 2.8,
          color: colors[i % colors.length],
          life: 0.32 + Math.random() * 0.2,
          maxLife: 0.52,
          grav: -60,
          kind: 'ink'
        });
      }
      sim.actors.forEach((a) => {
        a.buffGlow = Math.max(a.buffGlow, 0.75);
      });
    }
  }, [activeStep?.id]);

  // 常驻 60fps Canvas 渲染循环
  useEffect(() => {
    const canvas = canvasRef.current;
    const sim = simRef.current;
    if (!canvas || !sim) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = LOGICAL_W * dpr;
    canvas.height = LOGICAL_H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    let rafId = 0;
    let lastTs = 0;

    const spawnSparks = (
      x: number,
      y: number,
      count: number,
      opts: {
        angle?: number;
        spread?: number;
        speedMin?: number;
        speedMax?: number;
        sizeMin?: number;
        sizeMax?: number;
        grav?: number;
        colors?: string[];
      } = {}
    ) => {
      const speedMin = opts.speedMin ?? 90;
      const speedMax = opts.speedMax ?? 300;
      const angle = opts.angle ?? -Math.PI * 0.5;
      const spread = opts.spread ?? Math.PI * 2;
      const colors = opts.colors ?? ['#e6e2d8', '#c43642', '#7a1620', '#16181f'];
      for (let i = 0; i < count; i++) {
        const ang = angle + (Math.random() - 0.5) * spread;
        const spd = speedMin + Math.random() * (speedMax - speedMin);
        const maxLife = 0.24 + Math.random() * 0.34;
        sim.particles.push({
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          size: (opts.sizeMin ?? 2.2) + Math.random() * ((opts.sizeMax ?? 5.4) - (opts.sizeMin ?? 2.2)),
          color: colors[i % colors.length],
          life: maxLife,
          maxLife,
          grav: opts.grav ?? 380,
          kind: i % 3 === 0 ? 'ink' : 'shard'
        });
      }
    };

    const spawnAfterimage = (
      url: string,
      x: number,
      y: number,
      h: number,
      sx: number,
      sy: number,
      tint: string
    ) => {
      sim.afterimages.push({
        url,
        x,
        y,
        h,
        sx,
        sy,
        alpha: 0.45,
        life: 0.2,
        maxLife: 0.2,
        tint
      });
    };

    const spawnSlash = (
      cx: number,
      cy: number,
      r: number,
      a0: number,
      a1: number,
      width: number,
      tilt: number,
      scaleY: number,
      color: string
    ) => {
      sim.slashes.push({
        cx,
        cy,
        r,
        a0,
        a1,
        width,
        color,
        edgeColor: '#f2ece1',
        life: 0.25,
        maxLife: 0.25,
        tilt,
        scaleY
      });
    };

    const spawnBolt = (x0: number, y0: number, x1: number, y1: number, jitter: number, segs: number) => {
      const pts: { x: number; y: number }[] = [{ x: x0, y: y0 }];
      for (let i = 1; i < segs; i++) {
        const t = i / segs;
        pts.push({
          x: x0 + (x1 - x0) * t + (Math.random() - 0.5) * jitter * 2,
          y: y0 + (y1 - y0) * t + (Math.random() - 0.5) * 10
        });
      }
      pts.push({ x: x1, y: y1 });
      sim.bolts.push({ pts, life: 0.27, maxLife: 0.27 });
    };

    const spawnRing = (
      x: number,
      y: number,
      maxR: number,
      color: string,
      width: number,
      maxLife: number,
      flatY: number
    ) => {
      sim.rings.push({ x, y, r: 8, maxR, color, width, life: maxLife, maxLife, flatY });
    };

    const spawnFloat = (
      text: string,
      x: number,
      y: number,
      opts: { size?: number; color?: string; stroke?: string; crit?: boolean; vy?: number; life?: number } = {}
    ) => {
      sim.floatTexts.push({
        text,
        x,
        y,
        vy: opts.vy ?? -56,
        size: opts.size ?? 26,
        color: opts.color ?? '#f4efe4',
        stroke: opts.stroke ?? '#5a0e16',
        life: opts.life ?? 0.85,
        maxLife: opts.life ?? 0.85,
        scale: opts.crit ? 1.85 : 1.32,
        crit: Boolean(opts.crit)
      });
    };

    const once = (anim: ActiveAnim, key: string, cond: boolean, fn: () => void) => {
      if (cond && !anim.triggered.has(key)) {
        anim.triggered.add(key);
        fn();
      }
    };

    const stepAnim = (dt: number) => {
      const anim = sim.activeAnim;
      if (!anim) {
        sim.spotlight += (0 - sim.spotlight) * Math.min(1, dt * 8);
        sim.camZoom += (1 - sim.camZoom) * Math.min(1, dt * 8);
        sim.spotSlots.clear();
        sim.spotBoss = false;
        return;
      }

      anim.elapsed += dt;
      const t = anim.elapsed;
      const { army: curArmy, enemyArt: curEnemy } = propsRef.current;

      if (anim.kind === 'unit_devourer' && anim.slotIndex >= 0) {
        const idx = anim.slotIndex;
        const slot = ALLY_SLOTS[idx];
        const u = curArmy[idx];
        const st = sim.actors[idx];
        if (!u || !st) {
          sim.activeAnim = null;
          return;
        }
        const h = getUnitDrawHeight(u);
        const reach = Math.max(40, BOSS_POS.x - 102 - slot.x);
        sim.spotSlots = new Set([idx]);
        sim.spotBoss = true;
        if (t < 0.1) {
          const e = t / 0.1;
          st.dx = -14 * e;
          st.dy = 3 * e;
          st.sx = 1 + 0.1 * e;
          st.sy = 1 - 0.13 * e;
          st.rot = -0.12 * e;
          sim.spotlight = 0.44 * e;
          sim.camZoom = 1 + 0.04 * e;
          sim.camFocusX = 420;
        } else if (t < 0.18) {
          const p = (t - 0.1) / 0.08;
          const e = p * p;
          st.attackPose = true;
          st.dx = -14 + (reach + 14) * e;
          st.dy = 3 - 14 * Math.sin(p * Math.PI);
          st.sx = 1.1;
          st.sy = 0.96;
          st.rot = 0.12 * e;
          once(anim, 'a1', p > 0.3, () =>
            spawnAfterimage(UNIT_ATTACK_ART_MAP[u.unitId], slot.x + st.dx, slot.y + st.dy, h, st.sx, st.sy, '#7c1922')
          );
          once(anim, 'a2', p > 0.72, () =>
            spawnAfterimage(UNIT_ATTACK_ART_MAP[u.unitId], slot.x + st.dx, slot.y + st.dy, h, st.sx, st.sy, '#b22c38')
          );
        } else if (t < anim.duration) {
          once(anim, 'hit', true, () => {
            sim.hitstop = 0.062;
            sim.shakeMag = Math.max(sim.shakeMag, 12);
            sim.shakeDirX = 1.2;
            sim.shakeDirY = 0.7;
            sim.flashAlpha = 0.42;
            sim.boss.hitFlash = 1;
            sim.boss.knockX = 18;
            spawnSlash(BOSS_POS.x - 22, 184, 110, -1.9, 0.95, 30, 0.3, 0.8, '#c43642');
            spawnSlash(BOSS_POS.x - 14, 180, 96, -1.6, 0.8, 16, 0.4, 0.7, '#e6e2d8');
            spawnSparks(BOSS_POS.x - 18, 184, 24, { angle: -0.25, spread: 1.5, speedMax: 350 });
            spawnRing(BOSS_POS.x - 18, 184, 78, '#c43642', 3.5, 0.32, 1);
          });
          const p = (t - 0.18) / (anim.duration - 0.18);
          const e = 1 - Math.pow(1 - p, 3);
          st.attackPose = p < 0.72;
          st.dx = reach * (1 - e);
          st.dy = 0;
          st.sx = 1.06 - 0.06 * e;
          st.sy = 0.96 + 0.04 * e;
          st.rot = 0.12 * (1 - e);
          sim.spotlight = 0.44 * (1 - e);
          sim.camZoom = 1.04 - 0.04 * e;
        } else {
          st.dx = 0;
          st.dy = 0;
          st.sx = 1;
          st.sy = 1;
          st.rot = 0;
          st.attackPose = false;
          sim.activeAnim = null;
        }
      } else if (anim.kind === 'unit_shield' && anim.slotIndex >= 0) {
        const idx = anim.slotIndex;
        const slot = ALLY_SLOTS[idx];
        const u = curArmy[idx];
        const st = sim.actors[idx];
        if (!u || !st) {
          sim.activeAnim = null;
          return;
        }
        const h = getUnitDrawHeight(u);
        const reach = Math.max(50, BOSS_POS.x - 122 - slot.x);
        sim.spotSlots = new Set([idx]);
        sim.spotBoss = true;
        if (t < 0.1) {
          const e = t / 0.1;
          st.dx = -12 * e;
          st.sx = 1.08;
          st.sy = 0.9;
          sim.spotlight = 0.36 * e;
        } else if (t < 0.19) {
          const p = (t - 0.1) / 0.09;
          st.attackPose = true;
          st.dx = -12 + (reach + 12) * (p * p);
          st.rot = 0.08;
          once(anim, 'sh1', p > 0.4, () =>
            spawnAfterimage(UNIT_ATTACK_ART_MAP[u.unitId], slot.x + st.dx, slot.y, h, 1.04, 0.96, '#4f6f8a')
          );
        } else if (t < anim.duration) {
          once(anim, 'shHit', true, () => {
            sim.hitstop = 0.055;
            sim.shakeMag = Math.max(sim.shakeMag, 10);
            sim.boss.hitFlash = 0.9;
            sim.boss.knockX = 14;
            sim.shieldFlash = 1;
            spawnRing(BOSS_POS.x - 44, 198, 86, '#83a7c4', 5, 0.3, 0.56);
            spawnRing(BOSS_POS.x - 52, 198, 56, '#e6e2d8', 2.5, 0.24, 0.5);
            spawnSparks(BOSS_POS.x - 46, 198, 20, {
              angle: 0,
              spread: 1.7,
              colors: ['#83a7c4', '#e6e2d8', '#4f6f8a'],
              speedMax: 300
            });
          });
          const p = (t - 0.19) / (anim.duration - 0.19);
          const e = 1 - Math.pow(1 - p, 3);
          st.attackPose = p < 0.72;
          st.dx = reach * (1 - e);
          st.sx = 1;
          st.sy = 1;
          st.rot = 0.08 * (1 - e);
          sim.spotlight = 0.36 * (1 - e);
        } else {
          st.dx = 0;
          st.sx = 1;
          st.sy = 1;
          st.rot = 0;
          st.attackPose = false;
          sim.activeAnim = null;
        }
      } else if (anim.kind === 'unit_ranger' && anim.slotIndex >= 0) {
        const idx = anim.slotIndex;
        const slot = ALLY_SLOTS[idx];
        const st = sim.actors[idx];
        if (!st) {
          sim.activeAnim = null;
          return;
        }
        sim.spotSlots = new Set([idx]);
        sim.spotBoss = true;
        if (t < 0.09) {
          const e = t / 0.09;
          st.dx = -9 * e;
          st.rot = -0.07 * e;
          sim.spotlight = 0.32 * e;
        } else {
          once(anim, 'ar1', t >= 0.09, () => {
            st.dx = -14;
            sim.arrows.push({
              x: slot.x + 28,
              y: slot.y - 68,
              vx: 1220,
              vy: -18,
              trail: [],
              targetX: BOSS_POS.x - 44,
              done: false,
              isLast: false
            });
          });
          once(anim, 'ar2', t >= 0.17, () => {
            sim.arrows.push({
              x: slot.x + 28,
              y: slot.y - 78,
              vx: 1280,
              vy: -6,
              trail: [],
              targetX: BOSS_POS.x - 32,
              done: false,
              isLast: false
            });
          });
          once(anim, 'ar3', t >= 0.25, () => {
            sim.arrows.push({
              x: slot.x + 28,
              y: slot.y - 58,
              vx: 1340,
              vy: -26,
              trail: [],
              targetX: BOSS_POS.x - 38,
              done: false,
              isLast: true
            });
          });
          const p = Math.min(1, (t - 0.09) / (anim.duration - 0.09));
          st.attackPose = p < 0.78;
          st.dx = -14 * (1 - p);
          st.rot = -0.05 * (1 - p);
          sim.spotlight = 0.32 * (1 - p);
          if (t >= anim.duration) {
            st.dx = 0;
            st.rot = 0;
            st.attackPose = false;
            sim.activeAnim = null;
          }
        }
      } else if (anim.kind === 'unit_mage' && anim.slotIndex >= 0) {
        const idx = anim.slotIndex;
        const st = sim.actors[idx];
        if (!st) {
          sim.activeAnim = null;
          return;
        }
        sim.spotSlots = new Set([idx]);
        sim.spotBoss = true;
        once(anim, 'rune', t >= 0.02, () => {
          sim.runeCircles.push({
            x: BOSS_POS.x - 2,
            y: FLOOR_Y - 6,
            rx: 88,
            ry: 21,
            life: 0.68,
            maxLife: 0.68,
            rot: 0
          });
        });
        if (t < 0.14) {
          const e = t / 0.14;
          st.dy = -9 * e;
          sim.spotlight = 0.5 * e;
          sim.camZoom = 1 + 0.03 * e;
          sim.camFocusX = 460;
        } else if (t < anim.duration) {
          once(anim, 'bolt1', true, () => {
            sim.hitstop = 0.065;
            sim.shakeMag = Math.max(sim.shakeMag, 13);
            sim.flashAlpha = 0.5;
            sim.boss.hitFlash = 1;
            sim.boss.knockX = 12;
            spawnBolt(BOSS_POS.x - 4, 0, BOSS_POS.x - 2, 248, 28, 9);
            spawnBolt(BOSS_POS.x - 26, 0, BOSS_POS.x - 16, 224, 20, 7);
            spawnRing(BOSS_POS.x, FLOOR_Y - 8, 120, '#e6e2d8', 3.5, 0.34, 0.3);
            spawnSparks(BOSS_POS.x, 212, 26, {
              angle: -Math.PI / 2,
              spread: 2.2,
              grav: -60,
              colors: ['#e6e2d8', '#c43642', '#9fb3c4'],
              speedMax: 260
            });
          });
          once(anim, 'bolt2', t >= 0.24, () => {
            spawnBolt(BOSS_POS.x + 18, 0, BOSS_POS.x + 8, 242, 22, 8);
          });
          const p = (t - 0.14) / (anim.duration - 0.14);
          st.attackPose = p < 0.78;
          st.dy = -9 * (1 - p);
          sim.spotlight = 0.5 * (1 - p);
          sim.camZoom = 1.03 - 0.03 * p;
        } else {
          st.dy = 0;
          st.attackPose = false;
          sim.activeAnim = null;
        }
      } else if (anim.kind === 'unit_banner' && anim.slotIndex >= 0) {
        const idx = anim.slotIndex;
        const slot = ALLY_SLOTS[idx];
        const st = sim.actors[idx];
        if (!st) {
          sim.activeAnim = null;
          return;
        }
        sim.spotSlots = new Set([0, 1, 2, 3, 4]);
        sim.spotBoss = false;
        if (t < 0.1) {
          st.dy = -14 * (t / 0.1);
          sim.spotlight = 0.34 * (t / 0.1);
        } else if (t < anim.duration) {
          once(anim, 'cry', true, () => {
            sim.shakeMag = Math.max(sim.shakeMag, 6);
            spawnRing(slot.x, slot.y - 54, 170, '#c43642', 4.5, 0.44, 0.65);
            spawnRing(slot.x, slot.y - 54, 112, '#b59a5b', 3, 0.38, 0.65);
            curArmy.forEach((au, ai) => {
              if (!au) return;
              sim.actors[ai].buffGlow = 1;
              spawnSparks(ALLY_SLOTS[ai].x, ALLY_SLOTS[ai].y - 36, 8, {
                angle: -Math.PI / 2,
                spread: 0.9,
                grav: -100,
                speedMin: 40,
                speedMax: 120,
                colors: ['#b59a5b', '#c43642', '#e6e2d8'],
                sizeMax: 3.8
              });
            });
          });
          const p = (t - 0.1) / (anim.duration - 0.1);
          st.attackPose = p < 0.78;
          st.dy = -14 * (1 - p);
          sim.spotlight = 0.34 * (1 - p);
        } else {
          st.dy = 0;
          st.attackPose = false;
          sim.activeAnim = null;
        }
      } else if (anim.kind === 'combo') {
        sim.spotSlots = new Set([0, 1, 2, 3, 4]);
        sim.spotBoss = true;
        sim.spotlight = t < 0.42 ? 0.64 : 0.64 * Math.max(0, 1 - (t - 0.42) / 0.3);
        if (t < 0.2) {
          const e = t / 0.2;
          sim.camZoom = 1 + 0.08 * e;
          sim.camFocusX = 468;
          sim.actors.forEach((a) => {
            a.dx = 14 * e;
            a.attackPose = t >= 0.06;
          });
        }
        once(anim, 'c1', t >= 0.08, () => {
          sim.shakeMag = Math.max(sim.shakeMag, 9);
          sim.boss.hitFlash = 0.75;
          sim.boss.knockX = 10;
          spawnSlash(BOSS_POS.x - 24, 182, 102, -2.0, 0.85, 22, -0.45, 0.75, '#e6e2d8');
          spawnSparks(BOSS_POS.x - 24, 182, 16, { colors: ['#e6e2d8', '#c43642'] });
        });
        once(anim, 'c2', t >= 0.18, () => {
          sim.shakeMag = Math.max(sim.shakeMag, 11);
          sim.boss.hitFlash = 0.9;
          sim.boss.knockX = 14;
          spawnSlash(BOSS_POS.x - 6, 170, 116, -0.7, 2.0, 26, 0.35, 0.7, '#c43642');
          spawnBolt(BOSS_POS.x - 2, 0, BOSS_POS.x - 4, 234, 24, 8);
          spawnSparks(BOSS_POS.x - 10, 176, 20, { colors: ['#e6e2d8', '#c43642', '#b59a5b'] });
        });
        once(anim, 'c3', t >= 0.28, () => {
          sim.hitstop = 0.085;
          sim.shakeMag = Math.max(sim.shakeMag, 18);
          sim.shakeDirX = 1.2;
          sim.flashAlpha = 0.68;
          sim.boss.hitFlash = 1;
          sim.boss.knockX = 26;
          spawnSlash(BOSS_POS.x - 12, 186, 144, -2.2, 1.0, 40, 0.14, 0.8, '#c43642');
          spawnSlash(BOSS_POS.x - 12, 182, 130, 0.8, -2.1, 18, -0.25, 0.75, '#f2ece1');
          spawnRing(BOSS_POS.x - 12, 182, 144, '#e6e2d8', 4.5, 0.42, 0.88);
          spawnRing(BOSS_POS.x - 12, 182, 108, '#c43642', 3.5, 0.35, 0.7);
          spawnSparks(BOSS_POS.x - 12, 182, 36, { speedMin: 120, speedMax: 410, sizeMax: 6.5 });
          spawnFloat(`-${anim.dmgValue.toLocaleString()}!`, BOSS_POS.x - 46, 114, {
            size: 33,
            crit: true,
            color: '#fff8eb',
            stroke: '#6c1018',
            life: 0.95
          });
        });
        if (t >= 0.3) {
          const p = Math.min(1, (t - 0.3) / (anim.duration - 0.3));
          sim.camZoom = 1.08 - 0.08 * p;
          sim.actors.forEach((a) => {
            a.dx = 14 * (1 - p);
            a.attackPose = p < 0.72;
          });
        }
        if (t >= anim.duration) {
          sim.actors.forEach((a) => {
            a.dx = 0;
            a.attackPose = false;
          });
          sim.activeAnim = null;
        }
      } else if (anim.kind === 'enemy_block' || anim.kind === 'enemy_hit') {
        const isBlock = anim.kind === 'enemy_block';
        sim.spotBoss = true;
        sim.spotSlots = new Set([0, 1, 2, 3, 4]);
        const bossH = getEnemyDrawHeight(curEnemy);
        if (t < 0.14) {
          const e = t / 0.14;
          sim.boss.dx = 14 * e;
          sim.spotlight = 0.38 * e;
        } else if (t < 0.24) {
          const p = (t - 0.14) / 0.1;
          sim.boss.dx = 14 - 165 * (p * p);
          once(anim, 'bImg', p > 0.45, () =>
            spawnAfterimage(curEnemy.url, BOSS_POS.x + sim.boss.dx, BOSS_POS.y, bossH, 1, 1, '#5a141c')
          );
        } else if (t < anim.duration) {
          once(anim, 'bHit', true, () => {
            sim.hitstop = 0.07;
            sim.shakeMag = Math.max(sim.shakeMag, isBlock ? 11 : 14);
            sim.shakeDirX = -1.2;
            sim.flashAlpha = 0.38;
            if (isBlock) {
              sim.shieldFlash = 1;
              spawnRing(338, 198, 92, '#83a7c4', 4.5, 0.34, 1);
              spawnSparks(338, 198, 24, {
                angle: Math.PI,
                spread: 1.7,
                colors: ['#83a7c4', '#e6e2d8', '#4f6f8a'],
                speedMax: 330
              });
              spawnFloat('🛡 完全格挡', 292, 126, {
                size: 22,
                color: '#a6c9e6',
                stroke: '#102030',
                crit: false
              });
            } else {
              sim.actors.forEach((a) => {
                a.hitFlash = 1;
              });
              spawnSlash(214, 198, 94, 1.3, 4.1, 26, -0.25, 0.78, '#c43642');
              spawnSparks(214, 198, 24, {
                angle: Math.PI,
                spread: 1.8,
                colors: ['#c43642', '#e6e2d8', '#4a0d14'],
                speedMax: 320
              });
              if (anim.dmgValue > 0) {
                spawnFloat(`-${anim.dmgValue}`, 178, 126, {
                  size: 28,
                  color: '#f2b8bd',
                  stroke: '#5a0e16',
                  crit: true
                });
              }
            }
          });
          const p = (t - 0.24) / (anim.duration - 0.24);
          const e = 1 - Math.pow(1 - p, 3);
          sim.boss.dx = -151 * (1 - e);
          sim.spotlight = 0.38 * (1 - e);
        } else {
          sim.boss.dx = 0;
          sim.activeAnim = null;
        }
      } else {
        sim.activeAnim = null;
      }
    };

    const drawUnit = (
      url: string,
      x: number,
      bottomY: number,
      targetH: number,
      opts: {
        sx?: number;
        sy?: number;
        rot?: number;
        alpha?: number;
        tint?: string;
        hitFlash?: number;
        buffGlow?: number;
        promoted?: boolean;
        bossAura?: boolean;
        label?: string;
      } = {}
    ) => {
      const img = getCachedImage(url);
      if (!img.complete || img.naturalWidth === 0) return;
      const aspect = img.naturalWidth / img.naturalHeight;
      const drawH = targetH;
      const drawW = drawH * aspect;

      ctx.save();
      ctx.translate(x, bottomY);

      // 接地阴影
      ctx.fillStyle = 'rgba(0,0,0,0.7)';
      ctx.beginPath();
      ctx.ellipse(0, 2, drawW * 0.36, 5.5, 0, 0, Math.PI * 2);
      ctx.fill();

      // Boss / 精英克制暗红威压底圈（兼容老 Safari）
      if (opts.bossAura) {
        const g = ctx.createRadialGradient(0, -10, 8, 0, -10, drawW * 0.52);
        g.addColorStop(0, 'rgba(166, 38, 50, 0.32)');
        g.addColorStop(1, 'rgba(166, 38, 50, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.ellipse(0, -2, drawW * 0.54, 18, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      // 转职 / 战吼地面光环
      if (opts.promoted || (opts.buffGlow && opts.buffGlow > 0)) {
        const glowAlpha = opts.buffGlow && opts.buffGlow > 0 ? Math.max(0.45, opts.buffGlow * 0.85) : 0.52;
        ctx.strokeStyle = `rgba(181,154,91,${glowAlpha})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(0, 1, drawW * 0.42, 8.5, 0, 0, Math.PI * 2);
        ctx.stroke();
      }

      ctx.rotate(opts.rot ?? 0);
      ctx.scale(opts.sx ?? 1, opts.sy ?? 1);
      ctx.globalAlpha = opts.alpha ?? 1;

      if (opts.tint) {
        ctx.filter = 'brightness(0.45) sepia(1) hue-rotate(-38deg) saturate(3)';
      } else if (opts.hitFlash && opts.hitFlash > 0.08) {
        ctx.filter = `brightness(${1 + opts.hitFlash * 1.45}) contrast(1.1)`;
      }

      ctx.drawImage(img, -drawW / 2, -drawH, drawW, drawH);

      // 等级随身暗石角标
      if (opts.label) {
        ctx.filter = 'none';
        ctx.font = '800 11px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
        const tw = ctx.measureText(opts.label).width;
        const bx = drawW * 0.22 - tw * 0.5;
        const by = -drawH + 2;
        ctx.fillStyle = 'rgba(10,12,16,0.9)';
        ctx.fillRect(bx - 3, by - 9, tw + 6, 13);
        ctx.strokeStyle = opts.promoted ? '#b59a5b' : '#4a5262';
        ctx.lineWidth = 1;
        ctx.strokeRect(bx - 3, by - 9, tw + 6, 13);
        ctx.fillStyle = opts.promoted ? '#d4b872' : '#e6e2d8';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(opts.label, bx + tw * 0.5, by - 2.2);
      }

      ctx.restore();
    };

    const drawCrescentSlash = (sl: CrescentSlash) => {
      const p = 1 - sl.life / sl.maxLife;
      const alpha = Math.pow(1 - p, 1.35);
      ctx.save();
      ctx.translate(sl.cx, sl.cy);
      ctx.rotate(sl.tilt);
      ctx.scale(1 + p * 0.14, sl.scaleY * (1 + p * 0.08));

      const outerR = sl.r;
      const innerR = Math.max(8, sl.r - sl.width * (1 - p * 0.55));
      const steps = 18;
      ctx.beginPath();
      for (let i = 0; i <= steps; i++) {
        const u = i / steps;
        const a = sl.a0 + (sl.a1 - sl.a0) * u;
        const px = Math.cos(a) * outerR;
        const py = Math.sin(a) * outerR;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      for (let i = steps; i >= 0; i--) {
        const u = i / steps;
        const a = sl.a0 + (sl.a1 - sl.a0) * u;
        const taper = Math.sin(u * Math.PI);
        const ri = outerR - (outerR - innerR) * Math.pow(taper, 0.72);
        ctx.lineTo(Math.cos(a) * ri, Math.sin(a) * ri);
      }
      ctx.closePath();

      ctx.shadowColor = sl.color;
      ctx.shadowBlur = 16;
      ctx.fillStyle = sl.color;
      ctx.globalAlpha = alpha * 0.92;
      ctx.fill();

      ctx.shadowBlur = 0;
      ctx.strokeStyle = sl.edgeColor;
      ctx.lineWidth = Math.max(1.2, 3 * (1 - p));
      ctx.globalAlpha = alpha * 0.95;
      ctx.stroke();
      ctx.restore();
    };

    const drawShieldWall = (curShield: number) => {
      if (curShield <= 0 && sim.shieldFlash <= 0.04) return;
      const x = 350;
      const y = 200;
      const flash = sim.shieldFlash;
      ctx.save();
      ctx.globalAlpha = Math.min(1, (curShield > 0 ? 0.76 : 0) + flash * 0.5);

      const grad = ctx.createLinearGradient(x - 16, y - 62, x + 16, y + 62);
      grad.addColorStop(0, `rgba(131,167,196,${0.12 + flash * 0.3})`);
      grad.addColorStop(0.5, `rgba(131,167,196,${0.5 + flash * 0.4})`);
      grad.addColorStop(1, `rgba(79,111,138,${0.14 + flash * 0.25})`);

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(x - 7, y - 64);
      ctx.lineTo(x + 11, y - 46);
      ctx.lineTo(x + 15, y + 50);
      ctx.lineTo(x - 7, y + 66);
      ctx.lineTo(x - 13, y - 4);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = flash > 0.3 ? '#f4efe4' : '#83a7c4';
      ctx.lineWidth = 2 + flash * 2;
      ctx.stroke();

      ctx.strokeStyle = `rgba(230,226,216,${0.28 + flash * 0.35})`;
      ctx.lineWidth = 1;
      for (const hy of [y - 26, y + 2, y + 30]) {
        ctx.beginPath();
        for (let i = 0; i < 6; i++) {
          const a = (Math.PI / 3) * i;
          const hx = x + 1 + Math.cos(a) * 9.5;
          const hy2 = hy + Math.sin(a) * 9.5;
          if (i === 0) ctx.moveTo(hx, hy2);
          else ctx.lineTo(hx, hy2);
        }
        ctx.closePath();
        ctx.stroke();
      }

      if (curShield > 0) {
        ctx.font = '800 12px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#9ec4e2';
        ctx.strokeStyle = '#080a0e';
        ctx.lineWidth = 3;
        const txt = `🛡${curShield}`;
        ctx.strokeText(txt, x, y - 74);
        ctx.fillText(txt, x, y - 74);
      }
      ctx.restore();
    };

    const tick = (ts: number) => {
      if (!lastTs) lastTs = ts;
      const dt = Math.min((ts - lastTs) / 1000, 0.05);
      lastTs = ts;

      sim.time += dt;
      const { army: curArmy, shield: curShield, enemyHp: curEnemyHp, enemyArt: curEnemy } = propsRef.current;

      // 飘浮灰烬始终运转
      for (const a of sim.ambientAsh) {
        a.x += a.vx * dt;
        a.y += a.vy * dt;
        if (a.y < -8) {
          a.y = LOGICAL_H + 8;
          a.x = Math.random() * LOGICAL_W;
        }
        if (a.x < -8) a.x = LOGICAL_W + 8;
      }

      // 顿帧冻结：只让震屏保持张力
      if (sim.hitstop > 0) {
        sim.hitstop = Math.max(0, sim.hitstop - dt);
      } else {
        // 全局衰减
        sim.shakeMag *= Math.pow(0.001, dt);
        sim.flashAlpha *= Math.pow(0.0002, dt);
        sim.shieldFlash *= Math.pow(0.001, dt);
        sim.boss.hitFlash *= Math.pow(0.0008, dt);
        sim.boss.knockX += (0 - sim.boss.knockX) * Math.min(1, dt * 12);
        sim.enemyKoAlpha += ((curEnemyHp <= 0 ? 1 : 0) - sim.enemyKoAlpha) * Math.min(1, dt * 6);

        sim.actors.forEach((a) => {
          a.hitFlash *= Math.pow(0.0008, dt);
          a.buffGlow = Math.max(0, a.buffGlow - dt * 1.45);
        });

        stepAnim(dt);

        // 箭矢推进与命中
        for (const ar of sim.arrows) {
          if (ar.done) continue;
          ar.trail.push({ x: ar.x, y: ar.y });
          if (ar.trail.length > 7) ar.trail.shift();
          ar.x += ar.vx * dt;
          ar.y += ar.vy * dt;
          if (ar.x >= ar.targetX) {
            ar.done = true;
            sim.boss.hitFlash = 0.85;
            sim.boss.knockX = 11;
            sim.shakeMag = Math.max(sim.shakeMag, 6.5);
            spawnSparks(ar.targetX, ar.y, 12, {
              angle: Math.PI,
              spread: 1.4,
              colors: ['#c43642', '#e6e2d8', '#301418'],
              speedMax: 240
            });
            if (ar.isLast) {
              sim.hitstop = Math.max(sim.hitstop, 0.045);
            }
          }
        }
        sim.arrows = sim.arrows.filter((a) => !a.done);

        sim.afterimages.forEach((o) => {
          o.life -= dt;
          o.alpha = 0.45 * Math.max(0, o.life / o.maxLife);
        });
        sim.afterimages = sim.afterimages.filter((o) => o.life > 0);

        sim.slashes.forEach((o) => {
          o.life -= dt;
        });
        sim.slashes = sim.slashes.filter((o) => o.life > 0);

        sim.bolts.forEach((o) => {
          o.life -= dt;
        });
        sim.bolts = sim.bolts.filter((o) => o.life > 0);

        sim.runeCircles.forEach((o) => {
          o.life -= dt;
          o.rot += dt * 1.5;
        });
        sim.runeCircles = sim.runeCircles.filter((o) => o.life > 0);

        sim.rings.forEach((o) => {
          o.life -= dt;
          const p = 1 - o.life / o.maxLife;
          o.r = 8 + (o.maxR - 8) * (1 - Math.pow(1 - p, 2.6));
        });
        sim.rings = sim.rings.filter((o) => o.life > 0);

        sim.particles.forEach((pt) => {
          pt.life -= dt;
          pt.x += pt.vx * dt;
          pt.y += pt.vy * dt;
          pt.vy += pt.grav * dt;
          pt.vx *= 0.96;
        });
        sim.particles = sim.particles.filter((pt) => pt.life > 0);

        sim.floatTexts.forEach((ft) => {
          ft.life -= dt;
          ft.y += ft.vy * dt;
          ft.vy *= 0.9;
          ft.scale += (1 - ft.scale) * Math.min(1, dt * 15);
        });
        sim.floatTexts = sim.floatTexts.filter((ft) => ft.life > 0);
      }

      // ===== 开始渲染 =====
      ctx.save();
      ctx.clearRect(0, 0, LOGICAL_W, LOGICAL_H);

      const sx = (Math.random() - 0.5) * sim.shakeMag * sim.shakeDirX * 1.35;
      const sy = (Math.random() - 0.5) * sim.shakeMag * sim.shakeDirY * 1.35;
      ctx.translate(LOGICAL_W * 0.5 + sx, LOGICAL_H * 0.5 + sy);
      ctx.scale(sim.camZoom, sim.camZoom);
      ctx.translate(
        -sim.camFocusX + (sim.camFocusX - LOGICAL_W * 0.5) * (1 / sim.camZoom),
        -sim.camFocusY + (sim.camFocusY - LOGICAL_H * 0.5) * (1 / sim.camZoom)
      );

      // 1. 哥特大厅背景
      const bgImg = getCachedImage(ARENA_BG_URL);
      if (bgImg.complete && bgImg.naturalWidth > 0) {
        ctx.drawImage(bgImg, 0, 0, LOGICAL_W, LOGICAL_H);
      } else {
        ctx.fillStyle = '#0c0e13';
        ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);
      }

      // 顶部/底部暗角，确保顶部双血条 HUD 清晰
      const vig = ctx.createLinearGradient(0, 0, 0, LOGICAL_H);
      vig.addColorStop(0, 'rgba(6,7,10,0.82)');
      vig.addColorStop(0.32, 'rgba(6,7,10,0.08)');
      vig.addColorStop(0.75, 'rgba(6,7,10,0.08)');
      vig.addColorStop(1, 'rgba(8,9,12,0.74)');
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);

      // 2. 地面透视法阵
      for (const rc of sim.runeCircles) {
        const p = 1 - rc.life / rc.maxLife;
        const a = Math.sin(Math.min(1, p * 4) * Math.PI * 0.5) * (1 - p * 0.85);
        ctx.save();
        ctx.translate(rc.x, rc.y);
        ctx.scale(1, rc.ry / rc.rx);
        ctx.rotate(rc.rot);
        ctx.globalAlpha = a;
        ctx.strokeStyle = '#c43642';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, 0, rc.rx, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = '#e6e2d8';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(0, 0, rc.rx * 0.78, 0, Math.PI * 2);
        ctx.stroke();
        for (let k = 0; k < 2; k++) {
          ctx.beginPath();
          for (let i = 0; i < 3; i++) {
            const ang = (k * Math.PI) / 3 + i * ((Math.PI * 2) / 3);
            const px = Math.cos(ang) * rc.rx * 0.78;
            const py = Math.sin(ang) * rc.rx * 0.78;
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.closePath();
          ctx.stroke();
        }
        ctx.restore();
      }

      // 3. 压暗聚光层
      if (sim.spotlight > 0.01) {
        ctx.fillStyle = `rgba(4,5,8,${sim.spotlight})`;
        ctx.fillRect(-40, -40, LOGICAL_W + 80, LOGICAL_H + 80);
      }

      // 4. 非聚光友军
      curArmy.forEach((u, idx) => {
        if (!u || sim.spotSlots.has(idx)) return;
        const slot = ALLY_SLOTS[idx];
        const st = sim.actors[idx];
        const bob = Math.sin(sim.time * 2.4 + slot.phase) * 1.8;
        const unitUrl = st.attackPose ? UNIT_ATTACK_ART_MAP[u.unitId] : UNIT_ART_MAP[u.unitId];
        drawUnit(unitUrl, slot.x + st.dx, slot.y + st.dy + bob, getUnitDrawHeight(u), {
          sx: st.sx,
          sy: st.sy,
          rot: st.rot,
          hitFlash: st.hitFlash,
          buffGlow: st.buffGlow,
          promoted: u.promotionId !== null,
          label: `${u.promotionId ? '★' : ''}L${u.level}`
        });
      });

      // 5. 残影
      for (const af of sim.afterimages) {
        drawUnit(af.url, af.x, af.y, af.h, {
          sx: af.sx,
          sy: af.sy,
          alpha: af.alpha,
          tint: af.tint
        });
      }

      // 6. 聚光焦点友军
      curArmy.forEach((u, idx) => {
        if (!u || !sim.spotSlots.has(idx)) return;
        const slot = ALLY_SLOTS[idx];
        const st = sim.actors[idx];
        const bob = Math.sin(sim.time * 2.4 + slot.phase) * 1.8;
        const unitUrl = st.attackPose ? UNIT_ATTACK_ART_MAP[u.unitId] : UNIT_ART_MAP[u.unitId];
        drawUnit(unitUrl, slot.x + st.dx, slot.y + st.dy + bob, getUnitDrawHeight(u), {
          sx: st.sx,
          sy: st.sy,
          rot: st.rot,
          hitFlash: st.hitFlash,
          buffGlow: st.buffGlow,
          promoted: u.promotionId !== null,
          label: `${u.promotionId ? '★' : ''}L${u.level}`
        });
      });

      // 7. 六边形冷铁符文盾墙
      drawShieldWall(curShield);

      // 8. 敌方立绘（原画朝左，禁止翻转）
      const isBossTint =
        curEnemy.variantClass === 'enemy-var-warden' ||
        curEnemy.variantClass === 'enemy-var-abyss' ||
        curEnemy.variantClass === 'enemy-var-colossus';
      const bossBob = curEnemyHp <= 0 ? 0 : Math.sin(sim.time * 1.8) * 2.2;
      const koDrop = sim.enemyKoAlpha * 14;
      const koScale = 1 - sim.enemyKoAlpha * 0.14;
      drawUnit(
        curEnemy.url,
        BOSS_POS.x + sim.boss.dx + sim.boss.knockX,
        BOSS_POS.y + sim.boss.dy + bossBob + koDrop,
        getEnemyDrawHeight(curEnemy),
        {
          sx: koScale,
          sy: koScale,
          alpha: 1 - sim.enemyKoAlpha * 0.78,
          hitFlash: sim.boss.hitFlash,
          bossAura: isBossTint && curEnemyHp > 0
        }
      );

      // 9. 冲击环
      for (const r of sim.rings) {
        const p = 1 - r.life / r.maxLife;
        ctx.save();
        ctx.translate(r.x, r.y);
        ctx.scale(1, r.flatY);
        ctx.strokeStyle = r.color;
        ctx.globalAlpha = Math.pow(1 - p, 1.3);
        ctx.lineWidth = r.width * (1 - p * 0.5);
        ctx.beginPath();
        ctx.arc(0, 0, r.r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // 10. 黑羽猩红箭矢与尾迹
      for (const ar of sim.arrows) {
        ctx.save();
        if (ar.trail.length > 1) {
          const grad = ctx.createLinearGradient(ar.trail[0].x, ar.trail[0].y, ar.x, ar.y);
          grad.addColorStop(0, 'rgba(196,54,66,0)');
          grad.addColorStop(0.6, 'rgba(196,54,66,0.55)');
          grad.addColorStop(1, 'rgba(230,226,216,0.95)');
          ctx.strokeStyle = grad;
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.moveTo(ar.trail[0].x, ar.trail[0].y);
          for (const tp of ar.trail) ctx.lineTo(tp.x, tp.y);
          ctx.lineTo(ar.x, ar.y);
          ctx.stroke();
        }
        ctx.strokeStyle = '#e6e2d8';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(ar.x - 36, ar.y + 1);
        ctx.lineTo(ar.x, ar.y);
        ctx.stroke();
        ctx.fillStyle = '#c43642';
        ctx.beginPath();
        ctx.moveTo(ar.x + 8, ar.y);
        ctx.lineTo(ar.x - 5, ar.y - 4.5);
        ctx.lineTo(ar.x - 5, ar.y + 4.5);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      // 11. 锯齿苍白骨雷
      for (const b of sim.bolts) {
        const a = b.life / b.maxLife;
        ctx.save();
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        b.pts.forEach((pt, i) => (i === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y)));
        ctx.strokeStyle = `rgba(196,54,66,${a * 0.9})`;
        ctx.lineWidth = 13 * a;
        ctx.shadowColor = '#c43642';
        ctx.shadowBlur = 16;
        ctx.stroke();
        ctx.shadowBlur = 0;
        ctx.strokeStyle = `rgba(247,243,235,${a})`;
        ctx.lineWidth = 4 * a;
        ctx.stroke();
        ctx.restore();
      }

      // 12. 弯月墨水刀光
      for (const sl of sim.slashes) {
        drawCrescentSlash(sl);
      }

      // 13. 墨点与碎屑粒子
      for (const pt of sim.particles) {
        const a = Math.max(0, pt.life / pt.maxLife);
        ctx.save();
        ctx.globalAlpha = a;
        ctx.fillStyle = pt.color;
        if (pt.kind === 'shard') {
          const ang = Math.atan2(pt.vy, pt.vx);
          ctx.translate(pt.x, pt.y);
          ctx.rotate(ang);
          ctx.fillRect(-pt.size * 1.4, -pt.size * 0.35, pt.size * 2.8, pt.size * 0.7);
        } else {
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, pt.size * 0.65, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // 14. 氛围飘浮灰烬
      for (const a of sim.ambientAsh) {
        ctx.fillStyle = `rgba(218,210,196,${a.a})`;
        ctx.beginPath();
        ctx.arc(a.x, a.y, a.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // 15. 命中瞬间极短冷白闪光
      if (sim.flashAlpha > 0.02) {
        ctx.fillStyle = `rgba(240,235,224,${sim.flashAlpha * 0.32})`;
        ctx.fillRect(-40, -40, LOGICAL_W + 80, LOGICAL_H + 80);
      }

      // 16. 弹跳大字
      for (const ft of sim.floatTexts) {
        const a = Math.min(1, (ft.life / ft.maxLife) * 2.2);
        ctx.save();
        ctx.translate(ft.x, ft.y);
        ctx.scale(ft.scale, ft.scale);
        ctx.globalAlpha = a;
        ctx.font = `900 ${ft.size}px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.lineWidth = ft.crit ? 6 : 4;
        ctx.strokeStyle = ft.stroke;
        ctx.strokeText(ft.text, 0, 0);
        ctx.fillStyle = ft.color;
        ctx.fillText(ft.text, 0, 0);
        ctx.restore();
      }

      ctx.restore();
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="stage-canvas"
      aria-label="战斗舞台演出"
    />
  );
};
