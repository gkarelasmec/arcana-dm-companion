// The app's header, footer, toast message and notification panel. Written before step 5, pull request 3 moved them to
// Vuetify, to record how they behaved then. Made-up data only.
import {
  campaignCard,
  createCampaign,
  expect,
  openApp,
  openCampaign,
  openLibrary,
  sessionRow,
  startExampleSession,
  storedMetadata,
  test,
} from './arcana.js'
import { asUpload, chooseBackup, importSample, openImported, toast } from './packages.js'

const header = page => page.getByRole('banner')
const button = (page, name) => header(page).getByRole('button', { name })
const mainMenu = page => button(page, 'Main Menu')
const search = page => button(page, 'Search · Ctrl+K')
const notificationsButton = page => button(page, /^Notifications/)
const guideToggle = page => page.locator('#help6Toggle')
const guideSelect = page => header(page).getByRole('combobox', { name: 'DM Guide detail level' })
const panel = page => page.getByRole('dialog', { name: 'Notifications' })
const searchDialog = page => page.getByRole('dialog', { name: 'Campaign search' })
const tooltip = page => page.locator('#arcanaHelp6')
const menuHeading = page => page.getByRole('heading', { name: 'Your adventure awaits.' })
const focused = locator => locator.evaluate(element => element === document.activeElement)

// A file that isn't a backup: the import refuses it with a toast, and nothing is stored.
const importRefused = (page, name = 'made-up.arcana') => chooseBackup(page, asUpload(name, '{'))

async function openPreparation(page) {
  await openCampaign(page, 'Crimson House')
  await page.getByRole('button', { name: /New Session/ }).click()
  await page.locator('[data-create4="Create from Scratch"]').click()
  await expect(search(page)).toBeVisible()
}

// Preparation in a campaign with one library resource, which the search can link to the session. The sample backup is
// made up.
async function openPreparationWithResource(page) {
  await importSample(page, 'hotfix7', 4)
  await openImported(page)
  await page.getByRole('button', { name: /New Session/ }).click()
  await page.locator('[data-create4="Create from Scratch"]').click()
  await expect(search(page)).toBeVisible()
}

async function linkFirstResource(page) {
  await search(page).click()
  await searchDialog(page).getByRole('button', { name: '+ Use' }).first().click()
  await expect(toast(page)).toHaveText('Resource linked to this session')
  await searchDialog(page).getByRole('button', { name: 'Close' }).click()
}

// The header controls that are on screen, in the order they are laid out.
async function controlsInOrder(page, controls) {
  const places = []
  for (const [name, control] of Object.entries(controls)) {
    if (!(await control.isVisible())) continue
    const box = await control.boundingBox()
    places.push({ name, x: box.x })
  }
  return places.sort((a, b) => a.x - b.x).map(place => place.name)
}

test('the header and footer show the brand, the controls in order and the footer lines', async ({ page }) => {
  await openApp(page)
  await expect(header(page)).toContainText('ARCANA')
  await expect(header(page)).toContainText('Dungeon Master Companion')
  await expect(page.locator('#saveStatus')).toHaveText('Saved locally · IndexedDB')
  await expect(page.locator('#saveStatus')).toHaveAttribute('role', 'status')
  await expect(page.locator('#saveStatus')).toHaveAttribute('aria-live', 'polite')
  await expect(mainMenu(page)).toBeVisible()
  await expect(search(page)).toBeHidden()
  await expect(button(page, 'Recover saved data')).toHaveCount(0)
  await expect(guideSelect(page)).toHaveAttribute('aria-label', 'DM Guide detail level')
  const footer = page.getByRole('contentinfo')
  await expect(footer.locator('span')).toHaveText([
    'ARCANA / DM WORKSTATION',
    'OFFLINE · DM ONLY · PHYSICAL DICE',
    'v0.0.16 · VUE / DESKTOP PREVIEW',
  ])

  const controls = {
    status: page.locator('#saveStatus'),
    guide: guideToggle(page),
    level: guideSelect(page),
    menu: mainMenu(page),
    notifications: notificationsButton(page),
  }
  expect(await controlsInOrder(page, controls)).toEqual(['status', 'guide', 'level', 'menu', 'notifications'])

  await openPreparation(page)
  expect(await controlsInOrder(page, { ...controls, search: search(page) })).toEqual([
    'status',
    'search',
    'guide',
    'level',
    'menu',
    'notifications',
  ])
  // The preparation wizard hides the footer.
  await expect(page.getByRole('contentinfo')).toHaveCount(0)
})

