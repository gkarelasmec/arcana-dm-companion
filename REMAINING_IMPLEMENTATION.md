# Remaining implementation

This is an active closure checklist, not an implementation exit report. Source paths are relative to ARCANA_Desktop_v0.0.16. Engine means src/legacy/arcana-engine.js. Tests named below describe required evidence, including where existing fixture suites can be extended. Complete a row only when its stated closure condition is met.

## Functional checklist

| ID | QA | Missing behavior and source | Dependency and implementation | Required regression and closure |
| --- | --- | --- | --- | --- |
| F01 (complete) | 003/008/011/012 | Per-file stages and final results are inconsistent across Engine, WorldMapAttachment.vue, MemberCharacterSheet.vue and resource/document/sheet dialogs. | Reuse confirmed metadata writes and expose queued, preparing, failed and saved states. Distinguish canceled, readable PDF without extractable fields, and unsupported data. Preserve the original attachment if replacement fails. | Mixed file batch, cancel, read failure, metadata failure and replacing a linked asset. Close when every active upload entry point shows accurate per-file results. |
| F02 (complete) | 002/011 | attachmentOptimization.js optimizes JPEG for selected fields. Eligible static PNG/WebP and equivalent resource upload paths do not consistently share that policy. | Detect or retain animation-capable formats conservatively; retain map originals and record actual stored MIME, filename and size. Reuse existing encoders, asset store and QA-012 feedback. | Static image, transparent token, animation, detailed map and failed codec fixtures. Close when supported paths honor the same documented policy without changing independent references. |
| F03 (complete) | 017/018 | World manuscript, location lore and applicable journal/briefing fields use legacy editors or previews in Engine and CampaignLocations.vue. | Use existing Writing Studio bridge, existing text keys and rich-document recovery. Maintain publication for approved briefing fields separately. Remove corresponding duplicate preview only after replacement. | Unicode Markdown and rich document reopening, attachment reuse and unauthorized report sentinel. Close when these active narrative editors can round-trip without loss. |
| F04 (complete) | 017/037 | reportWriting.js and SessionZeroReportPreview.vue project only three rich fields; inline images are placeholders and nested rich story records fall back to Markdown. | Resolve validated rich documents by owning record and field. Resolve private inline assets from IndexedDB only after audience filtering. Share the resulting model across print/PDF/DOCX. | Inline image and rich nested fixture, missing and over-budget media and cross-recipient privacy. Close when selected DM sections preserve media and supported formatting in each output. |
| F05 (complete) | 037 | Section exclusion preferences reset and document layouts differ across formats in SessionZeroReportPreview.vue and writingExport.js. | Persist section choices by stable structural keys with audience isolation; add pagination and theme parity using the same filtered sections. | Reorder, empty optional groups, recipient isolation and export layout fixture. Close when preferences restore only applicable sections and all formats honor the same edition and ordering. |
| F06 (complete) | 009/010 | Existing PC status remains visible but lacks a dedicated Party Management edit route. Engine and MemberCharacterSheet.vue. | Edit the same character record; keep actual attendance independent. | Inactive PC round-trip, new PC default, attendance and combat fixture. Close when status is editable from Party Management and has no attendance side effect. |
| F07 (complete) | 005/020 | Map associations are editable from locations, but map detail lacks canonical reverse links; locations lack complete shared dossier lifecycle and workspace coverage. Engine, CampaignLocations.vue and WorldMapAttachment.vue. | Derive reverse links by stable IDs; reuse existing location library and deletion guards. Add missing duplication and dossier entry points without duplicating blobs. | Parent cycles, rename and remove with references, map replacement and backup restoration. Close when the same associations are editable/viewable at both endpoints. |
| F08 (complete) | 019 | StoryRecordActions.vue and Engine cannot duplicate antagonist dossiers or select an existing NPC as an antagonist. | Reuse existing entity identities and references; duplicate only on explicit request and retain older fields/private notes. | Existing NPC linking, explicit duplicate and no cascading deletion or publication change. Close when full lifecycle and reference workflow works without parallel entities. |
| F09 (complete) | 021/022 | Earlier premise, conflict and architecture fields are recoverable, but the consolidated manuscript does not surface their stored narrative contributions inline. Engine and WritingStudio.vue. | Use existing manuscript and framework without rewriting ambiguous historic data or creating a second source. | Legacy/custom values, repeated open and edit without duplication. Close when consolidated editor provides the intended context and all old values remain recoverable. |
| F10 (complete) | 023/036 | Session 1 does not preserve opening rich formatting or all approved formation alternatives under existing references. Engine, WritingWizard.vue. | Reuse existing opening/location/task/briefing sources; seed only new Session 1 and preserve history. | Minimal and multiple-opening scenarios, repeated use, restore and permission sentinels. Close when a new session can use all approved opening data without retyping or changing existing sessions. |
| F11 (complete) | 024 | Older fallback headings and nested report groups are not exhaustively tied to current order. sessionZeroSteps.js, Engine, SessionZeroReportPreview.vue. | Derive labels at render time from visible order, preserving underlying IDs. | Reorder/remove nested group and import an old progress fixture. Close when each numbered surface recomputes without retargeting progress. |
| F12 (complete) | 025/026 | Milestones and clues can be added/checked but lack rename and confirmed deletion. StoryRecordActions.vue and Engine. | Extend existing records by ID and preserve their status/history. | Rename/remove without changing milestone advancement, secret revelation, or sibling order. Close when both lists support the same full approved edit lifecycle. |
| F13 (complete) | 026/032 | No complete same-record link from a secret to the Knowledge Matrix and Game Mode reveal/knowledge history. Engine and CharacterKnowledgeMatrix.vue. | Reuse knowledge records, with explicit recipient/visibility controls separate from knowledge state. Record reveal event once and keep history coherent. | One-recipient sentinel, status change independent of clue state, restored legacy records and idempotent history. Close when editing from each workspace updates the same authorized state without disclosure. |
| F14 (complete) | 027/028 | Graph portraits and some legacy-dossier operations/history are not integrated with the shared node/edge editor. Engine, RelationshipEditor.vue and WritingWizard.vue. | Resolve portraits by asset ID; use identical edge transactions from both views and preserve legacy history. | Existing five-node fixture including private edge, rename, drag and delete, backup/restore. Close when both views remain synchronized across all editor operations. |
| F15 (complete) | 029 | Graph filters lack location relation roles and story-arc membership. relationshipFilters.js and RelationshipFilters.vue. | Derive from canonical role and arc associations once available, preserving old untyped links, with graph/dossier parity. | Combine/reset typed and arc filters with subtree, Unicode and focus depth. Close when scopes are consistent and do not change authorization or saved graph geometry. |
| F16 (complete) | 030/033 | Briefing editor still uses several separate legacy fields; workspace tools are grouped in one expandable area. Engine and SessionZeroWorkspace.vue. | Show compact roster-first briefings with authorized/publication controls separate from private instructions. Reuse legacy fields and avoid duplicate content. | New PC, empty and old briefings, unauthorized and wrong-recipient report checks. Close when optional tasks can be done in one short workspace flow. |
| F17 (complete) | 031 | Actual attendance is preserved by ID, but optional logistics suggestions and roster-history presentation are incomplete. Engine and SessionZeroWorkspace.vue. | Suggest planned timing/location without inferring attendance or overwriting actual data; retain prior roster IDs. | Planned vs actual, changed roster, no confirmation and backup round-trip. Close when historical attendance remains stable and optional details are reusable. |
| F18 (complete) | 034/035 | Discussion availability hints and quick decision entry/advanced task details are incomplete. Engine and SessionZeroWorkspace.vue. | Reuse checks, custom/excluded topics, decision and task records. Keep availability distinct from confirmed discussion. | Custom topic/exclusion, optional empty workspace, quick decisions and reversible task completion. Close when the compact tools expose these operations without changing existing semantics. |
| F19 (complete) | 038/039/040 | Review lacks saved cover/portraits and complete broken attachment/relationship checks with exact links. Readiness covers only some existing evidence. Engine and WritingWizard.vue. | Reuse asset references, optional readiness and completion state. Keep optional gaps nonblocking; apply only approved critical policy. | Healthy/warning/critical fixtures, missing blob and link targeting, all seven sections confirmed with empty optional data. Close when dashboard/report/backup controls and severity use live evidence. |
| F20 (complete) | 041 | Backup works, but session-package round-trip evidence is incomplete and backup details omit last successful write and deeper integrity presentation. Engine and campaign-backup.cjs. | Preserve older package formats; track confirmed writes only, use existing digest/asset handling and independent recovery. | Synthetic campaign and session archives, references, Unicode, digest failure, save cancel and no overwrite. Close when verified status and safe recovery are consistent. |

