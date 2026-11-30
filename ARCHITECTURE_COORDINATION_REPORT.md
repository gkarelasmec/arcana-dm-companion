# Session Zero architecture coordination for TakisMa

Product branch: feature/session-zero-ux-stabilization. This report is for review. It does not authorize an engine, global CSS, Pinia, or app-root change. UX IDs follow the traceability mapping in STABILIZATION_STATUS.md, including the explicitly provisional labels.

## Ownership and decisions

Paths below are relative to ARCANA_Desktop_v0.0.16. Feature and migration scope follow docs/FEATURE_GUIDE.md, docs/VUE_MIGRATION_PLAN.md and docs/MIGRATION_STATUS.md.

| Requirement | Intended experience | Current constraint and sources | Migration dependency | Compliant options and decision needed |
| --- | --- | --- | --- | --- |
| UX-002 | Name-first locations in World & Setting | src/legacy/arcana-engine.js owns legacy prose and the location catalog; src/screens/CampaignLocations.vue already edits catalog IDs | Step 6 wizard and step 7 resources | Reuse the existing catalog projection in the migrated World section. Agree read/write ownership and a DM-confirmed legacy conversion flow. |
| UX-003 | Reuse factions and organizations | Engine world prose and relationship/resource entities are different inputs | Steps 6–7 | Resolve existing entities by ID in a Vue collection. Confirm which entity type owns creation and which legacy text remains reference-only. |
| UX-004 | Reuse important characters | Engine owns roster and NPC projections | Steps 4, 6–7 | Choose existing roster/NPC IDs first. Agree allowed kinds and where name-only creation belongs. |
| UX-005 | Shorter Hidden Truths label with existing text preserved | Existing engine field label and help mapping are engine-owned | Step 6 | Change the display label in the approved field migration. Confirm the label/help mapping while retaining the existing key. |
| UX-006 | Offline map thumbnails beside compact actions | src/screens/WorldMapAttachment.vue receives metadata only. Attachment reads belong to the engine today | Step 3 storage, step 7 resources; step 10 for tabletop reuse | Expose a scoped read through the approved adapter/service, or defer until storage migration. Confirm asset authorization, supported preview formats and URL cleanup. |
| UX-007 | Searchable Theme & Tone multi-selects with custom chips | Legacy engine controls own current selections and custom values | Step 6 and QA-016 Advancement acceptance | Reuse an accepted shared Vuetify contract when the owning controls migrate. Confirm keyboard, chips and legacy value round trips. |
| UX-008 | Compact Rules & Configuration | Engine projects the fields; src/components/AdvancementField.vue is the pilot | Step 6 and QA-016 | Move only the approved rules slice after pilot acceptance. Agree the order and retained semantics. |
| UX-009 | Allowed Sources chips and quick groups | Existing source groups and Clear All are engine-owned | Step 6 and QA-016 | Keep group actions and persisted values on the same source model. Agree how shared control handles groups and custom entries. |
| UX-010 | Four primary character areas with saved details available | Engine builds the dossier; existing src/components/MemberCharacterSheet.vue and LegacyCharacterDetails.vue carry part of the UI | Steps 6–7 | Move the owning character projection incrementally. Confirm the four groups and the archived-detail affordance before adjusting markup. |
| UX-012 | Compact Agreements with explicit boundaries | ContentBoundaries.vue uses the existing dispatch; agreement selectors and notes are engine-rendered | Step 6 and QA-016 for shared selects | Keep existing boundary operation; migrate only agreement controls when approved. Confirm Additional Agreements remains intact. |
| UX-013 | Remove Break Frequency from editing, retaining its saved value | WritingWizard.vue receives legacy logistics HTML from engine; the existing stored key must survive | Step 6 | Omit the control in the owning Vue projection. Agree slice ownership and verify old backups. |
| UX-014 | Compact framework and one manuscript | Legacy field group and private context are projected by engine; WritingStudio.vue edits the stored narrative | Steps 6–7 | Reuse one manuscript and original planning fields. Agree which legacy controls remain optional. |
| UX-015 | Concise opening and stable Session 1 handoff | Engine renders opening controls; sessionOpening.js and existing location linkage preserve the handoff | Steps 6–7 | Split the opening projection while keeping rich narration and the existing handoff. Agree the optional fields. |
| UX-016 | Progressive Campaign Roadmap | StoryRecordActions.vue handles operations but engine projects arc fields | Steps 6–7 | Project minimal and advanced fields from the same records. Agree form boundary, terminology and reuse of existing milestones. |
| UX-017 | Minimal antagonist and secret setup | Engine owns row creation, privacy and linked records | Steps 6–7 | Use one record per entity, preserve default permissions and reuse existing links. Agree where creation moves. |
| UX-018 | One location registry across workspaces | Existing catalog and stable associations belong to the engine | Steps 6–7 and UX-002 | Share the existing catalog through an approved projection or adapter. Agree entry points and archive behavior. |
| UX-019 | Graph-first Relationship Network | Existing SVG interactions remain engine-owned; STAB-006 visual acceptance is open | Steps 6–7 and joint graph review | First accept both editor paths and graph interactions in Windows, then agree on a graph-first slice preserving drag and viewport. |
| UX-020 | Compact editor with separate advanced details | Existing RelationshipEditor.vue can change disclosure locally; defaults and mutation belong to engine | STAB-006 and steps 6–7 for deeper changes | Keep editor operations and privacy defaults. Review keyboard and visual behavior; agree engine changes separately. |
| UX-021 | Compact dossiers editing canonical graph edges | WritingWizard.vue receives engine projections; older dossier forms remain engine-owned | Steps 6–7 and graph layout review | Reuse existing shared editor and edge IDs. Agree which legacy projections to retire. |
| UX-022 | Optional relationship history | Existing edge events and entity timeline have distinct meaning | Steps 6–7 | Preserve both sources with progressive display. Confirm the presentation and keep actual events explicit. |
| UX-023 | Compact graph toolbar and advanced filters | RelationshipFilters.vue and engine graph projection share filter state | Steps 6–7 and UX-019 | Move presentation with the graph slice while preserving filter meaning and positions. Agree scope and privacy checks. |
| UX-028 | Roster-first briefings and knowledge in separate panels | Legacy supplemental HTML is projected as one block by the engine | Steps 6–7 | Project distinct tools with the same briefing and knowledge records. Agree the read-only model and explicit permissions. |
| UX-029 | Collapsed Journal tools and two-minute default flow | SessionZeroWorkspace.vue owns compact UI; WritingWizard.vue still receives combined legacy journal HTML | Steps 6–7 | Keep the three primary areas and split optional projections at their owner. Agree panel structure and time the synthetic workflow. |
| STAB-008 | Visible panel titles, control-level focus, legible labels and consistent numbers | Current mounts share generic rules from src/styles/arcana.css; sessionZeroSteps.js and engine both provide presentation headings | Step 2 CSS/root, step 6 wizard | Continue local fixes backed by mounted evidence. Agree how to consume the CSS foundation work and which projection owns subsection numbering. |

