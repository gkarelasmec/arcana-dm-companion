# Stage 05B product recovery review

All 262 requirement IDs remain active. Product reference `e9f0954`, architecture `2e0ca5c`, recovery reference `de6af1f`. The direct [architecture review](https://github.com/gkarelasmec/arcana-dm-companion/pull/40) follows the shared product branch. The engine and monolithic HTML are frozen.

## Historical workflows

All 11 original probes failed at `7346de5`. On `7a9e35f` the unchanged suite passed one and failed ten. A missing control can prevent later assertions from running. The table identifies the observed failure separately from the owner interface needed for recovery.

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

## Requirement register

| IDs | Current disposition |
| --- | --- |
| HDR-001–009, BTN-001–010, DD-001–011, FOC-001–009, TIP-001–012 | Partial. PRs 45, 49, 50 and 51 cover notification help, keyboard focus, Advancement and wizard footer. Main Menu ownership, guide management and additional field projections remain open. |
| UPL-001–014 | Partial. PRs 42, 48 and 52 cover per-character PDFs, batch maps and map details. Gallery read requires ADR-005. Other upload surfaces remain active. |
| MM-001–011, LIB-001–007, DSH-001–009 | Partial. PRs 38 and 41 cover real session counts, entry actions, filters and sorting. Archive semantics need an owner decision. |
| SZ-001–013, CWT-001–014, RUL-001–013, PTY-001–014, LOG-001–014 | Partial. See rows 1–7 and 9–11. PR 44 covers the two explicit restart fields. Field and save ownership remain with the engine. |
| STY-001–018 | Six-section story projection and illustrated STY-006 cards remain available on combined. The product owner interface for confirmed structure selection is gated. |
| NEX-001–019, KNW-001–005, CON-001–006 | Partial. PR 47 preserves optional private notes and Unicode. Direction, geographic scope, and publication semantics need data-owner review. |
| JRN-001–012, UX-001–010, REV-001–014, RPT-001–018 | Partial. PRs 43 and 46 cover notes-first Journal, optional tasks, integrity review, retained shortcuts and report preview. ADR-006 and the deferred finalizer remain open. |
