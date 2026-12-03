# STAB-001 — Local persistence and renderer responsiveness

**Open.** Baseline: 060c2fddd4a8821cd92303a1202ea3a4e2ad86af. Actual Windows Electron acceptance is pending.

## Evidence and corrective changes

- Confirmed: the baseline serialized the whole metadata database once per save request and held those snapshots behind an unbounded promise chain. One unfinished transaction stopped progress for every subsequent save. A synthetic baseline probe reproduced one active write, three pending requests, and the unchanged saving indicator.
- The revised queue retains one active write and one latest pending batch. It serializes on dispatch. Each batch acknowledges success only after the IndexedDB transaction completes. A pending batch snapshots after failed callers have had a turn to roll back. Failed Writing Studio autosaves keep their latest Markdown and rich document dirty in memory. Explicit reconciliation retains its prior rollback semantics.
- A five-second deadline marks a delayed save. At twelve seconds the renderer requests an IndexedDB abort. The queue still waits for the actual complete or abort event. A request error or a rejected abort is not terminal. If no terminal event arrives, the queue stays blocked and the close guard warns. A retry cannot start a competing transaction. The existing compare-before-write check still detects external metadata changes.
- The existing 15-second Electron close handshake is preserved. A successful write only permits an acknowledgement when no newer revision remains unconfirmed.
- Opt-in renderer diagnostics are a 128-event in-memory ring, with durations, revision numbers and bounded queue depth. They cover editor Markdown and JSON, metadata serialization, completion fingerprints, transaction start/error/abort/complete, delayed saves, abort requests and event-loop delay. Main-process terminal events cover responsiveness and close request/acknowledgement timing. No campaign field values, paths, attachment data or error payloads are included.
- Original Windows freeze trigger remains unconfirmed. Potential causes include a stalled storage transaction, CPU-heavy renderer serialization or hashing, and other renderer work. The close warning is a symptom of an unconfirmed acknowledgement. A transaction that never yields an outcome still requires keeping the window open and using the private backup workflow if responsive. Completion hashing and editor serialization are measured but otherwise unchanged.

## Synthetic evidence

With an unresolved first write and 500 queued edit requests, metadata snapshots fell from 501 to 2. In one local Node run, total metadata serialization time fell from 3.38 ms to 0.01 ms on a 1,000-character source and from 363.48 ms to 2.39 ms on a 400,000-character source mirrored in a synthetic rich document. These timings exclude real IndexedDB, editor rendering and startup; they are not Windows acceptance results.

`tests/persistence-queue.test.cjs` exercises rapid edits, delayed acknowledgement, synthetic navigation, terminal abort after an error, a late completion after a rejected abort, rollback ordering and close protection. Writing Studio regression coverage verifies a failed autosave retains its unsaved text and original source. All 99 tests, application checks, production build and Git diff check passed. Existing Vite bundle-size warnings remain.

## Controlled Windows Electron acceptance

1. Open a fresh PowerShell window. Use both opt-in flags below. Create a new temporary profile ID for each acceptance session. Reuse that ID only for the restart check. Electron sets both userData and sessionData and validates the default partition before loading the renderer. Never import a live campaign.

   ```powershell
   Set-Location 'C:\ARCANA\arcana-dm-companion\ARCANA_Desktop_v0.0.16'
   $env:ARCANA_STAB_DIAGNOSTICS = '1'
   $env:ARCANA_STAB_ISOLATED = '1'
   $env:ARCANA_STAB_PROFILE_ID = [guid]::NewGuid().ToString('N')
   $tempRoot = node -p "require('node:os').tmpdir()"
   if ($LASTEXITCODE -ne 0 -or -not $tempRoot) { throw 'Could not resolve the temporary directory.' }
   $profile = Join-Path $tempRoot "arcana-stab-$env:ARCANA_STAB_PROFILE_ID"
   New-Item -ItemType Directory -Path $profile -ErrorAction Stop | Out-Null
   npm.cmd run build
   if ($LASTEXITCODE -ne 0) { throw 'Build failed.' }
   npm.cmd run desktop:run
   ```

