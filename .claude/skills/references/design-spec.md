# 黑暗奇幻开放世界角色卡 —— 设计文档

> 版本：v1 | 日期：2026-06-23 | 状态：待审

## 1. 项目概览

### 1.1 产品定位

在 SillyTavern 内以"伪 0 层"架构运行的大型前端角色卡。玩家体验的是一个完整的黑暗奇幻开放世界 RPG 客户端，SillyTavern 退至后端担任 AI 叙述引擎 + 存档数据库。

### 1.2 设计原则

| 原则 | 说明 |
|------|------|
| AI 不裁判 | 所有影响玩法连续性的数值判定由 Engine 负责，AI 只叙述 |
| 权威分离 | 前端是客户端，存档是数据库，Engine 是裁判，AI 是叙述者 |
| 统一入口 | 所有游戏操作走 `dispatchAction()`，不允许多处直接改存档 |
| 版本化存档 | 存档带 schemaVersion，加载时校验 + 迁移 |
| 世界书按需路由 | 不常驻所有设定，按玩家位置激活对应条目 |

### 1.3 世界观速览

| 维度 | 设定 |
|------|------|
| 风格 | 黑暗奇幻 |
| 规模 | 区域级 — 一个饱经战乱的边界王国 |
| 主角 | 单人，失忆开局，逐步找回身份 |
| 核心玩法 | 探索发现、战斗生存、任务赏金、收集成长 |
| 战斗深度 | 规则驱动（属性 + 技能 + 装备 + 法术 + 骰子） |

## 2. 整体架构

```
┌─────────────────────────────────────────────────────────────────┐
│                    SillyTavern 宿主                               │
│  ┌─────────────────┐ ┌──────────────┐ ┌─────────────────────┐  │
│  │ 角色卡 + 世界书   │ │ chat 变量存档 │ │ AI 生成服务         │  │
│  │ (内容层)          │ │ (数据库)      │ │ (叙述者)            │  │
│  └────────┬────────┘ └──────┬───────┘ └────────┬────────────┘  │
│           │                 │                   │               │
│           └─────────────────┼───────────────────┘               │
│                    TavernHelper API (proxied via predefine.js)   │
└────────────────────────────┼───────────────────────────────────┘
                             │  parent.TavernHelper.getVariables()
                             │  parent.TavernHelper.updateVariablesWith()
                             │  parent.TavernHelper.generate()
                             ▼
┌─────────────────────────────────────────────────────────────────┐
│             酒馆助手脚本 iframe (display:none)                    │
│                                                                  │
│  脚本内容在此执行，通过 parent.document 操作主页面 DOM           │
│  ┌───────────────────────────────────────────────────────────┐  │
│  │               Game Client (Vue 3, 挂载到父页面)            │  │
│  │  ┌──────────────┐ ┌─────────────┐ ┌────────────────────┐  │  │
│  │  │ 地图/探索面板  │ │ 战斗界面     │ │ 背包/装备面板      │  │  │
│  │  ├──────────────┤ ├─────────────┤ ├────────────────────┤  │  │
│  │  │ 属性面板      │ │ 任务追踪面板  │ │ 调试面板           │  │  │
│  │  ├──────────────┤ ├─────────────┤ ├────────────────────┤  │  │
│  │  │ 通讯日志      │ │ AI 对话窗    │ │ Loading / 加载态   │  │  │
│  │  └──────┬───────┘ └──────┬──────┘ └────────────────────┘  │  │
│  │         │                │                                 │  │
│  │         ▼                ▼                                 │  │
│  │  ┌────────────────────────────────────────────────────┐   │  │
│  │  │              Pinia Store (状态管理)                  │   │  │
│  │  └────────────────────────┬───────────────────────────┘   │  │
│  └───────────────────────────┼───────────────────────────────┘  │
└──────────────────────────────┼──────────────────────────────────┘
                               │
                               ▼
┌─────────────────────────────────────────────────────────────────┐
│                  Game Engine (纯 TypeScript)                       │
│  ┌────────────┐ ┌───────────┐ ┌──────────┐ ┌───────────────┐   │
│  │ Dispatcher  │ │ Combat    │ │ Quest    │ │ Skill/Item    │   │
│  │ (Action)    │ │ Engine    │ │ Engine   │ │ Engine        │   │
│  ├────────────┤ ├───────────┤ ├──────────┤ ├───────────────┤   │
│  │ Tick       │ │ Loot      │ │ NPC      │ │ Location/     │   │
│  │ System     │ │ Engine    │ │ Engine   │ │ Explore       │   │
│  └────────────┘ └───────────┘ └──────────┘ └───────────────┘   │
│  ┌──────────────────────────────────────────────────────────┐   │
│  │               Data Tables (静态配置)                       │   │
│  │   怪物表 / 装备表 / 技能表 / 任务表 / 掉落表 / 地点表      │   │
│  └──────────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────────┘
```

