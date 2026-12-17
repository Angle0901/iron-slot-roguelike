import { GameState } from '../types/game';
import { createInitialGameState, STATE_VERSION } from './campaign';

export const STORAGE_KEY = 'iron_slot_roguelike_v1_save';

export function loadSavedState(): GameState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialGameState();
    const parsed = JSON.parse(raw) as Partial<GameState>;
    if (!parsed || typeof parsed !== 'object' || parsed.version !== STATE_VERSION) {
      return createInitialGameState(parsed?.workoutHistory ?? {});
    }
    const base = createInitialGameState(parsed.workoutHistory ?? {});
    return {
      ...base,
      ...parsed,
      actStats: { ...base.actStats, ...(parsed.actStats ?? {}) },
      runStats: { ...base.runStats, ...(parsed.runStats ?? {}) }
    };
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
    const base = createInitialGameState(parsed.workoutHistory ?? {});
    return {
      ok: true,
      state: {
        ...base,
        ...parsed,
        version: STATE_VERSION,
        actStats: { ...base.actStats, ...(parsed.actStats ?? {}) },
        runStats: { ...base.runStats, ...(parsed.runStats ?? {}) }
      }
    };
  } catch {
    return { ok: false, error: 'JSON 解析失败，请检查格式是否完整' };
  }
}
