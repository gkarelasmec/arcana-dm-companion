<script setup>
import { computed } from 'vue'
import { VBtn } from 'vuetify/components/VBtn'

const props = defineProps({
  outlined: Boolean,
  controlHeight: {
    type: Number,
    validator: value => [32, 40, 48].includes(value),
  },
  kind: {
    type: String,
    default: 'neutral',
    validator: value =>
      ['primary', 'secondary', 'neutral', 'destructive', 'success', 'utility', 'navigation'].includes(value),
  },
})
const variant = computed(() => {
  if (props.kind === 'primary' || props.kind === 'success') return 'flat'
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
    :style="controlHeight ? { height: controlHeight + 'px', minHeight: controlHeight + 'px' } : undefined"
    :ripple="false"
    ><slot
  /></VBtn>
</template>

<style scoped>
.arcana-button {
  border-radius: 6px;
  --focus10: rgb(var(--v-arcana-focus-ring, 198, 166, 107));
  column-gap: 8px;
  --v-theme-overlay-multiplier: 1;
  color: rgb(var(--v-theme-on-surface));
  background: rgb(var(--v-theme-surface-raised, 34, 37, 43));
}
.arcana-button--primary {
  color: rgb(var(--v-theme-on-primary));
  background: rgb(var(--v-theme-primary));
}
.arcana-button--secondary {
  color: rgb(var(--v-theme-secondary));
  background: rgb(var(--v-arcana-tonal-gold, 51, 42, 31));
}
.arcana-button--destructive {
  color: rgb(var(--v-theme-error));
  background: rgb(var(--v-arcana-tonal-danger, 56, 36, 38));
}
.arcana-button--success {
  color: rgb(var(--v-theme-on-success));
  background: rgb(var(--v-theme-success));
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
  outline: 2px solid var(--focus10);
  outline-offset: 3px;
}
</style>
