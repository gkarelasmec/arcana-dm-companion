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
.dock-button {
  display: inline-grid;
  place-items: center;
  flex: 0 0 auto;
  width: 38px;
  height: 36px;
  min-height: 36px;
  padding: 0;
}

.dock-button svg {
  width: 20px;
  height: 20px;
}
</style>
