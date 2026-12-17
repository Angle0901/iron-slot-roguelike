import { FACTION_BLESSINGS } from '../data/actions';
import {
  BASE_REEL_STRIPS,
  ECONOMY_CONFIG,
  REEL_LENGTH,
  SLOT_LINES
} from '../data/reels';
import {
  GameState,
  PendingUnitReward,
  SlotLineMatch,
  SymbolId,
  UnitId
} from '../types/game';
import { makeUid } from './army';

/** 安全取模 */
export function modIndex(idx: number, len: number = REEL_LENGTH): number {
  return ((idx % len) + len) % len;
}

/** 构造当前生效的 3 条滚轴（叠加部位阵营祝福 + 纯金滚轴核心遗物） */
export function getActiveReels(
  state: GameState
): [SymbolId[], SymbolId[], SymbolId[]] {
  const reels: [SymbolId[], SymbolId[], SymbolId[]] = [
    [...BASE_REEL_STRIPS[0]],
    [...BASE_REEL_STRIPS[1]],
    [...BASE_REEL_STRIPS[2]]
  ];

  // 当天部位阵营祝福：微调滚轴倾向主打兵种
  if (state.todayPart) {
    const blessing = FACTION_BLESSINGS[state.todayPart];
    const mainUnit = blessing.boostedUnits[0];
    const secondaryUnit = blessing.boostedUnits[1] ?? mainUnit;
    // 在第 0 列索引 4、第 2 列索引 5 替换为部位主打兵种
    reels[0][4] = mainUnit;
    reels[2][5] = secondaryUnit;
  }

  // Boss 遗物：纯金滚轴核心 -> 3 条滚轴各把索引 5（或 6）改为 'wild'
  if (state.relics.includes('gold_reel')) {
    reels[0][6] = 'wild';
    reels[1][5] = 'wild';
    reels[2][6] = 'wild';
  }

  // 小丑牌 J30 滚轴磁铁：中列额外加 1 格 ★WILD
  if (state.jokers.some((j) => j.jokerId === 'J30')) {
    reels[1][4] = 'wild';
  }

  return reels;
}

/**
 * 获取某条滚轴在 centerIndex 下的 5 格窗口：
 * [topPreview, row0, row1(center), row2, botPreview]
 */
export function getReelWindow(
  strip: SymbolId[],
  centerIndex: number
): [SymbolId, SymbolId, SymbolId, SymbolId, SymbolId] {
  const len = strip.length;
  return [
    strip[modIndex(centerIndex - 2, len)],
    strip[modIndex(centerIndex - 1, len)],
    strip[modIndex(centerIndex, len)],
    strip[modIndex(centerIndex + 1, len)],
    strip[modIndex(centerIndex + 2, len)]
  ];
}

/** 从当前停靠位获取 3×3 盘面网格 grid[row][col] */
export function getGridFromPositions(
  reels: [SymbolId[], SymbolId[], SymbolId[]],
  positions: [number, number, number]
): SymbolId[][] {
  const windows = [
    getReelWindow(reels[0], positions[0]),
    getReelWindow(reels[1], positions[1]),
    getReelWindow(reels[2], positions[2])
  ];
  return [
    [windows[0][1], windows[1][1], windows[2][1]],
    [windows[0][2], windows[1][2], windows[2][2]],
    [windows[0][3], windows[1][3], windows[2][3]]
  ];
}

/** 检测 3×3 盘面命中的 8 条三连线 */
export function evaluateSlotMatches(
  grid: SymbolId[][],
  preferredUnit: UnitId = 'devourer'
): SlotLineMatch[] {
  const matches: SlotLineMatch[] = [];

  for (const line of SLOT_LINES) {
    const syms = line.coords.map(([r, c]) => grid[r][c]);
    const nonWilds = syms.filter((s): s is UnitId => s !== 'wild');

    if (nonWilds.length === 0) {
      // 全 ★WILD 大奖，召出高价值主力兵种
      matches.push({
        lineId: line.id,
        label: line.label,
        unitId: preferredUnit,
        allWild: true,
        coords: line.coords
      });
    } else if (nonWilds.every((u) => u === nonWilds[0])) {
      matches.push({
        lineId: line.id,
        label: line.label,
        unitId: nonWilds[0],
        allWild: false,
        coords: line.coords
      });
    }
  }

  return matches;
}

