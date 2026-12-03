<script setup>
import SessionZeroReportPreview from '../components/SessionZeroReportPreview.vue'

defineProps({
  model: { type: Object, required: true },
  dispatch: { type: Function, required: true },
  back: { type: Function, required: true },
})
</script>

<template>
  <section class="sz-report-studio" aria-labelledby="report-studio-title" data-suppress-help>
    <h1 id="report-studio-title" tabindex="-1">Report Studio</h1>
    <SessionZeroReportPreview :model="model" :dispatch="dispatch" :back="back" />
  </section>
</template>

<style scoped>
.sz-report-studio {
  max-width: 1280px;
  margin-inline: auto;
  padding: clamp(12px, 3vw, 36px);
}
.sz-report-studio :deep(.reportpreview) {
  max-height: min(72vh, 1050px);
}
</style>
