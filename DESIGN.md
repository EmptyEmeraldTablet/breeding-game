# 卡牌繁育游戏 — 设计方案

> 灵感来源：Mewgenics 猫咪繁育游戏。本游戏是一个基于 Web 的卡牌繁育模拟器，玩家通过收养流浪猫、选择性繁育来培育出 5 项属性全 7 的完美猫咪，同时管理资源、谱系与拥挤风险。

---

## 一、核心设计决策

| 决策点 | 结论 |
|---|---|
| 卡牌上限 | 无固定上限，但卡牌数量影响舒适度与打架频率，形成软约束 |
| 变异系统 | 预留接口，当前 `enabled: false` |
| 难度 | 单一平衡配置，不做多难度 |
| 游戏结束 | 无游戏结束，模拟可无限进行，用里程碑系统提供长期目标 |
| 卡牌展示 | 最简形式：名称 + 5 属性数值 + 关键状态标签 |
| 配置驱动 | 所有数值抽取到 `gameConfig.ts`，引擎零硬编码 |
| 打架选取 | 随机选取 2 只猫参与 |
| 受伤影响 | 仅影响繁殖相关概率，不影响遗传属性 |
| 存档系统 | 实现基本的单一存档系统 |

---

## 二、属性系统

五个可直接遗传属性：

| 属性 | 缩写 | 影响维度 |
|---|---|---|
| 力量 Strength | STR | 战斗力、交易价值 |
| 敏捷 Agility | AGI | 寿命加成 |
| 智力 Intelligence | INT | 繁殖概率 |
| 体质 Constitution | CON | 战斗力、寿命加成 |
| 魅力 Charm | CHA | 交易价值 |

约束：每属性值 1-7，五项之和 ≤ 35。

每只猫区分**遗传属性**（geneticStats，参与繁殖）和**实际属性**（actualStats，受近亲惩罚/受伤影响）。胜利条件要求两者都为 7。

---

## 三、卡牌数据结构

```typescript
interface CatCard {
  id: string;
  name: string;
  generation: number;

  geneticStats: { str: number; agi: number; int: number; con: number; cha: number };
  actualStats:  { str: number; agi: number; int: number; con: number; cha: number };

  age: number;
  maxLifespan: number;
  birthDay: number;

  parentId: [string, string] | null;
  inbreedingCoeff: number;
  disorders: Disorder[];
  isStray: boolean;

  status: 'alive' | 'graveyard' | 'sent';
  canBreed: boolean;

  injuries: Injury[];   // 受伤列表（临时性，仅影响繁殖概率）
}
```

---

## 四、流浪猫生成规则 S

**生成数量**：每天 1-2 只，概率各 50%。

**属性分布**：根据总吸引度 A 分档（每 25 点一档），各档对应不同的属性值概率分布表：

| 吸引度档位 | 属性值 1 | 2 | 3 | 4 | 5 | 6 | 7 |
|---|---|---|---|---|---|---|---|
| tier 0 (0-24) | 30 | 30 | 25 | 10 | 4 | 1 | 0 |
| tier 1 (25-49) | 15 | 25 | 25 | 20 | 10 | 4 | 1 |
| tier 2 (50-74) | 5 | 15 | 20 | 25 | 20 | 10 | 5 |
| tier 3+ (75+) | 2 | 8 | 15 | 25 | 25 | 15 | 10 |

**保底机制**：当吸引度 ≥ 25 时，每只流浪猫有概率保证至少一个属性为 7（基础 5%，每升一档 +3%）。

**总和约束**：生成后检查总和 ≤ 35，超限则将最高属性降为 (35 - 其余之和)。

---

## 五、繁殖机制 P

### 5.1 繁殖成功率

```
P(繁殖成功) = clamp(base + slope × effectiveComfort, min, max)
```

- 默认：base=0.5, slope=0.005, min=0.1, max=1.0
- Comfort=0 → 50%，Comfort=50 → 75%，Comfort=100 → 100%

### 5.2 属性遗传

对每个属性独立计算：

```
P(取较优值) = (1 + k × effectiveComfort) / (2 + k × effectiveComfort)
```

- 取优则取父母中较高的遗传值
- 否则 50/50 随机取父或母

### 5.3 后代可繁殖冷却

出生后 1 个游戏日（`cooldownDays`）后可繁殖。**流浪猫默认为成熟状态**（已有一定年龄且可立即繁殖）。

### 5.4 多对繁殖

繁殖槽不限制对数。玩家可添加多个繁殖对，每个繁殖对在夜晚结算时独立尝试繁殖。每天可有多对猫同时繁殖。

### 5.4 受伤影响

受伤的猫繁殖成功率乘以衰减系数（只影响概率，不影响遗传属性）。

---

## 六、近亲繁殖惩罚系统

### 6.1 COI 计算（Wright 公式）

```
F = Σ (1/2)^(n1+n2+1) × (1 + Fa)
```

