// src/engine/gameLoop.ts
// 每日游戏循环编排

import { gameConfig, STAT_KEYS } from '../config';
import type { CatCard, GameState, LogEntry } from './types';
import { RNG, randomSeed } from './rng';
import { generateDailyStrays } from './generation';
import { breed, checkBreedCooldown } from './breeding';
import { getEffectiveComfort, getAttraction, resolveFights } from './crowding';
import { isDeadOfOldAge } from './lifespan';
import { calculateDailyFoodConsumption, selectStarvationVictim } from './economy';
import { checkMilestones, countPedigreeNodes } from './milestones';

/** 创建初始游戏状态 */
export function createInitialState(seed?: number): GameState {
  const rngSeed = seed ?? randomSeed();
  const { food, coins, day, furniture: furnitureIds } = gameConfig.initialState;

  return {
    day,
    food,
    coins,
    cards: [],
    pendingStrays: [],
    breedingPairs: [],
    furniture: furnitureIds.map((defId, i) => ({
      instanceId: `init_furniture_${i}`,
      defId,
    })),
    milestones: [],
    log: [],
    rngSeed,
    totalBreeds: 0,
    lastSaved: Date.now(),
  };
}

/** 获取存活猫列表 */
export function getAliveCats(state: GameState): CatCard[] {
  return state.cards.filter((c) => c.status === 'alive');
}

/** 构建 catMap 用于 COI 计算 */
function buildCatMap(cards: CatCard[]): Map<string, CatCard> {
  const map = new Map<string, CatCard>();
  for (const c of cards) map.set(c.id, c);
  return map;
}

/** 从游戏状态中提取所有已使用的猫名（含待领养、存活、墓地、已送出） */
function collectUsedNames(state: GameState): Set<string> {
  const names = new Set<string>();
  for (const c of state.cards) names.add(c.name);
  for (const c of state.pendingStrays) names.add(c.name);
  return names;
}

/**
 * 生成当天流浪猫到待领养队列。
 * 在新游戏开始 / 推进到新一天时调用。
 */
export function generatePendingStrays(state: GameState, rng: RNG): GameState {
  const attraction = getAttraction(state.furniture);
  const usedNames = collectUsedNames(state);
  const strays = generateDailyStrays(rng, state.day, attraction, usedNames);

  if (strays.length === 0) return state;

  return {
    ...state,
    pendingStrays: [...state.pendingStrays, ...strays],
    log: [
      ...state.log,
      ...strays.map((s) => ({
        day: state.day,
        type: 'generation' as const,
        message: `一只流浪猫 ${s.name} 来到了你的门前`,
      })),
    ],
  };
}

/** 玩家操作：领养流浪猫 */
export function adoptStray(state: GameState, catId: string): GameState {
  const stray = state.pendingStrays.find((c) => c.id === catId);
  if (!stray) return state;

  return {
    ...state,
    cards: [...state.cards, { ...stray }],
    pendingStrays: state.pendingStrays.filter((c) => c.id !== catId),
    log: [
      ...state.log,
      { day: state.day, type: 'generation', message: `收养了流浪猫 ${stray.name}` },
    ],
  };
}

/** 玩家操作：拒绝流浪猫（让它离开） */
export function rejectStray(state: GameState, catId: string): GameState {
  const stray = state.pendingStrays.find((c) => c.id === catId);
  if (!stray) return state;

  return {
    ...state,
    pendingStrays: state.pendingStrays.filter((c) => c.id !== catId),
    log: [
      ...state.log,
      { day: state.day, type: 'generation', message: `${stray.name} 离开了` },
    ],
  };
}

/**
 * 夜晚结算阶段：食物 → 打架 → 繁殖（多对） → 年龄增长 → 里程碑
 */
