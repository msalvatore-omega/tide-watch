// Week tab. Default view: one small tide curve per day (night shaded, HW/LW marked).
// The full table is one tap away and is what gets printed.
import Icon from './Icon.jsx'
import { Explain } from './Explain.jsx'
import { useState } from 'react'
import { heightAt, seriesAt, gaugeRuns, runsPath, clearLabel, formatStationTime, formatAtStation, offsetAt, stationDate, formatDay, isClock24, isMetric, hNum, ft, formatDuration } from '../tides.js'
import { sunTimes, moonPhase } from '../astro.js'
import { floodStage } from '../history.js'
import { MoonDisc } from './Instruments.jsx'
import CalendarExport from './CalendarExport.jsx'
import WeekLook from './WeekLook.jsx'
import { useWidth } from './useWidth.js'
import { useYesterday, joinPast } from '../live.js'
import { useMedia, DESKTOP } from '../useMedia.js'

const STRIP_H = 88
const STRIP_H_WIDE = 110 // desktops: taller curves, so the week fills the screen
const TOP = 32 // room for HW labels above the curve
const BOTTOM = 30 // room for LW labels below it
const DAY = 86400e3

function DayStrip({ day, events, list, sun, dayOffset, width, lo, hi, now, isToday, isYesterday, look, setLook, bigEnds, flood, STRIP_H, observed, predicted, before, after }) {
  const start = Date.parse(`${day}T00:00:00Z`) - dayOffset
  const x = (t) => ((t - start) / DAY) * width
  const y = (h) => TOP + (1 - (h - lo) / (hi - lo || 1)) * (STRIP_H - TOP - BOTTOM)
  const pts = []
  // NOAA's 6-minute forecast where it is loaded (yesterday and today), easing into the curve drawn
  // through the highs and lows over its last two hours, as on the Now graph.
  const fineEnd = predicted?.length ? predicted.at(-1).time.getTime() : 0
  for (let t = start; t <= start + DAY; t += 20 * 60e3) {
    const fine = isToday || isYesterday ? seriesAt(predicted, t) : null
    const coarse = heightAt(events, new Date(t))
    const w = fine == null ? 0 : coarse == null ? 1 : Math.min(1, (fineEnd - t) / 7200e3)
    const h = fine == null ? coarse : w * fine + (1 - w) * (coarse ?? 0)
    if (h != null) pts.push([t, h])
  }
  if (pts.length < 2) return <svg width={width} height={STRIP_H} />
  const line = pts.map(([t, h], i) => `${i ? 'L' : 'M'}${x(t).toFixed(1)} ${y(h).toFixed(1)}`).join(' ')
  const area = `${line} L${x(pts.at(-1)[0]).toFixed(1)} ${STRIP_H - BOTTOM + 6} L${x(pts[0][0]).toFixed(1)} ${STRIP_H - BOTTOM + 6} Z`
  // Yesterday and today: what the gauge measured, over the prediction. In a surge it may
  // run up into the space kept for the labels, which then move above it.
  const runs = isToday || isYesterday ? gaugeRuns(observed, start, start + DAY) : []
  const seen = runs.flat().map(([, h]) => h)
  const label = `${isToday ? 'Today, ' : isYesterday ? 'Yesterday, ' : ''}${formatDay(day)}: ` + list.map((e) => `${e.type === 'H' ? 'high' : 'low'} water ${formatStationTime(e.local, { withDay: false })} ${ft(e.height)}`).join(', ') +
    (sun?.sunrise ? `. Sunrise ${formatAtStation(sun.sunrise, dayOffset)}, sunset ${formatAtStation(sun.sunset, dayOffset)}.` : '.') +
    (seen.length ? ` Observed so far between ${ft(Math.min(...seen))} and ${ft(Math.max(...seen))}.`.replace(isYesterday ? ' so far' : '\0', '') : '')

  const strip = (
    <svg width={width} height={STRIP_H} role="img" aria-label={label} className="strip">
      {/* night: before sunrise and after sunset */}
      {sun?.sunrise && <rect x="0" y="0" width={Math.max(0, x(sun.sunrise))} height={STRIP_H} className="strip-night" />}
      {sun?.sunset && <rect x={x(sun.sunset)} y="0" width={Math.max(0, width - x(sun.sunset))} height={STRIP_H} className="strip-night" />}
      {sun?.polar === 'night' && <rect x="0" y="0" width={width} height={STRIP_H} className="strip-night" />}
      {[6, 12, 18].map((h) => <line key={h} x1={(h / 24) * width} x2={(h / 24) * width} y1="0" y2={STRIP_H} className="strip-grid" />)}
      {flood && flood.minor <= hi && <line x1="0" x2={width} y1={y(flood.minor)} y2={y(flood.minor)} className="flood-line" />}
      <path d={area} className="strip-area" />
      <path d={line} className="strip-line" strokeDasharray={runs.length ? '5 4' : undefined} />
      {runs.length > 0 && <path d={runsPath(runs, x, y)} className="strip-observed" />}
      {isToday && <line x1={x(now.getTime())} x2={x(now.getTime())} y1="4" y2={STRIP_H - 4} className="strip-now" />}
      {list.map((e) => {
        let ex = Math.min(width - 16, Math.max(16, x(e.time.getTime())))
        const ey = y(e.height)
        const high = e.type === 'H'
        const flooded = floodStage(e.height, flood)
        let dy = clearLabel(runs, x, y, { cx: ex, half: 18, top: high ? ey - 31 : ey + 6, bottom: high ? ey - 8 : ey + 29, up: high })
        const flip = high && ey - 31 + dy < 0 // no room above the red line: under the curve instead
        if (flip || ey + 29 + dy > STRIP_H) dy = 0
        const above = high && !flip
        // …and beside the handle at the top of today's now line, not under it
        const off = ex - x(now.getTime())
        if (isToday && above && ey - 31 + dy < 24 && Math.abs(off) < 32) ex += (off < 0 ? -32 : 32) - off
        return (
          <g key={e.local} className={e.time < now ? 'strip-evt past' : 'strip-evt'}>
            {bigEnds.has(e.time.getTime()) && <circle cx={x(e.time.getTime())} cy={ey} r="7.5" className="strip-big" />}
            <circle cx={x(e.time.getTime())} cy={ey} r="4" className={flooded ? 'dot-flood' : high ? 'dot-high' : 'dot-low'} />
            <text x={ex} y={(above ? ey - 20 : ey + 17) + dy} textAnchor="middle" className="strip-time">{formatStationTime(e.local, { withDay: false })}</text>
            <text x={ex} y={(above ? ey - 10 : ey + 27) + dy} textAnchor="middle" className="strip-ht">{hNum(e.height)}</text>
          </g>
        )
      })}
    </svg>
  )
  if (!isToday && !isYesterday) return strip
  return (
    <>
      {strip}
      <WeekLook start={start} end={isYesterday ? start + DAY : now.getTime()} yesterday={isYesterday} at={look != null && look >= start && look < start + DAY ? look : null} setAt={setLook} width={width} height={STRIP_H} x={x} y={y} events={events} observed={observed} predicted={predicted} offsetMs={dayOffset} before={before} after={after} />
    </>
  )
}

