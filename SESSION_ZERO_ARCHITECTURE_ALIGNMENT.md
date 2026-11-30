# ARCANA — P0 Session Zero Architecture Alignment

## Executive Summary

**Workflow clarification.** This report records the P0 baseline and its recommendation at the time of review. For current implementation authorization, follow the Product Feature Branch Workflow in [AGENTS.md](AGENTS.md). Its distinction between existing Vue-only work and architecture-dependent work supersedes the report's blanket P1 start hold. Keep the technical findings and applicable gates.

**GO for joint P0 review. NO-GO for P1 implementation pending baseline and scope approval.** The current checkout has targeted repairs and partial UX changes. The single-root and CSS work exists on separate published migration refs. Neither changes the current checkout’s ownership of campaign data.

**The DM owns the campaign. ARCANA never dictates it.**

**Guide the beginner. Empower the experienced. Respect the freedom of both.**

Scope is Session Zero steps 01–07, Review & Finalize and Report Studio. Session 1 is a compatibility boundary. Later sessions, Preparation Mode, Game Mode and Player Screen redesign are deferred. Review & Finalize stays frozen until separately authorized.

## Verified Repository and Branch Status

Fetched origin without switching, merging or rebasing. The index was empty and local HEAD matched origin/main. Before this report there were 12 substantive tracked changes (368 insertions, 37 deletions), one generated analysis file shown dirty in porcelain without a normalized diff, and two untracked drafts. Protected checkpoint 060c2fddd4a8821cd92303a1202ea3a4e2ad86af is reachable from main.

| Ref | Exact commit | Evidence |
|---|---|---|
| Local feature/session-zero-ux-stabilization and origin/main | 7ab24b15f018243b76c411ae375c00a4c8356aa9 | PR #12 scopes visual/map CI. |
| origin/migration/vue-vuetify | c8617bc69fe04f1bede351b4d42ee5b581000a71 | Includes PR #13 single root. |
| origin/migration/step-2-app-root | 2ac1a627f8eea43e3cc6ca7dcaa2574b599dfb1b | Root tests and mount limitations. |
| origin/migration/step-2-css | 74ab2ad7e06e578e5db919eebadaf1fe5a42fa0f | PR #14 layered CSS, includes audit 3360623. Separate from integration tip. |
| origin/big-bang-migration-BOOOM | 61ccffe1057c3199ed8055978c11dc0d1e9df646 | Prototype reference only. |
| origin/session-zero-shared-foundation | 937c6d43311a130aa59cbe58b31b9522ed255f83 | Historical wizard and map upload at 4a3b368. |
| origin/vue-migration | 696d1911c0929914a44cf8a8095a5c93f9b4f79e | Historical lifecycle refactor. |
| origin/feature/vuetify-foundation | c3a6a5ace88171c6dcd064209056bed4a15555f2 | Published preview history. |

P0 did not run the application or test suites. Prior local validation reported 101 Node, 28 Vitest and 8 targeted mounted Playwright passes, plus lint, formatting, map and build. These results belong to the earlier checkout. An earlier Electron process started before a later renderer build. That observation does not identify its loaded renderer; record the launched checkout, artifact hash and actual renderer URL during later disposable-profile acceptance. STAB-001 remains open.

## Collaborator Architecture Review

The local Master Specification supplies canonical UX IDs. The Architecture Coordination Report and Stabilization Status remain evidence for historical observations. Repository rules and the app Feature Guide, Vue Migration Plan, Migration Status, Engine Map, feature inventory and Baseline describe engineering ownership. The Development Backlog is historical for approval and implementation status. Remote comparisons use the fetched Git objects.

