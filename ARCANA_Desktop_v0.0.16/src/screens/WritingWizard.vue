<script setup>
import { computed, nextTick, ref, watch } from 'vue'
import { VBtn } from 'vuetify/components/VBtn'
import { desktop } from '../services/desktop.js'
import { VAutocomplete } from 'vuetify/components/VAutocomplete'
import { VExpansionPanel, VExpansionPanels, VExpansionPanelText, VExpansionPanelTitle } from 'vuetify/components/VExpansionPanel'
import ArcanaTooltip from '../components/ArcanaTooltip.vue'
import { mdiCheckboxBlankOutline, mdiCheckboxMarked } from '@mdi/js'
import ArcanaButton from '../components/ArcanaButton.vue'
import FocusModeButton from '../components/FocusModeButton.vue'
import PlayerPreparationKit from '../components/PlayerPreparationKit.vue'
import CharacterKnowledgeMatrix from './CharacterKnowledgeMatrix.vue'
import SessionZeroWorkspace from './SessionZeroWorkspace.vue'
import RelationshipFilters from './RelationshipFilters.vue'
import PartyManagement from './PartyManagement.vue'
import LocationConnections from './LocationConnections.vue'
import CampaignLocations from './CampaignLocations.vue'
import WorldMapAttachment from './WorldMapAttachment.vue'

const props = defineProps({
  campaignName: String,
  sessionLabel: String,
  preparation: Boolean,
  wide: Boolean,
  initialFocus: Boolean,
  onFocusChange: Function,
  activeStep: Object,
  sections: Array,
  visitedCount: Number,
  updateCompletion: Function,
  getNeedsReview: Function,
  finalStepId: Number,
  parts: Array,
  playerKit: Object,
  worldMaps: Array,
  mapLocations: Object,
  campaignFramework: Object,
  startingLocation: Object,
  campaignLocations: Object,
  locationConnections: Object,
  relationshipDossiers: Array,
  relationshipFilters: Object,
  attendanceHandoff: Object,
  partyManagement: Object,
  zeroWorkspace: Object,
  preparationKnowledge: Object,
  openingBriefings: Array,
  reviewDashboard: Object,
  exportBackup: Function,
  uploadWorldMap: Function,
  assignMap: Function,
  editWorldMap: Function,
})

const navigationGroups = props.preparation
  ? { 0: 'Orientation', 3: 'Story & world', 6: 'Challenges & objectives', 9: 'Rewards & presentation' }
  : { 0: 'Foundation', 4: 'People & table', 7: 'Story & connections' }
