<script setup>
import { ref } from 'vue'
import { mdiMenuDown } from '@mdi/js'
import { VAutocomplete } from 'vuetify/components/VAutocomplete'
import { VBtn } from 'vuetify/components/VBtn'
import { VCheckbox } from 'vuetify/components/VCheckbox'
import { VTextField } from 'vuetify/components/VTextField'

const props = defineProps({ model: Object, dispatch: Function })
const pending = ref(false)
const confirming = ref(false)
const text = ref('')
const error = ref('')
const editingItem = ref(null)
const itemTitle = ref('')
const removingItem = ref(null)
const arcLinks = ref([...props.model.arcLinks || []])
const npc = ref(props.model.npcId)
const knowledge = ref(props.model.knowledgeId)

async function update(operation, value) {
  if (pending.value) return
  pending.value = true
  error.value = ''
  try {
    if (!await props.dispatch('storyRecord', props.model.sessionId, { kind: props.model.kind, id: props.model.id, operation, value })) {
      error.value = 'The change could not be saved. Referenced records can remain archived.'
    }
  } catch {
    error.value = 'The change could not be saved.'
  } finally {
    pending.value = false
  }
}
</script>

<template>
  <div class="actions">
    <VBtn size="small" variant="tonal" color="grey-lighten-1" :disabled="pending" @click="update(model.archived ? 'restore' : 'archive')">{{ model.archived ? 'Restore' : 'Archive' }}</VBtn>
    <VBtn variant="text" :disabled="pending || model.first" @click="update('earlier')">Move earlier</VBtn>
    <VBtn variant="text" :disabled="pending || model.last" @click="update('later')">Move later</VBtn>
    <VBtn v-if="model.archived && !confirming" size="small" variant="tonal" color="#bd777b" :disabled="pending" @click="confirming = true">Delete</VBtn>
    <template v-if="confirming">
      <VBtn size="small" variant="tonal" color="#bd777b" :disabled="pending" @click="update('delete')">Confirm permanent deletion</VBtn>
      <VBtn variant="text" @click="confirming = false">Cancel</VBtn>
    </template>
  </div>
  <details v-if="['antagonists', 'arcs', 'secretEntries'].includes(model.kind)" class="story-record-links">
    <summary>Optional resource connections</summary>
    <section v-if="model.kind === 'antagonists'">
      <VBtn variant="text" :disabled="pending" @click="update('duplicate')">Duplicate dossier</VBtn>
      <VAutocomplete v-model="npc" :items="model.npcChoices" item-title="label" item-value="id"
        :menu-icon="mdiMenuDown" variant="outlined" density="compact" label="Existing campaign NPC (optional)" :disabled="pending" clearable />
      <VBtn variant="tonal" color="primary" :disabled="pending || npc === model.npcId"
        @click="update('linkNpc', npc)">Save NPC link</VBtn>
    </section>
    <section v-if="model.kind === 'arcs'">
      <VAutocomplete v-model="arcLinks" :items="model.arcResources" item-title="label" item-value="id"
        :menu-icon="mdiMenuDown" variant="outlined" density="compact" label="Existing arc resources (optional)" multiple :disabled="pending" />
      <VBtn variant="tonal" color="primary" :disabled="pending" @click="update('linkArcResources', arcLinks)">Save arc links</VBtn>
    </section>
    <section v-if="model.kind === 'secretEntries'">
      <VAutocomplete v-model="knowledge" :items="model.knowledgeChoices" item-title="label" item-value="id"
        :menu-icon="mdiMenuDown" variant="outlined" density="compact" label="Existing Knowledge Matrix entry (optional)" :disabled="pending" clearable />
      <VBtn variant="tonal" color="primary" :disabled="pending || knowledge === model.knowledgeId"
        @click="update('linkKnowledge', knowledge)">Save knowledge link</VBtn>
    </section>
  </details>
  <section v-if="model.listLabel && !model.archived" class="story-record-checklist">
    <h4>{{ model.listLabel }}</h4>
    <div v-for="item in model.items" :key="item.id">
    <VCheckbox color="primary" :model-value="item.done" :label="item.title" :disabled="pending"
      hide-details @update:model-value="update('toggleItem', { id: item.id, done: $event })" />
      <form v-if="editingItem === item.id" @submit.prevent="update('renameItem', { id: item.id, title: itemTitle })">
        <VTextField v-model="itemTitle" label="Title" :disabled="pending" />
        <VBtn type="submit" :disabled="pending || !itemTitle.trim()">Save title</VBtn>
        <VBtn variant="text" @click="editingItem = null">Cancel</VBtn>
      </form>
      <VBtn v-else variant="text" :disabled="pending" :aria-label="'Rename ' + item.title"
        @click="editingItem = item.id; itemTitle = item.title; removingItem = null">Rename</VBtn>
      <template v-if="removingItem === item.id">
        <VBtn variant="outlined" :disabled="pending" @click="update('deleteItem', { id: item.id })">Confirm removal</VBtn>
        <VBtn variant="text" @click="removingItem = null">Cancel</VBtn>
      </template>
      <VBtn v-else variant="text" :disabled="pending" :aria-label="'Remove ' + item.title" @click="removingItem = item.id; editingItem = null">Remove</VBtn>
    </div>
    <form @submit.prevent="update('addItem', text)">
      <VTextField v-model="text" :label="'Add to ' + model.listLabel" :disabled="pending" />
      <VBtn type="submit" variant="outlined" :disabled="pending || !text.trim()">Add</VBtn>
    </form>
  </section>
  <p v-if="error" role="alert">{{ error }}</p>
</template>

<style scoped>
.story-record-links {
  margin-block: 8px;
}

.story-record-links > summary {
  cursor: pointer;
  padding-block: 4px;
}

.story-record-links > section,
.story-record-checklist {
  margin-top: 8px;
}

.story-record-links :deep(.v-field) {
  background: var(--input10);
}
</style>
