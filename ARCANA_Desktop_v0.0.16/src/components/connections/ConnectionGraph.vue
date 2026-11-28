<script setup>
// Interactive relationship graph. Pure view: it renders the nodes and edges it is given and reports gestures.
// Camera, tool and selection are owned by the parent; positions are reported through `moving` / `moved`.
import { ref } from 'vue'

const props = defineProps({
  nodes: { type: Array, required: true },
  edges: { type: Array, required: true },
  camera: { type: Object, required: true },
  tool: { type: String, default: 'move' },
  selected: { type: String, default: '' },
})
const emit = defineEmits(['update:camera', 'moving', 'moved', 'select', 'link', 'edit-edge', 'edit-node'])

const svg = ref(null)
const world = ref(null)
const rubber = ref(null)
let gesture = null

const shortLabel = n => (n.name.length > 24 ? n.name.slice(0, 23) + '…' : n.name)
const badge = n => (n.pc ? 'PC' : n.kind === 'NPC' ? 'NPC' : n.kind.slice(0, 3).toUpperCase())
const endpoint = id => props.nodes.find(n => n.id === id)?.xy ?? [0, 0]

function point(event, inWorld = true) {
  const target = inWorld ? world.value : svg.value
  const pt = svg.value.createSVGPoint()
  pt.x = event.clientX
  pt.y = event.clientY
  const mapped = pt.matrixTransform(target.getScreenCTM().inverse())
  return [mapped.x, mapped.y]
}

function down(event) {
  if (event.button !== 0) return
  const port = event.target.closest('[data-nxport]')
  const nodeEl = event.target.closest('[data-nxnode]')
  const edgeEl = event.target.closest('[data-nxedge]')
  if (edgeEl && !nodeEl) {
    const edge = props.edges.find(e => e.id === edgeEl.dataset.nxedge)
    if (edge) emit('edit-edge', edge)
    return
  }
  if (nodeEl) {
    const node = props.nodes.find(n => n.id === nodeEl.dataset.nxnode)
    gesture = {
      kind: port || props.tool === 'connect' ? 'link' : 'move',
      id: node.id,
      x: event.clientX,
      y: event.clientY,
      origin: [...node.xy],
      start: point(event),
      moved: false,
    }
    if (gesture.kind === 'link') {
      rubber.value = { x1: node.xy[0], y1: node.xy[1], x2: gesture.start[0], y2: gesture.start[1] }
    }
  } else {
    gesture = {
      kind: 'pan',
      x: event.clientX,
      y: event.clientY,
      start: point(event, false),
      origin: [props.camera.x, props.camera.y],
    }
  }
  event.preventDefault()
  svg.value.setPointerCapture(event.pointerId)
}

function move(event) {
  if (!gesture) return
  const g = gesture
  if (Math.hypot(event.clientX - g.x, event.clientY - g.y) > 4) g.moved = true
  if (g.kind === 'pan') {
    const pt = point(event, false)
    emit('update:camera', { ...props.camera, x: g.origin[0] + pt[0] - g.start[0], y: g.origin[1] + pt[1] - g.start[1] })
    return
  }
  const pt = point(event)
  if (g.kind === 'link') {
    rubber.value = { ...rubber.value, x2: pt[0], y2: pt[1] }
  } else if (g.moved) {
    emit('moving', g.id, [g.origin[0] + pt[0] - g.start[0], g.origin[1] + pt[1] - g.start[1]])
  }
}

function up(event) {
  if (!gesture) return
  const g = gesture
  gesture = null
  try {
    svg.value.releasePointerCapture(event.pointerId)
  } catch {
    // capture was already released
  }
  if (g.kind === 'pan') return
  if (g.kind === 'move') {
    if (g.moved) emit('moved', g.id)
    return
  }
  rubber.value = null
  const hit = document.elementFromPoint(event.clientX, event.clientY)?.closest('[data-nxnode]')?.dataset.nxnode
  if (g.moved && hit && hit !== g.id) {
    emit('select', '')
    emit('link', g.id, hit)
  } else if (!g.moved && props.tool === 'connect') {
    if (props.selected && props.selected !== g.id) {
      const first = props.selected
      emit('select', '')
      emit('link', first, g.id)
    } else {
      emit('select', g.id)
    }
  }
}