## Implemented criteria awaiting manual acceptance

- QA-001: Confirm/reopen, no completion on visit, optional fields, restart and stable-ID restore. Evidence: sectionCompletion.js and session-zero-completion.test.cjs.
- QA-004: English UI, regional display, Unicode exports and independent package restore. Evidence: regionalLocale.js, regional-locale.test.cjs. Maintainer PR approval and merge remain external.
- QA-005/006/007/008: three-map workflow and one-map legacy restore, keyboard tooltip edges/dialogs/focus mode, real populated and blank PDF variants and partial field feedback. Evidence: worldMaps.js, ArcanaTooltip.vue, readPDF.js, attachment-workflows and official-character-sheet tests.
- QA-013/014/015: optional boundaries and legacy agreements, logistics values and attendance minimum, typed/picker dates and weekdays, AM/PM, DST, keyboard and offline. Evidence: ContentBoundaries.vue, ScheduleField.vue and their regression suites.
- QA-016: compare pilot screenshots and help, dialog/scroll/zoom/focus and old-backup restart before broad UI rollout. See AdvancementField.vue and advancement-regression.test.cjs.
- QA-009/010/011/012/017/018: inactive PC edit/import, legacy text, tokens and asset references, storage failures, Unicode rich editing and backup restore. Confirm no duplicate preview for migrated surfaces; report and import review previews stay available.
- QA-019–036: verify the implemented parts of story lifecycle, nested locations and shared graph/dossiers, compact workspace, stable references and Session 1 handoff offline with a disposable copy. Missing operations are listed in the functional matrix.
- QA-037–041 and BUG-001: compare all audiences across preview, print, PDF, DOCX and batch ZIP; inspect internal archive entries for private sentinels. Validate numbering, artwork, cover, backup picker writes/reveal/cancel, no independent-copy overwrite and physical-print compatibility. See report-pdf, individual-reports and campaign-backup tests.

