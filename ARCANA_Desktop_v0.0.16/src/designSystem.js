import { regionalLocale } from './composables/regionalLocale.js'
import { createApp } from 'vue'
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
          surface: '#191b20',
          primary: '#c3a568',
          secondary: '#e1cda8',
          success: '#8eaf99',
        },
        variables: {
          'arcana-menu-border': '#8f7750',
          'arcana-menu-active': '#332a1f',
          'arcana-menu-active-border': '#806844',
          'arcana-menu-selected': '#212921',
        },
      },
    },
  },
  defaults: {
    VCombobox: { variant: 'outlined', density: 'compact', hideDetails: true },
  },
})

export function createArcanaApp(component, props) {
  return createApp(component, props).use(vuetify)
}