2. Use the built-in synthetic campaign or create a disposable synthetic campaign. In Session Zero Campaign Story, edit the manuscript and an antagonist dossier. Repeat with a long pasted synthetic rich document. Type rapidly, navigate away and back, and verify the latest revisions, rich formatting and section confirmation history. Check Windows Task Manager CPU, memory and responsiveness during the run.
3. Open Window > Toggle Developer Tools and evaluate `arcanaPersistenceDiagnostics()`. Capture the ring soon after any stall. Compare `renderer-delay`, editor and metadata serialization times, save revisions and transaction outcomes. With a responsive renderer and an unmatched transaction start, investigate storage. With delayed event-loop samples and renderer unresponsiveness, investigate CPU or main-thread work.
4. Request window close during an active edit. Verify either a confirmed save or the existing data safety warning. Choose **Keep ARCANA open** for an unconfirmed save. Check the main-process terminal for the close acknowledgement or its timeout. Once saved and closed, run npm.cmd run desktop:run again in the same PowerShell window without changing the profile ID. Confirm the same disposable path in the terminal and verify the saved content. Capture renderer diagnostics before closing because they are held in memory. Use the automated fault injection tests for deterministic slow, stalled and aborted writes. Do not fault-inject the live profile.
5. Close the diagnostic PowerShell window to discard the flags. Keep STAB-001 open until the isolated Windows run succeeds and any recurrence is correlated with the collected evidence.

## STAB-002 � Player Preparation Kit

Implemented and awaiting visual acceptance. The kit is collapsed by default and projected only for Session Zero Players & Party (displayed step 03, stable step ID 4). Existing official 2014/2024 links, ruleset selection and offline Character Chronicle generation remain available. Verify the kit is absent from Campaign, World & Tone and Rules & Configuration.

## STAB-003 � Shared Writing Studio

Implemented and awaiting visual acceptance. The pre-Vue editor at 2571399 provided compact recognizable controls, a wrapping row, and a dark bordered manuscript set into the ARCANA panel. The shared Vue editor restores those characteristics with local MDI SVGs, grouped tool controls, focus/active cues, and a separate document action row. The previous Vue template hid many formatting options behind a single More tools toggle and sent mixed icon-only and label-only controls through one row. The new toolbar renders icon content explicitly, exposes basic formatting together, and opens small dedicated panels for inserts and advanced tools. Export includes Markdown, private PDF and DOCX, plus original, recovery and rich JSON options where applicable.

Visual checklist: check the shared editor in World manuscript, Campaign Manuscript, Opening Narration, antagonist/arc/secret dossiers, location lore, character backstory, briefings, Session Zero notes/decisions/tasks, and Preparation manuscript/read-only opening reference. Test narrow and wide windows, keyboard focus and shortcuts, wrapping, selection retention, active states, undo/redo, toolbar panels, conflict/recovery export, Read Mode, Fullscreen, and private output. The source integration and template checks passed; actual Windows icon visibility and interaction remain manual.

## STAB-004 � Live and disposable storage

Source-verified routing: a normal launch resolves the profile under Electron appData as ARCANA Dungeon Master Companion. An isolated launch sets both userData and sessionData to the disposable profile and verifies the default session's storagePath before renderer startup. Metadata, attachments and the legacy localStorage fallback use the active origin and partition. Seeing only Crimson House in a fresh disposable profile is expected. No live files, campaigns or backups were inspected during this pass.

To verify originals non-destructively, the maintainer can list the known backup directory and inspect file sizes and timestamps without opening, moving, or replacing originals. For a content check, make a copy of a known backup outside the repository and import only that copy in a disposable profile. This verifies the backup version. To verify the latest live version, the maintainer can inspect the campaign list in an already-running normal installation after checking which profile it uses. If the normal app is closed, defer that check until an explicitly authorized normal-profile review. Do not point the diagnostic build at live storage to prove it contains a campaign.

## Private collaborator preview brief � TakisMa

Branch: feature/vuetify-foundation. Protected master checkpoint: 060c2fddd4a8821cd92303a1202ea3a4e2ad86af. GitHub currently reports that the configured origin is public. The private preview is withheld until the maintainer provides or confirms a private destination. Share only reviewed source, never the maintainer's profile, storage, export output, campaign backups or diagnostics that have been mixed with unrelated console messages.

Installation from a private checkout or archive that includes the stabilization changes: use the Node version range declared in package.json, open PowerShell in ARCANA_Desktop_v0.0.16, and run npm.cmd ci. Then use the isolated launch commands above, retaining the same profile ID during the reboot test. After installation, local application workflows can be exercised offline. Official sheet links deliberately open the web browser.

