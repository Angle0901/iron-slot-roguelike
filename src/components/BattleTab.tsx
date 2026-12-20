import React, { useEffect, useMemo, useRef, useState } from 'react';
import { getAscensionConfig } from '../data/ascension';
import { JOKERS_MAP } from '../data/jokers';
import { ECONOMY_CONFIG } from '../data/reels';
import { RELICS_MAP } from '../data/relics';
import {
  IMPRINTS_MAP,
  PROMOTIONS_MAP,
  StarterSquadDef,
  UNITS_MAP,
  getExpToNextLevel,
  getUnitDisplayStats
} from '../data/units';
import { getWaveDef } from '../data/waves';
import {
  playArrowSfx,
  playChipPop,
  playCoinJingle,
  playHeavyImpact,
  playMultBurst,
  playReelStop,
  playReelTick,
  playShieldBlockSfx,
  playSlashSfx,
  playThunderSfx,
  playWarcrySfx
} from '../engine/audio';
import { createCombatSession, resolveCombatRound } from '../engine/combat';
import { getMaxJokerSlots } from '../engine/shop';
import {
  evaluateSlotMatches,
  getActiveReels,
  getGridFromPositions,
  getReelWindow,
  getRemainingWaveSpins,
  hasReelPeek
} from '../engine/slot';
import {
  CombatSession,
  CombatStepEvent,
  GameState,
  SymbolId,
  TrainingPart
} from '../types/game';
import { SYMBOL_ART_MAP, UNIT_ART_MAP } from '../assets/artAssets';
import { BattleArena } from './BattleArena';
import { CardDetailModal, InspectTarget } from './CardDetailModal';
import { SetupActBanner } from './SetupActBanner';

interface BattleTabProps {
  state: GameState;
  unlockedAscension: number;
  onSelectAscension: (asc: number) => void;
  onSelectPart: (part: TrainingPart) => void;
  onPickStarter: (squadId: StarterSquadDef['id']) => void;
  onSpin: () => void;
  onNudge: (col: 0 | 1 | 2, dir: -1 | 1) => void;
  onSettleSpin: () => void;
  onDeployPending: (pendingUid: string, slotIndex: number) => void;
  onDevourPending: (pendingUid: string, targetSlotIndex: number) => void;
  onSellPending: (pendingUid: string) => void;
  onSwapArmy: (idxA: number, idxB: number) => void;
  onDevourArmy: (srcIdx: number, targetIdx: number) => void;
  onSellArmy: (slotIdx: number) => void;
  onSwapJokers: (idxA: number, idxB: number) => void;
  onSellJoker: (uid: string) => void;
  onOpenShop: () => void;
  onCommitCombatResult: (nextState: GameState, won: boolean) => void;
  onTriggerShake: (heavy: boolean) => void;
}

function symbolPreviewText(sym: SymbolId): string {
  if (sym === 'wild') return '★';
  return UNITS_MAP[sym].icon;
}

