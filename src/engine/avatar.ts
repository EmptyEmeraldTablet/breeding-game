// src/engine/avatar.ts
// 基于猫 ID 哈希生成 5x5 对称像素图案 + 颜色

/** 简单字符串哈希（FNV-1a 变体），返回 32 位整数 */
export function hashId(id: string): number {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) {
    h ^= id.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** 5x5 对称图案：左右对称，只需决定左 3 列（含中列）共 15 个像素 */
export interface AvatarPattern {
  pixels: boolean[][]; // 5x5，true=填充
  color: string; // 主色
  bgColor: string; // 背景色
}

/** 从哈希值提取第 bitIdx 位开始的 n 位 */
function bits(hash: number, bitIdx: number, n: number): number {
  return (hash >>> bitIdx) & ((1 << n) - 1);
}

/** 根据猫 ID 生成对称像素图案和颜色 */
export function generateAvatar(id: string): AvatarPattern {
  const hash = hashId(id);

  // 5x5 左右对称：列 0,1,2 决定，列 3=列1，列 4=列0
  // 需要 3 列 x 5 行 = 15 位决定填充
  const pixels: boolean[][] = Array.from({ length: 5 }, () => Array(5).fill(false));
  let bit = 0;
  for (let row = 0; row < 5; row++) {
    for (let col = 0; col < 3; col++) {
      const filled = bits(hash, bit, 1) === 1;
      bit += 1;
      pixels[row][col] = filled;
      pixels[row][4 - col] = filled; // 镜像
    }
  }

  // 颜色：HSL，色相从哈希映射，饱和度和亮度固定在明亮范围
  const hue = bits(hash, 15, 9) / 511 * 360; // 0-360
  const color = `hsl(${hue.toFixed(0)}, 70%, 55%)`;
  const bgColor = `hsl(${hue.toFixed(0)}, 45%, 88%)`;

  return { pixels, color, bgColor };
}
