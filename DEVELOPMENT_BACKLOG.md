# ARCANA — Master Development Backlog

**Project:** ARCANA — Dungeon Master Companion
**Baseline:** v0.0.16 · Session Zero UX Audit · 2026-11-28
**Scope:** QA-001–QA-041
**Repository:** `https://github.com/gkarelasmec/arcana-dm-companion`
**Audience:** Maintainers and Codex
**Status:** Design backlog; not an implementation or acceptance-test completion report.

> Prepare less. Play more. **Minimum Input — Maximum Utility.**

## 1. Purpose and working rules

This backlog consolidates the Session Zero design review into a durable development reference. It is not permission to implement all changes at once. Implement one approved mission or bounded work package at a time, on a dedicated branch, after reading the current `AGENTS.md` and auditing the existing code. Preserve working functionality. Do not introduce a second store or duplicate an existing feature merely because the desired UI has a new name.

### Permanent design principles

- **Minimum Input — Maximum Utility:** every input must justify its existence. Ask whether the data is necessary, already available, safely derivable, useful at the table, and obtainable with fewer actions. Optional tools must never become mandatory paperwork.
- **Single Source of Truth:** create once, reference anywhere. Use stable resource IDs, not copied names or duplicated records. Distinguish the resource itself, its relationships, its presentation and its visibility.
- **Progressive Disclosure:** keep common actions immediately available; place advanced settings, filters and guidance behind optional controls. Avoid enormous forms, nested accordions and repeated descriptions.
- **DM Control:** no forced narrative structure, no required antagonist, no automatic level-up or narrative revelation based on a checklist. Manual confirmation is distinct from a populated field or visited screen.
- **Automation First:** reuse existing data and derive views where safe; never infer consent, actual attendance, discussion completion, character knowledge or publication approval from the existence of data.
- **Unified UI:** Vue and Vuetify for new or migrated UI, centralized Gothic Fantasy / Modern Dark theme, existing MDI SVG icons. Follow the current `AGENTS.md` migration policy and preserve engine/bridge contracts. The existing Advancement dropdown is the mandatory visual reference, not a new stylistic interpretation.
- **English Interface — Multilingual Content:** US English interface, Unicode user content, local time zone. Separate display labels from stored values; do not silently translate campaign content.
- **Offline First:** desktop PC / Electron, local assets and local data. No new accounts, external service or runtime CDN dependency. Physical dice only.
- **Privacy by Default:** DM-only content is private unless explicitly authorized for an intended audience. Character knowledge and report authorization are different concepts. Player Screen, public/individual reports and exported assets must enforce this distinction.
- **Backward Compatibility:** preserve existing campaign records, stable IDs, attachment references, legacy values and package compatibility. Never destroy old data merely to remove an input from the UI. Migrations must be tested on copies, idempotent where applicable, and reversible through backups.
- **Dynamic Numbering:** displayed section numbers come from the actual ordered structure, never from hard-coded historical IDs. Keep navigation, screen headings, progress and generated reports consistent.

These are the agreed design direction. When explicitly instructed, consolidate applicable permanent rules into `AGENTS.md` without overwriting existing instructions or unrelated changes. This file does not itself modify that file.

## 2. Baseline and release gates

Latest reported checkpoint (not a live repository inspection): branch `feature/english-language-standardization`; commit `2571399` (`Standardize ARCANA interface and locale to US English`); 7 files, 461 insertions, 428 deletions. Push succeeded and the user reported creating the PR. Merge and PR number are not verified. The previous base was `aa42808`. Automated tests 10/10, code checks (16 JS, 26 Vue), build and diff check passed according to the Codex checkpoint. The Vite >500 kB chunk warning remains (reported main chunk 613.69 kB). Do not treat this as current remote state; fetch and verify before any new branch.

Reported stack: Vue 3.5.46, Vite 7.3.8, Electron 45.5.0, `@mdi/js` 7.4.47. Vuetify not installed at the checkpoint. Multiple Vue mounts: `src/main.js`, `src/screens/screenOutlet.js`, `src/composables/uiBridge.js`; legacy `src/legacy/arcana-engine.js`, `src/styles/arcana.css`. Existing engine owns campaign persistence; separate IndexedDB asset storage. Electron uses `arcana://app`; browser and desktop profiles differ. Verify all paths/versions in the current checkout.

### Mission 004 — outstanding acceptance tests (before merge)

- [ ] Verify XP budgets display en-US separators and unchanged calculations.
- [ ] Verify Start Session workflow, tooltip and dropdowns in Electron; investigate whether `Game Mode · future` legacy copy is reachable before changing it.
- [ ] Capture the current Advancement field: closed/open, selected/unselected, focus/hover, DM Guide on/off; record exact CSS and behavior for the future pilot.
- [ ] Export a private `.arcana` backup with attachments; import into a safe test copy; verify save/restart/search/open assets/re-export/re-import and existing `Morally Grey` values.
- [ ] Verify `.arcana-session` export/import according to its existing contract; do not confuse with a full campaign backup.
- [ ] Generate actual PDF and DOCX files; visually check English/Greek content, Unicode copy/extraction (also other scripts/emoji where supported), local timestamps and intended audience privacy. Known DOCX XML Unicode checks are not a substitute for visual validation.
- [ ] Confirm latest remote `main`, PR diff, maintainer review and merge readiness. Do not mark an unperformed check as passed.

Known exceptions: `Morally Grey` remains a legacy stored value and label until its UI migration (future display `Morally Gray` with stored compatibility); native Windows dialogs may follow OS language. Existing Greek search normalization `ς` → `σ` must remain. A screenshot alone does not prove persistence or full acceptance.

### Change-control gates (every mission)

1. Fetch and verify branch/working tree. Never overwrite another maintainer's work; no unrelated refactor. Establish a test campaign/backup before data migrations.
2. Inspect current implementations, data ownership, import/export, report visibility and dependency compatibility; report blockers and proposed deviations before implementation.
3. Implement the smallest coherent approved slice. Keep lockfiles consistent. Do not install new dependencies without a justified choice and maintainer approval for that mission.
4. Add/update targeted automated tests, including migration and privacy regression tests where applicable. Run `npm.cmd test`, `npm.cmd run check`, `npm.cmd run build` from the app directory and `git diff --check` from the repository. Verify Electron and relevant offline paths manually. Existing warnings must be disclosed; new warnings/regressions investigated.
5. Provide changed files, behavior changes, test results, manual checks still outstanding, risks and GO/NO-GO. Use a separate commit/PR and maintainer review. Do not auto-merge or claim tests passed without evidence.

