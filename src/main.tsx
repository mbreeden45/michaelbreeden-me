import { StrictMode } from 'react'
import { createRoot, hydrateRoot } from 'react-dom/client'
import { inject, track } from '@vercel/analytics'
import './zine.css'
import App from './App.tsx'

const root = document.getElementById('root')!
const path = window.location.pathname.replace(/\/+$/, '') || '/'

// These sections moved from the home page to /ai; keep old links working.
if (path === '/' && ['#ai', '#faq'].includes(window.location.hash)) {
  window.location.replace(`/ai${window.location.hash}`)
}

const app = (
  <StrictMode>
    <App path={path} />
  </StrictMode>
)

// The production build ships pre-rendered HTML (scripts/prerender.mjs); dev serves an empty root.
if (root.hasChildNodes()) hydrateRoot(root, app)
else createRoot(root).render(app)

inject()

// Count the clicks that matter: résumé, email and LinkedIn. No personal data, just which link.
document.addEventListener('click', (e) => {
  const href = (e.target as Element).closest?.('a')?.getAttribute('href') ?? ''
  if (href.startsWith('mailto:')) track('email')
  else if (href.endsWith('Resume.pdf')) track('resume')
  else if (href.includes('linkedin.com')) track('linkedin')
})
