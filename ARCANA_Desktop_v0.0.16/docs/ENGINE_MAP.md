# Engine migration checklist

The migration checklist for plan steps 2 to 11 ([VUE_MIGRATION_PLAN.md](VUE_MIGRATION_PLAN.md)). It names, per
feature, what a slice must preserve or decide before it moves code out of `src/legacy/arcana-engine.js`.

Facts here come from the engine map at `1a49ce3` (app code unchanged since). The full lists are generated:

- [engine-map/FEATURES.md](engine-map/FEATURES.md): per feature, every binding, entry point, dependency, override
  chain, shared state, Vue dependent and test.
- [engine-map/README.md](engine-map/README.md): what each field means and the limits of the analysis.
- `scripts/engine-map/features.mjs`: the hand-written rules that assign engine code to features. **Review these
  first**; everything feature-related is derived from them.

## How to use it

Before each slice:

- [ ] Check what changed on `main` and on the integration branch. Run `npm run map:check`; if it fails, run
      `npm run map:engine` and read the diff of `docs/engine-map/`.
- [ ] Read the feature's section here and in `engine-map/FEATURES.md`.
- [ ] For each override chain, read every version (offsets are in `engine-analysis.json`) and write down the behavior
      the last version produces. The behavior is the whole chain, not the first declaration.
- [ ] Before dropping an "unreachable" version, confirm boot code doesn't call it before its override runs.
- [ ] List the Vue files that still send events to engine handlers (`vueDependents`). They move with the slice.
- [ ] List the tests that read the engine source for this feature. Moving code breaks them; update them in the same
      pull request and say why.

After each slice: tick the items, run `npm run map:engine`, and note here what moved and what is left.

## How code was assigned

714 top-level bindings: 476 assigned by name, 141 by name pattern, 74 as aliases of an assigned function, and 23 by
the code that uses them. 19 are used by several features and are listed as shared. None is unused.

- Names were assigned by reading what the code does, not only by its patch-layer suffix. Some calls are judgment, for
  example character sheet import (`*25`) under preparation and audio presets (`presets5`, `presetHTML18`) under live.
- A binding used by several features is shared, not forced into one.
- Boot-time handlers whose code reaches several features are listed separately below. They have to be split.

## Cross-cutting items

These affect several steps. Most belong in step 2 (foundation) or must be tracked until step 11.

### The render chain and the Vue block

- [ ] `render` has 10 versions (lines 187 to 2460), numbered from 0. Each wraps the one before. Version 1 adds the
      main screen, 2 the search button, 3 focus mode and table wrapping, 4 the smart dropdowns, 5 Writing Studio
      links, 6 the launch, live and report routes, 7 saves and restores scroll and layout (`saveView19`,
      `renderDepth19`), 8 disposes the clock outside live play, 9 turns the preparation navigation into a Vue island.
- [x] `go` had 3 versions. Since step 5, pull request 2 it has one, which calls the ui store's `go`; the live play and
      audio layers became navigation hooks (see step 5).
- [ ] 14 statements run only inside `if (vueUI) { ... }` at lines 2449 to 2463: the Vue layers for the turn tracker,
      turn resources, spells, audio player, map tools, preparation and live navigation, then `vueUI.start(...)`.
      `tracker21`, `economyHTML23`, `castingHTML23`, `spellCards23`, `mountMini17` and `syncMini17` replace the
      version before them; `render`, `liveScreen13` and `syncMapControls18` wrap it.

### Boot-time handlers to split

35 handlers registered at boot reach more than one feature. The largest:

