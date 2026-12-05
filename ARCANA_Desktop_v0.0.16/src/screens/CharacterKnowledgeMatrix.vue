<script setup>
import { computed, ref } from 'vue'
import { VAutocomplete } from 'vuetify/components/VAutocomplete'
import { VBtn } from 'vuetify/components/VBtn'

const props = defineProps({ model: Object })
const topic = ref(null)
const character = ref(null)
const state = ref(null)
const message = ref('')
const pending = ref(false)
const entries = ref(props.model.entries)
const savedState = computed(() => entries.value.find(entry => entry.id === topic.value)?.states?.[character.value]?.state || null)
const secrets = computed(() => props.model.secrets?.filter(row => row.knowledgeId === topic.value) || [])
const revelations = computed(() => props.model.revelations?.filter(event => event.ref === topic.value) || [])

function syncState() {
  state.value = savedState.value
  message.value = ''
}

async function save() {
  pending.value = true
  try {
    const saved = await props.model.save(topic.value, character.value, state.value)
    if (saved) entries.value = saved
    message.value = saved ? 'Character knowledge saved.' : 'Could not save character knowledge.'
  } catch {
    message.value = 'Could not save character knowledge.'
  } finally {
    pending.value = false
  }
}
</script>

<template>
  <section v-if="entries.length" class="sectionpanel">
    <h3>Character Knowledge Matrix</h3>
    <p>Record what a character knows. Report permissions are managed separately.</p>
    <VAutocomplete v-model="topic" :items="entries" item-title="title" item-value="id" label="Information entry"
      :disabled="pending" @update:model-value="syncState" />
    <p v-if="secrets.length">Linked secrets: {{ secrets.map(row => row.title).join(', ') }}</p>
    <ul v-if="revelations.length" aria-label="Recorded revelations">
      <li v-for="event in revelations" :key="event.id">Session {{ event.sessionNumber }}: {{ event.text }}</li>
    </ul>
    <VAutocomplete v-model="character" :items="model.roster" item-title="label" item-value="id" label="Character"
      :disabled="pending" @update:model-value="syncState" />
    <p v-if="topic && character" class="small">
      {{ savedState ? 'Recorded state: ' + savedState : 'No knowledge state recorded for this character.' }}
    </p>
    <VAutocomplete v-model="state" :items="model.states" label="Knowledge state" :disabled="pending || !topic || !character" />
    <VBtn variant="outlined" :disabled="pending || !topic || !character || !state || state === savedState" @click="save">Save knowledge</VBtn>
    <p v-if="message" role="status">{{ message }}</p>
  </section>
</template>
