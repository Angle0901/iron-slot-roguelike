import { SymbolId, UnitId } from '../types/game';

/** 16:9 冷峻哥特铁馆主舞台背景（使用相对路径适配 GitHub Pages） */
export const ARENA_BG_URL = './art/arena_bg.webp';

/** 我方 5 大基础兵种手绘墨线立绘 */
export const UNIT_ART_MAP: Record<UnitId, string> = {
  shield: './art/unit_shield.png',
  ranger: './art/unit_ranger.png',
  mage: './art/unit_mage.png',
  banner: './art/unit_banner.png',
  devourer: './art/unit_devourer.png'
};

/** 3×3 老虎机滚轴木刻图标（含万能星徽） */
export const SYMBOL_ART_MAP: Record<SymbolId, string> = {
  shield: './art/sym_shield.png',
  ranger: './art/sym_ranger.png',
  mage: './art/sym_mage.png',
  banner: './art/sym_banner.png',
  devourer: './art/sym_devourer.png',
  wild: './art/sym_wild.png'
};

/** 敌方核心立绘 */
export const ENEMY_ART_URLS = {
  golem: './art/enemy_golem.png',
  wraith: './art/enemy_wraith.png',
  boss3: './art/boss_act3.png'
} as const;

/** public/art 目录下完整 15 个视觉资产清单 */
export const ALL_ART_FILES: readonly string[] = [
  'arena_bg.webp',
  'unit_shield.png',
  'unit_ranger.png',
  'unit_mage.png',
  'unit_banner.png',
  'unit_devourer.png',
  'enemy_golem.png',
  'enemy_wraith.png',
  'boss_act3.png',
  'sym_shield.png',
  'sym_ranger.png',
  'sym_mage.png',
  'sym_banner.png',
  'sym_devourer.png',
  'sym_wild.png'
];

export interface WaveEnemyArtSpec {
  url: string;
  variantClass: string;
  heightPx: number;
  isBoss: boolean;
}

/**
 * 3 幕 × 5 波敌方视觉映射：
 * - 第一幕 Boss 复用冷峻石魔典狱长（深铁猩红暗影变体）
 * - 第二幕 Boss 复用深渊幽灵领主（苍骨深红威压变体）
 * - 第三幕 Boss 独占终局铁砧巨像原画
 */
export function getWaveEnemyArt(
  act: 1 | 2 | 3,
  waveIndex: number
): WaveEnemyArtSpec {
  const isBoss = waveIndex >= 4;
  const isElite = waveIndex === 2;

  if (act === 1) {
    if (isBoss) {
      return {
        url: ENEMY_ART_URLS.golem,
        variantClass: 'enemy-var-warden',
        heightPx: 130,
        isBoss: true
      };
    }
    const useGolem = waveIndex % 2 === 0;
    return {
      url: useGolem ? ENEMY_ART_URLS.golem : ENEMY_ART_URLS.wraith,
      variantClass: isElite ? 'enemy-var-elite' : 'enemy-var-normal',
      heightPx: isElite ? 106 : 96,
      isBoss: false
    };
  }

  if (act === 2) {
    if (isBoss) {
      return {
        url: ENEMY_ART_URLS.wraith,
        variantClass: 'enemy-var-abyss',
        heightPx: 134,
        isBoss: true
      };
    }
    const useWraith = waveIndex % 2 === 0;
    return {
      url: useWraith ? ENEMY_ART_URLS.wraith : ENEMY_ART_URLS.golem,
      variantClass: isElite ? 'enemy-var-elite' : 'enemy-var-normal',
      heightPx: isElite ? 110 : 100,
      isBoss: false
    };
  }

  // 第 3 幕
  if (isBoss) {
    return {
      url: ENEMY_ART_URLS.boss3,
      variantClass: 'enemy-var-colossus',
      heightPx: 144,
      isBoss: true
    };
  }

  const useGolem = waveIndex % 2 === 0;
  return {
    url: useGolem ? ENEMY_ART_URLS.golem : ENEMY_ART_URLS.wraith,
    variantClass: 'enemy-var-elite',
    heightPx: isElite ? 114 : 106,
    isBoss: false
  };
}
