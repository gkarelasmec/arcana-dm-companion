<script setup>
// Body of a resource card: notes, detail fields, attachments and (unless detailsOnly) live-play controls.
// card: { id, title, type, note, details: [{ label, text }], sessionNotes,
//         files: [{ id, name }], sheet: [{ id, name }],
//         status: { label, options: [{ value, disabled }] } | null,
//         canStartCombat, canOpenMap,
//         objectives: [{ index, text, checked }],
//         knowledge: [{ memberId, name, character: { value, options }, player: { value, options } }],
//         recipient: { value, options } | null }
import FileButtons from './FileButtons.vue'

const props = defineProps({
  card: { type: Object, required: true },
  dispatch: { type: Function, required: true },
  detailsOnly: { type: Boolean, default: false },
})

const runTool = (tool18, ref18, extra = {}) => props.dispatch('tool', { tool18, ref18, ...extra })
const changeKnowledge = (row, kind, event) =>
  props.dispatch('changeKnowledge', { id: props.card.id, memberId: row.memberId, kind, value: event.target.value })
</script>

<template>
  <p class="preserve13">{{ card.note }}</p>
  <div v-for="detail in card.details" :key="detail.label" class="refdetail13">
    <span>{{ detail.label }}</span>
    <p class="preserve13">{{ detail.text }}</p>
  </div>
  <div v-if="card.sessionNotes" class="refdetail13">
    <span>Session-specific notes</span>
    <p class="preserve13">{{ card.sessionNotes }}</p>
  </div>
  <div class="inline wrapline">
    <FileButtons :files="card.files" :dispatch="dispatch" />
    <FileButtons :files="card.sheet" :dispatch="dispatch" />
  </div>

  <template v-if="!detailsOnly">
    <div v-if="card.status" class="liveactions18">
      <span class="pill">{{ card.status.label }}</span>
      <button
        v-for="option in card.status.options"
        :key="option.value"
        type="button"
        class="ghost"
        :disabled="option.disabled"
        @click="runTool('resource', card.id, { value18: option.value })"
      >{{ option.value }}</button>
    </div>
    <button v-if="card.canStartCombat" type="button" class="ghost" @click="runTool('combatStart', card.id)">Start Combat</button>
    <button v-if="card.canOpenMap" type="button" class="ghost" @click="runTool('mapOpen', card.id)">Open Interactive Map</button>
    <label v-for="objective in card.objectives" :key="objective.index" class="checklabel">
      <input
        type="checkbox"
        :checked="objective.checked"
        @change="dispatch('changeObjective', { id: card.id, index: objective.index, checked: $event.target.checked })"
      >{{ objective.text }}
    </label>
    <details v-if="card.knowledge.length">
      <summary>Character / player knowledge</summary>
      <div v-for="row in card.knowledge" :key="row.memberId" class="knowledge18">
        <b>{{ row.name }}</b>
        <label>Character
          <select @change="changeKnowledge(row, 'character', $event)">
            <option v-for="option in row.character.options" :key="option" :value="option" :selected="option === row.character.value">{{ option }}</option>
          </select>
        </label>
        <label>Player
          <select @change="changeKnowledge(row, 'player', $event)">
            <option v-for="option in row.player.options" :key="option" :value="option" :selected="option === row.player.value">{{ option }}</option>
          </select>
        </label>
      </div>
    </details>
    <label v-if="card.recipient">Recipient
      <select @change="dispatch('changeRecipient', { id: card.id, value: $event.target.value })">
        <option value="">Not recorded</option>
        <option v-for="option in card.recipient.options" :key="option" :value="option" :selected="option === card.recipient.value">{{ option }}</option>
      </select>
    </label>
  </template>
</template>
