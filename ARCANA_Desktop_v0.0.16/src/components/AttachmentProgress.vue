<script setup>
defineProps({ model: { type: Object, required: true } })
</script>

<template>
  <ul v-if="model.rows.length" class="small" aria-live="polite" aria-label="Attachment progress">
    <li v-for="(row, index) in model.rows" :key="index">
      {{ row.name }} &middot; {{ row.stage }}
    </li>
  </ul>
</template>