## Gates, decisions and stabilization

- QA-016 broad dropdown migration is blocked by Advancement visual acceptance. Maintain the pilot and existing behavior.
- QA-014 Break Frequency stays optional pending maintainer decision. Keep the regional correction pending collaborator review.
- QA-025 final story-arc design and QA-039 exact critical-issue policy require maintainer confirmation. Existing independent approved changes can proceed.
- Packaging advisory remediation, Vite chunk optimization and comprehensive Electron/Word acceptance belong to Stabilization & Quality Assurance. Do not interpret passing tests as desktop acceptance.

## Closure evidence

- F12 complete. StoryRecordActions.vue and the shared mutation handler rename and confirm deletion by item ID. Regression covers milestones, clues, sibling order, unrelated status and failed-save rollback.
- F01 partial. Map uploads show per-file stages. The importer test verifies mixed outcomes and confirmed save ordering. Resource, sheet and document dialogs remain.
- F04 partial. The three projected rich DM fields resolve inline assets locally and use the same bounded image set in preview, PDF, print and DOCX. Missing assets keep labels. Nested rich records and native output acceptance remain open.

Functional checklist: 1 complete, 19 remaining. Next: F01.

## Acceptance cross-check

Each numbered row in DEVELOPMENT_BACKLOG.md has an acceptance paragraph. This cross-check maps source behavior to functional work and manual proof. A Windows or Word fixture is acceptance evidence, while its absence does not create a new feature.

