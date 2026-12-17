import React, { useEffect, useRef, useState } from 'react';
import { playRestDoneBell } from '../engine/audio';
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
  onSetRestDuration: (sec: 60 | 90 | 120) => void;
  onExtendRest: (deltaSec: number) => void;
  onClearRest: () => void;
  onToggleSound: () => void;
  onOpenCodex: () => void;
  onOpenSaveModal: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  state,
  flashToken,
  deltas,
  onSetRestDuration,
  onExtendRest,
  onClearRest,
  onToggleSound,
  onOpenCodex,
  onOpenSaveModal
}) => {
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [showTimerMenu, setShowTimerMenu] = useState(false);
  const bellPlayedForRef = useRef<number | null>(null);

  useEffect(() => {
    if (!state.restEndsAt) return;
    setNowMs(Date.now());
    const id = window.setInterval(() => {
      setNowMs(Date.now());
    }, 250);
    return () => window.clearInterval(id);
  }, [state.restEndsAt]);

  const remainSec =
    state.restEndsAt !== null
      ? Math.max(0, Math.ceil((state.restEndsAt - nowMs) / 1000))
      : null;

  const isRestDone = state.restEndsAt !== null && remainSec === 0;
  const isUrgent = remainSec !== null && remainSec > 0 && remainSec <= 10;

  useEffect(() => {
    if (
      isRestDone &&
      state.restEndsAt !== null &&
      bellPlayedForRef.current !== state.restEndsAt
    ) {
      bellPlayedForRef.current = state.restEndsAt;
      playRestDoneBell(state.soundEnabled);
    }
  }, [isRestDone, state.restEndsAt, state.soundEnabled]);

  const formatSec = (s: number) => {
    const m = Math.floor(s / 60);
    const sec = String(s % 60).padStart(2, '0');
    return `${m}:${sec}`;
  };

  const progressPct =
    remainSec !== null
      ? Math.min(100, Math.max(0, (remainSec / state.restDurationSec) * 100))
      : 0;

  const partText = state.todayPart ? PART_LABEL[state.todayPart] : '待选';
  const totalSpins = state.spins + state.goldSpins;

  return (
    <div style={{ flexShrink: 0, position: 'relative' }}>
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
          <span className="res-chip" style={{ color: 'var(--bronze)' }}>
            💰{state.gold}
            {deltas && deltas.gold > 0 && (
              <span className="res-delta">+{deltas.gold}</span>
            )}
          </span>
          <span className="res-chip" style={{ color: 'var(--sage-hi)' }}>
            🎰{totalSpins}
            {deltas && deltas.spins > 0 && (
              <span className="res-delta">+{deltas.spins}</span>
            )}
          </span>
          <span className="res-chip" style={{ color: 'var(--iron-blue-hi)' }}>
            ↕️{state.nudges}
            {deltas && deltas.nudges > 0 && (
              <span className="res-delta">+{deltas.nudges}</span>
            )}
          </span>
        </div>

        <div style={{ display: 'flex', gap: 3, alignItems: 'center' }}>
          <button
            className={`timer-pill tabular ${
              isRestDone ? 'done' : isUrgent ? 'urgent' : ''
            }`}
            onClick={() => {
              if (isRestDone) {
                onClearRest();
              } else {
                setShowTimerMenu((v) => !v);
              }
            }}
            title="组间歇倒计时（点击调档位）"
          >
            {isRestDone
              ? '🔔开组'
              : remainSec !== null
                ? `⏳${formatSec(remainSec)}`
                : `⏱${formatSec(state.restDurationSec)}`}
          </button>
          <button className="icon-btn" onClick={onOpenCodex} title="铁馆图鉴">
            📖
          </button>
          <button
            className="icon-btn"
            onClick={onToggleSound}
            title="切换街机合成音效（默认静音）"
          >
            {state.soundEnabled ? '🔊' : '🔇'}
          </button>
          <button className="icon-btn" onClick={onOpenSaveModal} title="存档与设置">
            ⚙️
          </button>
        </div>
      </header>

      {/* 顶部极细霓虹组间倒计时进度条 */}
      {remainSec !== null && (
        <div className="rest-progress-bar">
          <div
            className={`rest-progress-fill ${
              isRestDone ? 'done' : isUrgent ? 'urgent' : ''
            }`}
            style={{ width: `${progressPct}%` }}
          />
        </div>
      )}

      {/* 倒计时结束醒目提醒条 */}
      {isRestDone && (
        <button className="rest-done-banner" onClick={onClearRest}>
          🔔 组间休息已满 {formatSec(state.restDurationSec)}！准备开下一组（点此收起）
        </button>
      )}

      {/* 顶部倒计时快控浮条 */}
      {showTimerMenu && (
        <div className="timer-popover">
          <span style={{ fontSize: 11, color: 'var(--ash)' }}>组间歇：</span>
          {([60, 90, 120] as const).map((sec) => (
            <button
              key={sec}
              className={`pill-btn ${state.restDurationSec === sec ? 'active' : ''}`}
              style={{ padding: '4px 8px', fontSize: 11 }}
              onClick={() => {
                onSetRestDuration(sec);
                setShowTimerMenu(false);
              }}
            >
              {formatSec(sec)}
            </button>
          ))}
          <button
            className="icon-btn"
            style={{ fontSize: 11, padding: '4px 7px' }}
            onClick={() => onExtendRest(15)}
          >
            +15s
          </button>
          {remainSec !== null && (
            <button
              className="icon-btn"
              style={{ fontSize: 11, padding: '4px 7px', color: 'var(--crimson-hi)' }}
              onClick={() => {
                onClearRest();
                setShowTimerMenu(false);
              }}
            >
              停
            </button>
          )}
        </div>
      )}
    </div>
  );
};
