// src/App.tsx
// 应用入口：开始界面 + 游戏界面

import { useEffect, useState } from 'react';
import { useGameStore } from './store/gameStore';
import { Dashboard } from './components/Dashboard/Dashboard';

export default function App() {
  const { state, newGame, loadFromSave, hasExistingSave } = useGameStore();
  const [hasSave, setHasSave] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    hasExistingSave().then((exists) => {
      setHasSave(exists);
      setLoading(false);
    });
  }, [hasExistingSave]);

  const handleNewGame = () => {
    newGame();
  };

  const handleContinue = async () => {
    await loadFromSave();
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-stone-100">
        <div className="text-stone-500">加载中...</div>
      </div>
    );
  }

  if (!state) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-stone-100">
        <div className="bg-white rounded-xl border border-stone-200 p-8 max-w-md w-full mx-4 text-center">
          <div className="text-5xl mb-4">🐱</div>
          <h1 className="text-2xl font-bold text-stone-800 mb-2">猫咪繁育模拟器</h1>
          <p className="text-stone-500 text-sm mb-6">
            收养流浪猫，选择性繁育，培育出五项属性全 7 的完美猫咪。<br />
            注意管理近亲繁殖风险与拥挤压力。
          </p>
          <div className="space-y-2">
            {hasSave && (
              <button
                onClick={handleContinue}
                className="w-full bg-stone-800 text-white py-2.5 rounded-lg hover:bg-stone-700 font-medium"
              >
                继续游戏
              </button>
            )}
            <button
              onClick={handleNewGame}
              className="w-full bg-amber-600 text-white py-2.5 rounded-lg hover:bg-amber-700 font-medium"
            >
              新游戏
            </button>
          </div>
        </div>
      </div>
    );
  }

  return <Dashboard />;
}
