import { createArcanaApp } from './designSystem.js'
import App from './App.vue'
import { createScreenOutlet } from './screens/screenOutlet.js'
// Vuetify's base layer first: it fixes the cascade layer order (vuetify-base below legacy).
import './styles/vuetify-base.css'
import './styles/arcana.css'
import { createChronometerBridge } from './composables/chronometerBridge.js'
import { createUIBridge } from './composables/uiBridge.js'
import { bootArcana } from './legacy/arcana-engine.js'

createArcanaApp(App).mount('#arcana-root')
bootArcana(createChronometerBridge(), createUIBridge(), createScreenOutlet(document.getElementById('app')))
