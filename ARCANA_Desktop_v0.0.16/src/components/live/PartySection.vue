<script setup>
// "Party & Characters": roster with private notes and optional live HP tracking.
// page: { members: [{ id, name, present, summary, state: [{ key, value }],
//                     sheet: [{ id, name }], token: [{ id, name }], backstory: [{ id, name }] }],
//         tracked: [<HitPointPanel unit>] }
import FileButtons from './FileButtons.vue'
import HitPointPanel from './HitPointPanel.vue'

defineProps({
  page: { type: Object, required: true },
  dispatch: { type: Function, required: true },
})
</script>

<template>
  <h2>Party &amp; Characters</h2>
  <section v-for="member in page.members" :key="member.id" class="sectionpanel">
    <h3>{{ member.name }} <small>{{ member.present ? 'Present' : 'Absent' }}</small></h3>
    <p>{{ member.summary }}</p>
    <p v-for="entry in member.state" :key="entry.key" class="preserve13"><b>{{ entry.key }}:</b> {{ entry.value }}</p>
    <div class="inline wrapline">
      <FileButtons :files="member.sheet" :dispatch="dispatch" />
      <FileButtons :files="member.token" :dispatch="dispatch" />
      <FileButtons :files="member.backstory" :dispatch="dispatch" />
    </div>
  </section>
  <p v-if="!page.members.length">No roster recorded.</p>

  <h3>Optional live tracking</h3>
  <section v-for="unit in page.tracked" :key="unit.id" class="sectionpanel">
    <HitPointPanel :unit="unit" :dispatch="dispatch" />
  </section>
</template>
