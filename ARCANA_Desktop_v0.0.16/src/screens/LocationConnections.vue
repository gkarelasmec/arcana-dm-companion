<script setup>
import { computed, ref } from 'vue'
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
      terms.every(term => props.model.normalize([row.location, row.resource, row.type].join(' ')).includes(term)))
})
</script>

<template>
  <section class="sectionpanel">
    <h2>Location Connections</h2>
    <VTextField v-model="query" label="Search location, resource or type" density="compact" />
    <VAutocomplete v-model="location" :items="model.locations" item-title="label" item-value="id"
      label="Filter by location" density="compact" clearable />
    <VCheckbox v-if="location" v-model="includeChildren" label="Include sublocations" density="compact" />
    <VAutocomplete v-model="entity" :items="model.resources" item-title="label" item-value="id"
      label="Focus on a resource" density="compact" clearable />
    <ul v-if="rows.length">
      <li v-for="row in rows" :key="JSON.stringify([row.locationId, row.resourceId])">
        {{ row.resource }} <span v-if="row.type">({{ row.type }})</span> &middot; {{ row.location }}
      </li>
    </ul>
    <p v-else>No matching location connections.</p>
  </section>
</template>
