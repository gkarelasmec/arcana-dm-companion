<script setup>
// The New Campaign dialog (moved from the engine's `newCampaign` in step 4, with the same text). The title is required
// by the browser's own check (empty) and by this dialog (blank after trimming), as before. Creating the campaign hands
// over to the engine, which saves and shows Session Zero's welcome.
import { ref, watch } from 'vue'
import { VBtn } from 'vuetify/components/VBtn'
import { VCard } from 'vuetify/components/VCard'
import { VDialog } from 'vuetify/components/VDialog'
import { VTextField } from 'vuetify/components/VTextField'
import { VTextarea } from 'vuetify/components/VTextarea'
import { useCampaignsStore } from '../../stores/campaigns.js'
import { useReturnFocus } from './returnFocus.js'

const open = defineModel({ type: Boolean, default: false })
const campaigns = useCampaignsStore()
const name = ref('')
const description = ref('')
const error = ref('')
const { remember, restore } = useReturnFocus()

// Each opening starts empty, as the engine's dialog did.
watch(open, isOpen => {
  if (!isOpen) return
  remember()
  name.value = ''
  description.value = ''
  error.value = ''
})

function submit() {
  const title = name.value.trim()
  if (!title) {
    error.value = 'Enter a campaign title.'
    return
  }
  campaigns.create({ name: title, description: description.value.trim() })
  open.value = false
}
</script>

<template>
  <VDialog
    v-model="open"
    max-width="560"
    persistent
    no-click-animation
    scrim="#08080c"
    opacity="0.72"
    aria-labelledby="newCampaignTitle"
    @keydown.esc="open = false"
    @after-leave="restore"
  >
    <VCard class="campaign-dialog" rounded="lg">
      <h2 id="newCampaignTitle">New Campaign</h2>
      <p>Start with a title. The mandatory Session Zero will establish everything else.</p>
      <form id="createForm" @submit.prevent="submit">
        <div class="campaign-dialog-fields">
          <VTextField
            id="newName"
            v-model="name"
            label="Campaign title"
            placeholder="Enter campaign name"
            persistent-placeholder
            variant="outlined"
            required
            maxlength="120"
            autofocus
            :error-messages="error"
          />
          <VTextarea
            id="newDescription"
            v-model="description"
            placeholder="A glimpse of the world…"
            persistent-placeholder
            variant="outlined"
            rows="3"
          >
            <template #label> Short description <span class="campaign-dialog-optional">Optional</span> </template>
          </VTextarea>
        </div>
        <div class="campaign-dialog-actions">
          <VBtn variant="outlined" @click="open = false">Cancel</VBtn>
          <VBtn type="submit" color="primary" variant="flat">Create &amp; Begin Session 0 →</VBtn>
        </div>
      </form>
    </VCard>
  </VDialog>
</template>

<style scoped>
/* Close to the engine's dialog it replaces. */
.campaign-dialog {
  padding: 24px;
  border: 1px solid #77716b;
  /* Vuetify's base styles (not loaded, step 2) define this; without it a hovered button's overlay turns opaque. */
  --v-theme-overlay-multiplier: 1;
}
.campaign-dialog h2 {
  margin-bottom: 10px;
}
.campaign-dialog-fields {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  align-items: start;
  gap: 4px 16px;
  margin: 20px 0 8px;
}
@media (max-width: 600px) {
  .campaign-dialog-fields {
    grid-template-columns: minmax(0, 1fr);
  }
}
/* Vuetify's base styles aren't loaded (step 2), so the browser's own input look would show through. */
.campaign-dialog :deep(input),
.campaign-dialog :deep(textarea) {
  background: transparent;
  border: 0;
  color: inherit;
}
.campaign-dialog-optional {
  margin-left: 6px;
  font-size: 12px;
  font-weight: 400;
  color: var(--muted);
}
.campaign-dialog-actions {
  display: flex;
  justify-content: flex-end;
  flex-wrap: wrap;
  gap: 8px;
}
.campaign-dialog-actions :deep(.v-btn) {
  text-transform: none;
  letter-spacing: normal;
}
</style>
