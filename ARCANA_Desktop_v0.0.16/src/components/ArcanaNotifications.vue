<script setup>
import { regionalLocale } from '../composables/regionalLocale.js'
import { mdiBellOutline } from '@mdi/js'
import ArcanaButton from './ArcanaButton.vue'
import ArcanaTooltip from './ArcanaTooltip.vue'
import { computed, ref, watch } from 'vue'
import { notifications } from '../composables/notifications.js'

const panel = ref(null)
const isOpen = ref(false)
const lastRead = ref(0)
const unread = computed(() => notifications.value.filter(({ id }) => id > lastRead.value).length)
const timeFormat = new Intl.DateTimeFormat(regionalLocale(), { hour: '2-digit', minute: '2-digit' })

function openPanel() {
  panel.value.showModal()
  isOpen.value = true
  lastRead.value = notifications.value[0]?.id ?? 0
}

watch(notifications, ([latest]) => {
  if (isOpen.value && latest) lastRead.value = latest.id
})
</script>

<template>
  <ArcanaTooltip v-slot="{ trigger }" tooltip-id="arcana-tip-notifications" text="Open recent notifications, including save results and warnings.">
    <ArcanaButton v-bind="trigger" kind="secondary" class="notification-button" type="button" :prepend-icon="mdiBellOutline" aria-haspopup="dialog" data-suppress-help @click="openPanel">
      <span>Notifications</span>
      <span v-if="unread" class="notification-count" :aria-label="`${unread} unread`">{{ unread }}</span>
    </ArcanaButton>
  </ArcanaTooltip>
  <Teleport to="body">
    <dialog ref="panel" class="dialog notification-panel" aria-labelledby="notification-title" @close="isOpen = false">
      <h2 id="notification-title">Notifications</h2>
      <ol v-if="notifications.length" class="notification-list">
        <li v-for="entry in notifications" :key="entry.id">
          <span>{{ entry.message }}</span>
          <time :datetime="new Date(entry.time).toISOString()">{{ timeFormat.format(entry.time) }}</time>
        </li>
      </ol>
      <p v-else>No notifications yet.</p>
      <form method="dialog" class="actions"><button type="submit" autofocus>Close</button></form>
    </dialog>
  </Teleport>
</template>

<style scoped>
.notification-button { gap: 8px; height: 40px; }
.notification-button :deep(.v-icon) { color: rgb(var(--v-theme-on-surface)); }
.notification-button svg { width: 20px; height: 20px; flex: none; }
.notification-count {
  min-width: 1.5em;
  padding-inline: 3px;
  border: 1px solid var(--line);
  border-radius: 1em;
  font-size: 12px;
  color: var(--gold2);
}
.notification-list {
  margin: 0 0 16px;
  padding: 0;
  list-style: none;
}
.notification-list li {
  display: flex;
  gap: 12px;
  justify-content: space-between;
  padding-block: 10px;
  border-bottom: 1px solid var(--line);
}
.notification-list time { color: var(--muted); white-space: nowrap; }
</style>
