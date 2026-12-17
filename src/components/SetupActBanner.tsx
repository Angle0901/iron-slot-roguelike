import React from 'react';
import { FACTION_BLESSINGS } from '../data/actions';
import { GameState, TrainingPart } from '../types/game';

interface SetupActBannerProps {
  state: GameState;
  onSelectPart: (part: TrainingPart) => void;
}

const PARTS: { id: TrainingPart; title: string }[] = [
  { id: 'chest', title: '胸日' },
  { id: 'back', title: '背日' },
  { id: 'shoulder', title: '肩日' }
];

export const SetupActBanner: React.FC<SetupActBannerProps> = ({
  state,
  onSelectPart
}) => {
  return (
    <div className="box" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      <div style={{ fontWeight: 800, fontSize: 15 }}>
        选择第 {state.act} 幕训练部位（可自由穿插手臂）
      </div>
      <div style={{ fontSize: 12, color: '#9ca3af' }}>
        不卡星期顺序；已练部位会给本幕提供阵营滚轴与小丑牌倾向，练完即推穿本幕！
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 6 }}>
        {PARTS.map((p) => {
          const done = state.completedParts.includes(p.id);
          const b = FACTION_BLESSINGS[p.id];
          return (
            <button
              key={p.id}
              className="btn"
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: 4,
                padding: '10px 6px',
                borderColor: done ? '#475569' : '#eab308',
                background: done ? '#141821' : '#242a36'
              }}
              onClick={() => onSelectPart(p.id)}
            >
              <span style={{ fontSize: 15 }}>
                {p.title} {done ? '✓已练' : ''}
              </span>
              <span style={{ fontSize: 11, color: '#facc15' }}>{b.name}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
