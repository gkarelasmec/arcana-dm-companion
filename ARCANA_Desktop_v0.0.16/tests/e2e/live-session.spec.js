import { expect, expectStored, openApp, openCampaign, sessionRow, startExampleSession, test } from './arcana.js'

// Time is controlled by the test, so the session clock can be checked exactly.
async function openWithClock(page) {
  await page.clock.install({ time: new Date('2026-01-10T18:00:00Z') })
  await openApp(page)
  await page.clock.pauseAt(new Date('2026-01-10T19:00:00Z'))
}

const times = (total, active, breaks) =>
  new RegExp(`Total\\s*00:00:${total}\\s*Active\\s*00:00:${active}[\\s\\S]*Breaks\\s*00:00:${breaks}`)

test('runs the session clock and stops active time during a break', async ({ page }) => {
  await openWithClock(page)
  await startExampleSession(page)
  const footer = page.locator('.livefoot13')

  await page.clock.runFor(10_000)
  await expect(footer).toHaveText(times('10', '10', '00'), { useInnerText: true })

  await page.locator('[data-l13="break"]').click()
  await page.clock.runFor(5_000)
  await expect(footer).toHaveText(times('15', '10', '05'), { useInnerText: true })

  await page.locator('[data-l13="break"]').click()
  await page.clock.runFor(3_000)
  await expect(footer).toHaveText(times('18', '13', '05'), { useInnerText: true })
})

test('saves and exits, then resumes after a reload without counting the time away', async ({ page }) => {
  const note = 'Made-up scratch note: the bell rang twice.'
  await openWithClock(page)
  await startExampleSession(page)
  await page.clock.runFor(8_000)
  await page.locator('#scratch13').fill(note)
  await page.locator('[data-l13="suspend"]').click()
  await expect(sessionRow(page, 'Shadows of the Past')).toContainText('Paused')
  await page.clock.runFor(1_000)
  await expectStored(page, note)

  await page.clock.fastForward('01:00:00')
  await page.reload()
  await openCampaign(page, 'Crimson House')
  await page.getByRole('button', { name: 'Resume Session' }).click()

  await expect(page.locator('#scratch13')).toHaveValue(note)
  await expect(page.locator('.livefoot13')).toHaveText(times('08', '08', '00'), { useInnerText: true })
})

test('finishes a session and shows its report', async ({ page }) => {
  await openApp(page)
  await startExampleSession(page)

  await page.locator('[data-l13="end"]').click()
  await page.locator('[data-life14="finish"]').click()

  await expect(page.getByRole('heading', { name: 'Shadows of the Past · Session report' })).toBeVisible()
  await expect(page.getByText('Session started · Traditional')).toBeVisible()
  await expect(page.getByText('Session ended')).toBeVisible()
  await page.locator('[data-l13="hub"]').first().click()
  await expect(sessionRow(page, 'Shadows of the Past')).toContainText('Completed')
})

test('opens every live section with its own content', async ({ page }) => {
  await openApp(page)
  await startExampleSession(page)
  const sections = page.locator('[data-section13]')
  const work = page.locator('.livework13')
  await expect(sections).toHaveCount(14)
  const contents = new Set()
  let shown = await work.innerText()

  // The first section is open at the start, so it is visited last.
  for (const index of [...Array(13).keys()].map(i => i + 1).concat(0)) {
    await sections.nth(index).click()
    await expect.poll(() => work.innerText(), { message: `section ${index} did not open` }).not.toBe(shown)
    shown = await work.innerText()
    contents.add(shown)
  }

  expect(contents.size).toBe(14)
})