## Existing confirmed evidence

- Relationship options were teleported outside the native dialog. The scoped menu attachment fixed the mounted selection failure.
- Separate Vue mounts produced colliding generated input IDs. The relationship visibility field was announced as Filter by location until explicit field IDs were added.
- Legacy help injected controls into Vue Journal category headings. The Journal tools region now uses the documented opt-out. The mounted regression verifies stable accessible names.
- The relationship inputs have a transparent native background and zero native top border in the current mounted check. This evidence is specific to that editor. A single cause for all reported Session Zero styling symptoms has not been established.

The Advancement acceptance gate and STAB-001 Windows acceptance remain open. Review & Finalize is excluded.

## Mounted follow-up observations

- **Confirmed numbering defect.** The Campaign Story headings render consecutively from 05.1 through 05.6. The Journal jumps from 07.3 to 07.5. The engine increments the heading counter for Individual Character Briefings even when it emits no heading because Vue owns that panel. Fix it when the responsible Journal projection is agreed. Do not add compensating labels or renumber by DOM mutation.
- **Confirmed native field styling.** Before the local Content Boundaries correction, the Custom topic input painted a gray background (rgb(59,59,59)) and a 2 px native border under its Vuetify outline. The correction is scoped to native inputs within this existing component. The specific originating cascade rule was not isolated.
- **Not reproduced in the sampled panel.** Optional logistics details remained visible at full opacity with light text in closed, hovered and expanded states. Keyboard Enter expanded the panel, and the wizard work area reported no outline in that sample. This does not cover all focus paths or establish Windows Electron behavior.
- **Label investigation.** The mounted fixture records both Vuetify label rectangles and computed visibility. Two DOM label nodes alone do not establish that both are painted. Confirm remaining reports per control and state before changing label rules.
- **Independent UX-020 refinement.** Relationship Status is under Optional relationship details. The existing draft, save, privacy, history and canonical edge operations are unchanged. The graph-first redesign remains gated.

Final mounted sample: the corrected Custom topic input computed transparent with a 0 px native border and retained a 2 px keyboard focus outline. One of its two Vuetify label nodes was hidden in the sampled focused state, so a double-painted label was not reproduced there.
