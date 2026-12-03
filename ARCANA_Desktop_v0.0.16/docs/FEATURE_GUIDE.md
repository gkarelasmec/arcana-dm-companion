# Building features during the Vue migration

How to add or change a feature in ARCANA while the migration in [VUE_MIGRATION_PLAN.md](VUE_MIGRATION_PLAN.md) is in
progress. It's written for agents and contributors whose change is a new or improved feature in Vue and Vuetify,
not a migration step. Migration steps follow the plan, [CLAUDE.md](../../CLAUDE.md) and
[MIGRATION_STATUS.md](MIGRATION_STATUS.md).

Paths are relative to `ARCANA_Desktop_v0.0.16/`. Run npm commands there.

## Read first

| Document | What it gives you |
|---|---|
| [AGENTS.md](../../AGENTS.md) | Product principles, interface language, Vuetify and icon rules. They always apply. |
| [VUE_MIGRATION_PLAN.md](VUE_MIGRATION_PLAN.md) | The target architecture and the order features move in. |
| [MIGRATION_STATUS.md](MIGRATION_STATUS.md) | Which step the migration is on, and what has moved so far. |
| [ENGINE_MAP.md](ENGINE_MAP.md), [engine-map/FEATURES.md](engine-map/FEATURES.md) | Which legacy engine code belongs to your feature, and what depends on it. |
| [BASELINE.md](BASELINE.md) | Current behavior that must not change by accident. |

If two documents disagree, or the code disagrees with one of them, stop and ask the owner.

## The situation in one paragraph

