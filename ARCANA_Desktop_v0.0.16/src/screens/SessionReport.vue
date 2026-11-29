<script setup>
import { regionalLocale } from '../composables/regionalLocale.js'
import SessionLifecycleActions from './SessionLifecycleActions.vue'

defineProps({
  campaignName: String,
  session: Object,
  report: Object,
  formatTime: Function,
})

function partyChanges(changes) {
  return Object.entries(changes).map(([name, value]) => name + ': ' + value).join(' · ')
}
</script>

<template>
  <div v-if="!report" class="wrap">
    <p>No live report recorded.</p>
    <button data-l13="hub">Back</button>
  </div>
  <div v-else class="wrap launch13">
    <div class="breadcrumb"><button data-l13="hub">← Sessions</button></div>
    <div class="banner">
      <div>
        <div class="eyebrow">CONFIDENTIAL · DM ONLY</div>
        <h1>{{ session.title }} · Session report</h1>
        <p>{{ campaignName }} · Session {{ session.number }}</p>
      </div>
      <span class="sigil" aria-hidden="true"></span>
    </div>
    <section class="sectionpanel">
      <h2>Session time</h2>
      <div class="reportgrid13">
        <div><small>Total</small><h2>{{ formatTime(report.time.totalMs) }}</h2></div>
        <div><small>Active</small><h2>{{ formatTime(report.time.activeMs) }}</h2></div>
        <div><small>Breaks</small><h2>{{ formatTime(report.time.breakMs) }}</h2></div>
      </div>
      <div v-for="(scene, index) in report.time.scenes" :key="'scene-' + index" class="event13">
        <span>{{ scene.name }}</span><b>{{ formatTime(scene.ms) }}</b>
      </div>
      <div v-for="(pause, index) in report.time.breaks" :key="'break-' + index" class="event13">
        <span>Break {{ index + 1 }}</span><b>{{ formatTime(pause.ms) }}</b>
      </div>
    </section>
    <section class="sectionpanel">
      <h2>Attendance</h2>
      <p v-for="(member, index) in report.attendance" :key="index">{{ member.name }} · {{ member.present ? 'Present' : 'Absent' }}</p>
      <h2>Recorded events</h2>
      <div v-for="(event, index) in report.events" :key="index" class="event13">
        <time>{{ new Date(event.at).toLocaleTimeString(regionalLocale()) }}</time><span>{{ event.text }}</span>
      </div>
      <h2>Private notes</h2>
      <p class="preserve13">{{ report.notes || 'No notes recorded.' }}</p>
    </section>
    <section class="sectionpanel">
      <h2>Recorded outcomes &amp; continuity</h2>
      <div v-for="(resource, index) in report.resourceSummary || []" :key="index" class="event13">
        <span>{{ resource.name }}</span><b>{{ resource.status }}</b>
      </div>
      <h3>Party updates</h3>
      <p v-for="(changes, id) in report.actual?.partyState || {}" :key="id">
        {{ report.partyNames?.[id] || id }} · {{ partyChanges(changes) }}
      </p>
      <p>Open recorded resources: {{ report.openResourceIds?.length || 0 }} · Unused preparation: {{ report.unusedResourceIds?.length || 0 }} · available for reuse.</p>
    </section>
    <div class="actions">
      <button data-l13="hub">Back to Sessions</button>
      <button data-l13="reportExport" class="primary">Export session data</button>
      <button data-export>Export full .arcana backup</button>
      <SessionLifecycleActions :session="session" />
      <button data-reporttool18="print">Print / Save PDF</button>
      <button data-reporttool18="word">Export Word</button>
    </div>
    <p class="small">Export session data for structured continuity. PDF via browser print; Word for editable notes. Attachments require the full .arcana backup.</p>
  </div>
</template>
