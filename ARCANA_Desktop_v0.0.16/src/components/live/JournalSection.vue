<script setup>
// "Live Journal": confirmed actions recorded during the session, plus a manual note button.
// page: { events: [{ time, text }] }
defineProps({
  page: { type: Object, required: true },
  dispatch: { type: Function, required: true },
})
</script>

<template>
  <h2>Live Journal</h2>
  <p class="small">Only confirmed actions in ARCANA are recorded.</p>
  <div v-for="(event, index) in page.events" :key="index" class="event13">
    <time>{{ event.time }}</time>
    <span>{{ event.text }}</span>
  </div>
  <section class="sectionpanel">
    <button type="button" class="ghost" @click="dispatch('tool', { tool18: 'note', ref18: '' })">Add improvised event / note</button>
  </section>
</template>
