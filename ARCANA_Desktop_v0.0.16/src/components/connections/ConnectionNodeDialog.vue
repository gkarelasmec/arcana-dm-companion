<script setup>
// Add / edit a player character or an NPC / entity node of the connections graph.
import { reactive, ref } from 'vue'

const props = defineProps({
  title: { type: String, required: true },
  pc: Boolean,
  canDelete: Boolean,
  kinds: { type: Array, default: () => [] },
  initial: { type: Object, required: true },
  onApply: { type: Function, required: true },
})

const values = reactive({ name: '', player: '', kind: 'NPC', notes: '', ...props.initial })
const error = ref('')
const submit = remove => {
  const result = props.onApply({ ...values, remove })
  error.value = result && result.error ? result.error : ''
}
</script>

<template>
  <h2>{{ title }}</h2>
  <div class="nxdetail">
    <label>Name<input v-model="values.name" placeholder="Character or NPC name" autofocus @keydown.enter="submit(false)" /></label>
    <label v-if="pc">Player name<input v-model="values.player" /></label>
    <label v-else>
      Entity type
      <input v-model="values.kind" list="nxkinds" />
      <datalist id="nxkinds"><option v-for="k in kinds" :key="k" :value="k" /></datalist>
    </label>
    <label>Private notes<textarea v-model="values.notes"></textarea></label>
    <p v-if="error" class="maperr21" role="alert">{{ error }}</p>
    <div class="actions">
      <button type="button" class="ghost" data-action="closeModal">Cancel</button>
      <button v-if="canDelete" type="button" class="danger" @click="submit(true)">Delete entity</button>
      <button type="button" class="primary" @click="submit(false)">Save</button>
    </div>
  </div>
</template>
