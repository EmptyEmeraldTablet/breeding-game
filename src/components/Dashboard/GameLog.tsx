// src/components/Dashboard/GameLog.tsx
// 游戏日志

import { useGameStore } from '../../store/gameStore';

const LOG_COLORS: Record<string, string> = {
  generation: 'text-green-600',
  breeding: 'text-pink-600',
  death: 'text-gray-500',
  fight: 'text-red-600',
  starvation: 'text-red-700',
  sell: 'text-blue-600',
  buy: 'text-amber-600',
  milestone: 'text-purple-600 font-medium',
  info: 'text-stone-600',
};

export function GameLog() {
  const state = useGameStore((s) => s.state);
  if (!state) return null;

  const recentLogs = [...state.log].reverse().slice(0, 30);

  return (
    <div className="bg-white rounded-lg border border-stone-200 p-4">
      <h3 className="font-bold text-stone-800 mb-3">日志</h3>
      <div className="space-y-1 max-h-60 overflow-y-auto text-sm">
        {recentLogs.length === 0 ? (
          <div className="text-stone-400 text-center py-4">暂无日志</div>
        ) : (
          recentLogs.map((log, i) => (
            <div key={i} className="flex gap-2">
              <span className="text-stone-400 text-xs shrink-0">第{log.day}天</span>
              <span className={LOG_COLORS[log.type] ?? 'text-stone-600'}>{log.message}</span>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
