<script setup>
// "Session run history": archived reports of a session, each exportable.
// runs: [{ reason, archivedAt, activeTime, eventCount }]
// onApply receives { exportIndex } to export an archived report (the dialog stays open)
// or {} when the dialog is closed.
defineProps({
  sessionTitle: { type: String, required: true },
  runs: { type: Array, required: true },
  onApply: { type: Function, required: true },
})
</script>

<template>
  <h2>Session run history</h2>
  <p>{{ sessionTitle }} · previous reports are preserved and excluded from current campaign continuity.</p>
  <div v-for="(run, index) in runs" :key="index" class="sectionpanel">
    <h3>Archived report {{ index + 1 }} · {{ run.reason }}</h3>
    <p>{{ run.archivedAt }} · Active {{ run.activeTime }} · {{ run.eventCount }} recorded events</p>
    <button type="button" @click="onApply({ exportIndex: index })">Export archived report</button>
  </div>
  <div class="actions">
    <button type="button" @click="onApply({})">Close</button>
  </div>
</template>
