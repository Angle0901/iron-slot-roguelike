import { JOKERS_MAP } from '../data/jokers';
import {
  ARCHETYPE_LABELS,
  JOKER_LORE,
  PROMOTION_LORE,
  UNIT_LORE
} from '../data/lore';
import {
  IMPRINTS_MAP,
  PROMOTIONS_MAP,
  PromotionDef,
  UNIT_PROMOTIONS,
  UNITS_MAP,
  getExpToNextLevel
} from '../data/units';
import { ECONOMY_CONFIG } from '../data/reels';
import {
  ArmySlotUnit,
  CombatSession,
  GameState,
  JokerDef,
  JokerInstance,
  UnitDef,
  UnitId
} from '../types/game';
import { evaluateUnitTrigger } from './combat';
import { JOKER_EFFECTS, JokerEvalContext } from './jokerEffects';

export interface InspectedUnit {
  slotIndex: number;
  unit: ArmySlotUnit;
  def: UnitDef;
  promo: PromotionDef | null;
  chips: number;
  shield: number;
  addMult: number;
  extraXMult: number;
  triggerTimes: number;
  synergyNotes: string[];
  exp: number;
  expToNext: number;
  imprints: { id: UnitId; name: string; icon: string; desc: string }[];
  upcomingPromotions: PromotionDef[];
  sellGold: number;
  epitaph: string;
  story: string;
  promoStory: string | null;
}

export interface InspectedJoker {
  jokerIndex: number;
  inst: JokerInstance;
  def: JokerDef;
  archetypeLabel: string;
  sellGold: number;
  isLocked: boolean;
  liveDetail: string;
  liveDeltaSummary: string;
  contributed: boolean;
  isHighlight: boolean;
  extraNote: string | null;
  story: string;
}

/** 实时计算军团席位英雄的在阵真实属性、协同标签与背景故事 */
export function inspectArmyUnit(
  state: GameState,
  slotIndex: number,
  combat: CombatSession | null
): InspectedUnit | null {
  const unit = state.army[slotIndex];
  if (!unit) return null;

  const def = UNITS_MAP[unit.unitId];
  const promo = unit.promotionId ? PROMOTIONS_MAP[unit.promotionId] : null;
  const round: 1 | 2 | 3 = combat?.round ?? 1;
  const lockedIdx = combat?.lockedJokerIndex ?? null;
  const activeJokers = state.jokers.filter(
    (_, idx) => lockedIdx === null || idx !== lockedIdx
  );

  const hasJ01 = activeJokers.some((j) => j.jokerId === 'J01');
  const hasJ04 = activeJokers.some((j) => j.jokerId === 'J04');
  const hasJ06 = activeJokers.some((j) => j.jokerId === 'J06');
  const hasJ23 = activeJokers.some((j) => j.jokerId === 'J23');
  const hasJ35 = activeJokers.some((j) => j.jokerId === 'J35');

  const res = evaluateUnitTrigger(unit, slotIndex, state.army, round, hasJ23);
  let chips = res.chips;
  let shield = res.shield;
  let addMult = res.addMult;
  const extraXMult = res.extraXMult;
  const synergyNotes: string[] = [];

  if (res.note) {
    synergyNotes.push(...res.note.split(' ').filter(Boolean));
  }

  // 叠加与战斗引擎一致的单位阶段小丑被动
  if (unit.unitId === 'shield' && hasJ01) {
    chips += 40;
    shield += 15;
    synergyNotes.push('钢板护胸+40筹/+15盾');
  }
  if (unit.unitId === 'ranger' && hasJ04) {
    addMult += 3;
    synergyNotes.push('齐射箭囊+3倍');
  }
  if (unit.unitId === 'banner' && hasJ23) {
    chips += 20;
    addMult += 3;
    synergyNotes.push('军鼓共鸣+20筹/+3倍');
  }
  if (unit.unitId === 'mage' && hasJ35) {
    chips += 25;
    synergyNotes.push('法力魔方+25筹');
  }

  let triggerTimes = 1;
  if (unit.promotionId === 'ranger_gatling') {
    triggerTimes += 1;
    synergyNotes.push('连弩双次攻击');
  }
  if (hasJ06 && slotIndex < 2) {
    triggerTimes += 1;
    synergyNotes.push('狂风连弩二次冲锋');
  }

  const lore = UNIT_LORE[unit.unitId];
  return {
    slotIndex,
    unit,
    def,
    promo,
    chips,
    shield,
    addMult,
    extraXMult,
    triggerTimes,
    synergyNotes,
    exp: unit.exp,
    expToNext: getExpToNextLevel(unit.level),
    imprints: (unit.imprints ?? []).map((id) => ({ id, ...IMPRINTS_MAP[id] })),
    upcomingPromotions: UNIT_PROMOTIONS[unit.unitId].map(
      (id) => PROMOTIONS_MAP[id]
    ),
    sellGold: ECONOMY_CONFIG.unitSellGold,
    epitaph: lore.epitaph,
    story: lore.story,
    promoStory: promo ? PROMOTION_LORE[promo.id] : null
  };
}

