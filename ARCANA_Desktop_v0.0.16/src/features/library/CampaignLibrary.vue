<script setup>
// The campaign library. It reads the campaigns store; opening, creating and deleting are store actions. `data-open-c`
// stays on the open buttons because the DM Guide's help text uses it.
import { mdiDotsVertical } from '@mdi/js'
import ArcanaButton from '../../components/ArcanaButton.vue'
import { VIcon } from 'vuetify/components/VIcon'
import { VMenu } from 'vuetify/components/VMenu'
import { VList, VListItem } from 'vuetify/components/VList'
import { VSelect } from 'vuetify/components/VSelect'
import { VTextField } from 'vuetify/components/VTextField'
import { regionalLocale } from '../../composables/regionalLocale.js'
import { computed, ref } from 'vue'
import { useCampaignsStore } from '../../stores/campaigns.js'
import DeleteCampaignDialog from './DeleteCampaignDialog.vue'
import NewCampaignDialog from './NewCampaignDialog.vue'

const campaignsStore = useCampaignsStore()
const campaigns = computed(() => campaignsStore.libraryList)
const failedCovers = ref(new Map())
const query = ref('')
const status = ref('All campaigns')
const order = ref('Library order')
const byName = new Intl.Collator(regionalLocale(), { numeric: true, sensitivity: 'base' })
const results = computed(() => {
  const search = query.value.trim().normalize().toLowerCase()
  const matches = campaigns.value.filter(
    campaign =>
      campaign.name.normalize().toLowerCase().includes(search) &&
      (status.value === 'All campaigns' || campaign.ready === (status.value === 'Active')),
  )
  if (order.value === 'Name') matches.sort((a, b) => byName.compare(a.name, b.name))
  if (order.value === 'Most sessions') matches.sort((a, b) => b.sessionCount - a.sessionCount)
  return matches
})
const creating = ref(false)
const deleting = ref(null)
function requestDeletion(campaign) {
  document.getElementById('campaign-actions-' + campaign.id)?.focus({ preventScroll: true })
  deleting.value = { id: campaign.id, name: campaign.name }
}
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
      <VTextField
        id="search"
        v-model="query"
        label="Search campaigns"
        variant="outlined"
        density="compact"
        hide-details
      />
    </div>
    <div v-if="campaigns.length > 1 || status !== 'All campaigns'" class="library-options">
      <VSelect
        v-model="status"
        label="Campaign status"
        :items="['All campaigns', 'Active', 'Under Preparation']"
        variant="outlined"
        density="compact"
        hide-details
      />
      <VSelect
        v-model="order"
        label="Sort by"
        :items="['Library order', 'Name', 'Most sessions']"
        variant="outlined"
        density="compact"
        hide-details
      />
    </div>
    <p v-if="campaigns.length && !results.length" role="status">No campaigns match your search and filters.</p>
    <div id="campaignGrid" class="grid">
      <article v-for="campaign in results" :key="campaign.id" class="card">
        <div class="cover">
          <img
            v-if="campaign.cover && failedCovers.get(campaign.id) !== campaign.cover"
            :key="campaign.cover"
            :src="campaign.cover"
            alt="Campaign cover"
            @error="failedCovers.set(campaign.id, campaign.cover)"
          />
          <span class="sigil" aria-hidden="true"></span>
        </div>
        <div class="cardbody">
          <div class="eyebrow">{{ campaign.demo ? 'EXAMPLE CAMPAIGN' : 'CAMPAIGN' }}</div>
          <h3>{{ campaign.name }}</h3>
          <p>{{ campaign.description || 'No description yet.' }}</p>
          <div class="meta">
            <span>{{ campaign.sessionCount }} {{ campaign.sessionCount === 1 ? 'session' : 'sessions' }}</span>
            <span class="pill" :class="{ done: campaign.ready }">{{
              campaign.ready ? 'Active' : 'Under Preparation'
            }}</span>
          </div>
          <div class="cardactions">
            <button class="primary" :data-open-c="campaign.id" @click="campaignsStore.open(campaign.id)">
              {{ campaign.ready ? 'Open Campaign' : 'Continue Setup' }} →
            </button>
            <VMenu location="bottom end">
              <template #activator="{ props }">
                <ArcanaButton
                  v-bind="props"
                  :id="'campaign-actions-' + campaign.id"
                  :aria-label="'Actions for ' + campaign.name"
                  icon
                  kind="utility"
                >
                  <VIcon :icon="mdiDotsVertical" />
                </ArcanaButton>
              </template>
              <VList density="compact" role="menu" :aria-label="'Actions for ' + campaign.name">
                <VListItem role="menuitem" title="Delete campaign" @click="requestDeletion(campaign)" />
              </VList>
            </VMenu>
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

<style scoped>
.library-options {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 12rem), 1fr));
  gap: 8px;
  margin-block: 8px;
}
</style>
