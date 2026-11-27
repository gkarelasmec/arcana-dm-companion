<script setup>
const props=defineProps({model:{type:Object,required:true}})
</script>
<template>
 <button v-for="[key,name] in model.items" :key="key" type="button" :data-section13="key" :class="{chosen13:model.current===key}" :aria-current="model.current===key?'page':'false'">{{name}}</button>
</template>