### 2.1 通信架构

Vue 应用运行在酒馆助手的脚本沙箱 iframe 中，通过 `TavernHelper` 全局对象直接调用父窗口 API。不需要 postMessage 层。

```
脚本 iframe (Vue 应用)               SillyTavern 主页面
     │                                      │
     │─ TavernHelper.getVariables() ───────►│  读取 chat 变量 (同步)
     │◄── Record<string, any> ──────────────┤
     │                                      │
     │─ TavernHelper.updateVariablesWith() ─►│  写入 chat 变量 (同步)
     │◄── Record<string, any> ──────────────┤
     │                                      │
     │─ TavernHelper.generate() ───────────►│  AI 生成 (异步)
     │◄── stream / promise ────────────────┤
     │                                      │
     │─ parent.document.body.appendChild() ─►│  在主页面上创建 UI
     │─ parent.document.getElementById() ──►│  访问主页面 DOM
```

Vue 应用挂载到 `parent.document.body` 上的 `<div id="openworld-root">` 元素。
CSS 样式由 `vite-plugin-css-injected-by-js` 在脚本初始化时注入到 `parent.document.head`。

### 2.2 调用约定

所有游戏操作统一入口：

```typescript
type GameAction =
  | { type: "LOCATION_CHANGE"; locationId: string }
  | { type: "QUEST_ACCEPT"; questId: string }
  | { type: "COMBAT_SKILL_USE"; skillId: string; targetId: string }
  | { type: "ITEM_USE"; itemId: string; quantity?: number }
  | { type: "EQUIP_CHANGE"; slot: "weapon" | "armor" | "accessory"; itemId: string | null }
  | { type: "REST" }
  | { type: "TICK_NOW" };

type ActionResult = {
  ok: boolean;
  tone: "success" | "warning" | "error" | "info" | "combat";
  message: string;
  shouldAskAI?: boolean;
  logs?: GameLog[];
};
```

## 3. 存档系统

### 3.1 Schema 结构

