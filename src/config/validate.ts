// src/config/validate.ts
// 配置校验：在开发时确保配置数值合理

import { gameConfig } from './gameConfig';

export function validateConfig(): string[] {
  const errors: string[] = [];
  const c = gameConfig;

  // 属性值约束
  if (c.stats.minValue < 1) errors.push('stats.minValue 必须 >= 1');
  if (c.stats.maxValue < c.stats.minValue) errors.push('stats.maxValue 必须 >= minValue');
  if (c.stats.maxTotal < c.stats.names.length * c.stats.minValue) {
    errors.push('stats.maxTotal 太小，无法满足所有属性最小值');
  }

  // 流浪猫生成数量
  if (c.generation.dailyCount.min < 0) errors.push('generation.dailyCount.min 必须 >= 0');
  if (c.generation.dailyCount.max < c.generation.dailyCount.min) {
    errors.push('generation.dailyCount.max 必须 >= min');
  }

  // 属性分布权重和必须为 100
  c.generation.statDistribution.forEach((tier, i) => {
    if (tier.weights.length !== c.stats.maxValue - c.stats.minValue + 1) {
      errors.push(`generation.statDistribution[${i}].weights 长度应为 ${c.stats.maxValue - c.stats.minValue + 1}`);
    }
    const sum = tier.weights.reduce((a, b) => a + b, 0);
    if (sum !== 100) {
      errors.push(`generation.statDistribution[${i}].weights 总和为 ${sum}，应为 100`);
    }
  });

  // 繁殖成功率
  const sr = c.breeding.successRate;
  if (sr.min < 0 || sr.max > 1) errors.push('breeding.successRate 范围应在 [0,1]');
  if (sr.min > sr.max) errors.push('breeding.successRate.min 必须 <= max');

  // 近亲惩罚层级必须按 COI 升序且覆盖 [0, 1]
  const tiers = c.inbreeding.tiers;
  if (tiers.length === 0) {
    errors.push('inbreeding.tiers 不能为空');
  } else {
    if (tiers[0].maxCOI <= 0) errors.push('inbreeding.tiers[0].maxCOI 应 > 0');
    for (let i = 1; i < tiers.length; i++) {
      if (tiers[i].maxCOI <= tiers[i - 1].maxCOI) {
        errors.push(`inbreeding.tiers[${i}].maxCOI 必须大于前一层级`);
      }
    }
    if (tiers[tiers.length - 1].maxCOI < 1) {
      errors.push('inbreeding.tiers 最后一级 maxCOI 应覆盖到 1.0');
    }
  }

  // 打架后果概率和必须为 1
  const fightSum = c.crowding.fighting.outcomes.reduce((a, o) => a + o.probability, 0);
  if (Math.abs(fightSum - 1.0) > 0.001) {
    errors.push(`crowding.fighting.outcomes 概率总和为 ${fightSum}，应为 1.0`);
  }

  // 拥挤惩罚
  if (c.crowding.baseCapacity < 1) errors.push('crowding.baseCapacity 必须 >= 1');
  if (c.crowding.comfortPenaltyPerCard < 0) errors.push('crowding.comfortPenaltyPerCard 必须 >= 0');

  // 寿命约束
  const ls = c.lifespan;
  if (ls.hardMin < 1) errors.push('lifespan.hardMin 必须 >= 1');
  if (ls.hardMax < ls.hardMin) errors.push('lifespan.hardMax 必须 >= hardMin');

  // 经济
  if (c.economy.food.costPerUnit <= 0) errors.push('economy.food.costPerUnit 必须 > 0');
  if (c.economy.food.dailyConsumption <= 0) errors.push('economy.food.dailyConsumption 必须 > 0');
  if (c.economy.sellValue.minAge < 0) errors.push('economy.sellValue.minAge 必须 >= 0');

  // 家具 id 唯一
  const furnitureIds = c.economy.furniture.map((f) => f.id);
  if (new Set(furnitureIds).size !== furnitureIds.length) {
    errors.push('economy.furniture 中存在重复 id');
  }

  // 里程碑 id 唯一
  const milestoneIds = c.milestones.map((m) => m.id);
  if (new Set(milestoneIds).size !== milestoneIds.length) {
    errors.push('milestones 中存在重复 id');
  }

  // 初始家具 id 必须存在于家具定义中
  c.initialState.furniture.forEach((fid) => {
    if (!c.economy.furniture.find((f) => f.id === fid)) {
      errors.push(`initialState.furniture 中存在未定义的家具 id: ${fid}`);
    }
  });

  return errors;
}

/** 在开发环境下断言配置有效，无效则抛出错误 */
export function assertConfigValid(): void {
  const errors = validateConfig();
  if (errors.length > 0) {
    throw new Error(`游戏配置校验失败:\n${errors.map((e) => '  - ' + e).join('\n')}`);
  }
}
