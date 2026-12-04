<script setup>
import { computed, reactive, ref, watch } from 'vue'
import { VAutocomplete } from 'vuetify/components/VAutocomplete'
import { VBtn } from 'vuetify/components/VBtn'
import { VCheckbox } from 'vuetify/components/VCheckbox'
import { VTextField } from 'vuetify/components/VTextField'

const props = defineProps({ model: Object })
const filters = reactive({ ...props.model.value })
const emit = defineEmits(['dossiers'])
const matches = ref(null)
const hasFilters = computed(() => Boolean(filters.query?.trim()) ||
  ['type', 'status', 'visibility', 'location', 'arc', 'entityType', 'entity'].some(key => filters[key]))
watch(filters, value => {
  const rows = props.model.apply({ ...value })
  if (rows) {
    matches.value = rows.length
    emit('dossiers', rows)
  }
})
function reset() {
  for (const key of Object.keys(filters)) {
    if (key !== 'autoLayout') delete filters[key]
  }
}
</script>

<template>
  <details class="sectionpanel">
    <summary>Network filters</summary>
    <VCheckbox v-model="filters.autoLayout" label="Preview automatic layout" hide-details />
    <VAutocomplete v-for="[field, label] in [['type', 'Relationship type'], ['status', 'Relationship status'], ['visibility', 'Character visibility']]"
      :key="field" v-model="filters[field]" :items="model.edgeOptions[field]" :label="label" clearable />
    <VBtn variant="text" :disabled="!hasFilters" @click="reset">Clear filters</VBtn>
    <p v-if="hasFilters && matches !== null" class="small" role="status">
      {{ matches ? matches + (matches === 1 ? ' matching relationship' : ' matching relationships') : 'No relationships match the current filters.' }}
    </p>
    <VTextField v-model="filters.query" label="Search name or entity type" />
    <VAutocomplete v-model="filters.location" :items="model.locations" item-title="label" item-value="id"
      label="Location" clearable />
    <VCheckbox v-if="filters.location" v-model="filters.includeChildren" label="Include sublocations" />
    <VAutocomplete v-if="filters.location" v-model="filters.locationRole"
      :items="['Current Location', 'Residence', 'Origin', 'Affiliation']" label="Location relationship role" clearable />
    <VAutocomplete v-model="filters.arc" :items="model.arcs" item-title="label" item-value="id" label="Story arc" clearable />
    <VAutocomplete v-model="filters.entityType" :items="model.entityTypes" label="Entity type" clearable />
    <VAutocomplete v-model="filters.entity" :items="model.entities" item-title="name" item-value="id"
      label="Focus on an entity" clearable />
    <VCheckbox v-if="filters.entity" v-model="filters.secondDegree" label="Include second-degree connections" />
  </details>
</template>
