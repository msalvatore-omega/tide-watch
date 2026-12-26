import { describe, it, expect, afterEach, vi } from 'vitest'
import { lookAt, clampLook, lookText, lookKey, LOOK_SNAP } from '../src/components/LookCard.jsx'
import { setMetric } from '../src/tides.js'
import { joinPast } from '../src/live.js'

const T = Date.parse('2026-12-25T13:00:00Z')
const at = (min, height) => ({ time: new Date(T + min * 60e3), height })
const observed = [at(0, 1.0), at(6, 1.2), at(12, 1.4)]
const predicted = [at(0, 0.5), at(6, 0.6), at(12, 0.7), at(18, 0.8)]
const events = [{ type: 'L', ...at(-180, 0) }, { type: 'H', ...at(180, 2) }]

afterEach(() => setMetric(false))

describe('look back', () => {
  it('compares the gauge with the prediction at that moment', () => {
    const l = lookAt(T + 6 * 60e3, { observed, predicted, events })
    expect(l.obs).toBe(1.2)
    expect(l.pred).toBe(0.6)
    expect(l.diff).toBeCloseTo(0.6, 9)
    expect(lookText(l, 'Fri 08:06')).toBe('Fri 08:06: observed 1.2 ft, predicted 0.6 ft, 0.6 ft above predicted')
  })
  it('gives the prediction alone where the gauge has no reading, or there is no gauge', () => {
    const gap = lookAt(T + 18 * 60e3, { observed, predicted, events })
    expect(gap).toMatchObject({ obs: null, pred: 0.8, diff: null })
    expect(lookText(gap, 'Fri 08:18')).toBe('Fri 08:18: no gauge reading, predicted 0.8 ft')
    // beyond the 6-minute forecast: worked out between low and high water
    expect(lookAt(T, { observed: null, predicted: null, events }).pred).toBeCloseTo(1, 9)
  })
  it('moves in 6-minute steps, stops at the first reading, and lets go at now', () => {
    const now = T + 60 * 60e3
    expect(clampLook(T + 7 * 60e3, T, now)).toBe(T + LOOK_SNAP)
    expect(clampLook(T - 5 * 3600e3, T, now)).toBe(T)
    expect(clampLook(now + 3600e3, T, now)).toBeNull()
    expect(clampLook(now - 60e3, T, now)).toBeNull()
  })
  it('keys: 6 minutes, an hour with Shift, all the way back, and back to now', () => {
    expect(lookKey({ key: 'ArrowLeft' })).toBe(-6)
    expect(lookKey({ key: 'ArrowRight', shiftKey: true })).toBe(60)
    expect(lookKey({ key: 'Home' })).toBe(-Infinity)
    expect(lookKey({ key: 'Escape' })).toBe('now')
    expect(lookKey({ key: 'a' })).toBeNull()
  })
})

describe('yesterday on the Week page', () => {
  it('puts older readings in front without repeating any', () => {
    const older = [at(-12, 0.8), at(-6, 0.9), at(0, 9), at(6, 9)]
    expect(joinPast(older, observed)).toEqual([at(-12, 0.8), at(-6, 0.9), ...observed])
    expect(joinPast(undefined, observed)).toBe(observed)
    expect(joinPast(older, [])).toBe(older)
  })
  it('asks NOAA far enough back to reach yesterday\'s midnight', async () => {
    const urls = []
    vi.stubGlobal('fetch', vi.fn(async (u) => {
      urls.push(decodeURIComponent(u))
      const rows = [{ t: '2026-12-24 00:00', v: '1.0', type: 'H' }, { t: '2026-12-24 06:00', v: '0.0', type: 'L' }]
      return { status: 200, json: async () => ({ predictions: rows, data: rows }) }
    }))
    vi.useFakeTimers({ now: Date.parse('2026-12-26T04:59:00Z') }) // 23:59 on Christmas Day in Baltimore
    try {
      const { fetchYesterday } = await import('../src/noaa.js')
      await fetchYesterday('8574680')
    } finally {
      vi.useRealTimers()
      vi.unstubAllGlobals()
    }
    const yesterdayMidnight = Date.parse('2026-12-24T05:00:00Z')
    const begins = (re) => urls.filter((u) => re.test(u)).map((u) => {
      const [, d, hm] = u.match(/begin_date=(\d{8})(?: (\d\d:\d\d))?/)
      return Date.parse(`${d.slice(0, 4)}-${d.slice(4, 6)}-${d.slice(6)}T${hm ?? '00:00'}:00Z`)
    })
    expect(begins(/water_level/)).toHaveLength(1)
    for (const b of begins(/water_level|product=predictions/)) expect(b).toBeLessThan(yesterdayMidnight)
    // a tide before midnight is needed to draw the curve from midnight on
    for (const b of begins(/interval=hilo/)) expect(b).toBeLessThan(yesterdayMidnight - 7 * 3600e3)
  })
})