Most of the app still runs on a legacy engine, `src/legacy/arcana-engine.js`: one large function, patched in layers,
that builds much of the interface as HTML text. Vue parts live inside it: 7 full screens shown by
`src/screens/screenOutlet.js`, 21 kinds of "islands" mounted by `src/composables/uiBridge.js`, the session clock,
and the shell's header, footer, toast message, notification panel and campaign search (Vuetify since step 5). Since step 4 the storage store (`src/stores/storage.js`) holds the saved campaign database
and saves it, and the campaigns store (`src/stores/campaigns.js`) knows which campaign is open, but **the engine still
decides what is in it** until a feature's migration slice moves that data into the feature's store. The library's
screens (`src/features/library/`: Home, Library, Session Zero's welcome, the sessions screen and the New Campaign and
Delete dialogs) are the first to read a store and call store actions; use them as the template ("Stores and the
adapter" below). New code must fit the target architecture without creating a second owner of the data.

## Before you start

- [ ] Find the plan feature your change belongs to: storage (step 3), library (4), shell (5), preparation (6),
      resources (7), live (8), combat (9) or maps and the Player Screen (10). `scripts/engine-map/features.mjs` lists
      which engine names belong to each.
- [ ] Check in `MIGRATION_STATUS.md` whether that feature has been migrated. If not, the engine still owns its data
      and its screens.
- [ ] If the change alters a screen the engine still renders as HTML, `AGENTS.md` asks you to move the affected UI to
      Vue first. That is migration work: agree the scope with the owner and follow the slice steps in the plan. Don't
      rebuild part of a legacy screen on your own initiative.
- [ ] Work on a branch the owner names. Never push to `main`, force-push, delete a remote branch or merge a pull
      request unless the owner asks.

## Where code goes

| Location | Holds | Today |
|---|---|---|
| `src/features/<feature>/` | Screens and components that belong to one feature | `library` since step 4. Create a folder for new feature code. Other existing screens stay in `src/screens/` and `src/components/` until their slice moves them. |
| `src/components/` | Components several features use | Exists |
| `src/stores/` | Pinia stores: shared state and actions | Step 4 added `storage`, `campaigns` and `sessions`; step 5 added `ui`. See "Stores and the adapter" for what each owns and how to use them. Don't create a store that copies engine-owned data. |
| `src/domain/` | Rules with no Vue, page or storage access: calculations, validation, merging | New. Put any new rule here, with unit tests. |
| `src/services/` | IndexedDB, files, backups, PDF and Word export, audio, the desktop wrapper (`desktop.js`) | Step 3 moved the metadata and attachment storage, backup packages, browser downloads and every desktop call here. Since step 4 the storage store reaches stored campaign data only through `campaignRepository.js`. |
| `src/legacy/adapter.js` | The only link between new code and the engine | Step 4. The engine gets stores from it and registers named entry points that stores call (see "Stores and the adapter"); the channels below still carry everything else. |
| `src/composables/` | Existing shared helpers: `regionalLocale`, `notifications`, `saveQueue`, `scheduleValues` and others | Exists. Reuse them instead of writing new ones. |

Keep form-only state inside its component. Keep files, audio objects and canvases out of stores.

## Working with the engine

The engine decides what campaign data contains, and the storage store keeps and saves it. Vue code must not read or
write IndexedDB or `localStorage` itself, keep its own copy of campaign data, or save anything by another route.

Today's channels between the engine and Vue:

1. **Screens.** The engine calls `screens.show(name, props)`. The screen receives data as props. User actions go back
   through attributes the engine's click handlers read, such as `data-action="openLibrary"` or
   `data-profile13="<profile>"`. That is the current contract for the screens not yet migrated, and unit tests check
   it. The library's screens take no props: they read the campaigns and sessions stores and call their actions; a
   button that belongs to another feature calls a store action that reaches the engine through a named entry point
   (`startSession`, `showReport`). Some still carry a `data-*` attribute for the parts of the engine that haven't
   moved (see their header comments). Most of the engine's click handlers listen in the capture phase, so they run
   before a Vue button's own handler.
2. **Islands.** The engine writes a placeholder with `island26(kind, model)`. `uiBridge.js` mounts the registered
   component with two props: `model` (plain data) and `dispatch(action, id, value)`. `dispatch` calls the engine's
   `vueUI.start` handler, which knows 19 actions and returns a truthy value on success. See `ScheduleField.vue`.
3. **The clock.** `chronometerBridge.js` projects the engine's clock one way. It never writes time.

Desktop calls and downloads aren't campaign data, so Vue code may use them directly:

- Call the desktop app only through `desktop` from `src/services/desktop.js`, never `window.arcanaDesktop`. Show a
  desktop-only action only when `desktop.has('<call>')` is true; in a browser it's false.
- Start a browser download with `downloadFile` from `src/services/fileDownload.js`.

Adding a new channel changes the engine: a new island kind, a new `vueUI.start` action, a new `data-*` handler, a new
`screens.show` call or a new route. The plan allows only small adapter changes, so:

- Ask the owner before changing the engine.
- Put the behavior in Vue and `src/domain/`. Keep the engine change to a thin call. To take existing code out of the
  engine, follow "How to move engine code" below.
- Never add HTML strings to the engine, or a new patch layer (`name = function () { ... }` wrapping an older
  version).
- Never invent new `data-*` hooks for Vue code to talk to the engine. Use props, emits and `dispatch`.
- Run `npm run map:engine`, commit the result, and add a line to the feature's section in `ENGINE_MAP.md`.

Until Vue Router arrives, the engine's routes decide which screen shows. The route is in the ui store (`ui.route`,
changed with `ui.go(name)`) since step 5, but the engine still draws each screen; Vue Router comes with the first
screen that renders through a route component (step 6). A new top-level screen needs an engine route, which the owner
must approve.

## Stores and the adapter

