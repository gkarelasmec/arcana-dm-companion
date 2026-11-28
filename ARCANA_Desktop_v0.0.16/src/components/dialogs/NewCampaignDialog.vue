<script setup>
// "New Campaign" form. onApply receives { name, description }; returning { error } keeps the dialog open.
import { ref } from 'vue'

const props = defineProps({
  onApply: { type: Function, required: true },
})

const name = ref('')
const description = ref('')
const error = ref('')

function submit() {
  const result = props.onApply({ name: name.value, description: description.value })
  error.value = result && result.error ? result.error : ''
}
</script>

<template>
  <h2>New Campaign</h2>
  <p>Start with a title. The mandatory Session Zero will establish everything else.</p>
  <form @submit.prevent="submit">
    <div class="fields">
      <div class="field">
        <label for="newName">Campaign title</label>
        <input id="newName" v-model="name" required maxlength="120" placeholder="Enter campaign name" autofocus>
      </div>
      <div class="field">
        <label for="newDescription">Short description <span class="optional">Optional</span></label>
        <textarea id="newDescription" v-model="description" placeholder="A glimpse of the world…"></textarea>
      </div>
    </div>
    <div id="modalError" class="error">{{ error }}</div>
    <div class="actions">
      <button type="button" class="ghost" data-action="closeModal">Cancel</button>
      <button type="submit" class="primary">Create &amp; Begin Session 0 →</button>
    </div>
  </form>
</template>
