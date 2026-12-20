import React, { useMemo, useState } from 'react';
import { ACTIONS_LIST } from '../data/actions';
import { DayGroup, GameState } from '../types/game';

interface WorkoutHistoryModalProps {
  state: GameState;
  onClose: () => void;
  onPickAction: (actionId: string, dayGroup: DayGroup) => void;
}

const FILTER_TABS: { id: 'all' | DayGroup; label: string }[] = [
  { id: 'all', label: '全部' },
  { id: 'chest', label: '胸' },
  { id: 'back', label: '背' },
  { id: 'shoulder', label: '肩' },
  { id: 'arm', label: '手臂' }
];

const CAT_LABEL: Record<string, string> = {
  compound: '复合',
  machine: '器械',
  isolation: '孤立'
};

function fmtWeight(w: number, mode: 'standard' | 'bodyweight_plus'): string {
  if (mode === 'bodyweight_plus') {
    if (w === 0) return '自重';
    return w > 0 ? `+${w}kg` : `助力${w}kg`;
  }
  return `${w}kg`;
}

export const WorkoutHistoryModal: React.FC<WorkoutHistoryModalProps> = ({
  state,
  onClose,
  onPickAction
}) => {
  const [filter, setFilter] = useState<'all' | DayGroup>('all');

  const trackedCount = useMemo(
    () =>
      Object.values(state.workoutHistory).filter(
        (e) => e && e.recentVolumes.length > 0
      ).length,
    [state.workoutHistory]
  );

  const items = useMemo(() => {
    const filtered = ACTIONS_LIST.filter(
      (a) => filter === 'all' || a.dayGroup === filter
    );
    // 有记录的排前面，无记录的折叠放后面
    return filtered.sort((a, b) => {
      const ha = (state.workoutHistory[a.id]?.recentVolumes.length ?? 0) > 0 ? 1 : 0;
      const hb = (state.workoutHistory[b.id]?.recentVolumes.length ?? 0) > 0 ? 1 : 0;
      return hb - ha;
    });
  }, [filter, state.workoutHistory]);

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="modal-sheet detail-sheet"
        onClick={(e) => e.stopPropagation()}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center'
          }}
        >
          <span style={{ fontWeight: 900, fontSize: 16, color: 'var(--bronze)' }}>
            📓 铁馆训练记录本（PR 永久保留）
          </span>
          <button
            type="button"
            className="detail-close-x"
            onClick={onClose}
            aria-label="关闭训练记录本"
          >
            ✕
          </button>
        </div>

        <div className="box tabular" style={{ fontSize: 12, color: 'var(--bone)', padding: '6px 9px' }}>
          已建档动作 <strong style={{ color: 'var(--bronze)' }}>{trackedCount}</strong> 项
          {' · '}本局累计 <strong style={{ color: 'var(--sage-hi)' }}>{state.runStats.totalSetsLogged}</strong> 组
          {' · '}本局破 PR <strong style={{ color: 'var(--crimson-hi)' }}>{state.runStats.prActionIds.length}</strong> 项
        </div>

        <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
          {FILTER_TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              className={`pill-btn ${filter === t.id ? 'active' : ''}`}
              style={{ padding: '4px 10px', fontSize: 12 }}
              onClick={() => setFilter(t.id)}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          {items.map((action) => {
            const entry = state.workoutHistory[action.id];
            const hasData = Boolean(entry && entry.recentVolumes.length > 0);
            const vols = entry?.recentVolumes.slice(-8) ?? [];
            const maxVol = Math.max(1, ...vols);
            const topWeights = entry
              ? Object.entries(entry.bestRepsByWeight)
                  .map(([w, r]) => ({ w: parseFloat(w), r }))
                  .filter((p) => !Number.isNaN(p.w))
                  .sort((a, b) => b.w - a.w)
                  .slice(0, 3)
              : [];

            return (
              <div
                key={action.id}
                className="box"
                style={{
                  padding: '7px 9px',
                  opacity: hasData ? 1 : 0.62,
                  borderColor: hasData ? 'var(--border-hi)' : 'var(--border)'
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 6
                  }}
                >
                  <div style={{ minWidth: 0 }}>
                    <span style={{ fontWeight: 800, fontSize: 13, color: 'var(--bone)' }}>
                      {action.name}
                    </span>
                    <span
                      style={{
                        marginLeft: 5,
                        fontSize: 10,
                        color: 'var(--ash)',
                        border: '1px solid var(--border)',
                        borderRadius: 3,
                        padding: '0 4px'
                      }}
                    >
                      {CAT_LABEL[action.category]}
                    </span>
                  </div>
                  <button
                    type="button"
                    className="icon-btn"
                    style={{
                      fontSize: 11,
                      padding: '2px 7px',
                      color: 'var(--iron-blue-hi)',
                      borderColor: 'var(--iron-blue)',
                      flexShrink: 0
                    }}
                    onClick={() => {
                      onPickAction(action.id, action.dayGroup);
                      onClose();
                    }}
                  >
                    切到此动作
                  </button>
                </div>

                {hasData && entry ? (
                  <div style={{ marginTop: 5, display: 'flex', flexDirection: 'column', gap: 4 }}>
                    <div
                      className="tabular"
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        fontSize: 11,
                        color: 'var(--ash)'
                      }}
                    >
                      <span>
                        上次：<strong style={{ color: 'var(--bone)' }}>{fmtWeight(entry.lastWeight, action.weightMode)} × {entry.lastReps}</strong>
                      </span>
                      <span>
                        最高估算 1RM：<strong style={{ color: 'var(--bronze)' }}>{entry.bestE1RM}kg</strong>
                      </span>
                    </div>

                    {topWeights.length > 0 && (
                      <div className="detail-live-strip tabular">
                        {topWeights.map((tw) => (
                          <span key={tw.w} className="detail-pill">
                            {fmtWeight(tw.w, action.weightMode)}×{tw.r}
                          </span>
                        ))}
                      </div>
                    )}

                    {/* 近 8 组容量迷你柱状趋势 */}
                    <div className="history-bars" aria-label="近期容量趋势">
                      {vols.map((v, idx) => (
                        <div
                          key={idx}
                          className={`history-bar ${idx === vols.length - 1 ? 'latest' : ''}`}
                          style={{ height: `${Math.max(18, Math.round((v / maxVol) * 100))}%` }}
                          title={`容量 ${v}`}
                        />
                      ))}
                    </div>
                  </div>
                ) : (
                  <div style={{ fontSize: 11, color: 'var(--ash)', marginTop: 3 }}>
                    暂无记录，打出第 1 组后自动建立个人基准
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <button className="btn" onClick={onClose}>
          关闭记录本
        </button>
      </div>
    </div>
  );
};
