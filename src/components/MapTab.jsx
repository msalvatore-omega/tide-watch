// The Map tab: every tide station on a map, each gauge labelled with the height of tide
// it is reading now. Tap a station for its tide and conditions, then make it your
// station or star it.
import { useEffect, useState } from 'react'
import Icon from './Icon.jsx'
import { fetchAllStations, fetchLiveStations } from '../noaa.js'
import { Explain } from './Explain.jsx'

export default function MapTab({ station, onPick, isFavorite, onToggleFavorite }) {
  const [stations, setStations] = useState(null)
  const [liveIds, setLiveIds] = useState(null)
  const [liveOnly, setLiveOnly] = useState(true)
  const [show, setShow] = useState('height') // what the gauges are labelled with: 'height' or 'wind'
  const [me, setMe] = useState(null) // { lat, lng, accuracy, fix }: `fix` counts, so asking again from the same spot still re-centres
  const [locating, setLocating] = useState(false)
  const [message, setMessage] = useState('')

  // The map library is a file of its own, loaded only here. It can fail to arrive (no
  // signal, or a page left open while a new version was published): that must not take
  // the rest of the app down with it.
  const [StationMap, setStationMap] = useState(null)
  const [mapFailed, setMapFailed] = useState(false)
  useEffect(() => {
    let cancelled = false
    import('./StationMap.jsx').then((m) => !cancelled && setStationMap(() => m.default), () => !cancelled && setMapFailed(true))
    return () => { cancelled = true }
  }, [])

  const [tries, setTries] = useState(0)
  const [listFailed, setListFailed] = useState(false)
  const [gaugesFailed, setGaugesFailed] = useState(false)
  useEffect(() => {
    let cancelled = false
    fetchAllStations().then((s) => !cancelled && setStations(s), () => !cancelled && setListFailed(true))
    fetchLiveStations().then((list) => !cancelled && setLiveIds(new Set(list.map((s) => s.id))), () => !cancelled && setGaugesFailed(true))
    return () => { cancelled = true }
  }, [tries])
  const retry = () => { setListFailed(false); setGaugesFailed(false); setTries((n) => n + 1) }

  const locate = () => {
    if (!navigator.geolocation) return setMessage('Your browser does not share location.')
    setLocating(true)
    setMessage('')
    navigator.geolocation.getCurrentPosition(
      (pos) => { setMe((old) => ({ lat: pos.coords.latitude, lng: pos.coords.longitude, accuracy: pos.coords.accuracy, fix: (old?.fix ?? 0) + 1 })); setLocating(false) },
      (e) => { setMessage(e.code === 1 ? 'Location permission was denied.' : `Couldn't get your location (${e.message}).`); setLocating(false) },
      { timeout: 15000, maximumAge: 60000 },
    )
  }

  const home = station?.lat != null ? { lat: station.lat, lng: station.lng } : null
  return (
    <section className="panel map-tab">
      <div className="panel-head">
        <h2>Tide gauges now</h2>
        <Explain id="map" />
      </div>
      <div className="map-tools">
        <div className="seg small" role="radiogroup" aria-label="Label the gauges with">
          {[['height', 'wave', 'Height'], ['wind', 'wind', 'Wind']].map(([v, icon, text]) => (
            <button key={v} type="button" role="radio" aria-checked={show === v} className={show === v ? 'on' : ''} onClick={() => setShow(v)}><Icon name={icon} /> {text}</button>
          ))}
        </div>
        <button type="button" role="switch" className="switch" aria-checked={liveOnly && !gaugesFailed} disabled={gaugesFailed} onClick={() => setLiveOnly(!liveOnly)}>
          Gauges only <i aria-hidden="true" />
        </button>
      </div>
      {message && <p className="hint">{message}</p>}
      {mapFailed && (
        <p className="error" role="alert">
          Couldn’t load the map. <button type="button" className="link" onClick={() => location.reload()}>Try again</button>
        </p>
      )}
      {!mapFailed && (listFailed || gaugesFailed) && (
        <p className="error" role="alert">
          {listFailed ? 'Couldn’t load the list of stations.' : 'Couldn’t find out which stations have a tide gauge, so all of them are shown.'}{' '}
          <button type="button" className="link" onClick={retry}>Try again</button>
        </p>
      )}
      {!mapFailed && !listFailed && (!stations || !StationMap) && <p className="hint">Loading the map…</p>}
      {stations && StationMap && (
        <StationMap tall show={show} stations={stations} liveIds={liveIds} liveOnly={liveOnly && !gaugesFailed} gaugesFailed={gaugesFailed} center={me ?? home} me={me} currentId={station?.id} onLocate={locate} locating={locating} onPick={onPick} isFavorite={isFavorite} onToggleFavorite={onToggleFavorite} />
      )}
    </section>
  )
}
