// "Add tides to your calendar": a calendar file of the coming high and low waters,
// for Outlook, Apple Calendar or Google Calendar. Shown on the Week page.
import { useState } from 'react'
import Icon from './Icon.jsx'
import { tidesToICS, downloadICS } from '../tideCalendar.js'
import { CALENDAR_FEEDS, FEED_DAYS, feedPath } from '../calendarFeeds.js'

const DAY_CHOICES = [7, 14, 30]
const REMINDERS = [[0, 'No reminder'], [30, '30 min before'], [60, '1 hour before'], [120, '2 hours before']]

export default function CalendarExport({ events, now, station, flood, largeRange, waterTemp, waterTempFrom, onClose }) {
  const [days, setDays] = useState(14)
  const [high, setHigh] = useState(true)
  const [low, setLow] = useState(true)
  const [reminder, setReminder] = useState(0)
  const [done, setDone] = useState('')
  const [copied, setCopied] = useState(false)

  const name = `${station.name}${station.state ? `, ${station.state}` : ''}`
  const url = `${location.origin}${location.pathname}?station=${station.id}`
  const make = () => tidesToICS({ events, station, now, days, high, low, reminderMinutes: reminder || null, waterTemp, waterTempFrom, flood, largeRange, url })
  const { count } = make()

  // A station on the published list has a calendar that updates itself: subscribe to it.
  const feed = CALENDAR_FEEDS.includes(station.id) ? new URL(feedPath(station.id), `${location.origin}${location.pathname}`).href : null
  const webcal = feed?.replace(/^https?:/, 'webcal:')
  const calName = `Tides · ${name}`
  const outlook = (host) => `https://${host}/calendar/0/addfromweb?url=${encodeURIComponent(feed)}&name=${encodeURIComponent(calName)}`
  const copy = async () => {
    try { await navigator.clipboard.writeText(feed); setCopied(true); setTimeout(() => setCopied(false), 2500) } catch { /* the link is on screen to select */ }
  }

  const download = () => {
    const { text, count: n } = make()
    const slug = station.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
    downloadICS(text, `tides-${slug || station.id}-${days}-days.ics`)
    setDone(`${n} tides saved to a calendar file. Open it to add them to your calendar.`)
  }

  return (
    <section className="cal-export" aria-labelledby="cal-export-title">
      <div className="cal-export-head">
        <h3 id="cal-export-title"><Icon name="calendar" /> Add tides to your calendar</h3>
        <button type="button" className="link small" onClick={onClose} aria-label="Close">✕</button>
      </div>
      <p className="cal-export-what">
        Each high and low water at {name} with its height, daylight or dark, sunrise and sunset, the moon
        {waterTemp ? ' and today’s sea temperature' : ''}. Works with Outlook, Apple Calendar and Google Calendar.
      </p>

      {feed && (
        <div className="cal-subscribe">
          <h4>Subscribe: stays up to date</h4>
          <p className="cal-sub-note">
            Your calendar app checks this link by itself and keeps the next {FEED_DAYS} days of tides, rebuilt every
            morning with that day’s sea temperature. Outlook can take up to a day to show changes.
          </p>
          <div className="cal-sub-buttons">
            <a className="cal-sub-btn primary" href={outlook('outlook.live.com')} target="_blank" rel="noreferrer">Outlook.com / Hotmail</a>
            <a className="cal-sub-btn" href={outlook('outlook.office.com')} target="_blank" rel="noreferrer">Outlook: work or school</a>
            <a className="cal-sub-btn" href={webcal}>Apple Calendar &amp; Outlook app</a>
            <a className="cal-sub-btn" href={`https://calendar.google.com/calendar/render?cid=${encodeURIComponent(webcal)}`} target="_blank" rel="noreferrer">Google Calendar</a>
          </div>
          <div className="cal-sub-link">
            <input type="text" readOnly value={feed} aria-label="Calendar link" onFocus={(e) => e.target.select()} />
            <button type="button" className="secondary ghost" onClick={copy}>{copied ? 'Copied' : 'Copy link'}</button>
          </div>
          <p className="hint small-print">
            In Outlook on a computer, you can also paste the link under Add calendar, then Subscribe from web. In the
            classic Outlook for Windows: File, Account Settings, Internet Calendars, New.
          </p>
        </div>
      )}
      {feed && <h4 className="cal-or">Or download a copy</h4>}

      <div className="cal-export-fields">
        <div className="cal-field">
          <span id="cal-days">Days ahead</span>
          <div className="seg" role="radiogroup" aria-labelledby="cal-days">
            {DAY_CHOICES.map((d) => (
              <button key={d} type="button" role="radio" aria-checked={days === d} className={days === d ? 'on' : ''} onClick={() => { setDays(d); setDone('') }}>{d}</button>
            ))}
          </div>
        </div>
        <fieldset className="cal-field">
          <legend>Include</legend>
          <label className="check"><input type="checkbox" checked={high} onChange={(e) => { setHigh(e.target.checked); setDone('') }} /> ▲ High water</label>
          <label className="check"><input type="checkbox" checked={low} onChange={(e) => { setLow(e.target.checked); setDone('') }} /> ▼ Low water</label>
        </fieldset>
        <label className="cal-field">
          <span>Reminder</span>
          <select value={reminder} onChange={(e) => { setReminder(Number(e.target.value)); setDone('') }}>
            {REMINDERS.map(([m, label]) => <option key={m} value={m}>{label}</option>)}
          </select>
        </label>
      </div>

      <button type="button" className="secondary cal-download" onClick={download} disabled={count === 0}>
        <Icon name="calendar" /> {count === 0 ? 'Nothing to add' : `Download ${count} tides`}
      </button>
      {done && <p className="cal-done" role="status">{done}</p>}
      <p className="hint small-print">
        {feed ? 'The download' : 'It'} is a copy made now and won’t update itself: download it again for later dates. In Outlook, open the file to
        see it as its own calendar, “Tides · {name}”, or import it into yours (Outlook on the web: Add calendar, then
        Upload from file). Downloading again replaces the same tides rather than doubling them.
      </p>
    </section>
  )
}