Step 4 moved the library (Home, Library, Session Zero's welcome and the sessions screen) onto stores. It is the template
for every later feature slice: `src/features/library/`, `src/stores/`, `src/legacy/adapter.js` and their tests.

### What the stores own

| Store | Owns | Actions |
|---|---|---|
| `storage` (`src/stores/storage.js`) | The saved campaign database (`database`) and the storage state: `available`, `conflict`, `recoveryText`, `savedText`, `errorMessage`, and `revision`, which counts save requests | `persistence.load()` and `persistence.save()` (plain functions, not Pinia actions, so `await save()` resumes exactly when the engine's did), `leaveRecovery`, `restoreRecovery` |
| `campaigns` (`src/stores/campaigns.js`) | Which campaign is open (`currentId`) and which was opened last (`recentId`, storage key `arcana.ui10.recent`). Getters: `list`, `current`, `recent`, and the summaries `libraryList` and `homeRecent` | `open`, `create`, `remove` |
| `sessions` (`src/stores/sessions.js`) | Nothing of its own yet: getters over the open campaign's sessions (`list`, `sessionZero`, `isReady`, and the summaries `listSummaries`) | `create`, `open`, `returnToDraft`, `start`, `resume`, `showReport` |
| `ui` (`src/stores/ui.js`) | The shell's state: `guideOn` (DM Guide on or off, key `arcana.help6`), `guideMode` (its detail level, key `arcana.guideMode9`), `focusMode` (focus mode in the Session Zero and session preparation wizards, not stored), `route` (the screen shown, not stored), and which header controls show: `controlsReady`, `searchAvailable`, `recoveryAvailable` (not stored), and the shell dialog that is open, `dialog` (not stored) | `loadGuide`, `loadGuideMode`, `toggleGuide`, `setGuideMode`, `setFocusMode`, `showControls`, `setSearchAvailable`, `setRecoveryAvailable`, `setRoute`, `beforeNavigate`, `go`, `openDialog`, `closeDialog` |

The campaign records themselves are still one object, the storage store's `database`, which the engine also changes in
place. That is temporary: the long-term target in the plan gives each kind of data its own store, with records by ID.
The current session (`sid`) and the preparation step stay in the engine; the route is in the ui store since step 5.

### Reading

- In a component, call the store's `use…Store()` in `setup`. Outside components, pass the shared `pinia` from
  `src/designSystem.js`: `useCampaignsStore(pinia)`.
- A screen reads summaries built for it, not the stored records: a pure function in `src/domain/` (for example
  `summarizeForSessionList` in `src/domain/campaign.js`) picks the fields the screen shows, with a unit test. The screen
  then doesn't depend on the nested shape of the saved data, which will change.
- `database` is marked raw: Vue doesn't track changes inside it. Getters read `storage.revision`, so they recompute
  after every save request, and return fresh copies of the top level only. The records inside are the stored objects,
  so pass a child component values or an object built from them, not a nested stored record (Vue doesn't re-render a
  child whose prop is the same object). A change that isn't followed by a save request doesn't reach the screen.

### Changing

- Only store actions change data. Components never change a record, even a copy they got from a getter.
- While the engine still owns a feature's screens, an action does the store's part (change the database in place, set
  `currentId`) and then finishes through an engine entry point that saves and shows the next screen, as the engine's
  own code did: `campaigns.remove` filters the list, then calls `saveAndRender`. Never save by another route.
- A store holds no copy of data the engine still owns, and the engine doesn't keep a copy of state a store took over:
  it reads the store (`storage.available`, `campaigns.currentId`) under the store's names.

### The adapter

`src/legacy/adapter.js` is the only link between the engine and new code. It is deleted with the engine in step 11.

- **Engine to stores.** The engine gets each store it needs from a `…ForEngine()` function in the adapter
  (`storageForEngine`, `campaignsForEngine`, `uiForEngine`), once at boot. A slice that gives the engine another store
  adds a function there.
- **Stores to engine.** At boot the engine registers named entry points with `connectEngine({ … })` (line 120 today).
  A store calls one with `engineEntry('name')(…)` from `src/legacy/engineEntries.js`; stores import that file, not
  the adapter, so no import cycle forms. Each entry is a thin arrow function that looks the engine function up when it
  runs (`newSession: () => newSession()`), so later engine layers that replace the function still apply. Today:
  `newSession`, `openSession`, `showCampaign`, `showNewCampaign`, `saveAndRender`, `startSession`, `resumeSession`,
  `showReport`, `showRoute`, the header's `openMainMenu`, `openSearch`, `openRecovery`, `showGuide` and
  `showGuideMode`, and the campaign search's `linkFromSearch`, `openFromSearch` and `searchClosed`. `engineEntry` throws if the engine hasn't registered the name.
- **Hooks.** When a store action must reset state that belongs to features still in the engine, the engine registers
  one hook at boot and the store calls it at the same point as before: `campaigns.setOpenHook` resets the Party Connections
  graph (camera, selection, tool and focused character), the open panels and the party member shown when a campaign
  opens. Navigation hooks work the same way: `ui.beforeNavigate` registers code from the live play and audio features
  (lines 1979 and 2041) that the store's `go` runs before each navigation, newest first, while `ui.route` still holds
  the current screen.
- **Navigation is synchronous.** `ui.go` runs the hooks, sets the route and has the engine draw the screen before it
  returns; engine code relies on that. Don't make it wait for anything.
- A new entry point or hook changes the engine: ask the owner, keep it to one call, and put the behavior in the store
  or `src/domain/`.

### Moving a screen onto stores

The library's pull requests (step 4, pull requests 3 to 5) followed these steps. Do them inside an approved slice.

1. Add the getters and summaries the screen needs, with the same fields and order as the props the engine passed.
2. The screen reads the store instead of props and moves to `src/features/<feature>/`. The engine's screen function
   calls `screens.show(name)` without props. Format the moved file and take it out of `.prettierignore`.
3. Each button calls a store action. Remove the engine branch that handled its `data-*` attribute in the same pull
   request. Keep the attribute only while other engine code still keys on it (the DM Guide's help text, the focus move
   after opening), and say why in the component's header comment. A button that belongs to a feature still in the
   engine (starting live play, the report) calls a store action that reaches the engine through an entry point.
4. Most engine click handlers listen in the capture phase, so they run before the button's own handler. Check that no
   engine listener still acts on the button, and compare in that order: capture listeners, the button, bubble listeners.
5. Prove it behaves the same with a one-time script, as in "How to move engine code": the base commit's click handler
   path against the store action plus the engine's remaining listeners, over every status and sequence.
6. Dialogs the engine built (`modal`) become Vuetify dialogs in the feature folder, with the same text, ids the tests
   use, Escape to close and focus returned to the opening button (`returnFocus.js`). Their screenshot changes need the
   owner's approval; add a scene for a new dialog once it is on the base branch.

### Tests

- Store tests (`tests/unit/campaigns-store.spec.js`) run in Node with `setActivePinia(createPinia())`, set
  `storage.database` to a `markRaw` made-up database, and register stand-ins for the entry points with `connectEngine`
  that record each call with the state at that moment. Unregister them afterwards (`connectEngine({ name: undefined })`).
- Component tests (`tests/unit/campaign-sessions.spec.js`) mount the screen with the real stores and stand-in entry
  points, and check what each button calls.
- Browser tests find buttons by role and name, not by `data-*` attributes that may leave.

## User interface

### Vuetify

- Use Vuetify 3.13.8 components wherever one fits. Import each component from its own path:
  `import { VBtn } from 'vuetify/components/VBtn'`. Don't register components globally, add `vite-plugin-vuetify`,
  or upgrade Vuetify.
- There is one Vue app, created in `src/designSystem.js`. Never create another one or call `createVuetify` in app code
  (tests may). To mount a component into an element, use `mountInRoot(component, props, element)`; the screen outlet,
  the island bridge and the clock already do.
- A part mounted that way shares the root app's plugins and app-level provides, but not its component tree. It
  doesn't receive `provide()` from `App.vue` or from Vuetify layout components, so don't use `VMain`, `VAppBar` or
  `VNavigationDrawer` inside a screen or island yet, and handle a part's errors inside it (`errorCaptured` in `App.vue`
  doesn't see them). Parts join the tree when their feature moves to `Teleport`.
- Each mounted part numbers Vue's generated ids (`useId()`, and the ids Vuetify fields create from it) from the start.
  Two parts on one page can produce the same id. Give fields in screens and islands explicit `id` values when a label,
  `aria-describedby` or a test depends on them.
- Use the `arcana` theme. Pass theme colors by name (`color="primary"`); in CSS, use
  `rgb(var(--v-theme-primary))` and the theme's custom variables such as `var(--v-arcana-menu-border)`. Put new global
  defaults or theme values in `designSystem.js`, not in single components.
- Don't wrap anything in `v-app` and don't import `vuetify/styles`: its reset would change legacy screens (step 2).
  `src/styles/vuetify-base.css` loads the parts Vuetify's components need instead (the `:root` variables, pseudo-element
  `box-sizing`, a reset for inputs inside `.v-field`), in a cascade layer below `legacy`. If a Vuetify component looks
  wrong in a way its own docs don't explain, a missing base style is the first suspect: add what it needs there, limited
  to Vuetify's classes, and check the screenshots.
- Focused Vuetify fields outline in the theme's gold (`color: 'primary'` defaults in `designSystem.js`), and the
  legacy focus ring is turned off inside them while Vuetify marks them focused, so a field shows one focus indicator.
  A field with its own focus style must make it win over its other border rules.
- Moving a control to Vuetify must not redesign it. Where its look comes from `arcana.css`, `all: revert-layer` on the
  Vuetify element removes Vuetify's own styles, so the legacy rules (with their hover, focus and narrow-window
  variants) apply without being copied; hide `.v-btn__overlay` and `.v-btn__underlay`. See `ArcanaHeader.vue` and
  `ArcanaNotifications.vue`. Those rules move into the components when `arcana.css` goes (step 11).
