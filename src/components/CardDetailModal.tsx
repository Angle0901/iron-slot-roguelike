import React from 'react';
import { UNIT_ART_MAP } from '../assets/artAssets';
import { JOKER_RARITY_LABELS } from '../data/jokers';
import { MAX_IMPRINTS_PER_UNIT } from '../data/units';
import { inspectArmyUnit, inspectJokerCard } from '../engine/inspect';
import { CombatSession, GameState } from '../types/game';

export type InspectTarget =
  | { type: 'unit'; slotIndex: number }
  | { type: 'joker'; jokerIndex: number };

interface CardDetailModalProps {
  target: InspectTarget | null;
  state: GameState;
  combat: CombatSession | null;
  canSwapArmy: boolean;
  canDevourArmy: boolean;
  onClose: () => void;
  onStartSwapUnit: (slotIndex: number) => void;
  onStartDevourUnit: (slotIndex: number) => void;
  onSellUnit: (slotIndex: number) => void;
  onStartSwapJoker: (jokerIndex: number) => void;
  onSellJoker: (uid: string) => void;
}

export const CardDetailModal: React.FC<CardDetailModalProps> = ({
  target,
  state,
  combat,
  canSwapArmy,
  canDevourArmy,
  onClose,
  onStartSwapUnit,
  onStartDevourUnit,
  onSellUnit,
  onStartSwapJoker,
  onSellJoker
}) => {
  if (!target) return null;

  if (target.type === 'unit') {
    const info = inspectArmyUnit(state, target.slotIndex, combat);
    if (!info) return null;

    const expPct = info.promo
      ? 100
      : Math.min(100, Math.round((info.exp / Math.max(1, info.expToNext)) * 100));

    return (
      <div className="modal-backdrop" onClick={onClose}>
        <div
          className="modal-sheet detail-sheet"
          onClick={(e) => e.stopPropagation()}
        >
          {/* 顶部人物档案头 */}
          <div className="detail-header">
            <div className={`detail-portrait ${info.promo ? 'promoted' : ''}`}>
              <img
                src={UNIT_ART_MAP[info.unit.unitId]}
                alt={info.def.name}
                draggable={false}
              />
            </div>
            <div className="detail-meta">
              <div className="detail-title-row">
                <span className="detail-title">
                  {info.promo ? info.promo.name : info.def.name}
                </span>
                <span style={{ display: 'flex', alignItems: 'center', gap: 5, flexShrink: 0 }}>
                  <span className="detail-seat-tag tabular">
                    第 {info.slotIndex + 1} 席
                  </span>
                  <button
                    type="button"
                    className="detail-close-x"
                    onClick={onClose}
                    aria-label="关闭档案"
                  >
                    ✕
                  </button>
                </span>
              </div>
              <div className="detail-epitaph">{info.epitaph}</div>
              <div className="detail-lv-row tabular">
                <span style={{ color: info.promo ? 'var(--bronze)' : 'var(--bone)', fontWeight: 800 }}>
                  {info.promo ? `★ ${info.def.name} · Lv${info.unit.level}` : `Lv${info.unit.level}`}
                  {info.unit.devourCount > 0 ? ` · 吞噬 ${info.unit.devourCount}` : ''}
                </span>
                {!info.promo && (
                  <span style={{ color: 'var(--ash)' }}>
                    EXP {info.exp}/{info.expToNext}
                  </span>
                )}
              </div>
              <div className="detail-exp-track">
                <div
                  className={`detail-exp-fill ${info.promo ? 'promoted' : ''}`}
                  style={{ width: `${expPct}%` }}
                />
              </div>
            </div>
          </div>

          {/* 4 格实时在阵属性面板 */}
          <div className="detail-stats-grid tabular">
            <div className="detail-stat-cell">
              <span className="detail-stat-label">筹码</span>
              <span className="detail-stat-val" style={{ color: 'var(--iron-blue-hi)' }}>
                {info.chips}
              </span>
            </div>
            <div className="detail-stat-cell">
              <span className="detail-stat-label">护盾</span>
              <span className="detail-stat-val" style={{ color: 'var(--sage-hi)' }}>
                {info.shield}
              </span>
            </div>
            <div className="detail-stat-cell">
              <span className="detail-stat-label">+倍率</span>
              <span className="detail-stat-val" style={{ color: 'var(--bronze)' }}>
                +{info.addMult}
              </span>
            </div>
            <div className="detail-stat-cell">
              <span className="detail-stat-label">×倍率</span>
              <span className="detail-stat-val" style={{ color: 'var(--crimson-hi)' }}>
                ×{info.extraXMult}
              </span>
            </div>
          </div>

          {(info.triggerTimes > 1 || info.synergyNotes.length > 0) && (
            <div className="detail-live-strip tabular">
              {info.triggerTimes > 1 && (
                <span className="detail-pill accent">×{info.triggerTimes} 次触发</span>
              )}
              {info.synergyNotes.map((note, idx) => (
                <span key={idx} className="detail-pill">
                  {note}
                </span>
              ))}
            </div>
          )}

          {/* 兵种特质 & 转职分支 */}
          <div className="box detail-section">
            <div className="detail-section-title">兵种特质</div>
            <div className="detail-desc">{info.def.shortDesc}</div>
            {info.promo ? (
              <div className="detail-promo-active">
                <div style={{ fontWeight: 800, color: 'var(--bronze)', fontSize: 12 }}>
                  {info.promo.icon} 已转职：{info.promo.name}
                </div>
                <div className="detail-desc" style={{ marginTop: 2 }}>
                  {info.promo.desc}
                </div>
                {info.promoStory && (
                  <div className="detail-promo-lore">{info.promoStory}</div>
                )}
              </div>
            ) : (
              <div className="detail-promo-preview">
                <div style={{ fontSize: 11, color: 'var(--ash)', marginBottom: 3 }}>
                  Lv5 可选转职分支：
                </div>
                {info.upcomingPromotions.map((p) => (
                  <div key={p.id} style={{ fontSize: 11, color: 'var(--bone)', opacity: 0.85, lineHeight: 1.45 }}>
                    <span style={{ color: 'var(--bronze)' }}>{p.icon} {p.name}</span>：{p.desc}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* 吞噬印记（3 槽） */}
          <div className="box detail-section">
            <div className="detail-section-title tabular">
              吞噬烙印（{info.imprints.length}/{MAX_IMPRINTS_PER_UNIT} · 累计吞噬 {info.unit.devourCount} 层）
            </div>
            <div className="detail-imprint-grid">
              {Array.from({ length: MAX_IMPRINTS_PER_UNIT }).map((_, idx) => {
                const imp = info.imprints[idx];
                return (
                  <div
                    key={idx}
                    className={`detail-imprint-slot ${imp ? 'filled' : ''}`}
                  >
                    {imp ? (
                      <>
                        <div style={{ fontSize: 12, fontWeight: 800, color: 'var(--bone)' }}>
                          {imp.icon} {imp.name}
                        </div>
                        <div style={{ fontSize: 10, color: 'var(--ash)', marginTop: 2 }}>
                          {imp.desc}
                        </div>
                      </>
                    ) : (
                      <span style={{ fontSize: 11, color: 'var(--ash)' }}>空烙印槽</span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* 暗黑铁馆人物志 */}
          <div className="detail-lore-box">
            <div className="detail-lore-label">铁馆档案</div>
            <p className="detail-lore-text">{info.story}</p>
          </div>

          {/* 底部操作栏 */}
          <div className="detail-actions">
            {!combat && (
              <>
                {canSwapArmy && (
                  <button
                    className="btn btn-blue"
                    style={{ padding: '7px 8px', fontSize: 12 }}
                    onClick={() => {
                      onClose();
                      onStartSwapUnit(info.slotIndex);
                    }}
                  >
                    ⇄ 换位
                  </button>
                )}
                {canDevourArmy && (
                  <button
                    className="btn btn-danger"
                    style={{ padding: '7px 8px', fontSize: 12 }}
                    onClick={() => {
                      onClose();
                      onStartDevourUnit(info.slotIndex);
                    }}
                  >
                    🍖 喂给队友
                  </button>
                )}
                <button
                  className="btn"
                  style={{ padding: '7px 8px', fontSize: 12, color: 'var(--bronze)' }}
                  onClick={() => {
                    onSellUnit(info.slotIndex);
                    onClose();
                  }}
                >
                  💰 卖 +{info.sellGold}
                </button>
              </>
            )}
            <button
              className="btn"
              style={{ padding: '7px 12px', fontSize: 12 }}
              onClick={onClose}
            >
              关闭
            </button>
          </div>
        </div>
      </div>
    );
  }

  // 小丑牌详情视图
  const jInfo = inspectJokerCard(state, target.jokerIndex, combat);
  if (!jInfo) return null;

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="modal-sheet detail-sheet"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="detail-header">
          <div className={`detail-tarot-badge rarity-${jInfo.def.rarity}`}>
            <span style={{ fontSize: 34 }}>{jInfo.isLocked ? '🔒' : jInfo.def.icon}</span>
            <span className="tabular" style={{ fontSize: 10, color: 'var(--ash)' }}>
              {jInfo.def.id}
            </span>
          </div>
          <div className="detail-meta">
            <div className="detail-title-row">
              <span className="detail-title">{jInfo.def.name}</span>
              <span style={{ display: 'flex', alignItems: 'center', gap: 5, flexShrink: 0 }}>
                <span className="detail-seat-tag tabular">
                  第 {jInfo.jokerIndex + 1} 槽
                </span>
                <button
                  type="button"
                  className="detail-close-x"
                  onClick={onClose}
                  aria-label="关闭档案"
                >
                  ✕
                </button>
              </span>
            </div>
            <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap', marginTop: 2 }}>
              <span className={`detail-pill rarity-tag-${jInfo.def.rarity}`}>
                {JOKER_RARITY_LABELS[jInfo.def.rarity]}
              </span>
              <span className="detail-pill">{jInfo.archetypeLabel}</span>
              <span className="detail-pill tabular">原价 {jInfo.def.cost}💰</span>
            </div>
            {jInfo.inst.stacks > 0 && (
              <div className="tabular" style={{ fontSize: 11, color: 'var(--bronze)', marginTop: 4, fontWeight: 700 }}>
                永久成长层数：{jInfo.inst.stacks}
              </div>
            )}
          </div>
        </div>

        {/* 实时生效状态 */}
        <div
          className={`detail-live-panel tabular ${
            jInfo.isLocked ? 'locked' : jInfo.isHighlight ? 'highlight' : ''
          }`}
        >
          <div style={{ fontSize: 11, color: 'var(--ash)', marginBottom: 2 }}>
            {jInfo.isLocked ? '当前状态（受 Boss 干扰）' : '实时生效状态'}
          </div>
          {jInfo.isLocked ? (
            <div style={{ fontSize: 13, fontWeight: 800, color: 'var(--crimson-hi)' }}>
              🔒 本回合已被 Boss 封印，请调换至右侧避开！
            </div>
          ) : (
            <>
              <div style={{ fontSize: 13, fontWeight: 800, color: jInfo.isHighlight ? 'var(--bronze)' : 'var(--bone)' }}>
                {jInfo.liveDetail}
              </div>
              {jInfo.liveDeltaSummary && (
                <div style={{ fontSize: 12, color: 'var(--crimson-hi)', fontWeight: 800, marginTop: 3 }}>
                  预计单回合贡献：{jInfo.liveDeltaSummary}
                </div>
              )}
            </>
          )}
          {jInfo.extraNote && (
            <div style={{ fontSize: 11, color: 'var(--iron-blue-hi)', marginTop: 4 }}>
              {jInfo.extraNote}
            </div>
          )}
        </div>

        {/* 完整卡牌效果 */}
        <div className="box detail-section">
          <div className="detail-section-title">卡牌效果</div>
          <div className="detail-desc">{jInfo.def.desc}</div>
        </div>

        {/* 暗黑铁馆器物志 */}
        <div className="detail-lore-box bronze">
          <div className="detail-lore-label">器物志</div>
          <p className="detail-lore-text">{jInfo.story}</p>
        </div>

        {/* 底部操作栏 */}
        <div className="detail-actions">
          {!combat && (
            <>
              {state.jokers.length > 1 && (
                <button
                  className="btn btn-blue"
                  style={{ padding: '7px 10px', fontSize: 12 }}
                  onClick={() => {
                    onClose();
                    onStartSwapJoker(jInfo.jokerIndex);
                  }}
                >
                  ⇄ 换位
                </button>
              )}
              <button
                className="btn"
                style={{ padding: '7px 10px', fontSize: 12, color: 'var(--bronze)' }}
                onClick={() => {
                  onSellJoker(jInfo.inst.uid);
                  onClose();
                }}
              >
                💰 卖 +{jInfo.sellGold}
              </button>
            </>
          )}
          <button
            className="btn"
            style={{ padding: '7px 12px', fontSize: 12 }}
            onClick={onClose}
          >
            关闭
          </button>
        </div>
      </div>
    </div>
  );
};
