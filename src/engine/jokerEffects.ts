import { JOKERS_MAP } from '../data/jokers';
import { GameState, JokerInstance } from '../types/game';
import { getActiveReels, getGridFromPositions } from './slot';

export interface JokerEvalContext {
  state: GameState;
  jokerInst: JokerInstance;
  jokerIndex: number;
  round: 1 | 2 | 3;
  chips: number;
  mult: number;
  shield: number;
  armyHp: number;
  armyMaxHp: number;
  overloadStacks: number;
  occupiedCount: number;
  distinctUnitTypes: number;
  hasThreeSame: boolean;
  maxLv: number;
  maxDevour: number;
  totalDevour: number;
  totalImprints: number;
  promotedCount: number;
  leftEffectiveCount: number;
  isJokerActive: (idx: number) => boolean;
}

export interface JokerEvalOutput {
  deltaChips: number;
  deltaAddMult: number;
  multiplyMult: number;
  deltaShield: number;
  damageSelf: number;
  detail: string;
  isHighlight?: boolean;
  /** 本张卡是否在战斗结算瞬间产生了数值增益（供 J38 连锁反应判定） */
  contributed?: boolean;
}

export type JokerScoreHandler = (ctx: JokerEvalContext) => JokerEvalOutput;

const NOOP: JokerEvalOutput = {
  deltaChips: 0,
  deltaAddMult: 0,
  multiplyMult: 1,
  deltaShield: 0,
  damageSelf: 0,
  detail: '就绪',
  contributed: false
};

