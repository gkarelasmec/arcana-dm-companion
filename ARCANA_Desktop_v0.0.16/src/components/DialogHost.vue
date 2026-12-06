<script setup>
// The shell's own dialogs (step 5): one at a time, named in the ui store (`ui.dialog`). Features still in the engine
// keep its shared native dialog (#modal). A shell dialog behaves as that one did: it appears at once, closes with
// Escape or its Close button but not on a click outside, and the focus returns to where it was opened.
//
// Without a transition the content is on screen as soon as it is mounted, so a dialog can take the focus before the
// next key press. A dialog here emits `close`, optionally with what to do next, and may expose `closed()`, which runs
// after it closes by Escape or `close` without a next step.
import { ref, shallowRef, watch } from 'vue'
import { VCard } from 'vuetify/components/VCard'
import { VDialog } from 'vuetify/components/VDialog'
import CampaignSearchDialog from './CampaignSearchDialog.vue'
import { useReturnFocus } from '../features/library/returnFocus.js'
import { useUiStore } from '../stores/ui.js'
// Imported from the script, not with `<style src>`: the Vue plugin keeps one owner for a `src` stylesheet, so a second
// component using it can fail to build, depending on which of the two it processes last.
import '../styles/legacy-dialog.css'

const dialogs = {
  'campaign-search': { component: CampaignSearchDialog, titleId: 'campaignSearchTitle' },
}

const ui = useUiStore()
const content = ref(null)
// The dialog last opened. It stays rendered, hidden, after closing.
const shown = shallowRef(null)
const { remember, restore } = useReturnFocus()

watch(
  () => ui.dialog,
  (next, previous) => {
    // `sync`: the focus is read before anything can move it.
    if (next && !previous) remember()
    if (next) shown.value = next
  },
  { flush: 'sync', immediate: true },
)

// The focus returns at once, as with the native dialog, so that what happens next can move it again.
function close(next = () => content.value?.closed?.()) {
  if (!ui.dialog) return
  ui.closeDialog()
  restore()
  next()
}

// Escape closes the dialog. The card listens too, because Vuetify ignores Escape for a few milliseconds after a dialog
// opens, which the native dialog didn't. It listens on the way down, so that a list opened from a field in the dialog
// still reads as expanded and gets the key first, as does a dialog of the engine's above this one. `preventDefault`
// tells later listeners (this one again, and the notification panel's) that the key press is taken.
function onEscape(event) {
  if (event.defaultPrevented || document.querySelector('dialog[open]')) return
  const list = event.target.closest('[aria-expanded="true"]')
  event.preventDefault()
  if (!list) close()
}
</script>

<template>
  <VDialog
    :model-value="Boolean(ui.dialog)"
    :transition="false"
    width="auto"
    persistent
    no-click-animation
    scrim="rgba(8, 8, 12, 0.72)"
    opacity="1"
    class="legacy-dialog-overlay"
    :aria-labelledby="shown ? dialogs[shown.name].titleId : undefined"
    data-suppress-help
    @keydown.esc="onEscape"
  >
    <!-- The engine gives these no DM Guide help; `data-suppress-help` keeps hover help off, as in its own dialogs. -->
    <VCard v-if="shown" class="dialog" data-suppress-help @keydown.esc.capture="onEscape">
      <component
        :is="dialogs[shown.name].component"
        :key="shown.id"
        ref="content"
        v-bind="shown.props"
        @close="close"
      />
    </VCard>
  </VDialog>
</template>
