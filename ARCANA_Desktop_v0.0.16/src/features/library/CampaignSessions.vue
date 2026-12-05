<script setup>
// The open campaign's sessions. It reads the campaigns and sessions stores. Opening, adding, returning to Draft,
// starting, resuming and the report are sessions store actions; the last four reach other features through the
// engine's entry points. Still on the engine's attributes: "Campaigns" (`data-action="home"`, navigation, step 5),
// "Export .arcana" (`data-export`, shared with the preparation screens) and "Import Previous Session"
// (`data-reporttool18`, the report's import). `data-open-s` and `data-draft5` stay on their buttons because the DM
// Guide's help text (and, for `data-open-s`, the focus move after opening) key on them.
import { computed, ref } from 'vue'
import { VBtn } from 'vuetify/components/VBtn'
import {
  VExpansionPanel,
  VExpansionPanelText,
  VExpansionPanelTitle,
  VExpansionPanels,
} from 'vuetify/components/VExpansionPanel'
import { regionalLocale } from '../../composables/regionalLocale.js'
import { localCalendarDate, parseScheduleValue } from '../../composables/scheduleValues.js'
import { norm8 as normalize } from '../../composables/optionSearch.js'
import { useCampaignsStore } from '../../stores/campaigns.js'
import { useSessionsStore } from '../../stores/sessions.js'
import SessionLifecycleActions from '../../screens/SessionLifecycleActions.vue'

const campaigns = useCampaignsStore()
const sessionsStore = useSessionsStore()
const campaign = computed(() => campaigns.current ?? {})
const ready = computed(() => sessionsStore.isReady)

const query = ref('')
const status = ref('')
const statuses = ['Draft', 'Planned', 'Completed', 'Paused', 'In Progress']
const sessions = computed(() => [...sessionsStore.listSummaries].sort((a, b) => a.number - b.number))
const adventures = computed(() => sessions.value.filter(session => session.number > 0))
const inProgress = session => session.live && ['In Progress', 'Paused'].includes(session.status)
const currentPlay = computed(() => adventures.value.findLast(inProgress))
const preparationSession = computed(() => {
  if (!ready.value) return sessions.value.find(session => session.number === 0)
  return (
    adventures.value.findLast(session => session.status === 'Draft') ||
    adventures.value.find(session => session.status === 'Planned' && !session.hasReport)
  )
})
const dateFormatter = new Intl.DateTimeFormat(regionalLocale(), { dateStyle: 'medium' })
const timeFormatter = new Intl.DateTimeFormat(regionalLocale(), { timeStyle: 'short', timeZone: 'UTC' })
const plannedSchedule = computed(() => {
  const schedule = preparationSession.value?.schedule
  if (!schedule) return ''
  const date = typeof schedule.date === 'string' && localCalendarDate(schedule.date)
  const time = typeof schedule.time === 'string' && parseScheduleValue('time', schedule.time)
  // The saved time is a wall-clock value. Use a fixed UTC date to format its hour and minute in the user's locale.
  const clock = time && new Date('2000-01-01T' + time + 'Z')
  const duration = typeof schedule.duration === 'string' && schedule.duration.trim()
  return [date && dateFormatter.format(date), clock && timeFormatter.format(clock), duration]
    .filter(Boolean)
    .join(' · ')
})
const numberLabel = number => String(number).padStart(2, '0')
const matches = computed(() => {
  const search = normalize(query.value)
  return sessions.value.filter(
    session =>
      (!status.value || status.value === session.status) &&
      normalize(`${session.number} ${numberLabel(session.number)} ${session.title}`).includes(search),
  )
})

function openLabel(session) {
  if (session.number === 0) return session.status === 'Completed' ? 'Review Foundation →' : 'Continue Setup →'
  if (session.hasReport) return session.status === 'Completed' ? 'Recorded recap' : 'View preparation →'
  return session.status === 'Draft' ? 'Continue Preparation →' : 'Edit Session Plan →'
}
</script>

