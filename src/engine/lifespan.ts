// src/engine/lifespan.ts
// 寿命计算

import { gameConfig, STAT_KEYS } from '../config';
import type { CatCard, Disorder, Stats } from './types';

/**
 * 计算最大寿命
 * maxLifespan = clamp(base + attrBonus - inbreedingPenalty - disorderPenalty, hardMin, hardMax)
 */
export function calculateMaxLifespan(
  actualStats: Stats,
  coi: number,
  disorders: Disorder[],
  extraLifespanReduction: number = 0,
): number {
  const { base, attrBonusCoeff, inbreedingPenaltyCoeff, hardMin, hardMax } = gameConfig.lifespan;

  const statSum = STAT_KEYS.reduce((a, k) => a + actualStats[k], 0);
  const minPossibleSum = STAT_KEYS.length * gameConfig.stats.minValue;
  const attrBonus = Math.floor((statSum - minPossibleSum) * attrBonusCoeff);

  const inbreedingPenalty = Math.floor(coi * inbreedingPenaltyCoeff);
  const disorderPenalty = disorders.reduce((sum, d) => sum + d.lifespanReduction, 0);

  const raw = base + attrBonus - inbreedingPenalty - disorderPenalty - extraLifespanReduction;
  return Math.max(hardMin, Math.min(hardMax, raw));
}

/** 检查猫是否因衰老死亡 */
export function isDeadOfOldAge(cat: CatCard): boolean {
  return cat.age >= cat.maxLifespan;
}