- n1, n2：父母到共同祖先的代数
- Fa：共同祖先自身的近亲繁殖系数
- 谱系追溯最大深度 10 代

参考值：

| 亲缘关系 | 后代 COI |
|---|---|
| 父母×子女 | 25% |
| 兄妹 | 25% |
| 祖父母×孙 | 12.5% |
| 堂表兄妹 | 6.25% |

### 6.2 惩罚等级

| 等级 | COI 范围 | 惩罚效果 |
|---|---|---|
| 无惩罚 | < 5% | 无 |
| 轻度 | 5% - 12.5% | 20% 概率随机 1 属性实际值 -1；寿命 -2 天 |
| 中度 | 12.5% - 25% | 50% 概率随机 1-2 属性实际值 -1；寿命 -5 天；额外 15% 概率获得缺陷 |
| 重度 | > 25% | 80% 概率随机 2-3 属性实际值 -1 到 -2；寿命 -10 天；额外 30% 概率获得缺陷 |

**关键设计**：惩罚只降低**实际属性值**，**遗传属性值不变**。这创造了核心博弈——可通过近亲繁殖快速堆高遗传值，但实际值会被惩罚拉低，而胜利条件要求两者都为 7。

### 6.3 出生缺陷

```
P(出生缺陷) = base + coefficient × max(COI - threshold, 0)
```

默认：base=0.02, coefficient=0.4, threshold=0.2

缺陷类型：短寿、虚弱、不育、体弱等。

---

## 七、寿命系统

```python
base_lifespan = 25
attr_bonus = floor((sum(actual_stats) - 5) × 2/3)   # 范围 0-20
inbreeding_penalty = floor(COI × 20)                  # COI=0.25 时 -5 天
disorder_penalty = sum(disorder.lifespan_reduction)

max_lifespan = clamp(base + attr_bonus - inbreeding_penalty - disorder_penalty, 15, 45)
```

---

## 八、拥挤与打架系统

### 8.1 拥挤系统（软上限）

```
有效舒适度 = 家具舒适度总和 - 拥挤惩罚
拥挤惩罚 = max(0, 存活卡牌数 - 舒适容量) × 每只拥挤惩罚系数
舒适容量 = baseCapacity(10) + 家具容量加成
```

### 8.2 打架系统

每天夜晚，若存在拥挤（存活猫数 > 舒适容量），触发打架事件。

```
打架事件数 = floor(超额猫数 × 打架频率系数)
```

每个打架事件：
1. 随机选取 2 只猫参与
2. 战斗力：`actualStats.str + actualStats.con + random(0, 3)`
3. 败方掷骰：

| 后果 | 概率 | 效果 |
|---|---|---|
| 死亡 | 15% | 移入墓地 |
| 重伤 | 25% | 繁殖概率衰减，3 天恢复 |
| 轻伤 | 35% | 繁殖概率衰减，1 天恢复 |
| 无事 | 25% | 无实质影响 |

**设计意图**：打架与拥挤挂钩，形成正反馈人口调节。维持大量猫需投资家具提升舒适容量。

---

## 九、经济系统

| 要素 | 机制 |
|---|---|
| 食物消耗 | 每只存活猫每天消耗 1 食物 |
| 食物购买 | 1 钱币 = 5 食物 |
| 钱币来源 | 送出 ≥5 岁的猫，价值 = 10 + 实际属性和 × 2 |
| 食物不足 | 每天饿死 1 只属性最低的猫 |
| 家具购买 | 吸引度/舒适度/容量家具 |

家具示例：猫爬架(+5A)、猫窝(+5C, +2容量)、毛毯(+3C)、猫别墅(+3A, +3C, +5容量)。

---

## 十、每日游戏循环

```mermaid
flowchart TD
    A["🌅 新一天开始 (Day N)"] --> B["生成流浪猫 (1-2只)<br/>进入待领养队列"]
    B --> C["玩家决策：逐只收养 / 拒绝"]
    C --> D["🌞 白天 - 管理阶段"]
    D --> D1["查看牌堆"]
    D1 --> D2["送出 ≥5岁 的猫换钱币"]
    D2 --> D3["商店购买：食物 / 家具"]
    D3 --> D4["配置繁殖对（不限制对数）"]
    D4 --> D5["查看谱系树 / 墓地"]
    D5 --> E["🌙 夜晚 - 结算阶段"]
    E --> F["食物结算：每只存活猫 -1"]
    F --> F1{"食物 ≥ 0?"}
    F1 -- 否 --> F2["饿死属性最低的猫"]
    F1 -- 是 --> G["计算有效舒适度"]
    F2 --> G
    G --> H{"存在拥挤?"}
    H -- 是 --> I["触发打架事件"]
    I --> I1["败方掷骰：死亡/重伤/轻伤/无事"]
    I1 --> J
    H -- 否 --> J["所有繁殖对依次结算"]
    J --> K["生成后代 + 近亲惩罚判定"]
    K --> L["所有猫年龄 +1<br/>受伤恢复判定"]
    L --> M["里程碑检查"]
    M --> N["存档保存<br/>进入下一天"]
    N --> A
```

