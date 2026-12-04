// `.arcana-session` packages: one played session's report, imported as continuity into the same campaign.
import { campaignName, readSample, samples } from '../fixtures/packages.js'
import {
  expect,
  expectSaved,
  openApp,
  openCampaign,
  sessionRow,
  startExampleSession,
  storedMetadata,
  test,
} from './arcana.js'
import {
  asUpload,
  download,
  exportCampaign,
  importSample,
  openCampaignManagement,
  openImported,
  storedCampaigns,
  toast,
} from './packages.js'

const status = page => page.locator('#importStatus18')

async function chooseReport(page, content) {
  await openCampaignManagement(page)
  await page.locator('[data-reporttool18="import"]').click()
  await page.locator('#import18').setInputFiles(asUpload('report.arcana-session', content))
}

// Restores a sample backup and opens its session list. Returns the restored campaign as stored.
async function restore(page, name, attachments) {
  await openApp(page)
  await importSample(page, name, attachments)
  await openImported(page)
  await expect(page.locator('.sessionrow')).toHaveCount(2)
  return (await storedCampaigns(page)).find(campaign => campaign.name === campaignName)
}

test('exports a finished session as a session package', async ({ page }) => {
  await openApp(page)
  await startExampleSession(page)
  await page.locator('#scratch13').fill('Made-up closing note.')
  await page.locator('[data-l13="end"]').click()
  await page.locator('[data-life14="finish"]').click()

  const report = await download(page, page.locator('[data-l13="reportExport"]'))

  const example = (await storedCampaigns(page))[0]
  expect(report.name).toBe('Session_2.arcana-session')
  expect(report.content).toMatchObject({
    format: 'ARCANA-SESSION',
    version: 1,
    campaignId: example.id,
    sessionId: example.sessions.find(session => session.number === 2).id,
    number: 2,
    title: 'Shadows of the Past',
    notes: 'Made-up closing note.',
  })
  expect(Object.keys(report.content).sort()).toEqual(Object.keys(readSample('1a49ce3.arcana-session')).sort())
})

for (const { name, attachments } of samples) {
  test(`imports the ${name} session package as continuity and keeps it after a reload`, async ({ page }) => {
    const campaign = await restore(page, name, attachments)
    // A new session of this campaign: the sample report, readdressed to it as the next session number.
    const report = {
      ...readSample(`${name}.arcana-session`),
      campaignId: campaign.id,
      sessionId: 'made-up-second-session',
      number: 2,
      title: 'The Second Bell',
    }

    await chooseReport(page, report)
    await expect(status(page)).toContainText(`Session 2 · The Second Bell · ${report.events.length} recorded events.`)
    await page.locator('#importApply18').click()

    await expect(toast(page)).toHaveText('Continuity imported. Review it in the next Session plan.')
    await expect(sessionRow(page, 'The Second Bell')).toContainText('Completed')
    await expectSaved(page)
    await page.reload()
    await openCampaign(page, campaignName)
    await expect(sessionRow(page, 'The Second Bell')).toContainText('Completed')
    const exported = await exportCampaign(page)
    const imported = exported.content.campaign.sessions.find(session => session.number === 2)
    expect(imported).toMatchObject({ id: 'made-up-second-session', status: 'Completed' })
    expect(imported.data.report13).toEqual(report)
    expect(imported.data.imported18).toBe(true)
  })
}

const refused = {
  'belongs to another campaign': {
    message: 'Invalid or different Campaign report.',
    change: report => report,
  },
  'would replace recorded gameplay': {
    message: 'A session/run already exists at this ID or number. No changes made.',
    change: (report, campaign) => ({ ...report, campaignId: campaign.id }),
  },
  'is malformed': {
    message: 'Invalid or different Campaign report.',
    change: (report, campaign) => ({ ...report, campaignId: campaign.id, number: 2, events: 'none' }),
  },
}

for (const [problem, { message, change }] of Object.entries(refused)) {
  test(`refuses a session package that ${problem}`, async ({ page }) => {
    const campaign = await restore(page, '1a49ce3', 5)
    await expectSaved(page)
    const before = await storedMetadata(page)

    await chooseReport(page, change(readSample('1a49ce3.arcana-session'), campaign))

    await expect(status(page)).toHaveText(message)
    await expect(page.locator('#importApply18')).toBeDisabled()
    expect(await storedMetadata(page)).toBe(before)
  })
}

// Records current behavior, listed as a known limitation in docs/BASELINE.md. A fix would change this test.
test('current behavior: a restored campaign refuses its own earlier session report', async ({ page }) => {
  const campaign = await restore(page, '1a49ce3', 5)
  await sessionRow(page, 'The Bell Below').getByRole('button', { name: 'Session Report' }).click()
  const report = await download(page, page.locator('[data-l13="reportExport"]'))

  // The report keeps the IDs from before the restore, which no longer match the campaign or its session.
  const original = readSample('1a49ce3.arcana-session')
  expect(report.content.campaignId).toBe(original.campaignId)
  expect(report.content.sessionId).toBe(original.sessionId)
  expect(report.content.campaignId).not.toBe(campaign.id)

  await page.locator('[data-l13="hub"]').first().click()
  await chooseReport(page, report.content)
  await expect(status(page)).toHaveText('Invalid or different Campaign report.')
})
