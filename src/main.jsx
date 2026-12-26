import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
// Fonts are bundled with the app (no font server), so they work offline too.
import '@fontsource/ibm-plex-sans/latin-400.css'
import '@fontsource/ibm-plex-sans/latin-500.css'
import '@fontsource/ibm-plex-sans/latin-600.css'
import '@fontsource/barlow-condensed/latin-600.css'
import '@fontsource/barlow-condensed/latin-700.css'
import './index.css'
import App from './App.jsx'
import { setClock24, setMetric } from './tides.js'

// Mariners' 24-hour clock unless the user chose the 12-hour style.
try { setClock24(localStorage.getItem('tidely.clock') !== '12') } catch { setClock24(true) }

try { setMetric(localStorage.getItem('tidely.units') === 'metric') } catch { /* feet */ }

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

// Room to list every file the page loads (the browser's own limit is 250; see below).
try { performance.setResourceTimingBufferSize(1500) } catch { /* the default will do */ }

// Service worker: offline support and notifications (see public/sw.js).
if ('serviceWorker' in navigator) {
  const firstVisit = !navigator.serviceWorker.controller
  window.addEventListener('load', async () => {
    try {
      await navigator.serviceWorker.register('./sw.js')
      const reg = await navigator.serviceWorker.ready
      const requestedSoFar = () => performance.getEntriesByType('resource').map((e) => e.name)
      // Tell it which files this page loaded, so even a first visit works offline next time.
      const save = (prune) => {
        const urls = [location.href, ...requestedSoFar()].filter((u) => u.startsWith(location.origin))
        reg.active?.postMessage({ type: 'precache', urls, prune })
      }
      save(false)
      // On a first visit the tide data arrived before the service worker was in control,
      // so it wasn't saved. Ask for the small requests again; this time they're kept.
      await new Promise((r) => setTimeout(r, 3000))
      if (firstVisit) {
        const requested = requestedSoFar() // by now the data has loaded
        const again = [...new Set(requested)].filter((u) => u.includes('tidesandcurrents.noaa.gov') && !/monthly_mean|range=744&.*water_level|water_level.*range=744/.test(u))
        for (const u of again) await fetch(u).catch(() => {})
      }
      // Fetch the map's files too, now that the page has settled: the Map page then opens
      // offline, and in a tab left open while a new version was published. With them the
      // list is complete, and files from older versions can be dropped.
      await import('./components/StationMap.jsx')
      if (requestedSoFar().some((u) => /\/assets\/StationMap-.*\.js/.test(u))) save(true)
    } catch { /* offline support is optional */ }
  })
}
