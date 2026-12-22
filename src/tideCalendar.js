// Calendar files (.ics) for Outlook, Apple Calendar and Google Calendar: the coming high
// and low waters for a station, each with its height and the day's details. The file is
// a copy made now; it does not update itself, so people download it again for later dates.
import { offsetAt, formatAtStation, ft, tempText } from './tides.js'
import { sunTimes, isNight, moonPhase } from './astro.js'
import { floodStage } from './history.js'

const DAY = 86400e3
const EVENT_MINUTES = 15 // a tide is a moment; a short event shows clearly in day and week views

/** Text value escaping (RFC 5545 3.3.11): backslash, semicolon, comma and line breaks. */
export const icsText = (s) => String(s).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n')

/** UTC date-time, e.g. 20261220T142100Z. */
export const icsTime = (d) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '')

/** Fold a content line longer than 75 octets (RFC 5545 3.1), never splitting a character. */
export function icsFold(line) {
  const enc = new TextEncoder()
  if (enc.encode(line).length <= 75) return line
  const parts = []
  let cur = ''
  let size = 0
  for (const ch of line) {
    const n = enc.encode(ch).length
    // A continuation line starts with a space, which counts toward its 75.
    if (size + n > (parts.length ? 74 : 75)) { parts.push(cur); cur = ''; size = 0 }
    cur += ch
    size += n
  }
  parts.push(cur)
  return parts.join('\r\n ')
}

/** Lines → a calendar file: folded, CRLF line ends, ending in CRLF. */
export const icsFile = (lines) => `${lines.map(icsFold).join('\r\n')}\r\n`

/**
 * The high and low waters from `now` to `days` ahead as a calendar file.
 *   station: { id, name, state?, lat?, lng? }
 *   high, low: which tides to include
 *   reminderMinutes: a reminder that long before each tide, or null for none
 *   waterTemp: { f, time } from the gauge, stated in each event as a reading taken now
 *   waterTempFrom: where that reading comes from, when not the station itself
 *   flood: the station's flood levels, if known; largeRange: the size (ft) counted as large
 *   url: link back to the live tide for this station
 *   refreshHours: for a published feed, how often calendar apps should check for updates
 * Returns { text, count }.
 */
export function tidesToICS({ events, station, now = new Date(), days = 14, high = true, low = true, reminderMinutes = null, waterTemp = null, waterTempFrom = null, flood = null, largeRange = null, url = null, refreshHours = null }) {
  const name = `${station.name}${station.state ? `, ${station.state}` : ''}`
  const end = now.getTime() + days * DAY
  const hasSky = station.lat != null && station.lng != null
  const list = events.filter((e) => e.time > now && e.time.getTime() <= end && (e.type === 'H' ? high : low))
  const nowOffset = offsetAt(events, now)
  const made = `${formatAtStation(now, nowOffset, { weekday: 'short', day: 'numeric', month: 'short' })} ${formatAtStation(now, nowOffset)}`
  const sea = waterTemp
    ? `Sea temperature ${tempText(waterTemp.f)} at the gauge${waterTempFrom ? ` (${waterTempFrom})` : ''} when this calendar was made, ${made}. It is a reading, not a forecast.`
    : null

  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Tidely//Tide Calendar//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    `X-WR-CALNAME:${icsText(`Tides · ${name}`)}`,
    `NAME:${icsText(`Tides · ${name}`)}`,
    `X-WR-CALDESC:${icsText(`High and low water at ${name}, from NOAA predictions. ${refreshHours ? `Updated every day by Tidely; this copy made ${made}.` : `Made by Tidely on ${made}.`}`)}`,
    ...(refreshHours ? [`REFRESH-INTERVAL;VALUE=DURATION:PT${refreshHours}H`, `X-PUBLISHED-TTL:PT${refreshHours}H`] : []),
  ]
  for (const e of list) {
    const i = events.indexOf(e)
    const prev = i > 0 ? events[i - 1] : null
    const off = offsetAt(events, e.time)
    const isHigh = e.type === 'H'
    const word = isHigh ? 'High water' : 'Low water'
    const negative = !isHigh && e.height < 0
    const stage = floodStage(e.height, flood)
    const range = prev ? Math.abs(e.height - prev.height) : null
    const large = range != null && largeRange != null && range >= largeRange
    const sun = hasSky ? sunTimes(e.time, station.lat, station.lng, off) : null
    const night = hasSky ? isNight(e.time, station.lat, station.lng, off) : null
    const moon = moonPhase(e.time)

    const summary = `${isHigh ? '▲' : '▼'} ${word} ${ft(e.height)}${negative ? ' (below datum)' : ''}${stage ? ` · ${stage} flood stage` : ''}`
    const description = [
      `${word} at ${name}: ${ft(e.height)} at ${formatAtStation(e.time, off)}, station time.`,
      negative ? 'A negative low tide: below chart datum, so more shore and flats are uncovered than at an ordinary low water.' : null,
      stage ? `Reaches ${stage} flood stage (${ft(flood[stage])}).` : null,
      range != null ? `${isHigh ? 'Rise' : 'Fall'} of ${ft(range)} from the ${prev.type === 'H' ? 'high' : 'low'} water before${large ? ': a larger range than usual here' : ''}.` : null,
      night == null ? null : night ? 'After dark.' : 'In daylight.',
      sun?.sunrise && sun?.sunset ? `Sunrise ${formatAtStation(sun.sunrise, off)}, sunset ${formatAtStation(sun.sunset, off)}.` : null,
      `Moon: ${moon.name.toLowerCase()}${moon.tides ? `, ${moon.tides === 'spring' ? 'spring tides' : 'neap tides'}` : ''}.`,
      sea,
      'Heights are above chart datum (MLLW), predicted by NOAA. Not for navigation.',
      url ? `Live tide: ${url}` : null,
    ].filter(Boolean).join('\n')

    lines.push(
      'BEGIN:VEVENT',
      // The same tide keeps the same id, so downloading again updates rather than duplicates.
      `UID:tide-${station.id}-${icsTime(e.time)}-${e.type}@tidely`,
      `DTSTAMP:${icsTime(now)}`,
      `DTSTART:${icsTime(e.time)}`,
      `DTEND:${icsTime(new Date(e.time.getTime() + EVENT_MINUTES * 60e3))}`,
      `SUMMARY:${icsText(summary)}`,
      `LOCATION:${icsText(name)}`,
      ...(hasSky ? [`GEO:${station.lat.toFixed(4)};${station.lng.toFixed(4)}`] : []),
      `DESCRIPTION:${icsText(description)}`,
      ...(url ? [`URL:${url}`] : []),
      'CATEGORIES:Tides',
      'TRANSP:TRANSPARENT', // shows as free time, not busy
      ...(reminderMinutes
        ? ['BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${icsText(summary)}`, `TRIGGER:-PT${reminderMinutes}M`, 'END:VALARM']
        : []),
      'END:VEVENT',
    )
  }
  lines.push('END:VCALENDAR')
  return { text: icsFile(lines), count: list.length }
}

/** Offer a calendar file as a download (opens in the calendar app on phones). */
export function downloadICS(text, filename) {
  const blob = new Blob([text], { type: 'text/calendar;charset=utf-8' })
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = filename
  document.body.append(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}
