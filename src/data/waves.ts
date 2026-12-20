import { WaveDef } from '../types/game';

export const WAVES_CONFIG: WaveDef[] = [
  // ================= Act 1 =================
  {
    act: 1,
    waveIndex: 0,
    name: '1-1 锈链石魔',
    hp: 320,
    atk: 12,
    rewardGold: 10,
    isElite: false,
    isBoss: false,
    bossMechanic: 'none'
  },
  {
    act: 1,
    waveIndex: 1,
    name: '1-2 枯骨剑灵',
    hp: 1200,
    atk: 20,
    rewardGold: 12,
    isElite: false,
    isBoss: false,
    bossMechanic: 'none'
  },
  {
    act: 1,
    waveIndex: 2,
    name: '1-3 锁链骸骨猎犬（精英）',
    hp: 3600,
    atk: 28,
    rewardGold: 18,
    isElite: true,
    isBoss: false,
    bossMechanic: 'none',
    mechanicDesc: '精英奖励：首杀额外赠送 1 张免费刷店券'
  },
  {
    act: 1,
    waveIndex: 3,
    name: '1-4 铁枷行刑官',
    hp: 10000,
    atk: 35,
    rewardGold: 15,
    isElite: false,
    isBoss: false,
    bossMechanic: 'none'
  },
  {
    act: 1,
    waveIndex: 4,
    name: '1-5 Boss·铁枷石魔典狱长',
    hp: 32000,
    atk: 42,
    rewardGold: 30,
    isElite: false,
    isBoss: true,
    bossMechanic: 'act1_heavy_r2',
    mechanicDesc: '第2回合蓄力重击（反击提升至 65）！通关开启 3 选 1 Boss 遗物宝箱'
  },

  // ================= Act 2 =================
  {
    act: 2,
    waveIndex: 0,
    name: '2-1 锈铁双枷猎犬',
    hp: 45000,
    atk: 40,
    rewardGold: 15,
    isElite: false,
    isBoss: false,
    bossMechanic: 'none'
  },
  {
    act: 2,
    waveIndex: 1,
    name: '2-2 铁甲岩傀',
    hp: 90000,
    atk: 48,
    rewardGold: 18,
    isElite: false,
    isBoss: false,
    bossMechanic: 'none'
  },
  {
    act: 2,
    waveIndex: 2,
    name: '2-3 黑铁斩首卫（精英）',
    hp: 160000,
    atk: 56,
    rewardGold: 25,
    isElite: true,
    isBoss: false,
    bossMechanic: 'none',
    mechanicDesc: '精英奖励：首杀额外赠送 1 张免费刷店券'
  },
  {
    act: 2,
    waveIndex: 3,
    name: '2-4 绞链怨魂',
    hp: 260000,
    atk: 64,
    rewardGold: 20,
    isElite: false,
    isBoss: false,
    bossMechanic: 'none'
  },
  {
    act: 2,
    waveIndex: 4,
    name: '2-5 Boss·深渊枷锁领主',
    hp: 480000,
    atk: 72,
    rewardGold: 45,
    isElite: false,
    isBoss: true,
    bossMechanic: 'act2_steal_and_lock',
    mechanicDesc: '每回合窃取我方20%护盾并封印最左侧小丑牌！请先调整小丑牌站位'
  },

  // ================= Act 3 =================
  {
    act: 3,
    waveIndex: 0,
    name: '3-1 圣殿铁砧处刑者',
    hp: 600000,
    atk: 75,
    rewardGold: 20,
    isElite: false,
    isBoss: false,
    bossMechanic: 'none'
  },
  {
    act: 3,
    waveIndex: 1,
    name: '3-2 灰烬炼狱铁犬',
    hp: 1050000,
    atk: 85,
    rewardGold: 22,
    isElite: false,
    isBoss: false,
    bossMechanic: 'none'
  },
  {
    act: 3,
    waveIndex: 2,
    name: '3-3 黑曜锁链巨傀（精英）',
    hp: 1650000,
    atk: 95,
    rewardGold: 30,
    isElite: true,
    isBoss: false,
    bossMechanic: 'none',
    mechanicDesc: '精英奖励：首杀额外赠送 1 张免费刷店券'
  },
  {
    act: 3,
    waveIndex: 3,
    name: '3-4 铁砧殿前死灵',
    hp: 2400000,
    atk: 105,
    rewardGold: 25,
    isElite: false,
    isBoss: false,
    bossMechanic: 'none'
  },
  {
    act: 3,
    waveIndex: 4,
    name: '3-5 终焉巨像·荆棘铁砧',
    hp: 3600000,
    atk: 115,
    rewardGold: 0,
    isElite: false,
    isBoss: true,
    bossMechanic: 'act3_three_phases',
    mechanicDesc: 'R1 铁甲减伤20% ｜ R2 全场重击 165 ｜ R3 核心暴露承伤 ×1.5！'
  }
];

export function getWaveDef(act: 1 | 2 | 3, waveIndex: number): WaveDef {
  const found = WAVES_CONFIG.find(
    (w) => w.act === act && w.waveIndex === waveIndex
  );
  if (!found) {
    return WAVES_CONFIG[WAVES_CONFIG.length - 1];
  }
  return found;
}
