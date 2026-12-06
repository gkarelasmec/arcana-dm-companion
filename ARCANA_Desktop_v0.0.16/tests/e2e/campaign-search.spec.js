// The campaign search the DM uses while preparing a session (the header button and Ctrl+K). Written before step 5, pull
// request 4 moved it from the engine's shared dialog to Vue, to record how it behaved then. Made-up data only.
import { expect, openApp, openCampaign, test } from './arcana.js'
import { toast } from './packages.js'
import { openSearchablePreparation, resource, sceneCount, storedLinks } from './search.js'

const header = page => page.getByRole('banner')
const searchButton = page => header(page).getByRole('button', { name: 'Search · Ctrl+K' })
const mainMenu = page => header(page).getByRole('button', { name: 'Main Menu' })
const notificationsButton = page => header(page).getByRole('button', { name: /^Notifications/ })
const panel = page => page.getByRole('dialog', { name: 'Notifications' })
const search = page => page.getByRole('dialog', { name: 'Campaign search' })
const query = page => search(page).getByRole('textbox', { name: 'Search campaign' })
const type = page => search(page).getByRole('combobox', { name: /^Type/ })
// force: a Vuetify dropdown draws its chosen value over its input, which is what a pointer meets.
const openTypes = page => type(page).click({ force: true })
const inSession = page => search(page).getByRole('checkbox', { name: 'In this session' })
const rows = page => search(page).locator('.resrow4')
const names = page => rows(page).locator('b')
const row = (page, name) => rows(page).filter({ has: page.getByText(name, { exact: true }) })
const heading = page => page.locator('.workmain h1')
const focused = locator => locator.evaluate(element => element === document.activeElement)

const allNames = ['Bell Tower', 'Ember Hall', 'Drowned bell', 'Sera Quill', 'Bell', 'Φάρος · 鐘 🔔']

async function openSearch(page) {
  await searchButton(page).click()
  await expect(search(page)).toBeVisible()
  await expect.poll(() => focused(query(page))).toBe(true)
}

// A closing dialog stays on screen for a moment, so wait before looking for one that should have stayed open.
async function expectStaysOpen(page, dialog) {
  await page.waitForTimeout(700)
  await expect(dialog).toBeVisible()
}

async function expectNoSearch(page) {
  await page.waitForTimeout(500)
  await expect(search(page)).toBeHidden()
}

test('the search opens only while a session is being prepared', async ({ page }) => {
  await openApp(page)
  await openCampaign(page, 'Crimson House')
  await page.keyboard.press('Control+k')
  await expectNoSearch(page)
  await expect(searchButton(page)).toBeHidden()

  await page.getByRole('button', { name: /New Session/ }).click()
  await page.locator('[data-create4="Create from Scratch"]').click()
  await openSearch(page)
  await expect(search(page)).toContainText('DM only · Find existing material by name, type or notes.')
  await expect(query(page)).toHaveAttribute('placeholder', 'Name, type, notes…')
  await search(page).getByRole('button', { name: 'Close' }).click()
  await expect(search(page)).toBeHidden()

  for (const shortcut of ['Control+k', 'Meta+k']) {
    await page.keyboard.press(shortcut)
    await expect(search(page)).toBeVisible()
    await expect.poll(() => focused(query(page))).toBe(true)
    await page.keyboard.press('Escape')
    await expect(search(page)).toBeHidden()
  }
})

test('Escape and Close return the focus; a click outside leaves the search open', async ({ page }) => {
  await openSearchablePreparation(page)
  await openSearch(page)
  await page.keyboard.press('Escape')
  await expect(search(page)).toBeHidden()
  await expect.poll(() => focused(searchButton(page))).toBe(true)

  // Opened from another control with the keyboard: the focus goes back to that one.
  await mainMenu(page).focus()
  await page.keyboard.press('Control+k')
  await expect.poll(() => focused(query(page))).toBe(true)
  await page.keyboard.press('Escape')
  await expect.poll(() => focused(mainMenu(page))).toBe(true)
  await page.keyboard.press('Control+k')
  await search(page).getByRole('button', { name: 'Close' }).click()
  await expect(search(page)).toBeHidden()
  await expect.poll(() => focused(mainMenu(page))).toBe(true)

  await openSearch(page)
  await page.mouse.click(10, 450)
  await expectStaysOpen(page, search(page))
})

test('a second Ctrl+K keeps what was typed', async ({ page }) => {
  await openSearchablePreparation(page)
  await openSearch(page)
  await page.keyboard.type('bel')
  await page.keyboard.press('Control+k')
  await expectStaysOpen(page, search(page))
  await expect(search(page)).toHaveCount(1)
  await expect(query(page)).toHaveValue('bel')
})