```typescript
const SAVE_SCHEMA_VERSION = 1;

// ── 玩家数据 ──
const PlayerSchema = z.object({
  name: z.string().default("旅者"),
  level: z.number().min(1).max(100).default(1),
  experience: z.number().min(0).default(0),
  currency: z.number().min(0).default(0),

  attributes: z.object({
    strength: z.number().default(10),
    agility: z.number().default(10),
    endurance: z.number().default(10),
    intelligence: z.number().default(10),
    perception: z.number().default(10),
  }),

  combat: z.object({
    hp: z.number().default(100),
    maxHp: z.number().default(100),
    mp: z.number().default(50),
    maxMp: z.number().default(50),
    statusEffects: z.array(z.object({
      id: z.string(),
      duration: z.number().optional(),
      source: z.string().optional(),
    })).default([]),
  }),

  equipment: z.object({
    weapon: z.string().nullable().default(null),
    armor: z.string().nullable().default(null),
    accessory: z.string().nullable().default(null),
  }),

  inventory: z.array(z.object({
    id: z.string(),
    quantity: z.number().min(1).default(1),
  })).default([]),

  quests: z.object({
    active: z.array(z.string()).default([]),
    completed: z.array(z.string()).default([]),
    failed: z.array(z.string()).default([]),
  }),
});

// ── 战斗快照（持久化，选项 B：保存战斗中间态）──
const CombatStateSchema = z.object({
  enemyId: z.string(),
  enemyHp: z.number(),
  enemyMaxHp: z.number(),
  enemyStatus: z.array(z.object({
    id: z.string(),
    duration: z.number().optional(),
    source: z.string().optional(),
  })).default([]),
  round: z.number().default(1),
  log: z.array(z.string()).default([]),
  startedAt: z.number(),
});

// ── 世界数据 ──
const WorldSchema = z.object({
  regionId: z.string().default("border_wastes"),
  locationId: z.string().default("crossroads"),
  discoveredLocations: z.array(z.string()).default(["crossroads"]),
  npcRelations: z.record(z.object({
    relation: z.number(),
    met: z.boolean().default(false),
  })).default({}),
  worldPhase: z.number().default(0),
  flags: z.record(z.boolean()).default({}),
});

// ── 元数据 ──
const MetaSchema = z.object({
  lastTickAt: z.number(),
  totalPlayTimeMs: z.number().default(0),
  createdAt: z.number(),
});

// ── 存档根 ──
const GameSaveSchema = z.object({
  version: z.number().default(SAVE_SCHEMA_VERSION),
  player: PlayerSchema,
  world: WorldSchema,
  meta: MetaSchema,
  activeCombat: CombatStateSchema.nullable().default(null),
  // combat 状态策略：选项 B（保存战斗快照）
  // 如果用户在战斗中途刷新，加载时恢复 combat 状态。
  // 战斗结束后结算回 player.combat.hp/mp 并清空 activeCombat。
});

type GameSave = z.infer<typeof GameSaveSchema>;
```

### 3.2 创建与迁移

```typescript
function createNewSave(playerName = "旅者"): GameSave {
  return GameSaveSchema.parse({
    version: SAVE_SCHEMA_VERSION,
    player: { name: playerName },
    world: {},
    meta: {
      lastTickAt: Date.now(),
      createdAt: Date.now(),
    },
  });
}

function migrateSave(raw: unknown): GameSave {
  const withVersion = z.object({ version: z.number() }).passthrough().parse(raw);
  let data = raw as Record<string, unknown>;
  // 未来迁移链在此扩展：
  // while (withVersion.version < SAVE_SCHEMA_VERSION) {
  //   if (withVersion.version === 1) { data = migrateV1toV2(data); }
  //   // ...
  // }
  return GameSaveSchema.parse(data);
}
```

### 3.3 读写服务

```typescript
const SAVE_KEY = "openworld_save";

async function loadSave(): Promise<GameSave> {
  try {
    const variables = await getVariables({ type: "chat" });
    const raw = variables[SAVE_KEY];
    if (!raw) return createNewSave();
    return migrateSave(raw);
  } catch (err) {
    // 存档加载失败时降级：返回新存档 + 触发 UI 错误提示
    // 可能原因：getVariables 网络异常、存档损坏校验失败
    console.error("[loadSave] 存档加载失败，回退到新存档:", err);
    return createNewSave();
  }
}

async function writeSave(save: GameSave): Promise<boolean> {
  try {
    await updateVariablesWith((vars) => {
      vars[SAVE_KEY] = save;
      return vars;
    }, { type: "chat" });
    return true;
  } catch (err) {
    console.error("[writeSave] 存档写入失败:", err);
    return false; // 调用方据此通知玩家手动重试
  }
}
```

## 4. 游戏引擎核心

### 4.1 Dispatcher

所有玩法操作的统一入口，负责校验 + 派发 + 结算：

