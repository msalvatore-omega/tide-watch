import Icon from './components/Icon.jsx'
import { Component, useEffect, useRef, useState } from 'react'
import { fetchHiLo, fetchStationInfo } from './noaa.js'
import { tideNow, offsetAt, seriesAt, stationDate, formatStationTime, formatAtStation, formatCountdown, nmText, hwlw, hDiff, tempText, beaufort, setClock24, isClock24, setMetric, isMetric, ft } from './tides.js'
import { useSixMinute, useConditions, useNearestLiveGauge, useFavoriteGlances, useGaugeListed, useOnline, liveNow, isSurge, diffText } from './live.js'
import { sunTimes, moonPhase, moonTimes, nextMoonEvent } from './astro.js'
import { useFavorites } from './favorites.js'
import { useFloodLevels, useHistoryFacts, floodStage } from './history.js'
import HistoryFacts from './components/HistoryFacts.jsx'
import TideChart from './components/TideChart.jsx'
import MapTab from './components/MapTab.jsx'
import { useMedia, DESKTOP } from './useMedia.js'
import { useTheme, setThemePref } from './theme.js'
import StationPicker from './components/StationPicker.jsx'
import Instruments, { freshWeather, MoonDisc } from './components/Instruments.jsx'
import WhatsNew from './components/WhatsNew.jsx'
import WeekTable from './components/WeekTable.jsx'
import WeekCards from './components/WeekCards.jsx'
import Glance from './components/Glance.jsx'
import AlertsPanel, { useSwingAlerts } from './components/AlertsPanel.jsx'
import { Explain, Glossary } from './components/Explain.jsx'
import Marine, { useMarine } from './components/Marine.jsx'
import Tour from './components/Tour.jsx'
import Share from './components/Share.jsx'
import { currentAlerts } from './nws.js'

const DEFAULT_STATION = '8574680' // Baltimore (Fort McHenry), MD
const STORAGE_KEY = 'tidewatch.station'
const MAX_READING_AGE_MS = 60 * 60e3 // older gauge readings aren't shown as "now"
const KEEP_AHEAD_MS = 30.5 * 86400e3 // predictions kept loaded ahead of now (see fetchHiLo)
const TABS = [
  { id: 'now', label: 'Now', icon: 'wave' },
  { id: 'week', label: 'Week', icon: 'calendar' },
  { id: 'map', label: 'Map', icon: 'map' },
  { id: 'info', label: 'Info', icon: 'book' },
]
// NWS period names arrive in title case ("Rest Of Today"); show them as a sentence.
const sentence = (s) => (s ? s.charAt(0) + s.slice(1).toLowerCase() : s)

const read = (key) => { try { return localStorage.getItem(key) } catch { return null } }
const write = (key, v) => { try { localStorage.setItem(key, v) } catch { /* ignore */ } }

/** If something unexpected breaks, show a way back instead of a blank page. */
class ErrorBoundary extends Component {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  render() {
    if (!this.state.failed) return this.props.children
    // Forget the saved station too: if it is what broke the page, reopening it would again.
    const home = () => {
      try { localStorage.removeItem(STORAGE_KEY) } catch { /* nothing saved, then */ }
      location.href = location.pathname
    }
    return (
      <main>
        <h1>
          <button type="button" className="home" aria-label="Tidely: start over" onClick={home}>
            <Icon name="wave" /> Tidely
          </button>
        </h1>
        <div className="error" role="alert">
          Something went wrong showing this page.
          <button className="link" onClick={home}>Start over</button>
        </div>
      </main>
    )
  }
}

export default function App() {
  return <ErrorBoundary><Tidely /></ErrorBoundary>
}

