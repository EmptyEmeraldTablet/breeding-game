// src/config/types.ts
// 配置文件的类型定义

export type StatKey = 'str' | 'agi' | 'int' | 'con' | 'cha';

export interface StatDistributionTier {
  weights: number[]; // 对应属性值 1-7 的概率，长度必须为 7，总和为 100
}

export interface GuaranteedSevenConfig {
  minAttraction: number;
  probability: number;
  probabilityPerExtraTier: number;
}

export interface GenerationConfig {
  dailyCount: { min: number; max: number };
  attractionTierWidth: number;
  statDistribution: StatDistributionTier[];
  guaranteedSeven: GuaranteedSevenConfig;
}

export interface MutationConfig {
  enabled: boolean;
  mutationRate: number;
  mutationRange: { min: number; max: number };
}

export interface BreedingConfig {
  cooldownDays: number;
  successRate: {
    base: number;
    slope: number;
    min: number;
    max: number;
  };
  betterStatInheritance: {
    k: number;
  };
  injuryBreedRateMultiplier: number; // 受伤猫繁殖成功率乘数
  mutation: MutationConfig;
}

export interface InbreedingTierEffects {
  statReductionChance?: number;
  statReductionCount?: number | { min: number; max: number };
  statReductionAmount?: number | { min: number; max: number };
  lifespanReduction?: number;
  disorderChance?: number;
}

export interface InbreedingTier {
  name: string;
  maxCOI: number;
  effects: InbreedingTierEffects;
}

export interface DisorderEffect {
  lifespanReduction?: number;
  statModifier?: { random?: number } & Partial<Record<StatKey, number>>;
  breedRateMultiplier?: number;
}

export interface DisorderDef {
  id: string;
  name: string;
  effect: DisorderEffect;
}

export interface InbreedingConfig {
  calculation: { maxDepth: number };
  tiers: InbreedingTier[];
  birthDefect: {
    base: number;
    coefficient: number;
    threshold: number;
  };
  disorders: DisorderDef[];
}

export interface LifespanConfig {
  base: number;
  attrBonusCoeff: number;
  inbreedingPenaltyCoeff: number;
  hardMin: number;
  hardMax: number;
}

export interface FightOutcome {
  type: 'death' | 'heavy_injury' | 'light_injury' | 'unscathed';
  probability: number;
  effect?: {
    statReduction: number;
    recoveryDays: number;
  };
}

export interface CrowdingConfig {
  baseCapacity: number;
  comfortPenaltyPerCard: number;
  fighting: {
    frequency: number;
    powerRandomFactor: number;
    outcomes: FightOutcome[];
  };
}

export interface SellValueConfig {
  minAge: number;
  base: number;
  statValueCoeff: number;
}

export interface FoodConfig {
  costPerUnit: number;
  dailyConsumption: number;
  starvationKillCount: number;
  starvationPriority: 'lowest_stat';
}

export interface FurnitureDef {
  id: string;
  name: string;
  cost: number;
  attraction: number;
  comfort: number;
  capacityBonus: number;
}

export interface EconomyConfig {
  sellValue: SellValueConfig;
  food: FoodConfig;
  furniture: FurnitureDef[];
}

export interface MilestoneCondition {
  type:
    | 'total_breeds'
    | 'any_stat_reaches'
    | 'all_stats_seven'
    | 'max_generation'
    | 'cat_age'
    | 'pedigree_nodes'
    | 'alive_count';
  value?: number;
  geneticOnly?: boolean;
}

export interface MilestoneDef {
  id: string;
  name: string;
  description: string;
  condition: MilestoneCondition;
}

export interface InitialStateConfig {
  food: number;
  coins: number;
  day: number;
  furniture: string[]; // 家具 id 列表
}

export interface StatsConfig {
  names: StatKey[];
  displayName: Record<StatKey, string>;
  minValue: number;
  maxValue: number;
  maxTotal: number;
}

export interface GameConfig {
  stats: StatsConfig;
  generation: GenerationConfig;
  breeding: BreedingConfig;
  inbreeding: InbreedingConfig;
  lifespan: LifespanConfig;
  crowding: CrowdingConfig;
  economy: EconomyConfig;
  milestones: MilestoneDef[];
  initialState: InitialStateConfig;
}