## 3. Roadmap and dependency order

Mission numbers are planning identifiers, not release versions. Exact branch names after Mission 005 are suggestions and can be adjusted by maintainers. Dependencies take precedence over numeric order; an enabling technical slice may precede a dependent mission without expanding its scope.

| Mission | Scope / QA IDs | Gate / dependency |
|---|---|---|
| 004 | English Language Standardization — 004 | Complete acceptance tests and review/merge first. |
| 005 | Vuetify Foundation & Design System — 006, 015, 016, 024 | Dedicated `feature/vuetify-foundation`; pilot before global rollout. |
| 006 | Campaign Map Library — 005 | After foundation; reuse asset store; coordinate with 007. |
| 007 | Universal File Management — 002, 003, 007, 008, 011, 012 | Implement shared attachment primitives before dependent map/artwork work if required. |
| 008 | Session Zero Foundation Redesign — 001, 009, 010, 013, 014 | Foundation and relevant file primitives; link finalization later. |
| 009 | Universal Writing Studio — 017, 018 | Editor migration/round-trip tests before removing previews. |
| 010 | Campaign Story Redesign — 019, 021, 022, 023, 025, 026 | Writing Studio; reuse existing records; coordinate shared links/knowledge with 011. |
| 011 | Campaign Knowledge Base — 020, 027, 028, 029, 032 | Architecture review first; shared ID/link and privacy contracts may be needed before 010 completes. |
| 012 | Session Zero Workspace — 030, 031, 033, 034, 035, 036 | Earlier shared data, editor, knowledge and location contracts; inspect Session 1 first. |
| 013 | ARCANA Report Studio — 037 | Stable content and permission model; preserve existing export contracts. |
| 014 | Campaign Finalization — 038, 039, 040, 041 | Explicit completion, shared reports and tested storage. |
| 015 | Session Zero Regression Testing — all | End-to-end acceptance, upgrade/restore, privacy and offline verification. |

**Status legend:** APPROVED = user-approved design, not implemented; PROPOSED = requires confirmation or detailed design approval; INVESTIGATE = observation, not yet a confirmed bug; CONDITIONAL = direction retained, architecture/overlap to be evaluated; ACCEPTANCE = implementation reported, manual acceptance outstanding. The simplified Workspace supersedes the earlier six-panel form proposal. QA-019 reuses existing antagonists; QA-028 retains both synchronized views. Do not implement superseded drafts.

## 4. Detailed backlog

### QA-001 — Explicit Section Completion & Progress Tracking
**APPROVED · High · M008/M014 · Depends on QA-024, 038, 039**

Observed: visiting all seven sections yielded `7 of 7 sections reviewed` even with unfinished preparation. Distinguish visitation, explicit completion and automatic integrity.

- Add `Mark as Done` in the upper-right of every Session Zero main section; switch to `Completed` with an obvious `Reopen`/undo action. No locking or required filling of optional fields.
- Sidebar progress: `n of 7 sections completed` with completion icons and dynamic denominator. Foundation Review automatically shows the same state per section and offers Edit/Confirm/Reopen. Use one shared persisted state keyed by stable section ID, not display number.
- Visiting/Skip Step must not mark complete. Existing reviewed/visited flags must not silently become completion confirmations. On material edit after confirmation, show a re-review indication; keep the last explicit state unless DM reopens (exact edit policy to be documented). Reuse in later session prep where useful.
- An incomplete confirmation count is a warning, not by itself a finalization blocker; distinguish true integrity blockers.

**Acceptance:** mark/reopen from either view updates the other immediately, survives save/restart/backup/restore, and never marks a mere visit as done. All seven can be confirmed with optional fields empty. Reordering sections preserves confirmations.

### QA-002 — Automatic Image Compression
**PROPOSED · M007 · Shared with QA-005, 011, 012**

Observed: an oversized cover was rejected at 2 MB; converting to JPG manually worked. Investigate limits per upload type and offer safe automatic optimization for oversized supported images. Preserve aspect ratio and transparency where needed; keep adequate map/portrait readability, do not silently alter original user files, and do not indiscriminately downsample PDFs or detailed maps. Expose clear feedback and failure reason; retain existing accepted asset if replacement fails.

**Acceptance:** oversized test cover can be accepted via optimization within validated limits; transparent token and detailed map retain required quality; failed conversion does not lose the previous file; optimized image survives backup/restore. Document size/quality policy rather than invent universal limits.

### QA-003 — Uploaded File Status
**PROPOSED · M007 · Depends on QA-012**

Native `No file chosen` can appear although an asset is already stored. Show persisted asset filename, size where available, saved status and appropriate open/replace/remove actions separately from the temporary file chooser.

**Acceptance:** saved asset visibly remains after navigation/restart; selecting a new file is distinguishable from an existing attachment; failure/cancel leaves saved asset status accurate.

### QA-004 — English Language Standardization
**ACCEPTANCE · M004**

Reported implementation: US English interface/dropdown descriptions, HTML/Electron locale, date/time and XP formatting, notifications, permanent language policy; multilingual data and Greek search normalization retained. Do not translate stored user content. Keep local time zone and existing date/time semantics; separate legacy values from future display spelling. See section 2 for remaining acceptance checks and known exceptions.

**Acceptance:** tests and actual Electron workflows pass; Unicode report/export and package round-trip verified; PR reviewed and merged by maintainers. No claim of merge yet.

### QA-005 — Campaign Map Library
**APPROVED direction · High · M006 · QA-002, 012, 020**

Replace the single-world-map replacement workflow with a reusable campaign map library. Allow multiple world, regional, settlement and other maps, with optional categories; multi-select/drop files, independent preview/open, rename, delete, replace, and reuse from other screens. No arbitrary map count limit. Reuse existing Blob store and map/battlemap functionality; avoid copying bytes merely to link a map. Preserve current single map as an existing record. Connect to locations when shared contracts exist.

