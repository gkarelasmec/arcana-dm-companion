<script setup>
// "Time & Calendar": in-world time, separate from the real session chronometer.
// page: { summary, locations: [<card>] }
import ResourceCard from './ResourceCard.vue'

const props = defineProps({
  page: { type: Object, required: true },
  dispatch: { type: Function, required: true },
})

const advances = [
  { minutes: 10, label: '+10 min' },
  { minutes: 60, label: '+1 hour' },
  { minutes: 480, label: '+8 hours' },
  { minutes: 1440, label: '+1 day' },
]
const runTool = (tool18, extra = {}) => props.dispatch('tool', { tool18, ref18: '', ...extra })
</script>

<template>
  <h2>Time &amp; Calendar</h2>
  <section class="sectionpanel">
    <h3>In-world time</h3>
    <p>{{ page.summary }}</p>
    <div class="inline wrapline">
      <button
        v-for="advance in advances"
        :key="advance.minutes"
        type="button"
        class="ghost"
        @click="runTool('worldTime', { value18: String(advance.minutes) })"
      >{{ advance.label }}</button>
      <button type="button" class="ghost" @click="runTool('worldDate')">Set date / time</button>
    </div>
    <p class="small">Separate from real session chronometer. Advance only when confirmed.</p>
  </section>
  <ResourceCard v-for="card in page.locations" :key="card.id" :card="card" :dispatch="dispatch" />
</template>
