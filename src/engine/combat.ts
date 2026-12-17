import { JOKERS_MAP } from '../data/jokers';
import { ECONOMY_CONFIG } from '../data/reels';
import { UNITS_MAP } from '../data/units';
import { getWaveDef } from '../data/waves';
import {
  ArmySlotUnit,
  CombatSession,
  CombatStepEvent,
  GameState
} from '../types/game';
import { makeUid } from './army';

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

/** 创建一场战斗会话 */
export function createCombatSession(state: GameState): CombatSession {
  const wave = getWaveDef(state.act, state.waveIndex);
  return {
    wave,
    round: 1,
    enemyHp: wave.hp,
    enemyMaxHp: wave.hp,
    armyHp: state.armyHp,
    armyMaxHp: state.armyMaxHp,
    shield: 0,
    overloadStacks: 0,
    lockedJokerIndex: null,
    status: 'READY',
    lastRoundSteps: [],
    totalDamageDealt: 0,
    isFirstClear: !state.waveAttempted,
    isPerfectClear: false,
    bonusGoldEarned: 0,
    speedBonusGold: 0,
    bonusRerollsEarned: 0
  };
}

/** 计算单位在指定站位下的单次触发数值 */
function evaluateUnitTrigger(
  unit: ArmySlotUnit,
  slotIndex: number,
  army: (ArmySlotUnit | null)[],
  round: 1 | 2 | 3
): {
  chips: number;
  shield: number;
  addMult: number;
  extraXMult: number;
  note: string;
} {
  const def = UNITS_MAP[unit.unitId];
  const lvOffset = unit.level - 1;

  let chips = def.baseChips + def.chipsPerLevel * lvOffset;
  let shield = def.baseShield + def.shieldPerLevel * lvOffset;
  let addMult = def.baseAddMult + def.addMultPerLevel * lvOffset;
  let extraXMult = 1;
  const notes: string[] = [];

  if (unit.unitId === 'ranger') {
    const otherRangers = army.filter(
      (u, idx) => u !== null && idx !== slotIndex && u.unitId === 'ranger'
    ).length;
    if (otherRangers > 0) {
      const volleyChips = otherRangers * (15 + 10 * lvOffset);
      chips += volleyChips;
      notes.push(`齐射+${volleyChips}`);
    }
  }

  if (unit.unitId === 'banner' && round >= 2) {
    const warcry = round === 2 ? 1 : 2;
    addMult += warcry;
    notes.push(`战吼+${warcry}倍`);
  }

  if (unit.unitId === 'devourer') {
    const devChips = unit.devourCount * 10;
    const devMult = Math.floor(unit.devourCount / 3) * 2;
    chips += devChips;
    addMult += devMult;
    if (unit.level >= 6) {
      extraXMult = 2.0;
      notes.push('Lv6狂食×2.0');
    } else if (unit.level >= 4) {
      extraXMult = 1.5;
      notes.push('Lv4狂食×1.5');
    }
  }

  // 检查左侧是否有🚩战吼旗手加持当前格子
  if (slotIndex > 0) {
    const leftUnit = army[slotIndex - 1];
    if (leftUnit && leftUnit.unitId === 'banner') {
      const boostFactor = 1.5 + (leftUnit.level - 1) * 0.25;
      chips = Math.round(chips * boostFactor);
      shield = Math.round(shield * boostFactor);
      addMult = Math.round(addMult * boostFactor);
      notes.push(`旗手×${round2(boostFactor)}`);
    }
  }

  return {
    chips,
    shield,
    addMult,
    extraXMult,
    note: notes.join(' ')
  };
}

/**
 * 结算当前回合的完整冲锋 + 小丑牌逐张连跳 + Boss反击
 * 全程生成逐步事件 `CombatStepEvent[]` 供前端 170ms 连跳演出
 */
