// Campaign data and backup validation, moved from the legacy engine in step 3 (object9, id9, safeTree9,
// validCampaign9, validDatabase9, base64Size9, validateAssets9, assetRefs8, validPackage8). Pure. Error messages are
// shown to users and unchanged. Stored property names they check are unchanged.

export function isPlainObject(x) {
  return !!x && typeof x === 'object' && !Array.isArray(x)
}

export function isSafeId(x) {
  return (
    typeof x === 'string' && /^[a-zA-Z0-9_-]{1,100}$/.test(x) && !['__proto__', 'constructor', 'prototype'].includes(x)
  )
}

export function isSafeTree(root) {
  let todo = [[root, 0]],
    seen = new Set()
  while (todo.length) {
    let [x, d] = todo.pop()
    if (!x || typeof x !== 'object') continue
    if (d > 100 || seen.has(x)) return false
    seen.add(x)
    for (const [k, v] of Object.entries(x)) {
      if (['__proto__', 'constructor', 'prototype'].includes(k) || (k === 'id' && !isSafeId(v))) return false
      if (v && typeof v === 'object') todo.push([v, d + 1])
    }
  }
  return true
}

export function isValidCampaign(c) {
  if (
    !isPlainObject(c) ||
    typeof c.name !== 'string' ||
    !Array.isArray(c.sessions) ||
    !c.sessions.length ||
    !isSafeTree(c)
  )
    return false
  let ids = new Set(),
    numbers = new Set()
  for (let s of c.sessions) {
    if (
      !isPlainObject(s) ||
      !isSafeId(s.id) ||
      !Number.isSafeInteger(s.number) ||
      s.number < 0 ||
      !isPlainObject(s.data) ||
      !['Draft', 'Planned', 'Completed', 'In Progress', 'Paused'].includes(s.status) ||
      ids.has(s.id) ||
      numbers.has(s.number)
    )
      return false
    ids.add(s.id)
    numbers.add(s.number)
    for (let k of [
      'selected4',
      'excluded7',
      'attending',
      'graphEdges4',
      'members',
      'relationships',
      'knowledge',
      'tasks',
      'secretEntries',
      'antagonists',
      'containers5',
      'presets5',
    ])
      if (s.data[k] != null && !Array.isArray(s.data[k])) return false
  }
  if (!numbers.has(0)) return false
  for (let k of ['library4', 'presets5'])
    if (c[k] != null && (!Array.isArray(c[k]) || c[k].some(r => !isPlainObject(r) || !isSafeId(r.id)))) return false
  if (c.library4 && new Set(c.library4.map(r => r.id)).size !== c.library4.length) return false
  return true
}

export function isValidDatabase(d) {
  return (
    isPlainObject(d) &&
    Array.isArray(d.campaigns) &&
    d.campaigns.every(c => isSafeId(c?.id) && isValidCampaign(c)) &&
    new Set(d.campaigns.map(c => c.id)).size === d.campaigns.length
  )
}

export function base64ByteLength(url) {
  if (typeof url !== 'string') return -1
  let m = /^data:[^,]*;base64,([A-Za-z0-9+/]*={0,2})$/i.exec(url)
  if (!m || m[1].length % 4) return -1
  let b = m[1],
    alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'
  if (b.endsWith('==') && alphabet.indexOf(b.at(-3)) & 15) return -1
  if (b.endsWith('=') && !b.endsWith('==') && alphabet.indexOf(b.at(-2)) & 3) return -1
  return (b.length / 4) * 3 - (b.endsWith('==') ? 2 : b.endsWith('=') ? 1 : 0)
}

export function validateAttachments(c, assets) {
  let sizes = new Map()
  for (let [id, url] of Object.entries(assets)) {
    let size = base64ByteLength(url)
    if (!isSafeId(id) || size < 0) throw Error('Malformed attachment: ' + id)
    sizes.set(id, size)
  }
  let stack = [c]
  while (stack.length) {
    let x = stack.pop()
    if (typeof x.id === 'string' && typeof x.name === 'string' && typeof x.size === 'number') {
      if (!Number.isSafeInteger(x.size) || x.size < 0 || sizes.get(x.id) !== x.size)
        throw Error('Attachment byte length mismatch: ' + x.id)
    }
    for (let v of Object.values(x)) if (v && typeof v === 'object') stack.push(v)
  }
  return true
}

export function attachmentReferences(root) {
  const ids = new Set(),
    stack = [root]
  while (stack.length) {
    const x = stack.pop()
    if (!x || typeof x !== 'object') continue
    if (typeof x.id === 'string' && typeof x.name === 'string' && typeof x.size === 'number') ids.add(x.id)
    if (typeof x.file === 'string' && typeof x.media === 'string') ids.add(x.file)
    for (const v of Object.values(x)) if (v && typeof v === 'object') stack.push(v)
  }
  return ids
}

export function validateCampaignPackage(p) {
  const obj = x => !!x && typeof x === 'object' && !Array.isArray(x),
    id = x => typeof x === 'string' && /^[a-zA-Z0-9_-]{1,100}$/.test(x)
  if (
    !obj(p) ||
    p.format !== 'ARCANA-DM' ||
    p.version !== 2 ||
    !obj(p.campaign) ||
    typeof p.campaign.name !== 'string' ||
    !Array.isArray(p.campaign.sessions) ||
    !p.campaign.sessions.length ||
    !obj(p.assets || {})
  )
    throw Error('Invalid or unsupported campaign package')
  let c = p.campaign,
    ss = c.sessions
  if (!isValidCampaign(c)) throw Error('Invalid nested campaign data')
  if (
    ss.some(
      s =>
        !obj(s) ||
        !id(s.id) ||
        !Number.isSafeInteger(s.number) ||
        s.number < 0 ||
        !obj(s.data) ||
        !['Draft', 'Planned', 'Completed', 'In Progress', 'Paused'].includes(s.status),
    ) ||
    ss.filter(s => s.number === 0).length !== 1 ||
    new Set(ss.map(s => s.id)).size !== ss.length ||
    new Set(ss.map(s => s.number)).size !== ss.length
  )
    throw Error('Invalid or duplicate session records')
  let stack = [c]
  while (stack.length) {
    let x = stack.pop()
    for (const [k, v] of Object.entries(x)) {
      if (['__proto__', 'constructor', 'prototype'].includes(k) || (k === 'id' && !id(v)))
        throw Error('Invalid package identifier or key')
      if (v && typeof v === 'object') stack.push(v)
    }
  }
  if (c.cover && !/^data:image\/(png|jpeg|webp|gif);base64,/i.test(c.cover)) throw Error('Unsupported cover image')
  for (const [k, v] of Object.entries(p.assets || {}))
    if (!id(k) || typeof v !== 'string' || !/^data:[^,]*;base64,[A-Za-z0-9+/=]*$/i.test(v))
      throw Error('Invalid attachment data')
  for (const k of attachmentReferences(c))
    if (!Object.hasOwn(p.assets || {}, k)) throw Error('Missing attachment: ' + k)
  validateAttachments(c, p.assets || {})
  return c
}
