<script setup>
import { computed, ref } from 'vue'
import { EditorContent, useEditor } from '@tiptap/vue-3'
import { VFileInput } from 'vuetify/components/VFileInput'
import { docxWritingDocument, privateWritingDocxEntries, privateWritingHtml } from '../composables/writingExport.js'
import { writingImageAccept } from '../composables/writingImages.js'
import { VBtn } from 'vuetify/components/VBtn'
import { VTextField } from 'vuetify/components/VTextField'
import { VExpansionPanel, VExpansionPanels, VExpansionPanelTitle, VExpansionPanelText } from 'vuetify/components/VExpansionPanel'
import { mdiFormatBold, mdiFormatItalic, mdiFormatUnderline, mdiFormatStrikethrough, mdiUndo, mdiRedo } from '@mdi/js'
import { openWritingDocument, validateDocumentAttributes, writingExtensions } from '../composables/writingDocument.js'

const props = defineProps({ model: { type: Object, required: true }, dispatch: Function })
const narrativeContext = ref([])
function refreshNarrativeContext(panel) {
  if (panel === 'framework') {
    narrativeContext.value = props.dispatch('campaignNarrativeContext', props.model.sessionId) || []
  }
}
const status = ref('')
const nativePdf = Boolean(window.arcanaDesktop?.exportWritingPdf)
const count = ref(0)
const locked = ref(false)
const conflict = ref(false)
const resolving = ref(false)
const imagePending = ref(false)
const recovery = ref(props.model.record?.recovery)
const expanded = ref(false)
const panel = ref(null)
const reading = ref(Boolean(props.model.readOnly))
const advanced = ref(false)
const query = ref('')
const replacement = ref('')
const link = ref('')
const original = ref(props.model.record?.original)
let lastSave = 0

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
  onUpdate({ editor }) {
    updateCount(editor)
    if (!props.model.readOnly) saveDocument(editor)
  },
})

