import { defineConfig, mergeConfig } from 'vite'
import base from './vite.config.js'

// Build for the legacy CSS audit only (npm run audit:css). Vue's production devtools flag makes Vue tag every element it
// renders (__vueParentComponent), so the audit can tell Vue-rendered elements from HTML the engine writes. Never ship it.
export default mergeConfig(
  base,
  defineConfig({
    define: { __VUE_PROD_DEVTOOLS__: 'true' },
    build: { outDir: 'test-results/css-audit/dist', emptyOutDir: true },
  }),
)
