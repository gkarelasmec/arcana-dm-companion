// Drives the real app into a live session (demo campaign, Traditional profile) and records a
// normalised DOM snapshot of each live section. Usage:
//   node tests/e2e/live-screen.mjs --save   -> writes tests/e2e/baseline/live-sections.json
//   node tests/e2e/live-screen.mjs          -> compares against the baseline, exits 1 on any difference
// Needs the dev server on http://127.0.0.1:4173 (npm run dev). Uses Chrome/Edge with a throwaway profile.
import {readFileSync, writeFileSync, mkdirSync, existsSync} from 'node:fs'
import {launchBrowser} from './cdp.mjs'
import {pathToFileURL} from 'node:url'
import {fixtureSnapshot, suspendAndPatch} from './seed.mjs'

const POPULATED = process.argv.includes('--populated')
const BASELINE = process.env.BASELINE_FILE ? pathToFileURL(process.env.BASELINE_FILE) : new URL(POPULATED ? './baseline/live-sections-populated.json' : './baseline/live-sections.json', import.meta.url)
const URL_ = process.env.ARCANA_URL || 'http://127.0.0.1:4173/'

// Serialises an element to comparable text: volatile ids, times and uuids are masked.
const LOOSE = process.argv.includes('--loose')
const snapshotFn = (selector, loose) => {
  const el = document.querySelector(selector)
  if (!el) return null
  const mask = s => s.replace(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi, '<uuid>')
    .replace(/\b\d{2}:\d{2}:\d{2}\b/g, '<time>').replace(/\b\d{1,2}:\d{2}:\d{2} ?[AP]M\b/g, '<time>')
  const clone = el.cloneNode(true)
  clone.querySelectorAll('canvas').forEach(c => c.replaceWith(document.createTextNode('<canvas ' + c.width + 'x' + c.height + '>')))
  clone.querySelectorAll('[style]').forEach(n => { if (/width|height/.test(n.getAttribute('style'))) n.removeAttribute('style') })
  if (loose) {
    // Layout-transparent Vue island hosts are unwrapped; data-*/type attributes and class order are ignored.
    clone.querySelectorAll('[data-vue-island]').forEach(h => h.replaceWith(...h.childNodes))
    clone.querySelectorAll('#tokenSlot22').forEach(n => n.remove())
    clone.querySelectorAll('.saveexit13').forEach(n => n.classList.remove('saveexit13')) // class added for CSS; the original used a data attribute
    clone.querySelectorAll('#miniAudioSlot17').forEach(h => h.replaceWith(...h.childNodes))
    clone.querySelectorAll('*').forEach(n => {
      for (const a of [...n.attributes]) if (a.name.startsWith('data-') || a.name === 'type' || a.name === 'dispatch' || a.name === 'id' || (a.name === 'aria-pressed' && a.value === 'false') || (a.name === 'value' && n.tagName === 'TEXTAREA') || (a.name === 'aria-current' && a.value === 'false')) n.removeAttribute(a.name)
      if (n.hasAttribute('class')) n.setAttribute('class', n.getAttribute('class').split(/\s+/).filter(Boolean).sort().join(' '))
    })
    clone.querySelectorAll('*').forEach(n => { for (const c of [...n.childNodes]) if (c.nodeType === 3) c.textContent = c.textContent.replace(/\s+/g, ' ').trim() })
    clone.querySelectorAll('.sideParty22 .current22').forEach(n => n.classList.remove('current22')) // original highlighted party rows by accident
    clone.querySelectorAll('*').forEach(n => { const attrs = [...n.attributes].map(a => [a.name, a.value]).sort(); for (const [name] of attrs) n.removeAttribute(name); for (const [name, value] of attrs) n.setAttribute(name, value) })
  }
  return mask(clone.outerHTML.replace(/<!--.*?-->/g, '').replace(/></g, '>\n<').replace(/[ \t]+/g, ' '))
}

