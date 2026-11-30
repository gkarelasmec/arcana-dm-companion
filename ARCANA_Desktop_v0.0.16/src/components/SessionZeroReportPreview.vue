<script setup>
import { computed, ref, watch } from 'vue'
import { numberReportSection, readReportExclusions, reportPreferenceKey, selectedReportSections } from '../composables/reportPreferences.js'
import { VCheckbox } from 'vuetify/components/VCheckbox'
import { VRadio } from 'vuetify/components/VRadio'
import { VRadioGroup } from 'vuetify/components/VRadioGroup'
import { docxWritingDocument, docxEmbeddedImage, docxReportTable, privateWritingDocxEntries } from '../composables/writingExport.js'
import { VBtn } from 'vuetify/components/VBtn'
import { mdiFilePdfBox, mdiFolderOpenOutline, mdiOpenInNew, mdiPrinterOutline } from '@mdi/js'
import { desktop } from '../services/desktop.js'

const props = defineProps({ model: Object, dispatch: Function })
const parsed = new DOMParser().parseFromString(props.model.html, 'text/html')
function reportSections(document) {
  return [...document.body.children]
    .filter(node => node.tagName === 'SECTION' && (node.querySelector('img, table') || [...node.querySelectorAll('p')].some(p => p.textContent.trim())))
    .map(node => ({ node, key: node.dataset.reportKey }))
}
const sections = reportSections(parsed)
const hidden = readReportExclusions(localStorage, props.model.sessionId, props.model.audience)
const chosen = ref(selectedReportSections(sections, hidden).map(section => sections.indexOf(section)))
watch(chosen, value => {
  try {
    const excluded = sections.flatMap((section, index) => section.key && !value.includes(index) ? [section.key] : [])
    localStorage.setItem(reportPreferenceKey(props.model.sessionId, props.model.audience), JSON.stringify(excluded))
  } catch {}
})
const headings = sections.map(section => section.node.querySelector('h3')?.textContent || 'Section')
const options = ref(false)
const previewScale = ref(null)
const previewScales = [75, 100, 125, 150]
const paperStyle = computed(() => previewScale.value === null
  ? { width: 'min(100%, 210mm)' }
  : { width: '210mm', zoom: previewScale.value / 100 })

function followContents(event) {
  const target = event.target.closest('nav a[href^="#report-section-"]')
  if (!target) return
  const destination = event.currentTarget.querySelector(target.hash)
  if (!destination) return
  event.preventDefault()
  destination.scrollIntoView({ block: 'start', inline: 'nearest' })
}
const theme = ref('classic')
const themeKey = 'arcana.reportStudio.theme'
try { theme.value = localStorage.getItem(themeKey) || theme.value } catch {}
const wordColors = { classic: ['221d25', 'f5ead7'], journal: ['f6eedb', '34271a'], print: ['ffffff', '161616'] }
const themes = {
  classic: 'background:#221d25;color:#f5ead7;border-color:#a4844f',
  journal: 'background:#f6eedb;color:#34271a;border-color:#9c7641',
  print: 'background:#fff;color:#161616;border-color:#444',
}
if (!Object.hasOwn(themes, theme.value)) theme.value = 'classic'
watch(theme, value => { try { localStorage.setItem(themeKey, value) } catch {} })
const html = computed(() => compose(parsed, sections.filter((_, index) => chosen.value.includes(index)).map(section => section.node), props.model.artwork))
function compose(parsed, selection, artwork) {
  const cover = parsed.createElement('header')
  cover.style.cssText = themes[theme.value] + ';padding:2rem;border:1px solid;break-after:page'
  for (const node of parsed.body.children) {
    if (node.tagName !== 'SECTION') cover.append(node.cloneNode(true))
  }
  for (const paragraph of cover.querySelectorAll('p')) paragraph.style.color = 'inherit'
  for (const asset of artwork || []) {
    const img = parsed.createElement('img')
    img.src = asset.src
    img.alt = asset.label
    img.style.cssText = asset.portrait ? 'width:92px;height:110px;object-fit:contain;margin:6px' : 'display:block;max-width:100%;max-height:280px;margin:12px 0'
    cover.append(img)
  }
  const outline = parsed.createElement('nav')
  const title = parsed.createElement('h2')
  title.textContent = 'Contents'
  outline.append(title)
  const list = parsed.createElement('ol')
  const body = parsed.createElement('main')
  selection.forEach((item, index) => {
    const section = item.cloneNode(true)
    section.id = 'report-section-' + index
    numberReportSection(section, index + 1)
    const entry = parsed.createElement('li')
    const link = parsed.createElement('a')
    link.href = '#' + section.id
    link.textContent = item.querySelector('h3')?.textContent || 'Section'
    entry.append(link)
    list.append(entry)
    body.append(section)
  })
  outline.append(list)
  return cover.outerHTML + (selection.length ? outline.outerHTML : '') + body.outerHTML
}

