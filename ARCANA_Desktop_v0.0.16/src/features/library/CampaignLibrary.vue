<script setup>
// The campaign library. It reads the campaigns store; opening, creating and deleting are store actions. `data-open-c`
// stays on the open buttons because the DM Guide's help text uses it.
import { computed, ref } from 'vue'
import { useCampaignsStore } from '../../stores/campaigns.js'
import DeleteCampaignDialog from './DeleteCampaignDialog.vue'
import NewCampaignDialog from './NewCampaignDialog.vue'

const campaignsStore = useCampaignsStore()
const campaigns = computed(() => campaignsStore.libraryList)
const query = ref('')
const results = computed(() => {
  const search = query.value.toLowerCase()
  return campaigns.value.filter(campaign => campaign.name.toLowerCase().includes(search))
})
const creating = ref(false)
const deleting = ref(null)
</script>

<template>
  <div class="wrap">
    <section class="hero">
      <span class="sigil" aria-hidden="true"></span>
      <div class="eyebrow">Your worlds await</div>
      <h1>Select your campaign</h1>
      <p>Every world has a story. Choose yours.</p>
      <div class="ornament">◇</div>
    </section>
    <div class="headingrow">
      <div>
        <h2>Campaign library</h2>
        <p>{{ campaigns.length }} locally stored {{ campaigns.length === 1 ? 'campaign' : 'campaigns' }}</p>
      </div>
      <input id="search" v-model="query" class="search" placeholder="Search campaigns…" aria-label="Search campaigns" />
    </div>
    <div id="campaignGrid" class="grid">
      <article v-for="campaign in results" :key="campaign.id" class="card">
        <div class="cover">
          <img v-if="campaign.cover" :src="campaign.cover" alt="Campaign cover" />
          <span class="sigil" aria-hidden="true"></span>
        </div>
        <div class="cardbody">
          <div class="eyebrow">{{ campaign.demo ? 'EXAMPLE CAMPAIGN' : 'CAMPAIGN' }}</div>
          <h3>{{ campaign.name }}</h3>
          <p>{{ campaign.description || 'No description yet.' }}</p>
          <div class="meta">
            <span>{{ campaign.sessionCount }} sessions</span>
            <span class="pill" :class="{ done: campaign.ready }">{{
              campaign.ready ? 'Active' : 'Under Preparation'
            }}</span>
          </div>
          <div class="cardactions">
            <button class="primary" :data-open-c="campaign.id" @click="campaignsStore.open(campaign.id)">
              {{ campaign.ready ? 'Open Campaign' : 'Continue Setup' }} →
            </button>
            <button
              class="ghost"
              aria-label="Delete campaign"
              @click="deleting = { id: campaign.id, name: campaign.name }"
            >
              Delete
            </button>
          </div>
        </div>
      </article>
      <button class="newcard" @click="creating = true">
        <span class="plus">+</span>
        <h3>New Campaign</h3>
        <p>Every legend begins somewhere.</p>
        <span class="eyebrow">Create campaign</span>
      </button>
    </div>
    <NewCampaignDialog v-model="creating" />
    <DeleteCampaignDialog v-model="deleting" />
  </div>
</template>
