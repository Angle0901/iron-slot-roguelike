import React, { useEffect, useMemo, useState } from 'react';
import { ACTIONS_MAP, getCoreActionsByPart } from '../data/actions';
import { ECONOMY_CONFIG } from '../data/reels';
import { StarterSquadDef } from '../data/units';
import { previewWorkoutSet } from '../engine/workout';
import { GameState, TrainingPart } from '../types/game';
import { SetupActBanner } from './SetupActBanner';
import { WorkoutHistoryModal } from './WorkoutHistoryModal';

interface WorkoutTabProps {
  state: GameState;
  unlockedAscension: number;
  onSelectAscension: (asc: number) => void;
  onSelectPart: (part: TrainingPart) => void;
  onPickStarter: (squadId: StarterSquadDef['id']) => void;
  onSelectAction: (actionId: string) => void;
  onSwitchSubstitute: (baseActionId: string, subActionId: string) => void;
  onSetRestDuration: (sec: 60 | 90 | 120) => void;
  onExtendRest: (deltaSec: number) => void;
  onClearRest: () => void;
  onLogSet: (
    actionId: string,
    weight: number,
    reps: number,
    isSubstitute: boolean
  ) => void;
}

const CATEGORY_TAG: Record<string, { label: string; color: string }> = {
  compound: { label: '复合·高军费/+5主力EXP', color: 'var(--bronze)' },
  machine: { label: '器械·双倍拉杆', color: 'var(--sage-hi)' },
  isolation: { label: '孤立·+1微移/2组送券', color: 'var(--iron-blue-hi)' }
};