| Line | Event | Features | Notes |
|---|---|---|---|
| 190 | click | library, preparation, shell, storage | Main menu and wizard buttons: `data-action`, `data-open-c`, `data-open-s`, `data-delete-c`, `data-step` |
| 720 | change | preparation, resources, shell, storage | Session Zero fields, character sheets, attachments, import: `data-attach`, `data-p`, `data-check`, `data-refresh` |
| 721 | click | preparation, resources, shell, storage | Wizard rows, attachments, export and import, reports, graph view: 17 attributes, including `data-action` and `data-viewasset` |
| 1043 | click | 5 features | Session preparation: new session, enemies, map, story graph, resource picker (`data-create4`, `data-map4`, `data-r-*` and others) |
| 1097 | click | 5 features | Session plan continuity, treasure containers, audio presets, history, sheets (`data-draft5`, `data-preset5` and others) |
| 2062 | click | 6 features | Launch, live navigation, end of session: `data-launch13`, `data-resume13`, `data-report13`, `data-l13`, `data-section13` |
| 2068 | pagehide | live, maps, shell, storage | Saves live play when the page closes |
| 2221 | click (capture) | live, shell | Every `data-tool18` button goes to `action18` |
| 2222 | change | combat, live, resources, shell | Live tool fields (`data-init18`, `data-pc18`, `data-know18` and others) |
| 2463 | `vueUI.start` | 5 features | The Vue-to-engine action list, below |
| 2466 | `onPrepareClose` | live, maps, shell, storage | Desktop close waits for the last save |

The full list is in `engine-map/FEATURES.md`.

- [ ] `vueUI.start` handles 19 actions from Vue islands: `relationshipPortrait`, `campaignNarrativeContext`,
      `editRelationship`, `storyRecord`, `reportStudioSnapshot`, `individualReportSnapshots`,
      `packageIndividualReports`, `downloadSessionZeroDocx`, `storeWritingImage`, `loadWritingImage`,
      `downloadWritingDocx`, `saveWritingDocument`, `linkWritingSelection`, `contentBoundary`, `reuseMemberArtwork`,
      `campaignCover`, `schedule`, `toggleWeekday`, `advancement`. Each becomes a store action or service call in its
      feature's slice; the list shrinks to empty by step 11.

### Vue files that still depend on the engine

34 data attributes are written by Vue files and handled by engine code. Those files aren't migrated yet. The main
ones:

- [ ] `data-action`: `CampaignHome`, `CampaignSessions`, `SessionZeroWelcome`, `WritingWizard`, `RelationshipEditor`,
      `SessionZeroReportPreview`, `Spellbook`. `CampaignLibrary` no longer sends one (step 4, pull request 4); the
      library's other screens keep it only for navigation ("Open Campaign", "Campaigns"), "Import Campaign" and
      "Begin Session Zero" (see step 4 below).
- [ ] `data-tool18`, `data-ref18`: `TurnTracker`, `TurnResources`, `SpellResources`, `Spellbook`, `MapToolButtons`
      (through `action18`). `data-value18` and `data-combat18` in the three resource components.
- [x] `data-open-c`, `data-open-s`, `data-launch13`, `data-resume13`, `data-report13` from `CampaignHome`,
      `CampaignLibrary` and `CampaignSessions` (step 4, pull requests 4 and 5): these buttons call store actions, and no
      engine click handler reads the attributes from them any more. `data-launch13`, `data-resume13` and
      `data-report13` left the screens; `data-open-c` and `data-open-s` stay for the DM Guide's help text and the focus
      move after opening (shell, step 5).
- [ ] `data-reporttool18`: `CampaignSessions` ("Import Previous Session") and `SessionReport`. It moves with the
      report (step 7).
- [ ] `data-l13`, `data-profile13`, `data-section13`: `SessionChronometer`, `GameLaunch`, `SessionReport`,
      `LiveNavigation`.
- [ ] `data-attach`, `data-p`: `MemberCharacterSheet`.
- [ ] `data-suppress-help`, `data-vue-tooltip`: `AdvancementField`, `ScheduleField`, `WeekdayField`, `WritingWizard`,
      `ArcanaTooltip` (help system).

### Shared helpers and state

- [ ] 19 shared helpers: `$`, `app`, `modal`, `esc`, `uid`, `clone`, `campaign`, `session`, `zero`, `data`, `get`,
      `put`, `array`, `members`, `step`, `defaultsFor`, `cname`, `nameFor`, `btn18`. Data accessors (`campaign`,
      `session`, `zero`, `data`, `get`, `put`, `members`) belong in the adapter and then the stores (steps 2 to 4).
      Pure ones (`esc`, `clone`) can move to `src/domain` or utilities early; `uid` uses a browser global.
- [x] `uid` moved to `src/services/ids.js` (`createId`) and `zero` to `src/domain/campaign.js` (`sessionZeroOf`) in
      step 4, pull request 1, with the library's `ready` (`isCampaignReady`); the engine imports them under their old
      names. 17 shared helpers remain in the engine.
