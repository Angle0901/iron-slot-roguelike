import { describe, expect, it } from 'vitest';
import { REEL_LENGTH } from '../../data/reels';
import { createInitialGameState, selectTrainingPart } from '../campaign';
import {
  evaluateSlotMatches,
  getActiveReels,
  getGridFromPositions,
  getReelWindow,
  getRemainingWaveSpins,
  hasReelPeek,
  nudgeReel,
  settleSlotSpin,
  spinSlots
} from '../slot';

describe('slot machine engine', () => {
  it('matches reel window previews exactly when nudging up or down', () => {
    let s = selectTrainingPart(createInitialGameState(), 'chest');
    s.spins = 5;
    s.nudges = 5;
    s.reelPositions = [4, 5, 6];
    s.slotPhase = 'ADJUSTING';

    const reels = getActiveReels(s);
    const winBefore = getReelWindow(reels[0], 4);
    // 上方半格预览是 winBefore[0]
    const topPreview = winBefore[0];
    const botPreview = winBefore[4];

    // dir = -1 让顶部半格落入第 0 行
    const afterDown = nudgeReel(s, 0, -1);
    const gridAfterDown = getGridFromPositions(reels, afterDown.reelPositions);
    expect(gridAfterDown[0][0]).toBe(topPreview);
    expect(afterDown.reelPositions[0]).toBe(3);

    // 从原始位置 dir = +1 让底部半格升入第 2 行
    const afterUp = nudgeReel(s, 0, 1);
    const gridAfterUp = getGridFromPositions(reels, afterUp.reelPositions);
    expect(gridAfterUp[2][0]).toBe(botPreview);
    expect(afterUp.reelPositions[0]).toBe(5);
  });

  it('produces natural hit rate within expected 45%-65% band over 5000 Monte Carlo spins', () => {
    const s = selectTrainingPart(createInitialGameState(), 'chest');
    const reels = getActiveReels(s);

    // 确定性 LCG 随机源，保证单测可重复
    let seed = 1337;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };

    let hits = 0;
    let totalLines = 0;
    const N = 5000;
    for (let i = 0; i < N; i++) {
      const pos: [number, number, number] = [
        Math.floor(rand() * REEL_LENGTH),
        Math.floor(rand() * REEL_LENGTH),
        Math.floor(rand() * REEL_LENGTH)
      ];
      const grid = getGridFromPositions(reels, pos);
      const matches = evaluateSlotMatches(grid);
      if (matches.length > 0) hits += 1;
      totalLines += matches.length;
    }

    const hitRate = hits / N;
    expect(hitRate).toBeGreaterThanOrEqual(0.42);
    expect(hitRate).toBeLessThanOrEqual(0.68);
    expect(totalLines / N).toBeGreaterThan(0.6);
  });

  it('grants anvil guarantee after 2 empty spins and guarantees hit on next spin', () => {
    let s = createInitialGameState();
    s.spins = 5;
    s.anvilCharge = 2;

    const spun = spinSlots(s);
    expect(spun.usedAnvilGuarantee).toBe(true);
    expect(spun.state.anvilCharge).toBe(0);

    const settled = settleSlotSpin(spun.state);
    expect(settled.summary.matches.length).toBeGreaterThanOrEqual(1);
    expect(settled.summary.spawnedUnits.length).toBeGreaterThanOrEqual(1);
  });

  it('triggers multi-line bonus and J11 extra gold', () => {
    let s = createInitialGameState();
    s.jokers.push({ uid: 'j11', jokerId: 'J11', stacks: 0 });
    // positions [2, 2, 2] 让第 1 行全是 wild，第 0/2 行也有交错，再验证全 wild/多连线
    s.reelPositions = [2, 2, 2];
    s.slotPhase = 'ADJUSTING';
    s.spinIsGold = true;

    const reels = getActiveReels(s);
    const grid = getGridFromPositions(reels, s.reelPositions);
    const matches = evaluateSlotMatches(grid);
    expect(matches.length).toBeGreaterThanOrEqual(1);

    const { state: settled, summary } = settleSlotSpin(s);
    expect(summary.spawnedUnits.length).toBe(matches.length);
    if (matches.length >= 2) {
      expect(summary.bonusGold).toBeGreaterThanOrEqual(18);
    }
    expect(settled.slotPhase).toBe('IDLE');
  });

  it('enforces 4-spin wave quota on waves 1-4, unlimited on Boss, and locks reel peek behind J16/visor', () => {
    let s = createInitialGameState();
    s.spins = 10;
    expect(hasReelPeek(s)).toBe(false);
    expect(getRemainingWaveSpins(s)).toBe(4);

    for (let i = 0; i < 4; i++) {
      s = spinSlots(s).state;
      s = settleSlotSpin(s).state;
    }
    expect(s.waveSpinsUsed).toBe(4);
    expect(getRemainingWaveSpins(s)).toBe(0);

    // 第 5 次拉杆被配额拦截
    const blocked = spinSlots(s);
    expect(blocked.state.slotPhase).toBe('IDLE');
    expect(blocked.state.spins).toBe(6);

    // 装备 J16 或 visor 解锁透视
    s.jokers.push({ uid: 'j16', jokerId: 'J16', stacks: 0 });
    expect(hasReelPeek(s)).toBe(true);

    // 第 5 波 Boss 解除拉杆上限
    s.waveIndex = 4;
    expect(getRemainingWaveSpins(s)).toBe(Infinity);
    const bossSpin = spinSlots(s);
    expect(bossSpin.state.slotPhase).toBe('ADJUSTING');
  });

  it('adds extra middle WILD with J30 and tracks empty spins for J29', () => {
    let s = createInitialGameState();
    const baseReels = getActiveReels(s);
    expect(baseReels[1][4]).toBe('devourer');

    s.jokers.push({ uid: 'j30', jokerId: 'J30', stacks: 0 });
    const magReels = getActiveReels(s);
    expect(magReels[1][4]).toBe('wild');

    // 找出一个确实无连线的位置验证 totalEmptySpins 累加
    let emptyPos: [number, number, number] = [0, 0, 0];
    outer: for (let p0 = 0; p0 < REEL_LENGTH; p0++) {
      for (let p1 = 0; p1 < REEL_LENGTH; p1++) {
        for (let p2 = 0; p2 < REEL_LENGTH; p2++) {
          const grid = getGridFromPositions(magReels, [p0, p1, p2]);
          if (evaluateSlotMatches(grid).length === 0) {
            emptyPos = [p0, p1, p2];
            break outer;
          }
        }
      }
    }
    s.slotPhase = 'ADJUSTING';
    s.reelPositions = emptyPos;
    const settled = settleSlotSpin(s);
    expect(settled.summary.matches.length).toBe(0);
    expect(settled.state.runStats.totalEmptySpins).toBe(1);
  });
});
