// Accent- and case-insensitive text matching shared by the live-session search boxes.
// Behaviour-compatible with the legacy engine's norm8().
export function normalizeSearchText(value) {
  return String(value ?? '')
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLocaleLowerCase()
    .replace(/ς/g, 'σ')
    .trim()
}

export function matchesSearch(haystack, query) {
  return normalizeSearchText(haystack).includes(normalizeSearchText(query))
}
