import { createApp } from 'vue'
import App from './App.vue'
import { createScreenOutlet } from './screens/screenOutlet.js'
import './styles/arcana.css'
import { createChronometerBridge } from './composables/chronometerBridge.js'
import { createUIBridge } from './composables/uiBridge.js'
import { bootArcana } from './legacy/arcana-engine.js'

createApp(App).mount('#arcana-root')
bootArcana(createChronometerBridge(), createUIBridge(), createScreenOutlet(document.getElementById('app')))
