// The parts of Vuetify's base styles the app loads (src/styles/vuetify-base.css), in the cascade layer below the legacy
// styles. Made-up data only.
import { createCampaign, expect, openApp, test } from './arcana.js'

test('Vuetify buttons and fields get the base styles they need, below the legacy styles', async ({ page }) => {
  await openApp(page)
  await createCampaign(page, 'Lantern Coast')
  await page.locator('[data-action="beginZero"]').click()
  await page.locator('[data-step="8"]').click()

  // A hovered button is tinted, not covered by an opaque overlay (--v-theme-overlay-multiplier).
  const done = page.locator('.v-btn').filter({ hasText: 'Mark as Done' })
  await done.hover()
  await expect
    .poll(() => done.locator('.v-btn__overlay').evaluate(overlay => Number(getComputedStyle(overlay).opacity)))
    .toBeCloseTo(0.04)

  // The browser's own input background and border don't show inside a Vuetify field.
  const search = page.getByRole('textbox', { name: 'Search location, resource or type' })
  expect(
    await search.evaluate(input => [getComputedStyle(input).backgroundColor, getComputedStyle(input).borderTopStyle]),
  ).toEqual(['rgba(0, 0, 0, 0)', 'none'])

  // A focused field shows one focus indicator: its own outline, not the legacy focus ring around the input as well.
  await search.focus()
  await page.keyboard.press('ArrowRight')
  await expect
    .poll(() => search.evaluate(input => input.closest('.v-field').classList.contains('v-field--focused')))
    .toBe(true)
  expect(await search.evaluate(input => getComputedStyle(input).outlineStyle)).toBe('none')

  // Legacy rules still win over the base layer: a legacy button keeps its own border.
  // (A button the engine still renders: the header's are Vuetify buttons since step 5.)
  const legacy = page.locator('[data-action="nextStep"]')
  await expect(legacy).not.toHaveClass(/v-btn/)
  expect(await legacy.evaluate(button => getComputedStyle(button).borderTopStyle)).toBe('solid')
})
