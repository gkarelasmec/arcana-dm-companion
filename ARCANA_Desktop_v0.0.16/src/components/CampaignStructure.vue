<script setup>
import { ref } from 'vue'
import { VBtn } from 'vuetify/components/VBtn'
import { VCombobox } from 'vuetify/components/VCombobox'

const props = defineProps({ model: { type: Object, required: true } })
const selected = ref(props.model.structure)
const pending = ref(false)
const error = ref('')
const cards = [
  ['Linear Narrative', 'Linear Narrative', 'Follow a sequence of connected events.', 'M10 22H90', [[10,22],[37,22],[64,22],[90,22]]],
  ['Branching Narrative', 'Branching Narrative', 'Let decisions lead to different outcomes.', 'M10 22H40L85 8M40 22L85 36', [[10,22],[40,22],[85,8],[85,36]]],
  ['Sandbox / Open World', 'Sandbox', 'Let the party choose its destinations and goals.', 'M18 10L78 7L86 35L33 38ZM18 10L86 35', [[18,10],[78,7],[86,35],[33,38]]],
  ['Hybrid Narrative', 'Hybrid Structure', 'Connect open exploration with planned events.', 'M8 22H28L55 7L77 22H95M28 22L55 37L77 22', [[8,22],[28,22],[55,7],[55,37],[77,22],[95,22]]],
]
async function select(value) {
  if (pending.value || value === selected.value) return
  pending.value = true
  error.value = ''
  try {
    if (await props.model.saveStructure(value || '')) selected.value = value || ''
    else error.value = 'Could not save the structure. Try again.'
  } finally { pending.value = false }
}
</script>

<template>
  <section aria-label="Campaign Structure">
    <h3>Campaign Structure</h3>
    <div class="structure-grid">
      <VBtn v-for="[value, title, description, path, nodes] in cards" :key="value"
        :aria-pressed="selected === value" :disabled="pending" :aria-label="title"
        :color="selected === value ? 'primary' : undefined" variant="tonal" @click="select(value)">
        <span class="structure-content">
          <svg viewBox="0 0 100 44" aria-hidden="true">
            <path :d="path" fill="none" stroke="currentColor" stroke-width="2" />
            <circle v-for="[x,y] in nodes" :key="x + ',' + y" :cx="x" :cy="y" r="4" fill="currentColor" />
          </svg>
          <strong>{{ title }}</strong><small>{{ description }}</small>
        </span>
      </VBtn>
    </div>
    <details><summary>Other structures</summary>
      <VCombobox label="Story Structure" :items="model.structures" :model-value="selected" :disabled="pending"
        @change="select($event.target.value)" @update:model-value="value => { if (model.structures.includes(value)) select(value) }" />
    </details>
    <p v-if="error" role="alert">{{ error }}</p>
  </section>
</template>

<style scoped>
.structure-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
.structure-grid .v-btn { height: auto; padding: 12px; white-space: normal; text-transform: none; }
.structure-content { display: grid; justify-items: center; gap: 4px; }
.structure-content svg { width: 100px; height: 44px; }
@media (max-width: 600px) { .structure-grid { grid-template-columns: 1fr; } }
</style>
