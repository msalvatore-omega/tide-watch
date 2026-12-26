// "How unusual is this?" as a picture: a scale from the lowest to the highest water
// ever observed here, with today's height and flood stage marked. The sentences
// (last time this high/low, last flood, record dates) open on tap.
import Icon from './Icon.jsx'
import { Explain } from './Explain.jsx'
import { ft, hNum, stationDate, formatAtStation } from '../tides.js'

const DAY = 86400e3

function formatDate(time, offsetMs, monthOnly) {
  const d = new Date(time.getTime() + offsetMs)
  return d.toLocaleDateString([], { timeZone: 'UTC', month: monthOnly ? 'long' : 'short', day: monthOnly ? undefined : 'numeric', year: 'numeric' })
}
const year = (time, offsetMs) => new Date(time.getTime() + offsetMs).getUTCFullYear()

function relative(time, now, offsetMs) {
  const days = (now - time) / DAY
  // "today" and "yesterday" go by the station's calendar, not by hours
  const ahead = (Date.parse(stationDate(now, offsetMs)) - Date.parse(stationDate(time, offsetMs))) / DAY
  if (ahead <= 0) return 'today'
  if (ahead === 1) return 'yesterday'
  if (days < 14) return `${Math.round(days)} days ago`
  if (days < 60) return `${Math.round(days / 7)} weeks ago`
  if (days < 730) return `${Math.round(days / 30.4)} months ago`
  return `${Math.floor(days / 365.25)} years ago`
}

/** Record low … record high, with markers for now and minor flood stage. */
function RecordScale({ level, records, flood, offsetMs }) {
  const lo = records.low.height
  const hi = records.high.height
  const pct = (v) => Math.min(100, Math.max(0, ((v - lo) / (hi - lo)) * 100))
  return (
    <div className="scale" role="img" aria-label={`Scale from the lowest observed water, ${ft(lo)} in ${year(records.low.time, offsetMs)}, to the highest, ${ft(hi)} in ${year(records.high.time, offsetMs)}. Now ${ft(level)}${flood ? `; minor flood stage ${ft(flood.minor)}` : ''}.`}>
      <div className="scale-bar" aria-hidden="true">
        {flood && <div className="scale-flood" style={{ left: `${pct(flood.minor)}%` }} />}
        {flood && <div className="scale-flood-tick" style={{ left: `${pct(flood.minor)}%` }}><span>flood {hNum(flood.minor)}</span></div>}
        <div className="scale-now" style={{ left: `${pct(level)}%` }}><span>{ft(level)}</span></div>
      </div>
      <div className="scale-ends" aria-hidden="true">
        <span>▼ {hNum(lo)} · {year(records.low.time, offsetMs)}</span>
        <span>{year(records.high.time, offsetMs)} · {hNum(hi)} ▲</span>
      </div>
    </div>
  )
}

export default function HistoryFacts({ history, height = null, flood, now, offsetMs, open = false }) {
  if (history.status === 'loading') return <div className="panel history"><p className="hint history-loading"><Icon name="history" /> Searching records…</p></div>
  if (history.status !== 'ok') return null
  const { level, dir, current, lastFlood, records } = history.data
  const date = (r) => formatDate(r.time, offsetMs, r.monthOnly)
  const word = dir === 'high' ? 'high' : 'low'
  const Word = dir === 'high' ? 'Highest' : 'Lowest'
  // Months with no checked records yet, which weren't searched: only "since at least" is known.
  const knownSince = (r) => (r?.unsearched ? date({ time: r.unsearched.to, monthOnly: true }) : null)

  let currentFact
  if (!current && !records) {
    currentFact = null // no long-term records for this gauge: can't say how unusual this is
  } else if (current?.unsearched) {
    currentFact = (
      <>
        <Icon name={dir === 'high' ? 'trendUp' : 'trendDown'} /> <strong>{Word} observed water since at least {knownSince(current)}</strong>
        {current.time
          ? <>; before a gap in the checked records, it {dir === 'high' ? 'reached' : 'fell to'} {ft(current.height)} on {date(current)}.</>
          : <>; NOAA's checked records for the months before then aren't out yet.</>}
      </>
    )
  } else if (!current) {
    currentFact = <><Icon name={dir === 'high' ? 'trendUp' : 'trendDown'} /> <strong>The {word}est water observed since records began{records ? ` in ${records.since}` : ''}.</strong></>
  } else if (now - current.time < 3 * DAY) {
    currentFact = <><Icon name="calm" /> Nothing unusual: the tide last stood this {word} ({ft(level)}) {relative(current.time, now, offsetMs)}.</>
  } else {
    currentFact = (
      <>
        <Icon name={dir === 'high' ? 'trendUp' : 'trendDown'} /> <strong>{dir === 'high' ? 'Highest' : 'Lowest'} observed water since {date(current)}</strong> ({relative(current.time, now, offsetMs)}),
        when it {dir === 'high' ? 'reached' : 'fell to'} {ft(current.height)}.
      </>
    )
  }

  // One-line verdict; the sentences open on tap.
  const headline = !current && !records ? 'Records'
    : current?.unsearched ? `${Word} since at least ${knownSince(current)}`
    : !current ? `${dir === 'high' ? 'Highest' : 'Lowest'} on record`
    : now - current.time < 3 * DAY ? 'Nothing unusual'
    : `${dir === 'high' ? 'Highest' : 'Lowest'} since ${date(current)}`
  const unusual = current?.unsearched ? true : current ? now - current.time >= 3 * DAY : Boolean(records)

  return (
    <details className="panel history" open={open || undefined}>
      <summary>
        <Icon name="history" /> <strong className="history-title">History</strong>
        <span className={unusual ? 'history-headline unusual' : 'history-headline'}>{headline}</span>
      </summary>
      {records && <RecordScale level={level} records={records} flood={flood} offsetMs={offsetMs} />}
      <ul className="facts">
        {currentFact && <li>{currentFact}</li>}
        {flood && (
          <li>
            {height != null && height >= flood.minor
              ? <><Icon name="wave" /> At flood stage now: {ft(height)} (minor flood stage is {ft(flood.minor)}).</>
              : lastFlood?.time && relative(lastFlood.time, now, offsetMs) === 'today'
              ? <><Icon name="wave" /> Last at flood stage ({ft(flood.minor)}) today, at {formatAtStation(lastFlood.time, offsetMs)}.</>
              : lastFlood?.unsearched
              ? <><Icon name="wave" /> Not at flood stage ({ft(flood.minor)}) since at least {knownSince(lastFlood)}{lastFlood.time ? <>; before a gap in the checked records, it reached {ft(lastFlood.height)} on {date(lastFlood)}.</> : '.'}</>
              : lastFlood
              ? <><Icon name="wave" /> Last reached flood stage ({ft(flood.minor)}) {relative(lastFlood.time, now, offsetMs)}, on {date(lastFlood)}: {ft(lastFlood.height)}.</>
              : records ? <><Icon name="wave" /> Has not reached flood stage ({ft(flood.minor)}) since records began in {records.since}.</> : <><Icon name="wave" /> No flood stage on record in recent months.</>}
          </li>
        )}
        {records && <li><Icon name="record" /> Highest observed {ft(records.high.height)} on {date(records.high)} · lowest {ft(records.low.height)} on {date(records.low)}.</li>}
      </ul>
      <div className="hint small-print">NOAA verified observations on today's chart datum. <Explain id="history" /></div>
    </details>
  )
}