Prioritize feedback on Campaign Story save responsiveness, toolbar clarity and keyboard operation, the Player Preparation Kit placement, report privacy, regional formatting, and recovery with synthetic attachments. STAB-001 remains open. Advancement requires maintainer visual and restore acceptance before further rollout. Break Frequency remains optional pending a decision. PDF, Word, printing and backup acceptance still apply, as do the documented build-size and packaging advisory items.

Validation: 101 tests, application checks, production build and git diff validation passed. Windows visual acceptance has not been performed for this revision.

## Session Zero UX review — November 30, 2026

Product branch: feature/session-zero-ux-stabilization, based on synchronized main at 7ab24b15f018243b76c411ae375c00a4c8356aa9. The application behavior and migration handoff remain separate. Review & Finalize is outside this mission.

| Area | Status and next acceptance |
| --- | --- |
| STAB-001 | Persistence hardening retained. Controlled Windows acceptance remains open. |
| STAB-002/003 | Existing Players & Party kit placement and shared Writing Studio redesign retained. Manual visual acceptance remains open. |
| STAB-004 | Existing tracker uses this ID for live/disposable storage verification. The Relationship Network gate is tracked separately under STAB-006. No live storage was inspected. |
| STAB-005 | Reserved. No historical definition was found in the tracked baseline, so no existing meaning was reassigned. |
| STAB-006 — Relationship Network repair | Fixed the dropdown overlay in the existing Vue editor by attaching it to the enclosing native dialog. A mounted browser test reproduced the missing in-dialog option before the fix and verified selection, save, reload and removal afterward. Scoped field styling keeps Vuetify's outline as the field border. |
| STAB-008 — Shared UI defects | Legacy generic input, button, dialog and focus rules are confirmed in source. Their contribution to all reported symptoms is still to be verified screen by screen. Global scoping is already part of the Vue foundation plan and should be coordinated with TakisMa. |
| 01 Campaign, World & Tone | Compact cover layout and map metadata disclosure implemented. Stable-ID entity collections and Theme & Tone controls remain pending. Unify locations through the existing registry. Preserve legacy prose until the DM confirms conversion. |
| 02 Rules & Configuration | Compact presentation and Allowed Sources chips remain pending. Advancement rollout remains gated. |
| 03 Players & Party | Kit placement is already implemented. Reconcile visible character groups and legacy dossier affordances with the four-area specification. |
| 04 Table Agreements & Logistics | Compact boundaries and logistics remain pending. The product specification authorizes removing Break Frequency from normal editing while retaining stored data. Keep Additional Agreements & DM Notes intact. |
| 05 Campaign Story | Progressive framework, opening, antagonist cards, Campaign Roadmap and secrets remain pending. Preserve one manuscript and the existing handoff. |
| 06 Party Connections | Shared editor stabilization started. Graph-first layout, dossiers, history and filters require coordinated review before redesign. |
| 07 Session Zero Journal | STAB-007: Attendance, Session Notes and Before Session 1 are the primary areas. Discussion and quick decisions are collapsed separately. Group the remaining tools and measure the two-minute target. Preserve report generation. |


### Acceptance boundaries

- STAB-006 gates UX-019 through UX-023. Verify both relationship menus, keyboard focus, graph movement, reload and dossier parity before a graph-first redesign.
- STAB-007 tracks Journal usability separately from storage. The compact default path reuses the existing notes, task and attendance records. Legacy supplemental tools still share a collapsed panel until the engine projection can be split in an agreed slice.
- STAB-008 tracks the styles and numbering. The confirmed relationship menu issue is separate from legacy global selectors affecting Vuetify descendants. Reproduce gray backgrounds, labels, outlines and expansion titles per component before widening a CSS fix. Reconcile numbered Journal legacy panels with Vue headings before changing the shared numbering contract.

Validation: 101 Node tests, 28 Vitest tests, and 39 mounted Playwright tests passed. New browser coverage verifies cover upload and the map metadata disclosure, the Journal default layout and explicit attendance, and relationship option selection and persistence. Lint, format, source, engine-map, production build and Git diff checks passed. Windows Electron visual acceptance and the two-minute usability test remain open.

## Session Zero UX requirement traceability

The mission explicitly numbers UX-016 and UX-019 through UX-023 and cites UX-024 through UX-029 as a group. Other row assignments below are provisional traceability labels for approved mission text. They do not introduce additional acceptance criteria. STAB-004 retains its storage definition and STAB-005 stays reserved.

