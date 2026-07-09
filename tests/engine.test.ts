// tests/engine.test.ts
// 引擎核心逻辑测试：繁殖、寿命、拥挤

import { describe, it, expect } from 'vitest';
import { gameConfig } from '../src/config';
import { RNG } from '../src/engine/rng';
import { generateStrayCat } from '../src/engine/generation';
import { breed } from '../src/engine/breeding';
import { calculateMaxLifespan } from '../src/engine/lifespan';
import { getEffectiveComfort, getComfortCapacity, getAttraction } from '../src/engine/crowding';
import type { CatCard, PlacedFurniture } from '../src/engine/types';
import { STAT_KEYS } from '../src/config';

describe('generation', () => {
  it('生成的流浪猫属性应在合法范围内', () => {
    const rng = new RNG(1);
    const usedNames = new Set<string>();
    for (let i = 0; i < 50; i++) {
      const cat = generateStrayCat(rng, 0, 0, usedNames);
      for (const key of STAT_KEYS) {
        expect(cat.geneticStats[key]).toBeGreaterThanOrEqual(gameConfig.stats.minValue);
        expect(cat.geneticStats[key]).toBeLessThanOrEqual(gameConfig.stats.maxValue);
      }
      const sum = STAT_KEYS.reduce((a, k) => a + cat.geneticStats[k], 0);
      expect(sum).toBeLessThanOrEqual(gameConfig.stats.maxTotal);
    }
  });

  it('高吸引度应产生更高属性', () => {
    const rng = new RNG(2);
    const usedNames = new Set<string>();
    let lowSum = 0;
    let highSum = 0;
    for (let i = 0; i < 100; i++) {
      const lowCat = generateStrayCat(rng, 0, 0, usedNames);
      const highCat = generateStrayCat(rng, 0, 100, usedNames);
      lowSum += STAT_KEYS.reduce((a, k) => a + lowCat.geneticStats[k], 0);
      highSum += STAT_KEYS.reduce((a, k) => a + highCat.geneticStats[k], 0);
    }
    expect(highSum).toBeGreaterThan(lowSum);
  });

  it('流浪猫默认应成熟可繁育', () => {
    const rng = new RNG(3);
    const usedNames = new Set<string>();
    for (let i = 0; i < 20; i++) {
      const cat = generateStrayCat(rng, 5, 0, usedNames);
      expect(cat.canBreed).toBe(true);
      expect(cat.isStray).toBe(true);
      expect(cat.age).toBeGreaterThanOrEqual(3); // 成熟年龄
    }
  });

  it('生成的名字不应重复', () => {
    const rng = new RNG(4);
    const usedNames = new Set<string>();
    const names = new Set<string>();
    for (let i = 0; i < 100; i++) {
      const cat = generateStrayCat(rng, 0, 0, usedNames);
      expect(names.has(cat.name)).toBe(false);
      names.add(cat.name);
    }
  });
});

describe('lifespan', () => {
  it('全 7 属性无惩罚应达到最大寿命', () => {
    const maxStats = { str: 7, agi: 7, int: 7, con: 7, cha: 7 };
    const lifespan = calculateMaxLifespan(maxStats, 0, []);
    expect(lifespan).toBe(gameConfig.lifespan.hardMax);
  });

  it('全 1 属性应有最小寿命加成', () => {
    const minStats = { str: 1, agi: 1, int: 1, con: 1, cha: 1 };
    const lifespan = calculateMaxLifespan(minStats, 0, []);
    expect(lifespan).toBe(gameConfig.lifespan.base);
  });

  it('高 COI 应降低寿命', () => {
    const midStats = { str: 4, agi: 4, int: 4, con: 4, cha: 4 };
    const noInbreed = calculateMaxLifespan(midStats, 0, []);
    const highInbreed = calculateMaxLifespan(midStats, 0.5, []);
    expect(highInbreed).toBeLessThan(noInbreed);
  });
});

describe('crowding', () => {
  it('无家具时容量应为基础容量', () => {
    expect(getComfortCapacity([])).toBe(gameConfig.crowding.baseCapacity);
  });

  it('拥挤应降低有效舒适度', () => {
    const furniture: PlacedFurniture[] = [
      { instanceId: 'f1', defId: 'cat_bed' },
    ];
    const noCrowd = getEffectiveComfort(furniture, 5);
    const crowd = getEffectiveComfort(furniture, 20);
    expect(crowd).toBeLessThan(noCrowd);
  });

  it('家具应提供吸引度', () => {
    const furniture: PlacedFurniture[] = [
      { instanceId: 'f1', defId: 'cat_tree' },
    ];
    expect(getAttraction(furniture)).toBe(5);
  });
});

describe('breeding', () => {
  it('无亲缘关系猫繁殖应产生合法后代', () => {
    const rng = new RNG(10);
    const parent1: CatCard = {
      id: 'p1',
      name: '父',
      generation: 1,
      geneticStats: { str: 5, agi: 3, int: 4, con: 6, cha: 2 },
      actualStats: { str: 5, agi: 3, int: 4, con: 6, cha: 2 },
      age: 5,
      maxLifespan: 35,
      birthDay: 0,
      parentId: null,
      inbreedingCoeff: 0,
      disorders: [],
      isStray: true,
      status: 'alive',
      canBreed: true,
      injuries: [],
    };
    const parent2: CatCard = {
      ...parent1,
      id: 'p2',
      name: '母',
      geneticStats: { str: 3, agi: 5, int: 6, con: 2, cha: 4 },
      actualStats: { str: 3, agi: 5, int: 6, con: 2, cha: 4 },
    };
    const allCats = new Map([
      ['p1', parent1],
      ['p2', parent2],
    ]);

    let success = false;
    for (let i = 0; i < 100; i++) {
      const child = breed(rng, parent1, parent2, 50, allCats, 1, new Set());
      if (child) {
        success = true;
        expect(child.parentId).toEqual(['p1', 'p2']);
        expect(child.generation).toBe(2);
        expect(child.inbreedingCoeff).toBeCloseTo(0, 5);
        for (const key of STAT_KEYS) {
          expect(child.geneticStats[key]).toBeGreaterThanOrEqual(gameConfig.stats.minValue);
          expect(child.geneticStats[key]).toBeLessThanOrEqual(gameConfig.stats.maxValue);
        }
        break;
      }
    }
    expect(success).toBe(true);
  });

  it('无法繁殖的猫不应产生后代', () => {
    const rng = new RNG(10);
    const parent: CatCard = {
      id: 'p1',
      name: '父',
      generation: 1,
      geneticStats: { str: 5, agi: 3, int: 4, con: 6, cha: 2 },
      actualStats: { str: 5, agi: 3, int: 4, con: 6, cha: 2 },
      age: 0,
      maxLifespan: 35,
      birthDay: 1,
      parentId: null,
      inbreedingCoeff: 0,
      disorders: [],
      isStray: true,
      status: 'alive',
      canBreed: false,
      injuries: [],
    };
    const allCats = new Map([['p1', parent]]);
    const child = breed(rng, parent, parent, 100, allCats, 1, new Set());
    expect(child).toBeNull();
  });
});
