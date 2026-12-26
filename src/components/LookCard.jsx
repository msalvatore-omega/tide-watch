// Look back: what the gauge measured against what was predicted, at one moment in the
// past. Shared by the Now graph and today's curve on the Week page.
import { ft, seriesAt, heightAt, GAUGE_GAP_MS } from '../tides.js'
import { diffText } from '../surge.js'

export const LOOK_SNAP = 6 * 60e3 // the marker moves in 6-minute steps, the gauge's own
export const CARD_W = 184 // the card's size (index.css .look-card)
export const CARD_H = 112

/** { t, obs, pred, diff } at time t (ms); obs is null where the gauge has no reading. */
export function lookAt(t, { observed, predicted, events }) {
  const obs = observed?.length ? seriesAt(observed, t, GAUGE_GAP_MS) : null
  const pred = seriesAt(predicted, t) ?? heightAt(events, new Date(t))
  return { t, obs, pred, diff: obs != null && pred != null ? obs - pred : null }
}

/** A dragged-to time on the 6-minute marks, no earlier than `earliest`; null once back at now. */
export function clampLook(t, earliest, now) {
  const snapped = Math.round(t / LOOK_SNAP) * LOOK_SNAP
  if (snapped >= now - LOOK_SNAP / 2) return null
  return Math.max(Math.ceil(earliest / LOOK_SNAP) * LOOK_SNAP, snapped)
}

/** The same as a sentence, for screen readers. */
export function lookText(look, when, rest = 'Now') {
  if (!look) return `${rest}. Drag back to compare what the gauge measured with what was predicted.`
  return `${when}: ${look.obs != null ? `observed ${ft(look.obs)}, ` : 'no gauge reading, '}predicted ${look.pred != null ? ft(look.pred) : 'unknown'}${look.diff != null ? `, ${diffText(look.diff)}` : ''}`
}

/** Minutes to move for a key press on the handle; 'now' to go back to now; null for other keys. */
export function lookKey(e) {
  if (e.key === 'End' || e.key === 'Escape') return 'now'
  if (e.key === 'Home') return -Infinity
  const step = e.shiftKey ? 60 : 6
  return { ArrowLeft: -step, ArrowDown: -step, ArrowRight: step, ArrowUp: step, PageUp: -60, PageDown: 60 }[e.key] ?? null
}

export default function LookCard({ look, when, style, hasGauge, onClose, closeLabel = 'Back to now' }) {
  return (
    <div className="look-card" style={{ width: CARD_W, ...style }} onPointerDown={(e) => e.stopPropagation()}>
      <div className="look-when">{when}</div>
      <div className="look-row obs"><i aria-hidden="true">●</i> Observed <b>{look.obs != null ? ft(look.obs) : '—'}</b></div>
      <div className="look-row pred"><i aria-hidden="true">○</i> Predicted <b>{look.pred != null ? ft(look.pred) : '—'}</b></div>
      <div className="look-diff">{look.diff != null ? diffText(look.diff).replace(/^\w/, (c) => c.toUpperCase()) : hasGauge ? 'No gauge reading then' : 'No tide gauge here'}</div>
      <button type="button" className="look-close" onClick={onClose} aria-label={closeLabel}>×</button>
    </div>
  )
}