test('Main Menu returns to the main menu from other screens', async ({ page }) => {
  await openApp(page)
  await openLibrary(page)
  await mainMenu(page).click()
  await expect(menuHeading(page)).toBeVisible()

  await openPreparation(page)
  await mainMenu(page).click()
  await expect(menuHeading(page)).toBeVisible()
  await expect(search(page)).toBeHidden()
})

// Main Menu saves before leaving, even with nothing changed: in a window whose data is out of date, that save is what
// reports the conflict.
test('Main Menu saves before it leaves', async ({ context }) => {
  const first = await context.newPage()
  const second = await context.newPage()
  await openApp(first)
  await openApp(second)
  await expect(second.locator('#saveStatus')).toHaveText('Saved locally · IndexedDB')
  await createCampaign(first, 'Made-up Alpha')
  await expect(first.locator('#saveStatus')).toHaveText('Saved locally · IndexedDB')

  await mainMenu(second).click()
  await expect(second.locator('#saveStatus')).toHaveText('Storage conflict — export before reload')
  expect(await storedMetadata(first)).toContain('Made-up Alpha')
})

test('Search shows only while preparing a session and opens the campaign search', async ({ page }) => {
  await openApp(page)
  await expect(search(page)).toBeHidden()
  await page.keyboard.press('Control+k')
  await expect(searchDialog(page)).toHaveCount(0)

  // Session Zero's wizard has no search.
  await createCampaign(page, 'Lantern Coast')
  await page.locator('[data-action="beginZero"]').click()
  await expect(page.locator('[data-action="nextStep"]')).toBeVisible()
  await expect(search(page)).toBeHidden()
  await page.keyboard.press('Control+k')
  await expect(searchDialog(page)).toHaveCount(0)
  await mainMenu(page).click()

  await openPreparation(page)
  await search(page).click()
  await expect(searchDialog(page)).toBeVisible()
  await searchDialog(page).getByRole('button', { name: 'Close' }).click()
  await expect(searchDialog(page)).toBeHidden()
  await page.keyboard.press('Control+k')
  await expect(searchDialog(page)).toBeVisible()
  await page.keyboard.press('Escape')

  await page.locator('[data-action="exitWizard"]').filter({ visible: true }).first().click()
  await expect(sessionRow(page, 'Session Zero')).toBeVisible()
  await expect(search(page)).toBeHidden()
})

test('Search stays hidden on the launch and live screens', async ({ page }) => {
  await openApp(page)
  await openCampaign(page, 'Crimson House')
  await sessionRow(page, 'Shadows of the Past').getByRole('button', { name: 'Start Session' }).click()
  await expect(page.locator('[data-l13="start"]')).toBeVisible()
  await expect(search(page)).toBeHidden()
  await mainMenu(page).click()

  await startExampleSession(page)
  await expect(search(page)).toBeHidden()
})

test('linking a resource from the search gives the focus back to the Search button', async ({ page }) => {
  await openApp(page)
  await openPreparationWithResource(page)
  // Opened with the keyboard from another control: closing the dialog alone would give the focus back to that one.
  await mainMenu(page).focus()
  await page.keyboard.press('Control+k')
  await searchDialog(page).getByRole('button', { name: '+ Use' }).first().click()
  await expect(toast(page)).toHaveText('Resource linked to this session')
  await searchDialog(page).getByRole('button', { name: 'Close' }).click()
  await expect.poll(() => focused(search(page))).toBe(true)
})

