<script setup>
import { VSelect } from 'vuetify/components/VSelect'
import { computed, nextTick, onBeforeUnmount, ref, shallowRef } from 'vue'
import { measurePersistence } from '../composables/persistenceDiagnostics.js'
import { desktop } from '../services/desktop.js'
import { EditorContent, useEditor } from '@tiptap/vue-3'
import AttachmentPicker from './AttachmentPicker.vue'
import { docxWritingDocument, privateWritingDocxEntries, privateWritingHtml } from '../composables/writingExport.js'
import { writingImageAccept } from '../composables/writingImages.js'
import { VBtn } from 'vuetify/components/VBtn'
import { VColorPicker } from 'vuetify/components/VColorPicker'
import { VBtnGroup } from 'vuetify/components/VBtnGroup'
import { VTextField } from 'vuetify/components/VTextField'
import { VExpansionPanel, VExpansionPanels, VExpansionPanelTitle, VExpansionPanelText } from 'vuetify/components/VExpansionPanel'
import { VIcon } from 'vuetify/components/VIcon'
import { VList, VListItem } from 'vuetify/components/VList'
import { VMenu } from 'vuetify/components/VMenu'
import { VTooltip } from 'vuetify/components/VTooltip'
import {
  mdiFormatBold, mdiFormatItalic, mdiFormatUnderline, mdiFormatStrikethrough, mdiUndo, mdiRedo,
  mdiFormatAlignLeft, mdiFormatAlignCenter, mdiFormatAlignRight, mdiFormatAlignJustify,
  mdiFormatListBulleted, mdiFormatListNumbered, mdiFormatListChecks, mdiFormatQuoteClose, mdiMinus,
  mdiChevronDown, mdiMenuDown, mdiBookOpenOutline, mdiFullscreen, mdiFullscreenExit, mdiExportVariant, mdiLinkVariant, mdiImageOutline, mdiTable, mdiMagnify, mdiTune, mdiLinkPlus,
} from '@mdi/js'
import { openWritingDocument, validateDocumentAttributes, writingExtensions } from '../composables/writingDocument.js'

const props = defineProps({ model: { type: Object, required: true }, dispatch: Function })
const sessionZeroToolbar = computed(() => !['session', 'openingReference'].includes(props.model.kind))
const zeroTooltip = {
  style: {
    background: '#25221e',
    color: 'var(--text, #e8dfcf)',
    border: '1px solid rgb(var(--v-arcana-menu-border, 143, 119, 80))',
    borderRadius: '0.5rem',
  },
}
const narrativeContext = ref([])
function refreshNarrativeContext(panel) {
  if (panel === 'framework') {
    narrativeContext.value = props.dispatch('campaignNarrativeContext', props.model.sessionId) || []
  }
}
const status = ref('')
const nativePdf = desktop.has('exportWritingPdf')
const count = ref(0)
const locked = ref(false)
const conflict = ref(false)
const resolving = ref(false)
const imagePending = ref(false)
const paint = shallowRef(null)
const paintValue = ref('')
let paintSelection
const paintTools = [
  { label: 'Text color', mark: 'textStyle', apply: 'setColor', clear: 'unsetColor', initial: '#EFE9DF' },
  { label: 'Highlight', mark: 'highlight', apply: 'setHighlight', clear: 'unsetHighlight', initial: '#C3A568' },
]

function openPaint(tool, open) {
  if (!open) {
    if (paint.value === tool) paint.value = null
    return
  }
  const { from, to } = editor.value.state.selection
  paintSelection = { from, to, doc: editor.value.state.doc }
  const value = editor.value.getAttributes(tool.mark).color
  paintValue.value = /^#[\da-f]{6}$/i.test(value || '') ? value : tool.initial
  paint.value = tool
}