/** 构造只读上下文并实时检视某张小丑牌的效果、当前增益与故事 */
export function inspectJokerCard(
  state: GameState,
  jokerIndex: number,
  combat: CombatSession | null
): InspectedJoker | null {
  const inst = state.jokers[jokerIndex];
  if (!inst) return null;
  const def = JOKERS_MAP[inst.jokerId];
  if (!def) return null;

  const lockedIdx = combat?.lockedJokerIndex ?? null;
  const isJokerActive = (idx: number): boolean =>
    lockedIdx === null || idx !== lockedIdx;
  const isLocked = !isJokerActive(jokerIndex);
  const round: 1 | 2 | 3 = combat?.round ?? 1;

  // 统计军团态势（与 combat.ts 口径一致）
  const activeJokers = state.jokers.filter((_, idx) => isJokerActive(idx));
  const hasJ01 = activeJokers.some((j) => j.jokerId === 'J01');
  const hasJ04 = activeJokers.some((j) => j.jokerId === 'J04');
  const hasJ23 = activeJokers.some((j) => j.jokerId === 'J23');
  const hasJ35 = activeJokers.some((j) => j.jokerId === 'J35');

  const countMap: Record<string, number> = {};
  let occupiedCount = 0;
  let maxLv = 0;
  let maxDevour = 0;
  let totalDevour = 0;
  let totalImprints = 0;
  let promotedCount = 0;
  let estChips = 0;
  let estShield = combat?.shield ?? 0;

  state.army.forEach((u, idx) => {
    if (!u) return;
    occupiedCount += 1;
    countMap[u.unitId] = (countMap[u.unitId] ?? 0) + 1;
    if (u.level > maxLv) maxLv = u.level;
    if (u.devourCount > maxDevour) maxDevour = u.devourCount;
    totalDevour += u.devourCount;
    totalImprints += u.imprints?.length ?? 0;
    if (u.promotionId) promotedCount += 1;

    if (!combat) {
      const r = evaluateUnitTrigger(u, idx, state.army, round, hasJ23);
      estChips += r.chips;
      estShield += r.shield;
      if (u.unitId === 'shield' && hasJ01) {
        estChips += 40;
        estShield += 15;
      }
      if (u.unitId === 'banner' && hasJ23) estChips += 20;
      if (u.unitId === 'mage' && hasJ35) estChips += 25;
      if (u.unitId === 'ranger' && hasJ04) {
        // 仅加倍率，不影响筹码估算
      }
    }
  });

  const baseCtx: JokerEvalContext = {
    state,
    jokerInst: inst,
    jokerIndex,
    round,
    chips: combat ? Math.max(estChips, 120) : estChips,
    mult: 1,
    shield: estShield,
    armyHp: combat ? combat.armyHp : state.armyHp,
    armyMaxHp: state.armyMaxHp,
    overloadStacks: combat?.overloadStacks ?? 0,
    occupiedCount,
    distinctUnitTypes: Object.keys(countMap).length,
    hasThreeSame: Object.values(countMap).some((v) => v >= 3),
    maxLv,
    maxDevour,
    totalDevour,
    totalImprints,
    promotedCount,
    leftEffectiveCount: Math.min(3, jokerIndex),
    isJokerActive
  };

  // 若在非战斗态检视 J38，粗估左侧已生效数量
  if (inst.jokerId === 'J38') {
    let eff = 0;
    for (let i = 0; i < jokerIndex; i++) {
      if (!isJokerActive(i)) continue;
      const lj = state.jokers[i];
      const lh = JOKER_EFFECTS[lj.jokerId];
      if (!lh) continue;
      const lo = lh({ ...baseCtx, jokerInst: lj, jokerIndex: i, leftEffectiveCount: eff });
      if (lo.contributed) eff += 1;
    }
    baseCtx.leftEffectiveCount = eff;
  }

  const handler = JOKER_EFFECTS[inst.jokerId];
  const out = handler
    ? handler(baseCtx)
    : {
        deltaChips: 0,
        deltaAddMult: 0,
        multiplyMult: 1,
        deltaShield: 0,
        damageSelf: 0,
        detail: '就绪',
        contributed: false
      };

  const parts: string[] = [];
  if (out.deltaChips > 0) parts.push(`+${out.deltaChips}筹`);
  if (out.deltaShield > 0) parts.push(`+${out.deltaShield}盾`);
  if (out.deltaAddMult > 0) parts.push(`+${out.deltaAddMult}倍`);
  if (out.multiplyMult > 1) parts.push(`×${out.multiplyMult}`);
  if (out.damageSelf > 0) parts.push(`自扣${out.damageSelf}HP`);

  let extraNote: string | null = null;
  if (inst.jokerId === 'J24') {
    const right = state.jokers[jokerIndex + 1];
    const rightDef = right ? JOKERS_MAP[right.jokerId] : null;
    extraNote = rightDef
      ? `当前复制目标：${rightDef.icon} ${rightDef.name}`
      : '右侧暂无小丑牌，放到目标卡左侧即可复制其效果';
  } else if (inst.jokerId === 'J31') {
    const estInterest = Math.min(25, Math.floor(state.gold * 0.15));
    extraNote = `下波胜利预计利息：+${estInterest}💰（当前持有 ${state.gold}💰）`;
  }

  return {
    jokerIndex,
    inst,
    def,
    archetypeLabel: ARCHETYPE_LABELS[def.archetype] ?? def.archetype,
    sellGold: Math.floor(def.cost * 0.5),
    isLocked,
    liveDetail: out.detail,
    liveDeltaSummary: parts.join(' '),
    contributed: Boolean(out.contributed),
    isHighlight: Boolean(out.isHighlight),
    extraNote,
    story: JOKER_LORE[inst.jokerId] ?? '这件遗留在铁馆角落的旧器物，沉默地见证过无数次力竭与重塑。'
  };
}