// Today's help: the buttons have it, the DM Guide toggle and the guide level dropdown don't (the engine leaves help
// off dropdowns), whether pointed at or focused with the keyboard.
test('the header buttons have DM Guide help; the guide toggle and level dropdown have none', async ({ page }) => {
  const helpFor = async control => {
    await page.mouse.move(0, 400)
    await expect(tooltip(page)).toBeHidden()
    await control.hover()
    await expect(tooltip(page)).toBeVisible()
    return (await tooltip(page).innerText()).replace(/\s+/g, ' ')
  }
  // The tooltip appears half a second after hovering, 650 ms after focusing; wait well past that.
  const expectNoHelp = async () => {
    await page.waitForTimeout(1200)
    await expect(tooltip(page)).toBeHidden()
  }
  const ideas =
    'Use a title or let ARCANA number the session. Choose a possible story objective and leave the outcome open.'

  await openApp(page)
  await openPreparation(page)
  expect(await helpFor(mainMenu(page))).toBe(
    'DM GUIDE · SESSION IDENTITY Return to the Campaign Library. Your current preparation is saved.',
  )
  expect(await helpFor(search(page))).toBe(`DM GUIDE · SESSION IDENTITY Action: Search · Ctrl+K. ${ideas}`)
  expect(await helpFor(notificationsButton(page))).toBe(`DM GUIDE · SESSION IDENTITY Action: Notifications. ${ideas}`)

  for (const control of [guideToggle(page), guideSelect(page)]) {
    await page.mouse.move(0, 400)
    await expect(tooltip(page)).toBeHidden()
    // force: the dropdown draws its text over its input, which is what a pointer meets.
    await control.hover({ force: true })
    await expectNoHelp()
  }

  // Keyboard: back from Main Menu to the dropdown, then to the toggle.
  await page.mouse.move(0, 400)
  await mainMenu(page).focus()
  await page.keyboard.press('Shift+Tab')
  await expect.poll(() => focused(guideSelect(page))).toBe(true)
  await expectNoHelp()
  await page.keyboard.press('Shift+Tab')
  await expect.poll(() => focused(guideToggle(page))).toBe(true)
  await expectNoHelp()

  // The notification panel's buttons have none either.
  await notificationsButton(page).click()
  await expect.poll(() => focused(panel(page).getByRole('button', { name: 'Close' }))).toBe(true)
  await panel(page).getByRole('button', { name: 'Close' }).hover()
  await expectNoHelp()
})

test('a toast message stays for three and a half seconds, and a new one starts the time again', async ({ page }) => {
  await page.clock.install()
  await openApp(page)
  await expect(toast(page)).toBeHidden()
  await page.clock.pauseAt(new Date(Date.now() + 60_000))

  await mainMenu(page).focus()
  await importRefused(page)
  await expect(toast(page)).toContainText('Import failed:')
  await expect(page.getByRole('status').filter({ hasText: 'Import failed:' })).toBeVisible()
  const first = await toast(page).innerText()

  await page.clock.runFor(3000)
  await expect(toast(page)).toBeVisible()
  await importRefused(page, 'another.arcana')
  // The same text is already on screen; wait until the second message has really arrived before moving the clock.
  await expect(notificationsButton(page).getByLabel('2 unread')).toBeVisible()
  await expect(toast(page)).toHaveText(first)
  await page.clock.runFor(3000)
  await expect(toast(page)).toBeVisible()
  await page.clock.runFor(600)
  await expect(toast(page)).toBeHidden()

  // Pointing at the message doesn't hold it, and it never takes the focus.
  await importRefused(page)
  await expect(toast(page)).toBeVisible()
  await toast(page).hover()
  expect(await page.evaluate(() => Boolean(document.activeElement?.closest('#toast')))).toBe(false)
  await page.clock.runFor(3400)
  await expect(toast(page)).toBeVisible()
  await page.clock.runFor(200)
  await expect(toast(page)).toBeHidden()
})

test('the notification panel lists messages, counts unread ones and closes only on request', async ({ page }) => {
  await openApp(page)
  await expect(notificationsButton(page)).toHaveText('Notifications')
  await notificationsButton(page).click()
  await expect(panel(page)).toBeVisible()
  await expect(panel(page)).toContainText('No notifications yet.')
  await expect.poll(() => focused(panel(page).getByRole('button', { name: 'Close' }))).toBe(true)
  await page.keyboard.press('Escape')
  await expect(panel(page)).toBeHidden()
  await expect.poll(() => focused(notificationsButton(page))).toBe(true)

  await importRefused(page)
  await expect(notificationsButton(page).getByLabel('1 unread')).toHaveText('1')
  await importRefused(page, 'another.arcana')
  await expect(notificationsButton(page).getByLabel('2 unread')).toHaveText('2')

  await notificationsButton(page).click()
  await expect(panel(page).getByRole('listitem')).toHaveCount(2)
  await expect(panel(page).getByRole('listitem').first()).toContainText('Import failed:')
  await expect(panel(page).locator('time').first()).toHaveText(/^\d{2}:\d{2}( [AP]M)?$/)
  await expect(panel(page).locator('time').first()).toHaveAttribute('datetime', /^\d{4}-\d{2}-\d{2}T/)

  // A click outside leaves it open. A closing dialog stays on screen for a moment, so wait before looking.
  await page.mouse.click(10, 450)
  await page.waitForTimeout(700)
  await expect(panel(page)).toBeVisible()
  await panel(page).getByRole('button', { name: 'Close' }).click()
  await expect(panel(page)).toBeHidden()
  await expect(notificationsButton(page)).toHaveText('Notifications')
  await expect.poll(() => focused(notificationsButton(page))).toBe(true)
})

