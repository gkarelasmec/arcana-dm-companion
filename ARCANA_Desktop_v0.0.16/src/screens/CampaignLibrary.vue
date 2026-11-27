<script setup>
import { computed, ref } from 'vue'

const props = defineProps({ campaigns: { type: Array, required: true } })
const query = ref('')
const results = computed(() => {
  const search = query.value.toLowerCase()
  return props.campaigns.filter(campaign => campaign.name.toLowerCase().includes(search))
})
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
      <input id="search" v-model="query" class="search" placeholder="Search campaigns…" aria-label="Search campaigns">
    </div>
    <div id="campaignGrid" class="grid">
      <article v-for="campaign in results" :key="campaign.id" class="card">
        <div class="cover">
          <img v-if="campaign.cover" :src="campaign.cover" alt="Campaign cover">
          <span class="sigil" aria-hidden="true"></span>
        </div>
        <div class="cardbody">
          <div class="eyebrow">{{ campaign.demo ? 'EXAMPLE CAMPAIGN' : 'CAMPAIGN' }}</div>
          <h3>{{ campaign.name }}</h3>
          <p>{{ campaign.description || 'No description yet.' }}</p>
          <div class="meta">
            <span>{{ campaign.sessionCount }} sessions</span>
            <span class="pill" :class="{ done: campaign.ready }">{{ campaign.ready ? 'Active' : 'Under Preparation' }}</span>
          </div>
          <div class="cardactions">
            <button class="primary" :data-open-c="campaign.id">{{ campaign.ready ? 'Open Campaign' : 'Continue Setup' }} →</button>
            <button class="ghost" :data-delete-c="campaign.id" aria-label="Delete campaign">Delete</button>
          </div>
        </div>
      </article>
      <button class="newcard" data-action="newCampaign">
        <span class="plus">+</span>
        <h3>New Campaign</h3>
        <p>Every legend begins somewhere.</p>
        <span class="eyebrow">Create campaign</span>
      </button>
    </div>
  </div>
</template>
