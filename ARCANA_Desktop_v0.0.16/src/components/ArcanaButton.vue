<script setup>
import { computed } from 'vue'
import { VBtn } from 'vuetify/components/VBtn'

const props = defineProps({
  outlined: Boolean,
  kind: {
    type: String,
    default: 'neutral',
    validator: value => ['primary', 'secondary', 'neutral', 'destructive', 'utility', 'navigation'].includes(value),
  },
})
const variant = computed(() => {
  if (props.kind === 'primary') return 'flat'
  if (props.kind === 'navigation') return 'text'
  if (props.kind === 'neutral' && props.outlined) return 'outlined'
  return 'tonal'
})
</script>

<template>
  <VBtn
    class="arcana-button"
    :class="[`arcana-button--${kind}`, { 'arcana-button--outlined': kind === 'neutral' && outlined }]"
    :variant="variant"
    :ripple="false"
    ><slot
  /></VBtn>
</template>

<style scoped>
.arcana-button {
  --v-theme-overlay-multiplier: 1;
  color: rgb(var(--v-theme-on-surface));
  background: rgb(var(--v-theme-surface));
}
.arcana-button--primary {
  color: rgb(var(--v-theme-on-primary));
  background: rgb(var(--v-theme-primary));
}
.arcana-button--secondary {
  color: rgb(var(--v-theme-secondary));
  background: var(--v-arcana-menu-active);
}
.arcana-button--destructive {
  color: #e4a1a5;
  background: #382426;
}
.arcana-button--primary:disabled {
  color: var(--muted);
  background: rgb(var(--v-theme-surface));
}
.arcana-button--primary:disabled :deep(.v-btn__overlay) {
  opacity: 0;
}
.arcana-button--outlined {
  background: transparent;
  border-color: rgb(var(--v-arcana-panel-border, 57, 59, 64));
}
.arcana-button--navigation,
.arcana-button--utility {
  background: transparent;
}
.arcana-button--navigation[aria-current='step'],
.arcana-button--utility[aria-pressed='true'] {
  background: rgb(var(--v-arcana-selected-gold, 48, 41, 31));
  color: rgb(var(--v-theme-secondary));
}
.arcana-button:focus-visible {
  outline: 2px solid rgb(var(--v-arcana-focus-ring, 242, 212, 154));
  outline-offset: 3px;
}
</style>
