// The shell's display preferences: DM Guide on or off, the guide's detail level and the writing wizards' focus mode.
// Written before step 5, pull request 1 moved their state into the ui store, to record how they behave today.
// Made-up data only.
import { createCampaign, expect, openApp, openCampaign, sessionRow, test } from './arcana.js'

const guideToggle = page => page.locator('#help6Toggle')
const guideSelect = page => page.getByRole('combobox', { name: 'DM Guide detail level' })
// Since step 5, pull request 3 the level is a Vuetify dropdown: its field shows the option's text, and an option is
// chosen from the menu it opens.
async function chooseGuideLevel(page, name) {
  await page.locator('.guide-level .v-field').click()
  await page.getByRole('option', { name }).click()
}
const stored = (page, key) => page.evaluate(name => localStorage.getItem(name), key)
const bodyGuideMode = page => page.evaluate(() => document.body.dataset.guideMode9)
const bodyHas = (page, name) => page.evaluate(className => document.body.classList.contains(className), name)

test('DM Guide is on by default, and turning it off is remembered', async ({ page }) => {
  await openApp(page)
  await expect(guideToggle(page)).toHaveAttribute('aria-pressed', 'true')
  await expect(guideToggle(page)).toContainText('DM Guide: ON')
  await expect(guideSelect(page)).toBeEnabled()
  expect(await bodyHas(page, 'help6-off')).toBe(false)
  expect(await stored(page, 'arcana.help6')).toBeNull()

  await guideToggle(page).click()
  await expect(guideToggle(page)).toHaveAttribute('aria-pressed', 'false')
  await expect(guideToggle(page)).toContainText('DM Guide: OFF')
  await expect(guideToggle(page)).toHaveAttribute('aria-label', 'DM Guide off — toggle help')
  await expect(guideSelect(page)).toBeDisabled()
  expect(await bodyHas(page, 'help6-off')).toBe(true)
  expect(await stored(page, 'arcana.help6')).toBe('off')

  await page.reload()
  await expect(guideToggle(page)).toHaveAttribute('aria-pressed', 'false')
  await expect(guideSelect(page)).toBeDisabled()
  expect(await bodyHas(page, 'help6-off')).toBe(true)

  await guideToggle(page).click()
  await expect(guideToggle(page)).toHaveAttribute('aria-pressed', 'true')
  await expect(guideSelect(page)).toBeEnabled()
  expect(await stored(page, 'arcana.help6')).toBe('on')
})

test('the guide detail level is remembered', async ({ page }) => {
  await openApp(page)
  await expect(guideSelect(page)).toHaveValue('Guide: Full')
  expect(await bodyGuideMode(page)).toBe('full')
  expect(await stored(page, 'arcana.guideMode9')).toBeNull()

  await chooseGuideLevel(page, 'Guide: Minimal')
  expect(await bodyGuideMode(page)).toBe('minimal')
  expect(await stored(page, 'arcana.guideMode9')).toBe('minimal')

  await page.reload()
  await expect(guideSelect(page)).toHaveValue('Guide: Minimal')
  expect(await bodyGuideMode(page)).toBe('minimal')

  await chooseGuideLevel(page, 'Guide: Focused')
  expect(await stored(page, 'arcana.guideMode9')).toBe('focused')
})

test('unknown stored values read as the defaults and are left as they are', async ({ page }) => {
  await page.addInitScript(() => {
    if (!sessionStorage.getItem('seeded')) {
      localStorage.setItem('arcana.help6', 'no')
      localStorage.setItem('arcana.guideMode9', 'loud')
      sessionStorage.setItem('seeded', '1')
    }
  })
  await openApp(page)
  // Only 'off' turns the guide off.
  await expect(guideToggle(page)).toHaveAttribute('aria-pressed', 'true')
  await expect(guideSelect(page)).toHaveValue('Guide: Full')
  expect(await bodyGuideMode(page)).toBe('full')
  expect(await stored(page, 'arcana.help6')).toBe('no')
  expect(await stored(page, 'arcana.guideMode9')).toBe('loud')
})

test('a blocked localStorage keeps the defaults and the controls still work', async ({ page }) => {
  await page.addInitScript(() => {
    const blocked = new Set(['arcana.help6', 'arcana.guideMode9'])
    const { getItem, setItem } = Storage.prototype
    Storage.prototype.getItem = function (key) {
      if (blocked.has(key)) throw new DOMException('Access denied', 'SecurityError')
      return getItem.call(this, key)
    }
    Storage.prototype.setItem = function (key, value) {
      if (blocked.has(key)) throw new DOMException('Access denied', 'SecurityError')
      return setItem.call(this, key, value)
    }
  })
  await openApp(page)
  await expect(guideToggle(page)).toHaveAttribute('aria-pressed', 'true')
  await expect(guideSelect(page)).toHaveValue('Guide: Full')

  await guideToggle(page).click()
  await expect(guideToggle(page)).toHaveAttribute('aria-pressed', 'false')
  await guideToggle(page).click()
  await chooseGuideLevel(page, 'Guide: Minimal')
  expect(await bodyGuideMode(page)).toBe('minimal')
})

