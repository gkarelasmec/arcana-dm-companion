<script setup>
// Hit points, AC and status controls for one party member or combatant.
// unit: { id, combat, name, kind, ac, hp, maxHP, temp, concentration, conditions: string[],
//         deathSuccess, deathFailure, known,
//         conditionCards: { plain } | { title, items: [{ name, text }], concentrationEnds } | null,
//         economy: <TurnResources model> | null, magic: <SpellResources model> | null }
// Dragging or using the arrow keys on the bar dispatches 'healthChange' with the new value.
import { computed, ref } from 'vue'
import SpellResources from '../SpellResources.vue'
import ConditionCards from './ConditionCards.vue'
import TurnResources from '../TurnResources.vue'

const props = defineProps({
  unit: { type: Object, required: true },
  dispatch: { type: Function, required: true },
})

const bar = ref(null)
const dragValue = ref(null) // live value while the pointer is down
const shownHp = computed(() => dragValue.value ?? props.unit.hp)
const fraction = computed(() => shownHp.value / props.unit.maxHP)
const fillWidth = computed(() => Math.max(0, Math.min(100, fraction.value * 100)) + '%')
const fillColour = computed(() => (fraction.value > 0.5 ? '#8eaf99' : fraction.value > 0.25 ? '#ba9b65' : '#b57777'))

const runTool = (tool18, extra = {}) => props.dispatch('tool', {
  tool18, ref18: props.unit.id, combat18: props.unit.combat ? '1' : '0', ...extra,
})
const setHealth = value => props.dispatch('healthChange', { id: props.unit.id, combat: props.unit.combat, value })

function valueAt(event) {
  const rect = bar.value.getBoundingClientRect()
  const max = props.unit.maxHP
  return Math.max(0, Math.min(max, Math.round((event.clientX - rect.left) / rect.width * max)))
}
function startDrag(event) {
  if (event.button !== 0) return
  event.preventDefault()
  bar.value.setPointerCapture(event.pointerId)
  dragValue.value = valueAt(event)
}
function moveDrag(event) {
  if (dragValue.value !== null) dragValue.value = valueAt(event)
}
function endDrag(event) {
  if (dragValue.value === null) return
  const value = valueAt(event)
  dragValue.value = null
  setHealth(value)
}
function cancelDrag() {
  dragValue.value = null
}
function onKey(event) {
  const { maxHP, hp } = props.unit
  const targets = { Home: 0, End: maxHP, ArrowRight: hp + 1, ArrowLeft: hp - 1 }
  if (!(event.key in targets)) return
  event.preventDefault()
  setHealth(targets[event.key])
}
</script>

<template>
  <div class="hpwrap18">
    <div class="inline wrapline">
      <b>{{ unit.name }}</b>
      <span class="small">AC {{ unit.ac ?? '—' }}</span>
      <span v-if="unit.kind === 'PC'" class="small">PC · optional tracking</span>
    </div>
    <div
      v-if="unit.known"
      ref="bar"
      class="hpbar18"
      :class="{ drag18: dragValue !== null }"
      title="Drag down to apply damage (temporary HP first); drag up to heal. HP / AC is a direct correction."
      role="slider"
      tabindex="0"
      :aria-label="`${unit.name} hit points`"
      aria-valuemin="0"
      :aria-valuemax="unit.maxHP"
      :aria-valuenow="shownHp"
      @pointerdown="startDrag"
      @pointermove="moveDrag"
      @pointerup="endDrag"
      @pointercancel="cancelDrag"
      @keydown="onKey"
    >
      <div class="hpfill18" :style="{ width: fillWidth, background: fillColour }"></div>
      <span>{{ shownHp }} / {{ unit.maxHP }} HP</span>
    </div>
    <p v-else class="small">HP not recorded. <button type="button" class="ghost" @click="runTool('hpSetup')">Set HP</button></p>
    <div class="inline wrapline">
      <template v-if="unit.known">
        <button type="button" class="ghost" @click="runTool('hpDelta', { value18: '-1' })">−1</button>
        <button type="button" class="ghost" @click="runTool('hpDelta', { value18: '1' })">+1</button>
      </template>
      <button type="button" class="ghost" @click="runTool('hpSetup')">HP / AC</button>
      <button type="button" class="ghost" @click="runTool('temp')">Temp HP {{ unit.temp }}</button>
      <button type="button" class="ghost" @click="runTool('concentrate')">{{ unit.concentration ? 'Concentration: ON' : 'Concentration' }}</button>
      <button type="button" class="ghost" @click="runTool('conditions')">Conditions</button>
    </div>
    <ConditionCards v-if="unit.conditionCards" :cards="unit.conditionCards" />
    <p v-if="unit.hp === 0" class="small">0 HP · DM determines the outcome.</p>
    <div v-if="unit.kind === 'PC' && unit.hp === 0" class="inline wrapline">
      <span class="small">Death saves: {{ unit.deathSuccess }} success · {{ unit.deathFailure }} failure</span>
      <button type="button" class="ghost" @click="runTool('deathSave', { value18: 'deathSuccess' })">Success</button>
      <button type="button" class="ghost" @click="runTool('deathSave', { value18: 'deathFailure' })">Failure</button>
      <button type="button" class="ghost" @click="runTool('deathReset')">Reset</button>
    </div>
    <button type="button" class="ghost" @click="runTool('damage')">Damage / Heal</button>
    <div v-if="unit.temp" class="shield23">◈ Temporary HP <b>{{ unit.temp }}</b> · absorbs damage first</div>
    <TurnResources v-if="unit.economy" :model="unit.economy" />
    <SpellResources v-if="unit.magic" :model="unit.magic" />
  </div>
</template>
