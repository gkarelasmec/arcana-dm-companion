import { createCampaign, expect, expectStored, openApp, test } from './arcana.js'

test('uses the Session Zero toolbar without losing editor selection or document actions', async ({
  page,
}, testInfo) => {
  await openApp(page)
  await createCampaign(page, 'Writing Coast')
  await page.locator('[data-action="beginZero"]').click()
  const editor = page.locator('[aria-label="World manuscript"][contenteditable="true"]')
  const formatting = page.getByRole('group', { name: 'Text formatting' })
  const actions = page.getByRole('group', { name: 'Document actions' })
  await expect(formatting.locator('.format-group')).toHaveCount(6)
  await expect(formatting.locator('.zero-format-cluster')).toBeVisible()
  await editor.fill('The lantern city sleeps.')
  await editor.press('Control+a')
  await formatting.getByRole('button', { name: 'Bold', exact: true }).click()
  await formatting.getByRole('button', { name: 'Italic', exact: true }).click()
  await expect(formatting.getByRole('button', { name: 'Bold', exact: true })).toHaveAttribute('aria-pressed', 'true')
  await expect(editor.locator('strong em, em strong')).toHaveText('The lantern city sleeps.')
  await expectStored(page, 'The lantern city sleeps.')
  await formatting.screenshot({ path: testInfo.outputPath('writing-formatting.png') })
  await actions.getByRole('button', { name: 'Read mode' }).click()
  await expect(actions.getByRole('button', { name: 'Edit' })).toHaveAttribute('aria-pressed', 'true')
  await expect(formatting).toBeHidden()
  await actions.getByRole('button', { name: 'Export' }).click()
  await expect(page.getByText('Private DOCX', { exact: true })).toBeVisible()
})
