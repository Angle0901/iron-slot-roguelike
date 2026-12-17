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
  // ================= J01 - J16 (V1/V1.5 核心基石) =================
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
  },

  // ================= J17 - J45 (V2 扩充构筑卡池) =================
  {
    id: 'J17',
    name: '护腕铁箍',
    rarity: 'common',
    cost: 20,
    archetype: 'shield',
    icon: '🧤',
    desc: '每回合冲锋开始自动 +20 护盾、+30 筹码'
  },
  {
    id: 'J18',
    name: '重甲碾压',
    rarity: 'rare',
    cost: 35,
    archetype: 'shield',
    icon: '🪨',
    desc: '每次完全无伤格挡反击，本卡永久 +25 筹码、+2 倍率'
  },
  {
    id: 'J19',
    name: '苦肉增肌甲',
    rarity: 'rare',
    cost: 35,
    archetype: 'shield',
    icon: '🩹',
    desc: '军团每损失 10 点生命值，提供 +3 倍率'
  },
  {
    id: 'J20',
    name: '圣盾超新星',
    rarity: 'epic',
    cost: 55,
    archetype: 'shield',
    icon: '💠',
    desc: '每拥有 50 点当前护盾，总倍率 ×1.35（指数叠加）'
  },
  {
    id: 'J21',
    name: '队列教官',
    rarity: 'common',
    cost: 20,
    archetype: 'swarm',
    icon: '📣',
    desc: '最右侧第 5 席有兵出战时，+60 筹码、+4 倍率'
  },
  {
    id: 'J22',
    name: '对称美感',
    rarity: 'common',
    cost: 20,
    archetype: 'swarm',
    icon: '⚖️',
    desc: '第 1 席与第 5 席为同种兵时，+120 筹码、+6 倍率'
  },
  {
    id: 'J23',
    name: '军鼓共鸣',
    rarity: 'rare',
    cost: 35,
    archetype: 'swarm',
    icon: '🥁',
    desc: '每名🚩战吼旗手触发 +20 筹码、+3 倍率，且旗手对相邻增幅额外 +25%'
  },
  {
    id: 'J24',
    name: '镜像双生',
    rarity: 'epic',
    cost: 55,
    archetype: 'arcane',
    icon: '🪞',
    desc: '【蓝图复制】完整复制右侧相邻小丑牌的结算触发效果'
  },
  {
    id: 'J25',
    name: '印记雕刻刀',
    rarity: 'common',
    cost: 20,
    archetype: 'devour',
    icon: '🔪',
    desc: '全军每携带 1 枚吞噬印记，+18 筹码、+1 倍率'
  },
  {
    id: 'J26',
    name: '进化催化剂',
    rarity: 'rare',
    cost: 35,
    archetype: 'devour',
    icon: '🧬',
    desc: '场上每有 1 名 Lv5 已转职高阶兵种，总倍率 ×1.5（指数叠加）'
  },
  {
    id: 'J27',
    name: '暴食胃袋',
    rarity: 'rare',
    cost: 35,
    archetype: 'devour',
    icon: '🍖',
    desc: '每次吞噬喂养额外 +3💰；全军总吞噬层数每 3 层提供 +30 筹码'
  },
  {
    id: 'J28',
    name: '独行巨兽',
    rarity: 'epic',
    cost: 55,
    archetype: 'devour',
    icon: '🦖',
    desc: '场上出战兵种 ≤ 2 名时，总倍率直接 ×3.0'
  },
  {
    id: 'J29',
    name: '幸运铁砧',
    rarity: 'common',
    cost: 20,
    archetype: 'slot',
    icon: '🔨',
    desc: '本局远征每空转 1 次，本卡永久 +20 筹码、+2 倍率'
  },
  {
    id: 'J30',
    name: '滚轴磁铁',
    rarity: 'rare',
    cost: 35,
    archetype: 'slot',
    icon: '🧲',
    desc: '中列滚轴额外加 1 格 ★WILD；含 WILD 连线额外 +6💰，盘面每格 WILD +30 筹码'
  },
  {
    id: 'J31',
    name: '黄金理财表',
    rarity: 'common',
    cost: 20,
    archetype: 'slot',
    icon: '⌚',
    desc: '每波战斗胜利额外发放持有军费 15% 的利息（单次上限 +25💰）'
  },
  {
    id: 'J32',
    name: '刷店狂魔',
    rarity: 'common',
    cost: 20,
    archetype: 'slot',
    icon: '🏷️',
    desc: '本局远征每刷新商店 1 次，+15 筹码、+1 倍率'
  },
  {
    id: 'J33',
    name: '速通猎人',
    rarity: 'rare',
    cost: 35,
    archetype: 'slot',
    icon: '⏱️',
    desc: '本局每次省抽速通每省下 1 杆，提供 +10 筹码与 +0.1× 倍率'
  },
  {
    id: 'J34',
    name: '豪赌黑卡',
    rarity: 'epic',
    cost: 55,
    archetype: 'slot',
    icon: '💳',
    desc: '冲锋时持有军费少于 15💰（梭哈状态），总倍率直接 ×2.5'
  },
  {
    id: 'J35',
    name: '法力魔方',
    rarity: 'common',
    cost: 20,
    archetype: 'arcane',
    icon: '🧊',
    desc: '每名🔮奥术炮手触发时，额外 +25 筹码'
  },
  {
    id: 'J36',
    name: '第一击重拳',
    rarity: 'common',
    cost: 20,
    archetype: 'arcane',
    icon: '🥊',
    desc: '每场战斗第 1 回合冲锋时，+100 筹码、+8 倍率'
  },
  {
    id: 'J37',
    name: '压哨绝杀',
    rarity: 'rare',
    cost: 35,
    archetype: 'arcane',
    icon: '💣',
    desc: '每场战斗第 3 回合最终冲锋，总倍率直接 ×2.8'
  },
  {
    id: 'J38',
    name: '连锁反应',
    rarity: 'epic',
    cost: 55,
    archetype: 'arcane',
    icon: '⚛️',
    desc: '若左侧已有至少 3 张小丑牌产生了有效增益，本卡引爆 ×2.2'
  },
  {
    id: 'J39',
    name: '大重量压迫',
    rarity: 'common',
    cost: 20,
    archetype: 'gym',
    icon: '🏋️',
    desc: '本幕每完成 1 组复合大项动作，+30 筹码、+1 倍率'
  },
  {
    id: 'J40',
    name: '器械流水线',
    rarity: 'common',
    cost: 20,
    archetype: 'gym',
    icon: '⚙️',
    desc: '本幕每完成 1 组固定器械动作，+25 筹码、+6 护盾'
  },
  {
    id: 'J41',
    name: '超量恢复',
    rarity: 'rare',
    cost: 35,
    archetype: 'gym',
    icon: '📈',
    desc: '本局每完成 1 组超量组（表现 ≥1.15x），提供 +0.2× 倍率'
  },
  {
    id: 'J42',
    name: '铁馆全勤王',
    rarity: 'epic',
    cost: 55,
    archetype: 'gym',
    icon: '🏆',
    desc: '随幕数滚雪球：提供 ×(1 + 0.6 × 当前幕数)（第3幕即 ×2.8！）'
  },
  {
    id: 'J43',
    name: '小丑收藏家',
    rarity: 'common',
    cost: 20,
    archetype: 'swarm',
    icon: '🃏',
    desc: '每持有 1 张小丑牌，提供 +25 筹码、+2 倍率'
  },
  {
    id: 'J44',
    name: '遗物共鸣石',
    rarity: 'rare',
    cost: 35,
    archetype: 'arcane',
    icon: '💎',
    desc: '每持有 1 件 Boss 遗物，提供 +0.75× 倍率'
  },
  {
    id: 'J45',
    name: '极限力竭契约',
    rarity: 'epic',
    cost: 55,
    archetype: 'gym',
    icon: '☠️',
    desc: '每次冲锋自扣 15 点军团 HP（最低留 1 HP），总倍率直接 ×3.2！'
  }
];

export const JOKERS_MAP: Record<string, JokerDef> = Object.fromEntries(
  JOKERS_LIST.map((j) => [j.id, j])
);
