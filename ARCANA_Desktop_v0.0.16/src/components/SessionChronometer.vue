<script setup>
import { computed } from 'vue'
const props = defineProps({ time: { type: Object, required: true } })
function format(ms) {
  const sec = Math.floor(Math.max(0, Number(ms) || 0) / 1000)
  return [Math.floor(sec / 3600), Math.floor(sec / 60) % 60, sec % 60].map(v => String(v).padStart(2, '0')).join(':')
}
const fields = computed(() => [
  { id: 'total13', name: 'Total', value: props.time.active + props.time.breakMs },
  { id: 'active13', name: 'Active', value: props.time.active },
  { id: 'scene13', name: 'Scene', value: props.time.scene },
  { id: 'break13', name: 'Breaks', value: props.time.breakMs }
])
</script>
<template>
  <div v-for="field in fields" :key="field.id">
    <small>{{ field.name }}</small><b :id="field.id">{{ format(field.value) }}</b>
  </div>
  <!-- Existing delegated engine handler remains authoritative. -->
  <button data-l13="break" :class="time.paused ? 'primary' : 'ghost'">{{ time.paused ? '▶ Resume' : 'Ⅱ Take Break' }}</button>
</template>