**Acceptance:** add at least three maps, independently view/rename/replace/remove one without altering others; restart and backup/import preserve IDs and files; old one-map campaign loads correctly. Failed upload is non-destructive. Verify map/battlemap functionality and offline assets.

### QA-006 — Tooltip Positioning
**INVESTIGATE · M005**

Observed possible right-edge overflow. Inspect existing positioning, clipping, native dialog stacking and scrolling. Adopt shared Vuetify tooltips where migrated; keep DM Guide content meaningful and keyboard accessible.

**Acceptance:** right/bottom edges, resized Electron window, scroll, dialogs and Focus Mode display readable tooltips within viewport; keyboard focus works and no overlay intercepts unrelated actions.

### QA-007 — Character Backstory Extraction
**INVESTIGATE · M007 · QA-010, 012**

Imported official PDF returned basic fields but backstory appeared blank. Determine whether the relevant PDF has backstory content in supported fields and whether parser can extract it. Do not invent content or overwrite manual edits. Keep source PDF linked and allow review of extracted data, distinguishing successful storage from partial parsing.

**Acceptance:** known populated and blank PDF fixtures produce accurate outcomes; unsupported fields clearly reported; manual backstory survives re-import unless DM confirms replacement; attachments and other extracted fields preserved.

### QA-008 — Character Import Feedback
**PROPOSED · M007 · QA-007, 012**

Normalize field names and capitalization in messages such as `Read 7/7 fields: alignment, Name, background, Class...`. Use concise, human-readable labels, accurately count fields, show missing/unsupported fields without claiming full import success.

**Acceptance:** full and partial imports show correct counts/consistent names; no misleading success if parsing or storage fails.

### QA-009 — Character Status Automation
**APPROVED · High · M008**

Remove Status input from Session Zero PC creation; new PCs default to Active; manage lifecycle later through Party Management. Preserve existing statuses and stored values, especially inactive PCs. Separate PC and NPC semantics; do not show `The NPC is actively involved` for a PC. Audit dependencies before moving the field.

**Acceptance:** new PC active without input; existing inactive PC stays inactive on edit/restart/import; appropriate status controls remain available later; attendance and combat do not confuse status with actual presence.

### QA-010 — Character Dossier Simplification
**APPROVED · High · M008 · QA-007, 011, 017**

Only four groups: Character Sheet & Basic Information; Backstory (write/import); Portrait & Token; DM Private Notes. Remove separate appearance, personality, origins, defining events, motivations, personal goals, ideals/bonds/flaws, allies/rivals, organizations, locations, secrets, hooks, unresolved questions from the active form. Preserve their old data, with safe accessible migration to relevant content/links or legacy recovery; do not concatenate private text into player-authorized fields. Reuse backstory and existing resources rather than ask again.

**Acceptance:** create/import a PC with no redundant form fields; old rich dossiers remain readable/recoverable, attachments/links intact, no duplicate storage or authorization leakage. Use the existing editor until QA-017 is available; do not block the whole simplification on editor replacement.

### QA-011 — Human-readable File Types & Artwork/Token Reuse
**PROPOSED · M007 · QA-012**

Display file types as `PNG, JPEG, WebP` rather than raw MIME strings; keep real MIME/extension validation. Offer reuse of suitable portrait/artwork as token (with optional crop/preview as appropriate) instead of a compulsory second upload. Preserve separate token selection and artwork multiplicity; do not create duplicate binary storage without need.

**Acceptance:** labels match accepted types; unsupported files rejected correctly; existing artwork can be referenced as token, separate token remains possible; replacing artwork does not unexpectedly destroy token or other references.

### QA-012 — Universal File Upload Feedback
**APPROVED · High · M007**

Every file upload surface must indicate processing where needed, actual persistence success, failure reason, filename/size and per-file batch results. Distinguish stored attachment from successful content extraction. Reuse central notifications; Vuetify file input/snackbar/alert/progress where appropriate. Success messages can auto-dismiss; important failures remain actionable.

**Acceptance:** success appears only after save; invalid/oversized/unreadable/storage failure handled; mixed batch shows individual outcomes; cancel is not failure; retry preserves previous data. Audit all upload surfaces, not just Session Zero.

### QA-013 — Content Boundaries Redesign
**APPROVED · High · M008**

Replace separate large Lines and Veils textareas with one compact optional matrix. Eight initial topics: Graphic Violence & Gore; Body Horror; Torture; Sexual Content; Sexual Violence; Harm to Children; Animal Cruelty; Suicide & Self-Harm. Per topic: Allowed, Veil, Line; initial state unselected (not consent). Custom topics without arbitrary count cap; optional notes, editable choices. No need to name who raised a boundary. Preserve existing free-text data; do not guess classifications when migrating. **Additional Agreements & DM Notes remains exactly as a free-form field**, and Player Expectations, Table Etiquette, Safety Tools and Safety Tool Guide remain.

**Acceptance:** all topics may remain unanswered; selecting/reopening a value works; custom entry add/edit/remove; legacy lines/veils safely available; no automatic sharing or consent inference; existing Additional Agreements field unchanged.

### QA-014 — Session Logistics Simplification
**PROPOSED · M008 · QA-015**

Keep Session Frequency, Preferred Days, Starting Time, Session Duration. Bring Minimum Players Required into the main area; use validated values relative to party size while preserving optional unset state. Keep Play Format, Session Location, Absence Policy and Additional Notes in optional details. Proposed removal of standalone Break Frequency: preserve existing value in notes or recoverable legacy field. Do not automatically enforce session attendance or absence policy without the DM's control.

**Acceptance:** basic scheduling is fast; advanced details collapsed; values survive migration; minimum-player configuration is consistent with attendance checks. Confirm removal of Break Frequency before coding.

### QA-015 — Unified Date, Time & Weekday Pickers
**APPROVED direction · M005**