async function applyPaint(tool, clear = false) {
  const value = paintValue.value
  if (!clear && !/^#[\da-f]{6}$/i.test(value)) return
  paint.value = null
  const selection = paintSelection
  await nextTick()
  const instance = editor.value
  if (!instance || instance.isDestroyed || !instance.isEditable || !instance.state.doc.eq(selection.doc)) return
  const chain = instance.chain().focus().setTextSelection({ from: selection.from, to: selection.to })
  if (clear) chain[tool.clear]().run()
  else chain[tool.apply](tool.mark === 'highlight' ? { color: value } : value).run()
}
const recovery = ref(props.model.record?.recovery)
const expanded = ref(false)
const panel = ref(null)
const reading = ref(Boolean(props.model.readOnly))
const advanced = ref(null)
const insertTools = [
  ['Insert or remove link', mdiLinkVariant, 'link'], ['Connect resource', mdiLinkPlus, 'resource'],
  ['Insert local image', mdiImageOutline, 'image'], ['Table tools', mdiTable, 'table'],
  ['Find and replace', mdiMagnify, 'search'], ['Typography and indentation', mdiTune, 'style'],
]
async function openFind() {
  if (locked.value || reading.value || !editor.value) return
  advanced.value = 'search'
  await nextTick()
  panel.value?.querySelector('input[data-studio-find]')?.focus()
}
function toggleTools(tool) {
  advanced.value = advanced.value === tool ? null : tool
}
const query = ref('')
const replacement = ref('')
const link = ref('')
const original = ref(props.model.record?.original)
let lastSave = 0
let statusTimer
onBeforeUnmount(() => clearTimeout(statusTimer))

const editorRevision = ref(0)
const editor = useEditor({
  editable: !props.model.readOnly,
  extensions: writingExtensions(asset => imageDispatch('loadWritingImage', { asset })),
  editorProps: { attributes: { role: 'textbox', 'aria-multiline': 'true', 'aria-label': props.model.title } },
  onCreate({ editor }) {
    try {
      if (!openWritingDocument(editor, props.model.text, props.model.record)) {
        locked.value = true
        status.value = 'The Markdown source changed outside Writing Studio. Download either version for review.'
        editor.setEditable(false)
      }
    } catch {
      locked.value = true
      status.value = 'This document could not be opened for rich editing. Its saved source is available below.'
      editor.setEditable(false)
    }
    updateCount(editor)
  },
  // Stored marks can change with a collapsed cursor without a selection or text update.
  onTransaction() { editorRevision.value++ },
  onUpdate({ editor }) {
    updateCount(editor)
    if (!props.model.readOnly) saveDocument(editor)
  },
})

async function saveDocument(editor) {
    const request = ++lastSave
    status.value = 'Saving locally...'
    clearTimeout(statusTimer)
    statusTimer = setTimeout(() => {
      if (lastSave === request) status.value = 'Save delayed. Awaiting local storage.'
    }, 5000)
    try {
      const saved = await props.dispatch('saveWritingDocument', props.model.sessionId, {
        kind: props.model.kind, memberId: props.model.memberId,         markdown: measurePersistence('writing-markdown', () => editor.getMarkdown()),
        doc: measurePersistence('writing-json', () => editor.getJSON()),
      })
      if (lastSave === request) {
        status.value = saved ? 'Saved locally' : 'Save failed. Retry before leaving.'
        if (saved) {
          original.value = saved.original
          recovery.value = saved.recovery
        }
      }
    } catch {
      if (lastSave === request) status.value = 'Save failed. Retry before leaving.'
    } finally {
      if (lastSave === request) clearTimeout(statusTimer)
    }
}

function imageDispatch(action, contents) {
  return props.dispatch(action, props.model.sessionId, {
    kind: props.model.kind, memberId: props.model.memberId, ...contents,
  })
}

async function addImage(selection) {
  const file = Array.isArray(selection) ? selection[0] : selection
  if (!file || imagePending.value) return
  const instance = editor.value
  if (!instance || instance.isDestroyed || !instance.isEditable) return
  const { from, to } = instance.state.selection
  const document = instance.state.doc
  imagePending.value = true
  status.value = 'Storing image locally...'
  try {
    const asset = await imageDispatch('storeWritingImage', { file })
    if (!asset) throw Error('Unsupported image')
    if (instance.isDestroyed || !instance.isEditable) return
    const insertion = instance.chain().focus()
    if (instance.state.doc.eq(document)) insertion.setTextSelection({ from, to })
    const inserted = insertion.insertContent({ type: 'localImage', attrs: { asset } }).run()
    if (!inserted) throw Error('Could not insert image')
  } catch {
    status.value = 'Image could not be added. Choose a readable PNG, JPEG, or WebP up to 12 MB.'
  } finally {
    imagePending.value = false
  }
}

async function reconcile(useRich) {
  if (resolving.value) return
  resolving.value = true
  const instance = editor.value
  try {
    const doc = useRich
      ? instance.schema.nodeFromJSON(validateDocumentAttributes(props.model.record.doc))
      : instance.state.doc
    doc.check()
    const saved = await props.dispatch('saveWritingDocument', props.model.sessionId, {
      kind: props.model.kind, memberId: props.model.memberId, doc: doc.toJSON(),
      markdown: instance.markdown.serialize(doc.toJSON()), expectedMarkdown: props.model.text, reconcile: true,
    })
    if (!saved) throw Error('Reconciliation failed')
    recovery.value = saved.recovery
    original.value = saved.original
    instance.commands.setContent(doc.toJSON(), { emitUpdate: false })
    instance.setEditable(true)
    updateCount(instance)
    conflict.value = false
    locked.value = false
    status.value = 'Saved locally. Both previous versions were retained.'
  } catch {
    status.value = 'The versions could not be reconciled. Both saved sources were kept.'
  } finally {
    resolving.value = false
  }
}

function indentBy(delta) {
  const instance = editor.value
  const { from, to, $from } = instance.state.selection
  const positions = new Set()
  const add = (node, pos) => {
    if (['paragraph', 'heading'].includes(node.type.name)) positions.add(pos)
  }
  if ($from.depth) add($from.parent, $from.before())
  instance.state.doc.nodesBetween(from, to, add)
  instance.chain().focus().command(({ tr }) => {
    for (const pos of positions) {
      const node = tr.doc.nodeAt(pos)
      tr.setNodeMarkup(pos, undefined, { ...node.attrs, indent: Math.min(8, Math.max(0, node.attrs.indent + delta)) })
    }
    return Boolean(positions.size)
  }).run()
}

function updateCount(instance) {
  const plain = instance.getText().trim()
  count.value = plain ? plain.split(/\s+/u).length : 0
}

const formatGroups = [
  [
    ['Bold', 'toggleBold', mdiFormatBold, 'bold', 'Control+B'],
    ['Italic', 'toggleItalic', mdiFormatItalic, 'italic', 'Control+I'],
    ['Underline', 'toggleUnderline', mdiFormatUnderline, 'underline', 'Control+U'],
    ['Strikethrough', 'toggleStrike', mdiFormatStrikethrough, 'strike'],
  ],
  [
    ['Align left', 'setTextAlign', mdiFormatAlignLeft, { textAlign: 'left' }, null, 'left'],
    ['Align center', 'setTextAlign', mdiFormatAlignCenter, { textAlign: 'center' }, null, 'center'],
    ['Align right', 'setTextAlign', mdiFormatAlignRight, { textAlign: 'right' }, null, 'right'],
    ['Justify', 'setTextAlign', mdiFormatAlignJustify, { textAlign: 'justify' }, null, 'justify'],
  ],
  [
    ['Bulleted list', 'toggleBulletList', mdiFormatListBulleted, 'bulletList'],
    ['Numbered list', 'toggleOrderedList', mdiFormatListNumbered, 'orderedList'],
    ['Checklist', 'toggleTaskList', mdiFormatListChecks, 'taskList'],
    ['Blockquote', 'toggleBlockquote', mdiFormatQuoteClose, 'blockquote'],
    ['Divider', 'setHorizontalRule', mdiMinus],
  ],
  [
    ['Undo', 'undo', mdiUndo, null, 'Control+Z'],
    ['Redo', 'redo', mdiRedo, null, 'Control+Shift+Z'],
  ],
]
const blockLabel = computed(() => {
  editorRevision.value
  const level = editor.value?.getAttributes('heading').level
  return level ? 'Heading ' + level : 'Paragraph'
})

function activeFormat(mark) {
  editorRevision.value
  return mark ? editor.value.isActive(mark) : undefined
}

function unavailable(command) {
  editorRevision.value
  return ['undo', 'redo'].includes(command) && !editor.value.can()[command]()
}
function run(command, value) {
  editor.value?.chain().focus()[command](value).run()
}

function find(replace = false) {
  const instance = editor.value
  if (!query.value) return
  const matches = []
  instance.state.doc.descendants((node, pos) => {
    if (!node.isText) return
    let start = node.text.indexOf(query.value)
    while (start >= 0) {
      matches.push({ from: pos + start, to: pos + start + query.value.length })
      start = node.text.indexOf(query.value, start + query.value.length)
    }
  })
  const selection = instance.state.selection
  const current = matches.find(match => match.from === selection.from && match.to === selection.to)
  const next = (replace && current) || matches.find(match => match.from >= selection.to) || matches[0]
  if (!next) return
  const chain = instance.chain().focus().setTextSelection(next)
  if (replace) {
    chain.command(({ tr }) => {
      tr.insertText(replacement.value, next.from, next.to)
      return true
    })
  }
  chain.run()
}

function connectResource() {
  const instance = editor.value
  const { from, to } = instance.state.selection
  props.dispatch('linkWritingSelection', props.model.sessionId, {
    kind: props.model.kind, memberId: props.model.memberId, quote: instance.state.doc.textBetween(from, to, ' '),
  })
}

function applyLink() {
  try {
    const url = new URL(link.value)
    if (!['https:', 'http:', 'mailto:'].includes(url.protocol)) return
    run('setLink', { href: url.href })
  } catch {
    status.value = 'Enter a valid HTTP, HTTPS, or email link.'
  }
}

function syncFullscreen() {
  const wasExpanded = expanded.value
  expanded.value = document.fullscreenElement === panel.value
  if (wasExpanded && !expanded.value) {
    nextTick(() => panel.value?.querySelector('[data-studio-fullscreen]')?.focus())
  }
}

async function toggleFullscreen() {
  try {
    if (document.fullscreenElement === panel.value) await document.exitFullscreen()
    else await panel.value.requestFullscreen()
  } catch {
    status.value = 'Fullscreen is unavailable.'
  }
}

function toggleRead() {
  reading.value = !reading.value
  editor.value?.setEditable(!reading.value && !locked.value)
}

async function exportDocx() {
  try {
    const draft = await docxWritingDocument(editor.value.getJSON(), asset => imageDispatch('loadWritingImage', { asset }))
    imageDispatch('downloadWritingDocx', { entries: privateWritingDocxEntries(draft) })
  } catch {
    status.value = 'The private DOCX could not be exported. Check that local images are available.'
  }
}

async function exportPdf() {
  try {
    const html = await privateWritingHtml(editor.value, asset => imageDispatch('loadWritingImage', { asset }))
    if (new Blob([html]).size > 1400000) {
      status.value = 'PDF exceeds the export limit. Use smaller images or export a shorter document.'
      return
    }
    const result = await desktop.exportWritingPdf(html)
    if (result.status === 'saved') status.value = 'Saved private PDF: ' + result.filename
    else if (result.status !== 'canceled') status.value = 'The private PDF could not be saved.'
  } catch {
    status.value = 'The private PDF could not be saved. Check that local images are available.'
  }
}

function download(text, extension, mime) {
  const url = URL.createObjectURL(new Blob([text], { type: mime }))
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = props.model.title + extension
  anchor.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

const wordCount = computed(() => count.value + (count.value === 1 ? ' word' : ' words'))
</script>

<template>
  <div ref="panel" class="writing-editor" @fullscreenchange="syncFullscreen" @keydown.ctrl.f.prevent="openFind">
    <div v-if="sessionZeroToolbar" class="studio-document-heading" data-suppress-help>
      <h3>{{ model.title }}</h3>
      <span class="studio-document-scope">DM workspace · Private editing</span>
    </div>
    <section v-if="model.readOnly">
      <h3>Session Zero Opening Plan</h3>
      <p>Private reference from Session Zero. Adapt the plan in your Session Manuscript.</p>
      <dl v-if="model.details.length">
        <template v-for="entry in model.details" :key="entry.label">
          <dt><strong>{{ entry.label }}</strong></dt>
          <dd style="white-space: pre-wrap">{{ entry.text }}</dd>
        </template>
      </dl>
      <VExpansionPanels v-if="model.formations.length" variant="accordion">
        <VExpansionPanel v-for="(scene, index) in model.formations" :key="index">
          <VExpansionPanelTitle>{{ scene.title || 'Starting Scene' }}</VExpansionPanelTitle>
          <VExpansionPanelText>
            <p v-if="scene.location">Starting Location: {{ scene.location }}</p>
            <p v-if="scene.description" style="white-space: pre-wrap">{{ scene.description }}</p>
            <p v-if="scene.convergence">Potential Meeting Event: {{ scene.convergence }}</p>
            <p v-if="scene.session">Planned Session: {{ scene.session }}</p>
          </VExpansionPanelText>
        </VExpansionPanel>
      </VExpansionPanels>
      <h4 v-if="model.text">{{ model.title }}</h4>
    </section>
    <VExpansionPanels v-if="model.kind === 'campaign'" variant="accordion" @update:model-value="refreshNarrativeContext">
      <VExpansionPanel value="framework">
        <VExpansionPanelTitle>Campaign planning context</VExpansionPanelTitle>
        <VExpansionPanelText>
          <p>Private reference. Edit these optional details in Campaign Framework.</p>
          <dl v-if="narrativeContext.length">
            <template v-for="entry in narrativeContext" :key="entry.key">
              <dt><strong>{{ entry.label }}</strong></dt>
              <dd v-for="(value, index) in entry.entries" :key="index" style="white-space: pre-wrap">{{ value }}</dd>
            </template>
          </dl>
          <p v-else>No planning details have been entered.</p>
        </VExpansionPanelText>
      </VExpansionPanel>
    </VExpansionPanels>
    <div class="writing-toolbar document-actions" :class="{ 'zero-writing-toolbar': sessionZeroToolbar }" :data-suppress-help="sessionZeroToolbar ? '' : undefined" role="group" aria-label="Document actions">
      <VBtn v-if="!locked && !model.readOnly" size="small" :variant="sessionZeroToolbar ? 'tonal' : 'text'" :color="sessionZeroToolbar ? 'primary' : undefined" :prepend-icon="sessionZeroToolbar ? mdiBookOpenOutline : undefined" :aria-pressed="reading" @click="toggleRead">{{ reading ? 'Edit' : 'Read mode' }}</VBtn>
      <VBtn size="small" :variant="sessionZeroToolbar ? 'tonal' : 'text'" :color="sessionZeroToolbar ? 'primary' : undefined" :prepend-icon="sessionZeroToolbar ? (expanded ? mdiFullscreenExit : mdiFullscreen) : undefined" :aria-pressed="expanded" data-studio-fullscreen @click="toggleFullscreen">{{ expanded ? 'Exit fullscreen' : 'Fullscreen' }}</VBtn>
      <VMenu>
        <template #activator="{ props: menuProps }">
          <VBtn v-bind="menuProps" size="small" variant="tonal" :color="sessionZeroToolbar ? 'primary' : undefined" :prepend-icon="sessionZeroToolbar ? mdiExportVariant : undefined">Export <VIcon :icon="sessionZeroToolbar ? mdiMenuDown : mdiChevronDown" size="small" /></VBtn>
        </template>
        <VList density="compact">
          <VListItem title="Markdown" @click="download(locked ? model.text : editor?.getMarkdown() ?? model.text, '.md', 'text/markdown;charset=utf-8')" />
          <VListItem v-if="!locked && editor" title="Private DOCX" @click="exportDocx" />
          <VListItem v-if="!locked && nativePdf" title="Private PDF" @click="exportPdf" />
          <VListItem v-if="original !== undefined" title="Original Markdown" @click="download(original, '.original.md', 'text/markdown;charset=utf-8')" />
          <VListItem v-if="locked && model.record" title="Rich document JSON" @click="download(JSON.stringify(model.record.doc, null, 2), '.json', 'application/json')" />
          <VListItem v-if="recovery?.length" title="Recovery versions" @click="download(JSON.stringify(recovery, null, 2), '.recovery.json', 'application/json')" />
        </VList>
      </VMenu>
    </div>
    <div v-if="editor && !locked && !reading" class="writing-toolbar formatting-bar" :class="{ 'zero-writing-toolbar': sessionZeroToolbar }" :data-suppress-help="sessionZeroToolbar ? '' : undefined" role="group" aria-label="Text formatting">
      <div :class="{ 'zero-format-cluster': sessionZeroToolbar }">
      <VMenu>
        <template #activator="{ props: menuProps }">
          <VBtn v-bind="menuProps" size="small" variant="text" aria-label="Paragraph and heading style">
            {{ blockLabel }} <VIcon :icon="sessionZeroToolbar ? mdiMenuDown : mdiChevronDown" size="small" />
          </VBtn>
        </template>
        <VList density="compact">
          <VListItem title="Paragraph" @click="run('setParagraph')" />
          <VListItem v-for="level in 6" :key="level" :title="'Heading ' + level" @click="run('setHeading', { level })" />
        </VList>
      </VMenu>
      </div>
      <component :is="sessionZeroToolbar ? VBtnGroup : 'div'" v-for="(group, index) in formatGroups" :key="index" class="format-group">
        <VTooltip v-for="[label, command, icon, mark, shortcut, value] in group" :key="label"
          :text="shortcut ? label + ' (' + shortcut.replace('Control', 'Ctrl') + ')' : label" location="bottom" :open-delay="sessionZeroToolbar ? 400 : undefined" :offset="sessionZeroToolbar ? 8 : undefined" :content-props="sessionZeroToolbar ? zeroTooltip : undefined">
          <template #activator="{ props: tip }">
            <VBtn v-bind="tip" :aria-label="label" :aria-keyshortcuts="shortcut" :aria-pressed="activeFormat(mark)"
              :disabled="unavailable(command)" icon variant="text" size="small" @mousedown.prevent @click="run(command, value)">
              <VIcon :icon="icon" size="small" />
            </VBtn>
          </template>
        </VTooltip>
      </component>
      <div v-for="(tools, group) in sessionZeroToolbar ? [insertTools.slice(0, 4), insertTools.slice(4)] : [insertTools]" :key="group" class="format-group">
        <VTooltip v-for="[label, icon, tool] in tools" :key="tool" :text="label" location="bottom" :open-delay="sessionZeroToolbar ? 400 : undefined" :offset="sessionZeroToolbar ? 8 : undefined" :content-props="sessionZeroToolbar ? zeroTooltip : undefined">
          <template #activator="{ props: tip }">
            <VBtn v-if="tool !== 'resource' || !model.skipResourcePicker" v-bind="tip" :aria-label="label"
              :aria-expanded="tool === 'resource' ? undefined : advanced === tool"
              icon variant="text" size="small" @mousedown.prevent @click="tool === 'resource' ? connectResource() : toggleTools(tool)">
              <VIcon :icon="icon" size="small" />
            </VBtn>
          </template>
        </VTooltip>
      </div>
    </div>
    <div v-if="conflict" class="writing-toolbar">
      <VBtn :disabled="resolving" variant="outlined" @click="reconcile(false)">Use updated Markdown</VBtn>
      <VBtn :disabled="resolving" variant="outlined" @click="reconcile(true)">Restore saved rich version</VBtn>
    </div>
    <div v-if="advanced && editor && !locked && !reading" class="writing-toolbar tool-panel" :class="{ 'zero-writing-toolbar': sessionZeroToolbar }" :data-suppress-help="sessionZeroToolbar ? '' : undefined">
      <template v-if="advanced === 'table'">
      <VBtn size="small" variant="tonal" color="primary" @mousedown.prevent @click="run('insertTable', { rows: 3, cols: 3, withHeaderRow: true })">Insert table</VBtn>
      <VBtn size="small" variant="tonal" color="primary" @mousedown.prevent @click="run('addRowAfter')">Add table row</VBtn>
      <VBtn size="small" variant="tonal" color="primary" @mousedown.prevent @click="run('addColumnAfter')">Add table column</VBtn>
      <VBtn size="small" variant="tonal" color="#bd777b" @mousedown.prevent @click="run('deleteTable')">Remove table</VBtn>
      </template>
      <template v-if="advanced === 'style'">
      <VBtn size="small" :variant="sessionZeroToolbar ? 'tonal' : 'text'" :color="sessionZeroToolbar ? 'primary' : undefined" @mousedown.prevent @click="run('unsetAllMarks')">Clear inline formatting</VBtn>
      <VBtn size="small" :variant="sessionZeroToolbar ? 'tonal' : 'text'" :color="sessionZeroToolbar ? 'primary' : undefined" @mousedown.prevent @click="indentBy(1)">Increase indent</VBtn>
      <VBtn size="small" :variant="sessionZeroToolbar ? 'tonal' : 'text'" :color="sessionZeroToolbar ? 'primary' : undefined" @mousedown.prevent @click="indentBy(-1)">Decrease indent</VBtn>
      <div class="studio-format-field studio-typography">
        <VSelect
          aria-label="Font family"
          placeholder="Font family"
          :items="[{ title: 'Serif', value: 'serif' }, { title: 'Sans serif', value: 'sans-serif' }, { title: 'Monospace', value: 'monospace' }]"
          :model-value="editor.getAttributes('textStyle').fontFamily || null"
          :menu-icon="mdiMenuDown"
          density="compact"
          variant="outlined"
          hide-details
          @update:model-value="run('setFontFamily', $event)"
        />
        <VSelect
          aria-label="Font size"
          placeholder="Font size"
          :items="[12, 14, 16, 20, 24, 32].map(size => ({ title: size + ' px', value: size + 'px' }))"
          :model-value="editor.getAttributes('textStyle').fontSize || null"
          :menu-icon="mdiMenuDown"
          density="compact"
          variant="outlined"
          hide-details
          @update:model-value="run('setFontSize', $event)"
        />
        <VSelect
          aria-label="Line height"
          placeholder="Line height"
          :items="['1', '1.25', '1.5', '2']"
          :model-value="editor.getAttributes('textStyle').lineHeight || null"
          :menu-icon="mdiMenuDown"
          density="compact"
          variant="outlined"
          hide-details
          @update:model-value="run('setLineHeight', $event)"
        />
      </div>
      <VMenu v-for="tool in paintTools" :key="tool.mark" :model-value="paint === tool"
        :close-on-content-click="false" @update:model-value="openPaint(tool, $event)">
        <template #activator="{ props: activator }">
          <VBtn v-bind="activator" size="small" variant="tonal" color="primary" @mousedown.prevent>{{ tool.label }}</VBtn>
        </template>
        <div class="studio-paint" data-suppress-help>
          <VColorPicker :model-value="/^#[\da-f]{6}$/i.test(paintValue) ? paintValue : tool.initial" mode="hex" :modes="['hex']" hide-inputs hide-sliders
            @update:model-value="paintValue = $event" />
          <VTextField v-model="paintValue" :aria-label="tool.label + ' hex value'" density="compact"
            placeholder="#RRGGBB" variant="outlined" hide-details />
          <div class="studio-paint-actions">
            <VBtn size="small" variant="tonal" color="grey-lighten-1" @click="paint = null">Cancel</VBtn>
            <VBtn size="small" variant="tonal" color="grey-lighten-1" @click="applyPaint(tool, true)">Clear</VBtn>
            <VBtn size="small" variant="flat" color="primary" :disabled="!/^#[\da-f]{6}$/i.test(paintValue)"
              @click="applyPaint(tool)">Apply</VBtn>
          </div>
        </div>
      </VMenu>
      </template>
      <AttachmentPicker v-if="advanced === 'image'" label="Insert local image" :accept="writingImageAccept"
        formats="PNG, JPEG, or WebP up to 12 MB" :disabled="imagePending" @select="addImage" />
      <template v-if="advanced === 'link'">
      <VTextField v-model="link" label="Link URL" density="compact" hide-details />
      <VBtn size="small" variant="tonal" color="primary" @mousedown.prevent @click="applyLink">Apply link</VBtn>
      <VBtn size="small" variant="tonal" color="#bd777b" @mousedown.prevent @click="run('unsetLink')">Remove link</VBtn>
      </template>
      <template v-if="advanced === 'search'">
      <VTextField v-model="query" label="Find text" data-studio-find density="compact" hide-details />
      <VTextField v-model="replacement" label="Replacement" density="compact" hide-details />
      <VBtn size="small" variant="tonal" color="grey-lighten-1" @mousedown.prevent @click="find()">Find next</VBtn>
      <VBtn size="small" variant="tonal" color="primary" @mousedown.prevent @click="find(true)">Replace match</VBtn>
      </template>
    </div>
    <EditorContent :editor="editor" />
    <VExpansionPanels v-if="model.kind === 'campaign' && !reading" variant="accordion">
      <VExpansionPanel>
        <VExpansionPanelTitle>Optional writing guide</VExpansionPanelTitle>
        <VExpansionPanelText>
          <ul class="campaign-writing-guide">
            <li>What is the premise, and why might the party care?</li>
            <li>Who or what drives the central conflict?</li>
            <li>What changes if the party intervenes or leaves things alone?</li>
            <li>Which objectives could the party pursue, and where can they choose their own approach?</li>
          </ul>
        </VExpansionPanelText>
      </VExpansionPanel>
    </VExpansionPanels>
    <VBtn v-if="status.startsWith('Save failed')" size="small" variant="text" @click="saveDocument(editor)">Retry save</VBtn>
    <p class="small" role="status">{{ wordCount }}<template v-if="status"> &middot; {{ status }}</template></p>
  </div>
</template>

<style scoped>
.writing-editor { background: var(--panel, rgb(var(--v-theme-surface))); padding: 12px; border: 1px solid var(--line); border-radius: 10px; }
.zero-writing-toolbar .studio-format-field {
  display: grid;
  gap: 4px;
  min-inline-size: 7rem;
  font-size: 0.8rem;
}
.studio-paint {
  padding: 8px;
  max-width: min(320px, 85vw);
  background: rgb(var(--v-theme-surface));
}
.studio-paint-actions { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 8px; }
.zero-writing-toolbar.formatting-bar { gap: 8px; }
.zero-writing-toolbar .format-group,
.zero-writing-toolbar .zero-format-cluster {
  padding: 3px;
  border: 1px solid var(--line);
  border-radius: 6px;
  background: rgb(var(--v-theme-surface));
}
.zero-writing-toolbar .format-group :deep(.v-btn) { width: 32px; height: 32px; border-radius: 4px; }
.zero-writing-toolbar .format-group :deep(.v-icon) { font-size: 17px; }
.zero-writing-toolbar .format-group :deep(.v-btn--disabled) { opacity: 0.48; }
.zero-writing-toolbar .format-group :deep(.v-btn[aria-pressed='true']),
.zero-writing-toolbar .format-group :deep(.v-btn[aria-expanded='true']) {
  color: rgb(var(--v-theme-primary));
  background-color: rgba(var(--v-theme-primary), 0.18);
}
.zero-writing-toolbar :deep(.v-btn) {
  --v-theme-overlay-multiplier: 1;
}
.zero-writing-toolbar.formatting-bar :deep(.v-btn:not([aria-pressed='true']):not([aria-expanded='true'])) {
  background-color: transparent;
}
.zero-writing-toolbar :deep(.v-btn-group) {
  height: auto;
  overflow: visible;
}
/* Shared Session Zero editor identity and action hierarchy. */
.studio-document-heading { display: flex; flex-wrap: wrap; align-items: baseline; justify-content: space-between; gap: 4px 12px; margin-bottom: 10px; }
.studio-document-heading h3 { margin: 0; color: rgb(var(--v-theme-secondary)); font-size: 1rem; }
.studio-document-scope { color: rgb(var(--v-theme-text-secondary)); font-size: 0.75rem; }
.zero-writing-toolbar.document-actions :deep(.v-btn) {
  background-color: rgb(var(--v-arcana-tonal-gold, 51, 42, 31));
  color: rgb(var(--v-theme-secondary));
}
.zero-writing-toolbar.document-actions :deep(.v-btn__underlay) { opacity: 0; }
.zero-writing-toolbar.document-actions :deep(.v-btn[aria-pressed='true']),
.zero-writing-toolbar.document-actions :deep(.v-btn[aria-expanded='true']) {
  background-color: rgb(var(--v-arcana-selected-gold, 48, 41, 31));
  color: rgb(var(--v-theme-primary));
}
.document-actions { justify-content: flex-end; }
.formatting-bar, .tool-panel { padding: 6px; border: 1px solid var(--line); border-radius: 6px; background: rgb(var(--v-theme-background)); }
.format-group { display: flex; flex-wrap: wrap; align-items: center; gap: 2px; padding-inline: 4px; border-inline-start: 1px solid var(--line); }
.writing-toolbar :deep(.v-btn) { text-transform: none; letter-spacing: normal; }
.format-group :deep(.v-btn[aria-pressed="true"]), .format-group :deep(.v-btn[aria-expanded="true"]) {
  color: rgb(var(--v-theme-primary)); background: rgba(var(--v-theme-primary), .14);
}
.writing-toolbar :deep(.v-btn:focus-visible) { outline: 2px solid rgb(var(--v-theme-primary)); outline-offset: 1px; }
.writing-editor:fullscreen { overflow: auto; padding: 24px; }
.writing-toolbar { display: flex; flex-wrap: wrap; align-items: center; gap: 4px; margin-bottom: 8px; }
.campaign-writing-guide { padding-inline-start: 1.5em; }
.writing-toolbar :deep(.v-input) { flex: 1 1 11rem; }
.writing-editor :deep(.tiptap) { min-height: 12rem; padding: 14px; border: 1px solid var(--input-border10); border-radius: 6px; background: var(--input10); line-height: 1.6; overflow-wrap: anywhere; }
.writing-editor :deep(.tiptap li) { margin-inline-start: 1.5em; }
.writing-editor :deep(.tiptap img) { max-width: 100%; height: auto; }
.writing-editor :deep(.tiptap table) { border-collapse: collapse; width: 100%; }
.writing-editor :deep(.tiptap td), .writing-editor :deep(.tiptap th) { border: 1px solid currentColor; padding: 4px 8px; }
.studio-typography {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.studio-typography > :deep(.v-input) {
  flex: 1 1 8rem;
  min-width: 8rem;
}

.studio-typography :deep(.v-field) {
  background: var(--input10);
}

.studio-typography :deep(.v-field__append-inner) {
  color: rgb(var(--v-theme-primary));
}
</style>
