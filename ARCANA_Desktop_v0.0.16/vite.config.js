import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import vueDevTools from 'vite-plugin-vue-devtools'
// Vue DevTools is injected only by `npm run dev` (serve); production and Electron builds are unaffected.
export default defineConfig(({ command }) => ({
  plugins: [vue(), ...(command === 'serve' ? [vueDevTools()] : [])],
  base: './',
  server: { host: '127.0.0.1', port: 4173, strictPort: true },
}))
