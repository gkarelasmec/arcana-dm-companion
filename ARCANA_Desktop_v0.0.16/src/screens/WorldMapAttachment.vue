<script setup>
import { regionalLocale } from '../composables/regionalLocale.js'
import { ref } from 'vue'
import { VAutocomplete } from 'vuetify/components/VAutocomplete'
import { VBtn } from 'vuetify/components/VBtn'
import { VCard } from 'vuetify/components/VCard'
import { VIcon } from 'vuetify/components/VIcon'
import { VFileInput } from 'vuetify/components/VFileInput'
import { VTextField } from 'vuetify/components/VTextField'
import { mdiCloudUploadOutline, mdiFilePdfBox, mdiMapOutline } from '@mdi/js'
import { isWorldMap, mapKey, worldMapAccept } from '../composables/worldMaps.js'

const props = defineProps({
  files: { type: Array, required: true },
  upload: Function,
  edit: Function,
  readonly: Boolean,
  assign: Function,
  locations: Object,
})
const pending = ref(false)
const uploadRows = ref([])
const stored = ref(props.files)
const error = ref('')
const message = ref('')
const picker = ref(null)
const dragOver = ref(false)
const active = ref(null)
const name = ref('')
const category = ref('')
const removing = ref(null)
const locationRows = ref(props.locations?.locations || [])
const editingLocations = ref(null)
const pickedLocations = ref([])
const linked = key => locationRows.value.filter(row => row.mapIds.includes(key))

function editLocations(key) {
  editingLocations.value = key
  pickedLocations.value = linked(key).map(row => row.id)
}

async function saveLocations() {
  pending.value = true
  error.value = ''
  message.value = ''
  try {
    const rows = await props.locations.update(editingLocations.value, pickedLocations.value)
    if (!rows) throw Error('Save failed')
    locationRows.value = rows
    editingLocations.value = null
    message.value = 'Linked locations saved.'
  } catch {
    error.value = 'Could not save the linked locations.'
  } finally {
    pending.value = false
  }
}

async function assignMap(file) {
  if (pending.value) return
  pending.value = true
  error.value = ''
  try {
    if (!await props.assign(mapKey(file))) error.value = 'The map could not be added to the session.'
  } catch {
    error.value = 'The map could not be added to the session.'
  } finally {
    pending.value = false
  }
}

function beginEdit(file) {
  removing.value = null
  active.value = mapKey(file)
  name.value = file.mapName || file.name
  category.value = file.category || ''
}

async function editMap(key, change, success) {
  if (pending.value) return
  error.value = ''
  message.value = ''
  pending.value = true
  try {
    const result = await props.edit(key, change)
    if (result?.blocked) { error.value = 'Unlink this map from its locations before removing it.'; return }
    if (!result) throw Error('Map save failed')
    stored.value = result
    active.value = null
    removing.value = null
    message.value = success
  } catch {
    error.value = 'The map change could not be saved. The existing map was kept.'
  } finally {
    pending.value = false
  }
}

function replaceMap(key, selection) {
  const file = Array.isArray(selection) ? selection[0] : selection
  if (!file) return
  if (!isWorldMap(file)) {
    error.value = 'Choose a nonempty PNG, JPEG, WebP, or PDF map.'
    return
  }
  return editMap(key, { type: 'replace', file }, 'Replacement saved.')
}

function chooseMaps() {
  picker.value?.querySelector('input[type="file"]')?.click()
}

function filesSelected(files) {
  const input = picker.value?.querySelector('input[type="file"]')
  if (input) input.value = ''
  return selectMaps(files)
}

function dropMaps(event) {
  dragOver.value = false
  return selectMaps(Array.from(event.dataTransfer?.files || []))
}

async function selectMaps(files) {
  if (!files?.length || pending.value) return
  const supported = files.filter(isWorldMap)
  uploadRows.value = supported.map(file => ({ name: file.name, stage: 'Queued' }))
  const rejected = files.filter(file => !supported.includes(file)).map(file => file.name)
  error.value = ''
  message.value = ''
  if (rejected.length) error.value = 'Unsupported map files: ' + rejected.join(', ') + '.'
  if (!supported.length) return
  pending.value = true
  try {
    const result = await props.upload(supported, (index, stage) => { uploadRows.value[index].stage = stage })
    if (!result) {
      error.value = 'The maps could not be saved. Existing maps were kept.'
      return
    }
    stored.value = result.files
    message.value = result.added ? `Saved ${result.added} map${result.added === 1 ? '' : 's'}.` : ''
    if (result.failed.length) error.value = [error.value, 'Could not save: ' + result.failed.join(', ') + '.'].filter(Boolean).join(' ')
  } catch {
    error.value = 'The maps could not be saved. Existing maps were kept.'
  } finally {
    pending.value = false
  }
}
</script>

