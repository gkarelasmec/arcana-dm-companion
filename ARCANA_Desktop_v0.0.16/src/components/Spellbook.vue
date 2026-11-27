<script setup>
import {computed,ref} from 'vue'
const props=defineProps({model:{type:Object,required:true}})
const query=ref('')
const spells=computed(()=>props.model.spells.map((s,i)=>({s,i})).sort((a,b)=>a.s.level-b.s.level).filter(({s})=>s.name.toLowerCase().includes(query.value.toLowerCase().trim())))
function availability(s){return s.level===0?'No slot required':props.model.slots.some(p=>p.level>=s.level&&Number.isInteger(p.used)&&p.used<p.total)?'Compatible slot available':props.model.slots.length?'No compatible slot left · check exceptions':'Slots not configured'}
</script>
<template>
  <h2>{{model.name}} · Spellbook</h2><p class="small">{{model.source||'DM confirmed'}} · Verify availability at the table. No automatic rolls.</p>
  <input v-model="query" type="search" placeholder="Find spell…" aria-label="Find spell" style="width:100%">
  <div class="spellgrid23"><article v-for="{s,i} in spells" :key="i" class="spellcard23"><span class="small">{{s.level?'LEVEL '+s.level:'CANTRIP'}}</span><b>{{s.name}}</b><span class="small">{{[s.time,s.range].filter(Boolean).join(' · ')||'See character sheet'}}</span><p v-if="s.notes" class="small">{{s.notes}}</p><span class="small">{{availability(s)}}</span><button type="button" class="ghost" data-tool18="cast23" :data-ref18="model.id" :data-combat18="model.combat?'1':'0'" :data-value18="i">Cast…</button></article></div>
  <p v-if="!spells.length" class="small">No matching spells.</p>
  <div class="actions"><button type="button" class="ghost" data-tool18="magicSetup23" :data-ref18="model.id" :data-combat18="model.combat?'1':'0'">⚙ Settings</button><button data-action="closeModal">Close</button></div>
</template>
