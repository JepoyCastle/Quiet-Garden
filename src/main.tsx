import '@fontsource/averia-sans-libre/latin-400.css'
import '@fontsource/averia-sans-libre/latin-700.css'
import '@fontsource/averia-serif-libre/latin-400.css'
import '@fontsource/averia-serif-libre/latin-700.css'
import '@fontsource/kalam/latin-400.css'
import './index.css'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.tsx'

// A browser from before the ones in vite.config.ts skips most of the style sheet, everything in an
// `@layer`. It would show loose buttons on an empty page, so it gets a word of explanation instead.
if ('CSSLayerBlockRule' in window) {
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <App />
    </StrictMode>,
  )
} else {
  document.documentElement.classList.add('too-old')
}
