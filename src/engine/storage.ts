import { MAX_ASCENSION } from '../data/ascension';
import { GameState, MetaProgress, PromotionId } from '../types/game';
import { createInitialGameState, STATE_VERSION } from './campaign';

export const STORAGE_KEY = 'iron_slot_roguelike_v1_save';
export const META_STORAGE_KEY = 'iron_slot_roguelike_v2_meta';

export function createDefaultMetaProgress(): MetaProgress {
  return {
    unlockedAscension: 0,
    discoveredJokers: [],
    discoveredPromotions: [],
    defeatedBosses: [],
    totalRunsWon: 0,
    highestSingleHit: 0
  };
}

export function loadMetaProgress(): MetaProgress {
  try {
    const raw = localStorage.getItem(META_STORAGE_KEY);
    if (!raw) return createDefaultMetaProgress();
    const parsed = JSON.parse(raw) as Partial<MetaProgress>;
    const base = createDefaultMetaProgress();
    return {
      ...base,
      ...parsed,
      discoveredJokers: Array.isArray(parsed.discoveredJokers)
        ? parsed.discoveredJokers
        : [],
      discoveredPromotions: Array.isArray(parsed.discoveredPromotions)
        ? parsed.discoveredPromotions
        : [],
      defeatedBosses: Array.isArray(parsed.defeatedBosses)
        ? parsed.defeatedBosses
        : []
    };
  } catch {
    return createDefaultMetaProgress();
  }
}

export function saveMetaProgress(meta: MetaProgress): void {
  try {
    localStorage.setItem(META_STORAGE_KEY, JSON.stringify(meta));
  } catch {
    // 忽略 Safari 隐私模式或满额错误
  }
}

export function syncMetaFromState(
  prev: MetaProgress,
  state: GameState
): MetaProgress {
  const jokersSet = new Set(prev.discoveredJokers);
  state.jokers.forEach((j) => jokersSet.add(j.jokerId));

  const promoSet = new Set<PromotionId>(prev.discoveredPromotions);
  state.army.forEach((u) => {
    if (u?.promotionId) promoSet.add(u.promotionId);
  });

  return {
    ...prev,
    discoveredJokers: Array.from(jokersSet),
    discoveredPromotions: Array.from(promoSet),
    highestSingleHit: Math.max(prev.highestSingleHit, state.runStats.maxSingleHit)
  };
}

export function unlockAscensionOnVictory(
  prev: MetaProgress,
  clearedAscension: number
): MetaProgress {
  const nextUnlock = Math.min(
    MAX_ASCENSION,
    Math.max(prev.unlockedAscension, clearedAscension + 1)
  );
  return {
    ...prev,
    unlockedAscension: nextUnlock,
    totalRunsWon: prev.totalRunsWon + 1
  };
}

function mergeWithDefaults(parsed: Partial<GameState>): GameState {
  const base = createInitialGameState(
    parsed.workoutHistory ?? {},
    parsed.soundEnabled ?? false,
    typeof parsed.ascension === 'number' ? parsed.ascension : 0
  );
  const merged: GameState = {
    ...base,
    ...parsed,
    version: STATE_VERSION,
    actStats: { ...base.actStats, ...(parsed.actStats ?? {}) },
    runStats: { ...base.runStats, ...(parsed.runStats ?? {}) },
    army: Array.isArray(parsed.army)
      ? parsed.army.map((u) =>
          u
            ? {
                ...u,
                imprints: Array.isArray(u.imprints) ? u.imprints : [],
                promotionId: u.promotionId ?? null
              }
            : null
        )
      : base.army
  };

  if (typeof parsed.starterPicked !== 'boolean') {
    merged.starterPicked =
      merged.army.some((u) => u !== null) ||
      merged.waveIndex > 0 ||
      merged.act > 1;
  }
  if (typeof parsed.waveSpinLimit !== 'number') {
    merged.waveSpinLimit = merged.waveIndex >= 4 ? 999 : 4;
  }
  if (typeof parsed.waveSpinsUsed !== 'number') {
    merged.waveSpinsUsed = 0;
  }
  if (typeof parsed.pendingPromotionSlot !== 'number') {
    merged.pendingPromotionSlot = null;
  }
  if (
    parsed.restDurationSec !== 60 &&
    parsed.restDurationSec !== 90 &&
    parsed.restDurationSec !== 120
  ) {
    merged.restDurationSec = 90;
  }
  if (typeof parsed.restEndsAt !== 'number') {
    merged.restEndsAt = null;
  }
  return merged;
}

export function loadSavedState(): GameState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialGameState();
    const parsed = JSON.parse(raw) as Partial<GameState>;
    if (!parsed || typeof parsed !== 'object') {
      return createInitialGameState();
    }
    return mergeWithDefaults(parsed);
  } catch {
    return createInitialGameState();
  }
}

export function saveGameState(state: GameState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // 忽略 Safari 隐私模式或满额错误
  }
}

export function exportSaveJson(state: GameState): string {
  return JSON.stringify(state);
}

export function importSaveJson(rawText: string): {
  ok: boolean;
  state?: GameState;
  error?: string;
} {
  try {
    const parsed = JSON.parse(rawText.trim()) as Partial<GameState>;
    if (
      !parsed ||
      typeof parsed !== 'object' ||
      !Array.isArray(parsed.army) ||
      !Array.isArray(parsed.jokers) ||
      typeof parsed.gold !== 'number'
    ) {
      return { ok: false, error: '存档结构无效，请确认粘贴了完整的 JSON 文本' };
    }
    return {
      ok: true,
      state: mergeWithDefaults(parsed)
    };
  } catch {
    return { ok: false, error: 'JSON 解析失败，请检查格式是否完整' };
  }
}
