<script setup>
import { computed, ref } from 'vue'
import { mdiDotsVertical } from '@mdi/js'
import { VList, VListItem } from 'vuetify/components/VList'
import { VMenu } from 'vuetify/components/VMenu'
import { VBtn } from 'vuetify/components/VBtn'
import { VCheckbox } from 'vuetify/components/VCheckbox'
import { VTextField } from 'vuetify/components/VTextField'

const props = defineProps({ model: { type: Object, required: true } })
// Attendance remains a local draft until the existing owner confirms a durable save.
const currentRosterIds = new Set(props.model.roster.map(pc => pc.id))
const currentAttendance = ids => [...new Set(ids.filter(id => currentRosterIds.has(id)))]
const present = ref(currentAttendance(props.model.present))
const confirmedPresent = ref([...present.value])
const confirmed = ref(props.model.confirmed)
const attendanceChanged = computed(() => {
  const selected = new Set(present.value)
  return selected.size !== confirmedPresent.value.length || confirmedPresent.value.some(id => !selected.has(id))
})
const attendanceMessage = computed(() => confirmed.value
  ? attendanceChanged.value
    ? 'Attendance changes are not confirmed. Confirm attendance to save.'
    : 'Attendance confirmed.'
  : 'Attendance has not been confirmed.')
const tasks = ref(props.model.tasks)
const showCompleted = ref(false)
const completedCount = computed(() => tasks.value.filter(task => task.status === 'Completed').length)
const visibleTasks = computed(() => tasks.value.filter(task => showCompleted.value || task.status !== 'Completed'))
const decisions = ref(props.model.decisions)
const decision = ref('')
const title = ref('')
const discussion = ref(props.model.discussion)
const discussionCategories = [
  ['Campaign & World', ['Campaign introduction', 'World & setting presentation', 'Theme & tone discussion']],
  ['Rules & Configuration', ['Ruleset & allowed sources', 'House rules agreed']],
  ['Characters & Party', ['Character introductions', 'Character sheets reviewed', 'Backstories discussed', 'Party connections established', 'Starting equipment confirmed']],
  ['Safety & Logistics', ['Player expectations discussed', 'Content boundaries established', 'Safety tools explained', 'Session schedule agreed']],
  ['Opening & Preparation', ['Campaign premise introduced', 'Party motivation established', 'Opening scenario discussed', 'Session 1 preparation']],
]
const discussionGroups = computed(() => {
  const known = new Set(discussionCategories.flatMap(([, titles]) => titles))
  const groups = discussionCategories.map(([label, titles]) => ({
    label, topics: discussion.value.filter(topic => titles.includes(topic.title)),
  }))
  groups.push({ label: 'Custom topics', topics: discussion.value.filter(topic => !known.has(topic.title)) })
  return groups.filter(group => group.topics.length)
})
const taskDraft = ref(null)
const deleteId = ref(null)
const pending = ref(false)
const error = ref('')
const attendanceError = ref('')

async function applyLogistics() {
  if (pending.value) return
  pending.value = true
  attendanceError.value = ''
  try {
    if (!await props.model.applyLogistics()) throw Error('Save failed')
  } catch {
    attendanceError.value = 'Planned logistics could not be applied. Try again.'
  } finally {
    pending.value = false
  }
}

async function run(action, payload) {
  if (pending.value) return
  pending.value = true
  const failure = action === 'attendance' ? attendanceError : error
  failure.value = ''
  try {
    const updated = await props.model.update(action, payload)
    if (!updated) throw Error('Save failed')
    tasks.value = updated.tasks
    discussion.value = updated.discussion
    if (action === 'editTask') taskDraft.value = null
    if (action === 'deleteTask') deleteId.value = null
    decisions.value = updated.decisions
    if (action === 'addDecision') decision.value = ''
    if (action === 'attendance') confirmedPresent.value = currentAttendance(payload)
    confirmed.value = updated.confirmed
    if (action === 'addTask') title.value = ''
  } catch {
    failure.value = action === 'attendance' ? 'Attendance could not be saved. Confirm attendance to try again.' : 'The change could not be saved. Try again.'
  } finally {
    pending.value = false
  }
}
</script>