test('the search lists the campaign material, ranks matches and filters by type', async ({ page }) => {
  await openSearchablePreparation(page)
  await openSearch(page)
  await expect(search(page)).toContainText('6 matching resource(s)')
  await expect(names(page)).toHaveText(allNames)
  await expect(row(page, 'Drowned bell')).toContainText('Soundtrack')

  // An exact name, then a name that starts with it, then one that holds it, then a match in the notes only.
  await query(page).fill('bell')
  await expect(names(page)).toHaveText(['Bell', 'Bell Tower', 'Drowned bell', 'Sera Quill'])
  // Case and accents don't matter, in any script.
  await query(page).fill('ΦΑΡΟΣ')
  await expect(names(page)).toHaveText(['Φάρος · 鐘 🔔'])
  await query(page).fill('nothing like this')
  await expect(search(page)).toContainText('0 matching resource(s)')
  await expect(search(page)).toContainText('No matching resources. Try another term or clear filters.')
  await query(page).fill('')

  await openTypes(page)
  await page.getByRole('option', { name: 'Media' }).click()
  await expect(names(page)).toHaveText(['Drowned bell'])
  await expect(search(page)).toContainText('1 matching resource(s)')
  await openTypes(page)
  // The list may open scrolled to the chosen type.
  // Vuetify draws only the options in view, so scroll until the first one is there.
  await expect(async () => {
    await page.getByRole('listbox').evaluate(list => (list.scrollTop = 0))
    await page.getByRole('option', { name: 'All types' }).click({ timeout: 1000 })
  }).toPass()
  await expect(names(page)).toHaveText(allNames)

  await inSession(page).check()
  await expect(search(page)).toContainText('0 matching resource(s)')
})

test('a long list shows its first 80 matches', async ({ page }) => {
  const many = Array.from({ length: 85 }, (_, i) => resource(`many-${i}`, 'scene', `Corridor ${i + 1}`))
  await openSearchablePreparation(page, many)
  await openSearch(page)
  await expect(search(page)).toContainText('85 matching resource(s) · first 80 shown; refine search')
  await expect(rows(page)).toHaveCount(80)
  await query(page).fill('Corridor 85')
  await expect(names(page)).toHaveText(['Corridor 85'])
})

test('+ Use links a resource and what it links to, and the focus then goes to the search button', async ({ page }) => {
  await openSearchablePreparation(page)
  // Opened from another control, so closing alone wouldn't give the search button the focus.
  await mainMenu(page).focus()
  await page.keyboard.press('Control+k')
  await row(page, 'Bell Tower').getByRole('button', { name: '+ Use' }).click()
  await expect(toast(page)).toHaveText('Resource linked to this session')
  for (const name of ['Bell Tower', 'Sera Quill'])
    await expect(row(page, name).getByRole('button', { name: 'In session' })).toBeDisabled()
  await expect(row(page, 'Ember Hall').getByRole('button', { name: '+ Use' })).toBeEnabled()

  // Today's behavior (reported as a bug): the filter and the "In session" label use what was linked when the search
  // opened, so they leave out what was linked since.
  await inSession(page).check()
  await expect(search(page)).toContainText('0 matching resource(s)')
  await inSession(page).uncheck()
  await expect(row(page, 'Bell Tower')).not.toContainText('· In session')

  await search(page).getByRole('button', { name: 'Close' }).click()
  await expect.poll(() => focused(searchButton(page))).toBe(true)
  // Only the resource itself is stored; what it links to follows from it.
  await expect.poll(() => storedLinks(page)).toEqual(['scene-1'])

  await openSearch(page)
  await expect(row(page, 'Bell Tower')).toContainText('Scene · In session')
  await inSession(page).check()
  await expect(names(page)).toHaveText(['Bell Tower', 'Sera Quill'])
})

test('the preparation screen shows what was linked once the search closes', async ({ page }) => {
  await openSearchablePreparation(page)
  await page.locator('[data-step="3"]').click()
  await expect(sceneCount(page)).toHaveText('0 selected · 1 available in campaign')
  await openSearch(page)
  await row(page, 'Bell Tower').getByRole('button', { name: '+ Use' }).click()
  await search(page).getByRole('button', { name: 'Close' }).click()
  await expect(search(page)).toBeHidden()
  await expect(sceneCount(page)).toHaveText('1 selected · 1 available in campaign')
})

