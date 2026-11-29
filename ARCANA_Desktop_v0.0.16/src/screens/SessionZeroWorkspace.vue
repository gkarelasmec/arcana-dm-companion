<script setup>
import { ref } from 'vue'
import { VBtn } from 'vuetify/components/VBtn'
import { VCheckbox } from 'vuetify/components/VCheckbox'
import { VTextField } from 'vuetify/components/VTextField'

const props = defineProps({ model: { type: Object, required: true } })
const present = ref(props.model.present)
const confirmed = ref(props.model.confirmed)
const tasks = ref(props.model.tasks)
const title = ref('')
const pending = ref(false)
const error = ref('')

async function run(action, payload) {
  if (pending.value) return
  pending.value = true
  error.value = ''
  try {
    const updated = await props.model.update(action, payload)
    if (!updated) throw Error('Save failed')
    tasks.value = updated.tasks
    confirmed.value = updated.confirmed
    if (action === 'addTask') title.value = ''
  } catch {
    error.value = 'The change could not be saved. Try again.'
  } finally {
    pending.value = false
  }
}
</script>

<template>
  <section class="sectionpanel">
    <h2>Attendance</h2>
    <p>{{ confirmed ? 'Attendance confirmed.' : 'Attendance has not been confirmed.' }}</p>
    <VCheckbox v-for="pc in model.roster" :key="pc.id" v-model="present" :value="pc.id" :label="pc.label" :disabled="pending" hide-details />
    <VBtn variant="text" :disabled="pending || !model.roster.length" @click="present = model.roster.map(pc => pc.id)">Mark all present</VBtn>
    <VBtn variant="outlined" :disabled="pending" @click="run('attendance', present)">Confirm attendance</VBtn>
  </section>
  <slot />
  <section class="sectionpanel">
    <h2>Before Session 1</h2>
    <VCheckbox v-for="task in tasks" :key="task.id" :label="task.title" :model-value="task.status === 'Completed'"
      :disabled="pending" hide-details @update:model-value="run('toggleTask', { id: task.id, done: $event })" />
    <form @submit.prevent="run('addTask', title)">
      <VTextField v-model="title" label="New optional task" :disabled="pending" />
      <VBtn type="submit" variant="outlined" :disabled="pending || !title.trim()">Add task</VBtn>
    </form>
    <p v-if="error" role="alert">{{ error }}</p>
  </section>
</template>