Replace awkward native Chromium selectors throughout ARCANA. Reusable `ArcanaDatePicker.vue`, `ArcanaTimePicker.vue`, `ArcanaWeekdayPicker.vue` (names proposed). Vuetify date/calendar and time controls or composited Vuetify controls after compatibility review. Seven direct Mon–Sun buttons with multi-select for preferred days. Clear calendar, keyboard input, readable hour/minute controls, optional quick time chips; no mandatory default date or time. en-US display, local zone, preserve stored representation and date-only semantics.

**Acceptance:** test empty/typed/selected values, multiple weekdays, keyboard/focus, narrow window, 12-hour AM/PM handling and date boundaries/DST; existing values round-trip without day/time shifts; desktop works offline. Confirm exact picker API against chosen Vuetify version.

### QA-016 — Unified Dropdown Design
**APPROVED · High · M005**

Mandatory visual reference: **Session Zero → 02 Rules & Configuration → Advancement**. Match actual existing UI colors, borders, spacing, typography, focus, selected/hover/unselected indicators and meaningful guide descriptions; remove unwanted tiny green unselected symbol and redundant descriptions such as `Monday` under `Monday`. Do not invent a new visual style. The Codex code review noted a green selected indicator in existing Advancement; capture screenshots and distinguish selected vs unwanted unselected states before styling. Prefer reusable Vuetify select/autocomplete/combobox with single, multi and custom values; use chips only when appropriate. Weekdays use QA-015 direct buttons.

Technical pilot: existing `progression` field, `Milestone`, `Experience points`, `Other / undecided`, custom and empty. Active legacy `rulesHTML()`/`field2()`/`enhanceSmart11()` path and `WritingWizard.vue` v-html; audit all Vue mount contexts and delegated event handling. Migrate narrowly through Vue/bridge; no double save or lost input. Preserve DM Guide, Unicode/IME, filtering and keyboard behavior.

**Acceptance:** approved side-by-side reference screenshots; no visual regressions or missing help; pilot persists across restart and old backup import. Dropdown overlays work inside/outside native dialogs, with scroll/zoom/focus. Rollout only after pilot passes, eventually across all app dropdowns.

### QA-017 — Universal Writing Studio Enhancement
**APPROVED · High · M009**

Provide a reusable WYSIWYG editor with Vuetify toolbar: font family/size, H1–H6, bold/italic/underline/strike, text color/highlight, alignment, indentation/line spacing, bullets/numbered lists/checklists, quotes/dividers, images, tables, links, clear formatting, undo/redo, find/replace, fullscreen/focus, optional read mode, word count and autosave. Preserve write/import routes and review extracted content before applying; integrate resource links (characters, NPCs, locations, quests, items). Support Markdown, DOCX and PDF exports with documented format limitations; rich features unsupported by Markdown must not silently disappear from the canonical saved document. Use across substantial narrative fields (manuscript, backstories, session prep, journals, appropriate report editing), not force a full toolbar on every tiny input. Tiptap is a candidate, not an approved dependency; review compatibility, licensing, offline packaging, existing Markdown round-trip, security/sanitization and export implementation first.

**Acceptance:** rich text/Unicode/linked local assets save, reopen and survive backup/restore; old Markdown imports without silent loss; repeated editing/export works; undo/redo and keyboard shortcuts function; HTML and links sanitized; no private resource leakage into public exports. Document any lossy export behavior and keep original content. No network dependency.

### QA-018 — Global Formatted Preview Removal
**APPROVED · High · M009 · Depends on QA-017**

Remove redundant separate `Formatted Preview` panels throughout ARCANA after the WYSIWYG replacement works. Keep optional Read Mode, Focus/Fullscreen, import extraction review, and genuine report/print/PDF previews. Preserve content and existing formatting, not merely hide lost data.

**Acceptance:** editor shows formatted content directly across migrated workspaces; no duplicated preview; existing documents remain readable/editable; reports and import-review previews still available.

### QA-019 — Campaign Antagonists & Adversaries
**APPROVED · High · M010 · QA-017, 018, 020, 026, 028**

Use existing `08.5 — Antagonists & Major Forces` records and add/remove mechanism, not a second antagonist registry. Present one DM-only section in Campaign Story. Retire separate `Imported notes · optional` only after preserving its contents (do not assign old free text to a specific antagonist without confirmation). Start with zero entries; no arbitrary count or single main-villain constraint. Support Add, Edit, Delete (confirm), Duplicate, Reorder, Archive and Restore, throughout campaign lifecycle. Deleting an antagonist must not cascade-delete linked NPCs, locations, quests or other independent resources.

Each antagonist dossier:
- Basic Information: Name (only required input), optional Title/Alias, Type (Main, Secondary, Local, Personal Rival, Hostile Faction, Custom), Status (default Active; Defeated, Deceased, Missing, Redeemed, Custom), optional Portrait/Artwork.
- Story & Motivation: shared Writing Studio, write/import. Optional guide prompts: identity/background, motivation, goals, methods/resources, weaknesses, secrets, party relationship, consequences of inaction. Not separate mandatory form fields.
- Connections: link existing Locations, NPCs, Factions, PCs, Quests, Items/Artifacts and other Antagonists through shared resource IDs; inverse references automatically shown. An antagonist who is already an NPC must be referenceable without creating a duplicate entity.
- DM Private Notes: free-form future ideas and twists.

Migrate existing Motivation, Role, Backstory, Goals & Weaknesses to appropriate story content; Relationship to Party to connections where unambiguous, otherwise keep original notes; Visibility and Secrets & Notes must preserve meaning and privacy (do not downgrade authorization or blindly turn historical visibility into plain text). Retain portrait and stable IDs. Preserve old information in a recoverable form if conversion is uncertain.

**Acceptance:** zero, one and multiple main/local antagonists work; add/edit/duplicate/order/archive/restore/delete independently; links stay correct after rename and reopen; no cascading deletion of shared resources; existing antagonist/imported notes and images survive; DM-only content absent from unauthorized outputs.

### QA-020 — Campaign Location Registry
**CONDITIONAL · High · M011 · QA-005, 019, 023, 027–029, 036**

