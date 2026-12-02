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

  await type(page).click()
  await page.getByRole('option', { name: 'Media' }).click()
  await expect(names(page)).toHaveText(['Drowned bell'])
  await expect(search(page)).toContainText('1 matching resource(s)')
  await type(page).click()
  await page.getByRole('option', { name: 'All types' }).click()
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
  await type(page).click()
  await expect(page.getByRole('listbox')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('listbox')).toBeHidden()
  await expectStaysOpen(page, search(page))

  await type(page).focus()
  await page.keyboard.press('ArrowDown')
  await expect(page.getByRole('listbox')).toBeVisible()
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

test('over the notification panel, Escape closes the search and then a resource, one at a time', async ({ page }) => {
  await openSearchablePreparation(page)
  await notificationsButton(page).click()
  await expect(panel(page)).toBeVisible()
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
