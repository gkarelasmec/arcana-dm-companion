<script setup>
import { computed, ref } from 'vue'
import ArcanaButton from '../components/ArcanaButton.vue'
import { displayScheduleValue } from '../composables/scheduleValues.js'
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
const showCompleted = ref(true)
const completedTaskCount = computed(() => tasks.value.filter(task => task.status === 'Completed').length)
const visibleTasks = computed(() => showCompleted.value ? tasks.value : tasks.value.filter(task => task.status !== 'Completed'))
const decisions = ref(props.model.decisions)
const decision = ref('')
const title = ref('')
const discussion = ref(props.model.discussion)
// Only the known built-in titles determine grouping. Preserve all custom titles and
// the existing owner's availability, hidden-topic and discussion state unchanged.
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
    if (action === 'attendance') confirmedPresent.value = currentAttendance(payload)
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
      <ArcanaButton kind="secondary" v-if="model.canApplyLogistics" :disabled="pending" @click="applyLogistics">
        Fill blank actual logistics
      </ArcanaButton>
    </details>
    <div class="journal-actions">
      <ArcanaButton kind="neutral" :disabled="pending || !model.roster.length" @click="present = model.roster.map(pc => pc.id)">Mark all present</ArcanaButton>
      <ArcanaButton kind="primary" :disabled="pending" @click="run('attendance', present)">Confirm attendance</ArcanaButton>
    </div>
  </section>
  <slot />
  <section class="sectionpanel">
    <h2>Before Session 1</h2>
    <p class="journal-attendance-hint" role="status">{{ completedTaskCount }} of {{ tasks.length }} tasks completed</p>
    <VCheckbox v-if="completedTaskCount" v-model="showCompleted" color="primary" density="compact" label="Show completed tasks" hide-details />
    <p v-if="!tasks.length" class="journal-attendance-hint">No preparation tasks yet. Add one only if needed.</p>
    <p v-else-if="!visibleTasks.length" class="journal-attendance-hint">All tasks are completed. Show completed tasks to review or reopen them.</p>
    <div v-for="task in visibleTasks" :key="task.id" class="journal-task">
      <div class="journal-actions">
        <VCheckbox color="primary" density="compact" class="journal-task-label" :label="task.title" :model-value="task.status === 'Completed'" :disabled="pending" hide-details
          @update:model-value="run('toggleTask', { id: task.id, done: $event })" />
        <ArcanaButton kind="neutral" size="small" :disabled="pending" @click="taskDraft = { ...task }">Edit task</ArcanaButton>
        <ArcanaButton kind="destructive" v-if="deleteId !== task.id" size="small" :disabled="pending" @click="deleteId = task.id">Delete task</ArcanaButton>
        <template v-else>
          <ArcanaButton kind="destructive" size="small" :disabled="pending" @click="run('deleteTask', task)">Confirm deletion</ArcanaButton>
          <ArcanaButton kind="neutral" :disabled="pending" @click="deleteId = null">Cancel</ArcanaButton>
        </template>
      </div>
      <div v-if="task.owner || task.due || task.priority || task.status === 'In Progress'" class="journal-record-meta" aria-label="Task details">
        <span v-if="task.status === 'In Progress'">In progress</span>
        <span v-if="task.owner">Assigned to: {{ task.owner }}</span>
        <span v-if="task.due">Due: {{ displayScheduleValue('date', String(task.due)) }}</span>
        <span v-if="task.priority">Priority: {{ task.priority }}</span>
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
        <ArcanaButton kind="secondary" type="submit" :disabled="pending || !taskDraft.title.trim()">Save task</ArcanaButton>
        <ArcanaButton kind="neutral" size="small" :disabled="pending" @click="taskDraft = null">Cancel</ArcanaButton>
      </form>
    </div>
    <form class="journal-actions journal-add-task" @submit.prevent="run('addTask', title)">
      <VTextField id="journal-new-task" v-model="title" label="New optional task" :disabled="pending" variant="outlined" density="compact" hide-details />
      <ArcanaButton kind="secondary" type="submit" :disabled="pending || !title.trim()">Add task</ArcanaButton>
    </form>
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
      <p class="journal-attendance-hint">New quick decisions are confirmed, DM-only records. Existing statuses and visibility are retained.</p>
      <p v-if="!decisions.length" class="journal-attendance-hint">No decisions recorded yet.</p>
      <ul v-else class="journal-decision-list">
        <li v-for="item in decisions" :key="item.id">
          <span>{{ item.title }}</span>
          <div class="journal-record-meta">
            <span>{{ item.status || 'Status not set' }}</span>
            <span>{{ item.visibility || 'Private (no visibility set)' }}</span>
            <span v-if="item.category">{{ item.category }}</span>
            <span v-if="item.relatedStep">Foundation: {{ item.relatedStep }}</span>
          </div>
        </li>
      </ul>
      <form @submit.prevent="run('addDecision', decision)">
        <VTextField v-model="decision" label="Confirmed decision (optional)" :disabled="pending" />
        <ArcanaButton kind="secondary" type="submit" :disabled="pending || !decision.trim()">Record private decision</ArcanaButton>
      </form>
    </details>
    <p v-if="error" role="alert">{{ error }}</p>
  </section>
</template>

<style scoped>
.journal-record-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 4px 16px;
  font-size: 0.8125rem;
  color: rgb(var(--v-theme-text-secondary, 184, 180, 177));
  overflow-wrap: anywhere;
}
.journal-task > .journal-record-meta { margin: 0 0 6px 2rem; }
.journal-decision-list { padding-inline-start: 1.25rem; }
.journal-decision-list li { margin-block: 8px; overflow-wrap: anywhere; }

.journal-attendance-hint, .journal-topic-availability {
  color: rgb(var(--v-theme-text-secondary, 184, 180, 177));
  font-size: 0.8125rem;
}
.journal-discussion-group {
  border-top: 1px solid rgb(var(--v-arcana-panel-border, 57, 59, 64));
  padding: 8px 0;
}
.journal-discussion-group h3 {
  font-size: 0.9375rem;
  color: rgb(var(--v-theme-secondary, 225, 205, 168));
  margin: 0 0 4px;
}
.journal-topic-availability { display: block; margin-inline-start: 2rem; }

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
