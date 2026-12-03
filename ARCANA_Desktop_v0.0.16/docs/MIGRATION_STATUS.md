# Vue migration status

Handoff between sessions. The plan is [VUE_MIGRATION_PLAN.md](VUE_MIGRATION_PLAN.md); the rules are in
[CLAUDE.md](../../CLAUDE.md); today's app behavior is in [BASELINE.md](BASELINE.md). Paths here are relative to
`ARCANA_Desktop_v0.0.16/` unless they start with the repository root.

## Current position

- **Step:** 5 (Shell and existing Vue), pull request 4 of 6, approved by the owner on December 3, 2026. Pull requests 1
  (#33, `5d0e87a`), 2 (#34, `5a5b1fd`) and 3 (#36, `f4502b3`) are merged, as is the audit fix #35 (`b26f117`). Step 4 is
  complete: pull requests #24, #26, #27, #28, #30 and #31 and the Vuetify base styles fix (#29) are merged; CI passed
  on all seven jobs of #31. Steps 0 to 3 are complete: step 3's pull requests #18, #19, #21 and #22 and the feature
  guide's "How to move engine code" (#23) are merged. The owner's Windows check after step 3 went smoothly.
- **Repository:** `gkarelasmec/arcana-dm-companion`. Locally, `origin` now points to it (it pointed to a repository
  that no longer resolves); the older remote name `gkarelasmec` points to the same place.
- **Integration branch:** `migration/vue-vuetify`, at `f4502b3` (merge of pull request #36).
- **Work branch:** `migration/step-5-dialogs`, from `f4502b3`, in the `arcana-dm-companion-claude` worktree (the owner
  works in `arcana-dm-companion`).
- **`main`:** `7ab24b1`, unchanged since the owner fast-forwarded it after #12 (November 30, 2026; checked again
  December 2). It has none of the integration branch's later commits and none of its own; bringing it up to date is
  the owner's call.

## Approved step 0 plan

Approved on November 29, 2026. Each branch starts from `migration/vue-vuetify`. Each pull request is merged before the
next one starts, and each updates this file.

| PR | Branch                     | Work                                                                                        | State      |
|----|----------------------------|---------------------------------------------------------------------------------------------|------------|
| 1  | `migration/step-0-ci`      | Migration docs, this file, CI for check, test and build on Linux and Windows                | Merged, #4 |
| 2  | `migration/step-0-lint`    | ESLint (old engine skipped) and Prettier (new files only), added to CI                      | Merged, #5 |
| 3  | `migration/step-0-smoke`   | Vitest, Vue Test Utils, Playwright smoke tests, one isolated Electron launch                | Merged, #6 |
| 4  | `migration/step-0-backups` | Made-up sample backups; import, export and reload tests; behavior record and known failures | Merged, #7 |

Decisions:

- Pull requests #4 to #6 were opened by the repository owner from links. `gh` was installed on November 30, 2026, and the
  owner asked for pull request #7 to be opened with it.
- Ask before the first push in each session.
- Commit messages carry no Claude co-author line (requested November 30, 2026; earlier commits stay as they are).
- Downloading the Chromium build pinned by Playwright from its CDN is approved.
- Automated checks run locally on Windows and in CI.
- The repository owner does the manual Windows checks.
- The Electron tests must use the isolated mode in `desktop/main.cjs` (`ARCANA_STAB_ISOLATED`,
  `ARCANA_STAB_DIAGNOSTICS`, `ARCANA_STAB_PROFILE_ID`) so they never open a real ARCANA profile.
- Existing code that fails lint is recorded, not edited. Existing code isn't reformatted.
- From `big-bang-migration-BOOOM` (`61ccffe`), reuse test flows and made-up seed data, rewritten for Playwright. Don't
  copy its custom browser client or saved comparison results.

## Approved step 1 plan

Approved on November 30, 2026, with the additions below. Done when the migration checklist lives in the repository.

| PR | Branch                        | Work                                                                                     | State      |
|----|-------------------------------|------------------------------------------------------------------------------------------|------------|
| 1  | `migration/step-1-engine-map` | Engine map scripts, generated map, unit tests, `map:check` in CI, plan figures rechecked | Merged, #8 |
| 2  | `migration/step-1-checklist`  | Feature rules and assignment; `docs/ENGINE_MAP.md`, the migration checklist              | Merged, #9 |

Decisions:

- The local commit that recorded pull request #7 (`507ab0e` on `migration/step-0-backups`, never pushed) was
  cherry-picked onto the step 1 branch, then brought up to date here.
- The generated map is committed, and `npm run map:check` in CI fails when it is out of date.
- No new package: the scripts use `parseAst` from Vite, a direct dependency, and their own tree walker. The `big-bang`
  scripts relied on `rollup/parseAst` and `estree-walker`, which are installed only as dependencies of Vite and Vue.
- Each binding and override layer records character offsets, so code is read by slice, not by line. A small slice
  helper stays outside the repository; `docs/engine-map/README.md` shows a one-line equivalent.
- From `big-bang-migration-BOOOM` (`61ccffe`), `scripts/analyze-engine.mjs` and `scripts/inventory-identifiers.mjs`
  were reviewed and run on the current code without merging the branch or using its documents. The owner's local copy
  of the branch has 8 more commits; none touches these scripts.
- The feature checklist (pull request 2) groups engine code by plan steps 4 to 10, plus shell and shared code, using
  entry points the owner reviews. Code shared by several features is flagged, not forced into one.
- The owner merged the feature rules without changes; they are treated as accepted.

## Approved step 2 plan

Approved on November 30, 2026. Done when all Vue parts share plugins and old screens look unchanged.

| PR | Branch                       | Work                                                                                    | State       |
|----|------------------------------|-----------------------------------------------------------------------------------------|-------------|
| 1  | `migration/step-2-visual`    | Screenshot comparison of a branch with its base, locally and in CI                      | Merged, #10 |
| 2  | `migration/step-2-app-root`  | One root app with Vuetify and Pinia; screens, islands and the clock mount in its context | Merged, #13 |
| 3  | `migration/step-2-css`       | Measure legacy rules that reach Vue elements; confine `arcana.css` to legacy areas       | Merged, #14 |

Decisions:

- **Departure from the plan:** islands are not hosted with `Teleport` in step 2. The engine calls `vueUI.flush()` and
  then immediately `modal.showModal()` in 5 places, and reads the page after render layers flush, so islands must mount
  synchronously. Teleport renders on Vue's next update. Screens, islands and the clock mount in the root app's context
  instead, which shares its plugins and keeps mounting synchronous. Teleport comes in each feature's slice, once the
  engine no longer waits for the island.
- Packages for pull request 2: `pinia` 4.1.0 with its required peer `@vue/devtools-api` 8.2.1 (6 more packages), exact
  versions. Alternatives considered: Pinia 3.0.4, plain reactive modules.
- Not added: `vite-plugin-vuetify` (components are imported one by one), a Vue DevTools package (the browser extension
  works with `npm run dev`), Vuetify's global base styles (their reset would change legacy screens).
- The screenshot comparison runs locally and in CI on Linux and Windows.
- CSS isolation keeps the current look of Vue components that pick up legacy styles; any visible change is listed for
  the owner instead of shipped.
- A fresh Opus 5.5 session reviews pull requests 2 and 3 before they are merged. The owner does a short Windows check
  after step 2.
- Separate folders (November 30, 2026): the owner works in `C:\Users\takis\PycharmProjects\arcana-dm-companion` with
  PyCharm. Claude sessions work in the git worktree `C:\Users\takis\PycharmProjects\arcana-dm-companion-claude`, which
  shares the repository but has its own checkout and `node_modules`. Git won't check out one branch in both folders.
  This followed branch switches in the shared folder during the feature guide work, made by the owner in PyCharm.
- Merging into `main` (owner's request, November 30, 2026): `migration/vue-vuetify` goes to `main` once this CI change
  is on it, by fast-forward so both branches stay identical. `CLAUDE.md` goes to `main` unchanged, so its migration
  rules apply to every Claude session there. The screenshot comparison and `map:check` run only for pull requests into
  `migration/*` branches (and `map:check` also on pushes to the integration branch); lint, format check, check, tests,
  build and the browser and desktop smoke tests run for every pull request.
- The 19 `vueUI.start` actions stay where they are until each feature's slice.
- CSS isolation (November 30, 2026, after the measurement): the owner chose to put all of `arcana.css` into
  `@layer legacy` now rather than confine legacy CSS per feature slice, for time and token efficiency, and accepted the
  resulting small layout shifts in 24 screenshots ("the layout shifts are not important"). Unlayered Vuetify and Vue
  component styles now win over legacy rules; legacy-rendered screens are unchanged.
- Intended screen changes: `tests/visual/approved.json` lists screenshots the owner approved to differ from one exact
  base commit. The comparison captures them but doesn't compare them; an approval for another base is ignored. Once
  its pull request is merged, the file is deleted (as in the step 2 follow-up), so it can't mask anything later.
- Hover on Vuetify buttons (after the review of #14): legacy `button:hover` used to turn their border gold; with the
  layer it stays off-white. The owner kept the new look (November 30, 2026).

## Approved step 3 plan

Approved on November 30, 2026, with the recommended answers and the naming rule. Done when old and current backups
import correctly and no data is lost. Each pull request starts from the integration branch and is merged before the
next starts; none changes behavior, storage names or formats.

| PR | Branch                            | Work                                                                                 | State       |
|----|-----------------------------------|--------------------------------------------------------------------------------------|-------------|
| 1  | `migration/step-3-domain`         | Tested pure rules (combat, character sheet merge, session clock) into `src/domain/`  | Merged, #18 |
| 2  | `migration/step-3-validation`     | Backup validators and package rules into `src/domain/` and `src/services/`            | Merged, #19 |
| 3  | `migration/step-3-repository`     | IndexedDB repository: open, read, write; conflict and recovery state deferred to step 4 | Merged, #21 |
| 4  | `migration/step-3-assets-backup`  | Attachment storage, export and import; one wrapper for every desktop call            | Merged, #22 |

Decisions:

- A fresh Opus 5.5 session reviews pull requests 2, 3 and 4 before they are merged; pull request 1 is mechanical.
- Older tests that cut engine code out of its source text switch to importing the new modules, with the same
  assertions.
- A restored campaign still refuses its own earlier session reports (`BASELINE.md`); step 3 keeps that unchanged, and
  any fix is separate work.
- The owner does one Windows check, after step 3 (the plan asks for one after steps 2 and 3).
- No new packages: repository tests use a small hand-written IndexedDB stand-in and the existing browser tests.
- Scope change confirmed by the owner (November 30, 2026, after the review of #21): the storage state (`db`, `storageOK`,
  `savedRaw9`, `conflict9`, `recovery8`, `storageError13`) and the boot lines that decide recovery mode stay in the
  engine; they move to a store in step 4, which must keep the conflict guard, recovery mode and legacy `localStorage`
  loading. `tests/e2e/storage-protection.spec.js` protects all three.
- **Naming rule:**
  - Code moving out of the engine gets clear names in its new module. The engine imports it under the old name
    (`import { sortByInitiative as sorted18 }`).
  - Names inside the engine stay as they are; the engine is deleted in step 11.
  - Stored and shared names are never renamed during the migration. That covers database names, storage keys,
    property names in saved data (`live13`, `tools18`, `economy23`…), the `.arcana` and `.arcana-session` formats,
    and `data-*` attributes and ids that the engine and Vue share. New code may give them readable names internally
    and translate in one place.
  - Shared page names become renamable at each feature's switch-over.
  - Stored names only change in a versioned format change with an upgrade path, ideally decided in step 13.
- "How to move engine code" in `docs/FEATURE_GUIDE.md` (owner's request, November 30, 2026; deferred during pull
  request 3): the method step 3 used, written down for later steps. It's a docs-only pull request from
  `migration/step-3-move-guide`, independent of pull request 4; checked with Prettier and `map:check` only.

## Approved step 4 plan

Approved on November 30, 2026, with the recommended answers below. Done when library, home and sessions run on stores
and serve as the template for later features. Each pull request starts from the integration branch and is merged
before the next starts. None changes stored names or formats.

| PR | Branch                              | Work                                                                                                                         | State    |
|----|-------------------------------------|------------------------------------------------------------------------------------------------------------------------------|----------|
| 1  | `migration/step-4-shared-helpers`   | `uid`, `zero`, `ready` into `src/services/ids.js` and `src/domain/campaign.js`; the long-term store and storage target; this plan | Merged, #24 |
| 2  | `migration/step-4-storage-store`    | The adapter (`src/legacy/adapter.js`) and a `storage` store: `db` and the storage state, the boot lines that load it and decide recovery mode, the save queue and `save()`, behind a minimal repository interface | Merged, #26 |
| 3  | `migration/step-4-campaigns-store`  | `campaigns` store (current and recent campaign; open, create, remove) and `sessions` store (getters; actions through the adapter); screens unchanged | Merged, #27 |
| 4  | `migration/step-4-library-screens`  | Home, Library and the Session Zero welcome read the stores and call store actions; New Campaign and Delete dialogs in Vuetify; their engine paths removed; screens move to `src/features/library/` | Merged, #28 |
| 5  | `migration/step-4-sessions-screen`  | The sessions screen on the stores; other features' buttons through named engine entry points; their dead engine branches removed | Merged, #30 |
| 6  | `migration/step-4-close`            | Checklist ticks, a "Stores and the adapter" section in the feature guide, screenshot scenes for the new dialogs         | Merged, #31 |

Each pull request that moves code (2 to 5) is checked before commit with a one-time script outside the repository that
runs the base commit's engine lines and the new code side by side on the same stand-ins, plus planted mistakes, as in
step 3. Pull requests 4 and 5 compare each old `data-*` click with the new store action.

Decisions:

- **Storage owner:** the storage state gets its own `storage` store. The plan starts with `campaigns`, `sessions` and
  `ui`; storage is kept apart from the library.
- **`db` (temporary):** the storage store holds the single saved database object, marked raw (no deep reactivity, no
  copy), and a revision counter tells Vue when to read it again. The engine keeps a second name for the same object,
  assigned once at boot. Features still in the engine change it in place and save through the store's `save()`. The
  owner wants this recorded as temporary, with the long-term target now in the plan's "Target architecture"
  (November 30, 2026, from a side session).
- **Engine reads of the moved state:** imported names are read-only, so step 3's "import under the old name" can't
  carry state that changes. About 20 engine lines change to reads from the store under its clear names. No copy of the
  state stays in the engine.
- **`sid`, `step`, `route`** stay in the engine during step 4: most of their writers are in preparation and live code,
  and routes move in step 5. The `sessions` store holds no current session yet.
- **No `ui` store** in step 4. The last opened campaign goes to the `campaigns` store (storage key
  `arcana.ui10.recent` unchanged); focus mode and routes are shell work (step 5).
- **Dialogs:** the New Campaign and Delete Campaign dialogs leave the engine's HTML and become Vuetify, with the same
  text; the owner approves the changed screenshots. The screens' native search field, filter and buttons stay until
  step 5 converts controls.
- **Other features' buttons on the sessions screen** (start, resume, report, return to draft) go through named engine
  entry points on the adapter, and their engine branches that no other Vue file uses are removed.
  `SessionLifecycleActions` (live) and the `data-reporttool18` handler (still used by `SessionReport`) stay with their
  features. The session-creation dialog and the `openSession` layers of preparation and live stay in the engine,
  called through the adapter.
- **`setCampaign`'s two preparation layers** (resetting the relationship graph and member views) become one engine hook
  that the `campaigns` store calls, in the same order.
- **`// @ts-check`:** not added in step 4. TypeScript isn't installed and nothing runs a type check, so the comment
  would only help editors. This departs from the plan's tooling table ("from step 3, new modules"); revisit with a
  type-check step, or in step 14.
- **Deleting a campaign** removes its metadata but leaves its attachments in `arcana.dm.assets.v002`. Kept unchanged in
  step 4; whether it is a bug is an open question.
- **Reviews:** a fresh Opus 5.5 session reviews pull requests 2, 3 and 5 before they are merged. Pull request 4 is
  optional, pull request 1 is mechanical and pull request 6 is documentation.

## Approved step 5 plan

Approved on December 2, 2026, with the recommended answers below. Done when converted components use stores where
state is shared (plan). Each pull request starts from the integration branch and is merged before the next starts.
None changes stored names or formats. Vue Router is the only planned new package (plan, "Recommended tools"); its
reason and alternatives are recorded before it is added. It is deferred to step 6 (see Decisions), so step 5 adds no
package.

| PR | Branch                         | Work                                                                                                                  | State       |
|----|--------------------------------|-----------------------------------------------------------------------------------------------------------------------|-------------|
| 1  | `migration/step-5-ui-store`    | A `ui` store for focus mode, guide mode and DM Guide on/off (keys `arcana.guideMode9` and `arcana.help6` unchanged); this plan | Merged, #33  |
| 2  | `migration/step-5-router`      | The ui store takes over `route` and the `go` chain (9 routes), synchronously; the live play and audio layers of `go` become navigation hooks in the same order. Vue Router is deferred to step 6 (see Decisions) | Merged, #34 |
| 3  | `migration/step-5-header`      | Header and footer in Vuetify, with the controls the engine inserts at boot (DM Guide toggle, guide mode, search); notifications as a Vuetify snackbar and list | Merged, #36 |
| 4  | `migration/step-5-dialogs`     | A Vue dialog host and the shell's own dialog (campaign search); the engine's shared dialog stays for features still in the engine | In progress |
| 5  | `migration/step-5-controls`    | The library screens' native search field, filter and buttons in Vuetify (deferred in step 4)                        | Planned     |
| 6  | `migration/step-5-close`       | Checklist ticks, feature guide, screenshot scenes                                                                    | Planned     |

Decisions:

- **Router history:** memory history. Today the URL never changes between screens and Back doesn't move between them;
  memory history keeps that. Hash history would change behavior.
- **Native controls:** the shell's and the library's only. Other Vue components sit inside legacy screens of later
  features (launch, report, turn tracker, spellbook and others) and convert in their features' steps, so their
  screenshots change once. This narrows the plan's wording ("convert remaining native controls").
- **DM Guide help, smart dropdowns and view memory** act only on legacy HTML and stay in the engine until the screens
  they act on move; they shrink feature by feature and go in step 11. Their controls (DM Guide toggle, guide mode) move
  to the header and their state to the `ui` store.
- **Reviews:** a fresh Opus 5.5 session reviews pull requests 1 and 2 before they are merged; the others on request.
  The plan recommends Sonnet 5.5 for step 5.
- **Departure from the plan's tools: Vue Router deferred** (owner's decision, December 2, 2026, asked twice). The
  engine relies on `go` drawing the new screen before it returns: code after a `go` call in the same handler sees the
  new screen, and a second `go` in one pass must not cancel the first. Vue Router's navigation finishes later. With
  no screen rendering through it yet, the router would only hold a name. Pull request 2 moves the route and `go` into
  the ui store instead, synchronously. Vue Router comes with the first screen that renders through a route component
  (step 6), with its reason and alternatives recorded then; memory history still applies. A check with a planted
  asynchronous `go` showed the focus move after opening a campaign or session still works on real clicks (the
  browser runs microtasks between event listeners), so the first reason given for the decision was weaker than
  stated; the owner kept the decision after hearing that.

## Review of the `big-bang` engine scripts

Both ran on the current code (output to a temporary folder): 708 bindings, 391 functions, 89 called pure; 401
function names, 165 data attributes, 297 CSS class tokens, 7 storage keys. They weren't copied, because:

- `analyze-engine.mjs` keys bindings by name and skips reassignments, so it has no override chains, the main thing step 1
  needs. It also misses the 14 statements inside the top-level `if (vueUI) { ... }` block, where the Vue island layers
  are.
- Its scope handling treats any name declared in a nested function as local to the whole function.
- `inventory-identifiers.mjs` reads a fixed list of 10 Vue files (there are 44), counts every regular-expression match
  in the stylesheet, not only selectors, and has no file or engine cross-references.
- Neither records events, storage writes, desktop calls, offsets or tests.

`scripts/engine-map/` replaces both and keeps their useful parts: per-binding references, browser access, mutable
state, purity, data attributes, classes and storage keys.

## Packages

All development packages added by step 0, at exact versions. Step 1 adds none. Runtime packages added by step 2 follow
the table.

| Package                                        | Why                                                                          | Alternatives considered                |
|------------------------------------------------|------------------------------------------------------------------------------|----------------------------------------|
| `vitest` 4.1.12                                | Tests that share the Vite setup; version 5 drops Node 20, still in `engines` | `node:test`, Jest, Vitest 5            |
| `@vue/test-utils` 2.4.11                       | Mounts Vue components                                                        | Testing Library, version 2.6.0         |
| `jsdom` 28.1.0                                 | Page environment covering the `engines` range; 31 excludes Node 24.14.0      | `happy-dom`, newer `jsdom`             |
| `@playwright/test` 1.65.1                      | Browser and Electron smoke tests                                             | The `big-bang` browser client, Cypress |
| `eslint` 10.16.0, `@eslint/js` 10.0.1          | Catches errors; excludes only Node 22.12.x from `engines`                    | ESLint 9, Biome                        |
| `eslint-plugin-vue` 10.12.1, `globals` 17.14.0 | Vue rules; browser and Node globals                                          | Hand-written settings                  |
| `prettier` 3.10.1                              | Formats new files; must accept Windows line endings                          | ESLint style rules                     |

Runtime packages added by step 2, pull request 2, at exact versions in `dependencies`:

| Package                     | Why                                                                                    | Alternatives considered                         |
|-----------------------------|----------------------------------------------------------------------------------------|-------------------------------------------------|
| `pinia` 4.1.0               | Shared state for the stores the plan adds from step 4; supports Vue 3.5.46             | Pinia 3.0.4; plain reactive modules             |
| `@vue/devtools-api` 8.2.1   | Required peer of Pinia 4 (not optional); must be installed alongside                  | None: Pinia 4 doesn't install without it        |

- They bring 6 more packages: `nostics` 1.4.0 (from Pinia), and `@vue/devtools-kit` 8.2.1, `@vue/devtools-shared`
  8.2.1, `birpc` 2.9.0, `hookable` 5.5.3 and `perfect-debounce` 2.1.0 (from `@vue/devtools-api`). All 8 are MIT.
- Pinia 4 ships only as ES modules. The app, Vitest and Electron's renderer load ES modules; the `node --test` tests
  don't import it.

- `@vue/test-utils` 2.6.0 was approved first. It brings `js-beautify` 2, whose dependencies require Node 22.22.2 or
  24.15.0 and newer, which excludes the local Node 24.14.0. Version 2.4.11 doesn't.
- `eslint-plugin-vue` also requires `vue-eslint-parser` as a peer dependency. npm installed 10.4.2 (MIT) and the
  lockfile pins it; it isn't a direct dependency. This plugin can't run without it.
- `eslint-config-prettier` isn't needed because only the plugin's `essential` rules are on.
- `npm audit` reports 9 moderate and 1 high finding, all in development packages (December 2, 2026). Six moderate
  ones predate the migration (`electron-builder`); three more come with `@vue/test-utils` (`js-beautify`,
  `editorconfig`, `glob`). `npm audit --omit=dev` reports none.
- High, left open: `tar` 7.5.24, through `electron-builder` (`app-builder-lib`, and `node-gyp` under
  `@electron/rebuild`). No 7.x release fixes it, and those packages still ask for `^7`. Forcing `tar` 8 would break
  how `node-gyp` 12 streams a download into it and needs Node 22 or later, while `engines` allows Node 20. Packaging
  uses it to unpack build tools that are checked against pinned SHA-256 values (read in the code). Recheck when
  `electron-builder` and `node-gyp` move to `tar` 8.

## Done

- **Pull request 1 (merged):** `CLAUDE.md` (repository root) and the plan, unchanged; CI for every pull request and for
  pushes to `migration/vue-vuetify`; this file.
- **Pull request 2 (merged):** ESLint with a baseline of old findings, Prettier for new files, both in CI.
- **Pull request 3 (merged):** component, browser and desktop smoke tests, with browser and desktop CI jobs.
- **Pull request 4:**
  - Sample `.arcana` and `.arcana-session` files with made-up data from Hotfix 7, `aa42808` and `1a49ce3`, in
    `tests/fixtures/`.
  - Tests for import, reload, export and re-import, refused packages, session packages, and the desktop save dialog.
  - Review of the `big-bang` scripts; their seed data and useful flows ported, adding populated live play, combat, run
    history and Party Connections tests.
  - `docs/BASELINE.md`: today's behavior, the one known limitation found, the script review and what isn't covered.
- No app code and no test that existed before the migration changed. Two files added in pull request 3 changed:
  `tests/e2e/arcana.js` can accept an expected browser dialog, and the desktop launch test now shares
  `tests/electron/desktop.js`.
- **Step 1, pull request 1 ([#8](https://github.com/gkarelasmec/arcana-dm-companion/pull/8), merged):**
  - `scripts/engine-map/` (`analyze.mjs`, `inventory.mjs`, `run.mjs`) and `npm run map:engine` / `map:check`.
  - `docs/engine-map/`: `engine-analysis.json`, `identifier-inventory.json` and a `README.md` explaining every field and
    its limits.
  - `tests/unit/engine-map.spec.js`: 11 tests on a made-up engine snippet.
  - `map:check` added to the CI checks job; the generated JSON added to `.prettierignore`.
  - No app code changed.
- **Step 1, pull request 2 ([#9](https://github.com/gkarelasmec/arcana-dm-companion/pull/9), merged):**
  - `scripts/engine-map/features.mjs`: hand-written rules that assign engine names to the eight plan features
    (storage, library, shell, preparation, resources, live, combat, maps).
  - `scripts/engine-map/assign.mjs` and `report.mjs`: derive the rest of the assignment and, per feature, entry
    points, dependencies, override chains, shared state, storage and desktop use, islands, Vue dependents and tests.
  - `docs/engine-map/features.json` and `FEATURES.md`, generated; `map:check` now also fails when a rule names code
    that doesn't exist or puts a name in two features.
  - `docs/ENGINE_MAP.md`: the migration checklist, with cross-cutting items and one section per step from 3 to 10.
  - 5 more unit tests (16 in `engine-map.spec.js`).
  - The unit test builds the engine path from two parts. In pull request 1 the inventory had counted it as a test
    that reads the engine (16 files instead of 15); the generated inventory is corrected.
  - No app code changed.
- **Step 2, pull request 1 ([#10](https://github.com/gkarelasmec/arcana-dm-companion/pull/10), merged):**
  - `npm run test:visual` (`scripts/visual/run.mjs`): extracts the base ref's app folder with a temporary git index,
    builds it and the working tree, screenshots both with `playwright.visual.config.js`, and compares. Default base:
    `origin/migration/vue-vuetify`; `--base <ref>` picks another. Output and report: `test-results/visual/`.
  - `tests/visual/screens.spec.js`: 9 scenes, 50 screenshots, made-up data only, with a fixed date and time. Main menu,
    library, campaign sessions, new campaign dialog, Session Zero welcome and its 8 steps, an open Vuetify menu in a
    legacy step, the Party Connections graph and relationship dialog with its menu, session preparation and its 12
    steps, the launch screen, the 14 live sections of a populated session, the end-of-session dialog and report, a
    Digital session and its Player Screen.
  - CI: a `visual` job on Linux and Windows for pull requests, comparing with the target branch.
  - `BASELINE.md`: the "Not covered" note on screenshots updated.
  - No app code changed. The engine map's inventory counts one more test file.
- **Feature guide ([#11](https://github.com/gkarelasmec/arcana-dm-companion/pull/11), merged; requested by the owner,
  outside the step plan):** `docs/FEATURE_GUIDE.md` tells agents and
  contributors how to build new features in Vue and Vuetify during the migration: where code goes, how to work with the
  engine without a second data owner, Vuetify, icon, dialog and style rules, text and data rules, packages, tests and
  checks, and when to ask. At the owner's request, `AGENTS.md` (repository root) points to it at the top of
  "Frontend changes".
- **Step 2, pull request 2 ([#13](https://github.com/gkarelasmec/arcana-dm-companion/pull/13), merged):**
  - `src/designSystem.js`: the root app installs Vuetify and Pinia once (`createArcanaApp`, which now refuses to run
    twice) and exports the `pinia` instance. `mountInRoot(component, props, element)` renders a component into an
    element inside the root app's context, immediately, and returns `{ unmount }`. It prepares the element as
    `app.mount()` did: emptied first, then marked `data-v-app`.
  - `screenOutlet.js`, `uiBridge.js` and `chronometerBridge.js` use `mountInRoot` instead of creating their own apps.
    Only the mounting lines changed; these files keep their old formatting and stay in `.prettierignore`.
  - `tests/unit/root-app.spec.js`: 7 tests. Parts mount immediately, share one Pinia and the root's provides, and
    get the root's Vuetify theme; unmounting runs `onUnmounted` and stops watchers; the real island bridge renders a
    schedule island on flush, sends its action to the engine, and unmounts islands whose host is removed or changes
    kind; the screen outlet unmounts its Vue screen before legacy HTML; the clock mounts and disposes; a second root
    app is refused; and a known limit is recorded: two parts can generate the same field id.
  - After the review, `mountInRoot`'s comment and the feature guide state its limits: a part shares the root's context
    but not its component tree (no `provide()` from `App.vue` or Vuetify layout components, no `errorCaptured` from
    `App.vue`), and generated field ids can repeat across parts.
  - `docs/FEATURE_GUIDE.md`: Pinia is installed; one Vue app; mount components with `mountInRoot`.
  - No stores yet; step 4 adds them. No screen changes intended or seen.
- **Step 2, pull request 3 ([#14](https://github.com/gkarelasmec/arcana-dm-companion/pull/14), merged):**
  - `tests/visual/scenes.js`: the screenshot scenes, shared by the comparison and the audit. `screens.spec.js` now
    runs them; screenshot names and settings are unchanged.
  - `npm run audit:css` (`playwright.audit.config.js`, `vite.audit.config.js`, `tests/css-audit/legacy-css.spec.js`):
    builds an audit build where Vue tags its elements, walks the scenes, and reports which `arcana.css` rules match
    Vue-rendered elements, by component, with Vuetify and `!important` counts. Output in `test-results/css-audit/`; a
    copy of the report is in `docs/css-audit/legacy-css-report.md`. It reads pages only and is not part of CI.
  - `src/styles/arcana.css`: wrapped in `@layer legacy { … }` with a comment; 5 lines added, no rule changed.
  - `tests/visual/approved.json` and its handling in `scripts/visual/run.mjs` and `screens.spec.js` (see Decisions);
    it approves the 24 changed screenshots against base `c8617bc`.
  - `docs/FEATURE_GUIDE.md`: the layer and what it means for new styles; how to approve intended screen changes.
- **Step 2 follow-up ([#17](https://github.com/gkarelasmec/arcana-dm-companion/pull/17), merged as `ce7b644`, all
  seven CI jobs passed):** the fixes from the review of #14, listed under Verified.
- **Step 5, pull request 4 ([#37](https://github.com/gkarelasmec/arcana-dm-companion/pull/37), `migration/step-5-dialogs`, open):**
  - `DialogHost.vue` (new) shows the shell's own dialogs, one at a time, from `ui.dialog` (`openDialog`,
    `closeDialog`; not stored). It behaves as the native dialog did: it appears at once, closes with Escape or Close but
    not on a click outside, and returns the focus. The engine's shared dialog is unchanged.
  - Campaign search is the first: `CampaignSearchDialog.vue` (Vuetify field, type list and checkbox; same text) and
    `src/domain/campaignSearch.js` (the engine's `rank8`). Engine: `search7` collects the rows and calls
    `ui.openDialog`; the `search10` layer became `linkFromSearch7`, `searchClosed7` and `openFromSearch7`, registered
    as the entry points `linkFromSearch`, `searchClosed` and `openFromSearch`. Line count unchanged. Map: 663 bindings.
  - `src/styles/legacy-dialog.css` (new): the legacy look for a Vuetify dialog, shared by the host and the notification
    panel (moved out of `ArcanaNotifications.vue`).
  - Notification panel: `capture-focus` is off while a shell dialog is open, and its opening no longer takes the focus
    from the search.
  - Visible differences: no DM Guide "?" beside the title; Vuetify field, type list (now 220px wide) and checkbox; the
    dialog is about 22px shorter; the "Resource linked" toast shows sharply above the dialog instead of blurred behind;
    the type list no longer prints the DM Guide's caption "“Scene” is a geographic reference point." (and the like)
    under each type.
  - Keyboard and focus differences: Tab stays inside the dialog; after a click outside, the focus is on the page body
    (before: the dialog), and Escape and Tab still work; the type list takes the arrow keys once its opening animation
    ends.
  - Approved with the plan (December 3, 2026): the visible differences above except the type list's captions and sizes,
    and a bug fix: an editor opened from a search result now has its wide layout and can remove attachments (the old
    dialog's late `close` event undid both).
  - Approved after the review of the result (December 3, 2026): the `campaign-search` screenshot, in
    `tests/visual/approved.json` against `f4502b3`; and with a native popup open (for example an attachment preview),
    Ctrl+K now does nothing, where before the search opened over it. It stays so until those popups move.
  - Tests: `tests/e2e/campaign-search.spec.js` (new, 21 tests; the recording part was written and passed on the unchanged
    app first), `tests/unit/campaign-search.spec.js` (new, 11), one test in `ui-store.spec.js`, and the screenshot scene
    `campaign-search`. Changes to recorded tests: the type list is opened with a forced click (Vuetify draws the value
    over its input); "All types" is chosen after scrolling the virtualized list to the top; the keyboard test waits for
    the list's opening animation; the "over the notification panel" test waits for the panel first, and the cases
    without a wait are a new test. No test from before this pull request changed.
  - Also: `tests/visual/approved.json` (pull request 3) deleted and pull request 3 marked as merged.
  - CI at `1382af0`: six jobs passed; "Check, test and build (windows-latest)" failed because `shell-header.spec.js`
    didn't load. Both components used `legacy-dialog.css` through `<style src>`, for which `@vitejs/plugin-vue` 6.0.11
    keeps one owner, so it failed or not by the order it processed them. In the app build the same mistake had given
    the host's copy the notification panel's scope; it looked right through the panel's own copy. Fixed by importing
    the stylesheet in each component's script.
- **Step 5, pull request 3 ([#36](https://github.com/gkarelasmec/arcana-dm-companion/pull/36), `migration/step-5-header`, merged as `f4502b3`):**
  - The header's controls are Vue and Vuetify: `ArcanaHeader.vue` and the new `DmGuideControls.vue` (DM Guide toggle
    and detail level; the level is a `VSelect` instead of a native select). The footer is a `VFooter`. The toast message
    is the new `ArcanaToast.vue` (`VSnackbar`), timed by `showToast` in `src/composables/notifications.js`. The
    notification panel is a `VDialog` with a `VList`.
  - The engine no longer creates the DM Guide toggle, the level select, the search button or the recovery button, nor
    sets the main menu button. The ui store holds which of them show (`controlsReady`, `searchAvailable`,
    `recoveryAvailable`; not stored), and calls the new entry points `showGuide` and `showGuideMode` after a change.
    Also new: `openMainMenu`, `openSearch`, `openRecovery`. The save status text stays with the engine.
  - Look: where it came from `arcana.css`, `all: revert-layer` removes Vuetify's styles so the legacy rules apply, with
    no copied CSS (until step 11). Only the level dropdown is styled in its component.
  - Visible differences, approved by the owner on December 2, 2026: the dropdown's arrow is the `@mdi/js` chevron; its open list is a
    Vuetify menu instead of the system's; the notification panel has no DM Guide "?" marker (agreed in the plan).
  - Keyboard difference: on the closed native select the arrows changed the value; the Vuetify dropdown opens its menu,
    and the first arrow lands on the first option.
  - Tests: `tests/e2e/shell-header.spec.js` (new, 14 tests; 13 written and passing on the unchanged app before the
    change, one added for a bug found while building it; two strengthened, below), `tests/unit/shell-header.spec.js`
    (new, 9 tests), 2 new tests in `ui-store.spec.js`, and a keyboard test in `shell-preferences.spec.js`.
  - Existing browser tests changed because the level is no longer a native select and Main Menu is now a Vuetify button:
    `shell-preferences.spec.js` chooses the level from the menu and reads the option's text, not its value;
    `vuetify-base.spec.js` uses the wizard's Next button as its example of a legacy button.
  - Found and fixed before committing: Vuetify's focus ring on a button framed the whole header; the panel's backdrop had
    lost its blur, its entries had gained side padding and it sat off center on a narrow window. In the new tests: a
    check that a click outside leaves the panel open passed with the panel closing; the toast test had a race; the focus
    test passed without the engine line it guards.
  - `FEATURE_GUIDE.md`, `ENGINE_MAP.md` (step 5 items, shifted line numbers) and the engine map (662 bindings)
    updated; three rewritten components are formatted and out of `.prettierignore`.
  - At the owner's request, the `arcana.css` selectors that aimed at a dropdown in the header, and at controls nothing
    creates, are removed: `#guideMode9`, `#storageHelp9`, `#prepMode`, `.guide-select-fix`, `.topright select` and
    `.topright .smartselect11`. Other parts of those rules are unchanged. The file's other unused rules weren't looked for.
  - `tests/visual/approved.json` approved 47 screenshots against `b26f117`; deleted after the merge, in pull request 4.
  - CI at `ff224fa`: six jobs passed; the Linux screenshot job failed on `new-campaign-dialog`,
    `new-campaign-dialog-blank-title` and `delete-campaign-dialog`, 24 pixels each. A local pixel comparison of the three
    found differences only at the dropdown arrow, dimmed behind the dialog (below the comparison threshold on Windows).
    The owner approved adding them on December 3, 2026. The Linux images weren't viewed.
  - CI at `e835861`: all seven jobs passed. Merged by the owner.
- **Step 5, pull request 2 ([#34](https://github.com/gkarelasmec/arcana-dm-companion/pull/34), `migration/step-5-router`, merged as `5a5b1fd`):**
  - `src/stores/ui.js`: the ui store owns the route (`route`, the engine's `route`; starts at 'campaigns', as before)
    and navigation. Actions: `setRoute` (sets the route without drawing; the engine's boot line 623 calls it with
    'main'), `beforeNavigate` (registers a navigation hook) and `go` (runs the hooks newest first with the next route,
    while `route` still holds the current one; then sets the route; then calls the engine entry point `showRoute`).
    Everything finishes before `go` returns. A hook that throws stops the navigation, as a throwing layer did.
  - Engine: the route declaration is gone from line 66. `go` (line 73) is `ui.go(r)`. `connectEngine` (line 120)
    adds `showRoute` (`render()`, then scroll to the top: the base `go`'s other two steps). The live play layer
    (line 1980) and the audio layer (line 2042), which wrapped `go`, are `ui.beforeNavigate(...)` at the same lines
    with the same bodies. 71 reads of `route` use `ui.route`. 58 lines changed, none added or removed; with `route`
    renamed in the base, 6 lines differ. Map: 666 bindings (3 fewer: `route`, `previousGo13`, `baseGo16`); `go` is no
    longer an override chain; lines 1980 and 2042 are boot calls. `scripts/engine-map/features.mjs` drops `route`
    from the shell's names.
  - Tests: `tests/e2e/navigation.spec.js` (new, 4 tests), all passing on the unchanged app: focus moves to the new
    screen's heading after opening a campaign and a session; leaving live play pauses the session; leaving live play
    stops its audio and resets the audio panel's settings (added after the review); leaving a Digital session closes
    the Player Screen. `tests/unit/ui-store.spec.js`: 4 new tests for the route, the hook order, `go`
    finishing before it returns, and errors in a hook or in drawing.
  - Older tests changed, setup only: 5 files (`advancement-regression`, `attachment-workflows`,
    `game-revelation-integration`, `persistence-queue`, `writing-studio`) run engine slices with stand-ins; 10
    stand-ins `route: 'X'` became `ui: { route: 'X' }`, because the slices now read `ui.route`. One slice end marker
    in `game-revelation-integration` names the line it cuts at, which now reads `ui.route`. No assertion changed.
  - `FEATURE_GUIDE.md` (the ui store row, `showRoute`, navigation hooks, Vue Router's timing) and `ENGINE_MAP.md`
    (the `go` chain and the step 5 route item ticked; counts) updated.
- **Step 5, pull request 1 ([#33](https://github.com/gkarelasmec/arcana-dm-companion/pull/33), `migration/step-5-ui-store`, merged as `5d0e87a`):**
  - `src/stores/ui.js` (new): the ui store owns the shell's display preferences: `guideOn` (the engine's `help6On`),
    `guideMode` (`guideMode9`) and `focusMode` (`ui10.focus`: focus mode, shared by the Session Zero and session
    preparation wizards). Actions: `loadGuide`, `loadGuideMode`, `toggleGuide`,
    `setGuideMode`, `setFocusMode`.
  - `src/services/uiPreferences.js` (new): reads and writes `arcana.help6` ('on' or 'off'; only 'off' turns the
    guide off) and `arcana.guideMode9` ('full', 'focused' or 'minimal'; anything else reads as 'full', and the stored
    value is left as it is), with the engine's fallbacks when localStorage fails. Keys and values unchanged.
  - `src/legacy/adapter.js`: `uiForEngine()`.
  - Engine: `const ui=uiForEngine();` after the other stores. The two boot lines that read the preferences became
    `ui.loadGuide()` and `ui.loadGuideMode()`, at the same points, so the order of storage reads is unchanged. The
    DM Guide toggle's click handler calls `ui.toggleGuide()`, the guide mode select's change handler
    `ui.setGuideMode(value)`, and `setWritingFocus` `ui.setFocusMode(focused)`; each still updates the page itself, as
    before. 20 reads now use the store's names. The engine still builds the controls; they move in pull request 3.
    16 lines changed and 1 added; after renaming the three names in the base, 7 lines differ. Map: 669 bindings (2 fewer); `scripts/engine-map/features.mjs` assigns `ui` to the shell.
  - Not moved: `AdvancementField` (a preparation island) still reads the guide state from the body's class and data
    attribute that the engine sets; it can read the store in step 6. Recorded in `ENGINE_MAP.md`.
  - Tests: `tests/e2e/shell-preferences.spec.js` (new, 8 tests), all passing on the unchanged app: the DM Guide
    toggle and the guide mode remembered across a reload, unknown stored values, a blocked localStorage, focus mode
    lasting across Session Zero steps and screens until a reload and shared with the session preparation wizard, the
    DM Guide toggle stopping help tooltips, and the guide mode deciding the descriptions in the engine's dropdown
    menus. Nothing covered these before. Not reached by a browser test: Focused mode shortening a description longer
    than 95 characters (the tested list has none) and the dropdown menu's width; the equivalence scripts cover both.
    `tests/unit/ui-store.spec.js` (new, 11 tests): the service's reads, writes and fallbacks, and the store's actions.
    No existing test changed.
  - `FEATURE_GUIDE.md` (the ui store in "Stores and the adapter") and `ENGINE_MAP.md` (step 5 item) updated. The
    added engine line moves every later line down by one; the current line references in both are updated.
  - Review by a fresh Opus 5.5 session, read-only at `e00fc9f`: nothing blocking. Its own script compared the base
    and new lines with the real store: 1,162 cases, no difference, all 9 of its planted mistakes caught. It reran
    every check (the full browser run needed one rerun after two page-load timeouts in tests that don't touch these
    settings) and ran the 5 browser tests against the base build: 5 of 5. Findings, all addressed in the follow-up
    commit: (1) focus mode was described as Session Zero's, but the session preparation wizard shares it (line 941);
    the comments and docs now say so, and a browser test covers it; (2) 17 of the 20 read sites had no test (help
    tooltips, dropdown descriptions); two browser tests added, each fails with its sites broken (the tooltip test
    only when both guards that check the guide are broken: the engine checks it when scheduling and when showing);
    (3) to (5) this entry's line count, its "not pushed" state and a long line in the feature guide. For
    information: no missed rename; the store isn't reset if the engine boots twice (it boots once); a read before
    the boot lines now gets the default instead of throwing (none happens).
- **Step 4, pull request 6 ([#31](https://github.com/gkarelasmec/arcana-dm-companion/pull/31), `migration/step-4-close`, merged as `a26ad90`; all seven CI jobs passed):** documentation and screenshot scenes; no app
  code changed.
  - `tests/visual/scenes.js`: a new scene, "delete campaign dialog" (the example campaign's Delete dialog, captured
    once focus is inside it), and a second screenshot in "new campaign dialog": the "Enter a campaign title." message
    for a blank title (`new-campaign-dialog-blank-title`). The existing `new-campaign-dialog` screenshot is taken
    first, as before. 10 scenes, 52 screenshots. An empty title gets the browser's own check, which a screenshot
    doesn't show, so it has no scene. The CSS audit (`npm run audit:css`) walks the same scenes; it wasn't rerun, and
    `docs/css-audit/legacy-css-report.md` still describes 9 scenes.
  - `FEATURE_GUIDE.md`: a new section, "Stores and the adapter": what each store owns, reading (summaries from
    `src/domain/`, the raw database and `revision`), changing (actions only, finishing through an engine entry point),
    the adapter (`…ForEngine()`, `connectEngine` and `engineEntry`, the open hook), the steps the library followed to
    move a screen onto stores, and how its tests are set up. The "Where code goes" table points to it instead of
    repeating the details.
  - `ENGINE_MAP.md`: ticked the `data-open-c`/`data-open-s`/`data-launch13`/`data-resume13`/`data-report13` item
    (split off `data-reporttool18`, which stays for the report, step 7) and the `screens.show` item (four screens take
    no props); `CampaignLibrary` taken off the `data-action` list; the `newSession` and `openSession` dead versions
    noted as kept, as approved, until preparation moves (step 6); a closing item for step 4 and a list of what is left
    of the library in the engine (10 bindings) and why.
  - Map regenerated: no change (671 bindings, 181 data attributes).
- **Step 4, pull request 5 ([#30](https://github.com/gkarelasmec/arcana-dm-companion/pull/30), `migration/step-4-sessions-screen`, merged as `8e75d38`):**
  - `CampaignSessions.vue` moved from `src/screens/` to `src/features/library/` and reads the campaigns and sessions
    stores instead of props: the open campaign (`current`), `isReady` and the new `listSummaries`, built by
    `summarizeForSessionList` in `src/domain/campaign.js` (id, number, title, status, `live`, `hasReport`, and
    `lifecycle`: what `SessionLifecycleActions` reads, in the record's shape, as a new object each time, so the
    component updates after a change in place). `norm8` is imported, not passed as a prop.
  - Buttons call sessions store actions: `open` and `create` (as before), `returnToDraft` (moved from the
    preparation handler: a planned session goes back to Draft, then `saveAndRender`), `start`, `resume` and
    `showReport`, which reach live play and the report through three new engine entry points: `startSession`
    (`beginLaunch13`), `resumeSession` (`resume13`) and `showReport` (sets the session, shows the report).
  - Engine: `sessionScreen` calls `screens.show('sessions')` without props (it still resets `returnPrep4`). Removed:
    the `openS` branch and the `newSession` case of the main click handler, the `draft5` branch of the preparation
    handler, the `resume13` branch of the live handler. Kept, because the engine's own workspace screen still has
    those buttons: the live handler's `launch13` and `report13` branches. 6 lines out, 5 in.
  - Still on the engine's attributes: "Campaigns" (`data-action="home"`, navigation), "Export .arcana"
    (`data-export`, also on the preparation screens), "Import Previous Session" (`data-reporttool18`, the report).
    `data-open-s` and `data-draft5` stay on their buttons for the DM Guide's help text (and `data-open-s` for the
    focus move after opening); no click handler reads them now.
  - Tests: `campaign-sessions.spec.js` rewritten for the stores (it mounted the screen with props), now also covering
    every button's action, a change in place reaching the lifecycle buttons, a paused session without live play, and a
    report on a session that isn't completed. `campaigns-store.spec.js`: the session summary, the new actions and
    `listSummaries`. Browser tests: the selectors for New Session, Start Session, Resume Session and Session Report
    changed to the buttons' names, because their `data-action`, `data-launch13`, `data-resume13` and
    `data-report13` attributes are gone (`arcana.js`, `populated.js`, `campaigns`, `live-session`,
    `preparation` and `session-package` specs, `visual/scenes.js`). What they check is unchanged.
  - `tests/visual/approved.json` from #29 deleted. `.prettierignore`: the moved screen left the list and was formatted.
  - `ENGINE_MAP.md` (step 4 items, handler lines), `FEATURE_GUIDE.md` (the library's screens, the stores and entry
    points). Map regenerated: 671 bindings (unchanged), 181 data attributes (1 fewer: `data-resume13`).
- **Vuetify base styles ([#29](https://github.com/gkarelasmec/arcana-dm-companion/pull/29), `migration/step-4-vuetify-base-styles`, merged as `c5684c6`, from `72a5cd5`; approved by the owner as the
  next work after pull request 4 (#28), and its 6 changed screenshots approved, December 1, 2026):**
  - `tests/visual/approved.json`: after pull request 4 was merged, the 6 approved screenshots are listed against the
    new base `a15ff05` (the same changes), with `new-campaign-dialog`, which the owner also approved. Delete the file
    once this is merged.
  - `src/styles/vuetify-base.css` (new), imported in `src/main.js` before `arcana.css`: a cascade layer
    `vuetify-base` below `legacy` with what Vuetify's components need from its base styles: `--v-theme-overlay-multiplier`
    and `--v-scrollbar-offset` on `:root` (without the multiplier a hovered or focused `VBtn` turned into an opaque
    block app-wide), `box-sizing: inherit` for the pseudo-elements of Vuetify's classes (the notch of outlined fields
    drew its bottom edge 1px low), and the reset's form rules for inputs inside `.v-field` (the browser's grey input
    box showed inside fields that no legacy rule styles, such as Location Connections' search and filters). Legacy rules
    still win where they set the same property, so legacy screens are unchanged. The full `vuetify/styles` stays out:
    its reset sets margins, paddings and form styles on every element.
  - Focus: one indicator per field. `designSystem.js` defaults `color: 'primary'` for `VAutocomplete`, `VCombobox`,
    `VFileInput`, `VTextField` and `VTextarea`, so a focused field outlines in gold, and `vuetify-base.css` turns the
    legacy focus ring off inside a field while Vuetify marks it focused (an `!important` rule in the lower layer beats
    the legacy `!important` ring). When Vuetify hasn't noticed the focus (a native autofocus), the legacy ring stays.
  - `AdvancementField.vue`: its focused border never applied, because `.v-field.v-field` was more specific than
    `.v-field--focused`; the legacy ring hid that. The focused rule now uses `.v-field.v-field--focused`. A bug fix,
    reported here: with the ring off, the field would otherwise have shown no focus.
  - Test: `tests/e2e/vuetify-base.spec.js` (hover tint, input reset, one focus indicator, a legacy button unchanged). It
    fails without the stylesheet and with the layers in the wrong order.
  - `FEATURE_GUIDE.md`: the Vuetify section explains the base layer and the focus rule.
  - After pull request 4 was merged (`a15ff05`), the integration branch was merged in. Conflicts: this file (both
    entries kept), the identifier inventory (regenerated) and `approved.json` (both added it; rewritten for the new
    base). The New Campaign and Delete dialogs' local workarounds (input reset, overlay multiplier) and the feature
    guide's note about them were removed: the base layer covers them.
  - Not done: Vuetify's transitions (also in its base styles) aren't loaded, so dialogs and menus still appear without
    animation, as today.
- **Step 4, pull request 4 ([#28](https://github.com/gkarelasmec/arcana-dm-companion/pull/28), `migration/step-4-library-screens`, merged as
  `a15ff05`; all seven CI jobs passed):**
  - Owner's decisions (December 1, 2026): the dialog screenshots are approved as they are, without the DM Guide "?"
    markers until the help moves in step 5. The visible Vuetify glitches (field outlines, the focus ring, the label)
    come from Vuetify's base styles not being loaded; they are fixed app-wide in a separate pull request right after
    this one, which also removes the dialogs' local workarounds. `tests/visual/approved.json` approves
    `new-campaign-dialog` against base `72a5cd5`; delete it once this pull request is merged.
  - Screens: `CampaignHome.vue`, `CampaignLibrary.vue` and `SessionZeroWelcome.vue` moved from `src/screens/` to
    `src/features/library/` and read the campaigns store instead of props: the library's `libraryList`, the main
    menu's `homeRecent` and `list`, and the welcome's `current`. The summaries are `summarizeForLibrary` and
    `summarizeForHome` in `src/domain/campaign.js`, with the fields and key order of the engine's old props. They
    answer last time's open question as the plan does ("screens never depend on the nested shape of the saved data").
  - Actions: the open buttons call `campaigns.open`; the dialogs call `campaigns.create` and `campaigns.remove`. Each
    action finishes through an engine entry point, registered with `connectEngine`: `showCampaign` (the rest of
    `setCampaign`: pick the session and the screen), `showNewCampaign` (set the session, save, show the welcome) and
    `saveAndRender` (after deleting). Navigation ("Open Campaign", the welcome's "Campaigns"), "Import Campaign"
    (backups) and "Begin Session Zero" (preparation) still go through `data-action`. `data-open-c` stays on the open
    buttons because the DM Guide's help text and the focus move after opening (shell code) key on it.
  - Dialogs: `NewCampaignDialog.vue` and `DeleteCampaignDialog.vue` (Vuetify `VDialog`, `VCard`, `VTextField`,
    `VTextarea`, `VBtn`), with the same text, the browser's own check for an empty title, `maxlength` 120, the
    "Enter a campaign title." message for a blank one, Escape to close, no closing on a click outside, and focus back
    on the opening button (`returnFocus.js`). The ids the tests use stay (`newName`, `newDescription`,
    `createForm`, `confirmDelete`).
  - Engine: `setCampaign`, `newCampaign` and the delete dialog removed, with the `data-open-c`, `data-delete-c` and
    `newCampaign` branches of the main click handler; the three screen functions call `screens.show` without props.
    16 lines out, 5 in. Map: 671 bindings (2 fewer); one more cross-feature effect (the `connectEngine` call, whose
    entry points reach `go`, `render` and `save`).
  - Tests: `campaign-home.spec.js` and `campaign-library.spec.js` rewritten for the store (they mounted the screens
    with props); `campaigns-store.spec.js` registers stand-ins for the new entry points and checks each action calls
    its entry point with the state at that moment (its open, create and remove tests failed without them), plus the
    summaries. Browser tests: the selectors for the New Campaign button, the Delete button, the dialogs and their
    Cancel buttons changed, because the `data-action="newCampaign"`, `data-delete-c` and `#modal` hooks are gone
    (`arcana.js`, `campaigns.spec.js`, `startup.spec.js`, `electron/launch.spec.js`, `visual/scenes.js`). What they
    check is unchanged; "requires a title" now also checks a blank title, and the delete test checks Escape and focus.
  - `.prettierignore`: the three moved screens left the list and were formatted.
  - `FEATURE_GUIDE.md` (the library as the template, the screens channel, Vuetify dialog notes) and `ENGINE_MAP.md`
    (step 4 items, handler lines) updated.
- **Step 4, pull request 3 ([#27](https://github.com/gkarelasmec/arcana-dm-companion/pull/27), `migration/step-4-campaigns-store`, merged as `72a5cd5`):**
  - `src/stores/campaigns.js`: `useCampaignsStore`. State `currentId` (the engine's `cid`) and `recentId`
    (`ui10.recent`); getters `list`, `current`, `recent`; actions `loadRecent` (at the old boot line), `open`
    (the campaign part of `setCampaign`: remember it if it exists, run the engine hook, make it current), `create`
    (adds the record and makes it current, not remembered, as before) and `remove` (the delete dialog's filter; the
    current and last opened IDs and the attachments stay, as before). Actions change the database in place and don't
    save; the engine saves right after, as before. Getters return fresh copies (a new array, a new top-level object)
    after each save request or when the current or last opened campaign changes, because the database object is
    marked raw: a getter returning the same object would not tell dependent screens that it changed in place.
  - `src/stores/sessions.js`: `useSessionsStore`, getters `list`, `sessionZero` and `isReady` for the open
    campaign, and actions `create` and `open` that call the engine's `newSession` and `openSession` through the
    adapter. No current session (`sid` stays in the engine).
  - `src/legacy/engineEntries.js` (new): the engine's named entry points for stores (`connectEngine`, `engineEntry`).
    The adapter re-exports `connectEngine` for the engine, and stores import the registry directly, so no import cycle
    forms. Each entry looks up the engine's current function when called, so later engine layers still apply.
  - `src/legacy/adapter.js`: `campaignsForEngine()` added.
  - `src/services/recentCampaign.js` (new): `arcana.ui10.recent` read and written as before (a blocked
    `localStorage` reads as nothing and skips the write). `src/domain/campaign.js`: `createCampaignRecord`, the
    record `newCampaign` built, with the same keys in the same order.
  - `src/legacy/arcana-engine.js`: `cid` removed (`campaign()` reads `campaigns.currentId`); `setCampaign` calls
    `campaigns.open`; its three layers removed: the recent-campaign layer moved into `open`, and the preparation and
    story graph resets became one hook (`campaigns.setOpenHook`, story graph first, as the layers ran); `newCampaign`
    calls `campaigns.create`; the delete dialog calls `campaigns.remove`; the main menu reads `campaigns.recentId`;
    `ui10` keeps only `focus`; `connectEngine` registers `newSession` and `openSession`. Screens are unchanged.
  - Tests: `tests/unit/campaigns-store.spec.js` (13) and two more in `legacy-adapter.spec.js`. No older test changed.
  - Feature rules: `cid` replaced by `campaigns`. Map regenerated: 673 bindings (3 fewer), 110 overrides (3 fewer).
    `ENGINE_MAP.md` (step 4 library items) and `FEATURE_GUIDE.md` (the stores and the entry points) updated.
  - Review fixes: the store comments and the `FEATURE_GUIDE.md` stores row now say that getters copy only the top
    level, so a child component must get values or an object built from them, not a nested stored record; the sessions
    store's comment notes that Pinia delays a promise the engine returns. Four unit tests and two browser tests added
    (below). `ENGINE_MAP.md`: the main click handler is at line 138 and the live handler at 1993 (they said 190 and
    2062).
- **Step 4, pull request 2 ([#26](https://github.com/gkarelasmec/arcana-dm-companion/pull/26), `migration/step-4-storage-store`, merged as `68b6d66`):**
  - `src/services/campaignRepository.js`: `createCampaignRepository`, the minimal repository interface (`load`,
    `loadLegacy`, `save`, `subscribe`, `connected`) over the step 3 `metadataRepository.js`. It holds the connection
    (the engine's `metaDB13`) and replaces `metaRead13` and `metaWrite13`. Database, store, key and the read-only
    `localStorage` fallback are unchanged.
  - `src/stores/storage.js`: `useStorageStore`, the one owner of the saved database (`database`, marked raw: the same
    object, never a reactive copy) and of `available`, `conflict`, `recoveryText`, `savedText`, `errorMessage` (the
    engine's `storageOK`, `conflict9`, `recovery8`, `savedRaw9`, `storageError13`), plus `revision`, which counts save
    requests for later getters. `persistence.load()` holds the boot lines (open, version change, read, the old
    `localStorage` fallback, recovery mode, the example campaign); `persistence.save()`, `isDirty()` and
    `hasUnsavedChanges()` hold the save queue; `leaveRecovery()` and `restoreRecovery()` replace the recovery reset's
    assignments. `persistence` isn't a set of Pinia actions: Pinia wraps an action's promise in two more promise
    steps, which would delay `await save()` in the engine.
  - `src/legacy/adapter.js` (new): `storageForEngine()`, the shared Pinia's storage store, for the engine.
  - `src/legacy/arcana-engine.js`: the state, the wrappers, the boot lines and the queue removed; the engine gets the
    store from the adapter, loads it where the boot lines were (passing the `#saveStatus` writers), and keeps `db` as
    a second name for the store's object, assigned once. `save()` stays a wrapper that bumps `completionRevision`
    (preparation code bumps it too, so it stays). 33 reads of `storageOK` and `conflict9` in other features' code now
    read `storage.available` and `storage.conflict`. The imports of `createSaveQueue`, `isValidDatabase` and the
    metadata functions are removed.
  - Tests: `tests/unit/storage-store.spec.js` (15) and `legacy-adapter.spec.js` (1). After the review, one test was
    added (data that parses but fails `isValidDatabase` opens recovery mode and stays untouched) and two were extended
    (saving stays refused after a conflict even when the other window puts back this window's last text; a save after
    the database closed leaves the data untouched and reports "Error: Storage unavailable or conflict"). Older tests,
    setup only:
    `persistence-queue.test.cjs` (the IndexedDB write test runs the repository's `save` with the callbacks the
    engine's wrapper passed, its assertions on `savedRaw9` unchanged; the close-handler sandbox gets
    `storage.persistence.isDirty`), `campaign-backup.test.cjs` and `game-revelation-integration.test.cjs` (their
    sandboxes get `storage: { available: true, conflict: false }`). `import-order.test.cjs` and
    `world-map-import.test.cjs` still pass an unused `storageOK`; left unchanged.
  - Feature rules: the moved names removed, `storage` added. `ENGINE_MAP.md` (storage writers and protections) and
    `FEATURE_GUIDE.md` (the store and the adapter exist) updated.
- **Step 4, pull request 1 ([#24](https://github.com/gkarelasmec/arcana-dm-companion/pull/24), `migration/step-4-shared-helpers`, merged as `d76c62f`):**
  - `src/services/ids.js`: `createId` (the engine's `uid`; Web Crypto's `randomUUID` when the page has it, looked up
    on each call, otherwise a time-and-random ID). `src/domain/campaign.js`: `sessionZeroOf` and `isCampaignReady`
    (the engine's `zero` and `ready`). Generated from the engine's exact lines with only identifiers renamed, then
    formatted.
  - `src/legacy/arcana-engine.js`: the `uid` line and the `zero` and `ready` declarations removed; 2 import lines bring
    them back under their old names. No other engine change. No engine code assigns to or shadows these names
    (checked by parsing the engine).
  - `tests/unit/shared-helpers.spec.js`: 6 tests. No older test changed: none loads these lines, and the older tests
    that need `uid` pass their own stand-ins, so `moved-engine-code.mjs` doesn't get them.
  - `docs/VUE_MIGRATION_PLAN.md`: the owner's long-term target for stores and storage, under "Target architecture".
  - `ENGINE_MAP.md`: the shared helpers item and the library count. Engine map regenerated (687 bindings, 17 shared).
  - This file: the step 4 plan and decisions, and the stale step 2 and step 3 states.
- **Step 3, pull request 4 ([#22](https://github.com/gkarelasmec/arcana-dm-companion/pull/22), `migration/step-3-assets-backup`, merged as `03362f8`,
  reviewed, all seven CI jobs passed at `4eb1807`):**
  - `src/services/attachmentRepository.js`: `openAttachmentDatabase` (the engine's `assetDB` and `openAssets`, with the
    cached connection that is dropped after a failed open or another window's upgrade), `attachmentOperation` (the
    transaction in `assetOp`) and `storeAttachments` (the batch write in `importCampaign`). Database
    `arcana.dm.assets.v002` and store `files` are unchanged. The engine imports `openAssets` under its old name;
    `assetOp` is a one-line wrapper.
  - `src/services/campaignBackup.js`: `createCampaignPackage` (the body of `pack`), `readCampaignPackage` (the package
    part of `importCampaign`: parse, validate, verify checksums, keep map keys, new IDs, update references) and
    `importedCampaignName`. The `.arcana` format is unchanged. `pack` and `importCampaign` stay in the engine as
    wrappers; `importCampaign` keeps its guard, saving, navigation and every notification text.
    `createCampaignPackage` takes a reader factory, because Node has no `FileReader`; the engine passes
    `() => new FileReader()`, the same reader as before.
  - `src/services/fileDownload.js`: `downloadFile` (the engine's `downloadBlob`, imported under its old name).
  - `src/services/desktop.js`: `desktop`, the one wrapper for the desktop bridge: `has(name)`, the
    `persistenceDiagnostics` and `regionalLocale` settings, the six calls, and `onPrepareClose`. It looks the bridge up
    on each use, as the code it replaces did. Every use of `window.arcanaDesktop` outside it now goes through it: the
    engine (backup save, diagnostics, close handler), `WritingStudio.vue`, `SessionZeroReportPreview.vue`,
    `WritingWizard.vue` and `regionalLocale.js`. `desktop/preload.cjs` and the desktop side are unchanged.
  - Stay in the engine: `exportCampaign` (notifications, the `arcana.lastBackup.<id>` record), `saveSnapshot` (needs
    the engine's `zero`), and `attachments` (HTML for an attachment field; it moves with its feature).
  - The engine no longer imports `validPackage8`, `verifyDigests9`, `digestAssets9` or `preserveMapKeys`, which only
    the moved code used. `validCampaign9`, `base64Size9` and `validateAssets9` were already unused since pull request
    2 and are left as they are.
  - Engine map: `scripts/engine-map/analyze.mjs` also records desktop calls made through the wrapper (`desktop.x`,
    `desktop.has('x')`), so the map lists the same three engine desktop uses as before; `features.mjs` drops the moved
    names; map regenerated; `docs/engine-map/README.md`, `ENGINE_MAP.md` and `FEATURE_GUIDE.md` updated (Vue code calls
    the desktop only through `desktop.js` and checks `has()` first).
  - New tests: `tests/unit/attachment-repository.spec.js` (7), `campaign-backup.spec.js` (6), `desktop.spec.js` (4),
    one in `engine-map.spec.js`, and `tests/electron/desktop-exports.spec.js` (the Session Zero report PDF and a backup
    saved through the desktop dialog and shown in their folder; Vue's desktop calls had no desktop test before).
  - Older tests, setup only, assertions unchanged:
    - `persistence-queue.test.cjs` (close handler) and `game-revelation-integration.test.cjs` (2 tests) get the
      desktop wrapper over their stand-in bridge instead of `window.arcanaDesktop`; the close-handler test finds the
      engine line by its new start, `desktop.onPrepareClose(`.
    - `tests/support/moved-engine-code.mjs` gains the new functions.
    - `world-map-import.test.cjs`: its sandbox gets the moved functions instead of stubbing `validPackage8` and
      `verifyDigests9`, because those now run inside `readCampaignPackage`. Its made-up package therefore had to be
      valid, so it gained `format`, `version`, a campaign name and a session number and status. The test now also
      goes through the real validators.
  - After the review of #22, tests only (no `src/` change):
    - New `tests/import-order.test.cjs` (3): runs the engine's `importCampaign` line with the moved code; when the
      attachment transaction aborts or errors, `save` and `go` are never called, the campaign list is unchanged, the
      only notification is "Import failed: <database error>" and `importing8` is reset; a successful import stores
      the attachments before it saves.
    - `campaign-backup.spec.js` (+3, now 9): an Atmosphere preset layer's `file` gets the attachment's new ID; a
      record that only shares an attachment's ID (no numeric `size`) keeps it; without Web Crypto the package has no
      `integrity9` and building it doesn't throw.
    - `attachment-repository.spec.js` (+1, now 8): `storeAttachments` rejects with the transaction's own error.
    - Engine map regenerated for the new test file.
- **Step 3, pull request 3 ([#21](https://github.com/gkarelasmec/arcana-dm-companion/pull/21), merged as `03ce194`,
  reviewed twice, all seven CI jobs passed at `0c47a5c` and `a1eaa64`):**
  - `src/services/metadataRepository.js`: `openMetadataDatabase` (the engine's `metaOpen13`), `readMetadata` and
    `writeMetadata` (the IndexedDB work of `metaRead13` and `metaWrite13`): open with store creation, read, and the
    read-compare-write transaction with conflict detection between windows, the 12-second abort request and the
    diagnostic events. Database `arcana.dm.metadata.v001`, store `metadata` and key `arcana.dm.prototype.v002` are
    unchanged. The module holds no state; callers pass the connection, key, last saved text (read when the stored value
    arrives, as before) and callbacks for commit and conflict, called at the points where the engine set `savedRaw9`
    and `conflict9`. Timers and the clock can be passed in, so tests can drive them.
  - `src/legacy/arcana-engine.js`: `metaOpen13` is imported under its old name; `metaRead13` and `metaWrite13` are
    thin wrappers passing the engine's state. The storage state and the boot lines that set it and decide recovery
    mode stay in the engine: five features read that state, and moving it now would create a second owner. It moves to
    a store in step 4. The save queue (`createSaveQueue`) was already a module and is reused unchanged.
  - `tests/persistence-queue.test.cjs`: the sandbox for `metaWrite13` also gets `writeMetadata`; assertions unchanged.
    `tests/support/moved-engine-code.mjs` gains `metaOpen13`.
  - `tests/unit/metadata-repository.spec.js`: 10 tests with a scripted IndexedDB stand-in (no new package).
  - `tests/e2e/storage-protection.spec.js`: 3 browser tests (two-tab conflict, recovery mode, legacy `localStorage`
    data).
  - Feature rules, engine map and `ENGINE_MAP.md` (storage section) updated.
- **Step 3, pull request 2 ([#19](https://github.com/gkarelasmec/arcana-dm-companion/pull/19), merged as `84f3582`,
  all seven CI jobs passed):**
  - `src/domain/backupValidation.js`: `isPlainObject`, `isSafeId`, `isSafeTree`, `isValidCampaign`, `isValidDatabase`,
    `base64ByteLength`, `validateAttachments`, `attachmentReferences`, `validateCampaignPackage` (the engine's
    `object9`, `id9`, `safeTree9`, `validCampaign9`, `validDatabase9`, `base64Size9`, `validateAssets9`, `assetRefs8`,
    `validPackage8`). `src/services/backupIntegrity.js`: `digestAttachments`, `verifyAttachmentDigests`
    (`digestAssets9`, `verifyDigests9`; they use the platform's SHA-256). Generated from the engine's exact lines with
    only identifiers renamed. Error messages and the stored `integrity9` manifest are unchanged.
  - `src/legacy/arcana-engine.js`: those 11 one-line declarations removed; 2 import lines bring them back under their
    old names. `merge8`, `closure8`, `pending9` and `rank8` stay in the engine: they are preparation, resource and
    search helpers, not backup code.
  - `tests/support/moved-engine-code.mjs`: maps the engine names of everything moved so far to the new functions, for
    older tests that run engine slices in a sandbox. `campaign-backup.test.cjs` (1 test) and
    `game-revelation-integration.test.cjs` (2 tests) now pass the moved functions into their sandboxes instead of
    cutting them out of the engine; their assertions are unchanged.
  - `tests/unit/backup-validation.spec.js`: 21 tests on the three sample backups and damaged copies (4 added after the
    review, for user-visible refusal messages).
  - Feature rules: the 11 moved names removed. `ENGINE_MAP.md`: the validators item ticked.
- **Step 3, pull request 1 ([#18](https://github.com/gkarelasmec/arcana-dm-companion/pull/18), merged as
  `0c63502`, all seven CI jobs passed after the scene fix):**
  - `src/domain/combat.js` (`sortByInitiative`, `findNextCombatant`, `resetTurnEconomy`, `advanceTurn`,
    `applyHitPointChange`), `src/domain/sessionClock.js` (`advanceSessionClock`, `sessionClockTotals`) and
    `src/domain/characterSheet.js` (`mergeSlotPools`, `mergeImportedSheet`): the engine's `sorted18`, `nextCombat21`,
    `resetTurn23`, `advanceTurn24`, `damageCalc23`, `clockTick13`, `timeView13`, `mergePools25` and `mergeSheet25`.
    They were generated from the engine's exact lines with only identifiers renamed, then formatted.
  - `src/legacy/arcana-engine.js`: those 9 one-line declarations removed; 3 import lines bring them back under their
    old names. No other engine change. `mode13` stays in the engine (it writes to the session log).
  - `tests/engine-regression.test.cjs`: same 4 tests and assertions; it now imports the modules instead of cutting the
    lines out of the engine, and still loads `mode13` from the engine. Its stand-in for the engine's `clone` was
    `structuredClone`; the modules now use the engine's real JSON copy.
  - `tests/unit/domain-rules.spec.js`: 11 tests for edge cases the older test didn't cover.
  - Feature rules: the 4 moved names that were listed by name are removed. Feature guide: a "Names" section with the
    naming rule. `ENGINE_MAP.md`: the two items about these rules are ticked.
- **Audit fix ([#35](https://github.com/gkarelasmec/arcana-dm-companion/pull/35), `migration/step-5-cross-spawn`, merged as `b26f117`; not a plan step):** the lockfile moves `cross-spawn`, a
  development package, from 7.0.6 to 7.1.2 to clear a critical Windows command injection finding
  (GHSA-ghv9-86vm-4v8m). `package.json` and app code are unchanged.

Running the tests for the first time on a machine:

```
npx playwright install --only-shell chromium
npx install-electron
```

## Lint and format rules for later work

- Both tools check new files without any setup.
- When the migration rewrites a file listed in `.prettierignore`, format it and remove it from the list.
- When a change removes a baseline finding, `npm run lint` fails until the baseline is pruned:
  `npm run lint -- --prune-suppressions`. Don't use `--suppress-all` to get new code through.
- The baseline counts findings per file and rule, not per line. Swapping one finding for another of the same rule in the
  same file isn't detected.
- ESLint 10 doesn't support Node 22.12.x, which `engines` still allows.

## Lint baseline

24 findings in existing code, left unchanged.

| Rule                             | Count | Where                                                                                    |
|----------------------------------|-------|------------------------------------------------------------------------------------------|
| `no-empty`                       | 8     | `preload.cjs` 1, `readPDF.js` 2, `SessionZeroReportPreview.vue` 4, `WritingWizard.vue` 1 |
| `no-unused-vars`                 | 7     | `readPDF.js` 1, `props` in four components, `sectionCompletion.js` 2                     |
| `no-control-regex`               | 5     | `campaign-backup.cjs` 1, `readPDF.js` 2, `individualReports.js` 1, `writingExport.js` 1  |
| `no-useless-escape`              | 1     | `readPDF.js`                                                                             |
| `no-regex-spaces`                | 1     | `session-zero-completion.test.cjs`                                                       |
| `vue/multi-word-component-names` | 1     | `Spellbook.vue`                                                                          |
| `vue/no-template-key`            | 1     | `WritingWizard.vue`                                                                      |

The lines inspected looked deliberate or harmless, and none was identified as a behavior bug. Not every line was
inspected. The empty `catch` blocks do hide errors, which is worth remembering when those files are migrated.

## Verified

Local runs: Windows 11, Node 24.14.0, npm 11.18.0.

Baseline at `1a49ce3`, before any change (November 29, 2026): `npm ci`, check, test (101 of 101) and build passed, and
`npm audit` reported 6 moderate findings. The plan records 95 of 100 tests on Linux without a full install. Missing
packages probably explain the difference; not confirmed on Linux outside CI.

CI, from actual runs:

- Pull request #4, [run 46311961605](https://github.com/gkarelasmec/arcana-dm-companion/actions/runs/46311961605):
  check, test and build passed on Linux and Windows.
- Pull request #5, [run 46313351711](https://github.com/gkarelasmec/arcana-dm-companion/actions/runs/46313351711):
  lint, format check, check, test and build passed on Linux and Windows.
- Pull request #6, [run 46315920748](https://github.com/gkarelasmec/arcana-dm-companion/actions/runs/46315920748): all
  five jobs passed (checks and browser tests on Linux and Windows, desktop on Windows). The run for its last commit and
  the push run for the merge `ed8b7f6`
  ([run 46317704310](https://github.com/gkarelasmec/arcana-dm-companion/actions/runs/46317704310)) also passed.

Pull request 4, local, November 30, 2026, after a clean `npm ci`:

| Check                   | Result                                            |
|-------------------------|---------------------------------------------------|
| `npm run lint`          | Passed with the baseline, after one fix           |
| `npm run format:check`  | Passed                                            |
| `npm run check`         | Passed: 90 JS/CJS/MJS files, 44 Vue files         |
| `npm test`              | 101 of 101 passed                                 |
| `npm run test:unit`     | 12 of 12 passed                                   |
| `npm run build`         | Passed; same large-chunk warning                  |
| `npm run test:e2e`      | 37 of 37 passed; 185 of 185 over an earlier 5 runs |
| `npm run test:electron` | 2 of 2 passed; 10 of 10 over 5 runs               |

- The first lint run failed on an unused assignment in the new desktop backup test. It was fixed, and lint, format
  check, check and the desktop tests were run again.
- The real ARCANA profile on this machine had the same number of entries and latest change time before and after the
  desktop runs. During development a failing desktop test left temporary profiles behind; they were deleted and the
  test's cleanup was fixed.
- The sample files were searched for email addresses and local paths; none were found.
- CI for [pull request #7](https://github.com/gkarelasmec/arcana-dm-companion/pull/7):
  [run 46323795187](https://github.com/gkarelasmec/arcana-dm-companion/actions/runs/46323795187) at `8547a3f` passed all
  five jobs, and so did the push run for the merge `4e5ff7f`
  ([run 46324260980](https://github.com/gkarelasmec/arcana-dm-companion/actions/runs/46324260980)).

Step 1, pull request 1, local, November 30, 2026:

| Check                  | Result                                                    |
|------------------------|-----------------------------------------------------------|
| `npm run lint`         | Passed with the baseline                                  |
| `npm run format:check` | Passed                                                    |
| `npm run check`        | Passed: 94 JS/CJS/MJS files, 44 Vue files                 |
| `npm run map:check`    | Passed                                                    |
| `npm test`             | 101 of 101 passed                                         |
| `npm run test:unit`    | 23 of 23 passed, 11 of them new                           |
| `npm run build`        | Passed; same large-chunk warning                          |

- `map:check` was also seen to fail on a changed output file, and to pass on a copy with Windows line endings.
- The browser and desktop tests weren't run, because no app code changed.
- One new test expectation was wrong while writing it (it expected a handler that only assigns `route` to list it as
  read); the test was corrected, not the code. A second failure found that `await f()` at boot was classed as "other";
  the code was fixed to class it as a call.
- CI for [pull request #8](https://github.com/gkarelasmec/arcana-dm-companion/pull/8):
  [run 46327883175](https://github.com/gkarelasmec/arcana-dm-companion/actions/runs/46327883175) at `2d690f1` passed all
  five jobs, including `map:check` on Linux and Windows. The run for `acbb772` was cancelled by the next push. The push
  run for the merge `a0eb81d`
  ([run 46328482982](https://github.com/gkarelasmec/arcana-dm-companion/actions/runs/46328482982)) passed.

Step 1, pull request 2, local, November 30, 2026:

| Check                  | Result                                                    |
|------------------------|-----------------------------------------------------------|
| `npm run lint`         | Passed with the baseline                                  |
| `npm run format:check` | Passed                                                    |
| `npm run check`        | Passed: 97 JS/CJS/MJS files, 44 Vue files                 |
| `npm run map:check`    | Passed                                                    |
| `npm test`             | 101 of 101 passed                                         |
| `npm run test:unit`    | 28 of 28 passed, 5 of them new                            |
| `npm run build`        | Passed; same large-chunk warning                          |

- `map:check` was seen to fail when a rule named a binding that doesn't exist, and to pass again after the rule was
  restored.
- The browser and desktop tests weren't run, because no app code changed.
- While writing the new tests, one fixture listed `route` in two features to test duplicate detection, which also
  moved `route` and broke the other expectations. The fixture was changed to use another name; the code wasn't.
- Two problems were found and fixed in the new code before commit: after propagation every binding counted as
  assigned by rule, so shared helpers made each override layer seem to reach every feature; and the facts of big
  delegated handlers were credited to every feature they touch. Such handlers are now listed separately.
- The checklist's statements were checked against the generated data; four were corrected before commit (`render`
  version numbers, which Vue-block layers replace their predecessor, handler descriptions, `uid` not being pure).
- CI for [pull request #9](https://github.com/gkarelasmec/arcana-dm-companion/pull/9):
  [run 46329834370](https://github.com/gkarelasmec/arcana-dm-companion/actions/runs/46329834370) at `09b1008` passed all
  five jobs. The run for `6cd6bc8` was cancelled by the next push. The push run for the merge `ca890a1`
  ([run 46330535666](https://github.com/gkarelasmec/arcana-dm-companion/actions/runs/46330535666)) passed.

Step 2, pull request 1, local, November 30, 2026:

| Check                  | Result                                                    |
|------------------------|-----------------------------------------------------------|
| `npm run lint`         | Passed with the baseline                                  |
| `npm run format:check` | Passed                                                    |
| `npm run check`        | Passed: 99 JS/CJS/MJS files, 44 Vue files                 |
| `npm run map:check`    | Passed, after regenerating for the new test file          |
| `npm test`             | 101 of 101 passed                                         |
| `npm run test:unit`    | 28 of 28 passed                                           |
| `npm run build`        | Passed; same large-chunk warning                          |
| `npm run test:visual`  | 9 of 9 scenes matched the base, in 4 clean runs           |

- The comparison was checked against a deliberate change: a red outline appended to `arcana.css` in the working tree
  was reported in 37 screenshots, then removed. A first try changed a rule that a later rule overrides; it made no
  visible difference and wasn't detected, as expected.
- Screenshot checks are soft, so a test reports every differing scene, not only the first.
- During development the scene script opened the library twice (a test mistake, fixed), and Git Bash's `tar` couldn't
  read Windows paths, so the base is extracted with `git read-tree` and `git checkout-index` instead.
- The browser smoke tests and desktop tests weren't run, because no app code changed. The new CI job hasn't run yet.
- The captures show a current layout clash: in the relationship dialog the "Relationship name" label overlaps
  "Character visibility". It's today's look, recorded for the CSS work in pull request 3, not changed.
- CI for [pull request #10](https://github.com/gkarelasmec/arcana-dm-companion/pull/10):
  [run 46332964138](https://github.com/gkarelasmec/arcana-dm-companion/actions/runs/46332964138) at `4a513c6` passed all
  seven jobs, including the new screenshot comparison on Linux (1m18s) and Windows (3m58s). The run for `d4bcbb9` was
  cancelled by the next push. The push run for the merge `4803eaa` was still running when last read; the screenshot
  job doesn't run on pushes.
- The feature guide's links and file paths were checked against the repository. It changes no code; the checks below
  weren't rerun for it beyond `map:check` and `format:check`.
- CI for [pull request #11](https://github.com/gkarelasmec/arcana-dm-companion/pull/11):
  [run 46336243472](https://github.com/gkarelasmec/arcana-dm-companion/actions/runs/46336243472) at `5102748` passed all
  seven jobs; the earlier run at `1b22794` passed too, and the one at `c7b2662` was cancelled by the next push. The push
  run for the merge `954d6b1` ([run 46336939235](https://github.com/gkarelasmec/arcana-dm-companion/actions/runs/46336939235))
  passed. The push run for the merge of #10 (`4803eaa`) was superseded and not read.
- CI scope change: the workflow was parsed with the `yaml` package to confirm it is valid and that both conditions
  read as intended. GitHub evaluates them only in a real run.

Step 2, pull request 2, local, November 30, 2026, in the worktree after `npm ci` and the Pinia install:

| Check                   | Result                                                       |
|-------------------------|--------------------------------------------------------------|
| `npm run lint`          | Passed with the baseline                                     |
| `npm run format:check`  | Passed                                                       |
| `npm run check`         | Passed: 100 JS/CJS/MJS files, 44 Vue files                   |
| `npm run map:check`     | Passed, after regenerating (one more test file, one mention) |
| `npm test`              | 101 of 101 passed                                            |
| `npm run test:unit`     | 33 of 33 passed, 5 of them new                               |
| `npm run build`         | Passed; same large-chunk warning                             |
| `npm run test:e2e`      | 37 of 37 passed                                              |
| `npm run test:electron` | 2 of 2 passed                                                |
| `npm run test:visual`   | 9 of 9 scenes, all 50 screenshots, matched `954d6b1`         |

- The new unit tests printed no Vue warnings.
- Not checked: Vue DevTools showing the Pinia state, and the Windows check by the owner after step 2.
- CI for [pull request #12](https://github.com/gkarelasmec/arcana-dm-companion/pull/12):
  [run 46337761795](https://github.com/gkarelasmec/arcana-dm-companion/actions/runs/46337761795) at `322b6cb` passed all
  seven jobs; the screenshot job ran, so the conditions' "run" side works. The push run for the merge `7ab24b1`
  ([run 46338748152](https://github.com/gkarelasmec/arcana-dm-companion/actions/runs/46338748152)) passed. CI for
  pull request #13 at `5c1f653` ([run 46338426319](https://github.com/gkarelasmec/arcana-dm-companion/actions/runs/46338426319))
  passed before the review changes. After them,
  [run 46340524684](https://github.com/gkarelasmec/arcana-dm-companion/actions/runs/46340524684) at `2ac1a62` passed all
  seven jobs, including both screenshot jobs; the local base-capture interruption didn't recur in CI. #13 was merged as
  `c8617bc`; its push run was still running when last read.
- Step 2, pull request 3, local, after adding the layer: lint, format check, check, `map:check` passed; `npm test`
  101 of 101; unit 35 of 35; build passed; `npm run test:e2e` 37 of 37 (in 1.6 minutes, slower than the usual
  30 seconds); `npm run test:electron` 2 of 2. `npm run test:visual` changed exactly the 24 screenshots of the trial
  and no others. With the approval file it passes 9 of 9 against `c8617bc`; against another base (`7ab24b1`) the
  approval is ignored with a warning and the same 4 scenes fail, as intended. A first comparison run failed to start
  because a local server Claude had left running inside `test-results/visual` locked the folder; it was stopped.
- Step 2, pull request 3, before the layer: the shared scenes give the same 50 screenshots, all matching the base (9 of
  9); the audit ran twice with the same result; the `@layer` trial was run once and undone (the stylesheet is byte-identical to
  the original).
- CI for [pull request #14](https://github.com/gkarelasmec/arcana-dm-companion/pull/14) at `74ab2ad` passed all seven
  jobs, including both screenshot jobs with the approval file. Merged as `2f78005`; its push run was still running when
  last read.
- Review of pull request #14 by a fresh Opus 5.5 session (read only). It was interrupted once (the app restarted) and
  resumed after the merge; `2f78005` contains exactly the reviewed `74ab2ad`. Its runs passed: lint, check,
  `map:check`, `npm test` 101 of 101, unit 35 of 35, build, Prettier on the changed files, e2e 37 of 37, the screenshot
  comparison 9 of 9 with the approval, and, with the approval ignored, exactly the 24 approved names differing; the
  audit report regenerated identically. It didn't run the desktop tests, Linux or the full format check, and sampled
  hover and focus states on 3 screens only. Findings and what was done:
  - Medium: the guidance to override legacy styles with plain declarations was wrong for legacy `!important` rules,
    which nothing in component CSS can beat. Already visible: `margin: 0 !important` in `WritingWizard.vue` (the
    sidebar `.eyebrow`) now loses, so that margin went from 0 to 8 px; that is the approved sidebar spacing shift. The
    feature guide and Known limits are corrected; the dead `!important` is recorded, not removed.
  - Medium: on hover, Vuetify buttons' border no longer turns gold (legacy `button:hover`). The scenes don't capture
    hover. 77 sampled hover and focus states on 3 screens showed only this and the two eyebrow margins; focus outlines
    are unchanged. The owner kept the new look.
  - Low: approved screenshots leave no record, and the leftover approval printed a warning on every run. The approval
    file is deleted.
  - Low: the audit counted rules like `.dialog :focus-visible` on the container, and counted any element inside a
    Vuetify component as Vuetify. Fixed: stripped states become `:where(*)`, and "Vuetify" means rendered by a Vuetify
    component's own template. Rules reaching Vuetify: 22 (was 20; the two descendant focus rules now land on the right
    elements). The report now says what it doesn't count, and marks itself incomplete if a scene fails.
  - Nits not changed: the `relationship-menu` scene shows no open menu (on the old build too); Vuetify's own CSS
    layers, if ever enabled, would rank below `legacy`.
- Step 4, pull request 1, local, November 30, 2026, on Windows 11 with Node 24.14.0:
  - Before committing, a one-time script ran the engine's `uid`, `zero` and `ready` from `03362f8` and the new modules
    (under the engine's import names) in separate `node:vm` sandboxes with the same stand-ins: 320 cases. `uid`: Web
    Crypto present, absent, without `randomUUID`, returning `null` or an empty string, or throwing; four clock values,
    five random sequences, one and three calls. `zero` and `ready`: 20 campaigns (no sessions, no Session Zero, several
    sessions numbered 0 in either order, `'0'`, `-0` and `null` numbers, status case and spacing, missing or broken
    session lists, `null` and `undefined`), comparing results, which session was found, and error messages. No
    difference. 12 planted mistakes (optional chaining dropped, `||` to `??`, another radix or slice, swapped parts,
    `==`, `findLast`, another status test, extra optional chaining) were all reported. The script lives outside the
    repository.
  - Lint, format check, check and `map:check` passed (687 engine bindings, 3 fewer). `npm test` 104 of 104, unit 105
    of 105 (6 new), build passed, `npx playwright test` 40 of 40, `npm run test:visual` 9 of 9 against `03362f8`,
    `npm run test:electron` 3 of 3.
  - Pushed as `567d5ac` (the remote branch was checked to point to it) and opened as #24. CI on `8e25958`: all seven
    jobs passed. Merged by the owner as `d76c62f`.
- Step 5, pull request 4, local, December 3, 2026, on Windows 11 with Node 24.14.0, before the first push:
  - Before the change, on `f4502b3`: lint, format check, check, `map:check` and build passed; `npm test` 104 of 104,
    unit 179 of 179, e2e 70 of 70 (the desktop tests weren't run at this point).
  - After: lint, format check, check, `map:check` and build passed; `npm test` 104 of 104; unit 191 of 191; e2e 91 of
    91; `test:electron` 3 of 3. The search and header browser tests passed 175 of 175 (5 repeats, 8 workers).
  - `test:visual` against `f4502b3`: 10 scenes matched; `campaign-search` differs, as intended (approved afterwards). With
    zero tolerance, the other 52 of 53 screenshots are pixel-identical on Windows. Linux wasn't run.
  - The final search spec against the old build: 18 passed; the 3 tests for what the move changed failed.
  - One-time scripts, kept outside the repository, comparing the old and new builds: the ranking rule in 40,000 made-up
    cases (no difference); 578 states over random actions (two differences: the focus after a click outside, listed
    above, and a toast sampled as it expired; timed separately, it lasts the same in both); layout at 7 window sizes
    (same width, about 22px shorter; the notification panel measures the same).
- Step 5, pull request 4, after the fix for the CI failure, local, December 3, 2026:
  - The failure was reproduced by processing the two components in the failing order, and no longer happens.
  - Lint, format check, check, `map:check` and build passed; `npm test` 104 of 104; unit 191 of 191, then 8 more
    passing runs; e2e 91 of 91; `test:electron` 3 of 3; `test:visual` 11 of 11 against `f4502b3` with the approval.
  - Built stylesheet, before and after: the header's rules moved a few lines, and the scoped second copy of the shared
    rules is gone.
  - With zero tolerance, `relationship-menu`, `relationship-dialog` and `zero-connections-graph` vary between runs of
    one build, before the fix as after it. The other screenshots matched between the two builds.
- Step 5, pull request 3, local, December 2, 2026, on Windows 11 with Node 24.14.0:
  - On the unchanged app (`b26f117`): lint, format check, check, `map:check` and build passed; `npm test` 104 of 104,
    unit 168 of 168, `npx playwright test` 55 of 55, `npm run test:electron` 3 of 3. The 13 header tests first written
    passed there; the strengthened versions and the added focus test were run against a build of it and passed.
  - After the change: lint, format check, check and `map:check` passed (662 bindings); `npm test` 104 of 104, unit 179
    of 179, build passed, `npx playwright test` 70 of 70, `npm run test:electron` 3 of 3.
  - `npm run test:visual` against `b26f117` reports differences, as expected until approved: all 44 full-page
    screenshots differ by the same 43 pixels, the dropdown's arrow; `zero-step-8` also differs by one color level in 16
    pixels at card corners (anti-aliasing). The dialog screenshots are identical.
  - 21 planted mistakes in the new code were each caught by a browser or unit test, after the two weak tests above were
    strengthened.
  - A one-time script (outside the repository) drove a build of `b26f117` and a build of the new code with the same
    random actions and compared the body classes, guide attribute and storage keys, header controls, toast,
    notifications, dialogs, help tooltip and focus after each, plus recovery mode: 667 states, no difference, and all 6
    planted mistakes reported. After the later style fixes, 207 states, no difference.
  - One-time measurements at widths 390 to 1400 (menu, preparation, live, toast, panel, hover and keyboard focus)
    found no differences in the header, footer, toast or panel beyond the dropdown's arrow and sub-pixel text
    rendering, and the panel's missing "?" marker.
  - After the `arcana.css` removal: lint, format check, check, `map:check`, `npm test` 104 of 104, unit 179 of 179,
    build, `npx playwright test` 70 of 70 and `npm run test:electron` 3 of 3 passed. The screenshot comparison with
    the commit before the removal found every screenshot identical; the one-time measurements at widths 390 to 1400 gave
    identical computed styles (9,504 values) and, on a second run, 48 identical images (the first had 17 pixels off by
    one color level in the live header). `npm run test:visual` against `b26f117` passes with the approval.
  - Not run: CI, the Windows installer and portable builds, the installed app, a screen reader, Linux.
- Step 5, pull request 2, local, December 2, 2026, on Windows 11 with Node 24.14.0:
  - Before committing, a one-time script (outside the repository) compared the base engine (`5d0e87a`) with the new
    one. Text: eslint-scope resolved all 74 references to the base's `route` (71 reads, 3 writes; no other binding
    of that name); with the reads replaced by `ui.route`, only the 6 intended lines differ (66, 73, 120, 623, 1980,
    2042), and the new engine has no `route` binding or unresolved `route`. In the base, `go` is used other than
    by calling it only in its own two layers, so no code held an older `go` that skipped later layers. Behavior: the
    base lines (the route, `go` and both layers) against the new lines with the real store, in `node:vm` sandboxes
    with the same stand-ins: 10,802 scenarios (3 boot stages: no layer, live play's, both; 9 starting routes; 4
    targets; live play absent or with each of 4 clock states; audio playing or not; the audio dialog open or closed;
    no failure or a failure in drawing, closing the Player Screen, stopping audio or saving; and a 5-step sequence).
    It compared every call in order with the route it saw, the result or error of `go`, the route after, the session
    status, the audio state, and the route a microtask queued before `go` sees. No difference. 12 planted mistakes
    (7 in the store, including hooks in the wrong order, the route set before the hooks or after drawing, `go`
    finishing in a microtask and hook errors swallowed; 5 in the engine lines) were all caught.
  - The new browser tests were checked against planted mistakes: with no hooks, both leaving tests fail. With `go`
    finishing two microtasks later, the focus test still passes (see "Not verified").
  - Lint, format check, check and `map:check` passed (666 bindings); `npm test` 104 of 104, unit 168 of 168, build
    passed, `npx playwright test` 54 of 54, `npm run test:visual` 10 of 10 against `5d0e87a`,
    `npm run test:electron` 3 of 3.
  - Pushed as `2eb5235` (the remote branch was checked to point to it) and opened as #34.
  - Review by a fresh Opus 5.5 session, read-only at `90a5053`: nothing blocking. Its own script ran the real lines
    of both engines with the real store: 88,320 cases after the entry points are registered (line 120), no
    difference; before line 120 the new `go` throws for want of `showRoute`, but nothing navigates that early. All 13
    of its planted mistakes were caught. It reran every check (all passed) and the new browser tests against the base
    build (3 of 3). Findings, all addressed in the follow-up commit: (1) `FEATURE_GUIDE.md` still said the route
    stays in the engine; (2) nothing tested the audio hook (line 2042): a browser test now changes the audio panel's
    loop and volume in live play, goes to the Main Menu, and checks that they are reset there and after resuming;
    (3) "6 lines changed" left out the renamed reads (58 lines changed); (4) comments in `src/legacy/adapter.js` and
    `src/stores/campaigns.js` still placed the route in the engine; (5) `ENGINE_MAP.md` called `baseGo16` live
    play's (it is the audio layer, which the map assigns to live play); (6) a long line in this file; (7) the opening
    comment of `navigation.spec.js`.
  - The audio test against planted mistakes: it fails with the hook removed and with the hook not stopping audio, and
    passes on the base engine and store (`5d0e87a`, 4 of 4 in the file). A hook that stops audio but keeps the audio
    owner isn't caught (nothing on screen differs), and closing an open audio panel on navigation can't be reached
    by a click (the panel is a modal dialog).
  - After the follow-up: lint, format check, check and `map:check` passed (666 bindings, no change); `npm test` 104
    of 104, unit 168 of 168, build passed, `npx playwright test` 55 of 55, `npm run test:visual` 10 of 10 against
    `5d0e87a`, `npm run test:electron` 3 of 3.
- Step 5, pull request 1, local, December 2, 2026, on Windows 11 with Node 24.14.0:
  - Before committing, a one-time script (outside the repository) compared the base engine (`a26ad90`) with the new
    one. Text: after renaming the three names in the base, only the 7 intended lines differ (the import, the two boot
    reads, the toggle's and the select's handlers, `ui10`'s declaration and `setWritingFocus`'s assignment). Behavior:
    the base lines (DM Guide state, toggle, tooltip hide, sync, guide mode and its select, focus mode, the focus class
    in `render`, and the reads in the help and smart dropdown code) against the new lines with the real store and
    service, in `node:vm` sandboxes with the same stand-ins for the page and localStorage. 3,990 cases: 210 starts
    (6 stored DM Guide values, including none, 'OFF' and ''; 7 stored guide modes, including none, '' and unknown
    values; localStorage working, failing on reads, on writes, on both, or missing) times 19 sequences (toggling,
    each guide mode, focus on and off, rendering on and off the wizard, and 12 random sequences). It compared every
    localStorage call in order, the toggle's classes, label and attributes, the select's value and state, the body's
    classes and data attribute, the stored values, and the values each read site sees. No difference. 14 planted
    mistakes (5 in the engine lines, 3 in the store, 6 in the service) were all caught.
  - Lint, format check, check and `map:check` passed (669 bindings); `npm test` 104 of 104, unit 164 of 164, build
    passed, `npx playwright test` 48 of 48 (the 5 new tests also passed on the unchanged app first),
    `npm run test:visual` 10 of 10 against `a26ad90`, `npm run test:electron` 3 of 3.
  - After the review (December 2): the 3 new browser tests were checked against planted mistakes (each fails) and
    the whole file against the base engine (8 of 8). Lint, format check, check and `map:check` passed; `npm test`
    104 of 104, unit 164 of 164, build passed, `npx playwright test` 51 of 51, `npm run test:visual` 10 of 10.
    `npm run test:electron` not rerun (only comments, tests and docs changed).
- Step 4, pull request 6, local, December 1, 2026, on Windows 11 with Node 24.14.0:
  - Lint, format check, check and `map:check` passed (671 bindings, no change); `npm test` 104 of 104, unit 153 of 153,
    build passed, `npx playwright test` 43 of 43.
  - `npm run test:visual` (base `8e75d38`), run twice: 10 of 10 scenes matched both times, the two new screenshots
    included (both are captured from the base build too, which already has the dialogs). The new screenshots were
    looked at: the Delete dialog with the example campaign's name and focus on Cancel, and the New Campaign dialog with
    the red "Enter a campaign title." message.
  - Not run: `npm run test:electron` (no desktop or storage code changed) and `npm run audit:css`.
- Step 4, pull request 5, local, December 1, 2026, on Windows 11 with Node 24.14.0, in the recreated worktree:
  - Before committing, a one-time script ran the base engine's sessions paths (from `c5684c6`: `sessionScreen`'s
    props, and the main, preparation and live click handlers) with the base sessions store, against the new engine
    lines, the new store and what each Vue button now does, in the browser's order: the document's capture-phase
    listeners (the preparation and live handlers are among them), then the button's own handler (the store action),
    then the bubble-phase listeners (the main click handler), with the attributes the button still carries. (The first
    version ran the store action first; the review of #30 pointed out the capture phase, and the results below are
    from the corrected script.) 225 cases: three databases (one whose Session
    Zero isn't completed) times 75 sequences: every session (Session Zero, planned, paused with and without live play,
    in progress, completed with a report, a draft, a planned one with a report, another campaign's, a missing one)
    opened, returned to Draft twice, started, resumed and its report shown; New Session; switching campaigns; no
    campaign open; and 40 random sequences. It compared, in order, every engine call (`openSession`, `newSession`,
    `beginLaunch13`, `resume13` and what its promise settles to), navigation, saves with the database, renders,
    errors, and after every step the state (`sid`, `step`, the route, `returnPrep4`), the database and what the
    screen shows (title, readiness, and per session the buttons, labels, classes and lifecycle buttons). No
    difference. Not compared: the live handler's `preventDefault` and `stopImmediatePropagation` for the buttons
    that no longer reach it (the bubble-phase listeners those buttons now reach, lines 130, 1495 and 1793, ignore
    them, and none is in a form), and the screen with no campaign open (the base threw, the new one shows an empty
    list; the engine never routes there). Every other engine line is unchanged: 2,376 of the base's 2,382 lines
    (6 removed or changed); the script compared 2,373, leaving out the 9 base lines it runs.
  - 22 planted mistakes (10 in the store, 5 in the summary, 7 in the engine lines), with the corrected script: 20
    of 22 reported as differences; the other two (the removed `openS` and `draft5` branches left in) stopped
    at the script's guard. With the guard off, the `openS` one shows 156 differences; the `draft5` one shows none,
    because the old branch, in a capture-phase listener, runs first and sets the session to Draft itself, and the
    store action then finds nothing to do.
  - 11 planted mistakes in `CampaignSessions.vue` against its unit tests: 9 caught at first; the "in progress"
    check ignoring live play and the report button's class got through, so two sessions were added to the test, and
    both are caught now. One mistake changed nothing on purpose (copying the lifecycle object).
  - Lint, format check, check and `map:check` passed (671 bindings); `npm test` 104 of 104, unit 153 of 153, build
    passed, `npx playwright test` 43 of 43, `npm run test:visual -- --base c5684c6` 9 of 9 (the sessions screen
    unchanged), `npm run test:electron` 3 of 3.
  - Pushed as `aa47922` and opened as #30; CI on `aaebaf8`: all seven jobs passed.
  - Review by a fresh Opus 5.5 session, read-only at `aaebaf8`: nothing blocking. Its own script mounted the base
    screen (with props) and the new one (with the real stores) side by side in jsdom, ran both engines' lines
    unchanged with 14 click listeners and their capture flags, and dispatched real clicks (capture, the button,
    bubble): 718 cases, 0 differences, 14 of its 16 planted mistakes caught (the `draft5` branch left in changes
    nothing; making "live" depend on the play snapshot went unseen because its data never has a snapshot without live
    play). It reran every local check with the same results, and found nothing else that depends on the removed
    branches. Findings: (1) the docs and the pull request described the click order the wrong way round (the
    preparation and live handlers listen in the capture phase); corrected, and this script rerun in the real order;
    (2) for information: errors from these buttons now go through Vue's error handling (a built app logs them with
    `console.error`, the dev server rethrows them) instead of surfacing as uncaught errors; nothing listens for window
    errors, and the browser and desktop tests fail on either; (3) `FEATURE_GUIDE.md` gave `data-launch13` as a Vue
    screen's attribute, now `data-profile13` (`GameLaunch`); (4) "2,373 identical engine lines" was ambiguous;
    reworded.
- Vuetify base styles, local, December 1, 2026, on Windows 11 with Node 24.14.0:
  - `npm run test:visual -- --base 72a5cd5`: 6 screenshots in 3 scenes differ, all in Vuetify fields: the doubled
    focus ring gone and a gold field outline instead (relationship dialog and menu, advancement menu), the 1px outline
    edges fixed (Session Zero step 0, relationship dialog), and the browser's grey input box gone from Location
    Connections (Session Zero step 8 and the connections graph, which moved 4px up). Every legacy-only screen matches:
    main menu, library, sessions, the New Campaign dialog (still legacy on this base), every preparation step, all live
    sections, the report and the Player Screen. With the approval recorded, the comparison passes 9 of 9.
  - Checked in the browser: a hovered `VBtn` overlay is 0.04 (it was opaque); the built CSS declares
    `@layer vuetify-base,legacy` before `@layer legacy`.
  - Lint, format check, check and `map:check` passed; `npm test` 104 of 104, unit 139 of 139, build passed,
    `npx playwright test` 43 of 43, `npm run test:electron` 3 of 3. Two earlier full browser runs had page-load
    timeouts (7, then 2 tests) while my dev server and two preview servers were still running; the two failing specs
    passed 36 of 36 alone, and with the servers stopped the full run passed.
  - After merging in `a15ff05` and removing the dialogs' workarounds: lint, format check, check and `map:check`
    passed (671 bindings); `npm test` 104 of 104, unit 147 of 147, build passed, `npx playwright test` 43 of 43,
    `npm run test:electron` 3 of 3. `npm run test:visual -- --base a15ff05`: the same 6 screenshots differ, plus
    `new-campaign-dialog` (one gold outline on the focused title instead of the legacy ring around it, and the
    outline edges fixed), approved by the owner; the other scenes match. CI on `663d191`: the five other jobs passed;
    both screenshot jobs failed on `new-campaign-dialog` alone, before the approval was recorded.
- Step 4, pull request 4, local, December 1, 2026, on Windows 11 with Node 24.14.0:
  - Before committing, a one-time script ran the base engine's library paths (from `72a5cd5`: `setCampaign`, the
    library, main menu and welcome props, `newCampaign`, the delete dialog, the main click handler) with the base
    campaigns store, against the new engine lines, the new store and what each Vue control now does: the store action,
    then the same click reaching the engine's handlers, and the dialogs' submit and confirm logic. 1,088 cases: 64
    starts (four databases, one with duplicate IDs and one with a name containing HTML; no remembered campaign, an
    existing one, another, a deleted one; `localStorage` working or blocked for reads, writes or both) times 17
    sequences (opening, the main menu, the library and the welcome, New Campaign with empty, blank, Unicode and
    HTML-like titles and descriptions, cancelling, deleting the open or another campaign or the duplicate, adding and
    opening sessions). It compared, in order, every `localStorage` read and write, navigation, saves with the database,
    toasts, screen props, errors thrown, and after every step the state, the database, the open dialog and its error,
    and what all three screens would show. No difference. One case was left out: the welcome screen for a campaign
    that no longer exists, where the base threw and the new screen shows no name; the engine never routes there. The
    other 2,374 engine lines are identical to the base. 29 planted mistakes (12 in the store, 4 in the summaries, 8 in
    the new engine lines, 5 in the dialogs' logic) were all reported as differences, none as a crash.
  - Planted mistakes in the Vue components, against the unit and browser tests: the dialogs not trimming the title or
    description, not starting empty, not removing, no Escape, the open and New Campaign buttons doing nothing, and focus
    not returned. The unit tests caught all but the last; the browser test caught that one after it was changed to wait
    for focus to enter the dialog (before, it pressed Escape too early to tell).
  - Lint, format check, check and `map:check` passed (671 bindings). `npm test` 104 of 104, unit 147 of 147, build
    passed, `npx playwright test` 42 of 42, `npm run test:electron` 3 of 3. `npm run test:visual -- --base 72a5cd5`: 8
    of 9 scenes match; "new campaign dialog" differs, as planned, and the owner approved it. Main menu, library and
    welcome match the base. With the approval recorded, the comparison passes 9 of 9.
  - One full browser run had two tests time out loading the page while three extra local servers were running; with
    them stopped, all 42 passed.
- Step 4, pull request 3, local, December 1, 2026, on Windows 11 with Node 24.14.0:
  - Before committing, a one-time script ran the engine's library lines from `68b6d66` (`cid` and `campaign()`,
    `setCampaign` with its three layers, `newCampaign`, `newSession`, `openSession`, the main click handler,
    `mainScreen` and `ui10`) and the new engine lines with the real campaigns store, each in its own `node:vm`
    sandbox with the same page and `localStorage` stand-ins. 720 cases: 48 starts (three databases: three campaigns,
    one ready campaign, none; no remembered campaign, an existing one, another, a deleted one; `localStorage` working,
    or blocked for reads, writes or both) times 15 sequences (opening ready and unfinished campaigns and a missing one,
    the main menu, opening sessions, the New Campaign dialog with empty, blank and Unicode titles, cancelling, deleting
    the open or another campaign, a missing ID, adding a session, and the sessions store's entry points against
    calling the engine functions directly). It compared, in order: every `localStorage` read and write (with the
    engine state at that moment, so the order of the remembering and the resets shows), navigation, saves (with the
    database), dialogs, toasts, screen props, errors thrown, and after every step the open campaign, the remembered
    one, `sid`, `step`, the route, the reset preparation and story graph state, the database and the dialog error.
    No difference. The other 2,383 engine lines are identical to the base. 27 planted mistakes (10 in the store, 3 in
    the service, 4 in the record, 10 in the new engine lines) were reported, except one: calling the hook after making
    the campaign current changes nothing the engine can see, because the hook doesn't read it. The unit test that
    checks the hook runs first fails on it. Two other planted mistakes were replaced first, because their changes
    can't be seen with real IDs. Five more mistakes in the getters (no copy, no dependency on the save revision) each
    failed a unit test. The scripts live outside the repository.
  - Lint, format check, check and `map:check` passed (673 engine bindings). `npm test` 104 of 104, unit 136 of 136 (15
    new), build passed, `npx playwright test` 40 of 40, `npm run test:visual` 9 of 9 against `68b6d66`,
    `npm run test:electron` 3 of 3.
  - Pushed as `0a6b828` (the remote branch was checked to point to it) and opened as #27.
  - Not covered: the new getters and the sessions store's actions aren't used by any screen yet (pull requests 4 and
    5), so only the unit tests run them.
  - CI on `edb7250`, and on the review fixes at `9df8aec`: all seven jobs passed. Merged by the owner as `72a5cd5`.
  - Review by a fresh Opus 5.5 session, read-only at `edb7250`: can be merged, no behavior difference. Its own
    equivalence script (720 cases: three databases, one with duplicate IDs; eight starts, including `localStorage`
    blocked when the global is read; 30 random sequences each, with HTML-special titles and view state changed before
    reopening) found no difference, and the store getters matched direct database reads after every step. Its script
    caught 36 of its 37 planted mistakes (the miss is the hook order, as above); the pull request's unit tests caught
    24. It reran every local check with the same results. Findings: (1) getters copy only the top level, so a child
    component given a nested stored record as a prop doesn't re-render after a change in place (shown in a real Vue
    tree), while the comments said screens see changes made in place; (2) test gaps: `sessionZero` returning the
    stored record, the `localStorage` lookup at call time, removing with duplicate IDs, and no browser test for
    "Continue campaign" after a reload or for the resets on opening; (3) Pinia delays a promise the session actions
    return; (4) "2,384 identical engine lines" was 2,383; (5) `ENGINE_MAP.md` gave old handler lines. All fixed as
    listed under Done.
  - After the review fixes, local, same machine: new unit tests for `sessionZero` through a dependent computed, the
    `localStorage` lookup on each call (also with a global that throws when read), removing every campaign with a
    duplicate ID, and the one-level copy; new browser tests "offers to continue the last opened campaign, also after a
    reload" and "resets the party member and the story graph view when a campaign opens". Each was checked against a
    planted mistake: `sessionZero` not copied, storage looked up at import time (two forms), removing only the first
    match, no camera reset, no party member reset, no `localStorage` write, no boot read. Every one failed its test,
    and all passed after restoring. Lint, format check, check and `map:check` passed (673 bindings), `npm test` 104
    of 104, unit 139 of 139, build passed, `npx playwright test` 42 of 42, `npm run test:visual` 9 of 9 against
    `68b6d66`, `npm run test:electron` 3 of 3.
- Step 4, pull request 2, local, December 1, 2026, on Windows 11 with Node 24.14.0:
  - Before committing, a one-time script ran the engine's storage lines from `d76c62f` (state, `metaRead13`,
    `metaWrite13`, the boot lines, the save queue and `save()`, the recovery reset, the unsaved-changes prompt, the
    close handler, the download of the unreadable data and the live-play guard) and the new engine lines with the
    store and repository, each in its own `node:vm` sandbox with the same scripted IndexedDB, `localStorage` and page
    stand-ins. 969 cases: 51 boots (IndexedDB data missing, valid, unreadable, invalid, `'null'`, empty or `{}`; data
    an older version left in `localStorage` missing, valid, unreadable, empty or blocked; the database failing to open,
    blocked, failing without a message, or failing its read) times 19 sequences (saves that commit, conflict with
    another window, error then abort, abort with an error, without one, or with an error that has no name or message,
    the 12-second deadline with and without a
    refused abort, batched saves, a retry after a failure, another window upgrading the database, close requests,
    unsaved-changes checks after editing in place, and the recovery reset cancelled, failing and succeeding). It
    compared, in order: every `#saveStatus` text, transactions, reads and writes, the 12-second timers, diagnostic
    events, toasts, downloads, confirmations, close results, how each promise settled, and the state after every step
    (saved text, conflict, recovery, error message, connection, the database's JSON, `completionRevision`), and that
    the engine's `db` stays the store's object. No difference. The other 2,337 engine lines, with the replaced reads
    mapped back, are identical to the base. 28 planted mistakes (15 in the store, 5 in the repository, 8 in the new
    engine lines: dropped or flipped conditions, lost state changes, changed texts and keys, a missing unsubscribe or
    close, a wrong replacement in one live-play guard, the `completionRevision` bump dropped) were all reported. Two
    notes: the empty-message fallback ("Metadata write failed") slipped through the first run, so the
    error-without-name-or-message case was added (the 918 cases became 969); and the mistake in the recovery download
    line was caught by the script's own guard, which refuses to run when the line it tests isn't in the engine, not by
    comparing behavior. The script lives outside the repository.
  - Lint, format check, check and `map:check` passed (676 engine bindings, 11 fewer). `npm test` 104 of 104, unit 120
    of 120 (15 new), build passed, `npx playwright test` 40 of 40 (including the three storage-protection tests),
    `npm run test:visual` 9 of 9 against `d76c62f`, `npm run test:electron` 3 of 3 (including the save before close).
  - One unit run, right after regenerating the engine map, reported 14 of 16 files and 114 tests; it was not
    reproduced in four later runs (16 files, 120 tests each), and the cause wasn't found.
  - Pushed as `149ea0b` and opened as #26. CI on `149ea0b`, and on the review fixes at `946d2bf`: all seven jobs
    passed. Merged by the owner as `68b6d66`.
  - Review by a fresh Opus 5.5 session, read-only at `149ea0b`: no bugs, can be merged. Its own equivalence script
    (396 cases, both sides in one `node:vm` context) found no difference except that code after the first database read
    at startup runs 2 microtasks later (`repository.load()` and the store's `load()` each add an async step; no event
    can fall in that gap). It caught all 25 of its planted mistakes and confirmed the 33 replaced reads and the reason
    `persistence` isn't Pinia actions. It reran every local check with the same results. Findings, none blocking:
    three test gaps (removing the `isValidDatabase` check, the `conflict` write guard or the `connected` write guard
    failed no test), fixed by the test changes above; two wrong lines in `ENGINE_MAP.md` (the `metaRead13` and
    `metaWrite13` wrappers said to remain; "all three" protections in the browser test), corrected; the `onEvent`
    option missing from `load()`'s comment, added. Two remaining gaps are under "Not verified".
  - After the review fixes, local, same machine: the three mutants each fail their new test and pass when restored.
    Lint, format check, check and `map:check` passed (676 bindings), `npm test` 104 of 104, unit 121 of 121, build
    passed, `npx playwright test` 40 of 40, `npm run test:visual` 9 of 9 against `d76c62f`, `npm run test:electron` 3
    of 3.
- Step 3, pull request 4 (#22), local runs at `4eb1807`, November 30, 2026:
  - Before committing, a one-time script ran the engine code from `03ce194` (`openAssets`, `assetOp`, `pack`,
    `downloadBlob`, `exportCampaign`, `importCampaign`) and the new wrappers plus modules on the same stand-ins, and
    compared the old `window.arcanaDesktop` expressions with the wrapper. It compared database opens, stores created,
    connections closed and reused, transactions, reads and writes, files stored, packages built (keys and contents),
    the campaign list after import, IDs given out, saves, navigation, every notification text, the stored last-backup
    record, download calls, returned results, and how each promise settled, including error messages. 885 cases. The
    only differences, 13, are the wording of the TypeError when a bridge lacks a function (V8 quotes the call, so it
    says `bridge(...)` instead of `w.arcanaDesktop`); every caller checks `has()` first or replaces the error with its
    own message, so no user sees it. Eight planted mistakes were all caught (after adding a one-attachment package,
    which the first run lacked). One limit: the old `pack` read the page's `crypto`, the module reads its own realm's;
    in the app they are the same object. The script lives outside the repository.
  - Lint, format check, check and `map:check` passed (690 engine bindings). `npm test` 101 of 101, unit 95 of 95 (18
    new), build passed, `npm run test:e2e` 40 of 40, `npm run test:electron` 3 of 3, `npm run test:visual` 9 of 9
    against `03ce194`.
  - The new desktop test failed when `revealCampaignBackup` was pointed at the wrong desktop call, and the new map test
    failed when the wrapper detection was broken.
  - Not covered: the Writing Studio PDF export and the individual reports ZIP in the desktop app (the wrapper passes
    them through like the report PDF, which is covered), and "Open File" for the report PDF.
- Review of #22 by a fresh session (read only), November 30, 2026: no correctness or data-safety bug, #22 can be
  merged. Its own equivalence check (old engine lines from `03ce194` against the new lines plus modules) found no
  difference in 672 cases and caught all 10 planted mistakes. Its findings were test gaps and stale wording:
  - Nothing protected "store attachments before save" in `importCampaign`: moving the store after `save()` passed
    every test. A failed attachment write would then leave a saved campaign pointing at missing files.
  - Two parts of the ID rewrite in `readCampaignPackage` were untested: the `file` remap (Atmosphere preset layers)
    and the `typeof x.size === 'number'` guard.
  - `storeAttachments` passing on the database's own error was untested.
  - The no-Web-Crypto branch of `createCampaignPackage` was untested.
  - This file still called pull request 4 unmerged and unopened.
  - Not changed: the wrapper's TypeError wording for a missing bridge function (already recorded above; no user
    sees it).
- Done after the review of #22 (tests and this file only), local, November 30, 2026: the new tests listed under Done.
  Each one failed against its planted mistake, and passed again once it was restored:
  - Store after save: all 3 tests in `import-order.test.cjs` failed.
  - `file` remap dropped: the Atmosphere preset test failed.
  - Size guard dropped: the colliding-ID test failed.
  - `storeAttachments` always using "Attachment transaction failed": the database-error test failed.
  - `integrity9` always added: the no-Web-Crypto test failed (the digest throws without `crypto`).
  - Lint, format check, check and `map:check` passed (after `npm run map:engine`). `npm test` 104 of 104 (3 new), unit
    99 of 99 (4 new), build passed, `npx playwright test` 40 of 40, `npm run test:electron` 3 of 3. Not run:
    `npm run test:visual` (no screen changed).
- CI on #22 at `4eb1807`, November 30, 2026: all seven jobs passed (check, test and build, browser smoke tests and
  screenshot comparison on Linux and Windows; desktop smoke test on Windows). Not yet run for the follow-up commit.
- Review of #21 by a fresh Opus 5.5 session (read only): no correctness or data-safety bug; its own equivalence check
  matched on 617 cases and caught all 8 planted mutations; a real two-tab conflict was refused correctly. Done after it:
  `tests/e2e/storage-protection.spec.js` (two-tab conflict, recovery mode leaves stored data untouched, legacy
  `localStorage` data loads and moves to IndexedDB; 3 runs passed; disabling the conflict check or the recovery guard
  made the matching test fail); 2 unit tests (the database's own abort error is kept, the 12-second delay and the abort
  call); `openMetadataDatabase` looks up `indexedDB` inside the promise, so a missing IndexedDB rejects with the
  original message. Not rerun locally after these changes: the full browser, desktop and screenshot suites; CI ran
  them (below).
- Second review of #21 by a fresh session, after the follow-up: same verdict, no correctness or data-safety bug, #21
  can be merged. Its two findings were documentation only and are fixed: the unit test counts (10 new, 77 in total,
  not 9 and 76) and the stale "Not covered" line (the storage-protection spec does cover a second window).
- CI on #21 at `0c47a5c`, November 30, 2026: all seven jobs passed (check, test and build, browser smoke tests and
  screenshot comparison on Linux and Windows; desktop smoke test on Windows).
- The owner's manual Windows check after step 3, November 30, 2026: everything went smoothly.
- Step 3, pull request 3, local, November 30, 2026:
  - Before committing, a one-time script ran the original `metaOpen13`, `metaRead13` and `metaWrite13` from `84f3582`
    and the new wrappers plus module on the same scripted IndexedDB stand-in, comparing the transactions opened, reads,
    writes, abort calls, timers set and cleared, diagnostic events in order, the final saved text and conflict flag,
    and how each promise settled, including error messages. 201 cases: writes for every combination of stored text,
    last saved text, new text and abort behavior across 8 event sequences (complete; error then abort; conflict; abort
    timer then complete or abort; and others), plus 4 open and 5 read cases. No difference. The script lives outside
    the repository.
  - After the change, the one older test that sandboxes `metaWrite13` failed as expected and passed again once given
    `writeMetadata`.
  - Lint, format check, check and `map:check` passed (693 engine bindings). `npm test` 101 of 101, unit 77 of 77 (10 new),
    build passed, `npm run test:e2e` 37 of 37 (every test opens, reads, saves and many reload through the real IndexedDB
    and the new module), `npm run test:electron` 2 of 2 (including the save before close), `npm run test:visual` 9 of
    9 against `84f3582`.
  - Not covered: a real 12-second timeout (the stand-in drives the timer). A second window really changing the
    database is covered by `tests/e2e/storage-protection.spec.js`.
- Step 3, pull request 2, local, November 30, 2026:
  - Before the engine changed, a one-time script compared each of the 11 engine originals with its new version on
    800 cases: the three sample backups and 20 damaged variants of each (wrong format or version, changed or missing
    checksums, cut or malformed attachments, unsafe ids, duplicate or missing sessions, deep nesting, wrong sizes), plus
    edge-case ids and base64 strings. Results and error messages matched in every case; 75 of the cases ended in an
    error and 86 in `false`, so the refusal paths were covered. The script lives outside the repository.
  - After the move, the 3 older tests that sandbox these functions failed as expected, and passed again once given the
    moved functions.
  - Lint, format check, check and `map:check` passed (694 engine bindings, 11 fewer). `npm test` 101 of 101, unit 63 of
    63 (17 new), build passed, `npm run test:e2e` 37 of 37 (including the 19 backup and session package tests: the
    Hotfix 7, `aa42808` and `1a49ce3` samples import, survive a reload, export and re-import; damaged packages are
    refused), `npm run test:electron` 2 of 2 (including the desktop backup save), `npm run test:visual` 9 of 9 against
    `0c63502`.
  - Review by a fresh Opus 5.5 session (read only), at `bc37efd`: no correctness or data-safety bug. Its own
    equivalence check ran the engine lines from `0c63502` against the modules: 12,345 comparisons (the three samples,
    55 hand-made and 400 random damaged copies of each, 29 single values), 0 differences, every reachable refusal
    triggered. No engine code assigns to the imported names; the modules load no cycle; the older tests still run the
    engine's real `pack`, `importCampaign` and `importReport18`. Its runs passed: lint, format check, check,
    `map:check`, `npm test` 101 of 101, unit 63 of 63, build, e2e 37 of 37, desktop 2 of 2, screenshot comparison 9 of
    9. Not run by it: the installer build and CI. Findings and what was done:
    - Low: "Unsupported cover image", "Invalid attachment data" and "Malformed attachment" weren't covered by any
      test. Added a test for each, plus "Missing attachment".
    - Low: the unit test found its samples only from the app folder. Now resolved from the test file; it also passed
      when Vitest was started from `C:\`.
    - Nits: stale lines here (fixed); the no-checksum test now deletes `integrity9` instead of setting it to
      `undefined`.
    - Noted, not changed: "Invalid or duplicate session records" and "Invalid package identifier or key" can't be
      reached, because an earlier check refuses those inputs first. That was already so in the engine.
- Step 3, pull request 1, local, November 30, 2026:
  - Before the engine changed, a one-time script ran each of the 9 engine originals and its new module version on
    3,600 generated inputs (400 per function), comparing both results and the changes made to the inputs: no
    difference. The script lives outside the repository.
  - Lint, format check, check and `map:check` passed (705 engine bindings, 9 fewer). `npm test` 101 of 101, unit 46 of
    46 (11 new), build passed, `npm run test:e2e` 37 of 37 (live play runs combat turns, hit points and the clock
    through the moved rules), `npm run test:electron` 2 of 2, `npm run test:visual` 9 of 9 against `ce7b644`.
  - CI for pull request #18 at `30605ba`: 6 of 7 jobs passed; the Windows screenshot job failed while capturing the
    base build, in the "launch screen and every live section" scene. A navigation was aborted because the app showed
    its "Leave site?" prompt (recorded as a native dialog with no text): the scene reloaded the page and then navigated
    again while the app's boot-time save was still pending. That race in the scene is the likely cause of the two
    earlier unexplained one-off failures as well. Fixed in `tests/visual/scenes.js`: wait for "Saved" and drop the
    redundant reload. After the fix, `npm run test:visual` passed 3 runs in a row (9 of 9 each) and `npm run
    audit:css` passed (complete).
- Step 2 follow-up, local: lint, format check, check and `map:check` passed; `npm test` 101 of 101; unit 35 of 35;
  build passed; `npm run test:visual` 9 of 9 against `2f78005` (no approval file); `npm run audit:css` 9 of 9 on the
  second run. The first audit run had one scene fail (not identified; its output was overwritten) and correctly marked
  its report incomplete. This and the earlier interrupted base capture are the only two unexplained one-off scene
  failures so far. The browser smoke tests and desktop tests weren't run: no app code changed.
- Review of pull request #13 by a fresh Opus 5.5 session (read only), at `5c1f653`: no correctness bugs. `mountInRoot`
  matches the old per-part apps: same plugins and app-level provides, synchronous mounting, same unmount cleanup.
  Relying on `root._context` is sound for Vue 3.5.46 (typed in Vue's `App` interface; Vuetify 3.13.8 reads it too).
  Its own runs passed: lint, format check, check, `map:check`, `npm test` 101 of 101, unit 33 of 33, build, e2e 37 of
  37, screenshot comparison 9 of 9 against `7ab24b1`. It didn't run the desktop tests. Findings and what was done:
  - Medium, documentation: parts share the root's context, not its component tree. Now stated in `mountInRoot`'s
    comment and the feature guide.
  - Low, tests: unmount checks only looked at empty text, and the screen outlet test passed even without an unmount.
    Strengthened (see Done). With `unmount` turned into a no-op, 5 of the 7 tests fail; restored, all 7 pass.
  - Low, pre-existing: generated field ids repeat across separately mounted parts, as with the old separate apps. Not
    changed; recorded under Known limits, in the feature guide and in a test. Which real screens show it wasn't checked.
  - Low, dev only, not checked: Vue DevTools probably won't list screens and islands in its component tree.
  - Nits: stale lines in this file (fixed here) and the old base GitHub showed for #13 (fixed by merging the integration
    branch into it).

After the review changes, local, at `e322793` plus the changes: lint, format check, check and `map:check` passed
(after regenerating); `npm test` 101 of 101; `npm run test:unit` 35 of 35 (7 in `root-app.spec.js`); build passed;
`npm run test:e2e` 37 of 37; `npm run test:electron` 2 of 2; `npm run test:visual` 9 of 9 scenes matched `7ab24b1`.
The first `test:visual` run stopped while capturing the base build (1 of 9 base scenes failed, in 1.2 minutes instead
of about 27 seconds, right after the desktop tests); no comparison ran. The rerun passed; the first run's output was
overwritten, so its cause wasn't found. Watch for it in CI.

- `cross-spawn` 7.1.2, local, December 2, 2026, on Windows 11 with Node 24.14.0:
  - `npm ci`, lint, format check, check, `map:check`, `npm test` 104 of 104, unit 168 of 168 and build passed.
    `npm audit`: 9 moderate, 1 high, no critical; with `--omit=dev`, none.
  - A one-time script called `builder-util`'s `spawn` (what packaging uses) with 7.0.6 and 7.1.2. `npm --version`,
    `npm prefix` and odd arguments to an `.exe` gave the same results; `npm prefix -w` failed with `ENOWORKSPACES`
    under both, as it does run directly. A test batch file that forwards its arguments received them split under 7.0.6
    and intact under 7.1.2.

## Step 2 findings: legacy CSS and Vue

Measured on `migration/step-2-css` (November 30, 2026) with `npm run audit:css`, over the 50 capture points of the
screenshot scenes. Report: `docs/css-audit/legacy-css-report.md`.

- 344 rules of `arcana.css` match elements Vue rendered (on an audit build where Vue tags its elements).
- **216 are class rules** that Vue templates use on purpose. The Vue screens built so far (`CampaignHome`,
  `CampaignLibrary`, `CampaignSessions`, `WritingWizard`, `GameLaunch`, `SessionReport`, `LiveNavigation` and
  others) were ported with the legacy markup and classes, and look right because of `arcana.css`.
- **108 are element rules** with no class in their subject (`h1, h2, h3, p`, `.stepnav button`, `.livenav13 button`),
  also mostly styling ported Vue screens as intended.
- **20 reach Vuetify components:** `*` (box-sizing; Vuetify depends on it because its base styles aren't loaded),
  `button, input, textarea, select` (font), the global `button` rules (border, background, padding, cursor), focus
  outlines, and the `.field input` / `.field label` family hitting Vuetify fields inside legacy `.field` containers.
  23 matching rules use `!important`.
- **Trial:** wrapping all of `arcana.css` in `@layer legacy` (so Vuetify and Vue scoped styles win) changed 24 of 50
  screenshots: every Session Zero and preparation step (the preparation navigation island's text styles and the
  Vuetify date and time fields' placeholders), the relationship dialog (a few pixels) and both Vuetify menus. The main
  menu, library, sessions, all 14 live sections, the report and the Player Screen were unchanged. The trial was undone.
- The "Relationship name" label overlap in the relationship dialog stays with the layer, so `arcana.css` doesn't cause
  it. Possibly the missing Vuetify base styles; not verified.
- **Plan versus code:** the plan expects to "isolate CSS" in step 2 so old screens look unchanged. The code shows the
  Vue parts depend on legacy CSS by design; confining it to legacy areas changes how Vue parts look, which the owner's
  step 2 decision says not to ship without review. The owner reviewed the 24 changed screenshots and chose the layer
  (see Decisions).

## Step 1 findings

Plan figures rechecked on the current code (app code identical to `1a49ce3`):

| Plan says                                         | Found                                                                                                  |
|---------------------------------------------------|--------------------------------------------------------------------------------------------------------|
| About 66 names reassigned about 115 times         | 65 top-level names, 113 times at boot. The other name is a local variable (`open`, lines 1626–1627) assigned twice inside a function, not an override |
| `render` wrapped 9 times                          | 9 overrides, 10 versions in all                                                                        |
| 402 named function declarations by pattern       | 402 by the same pattern; 392 top-level function declarations                                           |
| 855 matches for common HTML opening tags          | Not reproduced: the plan doesn't give its pattern. 1,575 opening tags in string literals; 951 to 1,399 with lists of common tags |
| 78 `innerHTML` assignments, 40 `showModal`        | Match                                                                                                  |
| `uiBridge.js` registers 21 island types           | 21, and the engine creates or looks up all 21                                                           |
| No Pinia, no central `vuetify/styles`, no Vite plugin | Match                                                                                              |
| `arcana.css` about 160 KB, no layers, heavy `!important` | 160,490 bytes, no `@layer`, 135 `!important`                                                    |
| 15 of 26 test files mention the engine            | Match (26 `tests/*.test.cjs`); none of the newer tests read it (pull request 1's inventory showed 16 by counting its own unit test; corrected in pull request 2) |
| `big-bang` 6 ahead, 8 behind; trial merge conflicts in six files | Match: `package.json`, `package-lock.json`, `chronometerBridge.js` (deleted there, changed on `main`), `uiBridge.js`, `arcana-engine.js`, `main.js` |

What the map shows (now items in `docs/ENGINE_MAP.md`):

- 23 of the 113 overrides don't call the version before them, so they replace it. 21 names have versions that can no
  longer run once boot finishes, many of them in maps and the Player Screen (`renderMap18`, `redrawPublicMap18`,
  `presentMap18`, `wireMap18`, `fogStatus19`) and in turn resources (`tracker21`, `economyHTML23`, `castingHTML23`,
  `spellCards23`).
- The longest chains: `render` 9, `liveScreen13` 8, `wizardScreen` 8, `action18` 6.
- 14 statements, including the Vue island layers, run only inside `if (vueUI) { ... }` at the end of the engine.
- 121 bindings are shared state; 85 functions are pure by the map's conservative rule.
- 34 data attributes are used in Vue files and handled by the engine, including `data-tool18` in five Vue components and
  `data-action` in eight. Those Vue files still depend on the engine.
- The engine uses three desktop members directly: `saveCampaignBackup`, `persistenceDiagnostics`, `onPrepareClose`.
- 11 stylesheet classes weren't found by name in any code. Some may be built at run time; none is confirmed unused.

By feature (pull request 2):

- 714 bindings: 476 assigned by name, 141 by pattern, 74 as aliases, 23 by the code that uses them; 19 shared, none
  unused. Preparation is the largest feature (211 own bindings, 637 HTML tags written as text).
- 35 boot-time handlers reach several features and must be split. The live-session click handler (line 2062) reaches
  six; the main click handler (line 190) four.
- `vueUI.start` takes 19 actions from Vue islands; each has to become a store action or service call in its slice.
- The Player Screen is a popup the DM window writes into. The public map is drawn by the same function as the DM map,
  with a flag deciding what players see, and receives the whole map state. Step 10 must replace this with an explicit
  list of public data.

## Not verified

- The number of tests run in CI; job logs weren't read, only step results.
- How Linux and Windows differ from each other. The screenshot comparison compares within one machine, so it only says
  whether a branch changed either.
- The CI conditions for pull requests into `main` (screenshot comparison and `map:check` skipped). They take effect
  for the first such pull request.
- The engine map is static analysis. Its limits are listed in `docs/engine-map/README.md`; results were spot-checked
  on known functions (the regression test's pure combat and clock rules, `render`, `save`, the main click handler), not
  verified line by line.
- Linux outside CI.
- A real browser running out of space (or blocked) while a backup import stores its attachments.
  `tests/import-order.test.cjs` uses a scripted transaction.
- Windows installer and portable builds, and the installed app.
- Import of backups from real use. The samples are made up.
- Everything listed under "Not covered" in `BASELINE.md`.
- Storage store (step 4, pull request 2), covered only by one-time scripts, not by automated tests: a save whose data
  can't be serialized, the recovery "Replace" button, and the `#saveStatus` texts. The rewritten IndexedDB write test
  in `tests/persistence-queue.test.cjs` passes its own callbacks, so the store's wiring of them is covered by the unit
  tests only.
- Synchronous navigation (step 5, pull request 2) in the running app: the browser tests pass with a `go` that finishes
  a few microtasks later, because on a real click the browser runs microtasks between event listeners. The unit test
  and the equivalence script check that `go` finishes before it returns. Code that calls `go` and then reads the
  page in the same handler, and clicks made by script (`element.click()`), were not exercised in a browser. The audio
  hook's clearing of the audio owner and its closing of an open audio panel aren't reached by a browser test; the
  equivalence script covers both.
- Campaigns store (step 4, pull request 3): the browser test covers the party member and story graph camera resets
  when a campaign opens, not the open panels, relationship focus, selected graph item or graph tool; the equivalence
  scripts cover those.
- The `cross-spawn` update: `npm run dist:win` and `dist:portable` weren't run, and nor were the browser, screenshot
  and desktop tests (no app code uses the package). Not run on Linux.

- Header, toast and notifications (step 5, pull request 3): a screen reader's announcement of the toast, the dropdown
  and the panel; touch input; the save status texts other than saved and conflict.
- Campaign search (step 5, pull request 4): a screen reader; touch input; typing with an input method (IME), including
  whether Enter during composition opens a result; the desktop app's own window (the Electron tests don't open the
  search); a real campaign with many resources.

## Known limits

- CI runs on pushes to `migration/vue-vuetify` only, not on pushes to `main`. Pull requests into either run it.
- Screens, islands and the clock share the root app's context, not its component tree (step 2 decision): no
  `provide()` from `App.vue` or Vuetify layout components inside them, and `App.vue`'s `errorCaptured` doesn't see
  their errors. Vue's generated ids (`useId()`, and Vuetify field ids) can repeat across them, so a `label for` or
  `aria-describedby` could point at another part's field. This predates step 2 and ends when parts join one tree.
- Collaborators' branches made from `main` before the merge get the CI checks, the lint and format rules and
  `CLAUDE.md` when they bring in `main`. `package.json` and `package-lock.json` changed, so branches touching them
  will conflict there.
- `arcana.css` is in `@layer legacy`: its normal declarations lose to any unlayered rule, but its `!important`
  declarations beat everything unlayered, including component `!important` (layers reverse importance). Where one is
  in the way, change the markup so the legacy selector stops matching. 23 legacy rules that match Vue elements use
  `!important`. `margin: 0 !important` on `.wizard .wizard-sidebar-head .eyebrow` in `WritingWizard.vue` no longer has
  any effect.
- The screenshot scenes capture no hover or focus states, so changes to those aren't checked automatically.

## Open questions

- A restored campaign refuses its earlier session reports (see `BASELINE.md`). Is that intended, or a bug to fix as
  separate work? Step 3 moves backup code and must keep or change this knowingly.
- The plan's figure of 855 HTML opening tags couldn't be reproduced without its pattern. Is a corrected figure wanted in
  the plan, or is the map's count enough?
- The "Relationship name" label overlap in the relationship dialog isn't caused by `arcana.css`, and it stays with the
  Vuetify base styles loaded, so it isn't caused by them either: the compact fields sit with no space between them.
  Should it be looked into, and when?
- Deleting a campaign removes its metadata but leaves its attachments in `arcana.dm.assets.v002`. Step 4 keeps this.
  Is it intended, or a bug to fix as separate work?
- `WritingStudio.vue` has its own copy of the download helper (`download()`), the same steps as `downloadFile`. Use the
  shared one when Writing Studio is migrated (step 7)?
- The DM Guide's help for the Main Menu button says "Return to the Campaign Library", but the button opens the main
  menu. So was it before step 5. Fix as separate work?
- The Vuetify dialogs of step 4 (New Campaign, Delete campaign) use a backdrop without the legacy 3px blur. Found while
  matching the notification panel; not changed. Intended?
- Campaign search: "In this session" and the "· In session" label use what was linked when the search opened, so a
  resource linked with "+ Use" isn't counted until it is reopened. Kept in step 5; fix as separate work?
- The DM Guide gave the search's type list captions such as "“Scene” is a geographic reference point.". The move removes
  them there. Whether other engine dropdowns show the same wasn't checked. Look into it?

## Next task

1. Step 5, pull request 4 ([#37](https://github.com/gkarelasmec/arcana-dm-companion/pull/37)): read its CI, then the owner reviews and merges it. After the
   merge, delete `tests/visual/approved.json`.
2. After its merge and the owner's approval: step 5, pull request 5 (`migration/step-5-controls`).
