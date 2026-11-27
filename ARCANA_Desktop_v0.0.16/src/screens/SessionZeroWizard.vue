<script setup>
import WorldMapAttachment from './WorldMapAttachment.vue'

defineProps({
  campaignName: String,
  activeStep: Object,
  sections: Array,
  visitedCount: Number,
  finalStepId: Number,
  parts: Array,
  extras: String,
  worldMaps: Array,
  uploadWorldMap: Function,
})

const navigationGroups = { 0: 'Foundation', 4: 'People & table', 7: 'Story & connections' }
</script>

<template>
  <div class="wizard">
    <aside class="sidebar">
      <div class="sidebar-head">
        <button class="ghost" data-action="exitWizard">← Sessions</button>
        <div class="eyebrow" style="margin-top: 16px">{{ campaignName }}</div>
        <h2>Session Zero</h2>
        <p class="small">Campaign Foundation</p>
        <div class="progress"><div :style="{ width: visitedCount / sections.length * 100 + '%' }"></div></div>
        <p class="small progresscopy12">{{ visitedCount }} of {{ sections.length }} sections reviewed</p>
      </div>
      <nav class="stepnav" data-session-zero-nav>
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
            <span class="stepcheck">{{ section.skipped ? '–' : section.visited ? '✓' : '' }}</span>
          </button>
        </template>
      </nav>
      <div class="finalnav">
        <div class="eyebrow">Campaign Finalization</div>
        <button :data-step="finalStepId" :class="{ active: activeStep.id === finalStepId }">
          <span>◇</span><span>Review &amp; Finalize</span>
        </button>
      </div>
    </aside>
    <section class="workspace">
      <div class="workmain">
        <div class="breadcrumb"><span>Campaign / {{ campaignName }} / Session Zero</span></div>
        <div class="workhead">
          <div class="eyebrow">{{ activeStep.id === finalStepId ? 'CAMPAIGN FINALIZATION' : `STEP ${activeStep.number} / ${sections.length}` }}</div>
          <h1>{{ activeStep.title }}</h1>
          <p>{{ activeStep.description }}</p>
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
            <button class="primary" data-action="finalize">Complete Session Zero</button>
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
