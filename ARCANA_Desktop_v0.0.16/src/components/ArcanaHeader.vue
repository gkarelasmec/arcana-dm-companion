<script setup>
// The app's header: brand, save status and the shell's controls (moved from the engine in step 5). The controls the
// engine used to add at boot appear once it says so (`ui.controlsReady`). What they do in features still in the engine
// goes through its named entry points.
//
// The buttons' look is still the legacy `.topright button` and `.ghost` rules, with their narrow-window and tabletop
// variants: `all: revert-layer` removes Vuetify's own button styles so those rules apply. Style them here when
// src/styles/arcana.css goes (step 11).
//
// `#saveStatus` is still written by the engine, so Vue renders it once and never again (`v-once`).
import { VBtn } from 'vuetify/components/VBtn'
import ArcanaNotifications from './ArcanaNotifications.vue'
import DmGuideControls from './DmGuideControls.vue'
import { engineEntry } from '../legacy/engineEntries.js'
import { useUiStore } from '../stores/ui.js'

const ui = useUiStore()

function openMainMenu() {
  // Before the engine has started, the button does nothing, as before.
  if (ui.controlsReady) engineEntry('openMainMenu')()
}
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
      <VBtn
        v-if="ui.recoveryAvailable"
        class="ghost header-button"
        :ripple="false"
        @click="engineEntry('openRecovery')()"
      >
        Recover saved data
      </VBtn>
      <span v-once class="status" id="saveStatus"><span class="dot"></span>Local mode</span>
      <template v-if="ui.controlsReady">
        <VBtn
          v-show="ui.searchAvailable"
          id="campaignSearchButton"
          class="ghost header-button"
          :ripple="false"
          @click="engineEntry('openSearch')()"
        >
          Search · Ctrl+K
        </VBtn>
        <DmGuideControls />
      </template>
      <VBtn id="homeBtn" class="ghost header-button" :ripple="false" @click="openMainMenu">
        {{ ui.controlsReady ? 'Main Menu' : 'Campaigns' }}
      </VBtn>
      <ArcanaNotifications />
    </div>
  </header>
</template>

<style scoped>
.header-button {
  all: revert-layer;
}
.header-button :deep(.v-btn__overlay),
.header-button :deep(.v-btn__underlay) {
  display: none;
}
.header-button :deep(.v-btn__content) {
  display: contents;
}
/* Vuetify's focus ring (`::after`) needs its positioning, which is gone: it would frame the whole header. */
.header-button.v-btn::after {
  content: none;
}
</style>
