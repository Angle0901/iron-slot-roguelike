import React from 'react';
import { FACTION_BLESSINGS } from '../data/actions';
import { ASCENSION_LEVELS, getAscensionConfig } from '../data/ascension';
import { STARTER_SQUADS, StarterSquadDef } from '../data/units';
import { GameState, TrainingPart } from '../types/game';
import { PixelSprite } from './PixelSprite';

interface SetupActBannerProps {
  state: GameState;
  unlockedAscension: number;
  onSelectAscension: (asc: number) => void;
  onSelectPart: (part: TrainingPart) => void;
  onPickStarter: (squadId: StarterSquadDef['id']) => void;
}

const PARTS: { id: TrainingPart; title: string }[] = [
  { id: 'chest', title: '胸日' },
  { id: 'back', title: '背日' },
  { id: 'shoulder', title: '肩日' }
];

export const SetupActBanner: React.FC<SetupActBannerProps> = ({
  state,
  unlockedAscension,
  onSelectAscension,
  onSelectPart,
  onPickStarter
}) => {
  const ascCfg = getAscensionConfig(state.ascension);
  const canPickAscension =
    state.act === 1 && state.waveIndex === 0 && !state.starterPicked;

  if (!state.todayPart) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {canPickAscension && unlockedAscension > 0 && (
          <div className="box" style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <div style={{ fontWeight: 800, fontSize: 13, color: '#fb923c' }}>
              🔥 选择挑战进阶难度（已解锁至 A{unlockedAscension}）
            </div>
            <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
              {ASCENSION_LEVELS.filter((a) => a.level <= unlockedAscension).map(
                (a) => (
                  <button
                    key={a.level}
                    className={`pill-btn ${
                      state.ascension === a.level ? 'active' : ''
                    }`}
                    onClick={() => onSelectAscension(a.level)}
                  >
                    A{a.level}
                  </button>
                )
              )}
            </div>
            <div style={{ fontSize: 11, color: '#cbd5e1' }}>
              {ascCfg.name}：{ascCfg.desc}
            </div>
          </div>
        )}

        <div className="box" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div style={{ fontWeight: 800, fontSize: 15 }}>
            选择第 {state.act} 幕训练部位（可自由穿插手臂）
          </div>
          <div style={{ fontSize: 12, color: '#94a3b8' }}>
            不卡星期顺序；已练部位会提供阵营滚轴与小丑牌倾向，随时开练随时进战场！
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
                    background: done ? '#0e131e' : '#182032'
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
      </div>
    );
  }

  if (state.act === 1 && !state.starterPicked) {
    return (
      <div className="box" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        <div style={{ fontWeight: 800, fontSize: 15, color: '#facc15' }}>
          选择开局初始小队（白送 2 名 Lv1 兵，1~2 组即可开战！）
        </div>
        <div style={{ fontSize: 12, color: '#94a3b8' }}>
          每关最多 {state.waveSpinLimit} 次拉杆配额，提前开战省下的每 1 杆额外奖 +5💰 速通利息！
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
          {STARTER_SQUADS.map((sq) => (
            <button
              key={sq.id}
              className="btn"
              style={{
                textAlign: 'left',
                display: 'flex',
                flexDirection: 'column',
                gap: 4,
                borderColor: '#38bdf8'
              }}
              onClick={() => onPickStarter(sq.id)}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: 15 }}>{sq.name}</span>
                <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                  <PixelSprite spriteId={sq.units[0]} size={24} />
                  <span style={{ fontSize: 12, color: '#94a3b8' }}>+</span>
                  <PixelSprite spriteId={sq.units[1]} size={24} />
                </span>
              </div>
              <span style={{ fontSize: 12, color: '#cbd5e1', fontWeight: 500 }}>
                {sq.desc}
              </span>
            </button>
          ))}
        </div>
      </div>
    );
  }

  return null;
};
