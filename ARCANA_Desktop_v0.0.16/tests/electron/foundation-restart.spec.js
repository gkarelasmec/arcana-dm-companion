import { expect, test } from '@playwright/test'
import { createCampaign, openCampaign } from '../e2e/arcana.js'
import { withDesktop } from './desktop.js'

test('retains the selected starting level and story structure through a desktop restart', async () => {
  await withDesktop(async ({ start, close }) => {
    const name = 'Lantern Quay'
    const { window } = await start()
    await createCampaign(window, name)
    await window.locator('[data-action="beginZero"]').click()
    await window.locator('[data-step="3"]').click()
    const level = window.locator('#x-level')
    await level.fill('7')
    await level.press('Tab')
    await expect(level).toHaveValue('7')
    await window.locator('[data-step="7"]').click()
    const structure = window.locator('#x-structure')
    await structure.fill('Branching Narrative')
    await structure.press('Enter')
    await expect(structure).toHaveValue('Branching Narrative')
    await close()

    const reopened = (await start()).window
    await openCampaign(reopened, name)
    await reopened.locator('[data-step="3"]').click()
    await expect(reopened.locator('#x-level')).toHaveValue('7')
    await reopened.locator('[data-step="7"]').click()
    await expect(reopened.locator('#x-structure')).toHaveValue('Branching Narrative')
    await close()
  })
})
