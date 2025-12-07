import { createApp } from 'vue'
import { createPinia } from 'pinia'
import App from './App.vue'
import router from './router'
import './style.css'
import './styles/auth.css'
import './styles/documents.css'
import './styles/editor.css'

const app = createApp(App)

app.use(createPinia())
app.use(router)

app.mount('#app')

