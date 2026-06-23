# Stage 1 — 地基工程：验证清单

## 单元测试
- [ ] `npm test` → all tests pass

## 构建
- [ ] `npm run build` → creates `dist/openworld-card.iife.js`
- [ ] `node scripts/package-loader.mjs` → creates `dist/openworld-loader.js`
- [ ] `dist/openworld-loader.js` 中已无 `__OPENWORLD_BUNDLE__` 占位符

## 手动验证（SillyTavern）
- [ ] 将 `dist/openworld-loader.js` 放入 SillyTavern 的 `scripts/` 目录
- [ ] 加载任意角色卡
- [ ] 看到 iframe 弹出全屏界面，黑底 + "边境之地 加载中..."
- [ ] 加载完成后显示 "边境之地" 标题 + "旅者 · 第 1 天"
- [ ] 底部状态栏显示 HP/MP/金币/位置
- [ ] 点击右上角 ✕ 退出按钮 → iframe 关闭
- [ ] 刷新页面 → iframe 重新挂载 → 存档状态一致
