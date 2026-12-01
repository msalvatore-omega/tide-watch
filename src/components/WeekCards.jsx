// Desktops, Now page: the next seven days as small cards under the graph, so the
// screen's spare room shows the week ahead. Tapping one opens the Week page.
import { heightAt, offsetAt, stationDate, formatDay, formatStationTime, ft, hNum } from '../tides.js'

const DAY = 86400e3

export default function WeekCards({ events, now, offsetMs, alerts, onOpen }) {
  const today = stationDate(now, offsetMs)
  const bigEnds = new Set((alerts ?? []).map((a) => a.to.time.getTime()))
  const days = []
  for (let i = 0; i < 7; i++) days.push(new Date(Date.parse(`${today}T12:00:00Z`) + i * DAY).toISOString().slice(0, 10))
  const rows = days.map((day) => {
    const dayOffset = offsetAt(events, Date.parse(`${day}T12:00:00Z`) - offsetMs)
    const start = Date.parse(`${day}T00:00:00Z`) - dayOffset
    const pts = []
    for (let t = start; t <= start + DAY; t += 30 * 60e3) {
      const h = heightAt(events, new Date(t))
      if (h != null) pts.push([t - start, h])
    }
    const list = events.filter((e) => e.local.startsWith(day))
    const hs = list.map((e) => e.height)
    return { day, pts, list, range: hs.length > 1 ? Math.max(...hs) - Math.min(...hs) : null, big: list.some((e) => bigEnds.has(e.time.getTime())) }
  })
  const all = rows.flatMap((r) => r.pts.map((p) => p[1]))
  if (!all.length) return null
  const lo = Math.min(...all)
  const hi = Math.max(...all)
  const y = (h) => 4 + (1 - (h - lo) / (hi - lo || 1)) * 32
  const path = (pts) => pts.map(([t, h], i) => `${i ? 'L' : 'M'}${((t / DAY) * 140).toFixed(1)} ${y(h).toFixed(1)}`).join(' ')
  const times = (list, type) => list.filter((e) => e.type === type).map((e) => formatStationTime(e.local, { withDay: false })).join('  ')

  return (
    <section className="week-cards" aria-labelledby="week-cards-title">
      <div className="week-cards-head">
        <h2 id="week-cards-title">Next 7 days</h2>
        <small>range in {ft(1).split(' ')[1]} · large range marked</small>
        <button type="button" className="link" onClick={onOpen}>Open the week ›</button>
      </div>
      <ol>
        {rows.map((r) => (
          <li key={r.day} className={`${r.day === today ? 'today' : ''}${r.big ? ' big' : ''}`}>
            <div className="wc-top">
              <strong>{r.day === today ? 'Today' : formatDay(r.day).split(',')[0]} {Number(r.day.slice(8))}</strong>
              {r.range != null && <span className="wc-range"><span className="sr-only">Range </span>{hNum(r.range)}<span className="sr-only"> {ft(1).split(' ')[1]}</span></span>}
            </div>
            {r.pts.length > 1 && (
              <svg viewBox="0 0 140 40" preserveAspectRatio="none" aria-hidden="true">
                <path d={`${path(r.pts)} L140 40 L0 40 Z`} className="wc-area" />
                <path d={path(r.pts)} className="wc-line" vectorEffect="non-scaling-stroke" />
              </svg>
            )}
            <span className="wc-times">
              <span><span aria-hidden="true">▲ </span><span className="sr-only">High water </span>{times(r.list, 'H')}</span>
              <span><span aria-hidden="true">▽ </span><span className="sr-only">Low water </span>{times(r.list, 'L')}</span>
            </span>
            {r.big && <span className="wc-flag">Large range</span>}
          </li>
        ))}
      </ol>
    </section>
  )
}
