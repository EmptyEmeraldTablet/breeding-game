// src/components/DropZone/DropZone.tsx
// 通用拖拽放置区域组件

import { useState, type ReactNode, type DragEvent } from 'react';

interface DropZoneProps {
  /** 接受的拖拽数据类型标识，用于判断是否允许放置 */
  acceptType: string;
  /** 放置回调，返回 catId */
  onDrop: (catId: string) => void;
  /** 额外的放置前置校验，返回 false 则不高亮/不接受 */
  canDrop?: (catId: string) => boolean;
  children: ReactNode;
  className?: string;
  /** 高亮时的额外样式 */
  activeClassName?: string;
  /** 空状态提示 */
  emptyHint?: ReactNode;
}

export function DropZone({
  acceptType,
  onDrop,
  canDrop,
  children,
  className = '',
  activeClassName = 'ring-2 ring-blue-400 bg-blue-50',
  emptyHint,
}: DropZoneProps) {
  const [isOver, setIsOver] = useState(false);
  const [canAccept, setCanAccept] = useState(false);

  const handleDragOver = (e: DragEvent) => {
    const type = e.dataTransfer.types.includes(acceptType);
    if (!type) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';

    const catId = e.dataTransfer.getData(acceptType);
    // getData 在 dragover 时可能为空，用 canDrop 的宽松判断
    const ok = !canDrop || catId === '' || canDrop(catId);
    setCanAccept(ok);
    setIsOver(true);
  };

  const handleDragLeave = (e: DragEvent) => {
    // 仅当离开容器本身时才取消高亮
    if (e.currentTarget.contains(e.relatedTarget as Node)) return;
    setIsOver(false);
    setCanAccept(false);
  };

  const handleDrop = (e: DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsOver(false);
    setCanAccept(false);
    const catId = e.dataTransfer.getData(acceptType);
    if (!catId) return;
    if (canDrop && !canDrop(catId)) return;
    onDrop(catId);
  };

  return (
    <div
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className={`${className} ${isOver && canAccept ? activeClassName : ''} transition-all`}
    >
      {children}
      {emptyHint && isOver && canAccept && (
        <div className="text-center text-blue-500 text-sm py-2">{emptyHint}</div>
      )}
    </div>
  );
}

/** 拖拽源辅助：设置拖拽数据 */
export function makeDragSource(acceptType: string, catId: string) {
  return (e: DragEvent) => {
    e.dataTransfer.setData(acceptType, catId);
    e.dataTransfer.effectAllowed = 'move';
  };
}
