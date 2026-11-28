// Performs a fixed sequence of user actions in a populated live session and records what is visible
// after each step. Run it against the original app and the migrated app and compare the outputs:
//   ARCANA_URL=http://127.0.0.1:4174/ node tests/e2e/live-interactions.mjs --out original.json
//   node tests/e2e/live-interactions.mjs --out current.json
//   node tests/e2e/live-interactions.mjs --compare original.json current.json
import {readFileSync, writeFileSync} from 'node:fs'
import {launchBrowser} from './cdp.mjs'
import {openPopulatedLiveSession} from './live-screen.mjs'

const arg = name => process.argv[process.argv.indexOf(name) + 1]

if (process.argv.includes('--compare')) {
  const i = process.argv.indexOf('--compare')
  const a = JSON.parse(readFileSync(process.argv[i + 1], 'utf8')), b = JSON.parse(readFileSync(process.argv[i + 2], 'utf8'))
  let bad = 0
  for (const name of new Set([...Object.keys(a), ...Object.keys(b)])) {
    if (JSON.stringify(a[name]) === JSON.stringify(b[name])) { console.log('same  ', name); continue }
    bad++
    console.log('DIFFER', name)
    for (const part of ['work', 'aside', 'modal', 'head', 'foot', 'app', 'error']) {
      const x = (a[name]?.[part] ?? '').split('\n'), y = (b[name]?.[part] ?? '').split('\n')
      let k = 0; while (k < x.length && x[k] === y[k]) k++
      if (x[k] !== y[k]) console.log('   ' + part + ' line ' + (k + 1) + '\n     original: ' + String(x[k]).slice(0, 150) + '\n     current : ' + String(y[k]).slice(0, 150))
    }
  }
  console.log(bad ? bad + ' step(s) differ' : 'All steps behave identically')
  process.exit(bad ? 1 : 0)
}

const b = await launchBrowser()
const results = {}
const BS = String.fromCharCode(92)
const TIME = new RegExp(BS + 'd{1,2}:' + BS + 'd{2}:' + BS + 'd{2}( ?[AP]M)?', 'g')
const UUID = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi
const mask = s => String(s ?? '').replace(UUID, '<uuid>').replace(TIME, '<time>')
const snapshot = () => b.run(() => ({
  work: document.querySelector('.livework13')?.innerText ?? '',
  aside: document.querySelector('.livecontext13')?.innerText ?? '',
  modal: document.querySelector('#modal')?.open ? document.querySelector('#modal').innerText : '',
  head: document.querySelector('.livehead13')?.innerText ?? '',
  foot: document.querySelector('.livefoot13')?.innerText ?? '',
  app: (document.querySelector('#app')?.innerText ?? '').slice(0, 900),
}))
const step = async (name, action) => {
  let error = ''
  try { await action(); await b.sleep(350) } catch (e) { error = String(e.message).split('\n')[0] }
  const s = await snapshot()
  results[name] = {work: mask(s.work), aside: mask(s.aside), modal: mask(s.modal), head: mask(s.head), foot: mask(s.foot), app: mask(s.app), error}
  console.log((error ? 'ERROR ' : 'ok    ') + name + (error ? '  -> ' + error : ''))
}
const section = label => b.run(l => [...document.querySelectorAll('.livenav13 button')].find(x => x.textContent.trim() === l).click(), label)
const click = (scope, text, {index = 0, prefix = false} = {}) => b.run((scope, text, index, prefix) => {
  const all = [...document.querySelector(scope).querySelectorAll('button')]
  const hits = all.filter(x => { const t = x.textContent.trim().split(String.fromCharCode(10)).join(' ').split('  ').join(' '); return prefix ? t.startsWith(text) : t === text })
  if (!hits[index]) throw new Error('no button "' + text + '" in ' + scope + ' (have: ' + all.map(x => x.textContent.trim()).slice(0, 10).join(' | ') + ')')
  hits[index].click()
}, scope, text, index, prefix)
const typeInto = (selector, text) => b.run((selector, text) => { const el = document.querySelector(selector); el.focus(); el.value = text; el.dispatchEvent(new Event('input', {bubbles: true})) }, selector, text)
const choose = (selector, value) => b.run((selector, value) => { const el = document.querySelector(selector); el.value = value; el.dispatchEvent(new Event('change', {bubbles: true})) }, selector, value)
const toggle = selector => b.run(selector => { const el = document.querySelector(selector); el.checked = !el.checked; el.dispatchEvent(new Event('change', {bubbles: true})) }, selector)
const closeDialog = () => b.run(() => document.querySelector('#modal [data-action=closeModal]')?.click())
const WORK = '.livework13'