async function saveDocument(editor) {
    const request = ++lastSave
    status.value = 'Saving locally...'
    try {
      const saved = await props.dispatch('saveWritingDocument', props.model.sessionId, {
        kind: props.model.kind, memberId: props.model.memberId, markdown: editor.getMarkdown(), doc: editor.getJSON(),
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
  imagePending.value = true
  status.value = 'Storing image locally...'
  try {
    const asset = await imageDispatch('storeWritingImage', { file })
    if (!asset) throw Error('Unsupported image')
    const inserted = editor.value?.chain().focus().insertContent({ type: 'localImage', attrs: { asset } }).run()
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

const actions = [
  ['Bold', 'toggleBold', mdiFormatBold], ['Italic', 'toggleItalic', mdiFormatItalic],
  ['Underline', 'toggleUnderline', mdiFormatUnderline], ['Strikethrough', 'toggleStrike', mdiFormatStrikethrough],
  ['Undo', 'undo', mdiUndo], ['Redo', 'redo', mdiRedo],
  ['Bullets', 'toggleBulletList'], ['Numbered list', 'toggleOrderedList'], ['Checklist', 'toggleTaskList'],
  ['Quote', 'toggleBlockquote'], ['Divider', 'setHorizontalRule'],
]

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
    const result = await window.arcanaDesktop.exportWritingPdf(html)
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
  <div ref="panel" class="writing-editor" @fullscreenchange="expanded = Boolean(document.fullscreenElement)">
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
    <div class="writing-toolbar" role="group" aria-label="Writing Studio">
      <template v-if="editor && !locked && !reading">
        <VBtn v-for="[label, command, icon] in actions" :key="command" :aria-label="label" :title="label"
          :icon="icon || undefined" variant="text" size="small" @mousedown.prevent @click="run(command)">
          <template v-if="!icon">{{ label }}</template>
        </VBtn>
        <VBtn v-if="!model.skipResourcePicker" size="small" variant="text" @mousedown.prevent @click="connectResource">Connect resource</VBtn>
        <VBtn size="small" variant="text" :aria-expanded="advanced" @click="advanced = !advanced">More tools</VBtn>
      </template>
      <VBtn v-if="!locked && !model.readOnly" size="small" variant="text" @click="toggleRead">{{ reading ? 'Edit' : 'Read mode' }}</VBtn>
      <VBtn size="small" variant="text" @click="toggleFullscreen">{{ expanded ? 'Exit fullscreen' : 'Fullscreen' }}</VBtn>
      <VBtn size="small" variant="text" @click="download(locked ? model.text : editor?.getMarkdown() ?? model.text, '.md', 'text/markdown;charset=utf-8')">Export Markdown</VBtn>
      <VBtn v-if="!locked && editor" size="small" variant="text" @click="exportDocx">Export private DOCX</VBtn>
      <VBtn v-if="!locked && nativePdf" size="small" variant="text" @click="exportPdf">Export private PDF</VBtn>
      <VBtn v-if="original !== undefined" size="small" variant="text"
        @click="download(original, '.original.md', 'text/markdown;charset=utf-8')">Download original Markdown</VBtn>
      <VBtn v-if="locked && model.record" size="small" variant="text"
        @click="download(JSON.stringify(model.record.doc, null, 2), '.json', 'application/json')">Download rich document</VBtn>
    </div>
    <div v-if="conflict" class="writing-toolbar">
      <VBtn :disabled="resolving" variant="outlined" @click="reconcile(false)">Use updated Markdown</VBtn>
      <VBtn :disabled="resolving" variant="outlined" @click="reconcile(true)">Restore saved rich version</VBtn>
    </div>
    <VBtn v-if="recovery?.length" size="small" variant="text"
      @click="download(JSON.stringify(recovery, null, 2), '.recovery.json', 'application/json')">Download recovery versions</VBtn>
    <div v-if="advanced && !locked && !reading" class="writing-toolbar">
      <VBtn size="small" variant="text" @mousedown.prevent @click="run('setParagraph')">Paragraph</VBtn>
      <VBtn v-for="level in 6" :key="level" :aria-label="'Heading ' + level" size="small" variant="text"
        @mousedown.prevent @click="run('toggleHeading', { level })">H{{ level }}</VBtn>
      <VBtn v-for="alignment in ['left', 'center', 'right', 'justify']" :key="alignment" size="small" variant="text"
        @mousedown.prevent @click="run('setTextAlign', alignment)">{{ alignment }}</VBtn>
      <VBtn size="small" variant="text" @mousedown.prevent @click="run('insertTable', { rows: 3, cols: 3, withHeaderRow: true })">Insert table</VBtn>
      <VBtn size="small" variant="text" @mousedown.prevent @click="run('addRowAfter')">Add table row</VBtn>
      <VBtn size="small" variant="text" @mousedown.prevent @click="run('addColumnAfter')">Add table column</VBtn>
      <VBtn size="small" variant="text" @mousedown.prevent @click="run('deleteTable')">Remove table</VBtn>
      <VBtn size="small" variant="text" @mousedown.prevent @click="run('unsetAllMarks')">Clear inline formatting</VBtn>
      <VBtn size="small" variant="text" @mousedown.prevent @click="indentBy(1)">Increase indent</VBtn>
      <VBtn size="small" variant="text" @mousedown.prevent @click="indentBy(-1)">Decrease indent</VBtn>
      <label>Font
        <select @change="run('setFontFamily', $event.target.value)">
          <option value="serif">Serif</option>
          <option value="sans-serif">Sans serif</option>
          <option value="monospace">Monospace</option>
        </select>
      </label>
      <label>Font size
        <select @change="run('setFontSize', $event.target.value)">
          <option v-for="size in [12, 14, 16, 20, 24, 32]" :key="size" :value="size + 'px'">{{ size }} px</option>
        </select>
      </label>
      <label>Line height
        <select @change="run('setLineHeight', $event.target.value)">
          <option v-for="spacing in ['1', '1.25', '1.5', '2']" :key="spacing">{{ spacing }}</option>
        </select>
      </label>
      <VFileInput label="Insert local image" :accept="writingImageAccept" :model-value="null"
        :disabled="imagePending" density="compact" hide-details @update:model-value="addImage" />
      <label>Text color <input type="color" @change="run('setColor', $event.target.value)"></label>
      <label>Highlight <input type="color" @change="run('setHighlight', { color: $event.target.value })"></label>
      <VTextField v-model="link" label="Link URL" density="compact" hide-details />
      <VBtn size="small" variant="text" @mousedown.prevent @click="applyLink">Apply link</VBtn>
      <VBtn size="small" variant="text" @mousedown.prevent @click="run('unsetLink')">Remove link</VBtn>
      <VTextField v-model="query" label="Find text" density="compact" hide-details />
      <VTextField v-model="replacement" label="Replacement" density="compact" hide-details />
      <VBtn size="small" variant="text" @mousedown.prevent @click="find()">Find next</VBtn>
      <VBtn size="small" variant="text" @mousedown.prevent @click="find(true)">Replace match</VBtn>
    </div>
    <EditorContent :editor="editor" />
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
.writing-editor { background: rgb(var(--v-theme-surface)); padding: 12px; }
.writing-editor:fullscreen { overflow: auto; padding: 24px; }
.writing-toolbar { display: flex; flex-wrap: wrap; align-items: center; gap: 4px; margin-bottom: 8px; }
.campaign-writing-guide { padding-inline-start: 1.5em; }
.writing-toolbar :deep(.v-input) { flex: 1 1 11rem; }
.writing-editor :deep(.tiptap) { min-height: 12rem; padding: 14px; border: 1px solid currentColor; overflow-wrap: anywhere; }
.writing-editor :deep(.tiptap li) { margin-inline-start: 1.5em; }
.writing-editor :deep(.tiptap img) { max-width: 100%; height: auto; }
.writing-editor :deep(.tiptap table) { border-collapse: collapse; width: 100%; }
.writing-editor :deep(.tiptap td), .writing-editor :deep(.tiptap th) { border: 1px solid currentColor; padding: 4px 8px; }
</style>
