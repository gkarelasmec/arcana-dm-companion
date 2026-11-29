import { createArcanaApp } from './designSystem.js'
import App from './App.vue'
import { createScreenOutlet } from './screens/screenOutlet.js'
import './styles/arcana.css'
import { createChronometerBridge } from './composables/chronometerBridge.js'
import { createUIBridge } from './composables/uiBridge.js'
import { bootArcana } from './legacy/arcana-engine.js'

createArcanaApp(App).mount('#arcana-root')
bootArcana(createChronometerBridge(), createUIBridge(), createScreenOutlet(document.getElementById('app')))
