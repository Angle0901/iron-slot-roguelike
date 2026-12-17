import React from 'react';
import { getWaveEnemySpriteId } from '../assets/pixelSprites';
import {
  ArmySlotUnit,
  CombatSession,
  CombatStepEvent,
  WaveDef
} from '../types/game';
import { PixelSprite } from './PixelSprite';

interface BattleArenaProps {
  act: 1 | 2 | 3;
  waveIndex: number;
  wave: WaveDef;
  army: (ArmySlotUnit | null)[];
  armyHp: number;
  armyMaxHp: number;
  shield: number;
  enemyHp: number;
  enemyMaxHp: number;
  combat: CombatSession | null;
  activeStep: CombatStepEvent | null;
  freeRerolls: number;
  onOpenShop: () => void;
  onStartCombat: () => void;
}

/** 5 个出战席位的舞台站位坐标（左侧阵地，前后错落排开） */
const ALLY_POSITIONS: { leftPct: number; bottomPx: number }[] = [
  { leftPct: 6, bottomPx: 14 },
  { leftPct: 16, bottomPx: 30 },
  { leftPct: 24, bottomPx: 11 },
  { leftPct: 33, bottomPx: 27 },
  { leftPct: 40, bottomPx: 13 }
];

export const BattleArena: React.FC<BattleArenaProps> = ({
  act,
  waveIndex,
  wave,
  army,
  armyHp,
  armyMaxHp,
  shield,
  enemyHp,
  enemyMaxHp,
  combat,
  activeStep,
  freeRerolls,
  onOpenShop,
  onStartCombat
}) => {
  const enemySpriteId = getWaveEnemySpriteId(act, waveIndex);
  const enemySize = wave.isBoss ? 72 : wave.isElite ? 58 : 50;
  const enemyPct = Math.max(
    0,
    Math.min(100, (enemyHp / Math.max(1, enemyMaxHp)) * 100)
  );
  const armyPct = Math.max(
    0,
    Math.min(100, (armyHp / Math.max(1, armyMaxHp)) * 100)
  );

  // 根据当前动画步骤决定舞台动态演出
  const activeUnitSlot =
    activeStep?.sourceType === 'unit' ? activeStep.slotIndex ?? null : null;
  const activeUnit =
    activeUnitSlot !== null ? army[activeUnitSlot] ?? null : null;

  const isMeleeLunging =
    activeUnit?.unitId === 'shield' || activeUnit?.unitId === 'devourer';
  const isRangedShot =
    activeUnit?.unitId === 'ranger' || activeUnit?.unitId === 'mage';
  const isBannerWave = activeUnit?.unitId === 'banner';

  const isEnemyHit =
    Boolean(activeStep && activeStep.damageEnemy > 0) ||
    isMeleeLunging ||
    isRangedShot;
  const isBigBoom = Boolean(activeStep && activeStep.damageEnemy > 0);
  const isEnemyAttacking =
    activeStep?.sourceType === 'enemy' && activeStep.label.includes('反击');
  const isAllyHit = Boolean(isEnemyAttacking && activeStep!.damageSelf > 0);
  const isShieldBlocked = Boolean(
    isEnemyAttacking && activeStep!.damageSelf === 0 && activeStep!.deltaShield < 0
  );
  const isEnemyDefeated = enemyHp <= 0;

  return (
    <div className="arena-wrap">
      {/* 2D 像素地下城对打舞台 */}
      <div className={`pixel-stage ${isBigBoom ? 'stage-flash' : ''}`}>
        {/* 远景铁馆钢架与砖墙剪影 */}
        <div className="stage-backdrop" />
        <div className="stage-floor" />

        {/* 舞台顶部 HUD：波次名 + 敌方血条 + 反击意图 */}
        <div className="stage-hud">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 2, flex: 1 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span className="pixel-title">
                {wave.isBoss ? '💀 ' : wave.isElite ? '⚡ ' : ''}
                {wave.name}
              </span>
              <span className="intent-pill tabular">
                ⚔️ 反击 {wave.atk}
              </span>
            </div>
            <div className="hp-track" style={{ height: 14 }}>
              <div className="hp-ghost" style={{ width: `${enemyPct}%` }} />
              <div className="hp-fill" style={{ width: `${enemyPct}%` }} />
              <div className="hp-text tabular">
                {enemyHp.toLocaleString()} / {enemyMaxHp.toLocaleString()}
              </div>
            </div>
          </div>
        </div>

        {/* 我方 5 名像素小人阵型 */}
        {army.map((unit, idx) => {
          if (!unit) return null;
          const pos = ALLY_POSITIONS[idx] ?? ALLY_POSITIONS[0];
          const isActing = activeUnitSlot === idx;
          const isTeamRush = isBigBoom;
          const lungePx = isActing
            ? isMeleeLunging
              ? 48
              : 14
            : isTeamRush
              ? 18
              : 0;

          return (
            <div
              key={unit.uid}
              className={`stage-actor ${isAllyHit ? 'actor-hurt' : ''}`}
              style={{
                left: `${pos.leftPct}%`,
                bottom: `${pos.bottomPx}px`,
                transform: `translateX(${lungePx}px) ${
                  isActing ? 'scale(1.14)' : 'scale(1)'
                }`,
                zIndex: isActing ? 12 : 6 + (idx % 2)
              }}
            >
              {unit.promotionId && <div className="actor-aura" />}
              {isBannerWave && isActing && <div className="warcry-ring" />}
              <PixelSprite
                spriteId={unit.unitId}
                size={unit.promotionId ? 38 : 34}
                promoted={unit.promotionId !== null}
                hitFlash={isAllyHit}
              />
              <div className="actor-shadow" />
              <span className="actor-lv tabular">
                {unit.promotionId ? '★' : ''}L{unit.level}
              </span>
            </div>
          );
        })}

        {/* 我方前排像素能量护盾墙 */}
        {shield > 0 && (
          <div className={`shield-wall ${isShieldBlocked ? 'block-flash' : ''}`}>
            <span className="tabular">🛡️{shield}</span>
          </div>
        )}

        {/* 远程光箭 / 奥术火球 / 全军合击冲击波特效 */}
        {isRangedShot && activeUnit && (
          <div
            key={activeStep?.id}
            className={`projectile-fx ${
              activeUnit.unitId === 'ranger' ? 'proj-arrow' : 'proj-orb'
            }`}
          />
        )}

        {isMeleeLunging && (
          <div key={`slash-${activeStep?.id}`} className="slash-fx" />
        )}

        {isBigBoom && (
          <>
            <div key={`beam-${activeStep?.id}`} className="mega-beam-fx" />
            <div key={`sparks-${activeStep?.id}`} className="pixel-sparks">
              <i />
              <i />
              <i />
              <i />
              <i />
              <i />
            </div>
            <div key={`dmg-${activeStep?.id}`} className="arena-dmg-float tabular">
              -{activeStep!.damageEnemy.toLocaleString()}!
            </div>
          </>
        )}

        {isShieldBlocked && (
          <div key={`blk-${activeStep?.id}`} className="arena-block-float">
            🛡️ 完全格挡!
          </div>
        )}

        {isAllyHit && (
          <div key={`self-${activeStep?.id}`} className="arena-selfdmg-float tabular">
            -{activeStep!.damageSelf}
          </div>
        )}

        {/* 右侧敌方怪物 / 巨型 Boss */}
        <div
          className={`stage-enemy ${isEnemyDefeated ? 'enemy-ko' : ''} ${
            isEnemyHit ? 'enemy-shake' : ''
          }`}
          style={{
            transform: isEnemyAttacking
              ? 'translateX(-46px) scale(1.08)'
              : isBigBoom
                ? 'translateX(10px)'
                : undefined
          }}
        >
          <PixelSprite
            spriteId={enemySpriteId}
            size={enemySize}
            flipX
            hitFlash={isEnemyHit}
            promoted={wave.isBoss || wave.isElite}
          />
          <div
            className="actor-shadow"
            style={{ width: enemySize * 0.72, height: 7 }}
          />
        </div>
      </div>

      {/* Boss 机制警示条 + 我方血条与备战按钮 */}
      {wave.mechanicDesc && (
        <div className="mechanic-strip">⚠️ {wave.mechanicDesc}</div>
      )}

      <div className="arena-footer">
        <div style={{ flex: 1 }}>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              fontSize: 11,
              marginBottom: 2
            }}
          >
            <span className="tabular" style={{ fontWeight: 700 }}>
              ❤️ 军团 {armyHp}/{armyMaxHp}
            </span>
            <span className="tabular" style={{ color: '#60a5fa', fontWeight: 700 }}>
              🛡️ 护盾 {shield}
            </span>
          </div>
          <div className="hp-track" style={{ height: 10 }}>
            <div className="hp-fill ally" style={{ width: `${armyPct}%` }} />
          </div>
        </div>

        {!combat && (
          <div style={{ display: 'flex', gap: 5 }}>
            <button
              className="btn"
              style={{ padding: '6px 9px', fontSize: 12 }}
              onClick={onOpenShop}
            >
              🛒商店{freeRerolls > 0 ? `(${freeRerolls})` : ''}
            </button>
            <button
              className="btn btn-danger"
              style={{ padding: '6px 11px', fontSize: 12 }}
              disabled={army.every((u) => u === null)}
              onClick={onStartCombat}
            >
              ⚔️开战
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
