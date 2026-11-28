<script setup>
// "Combat Manager": start a combat, or run the active one (turn order, initiative, hit points).
// page: { active: false, encounters: [<card>] }
//   or  { active: true, ended, paused, tracker: <TurnTracker model>, combatantCount,
//         units: [{ id, name, initiative, turn, defeated, hp: <HitPointPanel unit>, reference: <card> | null }] }
import HitPointPanel from './HitPointPanel.vue'
import ResourceCard from './ResourceCard.vue'
import ResourceDetails from './ResourceDetails.vue'
import TurnTracker from '../TurnTracker.vue'

const props = defineProps({
  page: { type: Object, required: true },
  dispatch: { type: Function, required: true },
})

const runTool = (tool18, ref18 = '') => props.dispatch('tool', { tool18, ref18 })
const setInitiative = (unit, event) => props.dispatch('setInitiative', { id: unit.id, value: event.target.value })
</script>

<template>
  <h2>Combat Manager</h2>

  <template v-if="!page.active">
    <p>Use physical dice. Start with a prepared encounter or an improvised encounter.</p>
    <button type="button" class="ghost" @click="runTool('combatStart')">Start improvised combat</button>
    <ResourceCard v-for="card in page.encounters" :key="card.id" :card="card" :dispatch="dispatch" />
  </template>

  <template v-else>
    <TurnTracker :model="page.tracker" />
    <div class="roster21 inline wrapline">
      <button type="button" class="ghost" :disabled="page.ended" @click="runTool('addHero21')">+ Add hero</button>
      <button type="button" class="ghost" :disabled="page.ended" @click="runTool('addEnemy21')">+ Add enemy</button>
      <button type="button" class="ghost" :disabled="!page.ended" @click="runTool('combatStart')">New combat</button>
      <span class="small">{{ page.units.length }} combatants · Physical initiative rolls</span>
    </div>
    <section v-for="unit in page.units" :key="unit.id" class="sectionpanel" :class="{ turn18: unit.turn }">
      <div class="inline wrapline">
        <label>Initiative
          <input
            class="tiny18"
            type="number"
            :value="unit.initiative ?? ''"
            :aria-label="`${unit.name} initiative`"
            :disabled="page.ended"
            @change="setInitiative(unit, $event)"
          >
        </label>
        <button type="button" class="ghost" :disabled="page.ended || page.paused || unit.defeated" @click="runTool('setTurn', unit.id)">Current turn</button>
        <button type="button" class="ghost" :disabled="page.ended" @click="runTool('defeat', unit.id)">{{ unit.defeated ? 'Restore active' : 'Mark defeated' }}</button>
        <button type="button" class="ghost" :disabled="page.ended" @click="runTool('removeUnit21', unit.id)">− Remove</button>
        <span v-if="unit.defeated" class="pill">Defeated</span>
      </div>
      <HitPointPanel :unit="unit.hp" :dispatch="dispatch" />
      <details v-if="unit.reference">
        <summary>Stat block / prepared reference</summary>
        <ResourceDetails :card="unit.reference" :dispatch="dispatch" details-only />
      </details>
    </section>
    <p v-if="!page.units.length">No combatants. Add a hero or enemy above.</p>
  </template>
</template>
