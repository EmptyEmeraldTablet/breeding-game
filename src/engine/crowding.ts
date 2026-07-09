// src/engine/crowding.ts
// 拥挤与打架系统

import { gameConfig } from '../config';
import type { CatCard, PlacedFurniture, Injury, LogEntry } from './types';
import { RNG } from './rng';

/** 计算舒适容量（基础 + 家具加成） */
export function getComfortCapacity(furniture: PlacedFurniture[]): number {
  const base = gameConfig.crowding.baseCapacity;
  const bonus = furniture.reduce((sum, f) => {
    const def = gameConfig.economy.furniture.find((cfg) => cfg.id === f.defId);
    return sum + (def?.capacityBonus ?? 0);
  }, 0);
  return base + bonus;
}

/** 计算总舒适度（家具提供） */
export function getBaseComfort(furniture: PlacedFurniture[]): number {
  return furniture.reduce((sum, f) => {
    const def = gameConfig.economy.furniture.find((cfg) => cfg.id === f.defId);
    return sum + (def?.comfort ?? 0);
  }, 0);
}

/** 计算总吸引度（家具提供） */
export function getAttraction(furniture: PlacedFurniture[]): number {
  return furniture.reduce((sum, f) => {
    const def = gameConfig.economy.furniture.find((cfg) => cfg.id === f.defId);
    return sum + (def?.attraction ?? 0);
  }, 0);
}

/** 计算有效舒适度 = 家具舒适度 - 拥挤惩罚 */
export function getEffectiveComfort(furniture: PlacedFurniture[], aliveCardCount: number): number {
  const baseComfort = getBaseComfort(furniture);
  const capacity = getComfortCapacity(furniture);
  const overflow = Math.max(0, aliveCardCount - capacity);
  const penalty = overflow * gameConfig.crowding.comfortPenaltyPerCard;
  return baseComfort - penalty;
}

/** 判断是否存在拥挤 */
export function isOvercrowded(furniture: PlacedFurniture[], aliveCardCount: number): boolean {
  return aliveCardCount > getComfortCapacity(furniture);
}

/** 计算超额猫数 */
export function getOverflowCount(furniture: PlacedFurniture[], aliveCardCount: number): number {
  return Math.max(0, aliveCardCount - getComfortCapacity(furniture));
}

/** 计算战斗力 */
function calculatePower(rng: RNG, cat: CatCard): number {
  const { powerRandomFactor } = gameConfig.crowding.fighting;
  return cat.actualStats.str + cat.actualStats.con + rng.nextInt(0, powerRandomFactor);
}

/** 根据概率表抽取打架后果 */
function rollFightOutcome(rng: RNG): {
  type: 'death' | 'heavy_injury' | 'light_injury' | 'unscathed';
  injury?: Injury;
  day: number;
} {
  const outcomes = gameConfig.crowding.fighting.outcomes;
  const idx = rng.weightedIndex(outcomes.map((o) => o.probability));
  const outcome = outcomes[idx];
  const currentDay = 0; // 由调用方传入
  void currentDay;

  if (outcome.type === 'death') {
    return { type: 'death', day: 0 };
  }
  if (outcome.type === 'unscathed') {
    return { type: 'unscathed', day: 0 };
  }
  // 受伤
  const effect = outcome.effect!;
  return {
    type: outcome.type,
    injury: {
      statReduction: effect.statReduction,
      recoveryDays: effect.recoveryDays,
      inflictedDay: 0, // 由调用方设置
    },
    day: 0,
  };
}

/**
 * 执行夜晚打架结算
 * 返回：{ deadCatIds, updatedCats, logs }
 * updatedCats 是受伤猫的更新（仅 injuries 字段），死亡猫的 id 列表
 */
export function resolveFights(
  rng: RNG,
  aliveCats: CatCard[],
  furniture: PlacedFurniture[],
  day: number,
): { deadCatIds: string[]; injuries: Map<string, Injury>; logs: LogEntry[] } {
  const logs: LogEntry[] = [];
  const deadCatIds: string[] = [];
  const injuries = new Map<string, Injury>();
  const overflow = getOverflowCount(furniture, aliveCats.length);

  if (overflow <= 0) return { deadCatIds, injuries, logs };

  const fightCount = Math.floor(overflow * gameConfig.crowding.fighting.frequency);
  if (fightCount === 0) return { deadCatIds, injuries, logs };

  for (let i = 0; i < fightCount; i++) {
    if (aliveCats.length < 2) break;

    // 随机选取 2 只猫
    const [cat1, cat2] = rng.sample(aliveCats, 2);
    const power1 = calculatePower(rng, cat1);
    const power2 = calculatePower(rng, cat2);

    // 败方
    const loser = power1 < power2 ? cat1 : cat2;
    const winnerName = (power1 < power2 ? cat2 : cat1).name;

    const result = rollFightOutcome(rng);

    if (result.type === 'death') {
      deadCatIds.push(loser.id);
      logs.push({
        day,
        type: 'fight',
        message: `${loser.name} 与 ${winnerName} 打架，${loser.name} 不幸死亡`,
      });
    } else if (result.injury) {
      const injury: Injury = {
        ...result.injury,
        inflictedDay: day,
      };
      injuries.set(loser.id, injury);
      const injuryDesc =
        result.type === 'heavy_injury' ? '重伤' : '轻伤';
      logs.push({
        day,
        type: 'fight',
        message: `${loser.name} 与 ${winnerName} 打架，${loser.name} ${injuryDesc}（繁殖概率降低，${injury.recoveryDays} 天恢复）`,
      });
    } else {
      logs.push({
        day,
        type: 'fight',
        message: `${loser.name} 与 ${winnerName} 打架，双方均无大碍`,
      });
    }
  }

  return { deadCatIds, injuries, logs };
}
