// Whether a CSS media query matches, kept up to date as the window is resized or the
// phone turned.
import { useSyncExternalStore } from 'react'

/** Wide screens get the desktop layout: side-by-side panels and lists. */
export const DESKTOP = '(min-width: 1080px)'
/** Room for a taller tide graph: tablets and desktops, not a phone on its side. */
export const ROOMY = '(min-width: 700px) and (min-height: 620px)'

export function useMedia(query) {
  return useSyncExternalStore(
    (onChange) => {
      if (typeof matchMedia !== 'function') return () => {}
      const m = matchMedia(query)
      m.addEventListener('change', onChange)
      return () => m.removeEventListener('change', onChange)
    },
    () => (typeof matchMedia === 'function' ? matchMedia(query).matches : false),
    () => false,
  )
}
