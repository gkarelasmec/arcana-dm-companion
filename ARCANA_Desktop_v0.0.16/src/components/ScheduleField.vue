<script setup>
import { computed, ref } from 'vue'
import { mdiCalendar, mdiClockOutline } from '@mdi/js'
import { VBtn } from 'vuetify/components/VBtn'
import { VDatePicker } from 'vuetify/components/VDatePicker'
import { VMenu } from 'vuetify/components/VMenu'
import { VTextField } from 'vuetify/components/VTextField'
import { VTimePicker } from 'vuetify/components/VTimePicker'
import { calendarDateValue, displayScheduleValue, localCalendarDate, parseScheduleValue } from '../composables/scheduleValues.js'

const props = defineProps({ model: Object, dispatch: Function })
const kind = props.model.kind
const sessionZeroField = ['zeroDate', 'actualStartTime'].includes(props.model.path)
const saved = ref(props.model.value)
const text = ref(displayScheduleValue(kind, saved.value))
const dirty = ref(false)
const error = ref('')
const open = ref(false)
const draftTime = ref(null)
const field = ref(null)
const date = computed(() => localCalendarDate(saved.value))
const pickerLabel = kind === 'date' ? 'Open calendar' : 'Open time picker'

function save(value) {
  if (value === null || !field.value?.isConnected) return
  if (value !== saved.value && !props.dispatch('schedule', props.model.sessionId, {
    path: props.model.path, kind, value,
  })) return
  saved.value = value
  text.value = displayScheduleValue(kind, value)
  dirty.value = false
  error.value = ''
}

function commitText() {
  if (!dirty.value) return
  const value = parseScheduleValue(kind, text.value)
  if (value === null) {
    error.value = kind === 'date' ? 'Enter a valid date as MM/DD/YYYY.' : 'Enter a valid time, such as 7:30 PM.'
    return
  }
  save(value)
}

function chooseDate(value) {
  if (!(value instanceof Date) || Number.isNaN(value.valueOf())) return
  save(calendarDateValue(value))
  open.value = false
}

function applyTime() {
  if (!draftTime.value) return
  const value = parseScheduleValue('time', draftTime.value)
  if (value === null) return
  save(value)
  open.value = false
}
</script>

<template>
  <div ref="field" class="schedule-field" :class="{ 'schedule-field--zero': sessionZeroField }" data-suppress-help>
    <VTextField
      :id="model.id"
      :model-value="text"
      :aria-label="model.label"
      :placeholder="kind === 'date' ? 'MM/DD/YYYY' : 'h:mm AM/PM'"
      :error-messages="error"
      variant="outlined"
      density="compact"
      hide-details="auto"
      autocomplete="off"
      @update:model-value="text = $event ?? ''; dirty = true; error = ''"
      @blur="commitText"
      @keydown.enter.prevent="commitText"
    />
    <VMenu
      v-model="open"
      :attach="field?.closest('dialog[open]') || undefined"
      :close-on-content-click="false"
      max-height="calc(100dvh - 24px)"
      @update:model-value="$event && kind === 'time' && (draftTime = parseScheduleValue('time', saved) || null)"
    >
      <template #activator="{ props: activator }">
        <VBtn v-bind="activator" :icon="kind === 'date' ? mdiCalendar : mdiClockOutline"
          :aria-label="pickerLabel + ' for ' + model.label" :variant="sessionZeroField ? 'tonal' : 'outlined'" :color="sessionZeroField ? 'primary' : undefined" density="compact" class="schedule-picker-trigger" />
      </template>
      <VDatePicker v-if="kind === 'date'" :model-value="date" hide-header @update:model-value="chooseDate" />
      <div v-else class="schedule-time-menu">
        <VTimePicker v-model="draftTime" format="ampm" />
        <VBtn :disabled="!draftTime" color="primary" variant="tonal" @click="applyTime">Apply time</VBtn>
      </div>
    </VMenu>
  </div>
</template>

<style scoped>
.schedule-field { display: flex; align-items: flex-start; gap: 6px; }
.schedule-field .v-text-field { min-width: 0; }
.schedule-field--zero .v-text-field { flex: 1 1 auto; }
.schedule-field--zero :deep(.v-field) { background: var(--input10); }
.schedule-field--zero :deep(input:focus-visible) { outline-offset: -2px; }
.schedule-field--zero .schedule-picker-trigger { flex: 0 0 40px; width: 40px; height: 40px; }
.schedule-field :deep(input) { background: transparent; border: none; box-shadow: none; }
.schedule-time-menu { background: rgb(var(--v-theme-surface)); padding: 0 8px 8px; }
</style>
