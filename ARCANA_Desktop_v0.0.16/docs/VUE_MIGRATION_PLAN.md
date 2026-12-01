# ARCANA: Vue migration plan

Nov 29, 2026

## Summary

Migrate one feature at a time into a single Vue app with Pinia and Vuetify, keeping ARCANA usable after every step.
Don't rewrite it from scratch. Don't translate the old engine line by line either.

- **Foundations come first.** Add safety tests, join the separate Vue mounts into one app, and stop the old CSS from
  overriding Vuetify.
- **Data comes before screens.** Move rules and storage out of the engine, then give each kind of data one owner.
- **Risky features come last.** Combat, then maps and the Player Screen, follow once the patterns are proven.
- **Default models:** Claude Opus 5.5 for architecture and risky logic, Sonnet 5.5 for repeating established patterns.

**Starting point:** create the migration branch from the latest `main`. This plan reflects commit `1a49ce3`, checked on
November 29, 2026.

## Where the code stands today

The main difficulty is that the old engine is built in patch layers. About 66 function names are reassigned later in the
file, about 115 times in total. For example, `render` is wrapped 9 times. The behavior you see is the result of the
whole chain.

| Finding (`ARCANA_Desktop_v0.0.16`)                                                                                                                                 | What it means for the plan                                   |
|--------------------------------------------------------------------------------------------------------------------------------------------------------------------|--------------------------------------------------------------|
| `arcana-engine.js`: about 610 KB in 2,469 lines, the longest 34,189 characters; 402 named function declarations by pattern count                                   | Map each feature before changing it                          |
| 855 matches for common HTML opening tags, 78 `innerHTML` assignments, 40 `showModal` mentions                                                                      | Much of the interface is still built as text                 |
| 44 `.vue` files; screens and islands are mounted as separate apps that share one Vuetify setup; no Pinia imports found                                             | A single app root and Pinia are still needed                 |
| `uiBridge.js` registers 21 island types and watches the page for changes                                                                                           | The temporary bridge has grown and must be retired gradually |
| Vuetify 3.13.8 is installed, with a theme, `mdi-svg` icons and components in use; no central `vuetify/styles` import or Vite plugin found                          | Extend the current setup instead of adding it again          |
| Some Vue buttons still use `data-tool18`, handled by the engine                                                                                                    | Having a Vue file doesn't mean a feature is migrated         |
| `arcana.css` (about 160 KB) has no CSS layers, has global element rules such as `button` and `input`, and uses `!important` heavily                                | Check for style conflicts in both directions                 |
| New modules include a save queue; campaign metadata is still saved as one JSON string, with a check for conflicting windows; files use a second IndexedDB database | Reuse the new modules and keep these protections and formats |
| Electron now exposes functions for backups, PDF and report export                                                                                                  | Services must cover the desktop interface too                |
| TipTap powers Writing Studio and private report writing                                                                                                            | Keep it during the migration; review it in step 14           |
| The Player Screen is a blank popup filled by the DM window                                                                                                         | It needs its own design and a strict public-data boundary    |
| An engine test finds functions by the start of a source line; 15 of 26 test files mention the engine file                                                          | Moving engine code may require test updates                  |

**Baseline on Linux:** the syntax check passed, and 95 of 100 tests passed. The logs for the 5 failures show missing
packages (TipTap, Vue or its compiler). They must be rerun after installation. The syntax check doesn't compile Vue
templates, and no build or visual test was run.

### Other branches

- **`feature/vuetify-foundation`:** its work is already in `main`.
- **`big-bang-migration-BOOOM`:** don't use it as the base. At this check it was 6 commits ahead and 8 behind, and a
  trial merge found conflicts in six files. Its 17 tests passed, but it was not built or tested in a browser.

Use it as a source of work to bring over, one feature at a time. Compare each part with the behavior on `main`, adapt it
to Vuetify and Pinia, and test it again. Coordinate first if someone is still working there. Don't copy its `.idea/`
settings. These candidates have not had a detailed code review.

