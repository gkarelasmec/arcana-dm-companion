<script setup>
// The header's Notifications button and the list of recent messages, newest first. The dialog behaves as the native
// <dialog> before it did: it closes with its button or Escape, not on a click outside, and focus returns to the button.
//
// The dialog's look is still the legacy `.dialog` rules (src/styles/legacy-dialog.css, shared with DialogHost.vue).
import { computed, ref, watch } from 'vue'
import { mdiBellOutline } from '@mdi/js'
import { VBtn } from 'vuetify/components/VBtn'
import { VCard } from 'vuetify/components/VCard'
import { VDialog } from 'vuetify/components/VDialog'
import { VList, VListItem } from 'vuetify/components/VList'
import { notifications } from '../composables/notifications.js'
import { regionalLocale } from '../composables/regionalLocale.js'
import { useReturnFocus } from '../features/library/returnFocus.js'
import { useUiStore } from '../stores/ui.js'
// Imported from the script, not with `<style src>`: the Vue plugin keeps one owner for a `src` stylesheet, so a second
// component using it can fail to build, depending on which of the two it processes last.
import '../styles/legacy-dialog.css'

const ui = useUiStore()
const isOpen = ref(false)
const lastRead = ref(0)
const close = ref(null)
const unread = computed(() => notifications.value.filter(({ id }) => id > lastRead.value).length)
const timeFormat = new Intl.DateTimeFormat(regionalLocale(), { hour: '2-digit', minute: '2-digit' })
const { remember, restore } = useReturnFocus()

function openPanel() {
  remember()
  isOpen.value = true
  lastRead.value = notifications.value[0]?.id ?? 0
}

function closePanel() {
  isOpen.value = false
}

// Escape closes the panel only when it is on top. The engine's native dialog can open over it (a resource opened from
// the campaign search); the search itself is a Vuetify dialog, which Vuetify stacks above the panel.
// A key press the search above has already taken is left alone.
function onEscape(event) {
  if (!event.defaultPrevented && !document.querySelector('dialog[open]')) closePanel()
}

// The panel takes the focus once it has opened. The campaign search (Ctrl+K) can open above it, even while it is still
// opening, and Vuetify would then move the focus back into the panel, which the native dialog didn't allow: so the panel
// doesn't capture the focus while a shell dialog is open (`capture-focus`), and here the focus goes back to the search.
function onAfterEnter() {
  const search = ui.dialog ? document.activeElement : null
  if (search) queueMicrotask(() => search.focus({ preventScroll: true }))
  else close.value?.$el.focus()
}

watch(notifications, ([latest]) => {
  if (isOpen.value && latest) lastRead.value = latest.id
})
</script>

<template>
  <VBtn class="ghost notification-button header-button" aria-haspopup="dialog" :ripple="false" @click="openPanel">
    <svg viewBox="0 0 24 24" aria-hidden="true"><path :d="mdiBellOutline" fill="currentColor" /></svg>
    <span>Notifications</span>
    <span v-if="unread" class="notification-count" :aria-label="`${unread} unread`">{{ unread }}</span>
  </VBtn>
  <VDialog
    :model-value="isOpen"
    width="auto"
    persistent
    no-click-animation
    :capture-focus="!ui.dialog"
    scrim="rgba(8, 8, 12, 0.72)"
    opacity="1"
    class="legacy-dialog-overlay"
    aria-labelledby="notification-title"
    data-suppress-help
    @keydown.esc="onEscape"
    @after-enter="onAfterEnter"
    @after-leave="restore"
  >
    <VCard class="dialog notification-panel" data-suppress-help>
      <h2 id="notification-title">Notifications</h2>
      <VList v-if="notifications.length" tag="ol" class="notification-list">
        <VListItem v-for="entry in notifications" :key="entry.id" tag="li">
          <span>{{ entry.message }}</span>
          <time :datetime="new Date(entry.time).toISOString()">{{ timeFormat.format(entry.time) }}</time>
        </VListItem>
      </VList>
      <p v-else>No notifications yet.</p>
      <div class="actions">
        <VBtn ref="close" :ripple="false" @click="closePanel">Close</VBtn>
      </div>
    </VCard>
  </VDialog>
</template>

<style scoped>
/* The button's look is the legacy `.topright button` and `.ghost` rules. */
.header-button {
  all: revert-layer;
  gap: 7px;
}
.header-button :deep(.v-btn__overlay),
.header-button :deep(.v-btn__underlay) {
  display: none;
}
.header-button :deep(.v-btn__content) {
  display: contents;
}
/* Vuetify's focus ring (`::after`) needs its positioning, which is gone: it would frame the whole header. */
.header-button.v-btn::after {
  content: none;
}
.notification-button svg {
  width: 20px;
  height: 20px;
  flex: none;
}
.notification-count {
  min-width: 1.5em;
  padding-inline: 3px;
  border: 1px solid var(--line);
  border-radius: 1em;
  font-size: 12px;
  color: var(--gold2);
}
</style>

<!-- Not scoped: the dialog renders outside this component. -->
<style>
.notification-panel .notification-list {
  all: revert-layer;
  display: block;
  margin: 0 0 16px;
  padding: 0;
  list-style: none;
}
/* `.v-list-item` outweighs Vuetify's padding for one-line items. */
.notification-panel .notification-list li.v-list-item {
  all: revert-layer;
  display: block;
  padding-block: 10px;
  border-bottom: 1px solid var(--line);
}
.notification-panel .notification-list li > .v-list-item__content {
  display: flex;
  gap: 12px;
  justify-content: space-between;
}
.notification-panel .notification-list li > .v-list-item__overlay,
.notification-panel .notification-list li > .v-list-item__underlay {
  display: none;
}
.notification-panel .notification-list time {
  color: var(--muted);
  white-space: nowrap;
}
</style>
