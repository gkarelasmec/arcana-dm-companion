<script setup>
import { mdiChevronLeft, mdiChevronRight, mdiPageLayoutSidebarLeft, mdiSquareRoundedOutline } from '@mdi/js'
import { VBtn } from 'vuetify/components/VBtn'
import { VTooltip } from 'vuetify/components/VTooltip'
import { VIcon } from 'vuetify/components/VIcon'

defineProps({ active: Boolean, sessionZero: Boolean })
defineEmits(['toggle'])
</script>

<template>
  <VTooltip
    v-if="sessionZero"
    :text="active ? 'Expand sidebar' : 'Collapse sidebar'"
    location="bottom"
    :open-delay="400"
    :offset="8"
  >
    <template #activator="{ props: tip }">
      <VBtn
        v-bind="tip"
        class="zero-dock"
        size="small"
        variant="tonal"
        color="#b8b5bf"
        :aria-label="active ? 'Expand sidebar' : 'Collapse sidebar'"
        :aria-expanded="!active"
        data-suppress-help
        @click="$emit('toggle')"
      >
        <VIcon :icon="mdiPageLayoutSidebarLeft" size="18" /><VIcon :icon="active ? mdiChevronRight : mdiChevronLeft" size="12" />
      </VBtn>
    </template>
  </VTooltip>
  <button
    v-else
    type="button"
    class="dock-button"
    aria-label="Focus mode"
    :aria-pressed="active"
    @click="$emit('toggle')"
  >
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path :d="mdiSquareRoundedOutline" fill="currentColor" />
      <path d="M10 5v14" stroke="currentColor" stroke-width="1.5" />
    </svg>
  </button>
</template>

<style scoped>
.zero-dock.v-btn {
  flex: 0 0 auto;
  min-width: 40px;
  border-radius: 8px;
  height: 36px;
  padding-inline: 5px;
  background-color: transparent;
  --v-theme-overlay-multiplier: 1;
}
.zero-dock.v-btn:focus-visible {
  outline: 2px solid rgb(var(--v-theme-primary));
  outline-offset: 2px;
}
.dock-button {
  display: inline-grid;
  place-items: center;
  flex: 0 0 auto;
  box-sizing: border-box;
  width: 36px;
  height: 36px;
  min-height: 36px;
  padding: 0;
  border: 1px solid transparent;
  border-radius: 7px;
  background: transparent;
  color: var(--muted);
  box-shadow: none;
}

.dock-button:hover,
.dock-button[aria-pressed='true'] {
  background: var(--input10, #22201d);
  color: var(--text);
}

.dock-button:focus-visible {
  outline: 2px solid var(--gold);
  outline-offset: 2px;
}

.dock-button svg {
  display: block;
  width: 24px;
  height: 24px;
  max-width: none;
}
</style>
