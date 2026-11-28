<script setup>
// A prepared resource as a collapsible reference card. See ResourceDetails for the card model.
import ResourceDetails from './ResourceDetails.vue'

defineProps({
  card: { type: Object, required: true },
  dispatch: { type: Function, required: true },
})
</script>

<template>
  <details class="refcard13">
    <summary>{{ card.title }}<small>{{ card.type }}</small></summary>
    <ResourceDetails :card="card" :dispatch="dispatch" />
  </details>
</template>
