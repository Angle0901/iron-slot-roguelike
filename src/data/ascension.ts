export interface AscensionConfig {
  level: number;
  name: string;
  desc: string;
  enemyHpMult: number;
  enemyAtkMult: number;
  waveSpinLimit: number;
  shopPriceMult: number;
}

export const MAX_ASCENSION = 5;

export const ASCENSION_LEVELS: AscensionConfig[] = [
  {
    level: 0,
    name: 'A0 · 标准热身',
    desc: '标准三幕难度，每关前4波 4 杆配额',
    enemyHpMult: 1.0,
    enemyAtkMult: 1.0,
    waveSpinLimit: 4,
    shopPriceMult: 1.0
  },
  {
    level: 1,
    name: 'A1 · 铁片加重',
    desc: '全敌方血量 ×1.2',
    enemyHpMult: 1.2,
    enemyAtkMult: 1.0,
    waveSpinLimit: 4,
    shopPriceMult: 1.0
  },
  {
    level: 2,
    name: 'A2 · 强力反击',
    desc: '全敌方血量 ×1.2 且反击伤害 ×1.15',
    enemyHpMult: 1.2,
    enemyAtkMult: 1.15,
    waveSpinLimit: 4,
    shopPriceMult: 1.0
  },
  {
    level: 3,
    name: 'A3 · 紧凑配额',
    desc: '前4波每关限 3 杆（叠加 A1~A2）',
    enemyHpMult: 1.2,
    enemyAtkMult: 1.15,
    waveSpinLimit: 3,
    shopPriceMult: 1.0
  },
  {
    level: 4,
    name: 'A4 · 通胀商店',
    desc: '商店小丑牌涨价 20%（叠加 A1~A3）',
    enemyHpMult: 1.2,
    enemyAtkMult: 1.15,
    waveSpinLimit: 3,
    shopPriceMult: 1.2
  },
  {
    level: 5,
    name: 'A5 · 极限力竭',
    desc: '全敌方血量飙升至 ×1.56（叠加全部限制）',
    enemyHpMult: 1.56,
    enemyAtkMult: 1.15,
    waveSpinLimit: 3,
    shopPriceMult: 1.2
  }
];

export function getAscensionConfig(level: number): AscensionConfig {
  const idx = Math.max(0, Math.min(MAX_ASCENSION, Math.floor(level)));
  return ASCENSION_LEVELS[idx];
}
