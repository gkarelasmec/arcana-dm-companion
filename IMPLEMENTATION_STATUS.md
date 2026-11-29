# ARCANA implementation status

Specification and dependency details remain in [DEVELOPMENT_BACKLOG.md](DEVELOPMENT_BACKLOG.md).
This tracker records implementation and evidence. A pending item has no new files, tests or acceptance results in this checkpoint.

## Checkpoint

- Branch: feature/vuetify-foundation. Working tree includes the existing uncommitted foundation.
- Final automated checks: 94 tests passed, npm run check passed, npm run build passed, git diff --check passed. The existing Vite chunk-size warning remains.
- An isolated headless Chromium smoke test used a synthetic campaign. It verified the Advancement options, guide description and Unicode input, weekday selection and retention when reopening the section, and the visible 05.1 and 07.1 headings. Windows Electron acceptance is pending.
- A subsequent isolated Chromium run verified typed date/time retention after remount, opening both picker overlays, and multi-map upload and retention in a synthetic campaign.
- The latest isolated Chromium run verified map rename and replacement, the absence of the Session Zero status input, a boundary selection after remount, and the previous scheduling and upload smoke checks.
- No commits, pushes or merges. Existing campaign data was not opened or changed.

## Changed work packages

| Item | Affected files (under ARCANA_Desktop_v0.0.16) | Tests and evidence | Remaining acceptance and dependencies |
| --- | --- | --- | --- |
| QA-006 | src/components/ArcanaTooltip.vue, src/legacy/arcana-engine.js | Build and syntax pass. Legacy keyboard help markers now share and release the tooltip description association. | Verify edge placement, tall content, native dialog, keyboard focus and screen-reader announcement in Electron. |
| QA-015 | src/components/ScheduleField.vue, src/components/WeekdayField.vue, src/composables/scheduleValues.js, src/composables/uiBridge.js, src/legacy/arcana-engine.js | Weekday and schedule regressions pass. Covers stale sessions, preservation of Unicode preferences, optional values, leap days, AM/PM and round-trips across three time zones. | Verify native desktop overlays, keyboard picker selection, restart, narrow window and backup round-trip. The historical fallback renderer retains its native inputs. |
| QA-016 | Existing src/components/AdvancementField.vue and src/designSystem.js baseline | Existing regression tests pass. Previous checkpoint recorded an isolated Chromium pilot test. | Electron side-by-side visual approval and old campaign restore are required before migration beyond the pilot. |
| QA-024 | src/screens/sessionZeroSteps.js, src/legacy/arcana-engine.js | tests/session-zero-numbering.test.cjs passes for ordered numbering, reset and stable IDs. Preparation headings and navigation now use the same projected number; audited Game Mode tabs do not display section numbers. | Audit the remaining fallback UI and derive report section numbering when report composition lands in QA-037. |
| BUG-001 | desktop/main.cjs, desktop/preload.cjs, desktop/report-pdf.cjs, src/components/SessionZeroReportPreview.vue, src/composables/uiBridge.js, src/legacy/arcana-engine.js | tests/report-pdf.test.cjs passes for sender authorization, cancellation, write failure, reveal actions and audience sentinels. | Windows Electron save, replacement and reveal dialogs, native PDF Unicode/appearance and driver-independent output remain unverified. Current isolated Chromium document input is limited to 1.4 MB of HTML. |
| QA-003 / QA-005 / QA-012 | src/screens/WorldMapAttachment.vue, src/screens/WritingWizard.vue, src/composables/worldMaps.js, src/legacy/arcana-engine.js | Map operations and backup ID remap tests pass. Chromium verified add, rename and single-map replacement. | Verify offline open, cancellation, removal and backup round-trip on Windows. Preparation can open the same maps by reference; battle map assignments are implemented, location links remain pending. |
| QA-002 | src/components/CampaignCoverField.vue, src/composables/coverImage.js, src/legacy/arcana-engine.js | Cover acceptance policy tests pass. Oversized static covers can be converted locally to WebP within the existing 2 MB limit. | Partial. Campaign covers and oversized JPEG portrait, artwork and token imports optimize locally. Other eligible surfaces and real-image acceptance remain open. |
| QA-007 / QA-008 | src/characterSheets/readPDF.js, src/components/MemberCharacterSheet.vue, src/legacy/arcana-engine.js | Named-backstory fixtures and save-before-extract tests pass. Identity counts and labels are separate from backstory review. | Verify the actual official PDF variants; flattened or image-only backstory extraction is unsupported. Test real PDF storage failures and re-import. |
| QA-011 | src/composables/attachmentFormats.js, src/components/MemberCharacterSheet.vue, src/legacy/arcana-engine.js | Format label and artwork token rollback tests pass. Token references reuse the artwork blob ID. | Verify previews, existing token replacement confirmation, separate upload and shared-asset restore on Electron. |
| QA-009 / QA-013 | src/components/MemberCharacterSheet.vue, src/components/ContentBoundaries.vue, src/composables/contentBoundaries.js, src/legacy/arcana-engine.js | Tests verify only new PCs default to Active and optional boundaries retain Unicode and stable custom IDs. Chromium verified the new UI and boundary persistence on remount. | Later Party Management lifecycle controls still need implementation. Verify boundary keyboard access, legacy editable notes, offline restart and backup restore in Electron. |

## Full register

