// src/engine/breeding.ts
// 繁殖逻辑

import { gameConfig, STAT_KEYS } from '../config';
import type { CatCard, Stats } from './types';
import { RNG, genId } from './rng';
import { calculateCOI, applyInbreedingPenalty } from './inbreeding';
import { calculateMaxLifespan } from './lifespan';
import { generateCatName } from './names';



/** 计算有效繁殖成功率（考虑受伤影响） */
export function getEffectiveBreedRate(cat: CatCard): number {
  const multiplier = cat.injuries.length > 0 ? gameConfig.breeding.injuryBreedRateMultiplier : 1;
  const disorderMultiplier = cat.disorders.reduce((m, d) => m * d.breedRateMultiplier, 1);
  return multiplier * disorderMultiplier;
}

/** 繁殖成功率 */
export function calculateBreedSuccessChance(
  parent1: CatCard,
  parent2: CatCard,
  effectiveComfort: number,
): number {
  const { base, slope, min, max } = gameConfig.breeding.successRate;
  const rate = Math.min(max, Math.max(min, base + slope * effectiveComfort));
  // 受伤和缺陷影响双方繁殖概率
  return rate * getEffectiveBreedRate(parent1) * getEffectiveBreedRate(parent2);
}

/** 判断繁殖是否成功 */
export function rollBreedSuccess(
  rng: RNG,
  parent1: CatCard,
  parent2: CatCard,
  effectiveComfort: number,
): boolean {
  return rng.chance(calculateBreedSuccessChance(parent1, parent2, effectiveComfort));
}

/** 取优概率 */
export function calculateBetterStatChance(effectiveComfort: number): number {
  const { k } = gameConfig.breeding.betterStatInheritance;
  return (1 + k * effectiveComfort) / (2 + k * effectiveComfort);
}

/** 遗传单个属性 */
function inheritStat(
  rng: RNG,
  parent1Val: number,
  parent2Val: number,
  betterChance: number,
): number {
  if (rng.chance(betterChance)) {
    return Math.max(parent1Val, parent2Val);
  }
  return rng.chance(0.5) ? parent1Val : parent2Val;
}

/** 遗传全部属性 */
function inheritStats(rng: RNG, p1: Stats, p2: Stats, betterChance: number): Stats {
  const result = {} as Stats;
  for (const key of STAT_KEYS) {
    result[key] = inheritStat(rng, p1[key], p2[key], betterChance);
  }
  return result;
}

/**
 * 尝试繁殖两只猫，返回后代（若成功）或 null。
 * 注意：此函数不修改父母状态，只生成新卡牌。
 */
export function breed(
  rng: RNG,
  parent1: CatCard,
  parent2: CatCard,
  effectiveComfort: number,
  allCats: Map<string, CatCard>,
  day: number,
  usedNames: Set<string>,
): CatCard | null {
  // 检查可繁殖
  if (!parent1.canBreed || !parent2.canBreed) return null;
  if (parent1.status !== 'alive' || parent2.status !== 'alive') return null;

  // 繁殖成功判定
  if (!rollBreedSuccess(rng, parent1, parent2, effectiveComfort)) return null;

  // 属性遗传
  const betterChance = calculateBetterStatChance(effectiveComfort);
  const geneticStats = inheritStats(rng, parent1.geneticStats, parent2.geneticStats, betterChance);

  // 变异系统（预留，当前关闭）
  if (gameConfig.breeding.mutation.enabled) {
    const { mutationRate, mutationRange } = gameConfig.breeding.mutation;
    for (const key of STAT_KEYS) {
      if (rng.chance(mutationRate)) {
        const delta = rng.nextInt(mutationRange.min, mutationRange.max);
        geneticStats[key] = Math.max(
          gameConfig.stats.minValue,
          Math.min(gameConfig.stats.maxValue, geneticStats[key] + delta),
        );
      }
    }
  }

  // 计算后代 COI
  const childPartial = { parentId: [parent1.id, parent2.id] as [string, string] };
  const coi = calculateCOI(childPartial, allCats);

  // 应用近亲惩罚
  const { actualStats, lifespanReduction, disorders } = applyInbreedingPenalty(rng, geneticStats, coi);

  // 计算寿命
  const maxLifespan = calculateMaxLifespan(actualStats, coi, disorders, lifespanReduction);

  const generation = Math.max(parent1.generation, parent2.generation) + 1;

  const name = generateCatName(rng, usedNames);
  usedNames.add(name);

  return {
    id: genId('cat'),
    name,
    generation,
    geneticStats,
    actualStats,
    age: 0,
    maxLifespan,
    birthDay: day,
    parentId: [parent1.id, parent2.id],
    inbreedingCoeff: coi,
    disorders,
    isStray: false,
    status: 'alive',
    canBreed: false, // 出生后需冷却
    injuries: [],
  };
}

/** 检查猫是否度过繁殖冷却 */
export function checkBreedCooldown(cat: CatCard, currentDay: number): boolean {
  const cooldown = gameConfig.breeding.cooldownDays;
  return currentDay - cat.birthDay >= cooldown;
}
