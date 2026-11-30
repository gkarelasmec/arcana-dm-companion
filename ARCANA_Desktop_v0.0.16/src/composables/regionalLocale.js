import { desktop } from '../services/desktop.js'

export function regionalLocale(value = desktop.regionalLocale) {
  try {
    return Intl.getCanonicalLocales(value)[0]
  } catch {
    return undefined
  }
}

export function formatDateOnly(value, locale = regionalLocale()) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return value
  const date = new Date(value + 'T00:00:00Z')
  if (!Number.isFinite(date.valueOf()) || date.toISOString().slice(0, 10) !== value) return value
  return new Intl.DateTimeFormat(locale, { dateStyle: 'short', timeZone: 'UTC' }).format(date)
}