try {
  await openPopulatedLiveSession(b)
  await b.run(() => { window.confirm = () => true; window.alert = () => {} })
  await step('npc search', async () => { await section('NPCs & Relationships'); await typeInto('#liveSearch13', 'sera') })
  await step('npc search cleared + status', async () => { await typeInto('#liveSearch13', ''); await click(WORK, 'Friendly') })
  await step('quest objective', async () => { await section('Quests & Objectives'); await toggle(WORK + ' input[type=checkbox]') })
  await step('quest status', async () => click(WORK, 'In Progress'))
  await step('loot recipient', async () => { await section('Loot & Rewards'); await choose(WORK + ' select', 'Entire Party') })
  await step('secret knowledge', async () => { await section('Secrets & Clues'); await choose(WORK + ' select', 'Known') })
  await step('time +1 hour', async () => { await section('Time & Calendar'); await click(WORK, '+1 hour') })
  await step('rules search', async () => { await section('Rules Reference'); await typeInto(WORK + ' input[type=search]', 'concentration') })
  await step('rules pin', async () => { await typeInto(WORK + ' input[type=search]', ''); await click(WORK, 'Pin') })
  await step('scene board view', async () => { await section('Story & Scenes'); await click(WORK, 'Board') })
  await step('scene nexus view', async () => click(WORK, 'Nexus'))
  await step('scene select', async () => click(WORK, 'The Gilded Gate', {prefix: true}))
  await step('scene complete', async () => click(WORK, 'Mark scene completed'))
  await step('free play', async () => click(WORK, 'Free play'))
  await step('party hp +1', async () => { await section('Party & Characters'); await click(WORK, '+1') })
  await step('party hp key', async () => b.run(() => { const bar = document.querySelector('.livework13 [role=slider]'); bar.focus(); bar.dispatchEvent(new KeyboardEvent('keydown', {key: 'ArrowLeft', bubbles: true})) }))
  await step('party hp drag', async () => {
    const r = await b.run(() => { const e = document.querySelector('.livework13 [role=slider]').getBoundingClientRect(); return {x: e.left, y: e.top + e.height / 2, w: e.width} })
    await b.mouse('mousePressed', r.x + r.w * 0.25, r.y); await b.mouse('mouseMoved', r.x + r.w * 0.75, r.y); await b.mouse('mouseReleased', r.x + r.w * 0.75, r.y)
  })
  await step('party temp hp dialog', async () => click(WORK, 'Temp HP 0'))
  await step('dialog cancel', closeDialog)
  await step('encounter start combat', async () => { await section('Encounters'); await click(WORK, 'Start Combat') })
  await step('combat manager', async () => section('Combat Manager'))
  await step('combat initiative 1', async () => choose(WORK + ' input.tiny18', '15'))
  await step('combat initiative 2', async () => b.run(() => { const el = document.querySelectorAll('.livework13 input.tiny18')[1]; el.value = '12'; el.dispatchEvent(new Event('change', {bubbles: true})) }))
  await step('combat set turn', async () => click(WORK, 'Current turn', {index: 1}))
  await step('combat next turn', async () => click(WORK, 'Next turn →'))
  await step('combat concentration', async () => click(WORK, 'Concentration'))
  await step('combat hp key', async () => b.run(() => { const bar = document.querySelector('.livework13 [role=slider]'); bar.focus(); bar.dispatchEvent(new KeyboardEvent('keydown', {key: 'ArrowLeft', bubbles: true})) }))
  const fillNth = (n, text) => b.run((n, text) => { const el = document.querySelectorAll('#modal input')[n]; el.value = text; el.dispatchEvent(new Event('input', {bubbles: true})) }, n, text)
  await step('hp dialog open', async () => click(WORK, 'HP / AC'))
  await step('hp dialog invalid keeps open', async () => { await fillNth(0, '99'); await fillNth(1, '30'); await click('#modal', 'Apply') })
  await step('hp dialog apply', async () => { await fillNth(0, '18'); await fillNth(1, '30'); await fillNth(2, '16'); await click('#modal', 'Apply') })
  await step('damage dialog apply', async () => { await click(WORK, 'Damage / Heal'); await fillNth(0, '5'); await click('#modal', 'Apply') })
  await step('healing dialog apply', async () => { await click(WORK, 'Damage / Heal'); await choose('#modal select', 'Healing'); await fillNth(0, '2'); await click('#modal', 'Apply') })
  await step('temp hp dialog apply', async () => { await click(WORK, 'Temp HP 0'); await fillNth(0, '4'); await click('#modal', 'Apply') })
  await step('temp hp keep existing', async () => { await click(WORK, 'Temp HP 4'); await fillNth(0, '9'); await choose('#modal select', 'keep'); await click('#modal', 'Apply') })
  await step('movement dialog apply', async () => { await click(WORK, 'Edit'); await fillNth(1, '15'); await click('#modal', 'Apply') })
  await step('rest dialog apply', async () => { await click(WORK, 'Rest resources…'); await choose('#modal select', 'Long Rest'); await click('#modal', 'Apply') })
  const tick = (name, on = true) => b.run((name, on) => {
    const label = [...document.querySelectorAll('#modal label.checklabel')].find(l => l.textContent.trim() === name)
    if (!label) throw new Error('no condition ' + name)
    const box = label.querySelector('input'); box.checked = on; box.dispatchEvent(new Event('change', {bubbles: true}))
  }, name, on)
  await step('conditions dialog open', async () => click(WORK, 'Conditions'))
  await step('conditions preview paralyzed', async () => tick('Paralyzed'))
  await step('conditions preview exhaustion', async () => { await tick('Exhaustion'); await choose('#modal select', '3') })
  await step('conditions apply', async () => click('#modal', 'Apply'))
  await step('conditions reopen keeps state', async () => click(WORK, 'Conditions'))
  await step('conditions clear', async () => { await tick('Paralyzed', false); await tick('Exhaustion', false); await click('#modal', 'Apply') })
  await step('combat mark defeated', async () => click(WORK, 'Mark defeated'))
  await step('combat restore', async () => click(WORK, 'Restore active'))
  await step('combat add enemy dialog', async () => click(WORK, '+ Add enemy'))
  await step('add enemy invalid shows error', async () => click('#modal', 'Apply'))
  await step('combat add enemy apply', async () => { await fillNth(0, 'Goblin'); await fillNth(1, '2'); await fillNth(2, '10'); await click('#modal', 'Apply') })
  await step('add hero invalid shows error', async () => { await click(WORK, '+ Add hero'); await click('#modal', 'Apply') })
  await step('add hero cancel', closeDialog)
  await step('combat remove unit', async () => click(WORK, '− Remove', {index: 2}))
  await step('combat pause', async () => click(WORK, 'Pause'))
  await step('combat resume', async () => click(WORK, 'Resume'))
  await step('combat end', async () => click(WORK, 'End combat'))
  await step('combat new after end', async () => click(WORK, 'New combat'))
  await step('journal', async () => { await closeDialog(); await section('Live Journal') })
  const MODAL = '#modal'
  const applyDialog = () => click(MODAL, 'Apply')
  await step('note dialog open', async () => click(WORK, 'Add improvised event / note'))
  await step('note dialog apply', async () => { await typeInto(MODAL + ' textarea', 'The party hears a distant bell'); await applyDialog() })
  await step('date dialog open', async () => { await section('Time & Calendar'); await click(WORK, 'Set date / time') })
  await step('date dialog apply', async () => { await typeInto(MODAL + ' input', '3rd of Mirtul'); await applyDialog() })
  await step('ruling dialog open', async () => { await section('Rules Reference'); await click(WORK, 'Add ruling / personal reference') })
  await step('ruling empty apply stays open', async () => applyDialog())
  await step('ruling dialog apply', async () => { await typeInto(MODAL + ' input', 'Flanking'); await typeInto(MODAL + ' textarea', 'Advantage when flanked'); await applyDialog() })
  await step('profile dialog open', async () => click('.live13', 'Profile'))
  await step('profile dialog cancel', closeDialog)
  await step('journal after dialogs', async () => section('Live Journal'))
  const FOOT = '.livefoot13'
  await step('take break', async () => click(FOOT, 'Ⅱ Take Break'))
  await step('resume from break', async () => click(FOOT, '▶ Resume'))
  await step('clock ticks', async () => {
    const read = () => b.run(() => document.querySelector('#total13').textContent)
    const before = await read(); await b.sleep(1600); const after = await read()
    if (before === after) throw new Error('clock did not advance: ' + before)
  })
  await step('end dialog open', async () => click('.livehead13', 'End Session…'))
  await step('end dialog cancel', async () => click('#modal', 'Cancel'))
  await step('save and exit', async () => click(FOOT, 'Save & Exit · Resume later'))
  await step('resume after exit', async () => { await b.run(() => document.querySelector('[data-resume13]').click()); await b.waitFor("document.querySelector('.live13')", 8000) })
  await step('end dialog save and exit', async () => { await click('.livehead13', 'End Session…'); await click('#modal', 'Save & Exit'); await b.sleep(600) })
  await step('resume again', async () => { await b.run(() => document.querySelector('[data-resume13]').click()); await b.waitFor("document.querySelector('.live13')", 8000) })
  await step('end dialog finish', async () => { await click('.livehead13', 'End Session…'); await click('#modal', 'Finish Session'); await b.sleep(1200) })
  const errors = b.consoleLog.filter(x => !x.startsWith('debug'))
  results['console errors'] = {work: errors.join('\n'), aside: '', modal: '', error: ''}
  console.log(errors.length ? 'Console errors:\n ' + errors.slice(0, 6).join('\n ') : 'No console errors')
  writeFileSync(arg('--out'), JSON.stringify(results, null, 1))
} finally { await b.close() }
