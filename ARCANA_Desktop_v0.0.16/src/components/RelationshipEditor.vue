<script setup>
import { ref } from 'vue'
import { mdiMenuDown } from '@mdi/js'
import ArcanaButton from './ArcanaButton.vue'
import { VBtn } from 'vuetify/components/VBtn'
import { VTextField } from 'vuetify/components/VTextField'
import { VTextarea } from 'vuetify/components/VTextarea'
import { VCombobox } from 'vuetify/components/VCombobox'

const props = defineProps({ model: Object, dispatch: Function })
const draft = ref({ ...props.model.values })
const pending = ref(false)
const error = ref('')
const confirm = ref(false)
const nameMenu = ref(false)
const visibilityMenu = ref(false)
// A native dialog is in the top layer. Its menus must be rendered inside it.
const menuProps = { attach: '#modal' }

function dismissMenu(event) {
  if (event.key !== 'Escape' || (!nameMenu.value && !visibilityMenu.value)) return
  event.preventDefault()
  event.stopPropagation()
  nameMenu.value = false
  visibilityMenu.value = false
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
  <form class="relationship-form" @keydown.capture="dismissMenu" @submit.prevent="save()">
    <div>
      <label id="relationship-name-label" for="relationship-name">Relationship name</label>
      <VCombobox id="relationship-name" v-model="draft.type" v-model:menu="nameMenu" :items="model.types" :menu-icon="mdiMenuDown" :menu-props="menuProps" variant="outlined" density="compact" hide-details autofocus />
    </div>
    <div>
      <label id="relationship-visibility-label" for="relationship-visibility">Character visibility</label>
      <VCombobox id="relationship-visibility" v-model="draft.visibility" v-model:menu="visibilityMenu" :items="model.visibility" :menu-icon="mdiMenuDown" :menu-props="menuProps" variant="outlined" density="compact" hide-details />
    </div>
    <div>
      <label for="relationship-status">Status (optional)</label>
      <VTextField id="relationship-status" v-model="draft.status" variant="outlined" density="compact" hide-details />
    </div>
    <div>
      <label for="relationship-notes">Private relationship notes</label>
      <VTextarea id="relationship-notes" v-model="draft.notes" variant="outlined" density="compact" rows="3" hide-details />
    </div>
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
      <VBtn data-action="closeModal" variant="tonal" color="grey-lighten-1" :disabled="pending">Cancel</VBtn>
      <VBtn v-if="model.existing && !confirm" variant="tonal" color="#bd777b" :disabled="pending" @click="confirm = true">Remove link</VBtn>
      <VBtn v-if="confirm" variant="tonal" color="#bd777b" :disabled="pending" @click="save(true)">Confirm removal</VBtn>
      <ArcanaButton type="submit" kind="primary" :disabled="pending || !draft.type?.trim()">Save Relationship</ArcanaButton>
    </div>
  </form>
</template>

<style scoped>
.relationship-form {
  display: grid;
  gap: 12px;
  margin-top: 16px;
}

.relationship-form label {
  display: block;
  margin-bottom: 4px;
}

.relationship-form :deep(.v-field) {
  background: var(--input10);
}

.relationship-form :deep(.v-field--focused .v-field__outline) {
  color: rgb(var(--v-theme-primary));
}

.relationship-form :deep(.v-field__input) {
  color: var(--text);
}

.relationship-form :deep(.v-field input),
.relationship-form :deep(.v-field textarea) {
  border: 0;
  background: transparent;
  box-shadow: none;
  outline-offset: -2px;
}

.relationship-form :deep(.v-field__append-inner) {
  color: rgb(var(--v-theme-primary));
}
</style>