Retained design direction, not yet a finalized architecture or placement. Audit existing location/map systems before building anything new. One campaign-wide registry with optional parent/child hierarchy and no mandatory world/kingdom/region structure. No arbitrary location count/depth limits; prevent cycles and invalid parent links. Allow an inn as first entry. Only Name required; optional Type (World, Kingdom, Region, City, Village, District, Building, Dungeon, Landmark, Wilderness, Plane, Custom), parent, artwork, maps/battlemaps, Description & Lore (Writing Studio), Connections, DM Private Notes.

Add/edit/delete with confirmation, duplicate, archive/restore, move parent, add sublocation, search, link/unlink. Define deletion handling for child locations and references before executing; no cascading deletion of unrelated resources. Connect PCs, NPCs, antagonists, factions, quests, events and maps; distinguish current location, origin, residence, affiliation or other relation. Reuse in World & Tone, Campaign Story, Party, session prep, Game Mode, Map Library and Journal. Share one data model, not separate screen-specific lists.

**Acceptance:** after architecture approval, create nested locations and stand-alone location; move/rename with references intact; prevent hierarchy cycles; filter parent/subtree; link a resource once and see reciprocal references; backup/restore and old location migration preserve data; no duplicate records or unauthorized visibility. Until approved, dependent UI must use existing data or an adapter, not invent a competing registry.

### QA-021 — Narrative Foundation Simplification
**APPROVED · High · M010 · QA-017, 022**

Reduce former nine fields to Campaign Scale and Narrative Focus only, and only if not already represented elsewhere. Move Premise/Details, Central Conflict/Details, Stakes, Story Synopsis and Objectives to the Campaign Manuscript with optional Writing Guide questions. Suggested Scale options: Local, Regional, Kingdom-wide, Continental, World-wide, Multiversal, Custom. Focus multi-select examples: Exploration & Discovery, Mystery & Investigation, Political Intrigue, Character Development, Combat & Adventure, Horror & Survival, Moral Dilemmas, Epic Heroism, Custom. No required answer.

**Acceptance:** no repeated narrative inputs; legacy content remains available, including ambiguous stored option values; optional guide does not block completion; existing World & Tone overlap audited.

### QA-022 — Campaign Framework Consolidation
**APPROVED · High · M010 · QA-021, 024**

Merge Campaign Origin, Narrative Foundation and Story Architecture into a single Campaign Framework with at most four optional fields: Campaign Type, Campaign Scale, Narrative Focus, Story Structure. Remove duplicate fields if existing World & Tone / Play Style covers them; reuse or reference existing values. Story Structure choices proposed: Linear, Branching, Node-Based, Episodic, Emergent, Hybrid, Custom; optional meaningful descriptions. Structure Notes belong in manuscript. Advancement-style dropdowns per QA-016.

**Acceptance:** one compact section; custom values and unselected state preserved; no second source of truth; old 12 fields recoverable; no forced campaign structure.

### QA-023 — Opening Scenario Integration
**PROPOSED · M010/M012 · QA-020, 036**

Keep optional Starting Location in Campaign Story; select or create reusable location and open its dossier. Opening Scenario, Opening Event, Initial Adventure Hook and Opening Narration belong to Session 1 preparation (Writing Studio where appropriate). Inspect existing Session 1 implementation before moving; reuse its existing fields and stable references. Transfer initial information once without overwriting later edits. Keep separate character starts/sandbox alternatives valid.

**Acceptance:** existing opening information appears in Session 1 without manual retyping; a changed campaign starting location does not silently overwrite a prepared session or historical event; no mandatory location/scene; old data preserved. Confirm migration and location architecture first.

### QA-024 — Global Dynamic Section Numbering
**APPROVED · High · M005; rollout throughout app**

Fix historical numbering such as `08.1` under `05 — Campaign Story` and `10.1` under `07 — Session Zero Journal`. Use centralized ordered section definitions to derive visible section/subsection numbers (e.g. 05.1). Apply throughout Session Zero, Session Preparation, Game Mode, navigation, progress and reports where numbering is shown. Do not renumber stored keys/step IDs (e.g. internal rules step ID 3), schema IDs, resource IDs or historical references. Record rule in `AGENTS.md` when authorized.

**Acceptance:** insert/reorder/remove a visible section and numbering updates consistently; no stale hard-coded labels; old backups and stored progress remain linked to stable IDs; report numbering matches actual included order.

### QA-025 — Story Arc Management Redesign
**PROPOSED · High · M010 · QA-017, 020, 026**

Retain existing Story Arc records; simplify into central overview and independent dossier. Title only required; optional Level Range and Status (e.g. Planned/In Progress/Completed/Abandoned, preserve existing values). Story & Development via Writing Studio combines description, objectives, start and completion conditions. Optional narrative milestones as editable checklist/list; links to existing PCs/NPCs, locations, quests, antagonists and related resources. Add/edit/delete/duplicate/reorder/archive/restore; no arbitrary count. Allow parallel, alternative or abandoned arcs, not forced sequence. Progress count is descriptive, not a narrative requirement.

Narrative milestones are not Milestone Level Advancement. No automatic level-up, no automatic arc completion or railroading based on checklist. Preserve legacy text and related references; only migrate clearly structured milestones, otherwise retain source text.

**Acceptance:** empty campaign and multiple parallel arcs supported; milestones optional and reversible; reorder without changing meaning; old data retained; no level or arc status changes triggered by checklist; no private arc content in public reports. Final design confirmation outstanding.

### QA-026 — Secrets & Revelations Management
**APPROVED · High · M010/M011 · QA-017, 020, 032, 037**

Rename existing DM Secrets & Future Planning to Secrets & Revelations, reusing current records. Title only required; optional Category (World Lore, Character Backstory, NPC, Antagonist, Faction, Location, Mystery, Custom); Status defaults Hidden, with Partially Revealed and Revealed. Private Secret Content in Writing Studio; optional Clues & Discovery list with add/edit/delete and found state, no forced order. Finding a clue does not automatically reveal the secret. Optional Knowledge view reuses existing matrix (Unknown/Suspects/Partial Knowledge/Knows, preserve existing semantics); knowledge is not publication authorization. Optional shared-resource Connections. Manage add/edit/delete/duplicate/reorder/archive/restore throughout campaign. General future plans stay in manuscript or arcs, not a new redundant form.

