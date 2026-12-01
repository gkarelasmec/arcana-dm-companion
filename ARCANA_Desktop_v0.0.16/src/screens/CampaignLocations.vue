<script setup>
import { computed, ref } from 'vue'
import { VBtn } from 'vuetify/components/VBtn'
import { VAutocomplete } from 'vuetify/components/VAutocomplete'
import { VTextField } from 'vuetify/components/VTextField'
import { VTextarea } from 'vuetify/components/VTextarea'
import { validLocationParent } from '../composables/campaignLocations.js'

const props = defineProps({ model: { type: Object, required: true } })
const rows = ref(props.model.rows)
const entry = ref(null)
const pending = ref(false)
const error = ref('')
const confirmDelete = ref(null)
const showArchived = ref(false)
const query = ref('')
const visibleLocations = computed(() => {
  const needle = query.value.trim().normalize('NFC').toLocaleLowerCase()
  return rows.value.filter(row => (showArchived.value || !row.archived) &&
    [row.name, row.type].some(value => String(value || '').normalize('NFC').toLocaleLowerCase().includes(needle)))
})
const parents = computed(() => rows.value.filter(row => validLocationParent(rows.value, entry.value?.id, row.id)))

function edit(row) {
  entry.value = row ? { ...row, resourceRoles: { ...row.resourceRoles } } : { name: '', notes: '', type: '', parentLocationId: null, mapIds: [], resourceIds: [], resourceRoles: {} }
  error.value = ''
}

async function lifecycle(row, action) {
  pending.value = true
  error.value = ''
  try {
    const result = await props.model.lifecycle(row.id, action)
    if (result?.blocked) {
      error.value = 'This location is still referenced. Keep it archived or unlink it first.'
      return
    }
    if (!result) throw Error('Save failed')
    rows.value = result.rows
    confirmDelete.value = null
  } catch {
    error.value = 'The location change could not be saved.'
  } finally {
    pending.value = false
  }
}

async function save() {
  pending.value = true
  try {
    const result = await props.model.save(entry.value)
    if (!result) throw Error('Save failed')
    rows.value = result
    entry.value = null
  } catch {
    error.value = 'The location could not be saved.'
  } finally {
    pending.value = false
  }
}
</script>

<template>
  <section class="sectionpanel">
    <h2>Campaign Locations</h2>
    <VBtn variant="tonal" color="primary" :disabled="pending" @click="edit()">Add location</VBtn>
    <VBtn variant="text" @click="showArchived = !showArchived">{{ showArchived ? 'Hide archived' : 'Show archived' }}</VBtn>
    <p v-if="error && !entry" role="alert">{{ error }}</p>
    <VTextField id="sz-location-search" v-model="query" label="Find a location" variant="outlined" density="compact" hide-details />
    <p v-if="!visibleLocations.length">No matching locations.</p>
    <div v-for="row in visibleLocations" :key="row.id" class="fileline">
      <span>{{ row.name }}<small v-if="row.parentLocationId"> / Parent: {{ rows.find(parent => parent.id === row.parentLocationId)?.name || 'Unavailable' }}</small></span>
      <VBtn variant="text" :disabled="pending" @click="edit(row)">Edit</VBtn>
      <VBtn variant="text" :disabled="pending || !!entry" @click="lifecycle(row, 'duplicate')">Duplicate</VBtn>
      <VBtn variant="text" :disabled="pending || !!entry" @click="model.openLore(row.id)">Edit lore</VBtn>
      <VBtn variant="text" :disabled="pending" @click="lifecycle(row, row.archived ? 'restore' : 'archive')">{{ row.archived ? 'Restore' : 'Archive' }}</VBtn>
      <VBtn v-if="row.archived && confirmDelete !== row.id" variant="text" :disabled="pending" @click="confirmDelete = row.id">Delete</VBtn>
      <template v-if="confirmDelete === row.id">
        <VBtn variant="outlined" :disabled="pending" @click="lifecycle(row, 'delete')">Confirm delete</VBtn>
        <VBtn variant="text" @click="confirmDelete = null">Cancel</VBtn>
      </template>
    </div>
    <form v-if="entry" @submit.prevent="save">
      <VTextField id="sz-location-name" v-model="entry.name" label="Name" :disabled="pending" />
      <details :key="entry.id || 'new'">
        <summary>Location details and connections</summary>
      <VTextField v-model="entry.type" label="Type (optional)" :disabled="pending" />
      <VAutocomplete v-model="entry.parentLocationId" :items="parents" item-title="name" item-value="id"
        label="Parent location (optional)" clearable :disabled="pending" />
      <VTextarea v-if="!entry.id" v-model="entry.notes" label="Description and lore (DM only)" :disabled="pending" />
      <VAutocomplete v-model="entry.mapIds" :items="model.maps" item-title="label" item-value="id" multiple
        label="Campaign maps (optional)" :disabled="pending" />
      <VAutocomplete v-model="entry.resourceIds" :items="model.resources" item-title="label" item-value="id" multiple
        label="Connected resources (DM only)" :disabled="pending" />
      <VAutocomplete v-for="id in entry.resourceIds" :key="id" v-model="entry.resourceRoles[id]"
        :items="['Current Location', 'Residence', 'Origin', 'Affiliation']"
        :label="'Location role for ' + (model.resources.find(row => row.id === id)?.label || 'linked resource')"
        clearable :disabled="pending" />
      </details>
      <VBtn type="submit" variant="flat" color="primary" :disabled="!entry.name.trim() || pending">Save location</VBtn>
      <VBtn variant="text" :disabled="pending" @click="entry = null">Cancel</VBtn>
      <p v-if="error" role="alert">{{ error }}</p>
    </form>
  </section>
</template>
