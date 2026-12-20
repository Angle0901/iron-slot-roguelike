import { SymbolId, UnitId } from '../types/game';

/** 16:9 冷峻哥特铁馆主舞台背景（使用相对路径适配 GitHub Pages） */
export const ARENA_BG_URL = './art/arena_bg.webp';

/** 我方 5 大基础兵种待机手绘墨线立绘 */
export const UNIT_ART_MAP: Record<UnitId, string> = {
  shield: './art/unit_shield.png',
  ranger: './art/unit_ranger.png',
  mage: './art/unit_mage.png',
  banner: './art/unit_banner.png',
  devourer: './art/unit_devourer.png'
};

/** 我方 5 大基础兵种攻击爆发姿势图（与待机图同画风同朝向） */
export const UNIT_ATTACK_ART_MAP: Record<UnitId, string> = {
  shield: './art/unit_shield_atk.png',
  ranger: './art/unit_ranger_atk.png',
  mage: './art/unit_mage_atk.png',
  banner: './art/unit_banner_atk.png',
  devourer: './art/unit_devourer_atk.png'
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

/** 敌方核心立绘（4 小怪 + 3 独立幕尾 Boss） */
export const ENEMY_ART_URLS = {
  golem: './art/enemy_golem.png',
  wraith: './art/enemy_wraith.png',
  hound: './art/enemy_hound.png',
  executioner: './art/enemy_executioner.png',
  boss1: './art/boss_act1.png',
  boss2: './art/boss_act2.png',
  boss3: './art/boss_act3.png'
} as const;

/** public/art 目录下完整 24 个视觉资产清单 */
export const ALL_ART_FILES: readonly string[] = [
  'arena_bg.webp',
  'unit_shield.png',
  'unit_ranger.png',
  'unit_mage.png',
  'unit_banner.png',
  'unit_devourer.png',
  'unit_shield_atk.png',
  'unit_ranger_atk.png',
  'unit_mage_atk.png',
  'unit_banner_atk.png',
  'unit_devourer_atk.png',
  'enemy_golem.png',
  'enemy_wraith.png',
  'enemy_hound.png',
  'enemy_executioner.png',
  'boss_act1.png',
  'boss_act2.png',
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
 * 3 幕 × 5 波敌方视觉映射（全部使用独立造型，不再复用 Boss）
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
        url: ENEMY_ART_URLS.boss1,
        variantClass: 'enemy-var-warden',
        heightPx: 134,
        isBoss: true
      };
    }
    const order = [
      ENEMY_ART_URLS.golem,
      ENEMY_ART_URLS.wraith,
      ENEMY_ART_URLS.hound,
      ENEMY_ART_URLS.executioner
    ];
    return {
      url: order[waveIndex] ?? ENEMY_ART_URLS.golem,
      variantClass: isElite ? 'enemy-var-elite' : 'enemy-var-normal',
      heightPx: isElite ? 98 : waveIndex === 3 ? 106 : 98,
      isBoss: false
    };
  }

  if (act === 2) {
    if (isBoss) {
      return {
        url: ENEMY_ART_URLS.boss2,
        variantClass: 'enemy-var-abyss',
        heightPx: 138,
        isBoss: true
      };
    }
    const order = [
      ENEMY_ART_URLS.hound,
      ENEMY_ART_URLS.golem,
      ENEMY_ART_URLS.executioner,
      ENEMY_ART_URLS.wraith
    ];
    return {
      url: order[waveIndex] ?? ENEMY_ART_URLS.wraith,
      variantClass: isElite ? 'enemy-var-elite' : 'enemy-var-normal',
      heightPx: isElite ? 114 : waveIndex === 0 ? 92 : 102,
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
  const order = [
    ENEMY_ART_URLS.executioner,
    ENEMY_ART_URLS.hound,
    ENEMY_ART_URLS.golem,
    ENEMY_ART_URLS.wraith
  ];
  return {
    url: order[waveIndex] ?? ENEMY_ART_URLS.golem,
    variantClass: 'enemy-var-elite',
    heightPx: isElite ? 114 : waveIndex === 1 ? 96 : 108,
    isBoss: false
  };
}
