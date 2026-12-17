import { useEffect, useRef, useState } from 'react';
import { BattleTab } from './components/BattleTab';
import { CodexModal } from './components/CodexModal';
import { PromotionModal } from './components/PromotionModal';
import { RelicModal } from './components/RelicModal';
import { SaveModal } from './components/SaveModal';
import { ShopModal } from './components/ShopModal';
import { TopBar } from './components/TopBar';
import { WorkoutTab } from './components/WorkoutTab';
import {
  deployPendingUnit,
  devourArmySlotIntoTarget,
  devourPendingUnit,
  promoteArmyUnit,
  sellArmySlotUnit,
  sellPendingUnit,
  swapArmySlots
} from './engine/army';
import { playTone } from './engine/audio';
import {
  advanceAfterWaveVictory,
  claimRelicAndStartNextAct,
  pickStarterSquad,
  selectTrainingPart,
  setExpeditionAscension,
  startNewExpedition
} from './engine/campaign';
import {
  buyJokerOffer,
  buyNudgeWithGold,
  buySpinWithGold,
  rerollShop,
  sellJoker,
  swapJokers
} from './engine/shop';
import { nudgeReel, settleSlotSpin, spinSlots } from './engine/slot';
import {
  loadMetaProgress,
  loadSavedState,
  saveGameState,
  saveMetaProgress,
  syncMetaFromState,
  unlockAscensionOnVictory
} from './engine/storage';
import { recordWorkoutSet } from './engine/workout';
import {
  GameState,
  MetaProgress,
  PromotionId,
  RelicId,
  TrainingPart
} from './types/game';

