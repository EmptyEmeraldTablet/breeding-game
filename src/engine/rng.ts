// src/engine/rng.ts
// 可种子化随机数生成器（自实现 mulberry32，支持存档复现）

export class RNG {
  private state: number;

  constructor(seed: number) {
    this.state = seed >>> 0;
  }

  /** mulberry32 算法，返回 [0, 1) 的浮点数 */
  private nextFloat(): number {
    this.state = (this.state + 0x6d2b79f5) >>> 0;
    let t = this.state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  /** 返回 [0, 1) 的浮点数 */
  next(): number {
    return this.nextFloat();
  }

  /** 返回 [min, max] 的整数（闭区间） */
  nextInt(min: number, max: number): number {
    if (max < min) {
      throw new Error(`nextInt: max(${max}) < min(${min})`);
    }
    return min + Math.floor(this.nextFloat() * (max - min + 1));
  }

  /** 以概率 p 返回 true */
  chance(p: number): boolean {
    return this.nextFloat() < p;
  }

  /** 从数组中随机取一个元素 */
  pick<T>(arr: readonly T[]): T {
    if (arr.length === 0) {
      throw new Error('pick: 数组不能为空');
    }
    return arr[this.nextInt(0, arr.length - 1)];
  }

  /** 按权重抽样，返回被选中的索引 */
  weightedIndex(weights: readonly number[]): number {
    const total = weights.reduce((a, b) => a + b, 0);
    let r = this.nextFloat() * total;
    for (let i = 0; i < weights.length; i++) {
      r -= weights[i];
      if (r < 0) return i;
    }
    return weights.length - 1;
  }

  /** 打乱数组（Fisher-Yates），返回新数组 */
  shuffle<T>(arr: readonly T[]): T[] {
    const result = [...arr];
    for (let i = result.length - 1; i > 0; i--) {
      const j = this.nextInt(0, i);
      [result[i], result[j]] = [result[j], result[i]];
    }
    return result;
  }

  /** 从数组中无放回抽取 n 个元素 */
  sample<T>(arr: readonly T[], n: number): T[] {
    return this.shuffle(arr).slice(0, n);
  }
}

/** 生成一个随机种子（基于时间） */
export function randomSeed(): number {
  return Math.floor(Math.random() * 0xffffffff);
}

/** 生成唯一 ID */
let _idCounter = 0;
export function genId(prefix: string = 'id'): string {
  _idCounter++;
  return `${prefix}_${Date.now().toString(36)}_${_idCounter.toString(36)}`;
}