export const JOKER_EFFECTS: Record<string, JokerScoreHandler> = {
  J01: () => ({
    ...NOOP,
    detail: '重盾兵种已获 +40筹/+15盾 加成'
  }),
  J02: (ctx) => {
    const dc = ctx.shield * 2;
    return {
      ...NOOP,
      deltaChips: dc,
      detail: `护盾转筹码 +${dc}（格挡后再反震）`,
      contributed: dc > 0
    };
  },
  J03: (ctx) => {
    if (ctx.shield >= 100) {
      return {
        ...NOOP,
        multiplyMult: 2.0,
        detail: `护盾 ${ctx.shield} ≥ 100，触发 ×2.0！`,
        isHighlight: true,
        contributed: true
      };
    }
    return {
      ...NOOP,
      detail: `当前护盾 ${ctx.shield} < 100（回合末保留50%盾）`
    };
  },
  J04: (ctx) => {
    if (ctx.hasThreeSame) {
      return {
        ...NOOP,
        multiplyMult: 1.5,
        detail: '同兵种 ≥3，总倍率 ×1.5！',
        isHighlight: true,
        contributed: true
      };
    }
    return { ...NOOP, detail: '游侠已触发齐射 +3 倍率' };
  },
  J05: (ctx) => {
    if (ctx.occupiedCount === 5) {
      const added = Math.floor(ctx.chips * 0.5);
      const dm = ctx.distinctUnitTypes * 3;
      return {
        ...NOOP,
        deltaChips: added,
        deltaAddMult: dm,
        detail: `5席满阵！筹码+50%(+${added})，${ctx.distinctUnitTypes}兵种+${dm}倍`,
        isHighlight: true,
        contributed: true
      };
    }
    return { ...NOOP, detail: `当前 ${ctx.occupiedCount}/5 席未满` };
  },
  J06: () => ({
    ...NOOP,
    detail: '已驱动最左 2 名兵种二次冲锋'
  }),
  J07: (ctx) => {
    const s = ctx.jokerInst.stacks;
    if (s > 0) {
      return {
        ...NOOP,
        deltaAddMult: s,
        detail: `吞噬成长 +${s} 倍率`,
        isHighlight: s >= 6,
        contributed: true
      };
    }
    return { ...NOOP, detail: '暂未吞噬叠层' };
  },
  J08: (ctx) => {
    if (ctx.maxLv > 2) {
      const mm = Math.round((1 + (ctx.maxLv - 2) * 0.35) * 100) / 100;
      return {
        ...NOOP,
        multiplyMult: mm,
        detail: `最高 Lv${ctx.maxLv}，触发 ×${mm}！`,
        isHighlight: true,
        contributed: true
      };
    }
    return { ...NOOP, detail: '需兵种达到 Lv3 以上激活' };
  },
  J09: (ctx) => {
    const tiers = Math.floor(ctx.maxDevour / 5);
    if (tiers > 0) {
      const mm = Math.round(Math.pow(1.5, tiers) * 100) / 100;
      return {
        ...NOOP,
        multiplyMult: mm,
        detail: `最高 ${ctx.maxDevour} 层吞噬(${tiers}阶)，×${mm}！`,
        isHighlight: true,
        contributed: true
      };
    }
    return { ...NOOP, detail: `最高吞噬 ${ctx.maxDevour}/5 层未激活` };
  },
  J10: (ctx) => {
    const n = ctx.state.runStats.totalNudgesUsed;
    if (n > 0) {
      return {
        ...NOOP,
        deltaChips: 15 * n,
        deltaAddMult: n,
        detail: `已微移 ${n} 次：+${15 * n}筹 +${n}倍`,
        isHighlight: n >= 6,
        contributed: true
      };
    }
    return { ...NOOP, detail: '尚未使用过微移' };
  },
  J11: (ctx) => {
    const bonus = Math.min(40, Math.floor(ctx.state.gold / 20) * 4);
    if (bonus > 0) {
      return {
        ...NOOP,
        deltaAddMult: bonus,
        detail: `持有 ${ctx.state.gold}💰 → +${bonus} 倍率`,
        isHighlight: bonus >= 8,
        contributed: true
      };
    }
    return { ...NOOP, detail: '军费不足 20💰' };
  },
  J12: (ctx) => {
    if (ctx.overloadStacks > 0) {
      const mm = Math.round((1 + ctx.overloadStacks * 0.5) * 100) / 100;
      return {
        ...NOOP,
        multiplyMult: mm,
        detail: `法阵超载 ${ctx.overloadStacks} 层 → ×${mm}！`,
        isHighlight: true,
        contributed: true
      };
    }
    return { ...NOOP, detail: '场上无🔮奥术炮手叠层' };
  },
  J13: (ctx) => {
    const totalIso = ctx.jokerInst.stacks + ctx.state.actStats.isolationSets;
    if (totalIso > 0) {
      return {
        ...NOOP,
        deltaAddMult: totalIso * 2,
        detail: `孤立 ${totalIso} 组 → +${totalIso * 2} 倍率`,
        isHighlight: totalIso >= 3,
        contributed: true
      };
    }
    return { ...NOOP, detail: '本幕尚未完成孤立动作' };
  },
  J14: (ctx) => {
    const subs = ctx.state.runStats.totalSubstitutesUsed;
    if (subs > 0) {
      const mm = Math.round((1 + subs * 0.4) * 100) / 100;
      return {
        ...NOOP,
        multiplyMult: mm,
        detail: `平替 ${subs} 次 → ×${mm}！`,
        isHighlight: true,
        contributed: true
      };
    }
    return { ...NOOP, detail: '本局尚未触发器械平替' };
  },
  J15: (ctx) => {
    const prCount = ctx.state.runStats.prActionIds.length;
    if (prCount >= 1) {
      const mm = Math.round((2.2 + (prCount - 1) * 0.5) * 100) / 100;
      return {
        ...NOOP,
        multiplyMult: mm,
        detail: `已破 ${prCount} 项 PR → ×${mm}！`,
        isHighlight: true,
        contributed: true
      };
    }
    return { ...NOOP, detail: '破任意动作 PR 后激活 ×2.2' };
  },
  J16: (ctx) => {
    const n = ctx.state.runStats.totalNudgesUsed;
    if (n > 0) {
      return {
        ...NOOP,
        deltaChips: 20 * n,
        detail: `已解锁透视，微移 ${n} 次 → +${20 * n} 筹码`,
        contributed: true
      };
    }
    return { ...NOOP, detail: '已解锁上下格透视！' };
  },

  // ================= J17 - J45 =================
  J17: () => ({
    ...NOOP,
    deltaShield: 20,
    deltaChips: 30,
    detail: '护腕铁箍：+20 盾 +30 筹码',
    contributed: true
  }),
  J18: (ctx) => {
    const s = ctx.jokerInst.stacks;
    if (s > 0) {
      return {
        ...NOOP,
        deltaChips: s * 25,
        deltaAddMult: s * 2,
        detail: `无伤格挡 ${s} 次 → +${s * 25}筹 +${s * 2}倍`,
        isHighlight: s >= 3,
        contributed: true
      };
    }
    return { ...NOOP, detail: '尚未触发无伤格挡成长' };
  },
  J19: (ctx) => {
    const lost = Math.max(0, ctx.armyMaxHp - ctx.armyHp);
    const tiers = Math.floor(lost / 10);
    if (tiers > 0) {
      return {
        ...NOOP,
        deltaAddMult: tiers * 3,
        detail: `已损 ${lost} HP → +${tiers * 3} 倍率`,
        isHighlight: tiers >= 2,
        contributed: true
      };
    }
    return { ...NOOP, detail: '满血状态，未触发苦肉增肌' };
  },
  J20: (ctx) => {
    const tiers = Math.floor(ctx.shield / 50);
    if (tiers > 0) {
      const mm = Math.round(Math.pow(1.35, tiers) * 100) / 100;
      return {
        ...NOOP,
        multiplyMult: mm,
        detail: `护盾 ${ctx.shield} (${tiers}阶) → ×${mm}！`,
        isHighlight: true,
        contributed: true
      };
    }
    return { ...NOOP, detail: `护盾 ${ctx.shield}/50 未达阈值` };
  },
  J21: (ctx) => {
    if (ctx.state.army[4] !== null) {
      return {
        ...NOOP,
        deltaChips: 60,
        deltaAddMult: 4,
        detail: '第5席坐镇：+60 筹码 +4 倍率',
        contributed: true
      };
    }
    return { ...NOOP, detail: '第5席为空，未激活' };
  },
  J22: (ctx) => {
    const first = ctx.state.army[0];
    const last = ctx.state.army[4];
    if (first && last && first.unitId === last.unitId) {
      return {
        ...NOOP,
        deltaChips: 120,
        deltaAddMult: 6,
        detail: '首尾同兵种对称！+120 筹码 +6 倍率',
        isHighlight: true,
        contributed: true
      };
    }
    return { ...NOOP, detail: '第1席与第5席非同种兵' };
  },
  J23: () => ({
    ...NOOP,
    detail: '🚩旗手行动时已附带 +20筹/+3倍 及额外+25%增幅'
  }),
  J24: (ctx) => {
    const rightIdx = ctx.jokerIndex + 1;
    const rightInst = ctx.state.jokers[rightIdx];
    if (!rightInst) {
      return { ...NOOP, detail: '右侧无小丑牌可复制' };
    }
    if (!ctx.isJokerActive(rightIdx)) {
      return { ...NOOP, detail: '右侧小丑牌已被封印' };
    }
    if (rightInst.jokerId === 'J24') {
      return { ...NOOP, detail: '无法套娃复制另一张镜像双生' };
    }
    const rightDef = JOKERS_MAP[rightInst.jokerId];
    const handler = JOKER_EFFECTS[rightInst.jokerId];
    if (!handler || !rightDef) return NOOP;

    const copied = handler({
      ...ctx,
      jokerInst: rightInst,
      jokerIndex: rightIdx
    });
    return {
      ...copied,
      detail: `🪞复制[${rightDef.name}]：${copied.detail}`
    };
  },
  J25: (ctx) => {
    if (ctx.totalImprints > 0) {
      return {
        ...NOOP,
        deltaChips: ctx.totalImprints * 18,
        deltaAddMult: ctx.totalImprints,
        detail: `全军 ${ctx.totalImprints} 枚印记 → +${ctx.totalImprints * 18}筹 +${ctx.totalImprints}倍`,
        contributed: true
      };
    }
    return { ...NOOP, detail: '军团暂无吞噬印记' };
  },
  J26: (ctx) => {
    if (ctx.promotedCount > 0) {
      const mm = Math.round(Math.pow(1.5, ctx.promotedCount) * 100) / 100;
      return {
        ...NOOP,
        multiplyMult: mm,
        detail: `${ctx.promotedCount} 名转职高阶兵 → ×${mm}！`,
        isHighlight: true,
        contributed: true
      };
    }
    return { ...NOOP, detail: '尚无 Lv5 转职兵种' };
  },
  J27: (ctx) => {
    const tiers = Math.floor(ctx.totalDevour / 3);
    if (tiers > 0) {
      return {
        ...NOOP,
        deltaChips: tiers * 30,
        detail: `全军共吞 ${ctx.totalDevour} 层 → +${tiers * 30} 筹码`,
        contributed: true
      };
    }
    return { ...NOOP, detail: `总吞噬 ${ctx.totalDevour}/3 层` };
  },
  J28: (ctx) => {
    if (ctx.occupiedCount > 0 && ctx.occupiedCount <= 2) {
      return {
        ...NOOP,
        multiplyMult: 3.0,
        detail: `仅 ${ctx.occupiedCount} 兵出战，独行巨兽 ×3.0！！`,
        isHighlight: true,
        contributed: true
      };
    }
    return { ...NOOP, detail: `出战 ${ctx.occupiedCount} 兵（需 ≤2 名）` };
  },
  J29: (ctx) => {
    const e = ctx.state.runStats.totalEmptySpins;
    if (e > 0) {
      return {
        ...NOOP,
        deltaChips: e * 20,
        deltaAddMult: e * 2,
        detail: `本局空转 ${e} 次 → +${e * 20}筹 +${e * 2}倍`,
        contributed: true
      };
    }
    return { ...NOOP, detail: '本局尚未空转' };
  },
  J30: (ctx) => {
    const reels = getActiveReels(ctx.state);
    const grid = getGridFromPositions(reels, ctx.state.reelPositions);
    let wilds = 0;
    for (const row of grid) {
      for (const sym of row) {
        if (sym === 'wild') wilds += 1;
      }
    }
    if (wilds > 0) {
      return {
        ...NOOP,
        deltaChips: wilds * 30,
        detail: `盘面 ${wilds} 格 ★WILD → +${wilds * 30} 筹码`,
        contributed: true
      };
    }
    return { ...NOOP, detail: '中列已多 1 个 ★WILD（当前盘面无 WILD）' };
  },
  J31: (ctx) => {
    const est = Math.min(25, Math.floor(ctx.state.gold * 0.15));
    return {
      ...NOOP,
      detail: `当前战后预计利息 +${est}💰`
    };
  },
  J32: (ctx) => {
    const r = ctx.state.runStats.totalShopRerolls;
    if (r > 0) {
      return {
        ...NOOP,
        deltaChips: r * 15,
        deltaAddMult: r,
        detail: `刷店 ${r} 次 → +${r * 15}筹 +${r}倍`,
        contributed: true
      };
    }
    return { ...NOOP, detail: '本局尚未刷新商店' };
  },
  J33: (ctx) => {
    const saved = ctx.state.runStats.totalSavedSpins;
    if (saved > 0) {
      const mm = Math.round((1 + saved * 0.1) * 100) / 100;
      return {
        ...NOOP,
        deltaChips: saved * 10,
        multiplyMult: mm,
        detail: `省抽 ${saved} 杆 → +${saved * 10}筹 ×${mm}！`,
        isHighlight: true,
        contributed: true
      };
    }
    return { ...NOOP, detail: '尚无省抽速通纪录' };
  },
  J34: (ctx) => {
    if (ctx.state.gold < 15) {
      return {
        ...NOOP,
        multiplyMult: 2.5,
        detail: `梭哈态（军费 ${ctx.state.gold} < 15💰）→ ×2.5！`,
        isHighlight: true,
        contributed: true
      };
    }
    return { ...NOOP, detail: `军费 ${ctx.state.gold}💰 ≥ 15（花光触发×2.5）` };
  },
  J35: () => ({
    ...NOOP,
    detail: '🔮奥术炮手行动时已额外 +25 筹码'
  }),
  J36: (ctx) => {
    if (ctx.round === 1) {
      return {
        ...NOOP,
        deltaChips: 100,
        deltaAddMult: 8,
        detail: '首回合重拳出击！+100筹 +8倍',
        isHighlight: true,
        contributed: true
      };
    }
    return { ...NOOP, detail: '仅在第 1 回合生效' };
  },
  J37: (ctx) => {
    if (ctx.round === 3) {
      return {
        ...NOOP,
        multiplyMult: 2.8,
        detail: '第 3 回合压哨绝杀 → ×2.8！！',
        isHighlight: true,
        contributed: true
      };
    }
    return { ...NOOP, detail: `第 ${ctx.round}/3 回合蓄力中（R3 ×2.8）` };
  },
  J38: (ctx) => {
    if (ctx.leftEffectiveCount >= 3) {
      return {
        ...NOOP,
        multiplyMult: 2.2,
        detail: `左侧 ${ctx.leftEffectiveCount} 张小丑已联动，引爆 ×2.2！`,
        isHighlight: true,
        contributed: true
      };
    }
    return {
      ...NOOP,
      detail: `左侧仅 ${ctx.leftEffectiveCount}/3 张生效卡，放最右更强`
    };
  },
  J39: (ctx) => {
    const c = ctx.state.actStats.compoundSets;
    if (c > 0) {
      return {
        ...NOOP,
        deltaChips: c * 30,
        deltaAddMult: c,
        detail: `本幕复合 ${c} 组 → +${c * 30}筹 +${c}倍`,
        contributed: true
      };
    }
    return { ...NOOP, detail: '本幕尚未录复合大项' };
  },
  J40: (ctx) => {
    const m = ctx.state.actStats.machineSets;
    if (m > 0) {
      return {
        ...NOOP,
        deltaChips: m * 25,
        deltaShield: m * 6,
        detail: `本幕器械 ${m} 组 → +${m * 25}筹 +${m * 6}盾`,
        contributed: true
      };
    }
    return { ...NOOP, detail: '本幕尚未录固定器械' };
  },
  J41: (ctx) => {
    const o = ctx.state.runStats.totalOverperformSets;
    if (o > 0) {
      const mm = Math.round((1 + o * 0.2) * 100) / 100;
      return {
        ...NOOP,
        multiplyMult: mm,
        detail: `超量训练 ${o} 组 → ×${mm}！`,
        isHighlight: true,
        contributed: true
      };
    }
    return { ...NOOP, detail: '完成超量组（≥1.15x）叠倍率' };
  },
  J42: (ctx) => {
    const mm = Math.round((1 + 0.6 * ctx.state.act) * 100) / 100;
    return {
      ...NOOP,
      multiplyMult: mm,
      detail: `第 ${ctx.state.act} 幕全勤加成 → ×${mm}！`,
      isHighlight: true,
      contributed: true
    };
  },
  J43: (ctx) => {
    const count = ctx.state.jokers.length;
    return {
      ...NOOP,
      deltaChips: count * 25,
      deltaAddMult: count * 2,
      detail: `持有 ${count} 张小丑 → +${count * 25}筹 +${count * 2}倍`,
      contributed: count > 0
    };
  },
  J44: (ctx) => {
    const rc = ctx.state.relics.length;
    if (rc > 0) {
      const mm = Math.round((1 + rc * 0.75) * 100) / 100;
      return {
        ...NOOP,
        multiplyMult: mm,
        detail: `${rc} 件遗物共鸣 → ×${mm}！`,
        isHighlight: true,
        contributed: true
      };
    }
    return { ...NOOP, detail: '暂无 Boss 遗物' };
  },
  J45: (ctx) => {
    const selfDmg = ctx.armyHp > 1 ? Math.min(15, ctx.armyHp - 1) : 0;
    return {
      ...NOOP,
      multiplyMult: 3.2,
      damageSelf: selfDmg,
      detail:
        selfDmg > 0
          ? `燃血契约！自扣 ${selfDmg} HP 换 ×3.2！！`
          : '残血保底触发！×3.2！！',
      isHighlight: true,
      contributed: true
    };
  }
};