<template>
  <div class="wrap">
    <div class="breadcrumb">
      <button class="ghost" data-action="home">← Campaigns</button>
      <span>/</span>
      <span>{{ campaign.name }}</span>
    </div>
    <div class="banner">
      <div>
        <div class="eyebrow">Campaign {{ campaign.demo ? '· Example' : '' }}</div>
        <h1>{{ campaign.name }}</h1>
        <p v-if="campaign.description">{{ campaign.description }}</p>
        <p>
          {{ adventures.length }} adventure {{ adventures.length === 1 ? 'session' : 'sessions' }} ·
          {{ ready ? 'Foundation completed' : 'Foundation in progress' }}
        </p>
      </div>
      <span class="sigil" aria-hidden="true"></span>
    </div>
    <div class="headingrow">
      <div>
        <h2>Select your session</h2>
        <p>Continue your story, revisit a chapter, or prepare the next one.</p>
      </div>
      <button class="primary" :disabled="!ready" @click="sessionsStore.create()">＋ New Session</button>
    </div>
    <div v-if="!ready" class="notice">Complete Session Zero before creating Session 1.</div>
    <section v-if="currentPlay" class="dash10" aria-labelledby="dashboard-current-play">
      <div>
        <div class="eyebrow">Current play</div>
        <h2 id="dashboard-current-play">{{ currentPlay.title }}</h2>
        <p class="small">Session {{ numberLabel(currentPlay.number) }} · {{ currentPlay.status }}</p>
      </div>
      <VBtn color="primary" variant="tonal" @click="sessionsStore.resume(currentPlay.id)">
        Resume current session →
      </VBtn>
    </section>
    <section v-if="preparationSession" class="dash10" aria-label="Session preparation summary">
      <div>
        <div class="eyebrow">
          {{
            preparationSession.number === 0
              ? 'Campaign foundation'
              : preparationSession.status === 'Planned'
                ? 'Next planned session'
                : 'Resume preparation'
          }}
        </div>
        <h2>{{ preparationSession.title }}</h2>
        <p v-if="preparationSession.number > 0" class="small">
          Session {{ numberLabel(preparationSession.number) }} · {{ preparationSession.status }}
        </p>
        <p v-if="plannedSchedule" class="small">{{ plannedSchedule }}</p>
      </div>
      <VBtn
        color="primary"
        variant="tonal"
        :data-open-s="preparationSession.id"
        @click="sessionsStore.open(preparationSession.id)"
      >
        {{
          preparationSession.number === 0
            ? 'Continue foundation'
            : preparationSession.status === 'Planned'
              ? 'Review session plan'
              : 'Continue preparation'
        }}
        →
      </VBtn>
    </section>
    <VExpansionPanels class="campaign-management" variant="accordion">
      <VExpansionPanel>
        <VExpansionPanelTitle>Campaign management</VExpansionPanelTitle>
        <VExpansionPanelText>
          <div class="actions campaign-management-actions">
            <VBtn variant="outlined" data-export>Export .arcana</VBtn>
            <VBtn variant="outlined" data-reporttool18="import">Import Previous Session</VBtn>
          </div>
        </VExpansionPanelText>
      </VExpansionPanel>
    </VExpansionPanels>
    <div class="sessiontools10">
      <input
        id="sessionQuery10"
        v-model="query"
        class="search"
        aria-label="Find sessions"
        placeholder="Find session by title or number…"
      />
      <select id="sessionState10" v-model="status" aria-label="Filter session status">
        <option value="">All statuses</option>
        <option v-for="option in statuses" :key="option">{{ option }}</option>
      </select>
      <span id="sessionCount10" class="small" role="status">{{ matches.length }} / {{ sessions.length }} sessions</span>
    </div>
    <div class="sessionlist">
      <article v-for="session in matches" :key="session.id" class="sessionrow">
        <div class="sessionno">{{ numberLabel(session.number) }}</div>
        <div>
          <div v-if="session.number === 0" class="eyebrow">CAMPAIGN FOUNDATION</div>
          <div v-else class="eyebrow">
            {{ session.number > 1 ? 'CAMPAIGN CONTINUATION · ' : '' }}SESSION {{ numberLabel(session.number) }}
          </div>
          <h3>{{ session.title }}</h3>
          <span class="pill" :class="{ done: session.status === 'Completed' }">{{ session.status }}</span>
        </div>
        <div class="actions">
          <button
            :class="{
              ghost: session.number === 0,
              primary: session.number !== 0 && !(session.status === 'Completed' && session.hasReport),
            }"
            :data-open-s="session.id"
            :hidden="session.number !== 0 && inProgress(session)"
            @click="sessionsStore.open(session.id)"
          >
            {{ openLabel(session) }}
          </button>
          <template v-if="session.number !== 0">
            <template v-if="session.status === 'Planned'">
              <button class="ghost" :data-draft5="session.id" @click="sessionsStore.returnToDraft(session.id)">
                Return to Draft
              </button>
              <button class="primary" @click="sessionsStore.start(session.id)">Start Session</button>
            </template>
            <button v-if="inProgress(session)" class="primary" @click="sessionsStore.resume(session.id)">
              Resume Session
            </button>
            <button v-if="session.hasReport" @click="sessionsStore.showReport(session.id)">Session Report</button>
            <SessionLifecycleActions :session="session.lifecycle" />
          </template>
        </div>
      </article>
    </div>
    <p v-if="!matches.length" class="empty10">No sessions match. Clear the search or change the status filter.</p>
  </div>
</template>

<style scoped>
.campaign-management {
  margin-block: 0.75rem;
}
.campaign-management-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
</style>
