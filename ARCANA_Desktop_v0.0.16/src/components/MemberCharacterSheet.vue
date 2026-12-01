<script setup>
import { regionalLocale } from '../composables/regionalLocale.js'
import { ref } from 'vue'
import { mdiRefresh } from '@mdi/js'
import { VBtn } from 'vuetify/components/VBtn'
import AttachmentPicker from './AttachmentPicker.vue'

const props = defineProps({ model: { type: Object, required: true }, dispatch: Function })
const pendingToken = ref(null)
const savingToken = ref(false)
const tokenError = ref('')

async function useArtwork() {
  const id = pendingToken.value
  if (!id || savingToken.value) return
  savingToken.value = true
  tokenError.value = ''
  try {
    if (!await props.dispatch('reuseMemberArtwork', props.model.sessionId, { memberId: props.model.memberId, id })) {
      tokenError.value = 'Could not save the token. The previous token was kept.'
    }
  } catch {
    tokenError.value = 'Could not save the token. The previous token was kept.'
  } finally {
    savingToken.value = false
    pendingToken.value = null
  }
}

const fields = {
  name: 'Character Name',
  species: 'Species',
  cls: 'Class',
  subclass: 'Subclass',
  level: 'Level',
  background: 'Background',
  alignment: 'Alignment',
}
</script>

<template>
  <div class="attach">
    <AttachmentPicker
      :input-id="'character-sheet-' + model.index"
      :attachment-path="`members.${model.index}.sheet`"
      accept=".pdf,application/pdf"
      :label="model.files.length ? 'Replace Character Sheet PDF' : 'Add Character Sheet PDF'"
      formats="Official D&amp;D 2024 character sheet"
    />
    <div v-for="(file, index) in model.files" :key="file.id" class="fileline">
      <span>{{ file.name }} <small>· Stored locally<template v-if="Number.isFinite(file.size)"> · {{ Math.ceil(file.size / 1024).toLocaleString(regionalLocale()) }} KB</template></small></span>
      <VBtn type="button" size="small" variant="tonal" color="primary" :data-viewasset="file.id" :data-filename="file.name">Open</VBtn>
      <VBtn type="button" size="small" variant="tonal" color="#bd777b" :data-delrow="`members.${model.index}.sheet`" :data-index="index" aria-label="Remove character sheet">Remove</VBtn>
    </div>
  </div>
  <details v-if="model.tokenArtwork?.length">
    <summary>Reuse character artwork as a token</summary>
    <p class="small">Choose existing artwork to use on the tabletop. The original artwork remains available.</p>
    <VBtn v-for="file in model.tokenArtwork" :key="file.id" :disabled="savingToken"
      variant="text" @click="pendingToken = file.id">Use {{ file.name }}</VBtn>
    <div v-if="pendingToken">
      <p>{{ model.hasToken ? 'Replace the current token with this artwork?' : 'Use this artwork as the character token?' }}</p>
      <VBtn :disabled="savingToken" variant="tonal" @click="useArtwork">Confirm token</VBtn>
      <VBtn :disabled="savingToken" variant="text" @click="pendingToken = null">Cancel</VBtn>
    </div>
    <p v-if="tokenError" role="alert">{{ tokenError }}</p>
  </details>
  <div class="sheet-tools">
    <p class="small" role="status">{{ model.parseStatus || 'Upload the completed official D&D 2024 PDF to fill character details.' }}</p>
    <button v-if="model.files.length" type="button" :data-reparse="model.index">
      <svg class="ico10" viewBox="0 0 24 24" aria-hidden="true"><path :d="mdiRefresh" fill="currentColor" /></svg>
      Read PDF again
    </button>
    <VBtn type="button" variant="tonal" color="grey-lighten-1" :data-paste-sheet="model.index">Paste sheet text</VBtn>
  </div>
  <details v-if="Object.keys(model.conflicts).length" class="sheet-suggestion">
    <summary>Review PDF differences</summary>
    <p v-for="(value, field) in model.conflicts" :key="field">
      {{ field === 'backstory' ? 'Backstory' : fields[field] || field }}: PDF → {{ value || '— empty field —' }}
      <button type="button" :data-apply-field="model.index" :data-apply-key="field">Use PDF value</button>
    </p>
  </details>
  <div v-if="model.nameSuggestion && !model.values.name" class="sheet-suggestion">
    Filename suggests: <b>{{ model.nameSuggestion }}</b>
    <button type="button" :data-use-suggestion="model.index">Use name</button>
  </div>
  <div class="fields">
    <div v-for="(label, field) in fields" :key="field" class="field">
      <label :for="`x-members-${model.index}-${field}`">{{ label }} <span class="optional">Optional</span></label>
      <input
        :id="`x-members-${model.index}-${field}`"
        :data-p="`members.${model.index}.${field}`"
        :type="field === 'level' ? 'number' : 'text'"
        :min="field === 'level' ? 1 : undefined"
        :max="field === 'level' ? 20 : undefined"
        :value="model.values[field]"
      >
    </div>
  </div>
  <p v-if="model.values.status && model.values.status !== 'Active'" class="small">Saved character status: {{ model.values.status }}</p>
</template>
