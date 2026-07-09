// src/engine/generation.ts
// 流浪猫生成规则 S

import { gameConfig, STAT_KEYS } from '../config';
import type { StatKey } from '../config/types';
import type { CatCard, Stats } from './types';
import { RNG, genId } from './rng';
import { generateCatName } from './names';


/** 根据吸引度计算档位索引 */
export function getAttractionTier(attraction: number): number {
  const width = gameConfig.generation.attractionTierWidth;
  const tier = Math.floor(attraction / width);
  const maxTier = gameConfig.generation.statDistribution.length - 1;
  return Math.min(tier, maxTier);
}

/** 根据档位权重生成单个属性值（1-7） */
function rollStat(rng: RNG, tier: number): number {
  const tiers = gameConfig.generation.statDistribution;
  const t = tiers[Math.min(tier, tiers.length - 1)];
  const idx = rng.weightedIndex(t.weights);
  return idx + gameConfig.stats.minValue; // weights 对应 1-7
}

/** 生成一组 5 个属性 */
function rollStats(rng: RNG, tier: number): Stats {
  const stats = {} as Stats;
  for (const key of STAT_KEYS) {
    stats[key] = rollStat(rng, tier);
  }
  return stats;
}

/** 应用总和约束：若超过 maxTotal，降低最高属性 */
function clampTotal(stats: Stats): Stats {
  const { maxTotal } = gameConfig.stats;
  let sum = STAT_KEYS.reduce((a, k) => a + stats[k], 0);
  if (sum <= maxTotal) return stats;

  const result = { ...stats };
  while (sum > maxTotal) {
    // 找到最高的可降低属性
    let bestKey: StatKey = STAT_KEYS[0];
    for (const k of STAT_KEYS) {
      if (result[k] > result[bestKey]) bestKey = k;
    }
    const reduce = Math.min(result[bestKey] - gameConfig.stats.minValue, sum - maxTotal);
    result[bestKey] -= reduce;
    sum -= reduce;
    if (reduce === 0) break;
  }
  return result;
}

/** 保底机制：高吸引度时有概率保证一个属性为 7 */
function applyGuaranteedSeven(rng: RNG, stats: Stats, tier: number): Stats {
  const { guaranteedSeven } = gameConfig.generation;
  const { minAttraction, probability, probabilityPerExtraTier } = guaranteedSeven;

  const attraction = tier * gameConfig.generation.attractionTierWidth;
  if (attraction < minAttraction) return stats;

  const extraTiers = tier - Math.floor(minAttraction / gameConfig.generation.attractionTierWidth);
  const p = probability + Math.max(0, extraTiers) * probabilityPerExtraTier;

  if (!rng.chance(p)) return stats;

  const result = { ...stats };
  const key = rng.pick(STAT_KEYS);
  result[key] = gameConfig.stats.maxValue;
  return result;
}

/** 生成一只流浪猫 */
export function generateStrayCat(rng: RNG, day: number, attraction: number, usedNames: Set<string>): CatCard {
  const tier = getAttractionTier(attraction);
  let stats = rollStats(rng, tier);
  stats = applyGuaranteedSeven(rng, stats, tier);
  stats = clampTotal(stats);

  const { base, attrBonusCoeff, inbreedingPenaltyCoeff, hardMin, hardMax } = gameConfig.lifespan;
  const statSum = STAT_KEYS.reduce((a, k) => a + stats[k], 0);
  const attrBonus = Math.floor((statSum - STAT_KEYS.length) * attrBonusCoeff);
  let maxLifespan = base + attrBonus - 0 * inbreedingPenaltyCoeff; // 流浪猫 COI=0
  maxLifespan = Math.max(hardMin, Math.min(hardMax, maxLifespan));

  // 流浪猫默认为成熟状态：已有一定年龄且可繁育
  const matureAge = rng.nextInt(3, 6);
  const matureBirthDay = day - matureAge;

  const name = generateCatName(rng, usedNames);
  usedNames.add(name);

  return {
    id: genId('cat'),
    name,
    generation: 1,
    geneticStats: { ...stats },
    actualStats: { ...stats },
    age: matureAge,
    maxLifespan,
    birthDay: matureBirthDay,
    parentId: null,
    inbreedingCoeff: 0,
    disorders: [],
    isStray: true,
    status: 'alive',
    canBreed: true, // 流浪猫默认成熟可繁育
    injuries: [],
  };
}

/** 每天生成 1-2 只流浪猫 */
export function generateDailyStrays(rng: RNG, day: number, attraction: number, usedNames: Set<string>): CatCard[] {
  const { min, max } = gameConfig.generation.dailyCount;
  const count = rng.nextInt(min, max);
  const cats: CatCard[] = [];
  for (let i = 0; i < count; i++) {
    cats.push(generateStrayCat(rng, day, attraction, usedNames));
  }
  return cats;
}
