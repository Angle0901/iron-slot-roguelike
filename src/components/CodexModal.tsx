import React, { useState } from 'react';
import { JOKERS_LIST, JOKER_RARITY_LABELS } from '../data/jokers';
import { IMPRINTS_MAP, PROMOTIONS_LIST, UNITS_LIST } from '../data/units';
import { MetaProgress } from '../types/game';

interface CodexModalProps {
  meta: MetaProgress;
  onClose: () => void;
}

export const CodexModal: React.FC<CodexModalProps> = ({ meta, onClose }) => {
  const [tab, setTab] = useState<'jokers' | 'promos'>('jokers');
  const discoveredSet = new Set(meta.discoveredJokers);
  const promoSet = new Set(meta.discoveredPromotions);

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
          <span style={{ fontWeight: 900, fontSize: 17, color: 'var(--bronze)' }}>
            📖 铁馆图鉴与局外战绩
          </span>
          <span className="tabular" style={{ fontSize: 12, color: 'var(--ash)' }}>
            已解进阶 A{meta.unlockedAscension} · 通关 {meta.totalRunsWon} 次
          </span>
        </div>

        <div className="box tabular" style={{ fontSize: 12, color: 'var(--bone)' }}>
          最高单发伤害：
          <strong style={{ color: 'var(--bronze)' }}>
            {meta.highestSingleHit.toLocaleString()}
          </strong>
          {' · '}已点亮小丑：{meta.discoveredJokers.length}/{JOKERS_LIST.length}
          {' · '}已点亮转职：{meta.discoveredPromotions.length}/{PROMOTIONS_LIST.length}
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
          <button
            className={`btn ${tab === 'jokers' ? 'btn-primary' : ''}`}
            style={{ padding: '7px 6px', fontSize: 13 }}
            onClick={() => setTab('jokers')}
          >
            🃏 小丑图鉴 ({meta.discoveredJokers.length}/45)
          </button>
          <button
            className={`btn ${tab === 'promos' ? 'btn-primary' : ''}`}
            style={{ padding: '7px 6px', fontSize: 13 }}
            onClick={() => setTab('promos')}
          >
            ⚜️ 转职 & 印记
          </button>
        </div>

        {tab === 'jokers' ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
            {JOKERS_LIST.map((j) => {
              const seen = discoveredSet.has(j.id);
              return (
                <div
                  key={j.id}
                  className="box"
                  style={{
                    padding: '6px 8px',
                    opacity: seen ? 1 : 0.55,
                    borderColor: seen ? 'var(--iron-blue)' : 'var(--border)'
                  }}
                >
                  <div style={{ fontSize: 13, fontWeight: 800 }}>
                    {seen ? `${j.icon} ${j.name}` : `❓ ${j.id} 未发现`}{' '}
                    <span style={{ fontSize: 10, color: '#94a3b8' }}>
                      [{JOKER_RARITY_LABELS[j.rarity]} · {j.cost}💰]
                    </span>
                  </div>
                  <div style={{ fontSize: 11, color: '#cbd5e1', marginTop: 2 }}>
                    {seen ? j.desc : '在铁馆商店买过该卡一次即可永久点亮'}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <div style={{ fontSize: 12, fontWeight: 800, color: 'var(--crimson-hi)' }}>
              5 种吞噬印记（吃掉对应兵种即烙印，主力最多带 3 枚）
            </div>
            {UNITS_LIST.map((u) => {
              const imp = IMPRINTS_MAP[u.id];
              return (
                <div key={u.id} className="box" style={{ padding: '6px 8px', fontSize: 12 }}>
                  <strong>
                    {imp.icon} {imp.name}
                  </strong>
                  <span style={{ color: 'var(--ash)' }}>（吞{u.name}）：</span>
                  {imp.desc}
                </div>
              );
            })}

            <div style={{ fontSize: 12, fontWeight: 800, color: 'var(--bronze)', marginTop: 4 }}>
              10 种 Lv5 史诗转职
            </div>
            {PROMOTIONS_LIST.map((p) => {
              const seen = promoSet.has(p.id);
              return (
                <div
                  key={p.id}
                  className="box"
                  style={{
                    padding: '6px 8px',
                    opacity: seen ? 1 : 0.6,
                    borderColor: seen ? 'var(--bronze)' : 'var(--border)'
                  }}
                >
                  <div style={{ fontSize: 13, fontWeight: 800 }}>
                    {p.icon} {p.name} {seen ? '✓' : ''}
                  </div>
                  <div style={{ fontSize: 11, color: 'var(--ash)' }}>{p.desc}</div>
                </div>
              );
            })}
          </div>
        )}

        <button className="btn" onClick={onClose}>
          关闭图鉴
        </button>
      </div>
    </div>
  );
};