export function resolveNight(state: GameState, rng: RNG): GameState {
  const logs: LogEntry[] = [];
  const cards = state.cards.map((c) => ({ ...c, injuries: [...c.injuries] }));
  let food = state.food;
  let coins = state.coins;
  let totalBreeds = state.totalBreeds;
  const day = state.day;

  // ===== 1. 食物消耗 =====
  const aliveCatsBefore = cards.filter((c) => c.status === 'alive');
  const consumption = calculateDailyFoodConsumption(aliveCatsBefore.length);
  food -= consumption;

  if (food < 0) {
    food = 0;
    const killCount = gameConfig.economy.food.starvationKillCount;
    for (let i = 0; i < killCount && aliveCatsBefore.length > 0; i++) {
      const currentAlive = cards.filter((c) => c.status === 'alive');
      if (currentAlive.length === 0) break;
      const victim = selectStarvationVictim(rng, currentAlive);
      if (victim) {
        const cat = cards.find((c) => c.id === victim.id)!;
        cat.status = 'dead';
        logs.push({
          day,
          type: 'starvation',
          message: `${cat.name} 因食物不足饿死`,
        });
      }
    }
  }

  // ===== 2. 拥挤与打架 =====
  const aliveAfterStarvation = cards.filter((c) => c.status === 'alive');
  const fightResult = resolveFights(rng, aliveAfterStarvation, state.furniture, day);
  logs.push(...fightResult.logs);

  const deadSet = new Set(fightResult.deadCatIds);
  for (const cat of cards) {
    if (deadSet.has(cat.id)) {
      cat.status = 'dead';
    }
    const injury = fightResult.injuries.get(cat.id);
    if (injury) {
      cat.injuries.push(injury);
    }
  }

  // ===== 3. 繁殖（多对） =====
  const aliveAfterFights = cards.filter((c) => c.status === 'alive');
  const catMap = buildCatMap(cards);
  const newChildren: CatCard[] = [];
  const effectiveComfort = getEffectiveComfort(state.furniture, aliveAfterFights.length);
  const usedNames = collectUsedNames(state);

  for (const pair of state.breedingPairs) {
    const [id1, id2] = pair;
    if (!id1 || !id2) continue;

    const parent1 = catMap.get(id1);
    const parent2 = catMap.get(id2);
    if (!parent1 || !parent2) continue;
    if (parent1.status !== 'alive' || parent2.status !== 'alive') continue;

    const child = breed(rng, parent1, parent2, effectiveComfort, catMap, day, usedNames);
    if (child) {
      newChildren.push(child);
      totalBreeds++;
      logs.push({
        day,
        type: 'breeding',
        message: `${parent1.name} 与 ${parent2.name} 繁育出后代 ${child.name}（COI: ${(child.inbreedingCoeff * 100).toFixed(1)}%）`,
      });
    } else {
      logs.push({
        day,
        type: 'breeding',
        message: `${parent1.name} 与 ${parent2.name} 繁殖失败`,
      });
    }
  }

  // ===== 4. 年龄增长 + 受伤恢复 + 衰老死亡 =====
  const allCards = [...cards, ...newChildren];
  for (const cat of allCards) {
    if (cat.status !== 'alive') continue;
    // 新生儿（今天出生）不增长年龄
    const isNewborn = cat.birthDay === day && !cat.isStray;
    if (!isNewborn) {
      cat.age += 1;
    }
    // 受伤恢复
    cat.injuries = cat.injuries
      .map((inj) => ({ ...inj, recoveryDays: inj.recoveryDays - 1 }))
      .filter((inj) => inj.recoveryDays > 0);
    // 繁殖冷却检查：流浪猫始终可繁育；家养猫需过冷却
    if (cat.isStray) {
      cat.canBreed = true;
    } else {
      cat.canBreed = checkBreedCooldown(cat, day);
    }
    // 衰老死亡
    if (isDeadOfOldAge(cat)) {
      cat.status = 'dead';
      logs.push({
        day,
        type: 'death',
        message: `${cat.name} 因衰老去世（活了 ${cat.age} 天）`,
      });
    }
  }

  // ===== 5. 清理繁殖槽中已死亡/已送出的猫 =====
  const validIds = new Set(allCards.filter((c) => c.status === 'alive').map((c) => c.id));
  const cleanedPairs = state.breedingPairs
    .map(([a, b]) => [
      a && validIds.has(a) ? a : null,
      b && validIds.has(b) ? b : null,
    ] as [string | null, string | null])
    .filter((p) => p[0] !== null || p[1] !== null);

  // ===== 6. 里程碑检查 =====
  const finalAlive = allCards.filter((c) => c.status === 'alive');
  const newMilestones = checkMilestones(
    { ...state, cards: allCards, totalBreeds },
    {
      totalBreeds,
      aliveCats: finalAlive,
      allCats: allCards,
      pedigreeNodeCount: countPedigreeNodes(allCards),
    },
  );

  for (const m of newMilestones) {
    const def = gameConfig.milestones.find((md) => md.id === m.id);
    logs.push({
      day,
      type: 'milestone',
      message: `🏆 达成里程碑：${def?.name ?? m.id} —— ${def?.description ?? ''}`,
    });
  }

  return {
    ...state,
    cards: allCards,
    breedingPairs: cleanedPairs,
    food,
    coins,
    totalBreeds,
    milestones: [...state.milestones, ...newMilestones],
    log: [...state.log, ...logs].slice(-200),
    lastSaved: Date.now(),
  };
}

/**
 * 推进到下一天
 * 1. 清理未收养的门口流浪猫（自动离开）
 * 2. 夜晚结算（当前天）
 * 3. day + 1
 * 4. 生成新一天的待领养流浪猫
 */
