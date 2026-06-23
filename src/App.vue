<script setup lang="ts">
import { ref, onMounted } from "vue";
import { IframeBridge } from "@/services/iframeBridge";
import { createSaveService } from "@/services/saveService";
import AppShell from "@/components/AppShell.vue";
import LoadingScreen from "@/components/LoadingScreen.vue";

const loading = ref(true);
const playerName = ref("旅者");
const currentDate = ref("第 1 天");

onMounted(async () => {
  try {
    const bridge = new IframeBridge();
    const saveService = createSaveService(bridge);
    const save = await saveService.loadSave();

    playerName.value = save.player.name;

    // Calculate "day" from play time (simple: each 10 seconds = 1 game-hour)
    const gameHours = Math.floor(save.meta.totalPlayTimeMs / 10_000);
    const gameDay = Math.floor(gameHours / 24) + 1;
    currentDate.value = `第 ${gameDay} 天`;

    // Store the bridge and saveService for child components
    // (simplified for stage 1 — will use Pinia in stage 2)
  } catch (err) {
    console.error("[App] initialization failed:", err);
  } finally {
    // Simulate minimum loading time for visual effect
    setTimeout(() => { loading.value = false; }, 800);
  }
});
</script>

<template>
  <LoadingScreen v-if="loading" />
  <AppShell v-else :player-name="playerName" :current-date="currentDate" />
</template>