/** 找出所有能直接命中至少 1 条三连的停靠位（用于保底/金杆） */
export function findWinningPositions(
  reels: [SymbolId[], SymbolId[], SymbolId[]],
  rng: () => number = Math.random
): [number, number, number] {
  const candidates: [number, number, number][] = [];
  for (let p0 = 0; p0 < REEL_LENGTH; p0++) {
    for (let p1 = 0; p1 < REEL_LENGTH; p1++) {
      for (let p2 = 0; p2 < REEL_LENGTH; p2++) {
        const pos: [number, number, number] = [p0, p1, p2];
        const grid = getGridFromPositions(reels, pos);
        if (evaluateSlotMatches(grid).length > 0) {
          candidates.push(pos);
        }
      }
    }
  }
  if (candidates.length === 0) return [2, 2, 2];
  return candidates[Math.floor(rng() * candidates.length)];
}

/** 是否已解锁透视老虎机上下半格（持有 J16 铁馆老油条 或 遗物 铁馆透视镜） */
export function hasReelPeek(state: GameState): boolean {
  return (
    state.relics.includes('visor') ||
    state.jokers.some((j) => j.jokerId === 'J16')
  );
}

/** 当前波次还剩多少次拉杆配额（第 5 波 Boss 为不限次数 All-In） */
export function getRemainingWaveSpins(state: GameState): number {
  if (state.waveIndex >= 4) {
    return Infinity;
  }
  return Math.max(0, state.waveSpinLimit - state.waveSpinsUsed);
}

/** 拉动一次老虎机（处于 ADJUSTING 或超过本波配额时不可拉） */
export function spinSlots(
  state: GameState,
  rng: () => number = Math.random
): { state: GameState; usedGoldSpin: boolean; usedAnvilGuarantee: boolean } {
  if (state.slotPhase === 'ADJUSTING') {
    return { state, usedGoldSpin: false, usedAnvilGuarantee: false };
  }
  if (state.waveIndex < 4 && state.waveSpinsUsed >= state.waveSpinLimit) {
    return { state, usedGoldSpin: false, usedAnvilGuarantee: false };
  }

  let usedGoldSpin = false;
  let usedAnvilGuarantee = false;
  let nextGoldSpins = state.goldSpins;
  let nextSpins = state.spins;
  let nextAnvilCharge = state.anvilCharge;

  if (nextGoldSpins > 0) {
    nextGoldSpins -= 1;
    usedGoldSpin = true;
  } else if (nextSpins > 0) {
    nextSpins -= 1;
    if (nextAnvilCharge >= ECONOMY_CONFIG.anvilMaxCharge) {
      usedAnvilGuarantee = true;
      nextAnvilCharge = 0;
    }
  } else {
    return { state, usedGoldSpin: false, usedAnvilGuarantee: false };
  }

  const reels = getActiveReels(state);
  const nextPos: [number, number, number] =
    usedGoldSpin || usedAnvilGuarantee
      ? findWinningPositions(reels, rng)
      : [
          Math.floor(rng() * REEL_LENGTH),
          Math.floor(rng() * REEL_LENGTH),
          Math.floor(rng() * REEL_LENGTH)
        ];

  return {
    state: {
      ...state,
      goldSpins: nextGoldSpins,
      spins: nextSpins,
      anvilCharge: nextAnvilCharge,
      reelPositions: nextPos,
      slotPhase: 'ADJUSTING',
      spinIsGold: usedGoldSpin,
      waveSpinsUsed: state.waveSpinsUsed + 1,
      runStats: {
        ...state.runStats,
        totalSpins: state.runStats.totalSpins + 1
      }
    },
    usedGoldSpin,
    usedAnvilGuarantee
  };
}

/**
 * 单列微移 1 格：
 * - dir = -1（点击顶部半格预览 / 向下推，让顶部预览格进到第 0 行）：centerIndex 减少 1
 * - dir = +1（点击底部半格预览 / 向上推，让底部预览格进到第 2 行）：centerIndex 增加 1
 */
