<script setup>
import { computed } from 'vue'

const props = defineProps({ session: { type: Object, required: true } })

const sessionId = computed(() => props.session.id)
const status = computed(() => props.session.status)
const runHistoryCount = computed(() => props.session.data.runHistory14?.length ?? 0)
const hasReplaySnapshot = computed(
  () => Boolean(props.session.data.live13 && props.session.data.playSnapshot13)
)
const canReopen = computed(() => hasReplaySnapshot.value && status.value === 'Completed')
const canReplay = computed(
  () => hasReplaySnapshot.value && ['Completed', 'Paused'].includes(status.value)
)
const hasRunHistory = computed(() => runHistoryCount.value > 0)
</script>

<template>
  <span style="display: contents">
    <button
      v-if="canReopen"
      type="button"
      class="primary"
      :data-reopen14="sessionId"
    >Reopen Session</button>
    <button
      v-if="canReplay"
      type="button"
      :data-replay14="sessionId"
    >Replay Session</button>
    <button v-if="hasRunHistory" type="button" :data-history14="sessionId">
      Run history ({{ runHistoryCount }})
    </button>
  </span>
</template>
