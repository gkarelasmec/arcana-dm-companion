// Legacy CSS audit (npm run audit:css). At every capture point of the screenshot scenes, it asks the browser which rules
// of src/styles/arcana.css match elements that Vue rendered, and writes test-results/css-audit/report.{json,md}.
// It reads the page only; it changes nothing. See playwright.audit.config.js for the build it runs on.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { test } from '../e2e/arcana.js'
import { fixedTime, scenes } from '../visual/scenes.js'

const css = readFileSync('src/styles/arcana.css', 'utf8')
const out = 'test-results/css-audit'
const rules = new Map() // rule index -> aggregated finding
let captures = 0

// Runs in the page. Returns, for each arcana.css rule that matches Vue-rendered elements, what it matches.
function auditPage(source) {
  const sheet = new CSSStyleSheet()
  sheet.replaceSync(source)
  const results = []
  let index = 0
  const dynamic = /:(hover|focus-visible|focus-within|focus|active|visited|target)\b/g
  const pseudoElement =
    /::?(before|after|placeholder|selection|marker|first-line|first-letter|backdrop|-webkit-[\w-]+|-moz-[\w-]+)\b/g
  const nearest = instance => {
    for (let i = instance; i; i = i.parent) if (i.type?.__name || i.type?.name) return i.type.__name || i.type.name
    return '(anonymous)'
  }
  const part = instance => {
    let i = instance
    while (i?.parent) i = i.parent
    return i?.type?.__name || i?.type?.name || '(anonymous)'
  }
  // The selector's subject (its last compound) names an element type only, with no class, id or attribute.
  const typeOnly = selector => {
    const subject = selector
      .replace(/\([^()]*\)/g, '')
      .trim()
      .split(/\s*[\s>+~]\s*/)
      .pop()
    return !/[.#[]/.test(subject)
  }
  const visit = (list, media) => {
    for (const rule of list) {
      if (rule instanceof CSSStyleRule) {
        const id = index++
        const raw = rule.selectorText
        const query = raw.replace(pseudoElement, '').replace(dynamic, '')
        let elements
        try {
          elements = [...document.querySelectorAll(query)]
        } catch {
          continue
        }
        const vue = elements.filter(el => el.__vueParentComponent)
        if (!vue.length) continue
        const alternatives = raw.split(/,(?![^()]*\))/).map(s => s.trim())
        const finding = {
          id,
          selector: raw,
          media,
          declarations: rule.style.cssText.slice(0, 240),
          important: (rule.style.cssText.match(/!important/g) || []).length,
          dynamic: query !== raw,
          elements: vue.length,
          components: {},
          parts: {},
          vuetify: 0,
          typeOnly: 0,
        }
        for (const el of vue) {
          const component = nearest(el.__vueParentComponent)
          const root = part(el.__vueParentComponent)
          finding.components[component] = (finding.components[component] || 0) + 1
          finding.parts[root] = (finding.parts[root] || 0) + 1
          if (el.closest('[class^="v-"],[class*=" v-"]')) finding.vuetify++
          const matching = alternatives.filter(alt => {
            try {
              return el.matches(alt.replace(pseudoElement, '').replace(dynamic, ''))
            } catch {
              return false
            }
          })
          if (matching.length && matching.every(typeOnly)) finding.typeOnly++
        }
        results.push(finding)
      } else if (rule.cssRules) {
        const applies =
          rule instanceof CSSMediaRule
            ? matchMedia(rule.media.mediaText).matches
            : rule instanceof CSSSupportsRule
              ? CSS.supports(rule.conditionText)
              : true
        const label = rule instanceof CSSMediaRule ? rule.media.mediaText : media
        if (applies) visit(rule.cssRules, label)
        else for (const nested of rule.cssRules) if (nested instanceof CSSStyleRule) index++
      }
    }
  }
  visit(sheet.cssRules, '')
  return results
}

async function collect(target, name) {
  captures++
  const found = await target.evaluate(auditPage, css)
  for (const f of found) {
    const seen = rules.get(f.id) ?? {
      ...f,
      elements: 0,
      components: {},
      parts: {},
      vuetify: 0,
      typeOnly: 0,
      scenes: [],
    }
    seen.elements = Math.max(seen.elements, f.elements)
    seen.vuetify = Math.max(seen.vuetify, f.vuetify)
    seen.typeOnly = Math.max(seen.typeOnly, f.typeOnly)
    for (const key of ['components', 'parts'])
      for (const [k, v] of Object.entries(f[key])) seen[key][k] = Math.max(seen[key][k] || 0, v)
    if (!seen.scenes.includes(name)) seen.scenes.push(name)
    rules.set(f.id, seen)
  }
}

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(fixedTime)
})

for (const scene of scenes) test(scene.title, ({ page, context }) => scene.run({ page, context }, collect))

test.afterAll(() => {
  mkdirSync(out, { recursive: true })
  const list = [...rules.values()].sort((a, b) => a.id - b.id)
  const kind = r => (r.vuetify ? 'vuetify' : r.typeOnly ? 'element' : 'class')
  const summary = {
    captures,
    rulesMatchingVue: list.length,
    reachVuetify: list.filter(r => r.vuetify).length,
    elementRulesOnVue: list.filter(r => !r.vuetify && r.typeOnly).length,
    classRulesOnVue: list.filter(r => !r.vuetify && !r.typeOnly).length,
    withImportant: list.filter(r => r.important).length,
  }
  writeFileSync(join(out, 'report.json'), JSON.stringify({ summary, rules: list }, null, 1) + '\n')
  const cell = s => String(s).replace(/\|/g, '\\|')
  const top = o =>
    Object.entries(o)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4)
      .map(([k, v]) => `${k} ${v}`)
      .join(', ')
  const section = (title, filter) => {
    const rows = list.filter(filter)
    return [
      `## ${title} (${rows.length})`,
      '',
      '| # | Selector | Media | Elements | Vuetify | `!important` | Components | Scenes |',
      '|---|---|---|---|---|---|---|---|',
      ...rows.map(
        r =>
          `| ${r.id} | \`${cell(r.selector.slice(0, 90))}\` | ${cell(r.media)} | ${r.elements} | ${r.vuetify} | ${r.important} | ${cell(top(r.components))} | ${r.scenes.length} |`,
      ),
      '',
    ].join('\n')
  }
  writeFileSync(
    join(out, 'report.md'),
    [
      '# Legacy CSS on Vue-rendered elements',
      '',
      `Generated by \`npm run audit:css\` over ${captures} capture points of the screenshot scenes.`,
      '',
      '```json',
      JSON.stringify(summary, null, 1),
      '```',
      '',
      section('Rules reaching Vuetify components', r => kind(r) === 'vuetify'),
      section('Element rules on Vue elements (no class in the subject)', r => kind(r) === 'element'),
      section('Class rules on Vue elements (legacy classes Vue templates use)', r => kind(r) === 'class'),
    ].join('\n'),
  )
})
