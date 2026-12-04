<script setup>
import { regionalLocale } from '../composables/regionalLocale.js'
import { mdiBellOutline } from '@mdi/js'
import { VIcon } from 'vuetify/components/VIcon'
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
    <ArcanaButton v-bind="trigger" kind="neutral" class="notification-button" type="button" icon
      :aria-label="unread ? `Notifications, ${unread} unread` : 'Notifications'" aria-haspopup="dialog" data-suppress-help @click="openPanel">
      <VIcon :icon="mdiBellOutline" size="20" aria-hidden="true" />
      <span v-if="unread" class="notification-count" aria-hidden="true">{{ unread }}</span>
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
.topright .notification-button {
  position: relative;
  min-width: 40px;
  width: 40px;
  padding: 0;
}
.notification-count {
  position: absolute;
  inset-block-start: 2px;
  inset-inline-end: 2px;
  min-width: 1.4em;
  padding-inline: 2px;
  border-radius: 1em;
  font-size: 10px;
  line-height: 1.4;
  color: rgb(var(--v-theme-on-surface));
  background: rgb(var(--v-theme-surface));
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