test('Open and Enter show the resource; closing it returns the focus to where the search was opened', async ({
  page,
}) => {
  const editor = name => page.getByRole('dialog', { name })
  await openSearchablePreparation(page)
  await openSearch(page)
  await row(page, 'Ember Hall').getByRole('button', { name: 'Open' }).click()
  await expect(editor('Edit Location')).toBeVisible()
  await expect(search(page)).toBeHidden()
  await expect(editor('Edit Location').getByRole('textbox', { name: /^Name/ })).toHaveValue('Ember Hall')
  await page.keyboard.press('Escape')
  await expect(editor('Edit Location')).toBeHidden()
  await expect.poll(() => focused(searchButton(page))).toBe(true)

  // Enter opens the first match.
  await mainMenu(page).focus()
  await page.keyboard.press('Control+k')
  await query(page).fill('drowned')
  await query(page).press('Enter')
  await expect(editor('Edit Media')).toBeVisible()
  await expect(search(page)).toBeHidden()
  await page.keyboard.press('Escape')
  await expect.poll(() => focused(mainMenu(page))).toBe(true)

  // With no match, Enter does nothing.
  await openSearch(page)
  await query(page).fill('nothing like this')
  await query(page).press('Enter')
  await expectStaysOpen(page, search(page))
})

test('a resource opened after + Use is shown, and the link is kept', async ({ page }) => {
  await openSearchablePreparation(page)
  await openSearch(page)
  await row(page, 'Ember Hall').getByRole('button', { name: '+ Use' }).click()
  await row(page, 'Ember Hall').getByRole('button', { name: 'Open' }).click()
  const editor = page.getByRole('dialog', { name: 'Edit Location' })
  await expect(editor).toBeVisible()
  await editor.getByRole('button', { name: 'Cancel' }).click()
  await expect(editor).toBeHidden()
  await expect.poll(() => storedLinks(page)).toEqual(['loc-1'])
})

test('Escape closes the type list first, then the search; the list works with the keyboard', async ({ page }) => {
  await openSearchablePreparation(page)
  await openSearch(page)
  await openTypes(page)
  await expect(page.getByRole('listbox')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('listbox')).toBeHidden()
  await expectStaysOpen(page, search(page))

  await type(page).focus()
  await page.keyboard.press('ArrowDown')
  await expect(page.getByRole('listbox')).toBeVisible()
  // The list takes its arrow keys once its opening animation has ended.
  await page.waitForTimeout(1000)
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('Enter')
  await expect(page.getByRole('listbox')).toBeHidden()
  await expect(names(page)).toHaveText(['Bell Tower'])

  await page.keyboard.press('Escape')
  await expect(search(page)).toBeHidden()
})

test('Alt+arrows do not change the step behind the search', async ({ page }) => {
  await openSearchablePreparation(page)
  await page.keyboard.press('Alt+ArrowRight')
  await expect(heading(page)).not.toHaveText('Session Identity')
  const step = await heading(page).innerText()
  await openSearch(page)
  // From a button: in a text field the keys are left to the field anyway.
  await search(page).getByRole('button', { name: 'Close' }).focus()
  for (const keys of ['Alt+ArrowRight', 'Alt+ArrowLeft', 'Alt+ArrowLeft']) await page.keyboard.press(keys)
  await page.waitForTimeout(300)
  await expect(heading(page)).toHaveText(step)
})

test('Tab never reaches the page behind the search', async ({ page }) => {
  await openSearchablePreparation(page)
  await openSearch(page)
  const dialog = await search(page).elementHandle()
  for (const key of ['Tab', 'Shift+Tab']) {
    for (let i = 0; i < 24; i++) {
      await page.keyboard.press(key)
      // The browser's own controls (the body then has the focus) count as outside the page.
      const behind = await dialog.evaluate(element => {
        const active = document.activeElement
        return active && active !== document.body && !element.contains(active) ? active.outerHTML.slice(0, 80) : ''
      })
      expect(behind).toBe('')
    }
  }
})

// The panel takes the focus as it opens; the search keeps it however soon Ctrl+K follows.
test('opened while the notification panel is still opening, the search keeps the focus', async ({ page }) => {
  await openSearchablePreparation(page)
  for (const delay of [0, 150]) {
    await notificationsButton(page).click()
    await page.waitForTimeout(delay)
    await page.keyboard.press('Control+k')
    await page.waitForTimeout(700)
    await expect.poll(() => focused(query(page))).toBe(true)
    await page.keyboard.press('Escape')
    await expect(search(page)).toBeHidden()
    await panel(page).getByRole('button', { name: 'Close' }).click()
    await expect(panel(page)).toBeHidden()
  }
})