| ID | Item | Backlog design status / dependency references | Implementation status |
| --- | --- | --- | --- |
| QA-001 | Explicit Section Completion & Progress Tracking | APPROVED · High · M008/M014 · Depends on QA-024, 038, 039 | Partial: explicit completion, reopen, and shared sidebar and Foundation Review state implemented. Material-edit re-review implemented below. Electron acceptance pending. |
| QA-002 | Automatic Image Compression | PROPOSED · M007 · Shared with QA-005, 011, 012 | Partial. Campaign covers and oversized JPEG portrait, artwork and token imports optimize locally. Other eligible surfaces and real-image acceptance remain open. |
| QA-003 | Uploaded File Status | PROPOSED · M007 · Depends on QA-012 | Partial. Saved file metadata and feedback are in use in map and character sheet views; remaining surfaces are still open. |
| QA-004 | English Language Standardization | ACCEPTANCE · M004 | Implemented before this checkpoint. Electron, Unicode PDF and backup round-trip acceptance remain open. |
| QA-005 | Campaign Map Library | APPROVED direction · High · M006 · QA-002, 012, 020 | Partial. Batch add, rename, category, individual replacement, confirmation before removal, preserved map IDs and Preparation references are implemented. Battle map assignment is implemented. Location linking and desktop backup acceptance remain open. |
| QA-006 | Tooltip Positioning | INVESTIGATE · M005 | Implemented viewport and native-dialog handling for Vue tooltips and a description association for legacy help markers. Desktop accessibility acceptance remains open. |
| QA-007 | Character Backstory Extraction | INVESTIGATE · M007 · QA-010, 012 | Partial. Explicit named PDF backstory fields can be reviewed and applied. Real official variants and unsupported flattened/OCR cases remain open. |
| QA-008 | Character Import Feedback | PROPOSED · M007 · QA-007, 012 | Partial. Named readable fields and counts are reported after attachment storage. Remaining import surfaces and native acceptance are open. |
| QA-009 | Character Status Automation | APPROVED · High · M008 | Partial. Session Zero removes the status input and defaults new PCs to Active. Existing and missing legacy statuses are preserved; later Party Management editing and native acceptance are open. |
| QA-010 | Character Dossier Simplification | APPROVED · High · M008 · QA-007, 011, 017 | Partial: four active groups and read-only recovery of saved chronicle text. Existing attachments and relationships stay in place. Electron and old-backup acceptance pending. |
| QA-011 | Human-readable File Types & Artwork/Token Reuse | PROPOSED · M007 · QA-012 | Partial. MIME hints are human-readable in the shared renderer, and character artwork can be reused as a token by reference. Additional surfaces and desktop acceptance remain open. |
| QA-012 | Universal File Upload Feedback | APPROVED · High · M007 | Partial. Shared attachment, PDF replacement and document imports confirm metadata persistence. Resource forms report staging and wait for confirmed save. Universal per-file progress remains open. Resource form rollback is implemented below. |
| QA-013 | Content Boundaries Redesign | APPROVED · High · M008 | Implemented in the active Session Zero UI. Optional choices, notes and custom topics preserve existing Lines, Veils and DM notes. Manual Electron acceptance remains open. |
| QA-014 | Session Logistics Simplification | PROPOSED · M008 · QA-015 | Partial: core scheduling and minimum players are visible. Optional details are collapsed; Break Frequency is retained pending the backlog decision. Electron acceptance pending. |
| QA-015 | Unified Date, Time & Weekday Pickers | APPROVED direction · M005 | Implemented Vuetify date and time controls on active Session Zero and Preparation fields, plus seven Preferred Days buttons. Legacy fallback and desktop acceptance remain open. |
| QA-016 | Unified Dropdown Design | APPROVED · High · M005 | Advancement pilot exists. Electron comparison, full restart and backup acceptance must precede rollout. |
| QA-017 | Universal Writing Studio Enhancement | APPROVED · High · M009 | Partial. Shared rich editor covers campaign manuscript, opening narration, character backstory, session preparation, notes and selected story records. Remaining surface audit and rich report projection remain open. |
| QA-018 | Global Formatted Preview Removal | APPROVED · High · M009 · Depends on QA-017 | Partial: redundant legacy previews removed on migrated surfaces. Other editing, import-review and report previews are retained. |
| QA-019 | Campaign Antagonists & Adversaries | Partial. Shared narrative editor and archive, restore, order and guarded deletion exist. Duplicate and existing-NPC linking remain open. |
| QA-020 | Campaign Location Registry | Partial: canonical campaign location records now support hierarchy, editing and map/resource references. Archive and guarded deletion are implemented. Reciprocal presentation and desktop acceptance remain open. |
| QA-021 | Narrative Foundation Simplification | APPROVED · High · M010 · QA-017, 022 | Partial: optional Campaign Manuscript guidance added. Narrative and framework field consolidation still open. |
| QA-022 | Campaign Framework Consolidation | APPROVED · High · M010 · QA-021, 024 | Partial: four-field framework and recoverable earlier details. Electron acceptance and content consolidation remain open. |
| QA-023 | Opening Scenario Integration | Partial. Starting Location and opening text feed a new Session 1. Shared Opening Narration uses the existing Markdown field. Rich opening handoff and optional layout acceptance remain open. |
| QA-024 | Global Dynamic Section Numbering | APPROVED · High · M005; rollout throughout app | Partial. Session Zero subsection labels and the preparation sidebar and heading derive numbers from their visible order. Fallback and report numbering remain open. |
| QA-025 | Story Arc Management Redesign | Partial. Shared editor, archive, restore, reorder and milestone creation/checking exist. Editing/removing milestones and complete dossier controls remain open. |
| QA-026 | Secrets & Revelations Management | Partial. Shared private editor, lifecycle and clue creation/checking exist. Secret-specific knowledge links and reveal history remain open. |
| QA-027 | Relationship Network Enhancement | APPROVED · High · M011 · QA-020, 028, 029 | Partial. Existing editable network, shared relationship editor, fullscreen and reversible auto-layout preview exist. Portrait nodes and desktop acceptance remain open. |
| QA-028 | Bidirectional Connection Dossiers & History | APPROVED · High · M011 · QA-019, 020, 027, 029 | Partial. Shared graph/dossier edge editor and semantic history exist. Legacy dossier history, richer resource linkage and desktop acceptance remain open. |
| QA-029 | Location-Based Relationship Filtering & Entity Focus | APPROVED · High · M011 · QA-020, 027, 028 | Partial. Name, type, status, visibility, location/subtree and entity focus are implemented. Relation categories and arc-specific filtering remain open. |
| QA-030 | Session Zero Journal Consolidation / Workspace | APPROVED direction · High · M012 · QA-031–037 | Partial: compact workspace and handoff changes documented below. |
| QA-031 | Automated Session Information & Attendance | APPROVED direction · M012 · QA-015, 030, 036 | Partial: compact workspace and handoff changes documented below. |
| QA-032 | Unified Character Knowledge Matrix | APPROVED direction · High · M011 · QA-026, 028, 030, 037 | Partial. Session Zero and Preparation edit the same knowledge state independently of publication permissions. Secret links and Game Mode reuse remain open. |
| QA-033 | Individual Character Briefing Simplification | APPROVED direction · M012 · QA-017, 020, 032, 037 | Not started in this program checkpoint. |
| QA-034 | Discussion Guide / Checklist Enhancement | APPROVED direction · M012 · QA-001, 030 | Partial. Existing checklist and custom topics remain in collapsed workspace tools. Grouped guide and availability suggestions remain open. |
| QA-035 | Decisions & Action Items Management | APPROVED direction · M012 · QA-030, 036, 037 | Partial: compact workspace and handoff changes documented below. |
| QA-036 | Session Zero to Session 1 Data Integration | APPROVED direction · High · M012 · QA-020, 023, 030–035 | Partial: compact workspace and handoff changes documented below. |
| QA-037 | ARCANA Report Studio | APPROVED · High · M013 · QA-017, 024, 026, 032, 033, 035, 038 | Partial: shared report preview and export selection, themes, contents and DOCX baseline. DM artwork and bulk DOCX ZIP export are implemented and have focused regression coverage. Full rich report fidelity and Electron/Word acceptance remain open. |
| QA-038 | Review & Finalize Dashboard Redesign | PROPOSED direction with approved completion refinement · M014 · QA-001, 024, 037, 039–041 | Partial: completion, dashboard shortcuts and current report/backup entry points. Cover, portraits and Electron acceptance open. |
| QA-039 | Automated Campaign Integrity Validation | PROPOSED · High · M014 · QA-001, 038, 041 | Partial: current validators surface checks with section shortcuts; physical asset checks and deeper reference checks open. |
| QA-040 | Automatic Narrative Readiness Guidance | PROPOSED · M014 · QA-023, 034, 036, 038 | Partial: nonblocking hints are derived from existing narrative fields. Broader coverage and Electron acceptance open. |
| QA-041 | Campaign Backup & Recovery Enhancement | PROPOSED · High · M014 · QA-005, 012, 017, 019–037 | Partial: native .arcana writes and reveal are covered by automated IPC tests. Windows acceptance, full recovery verification and session-package improvements remain open. |
| BUG-001 | Native Session Zero PDF export | Phase B; shared audience projection and narrow Electron IPC | Implemented for Session Zero. Automated IPC and audience-projection tests pass. Actual Electron PDF acceptance is pending. |

