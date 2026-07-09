// src/engine/pedigree.ts
// 谱系树数据构建

import type { CatCard } from './types';
import { calculateCOI } from './inbreeding';

export interface PedigreeNode {
  id: string;
  cat: CatCard;
  generation: number; // 在谱系树中的层级（0=当前猫，1=父母，2=祖父母...）
}

export interface PedigreeEdge {
  from: string; // 子代 id
  to: string; // 父母 id
  side: 'father' | 'mother';
}

export interface PedigreeData {
  nodes: PedigreeNode[];
  edges: PedigreeEdge[];
}

/**
 * 构建谱系树数据，从指定猫向上追溯所有祖先。
 * 注意：传入的 cat 本身可能不在 allCats 中（如虚拟子代预览），
 * 因此先将 cat 自身加入 catMap 保证根节点可被访问。
 */
export function buildPedigree(cat: CatCard, allCats: CatCard[], maxDepth: number = 10): PedigreeData {
  const catMap = new Map(allCats.map((c) => [c.id, c]));
  // 确保根节点（传入的 cat）在 map 中，覆盖同名条目以使用最新数据
  catMap.set(cat.id, cat);

  const nodes = new Map<string, PedigreeNode>();
  const edges: PedigreeEdge[] = [];
  const visited = new Set<string>();

  function visit(id: string, depth: number) {
    if (visited.has(id)) return;
    if (depth > maxDepth) return;
    visited.add(id);

    const c = catMap.get(id);
    if (!c) return;

    nodes.set(id, { id, cat: c, generation: depth });

    if (c.parentId) {
      const [fatherId, motherId] = c.parentId;
      if (fatherId && catMap.has(fatherId)) {
        edges.push({ from: id, to: fatherId, side: 'father' });
        visit(fatherId, depth + 1);
      }
      if (motherId && catMap.has(motherId)) {
        edges.push({ from: id, to: motherId, side: 'mother' });
        visit(motherId, depth + 1);
      }
    }
  }

  visit(cat.id, 0);

  return { nodes: Array.from(nodes.values()), edges };
}

/** 检查某只猫是否有可追溯的谱系（即有父母记录） */
export function hasPedigree(cat: CatCard): boolean {
  return cat.parentId !== null;
}

/**
 * 构建一个虚拟的子代 CatCard，用于繁殖槽子代谱系预览。
 * 仅填充谱系展示所需字段（parentId 指向父母），其余字段为占位值。
 * 会根据父母谱系计算实际 COI，用于谱系节点的近亲程度着色。
 */
export function createVirtualChild(father: CatCard, mother: CatCard, allCats: CatCard[]): CatCard {
  const catMap = new Map(allCats.map((c) => [c.id, c]));
  const coi = calculateCOI({ parentId: [father.id, mother.id] }, catMap);

  return {
    id: `virtual_child_${father.id}_${mother.id}`,
    name: '子代预览',
    generation: Math.max(father.generation, mother.generation) + 1,
    geneticStats: { str: 0, agi: 0, int: 0, con: 0, cha: 0 },
    actualStats: { str: 0, agi: 0, int: 0, con: 0, cha: 0 },
    age: 0,
    maxLifespan: 0,
    birthDay: 0,
    parentId: [father.id, mother.id],
    inbreedingCoeff: coi,
    disorders: [],
    isStray: false,
    status: 'alive',
    canBreed: false,
    injuries: [],
  };
}
