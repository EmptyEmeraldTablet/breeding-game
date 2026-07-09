// src/components/Dashboard/Dashboard.tsx
// 主游戏界面 - 全区域分离 + 拖拽交互

import { useState, type DragEvent } from 'react';
import { gameConfig } from '../../config';
import { useGameStore } from '../../store/gameStore';
import { useDragAutoScroll } from '../../hooks/useDragAutoScroll';
import { CatCardView } from '../Card/CatCardView';
import { Shop } from '../Shop/Shop';
import { BreedingSlot } from '../BreedingSlot/BreedingSlot';
import { Milestones } from '../Milestones/Milestones';
import { GameLog } from './GameLog';
import { PedigreeModal } from '../PedigreeTree/PedigreeModal';
import { CatDetailModal } from '../CatDetail/CatDetailModal';
import { DropZone, makeDragSource } from '../DropZone/DropZone';
import type { CatCard } from '../../engine/types';
import {
  getEffectiveComfort,
  getAttraction,
  getComfortCapacity,
  isOvercrowded,
  getOverflowCount,
} from '../../engine/crowding';
import { canSell } from '../../engine/economy';

const DRAG_TYPE = 'application/cat';

export function Dashboard() {
  const { state, nextDay, sell, bury, adopt, removeFromBreeding } = useGameStore();
  const [detailCat, setDetailCat] = useState<CatCard | null>(null);
  const [pedigreeCat, setPedigreeCat] = useState<CatCard | null>(null);
  const [showGraveyard, setShowGraveyard] = useState(false);
  const [showSent, setShowSent] = useState(false);

  // 拖拽时自动滚动页面，提升远距离拖拽可达性
  useDragAutoScroll();

  if (!state) return null;

  const pendingStrays = state.pendingStrays;
  // 繁殖槽中的猫 id 集合（单一显示原则：家区域排除这些）
  const breedingCatIds = new Set<string>();
  for (const [a, b] of state.breedingPairs) {
    if (a) breedingCatIds.add(a);
    if (b) breedingCatIds.add(b);
  }

  const aliveCats = state.cards.filter((c) => c.status === 'alive');
  const deadCats = state.cards.filter((c) => c.status === 'dead');
  const graveyardCats = state.cards.filter((c) => c.status === 'graveyard');
  const sentCats = state.cards.filter((c) => c.status === 'sent');

  // 家区域：存活 + 待下葬，但排除繁殖槽中的猫
  const homeCats = [...aliveCats, ...deadCats].filter((c) => !breedingCatIds.has(c.id));

  const attraction = getAttraction(state.furniture);
  const effectiveComfort = getEffectiveComfort(state.furniture, aliveCats.length);
  const capacity = getComfortCapacity(state.furniture);
  const overcrowded = isOvercrowded(state.furniture, aliveCats.length);
  const overflow = getOverflowCount(state.furniture, aliveCats.length);

  const handleDragStart = (catId: string) => (e: DragEvent) => {
    makeDragSource(DRAG_TYPE, catId)(e);
  };

  const openDetail = (cat: CatCard) => setDetailCat(cat);

  return (
    <div className="min-h-screen bg-stone-100 p-4">
      {/* 顶部状态栏 */}
      <div className="bg-white rounded-lg border border-stone-200 p-4 mb-4">
        <div className="flex flex-wrap items-center gap-4 justify-between">
          <div className="flex items-center gap-4">
            <h1 className="text-xl font-bold text-stone-800">🐱 猫咪繁育模拟器</h1>
            <span className="text-sm text-stone-600">第 {state.day} 天</span>
          </div>
          <div className="flex items-center gap-4 text-sm">
            <span className="text-amber-700">💰 {state.coins} 钱币</span>
            <span className="text-green-700">🍖 {state.food} 食物</span>
            <span className="text-stone-600">🐾 {aliveCats.length} 只存活</span>
            {deadCats.length > 0 && (
              <span className="text-gray-600">⚰️ {deadCats.length} 待下葬</span>
            )}
            <button
              onClick={nextDay}
              className="bg-stone-800 text-white px-4 py-1.5 rounded hover:bg-stone-700 font-medium"
            >
              结束今日 →
            </button>
          </div>
        </div>
        <div className="flex flex-wrap gap-4 mt-3 text-xs text-stone-600">
          <span>吸引度: <strong className="text-stone-800">{attraction}</strong></span>
          <span>
            有效舒适度:{' '}
            <strong className={effectiveComfort < 0 ? 'text-red-600' : 'text-stone-800'}>
              {effectiveComfort.toFixed(0)}
            </strong>
          </span>
          <span>
            容量: <strong className="text-stone-800">{aliveCats.length}/{capacity}</strong>
            {overcrowded && <span className="text-red-600 ml-1">⚠ 超员 {overflow} 只</span>}
          </span>
          <span>累计繁殖: <strong className="text-stone-800">{state.totalBreeds}</strong></span>
        </div>
      </div>

      {/* 门口区 - 待领养流浪猫（独立显示，未收养次日自动离开） */}
      <div
        className={`bg-amber-50 rounded-lg border-2 border-dashed p-4 mb-4 ${
          pendingStrays.length === 0 ? 'border-amber-200' : 'border-amber-400'
        }`}
      >
        <h3 className="font-bold text-amber-800 mb-2">
          🚪 门口 {pendingStrays.length > 0 && `（${pendingStrays.length} 只流浪猫）`}
        </h3>
        <p className="text-xs text-amber-700 mb-2">
          {pendingStrays.length > 0
            ? '将猫拖到下方"家"区域收养，未收养的猫会在次日自动离开'
            : '今日暂无流浪猫到访'}
        </p>
        {pendingStrays.length > 0 && (
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-2">
            {pendingStrays.map((cat) => (
              <CatCardView
                key={cat.id}
                cat={cat}
                compact
                draggable
                onDragStart={handleDragStart(cat.id)}
                onClick={() => openDetail(cat)}
              />
            ))}
          </div>
        )}
      </div>

      {/* 送出 + 墓地 小区域（并排，点击展开详情） */}
      <div className="grid grid-cols-2 gap-4 mb-4">
        {/* 送出小区域 - 可拖入送出 */}
        <DropZone
          acceptType={DRAG_TYPE}
          onDrop={(catId) => {
            const cat = state.cards.find((c) => c.id === catId);
            if (cat && cat.status === 'alive' && canSell(cat)) {
              sell(catId);
            }
          }}
          canDrop={(id) => {
            const cat = state.cards.find((c) => c.id === id);
            return !!cat && cat.status === 'alive' && canSell(cat);
          }}
          className="bg-blue-50 rounded-lg border-2 border-dashed border-blue-200 p-3 cursor-pointer hover:border-blue-400"
          activeClassName="border-blue-500 bg-blue-100"
          emptyHint="松开送出"
        >
          <div onClick={() => setShowSent((v) => !v)}>
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-blue-800">📦 送出 ({sentCats.length})</h3>
              <span className="text-xs text-blue-500">
                {showSent ? '收起 ▲' : '展开 ▼'}
              </span>
            </div>
            <p className="text-xs text-blue-600 mt-1">
              拖入满 {gameConfig.economy.sellValue.minAge} 岁的猫送出换钱
            </p>
            {showSent && sentCats.length > 0 && (
              <div className="grid grid-cols-3 gap-1 mt-2" onClick={(e) => e.stopPropagation()}>
                {sentCats.map((cat) => (
                  <CatCardView key={cat.id} cat={cat} compact onClick={() => openDetail(cat)} />
                ))}
              </div>
            )}
          </div>
        </DropZone>

        {/* 墓地小区域 - 可拖入下葬 */}
        <DropZone
          acceptType={DRAG_TYPE}
          onDrop={(catId) => {
            if (state.cards.some((c) => c.id === catId && c.status === 'dead')) {
              bury(catId);
            }
          }}
          canDrop={(id) => state.cards.some((c) => c.id === id && c.status === 'dead')}
          className="bg-gray-100 rounded-lg border-2 border-dashed border-gray-300 p-3 cursor-pointer hover:border-gray-500"
          activeClassName="border-gray-600 bg-gray-200"
          emptyHint="松开安葬"
        >
          <div onClick={() => setShowGraveyard((v) => !v)}>
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-gray-700">⚰️ 墓地 ({graveyardCats.length})</h3>
              <span className="text-xs text-gray-500">
                {showGraveyard ? '收起 ▲' : '展开 ▼'}
              </span>
            </div>
            <p className="text-xs text-gray-600 mt-1">
              拖入已死亡的猫完成安葬
            </p>
            {showGraveyard && graveyardCats.length > 0 && (
              <div className="grid grid-cols-3 gap-1 mt-2" onClick={(e) => e.stopPropagation()}>
                {graveyardCats.map((cat) => (
                  <CatCardView key={cat.id} cat={cat} compact onClick={() => openDetail(cat)} />
                ))}
              </div>
            )}
          </div>
        </DropZone>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* 左侧：家区域 */}
        <div className="lg:col-span-2">
          <DropZone
            acceptType={DRAG_TYPE}
            onDrop={(catId) => {
              // 门口猫拖入 = 收养
              if (state.pendingStrays.some((c) => c.id === catId)) {
                adopt(catId);
                return;
              }
              // 繁殖槽猫拖入 = 移出繁殖槽
              if (breedingCatIds.has(catId)) {
                removeFromBreeding(catId);
                return;
              }
            }}
            canDrop={(id) =>
              state.pendingStrays.some((c) => c.id === id) || breedingCatIds.has(id)
            }
            className="bg-white rounded-lg border-2 border-dashed border-stone-300 p-4 min-h-[300px]"
            activeClassName="border-green-500 bg-green-50"
            emptyHint="收养门口猫 / 移出繁殖槽"
          >
            <h3 className="font-bold text-stone-800 mb-3">
              🏠 家（{homeCats.filter((c) => c.status === 'alive').length} 存活
              {deadCats.filter((c) => !breedingCatIds.has(c.id)).length > 0 &&
                ` · ${deadCats.filter((c) => !breedingCatIds.has(c.id)).length} 待下葬`}
              ）
            </h3>
            {homeCats.length === 0 ? (
              <div className="text-center text-stone-400 py-8">
                家里还没有猫，收养门口的流浪猫开始吧
              </div>
            ) : (
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2">
                {homeCats.map((cat) => (
                  <div key={cat.id} className="flex flex-col gap-1">
                    <CatCardView
                      cat={cat}
                      compact
                      draggable={cat.status === 'alive'}
                      onDragStart={handleDragStart(cat.id)}
                      onClick={() => openDetail(cat)}
                    />
                    {cat.status === 'alive' && (
                      <button
                        onClick={() => setPedigreeCat(cat)}
                        className="text-xs text-purple-600 hover:underline"
                      >
                        查看谱系
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </DropZone>
        </div>

        {/* 右侧：操作面板 */}
        <div className="space-y-4 lg:sticky lg:top-4 lg:self-start lg:max-h-[calc(100vh-2rem)] lg:overflow-y-auto pr-1">
          <BreedingSlot />
          <Shop />
          <Milestones />
          <GameLog />
        </div>
      </div>

      {/* 详情弹窗 */}
      {detailCat && (
        <CatDetailModal
          cat={state.cards.find((c) => c.id === detailCat.id) ?? detailCat}
          onClose={() => setDetailCat(null)}
        />
      )}

      {/* 谱系弹窗 */}
      {pedigreeCat && (
        <PedigreeModal
          cat={pedigreeCat}
          allCats={state.cards}
          onClose={() => setPedigreeCat(null)}
        />
      )}
    </div>
  );
}
