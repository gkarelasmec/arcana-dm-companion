// Assigns engine bindings to plan features and collects, per feature, what a slice has to account for.
// Input: analyzeEngine and inventoryIdentifiers results and the rules in features.mjs.

const sorted = values => [...new Set(values)].sort()

/**
 * @param {ReturnType<import('./analyze.mjs').analyzeEngine>} analysis
 * @param {ReturnType<import('./inventory.mjs').inventoryIdentifiers>} inventory
 * @param {import('./features.mjs').features} features
 */
export function assignFeatures(analysis, inventory, features) {
  const bindings = analysis.bindings
  const names = Object.keys(bindings)
  const ids = features.map(f => f.id)

  // 1. Named and pattern rules.
  const how = new Map()
  const owners = new Map(names.map(n => [n, new Set()]))
  const listedIn = new Map()
  for (const f of features) for (const n of f.names) listedIn.set(n, [...(listedIn.get(n) ?? []), f.id])
  const duplicateNames = [...listedIn].filter(([, fs]) => fs.length > 1).map(([n, fs]) => `${n}: ${fs.join(', ')}`)
  const unknownNames = [...listedIn.keys()].filter(n => !bindings[n]).sort()
  for (const n of names) {
    if (listedIn.has(n)) {
      owners.get(n).add(listedIn.get(n)[0])
      how.set(n, 'named')
      continue
    }
    const byPattern = features.find(f => (f.patterns ?? []).some(p => p.test(n)))
    if (byPattern) {
      owners.get(n).add(byPattern.id)
      how.set(n, 'pattern')
    }
  }
  // An alias belongs with the function it captures.
  for (const n of names) {
    const target = bindings[n].aliasOf?.name
    if (!how.has(n) && target && how.has(target)) {
      owners.get(n).add([...owners.get(target)][0])
      how.set(n, 'alias')
    }
  }
  const seededNames = new Set(how.keys())
  const seeded = n => seededNames.has(n)

  // 2. Every place that uses names: each binding's versions, and boot-time effects.
  const versionsOf = n => [bindings[n], ...(bindings[n].overrides ?? [])]
  const usesOf = u => sorted([...(u.uses ?? []), ...(u.writes ?? []), ...(u.mutates ?? [])])
  const users = new Map(names.map(n => [n, new Set()]))
  for (const n of names) for (const v of versionsOf(n)) for (const u of usesOf(v)) if (u !== n) users.get(u)?.add(n)
  const effectFeatures = analysis.effects.map(e => {
    const fs = new Set(
      usesOf(e)
        .filter(seeded)
        .flatMap(u => [...owners.get(u)]),
    )
    return fs.size ? fs : new Set(['shell'])
  })
  const effectUsers = new Map(names.map(n => [n, []]))
  analysis.effects.forEach((e, i) => usesOf(e).forEach(u => effectUsers.get(u)?.push(i)))

  // 3. Unnamed bindings take the features of their users, repeated until nothing changes.
  for (let changed = true; changed;) {
    changed = false
    for (const n of names) {
      if (seeded(n)) continue
      const set = owners.get(n)
      const before = set.size
      for (const u of users.get(n)) for (const f of owners.get(u)) set.add(f)
      for (const i of effectUsers.get(n)) for (const f of effectFeatures[i]) set.add(f)
      if (set.size !== before) changed = true
    }
  }
  for (const n of names) if (!how.has(n)) how.set(n, owners.get(n).size ? 'callers' : 'unused')
  const featuresOf = n => sorted(owners.get(n))
  const isShared = n => owners.get(n).size > 1

  // 4. Per-feature facts.
  const testNames = Object.entries(inventory.engineTests)
  const vueHandled = inventory.vueUsesEngineHandled
  const result = {}
  for (const f of features) {
    const own = names.filter(n => owners.get(n).has(f.id) && !isShared(n))
    const shared = names.filter(n => owners.get(n).has(f.id) && isShared(n))
    const mine = [...own, ...shared]
    const ownSet = new Set(own)
    // Facts come from this feature's own code; shared helpers are listed, not counted.
    const collect = field => sorted(own.flatMap(n => versionsOf(n).flatMap(v => v[field] ?? [])))
    const total = field => own.reduce((sum, n) => sum + versionsOf(n).reduce((s, v) => s + (v[field] ?? 0), 0), 0)

    // Entry points: code of this feature that other features or boot-time effects call.
    const entryPoints = {}
    for (const n of own) {
      const from = sorted([
        ...[...users.get(n)].filter(u => !ownSet.has(u)).flatMap(featuresOf),
        ...(effectUsers.get(n).length ? ['(boot)'] : []),
      ]).filter(x => x !== f.id)
      if (from.length) entryPoints[n] = from
    }
    // Dependencies: code owned by one other feature that this feature's own code uses. Shared helpers are left out.
    const dependsOn = {}
    for (const n of own)
      for (const v of versionsOf(n))
        for (const u of usesOf(v)) {
          if (!bindings[u] || ownSet.has(u) || u === n || isShared(u)) continue
          for (const g of featuresOf(u)) if (g !== f.id) dependsOn[g] = sorted([...(dependsOn[g] ?? []), u])
        }
    const chains = mine
      .filter(n => bindings[n].overrides)
      .map(n => {
        const b = bindings[n]
        const chain = { name: n, versions: b.overrides.length + 1 }
        const replaced = b.overrides.map((o, i) => (o.callsPrevious ? null : i + 1)).filter(x => x !== null)
        if (replaced.length) chain.replacedBy = replaced
        if (b.unreachableVersions) chain.unreachableVersions = b.unreachableVersions
        const conditional = b.overrides.map((o, i) => (o.condition ? i + 1 : null)).filter(x => x !== null)
        if (conditional.length) chain.conditionalVersions = conditional
        // Which features each layer reaches into, besides the binding's own.
        const layers = {}
        b.overrides.forEach((o, i) => {
          const reach = sorted(usesOf(o).filter(seeded).flatMap(featuresOf)).filter(g => !owners.get(n).has(g))
          if (reach.length) layers[i + 1] = reach
        })
        if (Object.keys(layers).length) chain.layersReach = layers
        return chain
      })
    const state = {}
    for (const n of own)
      for (const v of versionsOf(n)) for (const s of usesOf(v)) if (bindings[s]?.sharedState) state[s] = featuresOf(s)
    const effects = analysis.effects
      .map((e, i) => ({ e, i }))
      .filter(({ i }) => effectFeatures[i].has(f.id))
      .map(({ e, i }) => {
        const out = { line: e.line, kind: e.kind, features: sorted(effectFeatures[i]) }
        if (e.listeners) out.listeners = e.listeners
        if (e.handles) out.handles = e.handles
        return out
      })
    // Boot-time effects that only this feature uses count as its own; the rest are listed in crossFeatureEffects.
    const handles = sorted([
      ...collect('handles'),
      ...effects.filter(e => e.features.length === 1).flatMap(e => e.handles ?? []),
    ])
    const vueDependents = Object.fromEntries(handles.filter(h => vueHandled[h]).map(h => [h, vueHandled[h]]))
    const tests = Object.fromEntries(
      testNames
        .map(([file, t]) => [file, t.names.filter(n => owners.get(n)?.has(f.id))])
        .filter(([, list]) => list.length),
    )
    const pick = (key, value) =>
      value && (Array.isArray(value) ? value.length : Object.keys(value).length) ? { [key]: value } : {}
    result[f.id] = {
      step: f.step,
      title: f.title,
      counts: {
        own: own.length,
        shared: shared.length,
        functions: own.filter(n => bindings[n].kind === 'function').length,
        pure: own.filter(n => bindings[n].kind === 'function' && bindings[n].pure).length,
        overrides: chains.reduce((s, c) => s + c.versions - 1, 0),
        innerHTML: total('innerHTML'),
        showModal: total('showModal'),
        htmlTags: total('htmlTags'),
        cssClasses: collect('cssClasses').length,
      },
      ...pick('entryPoints', entryPoints),
      ...pick('dependsOn', dependsOn),
      ...pick('overrideChains', chains),
      ...pick('sharedState', state),
      ...pick('storage', collect('storage')),
      ...pick('desktop', collect('desktop')),
      ...pick('vue', collect('vue')),
      ...pick('imports', collect('imports')),
      ...pick('islands', collect('islands')),
      ...pick('listeners', collect('listeners')),
      ...pick('handles', handles),
      ...pick('vueDependents', vueDependents),
      ...pick('effects', effects),
      ...pick('tests', tests),
      own,
      shared: Object.fromEntries(shared.map(n => [n, featuresOf(n)])),
    }
  }

  const byHow = {}
  for (const n of names) byHow[how.get(n)] = (byHow[how.get(n)] || 0) + 1
  const unused = names.filter(n => how.get(n) === 'unused')
  const crossFeatureEffects = analysis.effects
    .map((e, i) => ({ e, fs: sorted(effectFeatures[i]) }))
    .filter(({ fs }) => fs.length > 1)
    .map(({ e, fs }) => {
      const out = { line: e.line, kind: e.kind, features: fs, summary: e.summary.slice(0, 80) }
      if (e.listeners) out.listeners = e.listeners
      if (e.handles) out.handles = e.handles
      const vue = (e.handles ?? []).filter(h => vueHandled[h])
      if (vue.length) out.vueDependents = Object.fromEntries(vue.map(h => [h, vueHandled[h]]))
      return out
    })
  return {
    summary: {
      features: ids,
      bindings: names.length,
      assignedBy: byHow,
      shared: names.filter(isShared).length,
      sharedByFeatureCount: names.reduce((m, n) => {
        const k = owners.get(n).size
        if (k > 1) m[k] = (m[k] || 0) + 1
        return m
      }, {}),
      unused: unused.length,
      crossFeatureEffects: crossFeatureEffects.length,
    },
    problems: { unknownNames, duplicateNames },
    features: result,
    crossFeatureEffects,
    unused,
  }
}
