// Builds the published tide calendars: one .ics per station in src/calendarFeeds.js,
// written into dist/calendars/ after `vite build`, for calendar apps to subscribe to.
// The deploy workflow runs this on every push and again every morning, so the feeds
// always run FEED_DAYS ahead and carry that morning's sea temperature.
//
//   node scripts/build-calendars.mjs            (after npm run build)
//   SITE_URL=https://example.github.io/tidely/  (the published site, for links and fallback)
//
// If NOAA can't be reached for a station, the copy already published is kept, so a
// subscriber's tides never vanish; with no published copy either, the build fails and
// the site already live stays as it is.
import { mkdir, writeFile } from 'node:fs/promises'

// The app's code reads and writes a browser cache where it can; give it a stand-in.
if (typeof globalThis.localStorage === 'undefined' || globalThis.localStorage === null) {
  const store = new Map()
  globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) }
}

const { fetchHiLo, fetchStationInfo, fetchFloodLevels, fetchConditions } = await import('../src/noaa.js')
const { setClock24 } = await import('../src/tides.js')
const { findAlerts } = await import('../src/alerts.js')
const { tidesToICS } = await import('../src/tideCalendar.js')
const { CALENDAR_FEEDS, FEED_DAYS, FEED_REFRESH_HOURS, feedPath } = await import('../src/calendarFeeds.js')

const SITE_URL = (process.env.SITE_URL || 'https://msalvatore-omega.github.io/tide-watch/').replace(/\/?$/, '/')
const OUT = new URL('../dist/', import.meta.url)
setClock24(true) // mariners' 24-hour clock, as the app shows by default

const retry = async (fn, tries = 3) => {
  for (let i = 1; ; i++) {
    try { return await fn() } catch (e) {
      if (i >= tries) throw e
      await new Promise((r) => setTimeout(r, 5000 * i))
    }
  }
}

async function buildFeed(id) {
  const now = new Date()
  const [events, station] = await Promise.all([retry(() => fetchHiLo(id)), retry(() => fetchStationInfo(id))])
  const [flood, conditions] = await Promise.all([
    fetchFloodLevels(id).catch(() => null),
    fetchConditions(id).catch(() => null),
  ])
  const water = conditions?.waterTemp
  const fresh = water && (!water.time || now - water.time < 3 * 3600e3) ? water : null
  const largeRange = findAlerts(events, now, { mode: 'auto' }).threshold
  return tidesToICS({
    events, station, now, days: FEED_DAYS, waterTemp: fresh, flood, largeRange,
    url: `${SITE_URL}?station=${id}`, refreshHours: FEED_REFRESH_HOURS,
  })
}

await mkdir(new URL('calendars/', OUT), { recursive: true })
let failed = 0
for (const id of CALENDAR_FEEDS) {
  const file = new URL(feedPath(id), OUT)
  try {
    const { text, count } = await buildFeed(id)
    if (!count) throw new Error('no tides in range')
    await writeFile(file, text)
    console.log(`calendar ${id}: ${count} tides`)
  } catch (e) {
    // Keep what subscribers already have rather than publish nothing.
    const res = await fetch(SITE_URL + feedPath(id)).catch(() => null)
    const text = res?.ok ? await res.text() : null
    if (text?.startsWith('BEGIN:VCALENDAR')) {
      await writeFile(file, text)
      console.warn(`calendar ${id}: NOAA failed (${e.message}); kept the published copy`)
    } else {
      console.error(`calendar ${id}: NOAA failed (${e.message}) and there is no published copy`)
      failed++
    }
  }
}
if (failed) process.exit(1)
