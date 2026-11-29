<script setup>
import { computed, ref, watch } from 'vue'
import { VCheckbox } from 'vuetify/components/VCheckbox'
import { VRadio } from 'vuetify/components/VRadio'
import { VRadioGroup } from 'vuetify/components/VRadioGroup'
import { privateWritingDocxEntries } from '../composables/writingExport.js'
import { VBtn } from 'vuetify/components/VBtn'
import { mdiFilePdfBox, mdiFolderOpenOutline, mdiOpenInNew, mdiPrinterOutline } from '@mdi/js'

const props = defineProps({ model: Object, dispatch: Function })
const parsed = new DOMParser().parseFromString(props.model.html, 'text/html')
const sections = [...parsed.body.children].filter(node => node.tagName === 'SECTION' && [...node.querySelectorAll('p')].some(p => p.textContent.trim()))
const headings = sections.map(node => node.querySelector('h3')?.textContent || 'Section')
const chosen = ref(sections.map((_, index) => index))
const options = ref(false)
const theme = ref('classic')
const themeKey = 'arcana.reportStudio.theme'
try { theme.value = localStorage.getItem(themeKey) || theme.value } catch {}
const themes = {
  classic: 'background:#221d25;color:#f5ead7;border-color:#a4844f',
  journal: 'background:#f6eedb;color:#34271a;border-color:#9c7641',
  print: 'background:#fff;color:#161616;border-color:#444',
}
if (!Object.hasOwn(themes, theme.value)) theme.value = 'classic'
watch(theme, value => { try { localStorage.setItem(themeKey, value) } catch {} })
const selection = computed(() => sections.filter((_, index) => chosen.value.includes(index)))
const html = computed(() => {
  const cover = parsed.createElement('header')
  cover.style.cssText = themes[theme.value] + ';padding:2rem;border:1px solid;break-after:page'
  for (const node of parsed.body.children) {
    if (node.tagName !== 'SECTION') cover.append(node.cloneNode(true))
  }
  const outline = parsed.createElement('nav')
  const title = parsed.createElement('h2')
  title.textContent = 'Contents'
  outline.append(title)
  const list = parsed.createElement('ol')
  const body = parsed.createElement('main')
  selection.value.forEach((item, index) => {
    const section = item.cloneNode(true)
    section.id = 'report-section-' + index
    const heading = section.querySelector('h3')
    if (heading) heading.textContent = (index + 1) + '. ' + heading.textContent
    const entry = parsed.createElement('li')
    const link = parsed.createElement('a')
    link.href = '#' + section.id
    link.textContent = item.querySelector('h3')?.textContent || 'Section'
    entry.append(link)
    list.append(entry)
    body.append(section)
  })
  outline.append(list)
  return cover.outerHTML + (selection.value.length ? outline.outerHTML : '') + body.outerHTML
})

function updateSnapshot() {
  return props.dispatch('reportStudioSnapshot', null, html.value)
}

function exportDocx() {
  const current = new DOMParser().parseFromString(html.value, 'text/html')
  const content = []
  for (const node of current.querySelectorAll('h1,h2,h3,h4,p,nav ol')) {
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
    const heading = /^H[1-4]$/.test(node.tagName)
    content.push({
      type: heading ? 'heading' : 'paragraph',
      attrs: heading ? { level: Number(node.tagName[1]), bookmark: node.tagName === 'H3' && node.parentElement.id?.startsWith('report-section-') ? node.parentElement.id : undefined } : {},
      content: [{ type: 'text', text: node.textContent }],
    })
  }
  props.dispatch('downloadSessionZeroDocx', null, privateWritingDocxEntries({ type: 'doc', content }, 'ARCANA | Session Zero'))
}
const desktop = window.arcanaDesktop
const busy = ref(false)
const message = ref('')
const receipt = ref(null)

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
  <h2>Report Preview</h2>
  <p>Verify the audience and content before export. Approved titles and text will be visible. Keep secrets out of released titles.</p>
  <VBtn variant="text" @click="options = !options">{{ options ? 'Hide report options' : 'Customize report' }}</VBtn>
  <div v-if="options">
    <VRadioGroup v-model="theme" label="Report theme" inline>
      <VRadio label="ARCANA Classic" value="classic" />
      <VRadio label="Adventurer's Journal" value="journal" />
      <VRadio label="Print Friendly" value="print" />
    </VRadioGroup>
    <VCheckbox v-for="(label, index) in headings" :key="index" v-model="chosen" :value="index" :label="label" hide-details />
  </div>
  <div class="reportpreview" v-html="html"></div>
  <p v-if="message" role="status">{{ message }}</p>
  <div class="actions">
    <VBtn v-if="receipt" :prepend-icon="mdiOpenInNew" variant="text" @click="reveal('open')">Open File</VBtn>
    <VBtn v-if="receipt" :prepend-icon="mdiFolderOpenOutline" variant="text" @click="reveal('folder')">Open File Location</VBtn>
    <VBtn data-action="closeModal" :disabled="busy" variant="text">Close</VBtn>
    <VBtn :disabled="busy" variant="outlined" @click="exportDocx">Export DOCX</VBtn>
    <VBtn data-printreport @click="updateSnapshot" :disabled="busy" :prepend-icon="mdiPrinterOutline" variant="outlined">Print</VBtn>
    <VBtn v-if="desktop?.exportReportPdf" :loading="busy" :disabled="busy" :prepend-icon="mdiFilePdfBox"
      color="primary" variant="tonal" @click="exportPdf">Export PDF</VBtn>
  </div>
</template>