test('focus mode lasts in Session Zero, through other screens, until a reload', async ({ page }) => {
  const focusButton = () => page.getByRole('button', { name: 'Focus mode' }).filter({ visible: true }).first()

  await openApp(page)
  await createCampaign(page, 'Lantern Coast')
  await page.locator('[data-action="beginZero"]').click()
  await expect(focusButton()).toHaveAttribute('aria-pressed', 'false')
  expect(await bodyHas(page, 'focus10')).toBe(false)

  await focusButton().click()
  await expect(focusButton()).toHaveAttribute('aria-pressed', 'true')
  expect(await bodyHas(page, 'focus10')).toBe(true)

  // The next step renders the wizard again (the step list is hidden in focus mode); focus mode stays.
  await page.locator('[data-action="nextStep"]').click()
  await expect(page.locator('[data-action="backStep"]')).toBeEnabled()
  await expect(focusButton()).toHaveAttribute('aria-pressed', 'true')
  expect(await bodyHas(page, 'focus10')).toBe(true)

  // Leaving the wizard ends it on screen; coming back restores it.
  await page.locator('[data-action="exitWizard"]').filter({ visible: true }).first().click()
  await expect(sessionRow(page, 'Session Zero')).toBeVisible()
  expect(await bodyHas(page, 'focus10')).toBe(false)
  await sessionRow(page, 'Session Zero').locator('[data-open-s]').click()
  await expect(focusButton()).toHaveAttribute('aria-pressed', 'true')
  expect(await bodyHas(page, 'focus10')).toBe(true)

  // Not stored: a reload starts without it.
  await page.reload()
  await openCampaign(page, 'Lantern Coast')
  await expect(focusButton()).toHaveAttribute('aria-pressed', 'false')
  expect(await bodyHas(page, 'focus10')).toBe(false)
})

test('focus mode is shared by session preparation and Session Zero', async ({ page }) => {
  const focusButton = () => page.getByRole('button', { name: 'Focus mode' }).filter({ visible: true }).first()

  await openApp(page)
  await openCampaign(page, 'Crimson House')
  await page.getByRole('button', { name: /New Session/ }).click()
  await page.locator('[data-create4="Create from Scratch"]').click()
  await expect(focusButton()).toHaveAttribute('aria-pressed', 'false')
  await focusButton().click()
  await expect(focusButton()).toHaveAttribute('aria-pressed', 'true')
  expect(await bodyHas(page, 'focus10')).toBe(true)

  await page.locator('[data-action="exitWizard"]').filter({ visible: true }).first().click()
  await expect(sessionRow(page, 'Session Zero')).toBeVisible()
  expect(await bodyHas(page, 'focus10')).toBe(false)
  await sessionRow(page, 'Session Zero').locator('[data-open-s]').click()
  await expect(focusButton()).toHaveAttribute('aria-pressed', 'true')
  expect(await bodyHas(page, 'focus10')).toBe(true)
})

test('turning the DM Guide off stops its help tooltips', async ({ page }) => {
  const tooltip = page.locator('#arcanaHelp6')
  const openCampaign = page.locator('[data-action="openLibrary"]')
  await openApp(page)
  await openCampaign.hover()
  await expect(tooltip).toBeVisible()
  await expect(tooltip).toContainText('Open Campaign')

  await guideToggle(page).click()
  await expect(tooltip).toBeHidden()
  await page.mouse.move(0, 0)
  await openCampaign.hover()
  // The tooltip appears half a second after hovering; wait well past that.
  await page.waitForTimeout(1200)
  await expect(tooltip).toBeHidden()
})

test('the guide detail level decides the descriptions in dropdown menus', async ({ page }) => {
  const field = page.locator('#x-genre')
  const menu = page.locator('.smartmenu11')
  // Scrolling closes the menu, so bring the field into view before opening it.
  const descriptions = async () => {
    await field.scrollIntoViewIfNeeded()
    await expect(async () => {
      await field.click()
      await expect(menu).toBeVisible({ timeout: 1000 })
    }).toPass()
    const options = await menu.getByRole('option').count()
    const texts = await menu.locator('.smartdesc11').allTextContents()
    await page.keyboard.press('Escape')
    await expect(menu).toHaveCount(0)
    return { options, texts }
  }

  await openApp(page)
  await createCampaign(page, 'Lantern Coast')
  await page.locator('[data-action="beginZero"]').click()

  const full = await descriptions()
  expect(full.options).toBeGreaterThan(1)
  expect(full.texts).toHaveLength(full.options)

  // Focused mode shortens descriptions longer than 95 characters; this list has none, so they stay the same.
  await chooseGuideLevel(page, 'Guide: Focused')
  expect(await descriptions()).toEqual(full)

  await chooseGuideLevel(page, 'Guide: Minimal')
  expect(await descriptions()).toEqual({ options: full.options, texts: [] })

  await chooseGuideLevel(page, 'Guide: Full')
  await guideToggle(page).click()
  expect(await descriptions()).toEqual({ options: full.options, texts: [] })
})

test('the guide detail level can be chosen with the keyboard', async ({ page }) => {
  await openApp(page)
  await page.getByRole('button', { name: 'Main Menu' }).focus()
  await page.keyboard.press('Shift+Tab')
  await page.keyboard.press('Enter')
  await expect(page.getByRole('option', { name: 'Guide: Full' })).toHaveAttribute('aria-selected', 'true')
  // The first arrow moves into the list, on the first option; the second goes to the next one.
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('Enter')
  await expect(page.getByRole('option')).toHaveCount(0)
  await expect(guideSelect(page)).toHaveValue('Guide: Focused')
  expect(await stored(page, 'arcana.guideMode9')).toBe('focused')
  expect(await bodyGuideMode(page)).toBe('focused')
})
