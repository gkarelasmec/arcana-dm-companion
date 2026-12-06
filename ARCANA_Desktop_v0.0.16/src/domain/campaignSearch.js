// Ranking for the campaign search the DM uses while preparing a session, moved from the legacy engine (rank8) in
// step 5. Pure: it reads the rows it is given and returns them in a new array.

import { norm8 as normalize } from '../composables/optionSearch.js'

/**
 * The rows ({ id, name, type, notes, kind }) that match, best first and otherwise in the order given. A row matches
 * when every word of the query is somewhere in its name, type or notes; case and accents don't matter. `kind` limits
 * the rows to one kind unless it is 'all'; `only`, a set of ids, limits them to those.
 */
export function rankResources(rows, query, kind = 'all', only = null) {
  const tokens = normalize(query).split(/\s+/).filter(Boolean)
  const phrase = tokens.join(' ')
  return rows
    .filter(row => (kind === 'all' || row.kind === kind) && (!only || only.has(row.id)))
    .map((row, index) => {
      const name = normalize(row.name)
      const type = normalize(row.type)
      const everything = name + ' ' + type + ' ' + normalize(row.notes)
      if (!tokens.every(token => everything.includes(token))) return null
      let score = 0
      if (phrase) {
        if (name === phrase) score = 100
        else if (name.startsWith(phrase)) score = 60
        else if (name.includes(phrase)) score = 35
        else if (tokens.every(token => name.includes(token))) score = 20
        else if (tokens.every(token => type.includes(token))) score = 10
        else score = 1
      }
      return { row, index, score }
    })
    .filter(Boolean)
    .sort((a, b) => b.score - a.score || a.index - b.index)
    .map(match => match.row)
}