- [ ] State used by several features: `modal` (one dialog element for all eight features), `app`, `step`. Each
      feature's own state (`*13` live variables, `*15` presentation, `*18`/`*19` map runtime) is listed per feature.
      One owner per kind of data: decide the owner before moving the writers.

### Tests that read the engine source

15 test files (`tests/*.test.cjs`) read the engine. Two search by the start of a line:

- [x] `engine-regression.test.cjs` loaded `sorted18`, `nextCombat21`, `resetTurn23`, `advanceTurn24`, `damageCalc23`
      (combat), `mergePools25`, `mergeSheet25` (preparation) and `clockTick13`, `timeView13`, `mode13` (live) by
      their first line. Step 3 moved all but `mode13` to `src/domain/`; the test now imports them and still loads
      `mode13` from the engine.
- [ ] `attachment-workflows.test.cjs` also searches by line start.
- [ ] The other 13 match text in the engine. Per-feature lists are in `engine-map/FEATURES.md`; they are found by
      name and can include false matches.

### Lines that can no longer run

- [ ] 21 functions have versions that no other code reaches after boot. Most are in maps and combat. Don't port
      them, but confirm each is dead (not called during boot before its override) and remove it with its feature.

## Step 3: storage

41 own bindings, 30 called from other features. No override chains.

- [x] IndexedDB access: `metaOpen13`, `metaRead13`, `metaWrite13` moved to `src/services/metadataRepository.js`
      (`openMetadataDatabase`, `readMetadata`, `writeMetadata`) in step 3. The engine wrappers `metaRead13` and
      `metaWrite13` were removed in step 4, pull request 2 (see the next item).
- [x] Writers and state (step 4, pull request 2): the storage store (`src/stores/storage.js`) owns the saved database
      and the state (`database`, `available`, `conflict`, `recoveryText`, `savedText`, `errorMessage` for the engine's
      `db`, `storageOK`, `conflict9`, `recovery8`, `savedRaw9`, `storageError13`), the boot lines that load it and decide
      recovery mode, and the save queue. It reaches IndexedDB and the old `localStorage` data only through
      `src/services/campaignRepository.js` (which holds the connection, `metaDB13`, and replaces `metaRead13` and
      `metaWrite13`). The engine gets the store from `src/legacy/adapter.js`; `db` is a second name for the store's
      object, assigned once at boot; `save()` stays an engine wrapper that also bumps `completionRevision`
      (preparation code bumps it too, so it stays in the engine). 33 reads of `storageOK` and `conflict9` in other
      features' code now read `storage.available` and `storage.conflict`.
      `exportCampaign` and `setCampaign` (library) call `localStorage.setItem`. Keep database names, keys and the
      single JSON string format.
- [x] Protections kept (step 4, pull request 2): conflicting windows (`conflict`, `savedText`), refusing writes while
      the database is closed or in recovery mode, recovery mode itself, and the old `localStorage` data loading.
      `tests/e2e/storage-protection.spec.js` covers conflicting windows, recovery mode and the old `localStorage` data
      in a browser. Writes refused while the database is closed are covered only by the unit tests
      (`tests/unit/storage-store.spec.js`).
- [x] Attachment storage: `assetDB` and `openAssets` moved to `src/services/attachmentRepository.js`
      (`openAttachmentDatabase`), with the transactions of `assetOp` and of the batch write in `importCampaign`
      (`attachmentOperation`, `storeAttachments`); `assetOp` stays as an engine wrapper (step 3, pull request 4).
      Database `arcana.dm.assets.v002` and store `files` are unchanged.
- [x] Backup and package code: the body of `pack` and the package part of `importCampaign` (validation, checksums,
      new IDs, reference updates, the imported name) moved to `src/services/campaignBackup.js`
      (`createCampaignPackage`, `readCampaignPackage`, `importedCampaignName`); `downloadBlob` to
      `src/services/fileDownload.js` (`downloadFile`). `pack`, `importCampaign`, `exportCampaign` and `saveSnapshot`
      stay as engine wrappers: they hold the engine's state, notifications and navigation (step 3, pull request 4).