function Tidely() {
  const params = new URLSearchParams(location.search)
  const [stationId, setStationId] = useState(() => params.get('station') || read(STORAGE_KEY) || DEFAULT_STATION)
  const [tab, setTab] = useState(() => (TABS.some((t) => t.id === params.get('tab')) ? params.get('tab') : 'now'))
  // Loaded data is tagged with its station, so nothing from the previous station is
  // ever shown (or favorited) after switching.
  const [stationState, setStation] = useState(null)
  const [eventsState, setEvents] = useState(null)
  const station = stationState?.id === stationId ? stationState : null
  const events = eventsState?.stationId === stationId ? eventsState.events : null
  const lastRefetch = useRef(0)
  const [error, setError] = useState('')
  const [picking, setPicking] = useState(false)
  const [now, setNow] = useState(() => new Date())
  const [reloadKey, setReloadKey] = useState(0)
  const [badgeOpen, setBadgeOpen] = useState(undefined) // undefined = default (flood warning open)
  const favs = useFavorites()
  // 24-hour clock by default, as in tide tables; the choice is remembered.
  const [clock24, setClock] = useState(isClock24)
  const toggleClock = () => {
    setClock24(!clock24)
    setClock(!clock24)
    write('tidely.clock', clock24 ? '12' : '24')
  }
  // Feet and °F, or metres and °C. (Speeds stay in knots, pressure in millibars.)
  const [metric, setUnits] = useState(isMetric)
  const toggleUnits = () => {
    setMetric(!metric)
    setUnits(!metric)
    write('tidely.units', metric ? 'us' : 'metric')
  }
  const [tourRequest, setTourRequest] = useState(0)
  const online = useOnline()

  // Save favorites' predictions in the background so they're available offline.
  const favoriteIds = favs.favorites.map((f) => f.id).join(',')
  const glances = useFavoriteGlances(favs.favorites)
  // On a wide screen there is room to show every Info row open, side by side.
  const desktop = useMedia(DESKTOP)
  const { theme, chosen: themeChosen } = useTheme()
  useEffect(() => {
    if (!online || !favoriteIds) return
    const timer = setTimeout(() => {
      for (const id of favoriteIds.split(',')) if (id !== stationId) fetchHiLo(id).catch(() => {})
    }, 5000)
    return () => clearTimeout(timer)
  }, [favoriteIds, online]) // eslint-disable-line react-hooks/exhaustive-deps

  // Tick the clock every 30s so the picture and countdowns stay live.
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 30_000)
    const onVisible = () => document.visibilityState === 'visible' && setNow(new Date())
    document.addEventListener('visibilitychange', onVisible)
    return () => { clearInterval(id); document.removeEventListener('visibilitychange', onVisible) }
  }, [])

  // High/low predictions (a month and a few days) and station details.
  useEffect(() => {
    let cancelled = false
    setError('')
    // This station's tides already on screen: this is the background refresh near the end
    // of the saved predictions. If it fails, keep them and try again later, quietly.
    const refreshing = eventsState?.stationId === stationId
    // If the station's details can't be loaded (e.g. offline), fall back to the favorite's saved name.
    const saved = favs.favorites.find((f) => f.id === stationId)
    // `partial`: its position is missing, so the effect below keeps asking for the rest.
    const fallback = { id: stationId, name: saved?.name ?? `Station ${stationId}`, state: saved?.state, partial: true }
    Promise.all([fetchHiLo(stationId), fetchStationInfo(stationId).catch(() => fallback)])
      .then(([ev, info]) => {
        if (cancelled) return
        setEvents({ stationId, events: ev })
        setStation((old) => (info.partial && old?.id === stationId ? old : { ...info, id: stationId }))
        write(STORAGE_KEY, stationId)
      })
      .catch((e) => !cancelled && !refreshing && setError(e.message))
    return () => { cancelled = true }
  }, [stationId, reloadKey]) // eslint-disable-line react-hooks/exhaustive-deps

  // Without the station's position there are no marine warnings, sun or moon times: keep
  // asking until its details arrive.
  const partial = Boolean(station?.partial)
  useEffect(() => {
    if (!partial || !online) return
    let cancelled = false
    const ask = () => fetchStationInfo(stationId).then((info) => !cancelled && setStation({ ...info, id: stationId }), () => {})
    const first = setTimeout(ask, 5000)
    const timer = setInterval(ask, 60e3)
    return () => { cancelled = true; clearTimeout(first); clearInterval(timer) }
  }, [partial, online, stationId])

  // Shareable URL: ?station=…&tab=…
  useEffect(() => {
    const url = new URL(location.href)
    url.searchParams.set('station', stationId)
    url.searchParams.delete('mode') // old Predicted/Live links
    if (tab === 'now') url.searchParams.delete('tab')
    else url.searchParams.set('tab', tab)
    history.replaceState(null, '', url)
  }, [stationId, tab])

  // Refetch once fewer than 30 days of predictions are left (the longest calendar), which
  // is every day or two in an app left open: at most once an hour and only when online, so
  // stale saved data can't cause a reload loop.
  useEffect(() => {
    if (!events || !online || events.at(-1).time - now > KEEP_AHEAD_MS) return
    if (Date.now() - lastRefetch.current < 3600e3) return
    lastRefetch.current = Date.now()
    setReloadKey((k) => k + 1)
  }, [now, events, online])

  const swing = useSwingAlerts(events, now, stationId)
  const { surgeFeet } = swing.settings

  // Live gauge + exact 6-minute forecast, refreshed every 6 minutes. Used whenever available.
  const six = useSixMinute(stationId)
  const sixData = six.status === 'ok' ? six.data : null
  const hasGauge = sixData?.observed.length > 0
  const noGauge = sixData != null && !hasGauge
  const reading = hasGauge ? liveNow(sixData, now) : null
  const live = reading && reading.ageMs < MAX_READING_AGE_MS ? reading : null
  const nearestGauge = useNearestLiveGauge(station, noGauge)
  // A station NOAA lists as having a gauge, but which returned nothing: it is down, not absent.
  const gaugeDown = useGaugeListed(station, noGauge) === true
  const weatherGauge = hasGauge
    ? { id: stationId, name: null }
    : nearestGauge ? { id: nearestGauge.id, name: `${nearestGauge.name} (${nmText(nearestGauge.miles)})` } : null
  const weather = useConditions(weatherGauge?.id ?? null)

  const wx = freshWeather(weather.status === 'ok' ? weather.data : null, now) // current conditions for the picture

  const tide = events ? tideNow(events, now) : null
  const marine = useMarine(station, online)
  const marineAlerts = marine ? currentAlerts(marine.alerts, now) : []
  const { levels: flood, failed: floodFailed } = useFloodLevels(stationId)
  // Warnings that could not be looked up: said plainly, so silence never passes for "none".
  const unchecked = online ? [(marine?.unchecked || partial) && 'marine warnings', floodFailed && 'coastal flooding'].filter(Boolean).join(' or ') : ''
  const todayStart = tide ? new Date(Date.parse(`${stationDate(now, tide.offsetMs)}T00:00:00Z`) - tide.offsetMs) : null
  const historyFacts = useHistoryFacts({ stationId, enabled: Boolean(live), level: live?.height, observed: sixData?.observed, flood, todayStart, offsetMs: tide?.offsetMs })

  // Flood warning: water at flood level now, or a high tide in the next 24 hours forecast
  // to reach it (adding today's surge if the gauge is running above the forecast).
  let floodWarning = null
  if (flood && tide) {
    const surge = live?.diff > 0 ? live.diff : 0
    const nextHigh = events.find((e) => e.type === 'H' && e.time > now && e.time - now < 24 * 3600e3 && floodStage(e.height + surge, flood))
    if (live && floodStage(live.height, flood)) {
      floodWarning = { now: true, stage: floodStage(live.height, flood), height: live.height }
    } else if (nextHigh) {
      floodWarning = { event: nextHigh, stage: floodStage(nextHigh.height + surge, flood), height: nextHigh.height, withSurge: surge > 0 && !floodStage(nextHigh.height, flood) ? nextHigh.height + surge : null }
    }
  }
  const forecastNow = tide ? seriesAt(sixData?.predicted, now) ?? tide.height : null
  const hasCoords = station?.lat != null && tide

  // What the picture and "Right now" show: the gauge when it's live, else the forecast.
  let view = null
  if (tide) {
    if (live) {
      const min = Math.min(tide.min, live.height)
      const max = Math.max(tide.max, live.height)
      const rising = live.trend ? live.trend === 'rising' || (live.trend === 'steady' && tide.rising) : tide.rising
      const fraction = max === min ? 0.5 : (live.height - min) / (max - min)
      view = { height: live.height, rising, fraction, min, max }
    } else {
      const fraction = tide.max === tide.min ? 0.5 : Math.min(1, Math.max(0, (forecastNow - tide.min) / (tide.max - tide.min)))
      view = { ...tide, height: forecastNow, fraction }
    }
  }

  // Warnings ride on the picture as small badges; tapping one shows its detail.
  // A coastal-flood warning opens by itself.
  const badges = []
  if (floodWarning) {
    badges.push({
      id: 'flood',
      icon: 'wave',
      label: floodWarning.now ? `${cap(floodWarning.stage)} flood` : `Flood risk ${formatStationTime(floodWarning.event.local, { withDay: false })}`,
      detail: floodWarning.now
        ? `${cap(floodWarning.stage)} coastal flooding now: gauge reads ${ft(floodWarning.height)}; minor flood stage is ${ft(flood.minor)}.`
        : floodWarning.withSurge
          ? `${cap(floodWarning.stage)} coastal flooding possible. High water ${formatStationTime(floodWarning.event.local)}: predicted ${ft(floodWarning.height)}, about ${ft(floodWarning.withSurge)} if the water stays this far above prediction. Minor flood stage is ${ft(flood.minor)}.`
          : `${cap(floodWarning.stage)} coastal flooding possible. High water ${formatStationTime(floodWarning.event.local)} predicted ${ft(floodWarning.height)}; minor flood stage is ${ft(flood.minor)}.`,
    })
  }
  if (isSurge(live, surgeFeet)) {
    badges.push({
      id: 'surge',
      icon: 'wind',
      label: hDiff(live.diff),
      detail: `Water is ${diffText(live.diff)}: observed ${ft(live.height)}, predicted ${ft(live.predicted)}. ${live.diff > 0 ? 'Wind set-up or storm surge.' : 'Offshore wind is blowing the water out.'}`,
    })
  }
  const bigRange = tide ? swing.alerts?.find((a) => a.from.time - now < 24 * 3600e3) : null
  if (bigRange) {
    badges.push({
      id: 'range',
      icon: 'warning',
      label: bigRange.inProgress ? 'Large range' : `Large range ${formatCountdown(bigRange.from.time - now)}`,
      detail: `Large tidal range${bigRange.inProgress ? ' under way' : ''}: ${bigRange.rising ? 'rise' : 'fall'} of ${ft(bigRange.size)} to ${hwlw(bigRange.to)} ${formatStationTime(bigRange.to.local)}, ${bigRange.ratio.toFixed(1)}× the usual range.`,
    })
  }
  // Near the end of the saved predictions there may be no tide "now", or only one more
  // high or low water left; everything below must cope with that.
  const wxOffset = tide?.offsetMs ?? (events?.length ? offsetAt(events, now) : 0)
  const nexts = [tide?.nextHigh, tide?.nextLow].filter(Boolean).sort((x, y) => x.time - y.time)
  const nextName = (e) => (e.type === 'H' ? 'High water' : 'Low water')
  for (const a of marineAlerts) {
    const text = a.description.replace(/\n(?!\n)/g, ' ').replace(/\s{2,}/g, ' ').trim()
    badges.push({
      id: `wx-${a.id}`,
      kind: a.rank >= 3 ? 'wx severe' : 'wx',
      icon: 'flag',
      label: a.event,
      detail: `${a.event} ${a.onset && a.onset > now ? `from ${formatAtStation(a.onset, wxOffset, { weekday: 'short', hour: 'numeric', minute: '2-digit' })}` : a.ends ? `until ${formatAtStation(a.ends, wxOffset, { weekday: 'short', hour: 'numeric', minute: '2-digit' })}` : 'in force'} (National Weather Service). ${text.length > 420 ? `${text.slice(0, 420)}…` : text}`,
    })
  }
  const moon = moonPhase(now)
  const south = station?.lat != null && station.lat < 0 // the moon looks upside down from there
  const sun = hasCoords ? sunTimes(now, station.lat, station.lng, tide.offsetMs) : null
  const moonToday = hasCoords ? moonTimes(now, station.lat, station.lng, tide.offsetMs) : null
  const moonNext = hasCoords ? nextMoonEvent(now, station.lat, station.lng, tide.offsetMs) : null
  // Which comes next, full or new moon, and in how many days.
  const moonAhead = (() => {
    const full = moon.nextFull < moon.nextNew
    const when = new Date(full ? moon.nextFull : moon.nextNew)
    const days = Math.round((Date.parse(stationDate(when, wxOffset)) - Date.parse(stationDate(now, wxOffset))) / 86400e3)
    return `${full ? 'full' : 'new'} ${days < 1 ? 'today' : days === 1 ? 'tomorrow' : `in ${days} d`}`
  })()
  const moonNextText = moonNext ? `${moonNext.type === 'rise' ? 'moonrise' : 'moonset'} ${formatAtStation(moonNext.time, tide.offsetMs)}` : ''
  const isStand = live?.trend === 'steady'
  const heroState = isStand ? { glyph: '◆', text: 'Stand', cls: 'stand' } : view?.rising ? { glyph: '▲', text: 'Flood tide', cls: 'flood' } : { glyph: '▼', text: 'Ebb tide', cls: 'ebb' }
  // Safety warnings (coastal flooding, NWS marine warnings) go in one banner at the top;
  // a flood warning opens by itself. The surge and a large range ride on the height as chips.
  const warnings = badges.filter((b) => b.id === 'flood' || b.id.startsWith('wx-'))
  const warnOpen = badgeOpen === 'warnings' || (badgeOpen === undefined && warnings.some((b) => b.id === 'flood'))
  const chipBadges = badges.filter((b) => b.id === 'surge' || b.id === 'range')
  const shownChip = chipBadges.find((b) => b.id === badgeOpen) ?? null
  // Where we are between the last high or low water and the next.
  const cycle = (() => {
    const next = nexts[0]
    if (!tide?.prev || !next) return null
    const frac = Math.min(1, Math.max(0, (now - tide.prev.time) / (next.time - tide.prev.time)))
    return { prev: tide.prev, next, pct: Math.round(frac * 100) }
  })()
  const [heightFigure, heightUnit] = view ? ft(view.height).split(' ') : []

  const gaugeNote = live ? null
    : gaugeDown ? 'Tide gauge not reporting: showing predictions'
    : noGauge ? (nearestGauge
      ? <>No tide gauge at this station · <button type="button" className="link inline" onClick={() => setStationId(nearestGauge.id)}>{nearestGauge.name} has one ({nmText(nearestGauge.miles)})</button></>
      : 'No tide gauge at this station')
    : reading ? `${online ? 'Gauge not reporting' : 'Saved data'} (last observation ${Math.round(reading.ageMs / 3600e3)} h ago)`
    : !online ? 'Offline: showing predictions'
    : six.status === 'error' ? 'Tide gauge unreachable'
    : six.status === 'loading' ? 'Reading the tide gauge…'
    : null

  const stationLabel = station ? `${station.name}${station.state ? `, ${station.state}` : ''}` : 'Loading…'

  return (
    <main>
      <header>
        <h1>
          <button
            type="button"
            className="home"
            aria-label="Tidely: back to the Now page"
            onClick={() => {
              setPicking(false)
              setTab('now')
              window.scrollTo({ top: 0, behavior: 'smooth' })
            }}
          >
            <Icon name="wave" /> Tidely
          </button>
        </h1>
        <button
          type="button"
          className="star theme-btn"
          onClick={() => setThemePref(theme === 'dark' ? 'light' : 'dark')}
          aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          title={theme === 'dark' ? 'Light mode' : 'Dark mode'}
        >
          <Icon name={theme === 'dark' ? 'sun' : 'moon'} size="1.25rem" />
        </button>
        {!picking && (
          <div className="station-row">
            <button className="station" onClick={() => setPicking(true)} aria-label="Change station">
              <span className="station-name">{stationLabel}</span>
              <span className="change">▾</span>
            </button>
            {station && (
              <button
                type="button"
                className={favs.isFavorite(station.id) ? 'star on' : 'star'}
                onClick={() => favs.toggle(station)}
                aria-pressed={favs.isFavorite(station.id)}
                aria-label={favs.isFavorite(station.id) ? 'Remove from favorites' : 'Add to favorites'}
              >
                {favs.isFavorite(station.id) ? '★' : '☆'}
              </button>
            )}
            {station && tide && view && (
              <Share
                url={location.href}
                text={`${stationLabel}: height of tide ${ft(view.height)}, ${live?.trend === 'steady' ? 'at stand' : view.rising ? 'flooding' : 'ebbing'}. ${nexts.map((e) => `${nextName(e)} ${formatStationTime(e.local)} (${ft(e.height)})`).join(', ')}.`}
                card={{
                  title: stationLabel,
                  big: ft(view.height),
                  state: live?.trend === 'steady' ? '◆ Stand' : view.rising ? '▲ Flood tide' : '▼ Ebb tide',
                  lines: nexts.map((e) => `${e.type === 'H' ? '▲' : '▼'} ${nextName(e)} ${formatStationTime(e.local)} · ${ft(e.height)}`),
                  footer: `${live ? 'Observed' : 'Predicted'} ${formatAtStation(now, tide.offsetMs)} · Tidely · NOAA data`,
                }}
              />
            )}
          </div>
        )}
      </header>

      {!picking && favs.favorites.length > 0 && (
        <nav className="fav-row no-print" aria-label="Favorite stations">
          {favs.favorites.map((f) => {
            const g = glances[f.id]
            const arrow = g?.trend === 'rising' ? '▲' : g?.trend === 'falling' ? '▼' : g?.trend === 'steady' ? '◆' : ''
            return (
              <button
                key={f.id}
                type="button"
                className={f.id === stationId ? 'chip fav on' : 'chip fav'}
                aria-current={f.id === stationId ? 'true' : undefined}
                aria-label={`${f.name.split(',')[0]}${g ? `: ${g.observed ? 'observed' : 'predicted'} ${ft(g.height)}${g.trend ? `, ${g.trend}` : ''}` : ''}`}
                onClick={() => setStationId(f.id)}
              >
                <span className="fav-name">{f.name.split(',')[0]}</span>
                {g && <span className="fav-level"><i className={g.observed ? 'mark-obs' : 'mark-pred'}>{g.observed ? '●' : '○'}</i> {ft(g.height)} {arrow}</span>}
              </button>
            )
          })}
        </nav>
      )}

      {picking && (
        <StationPicker
          favorites={favs.favorites}
          isFavorite={favs.isFavorite}
          onToggleFavorite={favs.toggle}
          onPick={(id) => { setStationId(id); setPicking(false) }}
          onCancel={() => setPicking(false)}
          onOpenMap={() => { setPicking(false); setTab('map') }}
        />
      )}

      <div className="tabs no-print" role="tablist">
        {TABS.map((t) => (
          <button key={t.id} id={`tab-${t.id}`} role="tab" aria-selected={tab === t.id} aria-controls="tab-panel" className={tab === t.id ? 'on' : ''} onClick={() => setTab(t.id)}>
            <span className="tab-icon"><Icon name={t.icon} size="1.35em" /></span>
            <span className="tab-label">{t.label}</span>
          </button>
        ))}
      </div>

      {!online && (
        <div className="notice offline" role="status">
          <Icon name="offline" /> <strong>You're offline.</strong> Showing saved tide predictions{error ? '' : ' for this station'}; gauge observations and weather will return when you reconnect.
        </div>
      )}

      {error && (
        <div className="error" role="alert">
          {online ? `Couldn't load tides: ${error}` : 'This station isn\'t saved for offline use. Open it once while connected (or add it to favorites) to save it.'}
          <button className="link" onClick={() => setReloadKey((k) => k + 1)}>Try again</button>
        </div>
      )}

      {!error && events && !tide && (
        <div className="error" role="alert">
          The saved tide predictions for this station have run out. {online ? '' : 'Reconnect to load new ones.'}
          {online && <button className="link" onClick={() => setReloadKey((k) => k + 1)}>Reload</button>}
        </div>
      )}
      {!error && !events && <div className="skeleton" aria-busy="true">Checking the tides…</div>}

      <div id="tab-panel" role="tabpanel" aria-labelledby={`tab-${tab}`}>
      {tide && unchecked && (tab === 'now' || tab === 'info') && (
        <p className="unchecked" role="status">
          <Icon name="warning" /> <span>Couldn’t check for {unchecked} just now. Trying again.{marineAlerts.length > 0 && marine?.unchecked && marine.fetchedAt ? ' Those shown are from an earlier check.' : ''}</span>
        </p>
      )}
      {tide && view && tab === 'now' && (
        <>
          {warnings.length > 0 && (
            <section className="warn-wrap" aria-label="Warnings">
              <button
                type="button"
                className={`warn-banner${warnings.some((w) => w.id === 'flood') ? ' flood' : ''}`}
                aria-expanded={warnOpen}
                onClick={() => setBadgeOpen(warnOpen ? null : 'warnings')}
              >
                <Icon name={warnings[0].icon} size="1.35em" />
                <span className="warn-text">
                  <strong>{warnings[0].label}</strong>
                  {warnings.length > 1 && <span> · {warnings.slice(1).map((w) => w.label).join(' · ')}</span>}
                </span>
                <span className="warn-more" aria-hidden="true">›</span>
              </button>
              {warnOpen && (
                <div className="warn-detail" role={warnings.some((w) => w.id === 'flood') ? 'alert' : 'status'}>
                  {warnings.map((w) => <p key={w.id}>{w.detail}</p>)}
                </div>
              )}
            </section>
          )}

          <section className="hero">
            <div className="hero-top">
              <p className="hero-label">Height of tide · {live ? <><b className="mark-obs">observed</b> {formatAtStation(live.time, tide.offsetMs)}</> : <b className="mark-pred">predicted</b>}</p>
              <div className="hero-main">
                <div className="hero-height">{heightFigure}<span className="hero-unit"> {heightUnit}</span></div>
                <div className="hero-chips">
                  <span className={`chip-state ${heroState.cls}`}>{heroState.glyph} {heroState.text}</span>
                  {live && Math.abs(live.diff ?? 0) >= 0.05 && !chipBadges.some((b) => b.id === 'surge') && (
                    <span className="chip-state">{hDiff(live.diff)} on prediction</span>
                  )}
                  {chipBadges.map((b) => (
                    <button key={b.id} type="button" className={`chip-alert ${b.id}`} aria-expanded={shownChip?.id === b.id} onClick={() => setBadgeOpen(shownChip?.id === b.id ? null : b.id)}>
                      <Icon name={b.icon} /> {b.id === 'surge' ? `${b.label} on prediction` : b.label}
                    </button>
                  ))}
                </div>
                <div className="hero-moonphase" role="img" aria-label={`Moon: ${moon.name}, ${Math.round(moon.illumination * 100)} percent lit, ${moonAhead.replace(/ d$/, ' days').replace('full', 'full moon').replace('new', 'new moon')}${moon.tides === 'spring' ? ', spring tides' : moon.tides === 'neap' ? ', neap tides' : ''}.`}>
                  <MoonDisc moon={moon} size={44} south={south} />
                  <div className="hero-moonphase-text" aria-hidden="true">
                    <strong>{moon.name}</strong>
                    <small>{[moon.tides && (moon.tides === 'spring' ? 'springs' : 'neaps'), moonAhead].filter(Boolean).join(' · ')}</small>
                  </div>
                </div>
                {wx?.wind && <Wind wind={wx.wind} source={weatherGauge?.name} now={now} offsetMs={tide.offsetMs} />}
              </div>
              {live?.predicted != null && <p className="hero-sub">Predicted {ft(live.predicted)}</p>}
              <Explain id="scene" />
            </div>
            {shownChip && <p className={`badge-detail ${shownChip.id}`} role="status">{shownChip.detail}</p>}
            <TideChart key={station.id} gauge coords={hasCoords ? { lat: station.lat, lng: station.lng } : null} events={events} now={now} predicted={sixData?.predicted} observed={hasGauge ? sixData.observed : null} flood={flood} />
            <div className="hero-next">
              {cycle && (
                <div className="cycle">
                  <p className="cycle-label">{cycle.next.type === 'H' ? 'This flood' : 'This ebb'} · {cycle.pct}% run</p>
                  <div
                    className="cycle-bar"
                    role="img"
                    aria-label={`${cycle.pct} percent of the way from ${cycle.prev.type === 'H' ? 'high' : 'low'} water at ${formatStationTime(cycle.prev.local, { withDay: false })} to ${cycle.next.type === 'H' ? 'high' : 'low'} water at ${formatStationTime(cycle.next.local, { withDay: false })}.`}
                  >
                    <div className="cycle-fill" style={{ width: `${cycle.pct}%` }} />
                    <span className="cycle-now" style={{ left: `${cycle.pct}%` }} />
                  </div>
                  <div className="cycle-ends" aria-hidden="true">
                    <span>{hwlw(cycle.prev)} {formatStationTime(cycle.prev.local, { withDay: false })}</span>
                    <span>{hwlw(cycle.next)} {formatStationTime(cycle.next.local, { withDay: false })}</span>
                  </div>
                </div>
              )}
              <ul className="next-list">
                {nexts.map((e) => (
                  <li key={e.type} className={e.type === 'H' ? 'next high' : 'next low'}>
                    <svg className="next-mark" viewBox="0 0 18 18" aria-hidden="true">
                      {e.type === 'H' ? <path d="M9 3 L16 15 L2 15 Z" /> : <path d="M2 3 L16 3 L9 15 Z" />}
                    </svg>
                    <span className="next-name">{nextName(e)}</span>
                    <span className="next-time">{formatStationTime(e.local, { withDay: false })}</span>
                    <span className="next-sub">{ft(e.height)}<br />{formatCountdown(e.time - now)}</span>
                  </li>
                ))}
              </ul>
            </div>
            {wx && (wx.pressure || wx.waterTemp || wx.airTemp) && <Conditions wx={wx} source={weatherGauge?.name} />}
            {(sun?.sunrise || moonNextText) && (
              <div
                className="sunmoon"
                role="img"
                aria-label={`${sun?.sunrise ? `Sunrise ${formatAtStation(sun.sunrise, tide.offsetMs)}, sunset ${formatAtStation(sun.sunset, tide.offsetMs)}.` : ''}${moonNextText ? ` Next ${moonNextText}.` : ''}`.trim()}
              >
                <Icon name="sun" size="1.6em" />
                <div className="sunmoon-text" aria-hidden="true">
                  <strong>Sun and moon</strong>
                  {moonNextText && <small>{cap(moonNextText)}</small>}
                </div>
                {sun?.sunrise && sun?.sunset && (
                  <div className="sunmoon-sun" aria-hidden="true">
                    <span><Icon name="sunrise" /> {formatAtStation(sun.sunrise, tide.offsetMs)}</span>
                    <span><Icon name="sunset" /> {formatAtStation(sun.sunset, tide.offsetMs)}</span>
                  </div>
                )}
              </div>
            )}
            {gaugeNote && <p className="dial-note">{gaugeNote}</p>}
          </section>

          {desktop && <WeekCards events={events} now={now} offsetMs={tide.offsetMs} alerts={swing.alerts} onOpen={() => setTab('week')} />}
        </>
      )}

      {tide && tab === 'week' && <WeekTable observed={hasGauge ? sixData.observed : null} predicted={sixData?.predicted} events={events} now={now} offsetMs={tide.offsetMs} station={station} alerts={swing.alerts} flood={flood} largeRange={swing.threshold} waterTemp={wx?.waterTemp ?? null} waterTempFrom={hasGauge ? null : weatherGauge?.name} />}
      {tab === 'map' && <MapTab station={station} onPick={(id) => { setStationId(id); setTab('now') }} isFavorite={favs.isFavorite} onToggleFavorite={favs.toggle} />}
      {tide && view && tab === 'info' && (
        <div className="folds">
          {marine?.forecast.length > 0 && (
            <Fold open={desktop} icon="cloud" title="Marine forecast" hint={sentence(marine.forecast[0].name)}>
              <Marine marine={marine} now={now} offsetMs={tide.offsetMs} />
            </Fold>
          )}
          <Fold open={desktop} icon="sun" title="Sun and moon" hint={moonPhase(now).name}>
            <Instruments
              south={south}
              now={now}
              sun={sun}
              moon={moonPhase(now)}
              moonTimes={moonToday}
              offsetMs={tide.offsetMs}
            />
          </Fold>
          <Fold open={desktop} icon="chat" title="Quick answers" hint="summary · weekend">
            <Glance
              key={stationId}
              station={station}
              online={online}
              now={now}
              events={events}
              tide={tide}
              live={live}
              forecastNow={forecastNow}
              alerts={swing.alerts}
              flood={flood}
              floodFailed={floodFailed}
              surgeFeet={surgeFeet}
              weather={weather.status === 'ok' ? weather.data : null}
            />
          </Fold>
          {live && <HistoryFacts open={desktop} height={live.height} history={historyFacts} flood={flood} now={now} offsetMs={tide.offsetMs} />}
          {station && (
            <Fold open={desktop} icon="range" title="Large ranges" hint={swing.alerts?.length ? `${swing.alerts.length} this week` : 'none this week'}>
              <AlertsPanel
                station={station}
                now={now}
                {...swing}
                reading={live}
                liveStatus={live ? 'ok' : gaugeDown ? 'down' : noGauge ? 'unavailable' : reading ? 'stale' : six.status}
                staleHours={reading && !live ? Math.round(reading.ageMs / 3600e3) : null}
              />
            </Fold>
          )}
        </div>
      )}
      </div>

      <footer>
        {tide && (
          <details className="about">
            <summary aria-label="About this data">ⓘ <span>{formatAtStation(now, tide.offsetMs)} station time</span></summary>
            <p>
              Heights in {metric ? 'metres' : 'feet'} above chart datum (MLLW). Times are the station's own.{' '}
              <a href={`https://tidesandcurrents.noaa.gov/stationhome.html?id=${stationId}`} target="_blank" rel="noreferrer">NOAA data</a>
              {hasGauge ? '; gauge observations are preliminary, every 6 minutes' : ''}. Not for navigation.
            </p>
            <div className="about-tools">
              <button type="button" className="link" onClick={toggleClock}><Icon name="clock" /> Use the {clock24 ? '12' : '24'}-hour clock</button>
              <button type="button" className="link" onClick={toggleUnits}><Icon name="ruler" /> Use {metric ? 'feet and °F' : 'metres and °C'}</button>
              <button type="button" className="link" onClick={() => setThemePref(theme === 'dark' ? 'light' : 'dark')}><Icon name={theme === 'dark' ? 'sun' : 'moon'} /> Use {theme === 'dark' ? 'light' : 'dark'} mode</button>
              {themeChosen && <button type="button" className="link" onClick={() => setThemePref(null)}><Icon name="gear" /> Match my device's light or dark setting</button>}
              <Glossary />
              <button type="button" className="link" onClick={() => setTourRequest((n) => n + 1)}><Icon name="tour" /> Show the tour</button>
            </div>
          </details>
        )}
        <WhatsNew />
        <Tour request={tourRequest} />
      </footer>
    </main>
  )
}