/** Desktops: the day's figures beside its curve. */
function DaySummary({ list, sun, dayOffset, bigEnds, flood }) {
  const highs = list.filter((e) => e.type === 'H')
  const lows = list.filter((e) => e.type === 'L')
  const top = highs.length ? Math.max(...highs.map((e) => e.height)) : null
  const bottom = lows.length ? Math.min(...lows.map((e) => e.height)) : null
  const stage = list.map((e) => floodStage(e.height, flood)).find(Boolean)
  const big = list.some((e) => bigEnds.has(e.time.getTime()))
  const daylight = sun?.sunrise && sun?.sunset ? sun.sunset - sun.sunrise : null
  return (
    <div className="strip-sum">
      <div className="sum-levels">
        {top != null && <span className="sum-high">▲ {ft(top)}</span>}
        {bottom != null && <span className="sum-low">▼ {ft(bottom)}</span>}
        {top != null && bottom != null && <small>range {ft(top - bottom)}</small>}
      </div>
      {sun?.sunrise && (
        <div className="sum-sun">
          <Icon name="sunrise" /> {formatAtStation(sun.sunrise, dayOffset)}
          <Icon name="sunset" /> {formatAtStation(sun.sunset, dayOffset)}
          {daylight && <small>{formatDuration(daylight)} light</small>}
        </div>
      )}
      {(stage || big) && (
        <div className="sum-flags">
          {stage && <span className="sum-flag flood"><Icon name="wave" /> {stage} flood stage</span>}
          {big && <span className="sum-flag big"><Icon name="warning" /> large range</span>}
        </div>
      )}
    </div>
  )
}

