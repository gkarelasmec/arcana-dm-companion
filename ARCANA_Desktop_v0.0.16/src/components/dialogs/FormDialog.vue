<script setup>
// Simple form dialog rendered inside the shared <dialog id="modal"> element.
// fields: list of items, each one of
//   { name, label?, type?: 'text' | 'number' | 'textarea' | 'select', value?, options?, rows?, placeholder?, min? }
//   { type: 'note', text }                 a small explanatory paragraph
//   { group: [<field>, ...] }              fields laid out together in the "fields" grid
// onApply receives { [field.name]: value }; returning false keeps the dialog open,
// returning { error: 'text' } keeps it open and shows the message.
import { reactive, ref } from 'vue'
import FormField from './FormField.vue'

const props = defineProps({
  title: { type: String, required: true },
  fields: { type: Array, required: true },
  onApply: { type: Function, required: true },
})

const controls = props.fields.flatMap(item => (item.group ? item.group : item.type === 'note' ? [] : [item]))
const error = ref('')
const apply = () => {
  const result = props.onApply(values)
  error.value = result && result.error ? result.error : ''
}
const values = reactive(Object.fromEntries(controls.map(field => [field.name, field.value ?? ''])))
</script>

<template>
  <h2>{{ title }}</h2>
  <template v-for="(item, index) in fields" :key="index">
    <p v-if="item.type === 'note'" class="small">{{ item.text }}</p>
    <div v-else-if="item.group" class="fields">
      <FormField v-for="field in item.group" :key="field.name" :field="field" :values="values" />
    </div>
    <FormField v-else :field="item" :values="values" />
  </template>
  <p v-if="error" class="maperr21" role="alert">{{ error }}</p>
  <div class="actions">
    <button type="button" class="ghost" data-action="closeModal">Cancel</button>
    <button type="button" class="primary" @click="apply">Apply</button>
  </div>
</template>