<template>
  <slot />
  <section class="sectionpanel" aria-labelledby="journal-attendance-title">
    <h2 id="journal-attendance-title">Attendance</h2>
    <p role="status" aria-live="polite">{{ attendanceMessage }}</p>
    <p v-if="!confirmed && attendanceChanged" class="journal-attendance-hint">Selection is not saved until you confirm attendance.</p>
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
    <VBtn variant="text" :disabled="pending || !model.roster.length" @click="present = model.roster.map(pc => pc.id)">Mark all present</VBtn>
    <VBtn variant="outlined" :disabled="pending" @click="run('attendance', present)">Confirm attendance</VBtn>
    <p v-if="attendanceError" role="alert">{{ attendanceError }}</p>
  </section>
  <section class="sectionpanel">
    <h2>Before Session 1</h2>
    <VBtn v-if="completedCount" variant="text"
      :aria-expanded="showCompleted" @click="showCompleted = !showCompleted">
      {{ showCompleted ? 'Hide' : 'Show' }} completed tasks ({{ completedCount }})
    </VBtn>
    <div v-for="task in visibleTasks" :key="task.id">
      <div class="follow-up-row">
        <VCheckbox :label="task.title" :model-value="task.status === 'Completed'" :disabled="pending" hide-details
          @update:model-value="run('toggleTask', { id: task.id, done: $event })" />
        <VMenu location="bottom end">
          <template #activator="{ props: activator }">
            <VBtn v-bind="activator" :icon="mdiDotsVertical" variant="text" size="small"
              :aria-label="'Actions for ' + task.title" :disabled="pending" data-suppress-help />
          </template>
          <VList density="compact" role="menu" :aria-label="'Actions for ' + task.title">
            <VListItem role="menuitem" title="Edit task" @click="taskDraft = { ...task }; deleteId = null" />
            <VListItem role="menuitem" title="Delete task" @click="deleteId = task.id; taskDraft = null" />
          </VList>
        </VMenu>
      </div>
      <div v-if="deleteId === task.id" role="group" :aria-label="'Delete ' + task.title + '?'">
        <p>Delete {{ task.title }}?</p>
        <VBtn variant="outlined" color="error" :disabled="pending" @click="run('deleteTask', task)">Confirm deletion</VBtn>
        <VBtn variant="text" :disabled="pending" @click="deleteId = null">Cancel</VBtn>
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
        <VBtn variant="text" :disabled="pending" @click="taskDraft = null">Cancel</VBtn>
      </form>
    </div>
    <details>
      <summary>Add a follow-up task</summary>
      <form @submit.prevent="run('addTask', title)">
        <VTextField v-model="title" label="New optional task" :disabled="pending" />
        <VBtn type="submit" variant="outlined" :disabled="pending || !title.trim()">Add task</VBtn>
      </form>
    </details>
    <details>
      <summary>Discussion Guide</summary>
      <p>Mark topics as discussed after the conversation. Availability comes from existing preparation.</p>
      <p v-if="!discussionGroups.length" class="journal-attendance-hint">No discussion topics are currently included.</p>
      <div v-for="group in discussionGroups" :key="group.label" class="journal-discussion-group" role="group" :aria-label="group.label">
        <h3>{{ group.label }}</h3>
        <div v-for="topic in group.topics" :key="topic.title">
          <VCheckbox color="primary" density="compact" :label="topic.title" :model-value="topic.discussed" :disabled="pending" hide-details
            @update:model-value="run('discuss', { title: topic.title, done: $event })" />
          <small v-if="topic.available" class="journal-topic-availability">Related preparation available</small>
        </div>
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
.follow-up-row {
  display: flex;
  align-items: center;
  gap: 8px;
}
.follow-up-row :deep(.v-checkbox) {
  flex: 1;
  min-width: 0;
}
</style>