export default function WeekTable({ events: loaded, now, offsetMs, station, alerts, flood, observed: recent = null, predicted: recentPredicted = null, largeRange, waterTemp, waterTempFrom }) {
  const [view, setView] = useState('chart')
  const [calendar, setCalendar] = useState(false)
  const wide = useMedia(DESKTOP)
  const [ref, width] = useWidth()
  const today = stationDate(now, offsetMs)
  // Seven calendar days from today (calendar arithmetic, so a clock change can't skip or repeat a day).
  const days = []
  for (let i = 0; i < 7; i++) days.push(new Date(Date.parse(`${today}T12:00:00Z`) + i * 86400e3).toISOString().slice(0, 10))
  // Yesterday goes above, for looking back over a full day. It needs older tides and
  // readings than the rest of the app loads; if they can't be had, the row is left out.
  const [look, setLook] = useState(null) // the moment looked back at (ms): one card at a time
  const past = useYesterday(station?.id, today)
  const events = joinPast(past?.events, loaded)
  const observed = recent ? joinPast(past?.observed, recent) : recent
  const predicted = joinPast(past?.predicted, recentPredicted)
  const yesterday = new Date(Date.parse(`${today}T12:00:00Z`) - 86400e3).toISOString().slice(0, 10)
  // Highs/lows that end an unusually large range.
  const bigEnds = new Set((alerts ?? []).map((a) => a.to.time.getTime()))

  const stripRows = (past === null ? days : [yesterday, ...days]).map((day) => {
    const dayOffset = offsetAt(events, Date.parse(`${day}T12:00:00Z`) - offsetMs) // that day's offset (DST-aware)
    const noonUtc = new Date(Date.parse(`${day}T12:00:00Z`) - dayOffset)
    return {
      day,
      dayOffset,
      list: events.filter((e) => e.local.startsWith(day)),
      sun: station?.lat != null ? sunTimes(noonUtc, station.lat, station.lng, dayOffset) : null,
      moon: moonPhase(noonUtc),
    }
  })
  const rows = stripRows.filter((r) => r.day !== yesterday) // the table and the print-out look ahead only
  const heights = stripRows.flatMap((r) => r.list.map((e) => e.height))
  const lo = Math.min(...heights)
  const hi = Math.max(...heights)
  const hours = isClock24() ? ['00', '06', '12', '18', '24'] : ['12a', '6a', '12p', '6p', '12a']
  const anyFlood = stripRows.some((r) => r.list.some((e) => floodStage(e.height, flood)))

  return (
    <section className="panel week">
      <div className="panel-head">
        <h2>The week</h2>
        <Explain id="week" />
        <div className="week-tools no-print">
          <div className="seg small" role="radiogroup" aria-label="View">
            {[['chart', 'chart'], ['table', 'table']].map(([v, icon]) => (
              <button key={v} type="button" role="radio" aria-checked={view === v} aria-label={v === 'chart' ? 'Curves' : 'Table'} className={view === v ? 'on' : ''} onClick={() => setView(v)}><Icon name={icon} /></button>
            ))}
          </div>
          <button type="button" className={calendar ? 'link small cal-toggle on' : 'link small cal-toggle'} onClick={() => setCalendar(!calendar)} aria-expanded={calendar} aria-label="Add tides to your calendar"><Icon name="calendar" /><span className="cal-toggle-text">Calendar</span></button>
          <button type="button" className="link small" onClick={() => window.print()} aria-label="Print the tide table"><Icon name="print" /></button>
        </div>
      </div>
      {calendar && station && (
        <CalendarExport events={events} now={now} station={station} flood={flood} largeRange={largeRange} waterTemp={waterTemp} waterTempFrom={waterTempFrom} onClose={() => setCalendar(false)} />
      )}
      <p className="hint print-only">{station?.name}{station?.state ? `, ${station.state}` : ''} · heights in {isMetric() ? 'metres' : 'feet'} above chart datum (MLLW) · station time</p>

      <div className={view === 'chart' ? 'week-strips' : 'week-strips hidden'}>
        <div className="strip-row axis" aria-hidden="true">
          <div className="strip-day" />
          <div className="strip-axis" ref={ref}>{hours.map((h, i) => <span key={i}>{h}</span>)}</div>
          {wide && <div className="strip-sum-head">The day</div>}
          {!wide && <div className="strip-range head">range</div>}
        </div>
        {stripRows.map((r) => (
          <div key={r.day} className={`strip-row${r.day === today ? ' today' : r.day === yesterday ? ' yesterday' : ''}${r.list.some((e) => floodStage(e.height, flood)) ? ' flood' : ''}`}>
            <div className="strip-day">
              <strong>{r.day === today ? 'Today' : r.day === yesterday ? 'Yesterday' : formatDay(r.day).split(',')[0]}</strong>
              <span>{r.day === today || r.day === yesterday ? `${formatDay(r.day).split(',')[0]} ` : ''}{Number(r.day.slice(8))}</span>
              <MoonDisc moon={r.moon} size={wide ? 22 : 16} south={station?.lat < 0} />
              {wide && <small className="strip-moon">{r.moon.name}</small>}
            </div>
            <div className="strip-plot">
              {width > 0 && <DayStrip {...r} events={events} width={width} lo={lo} hi={hi} now={now} isToday={r.day === today} isYesterday={r.day === yesterday} look={look} setLook={setLook} bigEnds={bigEnds} flood={flood} STRIP_H={wide ? STRIP_H_WIDE : STRIP_H} observed={observed} predicted={predicted} before={wide ? 92 : 46} after={wide ? 290 : 36} />}
            </div>
            {wide && <DaySummary {...r} bigEnds={bigEnds} flood={flood} />}
            {!wide && r.list.length > 1 && (() => {
              const hs = r.list.map((e) => e.height)
              const range = Math.max(...hs) - Math.min(...hs)
              const big = r.list.some((e) => bigEnds.has(e.time.getTime()))
              return (
                <div className={big ? 'strip-range big' : 'strip-range'} role="img" aria-label={`range ${ft(range)}${big ? ', large' : ''}`}>
                  <b>{hNum(range)}</b>
                  <i style={{ height: `${Math.round((range / ((hi - lo) || 1)) * 44)}px` }} />
                </div>
              )
            })()}
          </div>
        ))}
        <p className="legend-line" aria-hidden="true">
          {observed?.length > 0 && <><span><i className="lgl obs" /> observed</span><span><i className="lgl pred dashed" /> predicted</span></>}
          <span><i className="lg dot-high-bg" /> HW</span>
          <span><i className="lg dot-low-bg" /> LW</span>
          <span><i className="lg night-bg" /> night</span>
          {bigEnds.size > 0 && <span><i className="lg big-ring" /> large range</span>}
          {anyFlood && <span><i className="lg flood-bg" /> flood stage</span>}
        </p>
      </div>

      <div className={view === 'table' ? 'week-table' : 'week-table hidden'}>
        {rows.map((r) => (
          <div key={r.day} className={r.day === today ? 'day today' : 'day'}>
            <div className="day-head">
              <strong>{formatDay(r.day)}</strong>
              <span className="day-astro">
                {r.sun?.sunrise && <><Icon name="sun" />↑ {formatAtStation(r.sun.sunrise, r.dayOffset)} · <Icon name="sun" />↓ {formatAtStation(r.sun.sunset, r.dayOffset)} </>}
                <MoonDisc moon={r.moon} size={14} south={station?.lat < 0} />
              </span>
            </div>
            <table>
              <tbody>
                {r.list.map((e) => (
                  <tr key={e.local} className={e.time < now ? 'past' : ''}>
                    <td className={e.type === 'H' ? 'hl high' : 'hl low'}>{e.type === 'H' ? '▲ HW' : '▼ LW'}</td>
                    <td>{formatStationTime(e.local, { withDay: false })}</td>
                    <td className="num">{ft(e.height)}</td>
                    <td className="flag">
                      {floodStage(e.height, flood) && <Icon name="wave" label={`${floodStage(e.height, flood)} flood stage`} />}
                      {bigEnds.has(e.time.getTime()) && <Icon name="warning" label="Ends an unusually large range" />}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ))}
        <p className="hint small-print"><Icon name="warning" /> ends an unusually large range{flood && <> · <Icon name="wave" /> reaches flood stage ({ft(flood.minor)})</>}</p>
      </div>
    </section>
  )
}
