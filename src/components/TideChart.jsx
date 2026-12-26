import { useEffect, useRef, useState } from 'react'
import { heightAt, seriesAt, offsetAt, formatStationTime, formatAtStation, ft, hNum, hUnit, isMetric } from '../tides.js'
import { sunTimes } from '../astro.js'
import { useMedia, ROOMY } from '../useMedia.js'
import { diffText } from '../surge.js'

const PAD = { top: 44, bottom: 50, left: 6, right: 14 }
const PAST_H = 24 // the graph reaches back a day: the gauge readings loaded for Now cover 26 hours
const HOME_H = 9 // …but opens with 9 hours behind now; slide right to look further back
const AXIS_W = 40 // the height scale down the left, which stays put while the curve scrolls
const SCREEN_H = 33 // hours across one phone-width; wider screens show more, up to 60
const FUTURE_H = 7 * 24
const RAIL_GAP = 14 // the time scale under the graph stops this short of the right edge
const SNAP = 6 * 60e3 // the look-back marker moves in 6-minute steps, the gauge's own
const CARD_W = 184 // the look-back card (index.css .look-card)
const CARD_H = 112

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
  // Look back: the now line can be pulled back through the past day to compare what the
  // gauge measured with what was predicted. `scrub` is that moment (ms), or null at now.
  const [scrub, setScrub] = useState(null)
  const [scrubbing, setScrubbing] = useState(false)
  const pending = useRef(null) // the latest pointer position, applied once a frame
  const [scrollX, setScrollX] = useState(null) // where the graph is scrolled, while the card is open

  const start = now.getTime() - PAST_H * 3600e3
  const end = now.getTime() + FUTURE_H * 3600e3

  // The time scale under the graph, drawn like the border scale of a chart: the whole
  // day-back-to-week-ahead span in miniature, with a window over the part in view.
  // The window follows the graph through refs, so scrolling doesn't redraw the graph.
  const railW = Math.max(0, view - RAIL_GAP)
  const k = width > 0 ? railW / width : 0 // rail px per graph px
  const rail = useRef(null)
  const thumb = useRef(null)
  const railDrag = useRef(null)
  const timeAt = (px) => start + ((px - PAD.left) / (width - PAD.left - PAD.right)) * (end - start)
  const whenText = (t) => formatAtStation(new Date(t), offsetAt(events, t), { weekday: 'short', hour: 'numeric', minute: '2-digit' })
  const moveThumb = (left) => {
    if (thumb.current) thumb.current.style.transform = `translateX(${(left * k).toFixed(1)}px)`
    if (rail.current) {
      rail.current.setAttribute('aria-valuenow', String(Math.round(left)))
      rail.current.setAttribute('aria-valuetext', `Showing ${whenText(Math.max(start, timeAt(left)))} to ${whenText(Math.min(end, timeAt(left + view)))}`)
    }
  }
  useEffect(() => { moveThumb(scroller.current?.scrollLeft ?? 0) })
  const railTo = (clientX, grab) => {
    const el = scroller.current
    if (!el || !rail.current || !k) return
    el.scrollLeft = (clientX - rail.current.getBoundingClientRect().left) / k - grab
  }
  const railHandlers = {
    onPointerDown: (e) => {
      if (e.button > 0 || !k) return
      e.preventDefault()
      const px = e.clientX - e.currentTarget.getBoundingClientRect().left
      const at = (scroller.current?.scrollLeft ?? 0) * k
      const onThumb = px >= at && px <= at + view * k
      // Grab the window where it was touched; a touch elsewhere brings the window's middle there.
      const grab = onThumb ? (px - at) / k : view / 2
      railDrag.current = { grab }
      railTo(e.clientX, grab)
      e.currentTarget.setPointerCapture(e.pointerId)
      e.currentTarget.classList.add('dragging')
    },
    onPointerMove: (e) => { if (railDrag.current) railTo(e.clientX, railDrag.current.grab) },
    onPointerUp: (e) => { railDrag.current = null; e.currentTarget.classList.remove('dragging') },
    onKeyDown: (e) => {
      const el = scroller.current
      if (!el) return
      const step = { ArrowRight: 3, ArrowLeft: -3, PageDown: 24, PageUp: -24 }[e.key]
      if (step) el.scrollBy({ left: step * pxPerHour, behavior: 'smooth' })
      else if (e.key === 'Home') el.scrollTo({ left: 0, behavior: 'smooth' })
      else if (e.key === 'End') el.scrollTo({ left: width, behavior: 'smooth' })
      else return
      e.preventDefault()
    },
  }
  railHandlers.onPointerCancel = railHandlers.onPointerUp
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

  // ----- Look back -----
  const nowMs = now.getTime()
  const earliest = Math.max(start, measured.length ? measured[0][0] : start)
  const clampScrub = (t) => {
    const snapped = Math.round(t / SNAP) * SNAP
    if (snapped >= nowMs - SNAP / 2) return null // back at now
    return Math.max(Math.ceil(earliest / SNAP) * SNAP, snapped)
  }
  const predAt = (t) => seriesAt(predicted, t) ?? heightAt(events, new Date(t))
  const obsAt = (t) => (observed?.length ? seriesAt(observed, t) : null)
  const at = scrub ?? nowMs
  const scrubX = x(at)
  const look = scrub == null ? null : { t: scrub, obs: obsAt(scrub), pred: predAt(scrub) }
  if (look) look.diff = look.obs != null && look.pred != null ? look.obs - look.pred : null
  const lookWhen = (t) => formatAtStation(new Date(t), offsetAt(events, t), { weekday: 'short', hour: 'numeric', minute: '2-digit' })
  const lookText = look
    ? `${lookWhen(look.t)}: ${look.obs != null ? `observed ${ft(look.obs)}, ` : 'no gauge reading, '}predicted ${look.pred != null ? ft(look.pred) : 'unknown'}${look.diff != null ? `, ${diffText(look.diff)}` : ''}`
    : `Now. Drag back to compare what the gauge measured with what was predicted.`
  // Pointer: where on the graph, as a time. Near the left edge the graph scrolls back too.
  const fromPointer = (clientX) => {
    const el = scroller.current
    if (!el) return
    const box = el.getBoundingClientRect()
    const raw = clientX - box.left
    if (raw < 24) el.scrollLeft -= 4
    else if (raw > box.width - 24) el.scrollLeft += 4
    const rel = Math.min(box.width - 10, Math.max(10, raw)) // the marker stays in view
    setScrollX(el.scrollLeft)
    setScrub(clampScrub(timeAt(el.scrollLeft + rel)))
  }
  const gripHandlers = {
    onPointerDown: (e) => {
      if (e.button > 0) return
      e.stopPropagation() // not a drag of the whole graph
      e.preventDefault()
      e.currentTarget.setPointerCapture(e.pointerId)
      setScrubbing(true)
    },
    onPointerMove: (e) => {
      if (!scrubbing) return
      e.stopPropagation()
      const first = pending.current == null
      pending.current = e.clientX
      if (first) {
        requestAnimationFrame(() => {
          const cx = pending.current
          pending.current = null
          if (cx != null) fromPointer(cx)
        })
      }
    },
    onPointerUp: (e) => {
      e.stopPropagation()
      setScrubbing(false)
    },
    onKeyDown: (e) => {
      const base = scrub ?? nowMs
      const stepMin = e.shiftKey ? 60 : 6
      const move = { ArrowLeft: -stepMin, ArrowDown: -stepMin, ArrowRight: stepMin, ArrowUp: stepMin, PageUp: -60, PageDown: 60 }[e.key]
      if (move != null) setScrub(clampScrub(base + move * 60e3))
      else if (e.key === 'Home') setScrub(clampScrub(earliest))
      else if (e.key === 'End' || e.key === 'Escape') setScrub(null)
      else return
      e.preventDefault()
    },
  }
  gripHandlers.onPointerCancel = gripHandlers.onPointerUp
  // The card is drawn over the whole chart (not clipped by the scrolling part): beside the
  // marker where there is room, else over it, above or below whichever part keeps both dots clear.
  const inView = scrubX - (scrollX ?? scroller.current?.scrollLeft ?? homeLeft)
  let card = null
  if (look && inView >= 0 && inView <= view) {
    const mx = AXIS_W + inView
    const roomLeft = mx - 20 - CARD_W >= 0
    const roomRight = mx + 20 + CARD_W <= full
    let left
    let cardTop = 30
    if (roomLeft && (!roomRight || inView > view / 2)) left = mx - 20 - CARD_W
    else if (roomRight) left = mx + 20
    else {
      left = Math.min(full - CARD_W, Math.max(0, mx - CARD_W / 2))
      const dots = [look.obs, look.pred].filter((v) => v != null).map(y)
      if (dots.length && Math.min(...dots) < cardTop + CARD_H + 8) cardTop = Math.max(cardTop, Math.max(...dots) + 12)
      if (cardTop + CARD_H > HEIGHT) cardTop = 30 // no clear space: keep it at the top
    }
    card = { left, top: cardTop }
  }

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
          moveThumb(e.currentTarget.scrollLeft)
          if (scrub != null) setScrollX(e.currentTarget.scrollLeft)
        }}
        {...dragHandlers}
      >
      <div className="chart-canvas" style={{ width, height: HEIGHT }}>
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
        {look && (
          <g className="look" aria-hidden="true">
            <line x1={scrubX} x2={scrubX} y1={22} y2={bottom} className="look-line" />
            {look.pred != null && <circle cx={scrubX} cy={y(look.pred)} r="5" className="look-pred" strokeWidth="2.5" />}
            {look.obs != null && <circle cx={scrubX} cy={y(look.obs)} r="5.5" className="look-obs" strokeWidth="2" />}
          </g>
        )}
      </svg>
      {/* The handle: on the now line until pulled back, then on the look-back marker. */}
      <div
        className={`look-grip${scrubbing ? ' active' : ''}${look ? ' out' : ''}`}
        style={{ left: scrubX, top: 20, height: Math.max(40, bottom - 20) }}
        role="slider"
        tabIndex={0}
        aria-label="Look back: drag the now line back to compare what the gauge measured with what was predicted"
        aria-valuemin={Math.round(earliest)}
        aria-valuemax={nowMs}
        aria-valuenow={Math.round(at)}
        aria-valuetext={lookText}
        {...gripHandlers}
      >
        <span className="look-knob" aria-hidden="true">‹</span>
      </div>
      </div>
      </div>
      {card && (
        <div className="look-card" style={{ left: card.left, top: card.top, width: CARD_W }} onPointerDown={(e) => e.stopPropagation()}>
          <div className="look-when">{lookWhen(look.t)}</div>
          <div className="look-row obs"><i aria-hidden="true">●</i> Observed <b>{look.obs != null ? ft(look.obs) : '—'}</b></div>
          <div className="look-row pred"><i aria-hidden="true">○</i> Predicted <b>{look.pred != null ? ft(look.pred) : '—'}</b></div>
          <div className="look-diff">{look.diff != null ? diffText(look.diff).replace(/^\w/, (c) => c.toUpperCase()) : observed?.length ? 'No gauge reading then' : 'No tide gauge here'}</div>
          <button type="button" className="look-close" onClick={() => setScrub(null)} aria-label="Back to now">×</button>
        </div>
      )}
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
      {k > 0 && (() => {
        // 6-hour blocks, alternately dark and light by the station's clock, as on a chart's border.
        const edges = [0, ...ticks.map((tk) => x(tk.t) * k), railW]
        const firstHour = ticks.length ? new Date(ticks[0].t.getTime() + offsetAt(events, ticks[0].t)).getUTCHours() : 0
        const blocks = edges.slice(0, -1).map((x0, i) => ({ x0, x1: edges[i + 1], dark: (((firstHour / 6) + i + 1) % 2) === 0 }))
        const nowRail = x(now.getTime()) * k
        return (
          <div className="chart-rail" style={{ marginLeft: AXIS_W, width: railW }}>
            <div
              ref={rail}
              className="rail-track"
              role="slider"
              tabIndex={0}
              aria-label="Move the tide graph through time"
              aria-valuemin={0}
              aria-valuemax={Math.max(0, Math.round(width - view))}
              {...railHandlers}
            >
              <svg className="rail-scale" width={railW} height="12" aria-hidden="true">
                {blocks.map((b) => <rect key={b.x0} x={b.x0} y="0.5" width={Math.max(0, b.x1 - b.x0)} height="11" className={b.dark ? 'rail-block dark' : 'rail-block'} />)}
                <rect x="0.5" y="0.5" width={railW - 1} height="11" className="rail-frame" />
                <line x1={nowRail} x2={nowRail} y1="-3" y2="15" className="rail-now" />
              </svg>
              <div ref={thumb} className="rail-thumb" style={{ width: view * k }} aria-hidden="true"><i /><i /><i /></div>
            </div>
            <div className="rail-days" aria-hidden="true">
              {ticks.filter((tk) => tk.midnight && x(tk.t) * k < railW - 44).map((tk) => ( // no label where it wouldn't fit
                <span key={tk.t.getTime()} style={{ left: x(tk.t) * k }}>{formatAtStation(tk.t, offsetAt(events, tk.t), { weekday: 'short', day: 'numeric' })}</span>
              ))}
            </div>
          </div>
        )
      })()}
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
