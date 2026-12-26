import { describe, it, expect } from 'vitest'
import { createElement } from 'react'
import { renderToString } from 'react-dom/server'
import { useGaugeListed } from '../src/live.js'

const Probe = ({ station, wanted }) => createElement('i', null, String(useGaugeListed(station, wanted)))

describe('whether a silent station is meant to have a gauge', () => {
  it('is unknown, not a crash, while the station\'s details are still loading', () => {
    expect(renderToString(createElement(Probe, { station: null, wanted: true }))).toBe('<i>null</i>')
    expect(renderToString(createElement(Probe, { station: { id: '8574070' }, wanted: true }))).toBe('<i>null</i>')
  })
})
