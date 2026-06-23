---
name: tavern-frontend-card
description: "构建 SillyTavern 大型前端角色卡（伪0层/游戏客户端）。使用 Vue 3 + TypeScript + 酒馆助手脚本架构创建全屏游戏界面。涵盖：伪0层架构设计（AI 不裁判/权威分离）、酒馆助手脚本沙箱模式 vs iframe+postMessage 方案选型、TavernHelper 直连通信、Zod 版本化存档案卷、Engine/Action/Dispatcher 游戏规则引擎、Vite 构建+Vue 外置部署流程。当用户提到'前端卡'、'伪0层'、'戴森球'、'前端游戏'、'酒馆前端'、'大型角色卡'、'游戏客户端'、'全屏界面'、'规则引擎'、'战斗系统'、'前端界面'、'iframe沙箱'、'TavernHelper'、'openworld'等关键词时触发，即使用户没有明确说'前端卡'也应触发。注意：这不同于 tavern-cards（后者负责角色卡内容/世界书/MVU/EJS 编写），本技能负责游戏客户端工程实现。当用户要编写角色基础信息、性格调色盘等创作流程时，应交由 tavern-cards 处理。"
---

# 大型前端角色卡（伪0层）工程实现

帮助用户从零构建 SillyTavern 大型前端角色卡。这是一套工程方法论——将 SillyTavern 从 AI 聊天界面扩展为一个可存档、可叙述、可扩展的 AIRP 游戏壳。

## 与 tavern-cards 的分工

| 技能 | 职责 |
|------|------|
| `tavern-cards` | 角色人设、世界书条目、MVU 变量、EJS 方案、开场白、性格调色盘等 **内容创作** |
| `tavern-frontend-card` | Vue 前端、Engine 规则引擎、酒馆助手脚本、构建部署、通信层等 **工程实现** |

两技能可能同时触发（用户需要前端卡 + 世界书内容）——按各自职责协同完成。

## 设计原则

```
前端是客户端。chat 变量是数据库。Engine 是规则裁判。AI 只做叙述者。
```

### 伪0层核心

伪0层就是把"AI 输出驱动世界"的顺序反过来。传统顺序：

```
玩家输入 → AI 理解 → AI 写剧情 → AI 更新变量 → 前端显示
```

伪0层顺序：

```
玩家操作前端 → 脚本结算规则 → 写入 chat 变量存档 → 构造局势摘要 → 请求 AI 叙述
```

区别：**裁判权从 AI 手里拿回来，交给前端脚本**。AI 只负责把已经发生的事讲得像真的。

### 权威分离矩阵

| 交给脚本（Engine） | 交给 AI |
|---|---|
| 背包数量、经验值、战斗伤害 | NPC 怎么说话 |
| 任务完成、地点移动、境界突破 | 挥剑时的画面 |
| 冷却时间、市场价格、资源结算 | 城市街道的气氛、队友的吐槽 |

判断标准：**如果结果错了会影响后续玩法，就交给脚本**。

---

## 架构决策树

### 方案 A：iframe + postMessage（旧方案，不推荐）

```
ST 主页面 → iframe（Vue 应用）→ 子 iframe（Blob URL 加载的 app）
         postMessage 通信         postMessage 通信
```

**问题：**
- 需要自己管理 iframe 创建/销毁
- Blob URL 的 origin 为 `"null"`，postMessage 校验麻烦
- 多层 iframe 嵌套，调试困难
- 酒馆助手已有完善的沙箱 iframe，不需要自己造

### 方案 B：TavernHelper 直连（推荐 ✅）

```
ST 主页面
  └─ 酒馆助手脚本 iframe（display:none，沙箱）
       ├─ Vue 应用挂载到 parent.document.body
       ├─ CSS 注入到 parent.document.head
       └─ API 调用：TavernHelper.getVariables()
```

**优势：**
- 酒馆助手管理 iframe 生命周期（创建/销毁/重载）
- `TavernHelper` 已注入所有 ST API（`getVariables`、`updateVariablesWith`、`generate` 等）
- Vue 由酒馆助手 CDN 提供（`vue.runtime.global.prod.min.js`），构建产物更小
- 无需 postMessage、无需 origin 校验、无 Blob URL 坑

