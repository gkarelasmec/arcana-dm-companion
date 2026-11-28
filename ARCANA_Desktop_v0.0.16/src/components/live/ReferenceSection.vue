<script setup>
// Read-only reference list for NPCs, locations, encounters, quests, secrets, loot and media.
// page: { title, query, presets: [{ id, name }], results: [<card>] }
import ResourceCard from './ResourceCard.vue'

defineProps({
  page: { type: Object, required: true },
  dispatch: { type: Function, required: true },
})
</script>

<template>
  <section v-if="page.presets.length" class="sectionpanel">
    <h3>Prepared audio presets</h3>
    <button
      v-for="preset in page.presets"
      :key="preset.id"
      type="button"
      class="ghost"
      @click="dispatch('tool', { tool18: 'preset', ref18: preset.id })"
    >{{ preset.name }}</button>
    <p class="small">One Music and one Ambience layer. For larger presets, only the first matching layer of each type plays; sound effects remain manual.</p>
  </section>

  <h2>{{ page.title }}</h2>
  <p class="small">Prepared resources · read-only reference</p>
  <input
    id="liveSearch13"
    class="search"
    aria-label="Search references"
    placeholder="Find in this section…"
    :value="page.query"
    @input="dispatch('setQuery', $event.target.value)"
  >
  <div id="results13">
    <ResourceCard v-for="card in page.results" :key="card.id" :card="card" :dispatch="dispatch" />
    <p v-if="!page.results.length" class="small">No matching prepared resources.</p>
  </div>
</template>