- **Foundation.** Local app `src/designSystem.js` still creates per-part apps. PR #13 introduces `mountInRoot` with shared Vuetify 3.13.8 and Pinia via `src/screens/screenOutlet.js`, `src/composables/uiBridge.js` and the clock bridge. The parts share app provides, while component-level provides and error boundaries do not cross detached trees. Generated Vuetify IDs can repeat. Use explicit IDs where label associations depend on them. Teleport remains the architectural direction. No campaign domain stores are introduced here.
- **CSS.** PR #14 layers `src/styles/arcana.css`. Unlayered scoped styles outrank normal legacy rules; important declarations reverse layer priority. Legacy classes can still supply styling. The audit does not attribute the Relationship name label overlap to the global legacy stylesheet. Validate each title, background, border and focus symptom separately in the actual DOM. Use individually imported Vuetify components, theme tokens and local MDI SVG icons. Preserve native-dialog overlay attachment.
- **Ownership.** The engine `src/legacy/arcana-engine.js` owns projections, routing, persistence and records. New behavior belongs in Vue and domain logic via approved props/dispatch. A new projection, action, mount or route needs owner approval. No parallel Pinia copy, direct Vue IndexedDB access, new legacy markup, CSS hiding or storage write routes.
- **Migration order.** Steps 0/1 supply baseline, backed-up fixtures and engine map; Step 2 supplies root, plugins and CSS; Step 3 extracts rules/storage/assets; Step 4 establishes adapter and store exemplars; Step 5 aligns shell/existing Vue; Step 6 migrates Session Zero; Step 7 owns shared resources, writing and reports. Freeze behavior, approve ownership, migrate and cut over with tests, then review product changes separately.
- **Reference work.** The big-bang branch has `src/components/connections/{PartyConnections,ConnectionGraph,ConnectionEdgeDialog,ConnectionNodeDialog}.vue` and `tests/e2e/party-connections.mjs`. Consider individual graph interaction, dialog and fixture patterns; the branch also changes engine, live screens and dependencies. It is unsuitable as a wholesale baseline. The older wizard branch is useful for screen and map boundaries only.
- **Safeguards.** Preserve metadata and asset IndexedDB contracts, save queue acknowledgements, close protection, stable IDs, regional display helper, Unicode, legacy Markdown, rich content and both backup formats. Preserve explicit publication and stricter attachment restrictions. Knowledge, relationships and clues never grant publication. Use current synthetic/legacy fixtures and preserve overwrite guards.
- **Verification.** Follow Feature Guide checks (lint, format, check, map, Node, Vitest, build, Playwright); run Electron for desktop impact and compare exact-base screenshots, preserving offline/network checks. Use the CSS branch’s `tests/css-audit/legacy-css.spec.js` and visual scenes as evidence when integrated. Screenshot approvals apply to the exact base. Real Windows, Word and physical print require separate human validation.

## UX-001–045 Traceability Matrix

IDs follow Master headings, superseding conflicting labels for future planning only. App paths below are relative to `ARCANA_Desktop_v0.0.16/` and shortened using the key after the matrix. Status is source-backed unless described as prior reported evidence. Partial means a visible or functional subset exists. Product approval records draft design direction, subject to joint sign-off. Every row requires A0 and any additional listed gate before its proposed change.

