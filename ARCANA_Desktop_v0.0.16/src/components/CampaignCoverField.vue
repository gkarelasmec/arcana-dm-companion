<script setup>
import { computed, nextTick, ref } from 'vue'
import { mdiCloudUploadOutline, mdiImageEditOutline, mdiImageOffOutline, mdiTrashCanOutline } from '@mdi/js'
import { VBtn } from 'vuetify/components/VBtn'
import { VCard } from 'vuetify/components/VCard'
import { VDialog } from 'vuetify/components/VDialog'
import { VFileInput } from 'vuetify/components/VFileInput'
import { coverDataUrl, coverTypes, prepareCover } from '../composables/coverImage.js'

const props = defineProps({ model: Object, dispatch: Function })
const cover = ref(props.model.cover)
const picker = ref(null)
const previewOpen = ref(false)
const closePreviewButton = ref(null)
const unreadableCover = ref('')
const previewSource = computed(() =>
  typeof cover.value === 'string' &&
  /^data:image\/(?:png|jpeg|webp|gif);base64,/i.test(cover.value) &&
  cover.value !== unreadableCover.value
    ? cover.value
    : '',
)
const busy = ref(false)
const dragging = ref(false)
const confirming = ref(false)
const addButton = ref(null)
const cancelButton = ref(null)
const removeButton = ref(null)
const message = ref('')
const error = ref('')

async function update(selectionValue) {
  const file = Array.isArray(selectionValue) ? selectionValue[0] : selectionValue
  if (!file || busy.value) return
  const input = picker.value?.querySelector('input[type="file"]')
  if (input) input.value = ''
  return save(file)
}

function chooseCover() {
  picker.value?.querySelector('input[type="file"]')?.click()
}

function dragCover(event) {
  dragging.value = !busy.value && !confirming.value && !previewOpen.value && event.dataTransfer?.types.includes('Files')
}

function dropCover(event) {
  dragging.value = false
  if (busy.value || confirming.value || previewOpen.value) return
  const files = Array.from(event.dataTransfer?.files || [])
  if (!files.length) return
  if (files.length !== 1) {
    message.value = ''
    error.value = 'Choose one cover image at a time.'
    return
  }
  return save(files[0])
}

function previewUnavailable(source) {
  unreadableCover.value = source
}

async function setConfirmation(open) {
  confirming.value = open
  await nextTick()
  const button = open ? cancelButton.value : removeButton.value
  button?.$el.focus()
}

async function save(file) {
  if (busy.value) return
  busy.value = true
  message.value = ''
  error.value = ''
  try {
    const image = file ? await prepareCover(file) : null
    const value = image ? await coverDataUrl(image) : ''
    if (image) {
      const preview = new Image()
      preview.src = value
      await preview.decode().catch(() => {
        throw Error('The image could not be read.')
      })
    }
    if (!(await props.dispatch('campaignCover', props.model.sessionId, value))) throw Error('Local save failed.')
    cover.value = value
    unreadableCover.value = ''
    confirming.value = false
    message.value = !image
      ? 'Cover removed.'
      : image === file
        ? 'Cover saved.'
        : 'Optimized cover saved. Your original file was kept.'
  } catch (cause) {
    error.value = cause.message
  } finally {
    busy.value = false
    if (!file && !cover.value) {
      await nextTick()
      addButton.value?.$el.focus()
    }
  }
}
</script>

