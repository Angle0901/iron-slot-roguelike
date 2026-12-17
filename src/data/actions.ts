import { ActionDef, FactionBlessing, TrainingPart } from '../types/game';

export const FACTION_BLESSINGS: Record<TrainingPart, FactionBlessing> = {
  chest: {
    part: 'chest',
    name: '重锤强击',
    desc: '滚轴额外偏向 🛡️重盾铁卫 / 🪓噬铁狂徒，商店护盾与爆发小丑牌微升',
    boostedUnits: ['shield', 'devourer'],
    preferredArchetypes: ['shield', 'devour', 'gym']
  },
  back: {
    part: 'back',
    name: '连弩穿阵',
    desc: '滚轴额外偏向 🏹疾风游侠 / 🚩战吼旗手，商店铺场与连击小丑牌微升',
    boostedUnits: ['ranger', 'banner'],
    preferredArchetypes: ['swarm', 'slot', 'gym']
  },
  shoulder: {
    part: 'shoulder',
    name: '奥术超载',
    desc: '滚轴额外偏向 🔮奥术炮手，商店叠乘与微移成长小丑牌微升',
    boostedUnits: ['mage'],
    preferredArchetypes: ['arcane', 'slot', 'gym']
  }
};

export const ACTIONS_LIST: ActionDef[] = [
  // ================= 胸日（Chest） =================
  {
    id: 'chest_bb_bench',
    name: '平板杠铃卧推',
    dayGroup: 'chest',
    category: 'compound',
    stepWeight: 2.5,
    defaultWeight: 60,
    defaultReps: 8,
    weightMode: 'standard',
    substitutes: ['chest_db_bench', 'chest_smith_flat', 'chest_machine_press'],
    isCoreList: true
  },
  {
    id: 'chest_db_bench',
    name: '平板哑铃卧推',
    dayGroup: 'chest',
    category: 'compound',
    stepWeight: 2.5,
    defaultWeight: 20,
    defaultReps: 10,
    weightMode: 'standard',
    substitutes: ['chest_machine_press', 'chest_smith_flat', 'chest_bb_bench'],
    isCoreList: true
  },
  {
    id: 'chest_inc_db',
    name: '上斜哑铃卧推',
    dayGroup: 'chest',
    category: 'compound',
    stepWeight: 2.5,
    defaultWeight: 20,
    defaultReps: 10,
    weightMode: 'standard',
    substitutes: ['chest_smith_incline', 'chest_machine_press', 'chest_cable_fly'],
    isCoreList: true
  },
  {
    id: 'chest_dip',
    name: '双杠臂屈伸(自重/负重)',
    dayGroup: 'chest',
    category: 'compound',
    stepWeight: 2.5,
    defaultWeight: 0,
    defaultReps: 10,
    weightMode: 'bodyweight_plus',
    substitutes: ['chest_machine_press', 'chest_db_bench', 'chest_cable_fly'],
    isCoreList: true
  },
  {
    id: 'chest_machine_press',
    name: '坐姿固定推胸机',
    dayGroup: 'chest',
    category: 'machine',
    stepWeight: 2.5,
    defaultWeight: 45,
    defaultReps: 12,
    weightMode: 'standard',
    substitutes: ['chest_db_bench', 'chest_smith_flat', 'chest_pec_deck'],
    isCoreList: true
  },
  {
    id: 'chest_pec_deck',
    name: '蝴蝶机坐姿夹胸',
    dayGroup: 'chest',
    category: 'machine',
    stepWeight: 2.5,
    defaultWeight: 35,
    defaultReps: 12,
    weightMode: 'standard',
    substitutes: ['chest_cable_fly', 'chest_inc_db_fly'],
    isCoreList: true
  },
  {
    id: 'chest_cable_fly',
    name: '龙门架绳索夹胸',
    dayGroup: 'chest',
    category: 'isolation',
    stepWeight: 2.5,
    defaultWeight: 15,
    defaultReps: 15,
    weightMode: 'standard',
    substitutes: ['chest_pec_deck', 'chest_flat_db_fly'],
    isCoreList: true
  },
  // 胸日平替补充动作（不占主列表，点平替可直接切过去）
  {
    id: 'chest_smith_flat',
    name: '史密斯平板卧推',
    dayGroup: 'chest',
    category: 'compound',
    stepWeight: 2.5,
    defaultWeight: 50,
    defaultReps: 10,
    weightMode: 'standard',
    substitutes: ['chest_machine_press', 'chest_db_bench'],
    isCoreList: false
  },
  {
    id: 'chest_smith_incline',
    name: '史密斯上斜卧推',
    dayGroup: 'chest',
    category: 'compound',
    stepWeight: 2.5,
    defaultWeight: 45,
    defaultReps: 10,
    weightMode: 'standard',
    substitutes: ['chest_inc_db', 'chest_machine_press'],
    isCoreList: false
  },
  {
    id: 'chest_inc_db_fly',
    name: '上斜哑铃飞鸟',
    dayGroup: 'chest',
    category: 'isolation',
    stepWeight: 2.5,
    defaultWeight: 12.5,
    defaultReps: 12,
    weightMode: 'standard',
    substitutes: ['chest_pec_deck', 'chest_cable_fly'],
    isCoreList: false
  },
  {
    id: 'chest_flat_db_fly',
    name: '平板哑铃飞鸟',
    dayGroup: 'chest',
    category: 'isolation',
    stepWeight: 2.5,
    defaultWeight: 12.5,
    defaultReps: 12,
    weightMode: 'standard',
    substitutes: ['chest_pec_deck', 'chest_cable_fly'],
    isCoreList: false
  },

  // ================= 背日（Back） =================
  {
    id: 'back_pullup',
    name: '引体向上(自重/助力)',
    dayGroup: 'back',
    category: 'compound',
    stepWeight: 2.5,
    defaultWeight: 0,
    defaultReps: 8,
    weightMode: 'bodyweight_plus',
    substitutes: ['back_lat_pulldown', 'back_close_pulldown'],
    isCoreList: true
  },
  {
    id: 'back_bb_row',
    name: '杠铃俯身划船',
    dayGroup: 'back',
    category: 'compound',
    stepWeight: 2.5,
    defaultWeight: 55,
    defaultReps: 10,
    weightMode: 'standard',
    substitutes: ['back_db_row', 'back_cable_row', 'back_smith_row'],
    isCoreList: true
  },
  {
    id: 'back_lat_pulldown',
    name: '宽握高位下拉',
    dayGroup: 'back',
    category: 'machine',
    stepWeight: 2.5,
    defaultWeight: 45,
    defaultReps: 12,
    weightMode: 'standard',
    substitutes: ['back_pullup', 'back_close_pulldown', 'back_straight_pushdown'],
    isCoreList: true
  },
  {
    id: 'back_cable_row',
    name: '坐姿绳索划船',
    dayGroup: 'back',
    category: 'machine',
    stepWeight: 2.5,
    defaultWeight: 45,
    defaultReps: 12,
    weightMode: 'standard',
    substitutes: ['back_machine_row', 'back_db_row', 'back_bb_row'],
    isCoreList: true
  },
  {
    id: 'back_db_row',
    name: '单臂哑铃划船',
    dayGroup: 'back',
    category: 'machine',
    stepWeight: 2.5,
    defaultWeight: 20,
    defaultReps: 12,
    weightMode: 'standard',
    substitutes: ['back_cable_row', 'back_machine_row'],
    isCoreList: true
  },
  {
    id: 'back_straight_pushdown',
    name: '龙门架直臂下压',
    dayGroup: 'back',
    category: 'isolation',
    stepWeight: 2.5,
    defaultWeight: 20,
    defaultReps: 15,
    weightMode: 'standard',
    substitutes: ['back_db_pullover', 'back_lat_pulldown'],
    isCoreList: true
  },
  // 背日平替补充
  {
    id: 'back_close_pulldown',
    name: '窄/对握高位下拉',
    dayGroup: 'back',
    category: 'machine',
    stepWeight: 2.5,
    defaultWeight: 45,
    defaultReps: 12,
    weightMode: 'standard',
    substitutes: ['back_lat_pulldown', 'back_pullup'],
    isCoreList: false
  },
  {
    id: 'back_smith_row',
    name: '史密斯俯身划船',
    dayGroup: 'back',
    category: 'compound',
    stepWeight: 2.5,
    defaultWeight: 50,
    defaultReps: 10,
    weightMode: 'standard',
    substitutes: ['back_cable_row', 'back_db_row'],
    isCoreList: false
  },
  {
    id: 'back_machine_row',
    name: '固定器械划船',
    dayGroup: 'back',
    category: 'machine',
    stepWeight: 2.5,
    defaultWeight: 45,
    defaultReps: 12,
    weightMode: 'standard',
    substitutes: ['back_cable_row', 'back_db_row'],
    isCoreList: false
  },
  {
    id: 'back_db_pullover',
    name: '哑铃仰卧拉举',
    dayGroup: 'back',
    category: 'isolation',
    stepWeight: 2.5,
    defaultWeight: 17.5,
    defaultReps: 12,
    weightMode: 'standard',
    substitutes: ['back_straight_pushdown'],
    isCoreList: false
  },

  // ================= 肩日（Shoulder） =================
  {
    id: 'sh_db_press',
    name: '坐姿哑铃推举',
    dayGroup: 'shoulder',
    category: 'compound',
    stepWeight: 2.5,
    defaultWeight: 17.5,
    defaultReps: 10,
    weightMode: 'standard',
    substitutes: ['sh_machine_press', 'sh_smith_press', 'sh_bb_ohp'],
    isCoreList: true
  },
  {
    id: 'sh_machine_press',
    name: '坐姿固定推肩机',
    dayGroup: 'shoulder',
    category: 'machine',
    stepWeight: 2.5,
    defaultWeight: 35,
    defaultReps: 12,
    weightMode: 'standard',
    substitutes: ['sh_db_press', 'sh_smith_press'],
    isCoreList: true
  },
  {
    id: 'sh_db_lat_raise',
    name: '哑铃侧平举',
    dayGroup: 'shoulder',
    category: 'isolation',
    stepWeight: 2.5,
    defaultWeight: 7.5,
    defaultReps: 15,
    weightMode: 'standard',
    substitutes: ['sh_cable_lat_raise', 'sh_machine_lat_raise'],
    isCoreList: true
  },
  {
    id: 'sh_rev_pec_deck',
    name: '蝴蝶机反向飞鸟',
    dayGroup: 'shoulder',
    category: 'isolation',
    stepWeight: 2.5,
    defaultWeight: 30,
    defaultReps: 15,
    weightMode: 'standard',
    substitutes: ['sh_face_pull', 'sh_bent_rear_fly'],
    isCoreList: true
  },
  {
    id: 'sh_face_pull',
    name: '龙门架绳索面拉',
    dayGroup: 'shoulder',
    category: 'isolation',
    stepWeight: 2.5,
    defaultWeight: 20,
    defaultReps: 15,
    weightMode: 'standard',
    substitutes: ['sh_rev_pec_deck', 'sh_bent_rear_fly'],
    isCoreList: true
  },
  // 肩日平替补充
  {
    id: 'sh_smith_press',
    name: '史密斯坐姿推举',
    dayGroup: 'shoulder',
    category: 'compound',
    stepWeight: 2.5,
    defaultWeight: 40,
    defaultReps: 10,
    weightMode: 'standard',
    substitutes: ['sh_db_press', 'sh_machine_press'],
    isCoreList: false
  },
  {
    id: 'sh_bb_ohp',
    name: '站姿杠铃推举',
    dayGroup: 'shoulder',
    category: 'compound',
    stepWeight: 2.5,
    defaultWeight: 35,
    defaultReps: 8,
    weightMode: 'standard',
    substitutes: ['sh_db_press', 'sh_smith_press'],
    isCoreList: false
  },
  {
    id: 'sh_cable_lat_raise',
    name: '龙门架单臂侧平举',
    dayGroup: 'shoulder',
    category: 'isolation',
    stepWeight: 2.5,
    defaultWeight: 7.5,
    defaultReps: 15,
    weightMode: 'standard',
    substitutes: ['sh_db_lat_raise', 'sh_machine_lat_raise'],
    isCoreList: false
  },
  {
    id: 'sh_machine_lat_raise',
    name: '固定器械侧平举',
    dayGroup: 'shoulder',
    category: 'isolation',
    stepWeight: 2.5,
    defaultWeight: 25,
    defaultReps: 15,
    weightMode: 'standard',
    substitutes: ['sh_db_lat_raise', 'sh_cable_lat_raise'],
    isCoreList: false
  },
  {
    id: 'sh_bent_rear_fly',
    name: '俯身哑铃反向飞鸟',
    dayGroup: 'shoulder',
    category: 'isolation',
    stepWeight: 2.5,
    defaultWeight: 7.5,
    defaultReps: 15,
    weightMode: 'standard',
    substitutes: ['sh_rev_pec_deck', 'sh_face_pull'],
    isCoreList: false
  },

  // ================= 手臂穿插（Arms） =================
  {
    id: 'arm_tricep_pushdown',
    name: '龙门架绳索下压(三头)',
    dayGroup: 'arm',
    category: 'isolation',
    stepWeight: 2.5,
    defaultWeight: 22.5,
    defaultReps: 15,
    weightMode: 'standard',
    substitutes: ['arm_oh_ext', 'arm_skullcrusher'],
    isCoreList: true
  },
  {
    id: 'arm_oh_ext',
    name: '绳索/哑铃过头臂屈伸',
    dayGroup: 'arm',
    category: 'isolation',
    stepWeight: 2.5,
    defaultWeight: 15,
    defaultReps: 12,
    weightMode: 'standard',
    substitutes: ['arm_tricep_pushdown', 'chest_dip'],
    isCoreList: true
  },
  {
    id: 'arm_db_curl',
    name: '哑铃/曲杆弯举(二头)',
    dayGroup: 'arm',
    category: 'isolation',
    stepWeight: 2.5,
    defaultWeight: 12.5,
    defaultReps: 12,
    weightMode: 'standard',
    substitutes: ['arm_cable_curl', 'arm_hammer_curl'],
    isCoreList: true
  },
  {
    id: 'arm_hammer_curl',
    name: '哑铃锤式弯举',
    dayGroup: 'arm',
    category: 'isolation',
    stepWeight: 2.5,
    defaultWeight: 12.5,
    defaultReps: 12,
    weightMode: 'standard',
    substitutes: ['arm_cable_hammer', 'arm_db_curl'],
    isCoreList: true
  },
  // 手臂平替补充
  {
    id: 'arm_skullcrusher',
    name: '仰卧曲杆/哑铃臂屈伸',
    dayGroup: 'arm',
    category: 'isolation',
    stepWeight: 2.5,
    defaultWeight: 22.5,
    defaultReps: 12,
    weightMode: 'standard',
    substitutes: ['arm_tricep_pushdown', 'arm_oh_ext'],
    isCoreList: false
  },
  {
    id: 'arm_cable_curl',
    name: '龙门架绳索弯举',
    dayGroup: 'arm',
    category: 'isolation',
    stepWeight: 2.5,
    defaultWeight: 17.5,
    defaultReps: 15,
    weightMode: 'standard',
    substitutes: ['arm_db_curl', 'arm_hammer_curl'],
    isCoreList: false
  },
  {
    id: 'arm_cable_hammer',
    name: '龙门架绳索锤式弯举',
    dayGroup: 'arm',
    category: 'isolation',
    stepWeight: 2.5,
    defaultWeight: 17.5,
    defaultReps: 15,
    weightMode: 'standard',
    substitutes: ['arm_hammer_curl', 'arm_db_curl'],
    isCoreList: false
  }
];

export const ACTIONS_MAP: Record<string, ActionDef> = Object.fromEntries(
  ACTIONS_LIST.map((a) => [a.id, a])
);

export function getCoreActionsByPart(
  part: TrainingPart,
  includeArms: boolean
): ActionDef[] {
  return ACTIONS_LIST.filter(
    (a) =>
      a.isCoreList &&
      (a.dayGroup === part || (includeArms && a.dayGroup === 'arm'))
  );
}
