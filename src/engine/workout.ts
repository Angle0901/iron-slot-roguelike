import { ACTIONS_MAP } from '../data/actions';
import { ECONOMY_CONFIG } from '../data/reels';
import {
  ActionDef,
  ActionHistoryEntry,
  GameState,
  WorkoutSetRecord
} from '../types/game';
import { grantExpToTopUnit, makeUid } from './army';

export interface WorkoutPreview {
  effectiveVolume: number;
  baselineVolume: number;
  ratio: number;
  perfMult: number;
  isPR: boolean;
  isSoftCapped: boolean;
  isSubFirstReward: boolean;
  goldEarned: number;
  spinsEarned: number;
  goldSpinsEarned: number;
  nudgesEarned: number;
  expEarned: number;
  rerollEarned: number;
  e1rm: number;
  nextPrHint: string;
}

/** 计算有效训练重量（自重/助力动作加 60kg 基准体质量，最低 15kg） */
export function getEffectiveWeight(action: ActionDef, inputWeight: number): number {
  if (action.weightMode === 'bodyweight_plus') {
    return Math.max(15, 60 + inputWeight);
  }
  return Math.max(1, inputWeight);
}

/** 计算单组有效容量 */
export function calcEffectiveVolume(
  action: ActionDef,
  inputWeight: number,
  reps: number
): number {
  const effW = getEffectiveWeight(action, inputWeight);
  return Math.round(effW * Math.max(1, reps) * 10) / 10;
}

/** Epley 估算 1RM */
export function calcEstimated1RM(
  action: ActionDef,
  inputWeight: number,
  reps: number
): number {
  const effW = getEffectiveWeight(action, inputWeight);
  const safeReps = Math.max(1, reps);
  return Math.round(effW * (1 + safeReps / 30) * 10) / 10;
}

/** 近 3 次历史单组平均容量 */
export function getActionBaselineVolume(
  entry: ActionHistoryEntry | undefined,
  fallbackVolume: number
): number {
  if (!entry || entry.recentVolumes.length === 0) {
    return fallbackVolume;
  }
  const slice = entry.recentVolumes.slice(-3);
  const sum = slice.reduce((acc, v) => acc + v, 0);
  return Math.max(1, sum / slice.length);
}

/** 根据容量比率得出分段表现倍率 */
export function getPerfMultiplier(ratio: number): number {
  if (ratio < 0.7) return 0.75;
  if (ratio < 0.95) return 0.9;
  if (ratio <= 1.08) return 1.0;
  if (ratio <= 1.25) return 1.15;
  return 1.25;
}

/** 判定本组是否达成真实 PR（需已有历史记录，且本幕该动作尚未拿过 PR） */
export function checkIsTruePR(
  state: GameState,
  action: ActionDef,
  weight: number,
  reps: number
): { isPR: boolean; e1rm: number; nextPrHint: string } {
  const e1rm = calcEstimated1RM(action, weight, reps);
  const entry = state.workoutHistory[action.id];

  if (!entry || entry.recentVolumes.length === 0) {
    return {
      isPR: false,
      e1rm,
      nextPrHint: '首组建立个人基准，下次超越即可破 PR'
    };
  }

  const alreadyPRThisAct = state.actStats.prActionIds.includes(action.id);
  const weightKey = String(weight);
  const prevRepsAtWeight = entry.bestRepsByWeight[weightKey] ?? 0;

  const beatsE1RM = e1rm > entry.bestE1RM + 0.05;
  const beatsSameWeightReps = prevRepsAtWeight > 0 && reps > prevRepsAtWeight;
  const isPR = !alreadyPRThisAct && (beatsE1RM || beatsSameWeightReps);

  let nextPrHint = '';
  if (alreadyPRThisAct) {
    nextPrHint = '本趟该动作已达成 PR 🔥';
  } else if (isPR) {
    nextPrHint = '即将打破历史 PR！送金杆 +10💰 🔥';
  } else if (prevRepsAtWeight > 0) {
    nextPrHint = `同重做 ${prevRepsAtWeight + 1} 次或更高重量即破 PR`;
  } else {
    nextPrHint = `当前最高估算 1RM: ${entry.bestE1RM}kg`;
  }

  return { isPR, e1rm, nextPrHint };
}

