import { createApp } from 'vue'
import { createPinia } from 'pinia'
import '@fontsource/inter/400.css'
import '@fontsource/inter/500.css'
import '@fontsource/inter/600.css'
import '@fontsource/playfair-display/500.css'
import '@fontsource/playfair-display/700.css'
import './styles/main.css'
import App from './App.vue'
import { createAppRouter } from './router'
import { useAuth } from './stores/auth'

const app = createApp(App)
const pinia = createPinia()
app.use(pinia)

const auth = useAuth()
const router = createAppRouter(auth)
auth.setRouter(router)
app.use(router)
app.mount('#app')
