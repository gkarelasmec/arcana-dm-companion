<script setup>
const props = defineProps({model: {type:Object,required:true}})
const actions = [['action','Action'],['bonus','B. Action'],['reaction','Reaction']]
</script>
<template>
  <div class="economy23"><div class="small"><b>Turn resources</b> · {{ model.current?'Current turn':'Own turn / reactions' }}{{ model.blocked?' · Incapacitated':'' }}</div>
    <div class="economybuttons23"><button v-for="[key,label] in actions" :key="key" type="button" class="ghost" data-tool18="economy23" :data-ref18="model.id" :data-combat18="model.combat?'1':'0'" :data-value18="key" :aria-pressed="String(!!model.used[key])" :data-state25="model.used[key]?'used':model.blocked?'blocked':'ready'" :disabled="model.blocked&&!model.used[key]">{{label}} · {{model.used[key]?'Used':model.blocked?'Blocked':'Ready'}}</button></div>
    <div class="move23"><span>Movement <b>{{model.moved}}{{model.limit===null?' ft used':' / '+model.limit+' ft'}}</b></span><button class="ghost" type="button" data-tool18="movement23" :data-ref18="model.id" :data-combat18="model.combat?'1':'0'">Edit</button><button v-if="model.limit!==null&&model.moved+5<=model.limit" class="ghost" type="button" data-tool18="moveFive23" :data-ref18="model.id" :data-combat18="model.combat?'1':'0'">+5 ft</button></div>
    <span v-if="model.limit!==null&&model.moved>model.limit" class="small">Movement exceeds recorded speed. Check Dash, terrain or special movement.</span>
  </div>
</template>
