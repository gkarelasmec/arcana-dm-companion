<script setup>
import { computed, ref } from 'vue'
import { mdiArrowLeft, mdiPlus, mdiExportVariant, mdiImport } from '@mdi/js'
import ArcanaButton from '../components/ArcanaButton.vue'
import ArcanaTooltip from '../components/ArcanaTooltip.vue'
import SessionLifecycleActions from './SessionLifecycleActions.vue'

const props = defineProps({
  campaign: { type: Object, required: true },
  ready: Boolean,
  normalize: { type: Function, required: true },
})

const unreadableCover = ref('')
const savedCover = computed(() => {
  const cover = props.campaign.cover
  return typeof cover === 'string' && /^data:image\/(?:png|jpeg|webp|gif);base64,/i.test(cover)
    ? cover
    : ''
})

const query = ref('')
const status = ref('')
const statuses = ['Draft', 'Planned', 'Completed', 'Paused', 'In Progress']
const sessions = computed(() => [...props.campaign.sessions].sort((a, b) => a.number - b.number))
const latestDraft = computed(() => sessions.value.findLast(session => session.status === 'Draft'))
const numberLabel = number => String(number).padStart(2, '0')
const matches = computed(() => {
  const search = props.normalize(query.value)
  return sessions.value.filter(session =>
    (!status.value || status.value === session.status) &&
    props.normalize(`${session.number} ${numberLabel(session.number)} ${session.title}`).includes(search)
  )
})

const inProgress = session => session.data.live13 && ['In Progress', 'Paused'].includes(session.status)

function openLabel(session) {
  if (session.number === 0) return session.status === 'Completed' ? 'Review Foundation →' : 'Continue Setup →'
  if (session.data.report13) return session.status === 'Completed' ? 'Recorded recap' : 'View preparation →'
  return session.status === 'Draft' ? 'Continue Preparation →' : 'Edit Session Plan →'
}
</script>

<template>
  <div class="wrap">
    <div class="breadcrumb">
      <ArcanaTooltip v-slot="{ trigger }" tooltip-id="arcana-tip-hub-back" text="Return to the campaign library.">
        <ArcanaButton v-bind="trigger" kind="secondary" size="small" :prepend-icon="mdiArrowLeft" data-action="home">Back to Campaigns</ArcanaButton>
      </ArcanaTooltip>
      <span>/</span>
      <span>{{ campaign.name }}</span>
    </div>
    <div class="banner">
      <div>
        <div class="eyebrow">Campaign {{ campaign.demo ? '· Example' : '' }}</div>
        <h1>{{ campaign.name }}</h1>
        <p>{{ campaign.description }}</p>
      </div>
      <img
        v-if="savedCover && savedCover !== unreadableCover"
        :key="savedCover"
        :src="savedCover"
        class="campaign-cover"
        alt="Campaign cover"
        @error="unreadableCover = savedCover"
      >
      <span v-else class="sigil" aria-hidden="true"></span>
    </div>
    <div class="headingrow campaign-session-actions">
      <div>
        <h2>Select your session</h2>
        <p>Continue your story, revisit a chapter, or prepare the next one.</p>
      </div>
      <ArcanaButton kind="primary" :prepend-icon="mdiPlus" data-action="newSession" :disabled="!ready">New Session</ArcanaButton>
      <ArcanaButton kind="secondary" :prepend-icon="mdiExportVariant" data-export>Export .arcana</ArcanaButton>
      <ArcanaButton kind="neutral" :prepend-icon="mdiImport" data-reporttool18="import">Import Previous Session</ArcanaButton>
    </div>
    <div v-if="!ready" class="notice">Complete Session Zero before creating Session 1.</div>
    <section v-if="latestDraft" class="dash10">
      <div>
        <div class="eyebrow">Resume preparation</div>
        <h2>{{ latestDraft.title }}</h2>
        <p class="small">Session {{ latestDraft.number }} · Draft</p>
      </div>
      <button class="primary" :data-open-s="latestDraft.id">Continue preparation →</button>
    </section>
    <div class="sessiontools10">
      <input id="sessionQuery10" v-model="query" class="search" aria-label="Find sessions" placeholder="Find session by title or number…">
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
          <div v-else class="eyebrow">{{ session.number > 1 ? 'CAMPAIGN CONTINUATION · ' : '' }}SESSION {{ numberLabel(session.number) }}</div>
          <h3>{{ session.title }}</h3>
          <span class="pill" :class="{ done: session.status === 'Completed' }">{{ session.status }}</span>
        </div>
        <div class="actions">
          <ArcanaTooltip v-if="session.number === 0" v-slot="{ trigger }" tooltip-id="arcana-tip-hub-foundation" :text="session.status === 'Completed' ? 'Reopen the completed Session Zero foundation for review or edits.' : 'Continue preparing the Session Zero foundation.'">
            <ArcanaButton v-bind="trigger" kind="secondary" size="small" :data-open-s="session.id">{{ openLabel(session) }}</ArcanaButton>
          </ArcanaTooltip>
          <button v-else
            :class="{ primary: !(session.status === 'Completed' && session.data.report13) }"
            :data-open-s="session.id"
            :hidden="session.number !== 0 && inProgress(session)"
          >{{ openLabel(session) }}</button>
          <template v-if="session.number !== 0">
            <template v-if="session.status === 'Planned'">
              <button class="ghost" :data-draft5="session.id">Return to Draft</button>
              <button class="primary" :data-launch13="session.id">Start Session</button>
            </template>
            <button v-if="inProgress(session)" class="primary" :data-resume13="session.id">Resume Session</button>
            <button v-if="session.data.report13" :data-report13="session.id">Session Report</button>
            <SessionLifecycleActions :session="session" />
          </template>
        </div>
      </article>
    </div>
    <p v-if="!matches.length" class="empty10">No sessions match. Clear the search or change the status filter.</p>
  </div>
</template>

<style scoped>
.campaign-cover {
  flex: 0 0 auto;
  width: 5rem;
  max-width: 24%;
  height: 6rem;
  object-fit: contain;
}
.campaign-session-actions { flex-wrap: wrap; }
</style>
