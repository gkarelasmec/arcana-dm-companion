<script setup>
// Contents of the live screen's private DM context panel (the outer <aside> stays in the engine).
// model: {
//   tracker: { active, ended, round, paused, currentName, canAdvance,
//              units: [{ id, name, initiative, defeated, current, selected, canSetTurn }] },
//   party:   { title, members: [{ id, name, selected }] },   // party members not in the combat tracker
//   scratch, edition, houseRules,
//   rules:   [{ name, text }],                               // contextual rules for the current phase
// }
// #tokenSlot22 and #scratch13 are looked up by the engine, so keep them.
defineProps({
  model: { type: Object, required: true },
  dispatch: { type: Function, required: true },
})
</script>

<template>
  <div class="eyebrow">Private DM reference</div>

  <section class="sideTracker22" aria-label="Private turn tracker">
    <h3>Turn Tracker</h3>
    <template v-if="model.tracker.active">
      <div class="sideMeta22">
        Round {{ model.tracker.round }} ·
        {{ model.tracker.paused ? 'Paused' : model.tracker.currentName ? 'Current: ' + model.tracker.currentName : 'Ready' }}
      </div>
      <div class="sideControls22">
        <button type="button" class="ghost" :disabled="!model.tracker.canAdvance" @click="dispatch('tool', { tool18: 'turn', ref18: '' })">Next turn →</button>
        <button type="button" class="ghost" @click="dispatch('tool', { tool18: 'combatPause', ref18: '' })">{{ model.tracker.paused ? 'Resume' : 'Pause' }}</button>
      </div>
      <div class="sideOrder22">
        <div
          v-for="unit in model.tracker.units"
          :key="unit.id"
          class="sideUnit22"
          :class="{ current22: unit.current, defeated22: unit.defeated, selected22: unit.selected }"
        >
          <button
            type="button"
            class="sideName22"
            :aria-pressed="unit.selected"
            :aria-label="`Select ${unit.name} token on current map`"
            :title="`Select token · ${unit.name}`"
            @click="dispatch('tool', { tool18: 'focusToken22', ref18: unit.id, value18: 'unit' })"
          ><span class="sideInit22">{{ unit.initiative ?? '—' }}</span><b>{{ unit.name }}</b></button>
          <button
            type="button"
            class="sideSet22 ghost"
            :disabled="!unit.canSetTurn"
            :aria-label="`Set ${unit.name} as current turn`"
            title="Set current turn"
            @click="dispatch('tool', { tool18: 'setTurn', ref18: unit.id })"
          >{{ unit.current ? '●' : '↪' }}</button>
        </div>
        <span v-if="!model.tracker.units.length" class="small">No combatants.</span>
      </div>
    </template>
    <template v-else>
      <div class="sideMeta22">{{ model.tracker.ended ? 'Combat ended.' : 'No active combat.' }}</div>
      <div class="sideControls22">
        <button type="button" class="ghost" @click="dispatch('selectSection', 'combat')">Combat Manager</button>
      </div>
    </template>
  </section>

  <div v-if="model.party.members.length" class="sideParty22">
    <h3>{{ model.party.title }}</h3>
    <div v-for="member in model.party.members" :key="member.id" class="sideUnit22" :class="{ selected22: member.selected }">
      <button
        type="button"
        class="sideName22"
        :aria-pressed="member.selected"
        :aria-label="`Select ${member.name} token on current map`"
        :title="`Select token · ${member.name}`"
        @click="dispatch('tool', { tool18: 'focusToken22', ref18: member.id, value18: 'pc' })"
      ><span class="sideInit22">◉</span><b>{{ member.name }}</b></button>
    </div>
  </div>

  <!-- The engine docks the map's selected-token details here when the layout allows it. -->
  <div id="tokenSlot22"></div>

  <h3>Scratchpad · optional</h3>
  <textarea id="scratch13" rows="5" placeholder="Private notes…" :value="model.scratch"></textarea>
  <h3>Ruleset</h3>
  <p class="small preserve13">{{ model.edition }}</p>
  <p v-if="model.houseRules" class="preserve13">{{ model.houseRules }}</p>

  <h3>Contextual reference</h3>
  <details v-for="rule in model.rules" :key="rule.name">
    <summary>{{ rule.name }}</summary>
    <p class="small">{{ rule.text }}</p>
  </details>
  <button type="button" class="ghost" @click="dispatch('selectSection', 'rules')">Open Rules</button>
</template>
