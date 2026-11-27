<script setup>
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
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <rect x="3" y="4" width="18" height="16" rx="2" />
      <path d="M9 4v16" />
      <path :d="active ? 'm13 9 3 3-3 3' : 'm16 9-3 3 3 3'" />
    </svg>
  </button>
</template>

<style scoped>
.dock-button {
  display: inline-grid;
  place-items: center;
  flex: 0 0 auto;
  width: 36px;
  height: 36px;
  min-height: 36px;
  padding: 0;
}

.dock-button svg {
  width: 19px;
  height: 19px;
}
</style>