| ID | Draft approval / implementation | Owner and evidence | Migration, dependencies and reuse | Proposed slice and acceptance |
|---|---|---|---|---|
| UX-001 | Approved / partial | Vue Cover has compact upload and remove. | S2/6/7 A1/A4; retain local layout, verify existing read action. | Clickable real preview, keyboard, narrow window, missing file, legacy reload. |
| UX-002 | Proposed / partial | Vue Studio has grouped toolbar and editor actions. | S5/7 A4/A5; reuse STAB-003, preserve shared Tiptap. | Approve refinements; check wrap, focus, formatting and action parity. |
| UX-003 | Approved / partial | Engine World fields, Vue Locations, legacy imported free text. | S6/7 A2/A3; agree registry ownership and reuse stable IDs. | Editable collections and hidden truths; verify legacy text, reorder and privacy. |
| UX-004 | Approved direction / partial | Engine help6Decorate, Vue Wizard/Workspace opt-outs. | S5/6 A3/A5; follow upstream help convention. | Audit real field descriptions and keyboard paths, preserve valid help. |
| UX-005 | Approved / partial | Vue Maps compact asset rows; engine owns reads and links. | S6/7 A2/A4; reuse historical map slice and local actions. | Real thumbnails, counts, Open/Link/Manage/Remove and multiple uploads; verify reuse/offline. |
| UX-006 | Approved / gated | Engine Theme & Tone and Allowed Sources, Advancement pilot. | S5/6 A1/A5; pilot acceptance before broad rollout. | Shared accessible multi-select, keyboard/reset and stored option parity. |
| UX-007 | Partly approved / partial | Engine Rules and Allowed Sources quick choices. | S6 A3/A5; proposed layout and House Rules require decision. | Separate allowed-source work; verify ruleset switching and imported values. |
| UX-008 | Approved / partial | Engine roster/dossiers, Wizard Player Preparation Kit. | S6/7 A2/A3/A4; reuse roster, sheet and asset contracts. | Four primary areas, preserve legacy dossiers, sheet imports and permissions. |
| UX-009 | Approved / partial, Break Frequency blocked | Engine agreements and advanced logistics still render it. | S6 A2/A3; no CSS hiding, jointly scope structural migration. | Compact routine editing, preserve stored legacy values and actual/planned separation. |
| UX-010 | Approved / partial | Vue Boundaries responsive rows and local field rules. | S2/6 A1/A3; revalidate with cascade. | Verify blank/explicit choice, notes, custom topics and keyboard at narrow widths. |
| UX-011 | Approved / partial and gated | Vue Boundaries/Editor/Workspace; engine hidden heading. | S2/6 A1/A3; use CSS audit and actual DOM. | Reproduce separately; verify panel titles, focus, labels and restored numbering. |
| UX-012 | Proposed / partial baseline | Engine Story and Wizard existing sections. | S6 A3; agree layout and engine slice. | Test progressive entry, restored progress and heading order. |
| UX-013 | Proposed / partial | Engine manuscript, Wizard and Studio. | S6/7 A2/A4; reuse shared narrative fields. | Agree simplification; preserve Markdown, nested rich content, autosave, privacy. |
| UX-014 | Proposed / partial | Engine opening and sessionOpening.js shared handoff. | S6 A2/A3; no duplicate narration. | Sparse/legacy scenarios, formation alternatives and repeat handoff. |
| UX-015 | Proposed / partial | Engine antagonist records and StoryRecordActions.vue. | S6 A2/A3; approve lifecycle controls. | Minimal card, rename/retire, stable refs and private default. |
| UX-016 | Approved / partial | Engine arcs/milestones and StoryRecordActions.vue. | S6 A2/A3; reuse existing timeline and IDs. | Progressive roadmap, ordering, links and legacy restore. |
| UX-017 | Proposed / partial | Engine secrets/reveals and Matrix associations. | S6 A2/A3; preserve separate knowledge and publication. | Minimal creation, hidden clues, idempotent history and audience checks. |
| UX-018 | Proposed / partial | Vue Locations/LocationConnections and campaignLocations.js. | S6/7 A2/A3/A4; jointly agree World and gallery dependency. | Shared hierarchy, moves, cycles, archival, dependencies and legacy import. |
| UX-019 | Approved / graph redesign gated | Engine nxBuild, Vue graph controls, STAB-006 tests. | S6 A1/A3; Windows repair acceptance, joint prototype review. | Graph-first workspace, drag/reload, focus, rollback and dossier sync. |
| UX-020 | Approved / partial and gated | Vue Editor has explicit visibility ID and overlay attach. | S2/6 A1/A3; reconcile local fix with prototype editor. | Keyboard and label repair first; minimal edit retaining values/history. |
| UX-021 | Approved / partial | Engine relationHTML and Wizard dossier UI. | S6 A2/A3; same edge owner and history. | Compact dossiers and bidirectional edits preserving private notes. |
| UX-022 | Approved / partial | Engine graph/dossier history and legacy notes. | S6 A2/A3; no second history log. | Progressive chronology, timestamps, duplicate suppression and restore. |
| UX-023 | Approved / partial | Vue RelationshipFilters, engine graph/dossier projection. | S6 A3; reuse filters, locale search and stable positions. | Neighborhood, hierarchical location, role, arc, reset and parity. |
| UX-024 | Approved / partial | Vue Workspace/Wizard, engine numbering. | S6 A1/A3; keep local three-area structure. | Verify Attendance/Notes/Before Session 1; time two-minute Windows flow. |
| UX-025 | Approved / partial | Vue Studio notes and remaining supplemental projection. | S6/7 A2/A4; retain legacy rendering and references. | One notes source, Markdown/rich/local image round trip and privacy. |
| UX-026 | Approved / partial | Vue Workspace optional Discussion Guide. | S6 A3/A5; reuse availability, decision and task contracts. | Compact prompts; availability never marks completion; rollback and privacy. |
| UX-027 | Approved / partial | Vue Wizard briefing and engine record projection. | S6/7 A2/A4; reuse Matrix. | Verify selection, private instructions, rich save and wrong-recipient exclusion. |
| UX-028 | Approved / partial | Vue Matrix and knowledgeMatrix.js. | S6 A2/A3; reuse IDs and revelation links. | Compact cross-workspace edits, character isolation and no inferred publication. |
| UX-029 | Approved boundary / existing contract | Engine handoff, sessionOpening.js and Workspace tasks. | S6 A2/A3; subsequent-session redesign excluded. | Verify reusing plans with existing sessions, no inferred attendance or publication. |
| UX-030 | Approved draft / partial, held | Vue Wizard review and reviewIntegrity.js. | S6 A2/A3; separate authorization to lift freeze. | Compact dashboard, actionable counts/links and reviewed state. |
| UX-031 | Approved / partial | reviewIntegrity.js, sectionCompletion.js, engine routes. | S3/6 A2/A3; agree genuine blocker policy. | Minimal valid, broken refs, optional gaps, warnings and explicit review fixtures. |
| UX-032 | Approved / partial | Vue review, engine finalization, desktop backup. | S3/6/7 A2/A3/A4; keep confirmed storage and snapshot. | Optional reports/backup, explicit completion; cancel/fail/reload/unlock and timing. |
| UX-033 | Approved / modal baseline | Vue ReportPreview and native modal host. | S5/7 A4; new route or host requires approval. | Full workspace, outline/A4 zoom, keyboard, narrow window and all outputs. |
| UX-034 | Approved / partial | ReportPreview and reportPreferences.js. | S7 A2/A4; use current preferences and audience model. | Optional settings/reset, reload, parity and no permission bypass. |
| UX-035 | Approved / partial | ReportPreview theme choices and styles. | S7 A1/A4; reuse the three current themes and local assets. | Thumbnails, readable covers/body and economical Print Friendly in actual outputs. |
| UX-036 | Approved / partial | ReportPreview, reportWriting.js, writingExport.js and native PDF. | S7 A4; preserve rich Unicode and authorization. | Multipage TOC, headers/footers, numbering, page breaks and tables/images. |
| UX-037 | Approved / partial | Preview composed report, artwork and edition content. | S7 A4; reuse stored content, no fabricated facts. | Human review rich and minimal reports on screen and print, measure generation time. |
| UX-038 | Approved / partial | writingExport.js and export regressions. | S7 A4; confirm native Word semantics and field updates. | Inspect Heading 1–3, TOC/page fields, editability, links, tables/lists and XML privacy. |
| UX-039 | Approved / partial | individualReports.js plus desktop individual-reports.cjs. | S7 A4; preserve batch/recipient contract. | Four recipients, Unicode/invalid/duplicate/missing names, no collisions or leaks. |
| UX-040 | Approved / partial | ReportPreview, reportWriting.js, DOCX and native outputs. | S7 A2/A4; enforce same audience projection and stricter attachment rules. | Compare sentinels across preview/PDF/Word/print/ZIP, themes and nested assets. |
| UX-041 | Proposed / deferred | Engine Sessions Hub and lifecycle. | Outside scope S5/6 A2/A3. | Verify finalization returns to Hub, no Hub redesign. |
| UX-042 | Approved direction / partial gated | Maps, Locations, StoryRecordActions.vue and engine asset ops. | S6/7 A2/A3/A4; agree per-record lifecycle. | Distinguish unlink/remove, rename preserves refs; any approved copy omits actuals/private grants. |
| UX-043 | Proposed details / gated | Engine archive/delete contracts and backup guards. | S3/6/7 A2/A3/A4; retention/recovery/schema require approval. | Verify cancel, dependency display, no dangling refs; test actual restore if approved. |
| UX-044 | Proposed / deferred | Engine session create/import. | Outside scope S4/6 A2/A3. | Preserve formation of Session 1 and existing options, no lifecycle redesign. |
| UX-045 | Approved direction, modes proposed / partial | Engine DM Guide and Vue help scoping. | S5/6 A3/A5; one help system, agree mode details. | Beginner and expert paths, accurate opt-in help with identical permissions and functionality. |

