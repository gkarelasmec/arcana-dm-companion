<script setup>
import { ref } from 'vue'
import { VBtn } from 'vuetify/components/VBtn'
import { VCheckbox } from 'vuetify/components/VCheckbox'
import { VTextField } from 'vuetify/components/VTextField'

const props = defineProps({ model: { type: Object, required: true } })
const present = ref(props.model.present)
const confirmed = ref(props.model.confirmed)
const tasks = ref(props.model.tasks)
const decisions = ref(props.model.decisions)
const decision = ref('')
const title = ref('')
const discussion = ref(props.model.discussion)
const taskDraft = ref(null)
const deleteId = ref(null)
const pending = ref(false)
const error = ref('')

async function applyLogistics() {
  if (pending.value) return
  pending.value = true
  error.value = ''
  try {
    if (!await props.model.applyLogistics()) throw Error('Save failed')
  } catch {
    error.value = 'Planned logistics could not be applied. Try again.'
  } finally {
    pending.value = false
  }
}

async function run(action, payload) {
  if (pending.value) return
  pending.value = true
  error.value = ''
  try {
    const updated = await props.model.update(action, payload)
    if (!updated) throw Error('Save failed')
    tasks.value = updated.tasks
    discussion.value = updated.discussion
    if (action === 'editTask') taskDraft.value = null
    if (action === 'deleteTask') deleteId.value = null
    decisions.value = updated.decisions
    if (action === 'addDecision') decision.value = ''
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
    <div class="journal-roster">
      <VCheckbox color="primary" density="compact" v-for="pc in model.roster" :key="pc.id" v-model="present" :value="pc.id" :label="pc.label" :disabled="pending" hide-details />
    </div>
    <details v-if="model.attendanceHistory.length">
      <summary>Previously recorded attendance</summary>
      <p>These records refer to characters outside the current roster.</p>
      <ul><li v-for="id in model.attendanceHistory" :key="id">{{ id }}</li></ul>
    </details>
    <details v-if="Object.values(model.logisticsSuggestions).some(Boolean)">
      <summary>Planned logistics</summary>
      <p v-if="model.logisticsSuggestions.time">Planned start: {{ model.logisticsSuggestions.time }}</p>
      <p v-if="model.logisticsSuggestions.duration">Planned duration: {{ model.logisticsSuggestions.duration }}</p>
      <p v-if="model.logisticsSuggestions.location">Planned location: {{ model.logisticsSuggestions.location }}</p>
      <VBtn v-if="model.canApplyLogistics" variant="outlined" :disabled="pending" @click="applyLogistics">
        Fill blank actual logistics
      </VBtn>
    </details>
    <div class="journal-actions">
      <VBtn variant="tonal" color="grey-lighten-1" :disabled="pending || !model.roster.length" @click="present = model.roster.map(pc => pc.id)">Mark all present</VBtn>
      <VBtn variant="flat" color="primary" :disabled="pending" @click="run('attendance', present)">Confirm attendance</VBtn>
    </div>
  </section>
  <slot />
  <section class="sectionpanel">
    <h2>Before Session 1</h2>
    <div v-for="task in tasks" :key="task.id" class="journal-task">
      <div class="journal-actions">
        <VCheckbox color="primary" density="compact" class="journal-task-label" :label="task.title" :model-value="task.status === 'Completed'" :disabled="pending" hide-details
          @update:model-value="run('toggleTask', { id: task.id, done: $event })" />
        <VBtn size="small" variant="tonal" color="grey-lighten-1" :disabled="pending" @click="taskDraft = { ...task }">Edit task</VBtn>
        <VBtn v-if="deleteId !== task.id" size="small" variant="tonal" color="#bd777b" :disabled="pending" @click="deleteId = task.id">Delete task</VBtn>
        <template v-else>
          <VBtn size="small" variant="tonal" color="#bd777b" :disabled="pending" @click="run('deleteTask', task)">Confirm deletion</VBtn>
          <VBtn variant="text" :disabled="pending" @click="deleteId = null">Cancel</VBtn>
        </template>
      </div>
      <form v-if="taskDraft?.id === task.id" @submit.prevent="run('editTask', taskDraft)">
        <VTextField v-model="taskDraft.title" label="Task title" :disabled="pending" />
        <details>
          <summary>Optional task details</summary>
          <VTextField v-model="taskDraft.owner" label="Assigned to" :disabled="pending" />
          <VTextField v-model="taskDraft.due" label="Due date" type="date" :disabled="pending" />
          <VTextField v-model="taskDraft.priority" label="Priority" :disabled="pending" />
          <p v-if="task.description">{{ task.description }}</p>
        </details>
        <VBtn type="submit" variant="outlined" :disabled="pending || !taskDraft.title.trim()">Save task</VBtn>
        <VBtn size="small" variant="tonal" color="grey-lighten-1" :disabled="pending" @click="taskDraft = null">Cancel</VBtn>
      </form>
    </div>
    <form class="journal-actions journal-add-task" @submit.prevent="run('addTask', title)">
      <VTextField id="journal-new-task" v-model="title" label="New optional task" :disabled="pending" variant="outlined" density="compact" hide-details />
      <VBtn type="submit" variant="tonal" color="primary" :disabled="pending || !title.trim()">Add task</VBtn>
    </form>
    <details>
      <summary>Discussion Guide</summary>
      <p>Mark topics as discussed after the conversation. Availability comes from existing preparation.</p>
      <div v-for="topic in discussion" :key="topic.title">
        <VCheckbox color="primary" density="compact" :label="topic.title" :model-value="topic.discussed" :disabled="pending" hide-details
          @update:model-value="run('discuss', { title: topic.title, done: $event })" />
        <small v-if="topic.available">Related preparation available</small>
      </div>
    </details>
    <details>
      <summary>Quick decision log</summary>
      <ul v-if="decisions.length"><li v-for="item in decisions" :key="item.id">{{ item.title }}</li></ul>
      <form @submit.prevent="run('addDecision', decision)">
        <VTextField v-model="decision" label="Confirmed decision (optional)" :disabled="pending" />
        <VBtn type="submit" variant="outlined" :disabled="pending || !decision.trim()">Record private decision</VBtn>
      </form>
    </details>
    <p v-if="error" role="alert">{{ error }}</p>
  </section>
</template>

<style scoped>
.journal-roster {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 12rem), 1fr));
  margin-block: 4px 8px;
}

.journal-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}

.journal-task {
  padding-block: 4px;
  border-bottom: 1px solid var(--line);
}

.journal-task-label,
.journal-add-task > :deep(.v-input) {
  flex: 1 1 12rem;
  min-width: 0;
}

.journal-add-task {
  margin-top: 12px;
}

.journal-support {
  display: grid;
  gap: 8px;
}
</style>
