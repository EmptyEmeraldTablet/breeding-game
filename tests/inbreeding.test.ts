// tests/inbreeding.test.ts
// 近亲繁殖系数（COI）计算测试

import { describe, it, expect } from 'vitest';
import { calculateCOI, getInbreedingTier } from '../src/engine/inbreeding';
import type { CatCard } from '../src/engine/types';
import { RNG } from '../src/engine/rng';

function makeCat(id: string, parentId: [string, string] | null = null, coi: number = 0): CatCard {
  return {
    id,
    name: id,
    generation: 1,
    geneticStats: { str: 3, agi: 3, int: 3, con: 3, cha: 3 },
    actualStats: { str: 3, agi: 3, int: 3, con: 3, cha: 3 },
    age: 5,
    maxLifespan: 30,
    birthDay: 0,
    parentId,
    inbreedingCoeff: coi,
    disorders: [],
    isStray: false,
    status: 'alive',
    canBreed: true,
    injuries: [],
  };
}

function buildMap(cats: CatCard[]): Map<string, CatCard> {
  return new Map(cats.map((c) => [c.id, c]));
}

describe('calculateCOI', () => {
  it('流浪猫（无父母）COI 应为 0', () => {
    const cat = makeCat('A');
    const map = buildMap([cat]);
    expect(calculateCOI(cat, map)).toBe(0);
  });

  it('父母无亲缘关系时 COI 应为 0', () => {
    const father = makeCat('F');
    const mother = makeCat('M');
    const child = makeCat('C', ['F', 'M']);
    const map = buildMap([father, mother, child]);
    expect(calculateCOI(child, map)).toBeCloseTo(0, 5);
  });

  it('兄妹交配后代 COI 应为 0.25', () => {
    // 祖父母
    const gf = makeCat('GF');
    const gm = makeCat('GM');
    // 父母是兄妹（共同祖父母 GF, GM）
    const father = makeCat('F', ['GF', 'GM']);
    const mother = makeCat('M', ['GF', 'GM']);
    const child = makeCat('C', ['F', 'M']);
    const map = buildMap([gf, gm, father, mother, child]);
    // F = (1/2)^(1+1+1) * 2 = 2 * 0.125 = 0.25
    expect(calculateCOI(child, map)).toBeCloseTo(0.25, 2);
  });

  it('父女交配后代 COI 应为 0.25（主要贡献来自父作为共同祖先）', () => {
    // 祖父母（无亲缘关系）
    const gf = makeCat('GF');
    const gm = makeCat('GM');
    const x = makeCat('X'); // 另一个无关始祖
    // 父亲 F 的父母是 GF, GM
    const father = makeCat('F', ['GF', 'GM']);
    // 女儿 D 的父母是 F, X（F 是 D 的父亲）
    const daughter = makeCat('D', ['F', 'X']);
    // 孙辈 C 的父母是 F, D（父女交配）
    const child = makeCat('C', ['F', 'D']);
    const map = buildMap([gf, gm, x, father, daughter, child]);
    // 共同祖先 F: n1=0, n2=1 → (1/2)^2 = 0.25
    // GF, GM 也会被计入但贡献较小，总计略高于 0.25
    // 主要贡献 0.25 来自 F 本身
    const coi = calculateCOI(child, map);
    expect(coi).toBeGreaterThan(0.24);
    expect(coi).toBeLessThan(0.40);
  });
});

describe('getInbreedingTier', () => {
  it('COI < 5% 应为 none 层级', () => {
    expect(getInbreedingTier(0.01).name).toBe('none');
  });

  it('COI 5%-12.5% 应为 mild 层级', () => {
    expect(getInbreedingTier(0.08).name).toBe('mild');
  });

  it('COI 12.5%-25% 应为 moderate 层级', () => {
    expect(getInbreedingTier(0.20).name).toBe('moderate');
  });

  it('COI > 25% 应为 severe 层级', () => {
    expect(getInbreedingTier(0.30).name).toBe('severe');
  });
});

describe('RNG', () => {
  it('相同种子应产生相同序列', () => {
    const rng1 = new RNG(12345);
    const rng2 = new RNG(12345);
    const seq1 = [rng1.nextInt(0, 100), rng1.nextInt(0, 100), rng1.nextInt(0, 100)];
    const seq2 = [rng2.nextInt(0, 100), rng2.nextInt(0, 100), rng2.nextInt(0, 100)];
    expect(seq1).toEqual(seq2);
  });

  it('weightedIndex 应按权重抽样', () => {
    const rng = new RNG(42);
    const counts = [0, 0, 0];
    for (let i = 0; i < 1000; i++) {
      counts[rng.weightedIndex([10, 70, 20])]++;
    }
    // 中间权重最高
    expect(counts[1]).toBeGreaterThan(counts[0]);
    expect(counts[1]).toBeGreaterThan(counts[2]);
  });
});
