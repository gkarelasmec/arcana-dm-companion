# Frontend changes

Before building or changing a feature, read [ARCANA_Desktop_v0.0.16/docs/FEATURE_GUIDE.md](ARCANA_Desktop_v0.0.16/docs/FEATURE_GUIDE.md). It explains how to write Vue and Vuetify features while the migration to Vue is in progress.

Implement UI changes in Vue components. When a feature still uses the legacy renderer, migrate the affected UI to Vue before changing its behavior. Reuse the existing storage and domain operations through the integration layer.

Use Material Design Icons (`@mdi/js`) for new or updated icons in Vue.

# Publishing changes

Apply every change in the local workspace and verify it there before publishing. If a local preview is running, rebuild or refresh it and verify that it serves the updated build.

After completing and verifying a requested change, follow the applicable branch and approval rules
when committing and pushing. Verify that the remote branch points to the pushed commit.

## Product Feature Branch Workflow

- Use `product/session-zero` as the product integration branch. Create a dedicated branch from its latest synchronized tip for each independent product feature, bug fix, UX improvement, or documentation change. Use a descriptive `feature/`, `fix/`, or `docs/` name.
- Keep the branch focused on one coherent change. Start unrelated work on its own branch.
- The product maintainer may authorize UI and UX implementation within existing approved architecture on a dedicated product branch. No separate architecture approval is required to start work that stays within those boundaries.
- Commit and push product changes only on the dedicated branch. Target every product pull request at `product/session-zero`.
- Complete automated validation and any required manual acceptance before merging. Obtain explicit human approval as required by the collaboration rules.
- Follow the migration workflow in [CLAUDE.md](CLAUDE.md). Coordinate baseline updates, legacy engine changes, new stores or changes to data ownership, changes to shared architecture or infrastructure, and work that depends on unfinished migration steps with both maintainers. Product approval does not authorize architecture changes or bypass migration gates.
- Keep `main` stable and `migration/vue-vuetify` for architecture integration. Never push directly to either branch, force-push, or rewrite published history.

## Application Language

**English Interface — Multilingual Content.**

- All application-authored user-facing text must use professional US English.
- Use official D&D 2024 terminology where applicable.
- Format user-facing dates, times and numbers according to the system region and applicable user preferences. Keep stored and serialized values locale-independent. Document any fixed display locale with its functional reason.
- Preserve the user's local time zone.
- User-authored content must remain language-independent, with full Unicode support.
- Never automatically translate or restrict user-authored content.
- Preserve multilingual content during input, storage, search, import and export.
- Preserve internal identifiers, stored values and backward compatibility.
- Document platform-controlled language limitations.
- Follow all existing Vue migration and offline-first architecture rules.

## UI Component Standards

See the [ARCANA UI Design System](ARCANA_UI_DESIGN_SYSTEM.md) for UX-046 through UX-052. Adopt these standards progressively within approved Vue interfaces and the existing migration and review boundaries.

- Use Vuetify components for all new UI implementations and UI improvements.
- Prefer native Vuetify components over custom HTML controls whenever an appropriate component exists.
- Maintain a consistent, centralized Vuetify theme aligned with ARCANA's Gothic Fantasy and Modern Dark visual identity.
- Use Material Design Icons through the existing icon system.
- Preserve accessibility, responsive layouts, keyboard navigation, and offline functionality.
- Avoid unnecessary custom components, duplicated CSS, and external UI libraries.
- Gradually migrate existing legacy controls to Vuetify when their respective features are modified.
- Do not introduce unrelated UI migrations within narrowly scoped development tasks.

## Permanent Development Principles

- **Minimum Input — Maximum Utility.** Ask for information only when it helps the DM prepare or run a session. Reuse available information and keep optional work optional.
- **Single Source of Truth.** Reference shared records by stable IDs. Reuse existing state, operations, and storage through the integration layer.
- **Progressive Disclosure.** Keep frequent actions visible and make advanced settings and guidance available on demand.
- **Automation First.** Derive and prefill information where safe. Require explicit confirmation for consent, attendance, completion, and publication.
- **DM Control.** Keep story decisions, advancement, revelations, and finalization under the DM's control.
- **Privacy by Default.** Keep DM-only content private unless the DM explicitly authorizes it for the intended audience.
- **Offline First.** Bundle runtime assets locally, keep desktop workflows available offline, and support physical dice at the table.
- **Dynamic Section Numbering.** Derive displayed numbers from the actual ordered sections. Preserve stable internal IDs and historical references.
- **Backward Compatibility.** Preserve existing records, stored values, attachment references, and package formats. Verify migrations on copies and preserve a recovery path.