| ID | Approved scope | Status and evidence | Remaining work or dependency | Manual acceptance |
| --- | --- | --- | --- | --- |
| UX-001 | Compact cover thumbnail with Replace and Remove | Implemented in CampaignCoverField. Mounted upload passes. | Verify replacement and removal with a restored cover. | Check layout and feedback at narrow widths. |
| UX-002 | Significant Locations as stable-ID records | Partial. Existing Campaign Locations library is available in Campaign Story. | World & Setting integration requires agreement on engine projection. Preserve imported text. | Create and link 50 locations. |
| UX-003 | Factions and Organizations as shared records | Pending. Existing entities remain available. | Agree how World & Setting opens the existing registry. | Import legacy prose and confirm conversion explicitly. |
| UX-004 | Important Characters as shared records | Pending. Existing roster/NPC records retained. | Agree projection and shared creation path. | Verify no duplicate NPC on reuse. |
| UX-005 | Hidden Truths label, preserve free text | Pending. Legacy field markup is engine-owned. | Include in approved World & Setting projection slice. | Existing and imported text remain editable. |
| UX-006 | World Map Gallery | Partial. Compact rows, category, local file-type icons and metadata disclosure. Mounted upload and Manage flow. | Actual image thumbnails require scoped existing-asset read access from the engine. | Replace a linked map and reopen a restored backup offline. |
| UX-007 | Five optional Theme & Tone multi-selects | Pending. Existing fields and values preserved. | Legacy migration and Advancement acceptance gate. | Search, chips, keyboard and custom values. |
| UX-008 | Compact Rules & Configuration | Pending. Existing fields and Advancement pilot retained. | Confirm pilot acceptance before common-control rollout. | Compare original controls and restored values. |
| UX-009 | Allowed Sources search, chips and quick groups | Pending. Legacy groups and clear action retained. | Shared multi-select contract and Advancement gate. | Verify rulesets, custom items and Clear All. |
| UX-010 | Four character work areas and access to saved detail | Partial. Existing character dossier retains legacy data. | Agree grouping projection where engine-owned. | Import a sheet, inspect older fields and verify private notes. |
| UX-011 | Optional Player Preparation Kit only in Players & Party | Implemented before this slice. Existing placement regression. | No further implementation identified. | Verify offline Chronicle and ruleset-specific links. |
| UX-012 | Compact Table Agreements and consistent consent controls | Partial. Existing Vue boundaries use compact responsive rows; agreements retain their existing controls. | Agreements controls need accepted shared dropdown and projection. | Verify blank versus explicit choice and notes. |
| UX-013 | Core logistics with optional details, remove Break Frequency editing | Blocked pending coordination. CSS-only hiding was removed. | Agree the owning logistics migration slice with TakisMa. Omit the editor there and preserve the stored value and regional display. | Check keyboard and restored old saves. |
| UX-014 | Compact framework, one manuscript | Partial. Existing private framework context and manuscript retained. | Agree changes to legacy field projection before regrouping. | Verify rich/imported text and no duplication. |
| UX-015 | Minimal opening and Session 1 handoff | Partial. Existing stable location and rich opening reference retained. | Compact the legacy opening controls in an agreed slice. | Verify branching starts and private handoff. |
| UX-016 | Progressive Campaign Roadmap | Partial. Arc IDs, resources, milestones and Writing Studio exist. | Change legacy story record projection with TakisMa; keep optional developmental fields. | Empty, one and multiple arcs; never auto-advance. |
| UX-017 | Minimal antagonists and secrets | Partial. Existing dossier lifecycle and knowledge links retained. | Agree compact legacy dossier and creation projections. | Verify minimal inputs and private defaults. |
| UX-018 | Unified campaign Location Registry | Partial. Catalog, map links and lore exist. | Surface same IDs from World & Setting and Story. | Verify cross-workspace navigation and attachment links. |
| UX-019 | Graph-first Relationship Network | Gated by STAB-006. Existing canvas identity retained. | Verify repairs, then obtain joint layout review. | Large graph, drag, zoom, fit and fullscreen. |
| UX-020 | Compact Relationship Editor | Partial. Existing Vue editor corrected to keep dropdowns in the dialog. | Advanced disclosure and visual acceptance. | Tab/arrow selection and dark dialog styling. |
| UX-021 | Compact Connection Dossiers using existing records | Partial. Shared edge editor exists. | Graph-first layout and legacy dossier projection. | Edit from both entry points and refresh. |
| UX-022 | Preserve history and avoid inferred events | Partial. Existing history and legacy timeline retained. | Progressive presentation after STAB-006. | Inspect private history after edit and restore. |
| UX-023 | Search toolbar and optional network filters | Partial. Existing filters available. | Graph-first placement and shared review. | Test combined filters without changing permissions. |
| UX-024 | Compact attendance, explicit confirmation | Implemented default Journal area. Mounted test covers unconfirmed Mark All and explicit confirmation. | Keep historical roster data unchanged. | Time mixed attendance entry. |
| UX-025 | One primary DM-only Session Notes editor | Implemented default Journal area. Mounted test verifies private note persistence. | Legacy note access remains in supplemental panel. | Verify rich notes and report isolation. |
| UX-026 | Optional Before Session 1 checklist | Implemented default Journal area. Mounted test covers quick add and persistence. | Confirm usability with a realistic task list. | Edit, reopen and confirm deletion. |
| UX-027 | Grouped optional Discussion Guide | Implemented grouped built-in and custom topics with separate availability and discussion state. | Verify legacy custom and excluded topics on restore. | Time optional lookup and explicit check. |
| UX-028 | Roster-first briefings, knowledge and permissions | Partial. Existing selection and distinct private/publication controls retained. | Split shared supplemental engine projection into meaningful panels. | Verify wrong-recipient exclusion and empty roster. |
| UX-029 | Optional details, attachments and decisions; two-minute workflow | Partial. Decisions collapsed. Legacy supplemental tools remain grouped; reports retained. | Agree how to split engine-projected sections. | Time the default flow and verify report entry. |

