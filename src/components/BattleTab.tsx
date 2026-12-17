import React, { useEffect, useMemo, useRef, useState } from 'react';
import { JOKERS_MAP } from '../data/jokers';
import { ECONOMY_CONFIG } from '../data/reels';
import { RELICS_MAP } from '../data/relics';
import { UNITS_MAP, getExpToNextLevel } from '../data/units';
import { getWaveDef } from '../data/waves';
import { playImpactBoom, playStepBeep } from '../engine/audio';
import { createCombatSession, resolveCombatRound } from '../engine/combat';
import { getMaxJokerSlots } from '../engine/shop';
import {
  evaluateSlotMatches,
  getActiveReels,
  getGridFromPositions,
  getReelWindow
} from '../engine/slot';
import {
  CombatSession,
  CombatStepEvent,
  GameState,
  SymbolId
} from '../types/game';

interface BattleTabProps {
  state: GameState;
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

function symbolIcon(sym: SymbolId): string {
  if (sym === 'wild') return '★';
  return UNITS_MAP[sym].icon;
}

export const BattleTab: React.FC<BattleTabProps> = ({
  state,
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
  const wave = getWaveDef(state.act, state.waveIndex);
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

  // 选中的场上兵种或小丑牌索引（单手点两下换位/喂养）
  const [selectedArmyIdx, setSelectedArmyIdx] = useState<number | null>(null);
  const [selectedJokerIdx, setSelectedJokerIdx] = useState<number | null>(null);

  // 战斗会话与逐张连跳动画状态
  const [combat, setCombat] = useState<CombatSession | null>(null);
  const [animatingSteps, setAnimatingSteps] = useState<CombatStepEvent[]>([]);
  const [animStepCursor, setAnimStepCursor] = useState<number>(-1);
  const [animChips, setAnimChips] = useState(0);
  const [animMult, setAnimMult] = useState(1);
  const [animEnemyHp, setAnimEnemyHp] = useState(wave.hp);
  const [animArmyHp, setAnimArmyHp] = useState(state.armyHp);
  const [animShield, setAnimShield] = useState(0);
  const animTimerRef = useRef<number | null>(null);
  const touchStartYRef = useRef<Record<number, number>>({});

  // 清理动画定时器
  useEffect(() => {
    return () => {
      if (animTimerRef.current !== null) {
        window.clearInterval(animTimerRef.current);
      }
    };
  }, []);

  const currentPending = state.pendingUnits[0] ?? null;

  // 进入战斗状态
  const handleStartCombat = () => {
    setSelectedArmyIdx(null);
    setSelectedJokerIdx(null);
    const ses = createCombatSession(state);
    setCombat(ses);
    setAnimChips(0);
    setAnimMult(1);
    setAnimEnemyHp(ses.enemyHp);
    setAnimArmyHp(ses.armyHp);
    setAnimShield(0);
    setAnimatingSteps([]);
    setAnimStepCursor(-1);
  };

  // 执行单回合冲锋 + 170ms 连跳演出
  const handleRunRound = (fastSkip: boolean = false) => {
    if (!combat || combat.status !== 'READY') return;
    const { nextState, nextSession } = resolveCombatRound(state, combat);
    const steps = nextSession.lastRoundSteps;

    if (fastSkip || steps.length === 0) {
      setAnimChips(steps[steps.length - 1]?.chipsAfter ?? 0);
      setAnimMult(steps[steps.length - 1]?.multAfter ?? 1);
      setAnimEnemyHp(nextSession.enemyHp);
      setAnimArmyHp(nextSession.armyHp);
      setAnimShield(nextSession.shield);
      setCombat(nextSession);
      setAnimStepCursor(-1);
      if (nextSession.status === 'VICTORY') {
        playImpactBoom(state.soundEnabled);
        onTriggerShake(true);
        onCommitCombatResult(nextState, true);
      } else if (nextSession.status === 'DEFEAT') {
        onTriggerShake(true);
        onCommitCombatResult(nextState, false);
      } else {
        onCommitCombatResult(nextState, false);
      }
      return;
    }

    setCombat({ ...nextSession, status: 'ROUND_ANIMATING' });
    setAnimatingSteps(steps);
    setAnimStepCursor(0);

    let cursor = 0;
    const applyStep = (idx: number) => {
      const st = steps[idx];
      if (!st) return;
      setAnimStepCursor(idx);
      setAnimChips(st.chipsAfter);
      setAnimMult(st.multAfter);
      setAnimEnemyHp(st.enemyHpAfter);
      setAnimArmyHp(st.armyHpAfter);
      setAnimShield(st.shieldAfter);

      if (st.damageEnemy > 0) {
        playImpactBoom(state.soundEnabled);
        onTriggerShake(st.damageEnemy >= 10000);
      } else if (st.damageSelf > 0) {
        onTriggerShake(false);
      } else {
        playStepBeep(state.soundEnabled, idx);
      }
    };

    applyStep(0);

    if (animTimerRef.current !== null) {
      window.clearInterval(animTimerRef.current);
    }
    animTimerRef.current = window.setInterval(() => {
      cursor += 1;
      if (cursor >= steps.length) {
        if (animTimerRef.current !== null) {
          window.clearInterval(animTimerRef.current);
          animTimerRef.current = null;
        }
        setCombat(nextSession);
        setAnimStepCursor(-1);
        onCommitCombatResult(nextState, nextSession.status === 'VICTORY');
        return;
      }
      applyStep(cursor);
    }, 165);
  };

  // 点击军团格（待上阵分配 OR 换位/喂养）
  const handleArmySlotClick = (slotIdx: number) => {
    if (combat) return;
    const targetUnit = state.army[slotIdx];

    if (currentPending) {
      if (!targetUnit) {
        onDeployPending(currentPending.uid, slotIdx);
      } else {
        onDevourPending(currentPending.uid, slotIdx);
      }
      return;
    }

    if (selectedArmyIdx === null) {
      if (targetUnit) setSelectedArmyIdx(slotIdx);
      return;
    }

    if (selectedArmyIdx === slotIdx) {
      setSelectedArmyIdx(null);
      return;
    }

    onSwapArmy(selectedArmyIdx, slotIdx);
    setSelectedArmyIdx(null);
  };

  // 点击小丑牌槽位（左右调序 / 查看详情）
  const handleJokerSlotClick = (idx: number) => {
    if (combat) return;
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

  // 展示当前敌方血量（战斗中优先显示动画血量）
  const displayEnemyHp = combat ? animEnemyHp : wave.hp;
  const displayEnemyMaxHp = combat ? combat.enemyMaxHp : wave.hp;
  const enemyPct = Math.max(
    0,
    Math.min(100, (displayEnemyHp / Math.max(1, displayEnemyMaxHp)) * 100)
  );
  const displayArmyHp = combat ? animArmyHp : state.armyHp;
  const armyPct = Math.max(
    0,
    Math.min(100, (displayArmyHp / Math.max(1, state.armyMaxHp)) * 100)
  );

  // 当前高亮触发步骤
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

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
      {/* 1. 敌方波次与我方状态条 */}
      <div className="box" style={{ padding: '8px 10px' }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 6,
            marginBottom: 4
          }}
        >
          <span style={{ fontWeight: 800, fontSize: 14 }}>
            {wave.isBoss ? '💀 ' : wave.isElite ? '⚡ ' : ''}
            {wave.name}
          </span>
          <span className="tabular" style={{ fontSize: 12, color: '#f87171', fontWeight: 700 }}>
            ⚔️反击 {wave.atk}
          </span>
        </div>

        <div className="hp-track">
          <div className="hp-ghost" style={{ width: `${enemyPct}%` }} />
          <div className="hp-fill" style={{ width: `${enemyPct}%` }} />
          <div
            className="tabular"
            style={{
              position: 'relative',
              zIndex: 2,
              textAlign: 'center',
              fontSize: 11,
              fontWeight: 800,
              lineHeight: '16px',
              textShadow: '0 1px 2px #000'
            }}
          >
            {displayEnemyHp.toLocaleString()} / {displayEnemyMaxHp.toLocaleString()}
          </div>
        </div>

        {wave.mechanicDesc && (
          <div style={{ fontSize: 11, color: '#fca5a5', marginTop: 4 }}>
            ⚠️ {wave.mechanicDesc}
          </div>
        )}

        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 6,
            marginTop: 6
          }}
        >
          <div style={{ flex: 1 }}>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                fontSize: 11,
                marginBottom: 2
              }}
            >
              <span className="tabular">
                ❤️ 军团 {displayArmyHp}/{state.armyMaxHp}
              </span>
              <span className="tabular" style={{ color: '#60a5fa' }}>
                🛡️ 盾 {combat ? animShield : 0}
              </span>
            </div>
            <div className="hp-track" style={{ height: 10 }}>
              <div className="hp-fill ally" style={{ width: `${armyPct}%` }} />
            </div>
          </div>

          {!combat && (
            <div style={{ display: 'flex', gap: 5 }}>
              <button
                className="btn"
                style={{ padding: '6px 9px', fontSize: 12 }}
                onClick={onOpenShop}
              >
                🛒商店
                {state.freeRerolls > 0 ? `(${state.freeRerolls}券)` : ''}
              </button>
              <button
                className="btn btn-danger"
                style={{ padding: '6px 10px', fontSize: 12 }}
                disabled={state.army.every((u) => u === null)}
                onClick={handleStartCombat}
              >
                ⚔️开战
              </button>
            </div>
          )}
        </div>
      </div>

      {/* 2. 中部核心区：非战斗态=3×3老虎机；战斗态=筹码×倍率连跳冲锋 */}
      {combat ? (
        <div className="combat-banner">
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              fontSize: 12,
              color: '#9ca3af'
            }}
          >
            <span className="tabular">
              第 {combat.round} / 3 回合冲锋
            </span>
            <span className="tabular">
              累计输出 {combat.totalDamageDealt.toLocaleString()}
            </span>
          </div>

          <div className="score-eq tabular">
            <div className="chips-box">{animChips.toLocaleString()}</div>
            <span style={{ fontSize: 20, fontWeight: 900 }}>×</span>
            <div className={`mult-box ${multTierClass}`}>{animMult}</div>
          </div>

          <div
            style={{
              minHeight: 20,
              fontSize: 12,
              color: activeStep?.isHighlight ? '#facc15' : '#e5e7eb',
              fontWeight: 700,
              marginBottom: 8
            }}
          >
            {activeStep
              ? `${activeStep.label}：${activeStep.detail}`
              : combat.status === 'VICTORY'
                ? `🎉 击破成功！+${combat.bonusGoldEarned}💰${
                    combat.isPerfectClear ? '（完美首杀！）' : ''
                  }`
                : combat.status === 'DEFEAT'
                  ? '⚠️ 3回合未能击破，已保底撤回备战（不删档）'
                  : '点击下方冲锋，逐张点亮军团与小丑牌！'}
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
            <div style={{ fontSize: 12, color: '#facc15' }}>
              正在连跳结算中...
            </div>
          )}

          {(combat.status === 'VICTORY' || combat.status === 'DEFEAT') && (
            <button
              className={`btn ${
                combat.status === 'VICTORY' ? 'btn-green' : 'btn-blue'
              }`}
              style={{ width: '100%' }}
              onClick={() => setCombat(null)}
            >
              {combat.status === 'VICTORY'
                ? '✅ 收下战利品，继续下一波'
                : '🔄 回到备战区摇兵调阵再战'}
            </button>
          )}
        </div>
      ) : (
        <div className="box slot-shell">
          <div className="slot-columns">
            {([0, 1, 2] as const).map((col) => {
              const win = windows[col];
              const canNudge =
                state.slotPhase === 'ADJUSTING' && state.nudges > 0;
              return (
                <div
                  key={col}
                  className="reel-col"
                  onTouchStart={(e) => {
                    touchStartYRef.current[col] = e.touches[0].clientY;
                  }}
                  onTouchEnd={(e) => {
                    if (!canNudge) return;
                    const startY = touchStartYRef.current[col];
                    if (typeof startY !== 'number') return;
                    const dy = e.changedTouches[0].clientY - startY;
                    if (Math.abs(dy) >= 24) {
                      onNudge(col, dy > 0 ? -1 : 1);
                    }
                  }}
                >
                  <button
                    className={`nudge-preview-btn ${canNudge ? 'can-nudge' : ''}`}
                    disabled={!canNudge}
                    onClick={() => onNudge(col, -1)}
                    title="点此将上方预览格下拉进盘面"
                  >
                    <span>↓</span>
                    <span>{symbolIcon(win[0])}</span>
                  </button>

                  {[0, 1, 2].map((row) => {
                    const sym = win[row + 1];
                    const isMatched = matchedSet.has(`${row}-${col}`);
                    return (
                      <div
                        key={row}
                        className={`reel-cell ${
                          isMatched ? 'matched' : ''
                        } ${sym === 'wild' ? 'wild' : ''}`}
                      >
                        <span>{symbolIcon(sym)}</span>
                      </div>
                    );
                  })}

                  <button
                    className={`nudge-preview-btn ${canNudge ? 'can-nudge' : ''}`}
                    disabled={!canNudge}
                    onClick={() => onNudge(col, 1)}
                    title="点此将下方预览格上推进盘面"
                  >
                    <span>↑</span>
                    <span>{symbolIcon(win[4])}</span>
                  </button>
                </div>
              );
            })}
          </div>

          {/* 盘面操作条 */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            {state.slotPhase === 'IDLE' ? (
              <>
                <button
                  className={`btn ${
                    state.goldSpins > 0 ? 'btn-primary' : 'btn-green'
                  }`}
                  style={{ flex: 2 }}
                  disabled={totalSpins <= 0 || currentPending !== null}
                  onClick={onSpin}
                >
                  {currentPending
                    ? '请先放置下方待分配兵种'
                    : state.goldSpins > 0
                      ? `🌟 金色保底拉杆 (余${state.goldSpins})`
                      : state.anvilCharge >= ECONOMY_CONFIG.anvilMaxCharge
                        ? `🔨 铁砧满格必中拉杆 (余${state.spins})`
                        : `🎰 拉杆摇兵 (余${state.spins})`}
                </button>
                <div
                  className="tabular"
                  style={{
                    flex: 1,
                    fontSize: 11,
                    color: '#9ca3af',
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
                onClick={onSettleSpin}
              >
                {matches.length > 0
                  ? `✅ 结算 ${matches.length} 条连线（${matches
                      .map((m) => UNITS_MAP[m.unitId].icon)
                      .join(' ')}）`
                  : `结算空转 (+${ECONOMY_CONFIG.emptySpinGold}💰 +1铁砧)`}
              </button>
            )}
          </div>

          {/* 待分配召唤兵种指示条 */}
          {currentPending && (
            <div
              className="box"
              style={{
                background: '#1e293b',
                borderColor: '#facc15',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: 6,
                padding: '6px 8px'
              }}
            >
              <div style={{ fontSize: 12, fontWeight: 700 }}>
                新兵 {UNITS_MAP[currentPending.unitId].icon}{' '}
                {UNITS_MAP[currentPending.unitId].name} Lv{currentPending.level}
                <span style={{ color: '#facc15', marginLeft: 4 }}>
                  (点下方空席上阵 / 点兵吞噬)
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
            fontSize: 11,
            color: '#9ca3af',
            marginBottom: 4
          }}
        >
          <span>军团出战席（左→右出击 · 🚩加持右侧格）</span>
          {selectedArmyIdx !== null && state.army[selectedArmyIdx] && !combat && (
            <span style={{ display: 'flex', gap: 6 }}>
              <button
                className="icon-btn"
                style={{ fontSize: 11, padding: '1px 6px', color: '#fb923c' }}
                onClick={() => {
                  const other = state.army.findIndex(
                    (u, idx) => u !== null && idx !== selectedArmyIdx
                  );
                  if (other !== -1) {
                    onDevourArmy(selectedArmyIdx, other);
                    setSelectedArmyIdx(null);
                  }
                }}
              >
                喂给队友
              </button>
              <button
                className="icon-btn"
                style={{ fontSize: 11, padding: '1px 6px', color: '#facc15' }}
                onClick={() => {
                  onSellArmy(selectedArmyIdx);
                  setSelectedArmyIdx(null);
                }}
              >
                出售+{ECONOMY_CONFIG.unitSellGold}💰
              </button>
            </span>
          )}
        </div>

        <div className="slots-grid-5">
          {state.army.map((u, idx) => {
            const def = u ? UNITS_MAP[u.unitId] : null;
            const isPop =
              activeStep?.sourceType === 'unit' && activeStep.slotIndex === idx;
            const isSelected = selectedArmyIdx === idx;
            const nextNeed = u ? getExpToNextLevel(u.level) : 10;

            return (
              <div
                key={idx}
                className={`unit-card ${!u ? 'empty' : ''} ${
                  isSelected ? 'selected' : ''
                } ${currentPending ? 'target-hint' : ''} ${
                  isPop ? 'popping' : ''
                }`}
                onClick={() => handleArmySlotClick(idx)}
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
                {u && def ? (
                  <>
                    <span style={{ fontSize: 20 }}>{def.icon}</span>
                    <span className="tabular" style={{ fontWeight: 800 }}>
                      Lv{u.level}
                    </span>
                    <span style={{ fontSize: 10, color: '#9ca3af' }}>
                      {u.devourCount > 0 ? `吞${u.devourCount}` : `${u.exp}/${nextNeed}`}
                    </span>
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

        {selectedArmyIdx !== null && state.army[selectedArmyIdx] && (
          <div style={{ fontSize: 11, color: '#93c5fd', marginTop: 4 }}>
            {UNITS_MAP[state.army[selectedArmyIdx]!.unitId].icon}{' '}
            {UNITS_MAP[state.army[selectedArmyIdx]!.unitId].name}：
            {UNITS_MAP[state.army[selectedArmyIdx]!.unitId].shortDesc}
            （点另一格换位）
          </div>
        )}
      </div>

      {/* 4. 小丑牌槽位 + Boss 遗物 */}
      <div className="box" style={{ padding: '7px 8px' }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            fontSize: 11,
            color: '#9ca3af',
            marginBottom: 4
          }}
        >
          <span>
            铁馆小丑牌 {state.jokers.length}/{maxJokerSlots}（+倍率放左 · ×倍率放右）
          </span>
          {selectedJokerIdx !== null && state.jokers[selectedJokerIdx] && !combat && (
            <button
              className="icon-btn"
              style={{ fontSize: 11, padding: '1px 6px', color: '#facc15' }}
              onClick={() => {
                onSellJoker(state.jokers[selectedJokerIdx].uid);
                setSelectedJokerIdx(null);
              }}
            >
              卖+
              {Math.floor(
                (JOKERS_MAP[state.jokers[selectedJokerIdx].jokerId]?.cost ?? 20) *
                  0.5
              )}
              💰
            </button>
          )}
        </div>

        <div className={maxJokerSlots === 6 ? 'slots-grid-6' : 'slots-grid-5'}>
          {Array.from({ length: maxJokerSlots }).map((_, idx) => {
            const inst = state.jokers[idx];
            const def = inst ? JOKERS_MAP[inst.jokerId] : null;
            const isPop =
              activeStep?.sourceType === 'joker' && activeStep.slotIndex === idx;
            const isLocked = combat?.lockedJokerIndex === idx;
            const isSelected = selectedJokerIdx === idx;

            return (
              <div
                key={idx}
                className={`unit-card ${!inst ? 'empty' : ''} ${
                  isSelected ? 'selected' : ''
                } ${isPop ? 'popping' : ''} ${isLocked ? 'locked' : ''}`}
                onClick={() => inst && handleJokerSlotClick(idx)}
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
                    <span style={{ fontSize: 19 }}>
                      {isLocked ? '🔒' : def.icon}
                    </span>
                    <span
                      style={{
                        fontSize: 10,
                        fontWeight: 700,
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
          <div style={{ fontSize: 11, color: '#fde047', marginTop: 4 }}>
            {JOKERS_MAP[state.jokers[selectedJokerIdx].jokerId]?.icon}{' '}
            {JOKERS_MAP[state.jokers[selectedJokerIdx].jokerId]?.name}：
            {JOKERS_MAP[state.jokers[selectedJokerIdx].jokerId]?.desc}
            （点另一张牌换位）
          </div>
        )}

        {state.relics.length > 0 && (
          <div
            style={{
              display: 'flex',
              gap: 6,
              flexWrap: 'wrap',
              marginTop: 6,
              paddingTop: 5,
              borderTop: '1px solid #262c38',
              fontSize: 11
            }}
          >
            {state.relics.map((rId) => {
              const r = RELICS_MAP[rId];
              return (
                <span key={rId} title={r.desc} style={{ color: '#facc15' }}>
                  {r.icon}
                  {r.name}
                </span>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
