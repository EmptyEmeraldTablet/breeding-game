// src/utils/format.ts
// 显示工具函数

import type { CatCard } from '../engine/types';
import { gameConfig, STAT_KEYS } from '../config';

/** COI 颜色编码 */
export function getCOIColor(coi: number): string {
  if (coi < 0.05) return 'text-green-600';
  if (coi < 0.125) return 'text-yellow-600';
  if (coi < 0.25) return 'text-orange-600';
  return 'text-red-600';
}

/** COI 文字描述 */
export function getCOILabel(coi: number): string {
  if (coi < 0.05) return '无近亲';
  if (coi < 0.125) return '轻度近亲';
  if (coi < 0.25) return '中度近亲';
  return '重度近亲';
}

/** 获取猫的状态标签 */
export function getCatStatusLabels(cat: CatCard): { text: string; color: string }[] {
  const labels: { text: string; color: string }[] = [];

  if (cat.status === 'dead') {
    labels.push({ text: '已死亡·待下葬', color: 'bg-gray-300 text-gray-700' });
    return labels;
  }
  if (cat.status === 'graveyard') {
    labels.push({ text: '已安葬', color: 'bg-gray-200 text-gray-600' });
    return labels;
  }
  if (cat.status === 'sent') {
    labels.push({ text: '已送出', color: 'bg-blue-100 text-blue-700' });
    return labels;
  }

  if (!cat.canBreed) {
    labels.push({ text: '冷却中', color: 'bg-gray-100 text-gray-600' });
  } else {
    labels.push({ text: '可繁殖', color: 'bg-green-100 text-green-700' });
  }

  if (cat.injuries.length > 0) {
    const heavy = cat.injuries.some((i) => i.statReduction >= 2);
    labels.push({
      text: heavy ? '重伤' : '轻伤',
      color: heavy ? 'bg-red-100 text-red-700' : 'bg-orange-100 text-orange-700',
    });
  }

  for (const disorder of cat.disorders) {
    labels.push({ text: `缺陷:${disorder.name}`, color: 'bg-purple-100 text-purple-700' });
  }

  return labels;
}

/** 格式化属性显示：遗传值(实际值)，若一致只显示一个 */
export function formatStat(genetic: number, actual: number): string {
  if (genetic === actual) return `${genetic}`;
  return `${genetic}(${actual})`;
}

/** 检查猫是否全 7（实际属性） */
export function isPerfectCat(cat: CatCard): boolean {
  return STAT_KEYS.every((k) => cat.actualStats[k] === gameConfig.stats.maxValue);
}

/** 检查猫是否遗传全 7 */
export function isGeneticallyPerfect(cat: CatCard): boolean {
  return STAT_KEYS.every((k) => cat.geneticStats[k] === gameConfig.stats.maxValue);
}
