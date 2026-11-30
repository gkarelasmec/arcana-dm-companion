# ARCANA — Session Zero Master Specification

**Project:** ARCANA — Dungeon Master Companion\
**Mission:** PRODUCT MISSION 001 — Session Zero Completion\
**Document version:** 0.1 · 2026-11-30\
**Status:** Product & UX review draft — awaiting joint Product / Engineering sign-off; not implementation authorization or release approval.\
**Repository:** https://github.com/gkarelasmec/arcana-dm-companion\
**Scope:** Session Zero (01–07), Review & Finalize, Session Zero Report Studio, and only the shared foundations needed to deliver them.\
**Audience:** Product & UX maintainer, Architecture & Engineering maintainer, Codex, Claude and future contributors.

> **The DM owns the campaign. ARCANA never dictates it.**\
> **Guide the beginner. Empower the experienced. Respect the freedom of both.**\
> Prepare less. Play more. Create once. Connect anywhere.

## 0. How to use this document

**Implementation authorization.** The Product Feature Branch Workflow in [AGENTS.md](AGENTS.md) governs the start of isolated product UI work. References in this draft to joint authorization before implementation apply where an architectural dependency or boundary change requires coordination. Unapproved product proposals, migration gates and required human merge approval retain their existing status.

This is the consolidated product specification for the November 30 hands-on UX review. It records intended behavior, not a claim that the behavior is already shipped. The previous `DEVELOPMENT_BACKLOG.md` (QA-001–QA-041), functional F01–F20 work and stabilization records remain valid historical references and regression obligations. The UX identifiers below are a separate namespace; equal numerical suffixes do not imply equal requirements. Earlier implementation/audit summaries reused some UX identifiers for different changes. Do not mark anything complete using those summaries alone. Reconcile by requirement meaning, code owner and evidence, not by number.

Approval labels:

- **APPROVED** — design direction explicitly accepted in the product review; implementation and technical design still subject to architecture review and tests.
- **PROPOSED** — candidate design for product acceptance; do not silently implement as an approved requirement.
- **PARTIAL APPROVAL** — approved elements are identified; remaining design needs confirmation.
- **DEFERRED** — retained for later product scope, not part of this implementation mission.
- **GATED** — implementation depends on named architecture, safety or acceptance prerequisites. A gate does not change the design approval status.

The reconstructed UX registry is based on the conversation decisions and the older QA backlog. Exact original screenshots/mockups and all local Codex records have not been independently re-audited for this draft. Treat ambiguous approvals conservatively. Confirm this specification with both maintainers before starting work; do not infer acceptance from an automated test pass.

### 0.1 Non-goals and stop rule

No redesign or development of Session 1+, general Preparation Mode, Game Mode, combat, Player Screen or post-session workflow in this mission. Preserve their existing interfaces and behavior. Only test handoff and compatibility at the Session Zero boundary; defer enhancements to the later missions. No migration of unrelated features, no whole-engine rewrite, no new data store, no new dependency, no merge or release simply because this document exists. If a necessary dependency lies outside the scope, report it and obtain explicit agreement before changing it.

## 1. Product vision and permanent principles

ARCANA is a companion, not a controller. It should make existing DMs more effective and help people who have never run a D&D adventure discover and enjoy the hobby. Guidance is available when it helps, not forced on everyone. A beginner may want examples and step-by-step explanations; an experienced DM may want a clear workspace and almost no prompts. Both must have the same capabilities and control.

| Principle | Required behavior |
|---|---|
| DM ownership | The DM can revise their plans, change decisions and manage user-created resources. ARCANA never dictates narrative structure, player actions or the creative outcome. |
| Minimum Input — Maximum Utility | Ask only for information that helps the DM. Do not turn preparation into administration. |
| Adaptive guidance | Teach concepts in context; explanations, examples and suggestions are optional and adjustable. |
| Progressive preparation | An idea can start as a name or short note, and be developed later. Optional details must stay optional. |
| Single source of truth | Create a resource once; connect it by stable ID across views. Do not copy records or introduce competing owners. |
| Progressive disclosure | Frequent actions visible; rare or advanced details accessible without deeply nested forms. |
| Explicit human decisions | Never infer consent, attendance, discussion completion, narrative revelation, publication or advancement from data presence. |
| Privacy by default | DM-only information remains private unless explicitly authorized for the exact audience. Knowledge is not permission to publish. |
| Reliability and reversibility | Keep saved work, history, attachment references, existing formats and recovery paths. Never delete or overwrite linked data silently. |
| Offline first | Desktop PC/Electron, local storage and bundled assets. No required accounts, runtime network calls or digital dice. |
| English interface, multilingual content | Professional US English interface; official D&D 2024 terminology where appropriate; Unicode user content, no automatic translation; system regional date/time/number presentation and local time zone; locale-independent serialized data. |
| Unified accessible UI | Existing ARCANA dark/gold theme, Vuetify where suitable, MDI SVG icons, visible keyboard focus, predictable menus and dialogs, readable layouts and tooltips. |
| Dynamic numbering | Generate visible section numbers from ordered sections, not historical internal keys. Preserve IDs and references. |

Proposed permanent wording for `README.md` / Product Vision / `AGENTS.md`, after joint approval: **“ARCANA supports the Dungeon Master at every experience level. It guides without imposing, teaches without burdening, and empowers without taking control. The DM owns the campaign. ARCANA never dictates it.”** This document does not edit those files.

## 2. Engineering alignment — reference baseline, not a migration plan

Last remote inspection on 2026-11-30: `main` at `7ab24b15f018243b76c411ae375c00a4c8356aa9`; PRs #4–#12 integrated. PR #13 (single Vue root + Pinia) integrated into `migration/vue-vuetify`, not yet in `main` at the inspection. PR #14 (`migration/step-2-css`) contained the CSS cascade layer and audit; integration was pending at that inspection. Fetch and verify all current refs and PR states before implementation; this is a snapshot, not a live guarantee.

Read the current versions of the following repository documents before changing anything:

