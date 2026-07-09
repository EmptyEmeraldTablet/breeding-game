// src/components/PedigreeTree/PedigreeTree.tsx
// 谱系树可视化（基于 React Flow，节点可点击查看详情）

import { useMemo, useState, type MouseEvent } from 'react';
import ReactFlow, {
  Background,
  Controls,
  type Node,
  type Edge,
  Position,
  MarkerType,
} from 'reactflow';
import 'reactflow/dist/style.css';
import type { CatCard } from '../../engine/types';
import { buildPedigree } from '../../engine/pedigree';
import { STAT_KEYS } from '../../config';
import { getCOIColor } from '../../utils/format';
import { PixelAvatar } from '../PixelAvatar/PixelAvatar';
import { CatDetailModal } from '../CatDetail/CatDetailModal';

interface PedigreeTreeProps {
  cat: CatCard;
  allCats: CatCard[];
}

export function PedigreeTree({ cat, allCats }: PedigreeTreeProps) {
  const [detailCat, setDetailCat] = useState<CatCard | null>(null);

  const { nodes: pedigreeNodes, edges: pedigreeEdges } = useMemo(
    () => buildPedigree(cat, allCats, 8),
    [cat, allCats],
  );

  const nodes: Node[] = useMemo(() => {
    const byGen = new Map<number, typeof pedigreeNodes>();
    for (const n of pedigreeNodes) {
      const arr = byGen.get(n.generation) ?? [];
      arr.push(n);
      byGen.set(n.generation, arr);
    }

    const result: Node[] = [];
    const H_SPACING = 220;
    const V_SPACING = 150;

    for (const [gen, group] of byGen) {
      const totalWidth = (group.length - 1) * H_SPACING;
      group.forEach((pn, i) => {
        const statSum = STAT_KEYS.reduce((a, k) => a + pn.cat.geneticStats[k], 0);
        const coi = pn.cat.inbreedingCoeff;
        const isRoot = pn.id === cat.id;
        result.push({
          id: pn.id,
          position: {
            x: -totalWidth / 2 + i * H_SPACING,
            // generation 越大（祖先）越靠上，当前猫（gen=0）在最下方
            y: -gen * V_SPACING,
          },
          data: {
            label: (
              <div
                className="text-center px-1 py-1 cursor-pointer hover:bg-stone-50 rounded"
                onClick={(e: MouseEvent) => {
                  e.stopPropagation();
                  setDetailCat(pn.cat);
                }}
              >
                <div className="flex justify-center mb-1">
                  <PixelAvatar catId={pn.id} size={36} />
                </div>
                <div className="font-bold text-xs text-stone-800">{pn.cat.name}</div>
                <div className="text-[10px] text-stone-500">
                  {pn.cat.generation}代 · 和{statSum}
                </div>
                {coi > 0 && (
                  <div className={`text-[10px] ${getCOIColor(coi)}`}>
                    COI {(coi * 100).toFixed(1)}%
                  </div>
                )}
                {isRoot && (
                  <div className={`text-[10px] ${cat.name === '子代预览' ? 'text-purple-600' : 'text-amber-600'}`}>
                    {cat.name === '子代预览' ? '预览' : '当前'}
                  </div>
                )}
              </div>
            ),
          },
          style: {
            border: `2px solid ${
              coi < 0.05 ? '#84cc16' : coi < 0.125 ? '#eab308' : coi < 0.25 ? '#f97316' : '#ef4444'
            }`,
            borderRadius: '8px',
            background: isRoot ? '#fef3c7' : '#fff',
            width: 130,
            padding: 2,
          },
          sourcePosition: Position.Top,
          targetPosition: Position.Bottom,
        });
      });
    }
    return result;
  }, [pedigreeNodes, cat.id]);

  const edges: Edge[] = useMemo(() => {
    return pedigreeEdges.map((e) => ({
      id: `${e.from}-${e.to}`,
      source: e.from,
      target: e.to,
      sourceHandle: Position.Top,
      targetHandle: Position.Bottom,
      style: {
        stroke: e.side === 'father' ? '#3b82f6' : '#ec4899',
        strokeWidth: 1.5,
      },
      markerStart: { type: MarkerType.ArrowClosed, color: '#94a3b8' },
    }));
  }, [pedigreeEdges]);

  if (pedigreeNodes.length <= 1) {
    return (
      <div className="text-center text-stone-400 py-8">
        {cat.isStray ? '这是一只流浪猫，没有可追溯的谱系' : '没有可追溯的谱系数据'}
      </div>
    );
  }

  return (
    <>
      <div style={{ width: '100%', height: 450 }}>
        <ReactFlow
          nodes={nodes}
          edges={edges}
          fitView
          attributionPosition="bottom-left"
          nodesDraggable={false}
          nodesConnectable={false}
          minZoom={0.3}
          maxZoom={1.5}
        >
          <Background color="#e7e5e4" gap={16} />
          <Controls showInteractive={false} />
        </ReactFlow>
        <div className="flex gap-3 mt-2 text-xs text-stone-500 justify-center flex-wrap">
          <span className="flex items-center gap-1">
            <span className="inline-block w-3 h-0.5 bg-blue-500" /> 父系
          </span>
          <span className="flex items-center gap-1">
            <span className="inline-block w-3 h-0.5 bg-pink-500" /> 母系
          </span>
          <span>边框: 绿(无近亲)/黄/橙/红(重度)</span>
          <span>点击节点查看详情</span>
        </div>
      </div>
      {detailCat && (
        <CatDetailModal cat={detailCat} onClose={() => setDetailCat(null)} />
      )}
    </>
  );
}
