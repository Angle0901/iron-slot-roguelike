import { GameState } from '../types/game';
import { createInitialGameState, STATE_VERSION } from './campaign';

export const STORAGE_KEY = 'iron_slot_roguelike_v1_save';

function mergeWithDefaults(parsed: Partial<GameState>): GameState {
  const base = createInitialGameState(parsed.workoutHistory ?? {});
  const merged: GameState = {
    ...base,
    ...parsed,
    version: STATE_VERSION,
    actStats: { ...base.actStats, ...(parsed.actStats ?? {}) },
    runStats: { ...base.runStats, ...(parsed.runStats ?? {}) }
  };
  // 兼容 V1 老存档：如果没写 starterPicked 但已有兵或推进过进度，视为已选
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
  return merged;
}

export function loadSavedState(): GameState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialGameState();
    const parsed = JSON.parse(raw) as Partial<GameState>;
    if (!parsed || typeof parsed !== 'object' || parsed.version !== STATE_VERSION) {
      return createInitialGameState(parsed?.workoutHistory ?? {});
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
