// The screenshot comparison (npm run test:visual). Each scene in scenes.js is captured from the base build and
// compared with this branch's build on the same machine.
import { expect, test } from '../e2e/arcana.js'
import { fixedTime, scenes } from './scenes.js'

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(fixedTime)
})

// Soft checks: a test goes on after a difference, so every differing scene is reported, not only the first.
const shot = (target, name, options = {}) =>
  expect.soft(target).toHaveScreenshot(`${name}.png`, { fullPage: true, ...options })

for (const scene of scenes) test(scene.title, ({ page, context }) => scene.run({ page, context }, shot))
