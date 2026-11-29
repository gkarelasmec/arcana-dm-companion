import js from '@eslint/js'
import { defineConfig, globalIgnores } from 'eslint/config'
import pluginVue from 'eslint-plugin-vue'
import globals from 'globals'

export default defineConfig([
  // Build output, and the old engine until the migration removes it.
  globalIgnores(['dist/**', 'release/**', 'test-results/**', 'playwright-report/**', 'src/legacy/arcana-engine.js']),
  js.configs.recommended,
  pluginVue.configs['flat/essential'],
  {
    name: 'arcana/renderer',
    files: ['src/**/*.{js,vue}'],
    languageOptions: { globals: globals.browser },
  },
  {
    name: 'arcana/node-modules',
    files: ['*.config.js', 'scripts/**/*.{js,mjs}'],
    languageOptions: { globals: globals.node },
  },
  {
    name: 'arcana/node-commonjs',
    files: ['desktop/**/*.cjs', 'tests/**/*.cjs'],
    languageOptions: { sourceType: 'commonjs', globals: globals.node },
  },
  {
    // Test files run in Node and also pass functions to the browser.
    name: 'arcana/tests',
    files: ['tests/**/*.js'],
    languageOptions: { globals: { ...globals.node, ...globals.browser } },
  },
])
