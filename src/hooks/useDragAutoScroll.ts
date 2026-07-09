// src/hooks/useDragAutoScroll.ts
// 拖拽时自动滚动：当拖拽到视口上下边缘时自动滚动页面，提升远距离拖拽可达性

import { useEffect, useRef } from 'react';

const EDGE_THRESHOLD = 80; // 距离视口边缘多少像素开始触发滚动
const MAX_SCROLL_SPEED = 25; // 最大滚动速度 px/frame

export function useDragAutoScroll() {
  const rafRef = useRef<number | null>(null);
  const scrollSpeedRef = useRef(0);

  useEffect(() => {
    const handleDragOver = (e: DragEvent) => {
      // 仅在有拖拽内容时处理
      if (e.dataTransfer === null) return;

      const y = e.clientY;
      const viewportH = window.innerHeight;

      if (y < EDGE_THRESHOLD) {
        // 接近顶部，向上滚动
        const ratio = 1 - y / EDGE_THRESHOLD; // 0~1
        scrollSpeedRef.current = -MAX_SCROLL_SPEED * ratio;
      } else if (y > viewportH - EDGE_THRESHOLD) {
        // 接近底部，向下滚动
        const ratio = 1 - (viewportH - y) / EDGE_THRESHOLD;
        scrollSpeedRef.current = MAX_SCROLL_SPEED * ratio;
      } else {
        scrollSpeedRef.current = 0;
      }

      // 启动滚动循环
      if (rafRef.current === null && scrollSpeedRef.current !== 0) {
        const tick = () => {
          if (scrollSpeedRef.current !== 0) {
            window.scrollBy(0, scrollSpeedRef.current);
            rafRef.current = requestAnimationFrame(tick);
          } else {
            rafRef.current = null;
          }
        };
        rafRef.current = requestAnimationFrame(tick);
      }
    };

    const handleDragEnd = () => {
      scrollSpeedRef.current = 0;
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };

    // dragover 监听在 document 上，捕获所有拖拽事件
    document.addEventListener('dragover', handleDragOver);
    document.addEventListener('dragend', handleDragEnd);
    document.addEventListener('drop', handleDragEnd);

    return () => {
      document.removeEventListener('dragover', handleDragOver);
      document.removeEventListener('dragend', handleDragEnd);
      document.removeEventListener('drop', handleDragEnd);
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, []);
}