export function advanceDay(state: GameState, rng: RNG): GameState {
  // 清理未收养的门口流浪猫
  let working = state;
  if (working.pendingStrays.length > 0) {
    const leaving = working.pendingStrays.map((s) => s.name);
    working = {
      ...working,
      pendingStrays: [],
      log: [
        ...working.log,
        ...leaving.map((name) => ({
          day: working.day,
          type: 'generation' as const,
          message: `${name} 未经收养，已离开`,
        })),
      ],
    };
  }

  // 夜晚结算
  working = resolveNight(working, rng);
  // 推进天数
  working = { ...working, day: working.day + 1 };
  // 生成新一天的流浪猫到待领养队列
  working = generatePendingStrays(working, rng);
  return working;
}

/** 玩家操作：下葬死亡猫（拖动到墓地） */
export function buryCat(state: GameState, catId: string): GameState {
  const cat = state.cards.find((c) => c.id === catId);
  if (!cat || cat.status !== 'dead') return state;

  return {
    ...state,
    cards: state.cards.map((c) => (c.id === catId ? { ...c, status: 'graveyard' as const } : c)),
    log: [
      ...state.log,
      { day: state.day, type: 'death', message: `${cat.name} 已安葬入墓地` },
    ],
  };
}

/** 玩家操作：送出猫 */
export function sellCat(state: GameState, catId: string): GameState {
  const cat = state.cards.find((c) => c.id === catId);
  if (!cat || cat.status !== 'alive') return state;

  if (cat.age < gameConfig.economy.sellValue.minAge) return state;

  const value = Math.floor(
    gameConfig.economy.sellValue.base +
      STAT_KEYS.reduce((a, k) => a + cat.actualStats[k], 0) * gameConfig.economy.sellValue.statValueCoeff,
  );

  // 同时从繁殖槽中移除
  const cleanedPairs = state.breedingPairs.map(([a, b]) => [
    a === catId ? null : a,
    b === catId ? null : b,
  ] as [string | null, string | null]);

  return {
    ...state,
    coins: state.coins + value,
    cards: state.cards.map((c) => (c.id === catId ? { ...c, status: 'sent' as const } : c)),
    breedingPairs: cleanedPairs,
    log: [
      ...state.log,
      { day: state.day, type: 'sell', message: `送出 ${cat.name}，获得 ${value} 钱币` },
    ],
  };
}

/** 玩家操作：购买食物 */
export function purchaseFood(state: GameState, amount: number): GameState {
  const cost = Math.ceil(amount * gameConfig.economy.food.costPerUnit);
  if (cost > state.coins) return state;

  return {
    ...state,
    coins: state.coins - cost,
    food: state.food + amount,
    log: [
      ...state.log,
      { day: state.day, type: 'buy', message: `购买 ${amount} 食物，花费 ${cost} 钱币` },
    ],
  };
}

/** 玩家操作：购买家具 */
export function purchaseFurniture(state: GameState, defId: string): GameState {
  const def = gameConfig.economy.furniture.find((f) => f.id === defId);
  if (!def || state.coins < def.cost) return state;

  return {
    ...state,
    coins: state.coins - def.cost,
    furniture: [
      ...state.furniture,
      { instanceId: `furn_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`, defId },
    ],
    log: [
      ...state.log,
      { day: state.day, type: 'buy', message: `购买 ${def.name}，花费 ${def.cost} 钱币` },
    ],
  };
}

/** 玩家操作：添加一个空的繁殖对 */
export function addBreedingPair(state: GameState): GameState {
  return {
    ...state,
    breedingPairs: [...state.breedingPairs, [null, null]],
  };
}

/** 玩家操作：移除指定繁殖对 */
export function removeBreedingPair(state: GameState, pairIndex: number): GameState {
  return {
    ...state,
    breedingPairs: state.breedingPairs.filter((_, i) => i !== pairIndex),
  };
}

/** 玩家操作：设置繁殖对的某个槽位 */
export function setBreedingPairSlot(
  state: GameState,
  pairIndex: number,
  slotIndex: 0 | 1,
  catId: string | null,
): GameState {
  const newPairs = state.breedingPairs.map((p, i) => {
    if (i !== pairIndex) return p;
    const newPair: [string | null, string | null] = [...p];
    newPair[slotIndex] = catId;
    return newPair;
  });
  return { ...state, breedingPairs: newPairs };
}

/** 玩家操作：从所有繁殖槽中移除某只猫（拖出繁殖槽） */
export function removeCatFromBreeding(state: GameState, catId: string): GameState {
  const newPairs = state.breedingPairs.map(([a, b]) => [
    a === catId ? null : a,
    b === catId ? null : b,
  ] as [string | null, string | null]);
  // 移除全空的繁殖对
  const filtered = newPairs.filter((p) => p[0] !== null || p[1] !== null);
  return { ...state, breedingPairs: filtered };
}
