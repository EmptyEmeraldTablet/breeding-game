// src/components/CatDetail/CatDetailModal.tsx
// 猫咪详细信息面板

import { gameConfig, STAT_KEYS } from '../../config';
import type { CatCard } from '../../engine/types';
import { PixelAvatar } from '../PixelAvatar/PixelAvatar';
import {
  getCOIColor,
  getCOILabel,
  getCatStatusLabels,
  isPerfectCat,
  isGeneticallyPerfect,
} from '../../utils/format';

interface CatDetailModalProps {
  cat: CatCard;
  onClose: () => void;
}

export function CatDetailModal({ cat, onClose }: CatDetailModalProps) {
  const labels = getCatStatusLabels(cat);
  const coiPercent = (cat.inbreedingCoeff * 100).toFixed(2);
  const geneticSum = STAT_KEYS.reduce((a, k) => a + cat.geneticStats[k], 0);
  const actualSum = STAT_KEYS.reduce((a, k) => a + cat.actualStats[k], 0);

  return (
    <div
      className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-xl max-w-md w-full p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-bold text-stone-800">猫咪详情</h2>
          <button
            onClick={onClose}
            className="text-stone-400 hover:text-stone-600 text-2xl leading-none"
          >
            ×
          </button>
        </div>

        {/* 头像 + 基本信息 */}
        <div className="flex items-center gap-4 mb-4">
          <PixelAvatar catId={cat.id} size={72} />
          <div className="flex-1">
            <div className="flex items-center gap-2">
              <span className="text-xl font-bold text-stone-800">{cat.name}</span>
              {cat.isStray && <span className="text-xs text-stone-400">流浪始祖</span>}
            </div>
            <div className="text-sm text-stone-500">
              第 {cat.generation} 代 · {cat.age}/{cat.maxLifespan} 天
            </div>
            <div className="flex flex-wrap gap-1 mt-1">
              {labels.map((label, i) => (
                <span key={i} className={`text-xs px-1.5 py-0.5 rounded ${label.color}`}>
                  {label.text}
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* 完美标识 */}
        {(isPerfectCat(cat) || isGeneticallyPerfect(cat)) && (
          <div className="mb-3 text-center text-sm font-medium text-amber-600 bg-amber-50 rounded py-1">
            {isPerfectCat(cat) ? '🏆 完美猫咪（实际属性全7）' : '✨ 遗传完美（遗传属性全7）'}
          </div>
        )}

        {/* 属性详情 */}
        <div className="bg-stone-50 rounded-lg p-3 mb-3">
          <div className="grid grid-cols-2 gap-x-4 gap-y-2">
            {STAT_KEYS.map((key) => {
              const gen = cat.geneticStats[key];
              const act = cat.actualStats[key];
              const isMax = act === gameConfig.stats.maxValue;
              const isReduced = act < gen;
              return (
                <div key={key} className="flex items-center justify-between">
                  <span className="text-sm text-stone-600">
                    {gameConfig.stats.displayName[key]}
                  </span>
                  <div className="flex items-center gap-1">
                    <span className="text-xs text-stone-400">遗传</span>
                    <span className="font-mono text-sm text-stone-700">{gen}</span>
                    <span className="text-xs text-stone-400 ml-1">实际</span>
                    <span
                      className={`font-mono text-sm font-medium ${
                        isMax ? 'text-blue-600' : isReduced ? 'text-red-500' : 'text-stone-800'
                      }`}
                    >
                      {act}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
          <div className="flex justify-between mt-2 pt-2 border-t border-stone-200 text-xs text-stone-500">
            <span>遗传总和: {geneticSum}</span>
            <span>实际总和: {actualSum}</span>
          </div>
        </div>

        {/* 近亲繁殖信息 */}
        <div className="bg-stone-50 rounded-lg p-3 mb-3">
          <div className="flex justify-between text-sm">
            <span className="text-stone-600">近亲繁殖系数 (COI)</span>
            <span className={`font-mono font-medium ${getCOIColor(cat.inbreedingCoeff)}`}>
              {coiPercent}% · {getCOILabel(cat.inbreedingCoeff)}
            </span>
          </div>
          {cat.parentId ? (
            <div className="text-xs text-stone-400 mt-1">
              父: {cat.parentId[0].slice(-6)} · 母: {cat.parentId[1].slice(-6)}
            </div>
          ) : (
            <div className="text-xs text-stone-400 mt-1">无父母记录（流浪猫）</div>
          )}
        </div>

        {/* 缺陷信息 */}
        {cat.disorders.length > 0 && (
          <div className="bg-purple-50 rounded-lg p-3 mb-3">
            <div className="text-sm font-medium text-purple-800 mb-1">遗传缺陷</div>
            {cat.disorders.map((d, i) => (
              <div key={i} className="text-xs text-purple-700">
                · {d.name}
                {d.lifespanReduction > 0 && ` (寿命-${d.lifespanReduction})`}
                {d.breedRateMultiplier < 1 && ` (繁殖率×${d.breedRateMultiplier})`}
              </div>
            ))}
          </div>
        )}

        {/* 受伤信息 */}
        {cat.injuries.length > 0 && (
          <div className="bg-orange-50 rounded-lg p-3">
            <div className="text-sm font-medium text-orange-800 mb-1">伤势</div>
            {cat.injuries.map((inj, i) => (
              <div key={i} className="text-xs text-orange-700">
                · {inj.statReduction >= 2 ? '重伤' : '轻伤'}（{inj.recoveryDays} 天后恢复，繁殖概率降低）
              </div>
            ))}
          </div>
        )}

        {/* 出生日 */}
        <div className="text-xs text-stone-400 text-center mt-3">
          出生于第 {cat.birthDay} 天 {cat.isStray ? '（流浪猫出生日为推算）' : ''}
        </div>
      </div>
    </div>
  );
}
