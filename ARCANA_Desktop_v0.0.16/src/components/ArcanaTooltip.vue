<script setup>
import { nextTick, onBeforeUnmount, ref, useId, watch } from 'vue'

const props = defineProps({ text: { type: String, required: true }, tooltipId: String })
const generatedId = useId()
const id = props.tooltipId || generatedId
const tip = ref(null)
const open = ref(false)
const positioned = ref(false)
const position = ref({})
const portal = ref('body')
let closeTimer, openTimer
let anchor = null

function hide() {
  clearTimeout(closeTimer)
  clearTimeout(openTimer)
  anchor = null
  open.value = false
  positioned.value = false
  window.removeEventListener('resize', hide)
  document.removeEventListener('scroll', onScroll, true)
  document.removeEventListener('keydown', onKeydown)
  document.removeEventListener('pointerdown', hide, true)
}

function onScroll() {
  // A scroll queued by the browser may arrive just after pointerenter.
  // Keep the pending hover delay only while its anchor is still hovered.
  if (!open.value && anchor?.isConnected && anchor.matches(':hover')) return
  hide()
}

function onKeydown(event) {
  if (event.key === 'Escape') hide()
}

function cancelClose() {
  clearTimeout(closeTimer)
}

function scheduleClose() {
  cancelClose()
  clearTimeout(openTimer)
  closeTimer = setTimeout(hide, 150)
}

function scheduleShow(event) {
  if (event.pointerType === 'touch' || (event.type === 'focus' && !event.currentTarget.matches(':focus-visible'))) return
  cancelClose()
  clearTimeout(openTimer)
  anchor = event.currentTarget
  window.addEventListener('resize', hide)
  document.addEventListener('scroll', onScroll, true)
  document.addEventListener('keydown', onKeydown)
  document.addEventListener('pointerdown', hide, true)
  if (open.value) return
  if (event.type === 'focus') show(anchor)
  else openTimer = setTimeout(() => {
    if (anchor?.isConnected && anchor.matches(':hover')) show(anchor)
    else hide()
  }, 400)
}

async function show(target) {
  if (!target?.isConnected || anchor !== target) return hide()
  portal.value = target.closest('dialog[open]') || 'body'
  open.value = true
  await nextTick()
  if (!open.value || anchor !== target || !tip.value || !target.isConnected) return
  const margin = 10
  const gap = 8
  const bounds = target.getBoundingClientRect()
  const { width, height } = tip.value.getBoundingClientRect()
  const below = bounds.bottom + gap
  const above = bounds.top - height - gap
  const top = below + height <= innerHeight - margin ? below : above
  position.value = {
    left: Math.max(margin, Math.min(bounds.left, innerWidth - width - margin)) + 'px',
    top: Math.max(margin, Math.min(top, innerHeight - height - margin)) + 'px',
  }
  positioned.value = true
}

const trigger = {
  'data-vue-tooltip': '',
  'aria-describedby': id,
  onPointerenter: scheduleShow,
  onPointerleave: scheduleClose,
  onFocus: scheduleShow,
  onBlur: hide,
  onClick: hide,
}
watch(() => props.text, hide)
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
  background: rgb(var(--v-theme-surface-tooltip, 37, 34, 30));
  color: rgb(var(--v-theme-on-surface, 239, 233, 223));
  border-color: rgb(var(--v-arcana-accent-border, 128, 104, 68));
  max-width: min(260px, calc(100vw - 20px));
  max-height: calc(100dvh - 20px);
  overflow-y: auto;
}
</style>
