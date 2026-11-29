import { defineConfig } from '@playwright/test'

// Desktop smoke test. It loads the production build from dist/, so run it through `npm run test:electron`.
export default defineConfig({
  testDir: 'tests/electron',
  outputDir: 'test-results/electron',
  workers: 1,
  timeout: 90_000,
  forbidOnly: Boolean(process.env.CI),
  reporter: 'list',
})
