import React, { useEffect, useRef, useState } from 'react';
import { UNIT_ART_MAP, getWaveEnemyArt } from '../assets/artAssets';
import { JOKER_RARITY_LABELS } from '../data/jokers';
import { RELIC_LORE, WAVE_LORE } from '../data/lore';
import { RELICS_MAP } from '../data/relics';
import { MAX_IMPRINTS_PER_UNIT } from '../data/units';
import { inspectArmyUnit, inspectJokerCard } from '../engine/inspect';
import { CombatSession, GameState, RelicId, WaveDef } from '../types/game';

export type InspectTarget =
  | { type: 'unit'; slotIndex: number }
  | { type: 'joker'; jokerIndex: number }
  | { type: 'relic'; relicId: RelicId }
  | {
      type: 'enemy';
      act: 1 | 2 | 3;
      waveIndex: number;
      wave: WaveDef;
      enemyHp: number;
      enemyMaxHp: number;
    };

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
  const [confirmSellKey, setConfirmSellKey] = useState<string | null>(null);
  const confirmTimerRef = useRef<number | null>(null);

  useEffect(() => {
    setConfirmSellKey(null);
    if (confirmTimerRef.current !== null) {
      window.clearTimeout(confirmTimerRef.current);
      confirmTimerRef.current = null;
    }
  }, [target]);

  useEffect(() => {
    return () => {
      if (confirmTimerRef.current !== null) {
        window.clearTimeout(confirmTimerRef.current);
      }
    };
  }, []);

  if (!target) return null;

  const requestSell = (key: string, needsConfirm: boolean, action: () => void) => {
    if (!needsConfirm || confirmSellKey === key) {
      setConfirmSellKey(null);
      action();
      onClose();
      return;
    }
    setConfirmSellKey(key);
    if (confirmTimerRef.current !== null) {
      window.clearTimeout(confirmTimerRef.current);
    }
    confirmTimerRef.current = window.setTimeout(() => {
      setConfirmSellKey(null);
    }, 2200);
  };

  // ================= 遗物档案视图 =================
  if (target.type === 'relic') {
    const relic = RELICS_MAP[target.relicId];
    if (!relic) return null;
    const story =
      RELIC_LORE[target.relicId] ??
      '从铁馆深处战利品箱中取出的古老遗物，散发着沉闷的冷铁气息。';

    return (
      <div className="modal-backdrop" onClick={onClose}>
        <div
          className="modal-sheet detail-sheet"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="detail-header">
            <div className="detail-tarot-badge rarity-epic">
              <span style={{ fontSize: 34 }}>{relic.icon}</span>
              <span style={{ fontSize: 10, color: 'var(--bronze)' }}>遗物</span>
            </div>
            <div className="detail-meta">
              <div className="detail-title-row">
                <span className="detail-title">{relic.name}</span>
                <button
                  type="button"
                  className="detail-close-x"
                  onClick={onClose}
                  aria-label="关闭档案"
                >
                  ✕
                </button>
              </div>
              <div style={{ display: 'flex', gap: 5, marginTop: 2 }}>
                <span className="detail-pill rarity-tag-epic">Boss 战利品遗物</span>
                <span className="detail-pill">永久生效</span>
              </div>
            </div>
          </div>

          <div className="box detail-section">
            <div className="detail-section-title">遗物效果</div>
            <div className="detail-desc">{relic.desc}</div>
          </div>

          <div className="detail-lore-box bronze">
            <div className="detail-lore-label">遗物志</div>
            <p className="detail-lore-text">{story}</p>
          </div>

          <div className="detail-actions">
            <button
              className="btn"
              style={{ padding: '7px 14px', fontSize: 12 }}
              onClick={onClose}
            >
              关闭
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ================= 敌情档案视图 =================
  if (target.type === 'enemy') {
    const enemyArt = getWaveEnemyArt(target.act, target.waveIndex);
    const loreKey = `${target.act}-${target.waveIndex}`;
    const lore = WAVE_LORE[loreKey] ?? {
      epitaph: '“冷铁之下，唯有强击可破。”',
      story: '盘踞在这座铁馆深层的守卫，静候下一支挑战军团的冲锋。'
    };
    const w = target.wave;
    const mechLines: string[] = [];
    if (w.bossMechanic === 'act1_heavy_r2') {
      mechLines.push('第 1 / 3 回合：常规重锤反击（受当前进阶难度系数影响）。');
      mechLines.push('第 2 回合：蓄力重击，反击伤害暴涨至 65（叠足护盾即可无伤硬吃）。');
    } else if (w.bossMechanic === 'act2_steal_and_lock') {
      mechLines.push('每回合初：窃取我方当前 20% 护盾。');
      mechLines.push('同时封印最左侧（第 1 槽）小丑牌！请把低价值或已叠层完毕的牌放最左避开。');
    } else if (w.bossMechanic === 'act3_three_phases') {
      mechLines.push('R1 铁甲姿态：承受伤害减少 20%，建议首轮先叠盾与超载层数。');
      mechLines.push('R2 苍白震怒：全场重击 165（未格挡会大幅削减血线）。');
      mechLines.push('R3 核心暴露：胸腔裂口彻底洞开，承受伤害 ×1.5！');
    } else if (w.isElite) {
      mechLines.push('精英守卫：血厚攻高，但首杀胜利额外赠送 1 张免费刷店券。');
    }

    return (
      <div className="modal-backdrop" onClick={onClose}>
        <div
          className="modal-sheet detail-sheet"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="detail-header">
            <div className={`enemy-detail-portrait ${w.isBoss ? 'boss' : w.isElite ? 'elite' : ''}`}>
              <img src={enemyArt.url} alt={w.name} draggable={false} />
            </div>
            <div className="detail-meta">
              <div className="detail-title-row">
                <span className="detail-title" style={{ fontSize: 15 }}>
                  {w.name}
                </span>
                <button
                  type="button"
                  className="detail-close-x"
                  onClick={onClose}
                  aria-label="关闭档案"
                >
                  ✕
                </button>
              </div>
              <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap', marginTop: 2 }}>
                <span
                  className={`detail-pill ${
                    w.isBoss ? 'rarity-tag-epic' : w.isElite ? 'rarity-tag-rare' : ''
                  }`}
                >
                  {w.isBoss ? '幕尾 Boss' : w.isElite ? '精英守卫' : '普通波次'}
                </span>
                <span className="detail-pill tabular">
                  第 {target.act} 幕 · {target.waveIndex + 1}/5 波
                </span>
              </div>
              <div className="detail-epitaph" style={{ marginTop: 3 }}>
                {lore.epitaph}
              </div>
            </div>
          </div>

          <div className="detail-stats-grid detail-stats-3 tabular">
            <div className="detail-stat-cell">
              <span className="detail-stat-label">生命值</span>
              <span className="detail-stat-val" style={{ color: 'var(--crimson-hi)', fontSize: 13 }}>
                {target.enemyHp.toLocaleString()}
              </span>
              <span style={{ fontSize: 9, color: 'var(--ash)' }}>
                /{target.enemyMaxHp.toLocaleString()}
              </span>
            </div>
            <div className="detail-stat-cell">
              <span className="detail-stat-label">常规反击</span>
              <span className="detail-stat-val" style={{ color: 'var(--bronze)', fontSize: 14 }}>
                ⚔ {w.atk}
              </span>
            </div>
            <div className="detail-stat-cell">
              <span className="detail-stat-label">击破赏金</span>
              <span className="detail-stat-val" style={{ color: 'var(--sage-hi)', fontSize: 14 }}>
                {w.rewardGold > 0 ? `+${w.rewardGold}💰` : '宝箱/通关'}
              </span>
            </div>
          </div>

          <div className="box detail-section">
            <div className="detail-section-title">战斗机制</div>
            {mechLines.length > 0 ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                {mechLines.map((line, i) => (
                  <div key={i} className="detail-desc">
                    · {line}
                  </div>
                ))}
              </div>
            ) : (
              <div className="detail-desc">
                每回合结束后发动一次常规反击，用重盾格挡即可无伤推进。
              </div>
            )}
          </div>

          <div className="detail-lore-box">
            <div className="detail-lore-label">敌情档案</div>
            <p className="detail-lore-text">{lore.story}</p>
          </div>

          <div className="detail-actions">
            <button
              className="btn"
              style={{ padding: '7px 14px', fontSize: 12 }}
              onClick={onClose}
            >
              关闭
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ================= 英雄档案视图 =================
  if (target.type === 'unit') {
    const info = inspectArmyUnit(state, target.slotIndex, combat);
    if (!info) return null;

    const expPct = info.promo
      ? 100
      : Math.min(100, Math.round((info.exp / Math.max(1, info.expToNext)) * 100));
    const isHighValueUnit =
      info.unit.level >= 3 ||
      info.unit.promotionId !== null ||
      info.unit.devourCount >= 2;
    const unitSellKey = `modal-unit-${info.unit.uid}`;
    const confirmingUnitSell = confirmSellKey === unitSellKey;

    return (
      <div className="modal-backdrop" onClick={onClose}>
        <div
          className="modal-sheet detail-sheet"
          onClick={(e) => e.stopPropagation()}
        >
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

          <div className="detail-lore-box">
            <div className="detail-lore-label">铁馆档案</div>
            <p className="detail-lore-text">{info.story}</p>
          </div>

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
                  className={`btn ${confirmingUnitSell ? 'btn-confirm-sell' : ''}`}
                  style={{ padding: '7px 8px', fontSize: 12, color: confirmingUnitSell ? 'var(--bone)' : 'var(--bronze)' }}
                  onClick={() =>
                    requestSell(unitSellKey, isHighValueUnit, () =>
                      onSellUnit(info.slotIndex)
                    )
                  }
                >
                  {confirmingUnitSell ? `确认卖 (+${info.sellGold})?` : `💰 卖 +${info.sellGold}`}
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

  // ================= 小丑牌档案视图 =================
  const jInfo = inspectJokerCard(state, target.jokerIndex, combat);
  if (!jInfo) return null;
  const isHighValueJoker =
    jInfo.def.rarity === 'epic' || jInfo.inst.stacks >= 3;
  const jokerSellKey = `modal-joker-${jInfo.inst.uid}`;
  const confirmingJokerSell = confirmSellKey === jokerSellKey;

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

        <div className="box detail-section">
          <div className="detail-section-title">卡牌效果</div>
          <div className="detail-desc">{jInfo.def.desc}</div>
        </div>

        <div className="detail-lore-box bronze">
          <div className="detail-lore-label">器物志</div>
          <p className="detail-lore-text">{jInfo.story}</p>
        </div>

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
                className={`btn ${confirmingJokerSell ? 'btn-confirm-sell' : ''}`}
                style={{ padding: '7px 10px', fontSize: 12, color: confirmingJokerSell ? 'var(--bone)' : 'var(--bronze)' }}
                onClick={() =>
                  requestSell(jokerSellKey, isHighValueJoker, () =>
                    onSellJoker(jInfo.inst.uid)
                  )
                }
              >
                {confirmingJokerSell ? `确认卖 (+${jInfo.sellGold})?` : `💰 卖 +${jInfo.sellGold}`}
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