test('the notification panel lists the newest message first', async ({ page }) => {
  await openApp(page)
  await openPreparationWithResource(page)
  await linkFirstResource(page)
  await mainMenu(page).click()
  await importRefused(page)

  await notificationsButton(page).click()
  const items = panel(page).getByRole('listitem')
  await expect(items.first()).toContainText('Import failed:')
  await expect(items.nth(1)).toContainText('Resource linked to this session')
})

test('Ctrl+K opens the campaign search over the notification panel', async ({ page }) => {
  await openApp(page)
  await openPreparation(page)
  await notificationsButton(page).click()
  await expect(panel(page)).toBeVisible()
  await page.keyboard.press('Control+k')
  await expect(searchDialog(page)).toBeVisible()
  await expect.poll(() => focused(page.locator('#query7'))).toBe(true)
  await page.keyboard.type('crim')
  await expect(page.locator('#query7')).toHaveValue('crim')
  await page.keyboard.press('Escape')
  await expect(searchDialog(page)).toBeHidden()
  // As above: a panel that was closing too would still be on screen for a moment.
  await page.waitForTimeout(700)
  await expect(panel(page)).toBeVisible()
})

test('recovery mode adds a header button that downloads and then replaces the stored data', async ({
  page,
  expectedDialogs,
}) => {
  const recover = () => button(page, 'Recover saved data')
  const dialog = page.getByRole('dialog', { name: 'Saved data recovery' })
  await openApp(page)
  await expect(page.locator('#saveStatus')).toHaveText('Saved locally · IndexedDB')
  await page.evaluate(
    () =>
      new Promise((resolve, reject) => {
        const request = indexedDB.open('arcana.dm.metadata.v001')
        request.onerror = () => reject(request.error)
        request.onsuccess = () => {
          const tx = request.result.transaction('metadata', 'readwrite')
          tx.objectStore('metadata').put('{"campaigns":"not a list"}', 'arcana.dm.prototype.v002')
          tx.oncomplete = () => {
            request.result.close()
            resolve()
          }
        }
      }),
  )
  await page.reload()
  await expect(recover()).toBeVisible()
  expect(
    await controlsInOrder(page, { recover: recover(), status: page.locator('#saveStatus'), menu: mainMenu(page) }),
  ).toEqual(['recover', 'status', 'menu'])

  await recover().click()
  await expect(dialog).toBeVisible()
  await expect(dialog.getByRole('button', { name: 'Replace with current in-memory data' })).toBeDisabled()
  const download = page.waitForEvent('download')
  await dialog.getByRole('button', { name: 'Download raw data' }).click()
  expect((await download).suggestedFilename()).toBe('ARCANA-recovery.json')

  expectedDialogs.push(/^Replace the malformed saved data/)
  await dialog.getByRole('button', { name: 'Replace with current in-memory data' }).click()
  await expect(toast(page)).toHaveText('Storage replaced with current data.')
  await expect(dialog).toBeHidden()
  await expect(recover()).toHaveCount(0)
  expect(await storedMetadata(page)).toContain('Crimson House')
})

// A button's focus ring is its own outline. A component library's ring drawn as a separate layer can escape the button
// and frame the whole header, which the screenshot comparison doesn't see (it captures no focus states).
test('focusing a header or panel button draws no extra layer over its surroundings', async ({ page }) => {
  const layer = control => control.evaluate(element => getComputedStyle(element, '::after').content)
  await openApp(page)
  await openPreparation(page)
  await mainMenu(page).focus()
  // Tab and back, so the browser treats the focus as the keyboard's.
  await page.keyboard.press('Tab')
  await page.keyboard.press('Shift+Tab')
  for (const control of [search(page), guideToggle(page), mainMenu(page), notificationsButton(page)]) {
    await control.focus()
    expect(await layer(control)).toBe('none')
  }
  await page.keyboard.press('Enter')
  const close = panel(page).getByRole('button', { name: 'Close' })
  await expect.poll(() => focused(close)).toBe(true)
  expect(await layer(close)).toBe('none')
})

test('on a narrow window the header keeps its controls on screen', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await openApp(page)
  for (const control of [guideToggle(page), guideSelect(page), mainMenu(page), notificationsButton(page)]) {
    await expect(control).toBeInViewport()
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  await openLibrary(page)
  await expect(campaignCard(page, 'Crimson House')).toBeVisible()
})
