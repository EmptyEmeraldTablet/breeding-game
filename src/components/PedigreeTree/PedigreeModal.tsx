// src/components/PedigreeTree/PedigreeModal.tsx
// 谱系树弹窗

import type { CatCard } from '../../engine/types';
import { hasPedigree } from '../../engine/pedigree';
import { PedigreeTree } from './PedigreeTree';
import { PixelAvatar } from '../PixelAvatar/PixelAvatar';

interface PedigreeModalProps {
  cat: CatCard;
  allCats: CatCard[];
  onClose: () => void;
}

export function PedigreeModal({ cat, allCats, onClose }: PedigreeModalProps) {
  return (
    <div
      className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-xl max-w-4xl w-full max-h-[90vh] overflow-auto p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <PixelAvatar catId={cat.id} size={48} />
            <div>
              <h2 className="text-lg font-bold text-stone-800">{cat.name}</h2>
              <div className="text-xs text-stone-500">谱系树</div>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-stone-400 hover:text-stone-600 text-2xl leading-none"
          >
            ×
          </button>
        </div>

        <div className="text-sm text-stone-600 mb-3">
          {hasPedigree(cat)
            ? '下方展示该猫的祖先谱系（从下往上追溯），点击任意节点查看详情'
            : '该猫为流浪猫始祖，无谱系可追溯'}
        </div>

        <PedigreeTree cat={cat} allCats={allCats} />
      </div>
    </div>
  );
}
