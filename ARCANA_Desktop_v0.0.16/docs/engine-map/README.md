# Engine map

Generated data about the legacy engine, for plan step 1 and for each feature slice after it. The scripts parse source
text. They never run the engine, and they change no app code.

| File                        | What it holds                                                                                      |
|-----------------------------|----------------------------------------------------------------------------------------------------|
| `engine-analysis.json`      | Every top-level binding of `src/legacy/arcana-engine.js`, its override chain and boot-time effects |
| `identifier-inventory.json` | Class names, data attributes, islands, storage keys and tests, cross-referenced across the code    |
| `features.json`             | Each binding assigned to a plan feature, and per feature what a slice has to account for          |
| `FEATURES.md`               | `features.json` as readable tables, one section per feature                                       |

```
npm run map:engine   # rewrite all four files from the current code
npm run map:check    # fail if any is out of date, or the feature rules name missing code (runs in CI)
```

Change the engine, the stylesheet, a Vue file, a test that reads the engine or the feature rules, and `map:check`
fails until you run `map:engine` and commit the result. Scripts: `scripts/engine-map/`. Tests:
`tests/unit/engine-map.spec.js`. The checklist built on this data is [ENGINE_MAP.md](../ENGINE_MAP.md).

## Feature rules

`scripts/engine-map/features.mjs` is written by hand. It lists, per plan feature, the engine names it owns, and
optional name patterns. Everything else is derived:

1. A listed name belongs to that feature; then patterns are tried in feature order; an alias follows the function it
   captures.
2. Any other binding takes the features of the code that uses it (bindings, override layers and boot-time effects),
   repeated until nothing changes. One feature: it belongs there. Several: it's shared. None: it's unused.
3. A boot-time effect belongs to the features of the listed or patterned names it uses, or to `shell` if none.

When the engine changes, `map:check` fails if a listed name no longer exists or appears in two features.

In `features.json`, per feature: `own` (bindings only it uses) and `shared` (bindings it shares, with their
features); `entryPoints` (own code that other features or `(boot)` effects call); `dependsOn` (code owned by another
single feature that its own code uses; shared helpers are left out); `overrideChains` (with `replacedBy`,
`unreachableVersions`, `conditionalVersions` and `layersReach`, the features each layer reaches besides its own);
`sharedState`; usage fields collected from its own code; `effects`; `vueDependents` (Vue files using attributes its
own code or its single-feature effects handle); `tests`. `crossFeatureEffects` lists boot-time effects that reach
several features.

## Offsets

`start` and `end` are UTF-16 offsets into the engine source **with line endings normalized to LF**. `line` and
`endLine` start at 1. Many engine lines are very long (the longest is over 34,000 characters), so read code by offset,
not by line:

```
node -e "const s=require('fs').readFileSync('src/legacy/arcana-engine.js','utf8').replace(/\r\n?/g,'\n'),b=require('./docs/engine-map/engine-analysis.json').bindings.render;console.log(s.slice(b.start,b.end));for(const o of b.overrides)console.log(s.slice(o.start,o.end))"
```

## `engine-analysis.json`

The engine is one function, `bootArcana(vueClock, vueUI, screens)`, that runs an inner async function. Its top-level
statements are what this file maps. Statements inside a top-level `if (...) { ... }` block that declares something are
mapped one by one, with that block's test as `condition`.

**`summary`**: counts for checking the plan's figures. `overridesPerName` lists every name that is reassigned.

**`bindings`**, by name, in source order:

| Field                 | Meaning                                                                                                                  |
|-----------------------|--------------------------------------------------------------------------------------------------------------------------|
| `kind`                | `function`; `let` (also `var`); `alias` (`const x = someFunction`); `const-function`; `const-object` (object, array or `new`); `const-value` (a literal); `const-computed` (anything else) |
| `condition`           | Set when the binding is declared inside a top-level `if` block                                                           |
| `aliasOf`             | For an alias: the function and the version it captured                                                                   |
| `overrides`           | Each later `name = function(){...}` at boot time, in order. Version 0 is the declaration, override *n* is version *n*     |
| `overrides[].calls`   | Versions of the same name this layer calls through an alias                                                              |
| `callsPrevious`       | Whether the layer calls the version right before it. `false` means it replaces the earlier behavior                      |
| `aliases`             | Every alias of this function and the version it captured                                                                 |
| `unreachableVersions` | Versions that can no longer run once boot has finished: no later version calls them and no other code uses their alias |
| `sharedState`         | A `let` binding, or a `const` object that some code changes                                                              |
| `pure`                | Neither it nor anything it reaches touches page, storage, desktop or Vue globals, imported modules or shared state       |

