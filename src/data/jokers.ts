import { JokerDef, JokerRarity } from '../types/game';

export const JOKER_SELL_RATIO = 0.5;

export const JOKER_RARITY_WEIGHTS: Record<JokerRarity, number> = {
  common: 60,
  rare: 30,
  epic: 10
};

export const JOKER_RARITY_LABELS: Record<JokerRarity, string> = {
  common: '普通',
  rare: '稀有',
  epic: '史诗'
};

export const JOKERS_LIST: JokerDef[] = [
  {
    id: 'J01',
    name: '钢板护胸',
    rarity: 'common',
    cost: 20,
    archetype: 'shield',
    icon: '🦺',
    desc: '每名出战的🛡️重盾铁卫额外 +15 护盾、+40 筹码'
  },
  {
    id: 'J02',
    name: '铁壁反震',
    rarity: 'rare',
    cost: 35,
    archetype: 'shield',
    icon: '🛡️',
    desc: '冲锋时总护盾×2转为筹码；格挡反击时额外造成 总护盾×5×总倍率 的反震伤'
  },
  {
    id: 'J03',
    name: '绝对防御姿态',
    rarity: 'epic',
    cost: 55,
    archetype: 'shield',
    icon: '🏰',
    desc: '回合结束保留50%剩余护盾；冲锋时若护盾 ≥100，总倍率 ×2.0'
  },
  {
    id: 'J04',
    name: '齐射箭囊',
    rarity: 'common',
    cost: 20,
    archetype: 'swarm',
    icon: '🏹',
    desc: '每名🏹疾风游侠触发时 +3 倍率；若场上存在 ≥3 名同名兵种，总倍率 ×1.5'
  },
  {
    id: 'J05',
    name: '军团方阵',
    rarity: 'rare',
    cost: 35,
    archetype: 'swarm',
    icon: '⚔️',
    desc: '5席站满时筹码 ×1.5，且场上每有1种不同兵种额外 +3 倍率'
  },
  {
    id: 'J06',
    name: '狂风连弩',
    rarity: 'epic',
    cost: 55,
    archetype: 'swarm',
    icon: '🌪️',
    desc: '每次冲锋时，最左侧前2名出战兵种完整再次触发1次'
  },
  {
    id: 'J07',
    name: '蛋白粉增肌桶',
    rarity: 'common',
    cost: 20,
    archetype: 'devour',
    icon: '🥤',
    desc: '每次执行吞噬喂养，本卡永久 +1 倍率（跨幕继承）'
  },
  {
    id: 'J08',
    name: '孤狼狂血',
    rarity: 'rare',
    cost: 35,
    archetype: 'devour',
    icon: '🐺',
    desc: '场上最高等级兵种每超过 Lv2 一级，总倍率额外 +0.35×（如 Lv6 即 ×2.4）'
  },
  {
    id: 'J09',
    name: '弱肉强食祭坛',
    rarity: 'epic',
    cost: 55,
    archetype: 'devour',
    icon: '🩸',
    desc: '场上最高吞噬层数的主力，每累计5层吞噬，总倍率 ×1.5（指数叠加）'
  },
  {
    id: 'J10',
    name: '精准微调扳手',
    rarity: 'common',
    cost: 20,
    archetype: 'slot',
    icon: '🔧',
    desc: '本局远征每消耗1次「微移」，本卡永久 +15 筹码、+1 倍率'
  },
  {
    id: 'J11',
    name: '连线幸运币',
    rarity: 'rare',
    cost: 35,
    archetype: 'slot',
    icon: '🪙',
    desc: '单抽触发多连线额外 +12💰；战斗时每持有 20💰 提供 +4 倍率（上限 +40）'
  },
  {
    id: 'J12',
    name: '超载法阵',
    rarity: 'epic',
    cost: 55,
    archetype: 'arcane',
    icon: '✨',
    desc: '每名🔮奥术炮手触发后，本战内叠加 +0.5× 倍率（跨3回合越打越炸）'
  },
  {
    id: 'J13',
    name: '力竭孤立狂',
    rarity: 'common',
    cost: 20,
    archetype: 'gym',
    icon: '💪',
    desc: '本幕每完成1组孤立/手臂动作 +2 倍率（跨幕保留50%永久层数）'
  },
  {
    id: 'J14',
    name: '平替应变王',
    rarity: 'rare',
    cost: 35,
    archetype: 'gym',
    icon: '🔄',
    desc: '触发器械被占平替首组白送 +1↕️微移；本局每次平替提供 +0.4× 倍率'
  },
  {
    id: 'J15',
    name: '破纪录狂战士',
    rarity: 'epic',
    cost: 55,
    archetype: 'gym',
    icon: '🔥',
    desc: '本局触发真实 PR 即激活 ×2.2；每多破1个不同动作的 PR 再 +0.5× 倍率'
  },
  {
    id: 'J16',
    name: '铁馆老油条',
    rarity: 'rare',
    cost: 35,
    archetype: 'slot',
    icon: '🕶️',
    desc: '【透视】掀开老虎机上下格 ? 预览；本局每次微移额外 +20 筹码'
  }
];

export const JOKERS_MAP: Record<string, JokerDef> = Object.fromEntries(
  JOKERS_LIST.map((j) => [j.id, j])
);
