const two = value => String(value).padStart(2, '0')

export function parseScheduleValue(kind, input) {
  const text = input.trim()
  if (!text) return ''
  if (kind === 'date') {
    const iso = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text)
    const us = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(text)
    if (!iso && !us) return null
    const [year, month, day] = (iso ? iso.slice(1) : [us[3], us[1], us[2]]).map(Number)
    const check = new Date(0)
    check.setUTCFullYear(year, month - 1, day)
    if (!year || check.getUTCFullYear() !== year || check.getUTCMonth() !== month - 1 || check.getUTCDate() !== day) return null
    return `${String(year).padStart(4, '0')}-${two(month)}-${two(day)}`
  }
  if (kind !== 'time') return null
  const match = /^(\d{1,2}):(\d{2})(?::(\d{2}))?\s*(AM|PM)?$/i.exec(text)
  if (!match) return null
  const [, hourText, minute, second, period] = match
  let hour = Number(hourText)
  if (Number(minute) > 59 || (second && Number(second) > 59) || (period ? hour < 1 || hour > 12 : hour > 23)) return null
  if (period) hour = hour % 12 + (period.toUpperCase() === 'PM' ? 12 : 0)
  return `${two(hour)}:${minute}${second ? ':' + second : ''}`
}

export function displayScheduleValue(kind, value) {
  const canonical = parseScheduleValue(kind, value)
  if (!canonical) return value
  if (kind === 'date') {
    const [year, month, day] = canonical.split('-')
    return `${Number(month)}/${Number(day)}/${year}`
  }
  const [hours, minutes, seconds] = canonical.split(':')
  const hour = Number(hours)
  return `${hour % 12 || 12}:${minutes}${seconds ? ':' + seconds : ''} ${hour < 12 ? 'AM' : 'PM'}`
}

export function localCalendarDate(value) {
  const canonical = parseScheduleValue('date', value)
  if (!canonical) return null
  const [year, month, day] = canonical.split('-').map(Number)
  const date = new Date()
  date.setHours(12, 0, 0, 0)
  date.setFullYear(year, month - 1, day)
  return date
}

export function calendarDateValue(date) {
  return parseScheduleValue('date', `${two(date.getMonth() + 1)}/${two(date.getDate())}/${String(date.getFullYear()).padStart(4, '0')}`)
}
