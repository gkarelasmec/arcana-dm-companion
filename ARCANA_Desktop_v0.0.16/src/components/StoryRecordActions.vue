<script setup>
import { ref } from 'vue'
import { VBtn } from 'vuetify/components/VBtn'
import { VCheckbox } from 'vuetify/components/VCheckbox'
import { VTextField } from 'vuetify/components/VTextField'

const props = defineProps({ model: Object, dispatch: Function })
const pending = ref(false)
const confirming = ref(false)
const text = ref('')
const error = ref('')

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
    <VBtn variant="text" :disabled="pending" @click="update(model.archived ? 'restore' : 'archive')">{{ model.archived ? 'Restore' : 'Archive' }}</VBtn>
    <VBtn variant="text" :disabled="pending || model.first" @click="update('earlier')">Move earlier</VBtn>
    <VBtn variant="text" :disabled="pending || model.last" @click="update('later')">Move later</VBtn>
    <VBtn v-if="model.archived && !confirming" variant="text" :disabled="pending" @click="confirming = true">Delete</VBtn>
    <template v-if="confirming">
      <VBtn variant="outlined" :disabled="pending" @click="update('delete')">Confirm permanent deletion</VBtn>
      <VBtn variant="text" @click="confirming = false">Cancel</VBtn>
    </template>
  </div>
  <section v-if="model.listLabel && !model.archived">
    <h4>{{ model.listLabel }}</h4>
    <VCheckbox v-for="item in model.items" :key="item.id" :model-value="item.done" :label="item.title" :disabled="pending"
      hide-details @update:model-value="update('toggleItem', { id: item.id, done: $event })" />
    <form @submit.prevent="update('addItem', text)">
      <VTextField v-model="text" :label="'Add to ' + model.listLabel" :disabled="pending" />
      <VBtn type="submit" variant="outlined" :disabled="pending || !text.trim()">Add</VBtn>
    </form>
  </section>
  <p v-if="error" role="alert">{{ error }}</p>
</template>