export function nudgeReel(
  state: GameState,
  col: 0 | 1 | 2,
  dir: -1 | 1
): GameState {
  if (state.slotPhase !== 'ADJUSTING' || state.nudges <= 0) {
    return state;
  }
  const nextPos: [number, number, number] = [...state.reelPositions] as [
    number,
    number,
    number
  ];
  nextPos[col] = modIndex(nextPos[col] + dir, REEL_LENGTH);

  return {
    ...state,
    nudges: state.nudges - 1,
    reelPositions: nextPos,
    runStats: {
      ...state.runStats,
      totalNudgesUsed: state.runStats.totalNudgesUsed + 1
    }
  };
}

export interface SlotSettleSummary {
  matches: SlotLineMatch[];
  bonusGold: number;
  bonusNudge: number;
  anvilAdded: number;
  spawnedUnits: PendingUnitReward[];
}

/** 结算当前 3×3 盘面连线，发兵、算多连线暴击或空转保底 */
export function settleSlotSpin(state: GameState): {
  state: GameState;
  summary: SlotSettleSummary;
} {
  if (state.slotPhase !== 'ADJUSTING') {
    return {
      state,
      summary: {
        matches: [],
        bonusGold: 0,
        bonusNudge: 0,
        anvilAdded: 0,
        spawnedUnits: []
      }
    };
  }

  const preferredUnit: UnitId = state.todayPart
    ? FACTION_BLESSINGS[state.todayPart].boostedUnits[0]
    : 'devourer';
  const reels = getActiveReels(state);
  const grid = getGridFromPositions(reels, state.reelPositions);
  const matches = evaluateSlotMatches(grid, preferredUnit);

  let bonusGold = 0;
  let bonusNudge = 0;
  let anvilAdded = 0;
  let isEmptySpin = false;
  const spawnedUnits: PendingUnitReward[] = [];

  if (matches.length === 0) {
    bonusGold = ECONOMY_CONFIG.emptySpinGold;
    anvilAdded = 1;
    isEmptySpin = true;
  } else {
    const multiBonusLevel = matches.length >= 2 ? 1 : 0;
    const goldBonusLevel = state.spinIsGold ? 1 : 0;

    if (matches.length === 2) {
      bonusGold += 6;
    } else if (matches.length >= 3) {
      bonusGold += 15;
      bonusNudge += 1;
    }

    // J11 连线幸运币：多连线额外 +12 金
    if (
      matches.length >= 2 &&
      state.jokers.some((j) => j.jokerId === 'J11')
    ) {
      bonusGold += 12;
    }

    // J30 滚轴磁铁：若本次三连中有含 WILD 参与的连线，额外 +6💰
    if (
      state.jokers.some((j) => j.jokerId === 'J30') &&
      matches.some((m) =>
        m.coords.some(([r, c]) => grid[r][c] === 'wild')
      )
    ) {
      bonusGold += 6;
    }

    for (const m of matches) {
      const level = 1 + multiBonusLevel + goldBonusLevel + (m.allWild ? 1 : 0);
      spawnedUnits.push({
        uid: makeUid('pend'),
        unitId: m.unitId,
        level,
        sourceLabel: m.allWild ? `${m.label}·全★暴击` : m.label
      });
    }
  }

  const nextState: GameState = {
    ...state,
    gold: state.gold + bonusGold,
    nudges: state.nudges + bonusNudge,
    anvilCharge: Math.min(
      ECONOMY_CONFIG.anvilMaxCharge,
      state.anvilCharge + anvilAdded
    ),
    slotPhase: 'IDLE',
    spinIsGold: false,
    pendingUnits: [...state.pendingUnits, ...spawnedUnits],
    runStats: {
      ...state.runStats,
      totalEmptySpins: state.runStats.totalEmptySpins + (isEmptySpin ? 1 : 0)
    }
  };

  return {
    state: nextState,
    summary: {
      matches,
      bonusGold,
      bonusNudge,
      anvilAdded,
      spawnedUnits
    }
  };
}
