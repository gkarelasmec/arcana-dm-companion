<script setup>
import { nextTick, ref } from 'vue'
import ArcanaTooltip from '../components/ArcanaTooltip.vue'
import FocusModeButton from '../components/FocusModeButton.vue'
import PlayerPreparationKit from '../components/PlayerPreparationKit.vue'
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
  playerKit: Object,
  worldMaps: Array,
  uploadWorldMap: Function,
})

const navigationGroups = props.preparation
  ? { 0: 'Orientation', 3: 'Story & world', 6: 'Challenges & objectives', 9: 'Rewards & presentation' }
  : { 0: 'Foundation', 4: 'People & table', 7: 'Story & connections' }
const focused = ref(props.initialFocus)
const sidebarDock = ref(null)
const workspaceDock = ref(null)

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
        <div class="wizard-sidebar-controls">
          <button class="ghost wizard-back" data-action="exitWizard">← Sessions</button>
          <FocusModeButton ref="sidebarDock" :active="focused" @toggle="toggleFocus" />
        </div>
        <div class="eyebrow">{{ campaignName }}</div>
        <h2 class="wizard-session-title">{{ sessionLabel }}</h2>
        <p class="small wizard-session-mode">{{ preparation ? 'Preparation mode' : 'Campaign Foundation' }}</p>
        <div class="wizard-progress">
          <div class="progress"><div :style="{ width: visitedCount / sections.length * 100 + '%' }"></div></div>
          <p class="small progresscopy12">{{ visitedCount }} of {{ sections.length }} sections reviewed{{ preparation ? ' · optional' : '' }}</p>
        </div>
      </div>
      <nav class="stepnav" data-vue-writing-nav>
        <template v-for="section in sections" :key="section.id">
          <div v-if="navigationGroups[section.id]" class="navgroup10">{{ navigationGroups[section.id] }}</div>
          <ArcanaTooltip v-slot="{ trigger }" :text="section.description">
            <button
              type="button"
              :data-step="section.id"
              v-bind="trigger"
              :class="{ active: activeStep.id === section.id }"
              :aria-current="activeStep.id === section.id ? 'step' : undefined"
            >
              <span class="stepindex">{{ section.number }}</span>
              <span>{{ section.title }}</span>
              <span class="stepcheck">{{ section.skipped ? '–' : section.visited ? '✓' : '' }}</span>
            </button>
          </ArcanaTooltip>
        </template>
      </nav>
      <div class="finalnav">
        <div class="eyebrow">{{ preparation ? 'Session Finalization' : 'Campaign Finalization' }}</div>
        <ArcanaTooltip v-slot="{ trigger }" :text="finalDescription">
          <button v-bind="trigger" :data-step="finalStepId" :class="{ active: activeStep.id === finalStepId }">
            <span>◇</span><span>Review &amp; Finalize</span>
          </button>
        </ArcanaTooltip>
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
          <ArcanaTooltip v-slot="{ trigger }" :text="activeStep.description">
            <h1 v-bind="trigger" class="wizard-step-title" tabindex="-1">{{ activeStep.title }}</h1>
          </ArcanaTooltip>
        </div>
        <PlayerPreparationKit v-if="playerKit && activeStep.id === 4" v-bind="playerKit" />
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
        <PlayerPreparationKit v-if="playerKit && activeStep.id !== 4" v-bind="playerKit" />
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