- Native elements only where Vuetify has no suitable component. Usual mapping:

| Element | Vuetify |
|---|---|
| Buttons, cards, chips | `VBtn`, `VCard`, `VChip` |
| Dialogs, toasts | `VDialog`, `VSnackbar` |
| Fields and dropdowns | `VTextField`, `VTextarea`, `VSelect`, `VAutocomplete`, `VCombobox`, `VFileInput` |
| Lists and tables | `VList`, `VTable`, `VDataTable` |
| Steps, tabs, navigation | `VStepper`, `VTabs`, `VNavigationDrawer` |
| Hit points, volume | `VProgressLinear`, `VSlider` |

Map canvases stay custom, inside a Vue component, with Vuetify controls around them.

### Icons

Use Material Design Icons from `@mdi/js` through the `mdi-svg` set: `import { mdiCalendar } from '@mdi/js'`, then
`<VBtn :icon="mdiCalendar" aria-label="Open calendar" />`. No icon fonts, no remote images.

### Dialogs and menus

The legacy interface uses one native `<dialog id="modal">`, opened with `showModal()`, so it sits in the browser's top
layer. A Vuetify menu, tooltip or dropdown list inside it renders behind the dialog unless it is attached to it:
`:attach="field?.closest('dialog[open]') || undefined"` (see `ScheduleField.vue`). In new Vue features, prefer
`VDialog`; `NewCampaignDialog.vue` and `DeleteCampaignDialog.vue` show how to keep the native dialog's behavior:

