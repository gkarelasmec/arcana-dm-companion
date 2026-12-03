import { regionalLocale } from './composables/regionalLocale.js'
import { createApp, createVNode, render } from 'vue'
import { createPinia } from 'pinia'
import { createVuetify } from 'vuetify'
import { aliases, mdi } from 'vuetify/iconsets/mdi-svg'

const vuetify = createVuetify({
  icons: { defaultSet: 'mdi', aliases, sets: { mdi } },
  locale: { locale: 'en', fallback: 'en' },
  date: { locale: { en: regionalLocale() || new Intl.DateTimeFormat().resolvedOptions().locale } },
  theme: {
    defaultTheme: 'arcana',
    themes: {
      arcana: {
        dark: true,
        colors: {
          background: '#101114',
          'on-background': '#EFE9DF',
          'on-surface': '#EFE9DF',
          'on-primary': '#171411',
          'surface-shell': '#15161A',
          'surface-raised': '#22252B',
          'surface-input': '#14161A',
          'surface-dialog': '#1B1D22',
          'surface-tooltip': '#25221E',
          'text-secondary': '#B8B4B1',
          'text-placeholder': '#A6A3A2',
          'text-disabled': '#777A82',
          neutral: '#B8B4B1',
          error: '#E4A1A5',
          warning: '#E7B981',
          info: '#91A8C4',
          surface: '#191b20',
          primary: '#c3a568',
          secondary: '#e1cda8',
          success: '#8eaf99',
        },
        variables: {
          'arcana-panel-border': '#393B40',
          'arcana-input-border': '#77716B',
          'arcana-accent-border': '#806844',
          'arcana-focus-ring': '#F2D49A',
          'arcana-tonal-gold': '#332A1F',
          'arcana-tonal-danger': '#382426',
          'arcana-selected-gold': '#30291F',
          'arcana-menu-border': '#8f7750',
          'arcana-menu-active': '#332a1f',
          'arcana-menu-active-border': '#806844',
          'arcana-menu-selected': '#212921',
        },
      },
    },
  },
  // Focused fields outline in the theme's gold, the app's focus color. The legacy focus ring is turned off inside
  // Vuetify fields (src/styles/vuetify-base.css), so this is their one focus indicator.
  defaults: {
    VAutocomplete: { color: 'primary' },
    VCombobox: { variant: 'outlined', density: 'compact', hideDetails: true, color: 'primary' },
    VFileInput: { color: 'primary' },
    VTextField: { color: 'primary' },
    VTextarea: { color: 'primary' },
  },
})

// Shared state for every Vue part. Stores used outside components (such as the future engine adapter) pass it in.
export const pinia = createPinia()

let root = null

// The one Vue app. Everything else mounts into its context with mountInRoot, so all parts share its plugins
// (Vuetify, Pinia), app-level provides and app.config (including errorHandler).
export function createArcanaApp(component, props) {
  if (root) throw new Error('The ARCANA root app already exists; mount other parts with mountInRoot.')
  root = createApp(component, props).use(vuetify).use(pinia)
  return root
}

// Mounts a component into an element inside the root app's context. Unlike Teleport, it renders immediately: the engine
// calls vueUI.flush() and then opens dialogs or reads the page, so islands must exist before it continues.
// It prepares the element the way app.mount() did: emptied first, marked with data-v-app.
// Limit: a part shares the root's context, not its component tree. It gets app-level provides only, not provide() from
// App.vue or from Vuetify layout components (VApp, VLayout), so VMain, VAppBar or VNavigationDrawer can't be used inside
// it, and errorCaptured in App.vue doesn't see its errors. Parts join the tree when each feature moves to Teleport.
export function mountInRoot(component, props, element) {
  if (!root) throw new Error('Create the ARCANA root app with createArcanaApp before mounting other parts.')
  const vnode = createVNode(component, props)
  vnode.appContext = root._context
  element.textContent = ''
  render(vnode, element)
  element.setAttribute('data-v-app', '')
  return { unmount: () => render(null, element) }
}