- [x] Validators `validPackage8`, `assetRefs8`, `validCampaign9`, `validDatabase9`, `validateAssets9`, `safeTree9`,
      `object9`, `id9`, `base64Size9` moved to `src/domain/backupValidation.js`, and `digestAssets9`, `verifyDigests9`
      to `src/services/backupIntegrity.js` (step 3, pull request 2). `merge8`, `closure8`, `pending9` and `rank8` are
      preparation, resource and search helpers and stay for their features' steps. (`rank8` moved to
      `src/domain/campaignSearch.js` in step 5, pull request 4.)
- [x] Desktop: every call goes through `src/services/desktop.js` (step 3, pull request 4), in the engine
      (`saveCampaignBackup`, and `persistenceDiagnostics` and `onPrepareClose` at boot) and in Vue (`WritingStudio`,
      `SessionZeroReportPreview`, `WritingWizard`, `regionalLocale`). The engine map records calls through it.
- [ ] Known limitation to keep or change knowingly: a restored campaign refuses its earlier session reports
      (`BASELINE.md`).

## Step 4: library, home and sessions

15 own bindings at `1a49ce3`; 14 after `ready` moved to `src/domain/campaign.js` (`isCampaignReady`, step 4, pull
request 1); 12 after `cid` and the `setCampaign` layers moved to the campaigns store (step 4, pull request 3); 10 after
`setCampaign` and `newCampaign` left the engine (step 4, pull request 4); still 10 after pull request 5, which removed
handler branches, not bindings.

- [x] Campaign state and actions (step 4, pull request 3): the campaigns store (`src/stores/campaigns.js`) owns the open
      campaign (`currentId`, the engine's `cid`) and the last opened one (`recentId`, `ui10.recent`, key
      `arcana.ui10.recent` unchanged, read and written through `src/services/recentCampaign.js`). `open` holds the
      campaign part of `setCampaign` and its three layers: the recent-campaign layer, and the preparation and story graph
      resets, which became one engine hook (`campaigns.setOpenHook`) called in the same order. `create` holds the record
      `newCampaign` built (`createCampaignRecord` in `src/domain/campaign.js`); `remove` holds the delete dialog's
      filter. The engine keeps the dialogs, `save()`, `sid`, `step` and the routes. The sessions store
      (`src/stores/sessions.js`) has getters for the open campaign's sessions and calls `newSession` and `openSession`
      through entry points the engine registers on the adapter (`connectEngine`).
- [x] Home, Library and Session Zero's welcome (step 4, pull request 4): the screens moved to `src/features/library/`
      and read the campaigns store (`libraryList`, `homeRecent`, `list`, `current`; the summaries are
      `summarizeForLibrary` and `summarizeForHome` in `src/domain/campaign.js`), not props. Opening, creating and
      deleting a campaign are store actions (`open`, `create`, `remove`), which finish through three engine entry
      points: `showCampaign` (what `setCampaign` did after the store part: pick the session and the screen),
      `showNewCampaign` (set the session, save, show the welcome) and `saveAndRender`. The New Campaign and Delete
      dialogs are Vuetify (`NewCampaignDialog.vue`, `DeleteCampaignDialog.vue`), with the same text. Removed from the
      engine: `setCampaign`, `newCampaign`, the delete dialog, and the `data-open-c`, `data-delete-c` and
      `newCampaign` branches of the main click handler.
