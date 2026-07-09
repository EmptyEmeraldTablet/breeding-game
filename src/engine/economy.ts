// src/engine/economy.ts
// 经济系统：食物、钱币、买卖、家具

import { gameConfig, STAT_KEYS } from '../config';
import type { CatCard, PlacedFurniture } from './types';
import { RNG, genId } from './rng';

/** 计算送出猫的价值 */
export function calculateSellValue(cat: CatCard): number {
  const { base, statValueCoeff } = gameConfig.economy.sellValue;
  const statSum = STAT_KEYS.reduce((a, k) => a + cat.actualStats[k], 0);
  return Math.floor(base + statSum * statValueCoeff);
}

/** 检查猫是否可送出 */
export function canSell(cat: CatCard): boolean {
  return cat.status === 'alive' && cat.age >= gameConfig.economy.sellValue.minAge;
}

/** 食物换算：花 coins 买食物，返回 { food, cost } */
export function buyFood(coins: number, foodAmount: number): { food: number; cost: number } | null {
  const cost = foodAmount * gameConfig.economy.food.costPerUnit;
  if (cost > coins) return null;
  return { food: foodAmount, cost: Math.ceil(cost) };
}

/** 购买家具，返回新家具实例或 null（钱不够） */
export function buyFurniture(
  coins: number,
  furnitureDefId: string,
): PlacedFurniture | null {
  const def = gameConfig.economy.furniture.find((f) => f.id === furnitureDefId);
  if (!def) return null;
  if (coins < def.cost) return null;
  return {
    instanceId: genId('furniture'),
    defId: furnitureDefId,
  };
}

/** 每日食物消耗 */
export function calculateDailyFoodConsumption(aliveCount: number): number {
  return aliveCount * gameConfig.economy.food.dailyConsumption;
}

/** 选择饿死的猫（属性最低的） */
export function selectStarvationVictim(rng: RNG, aliveCats: CatCard[]): CatCard | null {
  if (aliveCats.length === 0) return null;
  // 按实际属性总和排序，选最低的；同分随机
  const sorted = [...aliveCats].sort((a, b) => {
    const sumA = STAT_KEYS.reduce((s, k) => s + a.actualStats[k], 0);
    const sumB = STAT_KEYS.reduce((s, k) => s + b.actualStats[k], 0);
    return sumA - sumB;
  });
  // 在最低分中随机选
  const lowest = sorted[0];
  const lowestSum = STAT_KEYS.reduce((s, k) => s + lowest.actualStats[k], 0);
  const candidates = sorted.filter(
    (c) => STAT_KEYS.reduce((s, k) => s + c.actualStats[k], 0) === lowestSum,
  );
  return rng.pick(candidates);
}
