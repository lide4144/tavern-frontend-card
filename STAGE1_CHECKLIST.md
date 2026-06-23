# Stage 1 — 地基工程：验证清单

## 单元测试
- [ ] `npm test` → all tests pass

## 构建
- [ ] `npm run build` → creates `dist/openworld-card.iife.js`
- [ ] 构建产物约 63KB，Vue 为外部引用（由酒馆助手 CDN 提供）
- [ ] `dist/openworld-card.iife.js` 即为酒馆助手脚本内容

## 部署（酒馆助手）
- [ ] 打开 SillyTavern → 扩展 → 酒馆助手 → 脚本管理
- [ ] 选择目标角色卡的角色脚本 → 新建或编辑脚本
- [ ] 粘贴 `dist/openworld-card.iife.js` 全文内容到脚本编辑器
- [ ] 保存、启用脚本
- [ ] 加载该角色卡
- [ ] 看到全屏游戏界面覆盖酒馆，黑底 + "边境之地 加载中..."
- [ ] 加载完成后显示 "边境之地" 标题 + "旅者 · 第 1 天"
- [ ] 底部状态栏显示 HP/MP/金币/位置
- [ ] 点击右上角 ✕ 退出按钮 → 界面恢复为正常酒馆
- [ ] 刷新页面 → 存档状态一致

## 开发模式
- [ ] `npm run dev` 启动 Vite 开发服务器（端口 5173）
- [ ] 将 `dist/openworld-card.iife.js` 内容粘贴到酒馆助手脚本编辑器
- [ ] 每次构建后需重新粘贴（开发阶段建议使用快捷键/脚本加速此流程）