export const WorkoutTab: React.FC<WorkoutTabProps> = ({
  state,
  unlockedAscension,
  onSelectAscension,
  onSelectPart,
  onPickStarter,
  onSelectAction,
  onSwitchSubstitute,
  onSetRestDuration,
  onExtendRest,
  onClearRest,
  onLogSet
}) => {
  const [includeArms, setIncludeArms] = useState(true);
  const [showSubDrawer, setShowSubDrawer] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [showLogbookModal, setShowLogbookModal] = useState(false);
  const [editingWeight, setEditingWeight] = useState(false);
  const [weightInput, setWeightInput] = useState('');
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    if (!state.restEndsAt) return;
    setNowMs(Date.now());
    const id = window.setInterval(() => setNowMs(Date.now()), 250);
    return () => window.clearInterval(id);
  }, [state.restEndsAt]);

  const part: TrainingPart = state.todayPart ?? 'chest';
  const coreActions = useMemo(
    () => getCoreActionsByPart(part, includeArms),
    [part, includeArms]
  );

  // 当前核心动作或被切换成的平替动作
  const baseActionId = ACTIONS_MAP[state.selectedActionId]
    ? state.selectedActionId
    : coreActions[0].id;
  const activeActionId = state.activeSubstituteFor[baseActionId] ?? baseActionId;
  const action = ACTIONS_MAP[activeActionId] ?? ACTIONS_MAP[coreActions[0].id];
  const isSubstitute = Boolean(state.activeSubstituteFor[baseActionId]);

  const historyEntry = state.workoutHistory[action.id];
  const [weight, setWeight] = useState<number>(
    historyEntry?.lastWeight ?? action.defaultWeight
  );
  const [reps, setReps] = useState<number>(
    historyEntry?.lastReps ?? action.defaultReps
  );

  // 切换动作时自动继承该动作上次重量 × 次数
  useEffect(() => {
    const entry = state.workoutHistory[action.id];
    setWeight(entry?.lastWeight ?? action.defaultWeight);
    setReps(entry?.lastReps ?? action.defaultReps);
  }, [action.id, action.defaultWeight, action.defaultReps, state.workoutHistory]);

  const preview = useMemo(
    () => previewWorkoutSet(state, action.id, weight, reps, isSubstitute),
    [state, action.id, weight, reps, isSubstitute]
  );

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

  const baseAction = ACTIONS_MAP[baseActionId] ?? action;
  const catInfo = CATEGORY_TAG[action.category];

  const adjustWeight = (delta: number) => {
    setWeight((prev) => {
      const next = Math.round((prev + delta) * 10) / 10;
      if (action.weightMode === 'bodyweight_plus') {
        return Math.max(-45, next);
      }
      return Math.max(1, next);
    });
  };

  const adjustReps = (delta: number) => {
    setReps((prev) => Math.max(1, prev + delta));
  };

  const formatWeightText = () => {
    if (action.weightMode === 'bodyweight_plus') {
      if (weight === 0) return '自重 (+0kg)';
      return weight > 0 ? `负重 +${weight} kg` : `助力 ${weight} kg`;
    }
    return `${weight} kg`;
  };

  const setsDoneForAction = (actId: string) =>
    state.todaySets.filter((s) => s.actionId === actId).length;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      {/* 顶部横向动作胶囊 + 手臂穿插 */}
      <div className="action-pills">
        {coreActions.map((a) => {
          const mappedId = state.activeSubstituteFor[a.id] ?? a.id;
          const count = setsDoneForAction(mappedId) + setsDoneForAction(a.id);
          const selected = baseActionId === a.id;
          return (
            <button
              key={a.id}
              className={`pill-btn ${selected ? 'active' : ''}`}
              onClick={() => onSelectAction(a.id)}
            >
              {state.activeSubstituteFor[a.id] ? '🔄' : ''}
              {ACTIONS_MAP[mappedId]?.name ?? a.name}
              {count > 0 ? ` ✓${count}` : ''}
            </button>
          );
        })}
        <button
          className={`pill-btn arm-toggle ${includeArms ? 'active' : ''}`}
          onClick={() => setIncludeArms((v) => !v)}
        >
          {includeArms ? '✓含手臂' : '+穿插手臂'}
        </button>
      </div>

      {/* 中央单手调参卡 */}
      <div className="box" style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 6
          }}
        >
          <div style={{ fontWeight: 800, fontSize: 16 }}>
            {isSubstitute ? '🔄 ' : ''}
            {action.name}
          </div>
          <span
            style={{
              fontSize: 11,
              fontWeight: 700,
              color: catInfo.color,
              border: `1px solid ${catInfo.color}`,
              borderRadius: 4,
              padding: '2px 5px',
              whiteSpace: 'nowrap'
            }}
          >
            {catInfo.label}
          </span>
        </div>

        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            fontSize: 12,
            color: preview.isPR ? 'var(--bronze)' : 'var(--ash)'
          }}
        >
          <span>{preview.nextPrHint}</span>
          <span className="tabular">
            倍率 {preview.perfMult}x · 本趟 {state.actStats.setsLogged}/
            {ECONOMY_CONFIG.softCapSets}组
          </span>
        </div>

        {/* 重量微调：2.5kg / 5kg 双档 + 点击直输 */}
        <div className="stepper-row-5">
          <button
            className="step-btn sub-step"
            onClick={() => adjustWeight(-5)}
          >
            -5
          </button>
          <button
            className="step-btn"
            onClick={() => adjustWeight(-2.5)}
          >
            -2.5
          </button>
          {editingWeight ? (
            <input
              type="number"
              step="0.5"
              autoFocus
              value={weightInput}
              onChange={(e) => setWeightInput(e.target.value)}
              onBlur={() => {
                const parsed = parseFloat(weightInput);
                if (!Number.isNaN(parsed)) {
                  setWeight(
                    action.weightMode === 'bodyweight_plus'
                      ? Math.max(-45, parsed)
                      : Math.max(1, parsed)
                  );
                }
                setEditingWeight(false);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  (e.target as HTMLInputElement).blur();
                }
              }}
              style={{
                width: '100%',
                height: 46,
                textAlign: 'center',
                fontSize: 20,
                fontWeight: 800,
                background: 'var(--bg)',
                color: 'var(--bronze)',
                border: '2px solid var(--bronze)',
                borderRadius: 4
              }}
            />
          ) : (
            <div
              className="step-val tabular"
              onClick={() => {
                setWeightInput(String(weight));
                setEditingWeight(true);
              }}
              title="点此直接输入重量"
            >
              {formatWeightText()}
            </div>
          )}
          <button
            className="step-btn"
            onClick={() => adjustWeight(2.5)}
          >
            +2.5
          </button>
          <button
            className="step-btn sub-step"
            onClick={() => adjustWeight(5)}
          >
            +5
          </button>
        </div>

        {/* 次数微调 */}
        <div className="stepper-row">
          <button className="step-btn" onClick={() => adjustReps(-1)}>
            -1 次
          </button>
          <div className="step-val tabular">{reps} 次</div>
          <button className="step-btn" onClick={() => adjustReps(1)}>
            +1 次
          </button>
        </div>
      </div>

      {/* 底部超大 1 秒记组 + 被占平替 */}
      <div className="workout-cta-row">
        <button
          className="btn sub-btn"
          style={{
            borderColor: isSubstitute ? 'var(--iron-blue-hi)' : 'var(--border-hi)'
          }}
          onClick={() => setShowSubDrawer(true)}
        >
          <span>被占?</span>
          <span style={{ fontSize: 11, color: 'var(--iron-blue-hi)' }}>
            {isSubstitute ? '已换平替' : '换平替+↕️'}
          </span>
        </button>

        <button
          className={`btn big-submit-btn ${
            preview.isPR ? 'btn-primary' : 'btn-green'
          }`}
          onClick={() => onLogSet(action.id, weight, reps, isSubstitute)}
        >
          <span>
            {preview.isPR ? '🔥 破PR打出本组！' : '✅ 打出本组 (1秒)'}
          </span>
          <span className="tabular" style={{ fontSize: 12, opacity: 0.92 }}>
            +{preview.goldEarned}💰 +{preview.spinsEarned}🎰
            {preview.goldSpinsEarned > 0 ? ` +${preview.goldSpinsEarned}金杆` : ''}
            {preview.nudgesEarned > 0 ? ` +${preview.nudgesEarned}↕️` : ''}
            {preview.expEarned > 0 ? ` +${preview.expEarned}EXP` : ''}
            {preview.rerollEarned > 0 ? ` +1刷店券` : ''}
          </span>
        </button>
      </div>

      {/* 软递减或平替提示 */}
      {preview.isSoftCapped && (
        <div style={{ fontSize: 11, color: 'var(--crimson-hi)', textAlign: 'center' }}>
          已满 20 组标准量，加练军费/拉杆按 50% 软递减（PR 与微移仍正常触发）
        </div>
      )}

      {/* 组间歇倒计时快捷控制条（1:00 / 1:30 / 2:00） */}
      <div
        className="box"
        style={{
          padding: '7px 9px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 6
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
          <span style={{ fontSize: 11, color: 'var(--ash)', fontWeight: 700 }}>
            ⏳ 组间歇
          </span>
          {([60, 90, 120] as const).map((sec) => (
            <button
              key={sec}
              className={`pill-btn ${state.restDurationSec === sec ? 'active' : ''}`}
              style={{ padding: '4px 7px', fontSize: 11 }}
              onClick={() => onSetRestDuration(sec)}
            >
              {sec === 60 ? '1:00' : sec === 90 ? '1:30' : '2:00'}
            </button>
          ))}
        </div>
        <div className="tabular" style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
          {state.restEndsAt !== null ? (
            <>
              <span
                style={{
                  fontSize: 14,
                  fontWeight: 900,
                  color:
                    state.restEndsAt <= nowMs
                      ? 'var(--sage-hi)'
                      : state.restEndsAt - nowMs <= 10000
                        ? 'var(--crimson-hi)'
                        : 'var(--iron-blue-hi)'
                }}
              >
                {(() => {
                  const s = Math.max(0, Math.ceil((state.restEndsAt - nowMs) / 1000));
                  return s === 0
                    ? '开组!'
                    : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
                })()}
              </span>
              <button
                className="icon-btn"
                style={{ fontSize: 11, padding: '3px 6px' }}
                onClick={() => onExtendRest(15)}
              >
                +15s
              </button>
              <button
                className="icon-btn"
                style={{ fontSize: 11, padding: '3px 6px', color: 'var(--ash)' }}
                onClick={onClearRest}
              >
                重置
              </button>
            </>
          ) : (
            <span style={{ fontSize: 11, color: 'var(--ash)' }}>
              打出自动倒计时
            </span>
          )}
        </div>
      </div>

      {/* 今日已录组折叠列表 + 训练记录本入口 */}
      <div className="box" style={{ padding: '7px 10px' }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 8
          }}
        >
          <button
            style={{
              flex: 1,
              background: 'none',
              border: 'none',
              color: 'var(--bone)',
              display: 'flex',
              justifyContent: 'space-between',
              fontSize: 13,
              fontWeight: 700,
              cursor: 'pointer',
              padding: 0
            }}
            onClick={() => setShowHistory((v) => !v)}
          >
            <span>今日已录 {state.todaySets.length} 组</span>
            <span>{showHistory ? '收起 ▲' : '展开 ▼'}</span>
          </button>
          <button
            type="button"
            className="icon-btn"
            style={{
              fontSize: 11,
              padding: '3px 7px',
              color: 'var(--bronze)',
              borderColor: 'var(--bronze)',
              flexShrink: 0
            }}
            onClick={() => setShowLogbookModal(true)}
          >
            📓 训练记录本
          </button>
        </div>
        {showHistory && (
          <div
            style={{
              marginTop: 8,
              display: 'flex',
              flexDirection: 'column',
              gap: 4
            }}
          >
            {state.todaySets.length === 0 ? (
              <div style={{ fontSize: 12, color: '#6b7280' }}>
                还没有记录，做完第 1 组点上方绿色按钮即可。
              </div>
            ) : (
              state.todaySets.map((s) => (
                <div
                  key={s.id}
                  className="tabular"
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    fontSize: 12,
                    borderBottom: '1px solid #262c38',
                    paddingBottom: 3
                  }}
                >
                  <span>
                    {s.isPR ? '🔥' : ''}
                    {s.isSubstitute ? '🔄' : ''}
                    {s.actionName}
                  </span>
                  <span style={{ color: '#9ca3af' }}>
                    {s.weight}kg × {s.reps} (+{s.goldEarned}💰)
                  </span>
                </div>
              ))
            )}
          </div>
        )}
      </div>

      {/* 器械被占平替底抽屉 */}
      {showSubDrawer && (
        <div
          className="modal-backdrop"
          onClick={() => setShowSubDrawer(false)}
        >
          <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
            <div style={{ fontWeight: 800, fontSize: 16 }}>
              ❓ 器械被占 · 秒切同肌群平替
            </div>
            <div style={{ fontSize: 12, color: '#9ca3af' }}>
              平替并完成首组，额外奖励 +1↕️微移 +5💰（每趟最多 3 次，当前{' '}
              {state.actStats.substitutesUsed}/3）
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {baseAction.substitutes.map((subId) => {
                const sub = ACTIONS_MAP[subId];
                if (!sub) return null;
                return (
                  <button
                    key={sub.id}
                    className="btn"
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center'
                    }}
                    onClick={() => {
                      onSwitchSubstitute(baseActionId, sub.id);
                      setShowSubDrawer(false);
                    }}
                  >
                    <span>🔄 {sub.name}</span>
                    <span style={{ fontSize: 11, color: 'var(--iron-blue-hi)' }}>
                      {CATEGORY_TAG[sub.category].label.split('·')[0]}
                    </span>
                  </button>
                );
              })}
              {isSubstitute && (
                <button
                  className="btn"
                  style={{ borderColor: '#6b7280', color: '#9ca3af' }}
                  onClick={() => {
                    onSwitchSubstitute(baseActionId, '');
                    setShowSubDrawer(false);
                  }}
                >
                  切回原动作：{baseAction.name}
                </button>
              )}
              <button
                className="btn btn-danger"
                onClick={() => setShowSubDrawer(false)}
              >
                取消
              </button>
            </div>
          </div>
        </div>
      )}
      {showLogbookModal && (
        <WorkoutHistoryModal
          state={state}
          onClose={() => setShowLogbookModal(false)}
          onPickAction={(actionId, dayGroup) => {
            if (dayGroup === 'arm') {
              setIncludeArms(true);
            }
            onSelectAction(actionId);
          }}
        />
      )}
    </div>
  );
};
