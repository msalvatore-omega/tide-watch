// Look back on the Week page: the now line on today's curve has the same round handle as
// the Now graph. Drag it back through today to compare observed with predicted.
import { useRef, useState } from 'react'
import { formatAtStation } from '../tides.js'
import LookCard, { lookAt, lookText, lookKey, clampLook, CARD_W, CARD_H } from './LookCard.jsx'

/**
 * Laid over today's strip. `start` is the station's midnight (ms); `x` and `y` place a
 * time and a height on the strip. `before` and `after` are the widths of the columns on
 * either side, which the card may cover.
 */
export default function WeekLook({ start, now, width, height, x, y, events, observed, predicted, offsetMs, before, after }) {
  const [at, setAt] = useState(null) // the moment looked at (ms), or null at now
  const [active, setActive] = useState(false)
  const box = useRef(null)
  const nowMs = now.getTime()
  const earliest = Math.max(start, observed?.length ? observed[0].time.getTime() : start)
  if (nowMs - earliest < 12 * 60e3) return null // just after midnight: nothing to look back at

  const t = at == null ? nowMs : Math.max(at, earliest)
  const look = at == null ? null : lookAt(t, { observed, predicted, events })
  const when = formatAtStation(new Date(t), offsetMs, { weekday: 'short', hour: 'numeric', minute: '2-digit' })
  const mx = x(t)

  const toPointer = (clientX) => {
    const r = box.current.getBoundingClientRect()
    setAt(clampLook(start + ((clientX - r.left) / width) * 86400e3, earliest, nowMs))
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
    <div ref={box} className="week-look no-print" style={{ width, height }}>
      {look && (
        <svg className="look-over chart" width={width} height={height} aria-hidden="true">
          <line x1={mx} x2={mx} y1="4" y2={height - 4} className="look-line" />
          {look.pred != null && <circle cx={mx} cy={y(look.pred)} r="4.5" className="look-pred" strokeWidth="2.5" />}
          {look.obs != null && <circle cx={mx} cy={Math.min(height - 6, Math.max(6, y(look.obs)))} r="5" className="look-obs" strokeWidth="2" />}
        </svg>
      )}
      <div
        className={`look-grip small${active ? ' active' : ''}${look ? ' out' : ''}`}
        style={{ left: mx, top: 0, height }}
        role="slider"
        tabIndex={0}
        aria-label="Look back through today: drag the now line back to compare what the gauge measured with what was predicted"
        aria-valuemin={Math.round(earliest)}
        aria-valuemax={nowMs}
        aria-valuenow={Math.round(t)}
        aria-valuetext={lookText(look, when)}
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
          setAt(step === 'now' ? null : clampLook(step === -Infinity ? earliest : t + step * 60e3, earliest, nowMs))
        }}
      >
        <span className="look-knob" aria-hidden="true">‹</span>
      </div>
      {card && <LookCard look={look} when={when} style={card} hasGauge={Boolean(observed?.length)} onClose={() => setAt(null)} />}
    </div>
  )
}
