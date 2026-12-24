import '@fontsource/averia-sans-libre/latin-400.css'
import '@fontsource/averia-sans-libre/latin-700.css'
import '@fontsource/averia-serif-libre/latin-400.css'
import '@fontsource/averia-serif-libre/latin-700.css'
import '@fontsource/kalam/latin-400.css'
import './index.css'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
