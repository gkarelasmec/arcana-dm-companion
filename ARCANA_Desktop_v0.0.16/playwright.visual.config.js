import { defineConfig } from '@playwright/test'

// Screenshot comparison, run by scripts/visual/run.mjs: once against the base build to capture, once against this
// branch's build to compare. VISUAL_DIST names the build to serve. Run it through `npm run test:visual`.
const url = 'http://127.0.0.1:4193'
const dist = process.env.VISUAL_DIST
if (!dist) throw new Error('Run the screenshot comparison with `npm run test:visual`.')

export default defineConfig({
  testDir: 'tests/visual',
  outputDir: 'test-results/visual/run',
  snapshotPathTemplate: 'test-results/visual/snapshots/{arg}{ext}',
  forbidOnly: Boolean(process.env.CI),
  // One worker keeps the machine's load the same for both sides.
  workers: 1,
  reporter: [['list'], ['html', { open: 'never', outputFolder: 'test-results/visual/report' }]],
  expect: { toHaveScreenshot: { animations: 'disabled', caret: 'hide', scale: 'css' } },
  // The same page settings as the browser smoke tests.
  use: {
    baseURL: url,
    viewport: { width: 1400, height: 900 },
    locale: 'en-US',
    timezoneId: 'UTC',
    trace: 'retain-on-failure',
  },
  webServer: {
    command: `npx vite preview --host 127.0.0.1 --port 4193 --strictPort --outDir "${dist}"`,
    url,
    reuseExistingServer: false,
    timeout: 60_000,
  },
})