Source key: Engine = `src/legacy/arcana-engine.js` (World/rules/logistics near lines 225–242, Story 443–451, Journal 474, review 530, graph 759–781). Cover, Studio, Boundaries, Editor and ReportPreview = `src/components/{CampaignCoverField,WritingStudio,ContentBoundaries,RelationshipEditor,SessionZeroReportPreview}.vue`. Wizard, Workspace, Maps, Locations and Matrix = `src/screens/{WritingWizard,SessionZeroWorkspace,WorldMapAttachment,CampaignLocations,CharacterKnowledgeMatrix}.vue`; LocationConnections and RelationshipFilters share that directory. Named helpers are under `src/composables/`; native outputs under `desktop/`. Master §6 provides semantic QA crosswalk. Keep QA-004 language/Unicode/regional policy, QA-024 numbering, QA-037/BUG-001 reporting, QA-039/041 integrity/recovery and F01–F20 regressions as baseline guarantees. Prior functional closure does not certify new UX acceptance.

## Local Stabilization Reassessment

| Patch | Disposition | Evidence and verification |
|---|---|---|
| CampaignCoverField.vue compact layout | RETAIN | Scoped Vue and existing actions, no new ownership. Verify overlay/asset preview. |
| ContentBoundaries.vue local style/layout | REVALIDATE | Prior computed test measured gray RGB(59,59,59) and 2px border before, transparent/0px after, with 2px focus intact. Re-check after layering. |
| RelationshipEditor.vue visibility ID and attach | RETAIN | Matches PR #13 ID warning and native modal contract. Name-label overlap remains separate. |
| WorldMapAttachment.vue compact actions | ADAPT | Existing actions and layout reusable. Actual thumbnails need approved read contract if absent. |
| SessionZeroWorkspace.vue Journal layout/help | REVALIDATE | Keep three areas. Verify titles, labels and focus on integrated baseline. |
| WritingWizard.vue scoped help | RETAIN | Matches documented opt-out. Verify no missing legitimate help. |
| Hidden-heading numbering, Break Frequency | BLOCKED | Engine consumes hidden Journal heading and owns logistics projection. No CSS hiding. |
| tests/e2e/connections.spec.js and preparation.spec.js | RETAIN | Mounted interaction evidence complements upstream visual checks. Revalidate selectors, assertions and fixture coverage. |
| docs/engine-map/FEATURES.md, features.json, identifier-inventory.json | ADAPT | Preserve useful metadata, regenerate after approved root/CSS integration. |
| docs/engine-map/engine-analysis.json | REVALIDATE | Dirty in porcelain with no normalized diff. Preserve as is. |
| STABILIZATION_STATUS.md | RETAIN | Preserve STAB-001–005 definitions, STAB-006 graph, STAB-007 journal and STAB-008 shared UI. |
| Two untracked drafts | RETAIN | Preserve files; earlier conflicting IDs are superseded as planning references by Master headings. |
| Substantive local code | No SUPERSEDED finding | Upstream root/CSS did not edit the six local Vue files; do not infer equivalence from wider cascade changes. |

