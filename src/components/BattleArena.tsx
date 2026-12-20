import React from 'react';
import { getWaveEnemyArt } from '../assets/artAssets';
import {
  ArmySlotUnit,
  CombatSession,
  CombatStepEvent,
  WaveDef
} from '../types/game';
import { BattleStageCanvas } from './BattleStageCanvas';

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
  onInspectEnemy?: () => void;
}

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
  onStartCombat,
  onInspectEnemy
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
  const isBigBoom = Boolean(activeStep && activeStep.damageEnemy > 0);

  return (
    <div className="arena-wrap">
      {/* 60fps Canvas 2D 墨水战斗舞台（聚光 / 顿帧 / 残影 / 刀光 / 骨雷） */}
      <div
        className={`ink-stage ${isBigBoom ? 'stage-flash' : ''}`}
        onClick={onInspectEnemy}
        style={{ cursor: onInspectEnemy ? 'pointer' : undefined }}
        title={onInspectEnemy ? '点击查看敌情与机制档案' : undefined}
      >
        <BattleStageCanvas
          act={act}
          waveIndex={waveIndex}
          army={army}
          shield={shield}
          enemyHp={enemyHp}
          enemyArt={enemyArt}
          activeStep={activeStep}
        />

        {/* 方案一极细顶部双人对峙 HUD：左我方，右敌方 */}
        <div className="stage-hud">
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
      </div>

      {/* Boss 机制警示条 */}
      {wave.mechanicDesc && (
        <div className="mechanic-strip">⚠ {wave.mechanicDesc}</div>
      )}

      {/* 紧凑舞台底栏（商店与开战入口） */}
      {!combat && (
        <div className="arena-footer">
          <button
            type="button"
            className="arena-status-btn tabular"
            onClick={onInspectEnemy}
          >
            <span>
              {wave.isBoss
                ? '终幕决战'
                : wave.isElite
                  ? '精英守卫'
                  : `第 ${act} 幕·${waveIndex + 1}/5`}
            </span>
            <span style={{ color: 'var(--bone)', fontWeight: 800 }}>📖敌情</span>
          </button>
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
