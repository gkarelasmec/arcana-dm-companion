<script setup>
// Attachment buttons: audio files open the audio manager, other files open the viewer,
// and shareable files also get a "Present…" button when a player screen is available.
// files: [{ id, name, audio, presentable }]
defineProps({
  files: { type: Array, required: true },
  dispatch: { type: Function, required: true },
})
</script>

<template>
  <template v-for="file in files" :key="file.id">
    <button v-if="file.audio" type="button" class="ghost" @click="dispatch('openAudio', file.id)">♫ {{ file.name }}</button>
    <template v-else>
      <button type="button" class="ghost" @click="dispatch('viewAsset', { id: file.id, name: file.name })">{{ file.name }}</button>
      <button v-if="file.presentable" type="button" class="ghost p15previewbutton" @click="dispatch('openPlayerScreen', file.id)">Present…</button>
    </template>
  </template>
</template>
