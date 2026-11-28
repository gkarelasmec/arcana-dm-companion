<script setup>
// Main work area of the live game screen. Picks the section page to show.
// model: { section: 'scene' | 'party' | 'journal' | 'combat' | 'rules' | 'time' | 'reference', page }
// The Interactive Tabletop section is canvas based and is still rendered by the engine.
import CombatSection from './CombatSection.vue'
import JournalSection from './JournalSection.vue'
import PartySection from './PartySection.vue'
import ReferenceSection from './ReferenceSection.vue'
import RulesSection from './RulesSection.vue'
import SceneSection from './SceneSection.vue'
import TimeSection from './TimeSection.vue'

defineProps({
  model: { type: Object, required: true },
  dispatch: { type: Function, required: true },
})

const sections = {
  scene: SceneSection,
  party: PartySection,
  journal: JournalSection,
  combat: CombatSection,
  rules: RulesSection,
  time: TimeSection,
  reference: ReferenceSection,
}
</script>

<template>
  <component :is="sections[model.section]" :page="model.page" :dispatch="dispatch" />
</template>