Game Mode quick reveal/update actions with actual session-linked event/history where appropriate, reflected in Session Journal without second entry. No automatic Player Screen disclosure. Do not show spoilers via titles, links, search results, previews, filenames or metadata to unauthorized audiences.

**Acceptance:** existing secrets migrate; manual status distinct from clues and knowledge; knowledge and permission independently tested; reveal history captured once and editable through the common system; no hidden secret leaks in reports or Player Screen; optional features can remain unused.

### QA-027 — Relationship Network Enhancement
**APPROVED · High · M011 · QA-020, 028, 029**

Preserve functioning network and auto-import of existing PCs, Move/Connect, drag ports, zoom/pan/Fit, labels and Character/Shared/Campaign views. Use existing portrait/token for PC/NPC nodes with type-icon fallback. Optional directional arrows, distinct private/secret edges without relying on color alone. Add Fullscreen, search/filter and opt-in Auto Layout (never overwrite manual positions without control). Add NPC/Entity should select existing resource or create once, not duplicate dossiers. DM chooses which resources appear; not every entity must clutter graph.

**Acceptance:** existing graph with 5 nodes and Secret Adversary edge remains intact; node/edge editing and deletion work; views respect permissions; manual positions persist; fullscreen/zoom/Fit and optional layout usable; linked portrait changes reflect without copied images. Manual editing/view checks reported OK during audit, but complete regression still required.

### QA-028 — Bidirectional Connection Dossiers & History
**APPROVED · High · M011 · QA-019, 020, 027, 029**

Final decision supersedes suggestion to remove the dossier view: retain **both editable Relationship Network and Connection Dossiers**. One source of truth for entities and relationships, immediate two-way synchronization. Audit whether data is already shared; extend it rather than create a second store. Simplify dossier: entity name/type and connected characters derived, not re-entered; relationship label, notes, status and visibility on the actual edge; private notes on appropriate entity/edge. Link story arcs/quests/locations/antagonists/secrets/sessions via shared references. Node side panel for quick information and Open Dossier; edge detail for direction, status, visibility, notes, linked resources and history. No full party-wide input block for every NPC.

Automatic meaningful history for create, type/status/visibility changes and explicitly linked session events; optional manual timeline events. No noisy event for every keystroke. Preserve old history and separate private notes. Entity rename updates references; edge deletion removes that edge in both views, never deletes independent entity implicitly. Resolve duplicate/ambiguous old records through safe review rather than guess. Maintain actual historical facts independently of editable current labels.

**Acceptance:** create/edit/delete in either view instantly updates the other, persists/restarts/restores; no duplicate relation/notification/history on single action; multiple relationships per entity supported if existing contract allows; graph and detail visibility consistent; legacy dossier information remains recoverable.

### QA-029 — Location-Based Relationship Filtering & Entity Focus
**APPROVED · High · M011 · QA-020, 027, 028**

Provide location filter with optional Include Sublocations, relation type (Current Location/Residence/Origin/Affiliation), entity type, relationship type, visibility, status, story arc and name search. Advanced filters collapsed by default. Focus on selected entity with direct links or optional second-degree neighbors; reset filters easily. Decide and document visibility of cross-location boundary links (context nodes optional). Filters affect presentation only, never stored graph positions, relationships, permissions or data.

**Acceptance:** Ashenford/Valemont and parent/subtree filters derive from shared IDs; combine/reset filters, focus depth, no matches handled; both views can reuse filters where useful; nothing deleted or modified by filtering; unauthorized entities/edges never exposed by a filter.

### QA-030 — Session Zero Journal Consolidation / Workspace
**APPROVED direction · High · M012 · QA-031–037**

Final design: **Session Zero Workspace** (proposed display name), a practical post-session workspace, not 11 expanded forms. Main screen only quick attendance, one private Session Notes Writing Studio and simple Before Session 1 task list. Optional compact entry points to Character Briefings, Character Knowledge, Discussion Guide, Attachments and Generate Reports. No compulsory expansion or completion of optional tools. Preserve explicit Public Party Summary as separate approved content; never infer public approval from private notes. Existing Quick recap/Agreed conclusions/Preparation for Session 1, detailed notes, decisions and tasks consolidated with preserved data and source provenance; initial party status/formation planning reuse Session 1.

**Acceptance:** DM can finish with no notes/tasks, or one sentence and a quick checklist, without completing detailed forms; advanced legacy data remains accessible/recoverable; reports and private/public distinctions intact. Do not implement earlier six large panels as mandatory workflow.

### QA-031 — Automated Session Information & Attendance
**APPROVED direction · M012 · QA-015, 030, 036**

Use existing player/PC IDs and roster, portraits where available. Quick `Who's here?` toggles, Mark All Present option; actual attendance must be explicitly recorded, not assumed from active status or scheduled date. Date, actual duration and physical/online location available in compact optional session details; prefill scheduled information as a suggestion, not proof of occurrence. Keep actual values distinct from planned logistics. Use local time and en-US formatting.

**Acceptance:** can confirm all/individual absences in a few actions; unconfirmed state distinct from confirmed presence; actual session data persists and appears in correct reports; roster changes do not rewrite historical attendance.

### QA-032 — Unified Character Knowledge Matrix
**APPROVED direction · High · M011 · QA-026, 028, 030, 037**

Reuse existing `10.3 — Character Knowledge Matrix` and information entries as one shared mechanism; do not create a second matrix for secrets. Reference existing secrets, notes and briefings where appropriate. Character-by-character knowledge state independent of explicit player-facing authorization; blank visibility private. Optional quick editing at point of discovery and from workspace/dossier. Preserve existing authorized recipients and visibility values.

**Acceptance:** changing character knowledge updates relevant views, not report permissions; explicitly authorizing one character never authorizes another; blank/unknown access private; old knowledge entries and report behavior preserved; updates persist and backup/restore correctly.

### QA-033 — Individual Character Briefing Simplification
**APPROVED direction · M012 · QA-017, 020, 032, 037**

Replace nine inputs per PC with optional list of existing characters, each opening compact briefing: Starting Location (shared reference where approved), Personal Briefing (one editor), Known Information (derived from matrix), explicit Report Authorization for the intended individual. Reuse existing portrait/backstory/motivation. Preserve old initial situation, rumors, beliefs, objectives, private instructions and opening narration in appropriate private/authorized sections without flattening visibility. Different character starting scenes are valid.