- `persistent` and `no-click-animation`, with `@keydown.esc` closing it: the native dialog closed on Escape but not
  on a click outside.
- Return focus to the control that opened it (`useReturnFocus` in `src/features/library/returnFocus.js`). Vuetify
  does this only for dialogs opened through its activator slot.
- `scrim="#08080c"` and `opacity="0.72"` match the legacy backdrop's color. For its blur and the legacy look of the card
  and buttons, use `src/styles/legacy-dialog.css`, as the shell's dialogs do. Import a stylesheet that components share
  in `<script setup>`, not with `<style src>`: with two users, the Vue plugin can fail to load it.

A dialog that belongs to the shell, not to one screen, goes in `src/components/DialogHost.vue` (campaign search is the
example): add its component to the host's list and open it with `ui.openDialog(name, props)`. The host handles Escape,
the focus and the legacy look. The component receives the props, emits `close` (optionally with what to run after
closing) and may expose `closed()`. A Vuetify dialog can't show above a native `<dialog>` opened with `showModal()`, so
code that opens a shell dialog checks for one first.

### Styles

- Use `<style scoped>`. Don't add rules to `src/styles/arcana.css`, and avoid `!important`.
- `arcana.css` sits in the cascade layer `legacy`. Any unlayered rule, which includes Vuetify's styles and Vue
  `<style scoped>` blocks, beats its normal declarations whatever the specificity, so legacy rules for `button`,
  `input` or headings no longer win over your components. Don't put your own CSS in a layer.
