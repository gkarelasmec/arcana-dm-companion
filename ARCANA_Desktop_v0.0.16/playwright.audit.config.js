import { defineConfig } from '@playwright/test'

// Legacy CSS audit (npm run audit:css): walks the screenshot scenes on an audit build and reports which rules of
// src/styles/arcana.css match elements that Vue rendered. Output: test-results/css-audit/.
const url = 'http://127.0.0.1:4203'

export default defineConfig({
  testDir: 'tests/css-audit',
  outputDir: 'test-results/css-audit/run',
  workers: 1,
  reporter: 'list',
  use: { baseURL: url, viewport: { width: 1400, height: 900 }, locale: 'en-US', timezoneId: 'UTC' },
  webServer: {
    command:
      'npx vite build --config vite.audit.config.js --logLevel warn && ' +
      'npx vite preview --config vite.audit.config.js --host 127.0.0.1 --port 4203 --strictPort',
    url,
    reuseExistingServer: false,
    timeout: 120_000,
  },
})
