<script setup>
// Party Connections graph workspace: view switcher, tools, zoom controls and the relationship graph.
// The legacy engine stays the source of truth; every change goes back through `dispatch`.
import { computed, reactive, ref } from 'vue'
import {
  mdiAccountMultiplePlus,
  mdiAccountPlus,
  mdiCursorMove,
  mdiFitToScreenOutline,
  mdiMinus,
  mdiPlus,
  mdiVectorLine,
} from '@mdi/js'
import ConnectionGraph from './ConnectionGraph.vue'

const props = defineProps({
  model: { type: Object, required: true },
  dispatch: { type: Function, required: true },
})

const tool = ref(props.model.tool)
const selected = ref('')
const camera = ref({ ...props.model.camera })
const positions = reactive({})

const nodes = computed(() => props.model.nodes.map(n => ({ ...n, xy: positions[n.id] ?? n.xy })))
const summary = computed(() =>
  props.model.nodes.length
    ? `${props.model.nodes.length} nodes · ${props.model.edges.length} connections`
    : 'No matching nodes — switch to Campaign View.',
)

function setCamera(next) {
  camera.value = next
  props.dispatch('nxCamera', next)
}

function setTool(next) {
  tool.value = next
  selected.value = ''
  props.dispatch('nxTool', next)
}

function zoom(step) {
  const k = Math.max(0.2, Math.min(4, camera.value.k + step))
  const ratio = k / camera.value.k
  setCamera({ k, x: 480 - (480 - camera.value.x) * ratio, y: 330 - (330 - camera.value.y) * ratio })
}

function fit() {
  const ns = nodes.value
  if (!ns.length) return setCamera({ x: 0, y: 0, k: 1 })
  const x = Math.min(...ns.map(n => n.xy[0])) - 85
  const y = Math.min(...ns.map(n => n.xy[1])) - 75
  const r = Math.max(...ns.map(n => n.xy[0])) + 85
  const b = Math.max(...ns.map(n => n.xy[1])) + 95
  const k = Math.min(1.3, 960 / (r - x), 660 / (b - y))
  setCamera({ k, x: (960 - (r - x) * k) / 2 - x * k, y: (660 - (b - y) * k) / 2 - y * k })
}

function changeView(view) {
  selected.value = ''
  props.dispatch('nxView', view)
}
</script>

<template>
  <div class="nexus-toolbar">
    <button
      v-for="v in model.views"
      :key="v"
      type="button"
      :class="v === model.view ? 'primary' : 'ghost'"
      :aria-pressed="v === model.view"
      @click="changeView(v)"
    >{{ v }}</button>
    <select
      v-if="model.view === 'Character View'"
      id="focusGraph"
      aria-label="Focused character"
      :value="model.focusId"
    >
      <option v-for="m in model.members" :key="m.id" :value="m.id">{{ m.name }}</option>
    </select>
  </div>
  <div class="nexus-toolbar" style="margin-top: 12px">
    <button type="button" :class="{ 'active-tool': tool === 'move' }" :aria-pressed="tool === 'move'" @click="setTool('move')">
      <svg class="nx-icon" viewBox="0 0 24 24" aria-hidden="true"><path :d="mdiCursorMove" /></svg> Move
    </button>
    <button type="button" :class="{ 'active-tool': tool === 'connect' }" :aria-pressed="tool === 'connect'" @click="setTool('connect')">
      <svg class="nx-icon" viewBox="0 0 24 24" aria-hidden="true"><path :d="mdiVectorLine" /></svg> Connect
    </button>
    <button type="button" @click="props.dispatch('nxAdd', 'NPC')">
      <svg class="nx-icon" viewBox="0 0 24 24" aria-hidden="true"><path :d="mdiAccountMultiplePlus" /></svg> NPC / Entity
    </button>
    <button type="button" @click="props.dispatch('nxAdd', 'Player Character')">
      <svg class="nx-icon" viewBox="0 0 24 24" aria-hidden="true"><path :d="mdiAccountPlus" /></svg> Player
    </button>
    <button type="button" aria-label="Zoom out" @click="zoom(-0.2)">
      <svg class="nx-icon" viewBox="0 0 24 24" aria-hidden="true"><path :d="mdiMinus" /></svg>
    </button>
    <button type="button" aria-label="Zoom in" @click="zoom(0.2)">
      <svg class="nx-icon" viewBox="0 0 24 24" aria-hidden="true"><path :d="mdiPlus" /></svg>
    </button>
    <button type="button" @click="fit">
      <svg class="nx-icon" viewBox="0 0 24 24" aria-hidden="true"><path :d="mdiFitToScreenOutline" /></svg> Fit
    </button>
  </div>
  <div class="nexus-stage" :class="{ 'connect-mode': tool === 'connect' }">
    <ConnectionGraph
      :nodes="nodes"
      :edges="model.edges"
      :camera="camera"
      :tool="tool"
      :selected="selected"
      @update:camera="setCamera"
      @moving="(id, xy) => (positions[id] = xy)"
      @moved="id => props.dispatch('nxMove', id, [...positions[id]])"
      @select="id => (selected = id)"
      @link="(a, b) => props.dispatch('nxEdge', { a, b })"
      @edit-edge="e => props.dispatch('nxEdge', { a: e.a, b: e.b, id: e.id })"
      @edit-node="id => props.dispatch('nxNode', { id })"
    />
    <div class="nexus-empty">{{ summary }}</div>
  </div>
  <p class="nexus-help">
    <span class="nxkey" style="--key: #a28bc5">Player character</span><span class="nxkey">NPC / entity</span>
    Violet line: personal · Gold line: shared / party · Drag nodes to move · Drag the small gold port to another node, or use Connect and click two nodes · Click a line to edit relationship · Double-click a node to edit · Drag empty space to pan · Wheel to zoom.
  </p>
</template>

<style>
.nexus-toolbar .nx-icon {
  width: 16px;
  height: 16px;
  fill: currentColor;
  vertical-align: -3px;
}
</style>
