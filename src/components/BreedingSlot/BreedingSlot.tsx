// src/components/BreedingSlot/BreedingSlot.tsx
// 繁殖面板（支持多对 + 拖拽放入/拖出 + 点击查看详情）

import { useState } from 'react';
import { useGameStore } from '../../store/gameStore';
import { getEffectiveComfort } from '../../engine/crowding';
import { calculateBreedSuccessChance } from '../../engine/breeding';
import { gameConfig, STAT_KEYS } from '../../config';
import { DropZone, makeDragSource } from '../DropZone/DropZone';
import { PixelAvatar } from '../PixelAvatar/PixelAvatar';
import { CatDetailModal } from '../CatDetail/CatDetailModal';
import { PedigreeModal } from '../PedigreeTree/PedigreeModal';
import { hasPedigree, createVirtualChild } from '../../engine/pedigree';
import type { CatCard } from '../../engine/types';

const DRAG_TYPE = 'application/cat';
// 繁殖槽内猫的特殊拖拽类型，拖到家区域时触发移除
const BREED_DRAG_TYPE = 'application/cat-from-breed';

export function BreedingSlot() {
  const { state, addPair, removePair, setPairSlot, removeFromBreeding } = useGameStore();
  const [detailCat, setDetailCat] = useState<CatCard | null>(null);
  const [pedigreeCat, setPedigreeCat] = useState<CatCard | null>(null);
  const [childPreviewCat, setChildPreviewCat] = useState<CatCard | null>(null);

  if (!state) return null;

  const aliveCats = state.cards.filter((c) => c.status === 'alive');
  const effectiveComfort = getEffectiveComfort(state.furniture, aliveCats.length);
  const betterChance =
    (1 + gameConfig.breeding.betterStatInheritance.k * effectiveComfort) /
    (2 + gameConfig.breeding.betterStatInheritance.k * effectiveComfort);

  // 当前所有繁殖槽中的猫 id 集合
  const breedingCatIds = new Set<string>();
  for (const [a, b] of state.breedingPairs) {
    if (a) breedingCatIds.add(a);
    if (b) breedingCatIds.add(b);
  }

  const handleDropToPair = (pairIndex: number, slotIndex: 0 | 1) => (catId: string) => {
    // 若猫已在某个繁殖槽中，先从原位置移除（支持槽内重新安排）
    if (breedingCatIds.has(catId)) {
      removeFromBreeding(catId);
    }
    setPairSlot(pairIndex, slotIndex, catId);
  };

  return (
    <div className="bg-white rounded-lg border border-stone-200 p-4">
      <div className="flex items-center justify-between mb-3">
        <h3 className="font-bold text-stone-800">繁殖槽（多对）</h3>
        <button
          onClick={addPair}
          className="bg-pink-600 text-white text-sm px-3 py-1 rounded hover:bg-pink-700"
        >
          + 添加繁殖对
        </button>
      </div>

      {/* 繁殖环境信息 */}
      <div className="text-xs space-y-1 text-stone-600 mb-3 bg-stone-50 p-2 rounded">
        <div className="flex justify-between">
          <span>有效舒适度</span>
          <span className={effectiveComfort < 0 ? 'text-red-500' : ''}>
            {effectiveComfort.toFixed(0)}
          </span>
        </div>
        <div className="flex justify-between">
          <span>取优概率</span>
          <span>{(betterChance * 100).toFixed(0)}%</span>
        </div>
      </div>

      {/* 繁殖对列表 */}
      {state.breedingPairs.length === 0 ? (
        <div className="text-sm text-stone-400 text-center py-4">
          点击"添加繁殖对"开始繁殖
        </div>
      ) : (
        <div className="space-y-3 max-h-[50vh] overflow-y-auto pr-1">
          {state.breedingPairs.map((pair, idx) => {
            const cat1 = state.cards.find((c) => c.id === pair[0]);
            const cat2 = state.cards.find((c) => c.id === pair[1]);
            let successRate = 0;
            if (cat1 && cat2) {
              successRate = calculateBreedSuccessChance(cat1, cat2, effectiveComfort);
            }
            const ready = cat1 && cat2;

            return (
              <div key={idx} className="border border-stone-200 rounded p-2">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs text-stone-500">繁殖对 {idx + 1}</span>
                  <button
                    onClick={() => removePair(idx)}
                    className="text-xs text-red-500 hover:underline"
                  >
                    移除对
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {[0, 1].map((slotIdx) => {
                    const cat = slotIdx === 0 ? cat1 : cat2;
                    const currentSlotId = slotIdx === 0 ? pair[0] : pair[1];
                    return (
                      <DropZone
                        key={slotIdx}
                        acceptType={DRAG_TYPE}
                        onDrop={handleDropToPair(idx, slotIdx as 0 | 1)}
                        canDrop={(id) => {
                          // 不能拖到自身当前所在槽（无意义）
                          if (id === currentSlotId) return false;
                          // 不能拖到同对的另一槽（若该槽已被占）
                          const other = slotIdx === 0 ? pair[1] : pair[0];
                          return id !== other;
                        }}
                        className="border-2 border-dashed rounded p-2 text-center min-h-[70px] flex items-center justify-center"
                        activeClassName="border-pink-500 bg-pink-50"
                        emptyHint="拖入猫咪"
                      >
                        {cat ? (
                          <div
                            draggable
                            onDragStart={(e) => {
                              // 同时设置两种类型：普通类型（可拖到送出/墓地）和繁育类型（拖到家=移除）
                              e.dataTransfer.setData(DRAG_TYPE, cat.id);
                              e.dataTransfer.setData(BREED_DRAG_TYPE, cat.id);
                              e.dataTransfer.effectAllowed = 'move';
                            }}
                            onClick={(e) => {
                              e.stopPropagation();
                              setDetailCat(cat);
                            }}
                            className="cursor-grab active:cursor-grabbing flex flex-col items-center"
                          >
                            <PixelAvatar catId={cat.id} size={32} />
                            <div className="font-medium text-sm text-stone-800 mt-1">
                              {cat.name}
                            </div>
                            <div className="text-xs text-stone-500">
                              {STAT_KEYS.map((k) => cat.geneticStats[k]).join('/')}
                            </div>
                            {hasPedigree(cat) && (
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setPedigreeCat(cat);
                                }}
                                className="text-[10px] text-purple-600 hover:underline mt-0.5"
                              >
                                查看谱系
                              </button>
                            )}
                          </div>
                        ) : (
                          <div className="text-sm text-stone-400">拖入猫咪</div>
                        )}
                      </DropZone>
                    );
                  })}
                </div>
                {ready && cat1 && cat2 && (
                  <div className="text-xs text-center mt-2 space-y-1">
                    <div>
                      <span className="text-stone-500">成功率:</span>{' '}
                      <span className={successRate < 0.3 ? 'text-red-500' : 'text-green-600'}>
                        {(successRate * 100).toFixed(0)}%
                      </span>
                    </div>
                    <button
                      onClick={() => setChildPreviewCat(createVirtualChild(cat1, cat2, state.cards))}
                      className="text-purple-600 hover:underline"
                    >
                      🔍 预览子代谱系
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
      <div className="text-xs text-stone-400 mt-2 text-center">
        拖动槽内猫回"家"区域可移出繁殖槽 · 点击猫查看详情
      </div>

      {detailCat && (
        <CatDetailModal
          cat={state.cards.find((c) => c.id === detailCat.id) ?? detailCat}
          onClose={() => setDetailCat(null)}
        />
      )}

      {pedigreeCat && (
        <PedigreeModal
          cat={pedigreeCat}
          allCats={state.cards}
          onClose={() => setPedigreeCat(null)}
        />
      )}

      {childPreviewCat && (
        <PedigreeModal
          cat={childPreviewCat}
          allCats={state.cards}
          onClose={() => setChildPreviewCat(null)}
        />
      )}
    </div>
  );
}

export { BREED_DRAG_TYPE, makeDragSource };
