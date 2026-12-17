import { PromotionId, UnitDef, UnitId } from '../types/game';

export const UNITS_LIST: UnitDef[] = [
  {
    id: 'shield',
    name: '重盾铁卫',
    icon: '🛡️',
    color: '#3b82f6',
    baseChips: 15,
    chipsPerLevel: 12,
    baseShield: 12,
    shieldPerLevel: 10,
    baseAddMult: 0,
    addMultPerLevel: 0,
    shortDesc: '前排抗反击保无伤，叠甲反伤流核心'
  },
  {
    id: 'ranger',
    name: '疾风游侠',
    icon: '🏹',
    color: '#22c55e',
    baseChips: 35,
    chipsPerLevel: 28,
    baseShield: 0,
    shieldPerLevel: 0,
    baseAddMult: 0,
    addMultPerLevel: 0,
    shortDesc: '齐射：场上每多1名其他游侠 +15筹码(每级+10)'
  },
  {
    id: 'mage',
    name: '奥术炮手',
    icon: '🔮',
    color: '#a855f7',
    baseChips: 15,
    chipsPerLevel: 10,
    baseShield: 0,
    shieldPerLevel: 0,
    baseAddMult: 2,
    addMultPerLevel: 2,
    shortDesc: '稳定提供 +倍率，配合右侧 ×倍率 伤害暴涨'
  },
  {
    id: 'banner',
    name: '战吼旗手',
    icon: '🚩',
    color: '#f59e0b',
    baseChips: 10,
    chipsPerLevel: 8,
    baseShield: 6,
    shieldPerLevel: 5,
    baseAddMult: 0,
    addMultPerLevel: 0,
    shortDesc: '战鼓：右侧相邻兵种产出 +50%(每级+25%)，R2/R3全军+1/+2倍率'
  },
  {
    id: 'devourer',
    name: '噬铁狂徒',
    icon: '🪓',
    color: '#ef4444',
    baseChips: 20,
    chipsPerLevel: 20,
    baseShield: 0,
    shieldPerLevel: 0,
    baseAddMult: 0,
    addMultPerLevel: 0,
    shortDesc: '贪食：每层吞噬+10筹码、每3层+2倍率；Lv4解锁×1.5(Lv6 ×2.0)'
  }
];

export const UNITS_MAP: Record<UnitId, UnitDef> = Object.fromEntries(
  UNITS_LIST.map((u) => [u.id, u])
) as Record<UnitId, UnitDef>;

export const EXP_PER_UNIT_FODDER = 10;

export const MAX_IMPRINTS_PER_UNIT = 3;

export const IMPRINTS_MAP: Record<
  UnitId,
  { name: string; icon: string; desc: string }
> = {
  shield: { name: '铁皮印记', icon: '🛡️', desc: '每次触发额外 +14 护盾' },
  ranger: { name: '穿杨印记', icon: '🏹', desc: '每次触发额外 +30 筹码' },
  mage: { name: '魔导印记', icon: '🔮', desc: '每次触发额外 +2 倍率' },
  banner: { name: '号令印记', icon: '🚩', desc: '自身基础筹码额外 +20%' },
  devourer: {
    name: '嗜血印记',
    icon: '🪓',
    desc: '每次触发 +15 筹码，R2/R3 额外 +2 倍率'
  }
};

export interface PromotionDef {
  id: PromotionId;
  baseUnitId: UnitId;
  name: string;
  icon: string;
  shortTag: string;
  desc: string;
}

export const PROMOTIONS_LIST: PromotionDef[] = [
  {
    id: 'shield_paladin',
    baseUnitId: 'shield',
    name: '圣殿壁垒',
    icon: '⚜️',
    shortTag: '壁垒',
    desc: '自身护盾 ×2，并将自身产出护盾 1:1 转为额外筹码'
  },
  {
    id: 'shield_juggernaut',
    baseUnitId: 'shield',
    name: '重装破阵',
    icon: '🚧',
    shortTag: '破阵',
    desc: '行动额外 +30 筹码，并附带 ×1.4 独立乘区'
  },
  {
    id: 'ranger_gatling',
    baseUnitId: 'ranger',
    name: '疾风连弩手',
    icon: '⚡',
    shortTag: '连弩',
    desc: '基础筹码 ×2，每次冲锋独立额外再攻击 1 次'
  },
  {
    id: 'ranger_sniper',
    baseUnitId: 'ranger',
    name: '鹰眼狙击手',
    icon: '🎯',
    shortTag: '狙击',
    desc: '行动额外 +120 筹码，并附带 ×1.6 独立乘区'
  },
  {
    id: 'mage_archmage',
    baseUnitId: 'mage',
    name: '大奥术师',
    icon: '🌟',
    shortTag: '奥术',
    desc: '+倍率翻倍，且行动附带 ×1.5 独立乘区'
  },
  {
    id: 'mage_chronomancer',
    baseUnitId: 'mage',
    name: '时空共振师',
    icon: '⏳',
    shortTag: '共振',
    desc: '场上每名友军额外提供 +3 倍率与 +20 筹码'
  },
  {
    id: 'banner_marshal',
    baseUnitId: 'banner',
    name: '铁馆大元帅',
    icon: '👑',
    shortTag: '元帅',
    desc: '右侧增幅翻倍，且 R1/R2/R3 全军直接 +3/+5/+7 倍率'
  },
  {
    id: 'banner_vanguard',
    baseUnitId: 'banner',
    name: '冲锋战神旗',
    icon: '🔥',
    shortTag: '战神旗',
    desc: '同时加持左侧和右侧相邻兵种，并额外提供 +25 护盾'
  },
  {
    id: 'devourer_titan',
    baseUnitId: 'devourer',
    name: '深渊泰坦',
    icon: '👹',
    shortTag: '泰坦',
    desc: '每层吞噬 +20 筹码、每2层 +3 倍率，解锁 ×2.2 独立乘区'
  },
  {
    id: 'devourer_berserker',
    baseUnitId: 'devourer',
    name: '血怒收割者',
    icon: '💀',
    shortTag: '收割',
    desc: '基础筹码 ×2，每携带 1 枚吞噬印记额外 +0.4× 独立乘区'
  }
];

