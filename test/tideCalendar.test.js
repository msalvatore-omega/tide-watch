import { describe, it, expect, beforeAll, afterAll, vi } from 'vitest'
import { baltimoreEvents, NOW, BALTIMORE } from './helpers.js'
import { tidesToICS, icsFold, icsText } from '../src/tideCalendar.js'

let events
beforeAll(async () => { events = await baltimoreEvents() })
afterAll(() => vi.unstubAllGlobals())

const station = { ...BALTIMORE, name: 'Baltimore', state: 'MD' }
const unfold = (text) => text.replace(/\r\n /g, '')
const vevents = (text) => unfold(text).split('BEGIN:VEVENT').slice(1)
const field = (ev, name) => ev.split('\r\n').find((l) => l.startsWith(`${name}:`))?.slice(name.length + 1)

describe('tide calendar file', () => {
  it('is a well-formed calendar: CRLF lines, none over 75 octets, named for the station', () => {
    const { text, count } = tidesToICS({ events, station, now: NOW, days: 7 })
    expect(count).toBeGreaterThan(20) // about four tides a day
    expect(text.startsWith('BEGIN:VCALENDAR\r\n')).toBe(true)
    expect(text.endsWith('END:VCALENDAR\r\n')).toBe(true)
    expect(text).not.toMatch(/[^\r]\n/) // every line break is CRLF
    const enc = new TextEncoder()
    for (const line of text.split('\r\n')) expect(enc.encode(line).length).toBeLessThanOrEqual(75)
    expect(unfold(text)).toContain('X-WR-CALNAME:Tides · Baltimore\\, MD')
    expect(text.match(/BEGIN:VEVENT/g)).toHaveLength(count)
  })

  it('has only the tides asked for, from now to the days chosen', () => {
    const all = tidesToICS({ events, station, now: NOW, days: 7 })
    const lows = tidesToICS({ events, station, now: NOW, days: 7, high: false })
    const twoWeeks = tidesToICS({ events, station, now: NOW, days: 14 })
    expect(lows.count).toBeGreaterThan(0)
    expect(lows.count).toBeLessThan(all.count)
    for (const ev of vevents(lows.text)) expect(field(ev, 'SUMMARY')).toMatch(/^▼ Low water/)
    expect(twoWeeks.count).toBeGreaterThan(all.count)
    const starts = vevents(all.text).map((ev) => field(ev, 'DTSTART'))
    expect(starts[0] > '20261125T200000Z').toBe(true) // nothing before now
  })

  it('gives each tide its height, daylight, sun, moon and the sea temperature', () => {
    const { text } = tidesToICS({ events, station, now: NOW, days: 2, waterTemp: { f: 61.3 }, url: 'https://example.test/?station=8574680' })
    const [ev] = vevents(text)
    const first = events.find((e) => e.time > NOW)
    expect(field(ev, 'SUMMARY')).toContain(`${first.type === 'H' ? 'High' : 'Low'} water ${first.height.toFixed(1)} ft`)
    expect(field(ev, 'DTSTART')).toBe(first.time.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, ''))
    const desc = field(ev, 'DESCRIPTION')
    expect(desc).toMatch(/In daylight\.|After dark\./)
    expect(desc).toMatch(/Sunrise \d/)
    expect(desc).toMatch(/Moon: /)
    expect(desc).toContain('Sea temperature 61°F at the gauge')
    expect(desc).toContain('Not for navigation')
    expect(field(ev, 'LOCATION')).toBe('Baltimore\\, MD')
    expect(field(ev, 'TRANSP')).toBe('TRANSPARENT')
    expect(field(ev, 'URL')).toBe('https://example.test/?station=8574680')
  })

  it('keeps the same id for the same tide, so downloading again replaces rather than doubles', () => {
    const a = tidesToICS({ events, station, now: NOW, days: 3 })
    const b = tidesToICS({ events, station, now: new Date(NOW.getTime() + 60e3), days: 3 })
    expect(vevents(a.text).map((ev) => field(ev, 'UID'))).toEqual(vevents(b.text).map((ev) => field(ev, 'UID')))
  })

  it('asks calendar apps to check a published feed for updates, and a download not to', () => {
    expect(tidesToICS({ events, station, now: NOW, days: 2 }).text).not.toContain('REFRESH-INTERVAL')
    const feed = unfold(tidesToICS({ events, station, now: NOW, days: 30, refreshHours: 12 }).text)
    expect(feed).toContain('REFRESH-INTERVAL;VALUE=DURATION:PT12H')
    expect(feed).toContain('X-PUBLISHED-TTL:PT12H')
    expect(feed).toContain('Updated every day by Tidely')
  })

  it('adds a reminder only when asked', () => {
    expect(tidesToICS({ events, station, now: NOW, days: 2 }).text).not.toContain('VALARM')
    const { text, count } = tidesToICS({ events, station, now: NOW, days: 2, reminderMinutes: 60 })
    expect(text.match(/TRIGGER:-PT60M/g)).toHaveLength(count)
  })

  it('flags a negative low tide and a flood-stage high water', () => {
    const t0 = new Date('2026-12-04T09:00:00Z')
    const evs = [
      { type: 'H', height: 1.2, time: new Date(t0.getTime() - 6 * 3600e3), local: '2026-12-04 03:00' },
      { type: 'L', height: -0.3, time: t0, local: '2026-12-04 04:00' },
      { type: 'H', height: 3.6, time: new Date(t0.getTime() + 6 * 3600e3), local: '2026-12-04 10:00' },
    ]
    const flood = { minor: 3.4, moderate: 4.4, major: 5.4 }
    const { text } = tidesToICS({ events: evs, station, now: new Date(t0.getTime() - 3600e3), days: 2, flood, largeRange: 3 })
    const [lw, hw] = vevents(text)
    expect(field(lw, 'SUMMARY')).toBe('▼ Low water -0.3 ft (below datum)')
    expect(field(lw, 'DESCRIPTION')).toContain('A negative low tide')
    expect(field(hw, 'SUMMARY')).toBe('▲ High water 3.6 ft · minor flood stage')
    expect(field(hw, 'DESCRIPTION')).toContain('Rise of 3.9 ft from the low water before: a larger range than usual here.')
  })
})

describe('calendar text helpers', () => {
  it('escapes commas, semicolons, backslashes and line breaks', () => {
    expect(icsText('a, b; c\\d\ne')).toBe('a\\, b\\; c\\\\d\\ne')
  })
  it('folds long lines without splitting a character', () => {
    const line = `DESCRIPTION:${'▲ ▼ · °F '.repeat(20)}`
    const folded = icsFold(line)
    const enc = new TextEncoder()
    for (const part of folded.split('\r\n')) expect(enc.encode(part).length).toBeLessThanOrEqual(75)
    expect(folded.replace(/\r\n /g, '')).toBe(line)
  })
})