**Acceptance:** no compulsory briefing; old briefings recoverable; individual report includes only explicitly approved content for correct recipient; private instructions not leaked; new PC automatically available without manually duplicating data.

### QA-034 — Discussion Guide / Checklist Enhancement
**APPROVED direction · M012 · QA-001, 030**

Keep useful existing checklist as optional collapsed Discussion Guide; group Campaign & World, Rules & Characters, Table Agreements, Next Adventure. Retain custom topics and exclude options. Suggest data available from previous sections but do not check a topic automatically because a field is populated or visited; actual discussion and agreement require DM confirmation. No mandatory completion percentage or gate.

**Acceptance:** optional manual check/uncheck/custom/exclude; old checked state retained with semantics; automatic suggestions distinguish availability from discussed; skipping does not block finalization.

### QA-035 — Decisions & Action Items Management
**APPROVED direction · M012 · QA-030, 036, 037**

Combine Agreed Conclusions/Decision Log and Preparation for Session 1/Pending Tasks into simple quick-entry tools. Main workspace emphasizes `Before Session 1` list: title, toggle complete, add/edit/delete; assignee, due date, priority, details and related section optional in detail. Decisions can be a single text entry; reference existing agreed rules/logistics rather than duplicate. Preserve existing category, status, linked steps, revelation metadata and permissions in recoverable/detail form where relevant; do not force this metadata for routine tasks. Private default; no automatic sharing.

**Acceptance:** new task takes only title; completion reversible; unfinished tasks available in Session 1 without copied independent records; old decisions/tasks and visibility preserved; no false warning when there are no unfinished tasks.

### QA-036 — Session Zero to Session 1 Data Integration
**APPROVED direction · High · M012 · QA-020, 023, 030–035**

Inspect actual Session 1 fields before migration. Reuse starting locations, opening scene/event/hook/narration, initial party status/configuration, party formation/subgroups/alternatives, optional briefings and unfinished tasks. Prepopulate/link once with clear provenance and allow DM override; do not require a single party start or a linear story. Keep ongoing campaign data live where appropriate and historical session facts as snapshots; do not silently overwrite edits or completed sessions. Session Zero completion unlocks Session 1 under existing valid workflow; data remains editable.

**Acceptance:** complete minimal Session Zero and start Session 1; richer existing opening data and multiple beginnings transfer without manual re-entry; tasks stay linked; no duplicate on repeated navigation or import; later changes respect history and permission.

### QA-037 — ARCANA Report Studio
**APPROVED · High · M013 · QA-017, 024, 026, 032, 033, 035, 038**

Retain and improve existing Session Zero Report Generator and Report Center, with one reusable report service/UI for later sessions. Aim for edition selection + preview/export with sensible defaults; advanced customization initially collapsed and optional. Editions: Dungeon Master (complete private campaign), Public Party (explicitly approved shared information), Individual Character (specific intended recipient plus authorized personal briefing). Choose individual from roster; batch export all individual editions with distinct files. No new text entry required to generate reports. Allow section exclusion and appropriate template selection, persist preferences. Automatically omit empty sections.

Themes: ARCANA Classic (Dark & Gold), Adventurer's Journal (Fantasy Parchment), Print Friendly (Minimal & Clean). Professional cover using stored campaign artwork, ARCANA branding, dynamic TOC/sections/pages, headers/footers, edition/confidentiality marker, authorized portraits/maps, readable A4/print output, Unicode support. Preview, PDF, DOCX, Print, offline. Assess current generators and rendering fidelity before choosing implementation. Thematic design must not compromise legibility or ink-friendly option.

Privacy contract: same permission projection for preview and exported outputs. Public/individual only explicitly authorized text/resources; no private attachments embedded in player editions (preserve existing policy). Never include DM manuscript, antagonists, private arcs, secrets or notes merely because a section was checked. Explicitly approved public excerpts may be represented separately. Knowledge does not authorize sharing; individual authorization must target that character, not all PCs. Check nested rich text, hyperlinks, file metadata, images/maps, graph labels, attachment references and generated TOC/headers for leaks. No automatic player publication; preview is retained despite QA-018.

**Acceptance:** generate DM/party/four individual reports from existing data; visual PDF/DOCX checks and Unicode, page breaks/TOC/numbering, optional empty sections, three themes, offline and batch export. Use unique sentinel secret text and asset names to assert they do not appear in unauthorized preview/PDF/DOCX (including internal document XML and metadata). Explicit approval for one recipient does not leak to others. Report Center and workspace use same pipeline, not duplicate generators.

### QA-038 — Review & Finalize Dashboard Redesign
**PROPOSED direction with approved completion refinement · M014 · QA-001, 024, 037, 039–041**

Keep existing good functional base. Show stored campaign cover, title/tagline/description, ruleset, party summary and existing character portraits/tokens (fallback if absent). Compact status summary, Foundation Review with quick Edit and explicit Confirm/Reopen synchronized with upper-right Mark as Done and sidebar count. Preserve optional readiness guide, report studio and backup access. Distinguish Visited/Not Visited, explicit Completed, Needs Attention, actual Critical Issue; no misleading claim that a visit equals done. `Complete Session Zero` unlocks Session 1; all campaign data remains editable.

**Acceptance:** review can be completed without re-entering data; links navigate to exact issue/section; sidebar and dashboard counts agree, including all seven confirmed; missing optional confirmations are warning only, not sole blocker. Use actual saved assets, not invented artwork.

### QA-039 — Automated Campaign Integrity Validation
**PROPOSED · High · M014 · QA-001, 038, 041**

Preserve/extend existing integrity check. Classify real invalid required data or broken integrity references as critical where they genuinely prevent safe continuation; missing accessible files, absent character sheets or unfinished actions as appropriate warnings; optional artwork/antagonists/arcs/opening narration never required. Validate campaign title/ruleset, party/card consistency, valid minimum players, names, asset accessibility, connection IDs/graph references and privacy state with existing rules; distinguish missing from corrupt. Do not infer knowledge visibility has been reviewed merely from data presence. Each issue has Review/Fix route, clear reason and current status. Audit `No unfinished action items` warning wording/logic (shown with one warning; exact cause not verified).

