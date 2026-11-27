<script setup>
defineProps({
  model: { type: Object, required: true }, // { activeSection: string, sections: [{ id, label }] }
  dispatch: { type: Function, required: true },
})
</script>

<template>
  <button
    v-for="section in model.sections"
    :key="section.id"
    type="button"
    :class="{ 'is-active': section.id === model.activeSection }"
    :aria-current="section.id === model.activeSection ? 'page' : undefined"
    @click="dispatch('selectSection', section.id)"
  >{{ section.label }}</button>
</template>
