// src/engine/types.ts
// 引擎核心类型定义

import type { StatKey } from '../config/types';

export type Stats = Record<StatKey, number>;

export type CatStatus = 'alive' | 'dead' | 'graveyard' | 'sent';

export interface Injury {
  statReduction: number; // 繁殖概率衰减程度（用于判定轻重伤）
  recoveryDays: number; // 剩余恢复天数
  inflictedDay: number; // 受伤日（游戏内天数）
}

export interface Disorder {
  id: string;
  name: string;
  lifespanReduction: number;
  breedRateMultiplier: number;
  statModifier: Partial<Stats>; // 对实际属性的固定修正
}

export interface CatCard {
  id: string;
  name: string;
  generation: number;

  geneticStats: Stats; // 遗传属性（参与繁殖，不受惩罚影响）
  actualStats: Stats; // 实际属性（受近亲惩罚/缺陷影响）

  age: number; // 当前年龄（天）
  maxLifespan: number; // 最大寿命（天）
  birthDay: number; // 出生日（游戏内天数）

  parentId: [string, string] | null; // 父母 ID（流浪猫为 null）
  inbreedingCoeff: number; // 近亲繁殖系数 COI (0-1)
  disorders: Disorder[];
  isStray: boolean; // 是否为自然生成的流浪猫

  status: CatStatus;
  canBreed: boolean; // 是否度过繁殖冷却

  injuries: Injury[]; // 受伤列表（仅影响繁殖概率）
}

export interface PlacedFurniture {
  instanceId: string; // 实例唯一 ID（允许购买多个同类家具）
  defId: string; // 对应 gameConfig.economy.furniture 中的 id
}

export interface LogEntry {
  day: number;
  type:
    | 'generation'
    | 'breeding'
    | 'death'
    | 'fight'
    | 'starvation'
    | 'sell'
    | 'buy'
    | 'milestone'
    | 'info';
  message: string;
}

export interface MilestoneRecord {
  id: string;
  achievedDay: number;
}

export interface GameState {
  day: number;
  food: number;
  coins: number;

  cards: CatCard[]; // 所有猫（含墓地/已送出）
  pendingStrays: CatCard[]; // 当天生成的待领养流浪猫
  breedingPairs: [string | null, string | null][]; // 繁殖对列表（支持多对）

  furniture: PlacedFurniture[];

  milestones: MilestoneRecord[];
  log: LogEntry[];

  rngSeed: number;
  totalBreeds: number; // 累计繁殖次数（用于里程碑）
  lastSaved: number;
}
