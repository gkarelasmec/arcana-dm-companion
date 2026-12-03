# ARCANA UI Design System

Approved product standards for Session Zero and Review & Finalize. Apply these progressively to equivalent controls in authorized slices. Follow AGENTS.md, CLAUDE.md and the Vue migration plan for implementation and approval. Existing Vue/Vuetify interfaces, storage, permissions, offline behavior and accessibility are preserved. A design approval does not authorize a new engine action, store, shared infrastructure change or migration shortcut.

## UX-046 — File uploads

Use [the approved upload reference](ARCANA_UPLOAD_DESIGN_REFERENCE.png). The empty surface is dark, rounded and outlined with dashed gold. Center an MDI upload icon, a clear title and concise browse or drop instructions. Keep keyboard and pointer activation, per-file feedback where supported, and confirmed-save/error feedback. Show the existing supported formats and mention multiple files or drop only when implemented. Keep Optional at the field label.

World & Setting uses **Add World Maps**, **Drag and drop files or browse** and **Multiple files supported** where the current upload contracts support them. Retain PNG, JPEG, WebP and PDF. Gallery cards use real thumbnails where available, display names without redundant extensions, full preview, existing rename/link/manage/remove actions and real linked-location counts. Keep technical metadata in management details and handle missing files and PDFs safely. Reuse existing asset IDs.

## UX-047 — Buttons

| Intent | Native Vuetify variant | Treatment and examples |
| --- | --- | --- |
| Primary workflow | Flat | Gold with dark readable foreground. Next, Complete Session Zero. |
| Secondary contextual | Tonal | Gold text and subtle tint. Add, Edit, Replace, Preview, Import, Manage, Export. |
| Destructive | Tonal | Muted red text and tint. Remove, Delete, Confirm removal. |
| Neutral | Tonal | Neutral gray. Cancel, Close, appropriate navigation. |
| Structural utility | Compact tonal, text or outlined | Icon-only where warranted, accessible name and functional tooltip. |

Use local MDI icons and retain meaningful labels. Verify default, hover, pressed, selected, focus-visible and disabled states with readable content. Keep previews visible while interacting. Diagnose legacy CSS in computed styles before using scoped overrides. Preserve native state layers and visible focus. Adopt per component across all seven sections and Review & Finalize.

## UX-048 — Section completion

For sections 01–07, position the reversible action to the right of the title, with responsive wrapping. Use a stable footprint and an accessible pressed state. Incomplete uses tonal gold, `mdi-checkbox-blank-outline` and **Complete Section**. Completed uses flat gold with dark text, `mdi-checkbox-marked` and **Section Completed**. Preserve the current completion operation, progress, validation, optional fields, persistence and sidebar indicators. Keep final Session Zero completion distinct.

## UX-049 — Dropdowns

Integrate the gold `mdi-menu-down` indicator without a boxed arrow or divider. Show open state with consistent dark surface, border, radius, height and restrained focus. Use Vuetify select, autocomplete or combobox according to the existing behavior. Preserve selected gold tags, single and multiple selection, search, custom values, Unicode, option order, keyboard operation and stored values. Follow the Advancement pilot acceptance gate for broader adoption.

## UX-050 — Navigation and sidebar

Use compact tonal Main Menu and Notifications actions with menu and bell-outline icons and readable labels. Display unread count only when supplied by the existing model. Use **Back to Sessions** with a left arrow and preserve the existing destination. The sidebar uses a compact panel icon, differentiated states and **Collapse sidebar** / **Expand sidebar** functional tooltips. Put Collapse sidebar beside Back to Sessions in the expanded sidebar. Use distinct directional indicators in a compact rounded-square control. Put Expand sidebar immediately before the breadcrumb without covering the heading or adding vertical space. Preserve navigation and sidebar state contracts.

## UX-051 — Contextual DM guidance

Separate functional tooltips from narrative guidance. Functional tips describe the action and remain available with DM Guide off. Narrative guidance applies to the actual field or preparation decision, with optional practical examples and no imposed creative choices. Retain section-level expandable help, field-level guidance and the existing Full, Compact, Minimal and Off semantics and values. Exclude ordinary action and editor controls from narrative guidance using supported component-level hooks.

Use a warm dark surface (approximately `#25221E`), subtle gold border, off-white text, rounded corners and readable headings and examples. Reuse theme values. Anchor to the actual control, favor the unobstructed side and allow viewport fallback. Handle dialogs, scroll, resize, narrow windows, dismissal and keyboard activation. Aim for roughly 400 ms and 8 px where supported. Use a popover for longer or interactive help. Keep active fields and menus usable, and dismiss stale tips, and show at most one contextual DM tip at a time. Remove inactive, unrelated and redundant question-mark markers while retaining useful, accessible field and section guidance. Shared guidance infrastructure changes require coordination.

## UX-052 — Writing Studio toolbar

Keep the shared editor, document model, permissions and all existing actions. Use compact tonal MDI controls for Read Mode, Fullscreen and Export, with state communicated and the standard dropdown indicator. Group text style, inline marks, alignment, lists and structure, history, insert and utilities. Use native Vuetify groups or toggles where appropriate. Formatting can be active simultaneously, while alignment reflects the selection and one-shot actions stay one-shot. Preserve the supported Paragraph/heading, emphasis, alignment, lists/checklist, quote/divider, undo/redo, links/images/tables, search and existing additional tools.

Use neutral dark default, subtle gold hover, visibly gold active, readable disabled and restrained keyboard focus. Keep responsive wrapping and predictable alignment. Tooltips use the functional dark style and list only supported shortcuts. Preserve the editor selection, focus, word count, autosave, multilingual rich content, import/export, read/fullscreen modes, DM-only visibility and report rendering.

## Acceptance and rollout

One feature, branch and pull request targeting `product/session-zero`. Verify exact baseline, allowed architecture interfaces, keyboard/pointer operation, narrow and wide layouts, persistence and unchanged permissions. Record deliberate visual differences by exact scene and baseline; use the repository's supported workflow and require human acceptance. Do not approve arbitrary differences or silence comparisons. Product authorization starts bounded work; explicit human review is required before merging.
