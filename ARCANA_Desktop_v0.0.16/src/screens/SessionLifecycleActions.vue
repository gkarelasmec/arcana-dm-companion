<script setup>
defineProps({ session: { type: Object, required: true } })
</script>

<template>
  <button
    v-if="session.data.live13 && session.data.playSnapshot13 && session.status === 'Completed'"
    class="primary"
    :data-reopen14="session.id"
  >Reopen Session</button>
  <button
    v-if="session.data.live13 && session.data.playSnapshot13 && ['Completed', 'Paused'].includes(session.status)"
    :data-replay14="session.id"
  >Replay Session</button>
  <button v-if="session.data.runHistory14?.length" :data-history14="session.id">
    Run history ({{ session.data.runHistory14.length }})
  </button>
</template>