/** 预估打出本组将会获得的资源（同时用于 UI 按钮即时显示） */
export function previewWorkoutSet(
  state: GameState,
  actionId: string,
  weight: number,
  reps: number,
  isSubstitute: boolean
): WorkoutPreview {
  const action = ACTIONS_MAP[actionId];
  const effectiveVolume = calcEffectiveVolume(action, weight, reps);
  const entry = state.workoutHistory[actionId];
  const baselineVolume = getActionBaselineVolume(entry, effectiveVolume);
  const ratio = effectiveVolume / Math.max(1, baselineVolume);
  const perfMult = getPerfMultiplier(ratio);

  const isSoftCapped = state.actStats.setsLogged >= ECONOMY_CONFIG.softCapSets;
  const softFactor = isSoftCapped ? 0.5 : 1;

  let baseGold = 6;
  let baseSpins = 1;
  let nudgesEarned = 0;
  let expEarned = 0;

  if (action.category === 'compound') {
    baseGold = 12;
    baseSpins = 1;
    expEarned = 5;
  } else if (action.category === 'machine') {
    baseGold = 8;
    baseSpins = 2;
  } else {
    baseGold = 6;
    baseSpins = 1;
    nudgesEarned = 1;
  }

  let goldEarned = Math.max(1, Math.round(baseGold * perfMult * softFactor));
  let spinsEarned = Math.max(1, Math.round(baseSpins * softFactor));
  if (action.category === 'machine' && !isSoftCapped) {
    spinsEarned = 2;
  }

  // 每 2 组孤立送 +1 免费刷店券（受上限 3 控制）
  let rerollEarned = 0;
  if (
    action.category === 'isolation' &&
    (state.actStats.isolationSets + 1) % 2 === 0 &&
    state.freeRerolls < ECONOMY_CONFIG.maxFreeRerolls
  ) {
    rerollEarned = 1;
  }

  // 真实 PR 红利
  const { isPR, e1rm, nextPrHint } = checkIsTruePR(
    state,
    action,
    weight,
    reps
  );
  let goldSpinsEarned = 0;
  if (isPR) {
    goldSpinsEarned = 1;
    goldEarned += 10;
  }

  // 器械被占平替首组红利（每趟最多 3 次）
  const isSubFirstReward =
    isSubstitute &&
    !state.actStats.subActionIds.includes(actionId) &&
    state.actStats.substitutesUsed < ECONOMY_CONFIG.maxSubRewardsPerAct;

  if (isSubFirstReward) {
    nudgesEarned += 1;
    goldEarned += 5;
    if (state.jokers.some((j) => j.jokerId === 'J14')) {
      nudgesEarned += 1;
    }
  }

  return {
    effectiveVolume,
    baselineVolume,
    ratio,
    perfMult,
    isPR,
    isSoftCapped,
    isSubFirstReward,
    goldEarned,
    spinsEarned,
    goldSpinsEarned,
    nudgesEarned,
    expEarned,
    rerollEarned,
    e1rm,
    nextPrHint
  };
}

