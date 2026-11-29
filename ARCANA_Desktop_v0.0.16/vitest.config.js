import { defineConfig, mergeConfig } from 'vitest/config'
import viteConfig from './vite.config.js'

// Component and module tests. The older tests in tests/*.test.cjs still run with `npm test`.
export default mergeConfig(
  viteConfig,
  defineConfig({
    test: {
      environment: 'jsdom',
      include: ['tests/unit/**/*.spec.js'],
      // Vuetify components import their own CSS, so Vite has to process the package.
      server: { deps: { inline: ['vuetify'] } },
    },
  }),
)