export const PROMOTIONS_MAP: Record<PromotionId, PromotionDef> =
  Object.fromEntries(PROMOTIONS_LIST.map((p) => [p.id, p])) as Record<
    PromotionId,
    PromotionDef
  >;

export const UNIT_PROMOTIONS: Record<UnitId, [PromotionId, PromotionId]> = {
  shield: ['shield_paladin', 'shield_juggernaut'],
  ranger: ['ranger_gatling', 'ranger_sniper'],
  mage: ['mage_archmage', 'mage_chronomancer'],
  banner: ['banner_marshal', 'banner_vanguard'],
  devourer: ['devourer_titan', 'devourer_berserker']
};

export interface StarterSquadDef {
  id: 'iron_guard' | 'arcane_strike' | 'devour_rush';
  name: string;
  desc: string;
  units: [UnitId, UnitId];
}

export const STARTER_SQUADS: StarterSquadDef[] = [
  {
    id: 'iron_guard',
    name: '🛡️ 铁壁先遣队',
    desc: '重盾铁卫 + 疾风游侠：护盾抗伤稳定，前几波容易省抽吃满速通奖',
    units: ['shield', 'ranger']
  },
  {
    id: 'arcane_strike',
    name: '🔮 奥术特攻队',
    desc: '重盾铁卫 + 奥术炮手：盾兵保血线，法师提供 +倍率 乘区底盘',
    units: ['shield', 'mage']
  },
  {
    id: 'devour_rush',
    name: '🪓 狂战养爹队',
    desc: '战吼旗手 + 噬铁狂徒：旗手直接加持狂徒+50%，高上限单核起飞',
    units: ['banner', 'devourer']
  }
];

export interface UnitDisplayStats {
  chips: number;
  shield: number;
  addMult: number;
  extraXMult: number;
  summaryText: string;
}

export function getUnitDisplayStats(unit: {
  unitId: UnitId;
  level: number;
  devourCount: number;
  imprints?: UnitId[];
  promotionId?: PromotionId | null;
}): UnitDisplayStats {
  const def = UNITS_MAP[unit.unitId];
  const lvOffset = unit.level - 1;
  let chips = def.baseChips + def.chipsPerLevel * lvOffset;
  let shield = def.baseShield + def.shieldPerLevel * lvOffset;
  let addMult = def.baseAddMult + def.addMultPerLevel * lvOffset;
  let extraXMult = 1;

  if (unit.unitId === 'devourer') {
    if (unit.promotionId === 'devourer_titan') {
      chips += unit.devourCount * 20;
      addMult += Math.floor(unit.devourCount / 2) * 3;
      extraXMult = 2.2;
    } else {
      chips += unit.devourCount * 10;
      addMult += Math.floor(unit.devourCount / 3) * 2;
      if (unit.level >= 6) extraXMult = 2.0;
      else if (unit.level >= 4) extraXMult = 1.5;
    }
  }

  // 转职摘要加成
  if (unit.promotionId === 'shield_paladin') {
    shield *= 2;
    chips += shield;
  } else if (unit.promotionId === 'shield_juggernaut') {
    chips += 30;
    extraXMult = 1.4;
  } else if (unit.promotionId === 'ranger_gatling') {
    chips *= 2;
  } else if (unit.promotionId === 'ranger_sniper') {
    chips += 120;
    extraXMult = 1.6;
  } else if (unit.promotionId === 'mage_archmage') {
    addMult *= 2;
    extraXMult = 1.5;
  } else if (unit.promotionId === 'banner_vanguard') {
    shield += 25;
  } else if (unit.promotionId === 'devourer_berserker') {
    chips *= 2;
    const impCount = unit.imprints?.length ?? 0;
    extraXMult = Math.round((extraXMult + impCount * 0.4) * 100) / 100;
  }

  // 吞噬印记展示
  for (const imp of unit.imprints ?? []) {
    if (imp === 'shield') shield += 14;
    else if (imp === 'ranger') chips += 30;
    else if (imp === 'mage') addMult += 2;
    else if (imp === 'banner') chips = Math.round(chips * 1.2);
    else if (imp === 'devourer') chips += 15;
  }

  let summaryText = `${chips}筹`;
  if (shield > 0) summaryText += ` ${shield}盾`;
  if (addMult > 0) summaryText += ` +${addMult}倍`;
  if (extraXMult > 1) summaryText += ` ×${extraXMult}`;
  if (unit.unitId === 'banner') {
    const pct = 50 + lvOffset * 25;
    const dir = unit.promotionId === 'banner_vanguard' ? '双侧' : '右';
    summaryText = `${dir}+${unit.promotionId === 'banner_marshal' ? pct * 2 : pct}%`;
  }

  return { chips, shield, addMult, extraXMult, summaryText };
}

/** 升级所需吞噬经验（10 点 = 1 只口粮兵） */
export function getExpToNextLevel(level: number): number {
  if (level <= 1) return 10; // Lv1 -> Lv2: 1 只
  if (level === 2) return 20; // Lv2 -> Lv3: 2 只
  if (level === 3) return 30; // Lv3 -> Lv4: 3 只
  if (level === 4) return 40; // Lv4 -> Lv5: 4 只
  return 50; // Lv5+: 每级 5 只
}