Usage fields, on bindings, on each override and on each effect. Empty fields are left out.

| Field                         | Meaning                                                                                       |
|-------------------------------|-----------------------------------------------------------------------------------------------|
| `uses`                        | Top-level engine names it reads                                                               |
| `writes`                      | Top-level engine names it assigns                                                             |
| `mutates`                     | Top-level engine names whose contents it changes (`x.y =`, `push`, `delete`, `Object.assign`) |
| `imports`                     | Names imported from new modules (`src/composables`, `src/screens` and others)                 |
| `vue`                         | Use of `vueClock`, `vueUI` and `screens`, with the members called                             |
| `globals`, `writesGlobals`    | Other free names, such as `document`, `window`, `Math`                                        |
| `windowWrites`                | Properties assigned on `window`                                                               |
| `desktop`                     | Desktop bridge members it uses: `window.arcanaDesktop.x`, or `desktop.x` and `desktop.has('x')` through `src/services/desktop.js` |
| `storage`                     | `localStorage.*`, `sessionStorage.*`, `indexedDB.*`, and `idb.*` for IndexedDB store calls    |
| `listeners`                   | `target:event` for `addEventListener` calls and `on*` assignments                             |
| `innerHTML`, `insertAdjacentHTML`, `showModal`, `htmlTags` | Counts of HTML written as text and dialogs opened                |
| `islands`                     | Vue island kinds it creates or looks up                                                       |
| `dataAttributes`              | `data-*` attributes it writes or looks up                                                     |
| `handles`                     | The subset it looks up: in selectors, or by reading `dataset`. Delegated handlers show here   |
| `cssClasses`                  | Classes from `src/styles/arcana.css` that it writes or looks up                               |

**`effects`**: top-level statements that aren't declarations or plain overrides, such as delegated listeners, with
`kind` (`listener`, `call`, `assignment`, `block`, `directive`, `other`), a `summary` and the usage fields.

## `identifier-inventory.json`

| Section                    | Meaning                                                                                                  |
|----------------------------|----------------------------------------------------------------------------------------------------------|
| `islands`                  | Island kinds registered in `uiBridge.js`, their component, and the engine code that creates them         |
| `modules`                  | Each module the engine imports, each imported name, and the engine code that uses it                     |
| `storageKeys`              | `arcana.` string literals (storage keys, database names, key prefixes) and the files that hold them      |
| `desktopChannels`          | `arcana:` string literals (desktop message channels) and the files that hold them                        |
| `vueUsesEngineHandled`     | Data attributes that Vue files use and the engine handles. A Vue file here still depends on the engine   |
| `dataAttributes`           | Every data attribute: engine users and handlers, CSS selectors, and source files that mention it         |
| `cssClasses`               | Every class in the stylesheet's selectors: engine users, mentions in the engine text, source files       |
| `cssClassesNotFoundInCode` | Classes whose name appears nowhere in the engine or source files. Check before treating any as unused    |
| `patchLayers`              | Top-level names grouped by their numeric suffix, which marks the patch layer that added them             |
| `engineTests`              | Tests that read the engine source, engine names in their string literals, and whether they search by line start |

`(boot)` in a user list means a boot-time effect.

## Limits

The analysis is static and approximate. Check the code before relying on a result for a migration decision.

- Only boot-time reassignments count as overrides. Reassignments inside function bodies aren't tracked; at `1a49ce3`
  no top-level name is reassigned inside a function. A version that boot code calls before its override runs is still
  listed as unreachable.
- Names are resolved by scope, but code that reaches state through other objects or `this` isn't traced.
- `pure` is conservative: any call into an imported module, any browser global except `console`, and any shared state
  makes a function impure.
- Class names and data attributes come from string literals. Names built at run time, such as `'tab' + n`, are missed,
  and an attribute set through `setAttribute` with a variable name isn't seen.
- `dataset` reads are found directly and through a local variable or destructuring, not when the dataset is passed to
  another function.
- File lists for classes and attributes are plain text matches, so a common word can match by accident.
