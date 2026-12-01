<script setup>
import { computed, ref } from 'vue'
import ArcanaButton from '../components/ArcanaButton.vue'
import { mdiPlus, mdiClose } from '@mdi/js'
import AdvancementField from '../components/AdvancementField.vue'

const props = defineProps({ model: { type: Object, required: true } })
const sources = ref(props.model.sources.slice())
const pending = ref(false)
const error = ref('')
const options = computed(() =>
  [...new Set(props.model.groups.flatMap(group => group.values))].map(value => ({
    title: value,
    value,
    description: '',
  })),
)
const editionModel = computed(() => ({
  sessionId: props.model.sessionId,
  id: 'x-edition',
  path: 'edition',
  label: 'Ruleset',
  value: props.model.edition,
  options: props.model.editions,
}))
const sourceModel = computed(() => ({
  sessionId: props.model.sessionId,
  id: 'x-sources',
  path: 'sources',
  label: 'Allowed Rulebooks & Supplements',
  multiple: true,
  value: sources.value,
  options: options.value,
}))
async function saveSources(values) {
  if (pending.value) return false
  pending.value = true
  error.value = ''
  try {
    if (await props.model.saveSources(values)) {
      sources.value = values.slice()
      return true
    }
  } catch {
    // The existing engine owns persistence and restores rejected changes.
  } finally {
    pending.value = false
  }
  error.value = 'Could not save sources. Try again.'
  return false
}
function dispatch(action, sessionId, change) {
  if (action !== 'saveProjectedField' || sessionId !== props.model.sessionId) return false
  if (change.path === 'edition') return props.model.setEdition(change.value)
  if (change.path === 'sources') return saveSources(change.value)
  return false
}
function addGroup(group) {
  return saveSources([...new Set([...sources.value, ...group.values])])
}
</script>

<template>
  <div class="rules-configuration">
    <section class="sectionpanel">
      <h2>Game System &amp; Progression</h2>
      <div class="system-fields">
        <div>
          <label for="x-edition">Ruleset <span class="flag">*</span></label>
          <AdvancementField :model="editionModel" :dispatch="dispatch" />
        </div>
        <div v-html="model.levelHtml"></div>
        <div v-html="model.advancementHtml"></div>
      </div>
    </section>
    <section class="sectionpanel">
      <h2>Allowed Sources</h2>
      <label for="x-sources">Allowed Rulebooks &amp; Supplements <span class="optional">Optional</span></label>
      <AdvancementField :model="sourceModel" :dispatch="dispatch" />
      <p class="small source-count" aria-live="polite">
        {{ sources.length.toLocaleString() }} {{ sources.length === 1 ? 'source' : 'sources' }} selected
      </p>
      <p class="small">Presets add sources to your selection.</p>
      <div class="source-presets" aria-label="Source presets">
        <ArcanaButton
          kind="secondary"
          v-for="group in model.groups"
          :key="group.name"
          class="source-action"
          :prepend-icon="mdiPlus"
          :disabled="pending"
          @click="addGroup(group)"
          >{{ group.name }}</ArcanaButton
        >
      </div>
      <ArcanaButton
        kind="destructive"
        class="source-action clear-sources"
        :prepend-icon="mdiClose"
        :disabled="pending || !sources.length"
        @click="saveSources([])"
        >Clear All Sources</ArcanaButton
      >
      <p v-if="error" role="alert">{{ error }}</p>
    </section>
    <section class="sectionpanel">
      <h2>House Rules</h2>
      <div v-html="model.houseHtml"></div>
    </section>
  </div>
</template>

<style scoped>
.rules-configuration {
  display: grid;
  gap: 16px;
}
.rules-configuration .sectionpanel {
  margin: 0;
}
.rules-configuration h2 {
  margin-bottom: 12px;
}
.system-fields {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 300px), 1fr));
  gap: 16px;
}
.system-fields :deep(.fields) {
  display: block;
}
.source-count {
  margin-top: 8px;
}
.source-presets {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 8px;
}
.source-action {
  --v-theme-overlay-multiplier: 1;
}
.clear-sources {
  margin-top: 12px;
}
</style>
