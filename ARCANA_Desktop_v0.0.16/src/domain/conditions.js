// D&D 2024 conditions: names, effect summaries and the conditions that imply others.
// Pure data and functions, shared by the legacy engine and the Vue dialogs.

export const CONDITIONS = ['Blinded','Charmed','Deafened','Frightened','Grappled','Incapacitated','Invisible','Paralyzed','Petrified','Poisoned','Prone','Restrained','Stunned','Unconscious','Exhaustion']

export const CONDITION_EFFECTS = {
  'Blinded': 'Cannot see; sight-dependent checks fail. Attacks made have disadvantage; attacks received have advantage.',
  'Charmed': 'Cannot harm or target the charmer with harmful effects. Charmer has advantage on social checks involving you.',
  'Deafened': 'Cannot hear; checks relying on hearing fail.',
  'Frightened': 'Disadvantage on attacks and ability checks while the source is in sight. Cannot willingly approach it.',
  'Grappled': 'Speed becomes 0. Attacks against targets other than the grappler have disadvantage; the grappler may drag or carry you.',
  'Incapacitated': 'No actions, bonus actions or reactions. Concentration ends; cannot speak; initiative rolls have disadvantage.',
  'Invisible': 'Initiative advantage. Sight-dependent targeting fails unless the source can see you. Attacks made have advantage and attacks received disadvantage against creatures unable to see you.',
  'Paralyzed': 'Speed 0; STR/DEX saves fail; attacks received have advantage. Hits within 5 ft are critical.',
  'Petrified': 'Speed 0; STR/DEX saves fail; attacks received have advantage. Resistance to all damage and immunity to Poisoned; transformed, ten times heavier, no aging.',
  'Poisoned': 'Disadvantage on attacks and ability checks.',
  'Prone': 'Crawl or stand using half your speed. Attacks made have disadvantage; attacks received have advantage within 5 ft, disadvantage farther away.',
  'Restrained': 'Speed 0; attacks made have disadvantage, attacks received have advantage; DEX saves have disadvantage.',
  'Stunned': 'STR/DEX saves fail; attacks received have advantage. Does not automatically set speed to 0 in 2024.',
  'Unconscious': 'Speed 0; STR/DEX saves fail; attacks received have advantage; hits within 5 ft are critical. Unaware of surroundings; drops held items.',
  'Exhaustion': 'Each level reduces D20 tests by 2 and speed by 5 ft; level 6 is fatal. A long rest removes one level.'
}

export const IMPLIED_CONDITIONS = {
  'Paralyzed': [
    'Incapacitated'
  ],
  'Petrified': [
    'Incapacitated'
  ],
  'Stunned': [
    'Incapacitated'
  ],
  'Unconscious': [
    'Incapacitated',
    'Prone'
  ]
}

// The listed conditions plus everything they imply (e.g. Paralyzed implies Incapacitated).
export function effectiveConditions(list) {
  const result = new Set(list || [])
  for (const name of [...result]) for (const implies of IMPLIED_CONDITIONS[name] || []) result.add(implies)
  return [...result]
}

// Summary shown on a combatant card and in the conditions dialog preview.
// Returns null (nothing active), { plain } (edition without 2024 rules), or the full card model.
export function describeConditions(list, exhaustionLevel, concentrating, modern) {
  const direct = list || []
  const all = effectiveConditions(direct)
  if (!all.length) return null
  if (!modern) return { plain: direct.join(' · ') }
  const exhaustionText = level => (level === 6
    ? 'Level 6: fatal; DM confirms the outcome.'
    : 'Level ' + level + ': −' + 2 * level + ' to D20 tests; speed −' + 5 * level + ' ft.')
  return {
    title: 'Active effects · D&D 2024',
    items: all.map(name => ({
      name: name + (!direct.includes(name) ? ' (implied)' : ''),
      text: name === 'Exhaustion' && Number.isInteger(exhaustionLevel) && exhaustionLevel >= 1 && exhaustionLevel <= 6
        ? exhaustionText(exhaustionLevel)
        : CONDITION_EFFECTS[name] || 'See applicable source.',
    })),
    concentrationEnds: all.includes('Incapacitated') && !!concentrating,
  }
}
