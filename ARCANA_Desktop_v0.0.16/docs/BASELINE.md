# How the app behaves before the migration

Recorded in step 0 against the app code of commit `1a49ce3`, on November 30, 2026. This describes what the app does, not
what it should do. A migration step that changes any of it needs approval first.

Behavior listed with a test is checked automatically. Browser tests are in `tests/e2e/`, desktop tests in
`tests/electron/`.

## Known limitations

### A restored campaign refuses its earlier session reports

After a backup is imported, the campaign and its sessions get new IDs, but each stored session report keeps the old
`campaignId` and `sessionId`. "Import Previous Session" then answers "Invalid or different Campaign report." for:

- a report exported from the restored campaign, for a session played before the backup;
- by the same check, any `.arcana-session` file exported before the backup was restored.

Seen with the samples from Hotfix 7, `aa42808` and `1a49ce3`. Whether this is intended is not known. It hasn't been
changed. Test: `session-package.spec.js`, "current behavior: a restored campaign refuses its own earlier session
report" (checked with the `1a49ce3` sample).

No other failure was found in the flows listed here. All 101 older tests passed.

## Main menu and campaigns

| Behavior                                                                                                      | Test                |
|---------------------------------------------------------------------------------------------------------------|---------------------|
| A new profile has one example campaign, Crimson House, with three sessions                                    | `startup`           |
| A new campaign without a title isn't created; the dialog stays open, and no message was seen                  | `campaigns`         |
| A campaign whose Session Zero was never started opens on a welcome screen; a started one opens in the wizard  | `campaigns`, `preparation` |
| New sessions are disabled until Session Zero is complete                                                      | `campaigns`         |
| Deleting a campaign asks for confirmation                                                                     | `campaigns`         |

## Preparation

| Behavior                                                                                          | Test           |
|---------------------------------------------------------------------------------------------------|----------------|
| Session Zero shows eight steps; their internal numbers are 0, 3, 4, 5, 7, 8, 9 and 10             | `preparation`  |
| A new session prepared from scratch has twelve steps and is listed as a draft                     | `preparation`  |
| Fields and Writing Studio text, including Greek and emoji, survive a reload                       | `preparation`  |
| Party Connections starts with the three empty characters; entities and relationships are saved     | `connections`  |
| An entity without a name isn't saved, and no message was seen                                     | `connections`  |
| A relationship can't be saved without a name; removing one asks for a second confirmation         | `connections`  |

## Live session

| Behavior                                                                                              | Test            |
|-------------------------------------------------------------------------------------------------------|-----------------|
| A break stops active time. Time between Save & Exit and Resume isn't counted                          | `live-session`  |
| All 14 live sections open                                                                             | `live-session`  |
| Prepared resources are listed as closed cards                                                         | `live-play`     |
| NPC status, quest progress, rewards, secrets and in-world time are logged in the journal and saved    | `live-play`     |
| Combat tracks initiative, turn and round; temporary hit points absorb damage first                    | `live-play`     |
| Hit points, conditions and the current turn survive a reload                                          | `live-play`     |
| Reopening a finished session asks with a browser dialog and keeps the earlier report in Run history   | `live-play`     |
| A Digital session opens a Player Screen showing only its Fullscreen button; Traditional opens none    | `player-screen` |

## Saving

| Behavior                                                                                            | Test                |
|-----------------------------------------------------------------------------------------------------|---------------------|
| Campaign data is one JSON string: database `arcana.dm.metadata.v001`, key `arcana.dm.prototype.v002` | all reload tests    |
| Attachments are blobs in database `arcana.dm.assets.v002`, store `files`                            | `backups`           |
| The page warns before unloading while changes are unsaved                                           | seen, not asserted  |
| On desktop, closing waits for the renderer to confirm the last save                                 | `electron/launch`   |

## Campaign backups (`.arcana`)

| Behavior                                                                                                    | Test              |
|-------------------------------------------------------------------------------------------------------------|-------------------|
| Backups from Hotfix 7, `aa42808` and `1a49ce3` import, survive a reload, export again and re-import          | `backups`         |
| Import gives the campaign, sessions and attachments new IDs; attachment bytes and other values are unchanged | `backups`         |
| A world map keeps its first ID as `mapId`; attachment `revisionId` values also keep the first ID             | `backups`         |
| A second campaign with the same name is named "(Imported)"                                                   | `backups`         |
| A backup without checksums imports and is reported as a legacy backup                                        | `backups`         |
| A changed or missing attachment, wrong format or version, cut-off file or unsafe key is refused; nothing is stored | `backups`   |
| On desktop, export goes through the native save dialog and reports the saved file name                       | `electron/backup` |

## Session packages (`.arcana-session`)

| Behavior                                                                                              | Test              |
|-------------------------------------------------------------------------------------------------------|-------------------|
| A finished session exports as format `ARCANA-SESSION`, version 1                                      | `session-package` |
| A report for a new session number of the same campaign imports as a completed session and is saved    | `session-package` |
| A report for another campaign, over recorded gameplay, or with malformed entries is refused           | `session-package` |

The import test readdresses each sample report to the restored campaign, because of the limitation above.

## Desktop app

| Behavior                                                                                       | Test              |
|------------------------------------------------------------------------------------------------|-------------------|
| The app loads from `arcana://app/index.html`; the page has no `require`                        | `electron/launch` |
| The page reaches the desktop only through the nine `window.arcanaDesktop` members listed there | `electron/launch` |

## Review of the `big-bang` test scripts

The scripts in `tests/e2e/` on `big-bang-migration-BOOOM` (`61ccffe`) were run against this app on November 30, 2026.
The branch wasn't merged and its documents weren't used.

| Script                  | Result on this app                                    | Reused as                                              |
|-------------------------|-------------------------------------------------------|--------------------------------------------------------|
| `cdp.mjs`               | Worked as the client for the others                   | Not copied; Playwright replaces it                     |
| `seed.mjs`              | Worked                                                | Seed data and approach in `tests/e2e/populated.js`     |
| `campaign-dialogs.mjs`  | 9 steps ran, no console errors                        | Already covered by `campaigns.spec.js`                 |
| `live-interactions.mjs` | 75 steps ran, no console errors                       | Main flows in `live-play.spec.js`, with assertions     |
| `session-history.mjs`   | 8 steps ran, no console errors                        | `live-play.spec.js`                                    |
| `live-screen.mjs`       | Captured all 14 sections; differs from its saved files | Section walk in `live-session.spec.js`                |
| `party-connections.mjs` | Failed: expects that branch's Vue graph               | Rewritten against this app as `connections.spec.js`    |

The saved comparison files weren't copied. They come from an older version: the differences seen included help markers
and time text.

Not ported from `live-interactions.mjs`: rules search and pinning, scene views, hit point dragging and keys, movement and
rest dialogs, adding and removing combatants, and combat pause.

## Not covered

- Attachment handling beyond backups, character sheet PDF field reading, Writing Studio imports and exports.
- Report PDF and Word exports, individual player reports.
- Maps, fog, tokens and ruler; audio playback; content presented on the Player Screen.
- Screenshots as a stored record. Since step 2, `npm run test:visual` compares a branch with its base on the same
  machine (`tests/visual/`), but no reference images are kept.
- Backups from real use, which may hold shapes that the made-up samples don't. None with real data should be added here.
- Windows installer and portable builds, upgrade over an installed version.
