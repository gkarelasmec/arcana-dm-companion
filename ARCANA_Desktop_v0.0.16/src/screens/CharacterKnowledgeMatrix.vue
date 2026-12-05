<script setup>
import { computed, ref, useId } from 'vue'
import { VAutocomplete } from 'vuetify/components/VAutocomplete'
import { VBtn } from 'vuetify/components/VBtn'

const props = defineProps({ model: Object })
const rosterId = useId()
const topic = ref(null)
const character = ref(null)
const state = ref(null)
const message = ref('')
const pending = ref(false)
const entries = ref(props.model.entries)
const information = computed(() => entries.value.find(entry => entry.id === topic.value))
const savedState = computed(() => information.value?.states?.[character.value]?.state || null)

function selectCharacter(id) {
  character.value = id
  syncState()
}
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
    <ul v-if="information" class="knowledge-roster" aria-label="Character knowledge by roster">
      <li v-for="member in model.roster" :key="member.id">
        <VBtn variant="outlined" block :disabled="pending" :aria-pressed="character === member.id"
          :aria-label="'Edit knowledge for ' + member.label" :aria-describedby="rosterId + '-' + member.id" @click="selectCharacter(member.id)">
          <strong>{{ member.label }}</strong>
          <span :id="rosterId + '-' + member.id">{{ information.states?.[member.id]?.state || 'Not recorded' }}</span>
        </VBtn>
      </li>
    </ul>
    <p v-if="topic && character" class="small">
      {{ savedState ? 'Recorded state: ' + savedState : 'No knowledge state recorded for this character.' }}
    </p>
    <template v-if="topic && character">
      <VAutocomplete v-model="state" :items="model.states" label="Knowledge state" :disabled="pending" />
      <VBtn variant="outlined" :disabled="pending || !state || state === savedState" @click="save">Save knowledge</VBtn>
    </template>
    <p v-if="message" role="status">{{ message }}</p>
  </section>
</template>

<style scoped>
.knowledge-roster {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 12rem), 1fr));
  gap: 8px;
  margin-block: 8px 16px;
  padding: 0;
  list-style: none;
}
.knowledge-roster .v-btn {
  height: auto;
  padding: 8px 12px;
  text-transform: none;
  letter-spacing: normal;
  white-space: normal;
}
.knowledge-roster :deep(.v-btn__content) { display: grid; width: 100%; justify-items: start; text-align: start; }
.knowledge-roster .v-btn[aria-pressed="true"] { border-color: rgb(var(--v-theme-primary)); }
</style>
