// src/components/Card/CatCardView.tsx
// 卡牌展示组件（含像素头像、拖拽、点击详情）

import { gameConfig, STAT_KEYS } from '../../config';
import type { CatCard } from '../../engine/types';
import { getCOIColor, getCatStatusLabels } from '../../utils/format';
import { PixelAvatar } from '../PixelAvatar/PixelAvatar';

interface CatCardViewProps {
  cat: CatCard;
  compact?: boolean;
  onClick?: () => void;
  selected?: boolean;
  disabled?: boolean;
  draggable?: boolean;
  onDragStart?: (e: React.DragEvent) => void;
}

export function CatCardView({
  cat,
  compact,
  onClick,
  selected,
  disabled,
  draggable,
  onDragStart,
}: CatCardViewProps) {
  const labels = getCatStatusLabels(cat);
  const isDeadUndyed = cat.status === 'dead';
  const isBuried = cat.status === 'graveyard';
  const coiPercent = (cat.inbreedingCoeff * 100).toFixed(1);

  const borderClass = selected
    ? 'border-blue-500 ring-2 ring-blue-300'
    : isDeadUndyed
      ? 'border-gray-400 ring-2 ring-gray-300 ring-opacity-50'
      : isBuried
        ? 'border-gray-300 opacity-60'
        : 'border-stone-300';

  const handleClick = (e: React.MouseEvent) => {
    if (onClick) {
      e.stopPropagation();
      onClick();
    }
  };

  return (
    <div
      draggable={draggable && !disabled}
      onDragStart={onDragStart}
      onClick={handleClick}
      className={`bg-white rounded-lg border-2 ${borderClass} p-2 shadow-sm transition-all select-none ${
        onClick ? 'cursor-pointer hover:shadow-md' : ''
      } ${draggable && !disabled ? 'cursor-grab active:cursor-grabbing' : ''} ${
        disabled ? 'opacity-50 pointer-events-none' : ''
      }`}
    >
      {/* 头像 + 名字 */}
      <div className="flex items-center gap-2 mb-2">
        <PixelAvatar catId={cat.id} size={compact ? 32 : 40} />
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1">
            <span className="font-bold text-stone-800 truncate text-sm">{cat.name}</span>
            {cat.isStray && <span className="text-xs text-stone-400">流浪</span>}
          </div>
          <div className="text-xs text-stone-500">
            {cat.generation}代 · {cat.age}/{cat.maxLifespan}天
          </div>
        </div>
      </div>

      {/* 属性（5列紧凑展示） */}
      <div className="grid grid-cols-5 gap-0.5 mb-1">
        {STAT_KEYS.map((key) => {
          const gen = cat.geneticStats[key];
          const act = cat.actualStats[key];
          const isMax = act === gameConfig.stats.maxValue;
          const isReduced = act < gen;
          return (
            <div key={key} className="text-center">
              <div className="text-[10px] text-stone-400">
                {gameConfig.stats.displayName[key][0]}
              </div>
              <div
                className={`font-mono text-xs font-medium ${
                  isMax ? 'text-blue-600' : isReduced ? 'text-red-500' : 'text-stone-700'
                }`}
                title={`${gameConfig.stats.displayName[key]}: 遗传${gen} 实际${act}`}
              >
                {act}
                {isReduced && <span className="text-stone-300 text-[10px]">/{gen}</span>}
              </div>
            </div>
          );
        })}
      </div>

      {/* COI */}
      <div className="text-xs flex justify-between">
        <span className="text-stone-400">COI</span>
        <span className={`font-mono ${getCOIColor(cat.inbreedingCoeff)}`}>{coiPercent}%</span>
      </div>

      {/* 标签 */}
      {labels.length > 0 && (
        <div className="mt-1 flex flex-wrap gap-1">
          {labels.map((label, i) => (
            <span key={i} className={`text-[10px] px-1 py-0.5 rounded ${label.color}`}>
              {label.text}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