export function resolveCombatRound(
  state: GameState,
  session: CombatSession
): {
  nextState: GameState;
  nextSession: CombatSession;
} {
  if (session.status === 'VICTORY' || session.status === 'DEFEAT') {
    return { nextState: state, nextSession: session };
  }

  const steps: CombatStepEvent[] = [];
  let chips = 0;
  let mult = 1;
  let shield = session.shield;
  let enemyHp = session.enemyHp;
  let armyHp = session.armyHp;
  let overloadStacks = session.overloadStacks;
  let lockedJokerIndex: number | null = null;

  const wave = session.wave;
  const round = session.round;

  // Act2 Boss 回合初特殊机制：偷盾 + 封锁最左小丑牌
  if (wave.bossMechanic === 'act2_steal_and_lock') {
    const stolen = Math.floor(shield * 0.2);
    shield = Math.max(0, shield - stolen);
    if (state.jokers.length > 0) {
      lockedJokerIndex = 0;
    }
    steps.push({
      id: makeUid('step'),
      sourceType: 'enemy',
      label: wave.name,
      detail:
        lockedJokerIndex !== null
          ? `Boss 偷取 ${stolen} 护盾并封印最左侧小丑牌！`
          : `Boss 偷取 ${stolen} 护盾`,
      deltaChips: 0,
      deltaAddMult: 0,
      multiplyMult: 1,
      deltaShield: -stolen,
      damageEnemy: 0,
      damageSelf: 0,
      chipsAfter: chips,
      multAfter: mult,
      shieldAfter: shield,
      enemyHpAfter: enemyHp,
      armyHpAfter: armyHp,
      isHighlight: true,
      impactLevel: 'mult'
    });
  }

  const isJokerActive = (idx: number): boolean =>
    lockedJokerIndex === null || idx !== lockedJokerIndex;

  const activeJokers = state.jokers.filter((_, idx) => isJokerActive(idx));
  const hasJ01 = activeJokers.some((j) => j.jokerId === 'J01');
  const hasJ04 = activeJokers.some((j) => j.jokerId === 'J04');
  const hasJ06 = activeJokers.some((j) => j.jokerId === 'J06');
  const hasJ12 = activeJokers.some((j) => j.jokerId === 'J12');

  // 决定本轮出战兵种触发索引顺序（J06 狂风连弩让最左前 2 名非空兵种再触发 1 次）
  const occupiedIndices: number[] = [];
  state.army.forEach((u, idx) => {
    if (u) occupiedIndices.push(idx);
  });

  const triggerQueue: { slotIdx: number; isEcho: boolean }[] =
    occupiedIndices.map((idx) => ({ slotIdx: idx, isEcho: false }));

  if (hasJ06) {
    occupiedIndices.slice(0, 2).forEach((idx) => {
      triggerQueue.push({ slotIdx: idx, isEcho: true });
    });
  }

  // 1. 军团 5 格依次触发
  for (const item of triggerQueue) {
    const unit = state.army[item.slotIdx];
    if (!unit) continue;
    const def = UNITS_MAP[unit.unitId];
    const evalRes = evaluateUnitTrigger(unit, item.slotIdx, state.army, round);

    let dChips = evalRes.chips;
    let dShield = evalRes.shield;
    let dMult = evalRes.addMult;
    let xMult = evalRes.extraXMult;
    const detailParts: string[] = [];

    if (item.isEcho) detailParts.push('🌪️连弩再发');
    if (evalRes.note) detailParts.push(evalRes.note);

    // 随动小丑被动：J01 重盾加成 / J04 游侠加成 / J12 法师超载
    if (unit.unitId === 'shield' && hasJ01) {
      dShield += 15;
      dChips += 40;
      detailParts.push('钢板+40筹/+15盾');
    }
    if (unit.unitId === 'ranger' && hasJ04) {
      dMult += 3;
      detailParts.push('箭囊+3倍');
    }
    if (unit.unitId === 'mage' && hasJ12) {
      overloadStacks += 1;
      detailParts.push(`超载层+1(${overloadStacks})`);
    }

    chips += dChips;
    shield += dShield;
    mult = round2(mult + dMult);
    if (xMult > 1) {
      mult = round2(mult * xMult);
    }

    steps.push({
      id: makeUid('step'),
      sourceType: 'unit',
      slotIndex: item.slotIdx,
      label: `${def.icon}${def.name} Lv${unit.level}`,
      detail: detailParts.join(' · ') || '出击',
      deltaChips: dChips,
      deltaAddMult: dMult,
      multiplyMult: xMult,
      deltaShield: dShield,
      damageEnemy: 0,
      damageSelf: 0,
      chipsAfter: chips,
      multAfter: mult,
      shieldAfter: shield,
      enemyHpAfter: enemyHp,
      armyHpAfter: armyHp,
      impactLevel: xMult > 1 ? 'mult' : 'normal'
    });
  }

  // 2. 小丑牌严格从左到右逐张点亮结算
  const countByUnit: Record<string, number> = {};
  let maxLv = 0;
  let maxDevour = 0;
  let occupiedCount = 0;

  for (const u of state.army) {
    if (!u) continue;
    occupiedCount += 1;
    countByUnit[u.unitId] = (countByUnit[u.unitId] ?? 0) + 1;
    if (u.level > maxLv) maxLv = u.level;
    if (u.devourCount > maxDevour) maxDevour = u.devourCount;
  }
  const distinctUnitTypes = Object.keys(countByUnit).length;
  const hasThreeSame = Object.values(countByUnit).some((c) => c >= 3);

  state.jokers.forEach((jokerInst, jIdx) => {
    const jDef = JOKERS_MAP[jokerInst.jokerId];
    if (!jDef) return;

    if (!isJokerActive(jIdx)) {
      steps.push({
        id: makeUid('step'),
        sourceType: 'joker',
        slotIndex: jIdx,
        label: `${jDef.icon}${jDef.name}`,
        detail: '🔒 已被 Boss 封印本回合',
        deltaChips: 0,
        deltaAddMult: 0,
        multiplyMult: 1,
        deltaShield: 0,
        damageEnemy: 0,
        damageSelf: 0,
        chipsAfter: chips,
        multAfter: mult,
        shieldAfter: shield,
        enemyHpAfter: enemyHp,
        armyHpAfter: armyHp
      });
      return;
    }

    let dChips = 0;
    let dAddMult = 0;
    let mMult = 1;
    let detail = '就绪';

    switch (jokerInst.jokerId) {
      case 'J01': {
        detail = '重盾兵种已获 +40筹/+15盾 加成';
        break;
      }
      case 'J02': {
        dChips = shield * 2;
        chips += dChips;
        detail = `护盾转筹码 +${dChips}（格挡后再反震）`;
        break;
      }
      case 'J03': {
        if (shield >= 100) {
          mMult = 2.0;
          mult = round2(mult * 2.0);
          detail = `护盾 ${shield} ≥ 100，触发 ×2.0！`;
        } else {
          detail = `当前护盾 ${shield} < 100（回合末保留50%盾）`;
        }
        break;
      }
      case 'J04': {
        if (hasThreeSame) {
          mMult = 1.5;
          mult = round2(mult * 1.5);
          detail = '同兵种 ≥3，总倍率 ×1.5！';
        } else {
          detail = '游侠已触发齐射 +3 倍率';
        }
        break;
      }
      case 'J05': {
        if (occupiedCount === 5) {
          const added = Math.floor(chips * 0.5);
          dChips = added;
          chips += added;
          dAddMult = distinctUnitTypes * 3;
          mult = round2(mult + dAddMult);
          detail = `5席满阵！筹码+50%(+${added})，${distinctUnitTypes}兵种+${dAddMult}倍`;
        } else {
          detail = `当前 ${occupiedCount}/5 席未满`;
        }
        break;
      }
      case 'J06': {
        detail = '已驱动最左 2 名兵种二次冲锋';
        break;
      }
      case 'J07': {
        if (jokerInst.stacks > 0) {
          dAddMult = jokerInst.stacks;
          mult = round2(mult + dAddMult);
          detail = `吞噬成长 +${dAddMult} 倍率`;
        } else {
          detail = '暂未吞噬叠层';
        }
        break;
      }
      case 'J08': {
        if (maxLv > 2) {
          mMult = round2(1 + (maxLv - 2) * 0.35);
          mult = round2(mult * mMult);
          detail = `最高 Lv${maxLv}，触发 ×${mMult}！`;
        } else {
          detail = '需兵种达到 Lv3 以上激活';
        }
        break;
      }
      case 'J09': {
        const tiers = Math.floor(maxDevour / 5);
        if (tiers > 0) {
          mMult = round2(Math.pow(1.5, tiers));
          mult = round2(mult * mMult);
          detail = `最高 ${maxDevour} 层吞噬(${tiers}阶)，×${mMult}！`;
        } else {
          detail = `最高吞噬 ${maxDevour}/5 层未激活`;
        }
        break;
      }
      case 'J10': {
        const n = state.runStats.totalNudgesUsed;
        if (n > 0) {
          dChips = 15 * n;
          dAddMult = n;
          chips += dChips;
          mult = round2(mult + dAddMult);
          detail = `已微移 ${n} 次：+${dChips}筹 +${dAddMult}倍`;
        } else {
          detail = '尚未使用过微移';
        }
        break;
      }
      case 'J11': {
        const bonus = Math.min(40, Math.floor(state.gold / 20) * 4);
        if (bonus > 0) {
          dAddMult = bonus;
          mult = round2(mult + bonus);
          detail = `持有 ${state.gold}💰 → +${bonus} 倍率`;
        } else {
          detail = '军费不足 20💰';
        }
        break;
      }
      case 'J12': {
        if (overloadStacks > 0) {
          mMult = round2(1 + overloadStacks * 0.5);
          mult = round2(mult * mMult);
          detail = `法阵超载 ${overloadStacks} 层 → ×${mMult}！`;
        } else {
          detail = '场上无🔮奥术炮手叠层';
        }
        break;
      }
      case 'J13': {
        const totalIso = jokerInst.stacks + state.actStats.isolationSets;
        if (totalIso > 0) {
          dAddMult = totalIso * 2;
          mult = round2(mult + dAddMult);
          detail = `孤立 ${totalIso} 组 → +${dAddMult} 倍率`;
        } else {
          detail = '本幕尚未完成孤立动作';
        }
        break;
      }
      case 'J14': {
        const subs = state.runStats.totalSubstitutesUsed;
        if (subs > 0) {
          mMult = round2(1 + subs * 0.4);
          mult = round2(mult * mMult);
          detail = `平替 ${subs} 次 → ×${mMult}！`;
        } else {
          detail = '本局尚未触发器械平替';
        }
        break;
      }
      case 'J15': {
        const prCount = state.runStats.prActionIds.length;
        if (prCount >= 1) {
          mMult = round2(2.2 + (prCount - 1) * 0.5);
          mult = round2(mult * mMult);
          detail = `已破 ${prCount} 项 PR → ×${mMult}！`;
        } else {
          detail = '破任意动作 PR 后激活 ×2.2';
        }
        break;
      }
      case 'J16': {
        const n = state.runStats.totalNudgesUsed;
        if (n > 0) {
          dChips = 20 * n;
          chips += dChips;
          detail = `已解锁透视，微移 ${n} 次 → +${dChips} 筹码`;
        } else {
          detail = '已解锁上下格透视！';
        }
        break;
      }
    }

    steps.push({
      id: makeUid('step'),
      sourceType: 'joker',
      slotIndex: jIdx,
      label: `${jDef.icon}${jDef.name}`,
      detail,
      deltaChips: dChips,
      deltaAddMult: dAddMult,
      multiplyMult: mMult,
      deltaShield: 0,
      damageEnemy: 0,
      damageSelf: 0,
      chipsAfter: chips,
      multAfter: mult,
      shieldAfter: shield,
      enemyHpAfter: enemyHp,
      armyHpAfter: armyHp,
      isHighlight: mMult > 1 || dAddMult >= 6,
      impactLevel: mMult > 1 ? 'mult' : 'normal'
    });
  });

  // 3. Boss 遗物：战神号角 R1 ×1.6
  if (round === 1 && state.relics.includes('horn')) {
    mult = round2(mult * 1.6);
    steps.push({
      id: makeUid('step'),
      sourceType: 'relic',
      label: '📯战神号角',
      detail: '第1回合先手爆发 ×1.6！',
      deltaChips: 0,
      deltaAddMult: 0,
      multiplyMult: 1.6,
      deltaShield: 0,
      damageEnemy: 0,
      damageSelf: 0,
      chipsAfter: chips,
      multAfter: mult,
      shieldAfter: shield,
      enemyHpAfter: enemyHp,
      armyHpAfter: armyHp,
      isHighlight: true,
      impactLevel: 'mult'
    });
  }

  // 4. 结算本轮轰击总伤（含 Act3 Boss 三段式机制）
  let rawDamage = Math.floor(chips * mult);
  let phaseDetail = `第 ${round} 击合体轰击：${chips.toLocaleString()} × ${mult}`;

  if (wave.bossMechanic === 'act3_three_phases') {
    if (round === 1) {
      rawDamage = Math.floor(rawDamage * 0.8);
      phaseDetail += '（R1 铁甲减伤20%）';
    } else if (round === 3) {
      rawDamage = Math.floor(rawDamage * 1.5);
      phaseDetail += '（R3 核心暴露 ×1.5 核爆！）';
    }
  }

  enemyHp = Math.max(0, enemyHp - rawDamage);
  const nextMaxSingleHit = Math.max(state.runStats.maxSingleHit, rawDamage);

  steps.push({
    id: makeUid('step'),
    sourceType: 'summary',
    label: '💥 军团合击',
    detail: phaseDetail,
    deltaChips: 0,
    deltaAddMult: 0,
    multiplyMult: 1,
    deltaShield: 0,
    damageEnemy: rawDamage,
    damageSelf: 0,
    chipsAfter: chips,
    multAfter: mult,
    shieldAfter: shield,
    enemyHpAfter: enemyHp,
    armyHpAfter: armyHp,
    isHighlight: true,
    impactLevel: 'boom'
  });

  // 5. 若敌人未死，敌方发动反击 + 检测 J02 反震伤
  if (enemyHp > 0) {
    let enemyAtk = wave.atk;
    if (wave.bossMechanic === 'act1_heavy_r2' && round === 2) {
      enemyAtk = 65;
    } else if (wave.bossMechanic === 'act3_three_phases' && round === 2) {
      enemyAtk = 165;
    }

    const blocked = Math.min(shield, enemyAtk);
    const hpLost = Math.max(0, enemyAtk - shield);
    const shieldBeforeCounter = shield;
    const shieldRemainingAfterHit = Math.max(0, shield - enemyAtk);
    armyHp = Math.max(0, armyHp - hpLost);

    steps.push({
      id: makeUid('step'),
      sourceType: 'enemy',
      label: `⚔️ ${wave.name} 反击`,
      detail:
        hpLost === 0
          ? `护盾完全格挡 ${enemyAtk} 伤害！`
          : `造成 ${enemyAtk} 伤（护盾格挡 ${blocked}，扣血 ${hpLost}）`,
      deltaChips: 0,
      deltaAddMult: 0,
      multiplyMult: 1,
      deltaShield: -blocked,
      damageEnemy: 0,
      damageSelf: hpLost,
      chipsAfter: chips,
      multAfter: mult,
      shieldAfter: shieldRemainingAfterHit,
      enemyHpAfter: enemyHp,
      armyHpAfter: armyHp
    });

    // J02 铁壁反震
    const hasJ02 = activeJokers.some((j) => j.jokerId === 'J02');
    if (hasJ02 && blocked > 0 && armyHp > 0) {
      const reflectDmg = Math.floor(shieldBeforeCounter * 5 * mult);
      enemyHp = Math.max(0, enemyHp - reflectDmg);
      steps.push({
        id: makeUid('step'),
        sourceType: 'joker',
        slotIndex: state.jokers.findIndex((j) => j.jokerId === 'J02'),
        label: '🛡️铁壁反震',
        detail: `格挡触发反震 ${reflectDmg.toLocaleString()} 伤害！`,
        deltaChips: 0,
        deltaAddMult: 0,
        multiplyMult: 1,
        deltaShield: 0,
        damageEnemy: reflectDmg,
        damageSelf: 0,
        chipsAfter: chips,
        multAfter: mult,
        shieldAfter: shieldRemainingAfterHit,
        enemyHpAfter: enemyHp,
        armyHpAfter: armyHp,
        isHighlight: true,
        impactLevel: 'boom'
      });
    }

    // 回合末护盾结算（J03 保留 50%，否则清零）
    const hasJ03 = activeJokers.some((j) => j.jokerId === 'J03');
    shield = hasJ03 ? Math.floor(shieldRemainingAfterHit * 0.5) : 0;
  }

  // 6. 判断胜利 / 进入下一回合 / 软败北
  let status: CombatSession['status'] = 'READY';
  let nextRound = round;
  let nextState: GameState = {
    ...state,
    runStats: {
      ...state.runStats,
      maxSingleHit: nextMaxSingleHit
    }
  };
  let isPerfectClear = false;
  let bonusGoldEarned = 0;
  let speedBonusGold = 0;
  let bonusRerollsEarned = 0;

  if (enemyHp <= 0) {
    status = 'VICTORY';
    const isPerfect =
      session.isFirstClear && armyHp >= Math.floor(session.armyMaxHp * 0.7);
    isPerfectClear = isPerfect;

    const hornMultiplier = state.relics.includes('horn') ? 2 : 1;
    const perfectGold = isPerfect ? 10 * hornMultiplier : 0;
    const perfectReroll = isPerfect ? 1 : 0;
    const eliteReroll = wave.isElite && session.isFirstClear ? 1 : 0;

    // 省抽速通勇气奖（前 4 波且首次通关：每省下 1 杆额外奖 +5💰）
    if (!wave.isBoss && session.isFirstClear) {
      const savedSpins = Math.max(0, state.waveSpinLimit - state.waveSpinsUsed);
      speedBonusGold = savedSpins * ECONOMY_CONFIG.speedBonusGoldPerSpin;
    }

    bonusGoldEarned = wave.rewardGold + perfectGold + speedBonusGold;
    bonusRerollsEarned = perfectReroll + eliteReroll;

    const healedHp = Math.min(
      state.armyMaxHp,
      armyHp + Math.round(state.armyMaxHp * 0.2)
    );
    nextState = {
      ...nextState,
      gold: nextState.gold + bonusGoldEarned,
      freeRerolls: Math.min(
        3,
        nextState.freeRerolls + bonusRerollsEarned
      ),
      armyHp: healedHp,
      waveAttempted: false
    };
  } else if (armyHp <= 0 || round >= 3) {
    // 软败北：撤回备战区补满最低保底血量，并临时追加 +2 杆救场配额，绝不死档
    status = 'DEFEAT';
    nextState = {
      ...nextState,
      armyHp: Math.max(Math.floor(state.armyMaxHp * 0.8), state.armyHp),
      waveAttempted: true,
      waveSpinLimit:
        state.waveIndex < 4
          ? state.waveSpinLimit + ECONOMY_CONFIG.defeatExtraSpins
          : state.waveSpinLimit
    };
  } else {
    nextRound = (round + 1) as 1 | 2 | 3;
    nextState = {
      ...nextState,
      armyHp
    };
  }

  return {
    nextState,
    nextSession: {
      ...session,
      round: nextRound,
      enemyHp,
      armyHp,
      shield,
      overloadStacks,
      lockedJokerIndex,
      status,
      lastRoundSteps: steps,
      totalDamageDealt: session.totalDamageDealt + (session.enemyHp - enemyHp),
      isPerfectClear,
      bonusGoldEarned,
      speedBonusGold,
      bonusRerollsEarned
    }
  };
}
