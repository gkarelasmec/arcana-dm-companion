<script setup>
// The toast message (moved from the engine's `toast` and `#toast` in step 5). `showToast` in
// src/composables/notifications.js sets the text and times it; this only shows it.
//
// The look is still the legacy `.toast` rule: `all: revert-layer` removes Vuetify's own styles from the snackbar's
// content so that rule applies. Style it here when src/styles/arcana.css goes (step 11).
import { VSnackbar } from 'vuetify/components/VSnackbar'
import { toast } from '../composables/notifications.js'

// z-index 50 keeps the toast under dialogs, as before. `eager` keeps the status region in the page from the start.
const contentProps = { id: 'toast', class: 'toast' }
</script>

<template>
  <VSnackbar
    :model-value="toast.visible"
    class="arcana-toast"
    :content-props="contentProps"
    :timeout="-1"
    :transition="false"
    z-index="50"
    eager
  >
    {{ toast.message }}
  </VSnackbar>
</template>

<!-- Not scoped: the snackbar renders outside this component. -->
<style>
.arcana-toast > .v-overlay__content.toast,
.arcana-toast .v-snackbar__content {
  all: revert-layer;
}
/* The overlay around the toast lets clicks through; the message itself doesn't, as before. */
.arcana-toast > .v-overlay__content.toast {
  pointer-events: auto;
}
.arcana-toast .v-snackbar__underlay {
  display: none;
}
</style>
