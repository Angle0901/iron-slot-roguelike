import React from 'react';
import { UNIT_ART_MAP } from '../assets/artAssets';
import { PROMOTIONS_MAP, UNITS_MAP, UNIT_PROMOTIONS } from '../data/units';
import { GameState, PromotionId } from '../types/game';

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
            gap: 10,
            fontWeight: 900,
            fontSize: 17,
            color: 'var(--bronze)'
          }}
        >
          <img
            className="promo-unit-img"
            src={UNIT_ART_MAP[unit.unitId]}
            alt={unitDef.name}
            draggable={false}
          />
          <span>
            {unitDef.name} 已达 Lv{unit.level}！选择史诗转职分支
          </span>
        </div>
        <div style={{ fontSize: 12, color: 'var(--ash)' }}>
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
                  borderColor: 'var(--bronze)',
                  background: 'linear-gradient(135deg, #1b1612 0%, #0f1116 100%)'
                }}
                onClick={() => onPromote(slotIdx, p.id)}
              >
                <span style={{ fontSize: 16, color: 'var(--bronze)' }}>
                  {p.icon} {p.name}
                </span>
                <span style={{ fontSize: 12, color: 'var(--bone)', fontWeight: 500, opacity: 0.9 }}>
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
