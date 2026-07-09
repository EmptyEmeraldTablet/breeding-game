// src/engine/inbreeding.ts
// 近亲繁殖系数（COI）计算与惩罚判定

import { gameConfig, STAT_KEYS } from '../config';
import type { StatKey } from '../config/types';
import type { CatCard, Disorder, Stats } from './types';
import { RNG, genId } from './rng';

/**
 * 获取某只猫的所有祖先（含代数信息），用于 COI 计算。
 * 返回 Map<ancestorId, { depth: 最小代数, ancestor: CatCard }>
 */
function getAncestors(
  catId: string | null,
  allCats: Map<string, CatCard>,
  maxDepth: number,
  visited: Set<string> = new Set(),
): Map<string, { depth: number; ancestor: CatCard }> {
  const result = new Map<string, { depth: number; ancestor: CatCard }>();
  if (catId === null || maxDepth <= 0) return result;
  if (visited.has(catId)) return result;
  visited.add(catId);

  const cat = allCats.get(catId);
  if (!cat) return result;

  // 自身作为 1 代祖先
  result.set(catId, { depth: 1, ancestor: cat });

  // 递归向上
  if (cat.parentId) {
    const paternal = getAncestors(cat.parentId[0], allCats, maxDepth - 1, new Set(visited));
    const maternal = getAncestors(cat.parentId[1], allCats, maxDepth - 1, new Set(visited));
    for (const [id, info] of paternal) {
      const existing = result.get(id);
      if (!existing || info.depth + 1 < existing.depth) {
        result.set(id, { depth: info.depth + 1, ancestor: info.ancestor });
      }
    }
    for (const [id, info] of maternal) {
      const existing = result.get(id);
      if (!existing || info.depth + 1 < existing.depth) {
        result.set(id, { depth: info.depth + 1, ancestor: info.ancestor });
      }
    }
  }

  return result;
}

/**
 * 计算 COI（近亲繁殖系数）
 * Wright 公式: F = Σ (1/2)^(n1+n2+1) × (1 + Fa)
 * n1, n2: 父母到共同祖先的代数
 * Fa: 共同祖先自身的 COI
 */
export function calculateCOI(
  cat: { parentId: [string, string] | null },
  allCats: Map<string, CatCard>,
  maxDepth: number = gameConfig.inbreeding.calculation.maxDepth,
): number {
  if (!cat.parentId) return 0;

  const paternalAncestors = getAncestors(cat.parentId[0], allCats, maxDepth);
  const maternalAncestors = getAncestors(cat.parentId[1], allCats, maxDepth);

  if (paternalAncestors.size === 0 || maternalAncestors.size === 0) return 0;

  let coi = 0;
  for (const [ancestorId, paternalInfo] of paternalAncestors) {
    const maternalInfo = maternalAncestors.get(ancestorId);
    if (!maternalInfo) continue;

    // depth=1 表示父母自身（0 代距离），depth=2 表示祖父母（1 代距离）
    const n1 = paternalInfo.depth - 1; // 父方到共同祖先的代数
    const n2 = maternalInfo.depth - 1; // 母方到共同祖先的代数
    const Fa = paternalInfo.ancestor.inbreedingCoeff; // 共同祖先自身 COI

    coi += Math.pow(0.5, n1 + n2 + 1) * (1 + Fa);
  }

  return Math.min(coi, 1.0);
}

/** 根据 COI 值获取惩罚层级 */
export function getInbreedingTier(coi: number) {
  const tiers = gameConfig.inbreeding.tiers;
  for (const tier of tiers) {
    if (coi < tier.maxCOI) return tier;
  }
  return tiers[tiers.length - 1];
}

/** 从 count 配置解析实际数量（支持 {min,max} 或数字） */
function resolveCount(count: number | { min: number; max: number }, rng: RNG): number {
  if (typeof count === 'number') return count;
  return rng.nextInt(count.min, count.max);
}

/** 应用近亲惩罚到实际属性 */
export function applyInbreedingPenalty(
  rng: RNG,
  geneticStats: Stats,
  coi: number,
): { actualStats: Stats; lifespanReduction: number; disorders: Disorder[] } {
  const tier = getInbreedingTier(coi);
  const effects = tier.effects;
  const actualStats = { ...geneticStats };
  let lifespanReduction = 0;
  const disorders: Disorder[] = [];

  // 属性降低
  if (effects.statReductionChance && rng.chance(effects.statReductionChance)) {
    const count = effects.statReductionCount ? resolveCount(effects.statReductionCount, rng) : 0;
    const amount = effects.statReductionAmount
      ? typeof effects.statReductionAmount === 'number'
        ? effects.statReductionAmount
        : rng.nextInt(effects.statReductionAmount.min, effects.statReductionAmount.max)
      : 1;

    const keys = rng.sample(STAT_KEYS, Math.min(count, STAT_KEYS.length));
    for (const k of keys) {
      actualStats[k] = Math.max(gameConfig.stats.minValue, actualStats[k] - amount);
    }
  }

  // 寿命惩罚
  if (effects.lifespanReduction) {
    lifespanReduction += effects.lifespanReduction;
  }

  // 出生缺陷
  if (effects.disorderChance && rng.chance(effects.disorderChance)) {
    disorders.push(rollDisorder(rng));
  }

  // 额外的出生缺陷公式: base + coeff × max(COI - threshold, 0)
  const { base, coefficient, threshold } = gameConfig.inbreeding.birthDefect;
  const defectChance = base + coefficient * Math.max(coi - threshold, 0);
  if (rng.chance(defectChance)) {
    disorders.push(rollDisorder(rng));
  }

  // 应用缺陷对实际属性的影响
  for (const disorder of disorders) {
    for (const [k, mod] of Object.entries(disorder.statModifier)) {
      const key = k as StatKey;
      actualStats[key] = Math.max(gameConfig.stats.minValue, actualStats[key] + (mod as number));
    }
  }

  return { actualStats, lifespanReduction, disorders };
}

/** 随机抽取一个缺陷 */
export function rollDisorder(rng: RNG): Disorder {
  const def = rng.pick(gameConfig.inbreeding.disorders);
  return {
    id: genId('disorder'),
    name: def.name,
    lifespanReduction: def.effect.lifespanReduction ?? 0,
    breedRateMultiplier: def.effect.breedRateMultiplier ?? 1,
    statModifier: { ...(def.effect.statModifier ?? {}) },
  };
}
