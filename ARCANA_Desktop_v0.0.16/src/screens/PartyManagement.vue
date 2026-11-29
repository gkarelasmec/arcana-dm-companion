<script setup>
import { ref } from 'vue'
import { VBtn } from 'vuetify/components/VBtn'

const props = defineProps({ model: { type: Object, required: true } })
const rows = ref(props.model.rows)
const pending = ref(null)
const message = ref('')

async function change(row, status) {
  if (pending.value) return
  pending.value = row.id
  message.value = ''
  try {
    if (!await props.model.save(row.id, status)) throw Error('Save failed')
    row.status = status
    message.value = row.name + ': ' + status
  } catch {
    message.value = 'Character status was not saved.'
  } finally {
    pending.value = null
  }
}
</script>

<template>
  <details v-if="rows.length" class="sectionpanel">
    <summary>Party Management</summary>
    <p>Campaign status is separate from attendance at this session.</p>
    <div v-for="row in rows" :key="row.id" class="fileline">
      <span>{{ row.name }} &middot; {{ row.status || 'Status not set' }}</span>
      <VBtn variant="text" :disabled="!!pending || row.status === 'Active'"
        :aria-label="'Mark ' + row.name + ' active'" @click="change(row, 'Active')">Mark active</VBtn>
      <VBtn variant="text" :disabled="!!pending || row.status === 'Inactive'"
        :aria-label="'Mark ' + row.name + ' inactive'" @click="change(row, 'Inactive')">Mark inactive</VBtn>
    </div>
    <p v-if="message" role="status">{{ message }}</p>
  </details>
</template>
