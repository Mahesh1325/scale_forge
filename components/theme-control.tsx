'use client'

import { useSyncExternalStore } from 'react'

const storageKey = 'scaleforge.theme'
const changeEvent = 'scaleforge-themechange'
type Theme = 'system' | 'light' | 'dark'

function preference(value?: string | null): Theme {
  return value === 'light' || value === 'dark' ? value : 'system'
}

function getTheme() {
  return preference(document.documentElement.dataset.theme)
}

function applyTheme(theme: Theme) {
  if (theme === 'system') delete document.documentElement.dataset.theme
  else document.documentElement.dataset.theme = theme
}

function subscribe(onChange: () => void) {
  function onStorage(event: StorageEvent) {
    if (event.key !== storageKey && event.key !== null) return
    applyTheme(preference(event.newValue))
    onChange()
  }
  window.addEventListener(changeEvent, onChange)
  window.addEventListener('storage', onStorage)
  return () => {
    window.removeEventListener(changeEvent, onChange)
    window.removeEventListener('storage', onStorage)
  }
}

export function useThemePreference() {
  return useSyncExternalStore(subscribe, getTheme, (): Theme => 'system')
}

export function ThemeControl() {
  const theme = useThemePreference()
  return <label className="theme-control">
    <span className="sr-only">Color theme</span>
    <select value={theme} onChange={event => {
      const next = preference(event.target.value)
      applyTheme(next)
      try {
        localStorage.setItem(storageKey, next)
      } catch {
        // Keep the current page usable when browser storage is blocked.
      }
      window.dispatchEvent(new Event(changeEvent))
    }}>
      <option value="system">System</option>
      <option value="light">Light</option>
      <option value="dark">Dark</option>
    </select>
  </label>
}
