import { getCoreActionsByPart } from '../data/actions';
import { RELICS_LIST } from '../data/relics';
import {
  ActionHistoryMap,
  GameState,
  RelicId,
  TrainingPart
} from '../types/game';
import { generateShopOffers } from './shop';

export const STATE_VERSION = 1;

export function getArmyMaxHpForAct(act: 1 | 2 | 3): number {
  if (act === 1) return 100;
  if (act === 2) return 160;
  return 240;
}

export function createInitialGameState(
  preservedHistory: ActionHistoryMap = {},
  soundEnabled: boolean = false
): GameState {
  const base: GameState = {
    version: STATE_VERSION,
    gold: 20,
    spins: 2,
    goldSpins: 0,
    nudges: 1,
    freeRerolls: 1,
    anvilCharge: 0,

    act: 1,
    waveIndex: 0,
    todayPart: null,
    completedParts: [],
    armyHp: 100,
    armyMaxHp: 100,
    waveAttempted: false,
    pendingRelicChoices: null,
    actCleared: false,
    runVictory: false,

    reelPositions: [2, 2, 2],
    slotPhase: 'IDLE',
    spinIsGold: false,
    pendingUnits: [],

    army: [null, null, null, null, null],
    jokers: [],
    relics: [],
    shopOffers: [],

    actStats: {
      setsLogged: 0,
      isolationSets: 0,
      substitutesUsed: 0,
      subActionIds: [],
      prActionIds: []
    },
    runStats: {
      totalSetsLogged: 0,
      totalNudgesUsed: 0,
      totalSubstitutesUsed: 0,
      totalPRCount: 0,
      prActionIds: [],
      totalSpins: 0,
      maxSingleHit: 0
    },
    todaySets: [],
    workoutHistory: preservedHistory,

    selectedActionId: 'chest_bb_bench',
    activeSubstituteFor: {},
    soundEnabled,
    restTimerStartedAt: null
  };

  base.shopOffers = generateShopOffers(base);
  return base;
}

/** 为本幕选择今日训练部位（不卡顺序，胸/背/肩自由挑） */
export function selectTrainingPart(
  state: GameState,
  part: TrainingPart
): GameState {
  const coreActions = getCoreActionsByPart(part, false);
  const defaultActionId = coreActions[0]?.id ?? state.selectedActionId;
  return {
    ...state,
    todayPart: part,
    selectedActionId: defaultActionId,
    shopOffers:
      state.shopOffers.length > 0 ? state.shopOffers : generateShopOffers(state)
  };
}

/** 抽取 3 选 1 Boss 遗物 */
export function rollRelicChoices(
  owned: RelicId[],
  rng: () => number = Math.random
): RelicId[] {
  const pool = RELICS_LIST.map((r) => r.id).filter((id) => !owned.includes(id));
  const shuffled = [...pool].sort(() => rng() - 0.5);
  return shuffled.slice(0, 3);
}

/** 通关当前波次后推进波次或触发 Boss 宝箱 / 全剧终 */
export function advanceAfterWaveVictory(
  state: GameState,
  rng: () => number = Math.random
): GameState {
  if (state.waveIndex < 4) {
    return {
      ...state,
      waveIndex: state.waveIndex + 1,
      waveAttempted: false,
      shopOffers: generateShopOffers(state, rng)
    };
  }

  // 打穿本幕第 5 波 Boss
  if (state.act < 3) {
    const choices = rollRelicChoices(state.relics, rng);
    return {
      ...state,
      actCleared: true,
      pendingRelicChoices: choices
    };
  }

  // 第 3 幕 Boss 击破 -> 大远征通关！
  return {
    ...state,
    actCleared: true,
    runVictory: true
  };
}

/** 选完 Boss 遗物并开启下一幕（继承军团、小丑牌、遗物与资源） */
export function claimRelicAndStartNextAct(
  state: GameState,
  relicId: RelicId,
  rng: () => number = Math.random
): GameState {
  const nextAct = Math.min(3, state.act + 1) as 1 | 2 | 3;
  const nextMaxHp = getArmyMaxHpForAct(nextAct);
  const nextCompleted =
    state.todayPart && !state.completedParts.includes(state.todayPart)
      ? [...state.completedParts, state.todayPart]
      : state.completedParts;

  // J13 力竭孤立狂跨幕保留 50% 永久层数
  const nextJokers = state.jokers.map((j) => {
    if (j.jokerId === 'J13') {
      const carried = Math.floor(
        (j.stacks + state.actStats.isolationSets) * 0.5
      );
      return { ...j, stacks: carried };
    }
    return j;
  });

  const nextRelics = state.relics.includes(relicId)
    ? state.relics
    : [...state.relics, relicId];

  const nextState: GameState = {
    ...state,
    act: nextAct,
    waveIndex: 0,
    todayPart: null,
    completedParts: nextCompleted,
    armyMaxHp: nextMaxHp,
    armyHp: nextMaxHp,
    waveAttempted: false,
    pendingRelicChoices: null,
    actCleared: false,
    relics: nextRelics,
    jokers: nextJokers,
    todaySets: [],
    activeSubstituteFor: {},
    actStats: {
      setsLogged: 0,
      isolationSets: 0,
      substitutesUsed: 0,
      subActionIds: [],
      prActionIds: []
    }
  };

  nextState.shopOffers = generateShopOffers(nextState, rng);
  return nextState;
}

/** 重开一局三幕远征（永久保留真实健身历史基准与 PR） */
export function startNewExpedition(state: GameState): GameState {
  return createInitialGameState(state.workoutHistory, state.soundEnabled);
}