- The exception is a legacy `!important` declaration. Inside a layer, importance works in reverse, so nothing in
  component CSS can beat it: not a plain declaration, not your own `!important`. If one is in your way, change the
  markup so the legacy selector no longer matches (for example, drop the legacy class), and say so in the pull
  request. Don't change global legacy rules: they affect every legacy screen.
- Ported Vue screens still use legacy classes on purpose (216 class rules match Vue elements; `npm run audit:css`
  lists them). They keep working, because a legacy class rule applies wherever nothing unlayered overrides it.
- The legacy DM Guide attaches help to controls. It skips anything inside `[data-suppress-help]` or
  `[data-vue-tooltip]`. Vue controls placed inside legacy screens carry `data-suppress-help`; follow that pattern.

### Accessibility and layout

Every icon-only button and every field without a visible label needs an `aria-label`. Keep keyboard paths and visible
focus working, and test narrow windows. Keep frequent actions visible and advanced options on demand.

## Names

- Give new code clear names. When code moves out of the engine, it gets a clear name in its new module, and the engine
  imports it under its old name: `import { sortByInitiative as sorted18 } from '../domain/combat.js'`.
- Don't rename anything inside the engine; it is deleted at the end of the migration.
- Never rename stored or shared names: database names, storage keys, property names in saved data (`live13`,
  `tools18`, `economy23`…), the `.arcana` and `.arcana-session` formats, or `data-*` attributes and ids that the engine
  and Vue share. Old data and backups depend on them. New code may use readable names internally and translate in one
  place. Shared page names can change when their feature's migration removes the engine side; stored names only in a
  versioned data-format change with an upgrade path.

## How to move engine code

Moving code out of the engine is migration work. Do it only as part of an approved plan step or slice, or with the
owner's agreement. A move changes where code lives, not what it does: fixes, redesigns and new behavior go in separate
pull requests. Step 3 moved rules, validators and storage this way; follow the same method.

### Choose what moves

- Look the code up in `engine-map/FEATURES.md`: its callers, the state it reads and writes, its override chain and the
  older tests that read it. If later layers override a name (`name = function () { ... }`), the last layer decides
  what runs; ask the owner before moving any part of such a chain.
- Move behavior, not state. A moved module holds no engine state: the engine passes in what it needs, and callbacks
  for the moments it used to change its own variables. See `writeMetadata` in `src/services/metadataRepository.js`,
  which takes `expected`, `onCommit` and `onCollision`. State that several features read stays in the engine until a
  store owns it; moving it earlier creates a second owner.
- Keep in the engine what belongs to the engine: notifications, navigation, saving, and HTML for legacy screens. The
  moved code returns results or throws; the engine wrapper keeps its messages word for word.
- Pure rules go to `src/domain/`. Code that touches IndexedDB, files, the page or the desktop app goes to
  `src/services/`.

### Move it without changing it

1. Generate the module from the engine's exact lines with a throwaway script that renames identifiers only, then run
   Prettier on it. Don't rewrite logic, reorder statements or tidy conditions: an exact copy is what the equivalence
   check below can prove. Rename whole identifiers, never property names: a pattern such as
   `(?<![\w$])(?<![^.]\.)name(?![\w$])` skips `x.name` but still renames `...name`.
2. Keep every user-facing text, every error message and the order of side effects. Error messages often reach the
   user (`'Import failed: ' + e.message`).
3. Where tests need control or Node lacks something, take it as a parameter whose default is the old behavior: timers
   and clocks (`schedule`, `cancel`, `now`), or a browser object such as `FileReader`, passed as a factory. Look
   globals up when the code runs, not when the module loads, so a missing feature fails at the same moment and in the
   same way as before (`(factory ?? indexedDB).open(...)` inside the promise).
