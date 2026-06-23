# OpenWorld Card — 开放世界角色卡

## 项目简介
基于 SillyTavern + 酒馆助手的大型前端角色卡。黑暗奇幻开放世界 RPG，Vue 3 + TypeScript。

## 架构要点

```
项目构建产物 (dist/openworld-card.iife.js)
  → 粘贴到酒馆助手脚本编辑器作为"脚本内容"
  → 酒馆助手在沙箱 iframe 中执行该脚本
  → Vue 应用挂载到 parent.document.body（主页面）
  → API 调用通过 TavernHelper 全局对象直连 ST
```

## 关键文件

| 文件 | 职责 |
|------|------|
| `src/main.ts` | 入口：在 `parent.document` 创建挂载点 + 挂载 Vue |
| `src/App.vue` | 根组件：初始化存档、路由 Loading/AppShell |
| `src/services/saveService.ts` | 存档读写：调用 `TavernHelper.getVariables/updateVariablesWith` |
| `src/engine/save.ts` | 纯函数：createNewSave / migrateSave |
| `src/types/save.ts` | Zod 存档 Schema + 类型导出 |
| `vite.config.ts` | 构建配置：Vue 外置（酒馆助手 CDN 提供）、CSS 内联 |

## 通信方式

不要用 postMessage / iframeBridge。直接用 `TavernHelper` 全局对象。

```typescript
// 读取存档
TavernHelper.getVariables({ type: 'chat' });

// 写入存档
TavernHelper.updateVariablesWith(updater, { type: 'chat' });

// AI 生成（后续阶段）
TavernHelper.generate(config);
```

## 构建 & 部署

```bash
npm run build          # → dist/openworld-card.iife.js (~63KB)
npm test               # 运行测试
npm run dev            # Vite HMR 开发服务器 (port 5173)
```

部署：将 `dist/openworld-card.iife.js` 全文粘贴到酒馆助手脚本编辑器。

## 开发注意事项

1. `window` 指向酒馆助手的沙箱 iframe，`parent` 是 ST 主页面
2. 所有 UI 操作在 `parent.document` 上执行
3. `TavernHelper` 是同步 API（内部通过 iframe bridge 通信，但对调用方透明）
4. CSS 自动注入到 `parent.document.head`（`vite-plugin-css-injected-by-js`）
5. 退出时清理 `parent.document` 上的 `#openworld-root` 元素