function cancel() {
  gesture = null
  rubber.value = null
}

function wheel(event) {
  const p = point(event, false)
  const k = Math.max(0.2, Math.min(4, props.camera.k * Math.exp(-event.deltaY * 0.001)))
  const r = k / props.camera.k
  emit('update:camera', { k, x: p[0] - (p[0] - props.camera.x) * r, y: p[1] - (p[1] - props.camera.y) * r })
}

function dblclick(event) {
  const id = event.target.closest('[data-nxnode]')?.dataset.nxnode
  if (id && props.tool === 'move') emit('edit-node', id)
}
</script>

<template>
  <svg
    id="nxsvg"
    ref="svg"
    viewBox="0 0 960 660"
    preserveAspectRatio="xMidYMid meet"
    @pointerdown="down"
    @pointermove="move"
    @pointerup="up"
    @pointercancel="cancel"
    @wheel.prevent="wheel"
    @dblclick="dblclick"
  >
    <defs>
      <pattern id="nxgrid" width="28" height="28" patternUnits="userSpaceOnUse">
        <circle cx="2" cy="2" r=".8" fill="#b3a27e" opacity=".19" />
      </pattern>
    </defs>
    <rect width="100%" height="100%" fill="url(#nxgrid)" />
    <g id="nxworld" ref="world" :transform="`translate(${camera.x} ${camera.y}) scale(${camera.k})`">
      <g v-for="e in edges" :key="e.id" class="nxedge" :data-nxedge="e.id">
        <line class="edge-hit" :x1="endpoint(e.a)[0]" :y1="endpoint(e.a)[1]" :x2="endpoint(e.b)[0]" :y2="endpoint(e.b)[1]" />
        <line
          class="edge-line"
          :x1="endpoint(e.a)[0]"
          :y1="endpoint(e.a)[1]"
          :x2="endpoint(e.b)[0]"
          :y2="endpoint(e.b)[1]"
          :stroke="e.color"
          stroke-width="1.6"
        />
        <text
          :x="(endpoint(e.a)[0] + endpoint(e.b)[0]) / 2"
          :y="(endpoint(e.a)[1] + endpoint(e.b)[1]) / 2 - 8"
          fill="#e0c695"
          text-anchor="middle"
          font-size="13"
          paint-order="stroke"
          stroke="#101014"
          stroke-width="5"
        >{{ e.type }}</text>
      </g>
      <line
        v-if="rubber"
        id="nxline"
        stroke="#e3c893"
        stroke-width="2"
        stroke-dasharray="6 4"
        pointer-events="none"
        :x1="rubber.x1"
        :y1="rubber.y1"
        :x2="rubber.x2"
        :y2="rubber.y2"
      />
      <g
        v-for="n in nodes"
        :key="n.id"
        class="nxnode"
        :class="{ selected: n.id === selected }"
        :data-nxnode="n.id"
        :transform="`translate(${n.xy[0]} ${n.xy[1]})`"
      >
        <title>{{ n.name + ' · ' + n.kind }}</title>
        <circle class="node-main" r="31" :fill="n.pc ? '#30283c' : '#27231d'" :stroke="n.pc ? '#a28bc5' : '#c3a568'" stroke-width="2" />
        <circle r="24" fill="none" :stroke="n.pc ? '#a28bc5' : '#c3a568'" stroke-opacity=".3" />
        <text y="5" font-family="Georgia,serif" font-size="17" :fill="n.pc ? '#c4b3e4' : '#e3c893'" text-anchor="middle">{{ badge(n) }}</text>
        <text y="48" text-anchor="middle" fill="#e8dfcf" font-size="13" paint-order="stroke" stroke="#101014" stroke-width="4">{{ shortLabel(n) }}</text>
        <circle class="nxport" :data-nxport="n.id" cx="34" cy="0" r="6"><title>Drag to connect</title></circle>
      </g>
    </g>
  </svg>
</template>