### Session Zero explicit completion

Added confirmation and reopening in the section header and Foundation Review. The sidebar and review share completion by stable section ID. Visits and skips do not set completion. Failed metadata saves leave the displayed completion unchanged. Finalization rules are unchanged.

Validation: 31 automated tests, syntax checks, production build and git diff validation passed. Pending Electron acceptance: confirm and reopen from both entry points, confirm all sections with blank optional fields, check review navigation, restart and restore a disposable backup. See the material-edit checkpoint below.

### QA-001 material edits

A confirmed section now shows an edited-since-confirmation message when its own content differs from the latest confirmation. The DM can confirm again or reopen. Navigation and remapped blob IDs do not affect confirmation. Earlier boolean confirmations acquire a baseline when Session Zero opens. Tracking covers current section field families and compares attachment metadata. Shared upload and map replacement revisions now distinguish same-metadata replacements. Older writers without revision IDs still require audit.

Validation: 32 tests, application checks, production build and diff validation passed. Electron acceptance and QA-038/039 integration remain open.

### Phase C campaign map assignments

Preparation can assign a campaign image map directly to the current session. Assigning the same revision selects the same existing campaign battle-map resource across sessions and points to the original IndexedDB attachment. Older assignments keep their selected revision after a catalog replacement or removal. PDFs remain reference material. Failed saves roll back the newly created resource and the session selection.

Validation: 33 tests, application checks, production build and diff validation passed. Pending Electron acceptance: assign and configure a map, use it in Game Mode, reuse it in a second session, replace or remove the catalog entry, and restore a disposable backup. Universal upload feedback, extended safe optimization and location links remain open.

### Phase D Session Logistics

Core scheduling and minimum players are visible. Play format, location, absence policy, notes and the existing Break Frequency are in collapsed optional details. Values and selectors still use their original data and the Advancement rollout gate remains in effect. Break Frequency removal is pending the backlog decision.

Validation: 33 tests, application checks, production build and diff validation passed. Pending Electron acceptance: expand optional details, edit and clear values, reload an existing campaign, and verify minimum-player behavior.

### Phase D character dossiers

The active dossier presents basic information and sheet, backstory, portrait/token, and private notes. Earlier saved chronicle text is available under DM Private Notes in a collapsed read-only panel. It is read from its original fields and is not merged into backstory or any player output. Source attachments and linked resources are retained. The current writing editor and import path remain in use.

Validation: 33 tests, application checks, production build and diff validation passed. Pending Electron acceptance: create and import a PC, open an older rich dossier and inspect its private details, check token and artwork, and verify the details are absent from player editions.

### Phase E Writing Studio foundation

Selected MIT-licensed Tiptap 3.35.1 with ProseMirror and the Vue 3 adapter. Milkdown Crepe is Vue-compatible but centers persistence on Markdown, which would need a custom extension strategy for ARCANA's richer marks. Lexical has a framework-agnostic core and would require more Vue integration. Runtime extensions are bundled locally and loaded when a Writing Studio mounts. No paid service or hosted conversion is used.

Campaign manuscript, character backstory and preparation manuscript share the Vue editor. Existing Markdown remains the compatibility field. Versioned JSON preserves formatting beyond Markdown and the original legacy source is preserved on conversion where it differs. A conflict with an outside edit preserves both representations and offers downloads. Existing document extraction/review and manuscript resource references remain in use. Editor actions include formatting, lists/checklists, undo/redo, alignment, tables, search and replace, read mode, fullscreen, word count and confirmed local autosave. Markdown export can omit schema-specific marks. Only migrated editors drop their redundant preview.

