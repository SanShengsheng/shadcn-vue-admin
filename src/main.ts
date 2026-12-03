import { createApp } from 'vue'
import App from './App.vue'
import { router } from './router'
import './style.css'
import './style-layout.css'
import './style-preferences.css'

createApp(App).use(router).mount('#app')
