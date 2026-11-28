<script setup>
// One labelled control of a FormDialog. Select options are strings or [value, label] pairs.
defineProps({
  field: { type: Object, required: true },
  values: { type: Object, required: true },
})

const optionValue = option => (Array.isArray(option) ? option[0] : option)
const optionLabel = option => (Array.isArray(option) ? option[1] : option)
</script>

<template>
  <component :is="field.label ? 'label' : 'div'" :class="{ full: field.full }">
    <template v-if="field.label">{{ field.label + ' ' }}</template>
    <select v-if="field.type === 'select'" v-model="values[field.name]">
      <option v-for="option in field.options" :key="optionValue(option)" :value="optionValue(option)">{{ optionLabel(option) }}</option>
    </select>
    <textarea v-else-if="field.type === 'textarea'" v-model="values[field.name]" :rows="field.rows" :placeholder="field.placeholder"></textarea>
    <input v-else v-model="values[field.name]" :type="field.type || 'text'" :min="field.min" :max="field.max" :step="field.step" :maxlength="field.maxlength">
  </component>
</template>
