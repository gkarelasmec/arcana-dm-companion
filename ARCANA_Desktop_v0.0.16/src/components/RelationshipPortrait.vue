<script setup>
import { onUnmounted, ref, watch } from 'vue'

const props = defineProps({ model: Object, dispatch: Function })
const source = ref('')
watch(() => props.model.assetId, async (id, _, cleanup) => {
  let active = true
  cleanup(() => {
    active = false
    if (source.value) URL.revokeObjectURL(source.value)
    source.value = ''
  })
  try {
    const blob = await props.dispatch('relationshipPortrait', props.model.sessionId, {
      id, nodeId: props.model.nodeId,
    })
    if (active && blob) source.value = URL.createObjectURL(blob)
  } catch {
    // Keep the graph glyph when the local attachment is unavailable.
  }
}, { immediate: true })
onUnmounted(() => { if (source.value) URL.revokeObjectURL(source.value) })
</script>

<template>
  <img v-if="source" :src="source" alt="" width="48" height="48"
    style="display:block;border-radius:50%;object-fit:cover;pointer-events:none" />
</template>
