<script setup>
import { computed, nextTick, ref } from 'vue'
import { VBtn } from 'vuetify/components/VBtn'
import { VAutocomplete } from 'vuetify/components/VAutocomplete'
import { VTextField } from 'vuetify/components/VTextField'
import { VTextarea } from 'vuetify/components/VTextarea'
import { norm8 } from '../composables/optionSearch.js'
import { validLocationParent } from '../composables/campaignLocations.js'

const props = defineProps({ model: { type: Object, required: true }, startingLocation: Object })
const rows = ref(props.model.rows)
const entry = ref(null)
const pending = ref(false)
const error = ref('')
const confirmDelete = ref(null)
const showArchived = ref(false)
const query = ref('')
const locationName = ref(null)
const startingId = ref(props.startingLocation?.id ?? null)
const startingOptions = computed(() => {
  const options = rows.value.filter(row => row.id && (!row.archived || row.id === startingId.value))
    .map(row => ({ id: row.id, label: row.name }))
  if (startingId.value && !options.some(row => row.id === startingId.value)) {
    const saved = props.startingLocation?.items.find(row => row.id === startingId.value)
    options.unshift(saved ?? { id: startingId.value, label: 'Unavailable location' })
  }
  return options
})
async function changeStartingLocation(id) {
  if (pending.value || id === startingId.value) return
  pending.value = true
  error.value = ''
  try {
    if (!await props.startingLocation.update(id)) throw Error('Save failed')
    startingId.value = id
  } catch {
    error.value = 'The starting location could not be saved.'
  } finally {
    pending.value = false
  }
}
const byId = computed(() => new Map(rows.value.map(row => [row.id, row])))
const visibleRows = computed(() => {
  const search = norm8(query.value).trim()
  return rows.value.filter(row => (showArchived.value || !row.archived) && (
    !search || [row.name, row.type, byId.value.get(row.parentLocationId)?.name]
      .some(value => norm8(value || '').includes(search))
  ))
})
const parents = computed(() => rows.value.filter(row => validLocationParent(rows.value, entry.value?.id, row.id)))

async function edit(row) {
  entry.value = row ? { ...row, resourceRoles: { ...row.resourceRoles } } : { name: '', notes: '', type: '', parentLocationId: null, mapIds: [], resourceIds: [], resourceRoles: {} }
  confirmDelete.value = null
  error.value = ''
  await nextTick()
  locationName.value?.focus()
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
  error.value = ''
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
    <VAutocomplete v-if="startingLocation && startingOptions.length"
      label="Starting location (optional)" :items="startingOptions" item-title="label" item-value="id"
      :model-value="startingId" :disabled="pending" variant="outlined" density="compact"
      clearable @update:model-value="changeStartingLocation" />
    <VBtn variant="outlined" :disabled="pending" @click="edit()">Add location</VBtn>
    <VBtn variant="text" @click="showArchived = !showArchived">{{ showArchived ? 'Hide archived' : 'Show archived' }}</VBtn>
    <p v-if="error" role="alert">{{ error }}</p>
    <form v-if="entry" @submit.prevent="save">
      <VTextField ref="locationName" v-model="entry.name" label="Name" :disabled="pending" />
      <VTextField v-model="entry.type" label="Type (optional)" :disabled="pending" />
      <VAutocomplete v-model="entry.parentLocationId" :items="parents" item-title="name" item-value="id"
        label="Parent location (optional)" clearable :disabled="pending" />
      <VTextarea v-if="!entry.id" v-model="entry.notes" label="Description and lore (DM only)" :disabled="pending" />
      <VAutocomplete v-model="entry.mapIds" :items="model.maps" item-title="label" item-value="id" multiple chips closable-chips
        label="Campaign maps (optional)" :disabled="pending" />
      <VAutocomplete v-model="entry.resourceIds" :items="model.resources" item-title="label" item-value="id" multiple chips closable-chips
        label="Connected resources (DM only)" :disabled="pending" />
      <VBtn type="submit" variant="outlined" :disabled="!entry.name.trim() || pending">Save location</VBtn>
      <VBtn variant="text" :disabled="pending" @click="entry = null">Cancel</VBtn>
      <VAutocomplete v-for="id in entry.resourceIds" :key="id" v-model="entry.resourceRoles[id]"
        :items="['Current Location', 'Residence', 'Origin', 'Affiliation']"
        :label="'Location role for ' + (model.resources.find(row => row.id === id)?.label || 'linked resource')"
        clearable :disabled="pending" />
    </form>
    <VTextField v-if="rows.length" v-model="query" label="Search locations" class="location-search" density="compact" variant="outlined" />
    <p v-if="query.trim() && !visibleRows.length" role="status">No locations match your search.</p>
    <div v-for="row in visibleRows" :key="row.id" class="fileline" role="group" :aria-label="row.name">
      <span>
        <strong>{{ row.name }}</strong>
        <small v-if="row.type"> · {{ row.type }}</small>
        <small v-if="row.parentLocationId"> · Parent: {{ byId.get(row.parentLocationId)?.name || 'Unavailable' }}</small>
        <small v-if="row.archived"> · Archived</small>
      </span>
      <VBtn variant="text" :disabled="pending" @click="edit(row)">Edit</VBtn>
      <span v-if="startingLocation && startingId === row.id" class="small">Starting location</span>
      <VBtn v-else-if="startingLocation && row.id && !row.archived" variant="text"
        :disabled="pending || !!entry" @click="changeStartingLocation(row.id)">Use as starting location</VBtn>
      <VBtn variant="text" :disabled="pending || !!entry" @click="lifecycle(row, 'duplicate')">Duplicate</VBtn>
      <VBtn variant="text" :disabled="pending || !!entry" @click="model.openLore(row.id)">Edit lore</VBtn>
      <VBtn variant="text" :disabled="pending" @click="lifecycle(row, row.archived ? 'restore' : 'archive')">{{ row.archived ? 'Restore' : 'Archive' }}</VBtn>
      <VBtn v-if="row.archived && confirmDelete !== row.id" variant="text" :disabled="pending" @click="confirmDelete = row.id">Delete</VBtn>
      <template v-if="confirmDelete === row.id">
        <VBtn variant="outlined" :disabled="pending" @click="lifecycle(row, 'delete')">Confirm delete</VBtn>
        <VBtn variant="text" @click="confirmDelete = null">Cancel</VBtn>
      </template>
    </div>
  </section>
</template>

<style scoped>
.location-search { margin-block-start: 12px; }
.fileline { flex-wrap: wrap; }
.fileline > span:first-child { flex: 1 1 11rem; min-width: 0; overflow-wrap: anywhere; }
</style>