export async function openLiveSession(b) {
  await b.goto(URL_)
  await b.waitFor("document.querySelector('[data-action=openLibrary]')")
  await b.run(() => document.querySelector('[data-action=openLibrary]').click()); await b.sleep(400)
  await b.run(() => document.querySelector('[data-open-c]').click()); await b.sleep(600)
  await b.run(() => document.querySelector('[data-launch13]').click()); await b.sleep(700)
  await b.run(() => document.querySelector('[data-profile13=Traditional]').click()); await b.sleep(300)
  await b.run(() => document.querySelector('[data-l13=start]').click())
  await b.waitFor("document.querySelector('.live13')", 8000)
  await b.sleep(600)
}

// Suspends the fresh live session, seeds a party and prepared resources, then resumes it.
export async function openPopulatedLiveSession(b) {
  await openLiveSession(b)
  await suspendAndPatch(b, fixtureSnapshot())
  await b.goto(URL_)
  await b.waitFor("document.querySelector('[data-action=openLibrary]')")
  await b.run(() => document.querySelector('[data-action=openLibrary]').click()); await b.sleep(400)
  await b.run(() => document.querySelector('[data-open-c]').click()); await b.sleep(600)
  await b.run(() => document.querySelector('[data-resume13]').click())
  await b.waitFor("document.querySelector('.live13')", 8000)
  await b.sleep(600)
}

export async function captureSections(b) {
  const labels = await b.run(() => [...document.querySelectorAll('.livenav13 button')].map(x => x.textContent.trim()))
  const out = {}
  for (const label of labels) {
    await b.run(l => [...document.querySelectorAll('.livenav13 button')].find(x => x.textContent.trim() === l).click(), label)
    await b.sleep(500)
    out[label] = {
      work: await b.run(snapshotFn, '.livework13', LOOSE),
      aside: await b.run(snapshotFn, '.livecontext13', LOOSE),
      head: await b.run(snapshotFn, '.livehead13', LOOSE),
      foot: await b.run(snapshotFn, '.livefoot13', LOOSE),
    }
  }
  return out
}

const isMain = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href
if (isMain) {
  const b = await launchBrowser()
  let failed = false
  try {
    await (POPULATED ? openPopulatedLiveSession(b) : openLiveSession(b))
    const snaps = await captureSections(b)
    const errors = b.consoleLog.filter(x => !x.startsWith('debug'))
    if (errors.length) { console.log('Console errors:\n ' + errors.slice(0, 10).join('\n ')); failed = true }
    if (process.argv.includes('--save')) {
      mkdirSync(new URL('./baseline/', import.meta.url), {recursive: true})
      writeFileSync(BASELINE, JSON.stringify(snaps, null, 1))
      console.log('Saved baseline for', Object.keys(snaps).length, 'sections:')
      for (const [k, v] of Object.entries(snaps)) console.log('  ', k.padEnd(26), 'work', String(v.work?.length ?? 'MISSING').padStart(6), 'chars')
    } else if (!existsSync(BASELINE)) { console.log('No baseline; run with --save first'); failed = true }
    else {
      const base = JSON.parse(readFileSync(BASELINE, 'utf8'))
      for (const label of new Set([...Object.keys(base), ...Object.keys(snaps)])) {
        for (const part of ['work', 'aside', 'head', 'foot']) {
          const a = base[label]?.[part], c = snaps[label]?.[part]
          if (a === c) continue
          failed = true
          const al = (a ?? '').split('\n'), cl = (c ?? '').split('\n')
          let i = 0; while (i < al.length && al[i] === cl[i]) i++
          console.log(`DIFF  ${label} / ${part} at line ${i + 1}\n   baseline: ${al[i]?.slice(0, 160)}\n   current : ${cl[i]?.slice(0, 160)}`)
        }
      }
      console.log(failed ? 'FAILED' : 'All ' + Object.keys(base).length + ' live sections match the baseline.')
    }
  } finally { await b.close() }
  process.exit(failed ? 1 : 0)
}
