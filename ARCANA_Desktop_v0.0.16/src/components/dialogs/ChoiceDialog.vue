<script setup>
// A message with a row of choices. onApply receives the chosen value.
// message: string, or an array of { text, bold? } parts for emphasis.
// choices: [{ label, value, variant?: 'ghost' | 'primary' | 'danger' }]
defineProps({
  title: { type: String, required: true },
  message: { type: [String, Array], required: true },
  choices: { type: Array, required: true },
  roomy: { type: Boolean, default: false },
  onApply: { type: Function, required: true },
})
</script>

<template>
  <h2>{{ title }}</h2>
  <p>
    <template v-if="typeof message === 'string'">{{ message }}</template>
    <template v-else>
      <template v-for="(part, index) in message" :key="index"><b v-if="part.bold">{{ part.text }}</b><template v-else>{{ part.text }}</template></template>
    </template>
  </p>
  <div class="actions" :style="roomy ? 'margin-top: 24px' : undefined">
    <button
      v-for="choice in choices"
      :key="choice.value"
      type="button"
      :class="choice.variant"
      @click="onApply(choice.value)"
    >{{ choice.label }}</button>
  </div>
</template>
