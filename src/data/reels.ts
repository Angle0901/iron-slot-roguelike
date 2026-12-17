import { SlotLineDef, SymbolId } from '../types/game';

/**
 * 3 条 12 格基础环形滚轴模板：
 * - 每条含 5 基础兵种各 2 格 + 2 个 'wild' 固定在索引 2 与 8
 * - 严格错开无相邻 [X, wild, X] 夹心，全遍历 1728 态裸抽命中率精确 57.41%（多连线率 20.37%）
 */
export const BASE_REEL_STRIPS: [SymbolId[], SymbolId[], SymbolId[]] = [
  [
    'shield',
    'ranger',
    'wild',
    'mage',
    'banner',
    'devourer',
    'shield',
    'ranger',
    'wild',
    'mage',
    'banner',
    'devourer'
  ],
  [
    'ranger',
    'mage',
    'wild',
    'banner',
    'devourer',
    'shield',
    'ranger',
    'mage',
    'wild',
    'banner',
    'devourer',
    'shield'
  ],
  [
    'mage',
    'banner',
    'wild',
    'devourer',
    'shield',
    'ranger',
    'mage',
    'banner',
    'wild',
    'devourer',
    'shield',
    'ranger'
  ]
];

export const REEL_LENGTH = 12;

/** 8 条 3×3 连线（横3 + 竖3 + 斜2） */
export const SLOT_LINES: SlotLineDef[] = [
  { id: 'row0', label: '上横线', coords: [[0, 0], [0, 1], [0, 2]] },
  { id: 'row1', label: '中横线', coords: [[1, 0], [1, 1], [1, 2]] },
  { id: 'row2', label: '下横线', coords: [[2, 0], [2, 1], [2, 2]] },
  { id: 'col0', label: '左竖线', coords: [[0, 0], [1, 0], [2, 0]] },
  { id: 'col1', label: '中竖线', coords: [[0, 1], [1, 1], [2, 1]] },
  { id: 'col2', label: '右竖线', coords: [[0, 2], [1, 2], [2, 2]] },
  { id: 'diag0', label: '主斜线', coords: [[0, 0], [1, 1], [2, 2]] },
  { id: 'diag1', label: '副斜线', coords: [[2, 0], [1, 1], [0, 2]] }
];

export const ECONOMY_CONFIG = {
  buySpinCost: 8,
  buyNudgeCost: 6,
  shopRerollCost: 6,
  unitSellGold: 5,
  emptySpinGold: 4,
  anvilMaxCharge: 2,
  maxFreeRerolls: 3,
  softCapSets: 20,
  maxSubRewardsPerAct: 3,
  armyMaxSlots: 5,
  baseJokerSlots: 5,
  beltJokerSlots: 6,
  waveSpinLimitBase: 4,
  bossWaveSpinLimit: 999,
  defeatExtraSpins: 2,
  speedBonusGoldPerSpin: 5
};
