<script setup>
// The campaign search the DM uses while preparing a session (moved from the engine's `search7` in step 5, with the
// same text). It lists the campaign's material, links a resource to the session, or opens it in the engine's editor.
// The engine collects what it lists when it opens it (DialogHost.vue shows it); linking and opening go back to the
// engine through named entry points.
//
// Kept as it was (reported as a bug): "In this session" and the "· In session" label use what was linked when the
// search opened. The "+ Use" buttons follow what is linked since.
import { computed, onMounted, ref, shallowRef } from 'vue'
import { mdiChevronDown } from '@mdi/js'
import { VBtn } from 'vuetify/components/VBtn'
import { VCheckbox } from 'vuetify/components/VCheckbox'
import { VSelect } from 'vuetify/components/VSelect'
import { VTextField } from 'vuetify/components/VTextField'
import { rankResources } from '../domain/campaignSearch.js'
import { engineEntry } from '../legacy/engineEntries.js'

const props = defineProps({
  /** What can be found: { id, name, type, notes, kind }, as the engine collects it. */
  rows: { type: Array, required: true },
  /** The kinds the type list offers: { value, title }. */
  kinds: { type: Array, required: true },
  /** The ids linked to the session when the search opened. */
  inSession: { type: Set, required: true },
})
const emit = defineEmits(['close'])

const limit = 80
const types = [{ value: 'all', title: 'All types' }, ...props.kinds]
const query = ref('')
const kind = ref('all')
const onlySession = ref(false)
const linked = shallowRef(props.inSession)
const queryField = ref(null)
let changed = false

const found = computed(() =>
  rankResources(props.rows, query.value, kind.value, onlySession.value ? props.inSession : null),
)
const shown = computed(() => found.value.slice(0, limit))

function use(id) {
  const now = engineEntry('linkFromSearch')(id)
  if (!now) return
  linked.value = now
  changed = true
}

function open(id) {
  emit('close', () => engineEntry('openFromSearch')(id, changed))
}

function openFirst(event) {
  if (!shown.value.length) return
  event.preventDefault()
  open(shown.value[0].id)
}

onMounted(() => queryField.value.focus())

defineExpose({ closed: () => engineEntry('searchClosed')(changed) })
</script>

<template>
  <div class="campaign-search">
    <h2 id="campaignSearchTitle">Campaign search</h2>
    <p>DM only · Find existing material by name, type or notes.</p>
    <VTextField
      id="query7"
      ref="queryField"
      class="campaign-search-query"
      v-model="query"
      label="Search campaign"
      placeholder="Name, type, notes…"
      persistent-placeholder
      autocomplete="off"
      variant="outlined"
      density="compact"
      hide-details
      @keydown.enter="openFirst"
    />
    <div class="inline wrapline searchfilters8">
      <VSelect
        id="kind8"
        v-model="kind"
        class="campaign-search-type"
        label="Type"
        :items="types"
        :menu-icon="mdiChevronDown"
        :menu-props="{ id: 'kind8Menu' }"
        variant="outlined"
        density="compact"
        color="primary"
        hide-details
      />
      <VCheckbox
        id="only8"
        v-model="onlySession"
        label="In this session"
        color="primary"
        density="compact"
        hide-details
      />
    </div>
    <p id="count8" class="small" aria-live="polite">
      {{ found.length }} matching resource(s){{ found.length > limit ? ' · first 80 shown; refine search' : '' }}
    </p>
    <div id="results7" class="campaign-search-results">
      <div v-for="(row, index) in shown" :key="`${index}:${row.id}`" class="resrow4">
        <div>
          <b>{{ row.name }}</b>
          <p class="small">{{ row.type }}{{ inSession.has(row.id) ? ' · In session' : '' }}</p>
        </div>
        <div class="searchrow10">
          <VBtn :ripple="false" @click="open(row.id)">Open</VBtn>
          <VBtn :ripple="false" :disabled="linked.has(row.id)" @click="use(row.id)">
            {{ linked.has(row.id) ? 'In session' : '+ Use' }}
          </VBtn>
        </div>
      </div>
      <p v-if="!shown.length">No matching resources. Try another term or clear filters.</p>
    </div>
    <div class="actions">
      <VBtn :ripple="false" @click="emit('close')">Close</VBtn>
    </div>
  </div>
</template>

<style scoped>
/* Room for the field's label, which sits on its outline. */
.campaign-search-query {
  margin-top: 8px;
}
/* Narrower on a narrow screen, so that the checkbox stays beside it. */
.campaign-search-type {
  flex: 1 1 140px;
  max-width: 220px;
}
.campaign-search-results {
  max-height: 50vh;
  overflow: auto;
}
/* The legacy `.dialog input` rules would draw a second box inside the Vuetify fields. */
.campaign-search :deep(.v-field input) {
  background: transparent;
  border: 0;
  border-radius: 0;
}
</style>
