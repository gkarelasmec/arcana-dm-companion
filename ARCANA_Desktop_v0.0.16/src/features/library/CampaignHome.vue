<script setup>
// The main menu. It reads the campaigns store. Opening the last campaign and creating one are store actions;
// "Open Campaign" and "Import Campaign" still go to the engine through `data-action` (navigation is shell work, step 5;
// import belongs to backups). `data-open-c` stays on "Continue campaign" because the DM Guide's help text uses it.
import { computed, ref } from 'vue'
import { useCampaignsStore } from '../../stores/campaigns.js'
import NewCampaignDialog from './NewCampaignDialog.vue'

const campaigns = useCampaignsStore()
const recent = computed(() => campaigns.homeRecent)
const campaignCount = computed(() => campaigns.list.length)
const creating = ref(false)

const actions = [
  {
    id: 'openLibrary',
    title: 'Open Campaign',
    description: 'Browse your local campaign library.',
    path: 'M3 7h7l2 3h9v10H3zM3 7V4h8l2 3h8v3',
  },
  {
    id: 'newCampaign',
    title: 'New Campaign',
    description: 'Establish a new world and its foundation.',
    path: 'M12 4v16M4 12h16',
  },
  {
    id: 'importCampaign',
    title: 'Import Campaign',
    description: 'Restore a private ARCANA campaign package.',
    path: 'M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5',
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
      </div>
      <button class="primary" :data-open-c="recent.id" @click="campaigns.open(recent.id)">
        {{ recent.ready ? 'Open campaign overview' : 'Continue foundation' }} →
      </button>
    </section>
    <div class="headingrow">
      <h2>Your workspace</h2>
      <span class="small">{{ campaignCount }} local campaign(s)</span>
    </div>
    <div class="home10-grid">
      <button
        v-for="action in actions"
        :key="action.id"
        :data-action="engineActions.has(action.id) ? action.id : undefined"
        @click="choose(action)"
      >
        <svg
          class="ico10"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="1.5"
          stroke-linecap="round"
          stroke-linejoin="round"
          aria-hidden="true"
        >
          <path :d="action.path" /></svg
        ><strong>{{ action.title }}</strong
        ><small>{{ action.description }}</small>
      </button>
    </div>
    <NewCampaignDialog v-model="creating" />
  </div>
</template>