test('over the notification panel, Escape closes the search and then a resource, one at a time', async ({ page }) => {
  await openSearchablePreparation(page)
  await notificationsButton(page).click()
  await expect(panel(page)).toBeVisible()
  await page.waitForTimeout(700)
  await page.keyboard.press('Control+k')
  await expect.poll(() => focused(query(page))).toBe(true)
  await page.keyboard.press('Escape')
  await expect(search(page)).toBeHidden()
  await expectStaysOpen(page, panel(page))

  await page.keyboard.press('Control+k')
  await row(page, 'Ember Hall').getByRole('button', { name: 'Open' }).click()
  const editor = page.getByRole('dialog', { name: 'Edit Location' })
  await expect(editor).toBeVisible()
  await editor.getByRole('textbox', { name: /^Name/ }).fill('Ember Hall, east wing')
  await page.keyboard.press('Escape')
  await expect(editor).toBeHidden()
  await expectStaysOpen(page, panel(page))
  await page.keyboard.press('Escape')
  await expect(panel(page)).toBeHidden()
})

// The tests below record what the move to Vue (step 5, pull request 4) changed or added; the ones above passed before
// it too.

// Before, the search's late `close` event took the wide layout and the attachment controls off the editor it had just
// opened. The owner approved the fix that comes with the move.
test('a resource opened from the search has its wide layout and can remove an attachment', async ({ page }) => {
  await openSearchablePreparation(page)
  await openSearch(page)
  await row(page, 'Drowned bell').getByRole('button', { name: 'Open' }).click()
  const editor = page.getByRole('dialog', { name: 'Edit Media' })
  await expect(editor).toBeVisible()
  // The late event, where there was one, would have come by now.
  await page.waitForTimeout(500)
  await expect(editor).toHaveClass(/wide4/)
  await expect(editor).toContainText('made-up-bell.wav')
  await editor.getByRole('button', { name: '×' }).click()
  await expect(editor).not.toContainText('made-up-bell.wav')
})

test('typing right after Ctrl+K goes into the search', async ({ page }) => {
  await openSearchablePreparation(page)
  await mainMenu(page).focus()
  await page.keyboard.press('Control+k')
  await page.keyboard.type('ember')
  await expect(query(page)).toHaveValue('ember')
  await expect(names(page)).toHaveText(['Ember Hall'])
})

test('Escape right after Ctrl+K closes the search every time', async ({ page }) => {
  await openSearchablePreparation(page)
  await mainMenu(page).focus()
  for (let i = 0; i < 20; i++) {
    await page.keyboard.press('Control+k')
    await page.keyboard.press('Escape')
    await expect(search(page)).toBeHidden()
    expect(await focused(mainMenu(page))).toBe(true)
  }
})

test('each opening of the search starts empty', async ({ page }) => {
  await openSearchablePreparation(page)
  await openSearch(page)
  await query(page).fill('ember')
  await openTypes(page)
  await page.getByRole('option', { name: 'Location' }).click()
  await inSession(page).check()
  await search(page).getByRole('button', { name: 'Close' }).click()
  await openSearch(page)
  await expect(query(page)).toHaveValue('')
  await expect(inSession(page)).not.toBeChecked()
  await expect(names(page)).toHaveText(allNames)
})

// A Vuetify dialog can't appear above a native one, such as the preview of a character sheet.
test('Ctrl+K does nothing while a native popup is open', async ({ page }) => {
  await openSearchablePreparation(page)
  await page.evaluate(() => document.querySelector('#attachmentPreview12').showModal())
  await page.keyboard.press('Control+k')
  await page.evaluate(() => document.querySelector('#attachmentPreview12').close())
  await expectNoSearch(page)
  await openSearch(page)
})

test('the search has no DM Guide help', async ({ page }) => {
  await openSearchablePreparation(page)
  await openSearch(page)
  await expect(search(page).getByRole('button', { name: /^Help for/ })).toHaveCount(0)
  await row(page, 'Ember Hall').getByRole('button', { name: 'Open' }).hover()
  // The tooltip appears half a second after hovering; wait well past that.
  await page.waitForTimeout(1200)
  await expect(page.locator('#arcanaHelp6')).toBeHidden()
})

// The page behind keeps its place.
test('the search opens and closes without moving a scrolled page', async ({ page }) => {
  await page.setViewportSize({ width: 700, height: 600 })
  await openSearchablePreparation(page)
  await page.locator('[data-step="3"]').click()
  await page.evaluate(() => window.scrollTo(0, 300))
  const position = () => page.evaluate(() => document.querySelector('#app').getBoundingClientRect().top)
  const before = await position()
  await page.keyboard.press('Control+k')
  await expect(search(page)).toBeVisible()
  expect(await position()).toBe(before)
  await page.keyboard.press('Escape')
  await expect(search(page)).toBeHidden()
  await expect.poll(position).toBe(before)
})