| Candidate from `big-bang`                                                             | Review in step |
|---------------------------------------------------------------------------------------|----------------|
| Browser test scripts, sample setup and saved comparison results                       | 0              |
| Engine analysis and identifier scripts (run again on `main`)                          | 1              |
| Island registry test                                                                  | 2              |
| Campaign, form, choice and run history dialogs                                        | 4–5            |
| Party Connections and its graph and dialogs                                           | 6              |
| Document template data and text search                                                | 7              |
| Live header, footer, work area and live-session sections; print styles where relevant | 8              |
| Conditions rules, dialogs and cards; HP and combat sections                           | 9              |

Its removal of the chronometer files conflicts with changes on `main`. Decide that in step 8 instead of copying the
deletion.

## Target architecture

One Vue app holds the interface, Pinia holds shared state, and plain JavaScript modules hold the rules and storage.

| Layer                  | Proposed location                            | Responsibility                                                               |
|------------------------|----------------------------------------------|------------------------------------------------------------------------------|
| Screens and components | `src/features/<feature>/`, `src/components/` | Display and user input, using Vuetify                                        |
| Pinia stores           | `src/stores/`                                | Shared state and actions                                                     |
| Domain rules           | `src/domain/`                                | Combat order, damage, slot merging, clock, validation; no Vue or page access |
| Services               | `src/services/`                              | IndexedDB, assets, backup, PDF, audio, exports, Electron interface           |
| Temporary adapter      | `src/legacy/adapter.js`                      | The only link between new code and the engine                                |

**Stores:** start with `campaigns`, `sessions` and `ui`. Add `prep`, `library`, `live`, `combat`, `map` and `audio` as
each feature moves. Keep form-only state inside its component. Keep files, audio objects and canvases outside stores.

**One owner per kind of data.** At first the engine owns the data, stores receive copies, and changes go through the
adapter. When a feature moves, ownership passes to its store and the old write path is removed. All saves go through one
repository module.

**Storage rules**

- Keep the database names, keys, `.arcana` and `.arcana-session` formats, save queue, conflict detection and recovery
  mode.
- Save plain data, not Vue reactive proxies.
- Treat any data format change as separate work, with versioning and a tested upgrade path.

