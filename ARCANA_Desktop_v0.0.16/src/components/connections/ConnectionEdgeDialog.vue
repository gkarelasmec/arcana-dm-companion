<script setup>
// Create / edit the relationship between two nodes of the connections graph.
import { reactive, ref } from 'vue'

const props = defineProps({
  title: { type: String, required: true },
  subtitle: { type: String, default: '' },
  existing: Boolean,
  relationTypes: { type: Array, default: () => [] },
  visibilities: { type: Array, default: () => [] },
  initial: { type: Object, required: true },
  onApply: { type: Function, required: true },
})

const values = reactive({ type: '', visibility: 'DM Only', notes: '', ...props.initial })
const error = ref('')
const submit = remove => {
  const result = props.onApply({ ...values, remove })
  error.value = result && result.error ? result.error : ''
}
</script>

<template>
  <h2>{{ title }}</h2>
  <p>{{ subtitle }}</p>
  <div class="nxdetail">
    <label>
      Relationship / connection name
      <input v-model="values.type" list="nxrels" placeholder="Mentor, sibling, rival… or your own label" autofocus @keydown.enter="submit(false)" />
      <datalist id="nxrels"><option v-for="t in relationTypes" :key="t" :value="t" /></datalist>
    </label>
    <label>
      Visibility
      <select v-model="values.visibility"><option v-for="v in visibilities" :key="v">{{ v }}</option></select>
    </label>
    <label>Relationship notes<textarea v-model="values.notes"></textarea></label>
    <p v-if="error" class="maperr21" role="alert">{{ error }}</p>
    <div class="actions">
      <button type="button" class="ghost" data-action="closeModal">Cancel</button>
      <button v-if="existing" type="button" class="danger" @click="submit(true)">Remove link</button>
      <button type="button" class="primary" @click="submit(false)">Save Relationship</button>
    </div>
  </div>
</template>
