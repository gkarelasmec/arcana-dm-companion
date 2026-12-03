<script setup>
import { mdiHomeOutline } from '@mdi/js'
import ArcanaButton from './ArcanaButton.vue'
import ArcanaTooltip from './ArcanaTooltip.vue'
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
      <ArcanaTooltip v-slot="{ trigger }" tooltip-id="arcana-tip-main-menu" text="Return to the main menu. Pending edits must be saved before leaving.">
        <ArcanaButton v-bind="trigger" kind="secondary" id="homeBtn" type="button" :prepend-icon="mdiHomeOutline" data-suppress-help>Main Menu</ArcanaButton>
      </ArcanaTooltip>
      <ArcanaNotifications />
    </div>
  </header>
</template>

<style scoped>
.topright { gap: 8px; }
.topright :deep(.arcana-button) { height: 40px; }
#homeBtn { border: 1px solid transparent; }
</style>
