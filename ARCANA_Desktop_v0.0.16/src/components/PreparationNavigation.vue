<script setup>
defineProps({model:{type:Object,required:true}})
</script>
<template>
  <template v-for="(item,i) in model.items" :key="i">
    <div v-if="item.group" class="navgroup10">{{item.text}}</div>
    <button v-else type="button" v-bind="item.attributes"><span v-for="(part,j) in item.parts" :key="j" :class="part.className">{{part.text}}</span></button>
  </template>
</template>
