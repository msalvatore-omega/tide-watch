import { useEffect, useRef, useState } from 'react'
import { heightAt, seriesAt, offsetAt, formatStationTime, formatAtStation, ft, hNum, hUnit, isMetric } from '../tides.js'
import { sunTimes } from '../astro.js'
import { useMedia, ROOMY } from '../useMedia.js'

const PAD = { top: 44, bottom: 50, left: 6, right: 14 }
const PAST_H = 24 // the graph reaches back a day: the gauge readings loaded for Now cover 26 hours
const HOME_H = 9 // …but opens with 9 hours behind now; slide right to look further back
const AXIS_W = 40 // the height scale down the left, which stays put while the curve scrolls
const SCREEN_H = 33 // hours across one phone-width; wider screens show more, up to 60
const FUTURE_H = 7 * 24

/**
 * Tide from a day ago to 7 days ahead, scrolled sideways (one screen is about 33
 * hours; it opens with now 9 hours in): the forecast (NOAA's exact 6-minute
 * predictions where loaded, else interpolated from highs/lows), with the gauge's
 * measured water drawn over it when the station has a gauge.
 */
export default function TideChart({ events, now, predicted, observed, flood, gauge = false, coords = null }) {
  const [ref, full] = useWidth()
  const scroller = useRef(null)
  const [away, setAway] = useState(false)
  // `gauge`: the large graph on the Now page.
  const roomy = useMedia(ROOMY)
  const PLOT_H = gauge ? (roomy ? 330 : 230) : 190
  // With the station's position, night is shaded between sunset and sunrise.
  const HEIGHT = PLOT_H
  const view = Math.max(0, full - AXIS_W) // visible width of the scrolling part
  const hoursShown = Math.min(60, Math.max(SCREEN_H, view / 20)) // about 20 px an hour at most
  const pxPerHour = (view - PAD.left - PAD.right) / hoursShown
  const width = Math.round(PAD.left + PAD.right + pxPerHour * (PAST_H + FUTURE_H))
  // Where the graph opens: HOME_H hours before now at the left edge.
  const homeLeft = Math.max(0, Math.round((PAST_H - HOME_H) * pxPerHour))
  const placed = useRef(false)
  useEffect(() => {
    const el = scroller.current
    if (!el || placed.current || view < 80) return
    el.scrollLeft = homeLeft
    placed.current = true
  }, [homeLeft, view])
  // With a mouse there is no swipe: drag the graph sideways instead.
  const drag = useRef(null)
  const dragHandlers = {
    onPointerDown: (e) => {
      if (e.pointerType !== 'mouse' || e.button !== 0) return
      drag.current = { x: e.clientX, left: e.currentTarget.scrollLeft }
      e.currentTarget.setPointerCapture(e.pointerId)
      e.currentTarget.classList.add('dragging')
    },
    onPointerMove: (e) => {
      if (!drag.current) return
      e.currentTarget.scrollLeft = drag.current.left - (e.clientX - drag.current.x)
    },
    onPointerUp: (e) => {
      if (!drag.current) return
      drag.current = null
      e.currentTarget.classList.remove('dragging')
    },
  }
  dragHandlers.onPointerCancel = dragHandlers.onPointerUp
  const [behind, setBehind] = useState(false) // looking back before the opening view

  const start = now.getTime() - PAST_H * 3600e3
  const end = now.getTime() + FUTURE_H * 3600e3
  const samples = []
  const fineEnd = predicted?.length ? predicted.at(-1).time.getTime() : 0
  for (let t = start; t <= end; t += 10 * 60e3) {
    // NOAA's 6-minute forecast where loaded, easing into the curve drawn through the
    // highs and lows over its last two hours so the join does not show.
    const fine = seriesAt(predicted, t)
    const coarse = heightAt(events, new Date(t))
    const w = fine == null ? 0 : coarse == null ? 1 : Math.min(1, (fineEnd - t) / 7200e3)
    const h = fine == null ? coarse : w * fine + (1 - w) * coarse
    if (h != null) samples.push([t, h])
  }
  const measured = (observed ?? []).filter((p) => p.time >= start).map((p) => [p.time.getTime(), p.height])
  const shown = events.filter((e) => e.time >= start && e.time <= end)
  if (view < 80 || samples.length < 2) return <div ref={ref} className="chart" style={{ height: HEIGHT }} />

  const hs = [...samples, ...measured].map((s) => s[1])
  const lo = Math.min(...hs)
  // Scale to the water itself. Flood stage joins the scale only once the water comes
  // within reach of it; until then it is a tag at the edge, so the curve keeps its size.
  const dataHi = Math.max(...hs)
  const near = flood?.minor != null && flood.minor - dataHi <= Math.max(0.75, (dataHi - lo) * 0.5)
  const hi = near ? Math.max(dataHi, flood.minor + 0.15) : dataHi + (dataHi - lo) * 0.08
  const offScale = flood?.minor != null && !near ? flood.minor : null
  const floodLines = flood
    ? [['Minor', flood.minor], ['Moderate', flood.moderate], ['Major', flood.major]].filter(([, v]) => v != null && v <= hi)
    : []
  const x = (t) => PAD.left + ((t - start) / (end - start)) * (width - PAD.left - PAD.right)
  const y = (h) => PAD.top + (1 - (h - lo) / (hi - lo || 1)) * (PLOT_H - PAD.top - PAD.bottom)
  const toPath = (pts) => pts.map(([t, h], i) => `${i ? 'L' : 'M'}${x(t).toFixed(1)} ${y(h).toFixed(1)}`).join(' ')
  const toArea = (pts, path) => `${path} L${x(pts.at(-1)[0])} ${PLOT_H - PAD.bottom} L${x(pts[0][0])} ${PLOT_H - PAD.bottom} Z`

  const line = toPath(samples)
  const nowX = x(now.getTime())
  const latest = measured.at(-1)
  const forecastNow = seriesAt(predicted, now.getTime()) ?? heightAt(events, now)

  // Hour ticks every 6 hours, on the station's clock.
  // (each tick uses the station offset at that moment, so they stay on 12/6 o'clock across a clock change)
  const ticks = []
  const HALF_HOUR = 30 * 60e3
  for (let t = Math.ceil(start / HALF_HOUR) * HALF_HOUR; t <= end; t += HALF_HOUR) {
    const wall = new Date(t + offsetAt(events, t))
    if (wall.getUTCMinutes() === 0 && wall.getUTCHours() % 6 === 0) ticks.push({ t: new Date(t), midnight: wall.getUTCHours() === 0 })
  }

  // Each sunrise and sunset in view, and the nights between them.
  const suns = []
  if (coords) {
    for (let t = start - 86400e3; t <= end + 86400e3; t += 86400e3) {
      const day = sunTimes(new Date(t), coords.lat, coords.lng, offsetAt(events, t))
      if (day.sunrise) suns.push({ type: 'sunrise', time: day.sunrise.getTime() })
      if (day.sunset) suns.push({ type: 'sunset', time: day.sunset.getTime() })
    }
    suns.sort((p, q) => p.time - q.time)
  }
  const nights = []
  for (let i = 0; i < suns.length - 1; i++) {
    if (suns[i].type === 'sunset' && suns[i + 1].type === 'sunrise') nights.push([Math.max(start, suns[i].time), Math.min(end, suns[i + 1].time)])
  }
  const sunMarks = suns.filter((m) => m.time >= start && m.time <= end)
  const sunTime = (m) => formatAtStation(new Date(m.time), offsetAt(events, m.time))
  const sunSummary = sunMarks.filter((m) => m.time > now).slice(0, 2).map((m) => `${m.type} ${sunTime(m)}`).join(', ')
  const days = Math.round(FUTURE_H / 24)
  const summary = shown.filter((e) => e.time > now).slice(0, 8)
    .map((e) => `${e.type === 'H' ? 'high water' : 'low water'} ${formatStationTime(e.local)} ${ft(e.height)}`).join(', ')
  const top = PAD.top - 8
  const bottom = PLOT_H - PAD.bottom
  // Height scale: a round step giving about four to six marks, in the chosen unit.
  const M = 0.3048
  const span = hi - lo
  const step = isMetric()
    ? (span * M > 3 ? 1 : span * M > 1.2 ? 0.5 : 0.2) / M
    : span > 9 ? 2 : span > 4.5 ? 1 : 0.5
  const marks = []
  for (let v = Math.ceil(lo / step - 1e-9) * step; v <= hi + 1e-9; v += step) {
    if (y(v) >= top - 2 && y(v) <= bottom + 2) marks.push(v)
  }
  const markLabel = (v) => hNum(Math.abs(v) < 1e-9 ? 0 : v).replace(/\.0+$/, '').replace(/(\.\d*?)0+$/, '$1')

  return (
    <div ref={ref} className="chart chart-wide">
      <svg className="chart-axis" width={AXIS_W} height={HEIGHT} aria-hidden="true">
        {marks.map((v) => (
          <text key={v} x={AXIS_W - 7} y={y(v) + 4} textAnchor="end" className="axis-num">{markLabel(v)}</text>
        ))}
        <text x={AXIS_W - 7} y={Math.max(12, (marks.length ? y(marks.at(-1)) : top) - 14)} textAnchor="end" className="axis-unit">{hUnit()}</text>
      </svg>
      <div
        ref={scroller}
        className="chart-scroll"
        tabIndex={0}
        role="group"
        aria-label={`Tide graph. Scroll sideways to look back a day or ahead ${days} days.`}
        onScroll={(e) => {
          const off = e.currentTarget.scrollLeft - homeLeft
          setAway(Math.abs(off) > view * 0.35)
          setBehind(off < 0)
        }}
        {...dragHandlers}
      >
      <svg width={width} height={HEIGHT} role="img" aria-label={`Height of tide, observed and predicted, from a day ago to ${days} days ahead. Next: ${summary}.${sunSummary ? ` Then ${sunSummary}.` : ''}`}>
        {nights.filter(([from, to]) => to > from).map(([from, to]) => (
          <rect key={from} x={x(from)} y={top} width={x(to) - x(from)} height={bottom - top} className="night-band" />
        ))}
        {marks.map((v) => (
          <line key={`h${v}`} x1={0} x2={width} y1={y(v)} y2={y(v)} className={Math.abs(v) < 1e-9 ? 'grid-h zero' : 'grid-h'} />
        ))}
        {ticks.map(({ t, midnight }) => (
          <g key={t.getTime()}>
            <line x1={x(t)} x2={x(t)} y1={midnight ? 20 : top} y2={PLOT_H - 22} stroke="currentColor" opacity={midnight ? 0.28 : 0.1} />
            <text x={x(t)} y={PLOT_H - 6} textAnchor="middle" className={midnight ? 'tick day' : 'tick'}>
              {formatAtStation(t, offsetAt(events, t), midnight ? { weekday: 'short', day: 'numeric' } : { hour: 'numeric' })}
            </text>
          </g>
        ))}
        {floodLines.length > 0 && (
          <rect x={0} y={top} width={width} height={Math.max(0, y(flood.minor) - top)} className="flood-zone" />
        )}
        {floodLines.map(([name, v]) => (
          <line key={name} x1={0} x2={width} y1={y(v)} y2={y(v)} className="flood-line" />
        ))}
        <path d={toArea(samples, line)} className="area-forecast" />
        <path d={line} fill="none" className="line-forecast" strokeWidth="2" strokeDasharray={measured.length ? '5 4' : undefined} />
        {measured.length > 1 && <path d={toPath(measured)} fill="none" className="line-observed" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />}
        {shown.map((e) => {
          const ex = x(e.time)
          const anchor = ex < 34 ? 'start' : ex > width - 50 ? 'end' : 'middle'
          const ey = y(e.height)
          const above = e.type === 'H'
          return (
            <g key={e.time.getTime()}>
              <circle cx={ex} cy={ey} r="4.5" className={above ? 'dot-high' : 'dot-low'} strokeWidth="2" />
              <text x={ex} y={above ? ey - 18 : ey + 18} textAnchor={anchor} className="evt">
                {formatStationTime(e.local, { withDay: false })}
              </text>
              <text x={ex} y={above ? ey - 6 : ey + 30} textAnchor={anchor} className="evt sub">
                {ft(e.height)}
              </text>
            </g>
          )
        })}
        <line x1={nowX} x2={nowX} y1={22} y2={PLOT_H - PAD.bottom} className="now-line" strokeWidth="2" />
        {forecastNow != null && <circle cx={nowX} cy={y(forecastNow)} r="4" className="dot-now-forecast" strokeWidth="2" />}
        {latest && <circle cx={x(latest[0])} cy={y(latest[1])} r="6" className="now-dot" strokeWidth="2.5" />}
        {!latest && forecastNow != null && <circle cx={nowX} cy={y(forecastNow)} r="6" className="now-dot" strokeWidth="2.5" />}
        <text x={nowX} y={14} textAnchor="middle" className="evt now">NOW</text>
      </svg>
      </div>
      {offScale != null && (
        <span className={away ? 'flood-tag beside-now' : 'flood-tag'}>Minor flood {ft(offScale)} ↑ off scale</span>
      )}
      {floodLines.length > 0 && (
        <svg className="chart-over" width={view} height={HEIGHT} aria-hidden="true">
          {floodLines.map(([name, v]) => (
            <text key={name} x={view - PAD.right} y={y(v) - 4} textAnchor="end" className="flood-label">{name} flood stage {ft(v)}</text>
          ))}
        </svg>
      )}
      {away && (
        <button type="button" className="chart-now" onClick={() => scroller.current?.scrollTo({ left: homeLeft, behavior: 'smooth' })}>
          {behind ? 'Now ›' : '‹ Now'}
        </button>
      )}
      <p className="legend-line" aria-hidden="true">
        {measured.length > 0 && <span><i className="lgl obs" /> observed</span>}
        <span><i className={measured.length ? 'lgl pred dashed' : 'lgl pred'} /> predicted</span>
        <span><i className="lg dot-high-bg" /> high water</span>
        <span><i className="lg dot-low-bg" /> low water</span>
        {floodLines.length > 0 && <span><i className="lgl floodl" /> flood stage</span>}
        <span><i className="lgl nowl" /> now</span>
      </p>
    </div>
  )
}

function useWidth() {
  const ref = useRef(null)
  const [width, setWidth] = useState(0)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const ro = new ResizeObserver(([entry]) => setWidth(Math.floor(entry.contentRect.width)))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  return [ref, width]
}
