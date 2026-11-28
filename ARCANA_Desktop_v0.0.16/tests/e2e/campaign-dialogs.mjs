// Campaign-level dialogs: New Campaign (validation + create) and Delete Campaign (cancel + confirm).
//   ARCANA_URL=http://127.0.0.1:4174/ node tests/e2e/campaign-dialogs.mjs --out original.json
//   node tests/e2e/campaign-dialogs.mjs --out current.json
//   node tests/e2e/campaign-dialogs.mjs --compare original.json current.json
import {readFileSync, writeFileSync} from 'node:fs'
import {launchBrowser} from './cdp.mjs'

const arg = name => process.argv[process.argv.indexOf(name) + 1]
if (process.argv.includes('--compare')) {
  const i = process.argv.indexOf('--compare')
  const a = JSON.parse(readFileSync(process.argv[i + 1], 'utf8')), b = JSON.parse(readFileSync(process.argv[i + 2], 'utf8'))
  let bad = 0
  for (const name of new Set([...Object.keys(a), ...Object.keys(b)])) {
    if (JSON.stringify(a[name]) === JSON.stringify(b[name])) { console.log('same  ', name); continue }
    bad++; console.log('DIFFER', name)
    for (const part of ['app', 'modal', 'error']) if (a[name]?.[part] !== b[name]?.[part]) console.log('   ' + part + '\n     original: ' + String(a[name]?.[part]).slice(0, 200) + '\n     current : ' + String(b[name]?.[part]).slice(0, 200))
  }
  console.log(bad ? bad + ' step(s) differ' : 'All steps behave identically')
  process.exit(bad ? 1 : 0)
}

const URL_ = process.env.ARCANA_URL || 'http://127.0.0.1:4173/'
const b = await launchBrowser()
const results = {}
const NL = String.fromCharCode(10)
const squash = s => String(s ?? '').split(NL).map(x => x.trim()).filter(Boolean).join(' | ')
const step = async (name, action) => {
  let error = ''
  try { await action(); await b.sleep(450) } catch (e) { error = String(e.message).split(NL)[0] }
  const s = await b.run(() => ({app: document.querySelector('#app')?.innerText ?? '', modal: document.querySelector('#modal')?.open ? document.querySelector('#modal').innerText : ''}))
  results[name] = {app: squash(s.app).slice(0, 500), modal: squash(s.modal), error}
  console.log((error ? 'ERROR ' : 'ok    ') + name + (error ? '  -> ' + error : ''))
}
const clickText = (scope, text, index = 0) => b.run((scope, text, index) => {
  const hits = [...document.querySelector(scope).querySelectorAll('button')].filter(x => x.textContent.trim() === text)
  if (!hits[index < 0 ? hits.length + index : index]) throw new Error('no button ' + text + ' in ' + scope)
  hits[index < 0 ? hits.length + index : index].click()
}, scope, text, index)
const fill = (selector, text) => b.run((selector, text) => { const el = document.querySelector(selector); el.value = text; el.dispatchEvent(new Event('input', {bubbles: true})) }, selector, text)

try {
  await b.goto(URL_)
  await b.waitFor("document.querySelector('[data-action=openLibrary]')")
  await step('library', async () => { await b.run(() => document.querySelector('[data-action=openLibrary]').click()) })
  await step('new campaign dialog', async () => b.run(() => document.querySelector('[data-action=newCampaign]').click()))
  await step('blank title error', async () => { await fill('#modal input', '   '); await clickText('#modal', 'Create & Begin Session 0 →') })
  await step('cancel new campaign', async () => b.run(() => document.querySelector('#modal [data-action=closeModal]').click()))
  await step('create campaign', async () => {
    await b.run(() => document.querySelector('[data-action=newCampaign]').click()); await b.sleep(300)
    await fill('#modal input', 'Moonlit Court'); await fill('#modal textarea', 'Intrigue by candlelight'); await clickText('#modal', 'Create & Begin Session 0 →')
  })
  await step('back to library', async () => { await b.run(() => document.querySelector('#homeBtn').click()); await b.sleep(400); await b.run(() => document.querySelector('[data-action=openLibrary]').click()) })
  await step('delete dialog', async () => clickText('#app', 'Delete', -1))
  await step('delete cancel', async () => clickText('#modal', 'Cancel'))
  await step('delete confirm', async () => { await clickText('#app', 'Delete', -1); await b.sleep(300); await clickText('#modal', 'Delete permanently') })
  const errors = b.consoleLog.filter(x => !x.startsWith('debug'))
  results['console errors'] = {app: errors.join(' | '), modal: '', error: ''}
  console.log(errors.length ? 'Console errors:' + NL + errors.slice(0, 5).join(NL) : 'No console errors')
  writeFileSync(arg('--out'), JSON.stringify(results, null, 1))
} finally { await b.close() }
