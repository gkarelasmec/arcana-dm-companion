// Session run history dialog: finish a session, reopen it, finish again, then open and use the history.
//   ARCANA_URL=http://127.0.0.1:4174/ node tests/e2e/session-history.mjs --out before.json
//   node tests/e2e/session-history.mjs --out after.json
//   node tests/e2e/session-history.mjs --compare before.json after.json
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
    bad++; console.log('DIFFER', name)
    for (const part of ['app', 'modal', 'error']) if (a[name]?.[part] !== b[name]?.[part]) console.log('   ' + part + '\n     before: ' + String(a[name]?.[part]).slice(0, 220) + '\n     after : ' + String(b[name]?.[part]).slice(0, 220))
  }
  console.log(bad ? bad + ' step(s) differ' : 'All steps behave identically')
  process.exit(bad ? 1 : 0)
}

const b = await launchBrowser()
const results = {}
const NL = String.fromCharCode(10)
const squash = s => String(s ?? '').split(NL).map(x => x.trim()).filter(Boolean).join(' | ')
const BS = String.fromCharCode(92)
const mask = s => s.replace(new RegExp(BS + 'd{1,2}/' + BS + 'd{1,2}/' + BS + 'd{2,4}, ' + BS + 'd{1,2}:' + BS + 'd{2}:' + BS + 'd{2}( ?[AP]M)?', 'g'), '<datetime>').replace(new RegExp(BS + 'd{1,2}:' + BS + 'd{2}:' + BS + 'd{2}', 'g'), '<time>')
const step = async (name, action) => {
  let error = ''
  try { await action(); await b.sleep(500) } catch (e) { error = String(e.message).split(NL)[0] }
  const s = await b.run(() => ({app: document.querySelector('#app')?.innerText ?? '', modal: document.querySelector('#modal')?.open ? document.querySelector('#modal').innerText : ''}))
  results[name] = {app: mask(squash(s.app)).slice(0, 400), modal: mask(squash(s.modal)), error}
  console.log((error ? 'ERROR ' : 'ok    ') + name + (error ? '  -> ' + error : ''))
}
const click = (text, {prefix = false} = {}) => b.run((text, prefix) => {
  const hit = [...document.querySelectorAll('#modal button, #app button')].find(x => { const t = x.textContent.trim().split(String.fromCharCode(10)).join(' ').split('  ').join(' '); return prefix ? t.startsWith(text) : t === text })
  if (!hit) throw new Error('no button ' + text)
  hit.click()
}, text, prefix)
const finishSession = async () => { await click('End Session…'); await b.sleep(300); await click('Finish Session'); await b.sleep(1300) }

try {
  await openPopulatedLiveSession(b)
  await b.run(() => { window.confirm = () => true })
  await step('first finish', finishSession)
  await step('back to sessions', async () => click('← Sessions'))
  await step('reopen session', async () => { await click('Reopen Session'); await b.waitFor("document.querySelector('.live13')", 8000) })
  await step('second finish', finishSession)
  await step('sessions list shows history', async () => click('← Sessions'))
  await step('open history', async () => click('Run history', {prefix: true}))
  await step('export keeps dialog open', async () => click('Export archived report'))
  await step('close history', async () => click('Close'))
  const errors = b.consoleLog.filter(x => !x.startsWith('debug'))
  results['console errors'] = {app: errors.join(' | '), modal: '', error: ''}
  console.log(errors.length ? 'Console errors:' + NL + errors.slice(0, 5).join(NL) : 'No console errors')
  writeFileSync(arg('--out'), JSON.stringify(results, null, 1))
} finally { await b.close() }
