<script setup>
// The Delete Campaign dialog (moved from the engine's main click handler in step 4, with the same text). Confirming
// removes the campaign; the engine then saves and shows the library again.
import { watch } from 'vue'
import { VBtn } from 'vuetify/components/VBtn'
import { VCard } from 'vuetify/components/VCard'
import { VDialog } from 'vuetify/components/VDialog'
import { useCampaignsStore } from '../../stores/campaigns.js'
import { useReturnFocus } from './returnFocus.js'

/** The campaign to delete, as the library lists it ({ id, name }), or null when the dialog is closed. */
const campaign = defineModel({ type: Object, default: null })
const campaigns = useCampaignsStore()
const { remember, restore } = useReturnFocus()

watch(campaign, (next, previous) => {
  if (next && !previous) remember()
})

function close() {
  campaign.value = null
}

function confirm() {
  const { id } = campaign.value
  close()
  campaigns.remove(id)
}
</script>

<template>
  <VDialog
    :model-value="Boolean(campaign)"
    max-width="500"
    persistent
    no-click-animation
    scrim="#08080c"
    opacity="0.72"
    aria-labelledby="deleteCampaignTitle"
    @keydown.esc="close"
    @after-leave="restore"
  >
    <VCard v-if="campaign" class="campaign-dialog" rounded="lg">
      <h2 id="deleteCampaignTitle">Delete campaign?</h2>
      <p>
        This removes <b>{{ campaign.name }}</b> and all of its sessions from this prototype's local storage.
      </p>
      <div class="campaign-dialog-actions">
        <VBtn variant="outlined" @click="close">Cancel</VBtn>
        <VBtn id="confirmDelete" color="error" variant="outlined" @click="confirm">Delete permanently</VBtn>
      </div>
    </VCard>
  </VDialog>
</template>

<style scoped>
.campaign-dialog {
  padding: 24px;
  border: 1px solid #77716b;
  /* Vuetify's base styles (not loaded, step 2) define this; without it a hovered button's overlay turns opaque. */
  --v-theme-overlay-multiplier: 1;
}
.campaign-dialog h2 {
  margin-bottom: 10px;
}
.campaign-dialog-actions {
  display: flex;
  justify-content: flex-end;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 24px;
}
.campaign-dialog-actions :deep(.v-btn) {
  text-transform: none;
  letter-spacing: normal;
}
</style>
