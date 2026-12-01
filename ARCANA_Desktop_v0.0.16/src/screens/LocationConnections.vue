<script setup>
import { computed, ref } from 'vue'
import { VBtn } from 'vuetify/components/VBtn'
import { VAutocomplete } from 'vuetify/components/VAutocomplete'
import { VCheckbox } from 'vuetify/components/VCheckbox'
import { VTextField } from 'vuetify/components/VTextField'
import { locationConnectionRows } from '../composables/campaignLocations.js'

const props = defineProps({ model: Object })
const location = ref(null)
const query = ref('')
const includeChildren = ref(true)
const entity = ref(null)
const rows = computed(() => {
  const terms = props.model.normalize(query.value).split(/\s+/)
  return locationConnectionRows(props.model.locations, props.model.resources, location.value, includeChildren.value)
    .filter(row => (!entity.value || row.resourceId === entity.value) &&
      terms.every(term => props.model.normalize([row.location, row.resource, row.type, row.role].join(' ')).includes(term)))
})
const groups = computed(() => {
  const grouped = new Map()
  for (const row of rows.value) {
    if (!grouped.has(row.locationId)) grouped.set(row.locationId, { id: row.locationId, label: row.location, rows: [] })
    grouped.get(row.locationId).rows.push(row)
  }
  return [...grouped.values()]
})
const filtered = computed(() => Boolean(query.value.trim() || location.value || entity.value || !includeChildren.value))

function resetFilters() {
  query.value = ''
  location.value = null
  entity.value = null
  includeChildren.value = true
}
</script>

<template>
  <section class="sectionpanel">
    <h2>Location Connections</h2>
    <VTextField v-model="query" label="Search location, resource, type or role" density="compact" />
    <VAutocomplete v-model="location" :items="model.locations" item-title="label" item-value="id"
      label="Filter by location" density="compact" clearable />
    <VCheckbox color="primary" v-if="location" v-model="includeChildren" label="Include sublocations" density="compact" />
    <VAutocomplete v-model="entity" :items="model.resources" item-title="label" item-value="id"
      label="Focus on a resource" density="compact" clearable />
    <VBtn v-if="filtered" size="small" variant="tonal" color="grey-lighten-1" @click="resetFilters">Clear filters</VBtn>
    <div v-if="groups.length" class="location-connection-results">
      <section v-for="group in groups" :key="group.id">
        <h3>{{ group.label }}</h3>
        <ul>
          <li v-for="row in group.rows" :key="row.resourceId">
            {{ row.resource }} <small v-if="row.type">&middot; {{ row.type }}</small> <small v-if="row.role">&middot; {{ row.role }}</small>
          </li>
        </ul>
      </section>
    </div>
    <p v-else>No matching location connections.</p>
  </section>
</template>

<style scoped>
.location-connection-results { display: grid; gap: 12px; margin-block: 12px; }
.location-connection-results ul { padding-inline-start: 20px; }
</style>
