# Stage 05B product recovery review

All 262 requirement IDs remain active. Product reference `e9f0954`, architecture `2e0ca5c`, recovery reference `de6af1f`. The direct [architecture review](https://github.com/gkarelasmec/arcana-dm-companion/pull/40) follows the shared product branch. The engine and monolithic HTML are frozen.

## Historical workflows

All 11 original probes failed at `7346de5`. On `7a9e35f` and `517e257` the unchanged suite passed one and failed ten. A missing control can prevent later assertions from running. The table identifies the observed failure separately from the owner interface needed for recovery.

| Original workflow | Product evidence and classification | Remaining dependency for Takis |
| --- | --- | --- |
| 1. Add and clear allowed sources, preserve house rules after reload | Missing rules layout and grouped source controls. Stops at Game System & Progression. Persistence assertions unreached. | ADR-003. Expose bounded rules model and confirmed source updates. |
| 2. Roll back failed source update and retry | Interface incompatibility. Core 2014 group control is absent and failure injection cannot exercise its operation. | ADR-002/003. Owner must acknowledge persistence, roll back and permit retry. |
| 3. Preserve custom sources when changing Ruleset | Missing projected source combobox. Atomic edition and defaults behavior remains unverified on product. | ADR-003. Keep edition and defaults in a single owner transaction. |
| 4. Narrative overlay, Escape and help with guidance off | Recovered. Original test passed after PR 50 restored the accessible sidebar toggle. PR 53 restores the same test to normal product CI. | No outstanding dependency for this probe. |
| 5. Common logistics fields, optional breaks | Actual layout regression. Product returns a different field order and disclosure split. The historical comparison fails before editing. | ADR-004. Order existing definitions and supply the break field in the optional fragment. The Vue screen already accepts the fragments. |
| 6. Stay in wizard when Main Menu save fails | Confirmed behavioral regression. Separate product fault injection on `7a9e35f` reached the home screen after a rejected metadata write. The full historical probe first detects the legacy button. | ADR-001. The route owner must await save, validate the active context, retain focus and enable retry on failure. |
| 7. Header button state layers, icons and focus | Missing Main Menu component presentation. Product still replaces the button contents with plain text during engine boot. Notification button and keyboard history return recovered in PR 45. | ADR-001. Permit Vue to retain the Main Menu contents while the route owner handles navigation. |
| 8. Narrow, empty public Report Studio and return focus | Missing standalone route. Product opens a modal. Empty-edition feedback, A4 preview scale and document navigation recovered in PR 46. | ADR-006. Owner must supply an audience-filtered snapshot, route callback and origin focus token, and invalidate stale report work. |
| 9. Multi-select custom values, source presets and persisted selection | Interface incompatibility. Product lacks the confirmed multi-value field projection. Single-value Advancement keyboard selection and styling passed in PR 49. | ADR-002/003. Expose allowlisted paths, value kinds, active identity and save acknowledgment. |
| 10. Dependent world fields and rollback | Interface incompatibility. Legacy world control lacks the accessible projected field expected by the probe. Rollback unverified on product. | ADR-002. Expose the dependent canonical options and confirmed write through the current owner. |
| 11. Keyboard and drop map uploads, thumbnails and management | Partial recovery. PR 48 restores both upload paths and reload persistence. The original probe reaches thumbnail decoding and fails. PR 52 tests size details and persisted rename independently. | ADR-005. Supply a read-only callback restricted to active-session map IDs and validated image types. Vue owns object URLs and cleanup. |

## Acceptance and release evidence

- Manual Electron acceptance on `2c51813` passed all seven sections, normal Save & Exit, reopen, finalization, snapshot notice, acknowledged close and restart, completed status and Session 01 creation. Campaign description, all three players, advancement, content boundaries, manuscript, journal, attendance and Greek content persisted.
- PR 44 explicitly entered Starting Level **7** and Story Structure **Branching Narrative**, acknowledged close and verified both values after restarting the same isolated Electron profile. The original manual observation did not establish data loss.
- At `c3a126b`, **104/104 Node, 154/154 Vue, 47/47 browser and 4/4 isolated Electron tests passed**. The production build and check script passed. In the comparison against `e9f0954` one of ten base scenarios failed its delete-dialog focus precondition. The head comparison recorded differences across all ten scenarios. Visual parity and release acceptance remain open.
- Failed-persistence finalization is deferred by maintainer decision until persistence migration. Preserve [diagnostic Draft PR 39](https://github.com/gkarelasmec/arcana-dm-companion/pull/39), its failing regression, and the combined reference. Normal finalization passed manual acceptance. This separate failure path remains open.
- The full lockfile audit found nine moderate, one high and one critical issue. The production-only audit found zero advisories. Windows batch-process handling in cross-spawn and archive extraction in tar concern the development and packaging graph. Build provenance, inputs and Electron runtime assessment remain release concerns. Dependencies were unchanged.

## December 4 integrated product checkpoint

Product `fc048aaa13a24bcf4eee9f6437b479605d505fd1` includes [Main Menu correction #62](https://github.com/gkarelasmec/arcana-dm-companion/pull/62) and [report privacy regression #63](https://github.com/gkarelasmec/arcana-dm-companion/pull/63). The workspace cards keep their icon, title and description on separate rows. The report test opens both exported DOCX files and verifies that the private Greek note survives locally, appears in the DM document and is absent from the public document. Both PR heads passed five CI checks. The product workflow skipped its conditional screenshot job.

The integrated tree differs from tested Main Menu head `213fa23` only in the report privacy test. On that application the eleven original probes recorded **one pass (DM Guide) and ten failures**. All ten visual scenarios ran against captured `e9f0954` baselines and produced **49 screenshot differences**. The pre-menu product `b6cc146` independently produced the same counts. Visual inspection confirmed the corrected workspace card layout. Original-product visual acceptance and the ten historical workflows remain open. No baselines were updated.

For architecture review, the product three-dot diff against migration `ea5f6dc` has zero frozen engine or monolithic HTML changes. At the application checkpoint Git reports conflicts in `ArcanaNotifications.vue` and `ArcanaFooter.vue`. Retain migration ownership of dialog and focus coordination when integrating the product bell and tooltip. Keep its Vuetify footer and use the package version for the label. The refreshed inventory adds three generated conflicts in `FEATURES.md`, `features.json` and `identifier-inventory.json`. Regenerate them on the eventual integrated source. The failed-write Main Menu navigation and deferred Session Zero finalization remain separate in the register above.

[Review PR 65](https://github.com/gkarelasmec/arcana-dm-companion/pull/65) uses the existing readiness projection to summarize recorded narrative preparation. All optional section shortcuts remain available. On application commit `88e7a6b`, the original DM Guide test passed and the other ten original probes failed. All ten visual scenarios still differed from the original baseline (49 screenshots).

## Global Header implementation

The approved HDR-001?009 range remains active. The grouped directive supplies the approved behaviors. Their individual ID assignments are unresolved.

| Approved behavior | Status | Evidence or dependency |
| --- | --- | --- |
| Icon-only MDI notification bell, neutral unread badge, accessible name and tooltip, keyboard history | Implemented and Tested | `ArcanaNotifications.vue`. A browser import increments the unread count without changing button color. Opening history resets the badge and closing restores keyboard focus. |
| Header spacing and dimensions | Implemented ? Manual Acceptance Pending | `ArcanaHeader.vue` sets 8 px spacing and 40 px controls with 6 px radii. Browser coverage verifies bell height and radius. The live tabletop retains its existing compact header rules. |
| Unified Full, Essential, Minimal and Off selection | Architecture Approval Required | The shell owner needs to expose the current guide setting and a single update operation across the two engine-backed preferences. The frozen engine creates the two controls and owns their state. |
| Main Menu icon and safe navigation | Architecture Approval Required | The shell owner must let Vue retain the button contents and provide the ADR-001 navigation operation that waits for the current save. The engine overwrites the button text and owns the click handler. |
| Saved locally and technical details in a tooltip | Architecture Approval Required | The shell owner needs a status projection that carries confirmed save state and diagnostics separately. The current callback writes both into the same DOM slot, which the wizard footer also reads. |
| Transient previews with placement, severity and duration | Architecture Approval Required | The notification owner needs to supply typed events and retire the existing toast surface as part of the shell handoff. The current publisher sends message text to history and independently controls the live region and timer. |

## Sequential product delivery

All 262 IDs remain active across 22 approved ranges. The following checkpoints record verified changes by product area. The source directive gives some outcomes by group, so the feature evidence stays at group level where its individual ID assignment is unresolved.

| Area | Status | Evidence |
| --- | --- | --- |
| BTN-001?010 | Implemented and Tested | The shared completion variant now provides the existing green confirmed state. Session Zero navigation and section controls use 40 px heights, with a 48 px final action. Footer navigation and reversible confirmation browser tests passed. |
| DD-001?011 | Implemented and Tested | Arc resource selection uses named removable chips and keeps the list open across selections. The targeted browser test removes a Greek-named choice and verifies the surviving link after an explicit save and reload. The missing confirmed Rules, World and multi-value projections retain the ADR-002/003 gates above. |
| FOC-001?009 | Implemented and Tested | Shared buttons and the Session Zero sidebar use the theme gold ring. The library action menu uses shared control styling and preserves the dialog focus-return path. Browser tests cover sidebar focus transfer, confirmation dialog return, and notification history. Other legacy focus surfaces remain active. |

### Explicitly identified architecture dependencies

| ID | Status | Owner dependency |
| --- | --- | --- |
| STY-006 | Architecture Approval Required | Existing confirmed structure field needs a reusable owner projection for the four illustrated selection cards. |
| NEX-010 | Architecture Approval Required | Relationship-owned scope needs a canonical record field. |
| NEX-011 | Architecture Approval Required | Owner must distinguish global and location-specific scope. |
| NEX-012 | Architecture Approval Required | Owner must support multiple stable location references per relationship. |
| NEX-013 | Architecture Approval Required | Graph and list need the same geographic filter projection. |
| NEX-014 | Architecture Approval Required | Filter owner must support including global relationships in local results. |
| NEX-015 | Architecture Approval Required | Visual scope indicators depend on confirmed relationship scope. |
| NEX-016 | Architecture Approval Required | Geographic relationship links must reuse existing Location IDs through the owner. |
| NEX-017 | Architecture Approval Required | Geographic hierarchy depends on supported location relationships from the owner. |
| NEX-018 | Architecture Approval Required | Scope, physical presence and knowledge must remain distinct in the canonical model. |
| NEX-019 | Architecture Approval Required | Establish compatibility for existing records, including relationships with unknown scope, before writing the new field. |

These are eleven individually identified gated items. The remaining 251 IDs retain their existing evidence and group scope at this checkpoint. The count measures register coverage and carries no product completion estimate.

## Requirement register

| IDs | Current disposition |
| --- | --- |
| HDR-001–009, BTN-001–010, DD-001–011, FOC-001–009, TIP-001–012 | Partial. PRs 45, 49, 50 and 51 cover notification help, keyboard focus, Advancement and wizard footer. Main Menu ownership, guide management and additional field projections remain open. |
| UPL-001–014 | Partial. PRs 42, 48, 52 and 55 cover per-character PDFs, batch maps, map details and the recoverable campaign cover workflow. Gallery read requires ADR-005. Other upload surfaces remain active. |
| MM-001–011, LIB-001–007, DSH-001–009 | Partial. PRs 38, 41, 60, 61 and 62 cover adventure counts, foundation status, preparation entry points, filters, sorting and the confirmed campaign actions menu and Main Menu workspace cards. Archive semantics need an owner decision. |
| SZ-001–013, CWT-001–014, RUL-001–013, PTY-001–014, LOG-001–014 | Partial. See rows 1–7 and 9–11. PR 44 covers the two explicit restart fields. PRs 58 and 59 restore reversible section confirmation and Lines and Veils entry. Field and save ownership remain with the engine. |
| STY-001–018 | Six-section story projection and illustrated STY-006 cards remain available on combined. The product owner interface for confirmed structure selection is gated. |
| NEX-001–019, KNW-001–005, CON-001–006 | Partial. PR 47 preserves optional private notes and Unicode. Direction, geographic scope, and publication semantics need data-owner review. |
| JRN-001–012, UX-001–010, REV-001–014, RPT-001–018 | Partial. PRs 43, 46, 56, 57 and 63 cover notes-first Journal, optional tasks, attendance reconfirmation, discussion prompts, integrity review, reference-check retry and private/public report preview and export. ADR-006 and the deferred finalizer remain open. |