---

## 技术栈

| 层 | 推荐选型 | 理由 |
|---|---|---|
| 框架 | Vue 3 + TypeScript + Vite | 生态成熟，SFC 开发效率高 |
| 状态管理 | Pinia | 与存档序列化天然配合 |
| 组件库 | Naive UI（暗色模式） | 暗色主题开箱即用，tree-shaking 好 |
| CSS | UnoCSS | 原子化，按需生成，主题定制灵活 |
| 存档校验 | Zod | TS 最佳实践的 runtime 校验 |
| 构建产物 | Vite IIFE 模式（Vue 外置） | 单文件 ≈ 63KB，粘贴即可部署 |

---

## 项目结构

```
openworld-card/
├── src/
│   ├── main.ts                    # 入口：挂载到 parent.document.body
│   ├── App.vue                    # 根组件：初始化存档 + 路由 Loading/App
│   ├── components/                # Vue 组件
│   │   ├── LoadingScreen.vue      # 加载过渡
│   │   ├── AppShell.vue           # 主壳（顶栏/退出/状态栏）
│   │   ├── CombatView.vue         #（后续）战斗界面
│   │   ├── MapPanel.vue           #（后续）地图面板
│   │   └── ...
│   ├── services/
│   │   └── saveService.ts         # TavernHelper 直连存档读写
│   ├── engine/                    # 纯 TS 规则层（无 UI 依赖）
│   │   ├── save.ts                # createNewSave / migrateSave
│   │   ├── dispatcher.ts          # dispatchAction 统一入口
│   │   ├── combat.ts              #（后续）战斗结算
│   │   └── tick.ts                #（后续）时间推进
│   ├── data/                      # 静态配置表
│   │   ├── items.ts               #（后续）装备/道具
│   │   ├── enemies.ts             #（后续）怪物
│   │   └── quests.ts              #（后续）任务
│   └── types/
│       └── save.ts                # Zod Schema + 类型导出
├── dist/
│   └── openworld-card.iife.js     # 构建产物（粘贴到脚本编辑器）
├── vite.config.ts                 # Vue 外置 + CSS 内联 + IIFE
├── package.json
└── tests/
    └── closed-loop.test.ts        # 集成测试
```

### main.ts 要点

```typescript
import { createApp } from 'vue';
import App from './App.vue';
import 'uno.css';

// 酒馆助手脚本 iframe 是 display:none 的，必须挂到父页面
const doc = parent.document;

// 把 CSS 注入到父页面（vite-plugin-css-injected-by-js 注入到当前 document）
const styles = Array.from(document.querySelectorAll('style'));
for (const style of styles) doc.head.appendChild(style);

// 创建挂载点
const root = doc.createElement('div');
root.id = 'openworld-root';
root.style.cssText = 'position:fixed;inset:0;z-index:99999';
doc.body.appendChild(root);

createApp(App).mount(root);

window.addEventListener('pagehide', () => {
  root.remove();
  for (const style of styles) style.remove();
});
```

---

## 存档案卷系统

### 三层结构

```typescript
const GameSaveSchema = z.object({
  version: z.number().default(SAVE_SCHEMA_VERSION),  // 用于迁移
  player: PlayerSchema,     // 角色数据（属性/装备/背包/任务）
  world: WorldSchema,       // 世界数据（位置/NPC好感/flags/区域）
  meta: MetaSchema,         // 元数据（tick/创建时间/游玩时长）
  activeCombat: CombatStateSchema.nullable(),  // 战斗中快照
});
```

### 版本迁移

```typescript
function migrateSave(raw: unknown): GameSave {
  const { version } = raw as { version?: number };
  let data = raw as Record<string, unknown>;
  // 迁移链在版本号递增时扩展：
  // while (version < SAVE_SCHEMA_VERSION) {
  //   if (version === 1) data = migrateV1toV2(data);
  //   version++;
  // }
  return GameSaveSchema.parse(data);
}
```

### 关键字段设计要点

