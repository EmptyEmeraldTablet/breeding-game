// src/store/gameStore.ts
// Zustand 全局状态管理

import { create } from 'zustand';
import { immer } from 'zustand/middleware/immer';
import type { GameState } from '../engine/types';
import {
  createInitialState,
  generatePendingStrays,
  adoptStray,
  rejectStray,
  advanceDay,
  buryCat,
  sellCat,
  purchaseFood,
  purchaseFurniture,
  addBreedingPair,
  removeBreedingPair,
  setBreedingPairSlot,
  removeCatFromBreeding,
} from '../engine/gameLoop';
import { RNG } from '../engine/rng';
import { assertConfigValid } from '../config';
import { saveGame, loadGame, hasSave } from '../db/save';

// 开发时校验配置
assertConfigValid();

interface GameStoreActions {
  state: GameState | null;

  newGame: () => void;
  loadFromSave: () => Promise<boolean>;
  save: () => Promise<void>;
  hasExistingSave: () => Promise<boolean>;

  nextDay: () => void;
  adopt: (catId: string) => void;
  reject: (catId: string) => void;

  bury: (catId: string) => void;
  sell: (catId: string) => void;
  buyFood: (amount: number) => void;
  buyFurniture: (defId: string) => void;

  addPair: () => void;
  removePair: (pairIndex: number) => void;
  setPairSlot: (pairIndex: number, slotIndex: 0 | 1, catId: string | null) => void;
  removeFromBreeding: (catId: string) => void;
}

type GameStore = GameStoreActions;

function makeRng(state: GameState): RNG {
  return new RNG(state.rngSeed + state.day * 1000 + Math.floor(Math.random() * 100000));
}

export const useGameStore = create<GameStore>()(
  immer((set, get) => ({
    state: null,

    newGame: () => {
      const initialState = createInitialState();
      // 生成第一天的待领养流浪猫
      const rng = makeRng(initialState);
      const withStrays = generatePendingStrays(initialState, rng);
      set((s) => {
        s.state = withStrays;
      });
    },

    loadFromSave: async () => {
      const loaded = await loadGame();
      if (loaded) {
        set((s) => {
          s.state = loaded;
        });
        return true;
      }
      return false;
    },

    save: async () => {
      const { state } = get();
      if (state) {
        await saveGame(state);
      }
    },

    hasExistingSave: async () => {
      return await hasSave();
    },

    nextDay: () => {
      const { state } = get();
      if (!state) return;
      const rng = makeRng(state);
      const newState = advanceDay(state, rng);
      set((s) => {
        s.state = newState;
      });
      get().save();
    },

    adopt: (catId) => {
      const { state } = get();
      if (!state) return;
      set((s) => {
        s.state = adoptStray(state, catId);
      });
    },

    reject: (catId) => {
      const { state } = get();
      if (!state) return;
      set((s) => {
        s.state = rejectStray(state, catId);
      });
    },

    bury: (catId) => {
      const { state } = get();
      if (!state) return;
      const newState = buryCat(state, catId);
      set((s) => {
        s.state = newState;
      });
    },

    sell: (catId) => {
      const { state } = get();
      if (!state) return;
      const newState = sellCat(state, catId);
      set((s) => {
        s.state = newState;
      });
    },

    buyFood: (amount) => {
      const { state } = get();
      if (!state) return;
      const newState = purchaseFood(state, amount);
      set((s) => {
        s.state = newState;
      });
    },

    buyFurniture: (defId) => {
      const { state } = get();
      if (!state) return;
      const newState = purchaseFurniture(state, defId);
      set((s) => {
        s.state = newState;
      });
    },

    addPair: () => {
      const { state } = get();
      if (!state) return;
      set((s) => {
        s.state = addBreedingPair(state);
      });
    },

    removePair: (pairIndex) => {
      const { state } = get();
      if (!state) return;
      set((s) => {
        s.state = removeBreedingPair(state, pairIndex);
      });
    },

    setPairSlot: (pairIndex, slotIndex, catId) => {
      const { state } = get();
      if (!state) return;
      set((s) => {
        s.state = setBreedingPairSlot(state, pairIndex, slotIndex, catId);
      });
    },

    removeFromBreeding: (catId) => {
      const { state } = get();
      if (!state) return;
      set((s) => {
        s.state = removeCatFromBreeding(state, catId);
      });
    },
  })),
);

export function useGameState(): GameState | null {
  return useGameStore((s) => s.state);
}
