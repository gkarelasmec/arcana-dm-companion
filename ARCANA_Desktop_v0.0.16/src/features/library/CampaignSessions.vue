<script setup>
// The open campaign's sessions. It reads the campaigns and sessions stores. Opening, adding, returning to Draft,
// starting, resuming and the report are sessions store actions; the last four reach other features through the
// engine's entry points. Still on the engine's attributes: "Campaigns" (`data-action="home"`, navigation, step 5),
// "Export .arcana" (`data-export`, shared with the preparation screens) and "Import Previous Session"
// (`data-reporttool18`, the report's import). `data-open-s` and `data-draft5` stay on their buttons because the DM
// Guide's help text (and, for `data-open-s`, the focus move after opening) key on them.
import { computed, ref } from 'vue'
import { mdiArrowLeft, mdiExportVariant, mdiImport, mdiPlus } from '@mdi/js'
import ArcanaButton from '../../components/ArcanaButton.vue'
import ArcanaTooltip from '../../components/ArcanaTooltip.vue'
import { norm8 as normalize } from '../../composables/optionSearch.js'
import { useCampaignsStore } from '../../stores/campaigns.js'
import { useSessionsStore } from '../../stores/sessions.js'
import SessionLifecycleActions from '../../screens/SessionLifecycleActions.vue'

const campaigns = useCampaignsStore()
const sessionsStore = useSessionsStore()
const campaign = computed(() => campaigns.current ?? {})
const ready = computed(() => sessionsStore.isReady)

const unreadableCover = ref('')
const savedCover = computed(() => {
  const cover = campaign.value.cover
  return typeof cover === 'string' && /^data:image\/(?:png|jpeg|webp|gif);base64,/i.test(cover) ? cover : ''
})

const query = ref('')
const status = ref('')
const statuses = ['Draft', 'Planned', 'Completed', 'Paused', 'In Progress']
const sessions = computed(() => [...sessionsStore.listSummaries].sort((a, b) => a.number - b.number))
const latestDraft = computed(() => sessions.value.findLast(session => session.status === 'Draft'))
const numberLabel = number => String(number).padStart(2, '0')
const matches = computed(() => {
  const search = normalize(query.value)
  return sessions.value.filter(
    session =>
      (!status.value || status.value === session.status) &&
      normalize(`${session.number} ${numberLabel(session.number)} ${session.title}`).includes(search),
  )
})

const inProgress = session => session.live && ['In Progress', 'Paused'].includes(session.status)

function openLabel(session) {
  if (session.number === 0) return session.status === 'Completed' ? 'Review Foundation →' : 'Continue Setup →'
  if (session.hasReport) return session.status === 'Completed' ? 'Recorded recap' : 'View preparation →'
  return session.status === 'Draft' ? 'Continue Preparation →' : 'Edit Session Plan →'
}
</script>

<template>
  <div class="wrap">
    <div class="breadcrumb">
      <ArcanaTooltip v-slot="{ trigger }" tooltip-id="arcana-tip-hub-back" text="Return to the campaign library.">
        <ArcanaButton v-bind="trigger" kind="secondary" size="small" :prepend-icon="mdiArrowLeft" data-action="home">
          Back to Campaigns
        </ArcanaButton>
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
      />
      <span v-else class="sigil" aria-hidden="true"></span>
    </div>
    <div class="headingrow">
      <div>
        <h2>Select your session</h2>
        <p>Continue your story, revisit a chapter, or prepare the next one.</p>
      </div>
      <ArcanaButton kind="primary" :prepend-icon="mdiPlus" :disabled="!ready" @click="sessionsStore.create()">
        New Session
      </ArcanaButton>
      <ArcanaButton kind="secondary" :prepend-icon="mdiExportVariant" data-export>Export .arcana</ArcanaButton>
      <ArcanaButton kind="neutral" :prepend-icon="mdiImport" data-reporttool18="import"
        >Import Previous Session</ArcanaButton
      >
    </div>
    <div v-if="!ready" class="notice">Complete Session Zero before creating Session 1.</div>
    <section v-if="latestDraft" class="dash10">
      <div>
        <div class="eyebrow">Resume preparation</div>
        <h2>{{ latestDraft.title }}</h2>
        <p class="small">Session {{ latestDraft.number }} · Draft</p>
      </div>
      <button class="primary" :data-open-s="latestDraft.id" @click="sessionsStore.open(latestDraft.id)">
        Continue preparation →
      </button>
    </section>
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
          <ArcanaTooltip
            v-if="session.number === 0"
            v-slot="{ trigger }"
            tooltip-id="arcana-tip-hub-foundation"
            :text="
              session.status === 'Completed'
                ? 'Review the completed Session Zero foundation.'
                : 'Continue preparing the Session Zero foundation.'
            "
          >
            <ArcanaButton
              v-bind="trigger"
              kind="secondary"
              :data-open-s="session.id"
              data-suppress-help
              @click="sessionsStore.open(session.id)"
            >
              {{ openLabel(session) }}
            </ArcanaButton>
          </ArcanaTooltip>
          <ArcanaButton
            v-else
            :kind="
              session.number === 0
                ? 'secondary'
                : session.status === 'Completed' && session.hasReport
                  ? 'neutral'
                  : 'primary'
            "
            :data-open-s="session.id"
            :hidden="inProgress(session)"
            @click="sessionsStore.open(session.id)"
          >
            {{ openLabel(session) }}
          </ArcanaButton>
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
.actions [hidden] {
  display: none;
}
.campaign-cover {
  max-width: min(36%, 240px);
  max-height: 180px;
  object-fit: contain;
  border-radius: 8px;
}
</style>
