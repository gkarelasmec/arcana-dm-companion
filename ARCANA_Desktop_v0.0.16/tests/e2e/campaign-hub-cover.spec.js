import { createCampaign, expect, openApp, test } from './arcana.js'

const first =
  'iVBORw0KGgoAAAANSUhEUgAAACAAAAAUCAIAAABj86gYAAAAIElEQVR4nGOIsumhKWIYtWDUglELRi0YtWDUglELiEEAPYnVH0bl9/8AAAAASUVORK5CYII='
const second =
  'iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAIAAACQkWg2AAAAFklEQVR4nGPY0mNDEmIY1TCqYfhqAAB9KnwQNAeqFQAAAABJRU5ErkJggg=='

test('the sessions hub reuses the saved cover and restores its sigil after removal', async ({ page }) => {
  await openApp(page)
  await createCampaign(page, 'Hub Cover')
  const goToHub = () => page.locator('[data-action="exitWizard"]').filter({ visible: true }).first().click()
  const resume = async () => {
    const setup = page.locator('.sessionrow [data-open-s]')
    await expect(setup).toHaveClass(/v-btn--variant-tonal/)
    await setup.click()
  }
  const thumbnail = page.locator('.banner img.campaign-cover')
  const sigil = page.locator('.banner .sigil')
  const upload = async data => {
    await page.locator('#x-cover').setInputFiles({
      name: 'cover.png',
      mimeType: 'image/png',
      buffer: Buffer.from(data, 'base64'),
    })
    await expect(page.getByText('Cover saved.', { exact: true })).toBeVisible()
  }

  await page.locator('[data-action="beginZero"]').click()
  await goToHub()
  await expect(sigil).toBeVisible()
  await expect(page.getByRole('button', { name: 'Back to Campaigns' })).toHaveClass(/v-btn--variant-tonal/)
  await expect(page.getByRole('button', { name: 'New Session' })).toHaveClass(/v-btn--variant-flat/)
  await expect(page.getByRole('button', { name: 'New Session' })).toBeDisabled()
  await resume()
  await upload(first)
  await goToHub()
  await expect(thumbnail).toHaveJSProperty('naturalWidth', 32)
  await expect(thumbnail).toHaveCSS('object-fit', 'contain')
  await expect(page.getByRole('button', { name: 'New Session', exact: true })).toBeDisabled()
  await resume()
  await upload(second)
  await goToHub()
  await expect(thumbnail).toHaveJSProperty('naturalWidth', 16)
  await resume()
  await page.getByRole('button', { name: /^Remove( cover)?$/ }).click()
  await page.getByRole('button', { name: 'Confirm removal' }).click()
  await expect(page.getByText('Cover removed.', { exact: true })).toBeVisible()
  await goToHub()
  await expect(sigil).toBeVisible()
  await expect(page.getByRole('button', { name: 'Back to Campaigns' })).toHaveClass(/v-btn--variant-tonal/)
  await expect(page.getByRole('button', { name: 'New Session' })).toHaveClass(/v-btn--variant-flat/)
  await expect(page.getByRole('button', { name: 'New Session' })).toBeDisabled()
  await expect(thumbnail).toHaveCount(0)
})