## Architecture Dependency Matrix

| Gate | Constraint | Exit proof |
|---|---|---|
| A0 Baseline | Main, root and CSS refs differ. | Joint choice of exact base, preservation of all local patches, artifact identity in later acceptance. |
| A1 Foundation | Shared app and layered CSS are on separate refs. | Approved integration, exact-base screenshots, native-dialog overlays, IDs and focus. |
| A2 Ownership | Engine owns saves, files and data; Steps 3/4 define transfer. | Agree owner per record, preserve schema and migrate only with recovery/backup coverage. |
| A3 Feature migration | Step 5 shell and Step 6 Session Zero precede engine-UI redesign. | Joint approval for each projection/cutover; behavior equivalence before product change. |
| A4 Resources/reports | Step 7 covers editor/assets/reports. | Approved read/write and audience contracts; offline and actual output checks. |
| A5 Shared controls/guidance | Advancement visual gate and guidance details open. | Accept pilot; agree exact guidance behavior and keyboard/label evidence. |
| A6 Safety | STAB-001, native/Word checks and human approval outstanding. | Disposable Windows and backup tests, exact-base visual acceptance, required human GitHub approval. |

## Section-by-Section Implementation Plan

Migration slices preserve behavior. Record current behavior, implement the agreed ownership and integration boundary, cut over and verify reload/restore before intentional UX changes. The product ordering below never authorizes skipping migration steps.

