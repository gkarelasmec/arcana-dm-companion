<script setup>
defineProps({ model: { type: Object, required: true } })
</script>

<template>
  <Teleport :to="model.host">
    <div id="arcanaHelp6" role="tooltip" :hidden="!model.visible">
      <div class="help6-title">{{ model.title }}</div>
      <div>{{ model.text }}</div>
    </div>
  </Teleport>
</template>

<style scoped>
#arcanaHelp6 {
  background: rgb(var(--v-theme-surface-tooltip, 37, 34, 30));
  color: rgb(var(--v-theme-on-surface, 239, 233, 223));
  border-color: rgb(var(--v-arcana-accent-border, 128, 104, 68));
  box-sizing: border-box;
  max-height: calc(100dvh - 20px);
  overflow-y: auto;
}
.help6-title {
  color: rgb(var(--v-theme-secondary, 225, 205, 168));
}
</style>