const OLD_WIND_MS = 30 * 60e3 // a wind reading older than this has its time shown
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1)

/** A row that opens: keeps the secondary panels out of the way until wanted. */
/**
 * A row that opens on tap. `open` only sets how it starts (and follows a change of
 * screen size); once you open or close it yourself, it stays as you left it.
 */
function Fold({ icon, title, hint, children, open = false }) {
  return (
    <details className="fold" open={open || undefined}>
      <summary><Icon name={icon} size="1.3em" /> <strong>{title}</strong>{hint && <small>{hint}</small>}</summary>
      <div className="fold-body">{children}</div>
    </details>
  )
}

/**
 * The wind now, large, at the top of the page: an arrow the way it blows, speed, gusts and
 * force; then where it was read, if not at this station, and when, if not just now.
 */
function Wind({ wind, source, now, offsetMs }) {
  const readAt = wind.time && now - wind.time > OLD_WIND_MS ? formatAtStation(wind.time, offsetMs) : null
  const where = source ? `At ${source}${readAt ? `, ${readAt}` : ''}` : readAt ? `Read at ${readAt}` : null
  const { force, name } = beaufort(wind.knots)
  const knots = Math.round(wind.knots)
  const gust = wind.gust != null && Math.round(wind.gust) > knots ? Math.round(wind.gust) : null
  const from = force === 0 ? 'Calm' : `${wind.dir ?? ''} ${knots} knots`.trim()
  return (
    <div
      className={`hero-wind${force >= 8 ? ' gale' : force >= 6 ? ' strong' : ''}`}
      role="img"
      aria-label={`Wind ${from}${gust ? `, gusting ${gust}` : ''}, force ${force}, ${name.toLowerCase()}${source ? `. From ${source}` : ''}${readAt ? `. Read at ${readAt}` : ''}.`}
    >
      <span className="wind-dial">
        {wind.deg != null && force > 0 ? (
          <svg viewBox="-10 -10 20 20" aria-hidden="true" style={{ transform: `rotate(${wind.deg + 180}deg)` }}>
            <line x1="0" y1="7" x2="0" y2="-3" /><polygon points="0,-9 -5,-1 5,-1" />
          </svg>
        ) : <Icon name="wind" size="1.4rem" />}
      </span>
      <span className="wind-speed">{force === 0 ? 'Calm' : <>{wind.dir} {knots}<small> kt</small></>}</span>
      <span className="wind-more">
        <b>{gust ? `Gusts ${gust} kt` : 'Wind'}</b>
        <small>Force {force}{force > 0 && <span className="wind-name"> · {name}</span>}</small>
      </span>
      {where && <span className="wind-from">{where}</span>}
    </div>
  )
}

