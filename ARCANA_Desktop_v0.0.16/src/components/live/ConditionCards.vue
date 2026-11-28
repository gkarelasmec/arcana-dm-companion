<script setup>
// Active-effects summary for a set of conditions.
// cards: { plain } | { title, items: [{ name, text }], concentrationEnds }   (see domain/conditions.js)
defineProps({
  cards: { type: Object, required: true },
})
</script>

<template>
  <div class="cond20">
    <template v-if="cards.plain !== undefined">
      <strong>{{ cards.plain }}</strong>
      <p>Use the selected edition / house rules for effects.</p>
    </template>
    <template v-else>
      <strong>{{ cards.title }}</strong>
      <p v-for="item in cards.items" :key="item.name"><b>{{ item.name }}</b> — {{ item.text }}</p>
      <p v-if="cards.concentrationEnds"><b>Concentration must end.</b></p>
      <small>SRD 5.2.1 · Apply situational effects and house rules at the table.</small>
    </template>
  </div>
</template>
