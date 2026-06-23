<script setup lang="ts">
// Pure presentational component — no logic needed
</script>

<template>
  <div class="loading-screen">
    <h1>边境之地</h1>
    <p>加载中...</p>
    <div class="progress-bar">
      <div class="progress-fill" />
    </div>
  </div>
</template>

<style scoped>
.loading-screen {
  position: fixed;
  inset: 0;
  background: #0a0a0a;
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  color: #aaa;
  font-family: sans-serif;
}
.loading-screen h1 {
  color: #b8860b;
  font-size: 1.8rem;
  letter-spacing: 0.3em;
  margin-bottom: 1rem;
}
.loading-screen p {
  color: #666;
  font-size: 0.9rem;
  margin-bottom: 1.5rem;
}
.progress-bar {
  width: 200px;
  height: 4px;
  background: #333;
  border-radius: 2px;
  overflow: hidden;
}
.progress-fill {
  width: 72%;
  height: 100%;
  background: #b8860b;
  border-radius: 2px;
  animation: pulse 1.5s ease-in-out infinite;
}
@keyframes pulse {
  0%, 100% { opacity: 0.6; }
  50% { opacity: 1; }
}
</style>
