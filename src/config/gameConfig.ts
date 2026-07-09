// src/config/gameConfig.ts
// 游戏唯一配置源 —— 所有数值均从此文件读取，引擎零硬编码

import type { GameConfig, StatKey } from './types';

export const STAT_KEYS: StatKey[] = ['str', 'agi', 'int', 'con', 'cha'];

export const gameConfig: GameConfig = {
  // ========== 属性系统 ==========
  stats: {
    names: STAT_KEYS,
    displayName: {
      str: '力量',
      agi: '敏捷',
      int: '智力',
      con: '体质',
      cha: '魅力',
    },
    minValue: 1,
    maxValue: 7,
    maxTotal: 35,
  },

  // ========== 流浪猫生成规则 S ==========
  generation: {
    dailyCount: { min: 1, max: 2 },
    attractionTierWidth: 25,
    statDistribution: [
      // tier 0 (吸引度 0-24)
      { weights: [30, 30, 25, 10, 4, 1, 0] },
      // tier 1 (吸引度 25-49)
      { weights: [15, 25, 25, 20, 10, 4, 1] },
      // tier 2 (吸引度 50-74)
      { weights: [5, 15, 20, 25, 20, 10, 5] },
      // tier 3+ (吸引度 75+)
      { weights: [2, 8, 15, 25, 25, 15, 10] },
    ],
    guaranteedSeven: {
      minAttraction: 25,
      probability: 0.05,
      probabilityPerExtraTier: 0.03,
    },
  },

  // ========== 繁殖系统 ==========
  breeding: {
    cooldownDays: 1,
    successRate: {
      base: 0.5,
      slope: 0.005,
      min: 0.1,
      max: 1.0,
    },
    betterStatInheritance: {
      k: 0.01,
    },
    injuryBreedRateMultiplier: 0.5, // 受伤猫繁殖成功率减半
    mutation: {
      enabled: false,
      mutationRate: 0.0,
      mutationRange: { min: -1, max: 1 },
    },
  },

  // ========== 近亲繁殖惩罚 ==========
  inbreeding: {
    calculation: {
      maxDepth: 10,
    },
    tiers: [
      {
        name: 'none',
        maxCOI: 0.05,
        effects: {},
      },
      {
        name: 'mild',
        maxCOI: 0.125,
        effects: {
          statReductionChance: 0.20,
          statReductionCount: 1,
          statReductionAmount: 1,
          lifespanReduction: 2,
        },
      },
      {
        name: 'moderate',
        maxCOI: 0.25,
        effects: {
          statReductionChance: 0.50,
          statReductionCount: { min: 1, max: 2 },
          statReductionAmount: 1,
          lifespanReduction: 5,
          disorderChance: 0.15,
        },
      },
      {
        name: 'severe',
        maxCOI: 1.0,
        effects: {
          statReductionChance: 0.80,
          statReductionCount: { min: 2, max: 3 },
          statReductionAmount: { min: 1, max: 2 },
          lifespanReduction: 10,
          disorderChance: 0.30,
        },
      },
    ],
    birthDefect: {
      base: 0.02,
      coefficient: 0.4,
      threshold: 0.2,
    },
    disorders: [
      { id: 'short_lived', name: '短寿', effect: { lifespanReduction: 3 } },
      { id: 'frail', name: '虚弱', effect: { statModifier: { random: -1 } } },
      { id: 'infertile', name: '不育', effect: { breedRateMultiplier: 0.5 } },
      {
        id: 'sickly',
        name: '体弱',
        effect: { lifespanReduction: 5, statModifier: { con: -1 } },
      },
    ],
  },

  // ========== 寿命系统 ==========
  lifespan: {
    base: 25,
    attrBonusCoeff: 2 / 3,
    inbreedingPenaltyCoeff: 20,
    hardMin: 15,
    hardMax: 45,
  },

  // ========== 拥挤与打架 ==========
  crowding: {
    baseCapacity: 10,
    comfortPenaltyPerCard: 3,
    fighting: {
      frequency: 0.5,
      powerRandomFactor: 3,
      outcomes: [
        { type: 'death', probability: 0.15 },
        { type: 'heavy_injury', probability: 0.25, effect: { statReduction: 2, recoveryDays: 3 } },
        { type: 'light_injury', probability: 0.35, effect: { statReduction: 1, recoveryDays: 1 } },
        { type: 'unscathed', probability: 0.25 },
      ],
    },
  },

  // ========== 经济系统 ==========
  economy: {
    sellValue: {
      minAge: 5,
      base: 10,
      statValueCoeff: 2,
    },
    food: {
      costPerUnit: 0.2, // 1 钱币 = 5 食物
      dailyConsumption: 1,
      starvationKillCount: 1,
      starvationPriority: 'lowest_stat',
    },
    furniture: [
      { id: 'cat_tree', name: '猫爬架', cost: 15, attraction: 5, comfort: 0, capacityBonus: 0 },
      { id: 'cat_bed', name: '猫窝', cost: 20, attraction: 0, comfort: 5, capacityBonus: 2 },
      { id: 'blanket', name: '毛毯', cost: 10, attraction: 0, comfort: 3, capacityBonus: 0 },
      { id: 'villa', name: '猫别墅', cost: 50, attraction: 3, comfort: 3, capacityBonus: 5 },
    ],
  },

  // ========== 里程碑系统 ==========
  milestones: [
    {
      id: 'first_breed',
      name: '初次繁育',
      description: '首次成功繁殖后代',
      condition: { type: 'total_breeds', value: 1 },
    },
    {
      id: 'first_seven',
      name: '触及巅峰',
      description: '任一猫的任一属性达到 7',
      condition: { type: 'any_stat_reaches', value: 7 },
    },
    {
      id: 'genetic_perfect',
      name: '遗传完美',
      description: '某猫遗传属性全 7',
      condition: { type: 'all_stats_seven', geneticOnly: true },
    },
    {
      id: 'perfect_cat',
      name: '完美猫咪',
      description: '某猫实际属性也全 7（终极目标）',
      condition: { type: 'all_stats_seven', geneticOnly: false },
    },
    {
      id: 'dynasty_50',
      name: '五十代王朝',
      description: '培育出第 50 代猫',
      condition: { type: 'max_generation', value: 50 },
    },
    {
      id: 'centenarian',
      name: '百日老猫',
      description: '有猫活到最大寿命 45 天',
      condition: { type: 'cat_age', value: 45 },
    },
    {
      id: 'pedigree_scholar',
      name: '谱系学者',
      description: '谱系树超过 100 个节点',
      condition: { type: 'pedigree_nodes', value: 100 },
    },
    {
      id: 'big_family',
      name: '家族兴旺',
      description: '同时存活 30 只猫',
      condition: { type: 'alive_count', value: 30 },
    },
  ],

  // ========== 初始状态 ==========
  initialState: {
    food: 20,
    coins: 50,
    day: 1,
    furniture: [],
  },
};
