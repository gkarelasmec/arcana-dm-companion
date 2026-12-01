<script setup>
import { mdiMenu } from '@mdi/js'
import ArcanaTooltip from './ArcanaTooltip.vue'
import ArcanaNotifications from './ArcanaNotifications.vue'

// The engine sets this button's textContent at boot, so its icon lives in CSS.
const menuIcon = 'url("data:image/svg+xml,' +
  encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="' + mdiMenu + '"/></svg>') +
  '")'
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
      <ArcanaTooltip v-slot="{ trigger }" tooltip-id="arcana-tip-main-menu" text="Return to the main menu.">
        <button v-bind="trigger" id="homeBtn" type="button" class="main-menu-button" :style="{ '--menu-icon': menuIcon }" data-suppress-help>Main Menu</button>
      </ArcanaTooltip>
      <ArcanaNotifications />
    </div>
  </header>
</template>

<style scoped>
.main-menu-button {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  color: rgb(var(--v-theme-secondary));
  background: var(--v-arcana-menu-active);
  border: 1px solid transparent;
}
.main-menu-button::before {
  content: '';
  width: 18px;
  height: 18px;
  background: currentColor;
  mask: var(--menu-icon) center / contain no-repeat;
}
.main-menu-button:hover {
  border-color: var(--v-arcana-menu-border);
}
.main-menu-button:focus-visible {
  outline: 2px solid rgb(var(--v-theme-primary));
  outline-offset: 3px;
}
</style>
