// Look back on the Week page: the now line on today's curve has the same round handle as
// the Now graph, and yesterday has one resting at the end of its day. Drag either back to
// compare observed with predicted.
import { useRef, useState } from 'react'
import { formatAtStation } from '../tides.js'
import LookCard, { lookAt, lookText, lookKey, clampLook, CARD_W, CARD_H } from './LookCard.jsx'

/**
 * Laid over a day's strip. `start` is that day's midnight at the station and `end` where
 * the handle rests: now, or the end of yesterday (ms). `at` is the moment looked at on this
 * day, or null; `x` and `y` place a time and a height on the strip. `before` and `after`
 * are the widths of the columns on either side, which the card may cover.
 */
export default function WeekLook({ start, end, yesterday = false, at, setAt, width, height, x, y, events, observed, predicted, offsetMs, before, after }) {
  const [active, setActive] = useState(false)
  const box = useRef(null)
  const earliest = Math.max(start, observed?.length ? observed[0].time.getTime() : start)
  if (end - earliest < 12 * 60e3) return null // just after midnight: nothing to look back at

  const t = at == null ? end : Math.max(at, earliest)
  const look = at == null ? null : lookAt(t, { observed, predicted, events })
  const when = formatAtStation(new Date(t), offsetMs, { weekday: 'short', hour: 'numeric', minute: '2-digit' })
  const mx = x(t)

  const toPointer = (clientX) => {
    const r = box.current.getBoundingClientRect()
    setAt(clampLook(start + ((clientX - r.left) / width) * 86400e3, earliest, end))
  }
  const release = () => setActive(false)

  let card = null
  if (look) {
    if (mx + 20 + CARD_W <= width + after) card = { left: mx + 20, top: -8 }
    else if (mx - 20 - CARD_W >= -before) card = { left: mx - 20 - CARD_W, top: -8 }
    // no room either side (a narrow phone): just under the day, over the next one
    else card = { left: Math.min(width + after - CARD_W, Math.max(-before, mx - CARD_W / 2)), top: height + 4 }
    card.minHeight = CARD_H - 8
  }

  return (
    <div ref={box} className={look ? 'week-look open no-print' : 'week-look no-print'} style={{ width, height }}>
      {look && (
        <svg className="look-over chart" width={width} height={height} aria-hidden="true">
          <line x1={mx} x2={mx} y1="4" y2={height - 4} className="look-line" />
          {look.pred != null && <circle cx={mx} cy={y(look.pred)} r="4.5" className="look-pred" strokeWidth="2.5" />}
          {/* the water observed; in a surge it can stand off the row's scale: an arrow says which way */}
          {look.obs != null && (y(look.obs) < 30
            ? <path d={`M${mx - 6.5} 39 h13 l-6.5 -11 z`} className="look-obs off" strokeWidth="2" />
            : y(look.obs) > height - 6
              ? <path d={`M${mx - 6.5} ${height - 15} h13 l-6.5 11 z`} className="look-obs off" strokeWidth="2" />
              : <circle cx={mx} cy={y(look.obs)} r="5" className="look-obs" strokeWidth="2" />)}
        </svg>
      )}
      <div
        className={`look-grip small${active ? ' active' : ''}${look || yesterday ? ' out' : ''}`}
        style={{ left: mx, top: 0, height }}
        role="slider"
        tabIndex={0}
        aria-label={`Look back through ${yesterday ? 'yesterday: drag the handle' : 'today: drag the now line'} back to compare what the gauge measured with what was predicted`}
        aria-valuemin={Math.round(earliest)}
        aria-valuemax={Math.round(end)}
        aria-valuenow={Math.round(t)}
        aria-valuetext={lookText(look, when, yesterday ? 'End of yesterday' : 'Now')}
        onPointerDown={(e) => {
          if (e.button > 0) return
          e.preventDefault()
          e.currentTarget.setPointerCapture(e.pointerId)
          setActive(true)
        }}
        onPointerMove={(e) => { if (active) toPointer(e.clientX) }}
        onPointerUp={release}
        onPointerCancel={release}
        onKeyDown={(e) => {
          const step = lookKey(e)
          if (step == null) return
          e.preventDefault()
          setAt(step === 'now' ? null : clampLook(step === -Infinity ? earliest : t + step * 60e3, earliest, end))
        }}
      >
        <span className="look-knob" aria-hidden="true">‹</span>
      </div>
      {card && <LookCard look={look} when={when} style={card} hasGauge={Boolean(observed?.length)} onClose={() => setAt(null)} closeLabel={yesterday ? 'Close' : 'Back to now'} />}
    </div>
  )
}
