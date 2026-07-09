// src/db/save.ts
// IndexedDB 存档系统（基于 Dexie）

import Dexie, { type Table } from 'dexie';
import type { GameState } from '../engine/types';

interface SaveRecord {
  id: string; // 存档槽 id
  state: GameState;
  savedAt: number;
}

class GameDatabase extends Dexie {
  saves!: Table<SaveRecord, string>;

  constructor() {
    super('breeding-game');
    this.version(1).stores({
      saves: 'id, savedAt',
    });
  }
}

const db = new GameDatabase();

const DEFAULT_SAVE_ID = 'main';

/** 保存游戏状态 */
export async function saveGame(state: GameState): Promise<void> {
  try {
    await db.saves.put({
      id: DEFAULT_SAVE_ID,
      state,
      savedAt: Date.now(),
    });
  } catch (e) {
    console.error('存档失败:', e);
    throw e;
  }
}

/** 加载游戏状态 */
export async function loadGame(): Promise<GameState | null> {
  try {
    const record = await db.saves.get(DEFAULT_SAVE_ID);
    return record?.state ?? null;
  } catch (e) {
    console.error('读档失败:', e);
    return null;
  }
}

/** 检查是否存在存档 */
export async function hasSave(): Promise<boolean> {
  const record = await db.saves.get(DEFAULT_SAVE_ID);
  return !!record;
}

/** 删除存档 */
export async function deleteSave(): Promise<void> {
  await db.saves.delete(DEFAULT_SAVE_ID);
}
