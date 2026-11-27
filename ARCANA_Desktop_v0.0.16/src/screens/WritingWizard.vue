<script setup>
import { nextTick, ref } from 'vue'
import FocusModeButton from '../components/FocusModeButton.vue'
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
  finalStepId: Number,
  finalDescription: String,
  parts: Array,
  extras: String,
  worldMaps: Array,
  uploadWorldMap: Function,
})

const navigationGroups = props.preparation
  ? { 0: 'Orientation', 3: 'Story & world', 6: 'Challenges & objectives', 9: 'Rewards & presentation' }
  : { 0: 'Foundation', 4: 'People & table', 7: 'Story & connections' }
const focused = ref(props.initialFocus)
const sidebarDock = ref(null)
const workspaceDock = ref(null)
const descriptionDismissed = ref(false)

async function toggleFocus() {
  focused.value = !focused.value
  props.onFocusChange(focused.value)
  await nextTick()
  const target = focused.value ? workspaceDock.value : sidebarDock.value
  target?.$el.focus({ preventScroll: true })
}
</script>

<template>
  <div class="wizard">
    <aside class="sidebar">
      <div class="sidebar-head wizard-sidebar-head">
        <button class="ghost" data-action="exitWizard">← Sessions</button>
        <div class="eyebrow">{{ campaignName }}</div>
        <div class="wizard-session-title">
          <FocusModeButton ref="sidebarDock" :active="focused" @toggle="toggleFocus" />
          <h2>{{ sessionLabel }}</h2>
        </div>
        <p class="small wizard-session-mode">{{ preparation ? 'Preparation mode' : 'Campaign Foundation' }}</p>
        <div class="wizard-progress">
          <div class="progress"><div :style="{ width: visitedCount / sections.length * 100 + '%' }"></div></div>
          <p class="small progresscopy12">{{ visitedCount }} of {{ sections.length }} sections reviewed{{ preparation ? ' · optional' : '' }}</p>
        </div>
      </div>
      <nav class="stepnav" data-vue-writing-nav>
        <template v-for="section in sections" :key="section.id">
          <div v-if="navigationGroups[section.id]" class="navgroup10">{{ navigationGroups[section.id] }}</div>
          <button
            type="button"
            :data-step="section.id"
            :title="section.description"
            :aria-description="section.description"
            :class="{ active: activeStep.id === section.id }"
            :aria-current="activeStep.id === section.id ? 'step' : undefined"
          >
            <span class="stepindex">{{ section.number }}</span>
            <span>{{ section.title }}</span>
            <span class="stepcheck">{{ section.skipped ? '–' : section.visited ? '✓' : '' }}</span>
          </button>
        </template>
      </nav>
      <div class="finalnav">
        <div class="eyebrow">{{ preparation ? 'Session Finalization' : 'Campaign Finalization' }}</div>
        <button :data-step="finalStepId" :title="finalDescription" :aria-description="finalDescription" :class="{ active: activeStep.id === finalStepId }">
          <span>◇</span><span>Review &amp; Finalize</span>
        </button>
      </div>
    </aside>
    <section class="workspace">
      <div class="workmain" :class="{ 'nexus-wide': wide }">
        <div class="breadcrumb wizard-breadcrumb">
          <FocusModeButton v-if="focused" ref="workspaceDock" :active="focused" @toggle="toggleFocus" />
          <span>Campaign / {{ campaignName }} / {{ sessionLabel }}</span>
        </div>
        <div class="workhead wizard-workhead">
          <div class="eyebrow">{{ activeStep.id === finalStepId ? (preparation ? 'SESSION FINALIZATION' : 'CAMPAIGN FINALIZATION') : `STEP ${activeStep.number} / ${sections.length}` }}</div>
          <div
            class="wizard-step-title"
            :class="{ 'description-dismissed': descriptionDismissed }"
            @mouseleave="descriptionDismissed = false"
            @keydown.esc.stop="descriptionDismissed = true"
          >
            <h1 tabindex="-1" aria-describedby="wizard-step-description" @blur="descriptionDismissed = false">{{ activeStep.title }}</h1>
            <span id="wizard-step-description" class="step-description" role="tooltip">{{ activeStep.description }}</span>
          </div>
        </div>
        <template v-if="parts.length > 1">
          <section v-for="part in parts" :key="part.id" class="sectionpanel">
            <h2>{{ part.title }}</h2>
            <div v-html="part.html"></div>
            <WorldMapAttachment
              v-if="part.id === 1"
              :files="worldMaps"
              :upload="uploadWorldMap"
            />
          </section>
        </template>
        <div v-else v-html="parts[0].html"></div>
        <div v-if="extras" v-html="extras"></div>
      </div>
      <div class="workfoot">
        <div>
          <button class="ghost" data-action="backStep" :disabled="activeStep.id === 0">← Back</button>
          <button class="ghost" data-action="exitWizard">Save &amp; Exit</button>
        </div>
        <div>
          <template v-if="activeStep.id === finalStepId">
            <button class="primary" data-action="finalize">{{ preparation ? 'Finalize Session Plan' : 'Complete Session Zero' }}</button>
          </template>
          <template v-else>
            <button class="ghost" data-skip>Skip Step</button>
            <button class="primary" data-action="nextStep">{{ activeStep.id === sections.at(-1).id ? 'Review & Finalize →' : 'Next →' }}</button>
          </template>
        </div>
      </div>
    </section>
  </div>
</template>

<style scoped>
.wizard .sidebar-head.wizard-sidebar-head {
  display: grid;
  gap: 8px;
  padding: 0 8px 12px;
  margin-bottom: 8px;
}

.wizard-sidebar-head > button {
  justify-self: start;
}

.wizard .wizard-sidebar-head .eyebrow {
  margin: 0 !important;
  font-size: 11px;
  line-height: 1.4;
}

.wizard-session-title,
.wizard-breadcrumb {
  display: flex;
  align-items: center;
  gap: 10px;
}

.wizard .wizard-session-title h2 {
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
  position: relative;
  width: fit-content;
  max-width: 100%;
}

.step-description {
  position: absolute;
  z-index: 10;
  inset-block-start: 100%;
  inset-inline-start: 0;
  width: max-content;
  max-width: min(32rem, 80vw);
  padding: 8px 12px;
  color: var(--text);
  background: var(--input10, #161414);
  border: 1px solid var(--line);
  border-radius: 6px;
  font-size: 14px;
  line-height: 1.45;
  visibility: hidden;
}

.wizard-step-title:not(.description-dismissed):hover .step-description,
.wizard-step-title:not(.description-dismissed):has(h1:focus-visible) .step-description {
  visibility: visible;
}
</style>
