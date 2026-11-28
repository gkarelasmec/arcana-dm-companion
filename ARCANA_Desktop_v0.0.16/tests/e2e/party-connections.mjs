// Party Connections (Session Zero, step 08): drives the Vue graph with real mouse input.
//   node tests/e2e/party-connections.mjs [--shot out.png]   (needs `npm run dev` on :4173)
import { launchBrowser } from './cdp.mjs'

const URL_ = process.env.ARCANA_URL || 'http://127.0.0.1:4173/'
const b = await launchBrowser({ height: 1500 })
let failed = 0
const check = (name, ok, detail = '') => {
  if (!ok) failed++
  console.log((ok ? 'ok    ' : 'FAIL  ') + name + (ok ? '' : '  -> ' + detail))
}
const clickText = (scope, text) =>
  b.run((scope, text) => {
    const hit = [...document.querySelector(scope).querySelectorAll('button')].find(x => x.textContent.trim() === text)
    if (!hit) throw new Error('no button ' + text + ' in ' + scope)
    hit.click()
  }, scope, text)
const fill = (selector, text) =>
  b.run((selector, text) => {
    const el = document.querySelector(selector)
    el.value = text
    el.dispatchEvent(new Event('input', { bubbles: true }))
  }, selector, text)
const counts = () =>
  b.run(() => ({
    nodes: document.querySelectorAll('#nxsvg [data-nxnode]').length,
    edges: document.querySelectorAll('#nxsvg [data-nxedge]').length,
    modal: document.querySelector('#modal')?.open ? document.querySelector('#modal').innerText : '',
  }))
const center = id =>
  b.run(id => {
    const r = [...document.querySelectorAll('#nxsvg [data-nxnode]')].find(n => n.dataset.nxnode === id).querySelector('.node-main').getBoundingClientRect()
    return [r.x + r.width / 2, r.y + r.height / 2]
  }, id)
const nodeIds = () => b.run(() => [...document.querySelectorAll('#nxsvg [data-nxnode]')].map(n => n.dataset.nxnode))

try {
  await b.goto(URL_)
  await b.waitFor("document.querySelector('[data-action=openLibrary]')")
  await b.run(() => document.querySelector('[data-action=openLibrary]').click())
  await b.run(() => document.querySelector('[data-action=newCampaign]').click())
  await b.sleep(300)
  await fill('#modal input', 'Connections Test')
  await clickText('#modal', 'Create & Begin Session 0 →')
  await b.sleep(500)
  if (await b.evaluate("!!document.querySelector('[data-action=beginZero]')")) await b.run(() => document.querySelector('[data-action=beginZero]').click())
  await b.waitFor("document.querySelector('.stepnav [data-step=\"8\"]')")
  await b.run(() => document.querySelector('.stepnav [data-step="8"]').click())
  await b.waitFor("document.querySelector('#nxsvg')")
  check('graph is rendered by the Vue island', await b.evaluate("!!document.querySelector('[data-vue-island=connections] #nxsvg') && !!document.querySelector('.nexus-toolbar button svg path')"))

  await clickText('#app', 'NPC / Entity')
  await b.sleep(200)
  check('node dialog opens', (await counts()).modal.includes('Add Entity'), JSON.stringify(await counts()))
  await clickText('#modal', 'Save')
  check('empty name is rejected inline', (await counts()).modal.includes('Enter a name.'))
  await fill('#modal input', 'Baron Vale')
  await clickText('#modal', 'Save')
  await b.sleep(400)
  check('NPC added', (await counts()).nodes >= 2, JSON.stringify(await counts()))
  await clickText('#app', 'NPC / Entity')
  await b.sleep(200)
  await fill('#modal input', 'Sister Mara')
  await clickText('#modal', 'Save')
  await b.sleep(400)
  const before = await counts()

  // dragging a node moves it (to an empty spot) and must not open a dialog
  const ids = await nodeIds()
  const a = ids.at(-1), c = ids[0]
  const [ax, ay] = await center(a)
  const [tx, ty] = [ax + 40, ay + 70]
  await b.mouse('mouseMoved', ax, ay)
  await b.mouse('mousePressed', ax, ay)
  for (let i = 1; i <= 8; i++) await b.mouse('mouseMoved', ax + ((tx - ax) * i) / 8, ay + ((ty - ay) * i) / 8)
  await b.mouse('mouseReleased', tx, ty)
  await b.sleep(300)
  check('moving a node by dragging does not open a dialog', !(await counts()).modal.includes('Relationship'))

  // Connect tool: click two nodes
  await clickText('#app', 'Connect')
  for (const id of [a, c]) {
    const [x, y] = await center(id)
    await b.mouse('mouseMoved', x, y)
    await b.mouse('mousePressed', x, y)
    await b.mouse('mouseReleased', x, y)
    await b.sleep(150)
  }
  check('connect tool opens relationship dialog', (await counts()).modal.includes('Create Relationship'), JSON.stringify(await counts()) + ' ' + b.consoleLog.slice(-4).join(' / '))
  await clickText('#modal', 'Save Relationship')
  check('empty relationship name is rejected', (await counts()).modal.includes('Enter a relationship name.'))
  await fill('#modal input', 'Rival')
  await clickText('#modal', 'Save Relationship')
  await b.sleep(400)
  const after = await counts()
  check('edge created', after.edges === before.edges + 1, JSON.stringify({ before, after }))
  check('relationship label is drawn', await b.evaluate("[...document.querySelectorAll('#nxsvg .nxedge text')].some(t => t.textContent === 'Rival')"))

  // edit and remove the edge
  await b.run(() => document.querySelector('#nxsvg .nxedge')?.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0 })))
  await b.sleep(200)
  check('clicking a line edits the relationship', (await counts()).modal.includes('Edit Relationship'), JSON.stringify(await counts()))
  await clickText('#modal', 'Remove link')
  await b.sleep(300)
  check('edge removed', (await counts()).edges === before.edges, JSON.stringify(await counts()))

  // zoom + fit buttons keep working
  const k0 = await b.evaluate("document.querySelector('#nxworld').getAttribute('transform')")
  await b.run(() => document.querySelector('[aria-label="Zoom in"]').click())
  await b.sleep(100)
  check('zoom changes the camera', k0 !== (await b.evaluate("document.querySelector('#nxworld').getAttribute('transform')")))

  // views
  await clickText('#app', 'Shared View')
  await b.sleep(300)
  check('view switch redraws', await b.evaluate("document.querySelector('.nexus-toolbar .primary')?.textContent.trim() === 'Shared View'"))

  const shot = process.argv.indexOf('--shot')
  if (shot > 0) await b.screenshot(process.argv[shot + 1])
  const errors = b.consoleLog.filter(x => !x.startsWith('debug') && !x.startsWith('log') && !x.startsWith('info'))
  check('no console errors', errors.length === 0, errors.slice(0, 5).join(' | '))
} finally {
  await b.close()
}
process.exit(failed ? 1 : 0)
