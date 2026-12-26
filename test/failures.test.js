// When a source fails: nothing may look like good news, and what is already known is kept.
import { describe, it, expect, afterEach, beforeEach, vi } from 'vitest'
import { readFileSync } from 'node:fs'
import vm from 'node:vm'
import { seriesAt, gaugeRuns, runsPath, clearLabel, GAUGE_GAP_MS } from '../src/tides.js'
import { lookAt } from '../src/components/LookCard.jsx'

const json = (body, status = 200) => ({ ok: status < 400, status, json: async () => body })
const down = () => ({ ok: false, status: 503, json: async () => { throw new Error('not JSON') } })
const noData = () => json({ error: { message: 'No data was found.' } })
let answer
beforeEach(() => {
  vi.resetModules()
  vi.stubGlobal('fetch', vi.fn(async (u) => answer(new URL(u))))
})
afterEach(() => vi.unstubAllGlobals())

describe('gaps in the gauge readings', () => {
  const T = Date.parse('2026-12-26T00:00:00Z')
  const at = (min, height) => ({ time: new Date(T + min * 60e3), height })
  const observed = [at(0, 1), at(6, 1.1), at(294, 3), at(300, 3.1), at(400, 4)]
  it('gives no observed height for a moment the gauge missed', () => {
    const look = (min) => lookAt(T + min * 60e3, { observed, predicted: null, events: [{ type: 'L', ...at(-60, 0) }, { type: 'H', ...at(600, 5) }] })
    expect(look(150).obs).toBeNull()
    expect(look(150).diff).toBeNull()
    expect(look(3).obs).toBeCloseTo(1.05, 9)
    expect(seriesAt(observed, T + 150 * 60e3)).toBeGreaterThan(1) // (predictions have no such limit)
  })
  it('bridges two missed reports, not more', () => {
    const near = [at(0, 1), { time: new Date(T + GAUGE_GAP_MS), height: 2 }]
    expect(seriesAt(near, T + 6 * 60e3, GAUGE_GAP_MS)).toBeCloseTo(1.333, 3)
    expect(seriesAt([at(0, 1), at(24, 2)], T + 6 * 60e3, GAUGE_GAP_MS)).toBeNull()
  })
  it('draws the line in pieces, with a dot for a lone reading', () => {
    const runs = gaugeRuns(observed, T + 60e3)
    expect(runs.map((r) => r.length)).toEqual([1, 2, 1])
    expect(runsPath(runs, (t) => (t - T) / 60e3, (h) => h)).toBe('M6.0 1.1 h0.01 M294.0 3.0 L300.0 3.1 M400.0 4.0 h0.01')
    expect(gaugeRuns(null)).toEqual([])
  })
})

describe('labels on the graph', () => {
  const same = (v) => v
  const box = { cx: 50, half: 10, top: 20, bottom: 40 }
  it('stay put when the line is clear of them', () => {
    expect(clearLabel([], same, same, { ...box, up: true })).toBe(0)
    expect(clearLabel([[[50, 60], [55, 61]]], same, same, { ...box, up: true })).toBe(0)
    expect(clearLabel([[[70, 30]]], same, same, { ...box, up: true })).toBe(0) // off to one side
  })
  it('move just past a line that crosses them, up or down', () => {
    const runs = [[[45, 35], [50, 30]], [[55, 33]]]
    expect(box.bottom + clearLabel(runs, same, same, { ...box, up: true })).toBe(26)
    expect(box.top + clearLabel(runs, same, same, { ...box, up: false })).toBe(39)
  })
})

describe('wind at a gauge, for the map', () => {
  const at = (ago) => new Date(Date.now() - ago * 60e3).toISOString().slice(0, 16).replace('T', ' ')
  it('gives a fresh reading, and none for an old one or a gauge without', async () => {
    const { fetchWindNow } = await import('../src/noaa.js')
    answer = () => json({ data: [{ t: at(6), s: '12.4', g: '', d: '225', dr: 'SW' }] })
    expect(await fetchWindNow('1')).toEqual({ knots: 12.4, gust: null, dir: 'SW', deg: 225 })
    answer = () => json({ data: [{ t: at(90), s: '12.4', g: '15', d: '225', dr: 'SW' }] })
    expect(await fetchWindNow('2')).toBeNull()
    answer = noData
    expect(await fetchWindNow('3')).toBeNull()
  })
  it('a failed request is not "no wind"', async () => {
    const { fetchWindNow } = await import('../src/noaa.js')
    answer = down
    await expect(fetchWindNow('1')).rejects.toThrow()
  })
})

