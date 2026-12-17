import React from 'react';
import { RELICS_MAP } from '../data/relics';
import { GameState, RelicId } from '../types/game';

interface RelicModalProps {
  state: GameState;
  onSelectRelic: (id: RelicId) => void;
  onNewExpedition: () => void;
}

export const RelicModal: React.FC<RelicModalProps> = ({
  state,
  onSelectRelic,
  onNewExpedition
}) => {
  if (!state.actCleared) return null;

  if (state.runVictory) {
    return (
      <div className="modal-backdrop">
        <div className="modal-sheet">
          <div style={{ fontWeight: 900, fontSize: 20, color: 'var(--bronze)' }}>
            🏆 三幕大远征通关！
          </div>
          <div style={{ fontSize: 13, color: '#d1d5db' }}>
            你带队砸穿了「终极巨像·奥林匹斯铁砧」！
          </div>
          <div className="box tabular" style={{ fontSize: 13, lineHeight: 1.7 }}>
            <div>总练组数：{state.runStats.totalSetsLogged} 组</div>
            <div>最高单击伤害：{state.runStats.maxSingleHit.toLocaleString()}</div>
            <div>真实破 PR 项数：{state.runStats.prActionIds.length} 项</div>
            <div>消耗微移：{state.runStats.totalNudgesUsed} 次</div>
          </div>
          <div style={{ fontSize: 12, color: '#9ca3af' }}>
            开启新远征会重置棋盘与关卡，但永久保留你的真实健身重量历史与 PR 基准。
          </div>
          <button className="btn btn-primary" onClick={onNewExpedition}>
            🔥 开启新一轮三幕远征
          </button>
        </div>
      </div>
    );
  }

  const choices = state.pendingRelicChoices ?? [];
  return (
    <div className="modal-backdrop">
      <div className="modal-sheet">
        <div style={{ fontWeight: 900, fontSize: 18, color: 'var(--bronze)' }}>
          🧰 第 {state.act} 幕 Boss 宝箱（3 选 1 遗物）
        </div>
        <div style={{ fontSize: 12, color: 'var(--ash)' }}>
          选定遗物后将完整继承军团、小丑牌与资源，开启第 {state.act + 1} 幕！
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {choices.map((rId) => {
            const relic = RELICS_MAP[rId];
            if (!relic) return null;
            return (
              <button
                key={rId}
                className="btn"
                style={{
                  textAlign: 'left',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 3,
                  borderColor: 'var(--bronze)'
                }}
                onClick={() => onSelectRelic(rId)}
              >
                <span style={{ fontSize: 15 }}>
                  {relic.icon} {relic.name}
                </span>
                <span style={{ fontSize: 12, color: '#d1d5db', fontWeight: 500 }}>
                  {relic.desc}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
