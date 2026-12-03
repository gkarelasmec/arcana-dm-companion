<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { VChip } from 'vuetify/components/VChip'
import { mdiMenuDown } from '@mdi/js'
import { VCombobox } from 'vuetify/components/VCombobox'
import { VListItem } from 'vuetify/components/VList'
import { norm8 } from '../composables/optionSearch.js'

const props = defineProps({
  model: { type: Object, required: true },
  dispatch: { type: Function, required: true },
})

const emit = defineEmits(['saved'])
const menu = ref(false)
const search = ref('')
const value = ref(props.model.value)
const multiple = computed(() => props.model.multiple === true)
const selected = option => multiple.value
  ? value.value.includes(option)
  : norm8(value.value) === norm8(option)
const guide = ref('minimal')
const activeIndex = ref(-1)
const fieldId = computed(() => props.model.id || 'x-progression')
const label = computed(() => props.model.label || 'Advancement')
// A single-value VCombobox emits model updates while typing. Keep the edit local
// until selection or focus loss so dependent options cannot remount the active input.
const projectedSingle = computed(() => Boolean(props.model.path) && !multiple.value)
const draft = ref(value.value)
watch(value, next => { draft.value = next })
const pending = ref(false)
watch(() => props.model.value, next => { if (!pending.value) value.value = next })
const error = ref('')
const optionId = index => `${fieldId.value}-option-${index}`
const items = computed(() => {
  const custom = search.value.trim()
  const options = props.model.options
  if (!custom || options.some(option => norm8(option.value) === norm8(custom))) return options
  return [...options, { title: custom, value: custom, custom: true, description: 'Add your own option.' }]
})

function updateValue(next) {
  if (projectedSingle.value) draft.value = next ?? ''
  else setValue(next)
}

function commitDraft() {
  if (projectedSingle.value) setValue(draft.value)
}

async function setValue(next) {
  const text = multiple.value
    ? [...new Set((Array.isArray(next) ? next : []).filter(item => typeof item === 'string' && item.trim()))]
    : typeof next === 'string' ? next : ''
  if (multiple.value ? text.length === value.value.length && text.every((item, index) => item === value.value[index]) : text === value.value) return
  if (!props.model.path) {
    value.value = text
    props.dispatch('advancement', props.model.sessionId, text)
    return
  }
  if (pending.value) return
  const previous = value.value
  value.value = text
  pending.value = true
  error.value = ''
  try {
    if (await props.dispatch('saveProjectedField', props.model.sessionId, { path: props.model.path, value: text })) {
      emit('saved', text)
      return
    }
  } catch {
    // Restore the last confirmed value after a rejected write.
  } finally {
    pending.value = false
  }
  value.value = previous
  error.value = 'Could not save this field. Try again.'
}

function description(option) {
  if (guide.value === 'minimal') return ''
  const text = option.description || ''
  return guide.value === 'focused' && text.length > 95 ? text.split(/[.;·]/)[0] : text
}

function syncGuide() {
  guide.value = document.body.classList.contains('help6-off')
    ? 'minimal'
    : document.body.dataset.guideMode9 || 'full'
}

let observer
onMounted(() => {
  syncGuide()
  observer = new MutationObserver(syncGuide)
  observer.observe(document.body, { attributes: true, attributeFilter: ['class', 'data-guide-mode9'] })
})
onBeforeUnmount(() => observer?.disconnect())

function openOptions(event) {
  event.target.focus({ preventScroll: true })
  menu.value = true
}

watch(menu, open => { if (!open) activeIndex.value = -1 })

function updateSearch(next) {
  search.value = next
  activeIndex.value = -1
}

async function navigateOptions(event) {
  if (event.isComposing || event.keyCode === 229 || event.target.id !== fieldId.value) return
  const { key } = event
  if (key === 'Enter' && menu.value && activeIndex.value >= 0) {
    const option = document.getElementById(optionId(activeIndex.value))
    if (option) {
      event.preventDefault()
      event.stopPropagation()
      option.click()
    }
    return
  }
  if (key === 'Enter' && projectedSingle.value) commitDraft()
  if (key !== 'ArrowDown' && key !== 'ArrowUp') return
  event.preventDefault()
  event.stopPropagation()
  menu.value = true
  await nextTick()
  const options = Array.from(document.querySelectorAll('.arcana-dropdown-menu [role="option"]')).filter(option => option.id.startsWith(fieldId.value + '-option-'))
  if (!menu.value || !options.length) return
  const direction = key === 'ArrowDown' ? 1 : -1
  activeIndex.value = activeIndex.value < 0
    ? (direction === 1 ? 0 : options.length - 1)
    : Math.max(0, Math.min(options.length - 1, activeIndex.value + direction))
  options[activeIndex.value].scrollIntoView({ block: 'nearest' })
}
</script>

