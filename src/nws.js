// National Weather Service: marine warnings in force and the marine forecast for the
// waters around a station. Free, no key (https://www.weather.gov/documentation/services-web-api).
// Never cached for offline use: an old warning must not be shown as current.

const API = 'https://api.weather.gov'

async function getJson(url) {
  const res = await fetch(url, { headers: { Accept: 'application/geo+json' } })
  if (!res.ok) {
    const err = new Error(`National Weather Service returned ${res.status}`)
    err.status = res.status
    throw err
  }
  return res.json()
}

const zoneMemo = new Map()
/** The coastal / marine forecast zone containing a point, or null inland or outside the US. */
export function marineZone(lat, lng) {
  const key = `${lat.toFixed(3)},${lng.toFixed(3)}`
  if (!zoneMemo.has(key)) {
    zoneMemo.set(key, getJson(`${API}/zones?type=coastal&point=${key}`)
      .then((j) => {
        const p = j.features?.[0]?.properties
        return p ? { id: p.id, name: p.name } : null
      })
      .catch((e) => { zoneMemo.delete(key); throw e }))
  }
  return zoneMemo.get(key)
}

const SEVERITY = { Extreme: 4, Severe: 3, Moderate: 2, Minor: 1 }

const validDate = (v) => { const d = v ? new Date(v) : null; return d && !Number.isNaN(d.getTime()) ? d : null }

/** Keep warnings still in force at `now`, most severe first, one per event name. */
export function currentAlerts(features, now) {
  const seen = new Set()
  return (features ?? [])
    .map((f) => f.properties)
    .filter((p) => p && p.status === 'Actual' && p.messageType !== 'Cancel')
    .map((p) => ({
      id: p.id,
      event: p.event,
      severity: p.severity,
      rank: SEVERITY[p.severity] ?? 0,
      onset: p.onset ? new Date(p.onset) : null,
      ends: validDate(p.ends ?? p.expires), // null when NWS gives no end: in force until replaced or cancelled
      headline: p.headline ?? '',
      description: p.description ?? '',
      instruction: p.instruction ?? '',
      area: p.areaDesc ?? '',
    }))
    .filter((a) => a.ends == null || a.ends > now)
    .sort((a, b) => b.rank - a.rank || (a.onset ?? 0) - (b.onset ?? 0))
    .filter((a) => (seen.has(a.event) ? false : seen.add(a.event)))
}

// Places the service doesn't cover are answered with 400 or 404: no warnings to be had
// there, as opposed to a check that failed.
const notCovered = (e) => { if (e.status === 400 || e.status === 404) return null; throw e }

/**
 * { zone, alerts (raw features), forecast: [{ name, text }], updated, fetchedAt, unchecked }
 * for a point. A failed check must never look like "no warnings": `unchecked` is true when
 * any part of it failed, the warnings from `previous` (the last result for this point) are
 * then kept alongside any new ones, and `fetchedAt` stays at the last complete check (null
 * if there has been none). Never throws.
 */
export async function fetchMarine(lat, lng, previous = null) {
  const point = `${lat.toFixed(3)},${lng.toFixed(3)}`
  const [zoned] = await Promise.allSettled([marineZone(lat, lng).catch(notCovered)])
  const zone = zoned.status === 'fulfilled' ? zoned.value : previous?.zone ?? null
  // Warnings for the water (the marine zone) and for the shore at the station itself
  // (coastal flood advisories are issued for the land).
  const [water, shore, forecast] = await Promise.allSettled([
    zone ? getJson(`${API}/alerts/active?zone=${zone.id}`).catch(notCovered) : Promise.resolve(null),
    getJson(`${API}/alerts/active?point=${point}`).catch(notCovered),
    zone ? getJson(`${API}/zones/forecast/${zone.id}/forecast`).catch(notCovered) : Promise.resolve(null),
  ])
  const unchecked = [zoned, water, shore].some((r) => r.status === 'rejected')
  const byId = new Map()
  const add = (features) => { for (const f of features ?? []) byId.set(f.properties?.id, f) }
  if (unchecked) add(previous?.alerts)
  for (const r of [water, shore]) if (r.status === 'fulfilled') add(r.value?.features)
  const fc = forecast.status === 'fulfilled' ? forecast.value?.properties : null
  const keepForecast = forecast.status === 'rejected' || (unchecked && !zone)
  return {
    zone,
    alerts: [...byId.values()],
    forecast: keepForecast ? previous?.forecast ?? [] : (fc?.periods ?? []).map((p) => ({ name: p.name, text: p.detailedForecast })),
    updated: keepForecast ? previous?.updated ?? null : fc?.updated ? new Date(fc.updated) : null,
    fetchedAt: unchecked ? previous?.fetchedAt ?? null : new Date(),
    unchecked,
  }
}