Validation: 34 tests, application checks, production build and diff validation passed. Isolated Chromium verified Greek text and bold formatting, successful local save, and reopening campaign and character editors. Pending Electron acceptance: preparation, keyboard and IME, fullscreen, real Markdown import and recoverability, source review, campaign/session backup round trips and privacy across report editions. Remaining: explicit resolution of externally changed source, local images, paragraph indentation, complete PDF/DOCX export, and further writing surfaces. The Vite chunk-size warning includes the lazy-loaded editor; npm installation reported six moderate findings in the full dependency tree, which were not treated as acceptance.

### Attachment revision detection

The shared Session Zero upload path and map replacement now record an immutable revision ID beside the blob ID. Backup restore can remap the blob without changing the revision. Re-review detects same-name, same-size replacements through these paths. Historical revisions are left intact. Attachment writers outside the shared paths still need auditing.

Validation: 36 tests, application checks, production build and diff validation passed. After adding schema/style validation to Writing Studio, the isolated Chromium test verified that a blank manuscript could be opened, edited and reopened. Windows Electron acceptance remains pending.

### Shared campaign resource references

The manuscript picker resolves existing resources, PCs and arcs through one stable-ID projection. Saved manuscript links keep the same resourceId contract and retain their private scope. Renames resolve the current display label without copying the entity. The location registry and inverse links remain open.

Validation: 37 tests, application checks, production build and diff validation passed. Desktop linking and backup acceptance remain pending.

### Campaign Story writing guidance

The Campaign Manuscript now offers collapsed optional prompts for premise, central conflict, stakes and objectives. No answers are required or stored separately. Existing framework and narrative fields stay available pending consolidation.

Validation: 37 tests, application checks, production build and diff validation passed. Desktop layout acceptance is pending.

### Phase E local images, reconciliation and private exports

Writing Studio adds paragraph indentation, PNG/JPEG/WebP backed by the existing local Blob store, and conflict resolution that lets the DM choose either version after an outside Markdown edit. Both prior versions remain downloadable. PDF reuses the native private save workflow, embeds local images, and keeps the existing 1.4 MB HTML ceiling. DOCX preserves Unicode, headings, common marks, alignment, indentation and tables. DOCX currently represents images by filename, links by styled text and lists by visible markers. The canonical rich document retains those features.

Validation: 39 tests, application checks, production build and git diff validation passed. Chromium verified insertion and remount of a local IndexedDB image, and the prior campaign/backstory checks. Pending Electron acceptance: native PDF save and cancel, formatting fidelity, DOCX in Word, image backup/restore and conflict resolution. Additional writing surfaces and fuller DOCX fidelity remain open.

### npm dependency audit

Full npm audit: six moderate entries from one advisory, GHSA-g3hv-75wg-m249 (CVE-2026-118764). The direct finding is minimatch 9.0.9 under @electron/universal and 10.2.6 under app-builder-lib. The five propagated entries are @electron/universal, app-builder-lib, dmg-builder, electron-builder and electron-builder-squirrel-windows. Production-only npm audit: zero findings. ARCANA uses these glob matchers during developer packaging with repository-controlled patterns. No installed-app path from campaign input to the affected matcher was identified. Amplification requires an attacker-controlled pattern entering an affected optimized matching path; remaining exposure is build-time denial of service.

