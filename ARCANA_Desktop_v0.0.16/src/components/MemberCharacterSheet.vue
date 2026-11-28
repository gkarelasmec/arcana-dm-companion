<script setup>
import { mdiRefresh } from '@mdi/js'

defineProps({ model: { type: Object, required: true } })

const fields = {
  name: 'Character Name',
  species: 'Species',
  cls: 'Class',
  subclass: 'Subclass',
  level: 'Level',
  background: 'Background',
  alignment: 'Alignment',
  status: 'Status',
}
</script>

<template>
  <div class="attach">
    <label :for="'character-sheet-' + model.index">Character Sheet — PDF</label>
    <label class="drop">
      <span>＋ Select or drop PDF</span>
      <small>Official D&amp;D 2024 character sheet</small>
      <input :id="'character-sheet-' + model.index" type="file" :data-attach="`members.${model.index}.sheet`" accept=".pdf,application/pdf">
    </label>
    <div v-for="(file, index) in model.files" :key="file.id" class="fileline">
      <span>{{ file.name }} <small>({{ Math.ceil(file.size / 1024) }} KB)</small></span>
      <button type="button" :data-viewasset="file.id" :data-filename="file.name">Open</button>
      <button type="button" class="ghost" :data-delrow="`members.${model.index}.sheet`" :data-index="index" aria-label="Remove character sheet">×</button>
    </div>
  </div>
  <div class="sheet-tools">
    <p class="small" role="status">{{ model.parseStatus || 'Upload the completed official D&D 2024 PDF to fill character details.' }}</p>
    <button v-if="model.files.length" type="button" :data-reparse="model.index">
      <svg class="ico10" viewBox="0 0 24 24" aria-hidden="true"><path :d="mdiRefresh" fill="currentColor" /></svg>
      Read PDF again
    </button>
    <button type="button" :data-paste-sheet="model.index">Paste sheet text</button>
  </div>
  <details v-if="Object.keys(model.conflicts).length" class="sheet-suggestion">
    <summary>Review PDF differences</summary>
    <p v-for="(value, field) in model.conflicts" :key="field">
      {{ fields[field] || field }}: PDF → {{ value || '— empty field —' }}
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
        :list="field === 'status' ? 'member-sheet-status' : undefined"
        :placeholder="field === 'status' ? 'Select or type your own…' : undefined"
        :value="model.values[field]"
      >
      <datalist v-if="field === 'status'" id="member-sheet-status">
        <option value="Active"></option>
        <option value="Inactive"></option>
      </datalist>
    </div>
  </div>
</template>
