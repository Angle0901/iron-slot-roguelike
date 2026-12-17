import { ECONOMY_CONFIG } from '../data/reels';
import {
  EXP_PER_UNIT_FODDER,
  MAX_IMPRINTS_PER_UNIT,
  getExpToNextLevel
} from '../data/units';
import { ArmySlotUnit, GameState, PromotionId, UnitId } from '../types/game';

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

/** 喂养吞噬（考虑狂暴增重片双倍、J07 叠层、J27 返金、3槽吞噬印记、Lv5 触发二选一转职） */
export function feedUnitWithFodder(
  state: GameState,
  targetSlotIndex: number,
  fodderCount: number = 1,
  fodderBonusLevels: number = 0,
  fodderUnitId?: UnitId
): GameState {
  const target = state.army[targetSlotIndex];
  if (!target) return state;

  const hasPlate = state.relics.includes('plate');
  const multiplier = hasPlate ? 2 : 1;

  // 若口粮本身已高于 Lv1，则折算更多吞噬经验
  const effectiveFodder =
    fodderCount * (1 + Math.max(0, fodderBonusLevels - 1) * 0.5);
  const gainedExp = Math.round(effectiveFodder * EXP_PER_UNIT_FODDER * multiplier);
  const gainedDevour = Math.round(fodderCount * multiplier);

  const nextImprints = fodderUnitId
    ? [...target.imprints, fodderUnitId].slice(-MAX_IMPRINTS_PER_UNIT)
    : [...target.imprints];

  const updatedUnit = applyExpToUnit(
    {
      ...target,
      devourCount: target.devourCount + gainedDevour,
      imprints: nextImprints
    },
    gainedExp
  );

  const nextArmy = [...state.army];
  nextArmy[targetSlotIndex] = updatedUnit;

  // 同步提升持有中的所有 J07 蛋白粉增肌桶
  const nextJokers = state.jokers.map((j) =>
    j.jokerId === 'J07' ? { ...j, stacks: j.stacks + gainedDevour } : j
  );

  // J27 暴食胃袋：每次吞噬喂养额外 +3💰
  const extraGold = state.jokers.some((j) => j.jokerId === 'J27') ? 3 : 0;

  // 升至 Lv5+ 且尚未转职时触发转职弹窗
  const shouldPromptPromotion =
    updatedUnit.level >= 5 &&
    updatedUnit.promotionId === null &&
    state.pendingPromotionSlot === null;

  return {
    ...state,
    gold: state.gold + extraGold,
    army: nextArmy,
    jokers: nextJokers,
    pendingPromotionSlot: shouldPromptPromotion
      ? targetSlotIndex
      : state.pendingPromotionSlot
  };
}

/** 为指定位置达到 Lv5 的兵种完成二选一转职 */
export function promoteArmyUnit(
  state: GameState,
  slotIndex: number,
  promotionId: PromotionId
): GameState {
  const unit = state.army[slotIndex];
  if (!unit) return state;
  const nextArmy = [...state.army];
  nextArmy[slotIndex] = {
    ...unit,
    promotionId
  };
  return {
    ...state,
    army: nextArmy,
    pendingPromotionSlot:
      state.pendingPromotionSlot === slotIndex ? null : state.pendingPromotionSlot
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
  const updated = applyExpToUnit(target, gainedExp);
  nextArmy[bestIdx] = updated;

  const shouldPrompt =
    updated.level >= 5 &&
    updated.promotionId === null &&
    state.pendingPromotionSlot === null;

  return {
    state: {
      ...state,
      army: nextArmy,
      pendingPromotionSlot: shouldPrompt ? bestIdx : state.pendingPromotionSlot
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
    devourCount: 0,
    imprints: [],
    promotionId: null
  };

  const nextPending = state.pendingUnits.filter((p) => p.uid !== pendingUid);

  return {
    ...state,
    army: nextArmy,
    pendingUnits: nextPending
  };
}

/** 将待分配兵种喂给场上任意兵种吞噬并烙印印记 */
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
    pending.level,
    pending.unitId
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

/** 把场上某只兵吞噬喂给另一只主力并继承印记 */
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
  const fed = feedUnitWithFodder(
    state,
    targetIndex,
    fodderUnits,
    source.level,
    source.unitId
  );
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
    devourCount: 0,
    imprints: [],
    promotionId: null
  };
}
