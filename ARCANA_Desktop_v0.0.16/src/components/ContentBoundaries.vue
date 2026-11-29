<script setup>
import { computed, ref } from 'vue'
import { VBtn } from 'vuetify/components/VBtn'
import { VTextField } from 'vuetify/components/VTextField'
import { boundaryChoices, defaultBoundaryTopics } from '../composables/contentBoundaries.js'

const props = defineProps({ model: Object, dispatch: Function })
const records = ref(props.model.records)
const newTopic = ref('')
const pending = ref(false)
const error = ref('')
const rows = computed(() => {
  const defaults = defaultBoundaryTopics.map(([id, label]) => ({
    choice: '', notes: '', ...records.value.find(row => row.id === id), id, label, standard: true,
  }))
  return defaults.concat(records.value.filter(row => !defaults.some(builtIn => builtIn.id === row.id)))
})

async function save(change) {
  if (pending.value) return
  error.value = ''
  pending.value = true
  try {
    const next = await props.dispatch('contentBoundary', props.model.sessionId, change)
    if (!next) throw Error('Local save failed')
    records.value = next
    if (!change.id) newTopic.value = ''
  } catch {
    error.value = 'Could not save this boundary. The previous decision was kept.'
  } finally {
    pending.value = false
  }
}
</script>

<template>
  <p class="small">Optional. A blank topic records no agreement. Use notes without naming anyone.</p>
  <div v-for="row in rows" :key="row.id" class="boundary-row">
    <span>{{ row.label }}</span>
    <div class="boundary-choices" role="group" :aria-label="row.label">
      <VBtn v-for="choice in boundaryChoices" :key="choice" density="compact" :disabled="pending"
        :aria-pressed="row.choice === choice" :variant="row.choice === choice ? 'tonal' : 'outlined'"
        :color="row.choice === choice ? 'primary' : undefined"
        @click="save({ ...row, choice: row.choice === choice ? '' : choice })">{{ choice }}</VBtn>
    </div>
    <details>
      <summary>Notes<template v-if="!row.standard"> or edit topic</template></summary>
      <VTextField v-if="!row.standard" label="Topic name" :model-value="row.label" :disabled="pending"
        variant="outlined" density="compact" @change="save({ ...row, label: $event.target.value })" />
      <VTextField label="Optional notes" :model-value="row.notes" :disabled="pending"
        variant="outlined" density="compact" @change="save({ ...row, notes: $event.target.value })" />
    </details>
  </div>
  <form class="boundary-choices" @submit.prevent="save({ label: newTopic, choice: '', notes: '' })">
    <VTextField v-model="newTopic" label="Custom topic" density="compact" variant="outlined" hide-details />
    <VBtn type="submit" :disabled="pending || !newTopic.trim()" variant="tonal">Add topic</VBtn>
  </form>
  <p v-if="error" role="alert">{{ error }}</p>
</template>

<style scoped>
.boundary-row { padding-block: 8px; border-bottom: 1px solid var(--line); }
.boundary-choices { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; margin-block: 6px; }
.boundary-choices .v-btn { text-transform: none; letter-spacing: normal; }
</style>
