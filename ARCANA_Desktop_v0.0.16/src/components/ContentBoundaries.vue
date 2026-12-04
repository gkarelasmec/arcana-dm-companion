<script setup>
import { computed, ref } from 'vue'
import { VBtn } from 'vuetify/components/VBtn'
import { VTextField } from 'vuetify/components/VTextField'
import { boundaryChoices, defaultBoundaryTopics } from '../composables/contentBoundaries.js'

const props = defineProps({ model: Object, dispatch: Function })
const records = ref(props.model.records)
const newTopic = ref('')
const newChoice = ref('Line')
const pending = ref(false)
const error = ref('')
const rows = computed(() => {
  const defaults = defaultBoundaryTopics.map(([id, label]) => ({
    choice: '', notes: '', ...records.value.find(row => row.id === id), id, label, standard: true,
  }))
  return defaults.concat(records.value.filter(row => !defaults.some(builtIn => builtIn.id === row.id)))
})

const topicKey = text => text.trim().normalize().toLowerCase()
const matchingTopics = computed(() => rows.value.filter(row => topicKey(row.label) === topicKey(newTopic.value)))

async function submitBoundary() {
  const [existing] = matchingTopics.value
  if (matchingTopics.value.length > 1 || !newTopic.value.trim()) return
  const saved = await save(existing ? { ...existing, choice: newChoice.value } : {
    label: newTopic.value, choice: newChoice.value, notes: '',
  })
  if (saved) newTopic.value = ''
}

async function save(change) {
  if (pending.value) return
  error.value = ''
  pending.value = true
  try {
    const next = await props.dispatch('contentBoundary', props.model.sessionId, change)
    if (!next) throw Error('Local save failed')
    records.value = next
    return true
  } catch {
    error.value = 'Could not save this boundary. The previous decision was kept.'
  } finally {
    pending.value = false
  }
}
</script>

<template>
    <p class="small">Optional. Record only the boundaries your table needs. Use notes without naming anyone.</p>
  <div class="boundary-overview">
    <section v-for="group in [{ choice: 'Line', title: 'Lines: Excluded Content', help: 'Leave these topics out of the game.' }, { choice: 'Veil', title: 'Veils: Off-Screen Content', help: 'These topics can exist without being described or played out.' }]" :key="group.choice">
      <h3>{{ group.title }}</h3>
      <p class="small">{{ group.help }}</p>
      <ul v-if="rows.some(row => row.choice === group.choice)">
        <li v-for="row in rows.filter(row => row.choice === group.choice)" :key="row.id">{{ row.label }}</li>
      </ul>
    </section>
  </div>
  <form class="boundary-choices" @submit.prevent="submitBoundary">
    <VTextField id="boundary-new-topic" v-model="newTopic" label="Custom topic" density="compact" variant="outlined" hide-details />
    <div class="boundary-choices" role="group" aria-label="New boundary type">
      <VBtn v-for="choice in ['Line', 'Veil']" :key="choice" type="button" density="compact" variant="tonal"
        :color="newChoice === choice ? 'primary' : 'grey-lighten-1'" :aria-pressed="newChoice === choice"
        @click="newChoice = choice">{{ choice }}</VBtn>
    </div>
    <VBtn type="submit" :disabled="pending || !newTopic.trim() || matchingTopics.length > 1" color="primary" variant="tonal">
      {{ matchingTopics.length === 1 ? 'Update existing boundary' : 'Add boundary' }}
    </VBtn>
  </form>
  <p v-if="matchingTopics.length > 1" class="small">Multiple topics have this name. Choose the intended topic under Review topics and notes.</p>
  <details>
    <summary>Review topics and notes</summary>
  <div v-for="row in rows" :key="row.id" class="boundary-row">
    <span>{{ row.label }}</span>
    <div class="boundary-choices" role="group" :aria-label="row.label">
      <VBtn v-for="choice in boundaryChoices" :key="choice" density="compact" :disabled="pending"
        :aria-pressed="row.choice === choice" variant="tonal"
        :color="row.choice === choice ? 'primary' : 'grey-lighten-1'"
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
  </details>
  <p v-if="error" role="alert">{{ error }}</p>
</template>

<style scoped>
.boundary-row { padding-block: 8px; border-bottom: 1px solid var(--line); }
.boundary-choices { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; margin-block: 6px; }
.boundary-choices .v-btn { text-transform: none; letter-spacing: normal; }
.boundary-overview { display: flex; flex-wrap: wrap; gap: 12px 24px; margin-block: 10px; }
.boundary-overview section { flex: 1 1 14rem; }
.boundary-overview ul { margin-block: 6px; padding-inline-start: 20px; }
</style>