/** 记录一组真实训练并结算全部资源与历史 */
export function recordWorkoutSet(
  state: GameState,
  actionId: string,
  weight: number,
  reps: number,
  isSubstitute: boolean,
  nowTimestamp: number = Date.now()
): { state: GameState; record: WorkoutSetRecord; expTargetSlot: number | null } {
  const action = ACTIONS_MAP[actionId];
  const preview = previewWorkoutSet(state, actionId, weight, reps, isSubstitute);

  const prevEntry = state.workoutHistory[actionId];
  const weightKey = String(weight);
  const nextBestRepsByWeight = {
    ...(prevEntry?.bestRepsByWeight ?? {}),
    [weightKey]: Math.max(prevEntry?.bestRepsByWeight[weightKey] ?? 0, reps)
  };
  const nextEntry: ActionHistoryEntry = {
    recentVolumes: [
      ...(prevEntry?.recentVolumes ?? []),
      preview.effectiveVolume
    ].slice(-12),
    lastWeight: weight,
    lastReps: reps,
    bestE1RM: Math.max(prevEntry?.bestE1RM ?? 0, preview.e1rm),
    bestRepsByWeight: nextBestRepsByWeight
  };

  const record: WorkoutSetRecord = {
    id: makeUid('set'),
    timestamp: nowTimestamp,
    actionId,
    actionName: action.name,
    category: action.category,
    weight,
    reps,
    effectiveVolume: preview.effectiveVolume,
    perfMult: preview.perfMult,
    isPR: preview.isPR,
    isSubstitute,
    goldEarned: preview.goldEarned,
    spinsEarned: preview.spinsEarned,
    nudgesEarned: preview.nudgesEarned,
    expEarned: preview.expEarned,
    rerollEarned: preview.rerollEarned
  };

  let nextState: GameState = {
    ...state,
    gold: state.gold + preview.goldEarned,
    spins: state.spins + preview.spinsEarned,
    goldSpins: state.goldSpins + preview.goldSpinsEarned,
    nudges: state.nudges + preview.nudgesEarned,
    freeRerolls: Math.min(
      ECONOMY_CONFIG.maxFreeRerolls,
      state.freeRerolls + preview.rerollEarned
    ),
    workoutHistory: {
      ...state.workoutHistory,
      [actionId]: nextEntry
    },
    todaySets: [record, ...state.todaySets],
    actStats: {
      setsLogged: state.actStats.setsLogged + 1,
      compoundSets:
        state.actStats.compoundSets +
        (action.category === 'compound' ? 1 : 0),
      machineSets:
        state.actStats.machineSets +
        (action.category === 'machine' ? 1 : 0),
      isolationSets:
        state.actStats.isolationSets +
        (action.category === 'isolation' ? 1 : 0),
      overperformSets:
        state.actStats.overperformSets + (preview.perfMult >= 1.15 ? 1 : 0),
      substitutesUsed:
        state.actStats.substitutesUsed + (preview.isSubFirstReward ? 1 : 0),
      subActionIds: preview.isSubFirstReward
        ? [...state.actStats.subActionIds, actionId]
        : state.actStats.subActionIds,
      prActionIds: preview.isPR
        ? [...state.actStats.prActionIds, actionId]
        : state.actStats.prActionIds
    },
    runStats: {
      ...state.runStats,
      totalSetsLogged: state.runStats.totalSetsLogged + 1,
      totalSubstitutesUsed:
        state.runStats.totalSubstitutesUsed + (preview.isSubFirstReward ? 1 : 0),
      totalPRCount: state.runStats.totalPRCount + (preview.isPR ? 1 : 0),
      totalOverperformSets:
        state.runStats.totalOverperformSets +
        (preview.perfMult >= 1.15 ? 1 : 0),
      prActionIds:
        preview.isPR && !state.runStats.prActionIds.includes(actionId)
          ? [...state.runStats.prActionIds, actionId]
          : state.runStats.prActionIds
    },
    restTimerStartedAt: nowTimestamp,
    restEndsAt: nowTimestamp + state.restDurationSec * 1000
  };

  let expTargetSlot: number | null = null;
  if (preview.expEarned > 0) {
    const expRes = grantExpToTopUnit(nextState, preview.expEarned);
    nextState = expRes.state;
    expTargetSlot = expRes.targetIndex;
  }

  return { state: nextState, record, expTargetSlot };
}