**Long-term target for stores and storage** (owner's decision, November 30, 2026, at the start of step 4)

The direction for the finished app, which should also allow the database to move to a server later. It doesn't change
the storage rules above: the stored format stays one JSON string during the migration, and step 13 checks this target
against measurements before any format change is planned.

1. Stores by kind of data (campaigns, sessions, then preparation, live, combat, maps, resources), each holding its
   records in a map by stable ID, linked to other records by ID. Screens read through getters. Only store actions change
   data; nothing outside a store changes it in place.
2. One repository interface between the stores and storage: load, save changes, subscribe. Today's implementation is
   IndexedDB (the step 3 services and the save queue). A server implementation would plug in behind the same interface.
3. Saving per record or per change, with a revision number per record, instead of the whole database as one JSON
   string. Conflicts are detected per record.
4. Offline first: the local database stays primary. A server would come later as sync, with an outgoing queue built
   from the save queue and conflict handling per record.
5. Attachments stay in their own database, referenced by ID.
6. With a server, DM-only privacy and the Player Screen's list of player-safe fields are enforced on the server.

What the migration does toward it, without changing the stored format:

- From step 4, the storage store reaches IndexedDB only through the step 3 services, wrapped as a minimal repository
  interface. Nothing else writes to IndexedDB.
- Stores offer getters and actions by ID, so screens never depend on the nested shape of the saved data. Actions
  describe a change ("rename campaign X"), even while they still save the whole database underneath.
- Temporary, from step 4 until each feature's slice: the storage store holds the single saved database object, not a
  reactive copy, and the engine keeps a second name for the same object. Features still in the engine change it in
  place and save through the store.

What waits:

- The per-record format and revisions: a versioned format change with an upgrade path, decided in step 13.
- Records stored fully by ID: feature by feature, complete after step 11.
- A server itself (accounts, sync, hosting): a project of its own, outside the migration.

**Vuetify rules**

- Keep Vuetify 3.13.8 during the migration. Treat an upgrade to version 4 as separate work.
- Extend the existing setup in `designSystem.js`: its theme, defaults and `mdi-svg` icons with `@mdi/js`.
- Bundle all fonts and assets, because the desktop app blocks web requests.
- Check how old and Vuetify styles affect each other. Limit global element rules to legacy areas. Compare screens before
  adding Vuetify's global base styles.

| Current element                  | Vuetify component                                                          |
|----------------------------------|----------------------------------------------------------------------------|
| Buttons, cards, chips            | `v-btn`, `v-card`, `v-chip`                                                |
| Dialogs and toast messages       | `v-dialog`, `v-snackbar`                                                   |
| Form fields and custom dropdowns | `v-text-field`, `v-textarea`, `v-select`, `v-autocomplete`, `v-file-input` |
| Session Zero wizard              | `v-stepper`                                                                |
| Navigation and app frame         | `v-app`, `v-app-bar`, `v-navigation-drawer`, `v-tabs`                      |
| Lists and tables                 | `v-list`, `v-table`, `v-data-table`                                        |
| HP bars and volume               | `v-progress-linear`, `v-slider`                                            |

The map canvas stays custom, inside a Vue component with Vuetify controls. Use native elements only where Vuetify has no
suitable component.

## Steps and recommended models

Do the steps in order, with several small pull requests in most of them. Size is relative effort (S, M, L, XL), not a
time estimate.

| Step                                 | Work                                                                                                                                                                                           | Model                                                                  | Size | Done when                                                                                                                           |
|--------------------------------------|------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|------------------------------------------------------------------------|------|-------------------------------------------------------------------------------------------------------------------------------------|
| 0. Safety net                        | Branch from latest `main`; install and build; rerun all tests; collect test backups; add smoke tests, linting and CI; review `big-bang` test scripts                                           | Sonnet 5.5                                                             | M    | Current behavior is recorded and checks run on every pull request                                                                   |
| 1. Engine map                        | For each feature, trace override chains, shared state, events, storage writes, CSS and use of new modules                                                                                      | Opus 5.5                                                               | M    | A migration checklist lives in the repository                                                                                       |
| 2. Foundation                        | Create one app root; add Pinia; reuse the Vuetify setup; isolate CSS; host islands with `Teleport`                                                                                             | Opus 5.5                                                               | L    | All Vue parts share plugins and old screens look unchanged                                                                          |
| 3. Rules and storage                 | Extract tested rules, repository, assets, backup and validation; reuse suitable modules, including the save queue; wrap Electron calls                                                         | Opus 5.5                                                               | L    | Old and current backups import correctly and no data is lost                                                                        |
| 4. Store pattern                     | Build the adapter and first stores; migrate library, home and sessions fully                                                                                                                   | Opus 5.5                                                               | M    | One complete feature serves as the template                                                                                         |
| 5. Shell and existing Vue            | Convert remaining native controls to Vuetify where suitable; navigation, dialogs, notifications                                                                                                | Sonnet 5.5                                                             | L    | Converted components use stores where state is shared                                                                               |
| 6. Session Zero and preparation      | Wizard and workspace, party, relationships, locations, character knowledge, story graph, encounters                                                                                            | Opus 5.5 for the first slice and graphs; Sonnet 5.5 for forms          | XL   | No old renderer in preparation                                                                                                      |
| 7. Resources, writing and reports    | Import, templates, Writing Studio, attachments, PDF and Word exports, individual reports                                                                                                       | Sonnet 5.5; Opus 5.5 for saved data, import checks and private content | L    | Saved writing, imports and exports match examples; private content stays private                                                    |
| 8. Audio and live session            | Audio service and player, clock, scenes, journal, end of session                                                                                                                               | Sonnet 5.5 for audio; Opus 5.5 for clock and recovery                  | L    | Playback, pause, resume and reload work                                                                                             |
| 9. Combat                            | Initiative, turns, HP, conditions, resources, spells, undo                                                                                                                                     | Opus 5.5                                                               | L    | Rule tests and a full trial combat pass                                                                                             |
| 10. Maps and Player Screen           | Canvas, fog, grid, tokens, ruler, presentation                                                                                                                                                 | Fable 5.2 for design; Opus 5.5 to build                                | XL   | Tests confirm hidden information never reaches players                                                                              |
| 11. Remove old code                  | Delete engine, bridges, `data-*` handlers and unused CSS and packages; update checks and docs                                                                                                  | Sonnet 5.5; Opus 5.5 review                                            | M    | No old HTML renderer or unused migration code remains                                                                               |
| 12. Release check                    | Test Electron and the installer on Windows, including an upgrade over old data                                                                                                                 | Sonnet 5.5 to prepare; you to test                                     | M    | Windows checks pass for startup, backups, a full session, Player Screen, writing and report export, combat, audio and the installer |
| 13. Storage review (after migration) | Measure save time and data size with a large, realistic test campaign. Check whether saving all campaign metadata as one JSON string is still good enough. Any redesign is a separate project. | Opus 5.5                                                               | S    | Results and the decision to keep or redesign are recorded                                                                           |
| 14. Package review (after migration) | Check whether TipTap and other added packages are really needed                                                                                                                                | Opus 5.5                                                               | S    | Each decision is recorded; any change is planned as separate work                                                                   |

Backup tests in step 0 need sample `.arcana` and `.arcana-session` files with no private campaign data.
`scripts/check.mjs` requires the old reference HTML file, so update that check before ever removing the file.

**Each feature slice (steps 4–10):**

1. Test what the feature does now.
2. Move its rules out of the engine.
3. Add its store.
4. Build its Vuetify screens.
5. Switch over and delete the old path in the same slice.
6. Check the result, including reload and backup.

During a slice, don't add features or redesign behavior. Keep the Player Screen contract working through steps 2–9. Its
public view should receive only an explicit list of player-safe data, never a whole store.

### Step 14: package review

Do this after the core migration. Until then, keep TipTap and the other packages the new code uses, and spend no
migration time comparing alternatives. Step 11 still removes packages that only the old code used. Compared with the
earlier version (`aa42808`), `main` adds Vuetify, which the project requires, and 10 direct TipTap packages. Include any
other package added during the migration.

**What is known about TipTap**

- `WritingStudio.vue`, `writingDocument.js` and `reportWriting.js` import it.
- The setup covers Markdown, tables, task lists, text styles, alignment, highlighting, indentation and local images.
- Writing records include versioned TipTap document data next to the Markdown text. Rich formatting is restored from
  that data. If it no longer matches the Markdown, the editor locks for review.

**Questions for each package**

- [ ] Which features do users need, and which only happen to be available?
- [ ] Can Vue, Vuetify, the browser or an existing dependency do the job well enough?
- [ ] Is each direct package and TipTap extension used?
- [ ] What does it cost in build size, speed, upkeep, security and license terms? Does it work offline in Electron?
- [ ] What happens to saved writing, backups, reports and exports if it is changed or removed?

**Decide:** keep, reduce, replace or remove. If keeping TipTap meets the needs at a reasonable cost, keep it. Before
replacing or removing it, test old documents and plan a conversion that keeps the originals. Markdown alone may not keep
all formatting. Treat any change as separate work, repeat the affected release checks, and don't uninstall anything
during the review.

**Choosing a model.** Anthropic's [models overview](https://platform.claude.com/docs/en/models/overview) suggests Opus
5.5 for most workloads, including long coding tasks. It positions Fable 5.2 for the most demanding reasoning, and Sonnet
5.5 as a balance of speed and intelligence. The assignments above are my judgment, not benchmarks on this code.

| Model      | List price per million tokens, input / output (USD, API) | Use here                                                        |
|------------|----------------------------------------------------------|-----------------------------------------------------------------|
| Fable 5.2  | $8 / $40                                                 | Map design, or problems Opus 5.5 can't solve                    |
| Opus 5.5   | $4 / $20                                                 | Architecture, data, risky features, reviews                     |
| Sonnet 5.5 | $2 / $10                                                 | Well-defined slices that follow a pattern                       |
| Haiku 5.5  | from $0.10 / $0.50                                       | Optional: file searches and checklists; no core migration edits |

For steps 2, 3, 9 and 10, ask for a review in a fresh Opus 5.5 session before merging. Model access and billing depend
on your plan and tool.

## Recommended tools

Add a small set that makes the migration safer, and put off anything that would be a second migration.

| Tool                                                             | Why                                                                                                                                   | When                             |
|------------------------------------------------------------------|---------------------------------------------------------------------------------------------------------------------------------------|----------------------------------|
| `vite-plugin-vuetify`                                            | May simplify component imports and style settings; main already imports components individually                                       | Optional; decide in step 2       |
| Vitest and Vue Test Utils                                        | Tests for rules, stores and components that share the Vite setup                                                                      | Step 0; move old tests gradually |
| Playwright                                                       | Browser smoke tests and screenshot comparison; its [Electron support is experimental](https://playwright.dev/docs/api/class-electron) | Step 0                           |
| ESLint with `eslint-plugin-vue`                                  | Catches errors; skip the old engine at first                                                                                          | Step 0                           |
| Prettier                                                         | Consistent formatting for new files only; exclude the old engine                                                                      | Step 0                           |
| GitHub Actions                                                   | Runs checks, tests and build; add a Windows job for packaging                                                                         | Step 0 and step 12               |
| Vue DevTools                                                     | Inspects components and Pinia state                                                                                                   | Step 2                           |
| [Vuetify MCP](https://0.vuetifyjs.com/guide/tooling/vuetify-mcp) | Gives AI assistants Vuetify API and upgrade documentation                                                                             | Optional, from step 2            |
| Vue Router                                                       | Replaces the engine's hand-built routes; use hash or memory history and test it under `arcana://app`                                  | Step 5                           |
| JSDoc with `// @ts-check`                                        | Some type checking without converting to TypeScript                                                                                   | From step 3, new modules         |

**Versions:** keep Vuetify 3.13.8, which `main` already uses. A [release listing](https://whatsnew.fyi/product/vuetify)
dates it November 17, 2026. For Pinia, version 4 [ships only as ES modules and needs
`@vue/devtools-api`](https://newreleases.io/project/npm/pinia/release/4.0.0) installed with it. Check compatibility and
lock exact versions in step 2. Keep Vite 7 unless a dependency requires an upgrade. Tools in this table must also earn
their place before installation.

**Not recommended during the migration**

- A full TypeScript conversion.
- Tailwind or a second component library, which would overlap with Vuetify.
- Nuxt, which this desktop app doesn't need.
- Replacing IndexedDB or adding Dexie, which adds data risk without helping the move.
- New Electron build tooling or unrelated major upgrades.
- New validation or translation libraries without a specific need; keep the existing validators.

## Risks, working rules and next action

The biggest risks are losing campaign data, losing behavior hidden in patch layers, and showing players private
information.

| Risk                                    | Safeguard                                                                                  |
|-----------------------------------------|--------------------------------------------------------------------------------------------|
| Data loss or incompatible backups       | Test with copies, keep formats unchanged, test import, export and reload in storage slices |
| Missing behavior                        | Trace the whole override chain and test before moving it                                   |
| Engine and store both writing           | One owner per kind of data; delete the old write path at switch-over                       |
| Private data on the Player Screen       | Allow only listed public fields; test fog and hidden items                                 |
| Broken layouts from CSS                 | Compare screenshots of old and new screens                                                 |
| Problems only on Windows or in Electron | Run a short Windows check after steps 2, 3, 8 and 10, not only at the end                  |

**Working rules for the migration** (this plan doesn't rely on earlier migration guides or steps in the branch)

- Use Vuetify where a suitable component exists.
- Keep shared state in Pinia, rules in `src/domain`, and storage in services.
- Add no new HTML strings or engine patches, except small adapter changes needed for migration.
- Keep each pull request to one slice, and keep the app working.
- Before adding a package, record why it is needed and which alternatives were considered.
- Bring `big-bang` work over feature by feature; don't merge the whole branch.
- Before each step, check what changed on `main` and update the migration checklist.
- Work on a branch. Merge only when you ask.

**Next action: step 0.**

- [ ] Confirm that this plan and its order work for you
- [ ] Provide safe sample backups, or ask for test data to be created in the app
- [ ] Enable package installs so dependencies, build and browser checks can run
- [ ] Confirm who will do the Windows tests
- [ ] Create the migration branch from the latest main