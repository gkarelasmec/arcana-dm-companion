<template>
  <ArcanaHeader />
  <!-- The screen outlet coordinates Vue screens and the retained renderer. -->
  <main id="app" class="shell"></main>
  <ArcanaFooter />
  <dialog id="modal" class="dialog"></dialog>
  <DialogHost />
  <ArcanaToast />
</template>
<script setup>
import ArcanaHeader from './components/ArcanaHeader.vue'
import ArcanaFooter from './components/ArcanaFooter.vue'
import ArcanaToast from './components/ArcanaToast.vue'
import DialogHost from './components/DialogHost.vue'
</script>