---

## 十一、里程碑系统（替代游戏结束）

| 里程碑 | 触发条件 |
|---|---|
| 初次繁育 | 首次成功繁殖后代 |
| 触及巅峰 | 任一猫任一属性达到 7 |
| 遗传完美 | 某猫遗传属性全 7 |
| 完美猫咪 | 某猫实际属性也全 7（终极目标） |
| 五十代王朝 | 培育出第 50 代猫 |
| 百日老猫 | 有猫活到最大寿命 |
| 谱系学者 | 谱系树超过 100 个节点 |
| 家族兴旺 | 同时存活 30 只猫 |

里程碑仅记录，不触发游戏结束。

---

## 十二、技术栈

| 层级 | 技术 | 理由 |
|---|---|---|
| 框架 | React 18 + TypeScript | 组件化适合卡牌 UI；TS 类型系统保障复杂遗传逻辑安全 |
| 构建 | Vite | 极速 HMR，开箱即用 TS 支持 |
| 状态管理 | Zustand + Immer 中间件 | 轻量无样板；Immer 处理深层嵌套猫数据树 |
| 样式 | Tailwind CSS | 快速构建卡牌布局 |
| 动画 | Framer Motion | 卡牌动画 |
| 谱系树 | React Flow | 可交互的谱系节点 |
| 随机数 | seedrandom / pure-rand | 可种子化 RNG，支持存档复现 |
| 持久化 | IndexedDB (Dexie.js) | 谱系数据量大，LocalStorage 不够用 |
| 测试 | Vitest | 单元测试遗传算法、COI 计算 |

**为什么不用 Phaser/PixiJS**：卡牌游戏以 UI 交互 + 数据逻辑为主，不需要逐帧渲染游戏循环。React DOM 胜任卡牌拖拽、翻牌动画。

---

## 十三、项目结构

```
breeding-game/
├── src/
│   ├── config/
│   │   ├── gameConfig.ts          # 唯一配置源（所有数值）
│   │   ├── validate.ts            # 配置校验函数
│   │   └── types.ts               # 配置类型定义
│   ├── engine/                    # 纯逻辑层（零 UI 依赖）
│   │   ├── types.ts               # CatCard, GameState 等
│   │   ├── rng.ts                 # 可种子化 RNG
│   │   ├── generation.ts          # 流浪猫生成 S
│   │   ├── breeding.ts            # 繁殖逻辑
│   │   ├── inbreeding.ts          # COI 计算 + 惩罚
│   │   ├── crowding.ts            # 拥挤/打架
│   │   ├── lifespan.ts            # 寿命计算
│   │   ├── economy.ts             # 经济系统
│   │   ├── milestones.ts          # 里程碑检查
│   │   └── gameLoop.ts            # 每日结算编排
│   ├── store/
│   │   └── gameStore.ts           # Zustand 全局状态
│   ├── components/
│   │   ├── Card/                  # 卡牌组件
│   │   ├── BreedingSlot/          # 繁殖槽
│   │   ├── PedigreeTree/          # 谱系树
│   │   ├── Shop/                  # 商店
│   │   ├── Graveyard/             # 墓地
│   │   ├── Milestones/            # 里程碑展示
│   │   └── Dashboard/             # 主界面
│   ├── db/
│   │   └── save.ts                # IndexedDB 存档
│   ├── hooks/
│   ├── utils/
│   └── App.tsx
├── tests/
├── vite.config.ts
├── tsconfig.json
└── package.json
```

---

## 十四、游戏状态结构

```typescript
interface GameState {
  day: number;
  food: number;
  coins: number;
  cards: CatCard[];
  breedingSlot: [string | null, string | null];
  furniture: PlacedFurniture[];
  milestones: { id: string; achievedDay: number }[];
  log: LogEntry[];
  rngSeed: number;
  lastSaved: number;
}
```

---

## 十五、核心算法

### COI 计算（谱系递归）

```typescript
function calculateCOI(cat, allCats, maxDepth = 10): number {
  const paternalAncestors = getAncestors(cat.parentId[0], allCats, maxDepth);
  const maternalAncestors = getAncestors(cat.parentId[1], allCats, maxDepth);
  let coi = 0;
  for (const [ancestorId, { n1, n2, ancestorCOI }] of findCommon(paternalAncestors, maternalAncestors)) {
    coi += Math.pow(0.5, n1 + n2 + 1) * (1 + ancestorCOI);
  }
  return Math.min(coi, 1.0);
}
```

### 有效舒适度

```typescript
function getEffectiveComfort(furniture, aliveCardCount): number {
  const baseComfort = sum(furniture.comfort);
  const capacity = baseCapacity + sum(furniture.capacityBonus);
  const overflow = max(0, aliveCardCount - capacity);
  return baseComfort - overflow * comfortPenaltyPerCard;
}
```