export interface ShopJokerHint {
  archetypeLabel: string;
  isSynergyFit: boolean;
  fitReason: string | null;
  livePreview: string;
}

/** 供商店卡面 1 秒判断：流派标签 + 阵容契合提示 + 实时预估效果 */
export function getShopJokerHint(
  state: GameState,
  jokerId: string
): ShopJokerHint {
  const def = JOKERS_MAP[jokerId];
  if (!def) {
    return {
      archetypeLabel: '通用',
      isSynergyFit: false,
      fitReason: null,
      livePreview: ''
    };
  }

  const simState: GameState = {
    ...state,
    jokers: [
      ...state.jokers,
      { uid: `shop-sim-${jokerId}`, jokerId, stacks: 0 }
    ]
  };
  const info = inspectJokerCard(simState, simState.jokers.length - 1, null);

  const unitIds = new Set(
    state.army.filter((u): u is ArmySlotUnit => u !== null).map((u) => u.unitId)
  );
  let isSynergyFit = false;
  let fitReason: string | null = null;

  if (def.archetype === 'shield' && unitIds.has('shield')) {
    isSynergyFit = true;
    fitReason = '✦ 契合重盾阵';
  } else if (
    def.archetype === 'swarm' &&
    (unitIds.has('ranger') || unitIds.has('banner'))
  ) {
    isSynergyFit = true;
    fitReason = '✦ 契合人海/旗手';
  } else if (
    def.archetype === 'arcane' &&
    (unitIds.has('mage') || def.id === 'J24')
  ) {
    isSynergyFit = true;
    fitReason = def.id === 'J24' ? '✦ 蓝图核心' : '✦ 契合奥术炮';
  } else if (
    def.archetype === 'devour' &&
    (unitIds.has('devourer') ||
      state.army.some((u) => u && (u.devourCount > 0 || u.level >= 3)))
  ) {
    isSynergyFit = true;
    fitReason = '✦ 契合吞噬养核';
  } else if (info?.contributed && info.isHighlight) {
    isSynergyFit = true;
    fitReason = '✦ 买即爆发';
  } else if (info?.contributed) {
    isSynergyFit = true;
    fitReason = '✦ 买即生效';
  }

  const livePreview = info
    ? info.liveDeltaSummary
      ? `当前买下：${info.liveDeltaSummary}`
      : info.liveDetail
    : '';

  return {
    archetypeLabel: ARCHETYPE_LABELS[def.archetype] ?? def.archetype,
    isSynergyFit,
    fitReason,
    livePreview
  };
}
