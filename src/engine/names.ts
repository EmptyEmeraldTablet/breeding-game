// src/engine/names.ts
// 猫咪名称生成器：组合式生成，避免重复

// 前缀：颜色 / 外观 / 食物 / 抽象
const NAME_PREFIXES = [
  // 颜色
  '小', '大', '黑', '白', '金', '银', '灰', '橘', '花', '斑',
  // 食物系
  '糖', '奶', '咖', '可', '抹', '草', '焦', '蜜', '果', '茶',
  '芝', '巧', '蓝', '柠', '桃', '樱', '栗', '莓',
];

// 后缀：可爱的单字 / 叠字
const NAME_SUFFIXES = [
  // 颜色外观
  '白', '黑', '黄', '灰', '花', '炭', '子', '球', '团', '豆',
  // 食物甜点
  '糖', '茶', '啡', '可', '酥', '糕', '冻', '卷', '派', '挞',
  '丁', '昔', '奇', '干', '露', '酱', '泥', '脆',
  // 拟声 / 可爱
  '咪', '喵', '呜', '呼', '噜', '宝', '福', '财', '吉', '安',
];

// 完整固定名字（高品质，优先使用但数量有限）
const FULL_NAMES = [
  '小白', '小花', '大黄', '黑炭', '橘子', '芝麻', '团子', '雪球',
  '咪咪', '阿福', '元宝', '招财', '豆豆', '布丁', '奶茶', '咖啡',
  '麻薯', '汤圆', '年糕', '奶酪', '可可', '奶昔', '曲奇', '饼干',
  '棉花', '云朵', '雪糕', '花生', '糯米', '果冻', '糖豆', '小可',
  '旺财', '来福', '小七', '阿黄', '阿灰', '阿黑', '阿白', '阿橘',
  '小翠', '小桃', '小樱', '小栗', '小莓', '小芝', '小焦', '小蜜',
  '奶泡', '奶盖', '芋圆', '椰果', '仙草', '布蕾', '玛奇', '拿铁',
  '摩卡', '美式', '卡布', '焦糖', '香草', '薄荷', '抹茶', '青柠',
];

/**
 * 生成一个不重复的猫名。
 * @param rng 随机数生成器
 * @param usedNames 已使用的名字集合
 */
export function generateCatName(rng: { nextInt: (min: number, max: number) => number; pick: <T>(arr: readonly T[]) => T; chance: (p: number) => boolean }, usedNames: Set<string> = new Set()): string {
  // 先尝试从完整名字中选取未使用的
  const availableFull = FULL_NAMES.filter((n) => !usedNames.has(n));
  if (availableFull.length > 0 && rng.chance(0.6)) {
    return rng.pick(availableFull);
  }

  // 组合生成：前缀 + 后缀
  for (let attempt = 0; attempt < 30; attempt++) {
    const prefix = rng.pick(NAME_PREFIXES);
    const suffix = rng.pick(NAME_SUFFIXES);
    const name = prefix + suffix;
    if (!usedNames.has(name)) {
      return name;
    }
  }

  // 兜底：加数字后缀
  let i = 2;
  while (true) {
    const base = FULL_NAMES[rng.nextInt(0, FULL_NAMES.length - 1)];
    const name = `${base}${i}`;
    if (!usedNames.has(name)) return name;
    i++;
  }
}