<template>
  <div class="campaign-cover" data-suppress-help>
    <div ref="picker" hidden>
      <VFileInput
        id="x-cover"
        aria-label="Campaign cover file"
        :accept="coverTypes.join(',')"
        :model-value="null"
        :disabled="busy"
        @update:model-value="update"
      />
    </div>
    <div v-if="!cover" class="cover-upload arcana-upload-surface"
      :class="{ 'arcana-upload-dragging': dragging && !busy }"
      @dragover.prevent="dragCover" @dragleave="dragging = false" @drop.prevent="dropCover">
      <VBtn
        ref="addButton"
        variant="tonal"
        color="primary"
        :prepend-icon="mdiCloudUploadOutline"
        aria-describedby="campaign-cover-formats"
        :disabled="busy"
        @click="chooseCover"
      >
        Add Campaign Cover
      </VBtn>
      <span class="cover-muted">Drag and drop one image or browse</span>
    </div>
    <div
      v-else
      class="cover-row"
      :class="{ 'cover-row-dragging': dragging }"
      @dragover.prevent="dragCover"
      @dragleave="dragging = false"
      @drop.prevent="dropCover"
    >
      <VDialog
        v-model="previewOpen"
        aria-labelledby="campaign-cover-preview-title"
        max-width="900"
        scrollable
        @after-enter="closePreviewButton?.$el.focus()"
      >
        <template #activator="{ props: activatorProps }">
          <VBtn
            v-if="previewSource"
            v-bind="activatorProps"
            class="cover-thumbnail"
            variant="outlined"
            aria-label="Preview campaign cover"
            :disabled="busy || confirming"
          >
            <img :key="previewSource" :src="previewSource" alt="" @error="previewUnavailable($event.target.src)" />
          </VBtn>
          <div v-else class="cover-unavailable">
            <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true">
              <path :d="mdiImageOffOutline" fill="currentColor" />
            </svg>
            <span>Cover preview unavailable</span>
          </div>
        </template>
        <VCard class="cover-preview" color="surface-dialog" data-suppress-help>
          <div class="cover-preview-header">
            <h2 id="campaign-cover-preview-title">Campaign Cover</h2>
            <VBtn ref="closePreviewButton" variant="tonal" color="neutral" @click="previewOpen = false">Close</VBtn>
          </div>
          <img
            v-if="previewSource"
            :src="previewSource"
            alt="Campaign cover"
            @error="previewUnavailable($event.target.src)"
          />
          <p v-else role="status">Cover preview unavailable.</p>
        </VCard>
      </VDialog>
      <div class="cover-actions">
        <template v-if="confirming">
          <p>Remove this campaign cover?</p>
          <VBtn ref="cancelButton" variant="tonal" color="neutral" :disabled="busy" @click="setConfirmation(false)">
            Cancel
          </VBtn>
          <VBtn variant="tonal" color="error" :prepend-icon="mdiTrashCanOutline" :disabled="busy" @click="save(null)">
            Confirm removal
          </VBtn>
        </template>
        <template v-else>
          <VBtn
            variant="tonal"
            color="primary"
            :prepend-icon="mdiImageEditOutline"
            :disabled="busy"
            aria-describedby="campaign-cover-formats"
            @click="chooseCover"
            >Replace</VBtn
          >
          <VBtn
            ref="removeButton"
            variant="tonal"
            color="error"
            :prepend-icon="mdiTrashCanOutline"
            :disabled="busy"
            @click="setConfirmation(true)"
          >
            Remove
          </VBtn>
        </template>
      </div>
    </div>
    <p id="campaign-cover-formats" class="cover-muted">
      <template v-if="cover">Drop one image on the cover or choose Replace. </template>
      PNG, JPEG, WebP, or GIF. Oversized static images are optimized locally.
    </p>
    <p v-if="busy || message" role="status">{{ busy ? 'Saving cover locally…' : message }}</p>
    <p v-if="error" role="alert">{{ error }}{{ cover ? ' The existing cover was kept.' : '' }}</p>
  </div>
</template>

<style scoped>
.campaign-cover {
  display: grid;
  gap: 0.5rem;
}

.cover-row,
.cover-actions,
.cover-preview-header {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 0.5rem;
}

.cover-row {
  gap: 0.75rem;
}

.cover-row-dragging {
  outline: 2px dashed rgb(var(--v-theme-primary));
  outline-offset: 3px;
}

.cover-thumbnail.v-btn,
.cover-unavailable {
  width: 5.5rem;
  height: 7rem;
  min-width: 0;
  padding: 0;
  overflow: hidden;
  border-radius: 0.5rem;
}

.cover-thumbnail :deep(.v-btn__content),
.cover-thumbnail img {
  width: 100%;
  height: 100%;
}

.cover-thumbnail img {
  object-fit: cover;
}

.cover-unavailable,
.cover-upload {
  display: grid;
  justify-items: center;
  align-content: center;
  gap: 0.375rem;
  text-align: center;
}

.cover-unavailable {
  background: rgb(var(--v-theme-surface));
  font-size: 0.75rem;
}

.cover-upload {
  width: min(100%, 28rem);
  padding: 0.75rem;
}

/* Keep Vuetify's state layers in charge where the legacy button selector still reaches this component. */
.campaign-cover .v-btn.v-btn--variant-tonal,
.cover-preview .v-btn.v-btn--variant-tonal,
.campaign-cover .cover-thumbnail.v-btn {
  background-color: transparent;
}

.campaign-cover .v-btn,
.cover-preview .v-btn {
  --v-theme-overlay-multiplier: 1;
}

.campaign-cover .cover-thumbnail :deep(.v-btn__overlay) {
  z-index: 1;
  pointer-events: none;
}

.cover-muted {
  color: rgba(var(--v-theme-on-surface), 0.75);
  font-size: 0.8rem;
}

.campaign-cover p {
  margin: 0;
}

.campaign-cover .v-btn:focus-visible,
.cover-preview .v-btn:focus-visible {
  outline: 2px solid rgb(var(--v-theme-primary));
  outline-offset: 2px;
}

.cover-preview {
  padding: 1rem;
  border: 1px solid rgb(var(--v-arcana-panel-border, 57, 59, 64));
}

.cover-preview-header {
  justify-content: space-between;
  margin-bottom: 0.75rem;
}

.cover-preview img {
  display: block;
  max-width: 100%;
  max-height: 70vh;
  margin-inline: auto;
  object-fit: contain;
}
</style>

<style scoped src="../styles/uploadSurface.css"></style>
