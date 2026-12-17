import { FACTION_BLESSINGS } from '../data/actions';
import { getAscensionConfig } from '../data/ascension';
import {
  JOKERS_LIST,
  JOKERS_MAP,
  JOKER_RARITY_WEIGHTS,
  JOKER_SELL_RATIO
} from '../data/jokers';
import { ECONOMY_CONFIG } from '../data/reels';
import { GameState, JokerDef, JokerInstance } from '../types/game';
import { makeUid } from './army';

export function getMaxJokerSlots(state: GameState): number {
  return state.relics.includes('belt')
    ? ECONOMY_CONFIG.beltJokerSlots
    : ECONOMY_CONFIG.baseJokerSlots;
}

export function getShopOfferCount(state: GameState): number {
  return state.relics.includes('belt') ? 4 : 3;
}

/** 按 60/30/10 稀有度权重 + 当日部位流派权重抽取商店小丑牌 */
export function generateShopOffers(
  state: GameState,
  rng: () => number = Math.random
): string[] {
  const count = getShopOfferCount(state);
  const ownedIds = new Set(state.jokers.map((j) => j.jokerId));
  let pool = JOKERS_LIST.filter((j) => !ownedIds.has(j.id));

  // 若全部 15 张都集齐（极限情况），允许全池抽取
  if (pool.length === 0) {
    pool = [...JOKERS_LIST];
  }

  const preferredArchetypes = state.todayPart
    ? FACTION_BLESSINGS[state.todayPart].preferredArchetypes
    : [];

  const picked: string[] = [];
  const available = [...pool];

  while (picked.length < count && available.length > 0) {
    const weights = available.map((j: JokerDef) => {
      let w = JOKER_RARITY_WEIGHTS[j.rarity];
      if (preferredArchetypes.includes(j.archetype)) {
        w *= 1.35;
      }
      return w;
    });

    const totalW = weights.reduce((a, b) => a + b, 0);
    let roll = rng() * totalW;
    let chosenIdx = 0;
    for (let i = 0; i < available.length; i++) {
      roll -= weights[i];
      if (roll <= 0) {
        chosenIdx = i;
        break;
      }
    }

    picked.push(available[chosenIdx].id);
    available.splice(chosenIdx, 1);
  }

  return picked;
}

export function getJokerCost(def: JokerDef, ascension: number): number {
  const asc = getAscensionConfig(ascension);
  return Math.ceil(def.cost * asc.shopPriceMult);
}

/** 刷新商店（优先消耗免费刷新券，其次 6 金币） */
export function rerollShop(
  state: GameState,
  rng: () => number = Math.random
): GameState {
  if (state.freeRerolls > 0) {
    return {
      ...state,
      freeRerolls: state.freeRerolls - 1,
      shopOffers: generateShopOffers(state, rng),
      runStats: {
        ...state.runStats,
        totalShopRerolls: state.runStats.totalShopRerolls + 1
      }
    };
  }
  if (state.gold < ECONOMY_CONFIG.shopRerollCost) {
    return state;
  }
  return {
    ...state,
    gold: state.gold - ECONOMY_CONFIG.shopRerollCost,
    shopOffers: generateShopOffers(state, rng),
    runStats: {
      ...state.runStats,
      totalShopRerolls: state.runStats.totalShopRerolls + 1
    }
  };
}

/** 购买商店小丑牌 */
export function buyJokerOffer(
  state: GameState,
  offerIndex: number
): GameState {
  const jokerId = state.shopOffers[offerIndex];
  if (!jokerId) return state;
  const def = JOKERS_MAP[jokerId];
  if (!def) return state;
  const price = getJokerCost(def, state.ascension);
  if (state.gold < price) return state;
  if (state.jokers.length >= getMaxJokerSlots(state)) return state;

  const newInst: JokerInstance = {
    uid: makeUid('jk'),
    jokerId: def.id,
    stacks: 0
  };

  const nextOffers = state.shopOffers.filter((_, idx) => idx !== offerIndex);

  return {
    ...state,
    gold: state.gold - price,
    jokers: [...state.jokers, newInst],
    shopOffers: nextOffers
  };
}

/** 出售小丑牌返还 50% 金币 */
export function sellJoker(state: GameState, jokerUid: string): GameState {
  const idx = state.jokers.findIndex((j) => j.uid === jokerUid);
  if (idx === -1) return state;
  const inst = state.jokers[idx];
  const def = JOKERS_MAP[inst.jokerId];
  const refund = def ? Math.floor(def.cost * JOKER_SELL_RATIO) : 10;

  return {
    ...state,
    gold: state.gold + refund,
    jokers: state.jokers.filter((j) => j.uid !== jokerUid)
  };
}

/** 调换两张小丑牌位置（实现 +Mult 放左、×Mult 放右 或 防 Act2 锁左牌） */
export function swapJokers(
  state: GameState,
  indexA: number,
  indexB: number
): GameState {
  if (
    indexA === indexB ||
    indexA < 0 ||
    indexB < 0 ||
    indexA >= state.jokers.length ||
    indexB >= state.jokers.length
  ) {
    return state;
  }
  const next = [...state.jokers];
  const temp = next[indexA];
  next[indexA] = next[indexB];
  next[indexB] = temp;
  return { ...state, jokers: next };
}

/** 用军费补买 1 次拉杆（8💰） */
export function buySpinWithGold(state: GameState): GameState {
  if (state.gold < ECONOMY_CONFIG.buySpinCost) return state;
  return {
    ...state,
    gold: state.gold - ECONOMY_CONFIG.buySpinCost,
    spins: state.spins + 1
  };
}

/** 用军费补买 1 次微移（6💰） */
export function buyNudgeWithGold(state: GameState): GameState {
  if (state.gold < ECONOMY_CONFIG.buyNudgeCost) return state;
  return {
    ...state,
    gold: state.gold - ECONOMY_CONFIG.buyNudgeCost,
    nudges: state.nudges + 1
  };
}
