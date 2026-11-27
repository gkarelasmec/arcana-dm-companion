<script setup>
import { mdiDownload, mdiOpenInNew } from '@mdi/js'
import sheets from '../../desktop/official-sheets.json'

defineProps({
  edition: { type: String, required: true },
  modern: Boolean,
  legacy: Boolean,
  hybrid: Boolean,
})
</script>

<template>
  <section class="kit11">
    <div class="eyebrow">Player Preparation Kit · Optional</div>
    <h3>Prepare your players</h3>
    <p class="small">Send the suggested sheet and Chronicle before Session Zero. Existing sheets are welcome; always review extracted fields.</p>
    <p><b>{{ edition }}</b></p>
    <div class="inline wrapline">
      <a v-if="modern || hybrid" :href="sheets.modern" target="_blank" rel="noopener noreferrer">
        Official 2024 sheet <svg viewBox="0 0 24 24" aria-hidden="true"><path :d="mdiOpenInNew" /></svg>
      </a>
      <a v-if="legacy || hybrid" :href="sheets.legacy" target="_blank" rel="noopener noreferrer">
        Official 2014 fillable sheet <svg viewBox="0 0 24 24" aria-hidden="true"><path :d="mdiOpenInNew" /></svg>
      </a>
      <a v-if="!modern && !legacy" :href="sheets.resources" target="_blank" rel="noopener noreferrer">
        Official sheet resources <svg viewBox="0 0 24 24" aria-hidden="true"><path :d="mdiOpenInNew" /></svg>
      </a>
      <button type="button" data-template11="character">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path :d="mdiDownload" /></svg> Character Chronicle (.docx)
      </button>
    </div>
    <p class="small">
      Official sheets open in your browser and require internet access. ARCANA templates are included offline.
      <template v-if="hybrid">Agree which sheet and ruleset the table will use.</template>
      <template v-else-if="!modern && !legacy">Choose an edition-appropriate sheet. Automatic extraction depends on the format.</template>
      <template v-else>Fill the sheet digitally where possible. Scanned PDFs may require manual entry.</template>
    </p>
  </section>
</template>

<style scoped>
svg {
  display: inline-block;
  width: 1em;
  height: 1em;
  vertical-align: -0.12em;
  fill: currentColor;
}
</style>