| QA | Source observation and remaining acceptance |
| --- | --- |
| 001 | sectionCompletion and WritingWizard use stable IDs and explicit marks. Verify both views, all seven optional-empty, reopen, restart and restore. |
| 002 | coverImage and attachmentOptimization handle supported images with fallback. F02 covers additional formats; verify transparent tokens, map fidelity and restore. |
| 003 | WorldMapAttachment has staged/saved distinction. F01 covers other upload surfaces; verify navigation, restart and cancellation. |
| 004 | regionalLocale separates region from English UI. Verify Windows formats and Unicode report/package round-trip; collaborator and merge decisions are external. |
| 005 | worldMaps and Engine preserve map IDs through replacement and restore. F07 covers reverse linkage; verify three-map, legacy one-map and offline battlemap cases. |
| 006 | ArcanaTooltip handles focus and position. Verify edges, scrolling, viewport, dialogs and Focus Mode with keyboard. |
| 007 | readPDF recognizes named backstory fields and import reviews differences. F01 covers unsupported feedback; verify real blank, populated and flattened PDFs and manual value preservation. |
| 008 | shared import waits for persistence and reports extraction separately. F01 covers remaining dialogs; verify partial counts and failure wording. |
| 009 | Engine defaults only new PCs to Active. F06 covers later edits; verify inactive PC restore and independent actual attendance. |
| 010 | MemberCharacterSheet and LegacyCharacterDetails retain old dossier fields and file references. F06/F03 cover remaining editor work; verify old rich fixture and no authorization changes. |
| 011 | attachmentFormats and reuse workflow retain asset ID. F01/F02 cover validators and formatting; verify independent token and artwork replacement/restore. |
| 012 | Shared importer reports stages, and resource save is confirmed. F01 covers full per-file UI and failure tests. |
| 013 | ContentBoundaries keeps optional choices and legacy agreements. Verify add/edit/remove, unanswered topics and no automatic consent. |
| 014 | WritingWizard keeps advanced logistics collapsed. Verify minimum-party interaction and persistence. Break Frequency remains a decision. |
| 015 | ScheduleField and WeekdayField retain stored formats. Verify all typed/picker paths, blank, keyboard, DST and offline. |
| 016 | AdvancementField pilot present. Compare reference visuals and help, dialogs and restore. Rollout remains gated. |
| 017 | WritingStudio preserves structured and original Markdown content. F03/F04 cover remaining editors and report fidelity; verify Unicode, assets, keyboard, exports and restore. |
| 018 | Migrated studios remove duplicate previews and retain report/import review. F03 covers remaining surfaces; verify old documents still open. |
| 019 | StoryRecordActions has ordering/archive/delete and shared editor. F08 covers duplicate and existing-entity reuse; verify legacy notes, privacy and guarded removal. |
| 020 | CampaignLocations uses existing library, hierarchy and cycle validation. F07 covers remainder; verify reciprocal IDs, old restore and visibility. |
| 021 | Engine retains legacy premise/conflict fields. F09 covers manuscript context; verify ambiguous values and no duplicate entry. |
| 022 | WritingWizard displays compact four-field framework. F09 covers integration; verify custom/unselected values and older fields. |
| 023 | Engine seeds starting location and opening text for new Session 1. F10 covers rich/alternatives; verify no overwrite and no mandatory location. |
| 024 | sessionZeroSteps derives primary labels and Report Studio derives included headings. F11 covers fallback and nested numbering; verify reorder and restore. |
| 025 | Story arcs have editors and full basic list operations through F12. Remaining dossier/link operations map to F08/F14; verify parallel arcs and no automatic advancement. |
| 026 | Secret records have editors, lifecycle and F12 clue editing. F13 covers knowledge linkage and reveal history; verify hidden content never leaks. |
| 027 | Engine graph retains move/fit/edges, fullscreen and layout preview. F14 covers portraits and dossier parity; verify five-node fixture and restored positions. |
| 028 | RelationshipEditor shares edge mutations and history. F14 covers legacy and cross-view integration; verify stable identities and visibility. |
| 029 | relationshipFilters supports name, location subtree, focus and edge properties. F15 covers relation roles/arc scope; verify combined filters never mutate records or leak authorization. |
| 030 | SessionZeroWorkspace has optional notes, tasks and advanced tools. F16/F18 cover compact briefing/discussion/decision refinements; verify minimal and rich paths. |
| 031 | Attendance is explicit and ID-based. F17 covers historical roster presentation and optional details; verify actual/planned separation. |
| 032 | CharacterKnowledgeMatrix and knowledgeMatrix reuse foundation state in Preparation. F13 covers secret and live integration; verify recipient isolation and legacy restore. |
| 033 | Session 1 projects approved briefing text only. F03/F16 cover editor consolidation; verify old briefings, new PCs and private instruction exclusion. |
| 034 | Discussion checklist retains custom/excluded topics. F18 covers evidence hints without changing checked state. |
| 035 | SessionZeroWorkspace supports simple task entry and reversible completion. F18 covers decision and task details; verify task references and empty warnings. |
| 036 | Engine and knowledgeMatrix reuse opening, tasks and approved briefings, with optional attendance suggestion. F10 covers remaining rich handoff; verify repeat/import and historical preservation. |
| 037 | Report Studio and native IPC share audience snapshots, theme and bulk output. F04/F05 cover fidelity and preferences; verify sentinels in real PDF and DOCX XML, all audiences, numbering and offline. |
| 038 | WritingWizard has completion and review shortcuts with report and backup. F19 covers artwork and validation detail; verify all confirmed and no optional blocker. |
| 039 | Engine checks current required fields. F19 covers missing blobs/references and fixtures. Maintainer confirms exact critical policy. |
| 040 | Engine has optional derived hints. F19 covers remaining evidence and routes; verify updates do not confirm discussion. |
| 041 | campaign-backup and Engine support confirmed writes and separate restore. F20 covers comprehensive package fixtures and confirmed-write state; verify cancel/corruption/offline and no overwrite. |
| BUG-001 | report-pdf and report-pdf.test.cjs cover native save, confirmation, failure and reveal. Native Windows output and driver-independent acceptance remain manual. |

