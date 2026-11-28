<script setup>
// "Rules Reference": searchable offline rules cards, prepared references, sheets and DM rulings.
// page: { edition, modern, attribution, houseRules,
//         rules: [{ name, text, pinned, open, searchText }],
//         prepared: [{ title, searchText, card }],
//         sheets: [{ name, files: [{ id, name }], searchText }],
//         rulings: [{ title, kind, text, searchText }] }
import { computed, ref } from 'vue'
import FileButtons from './FileButtons.vue'
import ResourceDetails from './ResourceDetails.vue'
import { matchesSearch } from '../../domain/textSearch.js'

const props = defineProps({
  page: { type: Object, required: true },
  dispatch: { type: Function, required: true },
})

const query = ref('')
const damageReceived = ref(0)
// Concentration saves: DC is half the damage, between 10 and 30.
const concentrationDc = computed(() => Math.min(30, Math.max(10, Math.floor((Number(damageReceived.value) || 0) / 2))))
const visible = searchText => matchesSearch(searchText, query.value)
const runTool = (tool18, ref18 = '') => props.dispatch('tool', { tool18, ref18 })
</script>

<template>
  <h2>Rules Reference</h2>
  <p class="small">{{ page.edition }} · Offline quick reference. DM decides outcomes.</p>
  <input v-model="query" type="search" placeholder="Search rules, spells, creatures or notes…" style="width: 100%">
  <div>
    <details v-for="rule in page.rules" :key="rule.name" class="refcard13 rule18" :hidden="!visible(rule.searchText)" :open="rule.open">
      <summary>{{ rule.name }} · SRD 5.2.1</summary>
      <p>{{ rule.text }}</p>
      <button type="button" class="ghost" @click="runTool('pin', rule.name)">{{ rule.pinned ? 'Unpin' : 'Pin' }}</button>
    </details>
    <details v-for="item in page.prepared" :key="item.card.id" class="refcard13 rule18" :hidden="!visible(item.searchText)">
      <summary>{{ item.title }} · Prepared</summary>
      <ResourceDetails :card="item.card" :dispatch="dispatch" details-only />
    </details>
    <details v-for="sheet in page.sheets" :key="sheet.name" class="refcard13 rule18" :hidden="!visible(sheet.searchText)">
      <summary>{{ sheet.name }} · Character sheet</summary>
      <FileButtons :files="sheet.files" :dispatch="dispatch" />
    </details>
    <details v-for="(ruling, index) in page.rulings" :key="'r' + index" class="refcard13 rule18" :hidden="!visible(ruling.searchText)">
      <summary>{{ ruling.title }} · {{ ruling.kind }}</summary>
      <p class="preserve13">{{ ruling.text }}</p>
    </details>
  </div>

  <section class="sectionpanel">
    <h3>House rules &amp; rulings</h3>
    <p class="preserve13">{{ page.houseRules }}</p>
    <button type="button" class="ghost" @click="runTool('ruling')">Add ruling / personal reference</button>
  </section>

  <template v-if="page.modern">
    <section class="sectionpanel">
      <h3>Concentration check</h3>
      <label>Damage received <input v-model="damageReceived" type="number" min="0" value="0"></label>
      <p>DC <b>{{ concentrationDc }}</b></p>
      <button type="button" class="ghost" @click="runTool('check', 'Success')">Success</button>
      <button type="button" class="ghost" @click="runTool('check', 'Failure')">Failure</button>
      <p class="small">Optional record. No digital dice.</p>
    </section>
    <p class="small">{{ page.attribution }} · Summarized quick reference, not the complete rules.</p>
  </template>
  <p v-else class="small">2024-specific quick cards are hidden for other editions. Use your prepared reference files and rulings.</p>
</template>
