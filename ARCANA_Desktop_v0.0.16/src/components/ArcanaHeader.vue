<script setup>
import ArcanaNotifications from './ArcanaNotifications.vue'
</script>

<template>
  <header class="top">
    <div class="brand" id="brand">
      <span class="sigil" aria-hidden="true"></span>
      <div>
        <div class="brand-name">ARCANA</div>
        <div class="brand-sub">Dungeon Master Companion</div>
      </div>
    </div>
    <div class="topright">
      <span class="status" id="saveStatus"><span class="dot"></span>Local mode</span>
      <button class="ghost" id="homeBtn">Campaigns</button>
      <ArcanaNotifications />
    </div>
  </header>
</template>

<style scoped>
.topright {
  gap: 8px;
}
.topright :deep(:is(button, select, #storageHelp9)) {
  height: 40px;
  min-height: 40px;
  border-radius: 6px;
}
</style>
