import { UnitDef, UnitId } from '../types/game';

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
}): UnitDisplayStats {
  const def = UNITS_MAP[unit.unitId];
  const lvOffset = unit.level - 1;
  let chips = def.baseChips + def.chipsPerLevel * lvOffset;
  const shield = def.baseShield + def.shieldPerLevel * lvOffset;
  let addMult = def.baseAddMult + def.addMultPerLevel * lvOffset;
  let extraXMult = 1;

  if (unit.unitId === 'devourer') {
    chips += unit.devourCount * 10;
    addMult += Math.floor(unit.devourCount / 3) * 2;
    if (unit.level >= 6) extraXMult = 2.0;
    else if (unit.level >= 4) extraXMult = 1.5;
  }

  let summaryText = `${chips}筹`;
  if (shield > 0) summaryText += ` ${shield}盾`;
  if (addMult > 0) summaryText += ` +${addMult}倍`;
  if (extraXMult > 1) summaryText += ` ×${extraXMult}`;
  if (unit.unitId === 'banner') {
    const pct = 50 + lvOffset * 25;
    summaryText = `右+${pct}%`;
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
