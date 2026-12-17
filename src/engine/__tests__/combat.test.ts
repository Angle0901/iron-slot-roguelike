import { describe, expect, it } from 'vitest';
import { createArmyUnit, feedUnitWithFodder } from '../army';
import {
  createInitialGameState,
  getArmyMaxHpForAct,
  pickStarterSquad
} from '../campaign';
import { createCombatSession, resolveCombatRound } from '../combat';

describe('combat and scaling engine', () => {
  it('enforces left-to-right joker ordering (+Mult left vs xMult right)', () => {
    const buildState = (order: 'add_first' | 'mul_first') => {
      let s = createInitialGameState();
      s.waveIndex = 2; // 3,600 HP 精英怪，避免低血量截断伤害断言
      s.army[0] = createArmyUnit('mage', 1); // +15 chips, +2 mult (base 1 -> 3)
      s.runStats.prActionIds = ['chest_bb_bench']; // J15 -> x2.2
      s.actStats.isolationSets = 5; // J13 -> +10 mult

      const j13 = { uid: 'a', jokerId: 'J13', stacks: 0 };
      const j15 = { uid: 'b', jokerId: 'J15', stacks: 0 };
      s.jokers = order === 'add_first' ? [j13, j15] : [j15, j13];
      return s;
    };

    const sAddFirst = buildState('add_first');
    const r1 = resolveCombatRound(sAddFirst, createCombatSession(sAddFirst));
    // mult: (1 + 2 + 10) * 2.2 = 28.6 => dmg = floor(15 * 28.6) = 429
    expect(r1.nextSession.totalDamageDealt).toBe(429);

    const sMulFirst = buildState('mul_first');
    const r2 = resolveCombatRound(sMulFirst, createCombatSession(sMulFirst));
    // mult: (1 + 2) * 2.2 + 10 = 16.6 => dmg = floor(15 * 16.6) = 249
    expect(r2.nextSession.totalDamageDealt).toBe(249);
    expect(r1.nextSession.totalDamageDealt).toBeGreaterThan(
      r2.nextSession.totalDamageDealt
    );
  });

  it('triggers all unit traits (banner buff, ranger volley, devourer scaling) and boss mechanics', () => {
    let s = createInitialGameState();
    s.army[0] = createArmyUnit('banner', 1);
    s.army[1] = createArmyUnit('ranger', 1);
    s.army[2] = createArmyUnit('ranger', 1);
    s.army[3] = {
      uid: 'dev1',
      unitId: 'devourer',
      level: 4,
      exp: 0,
      devourCount: 6
    };

    // Act2 Boss：偷 20% 盾并封印最左小丑牌
    s.act = 2;
    s.waveIndex = 4;
    s.armyMaxHp = getArmyMaxHpForAct(2);
    s.armyHp = s.armyMaxHp;
    s.jokers = [
      { uid: 'j1', jokerId: 'J04', stacks: 0 },
      { uid: 'j2', jokerId: 'J09', stacks: 0 }
    ];

    const session = createCombatSession(s);
    const { nextSession } = resolveCombatRound(s, session);
    expect(nextSession.lockedJokerIndex).toBe(0);
    expect(nextSession.totalDamageDealt).toBeGreaterThan(0);
  });

  it('allows multiple archetypes to defeat Act1 (32k) and Act3 (3.6M) bosses', () => {
    // 1. Act1 Boss (32,000 HP)
    let act1State = createInitialGameState();
    act1State.act = 1;
    act1State.waveIndex = 4;
    act1State.army = [
      createArmyUnit('banner', 2),
      createArmyUnit('mage', 3),
      createArmyUnit('mage', 2),
      createArmyUnit('shield', 2),
      createArmyUnit('devourer', 3)
    ];
    act1State.army[4]!.devourCount = 5;
    act1State.jokers = [
      { uid: 'j07', jokerId: 'J07', stacks: 6 },
      { uid: 'j09', jokerId: 'J09', stacks: 0 },
      { uid: 'j12', jokerId: 'J12', stacks: 0 }
    ];

    let ses1 = createCombatSession(act1State);
    for (let r = 0; r < 3 && ses1.status === 'READY'; r++) {
      const res = resolveCombatRound(act1State, ses1);
      act1State = res.nextState;
      ses1 = res.nextSession;
    }
    expect(ses1.status).toBe('VICTORY');

    // 2. Act3 终极巨像 (3,600,000 HP)：单核吞噬+奥术流
    let act3Devour = createInitialGameState();
    act3Devour.act = 3;
    act3Devour.waveIndex = 4;
    act3Devour.armyMaxHp = getArmyMaxHpForAct(3);
    act3Devour.armyHp = act3Devour.armyMaxHp;
    act3Devour.relics = ['belt', 'plate', 'horn'];
    act3Devour.runStats.prActionIds = ['chest_bb_bench', 'sh_db_press'];
    act3Devour.actStats.isolationSets = 10;
    act3Devour.army = [
      createArmyUnit('banner', 4),
      createArmyUnit('mage', 4),
      createArmyUnit('mage', 4),
      createArmyUnit('shield', 3),
      createArmyUnit('devourer', 1)
    ];
    for (let i = 0; i < 8; i++) {
      act3Devour = feedUnitWithFodder(act3Devour, 4, 1, 1);
    }
    act3Devour.jokers = [
      { uid: 'j07', jokerId: 'J07', stacks: 18 },
      { uid: 'j13', jokerId: 'J13', stacks: 8 },
      { uid: 'j08', jokerId: 'J08', stacks: 0 },
      { uid: 'j09', jokerId: 'J09', stacks: 0 },
      { uid: 'j12', jokerId: 'J12', stacks: 0 },
      { uid: 'j15', jokerId: 'J15', stacks: 0 }
    ];

    let sesDevour = createCombatSession(act3Devour);
    for (let r = 0; r < 3 && sesDevour.status === 'READY'; r++) {
      const res = resolveCombatRound(act3Devour, sesDevour);
      act3Devour = res.nextState;
      sesDevour = res.nextSession;
    }
    expect(sesDevour.status).toBe('VICTORY');

    // 3. Act3 终极巨像 (3,600,000 HP)：人海游侠+连弩流
    let act3Swarm = createInitialGameState();
    act3Swarm.act = 3;
    act3Swarm.waveIndex = 4;
    act3Swarm.armyMaxHp = getArmyMaxHpForAct(3);
    act3Swarm.armyHp = act3Swarm.armyMaxHp;
    act3Swarm.relics = ['belt', 'horn'];
    act3Swarm.runStats.totalNudgesUsed = 20;
    act3Swarm.runStats.totalSubstitutesUsed = 3;
    act3Swarm.runStats.prActionIds = ['back_pullup', 'sh_db_press'];
    act3Swarm.army = [
      createArmyUnit('ranger', 4),
      createArmyUnit('ranger', 4),
      createArmyUnit('banner', 4),
      createArmyUnit('ranger', 4),
      createArmyUnit('shield', 4)
    ];
    act3Swarm.jokers = [
      { uid: 'j05', jokerId: 'J05', stacks: 0 },
      { uid: 'j06', jokerId: 'J06', stacks: 0 },
      { uid: 'j10', jokerId: 'J10', stacks: 0 },
      { uid: 'j04', jokerId: 'J04', stacks: 0 },
      { uid: 'j14', jokerId: 'J14', stacks: 0 },
      { uid: 'j15', jokerId: 'J15', stacks: 0 }
    ];

    let sesSwarm = createCombatSession(act3Swarm);
    for (let r = 0; r < 3 && sesSwarm.status === 'READY'; r++) {
      const res = resolveCombatRound(act3Swarm, sesSwarm);
      act3Swarm = res.nextState;
      sesSwarm = res.nextSession;
    }
    expect(sesSwarm.status).toBe('VICTORY');
  });

  it('grants speed bonus gold for unused wave spins, J16 chips, and +2 spins on defeat', () => {
    let s = pickStarterSquad(createInitialGameState(), 'iron_guard');
    expect(s.starterPicked).toBe(true);
    expect(s.army[0]?.unitId).toBe('shield');
    expect(s.army[1]?.unitId).toBe('ranger');

    // J16 按累计微移给筹码；少摇 3 杆速通 1-1（HP 320）获得 3*5 = +15💰
    s.waveSpinsUsed = 1;
    s.runStats.totalNudgesUsed = 5;
    s.jokers = [
      { uid: 'j16', jokerId: 'J16', stacks: 0 },
      { uid: 'j15', jokerId: 'J15', stacks: 0 }
    ];
    s.runStats.prActionIds = ['chest_bb_bench'];

    const ses = createCombatSession(s);
    const res = resolveCombatRound(s, ses);
    expect(res.nextSession.status).toBe('VICTORY');
    expect(res.nextSession.speedBonusGold).toBe(15);

    // 战败后临时解锁 +2 杆救场配额，且再次重打不再发省抽奖
    let failState = createInitialGameState();
    failState.waveIndex = 2; // 3,600 HP 精英怪，空军团必败
    failState.army = [createArmyUnit('shield', 1), null, null, null, null];
    let failSes = createCombatSession(failState);
    for (let r = 0; r < 3 && failSes.status === 'READY'; r++) {
      const rRes = resolveCombatRound(failState, failSes);
      failState = rRes.nextState;
      failSes = rRes.nextSession;
    }
    expect(failSes.status).toBe('DEFEAT');
    expect(failState.waveAttempted).toBe(true);
    expect(failState.waveSpinLimit).toBe(6);
  });
});
