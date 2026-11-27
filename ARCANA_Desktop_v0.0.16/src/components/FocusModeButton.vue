<script setup>
import { mdiDockLeft } from '@mdi/js'

defineProps({ active: Boolean })
defineEmits(['toggle'])
</script>

<template>
  <button
    type="button"
    class="ghost dock-button"
    aria-label="Focus mode"
    :title="active ? 'Show the sidebar' : 'Hide the sidebar'"
    :aria-pressed="active"
    @click="$emit('toggle')"
  >
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path :d="mdiDockLeft" fill="currentColor" />
    </svg>
  </button>
</template>

<style scoped>
.dock-button.ghost {
  display: inline-grid;
  place-items: center;
  flex: 0 0 auto;
  box-sizing: border-box;
  width: 44px;
  height: 44px;
  min-height: 44px;
  padding: 0;
}

.dock-button svg {
  display: block;
  width: 24px;
  height: 24px;
  max-width: none;
}
</style>