```typescript
function dispatchAction(save: GameSave, action: GameAction): ActionResult {
  tickSave(save, Date.now());

  switch (action.type) {
    case "LOCATION_CHANGE": return changeLocation(save, action);
    case "QUEST_ACCEPT": return acceptQuest(save, action);
    case "COMBAT_SKILL_USE": return useCombatSkill(save, action);
    case "ITEM_USE": return useItem(save, action);
    case "EQUIP_CHANGE": return equipItem(save, action);
    case "REST": return rest(save);
    case "TICK_NOW": return { ok: true, tone: "info", message: "时间推进完成。" };
    default: return { ok: false, tone: "error", message: "未知动作。" };
  }
}
```

### 4.2 Tick 系统

```typescript
const OFFLINE_LIMIT_MS = 24 * 60 * 60 * 1000; // 离线结算上限 24 小时

function tickSave(save: GameSave, now = Date.now()): void {
  const elapsedMs = Math.max(0, Math.min(now - save.meta.lastTickAt, OFFLINE_LIMIT_MS));
  if (elapsedMs <= 0) return;

  const seconds = elapsedMs / 1000;

  // 各系统的 tick 推进
  tickStatusEffects(save, seconds);    // 状态效果计时
  // tickCrafting(save, seconds);      // 未来：生产队列
  // tickTravel(save, seconds);        // 未来：旅行计时

  save.meta.totalPlayTimeMs += elapsedMs;
  save.meta.lastTickAt = now;
}
```

### 4.3 战斗 Engine（概要，阶段 2 细化）

```
Combat Engine
├── initCombat(save, enemyId) → 创建战斗状态
├── playerAction(save, action) → 处理玩家回合
│   ├── 校验技能是否可用 (冷却/MP)
│   ├── 命中判定 (敏捷 vs 敌人闪避)
│   ├── 伤害计算 (力量 + 武器 + 技能倍率 vs 敌人护甲)
│   ├── 状态效果应用
│   └── 敌人 AI 决策
├── resolveRound(save) → 执行敌人回合
└── checkVictory(save) → 胜负判定 + 掉落结算
```

### 4.4 数据表（静态配置）

```typescript
interface ItemData {
  id: string;
  name: string;
  description: string;
  type: "weapon" | "armor" | "accessory" | "consumable" | "quest";
  value: number;              // 售价
  effects?: AttributeMods;    // 装备属性修正
}

interface EnemyData {
  id: string;
  name: string;
  description: string;
  level: number;
  hp: number;
  mp: number;
  attributes: AttributeMods;
  skills: string[];
  lootTable: LootEntry[];
  locations: string[];        // 出没地点
}

interface SkillData {
  id: string;
  name: string;
  description: string;
  type: "melee" | "ranged" | "magic" | "defense";
  mpCost: number;
  cooldown: number;
  hitRate: number;            // 0-1
  damageMultiplier: number;
  statusEffects?: string[];
}
```

## 5. 前端 UI 组件

### 5.1 组件目录

```
src/
├── components/
│   ├── layout/
│   │   ├── AppShell.vue          # 主壳 + 导航 (带退出按钮)
│   │   ├── LoadingScreen.vue     # 加载态 (黑底 + 文字)
│   │   └── TopBar.vue            # 状态栏 (HP/MP/金币/位置)
│   ├── exploration/
│   │   ├── MapPanel.vue          # 区域地图
│   │   └── LocationDetail.vue    # 当前地点描述 + 交互
│   ├── combat/
│   │   ├── CombatView.vue        # 战斗主界面
│   │   ├── EnemyStatus.vue       # 敌人状态条
│   │   ├── SkillBar.vue          # 技能指令区
│   │   └── CombatLog.vue         # 战斗日志
│   ├── inventory/
│   │   ├── InventoryPanel.vue    # 背包界面
│   │   ├── EquipmentSlots.vue    # 装备槽位
│   │   └── ItemTooltip.vue       # 物品提示
│   ├── character/
│   │   ├── AttributePanel.vue    # 属性面板
│   │   └── QuestJournal.vue      # 任务日志
│   ├── communication/
│   │   ├── AIChatPanel.vue       # AI 对话窗
│   │   └── MessageLog.vue        # 系统消息/剧情流
│   └── debug/
│       ├── DebugPanel.vue        # 存档查看/导出/导入
│       └── HealthCheck.vue       # 健康检查
├── engine/                       # 纯 TS 规则层
│   ├── dispatcher.ts
│   ├── combat.ts
│   ├── quest.ts
│   ├── items.ts
│   ├── tick.ts
│   └── loot.ts
├── data/                         # 静态配置表
│   ├── items.ts
│   ├── enemies.ts
│   ├── skills.ts
│   ├── locations.ts
│   └── quests.ts
├── stores/                       # Pinia
│   ├── usePlayerStore.ts
│   ├── useWorldStore.ts
│   └── useCombatStore.ts
├── services/                     # 酒馆通信 (TavernHelper 直连)
│   ├── saveService.ts
│   └── aiService.ts              # 后续阶段添加
└── types/                        # 类型定义
    ├── save.ts
    ├── action.ts
    └── data.ts
```

