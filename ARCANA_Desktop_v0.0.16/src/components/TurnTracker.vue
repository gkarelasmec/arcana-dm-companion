<script setup>
import { computed } from 'vue'
const props = defineProps({ model: { type: Object, required: true } })
const c = computed(() => props.model)
const current = computed(() => c.value.units.find(u => u.id === c.value.turn))
const blocked = computed(() => c.value.ended || c.value.paused || !c.value.units.some(u => !u.defeated))
</script>
<template>
  <section class="tracker21" aria-label="Turn tracker">
    <div class="trackerhead21"><div><strong>Turn Tracker</strong><span class="small">Round {{ c.round }} · {{ c.ended ? 'Ended' : c.paused ? 'Paused' : current ? 'Current: '+current.name : 'Ready' }}</span></div>
      <div class="inline wrapline"><button type="button" class="ghost" data-tool18="turn" :disabled="blocked">Next turn →</button><button type="button" class="ghost" data-tool18="combatPause" :disabled="c.ended">{{ c.paused ? 'Resume' : 'Pause' }}</button><button type="button" class="ghost" data-tool18="combatEnd" :disabled="c.ended">End combat</button></div>
    </div>
    <div class="turnstrip21" aria-label="Initiative order"><button v-for="u in c.units" :key="u.id" type="button" data-tool18="setTurn" :data-ref18="u.id" class="turnchip21" :class="{active21:u.id===c.turn,defeated21:u.defeated}" :disabled="c.ended||c.paused||u.defeated" :aria-current="u.id===c.turn?'true':undefined" :title="u.name+' · Initiative '+(u.initiative??'not set')"><span>{{ u.initiative??'—' }}</span><b>{{ u.name }}</b><small v-if="u.defeated">Defeated</small></button><span v-if="!c.units.length" class="small">No combatants yet.</span></div>
  </section>
</template>
