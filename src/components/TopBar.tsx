import React, { useEffect, useState } from 'react';
import { GameState, TrainingPart } from '../types/game';

const PART_LABEL: Record<TrainingPart, string> = {
  chest: '胸',
  back: '背',
  shoulder: '肩'
};

interface TopBarProps {
  state: GameState;
  flashToken: number;
  deltas: { gold: number; spins: number; nudges: number } | null;
  onToggleSound: () => void;
  onOpenCodex: () => void;
  onOpenSaveModal: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  state,
  flashToken,
  deltas,
  onToggleSound,
  onOpenCodex,
  onOpenSaveModal
}) => {
  const [elapsedSec, setElapsedSec] = useState(0);

  useEffect(() => {
    if (!state.restTimerStartedAt) {
      setElapsedSec(0);
      return;
    }
    const update = () => {
      setElapsedSec(
        Math.max(0, Math.floor((Date.now() - state.restTimerStartedAt!) / 1000))
      );
    };
    update();
    const timer = window.setInterval(update, 1000);
    return () => window.clearInterval(timer);
  }, [state.restTimerStartedAt]);

  const mins = Math.floor(elapsedSec / 60);
  const secs = String(elapsedSec % 60).padStart(2, '0');
  const partText = state.todayPart ? PART_LABEL[state.todayPart] : '待选';
  const totalSpins = state.spins + state.goldSpins;

  return (
    <header
      key={flashToken > 0 ? `top-${flashToken}` : 'top-0'}
      className={`top-bar ${flashToken > 0 ? 'flash' : ''}`}
    >
      <div className="act-pill tabular">
        M{state.act}·{partText} {state.waveIndex + 1}/5
        {state.ascension > 0 && (
          <span className="asc-badge">A{state.ascension}</span>
        )}
      </div>

      <div className="resource-row tabular">
        <span className="res-chip" style={{ color: '#facc15' }}>
          💰{state.gold}
          {deltas && deltas.gold > 0 && (
            <span className="res-delta">+{deltas.gold}</span>
          )}
        </span>
        <span className="res-chip" style={{ color: '#4ade80' }}>
          🎰{totalSpins}
          {state.goldSpins > 0 && (
            <span style={{ color: '#facc15', fontSize: 10 }}>
              (金{state.goldSpins})
            </span>
          )}
          {deltas && deltas.spins > 0 && (
            <span className="res-delta">+{deltas.spins}</span>
          )}
        </span>
        <span className="res-chip" style={{ color: '#38bdf8' }}>
          ↕️{state.nudges}
          {deltas && deltas.nudges > 0 && (
            <span className="res-delta">+{deltas.nudges}</span>
          )}
        </span>
        {state.restTimerStartedAt && (
          <span
            style={{
              fontSize: 11,
              color: elapsedSec >= 90 ? '#facc15' : '#94a3b8'
            }}
          >
            ⏱{mins}:{secs}
          </span>
        )}
      </div>

      <div style={{ display: 'flex', gap: 3 }}>
        <button className="icon-btn" onClick={onOpenCodex} title="铁馆图鉴">
          📖
        </button>
        <button
          className="icon-btn"
          onClick={onToggleSound}
          title="切换街机合成音效（默认静音以免抢占后台音乐）"
        >
          {state.soundEnabled ? '🔊' : '🔇'}
        </button>
        <button className="icon-btn" onClick={onOpenSaveModal} title="存档与设置">
          ⚙️
        </button>
      </div>
    </header>
  );
};
