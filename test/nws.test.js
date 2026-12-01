import { describe, it, expect } from 'vitest'
import { currentAlerts } from '../src/nws.js'

const NOW = new Date('2026-11-30T15:00:00Z')
const alert = (props) => ({ properties: { status: 'Actual', messageType: 'Alert', severity: 'Moderate', event: 'Gale Warning', id: 'a', ...props } })

describe('National Weather Service warnings in force', () => {
  it('keeps a warning with no end time, with no "until"', () => {
    const [a] = currentAlerts([alert({ ends: null, expires: undefined })], NOW)
    expect(a.event).toBe('Gale Warning')
    expect(a.ends).toBeNull()
  })
  it('drops a warning that has ended, keeps one still running', () => {
    expect(currentAlerts([alert({ ends: '2026-11-30T14:00:00Z' })], NOW)).toHaveLength(0)
    const [a] = currentAlerts([alert({ ends: null, expires: '2026-11-30T18:00:00Z' })], NOW)
    expect(a.ends.toISOString()).toBe('2026-11-30T18:00:00.000Z')
  })
  it('treats an unreadable end time as no end time', () => {
    const [a] = currentAlerts([alert({ ends: 'soon' })], NOW)
    expect(a.ends).toBeNull()
  })
})
