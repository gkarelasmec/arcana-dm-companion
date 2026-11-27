<template>
  <ArcanaHeader />
  <!-- The screen outlet coordinates Vue screens and the retained renderer. -->
  <main id="app" class="shell"></main>
  <ArcanaFooter />
  <dialog id="modal" class="dialog"></dialog>
  <div id="toast" class="toast hidden" role="status"></div>
</template>
<script setup>
import ArcanaHeader from './components/ArcanaHeader.vue'
import ArcanaFooter from './components/ArcanaFooter.vue'
</script>
