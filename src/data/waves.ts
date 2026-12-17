import { WaveDef } from '../types/game';

export const WAVES_CONFIG: WaveDef[] = [
  // ================= Act 1 =================
  {
    act: 1,
    waveIndex: 0,
    name: '1-1 铁锈史莱姆群',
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
    name: '1-2 杠铃片傀儡',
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
    name: '1-3 哑铃双头犬（精英）',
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
    name: '1-4 绳索绞杀者',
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
    name: '1-5 Boss·史密斯重锤守卫',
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
    name: '2-1 铁链巡逻兵',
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
    name: '2-2 哑铃重甲兵',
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
    name: '2-3 龙门双斧卫（精英）',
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
    name: '2-4 铁屑吞噬兽',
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
    name: '2-5 Boss·深渊龙门巨魔',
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
    name: '3-1 铁馆近卫军',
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
    name: '3-2 熔炉铁匠',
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
    name: '3-3 重铸双子像（精英）',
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
    name: '3-4 奥林匹斯门神',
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
    name: '3-5 终极巨像·奥林匹斯铁砧',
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
