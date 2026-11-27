<script setup>
import { ref } from 'vue'

const props = defineProps({
  files: { type: Array, required: true },
  upload: { type: Function, required: true },
})
const pending = ref(false)
const error = ref('')
const accept = '.png,.jpg,.jpeg,.webp,.pdf'

async function selectMap(event) {
  const file = event.target.files[0]
  event.target.value = ''
  if (!file || pending.value) return
  if (!/\.(png|jpe?g|webp|pdf)$/i.test(file.name)) {
    error.value = 'Choose a PNG, JPEG, WebP, or PDF map.'
    return
  }
  error.value = ''
  pending.value = true
  try {
    await props.upload(file)
  } finally {
    pending.value = false
  }
}
</script>

<template>
  <div class="attach">
    <label class="drop" for="world-map-file">
      <span>{{ files.length ? 'Replace world map' : 'Upload world map' }}</span>
      <small>PNG, JPEG, WebP, PDF</small>
      <input id="world-map-file" type="file" :accept="accept" :disabled="pending" @change="selectMap">
    </label>
    <p v-if="error" role="alert">{{ error }}</p>
    <div v-for="(file, index) in files" :key="file.id" class="fileline">
      <span>{{ file.name }} <small>({{ Math.ceil(file.size / 1024) }} KB)</small></span>
      <button type="button" :data-viewasset="file.id" :data-filename="file.name">Open</button>
      <button type="button" class="ghost" :disabled="pending" data-delrow="worldMapFiles" :data-index="index" aria-label="Remove world map">×</button>
    </div>
  </div>
</template>
