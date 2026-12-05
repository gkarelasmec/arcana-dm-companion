<script setup>
import { nextTick, ref } from 'vue'
import { VExpansionPanel, VExpansionPanels, VExpansionPanelText, VExpansionPanelTitle } from 'vuetify/components/VExpansionPanel'
import { VBtn } from 'vuetify/components/VBtn'
import { VTextField } from 'vuetify/components/VTextField'
import { VTextarea } from 'vuetify/components/VTextarea'
import { VCombobox } from 'vuetify/components/VCombobox'

const props = defineProps({ model: Object, dispatch: Function })
const draft = ref({ ...props.model.values })
const pending = ref(false)
const error = ref('')
const confirm = ref(false)
const removeLink = ref(null)
const keepLink = ref(null)

async function setRemovalRequested(requested) {
  confirm.value = requested
  await nextTick()
  const button = requested ? keepLink.value : removeLink.value
  button?.$el.focus()
}

async function save(remove = false) {
  if (pending.value) return
  pending.value = true
  error.value = ''
  try {
    if (!await props.dispatch('editRelationship', props.model.token, { ...draft.value, remove })) {
      error.value = 'The change could not be saved.'
    }
  } catch {
    error.value = 'The change could not be saved.'
  } finally {
    pending.value = false
  }
}
</script>

<template>
  <h2>{{ model.existing ? 'Edit' : 'Create' }} Relationship</h2>
  <p>{{ model.from }} &rarr; {{ model.to }}</p>
  <form @submit.prevent="save()">
    <VCombobox v-model="draft.type" :items="model.types" label="Relationship name" autofocus />
    <VCombobox v-model="draft.visibility" :items="model.visibility" label="Character visibility" />
    <VTextField v-model="draft.status" label="Status (optional)" />
    <VExpansionPanels variant="accordion">
      <VExpansionPanel>
        <VExpansionPanelTitle>Private relationship notes</VExpansionPanelTitle>
        <VExpansionPanelText>
          <VTextarea v-model="draft.notes" label="Private notes (optional)" auto-grow rows="2" />
        </VExpansionPanelText>
      </VExpansionPanel>
    </VExpansionPanels>
    <p class="small">Character visibility does not authorize publication.</p>
    <details v-if="model.history.length">
      <summary>Relationship history</summary>
      <ul>
        <li v-for="(event, index) in model.history" :key="index">
          {{ event.at }} &middot; {{ event.action }}
          <span v-for="(change, field) in event.changes" :key="field"> &middot; {{ field }}: {{ change.from || 'Unset' }} &rarr; {{ change.to || 'Unset' }}</span>
        </li>
      </ul>
    </details>
    <details v-if="model.legacyHistory?.notes || model.legacyHistory?.timeline.length">
      <summary>Original dossier history (entity-wide)</summary>
      <p v-if="model.legacyHistory.notes" style="white-space:pre-wrap">{{ model.legacyHistory.notes }}</p>
      <ul>
        <li v-for="(item, index) in model.legacyHistory.timeline" :key="item.id || index">
          {{ item.title }} {{ item.status }} {{ item.description }}
        </li>
      </ul>
    </details>
    <p v-if="error" role="alert">{{ error }}</p>
    <div class="actions">
      <VBtn data-action="closeModal" variant="text" :disabled="pending">Cancel</VBtn>
      <VBtn v-if="model.existing && !confirm" ref="removeLink" variant="text" :disabled="pending" @click="setRemovalRequested(true)">Remove link</VBtn>
      <template v-if="confirm">
        <p>Remove the relationship between {{ model.from }} and {{ model.to }}?</p>
        <VBtn ref="keepLink" variant="text" :disabled="pending" @click="setRemovalRequested(false)">Keep link</VBtn>
        <VBtn variant="outlined" color="error" :disabled="pending" @click="save(true)">Confirm removal</VBtn>
      </template>
      <VBtn type="submit" variant="tonal" :disabled="pending || confirm || !draft.type?.trim()">Save Relationship</VBtn>
    </div>
  </form>
</template>
