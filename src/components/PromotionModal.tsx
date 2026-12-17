import React from 'react';
import { PROMOTIONS_MAP, UNITS_MAP, UNIT_PROMOTIONS } from '../data/units';
import { GameState, PromotionId } from '../types/game';
import { PixelSprite } from './PixelSprite';

interface PromotionModalProps {
  state: GameState;
  onPromote: (slotIndex: number, promotionId: PromotionId) => void;
}

export const PromotionModal: React.FC<PromotionModalProps> = ({
  state,
  onPromote
}) => {
  const slotIdx = state.pendingPromotionSlot;
  if (slotIdx === null) return null;
  const unit = state.army[slotIdx];
  if (!unit) return null;

  const unitDef = UNITS_MAP[unit.unitId];
  const branchIds = UNIT_PROMOTIONS[unit.unitId];

  return (
    <div className="modal-backdrop">
      <div className="modal-sheet">
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            fontWeight: 900,
            fontSize: 18,
            color: '#facc15'
          }}
        >
          <PixelSprite spriteId={unit.unitId} size={34} promoted />
          <span>
            {unitDef.name} 已达 Lv{unit.level}！选择史诗转职分支
          </span>
        </div>
        <div style={{ fontSize: 12, color: '#cbd5e1' }}>
          第 {slotIdx + 1} 席位主力迎来质变突破，选择其中一条终极形态（同步录入图鉴）：
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {branchIds.map((pId) => {
            const p = PROMOTIONS_MAP[pId];
            return (
              <button
                key={p.id}
                className="btn"
                style={{
                  textAlign: 'left',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 4,
                  borderColor: '#f59e0b',
                  background: 'linear-gradient(135deg, #271b12 0%, #151824 100%)'
                }}
                onClick={() => onPromote(slotIdx, p.id)}
              >
                <span style={{ fontSize: 16, color: '#fde047' }}>
                  {p.icon} {p.name}
                </span>
                <span style={{ fontSize: 12, color: '#e2e8f0', fontWeight: 500 }}>
                  {p.desc}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