Minimatch 11.0.1 is the advisory's first patched release. Registry metadata for latest Electron Builder 26.18.0 still requires the affected minimatch major versions. No compatible upstream fix was verified. An override would bypass the declared major ranges and npm's suggested Electron Builder 25.1.0 downgrade crosses a major version. Neither change was made. See [the advisory](https://github.com/advisories/GHSA-g3hv-75wg-m249) and [upstream compatibility discussion](https://github.com/electron-userland/electron-builder/issues/10537).

### Phase F Campaign Framework

Session Zero now shows Campaign Type, Scale, Focus and Structure together. Earlier narrative fields and published source metadata remain editable in collapsed details. Existing stored values, custom choices and Advancement-style controls are reused. Manuscript and subsequent headings follow the revised order.

Validation: 39 tests, application checks, production build and diff validation passed. Chromium verified the framework and editor mount. Desktop keyboard and existing-campaign regression checks are pending. Automatic narrative migration and further story modules remain open.

### Phases F and G: existing starting location references

The optional Starting Location control uses stable IDs from the existing campaign location library. It creates no location records and preserves earlier free-text opening locations. A missing referenced location can be cleared; a failed save restores the prior selection. Existing preparation locations already use the campaign resource library, while world-map attachments use a distinct Session Zero catalog. Hierarchy, map links, deletion semantics and Session 1 handoff remain open under the QA-020 architectural review.

Validation: 39 automated tests, application checks, production build and git diff validation passed. Electron testing with existing location records, rollback, restart and backup remains pending.

### Canonical location hierarchy and Session 1 handoff

Campaign Story now manages existing campaign library location records. Parent IDs are optional and reject missing parents and cycles. Editing preserves untouched legacy fields, attachments and permissions. New locations default to DM Only. Map associations use stable map catalog IDs and resource connections use existing entity IDs, without copying blobs or records. Begin the Adventure seeds the linked starting location in newly created Session 1 only.

Validation: location hierarchy and repeat-safe handoff tests pass as part of the 41-test suite. Application checks, production build and git diff validation passed. Electron acceptance remains pending for hierarchy editing, map/resource associations, opening existing campaigns, and Session 1 handoff. Location archival and deletion are documented below. Inverse connection UI, lore Writing Studio and relationship filtering remain open.

### Campaign Story narrative editors

Existing antagonist backstory, story arc description and private secret content now use the shared Writing Studio where records have stable IDs. Records without stable IDs retain their legacy editor. Compatibility fields and separate visibility fields remain in use. Standalone export stays DM-only.

Validation: the 41-test suite, application checks, production build and git diff validation passed. Pending Electron acceptance: create and reopen each row type, check historical data and audience exports, and verify backup restoration. Lifecycle controls, milestones, clues and the unified knowledge view remain open.

### Location lifecycle and legacy story IDs

Locations can be archived and restored. Permanent deletion requires a second action on an archived location and refuses to remove locations still referenced by the campaign, including parent and session references. Archive preserves historical links and stable IDs. Legacy antagonist, story arc, secret, knowledge and task rows acquire IDs when their Session Zero workspace opens. Existing IDs and other fields are retained.

Validation: 41 automated tests, application checks, production build and git diff validation passed. Pending Electron acceptance: legacy migration, archive/restore, blocked deletion and backup restore. Reciprocal connections and graph enhancements remain open.

### Phase H Session Zero Workspace

The main view presents explicit attendance confirmation, the private Writing Studio backed by the existing recap field, and a quick checklist backed by existing task records. Session details, briefings, knowledge, discussion, attachments and reports remain available under expandable tools. Begin the Adventure selects unfinished tasks in the first new session by ID without creating task copies. Earlier attendance and task data are retained, and confirmation does not change publication permissions.

Validation: 41 tests, application checks, production build and git diff validation passed. Electron acceptance remains pending for attendance, notes, optional tools, report edition privacy and Session 1 task reuse. Briefing simplification, unified knowledge, roster history refinements and further handoff integration remain open.

### Additional validation

43 automated tests pass, including new coverage for conservative location deletion and idempotent legacy ID migration. Application checks, production build and git diff validation passed. An isolated Chromium fixture verified that private Session Notes mounts and that explicit attendance confirmation succeeds. Windows Electron acceptance remains pending.

### Phase I Report Studio foundation

The Session Zero preview now offers section choices, three cover styles, and a contents list derived from included sections. Print, native PDF and DOCX consume the same selected audience projection. Player editions require explicit publishing permissions. Entire Party Knowledge alone and private briefing instructions are excluded. Appearance and section choices currently reset on reopen. DOCX is text and headings baseline output; artwork, embedded links, native lists, bulk individual export and full Electron acceptance remain open.

Validation: 43 tests, application checks, production build and git diff validation passed. Privacy sentinels cover knowledge-only and private-instructions content. Pending Electron acceptance: preview, printing, PDF and Word output, and exclusion of unchecked sections across formats.

### Campaign Story lifecycle and progress lists

Antagonists, story arcs and secrets have archive, restore, reorder and guarded permanent deletion controls on existing records. Arcs and secrets have optional milestones or clues. Checking an item changes neither advancement nor revelation nor authorization. Editing/removal of checklist items, duplication, reciprocal connections and the unified knowledge view remain open.

Validation: 43 tests, application checks, production build and git diff validation passed. Electron lifecycle and historical backup tests are pending.

### Phase J Review & Finalize foundation

The dashboard surfaces actionable integrity warnings with section shortcuts. Readiness is derived from saved premise, opening and preparation information and is optional. Removed inferred knowledge review and optional artwork from integrity alerts. Existing explicit completion, report and backup entry points remain. Browser backup messaging indicates initiation without claiming a verified file write.

Validation: 43 tests, application checks, production build and git diff validation passed. Isolated Chromium verified opening the integrity dashboard and the Public Party preview with customization controls. Windows Electron acceptance, asset integrity detail, native backup save confirmation and optional finalization backup remain open.

### Backup restore naming and summary

Restoring a backup with an existing name now assigns a unique Imported suffix. The recovery notification shows session and attachment counts and distinguishes confirmed IndexedDB persistence from an in-memory load. Existing package digest validation and independent-copy restoration are reused. Native backup write confirmation and optional backup at finalization are implemented in the checkpoint below. Windows acceptance remains pending.

Validation: 43 tests, application checks, production build and git diff validation passed. Windows restore naming and recovery acceptance remain pending.

### Native campaign backup

Review & Finalize now offers optional private native .arcana export. The existing package and digest logic feed a sender-restricted Electron save dialog. Success and the reveal action follow a confirmed atomic write. Browser fallback still reports only an initiated download. Restore still creates an independent copy.

Validation: 43 tests, application checks, production build and git diff validation passed. Windows dialog, overwrite confirmation, failure, reveal and restore acceptance remain pending.

### Integration checkpoint: connection projection and Session 1

Party Connections derives a reciprocal location/resource view from saved location links. It offers search, sublocation inclusion and a resource focus filter. It creates no paths or permissions and does not change graph positions. The existing graph and its editable dossiers remain separate UI surfaces for the next integration.

Session 1 Preparation offers to reuse explicitly confirmed Session Zero attendance as planned attendance for current roster IDs. No historical session or actual attendance changes automatically. Starting locations and unfinished tasks continue to use existing IDs.

Validation: 47 automated tests pass, including reciprocal projection, stable current roster handoff and authorized native backup success, cancellation, failure and reveal. Code checks, production build and diff validation passed. Windows workflow acceptance remains pending.

### Windows Electron acceptance checklist

- [ ] Campaign lifecycle: open a v0.0.16 campaign, save and restart, and verify Unicode content, stable IDs, attachment opens and recovery summaries. Use independent synthetic or copied fixtures.
- [ ] Session Zero to Session 1: verify completion and re-review states, explicit attendance, optional tools, Starting Location and task reuse. Compare an existing session before and after creating or preparing another.
- [ ] Campaign authoring and live use: edit locations, map references, story records, dossiers and rich text while offline. Verify shared references after rename, backup/restore and Game Mode entry. Check search, keyboard focus, tooltip placement and narrow layouts.
- [ ] Relationship and knowledge editing: edit from graph and dossier, check history after semantic edits, verify note-only edits remain quiet, toggle fullscreen, and check report permissions after changing character knowledge.
- [ ] Audience review: use distinct private, party and per-recipient sentinels. Inspect preview, print, native PDF and DOCX payloads for each audience and for deselected sections.
- [ ] Backup and recovery: save an .arcana locally, cancel a second save, test a write failure, reveal the saved file, restore as an independent copy, and verify digests and attachments. Also verify older .arcana and .arcana-session packages.
- [ ] Advancement gate: obtain side-by-side acceptance for option styling, keyboard, DM Guide and restore before broad rollout. Optional Break Frequency remains pending a maintainer decision.

### Build size and backlog status

The editor is already lazy-loaded. The current production build still warns on the main renderer and Writing Studio chunks. The large legacy engine and shared Vuetify imports are candidates for measurement before splitting. No chunk threshold was raised and no architecture change was made to silence the warning. The packaging advisory above remains open. The QA register lists all 41 QA items plus BUG-001 and records pending acceptance separately from automated checks. Remaining integration includes graph edits/history, the knowledge matrix, full report fidelity and bulk export, and unconverted attachment surfaces.

### Shared relationship editor

The graph and the relationship dossier list open the same Vuetify editor. It edits the original legacy member link or graph edge in place by stable identity, preserves other properties, and tracks changes to name, status and character visibility. Note-only edits do not add timeline noise. Failed writes restore the previous edge stores. Character visibility never grants publication.

Validation: 47 tests, application checks, production build and git diff validation passed. Electron graph/dossier synchronization, duplicate prevention and history acceptance remain pending. Graph filtering and auto layout remain open. Fullscreen is implemented below.

### Character knowledge quick matrix

Session Zero exposes a Vue quick editor over the existing knowledge entries and character states. State edits preserve explicit visibility, recipients and character-specific text. The advanced entry editor remains available. Secret linkage and cross-workspace reuse are still open.

Validation: 49 tests, application checks, production build and git diff validation passed. New regressions verify knowledge permission independence and semantic relationship history. Electron interaction remains pending.

### Report numbering, preferences and DOCX navigation

Report Studio remembers the theme locally. Selected headings receive consecutive numbering after the audience projection and section selection. DOCX now uses native list numbering and a linked contents list with internal bookmarks. Automated OOXML checks cover numbered/bulleted lists and bookmark links. Images, external hyperlinks, full rich formatting, per-section preference persistence and bulk export remain open.

### Relationship Network fullscreen

Added an explicit fullscreen action to the Relationship Network stage. The browser exit gesture returns to the existing editor. Legacy graph geometry and canonical relationship records do not change. Auto layout and additional graph filters remain open.

Validation: 50 tests, application checks, production build and git diff validation passed. Windows fullscreen, both relationship entry points, knowledge publication independence, and report DOCX links/list rendering remain pending.

### Mission 004 review and regional formats

Reviewed all three inline comments on PR #2 and its review submission. Local checkpoint b2a8cbf preserves the master implementation. The isolated Mission 004 correction is fd0f877. The proposed policy keeps English interface and terminology, uses the OS region for user-facing formatting, and preserves local time zones and locale-independent stored values. Electron keeps Chromium English and obtains the region independently through app.getSystemLocale(). Vue date adapter display uses that region. Typed schedule controls retain the documented ISO/US date and AM/PM/24-hour time input grammar until localized parsing is designed. Day-only formatting uses UTC when displaying an ISO calendar date without converting it into an instant. Backup suffix comparison and file formats are internal. Windows region overrides, picker behavior and collaborator agreement are pending.

### Editable graph filtering

The relationship graph now supports name/type search, location filtering with optional sublocations, and entity focus with optional second-degree neighbors. Filters affect display only. Location matching uses saved resource links; the view hides connections outside the displayed nodes. The independent dossier list remains available.

Validation: 52 tests, application checks, production build and git diff validation passed. The new graph test checks neighborhood depth, location matching and preservation of canonical edges. Windows graph interaction and acceptance remain pending. Additional advanced filters and optional auto layout remain open.

### Advanced relationship filters and layout preview

The graph adds type, status and character-visibility filters and a reset action. Entity Focus can start from the entire graph. Automatic layout is a reversible preview; saved node coordinates and existing edges are retained. Automated coverage verifies filtering and coordinate preservation. 53 tests, application checks, build and diff validation passed. Windows interaction remains pending.

### Shared knowledge editor in Preparation

Preparation Secrets & Clues uses the same knowledge editor as Session Zero. Both write the same foundation entries and leave publication settings untouched. Game Mode and secret-to-entry associations remain open. 53 tests, application checks, build and diff validation passed. Windows acceptance is pending.

### Private report artwork and DOCX media

The Dungeon Master edition reads existing campaign cover and character portrait or token assets. That artwork enters the shared preview and PDF/print snapshot and is packaged as PNG media in DOCX, using local binary ZIP entries. Player editions do not receive artwork or trigger private asset lookups. The artwork projection has a combined 650 KB data-URL budget for PDF IPC; unsupported, missing and over-budget assets are omitted. Automated checks cover audience exclusion and DOCX media relationships. Full rich content and bulk Individual export remain open.

Validation: 55 tests, application checks, production build and git diff validation passed. Electron PDF/printing and Word image layout acceptance remain pending. Main renderer and lazy Writing Studio size warnings remain. The Advancement gate, optional Break Frequency decision and packaging advisory remain in effect.

### Bulk Individual Edition export

Report Studio can save a single ZIP containing separate DOCX files using the default section selection and the selected theme. Each file is projected independently for its recipient before composing the document. Numbered, sanitized UTF-8 filenames avoid collisions inside the archive. Electron validates the sender, prompts for the destination and confirms success only after atomic write. Automated tests cover reserved and duplicate audiences, cross-character isolation, cancellation and write failure. The 57-test suite, code checks, production build and diff validation passed. Native destination and archive/Word acceptance remain pending.

### DOCX links, images and paragraph breaks

Writing Studio DOCX embeds the original local attachment as resized PNG media and preserves HTTP, HTTPS and mailto links. File URLs and unsupported schemes are not written as hyperlinks. Report DOCX now preserves explicit line breaks in projected text. Automated checks cover hyperlink relationships and line breaks. 58 tests, application checks, build and diff validation passed. Full report rich-content projection and Windows Word acceptance remain open.

### Session 1 approved briefing references

Session 1 Story Preparation shows approved briefing fields and explicitly authorized character-specific knowledge from Session Zero. The view reads existing records and excludes private instructions, DM truth and text for other recipients. No data is written or duplicated by opening the panel. Tests cover recipient isolation and retention of original private text.

Validation: 59 tests, application checks, production build and git diff validation passed. Native ZIP save, actual archive contents in Windows Explorer, Word hyperlinks and media, and Session 1 preparation interaction remain pending acceptance. Universal upload feedback and image optimization, remaining narrative migrations, and complete requirement-by-requirement reconciliation remain open. This checkpoint is not the implementation exit.

### Attachment persistence and optimization

Shared portrait, artwork and token imports now optimize oversized JPEGs locally and record the stored WebP filename, MIME type and size. Animated-capable formats and detailed maps keep their original bytes. Codec failure falls back to the original. The later-session PDF replacement and reviewed document import check persistence and restore prior metadata/content on failure. Original blobs remain available to existing references.

Opening Narration now uses Writing Studio while retaining its original Markdown field and Session 1 compatibility. Other editor and report migrations remain open.

Validation: 60 tests, application checks, production build and git diff validation passed. Electron testing of actual JPEGs, later-session sheet replacement and document rollback remains pending.

### Resource attachment staging and review

Resource forms now show preparation feedback, defer success until the metadata save resolves, and reuse the in-memory resource on retry. The resource form still retains unsaved changes in memory after a write failure. Shared import and later-session sheet paths preserve prior attachment references on failure.

Validation: 60 tests, code checks, production build and git diff validation passed. Current evidence covers optimizer filename, byte metadata and fallback; the Windows resource form and storage failure workflows remain pending. All 41 QA rows and BUG-001 remain in the register; several implemented areas had stale status rows corrected here. An exhaustive acceptance-criterion audit and implementation exit remain pending.

### Resource save rollback and rich report projection

Resource creation now stages its initial selection without queueing an early save. The resource form then commits its metadata once and restores earlier records and selection if that write fails. Staged files stay available for retry. The test verifies creation does not trigger the early write; full dialog rollback and cancellation are still pending Windows acceptance.

The DM report projects validated rich documents for Campaign Manuscript, Opening Narration and Session Notes if saved Markdown matches the rich record. Preview, print and PDF share the resulting HTML, and DOCX uses the same selected rich source. Malformed or stale documents fall back to existing Markdown. The regression verifies that supplying private rich content cannot inject it into either player edition. Inline Writing Studio images in these report sections still use fallback labels. Artwork on the report cover uses the existing media path.

### Remaining work by exit category

| Category | Requirement and evidence |
| --- | --- |
| Functional implementation gaps | QA-002/003/011/012: per-file progress and remaining specialized upload paths. Shared importer and resource commit live in src/legacy/arcana-engine.js; focused coverage in tests/attachment-workflows.test.cjs. |
| Functional implementation gaps | QA-017/018/037: remaining editorial fields and nested rich report records, inline report images and format fidelity. See src/composables/reportWriting.js, src/composables/writingExport.js and tests/report-pdf.test.cjs. |
| Functional implementation gaps | QA-019/020/025?029/032: lifecycle, inverse reference controls, graph portraits and relationship categories, and Game Mode knowledge links. See WritingWizard, CampaignLocations and tests/knowledge-relationships.test.cjs. |
| Functional implementation gaps | QA-023/030?036: further approved workspace and handoff refinements. Session 1 references the existing approved briefings and tasks; report/privacy tests do not substitute for full handoff coverage. |
| Manual acceptance | Windows Electron and Word, including native report formats, backup, offline restart and all existing workflow checks above. The interactive app was not launched during finalization. |
| Documented dependency | QA-016 broad rollout remains gated on Advancement visual acceptance. |
| Maintainer decision | QA-014 Break Frequency remains optional. Mission 004 regional policy is still subject to collaborator review. |
| Stabilization | Vite main and writing-document chunk warnings and the packaging advisory remain documented above. |

Validation: 62 tests, application checks, production build and git diff validation passed. The register covers QA-001 through QA-041 and BUG-001; exhaustive criterion-level reconciliation is still pending. Implementation exit is not satisfied.

### Closure checklist

See [REMAINING_IMPLEMENTATION.md](REMAINING_IMPLEMENTATION.md) for the functional inventory and separate acceptance gates. F12 closed. F01 and F04 advanced. Validation: 65 tests, application checks, build and diff check passed. No native application was launched.

### Checklist execution

The acceptance cross-check now maps all QA items and BUG-001 to the remaining checklist and manual evidence. Resource, sheet and document feedback and nested DM report projection advanced. F01 and F04 remain partial. 66 tests, checks, build and diff validation passed. No interactive app was opened.

### Sequential upload validation

Resource, sheet and reviewed document uploads share a persistent progress component and prevent replacement of a selected source while committing it. The synthetic campaign restore fixture verifies an inline image shares the remapped artwork, token and map asset and preserves bytes. F01/F04 remain partial. 66 tests, checks, build and Git diff validation passed.

### F01 functional closure

Verified shared attachment picker validation and cancellation and the actual Resource save handler rollback/retry. Persistent progress and confirmed feedback are implemented. Automated validation passed; native workflow acceptance remains pending.

### F04 export validation

Added matching report HTML styling for tables, quotes and preformatted text. DOCX fixture verifies native marks and paragraph formatting, selected image inclusion, and fallback for excluded images. Full synthetic HTML/DOCX parity remains open. Validation: 70 tests, checks, build and diff check passed.

### F04 functional closure

Actual HTML and DOCX renderers passed the isolated headless nested record fixture, including selected media, missing/oversized fallback and formatting. Audience-isolation tests remain passing. Windows Electron and Word acceptance remain pending.

### F02 functional closure

Cover, portrait and token optimization now share static PNG/WebP identification and preserve animation. Tests cover static and animated fixtures and codec fallback. Actual image appearance remains manual acceptance. 71 tests, checks, build and diff validation passed.

### World manuscript migration

World & Setting uses Writing Studio over the existing worldNotes field and preserves existing import and link paths. The bridge is scoped to Session Zero. F03 remains open for location lore and applicable journal/briefing editor parity. Validation: 72 tests, application checks, production build and Git diff check passed.

### F03 functional closure

World, location, journal and briefing narrative migrations write through their existing records. Persistence/rollback and unchanged visibility and attachment references are covered by tests. 73 tests, checks, build and diff validation passed. Windows interaction remains pending.

### F05 functional closure

Audience and session-specific section preferences survive source reordering; bulk exports respect each recipient?s saved rules. DOCX adds cover pagination and palette treatment. 74 tests, application checks, build and diff validation passed. Word and Electron appearance remain manual acceptance.

### F06 functional closure

Party Management in Preparation changes campaign roster status without changing actual attendance or combat. Regression tests cover status defaults, rollback and successful save. 75 tests, application checks, production build and git diff validation passed.

### F07 functional closure

Map reverse associations share the campaign location data. Linked map deletion is guarded and duplication does not write asset bytes. 76 tests, checks, build and diff validation passed. Windows interaction remains pending.

## Continuation

Phase C remains open. Continue shared attachment feedback beyond the current import path, and validate the implemented campaign-map assignment in Electron. Location linking must follow the shared QA-020 contract. Complete image and backup round-trip acceptance with a disposable campaign copy.

Phase D has started with QA-009 and QA-013. Continue QA-001 Electron acceptance and its QA-038/039 integration; keep existing visit flags independent. QA-010 depends on character attachment and Writing Studio compatibility. Confirm QA-014?s proposed removals before deleting any active field. Phase E has started. Continue its open items and use shared resource IDs before dependent Phase F through J work.

The Advancement rollout remains gated on Electron visual and backup acceptance. Pending Electron checks are recorded above and do not block independent implementation.

### F08 functional closure

StoryRecordActions.vue and the existing engine operations support NPC linking and explicit dossier duplication. story-records.test.cjs covers save rollback, privacy and guarded deletion. Windows acceptance remains pending.

### F09 functional closure

The Campaign Manuscript includes a private, read-only planning panel with premise, conflict and narrative architecture. Campaign Framework remains the editing surface. Electron layout acceptance remains pending.

### F10 functional closure

Session 1 Preparation references the original private Session Zero opening and formation plan without duplicating records. Tests cover rich markup, image scope, optional and multiple scenes, repeat reads, historical sessions and permission sentinels. Electron acceptance remains pending.

### F11 in progress

Report structural groups follow the composed report order. Application fallback numbering and historical progress fixture checks remain open. 80 tests plus checks, build and diff validation passed.

### F11 functional closure

Session Zero story headings and report groups derive display numbers from visible order. The restored progress fixture verifies that underlying IDs and authored text remain intact. Electron acceptance remains pending.

### F13 in progress

Secret-to-knowledge linking reuses existing entries and does not inherit permissions or state. Matrix reverse navigation and Game Mode history remain open. 82 tests, checks, build and Git diff validation passed.

F13 now projects reverse links and private reveal events in the Matrix. The revelation regression covers rollback, repeat suppression, JSON restoration and an unchanged exclusive recipient. The Game Mode integration and campaign backup fixture remain outstanding. 83 tests, checks, production build and diff validation passed.

### F13 functional closure

The synthetic Game Mode and campaign package round trip verifies shared knowledge, private revelation history, rollback and stable references. Electron acceptance remains pending.

### F14 in progress

Relationship Network loads scoped local attachment portraits through Vue. Original dossier notes and timeline are visible in the shared edge editor, alongside structured changes. Portrait ID selection and remapping are covered; editor parity and complete five-node backup round-trip evidence remain open. 85 tests, checks, build and Git diff validation passed.

### F14 functional closure

The five-node graph and dossier integration uses the actual edge transaction and campaign package workflow. Automated coverage includes portrait/token reuse, stable IDs, permissions, historical timeline and positions. Electron visual acceptance remains pending.

### F15 in progress

Network filter changes now refresh Connection Dossiers from the same graph projection. Location roles, story-arc membership, and their combined filter tests remain outstanding. 86 tests, checks, build and Git diff validation passed.

### F15 functional closure

Location-role, entity-type and story-arc filters are available in the shared graph and dossier view. Legacy links remain usable without a role. Electron acceptance remains pending.

### F16 in progress

Character Briefings now open from the Session Zero roster in their own panel. Existing fields, saved text and publication controls are reused. Per-character editor consolidation and acceptance fixtures remain open. 87 tests, checks, build and Git diff validation passed.

### F16 functional closure

Character Briefings use the existing rich document and Markdown fields. Approval writes are reversible on failure and preserve private instructions. Report and projection tests verify character isolation. Electron acceptance remains pending.

### F17 in progress

Session Zero surfaces planned logistics separately from recorded attendance and shows historical roster IDs. Explicit application of suggestions and the backup regression fixture remain outstanding. 88 tests, application checks, build and diff validation passed.

### F17 functional closure

Session Zero can explicitly apply optional planned logistics to blank actual fields. Historical roster IDs and confirmation remain separate. 89 tests, checks, build and diff validation passed. Windows acceptance remains pending.

### F18 in progress

A compact quick decision entry writes to the existing private decision log. Discussion Guide hints, compact task details and targeted F18 tests remain outstanding. 89 tests, checks, build and diff validation passed.

### F18 functional closure

Discussion and task operations use existing records. Availability never confirms a discussion. Engine tests cover old metadata, explicit discussion, reversible completion and failed-save rollback. Windows acceptance remains pending.

### F19 and F20 in progress

Review now projects saved artwork and nonblocking missing asset/endpoint notices. Native backup receipts include a confirmed write timestamp. Exact review navigation, complete integrity coverage and session package restoration are still open. 91 tests, checks, build and diff validation passed.

### F19 and F20 verification progress

Review projection and session continuity import fixtures pass. Actual mounted review navigation and the complete export-driven session and tampered campaign fixtures remain outstanding. 93 tests, application checks, production build and Git diff validation passed. Exit criteria remain unmet.

### F19 and F20 functional closure

Mounted dashboard navigation and export-driven session recovery pass. The campaign checksum rejection fixture verifies zero metadata and attachment writes before restore. 94 tests, application checks, production build and Git diff validation passed. The functional checklist is closed. See IMPLEMENTATION_EXIT_REPORT.md for manual acceptance, decisions and stabilization.
