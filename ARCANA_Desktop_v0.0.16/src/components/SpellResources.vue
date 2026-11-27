<script setup>
const props = defineProps({ model:{type:Object,required:true} })
</script>
<template>
  <div class="magic23"><div class="small"><b>Spellcasting</b>{{model.source?' · '+model.source:''}}</div>
    <div v-if="model.sheetStatus" class="sheetstatus25" :class="{pending:model.sheetPending}">{{model.sheetStatus}}</div>
    <div v-if="model.slots.length" class="slotline23"><div v-for="(p,i) in model.slots" :key="p.kind+':'+p.level" class="slotpool23"><span>{{p.kind==='Pact'?'Pact '+p.level:'Lv '+p.level}}</span><b>{{p.used===null?'?':p.total-p.used}}/{{p.total}}</b><button class="ghost" type="button" data-tool18="slotUse23" :data-ref18="model.id" :data-combat18="model.combat?'1':'0'" :data-value18="i" :disabled="p.used===null||p.used>=p.total" aria-label="Expend slot">−</button><button class="ghost" type="button" data-tool18="slotRestore23" :data-ref18="model.id" :data-combat18="model.combat?'1':'0'" :data-value18="i" :disabled="p.used===null||p.used<=0" aria-label="Restore slot">+</button></div></div>
    <button v-if="model.hasMagic||model.caster" type="button" class="ghost" data-tool18="spellCards23" :data-ref18="model.id" :data-combat18="model.combat?'1':'0'">Spells{{model.count?' · '+model.count:''}}</button>
    <button type="button" class="ghost" data-tool18="magicSetup23" :data-ref18="model.id" :data-combat18="model.combat?'1':'0'">{{model.hasMagic?'⚙ Spell / slot settings':'Read sheet / set spells'}}</button>
    <button type="button" class="ghost" data-tool18="rest23" :data-ref18="model.id" :data-combat18="model.combat?'1':'0'">Rest resources…</button>
  </div>
</template>
