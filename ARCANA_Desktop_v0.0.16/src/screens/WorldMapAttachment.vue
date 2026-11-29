<script setup>
import { regionalLocale } from '../composables/regionalLocale.js'
import { ref } from 'vue'
import { VBtn } from 'vuetify/components/VBtn'
import { VFileInput } from 'vuetify/components/VFileInput'
import { VTextField } from 'vuetify/components/VTextField'
import { mdiMapOutline } from '@mdi/js'
import { isWorldMap, mapKey, worldMapAccept } from '../composables/worldMaps.js'

const props = defineProps({
  files: { type: Array, required: true },
  upload: Function,
  edit: Function,
  readonly: Boolean,
  assign: Function,
})
const pending = ref(false)
const stored = ref(props.files)
const error = ref('')
const message = ref('')
const selection = ref([])
const active = ref(null)
const name = ref('')
const category = ref('')
const removing = ref(null)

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

async function selectMaps(files) {
  selection.value = []
  if (!files?.length || pending.value) return
  const supported = files.filter(isWorldMap)
  const rejected = files.filter(file => !supported.includes(file)).map(file => file.name)
  error.value = ''
  message.value = ''
  if (rejected.length) error.value = 'Unsupported map files: ' + rejected.join(', ') + '.'
  if (!supported.length) return
  pending.value = true
  try {
    const result = await props.upload(supported)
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
    <VFileInput v-if="!readonly"
      id="world-map-file" label="Add world maps" hint="PNG, JPEG, WebP, PDF"
      persistent-hint multiple :accept="worldMapAccept" :disabled="pending"
      :model-value="selection" :prepend-icon="mdiMapOutline" variant="outlined"
      @update:model-value="selectMaps"
    />
    <p v-if="pending || message" role="status">{{ pending ? 'Saving maps locally…' : message }}</p>
    <p v-if="error" role="alert">{{ error }}</p>
    <div v-for="file in stored" :key="mapKey(file)">
      <div class="fileline">
        <span>{{ file.mapName || file.name }} <small v-if="file.category">· {{ file.category }}</small></span>
        <small>{{ file.name }}<template v-if="Number.isFinite(file.size)"> · {{ Math.ceil(file.size / 1024).toLocaleString(regionalLocale()) }} KB</template></small>
        <VBtn type="button" variant="text" :data-viewasset="file.id" :data-filename="file.name">Open</VBtn>
        <VBtn v-if="assign && !/\.pdf$/i.test(file.name)" type="button" variant="text" :disabled="pending" @click="assignMap(file)">Use in This Session</VBtn>
        <VBtn v-if="!readonly" type="button" variant="text" :disabled="pending" @click="beginEdit(file)">Manage</VBtn>
        <VBtn v-if="!readonly" type="button" variant="text" :disabled="pending" @click="active = null; removing = mapKey(file)">Remove</VBtn>
      </div>
      <div v-if="active === mapKey(file)" class="map-details">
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
    </div>
  </div>
</template>

<style scoped>
.map-details { padding: 8px 0; }
</style>
