<script setup>
import { ref } from 'vue'
import { VBtn } from 'vuetify/components/VBtn'
import { VFileInput } from 'vuetify/components/VFileInput'
import { coverDataUrl, coverTypes, prepareCover } from '../composables/coverImage.js'

const props = defineProps({ model: Object, dispatch: Function })
const cover = ref(props.model.cover)
const selection = ref(null)
const busy = ref(false)
const confirming = ref(false)
const message = ref('')
const error = ref('')

async function update(selectionValue) {
  const file = Array.isArray(selectionValue) ? selectionValue[0] : selectionValue
  selection.value = null
  if (!file || busy.value) return
  return save(file)
}

async function save(file) {
  if (busy.value) return
  busy.value = true
  message.value = ''
  error.value = ''
  try {
    const image = file ? await prepareCover(file) : null
    const value = image ? await coverDataUrl(image) : ''
    if (!await props.dispatch('campaignCover', props.model.sessionId, value)) throw Error('Local save failed.')
    cover.value = value
    confirming.value = false
    message.value = !image ? 'Cover removed.' : image === file ? 'Cover saved.' : 'Optimized cover saved. Your original file was kept.'
  } catch (cause) {
    error.value = cause.message
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <VFileInput id="x-cover" aria-label="Campaign cover" :label="cover ? 'Replace cover' : 'Choose cover'"
    :accept="coverTypes.join(',')" :model-value="selection" :disabled="busy" variant="outlined"
    density="compact" hint="PNG, JPEG, WebP, or GIF. Oversized static covers are optimized locally."
    persistent-hint @update:model-value="update" />
  <img v-if="cover" :src="cover" class="previewimg" alt="Campaign cover">
  <VBtn v-if="cover && !confirming" variant="text" :disabled="busy" @click="confirming = true">Remove cover</VBtn>
  <div v-if="confirming">
    <VBtn variant="text" :disabled="busy" @click="confirming = false">Cancel</VBtn>
    <VBtn variant="tonal" :disabled="busy" @click="save(null)">Confirm removal</VBtn>
  </div>
  <p v-if="busy || message" role="status">{{ busy ? 'Saving cover locally…' : message }}</p>
  <p v-if="error" role="alert">{{ error }} The existing cover was kept.</p>
</template>
