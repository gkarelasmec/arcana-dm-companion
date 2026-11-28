<script setup>
// Footer of the live game screen: Save & Exit, the audio mini player slot and the session chronometer.
// model: { paused, active, breakMs, scene }   (durations in milliseconds)
// The engine refreshes the model every tick; it is the only clock, this component only displays it.
import { computed } from 'vue'

const props = defineProps({
  model: { type: Object, required: true },
  dispatch: { type: Function, required: true },
})

function formatDuration(ms) {
  const seconds = Math.floor(Math.max(0, Number(ms) || 0) / 1000)
  return [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60]
    .map(part => String(part).padStart(2, '0')).join(':')
}

const timers = computed(() => [
  { id: 'total13', label: 'Total', value: props.model.active + props.model.breakMs },
  { id: 'active13', label: 'Active', value: props.model.active },
  { id: 'scene13', label: 'Scene', value: props.model.scene },
  { id: 'break13', label: 'Breaks', value: props.model.breakMs },
])
</script>

<template>
  <footer class="livefoot13">
    <button type="button" class="ghost saveexit13" @click="dispatch('suspendSession')">Save &amp; Exit · Resume later</button>
    <!-- The engine mounts the audio mini player island here. -->
    <div id="miniAudioSlot17" style="display: contents"></div>
    <div class="clock13" aria-label="Session chronometer">
      <div v-for="timer in timers" :key="timer.id">
        <small>{{ timer.label }}</small><b :id="timer.id">{{ formatDuration(timer.value) }}</b>
      </div>
      <button type="button" :class="model.paused ? 'primary' : 'ghost'" @click="dispatch('toggleBreak')">{{ model.paused ? '▶ Resume' : 'Ⅱ Take Break' }}</button>
    </div>
  </footer>
</template>