const sectionStates = ref({})
const savingCompletion = ref(false)
const relationshipView = ref(null)
// The projection identifies checks by label. Unknown or critical failures stay visible.
const optionalPreparation = new Set(['Character names recorded', 'Character sheets present', 'No unfinished action items'])
const reviewIssues = computed(() => (props.reviewDashboard?.checks || []).filter(
  item => !item.ok && (item.critical || !optionalPreparation.has(item.label))
))
const recordedPreparation = computed(() => (props.reviewDashboard?.readiness || []).filter(item => item.ready))
const reviewReferences = ref(null)
const referenceCheckAttempt = ref(0)
const referenceCheckFailed = ref(false)
watch([() => props.reviewDashboard, referenceCheckAttempt], async ([dashboard], _, cleanup) => {
  referenceCheckFailed.value = false
  reviewReferences.value = null
  if (!dashboard) return
  let active = true
  cleanup(() => { active = false })
  try {
    const result = await dashboard.inspectReferences()
    if (active) reviewReferences.value = result
  } catch {
    if (active) referenceCheckFailed.value = true
  }
}, { immediate: true })
const briefingId = ref(null)
const selectedBriefing = computed(() => briefingId.value && props.zeroWorkspace?.briefing(briefingId.value))
const briefingPending = ref(false)
const briefingApproval = ref(null)
const briefingMessage = ref('')
function selectBriefing() {
  briefingApproval.value = null
  briefingMessage.value = ''
}
async function publishBriefing(approved) {
  briefingPending.value = true
  try {
    const saved = await props.zeroWorkspace.saveBriefingPublication(briefingId.value, approved)
    if (saved) briefingApproval.value = approved
    briefingMessage.value = saved ? 'Report access saved.' : 'Could not save report access.'
  } catch {
    briefingMessage.value = 'Could not save report access.'
  } finally {
    briefingPending.value = false
  }
}
const filteredDossiers = ref(null)
const networkFullscreen = ref(false)
const networkError = ref('')
async function toggleNetworkFullscreen() {
  const stage = relationshipView.value?.querySelector('.nexus-stage')
  if (!stage) return
  try {
    networkError.value = ''
    if (document.fullscreenElement === stage) await document.exitFullscreen()
    else await stage.requestFullscreen()
  } catch {
    networkError.value = 'Fullscreen is unavailable.'
  }
}
function syncNetworkFullscreen() {
  networkFullscreen.value = document.fullscreenElement?.classList.contains('nexus-stage') || false
}
const attendanceMessage = ref('')
const applyingAttendance = ref(false)
async function applyAttendance() {
  applyingAttendance.value = true
  try {
    if (!await props.attendanceHandoff.apply()) attendanceMessage.value = 'Could not update planned attendance.'
  } catch {
    attendanceMessage.value = 'Could not update planned attendance.'
  } finally {
    applyingAttendance.value = false
  }
}
const exportingBackup = ref(false)
const backupReceipt = ref(null)
const lastBackup = computed(() => {
  const last = backupReceipt.value || props.reviewDashboard?.lastBackup()
  if (!last?.savedAt) return ''
  const date = new Date(last.savedAt)
  return Number.isFinite(date.getTime()) ? last.filename + ' · ' + date.toLocaleString() : ''
})
const backupMessage = ref('')

async function saveBackup() {
  exportingBackup.value = true
  backupReceipt.value = null
  backupMessage.value = ''
  try {
    const result = await props.exportBackup()
    if (result?.status === 'saved') backupReceipt.value = result
    if (result?.status === 'error') backupMessage.value = 'Could not save the backup.'
  } finally {
    exportingBackup.value = false
  }
}

async function revealBackup() {
  try {
    if (await desktop.revealCampaignBackup(backupReceipt.value.id)) return
  } catch {}
  backupMessage.value = 'Could not open the backup location.'
}
const isDone = section => sectionStates.value[section.id] ?? section.done
const needsReview = section => props.getNeedsReview?.(section.id)
const progressCount = computed(() => props.updateCompletion
  ? props.sections.filter(isDone).length
  : props.visitedCount)

async function updateSection(section, done) {
  if (savingCompletion.value) return
  savingCompletion.value = true
  try {
    if (await props.updateCompletion(section.id, done)) sectionStates.value[section.id] = done
  } finally {
    savingCompletion.value = false
  }
}

const locationId = ref(props.startingLocation?.id)
const savingLocation = ref(false)
const locationError = ref('')
async function changeStartingLocation(id) {
  if (savingLocation.value) return
  savingLocation.value = true
  locationError.value = ''
  try {
    if (await props.startingLocation.update(id)) locationId.value = id
    else locationError.value = 'The starting location could not be saved.'
  } catch {
    locationError.value = 'The starting location could not be saved.'
  } finally {
    savingLocation.value = false
  }
}

const wizardButton = computed(() => props.preparation ? 'button' : ArcanaButton)
const focused = ref(props.initialFocus)
const sidebarDock = ref(null)
const workspaceDock = ref(null)

async function toggleFocus() {
  focused.value = !focused.value
  props.onFocusChange(focused.value)
  await nextTick()
  const target = focused.value ? workspaceDock.value : sidebarDock.value
  target?.querySelector('.zero-dock, .dock-button')?.focus({ preventScroll: true })
}
</script>

