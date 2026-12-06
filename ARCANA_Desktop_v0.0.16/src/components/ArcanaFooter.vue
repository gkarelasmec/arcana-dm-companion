<script setup>
// The app's footer. Its look is still the legacy `.foot` rules, including the screens that hide it: `all: revert-layer`
// removes Vuetify's own footer styles so those rules apply. Style it here when src/styles/arcana.css goes (step 11).
import { VFooter } from 'vuetify/components/VFooter'
</script>

<template>
  <VFooter class="foot">
    <span>ARCANA / DM WORKSTATION</span>
    <span>OFFLINE · DM ONLY · PHYSICAL DICE</span>
    <span>v0.0.16 · VUE / DESKTOP PREVIEW</span>
  </VFooter>
</template>

<style scoped>
.foot {
  all: revert-layer;
}
</style>
