// Light or dark. By default Tidely follows the device's own setting; the choice
// under Settings on the Info page overrides it and is remembered on this device. The stylesheet keys off
// <html data-theme="light|dark">, which a small script in index.html sets before the
// first paint so the page never flashes the wrong colours.
import { useSyncExternalStore } from 'react'

const KEY = 'tidely.theme'
const listeners = new Set()
const media = typeof matchMedia === 'function' ? matchMedia('(prefers-color-scheme: dark)') : null

const readPref = () => {
  try {
    const v = localStorage.getItem(KEY)
    return v === 'light' || v === 'dark' ? v : null
  } catch {
    return null
  }
}

let pref = readPref() // 'light' | 'dark' | null (follow the device)

/** The theme in force: the chosen one, else the device's. */
export const currentTheme = () => pref ?? (media?.matches ? 'dark' : 'light')
export const isDark = () => currentTheme() === 'dark'

function apply() {
  if (typeof document === 'undefined') return
  const theme = currentTheme()
  const root = document.documentElement
  root.dataset.theme = theme
  root.style.colorScheme = theme
  // The browser bar colour follows the theme in force, not just the device.
  for (const meta of document.querySelectorAll('meta[name="theme-color"]')) {
    meta.content = theme === 'dark' ? '#08141d' : '#edf1f2'
  }
  for (const f of listeners) f()
}

media?.addEventListener('change', () => { if (!pref) apply() })
apply()

/** 'light' or 'dark' to choose, null to follow the device again. */
export function setThemePref(next) {
  pref = next === 'light' || next === 'dark' ? next : null
  try {
    if (pref) localStorage.setItem(KEY, pref)
    else localStorage.removeItem(KEY)
  } catch { /* still applies for this visit */ }
  apply()
}

const subscribe = (f) => { listeners.add(f); return () => listeners.delete(f) }
const snapshot = () => `${pref ?? 'auto'}:${currentTheme()}`

/** { theme: 'light' | 'dark', chosen: boolean } — re-renders when either changes. */
export function useTheme() {
  const [chosen, theme] = useSyncExternalStore(subscribe, snapshot, () => 'auto:light').split(':')
  return { theme, chosen: chosen !== 'auto' }
}
