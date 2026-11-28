# ARCANA engine to Vue migration: status

Updated at the end of the dialog work. `docs/engine-analysis.json` and `docs/identifier-inventory.json` are
early analysis output and are stale (the analysis script has a known byte-offset bug); do not rely on them.

## Approach
Incremental, screen by screen. The legacy engine (`src/legacy/arcana-engine.js`) still owns state and
persistence; Vue components render screens and dialogs. Components receive a model and call `dispatch(action, payload)`;
the engine's `vueUI.start(...)` handler maps actions to the existing engine functions.

## Migrated to Vue (all verified against the original app, see "Verification")
- Campaign and session screens (`src/screens/`, committed earlier by the project owner).
- Live screen: navigation, header + phase bar, context panel + side tracker, footer (clock, break, Save & Exit),
  and the whole work area except the tabletop: party, journal, scenes, reference lists, combat manager,
  rules reference, time & calendar (`src/components/live/`).
- Dialogs (`src/components/dialogs/`): profile, ruling, in-world date, improvised note, HP/AC, damage/heal,
  temp HP, movement, rest, conditions (with live preview), End Session, Add hero/enemy,
  New Campaign, Delete Campaign, Session run history. Components: FormDialog (+FormField), ChoiceDialog,
  ConditionsDialog, NewCampaignDialog, RunHistoryDialog.
  Mechanism: engine `showDialog(component, props, apply, after)` and `formDialog(title, fields, apply, local)`.
  `apply` may return `false` (stay open) or `{ error }` (stay open, show message).
- Party Connections (Session Zero step 09, `src/components/connections/`): `PartyConnections` (view switcher, tools, zoom/fit),
  `ConnectionGraph` (SVG, pointer gestures, pan/zoom) and the `ConnectionNodeDialog` / `ConnectionEdgeDialog` dialogs. The engine mounts it as the
  `connections` island and handles `nx*` actions (`nxAction`); the dossier cards below the graph are still legacy HTML. Verified with
  `node tests/e2e/party-connections.mjs`.
- Domain: `src/domain/conditions.js` (unit tested), `src/domain/textSearch.js`.
- Data: `src/data/documentTemplates.json`, `src/styles/printReport.css` moved out of the engine.

## Still in the engine
- Interactive Tabletop (canvas map, fog, rulers, tokens) and its settings dialogs.
- Session Zero wizard and session builder (largest remaining piece, no browser baseline yet).
- Launch/report/import dialogs, player-screen windows, audio manager, spell and slot dialogs, map settings dialogs
  (about 20 `modal.innerHTML` sites remain).
- State (`db`, `route`, `cid`, `sid`, ... 85 shared closure variables), IndexedDB persistence, `.arcana` backups.
- Naming: numeric-suffix identifiers (`liveScreen13`, `state18`), legacy CSS classes and `data-*` hooks.

## Verification (tests/e2e, no dependencies, drives installed Chrome over the DevTools protocol)
Needs the dev server on http://127.0.0.1:4173 (`npm run dev`).
- `node tests/e2e/live-screen.mjs [--populated]` compares per-section DOM with `tests/e2e/baseline/`.
  Add `--loose` and `BASELINE_FILE=tests/e2e/baseline/original-loose-populated.json` to compare against the
  original app (captured from commit 23f4b3d).
- `tests/e2e/live-interactions.mjs --out file.json` performs ~80 scripted user actions and records what is visible.
  Run it against the original commit (serve it on another port with `ARCANA_URL`) and the current tree, then
  `--compare original.json current.json`. All steps currently behave identically.
- `tests/e2e/campaign-dialogs.mjs` and `tests/e2e/session-history.mjs` do the same for New/Delete Campaign and the run
  history dialog (same --out / --compare usage; serve a git worktree of the commit before your change on another port
  and pass it as `ARCANA_URL`).
- `tests/island-registry.test.cjs` fails if the engine emits a Vue island that `uiBridge.js` does not register.
- `npm test` runs the unit tests (engine regression, protocol path, conditions).

## Known intentional differences from the original
- Party rows in the side tracker no longer get the "current turn" highlight when there is no combat
  (the original did it by accident).
- Empty search results text is the same before and after typing.
- A stray `dispatch` attribute on the spellcasting block is gone.
- Save & Exit has class `saveexit13` (CSS used a `data-l13` selector).

## Gotchas learned
- When two people edit the one-line island registry in `uiBridge.js`, a merge can silently drop entries (the islands
  then render empty). The registry test above guards against that.
- The engine file uses CRLF line endings.
- Function declarations inside blocks are block-scoped (the engine is strict mode): put declarations at top level.
- Vite's dev server can cache an empty module if a file is read mid-write; `touch` the file to refresh it.
