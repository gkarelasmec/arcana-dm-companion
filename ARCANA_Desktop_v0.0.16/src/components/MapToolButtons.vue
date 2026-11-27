<script setup>
defineProps({model:{type:Object,required:true}})
</script>
<template>
 <button v-for="item in model.items" :key="item.key" type="button" class="ghost" data-tool18="mapMode" :data-ref18="item.key" :aria-pressed="String(item.key===model.mode)">{{item.label}}</button>
</template>
