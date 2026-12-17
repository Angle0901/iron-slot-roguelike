export type DayGroup = 'chest' | 'back' | 'shoulder' | 'arm';
export type TrainingPart = 'chest' | 'back' | 'shoulder';
export type ActionCategory = 'compound' | 'machine' | 'isolation';
export type WeightMode = 'standard' | 'bodyweight_plus';

export interface ActionDef {
  id: string;
  name: string;
  dayGroup: DayGroup;
  category: ActionCategory;
  stepWeight: number;
  defaultWeight: number;
  defaultReps: number;
  weightMode: WeightMode;
  substitutes: string[];
  /** 是否直接展示在主部位动作栏中；辅助平替动作可设为 false 避免主栏拥挤 */
  isCoreList: boolean;
}

export type UnitId = 'shield' | 'ranger' | 'mage' | 'banner' | 'devourer';
export type SymbolId = UnitId | 'wild';

export interface UnitDef {
  id: UnitId;
  name: string;
  icon: string;
  color: string;
  baseChips: number;
  chipsPerLevel: number;
  baseShield: number;
  shieldPerLevel: number;
  baseAddMult: number;
  addMultPerLevel: number;
  shortDesc: string;
}

export type PromotionId =
  | 'shield_paladin'
  | 'shield_juggernaut'
  | 'ranger_gatling'
  | 'ranger_sniper'
  | 'mage_archmage'
  | 'mage_chronomancer'
  | 'banner_marshal'
  | 'banner_vanguard'
  | 'devourer_titan'
  | 'devourer_berserker';

export interface ArmySlotUnit {
  uid: string;
  unitId: UnitId;
  level: number;
  exp: number;
  devourCount: number;
  imprints: UnitId[];
  promotionId: PromotionId | null;
}

export interface SlotLineDef {
  id: string;
  label: string;
  coords: [
    [number, number],
    [number, number],
    [number, number]
  ]; // [row, col]
}

export interface SlotLineMatch {
  lineId: string;
  label: string;
  unitId: UnitId;
  allWild: boolean;
  coords: [
    [number, number],
    [number, number],
    [number, number]
  ];
}

export interface PendingUnitReward {
  uid: string;
  unitId: UnitId;
  level: number;
  sourceLabel: string;
}

export type JokerRarity = 'common' | 'rare' | 'epic';
export type JokerArchetype =
  | 'shield'
  | 'swarm'
  | 'devour'
  | 'slot'
  | 'arcane'
  | 'gym';

export interface JokerDef {
  id: string;
  name: string;
  rarity: JokerRarity;
  cost: number;
  archetype: JokerArchetype;
  icon: string;
  desc: string;
}

export interface JokerInstance {
  uid: string;
  jokerId: string;
  /** 永久成长层数（例如 J07 蛋白粉增肌桶，或 J13 跨幕保留层数） */
  stacks: number;
}

export type RelicId = 'belt' | 'gold_reel' | 'plate' | 'horn' | 'visor';

export interface RelicDef {
  id: RelicId;
  name: string;
  icon: string;
  desc: string;
}

export type BossMechanic =
  | 'none'
  | 'act1_heavy_r2'
  | 'act2_steal_and_lock'
  | 'act3_three_phases';

export interface WaveDef {
  act: 1 | 2 | 3;
  waveIndex: number;
  name: string;
  hp: number;
  atk: number;
  rewardGold: number;
  isElite: boolean;
  isBoss: boolean;
  bossMechanic: BossMechanic;
  mechanicDesc?: string;
}

export interface WorkoutSetRecord {
  id: string;
  timestamp: number;
  actionId: string;
  actionName: string;
  category: ActionCategory;
  weight: number;
  reps: number;
  effectiveVolume: number;
  perfMult: number;
  isPR: boolean;
  isSubstitute: boolean;
  goldEarned: number;
  spinsEarned: number;
  nudgesEarned: number;
  expEarned: number;
  rerollEarned: number;
}

export interface ActionHistoryEntry {
  /** 最近有效容量列表（最多保留最近 12 条，基准取近 3 条） */
  recentVolumes: number[];
  lastWeight: number;
  lastReps: number;
  bestE1RM: number;
  /** 同重量下最高次数记录：key 为重量字符串 */
  bestRepsByWeight: Record<string, number>;
}

