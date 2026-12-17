import React from 'react';
import { JOKERS_MAP, JOKER_RARITY_LABELS } from '../data/jokers';
import { ECONOMY_CONFIG } from '../data/reels';
import { getJokerCost, getMaxJokerSlots } from '../engine/shop';
import { GameState } from '../types/game';

interface ShopModalProps {
  state: GameState;
  onClose: () => void;
  onBuyOffer: (index: number) => void;
  onReroll: () => void;
  onBuySpin: () => void;
  onBuyNudge: () => void;
}

const RARITY_COLOR: Record<string, string> = {
  common: 'var(--ash)',
  rare: 'var(--iron-blue-hi)',
  epic: 'var(--crimson-hi)'
};

export const ShopModal: React.FC<ShopModalProps> = ({
  state,
  onClose,
  onBuyOffer,
  onReroll,
  onBuySpin,
  onBuyNudge
}) => {
  const maxSlots = getMaxJokerSlots(state);
  const full = state.jokers.length >= maxSlots;

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center'
          }}
        >
          <span style={{ fontWeight: 800, fontSize: 16 }}>
            🛒 铁馆商店（小丑槽 {state.jokers.length}/{maxSlots}）
          </span>
          <span className="tabular" style={{ color: 'var(--bronze)', fontWeight: 800 }}>
            💰 {state.gold}
          </span>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          {state.shopOffers.length === 0 ? (
            <div className="box" style={{ fontSize: 13, color: '#9ca3af' }}>
              货架已买空，点击下方刷新换一批。
            </div>
          ) : (
            state.shopOffers.map((jId, idx) => {
              const def = JOKERS_MAP[jId];
              if (!def) return null;
              const price = getJokerCost(def, state.ascension);
              const canBuy = !full && state.gold >= price;
              return (
                <div
                  key={`${jId}-${idx}`}
                  className="box"
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 8,
                    borderColor: RARITY_COLOR[def.rarity]
                  }}
                >
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 800, fontSize: 14 }}>
                      {def.icon} {def.name}{' '}
                      <span
                        style={{
                          fontSize: 11,
                          color: RARITY_COLOR[def.rarity]
                        }}
                      >
                        [{JOKER_RARITY_LABELS[def.rarity]}]
                      </span>
                    </div>
                    <div style={{ fontSize: 12, color: '#cbd5e1', marginTop: 2 }}>
                      {def.desc}
                    </div>
                  </div>
                  <button
                    className="btn btn-primary tabular"
                    disabled={!canBuy}
                    onClick={() => onBuyOffer(idx)}
                  >
                    {full ? '槽满' : `${price}💰`}
                  </button>
                </div>
              );
            })
          )}
        </div>

        {/* 补买拉杆 / 微移 / 刷店 */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr 1fr',
            gap: 6,
            marginTop: 4
          }}
        >
          <button
            className="btn tabular"
            disabled={state.gold < ECONOMY_CONFIG.buySpinCost}
            onClick={onBuySpin}
          >
            +1 🎰拉杆
            <br />
            <span style={{ fontSize: 11, color: 'var(--bronze)' }}>
              {ECONOMY_CONFIG.buySpinCost}💰
            </span>
          </button>
          <button
            className="btn tabular"
            disabled={state.gold < ECONOMY_CONFIG.buyNudgeCost}
            onClick={onBuyNudge}
          >
            +1 ↕️微移
            <br />
            <span style={{ fontSize: 11, color: 'var(--bronze)' }}>
              {ECONOMY_CONFIG.buyNudgeCost}💰
            </span>
          </button>
          <button
            className="btn btn-blue tabular"
            disabled={
              state.freeRerolls <= 0 &&
              state.gold < ECONOMY_CONFIG.shopRerollCost
            }
            onClick={onReroll}
          >
            🔄 刷店
            <br />
            <span style={{ fontSize: 11 }}>
              {state.freeRerolls > 0
                ? `免费券(${state.freeRerolls})`
                : `${ECONOMY_CONFIG.shopRerollCost}💰`}
            </span>
          </button>
        </div>

        <button className="btn" onClick={onClose}>
          关闭商店
        </button>
      </div>
    </div>
  );
};