4. In the engine, delete the moved lines and import the new name under the old one:
   `import { openMetadataDatabase as metaOpen13 } from '../services/metadataRepository.js'`. When the engine must
   pass its own state, keep a one-line wrapper with the old name and signature, so no engine caller changes.
5. Remove imports the engine no longer uses. Rename nothing else in the engine, and keep stored and shared names
   (see Names). A module may export them as constants, such as `METADATA_DATABASE`, with the same values.

### Prove it behaves the same

- Before committing, write a one-time equivalence script outside the repository. It runs the original lines from the
  base commit (`git show <base>:ARCANA_Desktop_v0.0.16/src/legacy/arcana-engine.js`) and the new wrapper plus module
  side by side, in `node:vm` sandboxes with the same scripted stand-ins.
- Compare everything observable: return values, how each promise settles and its error message, the calls made to
  each stand-in and their order, stored data, notifications, navigation and the IDs handed out.
- Cover combinations, not a few examples: every branch, every order of events (success, error then abort, a timeout),
  and empty, single and many items. Step 3's checks ran from 201 cases (the metadata repository) to 3,600 (the
  combat and clock rules).
- Give each side its own copy of the inputs, because moved code often changes them. Objects that the module creates
  come from Node's realm, not the sandbox's, so `instanceof` and prototype checks differ between sides; compare
  serialized values.
- Plant mistakes in the new code (flip a condition, drop a line, swap two calls) and check that the script reports
  each one. If one slips through, add the case that was missing: in step 3, a missing single-attachment package only
  showed up this way.
- Report every difference in the pull request, with why it's harmless or what the owner must decide. A typical
  harmless one: a `TypeError` message that quotes a different call expression.

### Update the tests

- 14 of the 15 older tests that read the engine source run slices of it in a `node:vm` sandbox, found by the start of
  a line. Give them the moved code through `tests/support/moved-engine-code.mjs`, under the names the engine uses, with
  `Object.assign(scope, await movedEngineCode())`.
- Change their setup only, never their assertions, and list each changed test with the reason in the pull request.
- `Object.assign` replaces any stand-in of the same name. Don't add a name to `moved-engine-code.mjs` that a test
  replaces with its own stand-in.
- If a test stubbed code that now runs inside the moved module, the test now runs the real code. Make its made-up data
  valid; don't stub the module.
- If a test finds an engine line by how it starts and that start changed, update the search.
- Add unit tests for every new module in `tests/unit/`. For IndexedDB, a small hand-written stand-in is enough; don't
  add a package. Add a browser or desktop test when an important path through the moved code has none.

### Finish

- Remove names the engine no longer declares from `scripts/engine-map/features.mjs` (`npm run map:check` lists them),
  run `npm run map:engine` and commit the result. If the engine now reaches something through a new indirection the
  map should still record, teach `scripts/engine-map/analyze.mjs` and add a case to `tests/unit/engine-map.spec.js`.
- Tick the item in `ENGINE_MAP.md` with the new module and names, and update `MIGRATION_STATUS.md`.
- Run every check under "Checks before a pull request", and `npm run test:electron` when storage or desktop code moved.
- In the pull request, give: a table of old and new names, what stays in the engine and why, the equivalence result
  (cases, differences, planted mistakes caught), each test change, and what isn't covered. Storage and data code gets
  a review by a fresh session before it is merged.

## Text, dates and data

- Interface text in professional US English, using official D&D 2024 terms. User-written text in any language and
  script, never translated or restricted.
- Format dates, times and numbers with `Intl` and `regionalLocale()` from `src/composables/regionalLocale.js`. Store
  locale-independent values, such as ISO dates, and keep the user's time zone.
- Report events to the user with `src/composables/notifications.js`: `showToast(message)` shows the toast message and
  adds it to the notification panel; `recordNotification(message)` only adds it to the panel.
- Keep database names, storage keys, stored values and the `.arcana` and `.arcana-session` formats. A new stored
  field or a format change needs the owner's approval, a version and a tested upgrade path. Save plain data, never
  Vue reactive proxies (`toRaw` or `structuredClone` first).
- DM-only content stays private unless the DM explicitly publishes it. The Player Screen receives only an explicit
  list of player-safe fields, never a whole object or store.