## Latest execution evidence

- F01 remains partial. Resource uploads report current file and distinct staged/failure lists, later-session sheet reads identify the file and discard stale parse responses, and reviewed documents report the source being saved. A full shared per-file dialog UI and end-to-end rollback coverage remain open.
- F04 remains partial. Nested DM manuscripts resolve by their owning record paths, including legacy character backstory storage, and reuse the same media projection. Tests cover distinct records and player-edition exclusion. Formatting fidelity and complete synthetic inline image round-trip coverage remain open.
- Validation: 66 tests, application checks, production build and git diff validation passed. Functional totals remain 1 complete and 19 outstanding. Resume F01 at persistent per-file feedback in the Resource dialog.

## Sequential execution evidence

- F01 remains partial. AttachmentProgress.vue now presents persistent per-file outcomes inside the Resource dialog, and uses the same status component for later-session sheet and reviewed document uploads. The Resource dialog keeps staged files across failed metadata saves and prevents overlapping file selection during a save. Sheet/document saves disable input until completion or retry. Existing tests cover staged resource creation, shared batch persistence, and replacement ordering. Dedicated synthetic dialog cancellation and retry/rollback scenarios, plus format/size consistency across all active paths, remain open.
- F04 remains partial. The synthetic campaign import fixture now restores an inline Writing Studio image alongside art, token and map references. The test checks that all four references share one remapped asset and verifies the restored bytes. Export-side round-trip fixtures for rich formatting and selected inline images remain open.
- Validation: 66 tests passed, with application checks, production build and Git diff validation. No Windows app launch. Totals remain 20 functional items, 1 complete and 19 open. Resume F01 with an automated resource-dialog failed-save/retry fixture and uniform validation of accepted files.

