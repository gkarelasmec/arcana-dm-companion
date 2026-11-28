<script setup>
import { mdiSquareRoundedOutline } from '@mdi/js'

defineProps({ active: Boolean })
defineEmits(['toggle'])
</script>

<template>
  <button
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
