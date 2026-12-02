<script setup>
// The DM Guide's header controls: on/off and the detail level (moved from the engine in step 5). Their state is in the
// ui store, which tells the engine to update the page after a change; the help itself is still the engine's.
//
// The toggle's look is still the legacy `.guide-toggle` and `.topright button` rules (`all: revert-layer` removes
// Vuetify's button styles). The dropdown is styled here to look like the native select it replaced.
import { mdiChevronDown } from '@mdi/js'
import { VBtn } from 'vuetify/components/VBtn'
import { VSelect } from 'vuetify/components/VSelect'
import { useUiStore } from '../stores/ui.js'

const ui = useUiStore()

const levels = [
  { value: 'full', title: 'Guide: Full' },
  { value: 'focused', title: 'Guide: Focused' },
  { value: 'minimal', title: 'Guide: Minimal' },
]
// An explicit id: each separately mounted Vue part numbers generated ids from the start, so one could repeat.
const menuProps = { id: 'guideLevelMenu' }
</script>

<template>
  <VBtn
    id="help6Toggle"
    class="ghost guide-toggle header-button"
    :class="ui.guideOn ? 'on' : 'off'"
    :aria-label="`DM Guide ${ui.guideOn ? 'on' : 'off'} — toggle help`"
    :aria-pressed="String(ui.guideOn)"
    :ripple="false"
    @click="ui.toggleGuide()"
  >
    <span class="guide-indicator" aria-hidden="true"></span>
    <span class="guide-label"
      >DM Guide: <span class="guide-state">{{ ui.guideOn ? 'ON' : 'OFF' }}</span></span
    >
  </VBtn>
  <!-- The engine gives dropdowns no DM Guide help; `data-suppress-help` keeps it that way. -->
  <div class="guide-level" data-suppress-help title="Guide detail: full examples, focused prompts, or tooltips only">
    <VSelect
      id="guideLevel"
      aria-label="DM Guide detail level"
      :model-value="ui.guideMode"
      :items="levels"
      :disabled="!ui.guideOn"
      :menu-icon="mdiChevronDown"
      :menu-props="menuProps"
      variant="outlined"
      density="compact"
      color="primary"
      hide-details
      @update:model-value="mode => ui.setGuideMode(mode)"
    />
  </div>
</template>

<style scoped>
.header-button {
  all: revert-layer;
}
.header-button :deep(.v-btn__overlay),
.header-button :deep(.v-btn__underlay) {
  display: none;
}
.header-button :deep(.v-btn__content) {
  display: contents;
}
/* Vuetify's focus ring (`::after`) needs its positioning, which is gone: it would frame the whole header. */
.header-button.v-btn::after {
  content: none;
}

/* The box of the legacy header select: 168 by 42, with its own border and background. */
.guide-level {
  width: 168px;
  height: 42px;
}
.guide-level :deep(.v-field) {
  --v-field-padding-start: 16px;
  --v-field-padding-end: 8px;
  --v-input-control-height: 42px;
  --v-field-padding-top: 0px;
  --v-field-padding-bottom: 0px;
  height: 42px;
  padding-inline-end: 0;
  background: var(--input10);
  border: 1px solid var(--input-border10);
  border-radius: 6px;
  color: var(--text);
  font:
    400 14px/1.2 'Segoe UI',
    Arial,
    sans-serif;
  letter-spacing: normal;
  cursor: pointer;
}
.guide-level :deep(.v-field__outline) {
  display: none;
}
.guide-level :deep(.v-field__input) {
  min-height: 40px;
  padding-top: 4px;
  padding-bottom: 0;
  flex-wrap: nowrap;
  letter-spacing: normal;
}
.guide-level :deep(.v-select__selection) {
  white-space: nowrap;
}
.guide-level :deep(.v-field__append-inner) {
  align-items: center;
  padding: 0;
}
.guide-level :deep(.v-select__menu-icon) {
  font-size: 18px;
  opacity: 1;
}
.guide-level :deep(.v-field--focused) {
  border-color: var(--gold);
  box-shadow:
    0 0 0 3px rgba(195, 165, 104, 0.18),
    inset 0 0 0 1px rgba(227, 200, 147, 0.08);
}
.guide-level :deep(.v-input--disabled .v-field) {
  opacity: 0.7;
  cursor: default;
}
.guide-level :deep(.v-field--disabled) {
  opacity: 0.7;
}

/* The compact tabletop header (live play on a wide window) made the header controls smaller. */
@media (min-width: 781px) {
  :global(body.game13:has(.tabletop22) .guide-level) {
    width: 128px;
    height: 32px;
  }
  :global(body.game13:has(.tabletop22) .guide-level .v-field) {
    --v-input-control-height: 32px;
    height: 32px;
    font-size: 12px;
  }
  :global(body.game13:has(.tabletop22) .guide-level .v-field__input) {
    min-height: 30px;
  }
}
</style>
