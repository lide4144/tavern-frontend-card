<script setup lang="ts">
defineProps<{
  playerName: string;
  currentDate: string;
}>();

function exitGame() {
  // Send exit message to parent loader script
  window.parent.postMessage({ type: "EXIT_GAME" }, "*");
}
</script>

<template>
  <div class="app-shell">
    <!-- Top bar -->
    <header class="top-bar">
      <span class="game-title">边境之地</span>
      <span class="player-info">{{ playerName }} · {{ currentDate }}</span>
      <button class="exit-btn" @click="exitGame">✕ 退出</button>
    </header>

    <!-- Main content placeholder -->
    <main class="main-content">
      <div class="welcome-card">
        <h2>边境之地</h2>
        <p>欢迎归来，{{ playerName }}。</p>
        <p class="subtitle">今天是你在边境王国的 {{ currentDate }}。</p>
        <p class="hint">世界内容将在后续阶段加入。</p>
      </div>
    </main>

    <!-- Status bar -->
    <footer class="status-bar">
      <span>HP: 100/100</span>
      <span>MP: 50/50</span>
      <span>金币: 0</span>
      <span>边境荒原 · 十字路口</span>
    </footer>
  </div>
</template>

<style scoped>
.app-shell {
  position: fixed;
  inset: 0;
  display: flex;
  flex-direction: column;
  background: #1a1a2e;
  color: #ccc;
  font-family: sans-serif;
}
.top-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0.6rem 1.2rem;
  background: #12121e;
  border-bottom: 1px solid #333;
  font-size: 0.9rem;
}
.game-title {
  color: #b8860b;
  font-weight: bold;
  letter-spacing: 0.1em;
}
.player-info {
  color: #888;
}
.exit-btn {
  background: #4a0000;
  color: #ccc;
  border: 1px solid #8b0000;
  padding: 0.3rem 0.8rem;
  border-radius: 4px;
  cursor: pointer;
  font-size: 0.8rem;
}
.exit-btn:hover {
  background: #8b0000;
}
.main-content {
  flex: 1;
  display: flex;
  justify-content: center;
  align-items: center;
  padding: 2rem;
}
.welcome-card {
  text-align: center;
  background: #12121e;
  border: 1px solid #333;
  padding: 2rem 3rem;
  border-radius: 8px;
}
.welcome-card h2 {
  color: #b8860b;
  margin: 0 0 0.5rem;
  font-size: 1.5rem;
}
.welcome-card .subtitle {
  color: #666;
  font-size: 0.85rem;
}
.welcome-card .hint {
  color: #444;
  font-size: 0.8rem;
  margin-top: 1rem;
  font-style: italic;
}
.status-bar {
  display: flex;
  justify-content: center;
  gap: 2rem;
  padding: 0.5rem;
  background: #12121e;
  border-top: 1px solid #333;
  font-size: 0.8rem;
  color: #888;
}
</style>
