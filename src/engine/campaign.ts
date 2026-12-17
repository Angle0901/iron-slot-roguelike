import { getCoreActionsByPart } from '../data/actions';
import { getAscensionConfig } from '../data/ascension';
import { ECONOMY_CONFIG } from '../data/reels';
import { RELICS_LIST } from '../data/relics';
import { STARTER_SQUADS, StarterSquadDef } from '../data/units';
import {
  ActionHistoryMap,
  GameState,
  RelicId,
  TrainingPart
} from '../types/game';
import { createArmyUnit } from './army';
import { generateShopOffers } from './shop';

export const STATE_VERSION = 2;

export function getArmyMaxHpForAct(act: 1 | 2 | 3): number {
  if (act === 1) return 100;
  if (act === 2) return 160;
  return 240;
}

export function createInitialGameState(
  preservedHistory: ActionHistoryMap = {},
  soundEnabled: boolean = false,
  ascension: number = 0
): GameState {
  const ascCfg = getAscensionConfig(ascension);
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
    ascension: ascCfg.level,
    todayPart: null,
    completedParts: [],
    starterPicked: false,
    pendingPromotionSlot: null,
    waveSpinLimit: ascCfg.waveSpinLimit,
    waveSpinsUsed: 0,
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
      compoundSets: 0,
      machineSets: 0,
      isolationSets: 0,
      overperformSets: 0,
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
      totalSavedSpins: 0,
      totalOverperformSets: 0,
      totalEmptySpins: 0,
      totalShopRerolls: 0,
      maxSingleHit: 0
    },
    todaySets: [],
    workoutHistory: preservedHistory,

    selectedActionId: 'chest_bb_bench',
    activeSubstituteFor: {},
    soundEnabled,
    restTimerStartedAt: null,
    restDurationSec: 90,
    restEndsAt: null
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

/** 切换本局进阶难度（仅限第 1 幕第 1 波未开战前调整） */
export function setExpeditionAscension(
  state: GameState,
  ascension: number
): GameState {
  const cfg = getAscensionConfig(ascension);
  return {
    ...state,
    ascension: cfg.level,
    waveSpinLimit:
      state.waveIndex >= 4 ? ECONOMY_CONFIG.bossWaveSpinLimit : cfg.waveSpinLimit
  };
}

/** 选择开局 3 选 1 初始 2 兵小队，避免 0 兵起手坐牢 */
export function pickStarterSquad(
  state: GameState,
  squadId: StarterSquadDef['id']
): GameState {
  const squad =
    STARTER_SQUADS.find((s) => s.id === squadId) ?? STARTER_SQUADS[0];
  const nextArmy = [...state.army];
  nextArmy[0] = createArmyUnit(squad.units[0], 1);
  nextArmy[1] = createArmyUnit(squad.units[1], 1);
  return {
    ...state,
    starterPicked: true,
    army: nextArmy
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
    const nextWaveIdx = state.waveIndex + 1;
    const ascCfg = getAscensionConfig(state.ascension);
    return {
      ...state,
      waveIndex: nextWaveIdx,
      waveSpinsUsed: 0,
      waveSpinLimit:
        nextWaveIdx >= 4
          ? ECONOMY_CONFIG.bossWaveSpinLimit
          : ascCfg.waveSpinLimit,
      waveAttempted: false,
      shopOffers: generateShopOffers(state, rng)
    };
  }

  if (state.act < 3) {
    const choices = rollRelicChoices(state.relics, rng);
    return {
      ...state,
      actCleared: true,
      pendingRelicChoices: choices
    };
  }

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
  const ascCfg = getAscensionConfig(state.ascension);
  const nextCompleted =
    state.todayPart && !state.completedParts.includes(state.todayPart)
      ? [...state.completedParts, state.todayPart]
      : state.completedParts;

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
  const bonusNudgeFromVisor = nextRelics.includes('visor') ? 2 : 0;

  const nextState: GameState = {
    ...state,
    act: nextAct,
    waveIndex: 0,
    waveSpinsUsed: 0,
    waveSpinLimit: ascCfg.waveSpinLimit,
    todayPart: null,
    completedParts: nextCompleted,
    nudges: state.nudges + bonusNudgeFromVisor,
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
      compoundSets: 0,
      machineSets: 0,
      isolationSets: 0,
      overperformSets: 0,
      substitutesUsed: 0,
      subActionIds: [],
      prActionIds: []
    }
  };

  nextState.shopOffers = generateShopOffers(nextState, rng);
  return nextState;
}

/** 重开一局三幕远征（永久保留真实健身历史基准与 PR） */
export function startNewExpedition(
  state: GameState,
  ascension: number = state.ascension
): GameState {
  return createInitialGameState(
    state.workoutHistory,
    state.soundEnabled,
    ascension
  );
}