export type ActionHistoryMap = Record<string, ActionHistoryEntry>;

export type CombatStepSourceType =
  | 'unit'
  | 'joker'
  | 'relic'
  | 'enemy'
  | 'phase'
  | 'summary';

export interface CombatStepEvent {
  id: string;
  sourceType: CombatStepSourceType;
  slotIndex?: number; // 军团 0..4 或小丑 0..5
  label: string;
  detail: string;
  deltaChips: number;
  deltaAddMult: number;
  multiplyMult: number;
  deltaShield: number;
  damageEnemy: number;
  damageSelf: number;
  chipsAfter: number;
  multAfter: number;
  shieldAfter: number;
  enemyHpAfter: number;
  armyHpAfter: number;
  isHighlight?: boolean;
  impactLevel?: 'normal' | 'mult' | 'boom';
}

export interface CombatSession {
  wave: WaveDef;
  round: 1 | 2 | 3;
  enemyHp: number;
  enemyMaxHp: number;
  armyHp: number;
  armyMaxHp: number;
  shield: number;
  overloadStacks: number;
  lockedJokerIndex: number | null;
  status: 'READY' | 'ROUND_ANIMATING' | 'VICTORY' | 'DEFEAT';
  lastRoundSteps: CombatStepEvent[];
  totalDamageDealt: number;
  isFirstClear: boolean;
  isPerfectClear: boolean;
  bonusGoldEarned: number;
  speedBonusGold: number;
  interestGold: number;
  bonusRerollsEarned: number;
}

export interface ActStats {
  setsLogged: number;
  compoundSets: number;
  machineSets: number;
  isolationSets: number;
  overperformSets: number;
  substitutesUsed: number;
  subActionIds: string[];
  prActionIds: string[];
}

export interface RunStats {
  totalSetsLogged: number;
  totalNudgesUsed: number;
  totalSubstitutesUsed: number;
  totalPRCount: number;
  prActionIds: string[];
  totalSpins: number;
  totalSavedSpins: number;
  totalOverperformSets: number;
  totalEmptySpins: number;
  totalShopRerolls: number;
  maxSingleHit: number;
}

export interface MetaProgress {
  unlockedAscension: number;
  discoveredJokers: string[];
  discoveredPromotions: PromotionId[];
  defeatedBosses: string[];
  totalRunsWon: number;
  highestSingleHit: number;
}

export type SlotPhase = 'IDLE' | 'ADJUSTING';

export interface GameState {
  version: number;
  // 资源
  gold: number;
  spins: number;
  goldSpins: number;
  nudges: number;
  freeRerolls: number;
  anvilCharge: number;

  // 战役进度
  act: 1 | 2 | 3;
  waveIndex: number; // 0..4
  ascension: number;
  todayPart: TrainingPart | null;
  completedParts: TrainingPart[];
  starterPicked: boolean;
  pendingPromotionSlot: number | null;
  waveSpinLimit: number;
  waveSpinsUsed: number;
  armyHp: number;
  armyMaxHp: number;
  waveAttempted: boolean;
  pendingRelicChoices: RelicId[] | null;
  actCleared: boolean;
  runVictory: boolean;

  // 老虎机状态
  reelPositions: [number, number, number];
  slotPhase: SlotPhase;
  spinIsGold: boolean;
  pendingUnits: PendingUnitReward[];

  // 军团与构筑
  army: (ArmySlotUnit | null)[];
  jokers: JokerInstance[];
  relics: RelicId[];
  shopOffers: string[];

  // 统计与现实健身记录
  actStats: ActStats;
  runStats: RunStats;
  todaySets: WorkoutSetRecord[];
  workoutHistory: ActionHistoryMap;

  // UI/系统状态
  selectedActionId: string;
  activeSubstituteFor: Record<string, string>;
  soundEnabled: boolean;
  restTimerStartedAt: number | null;
  restDurationSec: 60 | 90 | 120;
  restEndsAt: number | null;
}

export interface FactionBlessing {
  part: TrainingPart;
  name: string;
  desc: string;
  boostedUnits: UnitId[];
  preferredArchetypes: JokerArchetype[];
}
