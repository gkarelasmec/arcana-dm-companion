<script setup>
// Dialog to set a combatant's conditions, with a live preview of the resulting effects.
// onApply receives { conditions: string[], level: number | '' }; returning false keeps the dialog open.
import { computed, ref } from 'vue'
import ConditionCards from '../live/ConditionCards.vue'
import { describeConditions } from '../../domain/conditions.js'

const props = defineProps({
  title: { type: String, required: true },
  options: { type: Array, required: true },
  selected: { type: Array, default: () => [] },
  exhaustionLevel: { type: Number, default: null },
  modern: { type: Boolean, default: false },
  concentration: { type: Boolean, default: false },
  onApply: { type: Function, required: true },
})

const chosen = ref([...props.selected])
const level = ref(props.exhaustionLevel ?? '')
const showExhaustion = computed(() => props.modern && chosen.value.includes('Exhaustion'))
const preview = computed(() => describeConditions(chosen.value, level.value === '' ? null : Number(level.value), props.concentration, props.modern))
// Keep the order of the option list, as the checkboxes appear.
const apply = () => props.onApply({ conditions: props.options.filter(name => chosen.value.includes(name)), level: level.value })
</script>

<template>
  <h2>{{ title }}</h2>
  <p class="small">Select the current conditions. Effects update immediately in this preview; Apply records the change.</p>
  <div id="condList20" class="condlist20">
    <label v-for="name in options" :key="name" class="checklabel">
      <input v-model="chosen" type="checkbox" :value="name">{{ name }}
    </label>
  </div>
  <div class="fields" :hidden="!showExhaustion">
    <label>Exhaustion level
      <select v-model="level">
        <option value="">Unknown / not tracked</option>
        <option v-for="n in 6" :key="n" :value="n">{{ n }}</option>
      </select>
    </label>
  </div>
  <div id="condPreview20">
    <ConditionCards v-if="preview" :cards="preview" />
    <p v-else class="small">No active conditions.</p>
  </div>
  <div class="actions">
    <button type="button" class="ghost" data-action="closeModal">Cancel</button>
    <button type="button" class="primary" @click="apply">Apply</button>
  </div>
</template>