<template>
  <div class="wizard">
    <aside class="sidebar" data-suppress-help>
      <div class="sidebar-head wizard-sidebar-head">
        <div ref="sidebarDock" class="wizard-sidebar-controls">
          <button class="ghost wizard-back" data-action="exitWizard">← Sessions</button>
          <FocusModeButton :active="focused" :session-zero="!preparation" @toggle="toggleFocus" />
        </div>
        <div class="eyebrow">{{ campaignName }}</div>
        <h2 class="wizard-session-title">{{ sessionLabel }}</h2>
        <p class="small wizard-session-mode">{{ preparation ? 'Preparation mode' : 'Campaign Foundation' }}</p>
        <div class="wizard-progress">
          <div class="progress" role="progressbar"
            aria-labelledby="wizard-progress-label" :aria-valuenow="progressCount" :aria-valuemax="sections.length">
            <div :style="{ width: sections.length ? progressCount / sections.length * 100 + '%' : '0%' }"></div>
          </div>
          <p id="wizard-progress-label" class="small progresscopy12">{{ progressCount }} of {{ sections.length }} sections {{ updateCompletion ? 'completed' : 'reviewed' }}{{ preparation ? ' · optional' : '' }}</p>
        </div>
      </div>
      <nav class="stepnav" :aria-label="preparation ? 'Session preparation sections' : 'Session Zero sections'" data-vue-writing-nav>
        <template v-for="section in sections" :key="section.id">
          <div v-if="navigationGroups[section.id]" class="navgroup10">{{ navigationGroups[section.id] }}</div>
          <button
            type="button"
            :data-step="section.id"
            :class="{ active: activeStep.id === section.id }"
            :aria-current="activeStep.id === section.id ? 'step' : undefined"
          >
            <span class="stepindex">{{ section.number }}</span>
            <span>{{ section.title }}</span>
            <span v-if="updateCompletion" class="stepcheck" :aria-label="isDone(section) ? 'Completed' : undefined">{{ isDone(section) ? '\u2713' : '' }}</span>
            <span v-else class="stepcheck">{{ section.skipped ? '–' : section.visited ? '✓' : '' }}</span>
          </button>
        </template>
      </nav>
      <div class="finalnav">
        <div class="eyebrow">{{ preparation ? 'Session Finalization' : 'Campaign Finalization' }}</div>
        <button type="button" :data-step="finalStepId" :class="{ active: activeStep.id === finalStepId }"
          :aria-current="activeStep.id === finalStepId ? 'step' : undefined">
          <span>◇</span><span>Review &amp; Finalize</span>
        </button>
      </div>
    </aside>
    <section class="workspace">
      <div class="workmain" :class="{ 'nexus-wide': wide }">
        <div ref="workspaceDock" class="breadcrumb wizard-breadcrumb">
          <FocusModeButton v-if="focused" :active="focused" :session-zero="!preparation" @toggle="toggleFocus" />
          <span>Campaign / {{ campaignName }} / {{ sessionLabel }}</span>
        </div>
        <div class="workhead wizard-workhead">
          <div class="eyebrow">{{ activeStep.id === finalStepId ? (preparation ? 'SESSION FINALIZATION' : 'CAMPAIGN FINALIZATION') : `STEP ${activeStep.number} / ${sections.length}` }}</div>
          <div class="wizard-title-row">
            <ArcanaTooltip v-slot="{ trigger }" tooltip-id="arcana-tip-wizard-title" :text="activeStep.description">
              <h1 v-bind="trigger" class="wizard-step-title" tabindex="-1">{{ activeStep.title }}</h1>
            </ArcanaTooltip>
            <template v-if="updateCompletion && activeStep.id !== finalStepId">
              <div
                v-for="section in sections.filter(section => section.id === activeStep.id)"
                :key="section.id"
                class="section-completion"
                data-suppress-help
              >
                <ArcanaButton :kind="isDone(section) ? 'success' : 'secondary'"
                  class="section-completion-toggle"
                  :control-height="40"
                  :prepend-icon="isDone(section) ? mdiCheckboxMarked : mdiCheckboxBlankOutline"
                  :aria-pressed="isDone(section)"
                  :disabled="savingCompletion"
                  @click="updateSection(section, !isDone(section))"
                >
                  {{ isDone(section) ? 'Section Completed' : 'Complete Section' }}
                </ArcanaButton>
                <div v-if="needsReview(section)" class="completion-actions">
                  <span class="small muted">Edited since confirmation</span>
                  <ArcanaButton kind="neutral" :disabled="savingCompletion" @click="updateSection(section, true)">Confirm Again</ArcanaButton>
                </div>
              </div>
            </template>
          </div>
        </div>
        <PlayerPreparationKit v-if="playerKit && activeStep.id === 4" v-bind="playerKit" />
        <section v-if="reviewDashboard" class="sectionpanel">
          <h2>Campaign Integrity</h2>
          <p class="small">Optional preparation and section confirmations do not block finalization.</p>
          <div v-for="item in reviewIssues" :key="item.label" class="reviewitem">
            <span>{{ item.critical ? 'Critical' : 'Attention' }} &middot; {{ item.label }}</span>
            <VBtn variant="text" :data-step="item.step" :aria-label="'Review: ' + item.label">Review</VBtn>
          </div>
          <div v-if="reviewReferences?.artwork.length" class="inline wrapline">
            <img v-for="image in reviewReferences.artwork" :key="image.label" :src="image.src" :alt="image.label"
              :width="image.portrait ? 72 : 160" style="max-width:100%;max-height:110px;object-fit:contain" />
          </div>
          <div v-if="referenceCheckFailed">
            <p role="alert">Local references could not be checked.</p>
            <VBtn variant="outlined" @click="referenceCheckAttempt++">Retry reference check</VBtn>
          </div>
          <p v-else-if="!reviewReferences" role="status">Checking local references…</p>
          <div v-for="issue in reviewReferences?.issues" :key="issue.label" class="reviewitem">
            <span>Attention &middot; {{ issue.label }}</span>
            <VBtn variant="text" :data-step="issue.step" :aria-label="'Review: ' + issue.label">Review</VBtn>
          </div>
          <p v-if="reviewReferences && !reviewReferences.issues.length && !reviewIssues.length">
            No required corrections or broken references.
          </p>
          <div v-if="recordedPreparation.length">
            <h3>Recorded narrative preparation</h3>
            <ul aria-label="Recorded narrative preparation">
              <li v-for="item in recordedPreparation" :key="item.label">{{ item.label }}</li>
            </ul>
          </div>
          <VExpansionPanels v-if="reviewDashboard.readiness.length" variant="accordion">
            <VExpansionPanel>
              <VExpansionPanelTitle>Optional narrative preparation</VExpansionPanelTitle>
              <VExpansionPanelText>
                <div v-for="item in reviewDashboard.readiness" :key="item.label" class="reviewitem">
                  <VBtn variant="text" :data-step="item.step" :aria-label="'Open: ' + item.label">{{ item.label }}</VBtn>
                </div>
              </VExpansionPanelText>
            </VExpansionPanel>
          </VExpansionPanels>
        </section>
        <VExpansionPanels v-if="updateCompletion && activeStep.id === finalStepId" variant="accordion">
          <VExpansionPanel>
            <VExpansionPanelTitle>Section confirmations (optional)</VExpansionPanelTitle>
            <VExpansionPanelText>
              <div v-for="section in sections" :key="section.id" class="reviewitem">
                <div>
                  <h3>{{ section.number }} {{ section.title }}</h3>
                  <p>{{ isDone(section) ? 'Completed' : 'Pending confirmation' }}<span v-if="needsReview(section)"> (edited since confirmation)</span></p>
                </div>
                <div class="completion-actions">
                  <VBtn variant="text" :data-step="section.id" :aria-label="'Edit ' + section.title">Edit</VBtn>
                  <VBtn v-if="needsReview(section)" variant="text" :disabled="savingCompletion" :aria-label="'Confirm again: ' + section.title" @click="updateSection(section, true)">Confirm Again</VBtn>
                  <VBtn variant="outlined" :disabled="savingCompletion" :aria-label="(isDone(section) ? 'Reopen ' : 'Confirm ') + section.title" @click="updateSection(section, !isDone(section))">
                    {{ isDone(section) ? 'Reopen' : 'Confirm' }}
                  </VBtn>
                </div>
              </div>
            </VExpansionPanelText>
          </VExpansionPanel>
        </VExpansionPanels>
        <section v-if="reviewDashboard" class="sectionpanel">
          <h2>Optional campaign backup</h2>
          <p>This private backup includes campaign attachments and DM-only information.</p>
          <p v-if="lastBackup">Last confirmed backup: {{ lastBackup }}</p>
          <VBtn variant="outlined" :loading="exportingBackup" :disabled="exportingBackup" @click="saveBackup">Export campaign backup</VBtn>
          <VBtn v-if="backupReceipt" variant="text" @click="revealBackup">Open File Location</VBtn>
          <p v-if="backupReceipt || backupMessage" role="status">{{ backupMessage || ('Saved ' + backupReceipt.filename) }}</p>
        </section>
        <section v-if="campaignFramework" class="sectionpanel">
          <h2>{{ campaignFramework.heading }}</h2>
          <div v-html="campaignFramework.core"></div>
          <VAutocomplete v-if="startingLocation.items.length || locationId"
            label="Starting location (optional)" :items="startingLocation.items" item-title="label" item-value="id"
            :model-value="locationId" :disabled="savingLocation" variant="outlined" clearable
            @update:model-value="changeStartingLocation" />
          <p v-if="locationError" role="alert">{{ locationError }}</p>
          <VExpansionPanels variant="accordion">
            <VExpansionPanel>
              <VExpansionPanelTitle>Earlier planning and source details</VExpansionPanelTitle>
              <VExpansionPanelText eager><div v-html="campaignFramework.earlier"></div></VExpansionPanelText>
            </VExpansionPanel>
          </VExpansionPanels>
        </section>
        <PartyManagement v-if="partyManagement" :model="partyManagement" />
        <section v-if="attendanceHandoff" class="sectionpanel">
          <h2>Session Zero attendance</h2>
          <p>{{ attendanceHandoff.count }} current characters were confirmed present in Session Zero. You can use that roster for planning Session 1.</p>
          <VBtn variant="outlined" :loading="applyingAttendance" :disabled="applyingAttendance" @click="applyAttendance">Use for planned attendance</VBtn>
          <p v-if="attendanceMessage" role="alert">{{ attendanceMessage }}</p>
        </section>
        <CharacterKnowledgeMatrix v-if="preparationKnowledge" :model="preparationKnowledge" />
        <VExpansionPanels v-if="openingBriefings?.length" variant="accordion">
          <VExpansionPanel>
            <VExpansionPanelTitle>Approved Session Zero briefings</VExpansionPanelTitle>
            <VExpansionPanelText>
              <section v-for="briefing in openingBriefings" :key="briefing.id" class="sectionpanel">
                <h3>{{ briefing.label }}</h3>
                <div v-for="(line, index) in briefing.lines" :key="index">
                  <strong>{{ line.label }}</strong>
                  <p class="preserve13">{{ line.text }}</p>
                </div>
              </section>
            </VExpansionPanelText>
          </VExpansionPanel>
        </VExpansionPanels>
        <SessionZeroWorkspace v-if="zeroWorkspace" :model="zeroWorkspace">
          <section class="sectionpanel" v-html="zeroWorkspace.notes"></section>
        </SessionZeroWorkspace>
        <VExpansionPanels v-if="zeroWorkspace" variant="accordion">
          <VExpansionPanel>
            <VExpansionPanelTitle>Character Briefings</VExpansionPanelTitle>
            <VExpansionPanelText>
              <VAutocomplete v-model="briefingId" :items="zeroWorkspace.roster" item-title="label"
                item-value="id" label="Character" clearable :disabled="briefingPending" @update:model-value="selectBriefing" />
              <template v-if="selectedBriefing" :key="briefingId">
                <div v-html="selectedBriefing.primary"></div>
                <details>
                  <summary>Character knowledge</summary>
                  <ul v-if="selectedBriefing.knowledge.length">
                    <li v-for="item in selectedBriefing.knowledge" :key="item.id">
                      {{ item.title || 'Information entry' }} · {{ item.state }}
                      <p v-if="item.version">{{ item.version }}</p>
                    </li>
                  </ul>
                  <p v-else>No character knowledge recorded.</p>
                </details>
                <details>
                  <summary>Private DM instructions</summary>
                  <div v-html="selectedBriefing.instructions"></div>
                </details>
                <details>
                  <summary>Starting location and other briefing details</summary>
                  <div v-html="selectedBriefing.details"></div>
                </details>
                <details>
                  <summary>Individual report access</summary>
                  <p>Private instructions stay with the DM.</p>
                  <p>{{ (briefingApproval ?? selectedBriefing.approved) ? 'Approved for this character' : 'Private' }}</p>
                  <VBtn variant="text" :disabled="briefingPending" @click="publishBriefing(true)">Approve access</VBtn>
                  <VBtn variant="text" :disabled="briefingPending" @click="publishBriefing(false)">Revoke access</VBtn>
                  <p v-if="briefingMessage" role="status">{{ briefingMessage }}</p>
                </details>
              </template>
            </VExpansionPanelText>
          </VExpansionPanel>
          <VExpansionPanel>
            <VExpansionPanelTitle>Session details, knowledge, attachments and reports</VExpansionPanelTitle>
            <VExpansionPanelText eager><CharacterKnowledgeMatrix :model="zeroWorkspace.knowledge" /><div v-html="parts[0].html"></div></VExpansionPanelText>
          </VExpansionPanel>
        </VExpansionPanels>
        <template v-else-if="parts.length > 1">
          <section v-for="part in parts" :key="part.id" class="sectionpanel">
            <h2>{{ part.title }}</h2>
            <div v-html="part.html"></div>
            <VExpansionPanels v-if="part.details" variant="accordion">
              <VExpansionPanel>
                <VExpansionPanelTitle>Optional logistics details</VExpansionPanelTitle>
                <VExpansionPanelText eager><div v-html="part.details"></div></VExpansionPanelText>
              </VExpansionPanel>
            </VExpansionPanels>
            <WorldMapAttachment
              v-if="part.id === 1"
              :files="worldMaps"
              :locations="mapLocations"
              :upload="uploadWorldMap"
              :edit="editWorldMap"
            />
          </section>
        </template>
        <div v-else ref="relationshipView" @fullscreenchange="syncNetworkFullscreen">
          <RelationshipFilters v-if="relationshipFilters" :model="relationshipFilters" @dossiers="filteredDossiers = $event" />
          <VBtn v-if="relationshipDossiers" variant="text" :aria-pressed="networkFullscreen" @click="toggleNetworkFullscreen">
            Fullscreen relationship network
          </VBtn>
          <p v-if="networkError" role="status">{{ networkError }}</p>
          <div v-html="parts[0].html"></div>
        </div>
        <VExpansionPanels v-if="relationshipDossiers || locationConnections" variant="accordion">
          <VExpansionPanel v-if="relationshipDossiers">
            <VExpansionPanelTitle>Relationship dossiers</VExpansionPanelTitle>
            <VExpansionPanelText>
              <p v-if="!(filteredDossiers ?? relationshipDossiers).length">No matching relationship dossiers.</p>
              <div v-for="edge in (filteredDossiers ?? relationshipDossiers)" :key="edge.id" class="fileline">
                <span>{{ edge.from }} &rarr; {{ edge.to }} &middot; {{ edge.type }}</span>
                <VBtn variant="text" :aria-label="'Edit ' + edge.type + ': ' + edge.from + ' to ' + edge.to" @click="edge.edit">Edit</VBtn>
              </div>
            </VExpansionPanelText>
          </VExpansionPanel>
          <VExpansionPanel v-if="locationConnections">
            <VExpansionPanelTitle>Location connections</VExpansionPanelTitle>
            <VExpansionPanelText><LocationConnections :model="locationConnections" /></VExpansionPanelText>
          </VExpansionPanel>
        </VExpansionPanels>
        <CampaignLocations v-if="campaignLocations" :model="campaignLocations" />
        <section v-if="preparation && activeStep.id === 4 && worldMaps?.length" class="sectionpanel">
          <h2>Campaign map references</h2>
          <WorldMapAttachment :files="worldMaps" :locations="mapLocations" :assign="assignMap" readonly />
        </section>
      </div>
      <div class="workfoot">
        <div>
          <component :is="wizardButton" :control-height="preparation ? undefined : 40" :kind="preparation ? undefined : 'neutral'" :class="preparation ? 'ghost' : undefined" :outlined="preparation ? undefined : true" data-action="backStep" :disabled="activeStep.id === 0">← Back</component>
          <component :is="wizardButton" :control-height="preparation ? undefined : 40" :kind="preparation ? undefined : 'secondary'" :class="preparation ? 'ghost' : undefined" data-action="exitWizard">Save &amp; Exit</component>
        </div>
        <div>
          <template v-if="activeStep.id === finalStepId">
            <button v-if="preparation" class="primary" data-action="finalize">Finalize Session Plan</button>
            <ArcanaButton kind="primary" v-else :control-height="48" data-action="finalize">Complete Session Zero</ArcanaButton>
          </template>
          <template v-else>
            <component :is="wizardButton" :control-height="preparation ? undefined : 40" :kind="preparation ? undefined : 'neutral'" :class="preparation ? 'ghost' : undefined" :outlined="preparation ? undefined : true" data-skip>Skip Step</component>
            <component :is="wizardButton" :control-height="preparation ? undefined : 40" :kind="preparation ? undefined : 'primary'" :class="preparation ? 'primary' : undefined" data-action="nextStep">{{ activeStep.id === sections.at(-1).id ? 'Review & Finalize →' : 'Next →' }}</component>
          </template>
        </div>
      </div>
    </section>
  </div>