- [x] Sessions screen (step 4, pull request 5): `CampaignSessions` moved to `src/features/library/` and reads the
      campaigns and sessions stores (`current`, `isReady`, `listSummaries`, built by `summarizeForSessionList` in
      `src/domain/campaign.js`), not props. Its buttons call sessions store actions: `open` and `create` (as before
      through `openSession` and `newSession`), `returnToDraft` (moved from the preparation handler: a planned session
      goes back to Draft, then `saveAndRender`), and `start`, `resume` and `showReport`, which reach live play and the
      report through the entry points `startSession` (`beginLaunch13`), `resumeSession` (`resume13`) and `showReport`.
      Removed from the engine: the `openS` branch and the `newSession` case of the main click handler, the `draft5`
      branch of the preparation handler, and the `resume13` branch of the live handler. `SessionLifecycleActions` gets a
      fresh object each time (the summary's `lifecycle`), not the stored record.
- [ ] `newSession` has 3 versions; versions 0 and 1 are replaced and unreachable. `openSession` has 4; version 0 is
      unreachable. Kept in step 4, as approved: the session-creation dialog and `openSession`'s preparation and live
      layers stay in the engine, and the sessions store calls them through the entry points `newSession` and
      `openSession`. Confirm the dead versions and remove them when preparation moves (step 6).
- [ ] `data-open-c` stays on the open buttons although no click handler reads it any more: the DM Guide's help text
      (`help6Actions.openC`, line 1208) and the focus move after opening (line 1495) still key on it. The same holds
      for `data-open-s` (`help6Actions.openS`, line 1209, and line 1495) and `data-draft5` (`help6Actions.draft5`,
      line 1220) on the sessions screen. Both are shell code (step 5).
- [ ] Still on the engine's attributes until their features move: "Open Campaign" and the welcome's and the sessions
      screen's "Campaigns" (`data-action`, navigation, step 5), "Import Campaign" (backups), "Begin Session Zero"
      (preparation, step 6), the sessions screen's "Export .arcana" (`data-export`, also on the preparation screens) and
      "Import Previous Session" (`data-reporttool18`, the report).
- [ ] The live handler (line 1981) keeps `launch13` and `report13`: the engine's own workspace screen still has those
      buttons. They go when that screen moves (step 6 or 8).
- [x] Uses `screens.show` for its Vue screens. The library's four screens take no props: Home, Library and the welcome
      since step 4, pull request 4, the sessions screen since pull request 5. The engine's routes still call
      `screens.show` until the screens render through Vue Router (from step 6; see step 5). Opening a campaign
      writes to `localStorage` through the campaigns store (since step 4, pull request 3).
- [x] Step 4 closed (pull request 6): the screenshot scenes cover the New Campaign dialog with its blank-title message
      and the Delete Campaign dialog; the feature guide's "Stores and the adapter" explains the pattern for later
      slices. Map regenerated, no change.

What is left of the library in the engine after step 4 (10 bindings):

- `campaigns`: the engine's name for the campaigns store (`campaignsForEngine()`), not campaign data.
- `sid`: the current session. Like `step`, it stays in the engine: most of its writers are in preparation and live
  play. (`route` moved to the ui store in step 5, pull request 2.)
- `mainScreen`, `campaignScreen`, `sessionScreen`, `welcomeScreen`: one-line route functions that call `screens.show`
  (`sessionScreen` also resets preparation's `returnPrep4`). They go when screens render through Vue Router (from
  step 6).
- `newSession`, `openSession` and its layers `openSession7` (a completed session's read-only dialog) and
  `previousOpenSession13` (resuming live play): preparation and live behavior, reached through entry points (above).
- The entry points themselves (`connectEngine`, line 120) and the open hook (`campaigns.setOpenHook`, line 777) stay
  until the features they call into move.

## Step 5: shell

92 own bindings at `1a49ce3`: rendering, navigation, help (`help6*`), guide (`guide7`, `guideMode9`), search
(`search7`), smart dropdowns (`smart11*`, `meaning11`), focus mode (`ui10`), view memory (`*19`), islands (`island26`).
90 after pull request 1 (`help6On`, `guideMode9` and `ui10` out; `ui`, the engine's name for the ui store, in).
88 after pull request 2 (`route` and `previousGo13` out). The audio layer's `baseGo16`, which the map assigns to live
play, went too (105 to 104 there).
84 after pull request 3 (`help6Toggle`, `searchButton7`, `guideSelect9`, `toastTimer` and the recovery button
(`btn`) out; `openRecovery8` in).
86 after pull request 4 (the `search10` layer's alias out; `linkFromSearch7`, `searchClosed7` and `openFromSearch7`
in). `rank8`, which the map had under storage, is out too (15 to 14 there).

- [x] Display preferences (step 5, pull request 1): the ui store (`src/stores/ui.js`) owns whether the DM Guide is on
      (`guideOn`, the engine's `help6On`), its detail level (`guideMode`, `guideMode9`) and the focus mode of the writing
      wizards, Session Zero's and session preparation's (`focusMode`, `ui10.focus`). The storage keys `arcana.help6` and `arcana.guideMode9` and their values are
      unchanged, read and written through `src/services/uiPreferences.js`. The engine gets the store from the adapter
      (`uiForEngine`), loads each preference at the boot line where it read it before (`ui.loadGuide`,
      `ui.loadGuideMode`), calls the actions from its own handlers (the DM Guide toggle, the guide mode select,
      `setWritingFocus`), and reads the state under the store's names (12 reads of `ui.guideOn`, 5 of `ui.guideMode`,
      3 of `ui.focusMode`). The engine still builds the controls and updates the page: the toggle's label, the body's
      `help6-off` and `focus10` classes and `data-guide-mode9`. The controls move to Vue in pull request 3.
- [x] Route and navigation (step 5, pull request 2): the ui store owns the route (`route`, the engine's `route`) and
      navigation (`go`). The engine's `go` (line 73) is one line, `ui.go(r)`. The store's `go` runs the navigation
      hooks, newest first, while `route` still holds the current screen, then sets the route, then calls the entry
      point `showRoute` (`render()` and scroll to the top, line 120), all before it returns, as the engine's chain did.
      The two layers that wrapped `go` are hooks registered at the same boot lines: live play (line 1979: leaving live
      play before it finishes suspends it, marks the session Paused, saves, and closes the Player Screen) and audio
      (line 2041: going anywhere but live play stops the audio playing and closes the audio dialog). The boot line
      that set the first route (line 622) calls `ui.setRoute('main')`. 71 reads use `ui.route`. Vue Router is not
      added yet: its navigation finishes later, and it would hold only a name until a screen renders through it
      (owner's decision, December 2, 2026; see `MIGRATION_STATUS.md`).
- [x] Header, footer, toast and notifications (step 5, pull request 3): the header's controls are Vue
      (`ArcanaHeader.vue`, `DmGuideControls.vue`), the footer, toast message (`ArcanaToast.vue`) and notification panel
      use Vuetify. The engine no longer creates the DM Guide toggle, the guide level select, the search button or the
      recovery button, nor sets the main menu button's text and click. It asks the ui store to show them
      (`ui.showControls` at line 1306, `ui.setSearchAvailable` from the render layers, `ui.setRecoveryAvailable` at line
      1469), and registers the entry points `openMainMenu`, `openSearch`, `openRecovery`, `showGuide` and
      `showGuideMode` (line 120). The recovery dialog is now the function `openRecovery8`. `toast(t)` calls
      `showToast`. Still the engine's: the save status text (`#saveStatus`), the body's guide classes and attribute, the
      help itself and the Ctrl+K shortcut.
- [x] Campaign search (step 5, pull request 4): the dialog is `CampaignSearchDialog.vue`, shown by `DialogHost.vue`;
      the ranking is `src/domain/campaignSearch.js` (`rank8`). Still the engine's: `search7` (line 1357), which collects
      the rows and opens the dialog; the Ctrl+K shortcut; and `linkFromSearch7`, `searchClosed7` and `openFromSearch7`
      (line 1497), which link, redraw preparation and open the resource editor. They move with preparation and
      resources (steps 6 and 7). `search7` no longer has a second layer.
- [ ] `AdvancementField` (preparation island) reads the guide state from the body's `help6-off` class and
      `data-guide-mode9`, not from the store. It can read the ui store when preparation moves (step 6).

- [ ] `render` chain (above). Vue Router comes with the first screen that renders through a route component (step 6).
- [ ] `data-action` is handled in shell code as well as in the main click handler (line 130).
- [ ] Help and tooltips: `data-suppress-help` and `data-vue-tooltip` from five Vue components.
- [x] Notifications and the toast message are outside the engine (`src/composables/notifications.js`).

## Step 6: Session Zero and preparation

The largest feature: 211 own bindings, 26 `innerHTML` writes, 11 dialogs, 637 HTML tags, 11 islands, 40 names
imported from new modules.

- [ ] `wizardScreen` has 9 versions, `finalize` 4, `zeroBody` 3, `continuity4` 3, `snapshot5` 3. `review4`'s
      version 0 is replaced and unreachable.
- [ ] Islands it creates: `advancement`, `attachmentProgress`, `boundaries`, `characterdetails`, `cover`,
      `membersheet`, `relationshipEditor`, `relationshipPortrait`, `schedule`, `storyRecord`, `weekdays`.
- [ ] Relationship graph (`nx*`) and story graph (`graph4`) keep their own camera and gesture state.
- [ ] `MemberCharacterSheet` sends `data-attach` and `data-p`.
- [ ] Tests: `workspace-planning`, `game-revelation-integration`, `character-status` and others match its code.

## Step 7: resources, writing and reports

87 own bindings: the resource library (`*4`), import (`importFiles`, `reviewImport11`), templates, Writing Studio
(`studio11`, `editor*11`), attachment preview (`*12`), reports, Word export (`exportWord18`).

- [ ] `importFiles` version 0 is replaced and unreachable.
- [ ] Islands: `attachmentProgress`, `reportPreview`, `writingStudio`. Writing actions arrive through `vueUI.start`.
- [ ] `data-reporttool18` from `CampaignSessions` and `SessionReport`.
- [ ] Private content: reports are marked DM only (`reportLines18`). Keep them out of anything players see.

## Step 8: audio and live session

107 own bindings: launch (`launchScreen13`), clock (`clockTick13`, `clockUI13`), scenes, journal, live tools
(`state18`, `tools18`, `action18`, `undo18`), audio (`*16`, `*17`), end of session (`finish13`, `*14`).

- [ ] `liveScreen13` has 9 versions; the last runs only inside the Vue block. `action18` has 7 and dispatches every
      `data-tool18` button. `assetButtons13` and `content13` have 3.
- [ ] `finish13` version 0 is unreachable. `mountMini17` and `syncMini17` are replaced inside the Vue block.
- [ ] The live screen hosts combat and maps: its code uses 25 combat and 27 map bindings.
- [ ] Clock: `vueClock.mount`, `update` and `dispose`. `data-l13` from `SessionChronometer`, `GameLaunch`,
      `SessionReport`; `data-section13` from `LiveNavigation`.
- [ ] Page close (line 2067) saves live play.

## Step 9: combat

46 own bindings, 17 pure.

- [ ] `hpHTML18` has 3 versions. `healthChange18` and `combatHTML18` are replaced once; version 0 is unreachable.
- [ ] `tracker21`, `economyHTML23`, `castingHTML23` and `spellCards23` are replaced inside the Vue block by the
      `tracker`, `economy`, `magic` and `spellbook` islands.
- [ ] Buttons go through `data-tool18` → `action18` (live). `data-combat18` from `SpellResources`, `Spellbook`,
      `TurnResources`.
- [x] Rules already loaded by `engine-regression.test.cjs`: `sorted18`, `nextCombat21`, `resetTurn23`,
      `advanceTurn24`, `damageCalc23`. Moved to `src/domain/combat.js` in step 3 (`sortByInitiative`,
      `findNextCombatant`, `resetTurnEconomy`, `advanceTurn`, `applyHitPointChange`); the engine imports them.

## Step 10: maps and Player Screen

96 own bindings, 25 of them its own state (map runtime, fog, ruler, presentation).

- [ ] The Player Screen is a blank popup (`window.open('')`) that the DM window writes into: `openPlayer13` writes
      the page and `#playerStage15`; `present15` puts a handout in it (image, PDF or text); `presentMap18` adds a
      canvas that `redrawPublicMap18` draws.
- [ ] The public map is drawn by the same `renderMap18` as the DM map, with `pub = true` deciding what players see
      (fog mask, grid). It receives the whole map state. Step 10 must replace this with an explicit list of public
      data.
- [ ] Replaced and unreachable versions: `renderMap18` 0; `redrawPublicMap18` 0 and 1; `presentMap18` 1;
      `mapInfo18` 1; `wireMap18`, `addToken18`, `fogStatus19`, `settings19` 0.
- [ ] `mountMap18` and `syncMapControls18` have 4 versions; the last of `syncMapControls18` feeds the `maptools`
      island (`MapToolButtons`).
- [ ] `data-tool18`, `data-ref18`, `data-value18` are shared with the combat components.

## Open questions

- Are the feature rules in `scripts/engine-map/features.mjs` right? The judgment calls are listed under "How code was
  assigned".
- Step 2 joins the Vue mounts into one app. The `if (vueUI)` block and `vueUI.start` are its main engine touch
  points; should step 2 also move the 19 actions behind the adapter, or leave them for each feature slice?
