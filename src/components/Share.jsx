// Share the tide: a picture card plus a link where the device supports it, otherwise
// the link and a line of text, otherwise the link is copied.
import { useEffect, useRef, useState } from 'react'

/** Draw a simple card (no outside images, so it works offline), in the app's chart-room look. */
async function drawCard({ title, big, state, lines, footer }) {
  // Use the app's own figures face for the numbers once it has loaded.
  try { await Promise.all(['700 200px "Barlow Condensed"', '600 60px "Barlow Condensed"', '500 40px "IBM Plex Sans"', '600 40px "IBM Plex Sans"'].map((f) => document.fonts.load(f))) } catch { /* system fonts */ }
  const c = document.createElement('canvas')
  c.width = 1080; c.height = 1080
  const g = c.getContext('2d')
  if (!g.roundRect) g.roundRect = (x, y, w, h) => g.rect(x, y, w, h) // older browsers: square corners
  const INK = '#0f2231', MUTED = '#51636f', SEA = '#1f6f8b', SHALLOW = '#d7e9ef'
  g.fillStyle = '#edf1f2'; g.fillRect(0, 0, 1080, 1080)
  // the card
  g.fillStyle = '#ffffff'
  g.beginPath(); g.roundRect(60, 60, 960, 960, 48); g.fill()
  // water along the foot, with a gentle tide curve for its top
  g.save(); g.beginPath(); g.roundRect(60, 60, 960, 960, 48); g.clip()
  g.beginPath(); g.moveTo(60, 700)
  for (let x = 60; x <= 1020; x += 8) g.lineTo(x, 700 - 34 * Math.sin(((x - 60) / 960) * Math.PI * 2.2))
  g.lineTo(1020, 1020); g.lineTo(60, 1020); g.closePath()
  g.fillStyle = SHALLOW; g.fill()
  g.beginPath(); g.moveTo(60, 700)
  for (let x = 60; x <= 1020; x += 8) g.lineTo(x, 700 - 34 * Math.sin(((x - 60) / 960) * Math.PI * 2.2))
  g.setLineDash([16, 12]); g.lineWidth = 5; g.strokeStyle = SEA; g.stroke(); g.setLineDash([])
  g.restore()
  const font = (px, weight, face) => { g.font = `${weight} ${px}px ${face === 'fig' ? '"Barlow Condensed", "Arial Narrow"' : '"IBM Plex Sans"'}, system-ui, sans-serif` }
  g.textAlign = 'left'
  g.fillStyle = MUTED; font(34, 600); g.fillText('HEIGHT OF TIDE', 120, 170)
  g.fillStyle = INK; font(68, 700, 'fig'); g.fillText(title.length > 30 ? `${title.slice(0, 29)}…` : title, 120, 250)
  font(260, 700, 'fig'); g.fillText(big, 110, 500)
  g.fillStyle = INK; font(48, 600); g.fillText(state, 120, 590)
  font(46, 600, 'fig')
  lines.forEach((l, i) => g.fillText(l, 120, 820 + i * 64))
  g.fillStyle = MUTED; font(28, 500); g.fillText(footer, 120, 975)
  return new Promise((res) => c.toBlob(res, 'image/png'))
}

export default function Share({ card, text, url }) {
  const [note, setNote] = useState('')
  const flash = (m) => { setNote(m); setTimeout(() => setNote(''), 2500) }
  // Draw the picture ahead of time, whenever its figures change. Browsers (Safari above
  // all) allow the share sheet only straight after a tap, so nothing slow may run between
  // the tap and the share; if the picture isn't ready yet, the link goes alone.
  const picture = useRef(null)
  const cardKey = JSON.stringify(card)
  useEffect(() => {
    if (!navigator.share) return
    let current = true
    picture.current = null
    drawCard(JSON.parse(cardKey))
      .then((blob) => { if (current && blob) picture.current = new File([blob], 'tide.png', { type: 'image/png' }) })
      .catch(() => { /* share without the picture */ })
    return () => { current = false }
  }, [cardKey])
  const share = async () => {
    try {
      if (navigator.share) {
        const file = picture.current
        const files = file && navigator.canShare?.({ files: [file] }) ? [file] : undefined
        await navigator.share({ title: 'Tidely', text, url, ...(files ? { files } : {}) })
        return
      }
      await navigator.clipboard.writeText(`${text}\n${url}`)
      flash('Copied')
    } catch (e) {
      if (e?.name === 'AbortError') return // the user closed the share sheet
      flash('Couldn’t share')
    }
  }
  return (
    <button type="button" className="star share" onClick={share} aria-label="Share this tide">
      {note ? <span className="share-note" role="status">{note}</span> : (
        <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 15V3M7 8l5-5 5 5M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7" />
        </svg>
      )}
    </button>
  )
}