## F01 closure

Resource, ordinary attachment, later-session sheet and reviewed document paths now distinguish cancellation, invalid/empty input, preparing and saved/failed outcomes. Resource per-file progress remains visible in its dialog; confirmed save and rollback use the existing metadata store. The synthetic Resource save handler test verifies rollback, preserved staged Blob reference, and successful retry. Picker and mixed-batch tests verify cancellation, format checks and commit ordering. Native Electron interactions remain manual acceptance. 69 automated tests, application checks, build and diff check passed. 2 of 20 items closed; 18 remain. Next: F04.

## F04 validation update

The HTML report now applies matching rich table, quote and preformatted-text treatment to preview, PDF and print. The new export fixture verifies selected inline media, label fallback for excluded media, paragraph alignment, indentation and inline marks in DOCX. Report privacy and shared-ID restore fixtures continue to pass. F04 remains open for a synthetic end-to-end fixture that renders the same rich nested record through the real HTML projection and verifies its selected inline images against DOCX output. Native Electron and Word appearance are separate manual acceptance.

Validation: 70 tests, application checks, build and Git diff validation passed. Checklist: 2 complete (F01 and F12), 18 remaining. Resume F04 with the HTML-to-DOCX parity fixture.

## F04 closure

A disposable headless Chromium fixture bundled the real reportWriting and writingExport modules and rendered one nested arc through both paths. It verified center alignment and bold/italic markup, the same selected PNG in HTML and DOCX, and fallback labels for missing and over-budget images. The existing suite verifies player-edition isolation, native PDF/print snapshot routing and shared-ID attachment restore. Windows Electron and Word appearance remain manual acceptance. 3 complete, 17 remain. Next: F02.

## F02 closure

Cover and portrait/token optimization now share static-raster detection. Eligible oversized JPEG, PNG and WebP can be optimized; animated PNG/WebP and GIF, malformed headers and detailed maps retain their original-byte path or are rejected by the existing cover-size limit. Existing codec fallback and actual stored metadata remain in place. Synthetic static and animated fixtures passed. Real transparency and visual quality remain manual acceptance. 4 complete, 16 remain. Next: F03.

## F03 continuation

The World & Setting manuscript now mounts Writing Studio using the existing worldNotes field, import attachment path and resource-link mechanism. The bridge test verifies the existing record and rejects writing from the wrong step. F03 remains open for location lore and applicable journal/briefing editors with intact authorization and restore behavior. Next: connect CampaignLocations.vue lore editing to the existing location notes field through the shared writing bridge. 4 complete, 16 remain. Latest validation: 72 tests, application checks, production build and Git diff validation.

## F03 closure

Saved location notes, journal entries, decisions, task details and individual briefing narrative fields now use Writing Studio and their original data keys. Location metadata saves do not overwrite newer lore. Authorization and private instructions retain independent fields. Tests cover confirmed rich writes, rollback, original Markdown, preserved references and restricted recipients; existing report and Session 1 coverage still pass. Windows editor interaction remains manual acceptance. 5 complete, 15 remain. Next: F05.

## F05 closure

Report section exclusions persist by stable projected keys and stay isolated by session and audience, including bulk Individual Edition exports. DOCX applies the selected cover palette and a separate cover page like the HTML editions. Automated coverage verifies reordering, absent groups, recipient/session isolation and native Word page break/color markup. Windows output appearance remains manual. 6 complete, 14 remain. Next: F06.

## F06 closure

Party Management is available in Preparation?s Party step. Explicit Active/Inactive changes update the existing roster record and restore the previous value on save failure. Legacy values stay intact until changed. Tests verify new-character defaults, persistence/rollback, and unchanged attendance and combat state. Windows interaction remains manual. 7 complete, 13 remain. Next: F07, beginning with reverse map-location associations in the Map Library.