### 5.2 视觉主题

黑暗奇幻风格，Naive UI 暗色模式为基础：

- **主色**：深灰 (#1a1a2e) / 暗红 (#8b0000) / 旧金 (#b8860b)
- **字体**：衬线体 (标题) + 无衬线体 (正文)
- **UI 风格**：粗边框、低饱和度、仿 parchment 纹理的背景

### 5.3 Loading 态

iframe 加载期间显示黑底白字的 loading 页：

```
┌─────────────────────────────────┐
│                                 │
│                                 │
│         边境之地                 │
│    加载中...                     │
│                                 │
│    ■■■■■■■□□□ 72%              │
│                                 │
│                                 │
└─────────────────────────────────┘
```

加载完成后平滑过渡到主界面。

## 6. SillyTavern 集成

### 6.1 部署方式

项目构建产物 `dist/openworld-card.iife.js`（约 63KB）是酒馆助手的**脚本内容**。部署只需一步：将该文件的全文粘贴到酒馆助手的脚本编辑器中。

```
打开 SillyTavern → 扩展 → 酒馆助手 → 脚本管理
  → 选择目标角色卡 → 角色脚本 → 新建/编辑
  → 粘贴 dist/openworld-card.iife.js 全文
  → 保存 → 启用
```

脚本运行时，酒馆助手的 `predefine.js` 会自动：

1. 在隐藏的沙箱 iframe 中执行脚本内容
2. 从 `window.parent` 注入 `TavernHelper` 全局对象
3. 从 CDN 注入 `Vue` 运行时（`vue.runtime.global.prod.min.js`）
4. 注入 `window.$ = window.parent.$`（jQuery 代理）

```javascript
// predefine.js 核心逻辑（简化）
window._ = window.parent._;
window.TavernHelper = window.parent.TavernHelper;  // API 代理
// Vue 已在 third_party_script.html 中以 <script> 标签注入
```

### 6.2 Runtime Context

脚本运行时所处的上下文：

| 维度 | 说明 |
|------|------|
| **运行位置** | 酒馆助手创建的隐藏 `display:none` iframe |
| **Vue 挂载** | `parent.document.body`（主页面，覆盖全屏） |
| **API 入口** | `TavernHelper.getVariables()` / `.updateVariablesWith()` / `.generate()` |
| **Vue 来源** | 酒馆助手 CDN（`vue.runtime.global.prod.min.js`），构建时外置 |
| **CSS** | 由 `vite-plugin-css-injected-by-js` 注入到 `parent.document.head` |
| **退出** | 移除 `parent.document` 上的 `#openworld-root` 元素 |

### 6.3 存档读写

```typescript
// 读取存档
function loadSave(): GameSave {
  const variables = TavernHelper.getVariables({ type: 'chat' });
  const raw = variables['openworld_save'];
  if (!raw) return createNewSave();
  return migrateSave(raw);
}

// 写入存档
function writeSave(save: GameSave): boolean {
  TavernHelper.updateVariablesWith((vars) => {
    vars['openworld_save'] = save;
    return vars;
  }, { type: 'chat' });
  return true;
}
```

```
你现在只负责AIRP、角色互动、叙述、建议和气氛。

以下内容由前端脚本决定，你不能更改、伪造或宣称已经完成：
- 资源、物品、经验、等级
- 战斗伤害、命中判定、胜负
- 任务状态、地点移动
- 装备变更、属性变化
- 世界书内容

你可以：
- 根据权威局势进行角色扮演
- 描述场景、动作、情绪、NPC反应
- 解释当前局势
- 给出下一步建议

你不可以：
- 输出MVU更新命令、JSON存档、函数调用
- 宣称自己已经修改存档
- 编造脚本没有给出的奖励或结果

当前权威局势：
[局势摘要由脚本动态生成]
```

## 7. 项目分工阶段

### 阶段 1：地基
**目标：最小闭环 — "能跑起来，存档不丢"**

| 任务 | 预估工时 |
|------|---------|
| Vue 3 + Vite + TS 项目脚手架 | 2h |
| TypeScript 配置 + ESLint | 1h |
| 存档 Schema (Zod) | 2h |
| 存档服务 (加载/保存/创建/迁移) | 3h |
| TavernHelper 服务层 (getVariables/updateVariablesWith) | 2h |
| 前端壳 (AppShell + LoadingScreen + 退出按钮) | 3h |
| 最小闭环集成测试 | 2h |
| **合计** | **15h** |

### 阶段 2：引擎核心
**目标：能算 — "Dispatcher + 战斗 + Tick 可验证"**

- Dispatcher + Action 系统
- Tick 系统
- 战斗 Engine (回合制)
- 物品/装备 Engine
- 静态数据表 (初始装备、3 种怪物)
- 单元测试覆盖核心逻辑

### 阶段 3：前端界面
**目标：能看能点 — "完整的战斗流程"**

- 属性/状态面板
- 背包/装备面板
- 战斗界面 (指令 + 日志 + 状态)
- 地图/区域面板

### 阶段 4：SillyTavern 集成
**目标：AI 加入 — "打完 → AI 描写 → 写楼层"**

- AI 局势摘要生成器
- AI 生成接入 (流式)
- 聊天楼层记录
- AI 提示词模板

### 阶段 5：世界内容
**目标：有世界可探索**

- 区域与地点 (4-5 区域，每区 3-5 地点)
- NPC 与势力
- 任务链 (1 主线 + 3-5 支线)
- 怪物配置 (10-15 种)
- 装备/技能表

### 阶段 6：打磨
**目标：稳了**

- 调试面板
- 健康检查
- 离线处理
- 错误恢复机制

## 8. 技术决策记录

| 决策 | 选择 | 理由 |
|------|------|------|
| 框架 | Vue 3 + TS + Vite | 标准选型，生态成熟 |
| 状态管理 | Pinia | 官方推荐，与存档序列化天然配合 |
| 组件库 | Naive UI (暗色模式) | 暗色主题开箱即用，tree-shaking 好 |
| CSS 方案 | UnoCSS | 原子化，性能好，主题定制灵活 |
| 存档校验 | Zod | TS 生态最佳选择 |
| iframe 加载 | 无（由酒馆助手管理） | 脚本运行在酒馆助手的沙箱 iframe 中，不需要自己创建 iframe |
| 通信方式 | TavernHelper 全局对象（酒馆助手注入） | 直接调用 `parent.TavernHelper` 的 API，不需要 postMessage |
| 构建产物 | Vite IIFE → 单个 JS（Vue 外置） | 产物 ≈ 63KB，Vue 由酒馆助手 CDN 提供 |
| 离线结算上限 | 24 小时 | 避免久离线后打开导致世界爆炸 |
| 战斗中断策略 | B（保存 activeCombat 快照） | 刷新页面后恢复战斗，防止玩家利用刷新逃战/刷掉落 |
| CSS | `vite-plugin-css-injected-by-js` 内联 | 注入到 `parent.document.head`，无需外部样式表 |
