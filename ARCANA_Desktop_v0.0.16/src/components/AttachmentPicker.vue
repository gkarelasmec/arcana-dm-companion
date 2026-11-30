<script setup>
import { ref } from 'vue'
import { mdiFileUploadOutline } from '@mdi/js'
import { VBtn } from 'vuetify/components/VBtn'
import { VIcon } from 'vuetify/components/VIcon'

const props = defineProps({
  inputId: String,
  attachmentPath: String,
  disabled: Boolean,
  accept: { type: String, required: true },
  label: { type: String, required: true },
  formats: { type: String, required: true },
})

const emit = defineEmits(['select'])
const input = ref(null)
const dragging = ref(false)
const message = ref('')

function browse() {
  if (!input.value || input.value.disabled) return
  message.value = ''
  input.value.click()
}

function select(event) {
  if (props.attachmentPath) return
  const file = event.target.files?.[0]
  event.target.value = ''
  if (file) emit('select', file)
}

function drop(event) {
  dragging.value = false
  if (!input.value || input.value.disabled || !event.dataTransfer?.files.length) return
  if (event.dataTransfer.files.length !== 1) {
    message.value = 'Choose one file at a time.'
    return
  }
  message.value = ''
  input.value.files = event.dataTransfer.files
  input.value.dispatchEvent(new Event('change', { bubbles: true }))
}
</script>

<template>
  <input
    ref="input"
    :id="inputId"
    type="file"
    :data-attach="attachmentPath"
    :accept="accept"
    :disabled="disabled"
    hidden
    @change="select"
  />
  <VBtn
    type="button"
    class="attachment-picker"
    :class="{ 'attachment-picker--dragging': dragging }"
    :disabled="disabled"
    variant="tonal"
    color="primary"
    data-suppress-help
    @click="browse"
    @dragover.prevent="dragging = true"
    @dragleave="dragging = false"
    @drop.prevent="drop"
  >
    <span class="attachment-picker-copy">
      <VIcon :icon="mdiFileUploadOutline" aria-hidden="true" />
      <strong>{{ label }}</strong>
      <span>Drag and drop a file or browse</span>
      <small>{{ formats }}</small>
    </span>
  </VBtn>
  <p v-if="message" role="status">{{ message }}</p>
</template>

<style scoped>
.attachment-picker.v-btn {
  width: 100%;
  height: auto;
  padding: 1rem;
  border: 1px dashed rgb(var(--v-theme-primary));
  border-radius: 0.5rem;
  background-color: transparent;
  white-space: normal;
  text-transform: none;
  letter-spacing: normal;
}

.attachment-picker-copy {
  display: grid;
  justify-items: center;
  gap: 0.375rem;
}

.attachment-picker--dragging.v-btn {
  background-color: rgba(var(--v-theme-primary), 0.12);
}
</style>