- Everything works offline. Bundle fonts, images and scripts; make no network requests. The browser tests fail on any
  request outside the local server.

## Packages

Before adding a package, record why it's needed and which alternatives you considered (the Packages table in
`MIGRATION_STATUS.md`), and pin an exact version. During the migration, don't add a second component library,
Tailwind, Nuxt, a TypeScript conversion, Dexie or another IndexedDB layer, or new validation or translation libraries.
Vue Router comes with the first screen that renders through a route component (step 6), not before. Keep TipTap
for writing; packages are reviewed in step 14.

## Tests

- **Components:** `tests/unit/*.spec.js`, with Vitest and Vue Test Utils in jsdom. Mount Vuetify components with
  `global: { plugins: [createVuetify()] }`, and `attachTo: document.body` when behavior depends on being in the page.
  See `tests/unit/schedule-field.spec.js`.
- **Rules:** plain unit tests for every module in `src/domain/`.
- **Flows:** Playwright tests in `tests/e2e/`, using the helpers in `tests/e2e/arcana.js`. A test fails if the page
  logs an error, opens an unexpected browser dialog or makes a network request.
- **Data:** made-up only. Never real campaign data in tests, fixtures, screenshots or commits.
- Don't weaken, skip or delete a test to make checks pass. If a test must change, explain why in the pull request.
- 15 older tests read the engine source text. Moving or renaming engine code can break them; `engine-map/FEATURES.md`
  lists which tests read which feature, and "How to move engine code" says how to update them.

## Checks before a pull request

```
npm run lint
npm run format:check
npm run check
npm run map:check
npm test
npm run test:unit
npm run build
npm run test:e2e
npm run test:visual
```

The first time on a machine, the browser tests need `npx playwright install --only-shell chromium`.

- `npm run check` doesn't compile Vue templates; `npm run build` does.
- `npm run map:check` fails when the engine, `arcana.css`, a Vue file or a test changed without regenerating the
  engine map. Run `npm run map:engine` and commit the result. CI enforces it only for pull requests into `migration/*`
  branches, but keeping the map current on every branch saves the next migration step from a stale map.
- Lint has a baseline of old findings. If your change removes one, run `npm run lint -- --prune-suppressions`. Never
  use `--suppress-all` to get new code through.
- Prettier checks new files. Files in `.prettierignore` aren't reformatted unless you rewrite them; then format them
  and remove them from the list.
- Run `npm run test:electron` when desktop behavior is affected.
- `npm run test:visual` builds your base branch and your working tree, screenshots the same scenes from both on your
  machine, and compares them. The base is `origin/migration/vue-vuetify` unless you pass `--base <ref>`; fetch it
  first. Screens you didn't mean to change must match. A screen you changed on purpose will differ: say which scenes
  and why in the pull request, and check the report (`npx playwright show-report test-results/visual/report`).
  Once the owner approves the differences, list them in `tests/visual/approved.json` with the full base commit they
  differ from (`git rev-parse origin/migration/vue-vuetify`). Those screenshots are then captured but not compared;
  all others still are. The approval only counts for that exact base, so it stops applying once the base moves.
  CI runs the same comparison on Linux and Windows for pull requests into `migration/*` branches, against the branch
  they target. For a pull request into `main`, run it locally with `--base origin/main`.
- A new screen can't be captured on a base that doesn't have it yet, and the base capture would fail. Add its scene to
  `tests/visual/screens.spec.js` in a follow-up pull request, once the screen is on the base branch.
- Report results exactly: what ran, what passed, what you didn't run. A Linux run doesn't verify Windows.

## Pull requests

- Keep each pull request to one feature or one slice, and keep the app working after it.
- Describe the user-visible change, what you checked, and any engine change, new package or stored-data change.
- If you find a bug outside your change, report it. Don't fix it silently.

## Stop and ask the owner when

- your feature needs engine-owned data and no channel exists;
- the change touches a screen the engine still renders;
- you'd change stored data, add a package, or send anything new to the Player Screen;
- documents, code and tests disagree.
