<script setup>
import { computed, ref } from 'vue'
import { VBtn } from 'vuetify/components/VBtn'
import { norm8 } from '../composables/optionSearch.js'

const props = defineProps({
  model: { type: Object, required: true },
  dispatch: { type: Function, required: true },
})

const selected = ref(props.model.selected)
const contains = day => selected.value.some(value => norm8(value) === norm8(day))
const legacyValues = computed(() =>
  selected.value.filter(value => !props.model.options.some(day => norm8(day) === norm8(value))),
)

function toggle(day) {
  const next = props.dispatch('toggleWeekday', props.model.sessionId, day)
  if (Array.isArray(next)) selected.value = next
}
</script>

<template>
  <div id="x-days" class="weekday-field" role="group" aria-label="Preferred days" data-suppress-help>
    <VBtn
      v-for="day in model.options"
      :key="day"
      :aria-label="day"
      :aria-pressed="contains(day)"
      :color="contains(day) ? 'primary' : undefined"
      :variant="contains(day) ? 'tonal' : 'outlined'"
      density="compact"
      type="button"
      @click="toggle(day)"
    >{{ day.slice(0, 3) }}</VBtn>
    <p v-if="legacyValues.length" class="small weekday-field-legacy">Other saved preferences: {{ legacyValues.join(', ') }}</p>
  </div>
</template>

<style scoped>
.weekday-field { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; }
.weekday-field .v-btn { min-width: 42px; padding-inline: 8px; letter-spacing: normal; text-transform: none; }
.weekday-field-legacy { flex-basis: 100%; margin: 0; }
</style>