**Acceptance:** fixtures for healthy, warning and genuinely critical states; accurate counts and severity; fixing issue updates immediately; empty optional sections do not block finalization; no false success for missing/broken data; no destructive auto-repair. Confirm exact blocker policy with maintainers.

### QA-040 — Automatic Narrative Readiness Guidance
**PROPOSED · M014 · QA-023, 034, 036, 038**

Replace second manual checklist with optional derived guidance: campaign premise, opening location/scenario, motivations, knowledge/party formation, major hooks and Session 1 prep. Report `Available` or `Not prepared`/not recorded only when evidence supports it; never claim creative quality, player agreement or actual preparedness from field presence. Offer shortcuts to relevant tools, not duplicate form entries. No finalization gate for narrative completeness or fixed structure.

**Acceptance:** updates when underlying data changes, optional and non-blocking; no automatic discussion checkmarks or DM confirmations; sandbox/minimal campaigns valid.

### QA-041 — Campaign Backup & Recovery Enhancement
**PROPOSED · High · M014 · QA-005, 012, 017, 019–037**

Retain complete private `.arcana` export including accessible local attachments. Suggest safe filename, show last successful backup date (only when actual write confirmed), integrity validation, clear success/failure, optional backup at Session Zero completion. Strong warning: includes DM secrets, not for players. Do not make backup compulsory. Reuse existing package/import and integrity logic; inspect behavior of missing assets and partial exports, report limitations accurately. Keep `.arcana-session` separate. Restore/import into a safe copy by default for QA; no overwrite of existing campaign without informed explicit confirmation.

**Acceptance:** actual backup opens and round-trips with all supported assets/IDs/Unicode/visibility/confirmations; corrupted or incomplete packages handled clearly; cancel/failure not shown as successful backup; previous good backup remains intact; no unintended overwrite; local/offline restore works.

## 5. Target information architecture (design, not current implementation)

### Session Zero

01 Campaign, World & Tone; 02 Rules & Configuration; 03 Players & Party; 04 Table Agreements & Logistics; 05 Campaign Story; 06 Party Connections; 07 Session Zero Workspace; Review & Finalize. Main-step numbers are display-only and dynamic. Review & Finalize is not an eighth required Mark as Done section.

Campaign Story target: 05.1 Campaign Framework; 05.2 Campaign Manuscript; 05.3 Starting Location (conditional on integration); 05.4 Antagonists & Adversaries; 05.5 Story Arcs & Milestones; 05.6 Secrets & Revelations. Exact order/numbering derived from current visible structure; no permanent hard-coded labels.

Party Connections: editable graph and editable compact dossiers, both backed by common entities/relationships. Optional advanced filters, location-aware views and history. No duplicate graph-specific NPCs when existing entity is available.

Session Zero Workspace: attendance, private notes, simple tasks first; optional briefings, character knowledge, discussion guide, attachments and reports. Separate public approval. No requirement to fill advanced tools. Review & Finalize: summary, explicit completion, automatic integrity, optional narrative advice, report/backup and Complete Session Zero.

## 6. Regression and acceptance fixture

Use fictional **The Forgotten Realm** campaign, not a production DM's only copy. D&D 2024, four level-3 characters: Aldric Ironshield (Alexander Morgan, Fighter), Seraphina Moonveil (Emily Carter, Wizard), Thorne Blackstep (Daniel Hayes, Rogue), Brother Malachi (Michael Bennett, Cleric). Existing cover, PDFs, portraits/tokens; minimum players 3 (verify configured value in current fixture). Include Unicode Greek custom theme and distinct private/public sentinel strings. Existing graph: Viktor Blackveil and Thorne, `Secret Adversary`, DM Only. Additional proposed fixture resources (create only if required): The Ashen Frontier, Ashenford, Broken Lantern Inn, Cinderwatch Keep, Valemont, Order of the Hollow Crown, The Hollow King. These are test examples, not evidence that all were already stored.

- Minimal campaign: no optional narrative content/antagonists/arcs/secrets, finalize without optional gates; actual required integrity constraints respected.
- Rich campaign: multiple maps and attachments, large image, PDF extraction, multilingual content, custom dropdowns, linked entities and multiple parallel arcs, clues and selective knowledge.
- UI: reference dropdown parity; keyboard, IME, resizing, dialog overlays, fullscreen, Focus Mode, zoom/pan, local date/time and stable numbering; verify Electron actual UI.
- Persistence: save/restart, old v0.0.16 backup import, new backup restore, session package round-trip; compare meaningful IDs/content/asset references and explicit confirmation states.
- Privacy: DM vs party vs individual reports and Player Screen; secret names, private notes, attachments, rich text, relationship labels and hidden links must not leak; authorization distinct from knowledge.
- Session 1 handoff: one-time initial data reuse and linked tasks, not duplicate state; separate beginnings supported. Verify Game Mode/XP/Start Session and reports; historical attendance/session facts remain intact.
- Build/package: automated checks and production build, Electron offline launch; test Windows distribution/installer and portable behavior before release (not verified in baseline).

## 7. Maintainer workflow and status

This backlog is a planning artifact. No repository source, branch, PR, campaign or `AGENTS.md` has been modified by creation of this document. Keep it in the repository root after maintainer review, preferably in a separate documentation commit/PR or after Mission 004 merges; do not silently add it to the existing language-only PR. Update QA statuses as evidence arrives: planned, in progress, implemented, acceptance passed, merged (record commit/PR and test evidence). Do not mark a proposal as approved simply because it appears here. Preserve the approved intent while reporting technical blockers and asking maintainers to decide material deviations.

**Next immediate action:** finish Mission 004 manual acceptance, including actual report exports, backup/restore and Start Session. After review/merge, create `feature/vuetify-foundation` from updated `main`. Scope first implementation to shared compatible Vuetify config, theme, SVG icons and one Advancement pilot (QA-016); not a global migration or new campaign schema. Capture reference before changes. Expand only after pilot approval.
