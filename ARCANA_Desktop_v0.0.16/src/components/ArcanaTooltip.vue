<script setup>
import { nextTick, onBeforeUnmount, ref, useId } from 'vue'

defineProps({ text: { type: String, required: true } })
const id = useId()
const tip = ref(null)
const open = ref(false)
const positioned = ref(false)
const position = ref({})
const portal = ref('body')
let closeTimer

function hide() {
  clearTimeout(closeTimer)
  open.value = false
  positioned.value = false
  window.removeEventListener('resize', hide)
  document.removeEventListener('scroll', hide, true)
  document.removeEventListener('keydown', onKeydown)
}

function onKeydown(event) {
  if (event.key === 'Escape') hide()
}

function cancelClose() {
  clearTimeout(closeTimer)
}

function scheduleClose() {
  cancelClose()
  closeTimer = setTimeout(hide, 150)
}

async function show(event) {
  if (event.pointerType === 'touch' || (event.type === 'focus' && !event.currentTarget.matches(':focus-visible'))) return
  cancelClose()
  const anchor = event.currentTarget
  portal.value = anchor.closest('dialog[open]') || 'body'
  open.value = true
  window.addEventListener('resize', hide)
  document.addEventListener('scroll', hide, true)
  document.addEventListener('keydown', onKeydown)
  await nextTick()
  if (!open.value || !tip.value) return
  const margin = 10
  const gap = 5
  const bounds = anchor.getBoundingClientRect()
  const { width, height } = tip.value.getBoundingClientRect()
  const below = bounds.bottom + gap
  const above = bounds.top - height - gap
  position.value = {
    left: Math.max(margin, Math.min(bounds.left, innerWidth - width - margin)) + 'px',
    top: Math.max(margin, Math.min(below + height <= innerHeight - margin ? below : above, innerHeight - height - margin)) + 'px',
  }
  positioned.value = true
}

const trigger = {
  'data-vue-tooltip': '',
  'aria-describedby': id,
  onPointerenter: show,
  onPointerleave: scheduleClose,
  onFocus: show,
  onBlur: hide,
}
onBeforeUnmount(hide)
</script>

<template>
  <slot :trigger="trigger" />
  <Teleport :to="portal">
    <span
      v-show="open"
      :id="id"
      ref="tip"
      role="tooltip"
      class="arcana-tooltip"
      :style="[position, { visibility: positioned ? 'visible' : 'hidden' }]"
      @pointerenter="cancelClose"
      @pointerleave="scheduleClose"
    >{{ text }}</span>
  </Teleport>
</template>

<style scoped>
.arcana-tooltip {
  box-sizing: border-box;
  max-height: calc(100dvh - 20px);
  overflow-y: auto;
}
</style>
