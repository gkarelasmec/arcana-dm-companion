// The screenshot comparison (npm run test:visual). Each scene in scenes.js is captured from the base build and
// compared with this branch's build on the same machine.
import { expect, test } from '../e2e/arcana.js'
import { fixedTime, scenes } from './scenes.js'

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(fixedTime)
})

// Screenshots the owner approved to differ from this base (tests/visual/approved.json, checked by scripts/visual/run.mjs).
const approved = new Set((process.env.VISUAL_APPROVED || '').split(',').filter(Boolean))

// Soft checks: a test goes on after a difference, so every differing scene is reported, not only the first.
// An approved screenshot is still taken, so its scene still runs, but it isn't compared.
const shot = (target, name, options = {}) =>
  approved.has(name)
    ? target.screenshot({ fullPage: true, ...options })
    : expect.soft(target).toHaveScreenshot(`${name}.png`, { fullPage: true, ...options })

for (const scene of scenes) test(scene.title, ({ page, context }) => scene.run({ page, context }, shot))