## F07 closure

Map Library and Preparation can view and edit reverse map links through canonical location mapIds. Linked catalog maps require unlinking before removal; replacement keeps the logical map ID and pinned battle map assets. Location duplication creates a new location ID while retaining existing blob references. Tests cover validation, rollback, duplicate prevention, hierarchy, asset reuse and backup restoration. 8 complete, 12 remain. Next: F08.

## F08 closure

Antagonist dossiers can link an existing NPC by ID and be duplicated explicitly. Copies retain private notes and existing attachment references, with their own dossier ID and no NPC link. Tests cover linking, rollback, duplication and reference-protected deletion. 9 complete, 11 remain. Next: F09, surface stored premise, conflict and architecture in the Campaign Manuscript without changing their storage.

## F09 closure

Campaign Manuscript shows optional private planning context directly from Campaign Framework each time the panel opens. Regression verifies legacy multiline text, custom options and repeat-open behavior without creating or modifying records. 78 tests, application checks, build and diff validation passed. 10 complete, 10 remain. Next: F10.

## F10 closure

New Begin the Adventure Session 1 plans reference Session Zero by ID. Preparation reads the original rich Opening Narration, existing asset IDs and all formation alternatives as private context. The editable Session Manuscript remains independent. Campaign restore remaps the source session ID. 79 tests, application checks, build and diff validation passed. 11 complete, 9 remain. Next: F11.

F11 started: composed reports now number structural nested groups after audience filtering and section selection, without numbering authored narrative headings. Next: replace the fixed Campaign Framework and Campaign Manuscript subsection ordinals and reconcile older fallback headings with the existing step-order model. F11 remains open pending legacy progress fixture validation.

## F11 closure

The Campaign Story headings share the displayed panel order, including fallback when the Vue framework panel is absent. Audience-filtered reports number structural groups only. A restored legacy fixture preserves visited, skipped, active step IDs and authored heading text. 81 tests, checks, build and Git diff validation passed. 12 complete, 8 remain.

F13 in progress: Secrets & Revelations can link or unlink an existing Knowledge Matrix entry by ID without changing permissions or character states. Next: show the link from the Matrix, then integrate Game Mode reveal history against the same ID with repeat-safe recording.

F13 continuation: Matrix displays linked secrets and private Game Mode revelation history. Live linked character changes use the canonical knowledge ID, and the explicit revelation action records against that ID with duplicate suppression and failed-save rollback. Next: extend the Game Mode integration fixture to verify the engine dispatch, status transitions, linked character state continuity, and campaign backup round trip. F13 remains open.

## F13 closure

Game Mode resource dispatch and the character-knowledge change handler are exercised with the actual campaign exporter and importer. The fixture confirms rollback for failed saves, repeat-safe history after restore, internal record ID continuity and remapped session references, unchanged clues and explicit recipient data. 84 tests, checks, build and Git diff validation passed. 13 complete, 7 remain. Next: F14, begin with the shared graph node portrait projection and reconcile legacy dossier history with edge transactions.

F14 in progress: graph portraits resolve existing portrait, artwork or token attachment IDs, and the shared edge editor displays original entity-wide dossier history without copying it into edge events. Next: run the five-node fixture through the actual editRelationship11 transaction from both entry points and a synthetic campaign export/restore, including private edge rename, position retention, deletion and failed-save rollback. F14 remains open.

## F14 closure

Five-node integration exercises the graph pointer handler and the dossier action against the shared editor, including failed-save rollback, no-op history suppression, private rename and deletion, preserved positions and original timeline. A campaign export/import restores a shared artwork/token blob once and preserves internal edge identity and recipients. 86 tests and full validation passed. 14 complete, 6 remain. Next: F15.

F15 in progress: Connection Dossiers now use the same displayed graph edges and refresh when network filters change. Next: add optional location relationship roles to the existing shared location links, add stable story-arc membership selection, and verify role/arc/entity filter combinations with sublocations and reset. Legacy untyped links must remain valid. F15 remains open.

