import { describe, expect, it } from 'vitest';
import {
  ALL_ART_FILES,
  ARENA_BG_URL,
  ENEMY_ART_URLS,
  SYMBOL_ART_MAP,
  UNIT_ART_MAP,
  UNIT_ATTACK_ART_MAP,
  getWaveEnemyArt
} from '../../assets/artAssets';
import { ACTIONS_LIST, ACTIONS_MAP } from '../../data/actions';
import { createInitialGameState } from '../campaign';
import {
  calcEffectiveVolume,
  getPerfMultiplier,
  recordWorkoutSet
} from '../workout';

describe('workout engine', () => {
  it('computes bodyweight_plus effective weight safely even at 0kg or -20kg assist', () => {
    const pullup = ACTIONS_MAP['back_pullup'];
    expect(calcEffectiveVolume(pullup, 0, 10)).toBe(600);
    expect(calcEffectiveVolume(pullup, -20, 10)).toBe(400);
    expect(calcEffectiveVolume(pullup, -50, 10)).toBe(150);
  });

  it('caps PerfMult between 0.75 and 1.25', () => {
    expect(getPerfMultiplier(0.5)).toBe(0.75);
    expect(getPerfMultiplier(0.85)).toBe(0.9);
    expect(getPerfMultiplier(1.0)).toBe(1.0);
    expect(getPerfMultiplier(1.15)).toBe(1.15);
    expect(getPerfMultiplier(2.0)).toBe(1.25);
  });

  it('keeps chest/back/shoulder 16-set economy balanced', () => {
    const runDay = (
      actions: { id: string; w: number; r: number; count: number }[]
    ) => {
      let s = createInitialGameState();
      const startGold = s.gold;
      const startSpins = s.spins;
      const startNudges = s.nudges;
      for (const item of actions) {
        for (let i = 0; i < item.count; i++) {
          s = recordWorkoutSet(s, item.id, item.w, item.r, false).state;
        }
      }
      return {
        gold: s.gold - startGold,
        spins: s.spins - startSpins,
        nudges: s.nudges - startNudges,
        rerolls: s.freeRerolls - 1
      };
    };

    const chestRes = runDay([
      { id: 'chest_bb_bench', w: 60, r: 8, count: 4 }, // 复合4
      { id: 'chest_machine_press', w: 45, r: 12, count: 6 }, // 器械6
      { id: 'chest_cable_fly', w: 15, r: 15, count: 6 } // 孤立6
    ]);

    const shoulderRes = runDay([
      { id: 'sh_db_press', w: 18, r: 10, count: 4 }, // 复合4
      { id: 'sh_machine_press', w: 35, r: 12, count: 4 }, // 器械4
      { id: 'sh_db_lat_raise', w: 9, r: 15, count: 8 } // 孤立8
    ]);

    expect(chestRes.gold).toBe(132);
    expect(chestRes.spins).toBe(22);
    expect(chestRes.nudges).toBe(6);

    expect(shoulderRes.gold).toBe(128);
    expect(shoulderRes.spins).toBe(20);
    expect(shoulderRes.nudges).toBe(8);
  });

  it('triggers PR goldSpin only once per action per act and requires prior history', () => {
    let s = createInitialGameState();
    // 第 1 次录卧推：建立基准，不触发 PR
    const first = recordWorkoutSet(s, 'chest_bb_bench', 60, 8, false);
    expect(first.record.isPR).toBe(false);
    expect(first.state.goldSpins).toBe(0);

    // 第 2 次加重量破 PR
    const second = recordWorkoutSet(first.state, 'chest_bb_bench', 65, 8, false);
    expect(second.record.isPR).toBe(true);
    expect(second.state.goldSpins).toBe(1);

    // 第 3 次同动作同趟再加重量不再重复白送金杆
    const third = recordWorkoutSet(second.state, 'chest_bb_bench', 70, 8, false);
    expect(third.record.isPR).toBe(false);
    expect(third.state.goldSpins).toBe(1);
  });

  it('grants substitute bonus up to 3 times per act and soft-caps after 20 sets', () => {
    let s = createInitialGameState();
    s.jokers.push({ uid: 'j14', jokerId: 'J14', stacks: 0 });

    // 平替 4 个不同动作，前 3 个拿到首组奖励（含 J14 的额外 +1 微移）
    const subIds = [
      'chest_db_bench',
      'chest_machine_press',
      'chest_pec_deck',
      'chest_cable_fly'
    ];
    for (let i = 0; i < subIds.length; i++) {
      const res = recordWorkoutSet(s, subIds[i], 20, 10, true);
      s = res.state;
      if (i < 3) {
        expect(res.record.nudgesEarned).toBeGreaterThanOrEqual(2);
      }
    }
    expect(s.actStats.substitutesUsed).toBe(3);

    // 刷到 20 组后第 21 组复合动作军费减半
    while (s.actStats.setsLogged < 20) {
      s = recordWorkoutSet(s, 'chest_bb_bench', 60, 8, false).state;
    }
    const overCap = recordWorkoutSet(s, 'chest_bb_bench', 60, 8, false);
    expect(overCap.record.goldEarned).toBe(6);
  });

  it('uses 2.5kg as the uniform stepWeight across all gym actions', () => {
    for (const action of ACTIONS_LIST) {
      expect(action.stepWeight).toBe(2.5);
    }
  });

  it('starts rest countdown automatically based on restDurationSec and maps all 15 wave art assets', () => {
    let s = createInitialGameState();
    expect(s.restDurationSec).toBe(90);

    const t0 = 1_700_000_000_000;
    s = recordWorkoutSet(s, 'chest_bb_bench', 60, 8, false, t0).state;
    expect(s.restEndsAt).toBe(t0 + 90_000);

    s.restDurationSec = 120;
    s = recordWorkoutSet(s, 'chest_bb_bench', 60, 8, false, t0 + 5000).state;
    expect(s.restEndsAt).toBe(t0 + 5000 + 120_000);

    const knownFiles = new Set(ALL_ART_FILES);
    expect(ALL_ART_FILES).toHaveLength(24);

    const assertValidArtUrl = (url: string) => {
      expect(url).toMatch(/^\.\/art\//);
      expect(knownFiles.has(url.replace('./art/', ''))).toBe(true);
    };

    assertValidArtUrl(ARENA_BG_URL);
    Object.values(UNIT_ART_MAP).forEach(assertValidArtUrl);
    Object.values(UNIT_ATTACK_ART_MAP).forEach(assertValidArtUrl);
    Object.values(SYMBOL_ART_MAP).forEach(assertValidArtUrl);
    Object.values(ENEMY_ART_URLS).forEach(assertValidArtUrl);

    for (const act of [1, 2, 3] as const) {
      for (let w = 0; w < 5; w++) {
        const spec = getWaveEnemyArt(act, w);
        assertValidArtUrl(spec.url);
        expect(spec.heightPx).toBeGreaterThan(80);
      }
    }
  });
});