- [AGENTS.md](https://github.com/gkarelasmec/arcana-dm-companion/blob/main/AGENTS.md)
- `CLAUDE.md` — migration work rules, including integration-branch workflow and prohibition on redesign during a migration slice.
- `ARCANA_Desktop_v0.0.16/docs/VUE_MIGRATION_PLAN.md` — official architecture sequence.
- `ARCANA_Desktop_v0.0.16/docs/MIGRATION_STATUS.md` — current handoff; ensure branch/version is correct.
- `ARCANA_Desktop_v0.0.16/docs/FEATURE_GUIDE.md` — rules for product changes while migration is in progress.
- `ARCANA_Desktop_v0.0.16/docs/ENGINE_MAP.md` and `docs/engine-map/FEATURES.md` — trace feature ownership, dependencies and legacy override chains.
- `ARCANA_Desktop_v0.0.16/docs/BASELINE.md` — existing behavior and known limitations.
- [PR #13](https://github.com/gkarelasmec/arcana-dm-companion/pull/13), [PR #14](https://github.com/gkarelasmec/arcana-dm-companion/pull/14), and the [CSS audit](https://github.com/gkarelasmec/arcana-dm-companion/blob/migration/step-2-css/ARCANA_Desktop_v0.0.16/docs/css-audit/legacy-css-report.md).

These documents govern technical execution. This product specification does not override them or change the migration order. If code and documentation disagree, stop and ask the maintainers. `big-bang-migration-BOOOM` is a source of candidate implementations, notably the relationship graph and dialogs; do not use it as a base or merge it wholesale. Review individual pieces against the current baseline and adapt only with architecture approval.

### 2.1 Architecture gates

| Gate | Description and consequence |
|---|---|
| A0 — Shared baseline | Agree on the branch/commit to use after Step 2 integration; inspect real checkout, dirty state, current build and remote refs. Preserve all uncommitted product work. |
| A1 — Vue/Vuetify foundations | Validate single root and shared plugin context, existing theme, cascade layer, scoped styles, native dialog overlays, IDs and keyboard paths. Re-test affected screenshots. No new root app, global CSS resets or ad hoc `!important` fixes. |
| A2 — Storage and ownership | Follow migration Steps 3–4 as applicable. Engine remains owner until a sanctioned slice transfers ownership. No Vue storage access, parallel write path or duplicate Pinia state. New stored fields/format changes need explicit architecture review, tested upgrade and recovery. |
| A3 — Feature migration | Steps 5–6 govern shell and Session Zero/preparation. Identify actual engine HTML, Vue screens, islands, domain functions, events and tests per slice. Migrate affected legacy UI before behavior redesign, with scope agreed in advance. Keep migration behavior-preserving; follow with separate product change. No new patch layers, HTML strings or unauthorized bridge/data hooks. |
| A4 — Resources and reports | Step 7 governs writing, import/export, assets and reports. Agree dependency boundaries before touching shared writing or audience projections. Keep TipTap and existing export/persistence contracts unless separately approved. |
| A5 — Shared controls and guidance | Extend existing components, theme, help and notifications. Use the actual Advancement reference/pilot; no global rollout before acceptance. Use system locale helpers. |
| A6 — Review and release safety | Tests, Windows/Electron acceptance, backups and audience checks; explicit human review on latest PR revision. No direct pushes to `main`, bypass, force push or merge without both maintainers' authorization and the other human's GitHub approval. Agent review is not human approval. |

Where permitted by the latest feature guide, use individual Vuetify imports and MDI SVG icons. Use `mountInRoot()` only when available on the approved baseline; do not install Pinia independently or create stores that mirror the engine. Existing native dialogs may require attached Vuetify overlays; keep focus and explicit accessible IDs. The CSS layer reduces global precedence conflicts, not all layout defects. PR #14 specifically reports that the Relationship name label overlap is not caused by `arcana.css`; investigate separately.

### 2.2 Preserving the local work

Last reported local branch: `feature/session-zero-ux-stabilization`, based on `7ab24b1`; uncommitted tracked edits and an untracked `ARCHITECTURE_COORDINATION_REPORT.md` were reported. No new commit/push/merge is authorized here. Do not switch, reset, clean, rebase or overwrite this dirty work without a preservation plan and explicit permission. Codex must inspect it and reconcile each actual diff against the updated shared baseline; preserve useful changes, avoid duplicating collaborator work. The local report is not necessarily on GitHub. Its latest contents and local state need verification on the maintainer's PC.

## 3. Target information architecture

Seven foundation steps, then a separate review action. Display numbers dynamically; retain stable data keys. Report Studio is accessible from Review & Finalize and relevant existing entry points, not another required foundation step.

| Order | UI label | Purpose |
|---|---|---|
| 01 | Campaign, World & Tone | Campaign identity, setting, reusable world records and intended play experience |
| 02 | Rules & Configuration | Ruleset, level, advancement, sources and house rules |
| 03 | Players & Party | Roster, character information, backstories, portraits and private notes |
| 04 | Table Agreements & Logistics | Table expectations, boundaries and planned logistics |
| 05 | Campaign Story | Progressive story direction, opening, major forces, roadmap, secrets and locations |
| 06 | Party Connections | Interactive relationship graph and synchronized compact editing |
| 07 | Session Zero Journal | Actual attendance, notes and tasks before Session 1, plus optional supporting tools |
| — | Review & Finalize | Readiness, integrity, reports, optional backup, explicit completion |
| — | Report Studio | Audience-aware professional preview and exports |

### 3.1 Shared UX behavior across the steps

All edits are persistent through existing approved operations. Display accurate saved/pending/error feedback; failed writes are not reported as saved. Inputs start with real existing values, or blank where the DM has made no choice. Optional means optional. No fixed character count for user-created resource collections; practical performance and usability limits must be tested rather than inventing arbitrary caps. All dynamic lists use stable IDs and safe actions, and never persist a placeholder just because the user opened an editor. Visible labels, accessibility names and context-sensitive DM Guide content must describe the actual field. Inline help and errors should be concise and understandable for beginners.

## 4. UX registry — Session Zero requirements

See the [ARCANA UI Design System](ARCANA_UI_DESIGN_SYSTEM.md) for UX-046 through UX-052. Adopt these standards progressively within approved Vue interfaces and the existing migration and review boundaries.

### UX-001 — Compact Campaign Cover Layout
**APPROVED · 01 · A1/A4**

Show a compact cover thumbnail beside Replace and Remove actions, with truthful saved status. Use existing stored image and metadata, not placeholders pretending to be saved images. Clicking the image opens an appropriate preview. Reuse the common image/attachment UI where approved; do not bypass the asset store. No technical filename/size clutter in the primary view.

**Acceptance:** upload, replace, preview, remove and reload in Electron; attachment references survive backup/restore; canceled or failed uploads leave the previous cover unchanged; keyboard-accessible actions; no unnecessary blank space.

### UX-002 — Writing Studio Toolbar Readability
**PROPOSED · shared / 01, 03, 05, 07 · A1/A4**

Keep the compact offline MDI SVG toolbar already restored in the stabilization work. Propose slightly more legible icons, clearer active/disabled states and meaningful tooltips. Use one shared editor and consistent controls; preserve formatting, local images, tables, links, lists, undo/redo and supported import/export. Do not reintroduce a redundant Formatted Preview next to the editor. Report document preview is distinct and remains essential.

**Acceptance:** formatting actions and keyboard shortcuts work, active states reflect selection, rich text and embedded assets survive reload and export, toolbar does not wrap unnecessarily, no network/font requests. Confirm the final toolbar visual with Product before rollout.

### UX-003 — Dynamic World Collections & Hidden Truths
**APPROVED · 01 · A2/A3**

Replace free-text lists for Significant Locations, Factions and Organizations, and Important Characters with three dynamic collections. Name is the only required creation field; support zero entries, add/edit/rename/remove and link existing shared resource records. Keep labels meaningful, compact, and numbered according to actual entries. Use the location registry, faction and NPC records where they already exist; do not create world-only duplicate entities. Existing imported notes/legacy text remain accessible for explicit review and linking. Do not auto-parse or discard old text. These collections belong naturally to world setting, not a generic Imported Notes wrapper. Keep Hidden Truths as optional DM-only free text, preserving its value exactly; remove the label suffix “(free text)”.

**Acceptance:** create/rename/reuse/delete test records from all three lists; a rename updates linked views without changing IDs; cancel/failure creates no phantom record; legacy text and hidden truths round-trip, remain private; test zero, small and realistically large collections.

### UX-004 — Contextual DM Guide Accuracy
**APPROVED DIRECTION · shared · A1/A5**

Correct mismatched or generic guidance such as a title tooltip on Significant Locations, a rival tooltip on Character Personal Goal, and generic logistics/story action help. Help must reflect the actual field or action, position without clipping the viewport, respect the selected guidance mode and remain available through keyboard interaction. Extend existing DM Guide instead of creating a competing help system.

**Acceptance:** review tooltips and help text for each changed step; no duplicated legacy/Vue help; test near viewport edges and inside dialogs; meaningful accessible name independent of tooltip; beginner examples do not impose narrative structure.

### UX-005 — Shared Map Gallery
**APPROVED · 01 / 05.7 · A2/A4**

All map presentations use the same underlying map/asset records. Compact visual cards with real thumbnail if available, human-readable display name without extension, real linked-location count, and Open / Link / Manage / Remove icon actions. Support multi-file upload/drop, explicit feedback, full preview and a PDF/file fallback. File size/type/original filename available under Manage rather than on the primary card. Do not show “4.141 KB” or similar technical clutter by default. Attachment read access must use an agreed asset bridge, not direct storage bypass.

**Acceptance:** multiple maps including PDF, preview/replace/link/remove and reload, counts reflect actual references, filenames and original data preserved; removing a link does not silently delete a shared asset; canceled/failed uploads truthful; old map records import correctly.

### UX-006 — Theme & Tone / Universal Multi-select
**APPROVED · 01, 02, 04 · A1/A5**

Show Genre, Tone, Themes, Inspirations, and Play Style / Balance together without another accordion. All optional; preserve existing options and selected values. Use a unified searchable multi-select with selected gold chips inside the field, visible remove action and custom Unicode input. Retain the single-select/multi-select distinction. Apply the same approved visual treatment to Allowed Rulebooks & Supplements (02), Player Expectations, Table Etiquette and Safety Tools (04). Retain quick source presets: Core 2024/25, Core 2014, Major Supplements, Campaign Settings, Additional Supplements, Additional Content, and Clear all; verify exact current labels and semantics. Use the accepted Advancement component appearance as a reference, not an excuse to turn every control into the same selection behavior.

**Acceptance:** add/remove/search/custom values; keyboard and IME; closed/open/selected/focus/hover; presets and Clear all preserve intended selection semantics; saved values survive reload; no duplicate options or auto-selection; consistent at different window widths. Advancement pilot and shared component coordination must precede rollout.

### UX-007 — Rules & Configuration Layout
**PARTIAL APPROVAL · 02 · A3/A5**

Approved: unified Allowed Sources control and preserved quick source presets (UX-006). Proposed layout: Game System & Progression (Ruleset full width, Starting Level and Advancement together); Allowed Sources with quick actions immediately below; House Rules separate. Keep existing fields and allowed values. Decide whether House Rules should retain its existing textarea or use shared Writing Studio after seeing the compact layout. Preserve stored compatibility and current ruleset semantics.

**Acceptance:** approved control changes do not alter game calculations, level or source selection semantics; existing campaigns retain their choices; ruleset/level/advancement controls remain accessible. Obtain approval for layout and House Rules treatment before their implementation.

### UX-008 — Players & Party Simplification
**APPROVED · 03 · A2/A3/A4**

Player Preparation Kit appears only here, collapsed by default. Party Size and compact roster cards display existing character portrait/token (fallback icon), character name, player name, species and class. Edit one selected character at a time; no wall of repeated dossiers. Four primary sections:

1. Character Information: Player Name, PDF Character Sheet upload/import + explicit review, Character Name, Species, Class, Subclass, Level, Background, Alignment.
2. Character Backstory: existing shared Writing Studio and supported import.
3. Portrait & Token: consistent asset preview/replace/remove controls, reuse where approved.
4. DM Private Notes: simple private note input.

Remove the separate sixteen-field optional dossier from the primary form without destroying any information. Proposed destinations for explicit review: appearance, personality, origins, defining events, motivations, personal goals, ideals, bonds and flaws/fears → Backstory; allies/rivals → Party Connections; organizations → factions; significant locations → registry; secrets → Secrets; personal quest hooks → arcs/quests; unresolved questions/expectations → private notes. These are navigation/linking destinations, not permission to silently concatenate, reclassify, expose or delete existing data. Preserve old records in a discoverable review path until an approved migration is complete. Simplify redundant accordion labels. Keep native file chooser behavior but use consistent accessible triggers. Character Status remains an existing functional requirement; preserve behavior and review its location with Product rather than inventing a new status model.

**Acceptance:** four fictional player names/sheets, correct import preview and explicit apply, no silent overwrite of manual fields, name extraction where supported, roster selection and editing; assets/references and private notes survive restart/backup; legacy dossier values retained and not leaked; minimal incomplete character and full character both usable.

### UX-009 — Table Agreements & Logistics
**APPROVED · 04 · A2/A3/A5**

Three primary sections: Table Agreements, Content Boundaries, Session Logistics. Table Agreements exposes Player Expectations, Table Etiquette and Safety Tools via UX-006; guide remains optional; Additional Agreements & DM Notes retains its existing function unchanged. Remove the redundant wrapper around safety tools/notes. Compact logistics: Session Frequency and Play Format; seven weekday buttons; Starting Time (system locale picker) and Duration; Minimum Players Required (bounded by party size) and Session Location; Absence Policy; Additional Notes. No extra optional logistics wrapper. Remove Break Frequency from the primary form by actual approved projection/ownership changes, not CSS hiding; preserve existing stored values and future access as agreed. Planned logistics never imply actual attendance or session facts.

**Acceptance:** all fields optional as appropriate, valid party-size/minimum relationship, keyboard-accessible weekday/time controls, persistence and regional formatting, old break-frequency value retained after editing and export/restore; no duplicate section. Verify exact validation and legacy display policy with Engineering.

### UX-010 — Compact Content Boundaries
**APPROVED · 04 · A2/A3/A5**

One compact row per predefined topic: Graphic Violence & Gore, Body Horror, Torture, Sexual Content, Sexual Violence, Harm to Children, Animal Cruelty, Suicide & Self-Harm. Three mutually exclusive choices (Allowed / Veil / Line), with no choice as the initial state, and ability to deselect. Selected label and color both communicate state. Notes icon opens optional notes; add custom topics. Explain Line and Veil in the existing guide. No names attached to personal boundaries and no assumption of group consent or player publication. Preserve explicit prior choices and notes.

**Acceptance:** blank remains blank, every transition and deselection persists, custom topics/notes accessible and private by default, responsive rows and keyboard use; no accidental conversion of unspecified to Allowed.

### UX-011 — Interaction State & Visual Defects
**APPROVED · shared · A1/A5 · GATED**

Correct unreadable expanded headers, unwanted full-area focus outlines, gray inputs/double borders, inconsistent hover/disabled/selected states, overlapping labels and menu placement. Preserve legitimate visible keyboard focus; do not remove accessibility affordances to solve a styling problem. Re-test on the agreed Step 2 baseline, especially PR #14's 24 intentionally shifted screenshots, before changing local styles. Fix actual causes, not symptoms hidden by CSS. A relationship label overlap may remain independently of global CSS isolation.

**Acceptance:** reproduce and record each defect with exact build and step, compare before/after, verify mouse/keyboard/focus and narrow widths in real Electron, no unrelated global style regressions. Report un-reproduced observations as such.

### UX-012 — Campaign Story Workspace
**PROPOSED · 05 · A2/A3/A4**

Seven numbered compact subsections; avoid massive scrolling through all editors. Proposed visible labels: 05.1 Campaign Framework; 05.2 Campaign Manuscript; 05.3 Opening Scenario; 05.4 Antagonists & Major Forces; 05.5 Campaign Roadmap; 05.6 Secrets & Revelations; 05.7 Campaign Locations. Present equal hierarchy and a selected/expandable editor with one primary area at a time. Preserve existing framework fields (Campaign Type, Scale, Narrative Focus, Story Structure), legacy source details and all data. Final collapse/navigation behavior needs explicit Product approval.

**Acceptance:** dynamic numbering and navigation consistent, no nested accordion maze, no data lost switching areas, advanced fields discoverable, zero optional story items valid.

### UX-013 — Campaign Manuscript Simplification
**PROPOSED · 05.2 · A3/A4**

Keep DM-only Campaign Manuscript with the shared Writing Studio and import. Retain optional writing guide and read-only live planning context sourced from existing framework data. Remove Imported Notes from the main form only after providing an explicit legacy-review/link path. Do not ask the DM to rewrite already stored premise, NPCs, antagonists, factions, locations, quest hooks, hidden truths or arcs. Preserve imported content and original permission; never copy it to a public report by default.

**Acceptance:** saved rich manuscript and notes round-trip; no duplicate content field required; context updates when source changes; old imported notes remain accessible; private canaries absent from player outputs.

### UX-014 — Opening Scenario Refinement
**PROPOSED · 05.3 · A2/A3/A4**

Retain optional Opening Scenario type, Starting Location (linked existing registry record), Opening Event, Initial Adventure Hook, and explicitly titled Opening Narration in shared Writing Studio. No required opening hook or predetermined scene. Existing Session 1 handoff should reference the approved planning content without re-entering it; do not redesign later preparation screens here. Actual events are not inferred from planned text.

**Acceptance:** optional scenario valid, link/select existing location, rename propagates by ID, private opening narration preserved, existing handoff remains functional and does not manufacture actual events.

### UX-015 — Antagonist Card Management
**PROPOSED · 05.4 · A2/A3/A4**

Rename to Antagonists & Major Forces if approved. Start with a compact list/card of name, type/role summary, portrait/icon and management actions. Create with name; optional Type, Motivation, Role, Visibility, Dossier/Backstory, Portrait and existing-resource links. Goals & Weaknesses, relationship to party and secrets/notes remain accessible as appropriate optional details. A major force may be an NPC, faction or something else; no mandatory NPC creation. Retain history, archive, reorder and duplicate behavior where already supported; use stable record links and guarded removal.

**Acceptance:** no antagonist required, create and link an existing resource without duplication, edit/rename and optional details, privacy preserved, legacy details accessible; no implicit public visibility.

### UX-016 — Progressive Campaign Roadmap
**APPROVED · 05.5 · A2/A3**

Session Zero establishes an evolving narrative direction, not a fully predetermined plot. Support zero arcs; if creating one, title only required. Optional Central Idea, Estimated Level Range and dynamic Potential Milestones. Compact concept/outline cards; details grow as the DM needs them. Preserve existing objectives, major events, start/completion conditions, related resource links, status and rich writing. The same records should support future preparation and actual outcomes, without duplicate data. Existing framework/manuscript supplies overall narrative direction. Narrative milestones are not automatic advancement; optional level links do not grant level-ups. Candidate lifecycle (Concept / Planned / Active / Resolved / Archived or Abandoned) requires compatibility review; preserve existing stored values and explicit DM control.

**Acceptance:** minimal arc and detailed arc both work, reorder/edit/link milestones, no forced story structure, no auto-completion or leveling, preserve legacy content and shared IDs. Validate the experience with DMs after implementation; do not treat proposed lifecycle labels as already approved data changes.

### UX-017 — Secrets & Revelations
**PROPOSED · 05.6 · A2/A3/A4**

Compact record cards with title, optional category/status and description; optional clues and shared Knowledge Matrix link. Retain existing save/link/reorder/archive operations and rich notes. A secret may exist with no clue or planned revelation. Knowledge, planned reveal, actual reveal and publication authorization are separate concepts. No automatic disclosure or permissions based on record status.

**Acceptance:** create a minimal secret, link clues and existing knowledge, edit/archive safely, preserve old details and stable IDs, all DM-only canaries excluded from unauthorized outputs.

### UX-018 — Unified Campaign Location Registry
**PROPOSED · 01 / 05.7 · A2/A3/A4**

One searchable registry across the campaign, with hierarchy/list or tree and compact selected location editor. Name required only on creation; optional type, parent, lore, artwork, linked maps and connected resources. Reuse the same entries in Significant Locations, Opening Scenario and graph filters. Existing location IDs and relationships must remain intact. Guard deletion and avoid invalid parent cycles; archive when supported. Do not force a hierarchy or classify a free-text legacy note without review.

**Acceptance:** add/select/link/reorder where appropriate, rename propagates, hierarchy validation and safe removal, shared map links survive, no duplicate record from a second view, private lore remains private.

### UX-019 — Graph-first Party Connections Workspace
**APPROVED · 06 · A1/A2/A3 · GATED**

Treat the Obsidian-inspired interactive relationship graph as a signature ARCANA feature. Repair the existing graph/dialog functionality first (STAB-006), verify on Windows, then redesign the workspace. Graph first with a full-screen or expanded view, reused portraits/tokens, clear directional edges, labels, selected nodes, pan/zoom/fit, move/connect and layout. Retain personal/shared/campaign views and DM-only/secret distinctions. Existing graphs, position data, visibility and edge IDs preserved. Evaluate candidate `big-bang` graph code in coordination with Engineering, not a wholesale branch merge.

**Acceptance:** add/select/move/connect/delete through supported operations, pan/zoom/fit and keyboard alternatives for core actions, persisted positions after reload, direction and visibility correct, no orphan nodes/edges on cancel/failure. Test small and larger synthetic networks (e.g. 5, 50 and 100 entities as performance exploration, not hard capacity promises).

### UX-020 — Minimal Relationship Editor
**APPROVED · 06 · A1/A2/A3 · GATED**

Simple editor for the two endpoints, relationship type/name and character visibility with DM-only default for new private relationships, plus optional private notes. Advanced status, history and resource links available separately. Preserve current valid existing choices. Relationship direction, actual character knowledge, and report/publication authorization are distinct. Prefer existing entities before creating new ones. No persisted unnamed entity on merely opening a dialog.

**Acceptance:** menus open above/inside the native dialog correctly, unique labels and accessible IDs, keyboard selection, save/reload/remove, editing visibility does not reveal other data, graph/dossier agree on one record. Verify overlapping label and native-control styling defects independently.

### UX-021 — Compact Connection Dossiers
**APPROVED · 06 · A2/A3**

Replace repeated per-character wall-of-forms with a compact list of actual relationships linked to the graph. Editing one relationship updates the same record in both views. Select an existing NPC/entity first; create a minimal named entity when needed. Retain both synchronized graph and dossier experiences; neither becomes a separate database.

**Acceptance:** graph and list reflect rename, edit, direction, visibility and removal instantly or after documented save; no duplicated relationship records, existing history remains accessible, privacy and filters match.

### UX-022 — Progressive Relationship History
**APPROVED · 06 · A2/A3**

Pre-campaign history is optional; do not require a timeline for every edge. Actual relationship changes can be recorded explicitly by the DM as the campaign progresses. Retain existing status/history and preserve chronology. Do not fabricate events or automatically convert planned history to facts. Future live/post-session editing is deferred; preserve current behavior.

**Acceptance:** create relationship without history, append/edit existing history through permitted operations, reload and backup retain chronology and visibility; no auto-generated actual events.

### UX-023 — Relationship Search, Filters & Actions
**APPROVED · 06 · A1/A3**

Compact graph toolbar with search, core actions and optional filters. Location Connections becomes a distinct view rather than a large block before the graph. Keep existing filter choices and views; search/focus must act on the same entity IDs as the graph and dossiers. Maintain clear selection and useful empty states.

**Acceptance:** search/focus nodes, clear/apply filters, location view and personal/shared/campaign views remain coherent; toggling filters never deletes hidden data; labels, tooltips and keyboard access correct.

### UX-024 — Session Zero Journal Redesign
**APPROVED · 07 · A2/A3/A4**

Primary view contains exactly three practical areas: Attendance, Session Notes, Before Session 1. Attendance compact roster with Mark All Present and separate explicit confirmation; marking boxes is not confirmation. Session Notes uses the shared DM-only Writing Studio. Before Session 1 is a compact actionable checklist. Optional supporting tools (discussion guide, briefings, knowledge, actual session details, attachments, quick decisions) available separately, collapsed by default with no deep nesting. Remove duplicate recap/conclusions/preparation inputs from primary view, not stored records. Do not infer completion from an entry or a visit.

**Acceptance:** target basic recording flow under two minutes in a controlled manual usability trial (not a measured current result), excluding optional narrative/detail entry. Record attendance, notes and tasks, save/reload, edit without extra navigation. Preserve explicit confirmation, historical notes and all legacy optional values.

### UX-025 — Unified Session Notes
**APPROVED · 07 · A3/A4**

One prominently labeled Session Notes editor for the actual Session Zero conversation. Keep DM-only rich writing. Existing recap, conclusions, quick notes and preparation content remain recoverable; do not silently concatenate text or change its visibility. Optional quick decision log remains available as a lightweight tool, not a mandatory second record.

**Acceptance:** one clear primary editor, rich text persists, previous note variants remain accessible, no duplicate required entry or automatic agreement inferred from text.

### UX-026 — Compact Discussion Guide
**APPROVED · 07 · A3/A5**

Optional grouped checklist: Campaign/World; Rules; Players; Table Agreements; Beginning Adventure. Reuse existing topic keys, checkmarks, custom/excluded topics. Grouping and help make the guide useful to beginners without forcing an eighteen-item administrative checklist. Distinguish preparation already available from actual discussion explicitly confirmed by the DM.

**Acceptance:** collapsed optional guide, existing checks/custom items persist, toggling a related field does not check the discussion item, keyboard and accurate progress, no blocking on untouched topics.

### UX-027 — Character Briefing Simplification
**APPROVED · 07 · A2/A3/A4**

Select a character from the existing roster; open only that character's briefing, using shared personal situation and knowledge records and explicit private/public permissions. Avoid repeated whole-party forms. Existing initial party status and formation information is reused or linked to the opening scenario, not duplicated. Actual status changes remain explicit.

**Acceptance:** switch among four characters without losing edits or leaking another character's private briefing; individual output respects intended recipient; no new parallel roster or briefing data owner.

### UX-028 — Knowledge Matrix Refinement
**APPROVED · 06/07 · A2/A3/A4**

Keep a single shared Knowledge Matrix for secrets, clues and character knowledge. Provide a compact optional entry point in Journal and connected story/relationship views. Preserve existing entries, statuses, notes, intended recipients and planned/actual revelation distinctions. Show only authorized content in player-facing projections. No second knowledge matrix, no inferred revelation date or consent.

**Acceptance:** linked entry updated in all views, per-character knowledge/visibility remains distinct from publication authorization, private notes and clues survive backup, individual and public canary tests pass.

### UX-029 — Session 1 Handoff
**APPROVED · 07 / Review · A2/A3**

Before Session 1 checklist and relevant approved foundation context are available through existing handoff mechanisms. Keep one task record and explicit done state; do not create duplicate preparation forms or assume tasks completed. Planned opening, party and knowledge context remain planning data until actual play is recorded. Preserve existing Session 1 compatibility and allow different starts. No new Session 1 or Preparation Mode UI implementation in this mission.

**Acceptance:** create and complete a test task, reload, finalize Session Zero, inspect existing handoff in an isolated fixture for expected data and task state; no copied duplicate data or actual events, no later feature redesign.

### UX-030 — Compact Review & Finalize Dashboard
**APPROVED · Review · A2/A3/A4**

Campaign summary at top (stored cover, identity, ruleset and party where available), seven compact section-review rows with Edit and explicit review/confirm actions, actionable integrity summary, optional narrative readiness collapsed, secondary report and backup actions, persistent primary Complete Session Zero action. Avoid huge stacked summaries and re-entry. Keep foundation editable after completion.

**Acceptance:** summary uses saved data, exact Edit links, review state synchronized with sidebar/section action, optional narrative guide does not block; completion remains explicit and all foundation records editable afterward.

### UX-031 — Review States & Integrity Severity
**APPROVED · Review · A2/A3**

Separate Reviewed / Not Reviewed (explicit review), Needs Attention (warning) and genuinely Required blockers (invalid data or integrity preventing safe continuation). Do not interpret zero reviewed sections as unready if there are no real blockers. Do not force all seven confirmations. Derive warnings from actual records, with a reason and a direct fix/review route. Missing optional artwork, antagonists, arcs, narrative detail or unreviewed guidance is not itself a blocker. Exact mandatory data validation rules need joint agreement; preserve existing integrity checks and no silent auto-repair.

**Acceptance:** fixtures for minimal valid, warning and real invalid/broken records; counts and status update correctly; visit/population does not mark review, optional incompleteness does not block, genuine blocker is clear and actionable.

### UX-032 — Finalization Flow
**APPROVED · Review · A2/A3/A4**

Review → optional Reports/Backup → Complete Session Zero. Explicit completion, no mandatory report generation or backup, and all campaign foundation remains editable. Keep existing initial snapshot/persistence protections and accurate confirmation on success/failure. Existing Session 1 unlock remains compatible. Target routine finalization under one minute excluding content edits and export; combined basic Journal + Finalize target under three minutes. These are product goals, not verified benchmarks.

**Acceptance:** complete a minimal valid campaign and a rich campaign; cancel/failure does not show success or unlock incorrectly; reload confirms state; optional export or backup never forces completion; timed manual workflow recorded.

### UX-033 — Full-screen Report Studio
**APPROVED · Report Studio · A4**

Replace the cramped native preview modal with an approved full-size document workspace: audience label, navigable document outline, A4 preview with zoom/fit, clear export and print actions, appropriate layout at smaller windows. Maintain preview as part of report production (not the removed Writing Studio Formatted Preview). Keep existing DM / Public Party / Individual Character editions and batch individual export.

**Acceptance:** preview readable and navigable without nested scroll traps or wrapped action rows; keyboard accessible; select audience and character without changing data; all export routes retained.

### UX-034 — Report Customization
**APPROVED · Report Studio · A4**

Optional side panel for themes and eligible content selections, with immediate or clearly refreshed preview, reset to defaults, persisted existing preferences. Use meaningful defaults and omit empty optional sections. Customization only controls allowed content, never grants access to private data or changes the manuscript. Keep report generation usable without customization.

**Acceptance:** select/reset content and theme, preferences round-trip, live/refresh preview matches outputs, unavailable/private sections cannot be included by a checkbox.

### UX-035 — Report Themes
**APPROVED · Report Studio · A4**

Show visual thumbnails of the three existing themes: ARCANA Classic (Dark & Gold), Adventurer's Journal (Fantasy Parchment), Print Friendly (Minimal & Clean). Keep the economical print option, legibility, consistent cover/heading treatment and offline local assets. Use actual stored cover only if audience-authorized. No unnecessary new theme system.

**Acceptance:** three distinguishable themes and readable cover/body/TOC in PDF and Word as appropriate; Print Friendly economical; no invisible titles, accidental blue default links or remote assets. Theme choice does not modify content permissions.

### UX-036 — Document Structure & Export Quality
**APPROVED · Report Studio · A4**

Logical chapters, dynamic section numbering, actual table of contents, appropriate headings, running headers/footers/page numbers and sensible page breaks. Omit empty optional sections; avoid cover page with unintentional large blank area, unreadable dark subtitles or poor contrast. Preserve rich writing, Unicode and authorized assets. Prefer a coherent report over a raw dump of form fields.

**Acceptance:** inspect actual multi-page PDF, DOCX and print outputs, long Greek/English and other supported Unicode, images/tables/lists, correct heading structure, page breaks and numbering; no unauthorized data in any format.

### UX-037 — Professional Campaign Reports
**APPROVED · Report Studio · A4**

Generate readable, book-like documents that DMs are comfortable sharing or printing, with campaign branding, edition/confidentiality markers, appropriate title and coherent narrative chapters. Reuse stored material; no extra required writing. Do not fabricate connective narrative or a completed fact that is absent from records. Proposed routine generation target: under 30 seconds from existing data, excluding optional customization; validate rather than claim achievement.

**Acceptance:** review realistic rich reports with DM and player audiences, readable digital and printed editions, no empty placeholder chapters, no duplicate manual writing.

### UX-038 — Native Word Structure
**APPROVED · Report Studio · A4**

DOCX remains editable, using actual Word Heading 1–3 styles, navigable structure, meaningful tables and supported rich formatting. Do not embed the entire report as flattened screenshots. TOC/page-number implementation must be compatible with Word; if a field needs updating, communicate this honestly. Preserve Unicode, images and permissions.

**Acceptance:** open exported DOCX in Word, inspect navigation pane and heading styles, edit content, inspect layout and actual TOC/page behavior, inspect XML for structure and privacy; rendering alone does not prove correct Word semantics.

### UX-039 — Individual Report Filenames
**APPROVED · Report Studio · A4**

Use the intended character name for individual report filenames, with safe filenames and collision-safe fallback for missing/duplicate names. Preserve batch ZIP and recipient mapping. Do not expose private names or notes through filenames or metadata beyond the authorized audience. Never overwrite another character's report silently.

**Acceptance:** four fictional named characters plus duplicate/unnamed/Unicode/unsafe filename cases; each output belongs to correct recipient; distinct archive entries, no collision or private metadata leak.

### UX-040 — Report Output Consistency & Privacy
**APPROVED · Report Studio · A2/A4**

One audience-aware content projection for preview/PDF/DOCX/Print and individual ZIP packaging. Same intended content and hierarchy, not necessarily pixel-identical rendering. DM-only manuscript, private notes, antagonists, hidden arcs, secrets, attachments and graph/knowledge details excluded from public or individual editions unless explicitly authorized for that exact audience. Preserve existing stricter private attachment policy. Knowledge does not authorize publication. Check nested text, images, links, alt text, filenames, metadata, headings and archive contents. No automatic publication.

**Acceptance:** DM, party and four individual outputs across all themes and available formats; compare authorized content, inspect actual PDF/Word/ZIP/print and internal XML/metadata; unique private sentinel per audience never leaks. Verify reports offline, with missing assets and export cancellation/failure. Existing sample exports from the UX review were small and do not establish this acceptance.

## 5. Horizontal principles and deferred scope

### UX-041 — Contextual Session Actions
**PROPOSED · DEFERRED for later sessions · A2/A3**

Campaign Sessions Hub: context-specific actions for draft/planned/completed sessions, distinguishing review of actual outcomes from editing a plan. Group import/export and less-used actions. Session Zero completion must still return to the existing hub correctly; no general Hub redesign in this mission.

### UX-042 — Universal Resource Management
**APPROVED DIRECTION · horizontal · A2/A3/A4 · GATED**

The DM must be able to edit, rename and delete user-created resources wherever safe, with contextual additional actions (duplicate, archive/restore, reorder/move, export, link/unlink) only where meaningful. Use one consistent action pattern, compact menu and accessible labels. Renaming changes display name, not stable identity. Duplicating creates new identities for the intended copy while preserving appropriate shared references; no copied actual events, attendance, revelations or private authorization changes by default. Exact actions per resource and state require joint review. Apply only to Session Zero resources affected by approved slices; universal rollout outside Session Zero is deferred.

**Acceptance:** editing and renaming linked test records preserves references; remove/unlink are distinct; menu shows only meaningful actions; duplication/cancel behavior and data ownership reviewed before implementation.

### UX-043 — Safe Deletion & Recovery
**PROPOSED DETAILS · horizontal · A2/A3/A4 · GATED**

DM control includes safe deletion. Show real dependencies where relevant (relationships, arcs, sessions, shared maps/assets), clear consequences and confirm destructive actions. Archive or unlink as alternatives when supported; never silently destroy history or unrelated shared records. Proposed Recently Deleted and restore mechanism requires architecture design (retention, storage, backup, permissions, ID/reference semantics). Do not promise universal undo or introduce tombstones/soft-delete data model without approval. Use existing safety contracts in the meantime.

**Acceptance:** agreed deletion policy per resource, referenced/unreferenced/legacy cases, cancel leaves data unchanged, no dangling references or unauthorized export, no cascade deletion unless explicitly approved and tested. If recovery is supported, demonstrate actual recovery and backup behavior.

### UX-044 — Session Creation & Lifecycle
**PROPOSED · DEFERRED · A2/A3**

Preserve Continue Previous Session, Create from Scratch and Import Session Material. Proposed Duplicate Existing Plan copies preparation only, not actual attendance, events or consequences. Continuity should use recorded completed state rather than treating a planned session as actual history; verify in future Session Management mission. No implementation here beyond existing Session Zero boundary compatibility.

### UX-045 — Adaptive Dungeon Master Guidance
**APPROVED PRODUCT DIRECTION · horizontal · A3/A5; detailed modes proposed**

Extend the existing DM Guide, not a separate help system. Candidate adjustable modes: Beginner (step-by-step contextual concepts, practical examples, first campaign/session help), Experienced (discreet optional advice), Minimal Guidance (help on request). Allow change any time, with identical functional access. Use existing example campaign or synthetic tutorial data without affecting actual campaigns. First Campaign Guide and contextual examples should help newcomers start the hobby; no mandatory onboarding, forced fields, prescribed story, or claims that ARCANA decides what is best for every table. First Session Guide and guidance for later screens are deferred until their mission.

**Acceptance:** beginner can create and finalize a minimal campaign with guidance; experienced DM can complete same task without compulsory walkthrough; switching guidance level preserves all content, permissions and features; help accurately describes the actual field. Confirm exact UI/labels and test with novice and experienced DMs.

### UI standards registry extension

The following IDs are part of the canonical UX registry. Their definitions live in the linked sections of the ARCANA UI Design System.

| ID | Canonical definition |
| --- | --- |
| UX-046 | [File uploads](ARCANA_UI_DESIGN_SYSTEM.md#ux-046--file-uploads) |
| UX-047 | [Buttons](ARCANA_UI_DESIGN_SYSTEM.md#ux-047--buttons) |
| UX-048 | [Section completion](ARCANA_UI_DESIGN_SYSTEM.md#ux-048--section-completion) |
| UX-049 | [Dropdowns](ARCANA_UI_DESIGN_SYSTEM.md#ux-049--dropdowns) |
| UX-050 | [Navigation and sidebar](ARCANA_UI_DESIGN_SYSTEM.md#ux-050--navigation-and-sidebar) |
| UX-051 | [Contextual DM guidance](ARCANA_UI_DESIGN_SYSTEM.md#ux-051--contextual-dm-guidance) |
| UX-052 | [Writing Studio toolbar](ARCANA_UI_DESIGN_SYSTEM.md#ux-052--writing-studio-toolbar) |

## 6. Reconciliation with historical backlog and stabilization

This crosswalk is semantic and provisional until Codex checks the local tracker, current code and original requirement descriptions. It does not replace the historical QA/F/STAB namespaces or close their tests. The older `DEVELOPMENT_BACKLOG.md` describes an earlier baseline; its statements about branch, Vuetify installation and fixed en-US number formatting are historical, not current rules. Follow the latest approved engineering and regional formatting policy.

| Current requirement(s) | Related historical QA IDs | Relationship |
|---|---|---|
| UX-001, 005 | QA-002, 003, 005, 011, 012 | Compact cover/maps and shared asset UI; preserve upload feedback, optimization and original data. |
| UX-002, 013, 025 | QA-017, 018 | Shared writing and removal of redundant editor preview; report preview retained. |
| UX-003, 018 | QA-020, 021 | World collection and registry reuse; no duplicate entities. |
| UX-004, 011, 045 | QA-006, 016 | Correct contextual help and visual/accessibility defects. |
| UX-006, 007 | QA-016 | Unified selection controls and optional layout refinement. |
| UX-008 | QA-007–012 | Roster, sheet import, character status, dossier and file management. |
| UX-009, 010 | QA-013–016 | Content boundaries and compact logistics. |
| UX-012, 013, 014 | QA-021–024 | Story layout, framework/manuscript, opening and dynamic numbering. |
| UX-015–017 | QA-019, 025, 026 | Antagonists, progressive arcs, secrets and clues. |
| UX-019–023 | QA-027–029 | Graph, dossiers, relationship history, location filters. |
| UX-024–029 | QA-030–036 | Journal, attendance, knowledge, briefings, discussion, decisions/tasks and handoff. |
| UX-030–032 | QA-001, 024, 038–041 | Explicit review, integrity, optional readiness and backup. |
| UX-033–040 | QA-037 | Full report experience and output fidelity/permissions. |
| UX-042–043 | QA-005, 011, 020, 025–029, 041 (related) | Contextual resource management, stable identity, dependency safety and recovery. |

QA-004 (language) remains a horizontal regression obligation; QA-009 (character status), QA-002/003/007/008/011/012 (asset and import behavior), QA-024 (dynamic numbering), QA-039/041 (integrity and backup) must not disappear merely because their names changed. Preserve all implemented F01–F20 behavior unless a specific approved requirement supersedes it and migration/acceptance prove the transition. Original functional implementation was reported passing tests; manual acceptance and release gates were not completed.

### 6.1 Local stabilization status — last reported, not independently verified in this document

| ID | Last reported state | Required next action |
|---|---|---|
| STAB-001 | Persistence hardening implemented; original freeze trigger unconfirmed; synthetic queue tests only establish tested behavior. | Controlled Windows dirty-save/close/restart test on disposable profile, rich text and assets. Collect diagnostics. Do not mark the original freeze fixed without evidence. |
| STAB-002 | Player Preparation Kit moved from 01 to 03; visual location observed. | Re-test collapsed default, actual import/use and persistence on agreed baseline. |
| STAB-003 | Compact MDI toolbar restored and icons observed. | Test actual formatting, undo/redo, image and rich export; UX-002 final visual pending. |
| STAB-004 | Original campaign storage not verified; disposable profiles intentionally show separate data. | Never treat missing real campaigns in a disposable profile as data loss. Inspect actual profile only with explicit permission and backup safeguards. |
| STAB-005 | Reserved / no confirmed requirement. | Do not invent a defect or close this ID. |
| STAB-006 | Local relationship dialog menu attachment, accessible IDs, selected field styling, mounted graph/dossier persistence tests reported. | Windows visual acceptance, re-test on PR #13/#14 foundations; review big-bang candidate graph code before graph-first redesign. |
| STAB-007 | Local primary Journal areas, grouped optional guide and attendance behavior reported. | Reconcile legacy optional projections; manual timed trial and Windows acceptance; preserve data. |
| STAB-008 | Local Content Boundaries compact controls, optional notes, scoped style fixes reported. | Retest layout on updated CSS baseline. Break Frequency remains visible pending approved ownership/projection change; CSS hiding was reverted. |

Other reported local changes: compact cover UI, compact map attachment controls (no true thumbnails pending approved asset-read access), Campaign Story and Journal numbering. Confirm actual file ownership and diff before treating any UX requirement as fully implemented. The previous Codex audit's 7 full / 14 partial / 6 blocked / 2 not implemented classification used mismatched UX IDs; it is not an authoritative closure count. Earlier automated test counts are not transferable to a changed checkout. The previous renderer was likely serving an older built bundle based on process and bundle timestamps; confirm current running renderer build, not only successful compilation. Do not assume the previous observation is the current state.

### 6.2 Known architecture findings and product observations

- Step 2 CSS audit found 344 matching legacy rules, including 20 reaching Vuetify components; the `@layer legacy` solution does not fix every defect. PR #14 identifies 24 intentionally shifted screenshots and a separate Relationship name overlap question. Re-evaluate, do not erase keyboard focus or blindly carry local CSS overrides forward.
- Native `<dialog>` top-layer behavior can hide overlays unless attached correctly; the single root does not imply the old dialog contract has disappeared.
- Restored campaigns reportedly refuse older session reports because IDs are remapped while report IDs remain old. Preserve and test baseline; decide the expected contract with Engineering before changing it. This is a genuine cross-feature storage concern, not authorization to expand this mission.
- Report Studio sample review showed cramped preview, low-contrast cover title/subtitle, nearly unreadable contents, default link styling, awkward page usage and generic individual filenames when characters were unnamed. Samples lacked meaningful rich-content/privacy stress data; verify actual reports with a richer synthetic fixture.
- Section numbering must derive from visible sections; old internal indices, including skipped historical indices, must remain stable. Avoid treating missing visible number as a reason to renumber stored keys.

## 7. Execution sequence — one section at a time

Only the maintainers can choose and authorize the technical slices. The product order below is an acceptance order, not a replacement for the official migration plan. Shared prerequisites may be needed first; no implicit approval to jump to migration Step 6 or Step 7. Product UX work should follow an agreed behavior-preserving migration slice, with a separate product-change review where necessary. If a section cannot safely finish, record the blocker rather than declaring it accepted or starting unrelated implementation.

| Package | Product deliverable | UX scope | Architecture dependency / decision |
|---|---|---|---|
| P0 | Preserve work, reconcile baseline and agree architecture | All relevant | A0–A6; read-only audit first, Step 2 integration and real Electron check; agree prerequisite Steps 3–5 or explicitly scoped exception. |
| P1 | 01 Campaign, World & Tone | 001, 003–006, 011; relevant 002/042/043/045 | Shared assets and collection ownership; approved control/Advancement pilot. Location registry contract may be prerequisite; no arbitrary schema change. |
| P2 | 02 Rules & Configuration | 006, 007, 004, 011, 045 | Shared control reuse; finalize open layout and House Rules decision. |
| P3 | 03 Players & Party | 008, 002, 004, 011, 042/043/045 | Roster/status, sheet import and shared asset/editor contracts; preserve legacy dossier. |
| P4 | 04 Table Agreements & Logistics | 006, 009, 010, 011, 045 | Boundaries and schedule semantics; Break Frequency projection approved by owner. |
| P5 | 05 Campaign Story | 012–018, shared 002/004/005/011/042–045 | Finalize proposed layouts; common resource/knowledge model and writing; steps 6/7 dependencies. |
| P6 | 06 Party Connections | 019–023, relevant 028/042/043 | STAB-006 Windows acceptance, graph migration and candidate code review; preserve privacy/history. |
| P7 | 07 Session Zero Journal | 024–029, relevant 002/004/045 | Shared roster, writing, knowledge and task contracts; handoff compatibility only. |
| P8 | Review & Finalize | 030–032, backup and integrity regression | Agreed blocker policy; explicit review and completion, storage snapshot, no required optional tasks. |
| P9 | Session Zero Report Studio | 033–040 | Step 7, audience projection, rich editor and export services; real PDF/Word/Print/ZIP. |
| P10 | Integrated Session Zero acceptance | All approved in-scope items | Full cross-step regression and human approval; no later feature implementation. |

### 7.1 First authorized next task proposal: P0 read-only alignment

Before any edits, request a Codex report that:

1. Identifies current branch, dirty/untracked paths, local HEAD, remote refs and latest integration/main relationship. Preserve current work; do not switch, reset, clean, rebase or merge. If fetching is authorized, fetch only; report changes. No commit/push.
2. Reads the current architecture rules and identifies contradictions or changes since the snapshot in section 2. Establishes exactly which migration dependencies block P1. Distinguishes migration work from product implementation.
3. Reconciles original UX-001–045 by title and behavior with local tracker and actual diffs. For each in-scope requirement record approval status, owner, implementation evidence, tests, missing work, dependency, and recommendation. Do not modify the old tracker until the crosswalk is agreed.
4. Reassesses local stabilization patches against the latest approved architecture (single root, CSS layer, overlay/ID handling and storage ownership), marking each KEEP / REWORK / ALREADY COVERED / BLOCKED / INVESTIGATE with reasons. No silent discard.
5. Proposes the smallest architecture-compliant P1 slice with exact files, reuse strategy, expected data/persistence effects, targeted tests and manual acceptance steps. Identify any changes needed in shared controls or registries and ask both maintainers before modifying them.
6. Ends with a GO / NO-GO for **starting P1 only**, including blockers, open Product decisions, and explicit technical approval needed. Do not implement P1 or any subsequent package in this read-only task.

### 7.2 Definition of done for each package

- Approved product scope and technical dependency boundaries; exact approved branch and base commit; no unapproved behavior/schema/privacy changes.
- Source review, implementation in approved feature ownership, common components/operations reused, no unrelated diff.
- Relevant tests added/updated without weakening previous assertions; old and new storage behavior verified when affected. Report exact commands and pass/fail/skip counts, warnings and why.
- Clean production build and actual Electron launch with verified new build/profile; manual UX, keyboard, accessibility, resizing, offline and persistence acceptance. Review actual screenshots, not mockups alone.
- Private data and explicit decisions remain protected; test meaningful linked resources and backup/export as relevant.
- Product maintainer accepts real screen/behavior, Engineering maintainer accepts architecture and code. PR approval by other human on latest revision; no automatic merge. No claim of release readiness from this package alone.

## 8. Acceptance and regression plan

### 8.1 Test fixtures

Use made-up data only. Existing Crimson House example is useful for empty/default baseline; use a fresh minimal campaign and a richer fictional The Forgotten Realm fixture for cross-feature checks. Suggested rich fixture (not a claim that all records already exist): four level-3 fictional characters Aldric Ironshield, Seraphina Moonveil, Thorne Blackstep and Brother Malachi, four fake player names and sheets; cover, multiple maps, one PDF, portraits/tokens, Greek/English and emoji content, Ashenford and Broken Lantern Inn, factions, multiple arcs/milestones, hidden clue and secret edge Viktor Blackveil → Thorne. Create only data needed by the tests. Include explicit shared, DM-only and individually authorized sentinel strings, attachment names and images. Do not use real private campaigns, actual player data or the only copy of a backup.

### 8.2 Required scenarios

| ID | Scenario | Evidence required |
|---|---|---|
| AT-SZ-01 | Minimal valid campaign, optional fields empty | Finalization succeeds under agreed integrity policy; no forced narrative, artwork, antagonist, arc, report or all-section confirmation. |
| AT-SZ-02 | Beginner and experienced workflow | Guidance helpful, skippable and reversible; same functional access; no compulsory administrative burden. |
| AT-SZ-03 | Rich fixture, all seven steps | Save/reload/reopen each; UI and section numbering correct; links reuse stable IDs; character roster and shared resources coherent. |
| AT-SZ-04 | File and image lifecycle | Upload, replace, preview, link/unlink, cancel, failure, missing file, multi-upload; actual persistence and backup/restore. |
| AT-SZ-05 | Unicode, regional formats and controls | Greek and other supported scripts, emoji, keyboard/IME, dates/time zone, numerical formatting, no data translation or locale-dependent serialized values. |
| AT-SZ-06 | Table boundaries and attendance | Explicit states, blank defaults, deselection, planned vs actual distinction, no inferred consent. |
| AT-SZ-07 | Relationship graph and knowledge | Direction, edit, filter, drag, persistence, history, individual visibility, dependency handling and no accidental publication. |
| AT-SZ-08 | Journal and finalization timing | Controlled representative simple workflow; under 2 min Journal and under 1 min Finalize targets; record measured conditions and deviations. |
| AT-SZ-09 | Save/close safety | Rapid edits, long rich manuscript, asset upload, navigate, wait for real save, close/reopen same disposable profile; error/dirty state stays truthful; no lost latest revision. |
| AT-SZ-10 | Historical backup compatibility | Use safe copies of prior fixtures; import/export/reload, integrity checks, assets and IDs; verify known restored-session report limitation explicitly. |
| AT-SZ-11 | Report audience matrix | DM, Public Party, four individual editions; all available output formats and themes; private sentinel searches in PDF, DOCX XML, ZIP names/content, links, metadata and images; review visible layout and print. |
| AT-SZ-12 | Existing completion/handoff | Session Zero unlock and initial snapshot, reopen/edit foundation, expected existing Session 1 data and tasks, no invented actual events; no later UI redesign. |
| AT-SZ-13 | Visual and accessibility regression | Current approved baseline versus new build, actual Windows Electron; focus, overlay, hover, collapsed/expanded, narrow screens, no unexpected shifts. |
| AT-SZ-14 | Offline and failed operations | No runtime network requirement; file cancel/error, failed saves, missing assets and export failure reported accurately. |

### 8.3 Technical test protocol

Run commands from the correct application directory and use the exact current scripts in `package.json`/feature guide. Expected checks where available: `npm.cmd run lint`, `npm.cmd run format:check`, `npm.cmd run check`, `npm.cmd test`, `npm.cmd run test:unit`, `npm.cmd run test:e2e`, `npm.cmd run test:electron`, `npm.cmd run build`; `npm.cmd run map:engine` and `map:check` as required for actual engine changes/migration; `npm.cmd run test:visual -- --base <approved-base>` as supported by current script, plus `git diff --check`. Confirm command syntax and scope before running. Report not-run checks explicitly. Use actual CI logs where available; a PR description is a reported result, not independently executed verification. Review screenshot exclusions against their exact base commit; do not add blanket exclusions.

For Windows acceptance use isolated profile settings supported by the current desktop code (`ARCANA_STAB_ISOLATED`, `ARCANA_STAB_DIAGNOSTICS`, `ARCANA_STAB_PROFILE_ID`). Create the expected disposable directory before launch if required by the current version; verify logged userData/session path. Reuse the same isolated profile for a persistence restart test; a new random profile cannot prove retention. Rebuild and verify loaded bundle after source changes; do not rely on an already-open stale Electron window. Never intentionally expose actual campaign data in test fixtures, screenshots, commits or reports.

## 9. Outstanding decisions and sign-off

| Decision | Owner / required agreement |
|---|---|
| Confirm exact approval status of UX-002, 004, 007, 012–015, 017–018, 041, 043–045 detailed designs | Product; explicit approval before implementing proposed details. |
| Agree post-Step-2 baseline and sequence of required Steps 3–5 before Session Zero slices | Both maintainers; Engineering leads technical decision. |
| Decide per-resource edit/rename/duplicate/archive/delete semantics and recovery, existing schema preservation | Both; no new schema or destructive defaults assumed. |
| Approve location/faction/NPC/knowledge shared ownership, map read bridge and legacy dossier/notes review path | Engineering with Product acceptance. |
| Agree exact mandatory validation and blocker policy for finalization | Both; optional creative preparation must not block. |
| Review shared control/Advancement pilot and exact guidance mode design | Both; no global rollout without acceptance. |
| Determine whether local stabilization work overlaps or conflicts with PR #13/#14 | Read-only Codex audit + Engineering review. |
| Determine known restored-session report compatibility policy and original save freeze acceptance | Engineering, with Product regression requirements. |
| Approve any permanent update to README/AGENTS and branch protection enforcement | Both; separate documented change, other-human approval. |

**Sign-off status:** draft prepared; Product final document approval pending; Architecture & Engineering review pending; implementation authorization not granted; P0 local audit pending; no Session Zero package accepted under this specification yet.

## 10. Source and provenance notes

- Product requirements: November 30 conversation decisions and the preceding hands-on Session Zero UX evaluation. Reconstructed from available conversation record; detailed original mockups are not embedded. UX-041–045 preserve the later horizontal ideas without reopening later feature scope.
- Historical source: `DEVELOPMENT_BACKLOG.md`, November 28, QA-001–041 (provided file). Retained as separate QA history and regression reference.
- Engineering sources: GitHub remote inspection on November 30; [PRs #4–#14](https://github.com/gkarelasmec/arcana-dm-companion/pulls?q=is%3Apr), the [migration plan](https://github.com/gkarelasmec/arcana-dm-companion/blob/migration/step-2-css/ARCANA_Desktop_v0.0.16/docs/VUE_MIGRATION_PLAN.md), [feature guide](https://github.com/gkarelasmec/arcana-dm-companion/blob/migration/step-2-css/ARCANA_Desktop_v0.0.16/docs/FEATURE_GUIDE.md), [migration status](https://github.com/gkarelasmec/arcana-dm-companion/blob/migration/step-2-css/ARCANA_Desktop_v0.0.16/docs/MIGRATION_STATUS.md), engine map, baseline and CSS audit linked above. Status can change; verify before implementation.
- Local stabilization: earlier Codex/user-reported results, not a live inspection of the local Windows checkout. No claim of executed tests or source changes by the author of this specification.

**End of specification — next task: P0 read-only alignment, then P1 only after joint authorization.**