| Section | Behavior-preserving predecessor | Small product slices |
|---|---|---|
| P1 · 01 Campaign, World & Tone | A0/A1, Steps 3–5 as applicable, agree cover/map/collection boundaries. | Compact cover first; collections and gallery after shared IDs; Theme & Tone after pilot. |
| P2 · 02 Rules & Configuration | Step 6 rules projection and stored option equivalence. | Approved sources/help first; House Rules and layout only after agreement. |
| P3 · 03 Players & Party | Step 6 roster/dossier, Step 7 ingestion and shared asset contracts. | Four areas, optional kit/details, existing sheet imports and privacy. |
| P4 · 04 Table Agreements & Logistics | Separate existing Vue boundaries from Step 6 engine schedule migration. | Compact boundaries; structurally remove routine Break Frequency only after owner approval, keep stored values. |
| P5 · 05 Campaign Story | Step 6 story and locations, Step 7 writing/assets. | Approved Roadmap first; manuscript/scenario/cards/registry proposals after sign-off. |
| P6 · 06 Party Connections | STAB-006 Windows repair acceptance and joint Step 6 graph/edge cutover. | Graph-first redesign, then editor/dossiers/history/filters with stable geometry. |
| P7 · 07 Session Zero Journal | Step 6 headings and shared tasks/knowledge, Step 7 notes/attachments. | Three areas, optional detail, timed flow and compatibility-only handoff. |
| P8 · Review & Finalize | Separate permission to lift freeze, preserve Step 3 confirmed save/backup and Step 6 completion rules. | Compact review and severity, optional Reports/Backup, explicit confirmation. |
| P9 · Report Studio | Step 7 shared content/output and native save verification. | Full workspace, customization and visual themes, then document semantics and batch filenames. |

Integrated acceptance uses minimal and rich synthetic campaigns, legacy backups/session packages, Unicode, actual report outputs and distinct audience sentinels. Retain offline, reload, rollback and storage close safeguards.

## Risks and Unresolved Questions

- A running window can outlive a renderer build. Earlier visible differences, suspected title/focus problems and actual computed style evidence must remain distinct. Journal 07.3→07.5 was observed with a hidden heading consuming an engine number. Story 05.1–05.6 was reported consecutive.
- Root integration can expose duplicate IDs or missing nested provides. Layering does not guarantee correct field layout. Test each issue on the exact combined baseline with a screenshot, DOM and computed styles.
- A restored campaign can receive new IDs. Preserve the guard that rejects a session package still addressed to another campaign. Test stable attachment remaps, failure, abort and recovery without live data.
- Report privacy includes alt text, links, embedded images, metadata, filenames and bulk packaging. Screen filtering alone does not show export safety. Native Save/Print, Windows Electron and Word acceptance remain open.

## Decisions Requiring Joint Approval

1. Nominate the exact baseline and order for integrating Step 2 and preserving local changes. Decide whether a narrowly scoped existing Vue-only change can proceed before Steps 3–5.
2. Approve projections for numbering, logistics, shared World/location/map records and graph mounting. Approve publication and lifecycle contracts before extending them.
3. Sign off Advancement before broad select work and STAB-006 before graph redesign. Decide proposed Story layouts, Rules/House Rules, safe recovery details and guidance modes individually.
4. Authorize P8 separately and agree actual finalization blockers. Agree P9 routing, audience invariants, document semantics and export acceptance.

## Proposed First Implementation Slice

P1a covers UX-001 only. Revalidate the existing compact cover on the jointly approved baseline. If an existing asset read contract already supports it, implement keyboard-accessible preview in CampaignCoverField.vue with current props/actions. If it does not, stop that portion for agreed Step 6/7 scoping. Acceptance covers two window widths, focus/activation, missing image, legacy cover, upload/retry/reload, exact-base screenshot comparison and unchanged report visibility. No new route, store, dependency, engine projection or data format is needed for the Vue-only candidate.

## GO / NO-GO Recommendation

**GO for human review and baseline selection. NO-GO to start P1 until A0/A1 and P1a are jointly authorized.** This is an implementation-start decision. Release readiness is outside P0.