Review & Finalize remains outside this mission. STAB-001 stays open pending controlled Windows acceptance.

### Follow-up stabilization evidence

Remote main still matches the product branch base. TakisMa's single-root slice is on origin/migration/vue-vuetify (PR #13), and the CSS audit and legacy cascade-layer work are on origin/migration/step-2-css. Neither was integrated into this product branch.

A mounted accessibility snapshot showed the Relationship Editor's Character visibility input announced as "Filter by location." That reproduces a label association collision between separate Vue mounts. The existing dialog now supplies explicit IDs to all four inputs. The repair stays within the Vue component. Follow the single-root migration for a general solution; do not start a new app root or a global ID allocator here.

The map list uses file-type icons. Real thumbnails still need an approved, scoped read of existing attachment bytes. Do not store a second image or open IndexedDB from Vue. Break Frequency remains visible in optional logistics pending an approved change to the owning projection. Product approval to remove the control remains recorded. The existing Content Boundaries controls remain explicit and now flow in responsive rows.

The Vue Journal now groups discussion topics under Campaign & World, Rules & Characters, Table Agreements and Next Adventure, with unrecognized topics under Custom topics. Existing topic keys and explicit check semantics are unchanged. With TakisMa, agree a minimal thumbnail read operation, the remaining Journal panel projections, and the cross-screen CSS/numbering boundary. Preserve the Advancement gate while planning the shared multi-select work.

Follow-up mounted validation: 7/7 targeted Playwright tests passed. Keyboard selection in both relationship fields, zero native input border and transparent input background, graph drag/reload, and dossier visibility parity are verified. The Journal test detected legacy help markers changing the accessible category heading names; the Vue tools region now opts out of legacy help decoration. Group headings, explicit discussion checks, blank versus chosen boundaries are verified. The earlier Break Frequency CSS workaround was subsequently removed under the architectural compliance requirement. Node 101, Vitest 28, lint, formatting and source checks passed during the slice; the final engine-map check and Playwright production build also passed. Windows visual acceptance remains open.

The Architecture Coordination Report (ARCHITECTURE_COORDINATION_REPORT.md) lists blocked UX items, ownership, permitted approaches and approvals. Mounted evidence confirms the Journal 07.4 gap and Custom topic native field styling. UX-020 now keeps Status under Optional relationship details. The Journal projection and graph-first redesign remain gated.

Architecture-compliant pass: 8 targeted mounted Playwright tests passed. The Custom topic field now computes transparent with a 0 px native border and retains keyboard focus. The sampled title and label defects were not reproduced. Journal number 07.4 remains open for projection coordination.
