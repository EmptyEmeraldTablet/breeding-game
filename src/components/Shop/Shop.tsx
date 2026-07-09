// src/components/Shop/Shop.tsx
// 商店组件（含购买确认）

import { useState } from 'react';
import { gameConfig } from '../../config';
import type { FurnitureDef } from '../../config/types';
import { useGameStore } from '../../store/gameStore';

type ConfirmState =
  | { type: 'none' }
  | { type: 'food'; amount: number; cost: number }
  | { type: 'furniture'; def: FurnitureDef };

export function Shop() {
  const { state, buyFood, buyFurniture } = useGameStore();
  const [foodAmount, setFoodAmount] = useState(5);
  const [confirm, setConfirm] = useState<ConfirmState>({ type: 'none' });

  if (!state) return null;

  const foodCost = Math.ceil(foodAmount * gameConfig.economy.food.costPerUnit);
  const canAffordFood = state.coins >= foodCost;

  const handleConfirm = () => {
    if (confirm.type === 'food') {
      buyFood(confirm.amount);
    } else if (confirm.type === 'furniture') {
      buyFurniture(confirm.def.id);
    }
    setConfirm({ type: 'none' });
  };

  const handleCancel = () => setConfirm({ type: 'none' });

  return (
    <div className="bg-white rounded-lg border border-stone-200 p-4">
      <h3 className="font-bold text-stone-800 mb-3">商店</h3>

      {/* 食物购买 */}
      <div className="mb-4">
        <div className="text-sm text-stone-600 mb-1">购买食物</div>
        <div className="flex items-center gap-2">
          <input
            type="number"
            min={1}
            value={foodAmount}
            onChange={(e) => setFoodAmount(Math.max(1, Number(e.target.value)))}
            className="w-20 border border-stone-300 rounded px-2 py-1 text-sm"
          />
          <span className="text-sm text-stone-500">= {foodCost} 钱币</span>
          <button
            onClick={() => setConfirm({ type: 'food', amount: foodAmount, cost: foodCost })}
            disabled={!canAffordFood}
            className="ml-auto bg-amber-600 text-white text-sm px-3 py-1 rounded hover:bg-amber-700 disabled:bg-stone-300"
          >
            购买
          </button>
        </div>
      </div>

      {/* 家具购买 */}
      <div className="text-sm text-stone-600 mb-2">家具</div>
      <div className="grid grid-cols-2 gap-2">
        {gameConfig.economy.furniture.map((f) => {
          const canAfford = state.coins >= f.cost;
          const effects: string[] = [];
          if (f.attraction > 0) effects.push(`+${f.attraction}吸引`);
          if (f.comfort > 0) effects.push(`+${f.comfort}舒适`);
          if (f.capacityBonus > 0) effects.push(`+${f.capacityBonus}容量`);
          return (
            <div
              key={f.id}
              className="border border-stone-200 rounded p-2 disabled:opacity-50"
            >
              <div className="font-medium text-sm text-stone-800">{f.name}</div>
              <div className="text-xs text-stone-500">{effects.join(' · ')}</div>
              <div className="text-xs text-amber-700 mt-1">{f.cost} 钱币</div>
              <button
                onClick={() => setConfirm({ type: 'furniture', def: f })}
                disabled={!canAfford}
                className="mt-1 w-full bg-amber-600 text-white text-xs px-2 py-1 rounded hover:bg-amber-700 disabled:bg-stone-300"
              >
                购买
              </button>
            </div>
          );
        })}
      </div>

      {/* 确认弹窗 */}
      {confirm.type !== 'none' && (
        <div
          className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
          onClick={handleCancel}
        >
          <div
            className="bg-white rounded-xl max-w-sm w-full p-5 text-center"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="text-2xl mb-2">🛒</div>
            <h4 className="font-bold text-stone-800 mb-3">确认购买</h4>
            <div className="text-sm text-stone-600 mb-1">
              {confirm.type === 'food' ? (
                <>
                  购买 <strong className="text-stone-800">{confirm.amount}</strong> 食物
                </>
              ) : (
                <>
                  购买 <strong className="text-stone-800">{confirm.def.name}</strong>
                </>
              )}
            </div>
            <div className="text-sm text-stone-500 mb-4">
              花费 <strong className="text-amber-700">{confirm.type === 'food' ? confirm.cost : confirm.def.cost}</strong> 钱币
              <span className="ml-2">（剩余 {state.coins - (confirm.type === 'food' ? confirm.cost : confirm.def.cost)}）</span>
            </div>
            <div className="flex gap-2">
              <button
                onClick={handleCancel}
                className="flex-1 bg-stone-200 text-stone-700 py-2 rounded hover:bg-stone-300"
              >
                取消
              </button>
              <button
                onClick={handleConfirm}
                className="flex-1 bg-amber-600 text-white py-2 rounded hover:bg-amber-700"
              >
                确认购买
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
