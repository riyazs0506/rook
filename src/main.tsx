import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/montserrat/500.css'
import '@fontsource/montserrat/600.css'
import '@fontsource/montserrat/700.css'
import '@fontsource/anek-tamil/tamil-500.css'
import '@fontsource/anek-tamil/tamil-600.css'
import './styles/index.css'
import '@/hooks/useInstall' // capture the install prompt as early as possible
import App from './App'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
