// src/components/Milestones/Milestones.tsx
// 里程碑展示

import { gameConfig } from '../../config';
import { useGameStore } from '../../store/gameStore';

export function Milestones() {
  const state = useGameStore((s) => s.state);
  if (!state) return null;

  const achieved = new Set(state.milestones.map((m) => m.id));

  return (
    <div className="bg-white rounded-lg border border-stone-200 p-4">
      <h3 className="font-bold text-stone-800 mb-3">里程碑</h3>
      <div className="grid gap-2">
        {gameConfig.milestones.map((m) => {
          const done = achieved.has(m.id);
          const record = state.milestones.find((r) => r.id === m.id);
          return (
            <div
              key={m.id}
              className={`flex items-center gap-2 p-2 rounded ${
                done ? 'bg-amber-50 border border-amber-200' : 'bg-stone-50'
              }`}
            >
              <span className="text-lg">{done ? '🏆' : '🔒'}</span>
              <div className="flex-1">
                <div className={`text-sm font-medium ${done ? 'text-amber-800' : 'text-stone-500'}`}>
                  {m.name}
                </div>
                <div className="text-xs text-stone-400">{m.description}</div>
              </div>
              {done && record && (
                <span className="text-xs text-stone-400">第{record.achievedDay}天</span>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
