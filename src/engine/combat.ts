import { getAscensionConfig } from '../data/ascension';
import { JOKERS_MAP } from '../data/jokers';
import { ECONOMY_CONFIG } from '../data/reels';
import { PROMOTIONS_MAP, UNITS_MAP } from '../data/units';
import { getWaveDef } from '../data/waves';
import {
  ArmySlotUnit,
  CombatSession,
  CombatStepEvent,
  GameState
} from '../types/game';
import { makeUid } from './army';
import { JOKER_EFFECTS } from './jokerEffects';

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

/** 创建一场战斗会话（应用进阶难度缩放） */
export function createCombatSession(state: GameState): CombatSession {
  const rawWave = getWaveDef(state.act, state.waveIndex);
  const asc = getAscensionConfig(state.ascension);
  const scaledWave = {
    ...rawWave,
    hp: Math.round(rawWave.hp * asc.enemyHpMult),
    atk: Math.round(rawWave.atk * asc.enemyAtkMult)
  };

  return {
    wave: scaledWave,
    round: 1,
    enemyHp: scaledWave.hp,
    enemyMaxHp: scaledWave.hp,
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
    interestGold: 0,
    bonusRerollsEarned: 0
  };
}

/** 计算单位在指定站位下的单次触发数值（含 5 种吞噬印记 & 10 种 Lv5 转职） */
export function evaluateUnitTrigger(
  unit: ArmySlotUnit,
  slotIndex: number,
  army: (ArmySlotUnit | null)[],
  round: 1 | 2 | 3,
  hasJ23: boolean
): {
  chips: number;
  shield: number;
  addMult: number;
  extraXMult: number;
  note: string;
} {
  const def = UNITS_MAP[unit.unitId];
  const lvOffset = unit.level - 1;
  const promo = unit.promotionId;
  const occupiedCount = army.filter((u) => u !== null).length;

  let chips = def.baseChips + def.chipsPerLevel * lvOffset;
  let shield = def.baseShield + def.shieldPerLevel * lvOffset;
  let addMult = def.baseAddMult + def.addMultPerLevel * lvOffset;
  let extraXMult = 1;
  const notes: string[] = [];

  if (promo && PROMOTIONS_MAP[promo]) {
    notes.push(PROMOTIONS_MAP[promo].shortTag);
  }

  // 基础兵种特质 & 转职质变
  if (unit.unitId === 'ranger') {
    const otherRangers = army.filter(
      (u, idx) => u !== null && idx !== slotIndex && u.unitId === 'ranger'
    ).length;
    if (otherRangers > 0) {
      const volleyChips = otherRangers * (15 + 10 * lvOffset);
      chips += volleyChips;
      notes.push(`齐射+${volleyChips}`);
    }
    if (promo === 'ranger_gatling') {
      chips *= 2;
    } else if (promo === 'ranger_sniper') {
      chips += 120;
      extraXMult = round2(extraXMult * 1.6);
    }
  }

  if (unit.unitId === 'shield') {
    if (promo === 'shield_paladin') {
      shield *= 2;
      chips += shield;
      notes.push('护盾转筹');
    } else if (promo === 'shield_juggernaut') {
      chips += 30;
      extraXMult = round2(extraXMult * 1.4);
    }
  }

  if (unit.unitId === 'mage') {
    if (promo === 'mage_archmage') {
      addMult *= 2;
      extraXMult = round2(extraXMult * 1.5);
    } else if (promo === 'mage_chronomancer') {
      addMult += occupiedCount * 3;
      chips += occupiedCount * 20;
      notes.push(`共振+${occupiedCount * 3}倍`);
    }
  }

  if (unit.unitId === 'banner') {
    if (promo === 'banner_marshal') {
      const warcry = round === 1 ? 3 : round === 2 ? 5 : 7;
      addMult += warcry;
      notes.push(`元帅+${warcry}倍`);
    } else {
      if (promo === 'banner_vanguard') {
        shield += 25;
      }
      if (round >= 2) {
        const warcry = round === 2 ? 1 : 2;
        addMult += warcry;
        notes.push(`战吼+${warcry}倍`);
      }
    }
  }

  if (unit.unitId === 'devourer') {
    if (promo === 'devourer_titan') {
      chips += unit.devourCount * 20;
      addMult += Math.floor(unit.devourCount / 2) * 3;
      extraXMult = round2(extraXMult * 2.2);
    } else {
      chips += unit.devourCount * 10;
      addMult += Math.floor(unit.devourCount / 3) * 2;
      if (unit.level >= 6) {
        extraXMult = round2(extraXMult * 2.0);
        notes.push('Lv6狂食×2.0');
      } else if (unit.level >= 4) {
        extraXMult = round2(extraXMult * 1.5);
        notes.push('Lv4狂食×1.5');
      }
    }
    if (promo === 'devourer_berserker') {
      chips *= 2;
      const impBonus = 1 + unit.imprints.length * 0.4;
      extraXMult = round2(extraXMult * impBonus);
    }
  }

  // 结算 5 种吞噬印记（最多 3 枚）
  if (unit.imprints && unit.imprints.length > 0) {
    for (const imp of unit.imprints) {
      if (imp === 'shield') shield += 14;
      else if (imp === 'ranger') chips += 30;
      else if (imp === 'mage') addMult += 2;
      else if (imp === 'banner') chips = Math.round(chips * 1.2);
      else if (imp === 'devourer') {
        chips += 15;
        if (round >= 2) addMult += 2;
      }
    }
    notes.push(`${unit.imprints.length}印记`);
  }

  // 检查相邻旗手加持（左格任意旗手均加持右格；右格仅限 banner_vanguard 双侧加持）
  const applyBannerBoost = (b: ArmySlotUnit, dirLabel: string) => {
    const basePct = 0.5 + (b.level - 1) * 0.25;
    const marshalMul = b.promotionId === 'banner_marshal' ? 2 : 1;
    const j23Bonus = hasJ23 ? 0.25 : 0;
    const factor = 1 + basePct * marshalMul + j23Bonus;
    chips = Math.round(chips * factor);
    shield = Math.round(shield * factor);
    addMult = Math.round(addMult * factor);
    notes.push(`${dirLabel}×${round2(factor)}`);
  };

  if (slotIndex > 0) {
    const leftUnit = army[slotIndex - 1];
    if (leftUnit && leftUnit.unitId === 'banner') {
      applyBannerBoost(leftUnit, '旗');
    }
  }
  if (slotIndex < army.length - 1) {
    const rightUnit = army[slotIndex + 1];
    if (
      rightUnit &&
      rightUnit.unitId === 'banner' &&
      rightUnit.promotionId === 'banner_vanguard'
    ) {
      applyBannerBoost(rightUnit, '战神旗');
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
 * 结算当前回合的完整冲锋 + 45 张小丑牌连跳 + Boss反击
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

  // Act2 Boss 回合初机制：偷盾 + 封印最左侧小丑牌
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
      impactLevel: 'normal'
    });
  }

  const isJokerActive = (idx: number): boolean =>
    lockedJokerIndex === null || idx !== lockedJokerIndex;

  const activeJokers = state.jokers.filter((_, idx) => isJokerActive(idx));
  const hasJ01 = activeJokers.some((j) => j.jokerId === 'J01');
  const hasJ04 = activeJokers.some((j) => j.jokerId === 'J04');
  const hasJ06 = activeJokers.some((j) => j.jokerId === 'J06');
  const hasJ12 = activeJokers.some((j) => j.jokerId === 'J12');
  const hasJ23 = activeJokers.some((j) => j.jokerId === 'J23');
  const hasJ35 = activeJokers.some((j) => j.jokerId === 'J35');

  // 决定出战兵种触发顺序（J06 最左前 2 再发 + ranger_gatling 独立再打 1 次）
  const occupiedIndices: number[] = [];
  state.army.forEach((u, idx) => {
    if (u) occupiedIndices.push(idx);
  });

  const triggerQueue: { slotIdx: number; echoTag: string | null }[] = [];
  for (const idx of occupiedIndices) {
    triggerQueue.push({ slotIdx: idx, echoTag: null });
    if (state.army[idx]?.promotionId === 'ranger_gatling') {
      triggerQueue.push({ slotIdx: idx, echoTag: '⚡连弩再射' });
    }
  }
  if (hasJ06) {
    occupiedIndices.slice(0, 2).forEach((idx) => {
      triggerQueue.push({ slotIdx: idx, echoTag: '🌪️连弩再发' });
    });
  }

  // 1. 军团 5 格依次触发
  for (const item of triggerQueue) {
    const unit = state.army[item.slotIdx];
    if (!unit) continue;
    const def = UNITS_MAP[unit.unitId];
    const evalRes = evaluateUnitTrigger(
      unit,
      item.slotIdx,
      state.army,
      round,
      hasJ23
    );

    let dChips = evalRes.chips;
    let dShield = evalRes.shield;
    let dMult = evalRes.addMult;
    const xMult = evalRes.extraXMult;
    const detailParts: string[] = [];

    if (item.echoTag) detailParts.push(item.echoTag);
    if (evalRes.note) detailParts.push(evalRes.note);

    if (unit.unitId === 'shield' && hasJ01) {
      dShield += 15;
      dChips += 40;
      detailParts.push('钢板+40筹/+15盾');
    }
    if (unit.unitId === 'ranger' && hasJ04) {
      dMult += 3;
      detailParts.push('箭囊+3倍');
    }
    if (unit.unitId === 'mage') {
      if (hasJ35) {
        dChips += 25;
        detailParts.push('魔方+25筹');
      }
      if (hasJ12) {
        overloadStacks += 1;
        detailParts.push(`超载层+1(${overloadStacks})`);
      }
    }
    if (unit.unitId === 'banner' && hasJ23) {
      dChips += 20;
      dMult += 3;
      detailParts.push('军鼓+20筹/+3倍');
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

  // 2. 小丑牌严格从左到右逐张点亮（基于注册表 JOKER_EFFECTS）
  const countByUnit: Record<string, number> = {};
  let maxLv = 0;
  let maxDevour = 0;
  let totalDevour = 0;
  let totalImprints = 0;
  let promotedCount = 0;
  let occupiedCount = 0;

  for (const u of state.army) {
    if (!u) continue;
    occupiedCount += 1;
    countByUnit[u.unitId] = (countByUnit[u.unitId] ?? 0) + 1;
    if (u.level > maxLv) maxLv = u.level;
    if (u.devourCount > maxDevour) maxDevour = u.devourCount;
    totalDevour += u.devourCount;
    totalImprints += u.imprints?.length ?? 0;
    if (u.promotionId) promotedCount += 1;
  }
  const distinctUnitTypes = Object.keys(countByUnit).length;
  const hasThreeSame = Object.values(countByUnit).some((c) => c >= 3);
  let leftEffectiveCount = 0;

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
        armyHpAfter: armyHp,
        impactLevel: 'normal'
      });
      return;
    }

    const handler = JOKER_EFFECTS[jokerInst.jokerId];
    if (!handler) return;

    const out = handler({
      state,
      jokerInst,
      jokerIndex: jIdx,
      round,
      chips,
      mult,
      shield,
      armyHp,
      armyMaxHp: session.armyMaxHp,
      overloadStacks,
      occupiedCount,
      distinctUnitTypes,
      hasThreeSame,
      maxLv,
      maxDevour,
      totalDevour,
      totalImprints,
      promotedCount,
      leftEffectiveCount,
      isJokerActive
    });

    chips += out.deltaChips;
    shield += out.deltaShield;
    mult = round2(mult + out.deltaAddMult);
    if (out.multiplyMult > 1) {
      mult = round2(mult * out.multiplyMult);
    }
    if (out.damageSelf > 0) {
      armyHp = Math.max(1, armyHp - out.damageSelf);
    }
    if (out.contributed) {
      leftEffectiveCount += 1;
    }

    steps.push({
      id: makeUid('step'),
      sourceType: 'joker',
      slotIndex: jIdx,
      label: `${jDef.icon}${jDef.name}`,
      detail: out.detail,
      deltaChips: out.deltaChips,
      deltaAddMult: out.deltaAddMult,
      multiplyMult: out.multiplyMult,
      deltaShield: out.deltaShield,
      damageEnemy: 0,
      damageSelf: out.damageSelf,
      chipsAfter: chips,
      multAfter: mult,
      shieldAfter: shield,
      enemyHpAfter: enemyHp,
      armyHpAfter: armyHp,
      isHighlight: out.isHighlight,
      impactLevel: out.multiplyMult > 1 ? 'mult' : 'normal'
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

  // 5. 若敌人未死，敌方发动反击 + 检测 J02 反震伤 + J18 无伤叠层
  let j18Growth = 0;
  if (enemyHp > 0) {
    let enemyAtk = wave.atk;
    const asc = getAscensionConfig(state.ascension);
    if (wave.bossMechanic === 'act1_heavy_r2' && round === 2) {
      enemyAtk = Math.round(65 * asc.enemyAtkMult);
    } else if (wave.bossMechanic === 'act3_three_phases' && round === 2) {
      enemyAtk = Math.round(165 * asc.enemyAtkMult);
    }

    const blocked = Math.min(shield, enemyAtk);
    const hpLost = Math.max(0, enemyAtk - shield);
    const shieldBeforeCounter = shield;
    const shieldRemainingAfterHit = Math.max(0, shield - enemyAtk);
    armyHp = Math.max(0, armyHp - hpLost);

    if (hpLost === 0 && enemyAtk > 0) {
      j18Growth = 1;
    }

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
  const updatedJokers =
    j18Growth > 0
      ? state.jokers.map((j, idx) =>
          j.jokerId === 'J18' && isJokerActive(idx)
            ? { ...j, stacks: j.stacks + j18Growth }
            : j
        )
      : state.jokers;

  let nextState: GameState = {
    ...state,
    jokers: updatedJokers,
    runStats: {
      ...state.runStats,
      maxSingleHit: nextMaxSingleHit
    }
  };
  let isPerfectClear = false;
  let bonusGoldEarned = 0;
  let speedBonusGold = 0;
  let interestGold = 0;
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

    let savedSpinsThisWave = 0;
    if (!wave.isBoss && session.isFirstClear) {
      savedSpinsThisWave = Math.max(
        0,
        state.waveSpinLimit - state.waveSpinsUsed
      );
      speedBonusGold = savedSpinsThisWave * ECONOMY_CONFIG.speedBonusGoldPerSpin;
    }

    // J31 黄金理财表利息（15%，上限 25）
    if (state.jokers.some((j) => j.jokerId === 'J31')) {
      interestGold = Math.min(25, Math.floor(state.gold * 0.15));
    }

    bonusGoldEarned =
      wave.rewardGold + perfectGold + speedBonusGold + interestGold;
    bonusRerollsEarned = perfectReroll + eliteReroll;

    const healedHp = Math.min(
      state.armyMaxHp,
      armyHp + Math.round(state.armyMaxHp * 0.2)
    );
    nextState = {
      ...nextState,
      gold: nextState.gold + bonusGoldEarned,
      freeRerolls: Math.min(3, nextState.freeRerolls + bonusRerollsEarned),
      armyHp: healedHp,
      waveAttempted: false,
      runStats: {
        ...nextState.runStats,
        totalSavedSpins:
          nextState.runStats.totalSavedSpins + savedSpinsThisWave
      }
    };
  } else if (armyHp <= 0 || round >= 3) {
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
      interestGold,
      bonusRerollsEarned
    }
  };
}