function updateSnapshot() {
  return props.dispatch('reportStudioSnapshot', null, html.value)
}

async function exportDocx() {
  if (busy.value) return
  busy.value = true
  message.value = ''
  try {
    props.dispatch('downloadSessionZeroDocx', null, await docxEntries(html.value, props.model.richDocuments, props.model.richImages))
  } catch {
    message.value = 'Could not export the DOCX with its artwork.'
  } finally {
    busy.value = false
  }
}

async function docxEntries(snapshot, documents = {}, images = {}) {
  const current = new DOMParser().parseFromString(snapshot, 'text/html')
  const content = []
  let wasCover = false
  for (const node of current.querySelectorAll('h1,h2,h3,h4,p,nav ol,header img,main table')) {
    if (node.parentElement?.closest('table')) continue
    const inCover = Boolean(node.closest('header'))
    if (wasCover && !inCover) content.push({ type: 'pageBreak' })
    wasCover = inCover
    if (node.tagName === 'IMG') {
      content.push(await docxEmbeddedImage(node.src, node.alt, node.alt === 'Campaign artwork' ? 500 : 135))
      continue
    }
    if (node.tagName === 'OL') {
      content.push({ type: 'orderedList', content: [...node.children].map(item => ({
        type: 'listItem',
        content: [{ type: 'paragraph', content: [{
          type: 'text', text: item.textContent,
          marks: [{ type: 'link', attrs: { href: item.querySelector('a')?.getAttribute('href') } }],
        }] }],
      })) })
      continue
    }
    const rich = node.closest('[data-report-rich]')
    if (rich && node !== rich.querySelector(':scope > h3')) continue
    if (node.tagName === 'TABLE') {
      content.push(docxReportTable(node))
      continue
    }
    const heading = /^H[1-4]$/.test(node.tagName)
    const [coverFill, coverText] = wordColors[theme.value]
    content.push({
      type: heading ? 'heading' : 'paragraph',
      attrs: { ...(heading ? { level: Number(node.tagName[1]), bookmark: node.tagName === 'H3' && node.parentElement.id?.startsWith('report-section-') ? node.parentElement.id : undefined } : {}), ...(inCover ? { coverFill } : {}) },
      content: [...node.childNodes].flatMap(child => child.nodeName === 'BR'
        ? [{ type: 'hardBreak' }]
        : [{ type: 'text', text: child.textContent, ...(inCover ? { marks: [{ type: 'textStyle', attrs: { color: '#' + coverText } }] } : {}) }]),
    })
    const richDoc = rich && documents[rich.dataset.reportRich]
    if (richDoc) {
      const document = await docxWritingDocument(richDoc, async asset => {
        const src = Object.hasOwn(images, asset.id) ? images[asset.id] : null
        return src ? (await fetch(src)).blob() : null
      }, true)
      content.push(...(document.content || []))
    }
  }
  return privateWritingDocxEntries({ type: 'doc', content }, 'ARCANA | Session Zero')
}
const busy = ref(false)
const message = ref('')
const receipt = ref(null)

async function exportIndividualReports() {
  if (busy.value) return
  busy.value = true
  message.value = ''
  try {
    const reports = []
    for (const snapshot of props.dispatch('individualReportSnapshots', props.model.sessionId)) {
      const doc = new DOMParser().parseFromString(snapshot.html, 'text/html')
      const hidden = readReportExclusions(localStorage, props.model.sessionId, snapshot.audience)
      const allowed = selectedReportSections(reportSections(doc), hidden).map(section => section.node)
      reports.push({ filename: snapshot.filename, entries: await docxEntries(compose(doc, allowed, [])) })
    }
    if (!reports.length) throw Error('No eligible reports')
    const bytes = await props.dispatch('packageIndividualReports', null, reports)
    const result = await desktop.exportIndividualReports(bytes)
    if (result.status === 'saved') message.value = 'Saved ' + reports.length + ' individual reports in ' + result.filename + '.'
    else if (result.status !== 'canceled') throw Error('Save failed')
  } catch {
    message.value = 'Could not save the individual report archive.'
  } finally {
    busy.value = false
  }
}

async function exportPdf() {
  if (busy.value) return
  busy.value = true
  message.value = ''
  receipt.value = null
  try {
    const result = await desktop.exportReportPdf(updateSnapshot())
    if (result.status === 'saved') {
      receipt.value = result
      message.value = `Saved ${result.filename}.`
    } else if (result.status !== 'canceled') {
      message.value = 'Could not export the PDF. Check the destination and try again.'
    }
  } catch {
    message.value = 'Could not export the PDF. Check the destination and try again.'
  } finally {
    busy.value = false
  }
}

