// src/components/PixelAvatar/PixelAvatar.tsx
// 像素头像组件：基于猫 ID 生成 5x5 对称图案

import { useMemo } from 'react';
import { generateAvatar } from '../../engine/avatar';

interface PixelAvatarProps {
  catId: string;
  size?: number; // 像素尺寸，默认 48
}

export function PixelAvatar({ catId, size = 48 }: PixelAvatarProps) {
  const avatar = useMemo(() => generateAvatar(catId), [catId]);
  const cellSize = size / 5;

  return (
    <div
      className="rounded overflow-hidden shrink-0"
      style={{ width: size, height: size, background: avatar.bgColor }}
    >
      <svg width={size} height={size} viewBox="0 0 5 5" shapeRendering="crispEdges">
        {avatar.pixels.map((row, r) =>
          row.map((filled, c) =>
            filled ? (
              <rect
                key={`${r}-${c}`}
                x={c}
                y={r}
                width={1}
                height={1}
                fill={avatar.color}
              />
            ) : null,
          ),
        )}
      </svg>
      {/* cellSize 仅用于确保尺寸比例，SVG 已自适应 */}
      <span className="hidden">{cellSize}</span>
    </div>
  );
}
