import { ECONOMY_CONFIG } from '../data/reels';
import { EXP_PER_UNIT_FODDER, getExpToNextLevel } from '../data/units';
import { ArmySlotUnit, GameState, UnitId } from '../types/game';

export function makeUid(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random()
    .toString(36)
    .slice(2, 7)}`;
}

/** 根据经验增长自动升星 */
export function applyExpToUnit(
  unit: ArmySlotUnit,
  gainedExp: number
): ArmySlotUnit {
  let exp = unit.exp + gainedExp;
  let level = unit.level;
  while (exp >= getExpToNextLevel(level)) {
    exp -= getExpToNextLevel(level);
    level += 1;
  }
  return {
    ...unit,
    exp,
    level
  };
}

/** 喂养吞噬（考虑狂暴增重片双倍与 J07 蛋白粉增肌桶叠层） */
export function feedUnitWithFodder(
  state: GameState,
  targetSlotIndex: number,
  fodderCount: number = 1,
  fodderBonusLevels: number = 0
): GameState {
  const target = state.army[targetSlotIndex];
  if (!target) return state;

  const hasPlate = state.relics.includes('plate');
  const multiplier = hasPlate ? 2 : 1;

  // 若口粮本身已高于 Lv1，则折算更多吞噬经验
  const effectiveFodder = fodderCount * (1 + Math.max(0, fodderBonusLevels - 1) * 0.5);
  const gainedExp = Math.round(effectiveFodder * EXP_PER_UNIT_FODDER * multiplier);
  const gainedDevour = Math.round(fodderCount * multiplier);

  const updatedUnit = applyExpToUnit(
    {
      ...target,
      devourCount: target.devourCount + gainedDevour
    },
    gainedExp
  );

  const nextArmy = [...state.army];
  nextArmy[targetSlotIndex] = updatedUnit;

  // 同步提升持有中的所有 J07 蛋白粉增肌桶
  const nextJokers = state.jokers.map((j) =>
    j.jokerId === 'J07' ? { ...j, stacks: j.stacks + gainedDevour } : j
  );

  return {
    ...state,
    army: nextArmy,
    jokers: nextJokers
  };
}

/** 将复合动作附赠的吞噬经验注入当前最高级主力（同级选最靠左） */
export function grantExpToTopUnit(
  state: GameState,
  gainedExp: number
): { state: GameState; targetIndex: number | null } {
  let bestIdx: number | null = null;
  let bestScore = -1;

  state.army.forEach((u, idx) => {
    if (!u) return;
    const score = u.level * 1000 + u.devourCount * 10 + (10 - idx);
    if (score > bestScore) {
      bestScore = score;
      bestIdx = idx;
    }
  });

  if (bestIdx === null) {
    return { state, targetIndex: null };
  }

  const nextArmy = [...state.army];
  const target = nextArmy[bestIdx]!;
  nextArmy[bestIdx] = applyExpToUnit(target, gainedExp);

  return {
    state: {
      ...state,
      army: nextArmy
    },
    targetIndex: bestIdx
  };
}

/** 将待分配兵种放置到空席 */
export function deployPendingUnit(
  state: GameState,
  pendingUid: string,
  slotIndex: number
): GameState {
  if (slotIndex < 0 || slotIndex >= ECONOMY_CONFIG.armyMaxSlots) return state;
  if (state.army[slotIndex] !== null) return state;

  const pendingIdx = state.pendingUnits.findIndex((p) => p.uid === pendingUid);
  if (pendingIdx === -1) return state;

  const pending = state.pendingUnits[pendingIdx];
  const nextArmy = [...state.army];
  nextArmy[slotIndex] = {
    uid: makeUid('unit'),
    unitId: pending.unitId,
    level: pending.level,
    exp: 0,
    devourCount: 0
  };

  const nextPending = state.pendingUnits.filter((p) => p.uid !== pendingUid);

  return {
    ...state,
    army: nextArmy,
    pendingUnits: nextPending
  };
}

/** 将待分配兵种喂给场上任意兵种吞噬 */
export function devourPendingUnit(
  state: GameState,
  pendingUid: string,
  targetSlotIndex: number
): GameState {
  if (!state.army[targetSlotIndex]) return state;
  const pending = state.pendingUnits.find((p) => p.uid === pendingUid);
  if (!pending) return state;

  const fedState = feedUnitWithFodder(
    state,
    targetSlotIndex,
    1,
    pending.level
  );
  return {
    ...fedState,
    pendingUnits: fedState.pendingUnits.filter((p) => p.uid !== pendingUid)
  };
}

/** 卖出待分配兵种换军费 */
export function sellPendingUnit(state: GameState, pendingUid: string): GameState {
  const exists = state.pendingUnits.some((p) => p.uid === pendingUid);
  if (!exists) return state;
  return {
    ...state,
    gold: state.gold + ECONOMY_CONFIG.unitSellGold,
    pendingUnits: state.pendingUnits.filter((p) => p.uid !== pendingUid)
  };
}

/** 互换军团席位（含与空位互换） */
export function swapArmySlots(
  state: GameState,
  indexA: number,
  indexB: number
): GameState {
  if (
    indexA === indexB ||
    indexA < 0 ||
    indexB < 0 ||
    indexA >= ECONOMY_CONFIG.armyMaxSlots ||
    indexB >= ECONOMY_CONFIG.armyMaxSlots
  ) {
    return state;
  }
  const nextArmy = [...state.army];
  const temp = nextArmy[indexA];
  nextArmy[indexA] = nextArmy[indexB];
  nextArmy[indexB] = temp;
  return { ...state, army: nextArmy };
}

/** 把场上某只兵吞噬喂给另一只主力 */
export function devourArmySlotIntoTarget(
  state: GameState,
  sourceIndex: number,
  targetIndex: number
): GameState {
  if (sourceIndex === targetIndex) return state;
  const source = state.army[sourceIndex];
  const target = state.army[targetIndex];
  if (!source || !target) return state;

  const fodderUnits = Math.max(1, 1 + Math.floor(source.devourCount / 2));
  const fed = feedUnitWithFodder(state, targetIndex, fodderUnits, source.level);
  const nextArmy = [...fed.army];
  nextArmy[sourceIndex] = null;

  return {
    ...fed,
    army: nextArmy
  };
}

/** 出售场上兵种 */
export function sellArmySlotUnit(state: GameState, slotIndex: number): GameState {
  const unit = state.army[slotIndex];
  if (!unit) return state;
  const nextArmy = [...state.army];
  nextArmy[slotIndex] = null;
  const sellValue = ECONOMY_CONFIG.unitSellGold + (unit.level - 1) * 2;
  return {
    ...state,
    gold: state.gold + sellValue,
    army: nextArmy
  };
}

export function createArmyUnit(unitId: UnitId, level = 1): ArmySlotUnit {
  return {
    uid: makeUid('unit'),
    unitId,
    level,
    exp: 0,
    devourCount: 0
  };
}