<template>
  <div class="arcana-advancement" :class="{ 'arcana-projected-choice': model.path }" data-suppress-help @arcana-open-options="openOptions" @keydown.capture="navigateOptions">
    <VCombobox
      :id="fieldId"
      v-model:menu="menu"
      :model-value="multiple ? value : ((projectedSingle ? draft : value) || null)"
      :multiple="multiple"
      :chips="multiple"
      :closable-chips="multiple"
      :menu-icon="mdiMenuDown"
      :items="items"
      :return-object="false"
      :custom-filter="(title, query) => norm8(title).includes(norm8(query))"
      :menu-props="{ contentClass: 'arcana-dropdown-menu', maxHeight: 300, minWidth: guide === 'full' ? 310 : 190 }"
      :aria-label="label"
      :readonly="pending"
      :disabled="model.disabled === true"
      :hide-details="!model.path || !error"
      :error-messages="error ? [error] : []"
      :aria-activedescendant="menu && activeIndex >= 0 ? optionId(activeIndex) : undefined"
      :list-props="{ 'aria-labelledby': undefined, 'aria-label': label + ' options' }"
      autocomplete="off"
      persistent-placeholder
      placeholder="Select or type your own…"
      @update:model-value="updateValue"
      @update:focused="focused => { if (!focused) commitDraft() }"
      @update:search="updateSearch"
    >
      <template v-if="multiple" #chip="{ item, props: chipProps }">
        <VChip v-bind="chipProps" color="primary" variant="tonal" :text="item.title" :aria-label="item.title" />
      </template>
      <template #item="{ item, index, props: itemProps }">
        <VListItem
          v-bind="itemProps"
          @click="projectedSingle && setValue(item.value)"
          :id="optionId(index)"
          :title="undefined"
          :aria-selected="selected(item.value)"
          role="option"
          class="arcana-dropdown-option"
          :class="{ 'arcana-dropdown-option-active': activeIndex === index, 'arcana-dropdown-option-multiple': multiple }"
        >
          <template #prepend>
            <span class="arcana-dropdown-check" aria-hidden="true">{{ selected(item.value) ? '✓' : '' }}</span>
          </template>
          <strong>{{ item.raw.custom ? 'Use custom: ' + item.title : item.title }}</strong>
          <div v-if="description(item.raw)" class="arcana-dropdown-description">{{ description(item.raw) }}</div>
        </VListItem>
      </template>
    </VCombobox>
  </div>
</template>

<style scoped>
.arcana-advancement.arcana-projected-choice :deep(.v-field.v-field) {
  background: rgb(var(--v-theme-surface-input, 20, 22, 26));
  border-color: var(--v-arcana-input-border, var(--input-border10));
  color: rgb(var(--v-theme-on-surface, 239, 233, 223));
}
.arcana-projected-choice :deep(.v-field__input input) {
  border: 0;
  background: transparent;
  box-shadow: none;
}
.arcana-projected-choice :deep(input:focus-visible) {
  outline: 2px solid rgb(var(--v-arcana-focus-ring, 242, 212, 154));
  outline-offset: -2px;
}
.arcana-projected-choice :deep(.v-field__append-inner) {
  border-left: 0;
  color: rgb(var(--v-theme-primary));
}
.arcana-advancement :deep(input::placeholder) {
  color: rgb(var(--v-theme-text-placeholder, 166, 163, 162));
  opacity: 1;
}

.arcana-advancement :deep(.v-field.v-field) {
  background: var(--input10);
  border: 1px solid var(--input-border10);
  border-radius: 6px;
  color: var(--text);
  font: 15px 'Segoe UI', Arial, sans-serif;
}

.arcana-advancement :deep(.v-field__outline) { display: none; }
.arcana-advancement :deep(.v-field--focused) {
  border-color: var(--gold);
  box-shadow: none;
}
.arcana-advancement :deep(input.v-field__input) {
  min-height: 40px;
  padding: 8px 12px;
  border: 0 !important;
  background: transparent !important;
  border-radius: 0;
  box-shadow: none !important;
}
.arcana-advancement :deep(.v-field__append-inner) {
  width: 42px;
  justify-content: center;
  color: rgb(var(--v-theme-primary));
  border-left: 0;
}

:global(.arcana-dropdown-menu) {
  max-width: calc(100vw - 24px);
}
:global(.arcana-dropdown-menu .v-list) {
  background: rgb(var(--v-theme-surface));
  color: var(--text);
  border: 1px solid rgb(var(--v-arcana-menu-border));
  border-radius: 10px;
  box-shadow: 0 16px 36px rgba(0, 0, 0, .48);
  padding: 8px;
  font-family: 'Segoe UI', Arial, sans-serif;
}
:global(.arcana-dropdown-option.v-list-item) {
  --v-theme-overlay-multiplier: 1;
  min-height: 42px;
  padding: 10px 12px;
  border-radius: 5px;
  font-size: 14px;
  line-height: 1.25;
  overflow-wrap: anywhere;
}
:global(.arcana-dropdown-option.v-list-item[aria-selected='true']) {
  background: rgb(var(--v-arcana-selected-gold, 48, 41, 31));
}
:global(.arcana-dropdown-option.v-list-item:hover),
:global(.arcana-dropdown-option-active.v-list-item),
:global(.arcana-dropdown-option.v-list-item:focus-visible) {
  background: rgb(var(--v-arcana-tonal-gold, 51, 42, 31));
  outline: 1px solid rgb(var(--v-arcana-menu-active-border));
  outline-offset: -1px;
}
:global(.arcana-dropdown-check) {
  display: inline-grid;
  place-items: center;
  width: 20px;
  height: 20px;
  margin-right: 10px;
  border: 1px solid #6f634c;
  border-radius: 50%;
  color: #d7f0dc;
  background: #15181d;
  font-size: 12px;
}
:global(.arcana-dropdown-check:not(:empty)) {
  border-color: #806844;
  background: #332a1f;
  color: #e1cda8;
}
:global(.arcana-dropdown-option-multiple .arcana-dropdown-check) { border-radius: 4px; }
:global(.arcana-dropdown-description) {
  color: var(--muted);
  font-size: 12px;
  line-height: 1.45;
  margin-top: 4px;
}
</style>