## F15 closure

Location links support optional roles and story arcs reuse stable resource IDs for membership. Network and Dossiers use the same filtered edges; links crossing the filtered boundary are omitted. Tests cover subtree, untyped legacy links, combined arc/role/Unicode/focus, reset and unchanged records. 87 tests and full validation passed. 15 complete, 5 remain.

F16 in progress: a dedicated roster-first Character Briefings panel mounts only the selected character's existing editors. Next: consolidate the selected character layout into primary briefing, derived knowledge and separate authorization/private controls, then verify empty and legacy briefings and wrong-recipient output. F16 remains open.

## F16 closure

Roster selection opens the existing Situation field as the primary Writing Studio. Character knowledge is derived from the shared Matrix. Private instructions, legacy fields, and explicit report access are separate optional panels. Tests verify empty and legacy records, rich-document preservation, rollback, and wrong-recipient exclusion. 16 complete, 4 remain.

F17 in progress: Attendance displays a separate planned logistics panel and preserves previously recorded IDs outside the current roster. Next: connect optional suggestions to the actual logistics fields through an explicit action, then test changed roster, unconfirmed attendance and synthetic campaign restore.

## F17 closure

An explicit Fill blank actual logistics action copies available plan fields into empty actual fields. Existing values, planned values, and attendance survive unchanged. Regression covers rollback, package-shaped JSON restoration, changed roster and absent confirmation. 17 complete, 3 remain.

F18 in progress: Session Zero has a quick confirmed decision action backed by the existing decision log with DM-only visibility. Next: add Discussion Guide availability hints independent of check state, expose task edit/delete and optional details from the compact list, and test custom/excluded topics, decision rollback and reversible task completion. F18 remains open.

## F18 closure

Discussion Guide hints are independent of checkmarks. Quick decisions default to DM-only. Compact task edits, optional details and deletion reuse task IDs and preserve legacy metadata. Engine tests cover rollback, custom/excluded topics and reversible completion. 90 tests and full validation passed. 18 complete, 2 remain.

F19 in progress: Review displays saved artwork and automatically checks scoped blob references and relationship endpoints, with nonblocking section links. Next: verify exact navigation and the all-confirmed empty-option/critical fixtures against the real dashboard, and reconcile attachment coverage across all saved surfaces.

F20 in progress: native writes return a confirmed timestamp and Review displays the last successful backup per campaign. Next: complete verified session-package round trip, recovery integrity presentation, and no-overwrite/corruption fixtures. F19 and F20 remain open.

F19 verification: Review checks all Session Zero attachment IDs plus campaign-library assets, missing relationship endpoints, and typed resource IDs in locations, arcs and manuscripts. The real dashboard model fixture verifies critical/nonblocking behavior and step bindings without changing confirmations. The remaining check is executing the dashboard shortcut through the mounted Vue surface and confirming precise routing for residual attachment fields.

F20 verification: campaign import distinguishes checksum-verified attachments from legacy structural validation. Session import rechecks later gameplay at apply time, suppresses concurrent applies, and permits retry after rollback. The session fixture covers malformed input, Unicode, known resource IDs, failed save and conflict on re-import. Next: run the actual session export action into the import fixture and add a tampered campaign digest fixture with a verified no-write result. F19 and F20 remain open.

## F19 and F20 closure

F19: the actual WritingWizard Vue SFC mounts in the isolated renderer. Critical, nonblocking and optional shortcuts use the engine navigation contract. The dashboard projection verifies stable explicit confirmations and maps World manuscript source and inline assets to Campaign, World & Tone.

F20: the actual session download feeds the importer fixture, retaining Unicode and refs, with rejected malformed input, rollback and duplicate protection. The campaign fixture rejects a tampered manifest before metadata or blob writes and restores the original package with shared attachments and remapped references. Native success/cancel/failure receipts are verified. 20 of 20 tracked functional items closed. Windows acceptance and stabilization remain open.