async function reveal(action) {
  try {
    if (await desktop.revealReportPdf(receipt.value.id, action)) return
  } catch {}
  message.value = 'Could not open the exported PDF or its location.'
}
</script>

<template>
  <section class="sz-report-shell" aria-label="Session Zero report preview" data-suppress-help>
  <h2>Report Preview</h2>
  <p>Verify the audience and content before export. Approved titles and text will be visible. Keep secrets out of released titles.</p>
  <VBtn color="primary" variant="tonal" @click="options = !options">{{ options ? 'Hide report options' : 'Customize report' }}</VBtn>
  <div v-if="options">
    <VRadioGroup v-model="theme" label="Report theme" inline>
      <VRadio label="ARCANA Classic" value="classic" />
      <VRadio label="Adventurer's Journal" value="journal" />
      <VRadio label="Print Friendly" value="print" />
    </VRadioGroup>
    <VCheckbox v-for="(label, index) in headings" :key="index" v-model="chosen" :value="index" :label="label" hide-details />
  </div>
    <div class="report-preview-controls" role="group" aria-label="Report preview scale">
    <VBtn size="small" variant="tonal" :color="previewScale === null ? 'primary' : undefined"
      :aria-pressed="previewScale === null" @click="previewScale = null">Fit width</VBtn>
    <VBtn v-for="scale in previewScales" :key="scale" size="small" variant="tonal"
      :color="previewScale === scale ? 'primary' : undefined" :aria-pressed="previewScale === scale"
      @click="previewScale = scale">{{ scale }}%</VBtn>
  </div>
  <div class="reportpreview" tabindex="0" role="region" aria-label="Report document" @click="followContents">
    <div class="report-paper" :style="paperStyle" v-html="html"></div>
  </div>
  <p v-if="model.audience !== 'dm' && !sections.length" role="status">No content has been released for this audience. Private material is excluded.</p>
  <p v-if="message" role="status">{{ message }}</p>
  <div class="actions">
    <VBtn v-if="receipt" :prepend-icon="mdiOpenInNew" variant="text" @click="reveal('open')">Open File</VBtn>
    <VBtn v-if="receipt" :prepend-icon="mdiFolderOpenOutline" variant="text" @click="reveal('folder')">Open File Location</VBtn>
    <VBtn data-action="closeModal" :disabled="busy" color="#b8b5bf" variant="tonal">Close</VBtn>
    <VBtn :disabled="busy" color="primary" variant="tonal" @click="exportDocx">Export DOCX</VBtn>
    <VBtn v-if="desktop.has('exportIndividualReports') && model.individualCount" :disabled="busy" color="primary" variant="tonal"
      title="Exports each character's authorized information using each audience's saved section selection"
      @click="exportIndividualReports">Export All Individual Reports (ZIP)</VBtn>
    <VBtn data-printreport @click="updateSnapshot" :disabled="busy" :prepend-icon="mdiPrinterOutline" color="primary" variant="tonal">Print</VBtn>
    <VBtn v-if="desktop.has('exportReportPdf')" :loading="busy" :disabled="busy" :prepend-icon="mdiFilePdfBox"
      color="primary" variant="tonal" @click="exportPdf">Export PDF</VBtn>
  </div>
  </section>
</template>

<style scoped>
:global(#modal:has(.sz-report-shell)) {
  width: min(940px, calc(100vw - 32px));
}
.sz-report-shell .reportpreview {
  max-height: min(55vh, 620px);
  overflow: auto;
  color: #24211d;
  background: #f8f3eb;
}
.sz-report-shell .reportpreview :deep(h1),
.sz-report-shell .reportpreview :deep(h2),
.sz-report-shell .reportpreview :deep(h3),
.sz-report-shell .reportpreview :deep(a) { color: #594325; }
.sz-report-shell .reportpreview :deep(header h1) { color: inherit; }
.report-preview-controls { display: flex; flex-wrap: wrap; gap: 6px; margin-block: 8px; }
.report-paper { margin-inline: auto; }
.sz-report-shell .actions { row-gap: 8px; }
.sz-report-shell .v-btn { background-color: transparent; --v-theme-overlay-multiplier: 1; }
.reportpreview :deep(main table) { width: 100%; border-collapse: collapse; }
.reportpreview :deep(main td), .reportpreview :deep(main th) { border: 1px solid #9d8b77; padding: 4px 8px; }
.reportpreview :deep(main th) { font-weight: bold; }
.reportpreview :deep(main blockquote) { border-inline-start: 3px solid #a68a54; padding-inline-start: 12px; }
.reportpreview :deep(main pre) { white-space: pre-wrap; overflow-wrap: anywhere; }
</style>