| 字段 | 说明 | 选型理由 |
|------|------|---------|
| `flags` | `Record<string, boolean>` | 通用故事旗标，避免每个事件都往 Schema 加字段 |
| `currency` | `number` | RPG 没有金币说不过去 |
| `statusEffects` | 对象数组（含 id/duration/source） | `string[]` 存不住持续时间/来源 |
| `npcRelations` | `Record<string, {relation, met}>` | 光有好感度数字不够，需要知道见没见过 |
| `activeCombat` | `CombatState \| null` | 刷新页面后恢复战斗，防止逃战/刷掉落 |

---

## Engine / Action / Dispatcher 模式

### 单一动作入口

```typescript
type GameAction =
  | { type: 'LOCATION_CHANGE'; locationId: string }
  | { type: 'COMBAT_SKILL_USE'; skillId: string; targetId: string }
  | { type: 'ITEM_USE'; itemId: string; quantity?: number }
  | { type: 'REST' }
  | { type: 'TICK_NOW' };

type ActionResult = {
  ok: boolean;
  tone: 'success' | 'warning' | 'error' | 'info' | 'combat';
  message: string;
  shouldAskAI?: boolean;
  logs?: string[];
};
```

```typescript
function dispatchAction(save: GameSave, action: GameAction): ActionResult {
  tickSave(save, Date.now());

  switch (action.type) {
    case 'COMBAT_SKILL_USE':
      return resolveCombatSkill(save, action);
    case 'LOCATION_CHANGE':
      return changeLocation(save, action);
    // ...
  }
}
```

### Tick 系统

```typescript
const OFFLINE_LIMIT_MS = 24 * 60 * 60 * 1000; // 离线上限 24 小时

function tickSave(save: GameSave, now = Date.now()): void {
  const elapsedMs = Math.max(0, Math.min(now - save.meta.lastTickAt, OFFLINE_LIMIT_MS));
  if (elapsedMs <= 0) return;
  // 推进状态效果、生产队列、旅行计时等
  save.meta.totalPlayTimeMs += elapsedMs;
  save.meta.lastTickAt = now;
}
```

---

## SillyTavern 集成

### 部署步骤

1. `npm run build` → `dist/openworld-card.iife.js`（~63KB）
2. 复制全文
3. 打开 SillyTavern → 扩展 → 酒馆助手 → 脚本管理
4. 选择目标角色卡 → 角色脚本 → 新建或编辑
5. 粘贴脚本内容 → 保存 → 启用

### 酒馆助手运行时

脚本 iframe 启动时，`predefine.js` 自动注入：

| 全局变量 | 来源 | 用途 |
|---------|------|------|
| `TavernHelper` | `window.parent.TavernHelper` | API 入口 |
| `Vue` | CDN（`vue.runtime.global.prod.min.js`） | Vue 运行时 |
| `$` / `jQuery` | `window.parent.$` | DOM 操作 |
| `_` | `window.parent._` | lodash |

### 存档读写

```typescript
// 都是同步调用（内部通过 iframe bridge 通信，对调用方透明）
const variables = TavernHelper.getVariables({ type: 'chat' });
TavernHelper.updateVariablesWith(updater, { type: 'chat' });
```

### 退出清理

退出按钮执行 `parent.document.getElementById('openworld-root')?.remove()` 即可恢复酒馆界面。

---

## 开发模式

```bash
npm run dev            # Vite HMR 开发服务器 (port 5173)
npm run build          # 生产构建 → dist/openworld-card.iife.js
npm test               # vitest 运行全部测试
```

开发时每次 `npm run build` 后需要重新粘贴脚本内容到酒馆助手编辑器。建议开发流程：
1. 先用 `npm run dev` + 手动粘贴一次
2. 改代码 → 构建 → 重粘 → 测试

---

## v1 快速清单

伪0层前端卡必须首先跑通最小闭环：

- [ ] 构建产出单 JS 文件（≈63KB，Vue 外置）
- [ ] 粘贴到酒馆助手脚本编辑器后，刷新角色卡即可看到全屏界面
- [ ] 存档能读写 chat 变量（刷新后状态一致）
- [ ] 退出按钮能恢复酒馆界面
- [ ] 单元测试覆盖 save engine + save service