/** Other conditions at the gauge: barometer, sea and air, as tiles. (Wind is at the top.) */
function Conditions({ wx, source }) {
  const p = wx.pressure
  const trend = p?.change3h == null ? '' : p.change3h > 1 ? '↗' : p.change3h < -1 ? '↘' : '→'
  const trendWord = trend === '↗' ? 'rising' : trend === '↘' ? 'falling' : trend === '→' ? 'steady' : ''
  const said = [
    p && `Barometer ${Math.round(p.mb)} millibars${trendWord ? `, ${trendWord}` : ''}`,
    wx.waterTemp && `sea ${tempText(wx.waterTemp.f)}`,
    wx.airTemp && `air ${tempText(wx.airTemp.f)}`,
  ].filter(Boolean).join(', ')
  return (
    <div className="conditions" role="img" aria-label={`${said}${source ? `. From ${source}` : ''}.`}>
      {p && <span className="cond-tile"><small>Barometer</small><b>{Math.round(p.mb)} mb</b>{trendWord && <i>{trend} {trendWord}</i>}</span>}
      {wx.waterTemp && <span className="cond-tile"><small>Sea</small><b>{tempText(wx.waterTemp.f)}</b><i>water</i></span>}
      {wx.airTemp && <span className="cond-tile"><small>Air</small><b>{tempText(wx.airTemp.f)}</b><i>at the gauge</i></span>}
      {source && <em>{source}</em>}
    </div>
  )
}
