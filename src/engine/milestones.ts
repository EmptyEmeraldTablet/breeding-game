// src/engine/milestones.ts
// 里程碑系统

import { gameConfig, STAT_KEYS } from '../config';
import type { CatCard, GameState, MilestoneRecord } from './types';

export interface MilestoneContext {
  totalBreeds: number;
  aliveCats: CatCard[];
  allCats: CatCard[];
  pedigreeNodeCount: number;
}

function getConditionChecker(
  condition: (typeof gameConfig.milestones)[number]['condition'],
): (ctx: MilestoneContext) => boolean {
  switch (condition.type) {
    case 'total_breeds':
      return (ctx) => ctx.totalBreeds >= (condition.value ?? 0);
    case 'any_stat_reaches':
      return (ctx) =>
        ctx.aliveCats.some((c) =>
          STAT_KEYS.some((k) => c.actualStats[k] >= (condition.value ?? 7)),
        );
    case 'all_stats_seven':
      return (ctx) => {
        const target = gameConfig.stats.maxValue;
        return ctx.allCats.some((c) => {
          const stats = condition.geneticOnly ? c.geneticStats : c.actualStats;
          return STAT_KEYS.every((k) => stats[k] >= target);
        });
      };
    case 'max_generation':
      return (ctx) => ctx.allCats.some((c) => c.generation >= (condition.value ?? 0));
    case 'cat_age':
      return (ctx) => ctx.allCats.some((c) => c.age >= (condition.value ?? 0));
    case 'pedigree_nodes':
      return (ctx) => ctx.pedigreeNodeCount >= (condition.value ?? 0);
    case 'alive_count':
      return (ctx) => ctx.aliveCats.length >= (condition.value ?? 0);
    default:
      return () => false;
  }
}

/**
 * 检查所有里程碑，返回新达成的里程碑列表。
 * 排除已达成的。
 */
export function checkMilestones(
  state: GameState,
  ctx: MilestoneContext,
): MilestoneRecord[] {
  const achieved = new Set(state.milestones.map((m) => m.id));
  const newRecords: MilestoneRecord[] = [];

  for (const def of gameConfig.milestones) {
    if (achieved.has(def.id)) continue;
    const checker = getConditionChecker(def.condition);
    if (checker(ctx)) {
      newRecords.push({ id: def.id, achievedDay: state.day });
    }
  }

  return newRecords;
}

/** 计算谱系树节点数（所有猫 + 所有祖先） */
export function countPedigreeNodes(allCats: CatCard[]): number {
  const catMap = new Map(allCats.map((c) => [c.id, c]));
  const visited = new Set<string>();

  function visit(id: string) {
    if (visited.has(id)) return;
    visited.add(id);
    const cat = catMap.get(id);
    if (cat?.parentId) {
      visit(cat.parentId[0]);
      visit(cat.parentId[1]);
    }
  }

  for (const cat of allCats) {
    visit(cat.id);
  }

  return visited.size;
}