</template>

<style scoped>
.wizard-title-row { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px; }
.wizard-title-row h1 { margin-block: 0; }
.section-completion .section-completion-toggle { width: 15rem; max-width: 100%; }

:deep(.nexus-stage:fullscreen) { width: 100vw; height: 100vh; max-height: none; }
.completion-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}
.wizard .sidebar-head.wizard-sidebar-head {
  display: grid;
  gap: 8px;
  padding: 0 8px 12px;
  margin-bottom: 8px;
}

.wizard-sidebar-controls {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.wizard .wizard-sidebar-controls .ghost {
  min-height: 44px;
  height: 44px;
}

.wizard-sidebar-controls .wizard-back {
  padding-inline: 10px;
}

.wizard .wizard-sidebar-head .eyebrow {
  margin: 0 !important;
  font-size: 11px;
  line-height: 1.4;
}

.wizard-breadcrumb {
  display: flex;
  align-items: center;
  gap: 10px;
}

.wizard .wizard-sidebar-head .wizard-session-title {
  margin: 0;
  font-size: clamp(20px, 2vw, 24px);
  line-height: 1.2;
  overflow-wrap: anywhere;
}

.wizard .wizard-sidebar-head .small {
  margin: 0;
  font-size: 13px;
  line-height: 1.4;
}

.wizard-progress {
  display: grid;
  gap: 5px;
}

.wizard .wizard-progress > .progress {
  margin: 0;
}

.wizard .wizard-workhead {
  margin-bottom: 16px;
  padding-bottom: 14px;
}

.wizard-step-title {
  width: fit-content;
  max-width: 100%;
}
</style>