export default function App() {
  const [state, setState] = useState<GameState>(() => loadSavedState());
  const [meta, setMeta] = useState<MetaProgress>(() => loadMetaProgress());
  const [activeTab, setActiveTab] = useState<'workout' | 'battle'>('workout');
  const [showShop, setShowShop] = useState(false);
  const [showSave, setShowSave] = useState(false);
  const [showCodex, setShowCodex] = useState(false);

  const [flashToken, setFlashToken] = useState(0);
  const [deltas, setDeltas] = useState<{
    gold: number;
    spins: number;
    nudges: number;
  } | null>(null);
  const [shakeMode, setShakeMode] = useState<'none' | 'light' | 'heavy'>('none');
  const [undoToast, setUndoToast] = useState<{
    prevState: GameState;
    label: string;
  } | null>(null);
  const undoTimerRef = useRef<number | null>(null);
  const victoryRecordedRef = useRef<boolean>(false);

  useEffect(() => {
    saveGameState(state);
    setMeta((prev) => {
      let updated = syncMetaFromState(prev, state);
      if (state.runVictory && !victoryRecordedRef.current) {
        victoryRecordedRef.current = true;
        updated = unlockAscensionOnVictory(updated, state.ascension);
      } else if (!state.runVictory) {
        victoryRecordedRef.current = false;
      }
      saveMetaProgress(updated);
      return updated;
    });
  }, [state]);

  const triggerTopFlash = (gold: number, spins: number, nudges: number) => {
    setDeltas({ gold, spins, nudges });
    setFlashToken((t) => t + 1);
    window.setTimeout(() => setDeltas(null), 950);
  };

  const triggerShake = (heavy: boolean) => {
    setShakeMode(heavy ? 'heavy' : 'light');
    window.setTimeout(() => setShakeMode('none'), 260);
  };

  const handleLogSet = (
    actionId: string,
    weight: number,
    reps: number,
    isSubstitute: boolean
  ) => {
    const prevSnapshot = state;
    const res = recordWorkoutSet(state, actionId, weight, reps, isSubstitute);
    setState(res.state);
    triggerTopFlash(
      res.record.goldEarned,
      res.record.spinsEarned + (res.record.isPR ? 1 : 0),
      res.record.nudgesEarned
    );
    playTone(state.soundEnabled, res.record.isPR ? 660 : 440, 90);

    if (undoTimerRef.current !== null) {
      window.clearTimeout(undoTimerRef.current);
    }
    setUndoToast({
      prevState: prevSnapshot,
      label: res.record.isPR
        ? `🔥 破PR！${res.record.actionName} +1金杆 +${res.record.goldEarned}💰`
        : `已录 ${res.record.actionName} ${weight}kg×${reps}`
    });
    undoTimerRef.current = window.setTimeout(() => {
      setUndoToast(null);
    }, 3500);
  };

  const handleUndoSet = () => {
    if (!undoToast) return;
    setState(undoToast.prevState);
    setUndoToast(null);
    if (undoTimerRef.current !== null) {
      window.clearTimeout(undoTimerRef.current);
    }
  };

  const handleSimulateSet = (kind: 'compound' | 'machine' | 'isolation') => {
    setState((prev) => {
      if (kind === 'compound') {
        return { ...prev, gold: prev.gold + 12, spins: prev.spins + 1 };
      }
      if (kind === 'machine') {
        return { ...prev, gold: prev.gold + 8, spins: prev.spins + 2 };
      }
      return {
        ...prev,
        gold: prev.gold + 6,
        spins: prev.spins + 1,
        nudges: prev.nudges + 1
      };
    });
    triggerTopFlash(
      kind === 'compound' ? 12 : kind === 'machine' ? 8 : 6,
      kind === 'machine' ? 2 : 1,
      kind === 'isolation' ? 1 : 0
    );
  };

  const totalSpins = state.spins + state.goldSpins;

  return (
    <div
      className={`app-shell ${
        shakeMode === 'heavy'
          ? 'shake-heavy'
          : shakeMode === 'light'
            ? 'shake-light'
            : ''
      }`}
    >
      <TopBar
        state={state}
        flashToken={flashToken}
        deltas={deltas}
        onSetRestDuration={(sec) =>
          setState((s) => ({
            ...s,
            restDurationSec: sec,
            restEndsAt:
              s.restEndsAt !== null ? Date.now() + sec * 1000 : null
          }))
        }
        onExtendRest={(deltaSec) =>
          setState((s) => ({
            ...s,
            restEndsAt: (s.restEndsAt ?? Date.now()) + deltaSec * 1000
          }))
        }
        onClearRest={() => setState((s) => ({ ...s, restEndsAt: null }))}
        onToggleSound={() =>
          setState((s) => ({ ...s, soundEnabled: !s.soundEnabled }))
        }
        onOpenCodex={() => setShowCodex(true)}
        onOpenSaveModal={() => setShowSave(true)}
      />

      <main className="main-area">
        {activeTab === 'workout' ? (
          <WorkoutTab
            state={state}
            unlockedAscension={meta.unlockedAscension}
            onSelectAscension={(asc) =>
              setState((s) => setExpeditionAscension(s, asc))
            }
            onSelectPart={(part: TrainingPart) =>
              setState((s) => selectTrainingPart(s, part))
            }
            onPickStarter={(squadId) =>
              setState((s) => pickStarterSquad(s, squadId))
            }
            onSelectAction={(id: string) =>
              setState((s) => ({ ...s, selectedActionId: id }))
            }
            onSwitchSubstitute={(baseId, subId) =>
              setState((s) => {
                const nextMap = { ...s.activeSubstituteFor };
                if (!subId) {
                  delete nextMap[baseId];
                } else {
                  nextMap[baseId] = subId;
                }
                return { ...s, activeSubstituteFor: nextMap };
              })
            }
            onSetRestDuration={(sec) =>
              setState((s) => ({
                ...s,
                restDurationSec: sec,
                restEndsAt:
                  s.restEndsAt !== null ? Date.now() + sec * 1000 : null
              }))
            }
            onExtendRest={(deltaSec) =>
              setState((s) => ({
                ...s,
                restEndsAt: (s.restEndsAt ?? Date.now()) + deltaSec * 1000
              }))
            }
            onClearRest={() => setState((s) => ({ ...s, restEndsAt: null }))}
            onLogSet={handleLogSet}
          />
        ) : (
          <BattleTab
            state={state}
            unlockedAscension={meta.unlockedAscension}
            onSelectAscension={(asc) =>
              setState((s) => setExpeditionAscension(s, asc))
            }
            onSelectPart={(part: TrainingPart) =>
              setState((s) => selectTrainingPart(s, part))
            }
            onPickStarter={(squadId) =>
              setState((s) => pickStarterSquad(s, squadId))
            }
            onSpin={() => {
              const res = spinSlots(state);
              setState(res.state);
            }}
            onNudge={(col, dir) => {
              setState((s) => nudgeReel(s, col, dir));
            }}
            onSettleSpin={() => {
              const { state: next, summary } = settleSlotSpin(state);
              setState(next);
              if (summary.matches.length >= 2) {
                triggerShake(false);
                playTone(state.soundEnabled, 659.25, 110);
              }
            }}
            onDeployPending={(pUid, slotIdx) =>
              setState((s) => deployPendingUnit(s, pUid, slotIdx))
            }
            onDevourPending={(pUid, slotIdx) =>
              setState((s) => devourPendingUnit(s, pUid, slotIdx))
            }
            onSellPending={(pUid) =>
              setState((s) => sellPendingUnit(s, pUid))
            }
            onSwapArmy={(a, b) => setState((s) => swapArmySlots(s, a, b))}
            onDevourArmy={(src, target) =>
              setState((s) => devourArmySlotIntoTarget(s, src, target))
            }
            onSellArmy={(slotIdx) =>
              setState((s) => sellArmySlotUnit(s, slotIdx))
            }
            onSwapJokers={(a, b) => setState((s) => swapJokers(s, a, b))}
            onSellJoker={(uid) => setState((s) => sellJoker(s, uid))}
            onOpenShop={() => setShowShop(true)}
            onCommitCombatResult={(nextState, won) => {
              setState(won ? advanceAfterWaveVictory(nextState) : nextState);
            }}
            onTriggerShake={triggerShake}
          />
        )}
      </main>

      {undoToast && (
        <div className="toast-bar">
          <span>{undoToast.label}</span>
          <button
            className="btn"
            style={{ padding: '4px 8px', fontSize: 12 }}
            onClick={handleUndoSet}
          >
            撤销
          </button>
        </div>
      )}

      <nav className="bottom-tabs">
        <button
          className={`tab-btn ${activeTab === 'workout' ? 'active' : ''}`}
          onClick={() => setActiveTab('workout')}
        >
          🏋️ 练铁录组
        </button>
        <button
          className={`tab-btn ${activeTab === 'battle' ? 'active' : ''}`}
          onClick={() => setActiveTab('battle')}
        >
          🎰 铁馆战场
          {totalSpins > 0 && <span className="tab-badge">{totalSpins}</span>}
        </button>
      </nav>

      {showShop && (
        <ShopModal
          state={state}
          onClose={() => setShowShop(false)}
          onBuyOffer={(idx) => setState((s) => buyJokerOffer(s, idx))}
          onReroll={() => setState((s) => rerollShop(s))}
          onBuySpin={() => setState((s) => buySpinWithGold(s))}
          onBuyNudge={() => setState((s) => buyNudgeWithGold(s))}
        />
      )}

      <PromotionModal
        state={state}
        onPromote={(slotIdx: number, promoId: PromotionId) =>
          setState((s) => promoteArmyUnit(s, slotIdx, promoId))
        }
      />

      <RelicModal
        state={state}
        onSelectRelic={(rId: RelicId) =>
          setState((s) => {
            const next = claimRelicAndStartNextAct(s, rId);
            setActiveTab('workout');
            return next;
          })
        }
        onNewExpedition={() => {
          setState((s) =>
            startNewExpedition(
              s,
              Math.min(5, Math.max(s.ascension, meta.unlockedAscension))
            )
          );
          setActiveTab('workout');
        }}
      />

      {showCodex && (
        <CodexModal meta={meta} onClose={() => setShowCodex(false)} />
      )}

      {showSave && (
        <SaveModal
          state={state}
          onClose={() => setShowSave(false)}
          onImportState={(next) => setState(next)}
          onRestartRun={() => {
            setState((s) => startNewExpedition(s, s.ascension));
            setActiveTab('workout');
          }}
          onSimulateSet={handleSimulateSet}
        />
      )}
    </div>
  );
}
