<script setup>
import { ref } from 'vue'

const props = defineProps({
  campaignName: String,
  sessionNumber: Number,
  sessionTitle: String,
  snapshot: Object,
  replay: Boolean,
  attendance: Array,
  opening: String,
  scenes: Array,
  profile: String,
  profiles: Array,
})
const emit = defineEmits(['attendance', 'opening'])
const selected = ref([...props.attendance])
const minimum = Number(props.snapshot.foundation?.minimum) || 0
const profileDescriptions = [
  'Full immersion · two windows',
  'Selective presentation · two windows',
  'Private companion · one window',
]

function changeAttendance() {
  emit('attendance', [...selected.value])
}
</script>

<template>
  <div class="wrap launch13">
    <div class="breadcrumb">
      <button data-l13="cancelLaunch" class="ghost">← Sessions</button>
      <span>{{ campaignName }} / Session {{ sessionNumber }}</span>
    </div>
    <div class="banner">
      <div>
        <div class="eyebrow">{{ replay ? 'Replay Session' : 'Game Mode Foundation' }}</div>
        <h1>{{ sessionTitle }}</h1>
        <p v-if="replay">Start again from the original preparation. Previous gameplay will be archived only when you launch.</p>
        <p v-else>Confirm your table. Your preparation is already here.</p>
      </div>
      <span class="sigil" aria-hidden="true"></span>
    </div>
    <div v-if="snapshot.legacySupplement" class="notice">Older plan: missing snapshot fields are supplemented from current preparation. Review before launch. Original preparation is preserved.</div>
    <div class="launchgrid13">
      <section class="sectionpanel">
        <h2>Player attendance</h2>
        <label v-for="member in snapshot.party" :key="member.id" class="attend13">
          <input v-model="selected" type="checkbox" :value="member.id" @change="changeAttendance">
          <span>
            <b>{{ member.name }}</b>
            <small>{{ [member.player, member.species, member.cls, member.level ? 'Level ' + member.level : ''].filter(Boolean).join(' · ') }}</small>
          </span>
        </label>
        <p v-if="!snapshot.party.length" class="small">No roster recorded. You may still start.</p>
        <p id="attendanceCount13" class="small">
          {{ selected.length }} / {{ snapshot.party.length }} present<span v-if="minimum"> · Agreed minimum {{ minimum }}</span><span v-if="minimum > selected.length"> · Below agreed minimum — DM may proceed.</span>
        </p>
        <h2>Opening scene</h2>
        <select id="opening13" aria-label="Opening scene" :value="opening" @change="emit('opening', $event.target.value)">
          <option value="">Free start / no active scene</option>
          <option v-for="scene in scenes" :key="scene.id" :value="scene.id">{{ scene.label }}</option>
        </select>
      </section>
      <section class="sectionpanel">
        <h2>DM Experience</h2>
        <button
          v-for="(option, index) in profiles"
          :key="option"
          class="profile13"
          :class="{ chosen13: profile === option }"
          :data-profile13="option"
          :aria-pressed="profile === option"
        ><b>{{ option }}</b><span>{{ profileDescriptions[index] }}</span></button>
        <p class="small">Player Screen opens blank in Digital and Hybrid. All tools remain private by default.</p>
      </section>
    </div>
    <section class="sectionpanel">
      <h2>Ready to play</h2>
      <p>{{ snapshot.resources.length }} prepared resources · {{ scenes.length }} scenes · {{ snapshot.party.length }} characters</p>
      <p class="small">Live workspace · narrative, party, combat, maps, rules, audio, journal and time. All player-facing content starts private.</p>
      <div class="actions">
        <button class="ghost" data-l13="cancelLaunch">Cancel</button>
        <button class="primary" data-l13="start">{{ replay ? 'Replay from beginning →' : 'Launch Game Mode →' }}</button>
      </div>
    </section>
  </div>
</template>
