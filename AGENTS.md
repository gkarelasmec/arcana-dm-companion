# Frontend changes

Before building or changing a feature, read [ARCANA_Desktop_v0.0.16/docs/FEATURE_GUIDE.md](ARCANA_Desktop_v0.0.16/docs/FEATURE_GUIDE.md). It explains how to write Vue and Vuetify features while the migration to Vue is in progress.

Implement UI changes in Vue components. When a feature still uses the legacy renderer, migrate the affected UI to Vue before changing its behavior. Reuse the existing storage and domain operations through the integration layer.

Use Material Design Icons (`@mdi/js`) for new or updated icons in Vue.

# Publishing changes

Session Zero product work belongs on `product/session-zero`. Keep `main` as the stable branch
and `migration/vue-vuetify` as the architecture integration branch. The migration workflow
in CLAUDE.md still applies to migration work. Product approval does not authorize an
architecture change. Coordinate baseline updates and migration dependencies with both
maintainers, and obtain the required human GitHub approval before any authorized merge.

Apply every change in the local workspace and verify it there before publishing. If a local preview is running, rebuild or refresh it and verify that it serves the updated build.

After completing and verifying a requested change, commit the task changes and push the working branch to GitHub. Verify that the remote branch points to the pushed commit. Merge into the default branch when the user requests a merge.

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
