<script setup>
// The main menu. It reads the campaigns store. Opening the last campaign and creating one are store actions;
// "Open Campaign" and "Import Campaign" still go to the engine through `data-action` (navigation is shell work, step 5;
// import belongs to backups). `data-open-c` stays on "Continue campaign" because the DM Guide's help text uses it.
import { mdiFolderOpenOutline, mdiPlus, mdiTrayArrowDown } from '@mdi/js'
import { VCard } from 'vuetify/components/VCard'
import { VIcon } from 'vuetify/components/VIcon'
import { computed, ref } from 'vue'
import { useCampaignsStore } from '../../stores/campaigns.js'
import NewCampaignDialog from './NewCampaignDialog.vue'

const campaigns = useCampaignsStore()
const recent = computed(() => campaigns.homeRecent)
const campaignCount = computed(() => campaigns.list.length)
const firstCampaign = computed(() => campaigns.list.every(campaign => campaign.demo))
const creating = ref(false)

const actions = [
  {
    id: 'openLibrary',
    title: 'Open Campaign',
    description: 'Browse your local campaign library.',
    icon: mdiFolderOpenOutline,
  },
  {
    id: 'newCampaign',
    title: 'New Campaign',
    description: 'Establish a new world and its foundation.',
    icon: mdiPlus,
  },
  {
    id: 'importCampaign',
    title: 'Import Campaign',
    description: 'Restore a private ARCANA campaign package.',
    icon: mdiTrayArrowDown,
  },
]
// The engine handles these two; New Campaign opens this screen's dialog.
const engineActions = new Set(['openLibrary', 'importCampaign'])

function choose(action) {
  if (action.id === 'newCampaign') creating.value = true
}
</script>

<template>
  <div class="home10">
    <section class="home10-intro">
      <div>
        <div class="eyebrow">The Dungeon Master's Atelier</div>
        <h1>Your adventure awaits.</h1>
        <p>Build a world, prepare the next chapter, and keep every thread within reach.</p>
      </div>
      <div class="home10-seal" role="img" aria-label="ARCANA official logo">
        <span class="arcana-lockup" aria-hidden="true"></span>
      </div>
    </section>
    <section v-if="recent" class="home10-recent">
      <div>
        <div class="eyebrow">Last opened campaign</div>
        <h2>{{ recent.name }}</h2>
        <p>
          {{ recent.sessionCount }} adventure {{ recent.sessionCount === 1 ? 'session' : 'sessions' }} ·
          {{ recent.ready ? 'Campaign ready' : 'Foundation in progress' }}
        </p>
        <p v-if="recent.nextSession" class="small">
          Session {{ String(recent.nextSession.number).padStart(2, '0') }} {{ recent.nextSession.title }} &middot;
          {{ recent.nextSession.status }}
        </p>
      </div>
      <button class="primary" :data-open-c="recent.id" @click="campaigns.open(recent.id)">
        {{ recent.ready ? 'Open campaign overview' : 'Continue foundation' }} →
      </button>
    </section>
    <div class="headingrow">
      <h2>Your workspace</h2>
      <span class="small">{{ campaignCount }} local {{ campaignCount === 1 ? 'campaign' : 'campaigns' }}</span>
    </div>
    <p v-if="firstCampaign" class="small">Create your first campaign or import a private ARCANA campaign package.</p>
    <div class="home10-grid">
      <VCard
        class="workspace-card"
        tag="button"
        type="button"
        variant="flat"
        v-for="action in actions"
        :key="action.id"
        :data-action="engineActions.has(action.id) ? action.id : undefined"
        @click="choose(action)"
      >
        <span class="workspace-card-content">
          <VIcon :icon="action.icon" class="ico10" aria-hidden="true" />
          <strong>{{ action.title }}</strong>
          <small>{{ action.description }}</small>
        </span>
      </VCard>
    </div>
    <NewCampaignDialog v-model="creating" />
  </div>
</template>

<style scoped>
.home10-grid .workspace-card {
  padding: 22px;
  border: 1px solid var(--line);
  text-align: start;
}
.workspace-card-content {
  display: grid;
  justify-items: start;
  gap: 7px;
}
.home10-grid .workspace-card:hover {
  border-color: var(--gold);
}
.home10-grid .workspace-card:focus-visible {
  outline: 2px solid rgb(var(--v-arcana-focus-ring));
}
</style>
