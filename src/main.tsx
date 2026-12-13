import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'

// Prevent browser from restoring scroll position on refresh
history.scrollRestoration = 'manual'
window.scrollTo(0, 0)

// No "Save image as…" / "Download image" menu (right-click, Android long-press)
// and no dragging photos out. A deterrent only: screenshots still work.
const PHOTO = 'img, .lightbox__frame, .viewer__frame, .gp__stage, .tile, .gm__img'
const blockOnPhotos = (e: Event) => {
  if (e.target instanceof Element && e.target.closest(PHOTO)) e.preventDefault()
}
document.addEventListener('contextmenu', blockOnPhotos)
document.addEventListener('dragstart', blockOnPhotos)

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
