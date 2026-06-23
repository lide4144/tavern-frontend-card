<script setup lang="ts">
import { ref, onMounted } from "vue";
import { saveService } from "@/services/saveService";
import AppShell from "@/components/AppShell.vue";
import LoadingScreen from "@/components/LoadingScreen.vue";

const loading = ref(true);
const playerName = ref("旅者");
const currentDate = ref("第 1 天");

onMounted(async () => {
  try {
    const save = saveService.loadSave();
    playerName.value = save.player.name;

    const gameHours = Math.floor(save.meta.totalPlayTimeMs / 10_000);
    const gameDay = Math.floor(gameHours / 24) + 1;
    currentDate.value = `第 ${gameDay} 天`;
  } catch (err) {
    console.error("[App] initialization failed:", err);
  } finally {
    setTimeout(() => { loading.value = false; }, 800);
  }
});
</script>

<template>
  <LoadingScreen v-if="loading" />
  <AppShell v-else :player-name="playerName" :current-date="currentDate" />
</template>
