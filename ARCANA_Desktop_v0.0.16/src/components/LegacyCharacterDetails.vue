<script setup>
import { VExpansionPanel, VExpansionPanels, VExpansionPanelText, VExpansionPanelTitle } from 'vuetify/components/VExpansionPanel'

defineProps({ model: { type: Object, required: true } })
</script>

<template>
  <VExpansionPanels v-if="model.entries.length" variant="accordion">
    <VExpansionPanel>
      <VExpansionPanelTitle>Earlier dossier details (DM only)</VExpansionPanelTitle>
      <VExpansionPanelText>
        <dl class="earlier-details">
          <template v-for="entry in model.entries" :key="entry.key">
            <dt>{{ entry.label }}</dt>
            <dd>{{ entry.text }}</dd>
          </template>
        </dl>
      </VExpansionPanelText>
    </VExpansionPanel>
  </VExpansionPanels>
</template>

<style scoped>
.earlier-details dt {
  font-weight: 600;
}
.earlier-details dd {
  margin: 0 0 12px;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}
</style>