<template>
  <div class="attach">
    <ul v-if="uploadRows.length" class="small" aria-live="polite">
      <li v-for="(row, index) in uploadRows" :key="index">{{ row.name }} &middot; {{ row.stage }}</li>
    </ul>
    <div v-if="!readonly" data-suppress-help>
      <div ref="picker" hidden>
        <VFileInput
          id="world-map-file"
          aria-label="World map files"
          multiple
          :accept="worldMapAccept"
          :disabled="pending"
          :model-value="[]"
          @update:model-value="filesSelected"
        />
      </div>
      <VBtn
        class="world-map-upload arcana-upload-zone"
        :class="{ 'world-map-upload-dragging': dragOver && !pending, 'arcana-upload-dragging': dragOver && !pending }"
        color="primary"
        variant="tonal"
        aria-describedby="world-map-formats"
        :disabled="pending"
        @click="chooseMaps"
        @dragover.prevent="dragOver = true"
        @dragleave="dragOver = false"
        @drop.prevent="dropMaps"
      >
        <span class="world-map-upload-content arcana-upload-copy">
          <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true">
            <path :d="mdiCloudUploadOutline" fill="currentColor" />
          </svg>
          <strong>Add World Maps</strong>
          <span>Drag and drop files or browse</span>
          <span>Multiple files supported</span>
        </span>
      </VBtn>
      <p id="world-map-formats" class="small">PNG, JPEG, WebP, or PDF.</p>
    </div>
    <p v-if="pending || message" role="status">{{ pending ? 'Saving maps locally…' : message }}</p>
    <p v-if="error" role="alert">{{ error }}</p>
    <VCard v-for="file in stored" :key="mapKey(file)" tag="article" class="world-map-card"
      variant="outlined" :aria-label="file.mapName || file.name">
      <div class="fileline">
        <span class="world-map-card-name">
          <VIcon :icon="/\.pdf$/i.test(file.name) ? mdiFilePdfBox : mdiMapOutline" size="20" aria-hidden="true" />
          <span>{{ file.mapName || file.name }} <small v-if="file.category">· {{ file.category }}</small></span>
        </span>
        <small v-if="readonly">{{ file.name }}<template v-if="Number.isFinite(file.size)"> · {{ Math.ceil(file.size / 1024).toLocaleString(regionalLocale()) }} KB</template></small>
        <div class="world-map-card-actions">
          <VBtn type="button" variant="text" :data-viewasset="file.id" :data-filename="file.name">Open</VBtn>
          <VBtn v-if="assign && !/\.pdf$/i.test(file.name)" type="button" variant="text" :disabled="pending" @click="assignMap(file)">Use in This Session</VBtn>
          <VBtn v-if="!readonly" type="button" variant="text" :disabled="pending" @click="beginEdit(file)">Manage</VBtn>
          <VBtn v-if="!readonly" type="button" variant="text" :disabled="pending" @click="active = null; removing = mapKey(file)">Remove</VBtn>
        </div>
      </div>
      <p v-if="linked(mapKey(file)).length" class="small">Locations: {{ linked(mapKey(file)).map(row => row.label).join(', ') }}</p>
      <VBtn v-if="locations" variant="text" :disabled="pending" @click="editLocations(mapKey(file))">Edit linked locations</VBtn>
      <form v-if="editingLocations === mapKey(file)" @submit.prevent="saveLocations">
        <VAutocomplete v-model="pickedLocations" :items="locationRows.filter(row => !row.archived || row.mapIds.includes(mapKey(file)))"
          item-title="label" item-value="id" label="Linked campaign locations" multiple :disabled="pending" />
        <VBtn type="submit" variant="outlined" :disabled="pending">Save linked locations</VBtn>
        <VBtn variant="text" :disabled="pending" @click="editingLocations = null">Cancel</VBtn>
      </form>
      <div v-if="active === mapKey(file)" class="map-details">
        <small>{{ file.name }}<template v-if="Number.isFinite(file.size)"> · {{ Math.ceil(file.size / 1024).toLocaleString(regionalLocale()) }} KB</template></small>
        <VTextField v-model="name" label="Map name" density="compact" variant="outlined" :disabled="pending" />
        <VTextField v-model="category" label="Category (optional)" density="compact" variant="outlined" :disabled="pending" />
        <VBtn :disabled="pending || !name.trim()" @click="editMap(mapKey(file), { type: 'details', name, category }, 'Map details saved.')">Save details</VBtn>
        <VBtn variant="text" :disabled="pending" @click="active = null">Cancel</VBtn>
        <VFileInput label="Replace this map" hint="PNG, JPEG, WebP, PDF" persistent-hint
          :accept="worldMapAccept" :model-value="null" :disabled="pending"
          variant="outlined" density="compact" @update:model-value="replaceMap(mapKey(file), $event)" />
      </div>
      <div v-if="removing === mapKey(file)">
        <p>Remove {{ file.mapName || file.name }} from the map library?</p>
        <VBtn variant="text" :disabled="pending" @click="removing = null">Cancel</VBtn>
        <VBtn variant="tonal" :disabled="pending" @click="editMap(mapKey(file), { type: 'remove' }, 'Map removed.')">Remove map</VBtn>
      </div>
    </VCard>
  </div>
</template>

<style scoped>
.world-map-card {
  margin-block: 8px;
  padding: 8px 12px;
  border-color: rgb(var(--v-arcana-panel-border));
  border-radius: 6px;
  background: rgb(var(--v-theme-surface));
}
.world-map-card .fileline {
  flex-wrap: wrap;
  gap: 8px;
}
.world-map-card-name {
  flex: 1 1 12rem;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  overflow-wrap: anywhere;
}
.world-map-card-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
}
.map-details { padding: 8px 0; }
</style>

<style scoped src="../styles/uploadSurface.css"></style>
