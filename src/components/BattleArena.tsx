import React from 'react';
import {
  ARENA_BG_URL,
  UNIT_ART_MAP,
  getWaveEnemyArt
} from '../assets/artAssets';
import {
  ArmySlotUnit,
  CombatSession,
  CombatStepEvent,
  WaveDef
} from '../types/game';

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
  { leftPct: 3, bottomPx: 10 },
  { leftPct: 12, bottomPx: 22 },
  { leftPct: 21, bottomPx: 10 },
  { leftPct: 30, bottomPx: 22 },
  { leftPct: 39, bottomPx: 10 }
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
  const enemyArt = getWaveEnemyArt(act, waveIndex);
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
      {/* 手绘墨线哥特铁馆对打舞台 */}
      <div className={`ink-stage ${isBigBoom ? 'stage-flash' : ''}`}>
        <img
          className="stage-bg-img"
          src={ARENA_BG_URL}
          alt=""
          draggable={false}
        />
        <div className="stage-vignette" />

        {/* 方案一极细顶部双人对峙 HUD：左我方，右敌方 */}
        <div className="stage-hud">
          {/* 左半：我方军团极细血条 + 护盾 */}
          <div className="hud-side hud-left">
            <div className="hud-meta tabular">
              <span className="hud-label">军团</span>
              <span className="hud-hp-num">
                {armyHp}/{armyMaxHp}
                {shield > 0 && (
                  <span className="hud-shield-tag"> 🛡{shield}</span>
                )}
              </span>
            </div>
            <div className="thin-hp-track">
              <div
                className="thin-hp-fill ally"
                style={{ width: `${armyPct}%` }}
              />
            </div>
          </div>

          {/* 右半：波次名 + 敌方极细血条 + 反击意图 */}
          <div className="hud-side hud-right">
            <div className="hud-meta tabular">
              <span className="hud-wave-name">
                {wave.isBoss ? '💀 ' : wave.isElite ? '⚡ ' : ''}
                {wave.name}
              </span>
              <span className="intent-pill">⚔ {wave.atk}</span>
            </div>
            <div className="thin-hp-track">
              <div
                className="thin-hp-ghost"
                style={{ width: `${enemyPct}%` }}
              />
              <div
                className="thin-hp-fill enemy"
                style={{ width: `${enemyPct}%` }}
              />
            </div>
            <div className="hud-enemy-num tabular">
              {enemyHp.toLocaleString()} / {enemyMaxHp.toLocaleString()}
            </div>
          </div>
        </div>

        {/* 我方 5 名手绘兵种阵型（原画已朝右，禁止翻转） */}
        {army.map((unit, idx) => {
          if (!unit) return null;
          const pos = ALLY_POSITIONS[idx] ?? ALLY_POSITIONS[0];
          const isActing = activeUnitSlot === idx;
          const isTeamRush = isBigBoom;
          const lungePx = isActing
            ? isMeleeLunging
              ? 44
              : 14
            : isTeamRush
              ? 16
              : 0;
          const baseHeight = unit.unitId === 'banner' ? 78 : 66;
          const heightPx = baseHeight + (unit.promotionId ? 6 : 0);

          return (
            <div
              key={unit.uid}
              className={`stage-actor ${isAllyHit ? 'actor-hurt' : ''} ${
                isActing ? 'actor-acting' : 'actor-breathe'
              }`}
              style={{
                left: `${pos.leftPct}%`,
                bottom: `${pos.bottomPx}px`,
                transform: `translateX(${lungePx}px) ${
                  isActing ? 'scale(1.1)' : 'scale(1)'
                }`,
                zIndex: isActing ? 14 : 6 + (idx % 2)
              }}
            >
              {unit.promotionId && <div className="actor-aura" />}
              {isBannerWave && isActing && <div className="warcry-ring" />}
              <img
                src={UNIT_ART_MAP[unit.unitId]}
                alt={unit.unitId}
                draggable={false}
                className={`actor-img ${
                  unit.promotionId ? 'actor-promoted' : ''
                } ${isAllyHit ? 'img-hit-flash' : ''}`}
                style={{ height: `${heightPx}px` }}
              />
              <div className="actor-shadow" />
              <span className="actor-lv tabular">
                {unit.promotionId ? '★' : ''}L{unit.level}
              </span>
            </div>
          );
        })}

        {/* 我方前排冷铁护盾墙 */}
        {shield > 0 && (
          <div className={`shield-wall ${isShieldBlocked ? 'block-flash' : ''}`}>
            <span className="tabular">🛡{shield}</span>
          </div>
        )}

        {/* 远程猩红箭矢 / 苍白骨火弹 / 合击斩痕与火星 */}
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
            <div key={`sparks-${activeStep?.id}`} className="ink-sparks">
              <i />
              <i />
              <i />
              <i />
              <i />
              <i />
            </div>
            <div
              key={`dmg-${activeStep?.id}`}
              className="arena-dmg-float tabular"
            >
              -{activeStep!.damageEnemy.toLocaleString()}!
            </div>
          </>
        )}

        {isShieldBlocked && (
          <div key={`blk-${activeStep?.id}`} className="arena-block-float">
            🛡 完全格挡
          </div>
        )}

        {isAllyHit && (
          <div
            key={`self-${activeStep?.id}`}
            className="arena-selfdmg-float tabular"
          >
            -{activeStep!.damageSelf}
          </div>
        )}

        {/* 右侧敌方立绘（原画已朝左，严禁翻转） */}
        <div
          className={`stage-enemy ${isEnemyDefeated ? 'enemy-ko' : ''} ${
            isEnemyHit ? 'enemy-shake' : ''
          }`}
          style={{
            transform: isEnemyAttacking
              ? 'translateX(-42px) scale(1.06)'
              : isBigBoom
                ? 'translateX(8px)'
                : undefined
          }}
        >
          <img
            src={enemyArt.url}
            alt={wave.name}
            draggable={false}
            className={`enemy-img ${enemyArt.variantClass} ${
              isEnemyHit ? 'img-hit-flash' : ''
            }`}
            style={{ height: `${enemyArt.heightPx}px` }}
          />
          <div
            className="actor-shadow"
            style={{
              width: `${Math.round(enemyArt.heightPx * 0.72)}px`,
              height: 7
            }}
          />
        </div>
      </div>

      {/* Boss 机制警示条 */}
      {wave.mechanicDesc && (
        <div className="mechanic-strip">⚠ {wave.mechanicDesc}</div>
      )}

      {/* 紧凑舞台底栏（商店与开战入口） */}
      {!combat && (
        <div className="arena-footer">
          <span className="arena-status-note tabular">
            {wave.isBoss
              ? '终幕决战 · 全力压上'
              : wave.isElite
                ? '精英守卫 · 谨慎布阵'
                : `第 ${act} 幕 · 第 ${waveIndex + 1}/5 波`}
          </span>
          <div style={{ display: 'flex', gap: 6 }}>
            <button
              className="btn"
              style={{ padding: '5px 10px', fontSize: 12 }}
              onClick={onOpenShop}
            >
              🛒 商店{freeRerolls > 0 ? `(${freeRerolls})` : ''}
            </button>
            <button
              className="btn btn-danger"
              style={{ padding: '5px 12px', fontSize: 12 }}
              disabled={army.every((u) => u === null)}
              onClick={onStartCombat}
            >
              ⚔ 开战
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