describe('weather at the gauge', () => {
  const NOW = '2026-12-26 12:00'
  const good = (u) => (u.searchParams.get('product') === 'wind' ? json({ data: [{ t: NOW, s: '8', g: '11', d: '225', dr: 'SW' }] })
    : u.searchParams.get('product') === 'air_temperature' ? json({ data: [{ t: NOW, v: '44' }] }) : noData())
  it('keeps the last reading when a refresh fails', async () => {
    const { fetchConditions } = await import('../src/noaa.js')
    answer = good
    const first = await fetchConditions('1')
    expect(first).toMatchObject({ wind: { knots: 8 }, airTemp: { f: 44 }, waterTemp: null, pressure: null })
    answer = down
    expect(await fetchConditions('1')).toEqual(first)
    expect(await fetchConditions('1')).toEqual(first)
  })
  it('drops a sensor NOAA says has nothing, and fails outright when nothing was ever had', async () => {
    const { fetchConditions } = await import('../src/noaa.js')
    answer = good
    await fetchConditions('1')
    answer = noData
    expect(await fetchConditions('1')).toEqual({ wind: null, waterTemp: null, airTemp: null, pressure: null })
    answer = down
    await expect(fetchConditions('2')).rejects.toThrow()
  })
})

describe('flood stages', () => {
  const datums = { datums: [{ name: 'MLLW', value: 4 }] }
  const good = () => json({ stations: [{ floodlevels: { nos_minor: 7.5 }, datums }] })
  it('a failed request is a failure, not "this station has none"', async () => {
    const { fetchFloodLevels } = await import('../src/noaa.js')
    answer = down
    await expect(fetchFloodLevels('1')).rejects.toThrow()
    answer = good // asked again, it is not stuck on the failure
    expect(await fetchFloodLevels('1')).toEqual({ minor: 3.5, moderate: null, major: null })
    answer = () => json({ stations: [{ floodlevels: null, datums }] }) // as NOAA answers for Havre de Grace
    expect(await fetchFloodLevels('2')).toBeNull()
    answer = () => json({ stations: [{ floodlevels: { nos_minor: null, nws_minor: null }, datums }] })
    expect(await fetchFloodLevels('3')).toBeNull()
    answer = () => json({ stations: [{ floodlevels: { nos_minor: 7.5 } }] }) // no datum to measure from
    expect(await fetchFloodLevels('4')).toBeNull()
  })
  it('uses the copy on the device when NOAA is down', async () => {
    const kept = new Map()
    vi.stubGlobal('localStorage', { getItem: (k) => kept.get(k) ?? null, setItem: (k, v) => kept.set(k, v) })
    answer = good
    await (await import('../src/noaa.js')).fetchFloodLevels('1')
    vi.resetModules()
    answer = down
    expect(await (await import('../src/noaa.js')).fetchFloodLevels('1')).toMatchObject({ minor: 3.5 })
  })
  it('the quick answer says they could not be loaded', async () => {
    const { PRESETS } = await import('../src/briefing.js')
    const now = new Date('2026-12-26T12:00:00Z')
    const events = [{ type: 'H', time: new Date('2026-12-26T18:00:00Z'), local: '2026-12-26 13:00', height: 2 }]
    const ask = (more) => PRESETS.find((p) => p.id === 'flood-week').answer({ now, events, flood: null, live: null, ...more })
    expect(ask({ floodFailed: true })).toMatch(/couldn't be loaded/)
    expect(ask({ floodFailed: false })).toMatch(/publishes no flood stages/)
  })
})

describe('marine warnings', () => {
  const gale = { properties: { id: 'gale', event: 'Gale Warning', status: 'Actual' } }
  const flood = { properties: { id: 'flood', event: 'Coastal Flood Advisory', status: 'Actual' } }
  const parts = (u) => (u.pathname === '/zones' ? 'zone' : u.searchParams.has('zone') ? 'water' : u.searchParams.has('point') ? 'shore' : 'forecast')
  const good = { zone: json({ features: [{ properties: { id: 'ANZ538', name: 'Patapsco' } }] }), water: json({ features: [gale] }), shore: json({ features: [flood] }), forecast: json({ properties: { periods: [{ name: 'Today', detailedForecast: 'SW 10 kt' }] } }) }
  const but = (broken) => { answer = (u) => ({ ...good, ...broken })[parts(u)] }
  const ids = (m) => m.alerts.map((f) => f.properties.id).sort()
  it('a complete check says so', async () => {
    const { fetchMarine } = await import('../src/nws.js')
    but({})
    const m = await fetchMarine(39, -76)
    expect(m).toMatchObject({ unchecked: false, forecast: [{ name: 'Today', text: 'SW 10 kt' }] })
    expect(ids(m)).toEqual(['flood', 'gale'])
    expect(m.fetchedAt).toBeInstanceOf(Date)
  })
  it.each(['zone', 'water', 'shore'])('flags the check when the %s request fails, and keeps earlier warnings', async (part) => {
    const { fetchMarine } = await import('../src/nws.js')
    but({ [part]: down() })
    const alone = await fetchMarine(39, -76)
    expect(alone.unchecked).toBe(true)
    expect(alone.fetchedAt).toBeNull()
    const before = { zone: { id: 'ANZ538', name: 'Patapsco' }, alerts: [gale, flood], forecast: [], fetchedAt: new Date(5) }
    const after = await fetchMarine(39, -76, before)
    expect(after.unchecked).toBe(true)
    expect(ids(after)).toEqual(['flood', 'gale'])
    expect(after.fetchedAt).toEqual(new Date(5))
  })
  it('nothing answering at all is flagged, never thrown', async () => {
    const { fetchMarine } = await import('../src/nws.js')
    vi.stubGlobal('fetch', async () => { throw new TypeError('Failed to fetch') })
    expect(await fetchMarine(39, -76)).toMatchObject({ unchecked: true, alerts: [], forecast: [] })
  })
  it('a place the service does not cover has no warnings, which is not a failure', async () => {
    const { fetchMarine } = await import('../src/nws.js')
    but({ zone: json({ features: [] }), shore: json({ title: 'Invalid Parameter' }, 400) })
    expect(await fetchMarine(22.3, 114.2)).toMatchObject({ unchecked: false, alerts: [], zone: null })
  })
})

describe('predictions kept ahead', () => {
  it('asks for enough to have 30 whole days left a day later', async () => {
    const { fetchHiLo } = await import('../src/noaa.js')
    let url
    answer = (u) => { url = u; return json({ predictions: [{ t: '2026-12-26 06:00', v: '1', type: 'H' }] }) }
    await fetchHiLo('1')
    const d = url.searchParams.get('begin_date')
    const end = Date.parse(`${d.slice(0, 4)}-${d.slice(4, 6)}-${d.slice(6)}T00:00:00Z`) + Number(url.searchParams.get('range')) * 3600e3
    expect((end - Date.now()) / 86400e3).toBeGreaterThan(31.9)
  })
})

describe('service worker', () => {
  const KEY = 'https://api.tidesandcurrents.noaa.gov/api/prod/datagetter?product=wind&station=1'
  const run = async (status, saved, url = KEY) => {
    const on = {}
    const store = new Map(saved ? [[url, saved]] : [])
    const cache = { match: async (k) => store.get(k), put: async (k, v) => store.set(k, v), keys: async () => [...store.keys()], delete: async (k) => store.delete(k) }
    const self = { addEventListener: (n, f) => { on[n] = f }, registration: { scope: 'https://example.com/tidely/' }, location: { origin: 'https://example.com' } }
    const res = { ok: status < 400, status, clone: () => res }
    vm.runInNewContext(readFileSync(new URL('../public/sw.js', import.meta.url), 'utf8'), { self, caches: { open: async () => cache }, fetch: async () => res, URL, URLSearchParams, Set, Promise, setTimeout, clearTimeout })
    let out
    on.fetch({ request: { method: 'GET', url, mode: 'cors' }, respondWith: (p) => { out = p }, waitUntil: () => {} })
    return { got: await out, res }
  }
  it.each([KEY, 'https://example.com/tidely/icon-192.png'])('gives the saved copy when the server is in trouble (%s)', async (url) => {
    const saved = { saved: true }
    expect((await run(503, saved, url)).got).toBe(saved)
    const bare = await run(503, null, url)
    expect(bare.got).toBe(bare.res)
  })
  it('passes on "no such data", saved copy or not', async () => {
    const r = await run(400, { saved: true })
    expect(r.got).toBe(r.res)
  })
})