export const BattleTab: React.FC<BattleTabProps> = ({
  state,
  unlockedAscension,
  onSelectAscension,
  onSelectPart,
  onPickStarter,
  onSpin,
  onNudge,
  onSettleSpin,
  onDeployPending,
  onDevourPending,
  onSellPending,
  onSwapArmy,
  onDevourArmy,
  onSellArmy,
  onSwapJokers,
  onSellJoker,
  onOpenShop,
  onCommitCombatResult,
  onTriggerShake
}) => {
  const rawWave = getWaveDef(state.act, state.waveIndex);
  const asc = getAscensionConfig(state.ascension);
  const wave = {
    ...rawWave,
    hp: Math.round(rawWave.hp * asc.enemyHpMult),
    atk: Math.round(rawWave.atk * asc.enemyAtkMult)
  };

  const reels = useMemo(() => getActiveReels(state), [state]);
  const windows = useMemo(
    () => [
      getReelWindow(reels[0], state.reelPositions[0]),
      getReelWindow(reels[1], state.reelPositions[1]),
      getReelWindow(reels[2], state.reelPositions[2])
    ],
    [reels, state.reelPositions]
  );
  const grid = useMemo(
    () => getGridFromPositions(reels, state.reelPositions),
    [reels, state.reelPositions]
  );
  const matches = useMemo(() => evaluateSlotMatches(grid), [grid]);
  const matchedSet = useMemo(() => {
    const s = new Set<string>();
    for (const m of matches) {
      for (const [r, c] of m.coords) {
        s.add(`${r}-${c}`);
      }
    }
    return s;
  }, [matches]);

  const canPeek = hasReelPeek(state);
  const remainingWaveSpins = getRemainingWaveSpins(state);
  const isBossWave = state.waveIndex >= 4;

  const [selectedArmyIdx, setSelectedArmyIdx] = useState<number | null>(null);
  const [devourSourceIdx, setDevourSourceIdx] = useState<number | null>(null);
  const [selectedJokerIdx, setSelectedJokerIdx] = useState<number | null>(null);
  const [inspectTarget, setInspectTarget] = useState<InspectTarget | null>(null);
  const [pendingVictoryState, setPendingVictoryState] = useState<GameState | null>(null);
  const [confirmSellKey, setConfirmSellKey] = useState<string | null>(null);
  const confirmSellTimerRef = useRef<number | null>(null);

  const [colSpinning, setColSpinning] = useState<[boolean, boolean, boolean]>([
    false,
    false,
    false
  ]);
  const [colSnapped, setColSnapped] = useState<[boolean, boolean, boolean]>([
    false,
    false,
    false
  ]);

  const [combat, setCombat] = useState<CombatSession | null>(null);
  const [animatingSteps, setAnimatingSteps] = useState<CombatStepEvent[]>([]);
  const [animStepCursor, setAnimStepCursor] = useState<number>(-1);
  const [animChips, setAnimChips] = useState(0);
  const [animMult, setAnimMult] = useState(1);
  const [animEnemyHp, setAnimEnemyHp] = useState(wave.hp);
  const [animArmyHp, setAnimArmyHp] = useState(state.armyHp);
  const [animShield, setAnimShield] = useState(0);
  const [lastSlamDamage, setLastSlamDamage] = useState<number | null>(null);
  const animTimerRef = useRef<number | null>(null);
  const spinTimersRef = useRef<number[]>([]);
  const touchStartYRef = useRef<Record<number, number>>({});
  const longPressTimerRef = useRef<number | null>(null);
  const longPressFiredRef = useRef<boolean>(false);

  useEffect(() => {
    return () => {
      if (animTimerRef.current !== null) {
        window.clearTimeout(animTimerRef.current);
      }
      if (longPressTimerRef.current !== null) {
        window.clearTimeout(longPressTimerRef.current);
      }
      if (confirmSellTimerRef.current !== null) {
        window.clearTimeout(confirmSellTimerRef.current);
      }
      spinTimersRef.current.forEach((id) => window.clearTimeout(id));
    };
  }, []);

  const requestSellWithConfirm = (
    key: string,
    needsConfirm: boolean,
    doSell: () => void
  ) => {
    if (!needsConfirm || confirmSellKey === key) {
      setConfirmSellKey(null);
      if (confirmSellTimerRef.current !== null) {
        window.clearTimeout(confirmSellTimerRef.current);
        confirmSellTimerRef.current = null;
      }
      doSell();
      return;
    }
    setConfirmSellKey(key);
    if (confirmSellTimerRef.current !== null) {
      window.clearTimeout(confirmSellTimerRef.current);
    }
    confirmSellTimerRef.current = window.setTimeout(() => {
      setConfirmSellKey(null);
    }, 2200);
  };

  const clearLongPress = () => {
    if (longPressTimerRef.current !== null) {
      window.clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
  };

  const startLongPress = (target: InspectTarget) => {
    clearLongPress();
    longPressFiredRef.current = false;
    longPressTimerRef.current = window.setTimeout(() => {
      longPressFiredRef.current = true;
      longPressTimerRef.current = null;
      setInspectTarget(target);
    }, 420);
  };

  if (!state.todayPart || (state.act === 1 && !state.starterPicked)) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <SetupActBanner
          state={state}
          unlockedAscension={unlockedAscension}
          onSelectAscension={onSelectAscension}
          onSelectPart={onSelectPart}
          onPickStarter={onPickStarter}
        />
      </div>
    );
  }

  const currentPending = state.pendingUnits[0] ?? null;
  const isReelAnimating = colSpinning[0] || colSpinning[1] || colSpinning[2];

  const handleSpinWithAnim = () => {
    if (isReelAnimating) return;
    onSpin();
    spinTimersRef.current.forEach((id) => window.clearTimeout(id));
    spinTimersRef.current = [];
    setColSpinning([true, true, true]);
    setColSnapped([false, false, false]);
    playReelTick(state.soundEnabled);

    const stopDelays = [180, 330, 480];
    stopDelays.forEach((ms, colIdx) => {
      const t = window.setTimeout(() => {
        setColSpinning((prev) => {
          const next = [...prev] as [boolean, boolean, boolean];
          next[colIdx] = false;
          return next;
        });
        setColSnapped((prev) => {
          const next = [...prev] as [boolean, boolean, boolean];
          next[colIdx] = true;
          return next;
        });
        playReelStop(state.soundEnabled, colIdx);
        const clearSnap = window.setTimeout(() => {
          setColSnapped((prev) => {
            const next = [...prev] as [boolean, boolean, boolean];
            next[colIdx] = false;
            return next;
          });
        }, 170);
        spinTimersRef.current.push(clearSnap);
      }, ms);
      spinTimersRef.current.push(t);
    });
  };

  const handleNudgeWithAnim = (col: 0 | 1 | 2, dir: -1 | 1) => {
    if (isReelAnimating) return;
    onNudge(col, dir);
    playReelStop(state.soundEnabled, col);
    setColSnapped((prev) => {
      const next = [...prev] as [boolean, boolean, boolean];
      next[col] = true;
      return next;
    });
    const t = window.setTimeout(() => {
      setColSnapped((prev) => {
        const next = [...prev] as [boolean, boolean, boolean];
        next[col] = false;
        return next;
      });
    }, 150);
    spinTimersRef.current.push(t);
  };

  const handleStartCombat = () => {
    setSelectedArmyIdx(null);
    setDevourSourceIdx(null);
    setSelectedJokerIdx(null);
    const ses = createCombatSession(state);
    setCombat(ses);
    setAnimChips(0);
    setAnimMult(1);
    setAnimEnemyHp(ses.enemyHp);
    setAnimArmyHp(ses.armyHp);
    setAnimShield(0);
    setLastSlamDamage(null);
    setAnimatingSteps([]);
    setAnimStepCursor(-1);
  };

  const handleRunRound = (fastSkip: boolean = false) => {
    if (!combat || combat.status !== 'READY') return;
    const { nextState, nextSession } = resolveCombatRound(state, combat);
    const steps = nextSession.lastRoundSteps;

    if (fastSkip || steps.length === 0) {
      const last = steps[steps.length - 1];
      setAnimChips(last?.chipsAfter ?? 0);
      setAnimMult(last?.multAfter ?? 1);
      setAnimEnemyHp(nextSession.enemyHp);
      setAnimArmyHp(nextSession.armyHp);
      setAnimShield(nextSession.shield);
      const totalBoom = steps.reduce((acc, s) => acc + s.damageEnemy, 0);
      setLastSlamDamage(totalBoom > 0 ? totalBoom : null);
      setCombat(nextSession);
      setAnimStepCursor(-1);
      if (nextSession.status === 'VICTORY') {
        playHeavyImpact(state.soundEnabled);
        window.setTimeout(() => playCoinJingle(state.soundEnabled), 180);
        onTriggerShake(true);
        // 暂存胜利态，等用户点“收下战利品”再推进波次/弹出宝箱，避免抢跑盖掉结算
        setPendingVictoryState(nextState);
      } else if (nextSession.status === 'DEFEAT') {
        onTriggerShake(true);
        onCommitCombatResult(nextState, false);
      } else {
        onCommitCombatResult(nextState, false);
      }
      return;
    }

    if (animTimerRef.current !== null) {
      window.clearTimeout(animTimerRef.current);
    }

    setCombat({ ...nextSession, status: 'ROUND_ANIMATING' });
    setAnimatingSteps(steps);
    setLastSlamDamage(null);

    const runStep = (idx: number) => {
      if (idx >= steps.length) {
        setCombat(nextSession);
        setAnimStepCursor(-1);
        if (nextSession.status === 'VICTORY') {
          playCoinJingle(state.soundEnabled);
          setPendingVictoryState(nextState);
        } else {
          onCommitCombatResult(nextState, false);
        }
        return;
      }

      const st = steps[idx];
      setAnimStepCursor(idx);
      setAnimChips(st.chipsAfter);
      setAnimMult(st.multAfter);
      setAnimEnemyHp(st.enemyHpAfter);
      setAnimArmyHp(st.armyHpAfter);
      setAnimShield(st.shieldAfter);

      if (st.damageEnemy > 0) {
        setLastSlamDamage(st.damageEnemy);
        playHeavyImpact(state.soundEnabled);
        onTriggerShake(true);
      } else if (
        st.sourceType === 'enemy' &&
        st.label.includes('反击') &&
        st.damageSelf === 0 &&
        st.deltaShield < 0
      ) {
        playShieldBlockSfx(state.soundEnabled);
        onTriggerShake(false);
      } else if (st.damageSelf > 0) {
        playSlashSfx(state.soundEnabled);
        onTriggerShake(false);
      } else if (st.sourceType === 'unit' && typeof st.slotIndex === 'number') {
        const u = state.army[st.slotIndex];
        if (u?.unitId === 'ranger') playArrowSfx(state.soundEnabled);
        else if (u?.unitId === 'mage') playThunderSfx(state.soundEnabled);
        else if (u?.unitId === 'banner') playWarcrySfx(state.soundEnabled);
        else playSlashSfx(state.soundEnabled);
      } else if (st.impactLevel === 'mult') {
        playMultBurst(state.soundEnabled, idx);
        onTriggerShake(false);
      } else {
        playChipPop(state.soundEnabled, idx);
      }

      let nextDelay = idx < 2 ? 320 : idx < 5 ? 240 : 185;
      if (st.damageEnemy > 0) {
        nextDelay = 560;
      } else if (st.sourceType === 'enemy' && st.label.includes('反击')) {
        nextDelay = 460;
      } else if (st.impactLevel === 'mult') {
        nextDelay = 380;
      } else if (st.impactLevel === 'boom') {
        nextDelay = 340;
      }

      animTimerRef.current = window.setTimeout(() => runStep(idx + 1), nextDelay);
    };

    runStep(0);
  };

  const handleArmySlotClick = (slotIdx: number) => {
    if (longPressFiredRef.current) {
      longPressFiredRef.current = false;
      return;
    }
    const targetUnit = state.army[slotIdx];

    if (!combat && currentPending) {
      if (!targetUnit) {
        onDeployPending(currentPending.uid, slotIdx);
      } else {
        onDevourPending(currentPending.uid, slotIdx);
      }
      return;
    }

    if (!combat && devourSourceIdx !== null) {
      if (slotIdx === devourSourceIdx) {
        setDevourSourceIdx(null);
        return;
      }
      if (targetUnit) {
        onDevourArmy(devourSourceIdx, slotIdx);
        setDevourSourceIdx(null);
        setSelectedArmyIdx(null);
      }
      return;
    }

    // 战斗中不可换位：单击直接看档案
    if (combat) {
      if (targetUnit) {
        setInspectTarget({ type: 'unit', slotIndex: slotIdx });
      }
      return;
    }

    // 备战态恢复 2 步极速换位：轻点选中，再点另一格立刻换位/移动到空席
    if (selectedArmyIdx === null) {
      if (targetUnit) {
        setSelectedArmyIdx(slotIdx);
      }
      return;
    }

    if (selectedArmyIdx === slotIdx) {
      setSelectedArmyIdx(null);
      return;
    }

    onSwapArmy(selectedArmyIdx, slotIdx);
    setSelectedArmyIdx(null);
  };

  const handleJokerSlotClick = (idx: number) => {
    if (longPressFiredRef.current) {
      longPressFiredRef.current = false;
      return;
    }
    // 战斗中不可换位：单击直接看档案
    if (combat) {
      setInspectTarget({ type: 'joker', jokerIndex: idx });
      return;
    }
    // 备战态恢复 2 步极速换位：轻点选中，再点另一张牌立刻换位
    if (selectedJokerIdx === null) {
      setSelectedJokerIdx(idx);
      return;
    }
    if (selectedJokerIdx === idx) {
      setSelectedJokerIdx(null);
      return;
    }
    onSwapJokers(selectedJokerIdx, idx);
    setSelectedJokerIdx(null);
  };

  const displayEnemyHp = combat ? animEnemyHp : wave.hp;
  const displayEnemyMaxHp = combat ? combat.enemyMaxHp : wave.hp;
  const displayArmyHp = combat ? animArmyHp : state.armyHp;

  const activeStep =
    animStepCursor >= 0 ? animatingSteps[animStepCursor] ?? null : null;

  const multTierClass =
    animMult >= 15
      ? 'mult-tier-4'
      : animMult >= 6
        ? 'mult-tier-3'
        : animMult >= 2.5
          ? 'mult-tier-2'
          : 'mult-tier-1';

  const maxJokerSlots = getMaxJokerSlots(state);
  const totalSpins = state.spins + state.goldSpins;
  const potentialSpeedBonus =
    !isBossWave && !state.waveAttempted
      ? remainingWaveSpins * ECONOMY_CONFIG.speedBonusGoldPerSpin
      : 0;
  const occupiedArmyCount = state.army.filter((u) => u !== null).length;
  const canSwapArmy = occupiedArmyCount > 0 && state.army.length > 1;
  const canDevourArmy = occupiedArmyCount >= 2;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
      {/* 1. 2D 像素军团实时对打舞台 */}
      <BattleArena
        act={state.act}
        waveIndex={state.waveIndex}
        wave={wave}
        army={state.army}
        armyHp={displayArmyHp}
        armyMaxHp={state.armyMaxHp}
        shield={combat ? animShield : 0}
        enemyHp={displayEnemyHp}
        enemyMaxHp={displayEnemyMaxHp}
        combat={combat}
        activeStep={activeStep}
        freeRerolls={state.freeRerolls}
        onOpenShop={onOpenShop}
        onStartCombat={handleStartCombat}
        onInspectEnemy={() =>
          setInspectTarget({
            type: 'enemy',
            act: state.act,
            waveIndex: state.waveIndex,
            wave,
            enemyHp: displayEnemyHp,
            enemyMaxHp: displayEnemyMaxHp
          })
        }
      />

      {/* 2. 中部核心区：非战斗态=暗黑霓虹老虎机；战斗态=筹码×倍率连跳冲锋 */}
      {combat ? (
        <div className="combat-banner">
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              fontSize: 12,
              color: 'var(--ash)'
            }}
          >
            <span className="tabular">第 {combat.round} / 3 回合冲锋</span>
            <span className="tabular">
              累计输出 {combat.totalDamageDealt.toLocaleString()}
            </span>
          </div>

          <div className="score-eq tabular">
            <div className="chips-box">{animChips.toLocaleString()}</div>
            <span style={{ fontSize: 20, fontWeight: 900, color: 'var(--bone)' }}>×</span>
            <div className={`mult-box ${multTierClass}`}>{animMult}</div>
          </div>

          <div style={{ minHeight: 34, marginBottom: 6 }}>
            {activeStep && activeStep.impactLevel === 'mult' ? (
              <div key={activeStep.id} className="burst-focus-tag">
                🔥 {activeStep.label} · {activeStep.detail}
              </div>
            ) : activeStep && activeStep.damageEnemy > 0 ? (
              <div key={activeStep.id} className="damage-slam-pop tabular">
                💥 -{activeStep.damageEnemy.toLocaleString()} !
              </div>
            ) : activeStep ? (
              <div style={{ fontSize: 12, color: 'var(--bone)', fontWeight: 700 }}>
                {activeStep.label}：{activeStep.detail}
              </div>
            ) : combat.status === 'VICTORY' ? (
              <div style={{ fontSize: 12, color: 'var(--sage-hi)', fontWeight: 800 }}>
                击破成功！共获 +{combat.bonusGoldEarned}💰
                {combat.speedBonusGold > 0
                  ? `（速通 +${combat.speedBonusGold}💰）`
                  : ''}
                {combat.interestGold > 0
                  ? `（利息 +${combat.interestGold}💰）`
                  : ''}
                {combat.isPerfectClear ? ' · 完美首杀！' : ''}
                {lastSlamDamage
                  ? ` · 终结 ${lastSlamDamage.toLocaleString()}`
                  : ''}
              </div>
            ) : combat.status === 'DEFEAT' ? (
              <div style={{ fontSize: 12, color: 'var(--crimson-hi)', fontWeight: 700 }}>
                ⚠ 未击破！已保底撤回备战，并额外解锁 +2 杆救场配额
              </div>
            ) : (
              <div style={{ fontSize: 12, color: 'var(--ash)' }}>
                点击下方冲锋，依次引爆军团与小丑牌倍率
              </div>
            )}
          </div>

          {combat.status === 'READY' && (
            <div style={{ display: 'flex', gap: 6 }}>
              <button
                className="btn btn-primary"
                style={{ flex: 2 }}
                onClick={() => handleRunRound(false)}
              >
                ⚡ 发起第 {combat.round} 击冲锋
              </button>
              <button
                className="btn"
                style={{ flex: 1, fontSize: 12 }}
                onClick={() => handleRunRound(true)}
              >
                ⏭ 秒算
              </button>
              <button
                className="btn"
                style={{ fontSize: 12 }}
                onClick={() => setCombat(null)}
              >
                撤退
              </button>
            </div>
          )}

          {combat.status === 'ROUND_ANIMATING' && (
            <div style={{ fontSize: 12, color: 'var(--bronze)', fontWeight: 700 }}>
              乘区连跳引爆中...
            </div>
          )}

          {(combat.status === 'VICTORY' || combat.status === 'DEFEAT') && (
            <button
              className={`btn ${
                combat.status === 'VICTORY' ? 'btn-green' : 'btn-blue'
              }`}
              style={{ width: '100%' }}
              onClick={() => {
                if (combat.status === 'VICTORY' && pendingVictoryState) {
                  const committed = pendingVictoryState;
                  setPendingVictoryState(null);
                  setCombat(null);
                  onCommitCombatResult(committed, true);
                } else {
                  setCombat(null);
                }
              }}
            >
              {combat.status === 'VICTORY'
                ? isBossWave
                  ? state.act >= 3
                    ? '🏆 领取三幕通关战绩'
                    : '🧰 收下战利品，开启 Boss 宝箱'
                  : '✅ 收下战利品，进入下一波'
                : '🔄 回到备战区摇兵调阵再战'}
            </button>
          )}
        </div>
      ) : (
        <div className="slot-cabinet">
          {/* 石刻槽位顶栏与配额提示 */}
          <div className="cabinet-header">
            <span className="cabinet-rune">❖</span>
            <div
              className="tabular"
              style={{
                display: 'flex',
                gap: 8,
                fontSize: 11,
                color: isBossWave ? 'var(--crimson-hi)' : 'var(--iron-blue-hi)',
                fontWeight: 800
              }}
            >
              <span>
                {isBossWave
                  ? 'BOSS决战 · 不限次All-In'
                  : `配额 ${state.waveSpinsUsed}/${state.waveSpinLimit} 杆`}
              </span>
              {!isBossWave && potentialSpeedBonus > 0 && (
                <span style={{ color: 'var(--sage-hi)' }}>
                  省{remainingWaveSpins}杆+{potentialSpeedBonus}💰
                </span>
              )}
            </div>
            <span className="cabinet-rune">❖</span>
          </div>

          <div className="slot-columns">
            {([0, 1, 2] as const).map((col) => {
              const win = windows[col];
              const canNudge =
                state.slotPhase === 'ADJUSTING' &&
                state.nudges > 0 &&
                !isReelAnimating;
              const isSpin = colSpinning[col];
              const isSnap = colSnapped[col];

              return (
                <div
                  key={col}
                  className={`reel-col ${isSpin ? 'spinning' : ''} ${
                    isSnap ? 'just-stopped' : ''
                  }`}
                  onTouchStart={(e) => {
                    touchStartYRef.current[col] = e.touches[0].clientY;
                  }}
                  onTouchEnd={(e) => {
                    if (!canNudge) return;
                    const startY = touchStartYRef.current[col];
                    if (typeof startY !== 'number') return;
                    const dy = e.changedTouches[0].clientY - startY;
                    if (Math.abs(dy) >= 24) {
                      handleNudgeWithAnim(col, dy > 0 ? -1 : 1);
                    }
                  }}
                >
                  <button
                    className={`nudge-preview-btn ${canNudge ? 'can-nudge' : ''} ${
                      canPeek ? 'peek-active' : ''
                    }`}
                    disabled={!canNudge}
                    onClick={() => handleNudgeWithAnim(col, -1)}
                    title={
                      canPeek
                        ? '透视已开：点此将上方格下拉进盘面'
                        : '盲推：点此将该列向下推 1 格'
                    }
                  >
                    <span>↓</span>
                    <span>{canPeek ? symbolPreviewText(win[0]) : '?'}</span>
                  </button>

                  {[0, 1, 2].map((row) => {
                    const sym = win[row + 1];
                    const isMatched = !isSpin && matchedSet.has(`${row}-${col}`);
                    return (
                      <div
                        key={row}
                        className={`reel-cell ${isMatched ? 'matched' : ''} ${
                          sym === 'wild' ? 'wild' : ''
                        }`}
                      >
                        {isSpin ? (
                          <span className="reel-spin-glyph">❖</span>
                        ) : (
                          <img
                            className="slot-sym-img"
                            src={SYMBOL_ART_MAP[sym]}
                            alt={sym}
                            draggable={false}
                          />
                        )}
                      </div>
                    );
                  })}

                  <button
                    className={`nudge-preview-btn ${canNudge ? 'can-nudge' : ''} ${
                      canPeek ? 'peek-active' : ''
                    }`}
                    disabled={!canNudge}
                    onClick={() => handleNudgeWithAnim(col, 1)}
                    title={
                      canPeek
                        ? '透视已开：点此将下方格上推进盘面'
                        : '盲推：点此将该列向上推 1 格'
                    }
                  >
                    <span>↑</span>
                    <span>{canPeek ? symbolPreviewText(win[4]) : '?'}</span>
                  </button>
                </div>
              );
            })}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            {state.slotPhase === 'IDLE' ? (
              <>
                <button
                  className={`btn ${
                    state.goldSpins > 0 ? 'btn-primary' : 'btn-green'
                  }`}
                  style={{ flex: 2 }}
                  disabled={
                    isReelAnimating ||
                    totalSpins <= 0 ||
                    currentPending !== null ||
                    (!isBossWave && remainingWaveSpins <= 0)
                  }
                  onClick={handleSpinWithAnim}
                >
                  {currentPending
                    ? '请先放置下方新兵'
                    : !isBossWave && remainingWaveSpins <= 0
                      ? `本波 ${state.waveSpinLimit} 杆已满，请点⚔️开战`
                      : state.goldSpins > 0
                        ? `🌟 金色保底拉杆 (余${state.goldSpins})`
                        : state.anvilCharge >= ECONOMY_CONFIG.anvilMaxCharge
                          ? `🔨 铁砧满格必中杆 (余${state.spins})`
                          : `🎰 拉杆摇兵 (背包余${state.spins})`}
                </button>
                <div
                  className="tabular"
                  style={{
                    flex: 1,
                    fontSize: 11,
                    color: 'var(--ash)',
                    textAlign: 'center'
                  }}
                >
                  铁砧保底 {state.anvilCharge}/{ECONOMY_CONFIG.anvilMaxCharge}
                </div>
              </>
            ) : (
              <button
                className={`btn ${
                  matches.length > 0 ? 'btn-primary' : 'btn-blue'
                }`}
                style={{ width: '100%' }}
                disabled={isReelAnimating}
                onClick={onSettleSpin}
              >
                {isReelAnimating
                  ? '滚轴停转中...'
                  : matches.length > 0
                    ? `✅ 结算 ${matches.length} 条连线（${matches
                        .map((m) => UNITS_MAP[m.unitId].icon)
                        .join(' ')}）`
                    : `结算空转 (+${ECONOMY_CONFIG.emptySpinGold}💰 +1铁砧 · ↕️${state.nudges})`}
              </button>
            )}
          </div>

          {currentPending && (
            <div
              className="box"
              style={{
                background: 'var(--surface-alt)',
                borderColor: 'var(--bronze)',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: 6,
                padding: '6px 8px'
              }}
            >
              <div style={{ fontSize: 12, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 6 }}>
                <img
                  className="mini-unit-img"
                  src={UNIT_ART_MAP[currentPending.unitId]}
                  alt={currentPending.unitId}
                  draggable={false}
                />
                <span>
                  {UNITS_MAP[currentPending.unitId].name} Lv{currentPending.level}
                  <span style={{ color: 'var(--bronze)', marginLeft: 4 }}>
                    (点空席上阵 / 点兵吞噬烙印)
                  </span>
                </span>
              </div>
              <button
                className="btn"
                style={{ padding: '4px 8px', fontSize: 11 }}
                onClick={() => onSellPending(currentPending.uid)}
              >
                卖+{ECONOMY_CONFIG.unitSellGold}💰
              </button>
            </div>
          )}
        </div>
      )}

      {/* 3. 5格自由出战席 */}
      <div className="box" style={{ padding: '7px 8px' }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            fontSize: 11,
            color: devourSourceIdx !== null ? 'var(--crimson-hi)' : 'var(--ash)',
            marginBottom: 4
          }}
        >
          {devourSourceIdx !== null ? (
            <>
              <span style={{ fontWeight: 800 }}>
                🍖 请点选要喂给哪位队友（顺便烙印印记）
              </span>
              <button
                className="icon-btn"
                style={{ fontSize: 11, padding: '1px 6px' }}
                onClick={() => setDevourSourceIdx(null)}
              >
                取消
              </button>
            </>
          ) : selectedArmyIdx !== null && state.army[selectedArmyIdx] && !combat ? (
            <>
              <span style={{ fontWeight: 800, color: 'var(--iron-blue-hi)' }}>
                ⇄ 点另一格换位
              </span>
              <span style={{ display: 'flex', gap: 4 }}>
                <button
                  className="icon-btn"
                  style={{
                    fontSize: 11,
                    padding: '1px 6px',
                    color: 'var(--bone)',
                    borderColor: 'var(--iron-blue)'
                  }}
                  onClick={() =>
                    setInspectTarget({ type: 'unit', slotIndex: selectedArmyIdx })
                  }
                >
                  📖档案
                </button>
                {canDevourArmy && (
                  <button
                    className="icon-btn"
                    style={{
                      fontSize: 11,
                      padding: '1px 6px',
                      color: 'var(--crimson-hi)',
                      borderColor: 'var(--crimson)'
                    }}
                    onClick={() => setDevourSourceIdx(selectedArmyIdx)}
                  >
                    🍖喂队友
                  </button>
                )}
                {(() => {
                  const selU = state.army[selectedArmyIdx]!;
                  const isHigh =
                    selU.level >= 3 ||
                    selU.promotionId !== null ||
                    selU.devourCount >= 2;
                  const sKey = `top-unit-${selU.uid}`;
                  const confirming = confirmSellKey === sKey;
                  return (
                    <button
                      className={`icon-btn ${confirming ? 'btn-confirm-sell' : ''}`}
                      style={{
                        fontSize: 11,
                        padding: '1px 6px',
                        color: confirming ? 'var(--bone)' : 'var(--bronze)'
                      }}
                      onClick={() =>
                        requestSellWithConfirm(sKey, isHigh, () => {
                          onSellArmy(selectedArmyIdx);
                          setSelectedArmyIdx(null);
                        })
                      }
                    >
                      {confirming ? '确认卖?' : `卖+${ECONOMY_CONFIG.unitSellGold}`}
                    </button>
                  );
                })()}
              </span>
            </>
          ) : (
            <span>军团出战席（轻点换位 · 长按/点📖看档案）</span>
          )}
        </div>

        <div className="slots-grid-5">
          {state.army.map((u, idx) => {
            const def = u ? UNITS_MAP[u.unitId] : null;
            const stats = u ? getUnitDisplayStats(u) : null;
            const promo = u?.promotionId ? PROMOTIONS_MAP[u.promotionId] : null;
            const isPop =
              activeStep?.sourceType === 'unit' && activeStep.slotIndex === idx;
            const isMultPop = isPop && activeStep?.impactLevel === 'mult';
            const isSelected = selectedArmyIdx === idx;
            const isDevourTarget =
              devourSourceIdx !== null && devourSourceIdx !== idx && u !== null;
            const nextNeed = u ? getExpToNextLevel(u.level) : 10;

            return (
              <div
                key={idx}
                className={`unit-card ${!u ? 'empty' : ''} ${
                  promo ? 'promoted' : ''
                } ${isSelected ? 'selected' : ''} ${
                  currentPending ? 'target-hint' : ''
                } ${isDevourTarget ? 'devour-target' : ''} ${
                  isMultPop ? 'popping-mult' : isPop ? 'popping' : ''
                }`}
                onClick={() => handleArmySlotClick(idx)}
                onContextMenu={(e) => e.preventDefault()}
                onPointerDown={() => {
                  if (!combat && u) startLongPress({ type: 'unit', slotIndex: idx });
                }}
                onPointerUp={clearLongPress}
                onPointerCancel={clearLongPress}
                onPointerLeave={clearLongPress}
              >
                {isPop && activeStep && (
                  <span className="pop-badge">
                    {activeStep.deltaChips > 0 ? `+${activeStep.deltaChips}` : ''}
                    {activeStep.deltaAddMult > 0
                      ? ` +${activeStep.deltaAddMult}倍`
                      : ''}
                    {activeStep.multiplyMult > 1
                      ? ` ×${activeStep.multiplyMult}`
                      : ''}
                  </span>
                )}
                {u && def && stats ? (
                  <>
                    <img
                      className="card-unit-img"
                      src={UNIT_ART_MAP[u.unitId]}
                      alt={def.name}
                      draggable={false}
                    />
                    <span
                      className="tabular"
                      style={{
                        fontWeight: 800,
                        color: promo ? 'var(--bronze)' : 'var(--bone)',
                        fontSize: 10.5
                      }}
                    >
                      {promo ? promo.shortTag : `Lv${u.level}`}
                      {u.devourCount > 0 ? `·吞${u.devourCount}` : ''}
                    </span>
                    <span
                      className="tabular"
                      style={{
                        fontSize: 9,
                        color: isDevourTarget ? 'var(--crimson-hi)' : 'var(--ash)',
                        textAlign: 'center',
                        lineHeight: 1.1
                      }}
                    >
                      {isDevourTarget ? '喂给TA' : stats.summaryText}
                    </span>
                    {u.imprints && u.imprints.length > 0 && !isDevourTarget && (
                      <div className="imprint-row">
                        {u.imprints.map((impId, i) => (
                          <span key={i} title={IMPRINTS_MAP[impId].name}>
                            {IMPRINTS_MAP[impId].icon}
                          </span>
                        ))}
                      </div>
                    )}
                    {!isDevourTarget && !promo && (
                      <span style={{ fontSize: 8.5, color: 'var(--ash)' }}>
                        {u.exp}/{nextNeed}
                      </span>
                    )}
                  </>
                ) : (
                  <span style={{ fontSize: 11 }}>
                    {currentPending ? '+上阵' : '空席'}
                  </span>
                )}
              </div>
            );
          })}
        </div>

        {selectedArmyIdx !== null &&
          state.army[selectedArmyIdx] &&
          devourSourceIdx === null && (
            <button
              type="button"
              className="inspect-bar-btn"
              onClick={() =>
                setInspectTarget({ type: 'unit', slotIndex: selectedArmyIdx })
              }
            >
              <span>
                {UNITS_MAP[state.army[selectedArmyIdx]!.unitId].icon}{' '}
                {state.army[selectedArmyIdx]!.promotionId
                  ? `${
                      PROMOTIONS_MAP[state.army[selectedArmyIdx]!.promotionId!]
                        .name
                    }：${
                      PROMOTIONS_MAP[state.army[selectedArmyIdx]!.promotionId!]
                        .desc
                    }`
                  : `${UNITS_MAP[state.army[selectedArmyIdx]!.unitId].name}：${
                      UNITS_MAP[state.army[selectedArmyIdx]!.unitId].shortDesc
                    }`}
              </span>
              <span className="inspect-bar-cta">📖 详情与故事 ▸</span>
            </button>
          )}
      </div>

      {/* 4. 小丑扑克卡槽 + Boss 遗物 */}
      <div className="box" style={{ padding: '7px 8px' }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            fontSize: 11,
            color: 'var(--ash)',
            marginBottom: 4
          }}
        >
          {selectedJokerIdx !== null && state.jokers[selectedJokerIdx] && !combat ? (
            <>
              <span style={{ fontWeight: 800, color: 'var(--bronze)' }}>
                ⇄ 点另一张换位
              </span>
              <span style={{ display: 'flex', gap: 4 }}>
                <button
                  className="icon-btn"
                  style={{
                    fontSize: 11,
                    padding: '1px 6px',
                    color: 'var(--bone)',
                    borderColor: 'var(--bronze)'
                  }}
                  onClick={() =>
                    setInspectTarget({ type: 'joker', jokerIndex: selectedJokerIdx })
                  }
                >
                  📖档案
                </button>
                {(() => {
                  const selJ = state.jokers[selectedJokerIdx]!;
                  const jDef = JOKERS_MAP[selJ.jokerId];
                  const isHigh =
                    jDef?.rarity === 'epic' || selJ.stacks >= 3;
                  const sKey = `top-joker-${selJ.uid}`;
                  const confirming = confirmSellKey === sKey;
                  const sellVal = Math.floor((jDef?.cost ?? 20) * 0.5);
                  return (
                    <button
                      className={`icon-btn ${confirming ? 'btn-confirm-sell' : ''}`}
                      style={{
                        fontSize: 11,
                        padding: '1px 6px',
                        color: confirming ? 'var(--bone)' : 'var(--bronze)'
                      }}
                      onClick={() =>
                        requestSellWithConfirm(sKey, isHigh, () => {
                          onSellJoker(selJ.uid);
                          setSelectedJokerIdx(null);
                        })
                      }
                    >
                      {confirming ? '确认卖?' : `卖+${sellVal}`}
                    </button>
                  );
                })()}
              </span>
            </>
          ) : (
            <span>
              铁馆小丑牌 {state.jokers.length}/{maxJokerSlots}（轻点换位 · 长按/点📖看档案）
            </span>
          )}
        </div>

        <div className={maxJokerSlots === 6 ? 'slots-grid-6' : 'slots-grid-5'}>
          {Array.from({ length: maxJokerSlots }).map((_, idx) => {
            const inst = state.jokers[idx];
            const def = inst ? JOKERS_MAP[inst.jokerId] : null;
            const isPop =
              activeStep?.sourceType === 'joker' && activeStep.slotIndex === idx;
            const isMultPop = isPop && activeStep?.impactLevel === 'mult';
            const isLocked = combat?.lockedJokerIndex === idx;
            const isSelected = selectedJokerIdx === idx;

            return (
              <div
                key={idx}
                className={`joker-card ${
                  !inst ? 'empty' : `rarity-${def?.rarity ?? 'common'}`
                } ${isSelected ? 'selected' : ''} ${
                  isMultPop ? 'popping-mult' : isPop ? 'popping' : ''
                } ${isLocked ? 'locked' : ''}`}
                onClick={() => inst && handleJokerSlotClick(idx)}
                onContextMenu={(e) => e.preventDefault()}
                onPointerDown={() => {
                  if (!combat && inst) startLongPress({ type: 'joker', jokerIndex: idx });
                }}
                onPointerUp={clearLongPress}
                onPointerCancel={clearLongPress}
                onPointerLeave={clearLongPress}
              >
                {isPop && activeStep && (
                  <span className="pop-badge">
                    {activeStep.multiplyMult > 1
                      ? `×${activeStep.multiplyMult}`
                      : activeStep.deltaAddMult > 0
                        ? `+${activeStep.deltaAddMult}倍`
                        : activeStep.deltaChips > 0
                          ? `+${activeStep.deltaChips}`
                          : '触发'}
                  </span>
                )}
                {inst && def ? (
                  <>
                    <span style={{ fontSize: 20 }}>
                      {isLocked ? '🔒' : def.icon}
                    </span>
                    <span
                      style={{
                        fontSize: 10,
                        fontWeight: 800,
                        textAlign: 'center',
                        lineHeight: 1.1
                      }}
                    >
                      {def.name.slice(0, 4)}
                    </span>
                  </>
                ) : (
                  <span style={{ fontSize: 10 }}>小丑空</span>
                )}
              </div>
            );
          })}
        </div>

        {selectedJokerIdx !== null && state.jokers[selectedJokerIdx] && (
          <button
            type="button"
            className="inspect-bar-btn bronze"
            onClick={() =>
              setInspectTarget({ type: 'joker', jokerIndex: selectedJokerIdx })
            }
          >
            <span>
              {JOKERS_MAP[state.jokers[selectedJokerIdx].jokerId]?.icon}{' '}
              {JOKERS_MAP[state.jokers[selectedJokerIdx].jokerId]?.name}：
              {JOKERS_MAP[state.jokers[selectedJokerIdx].jokerId]?.desc}
            </span>
            <span className="inspect-bar-cta">📖 详情与故事 ▸</span>
          </button>
        )}

        {state.relics.length > 0 && (
          <div
            style={{
              display: 'flex',
              gap: 6,
              flexWrap: 'wrap',
              marginTop: 6,
              paddingTop: 5,
              borderTop: '1px solid var(--border)',
              fontSize: 11
            }}
          >
            {state.relics.map((rId) => {
              const r = RELICS_MAP[rId];
              return (
                <button
                  key={rId}
                  type="button"
                  className="relic-chip-btn"
                  onClick={() => setInspectTarget({ type: 'relic', relicId: rId })}
                >
                  {r.icon} {r.name}
                </button>
              );
            })}
          </div>
        )}
      </div>
      <CardDetailModal
        target={inspectTarget}
        state={state}
        combat={combat}
        canSwapArmy={canSwapArmy}
        canDevourArmy={canDevourArmy}
        onClose={() => setInspectTarget(null)}
        onStartSwapUnit={(slotIdx) => {
          setDevourSourceIdx(null);
          setSelectedJokerIdx(null);
          setSelectedArmyIdx(slotIdx);
        }}
        onStartDevourUnit={(slotIdx) => {
          setSelectedArmyIdx(null);
          setSelectedJokerIdx(null);
          setDevourSourceIdx(slotIdx);
        }}
        onSellUnit={(slotIdx) => {
          onSellArmy(slotIdx);
          setSelectedArmyIdx(null);
        }}
        onStartSwapJoker={(jIdx) => {
          setSelectedArmyIdx(null);
          setDevourSourceIdx(null);
          setSelectedJokerIdx(jIdx);
        }}
        onSellJoker={(uid) => {
          onSellJoker(uid);
          setSelectedJokerIdx(null);
        }}
      />
    </div>
  );
};
