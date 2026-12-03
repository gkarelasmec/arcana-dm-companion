# ARCANA — Session Zero 01: Detailed Design Specification

**Project:** ARCANA — Dungeon Master Companion\
**Mission:** PRODUCT MISSION 001 — Session Zero Completion\
**Section:** 01 — Campaign, World & Tone\
**Version:** 1.0 · November 30, 2026\
**Product status:** Six subsection designs approved in product review.\
**Engineering status:** Apply the Product Feature Branch Workflow in [AGENTS.md](AGENTS.md). This design records product scope; implementation authorization and merge approval follow that workflow.\
**Audience:** Product & UX, Architecture & Engineering, Codex, Claude and future contributors.

> **The DM owns the campaign. ARCANA never dictates it.**\
> **Guide the beginner. Empower the experienced. Respect the freedom of both.**\
> Minimum Input — Maximum Utility. Create Once. Connect Anywhere. Prepare Less. Play More.

## 0. Authority, scope and use

See the [ARCANA UI Design System](ARCANA_UI_DESIGN_SYSTEM.md) for UX-046 through UX-052. Adopt these standards progressively within approved Vue interfaces and the existing migration and review boundaries.

This document elaborates the approved product design of section 01, including the subsequent detailed design review. Read it alongside `SESSION_ZERO_MASTER_SPECIFICATION.md` (canonical UX registry) and `SESSION_ZERO_ARCHITECTURE_ALIGNMENT.md` (P0 technical alignment), not instead of them. The historical QA backlog and stabilization reports still provide regression obligations. UX-046 is a new requirement approved after those earlier documents were prepared; add it to the canonical registry only through an agreed documentation update. Do not reuse an existing UX ID for another requirement.

The wireframes below are textual reconstructions of the approved conversation mockups. They specify hierarchy, grouping and behavior, not exact pixel measurements. The original approved upload appearance is supplied in the companion PNG. Example campaign content and map link counts are illustrative, never default values or claims about a real campaign. Interface copy is US English; the DM can write in any Unicode language. Suggested copy for error/empty states not shown in the approved mockups is explicitly marked as candidate copy. Preserve current behavior and option inventories where not explicitly changed. Resolve conflicts with both maintainers before implementation.

**Scope lock:** this document covers section 01 only. Shared patterns may be reused later, but do not modify section 02, later Session Zero sections, Preparation Mode, Game Mode, Session 1+, Player Screen or Report Studio in this task. Compatibility checks for shared consumers are allowed; redesign is not. Review & Finalize remains frozen pending separate authorization. No code change, package upgrade, data migration, commit, push or merge is authorized by this specification.

## 1. Approved information architecture

| Display section | Title | Principal UX IDs | Product decision |
|---|---|---|---|
| 01.1 | Campaign Identity | UX-001, 004, 045, 046 | Approved identity and compact cover design |
| 01.2 | World & Setting | UX-004, 045; related UX-002 | Approved including Campaign Setting terminology |
| 01.3 | World Collections | UX-003, 004, 042, 045 | Approved compact editable collections |
| 01.4 | World Maps | UX-005, 004, 042, 045, 046 | Approved gallery and upload appearance |
| 01.5 | Hidden Truths | UX-003, 004, 045 | Approved plain text, DM only |
| 01.6 | Theme & Tone | UX-006, 004, 045 | Approved searchable multi-select with in-field gold chips |

Display numbering follows actual visible section order, not hardcoded data keys. Keep stable internal identifiers; any change to legacy heading projections or navigation is an engineering decision. These six subsections are part of the one existing section 01, not six new top-level wizard steps. Campaign Name is the only required field in this design; existing campaign creation validation must remain intact. All other fields are optional, including the cover, world records and maps. No prefilled sample lore or selected options in a real new campaign. Preserve already stored values. Avoid introducing extra confirmation steps for merely editing optional information.

### 1.1 Page composition

```text
ARCANA / SESSION ZERO                                  [?] DM Guide
01 — Campaign, World & Tone
Every great adventure begins with an idea.

01.1 — Campaign Identity       (identity fields + compact cover)
01.2 — World & Setting         (setting fields + shared editor)
01.3 — World Collections       (three compact named lists)
01.4 — World Maps              (gallery + upload zone)
01.5 — Hidden Truths           (one private textarea)
01.6 — Theme & Tone             (five visible multi-selects)
```

Keep page navigation, save feedback and existing wizard controls functional. The page composition does not mandate new tabs, new accordions or routing. The design is a desktop-first responsive workspace: avoid unnecessary blank space and horizontal scrolling; stack columns where narrow windows demand it. Preserve accessible reading and keyboard order. Do not bury the five Theme & Tone controls in an additional accordion. Guidance is contextual and expandable, not another form.

### 1.2 Visual language and interaction standards

- Use the existing ARCANA Gothic Fantasy / Modern Dark design system with muted gold accents, neutral dark surfaces, fine borders, readable text and local MDI SVG icons. Use actual approved Vuetify theme tokens, not independent per-feature palettes. The chat mockups used representative colors `#141518`, `#1c1d21`, `#202126`, `#b99a62`, `#dfc18a`, `#494137`, `#65563e`, `#87aa89`, `#d47b74`; these are visual references, not a global theme change mandate.
- Visible field labels, consistent inputs, icon tooltips and accessible names. Keep keyboard focus clear but contained to the active control; no entire-panel gold focus rectangle or disappearing expanded heading. Check hover, focus, selected, disabled, open and error states independently.
- Use existing save operations, actual completion feedback and appropriate pending/error states. A failed operation must not look successful. Do not add a competing notification or save system.
- Use English interface copy and system-regional dates, times and numbers. Keep stored values locale-independent. User-authored values are never automatically translated or altered; support Greek, accents, IME and Unicode.
- Use one shared record and stable ID across linked views. Changes to a display name must not break references. Empty optional values remain empty. Opening a control does not create data.
- Keep existing privacy rules. A DM-only label must correspond to real audience filtering, including exports. Never infer player visibility or publication from a record's presence or a link.

## 2. 01.1 — Campaign Identity & Cover

**Status:** Approved product design. **First implementation candidate:** P1a / UX-001 only. Verify A0/A1 against the existing product architecture and obtain product implementation authorization. Coordinate any architectural dependency. The broader identity layout and upload pattern are not automatically included in P1a.

### 2.1 Layout

```text
01.1 — Campaign Identity
┌─────────────────────┬───────────────────────────────────┐
│ [Cover artwork]     │ Campaign Name *             [i]  │
│ (click to preview)  │ [Crimson House                 ] │
│                     │ Tagline                           │
│ [icon] Replace      │ [Every secret has a price.     ] │
│ [icon] Remove       │ Campaign Description              │
│                     │ [An ancient family ...          ] │
│                     │ [                               ] │
│                     │ A short introduction ...          │
├─────────────────────┴───────────────────────────────────┤
│ ✓ All changes saved (only after confirmed save)         │
└─────────────────────────────────────────────────────────┘
[bulb] Creating your first campaign?                    [v]
```

Use a compact portrait-oriented thumbnail at left and identity fields at right on a sufficiently wide window; stack sensibly at narrower widths. The approved visual example placed Replace and Remove beneath the image; both remain near the thumbnail and must not consume a large independent panel. Exact dimensions and action arrangement are adaptable to existing components and visual acceptance. Use a truthful empty state when no image exists, following UX-046 in its single-file variant when authorized. Never show a stock image as if it were the saved cover.

| Field | Control | Required | Behavior |
|---|---|---|---|
| Campaign Name | Single-line text | Yes | Editable/rename at any time using existing campaign identity, not a new record |
| Tagline | Single-line text | No | Optional short line |
| Campaign Description | Text area | No | Short introduction; preserve any existing supported content and validation |
| Campaign Cover | Existing image attachment | No | Upload, replace, remove, preview if supported by approved asset read interface |

### 2.2 Cover interactions

1. Empty: provide Add Campaign Cover using the common upload appearance (single file, no multiple-file claim). Maintain existing file validation and native browsing.
2. Upload: preserve current cover until a valid replacement is confirmed; canceled or failed selection leaves the original intact. Display accurate feedback through existing operations.
3. Saved: show actual stored image, compact actions Replace and Remove, and a keyboard-accessible preview activation if the current read contract supports it.
4. Preview: open an accessible local preview without modifying the record. Close/escape returns focus. If a valid read API is absent, do not invent a bridge or bypass storage; gate preview separately.
5. Remove: respect references and existing confirmation requirements. Removing an optional cover must not remove the campaign or any other shared reference. Reload and verify.
6. Reuse: library, campaign hub and authorized report audiences reference the same cover. Do not duplicate image uploads, force exposure or change report visibility in this slice.

### 2.3 UI copy and guidance

| Element | Approved copy / design wording |
|---|---|
| Section heading | Campaign Identity |
| Labels | Campaign Name, Tagline, Campaign Description |
| Description hint | A short introduction to your campaign. |
| Cover actions | Replace, Remove; Click to preview (only if available) |
| Empty state title | Add Campaign Cover |
| Save state | All changes saved (confirmed only) |
| Guide title | Creating your first campaign? |
| Collapsed hint | A little inspiration to get you started. |

**Expanded DM Guide**

> You don't need an entire world or a complete story to begin. Start with a simple idea that excites you.
>
> **Ask yourself:** What kind of adventure would I love to share with my friends?
>
> **Example — The Forgotten Crown:** A small group of adventurers discovers that a forgotten kingdom may not be as dead as everyone believes.
>
> You can always change your mind later.

Example content is clearly marked and never inserted automatically. Guidance uses the existing DM Guide system, not a second help state.

### 2.4 Acceptance — AC01

- AC01-01: create or edit a campaign with only a valid name; optional identity fields and cover can remain blank. Rename retains campaign ID, sessions and references.
- AC01-02: check compact layout with a cover and without one at two window widths; no excessive whitespace, clipping or inaccessible controls.
- AC01-03: upload, replace, cancel, retry and remove; test invalid file and missing asset. Failed replacement retains previous valid cover; feedback reflects persistence result.
- AC01-04: when read contract exists, preview opens via mouse and keyboard, closes correctly and restores focus. No direct storage read from Vue. If unavailable, record blocked preview; do not mark it complete.
- AC01-05: save/reload and restore synthetic legacy cover; existing reuse and audience restrictions remain intact.

## 3. 01.2 — World & Setting

**Status:** Approved design; `Campaign Setting` explicitly retained after clarification of its meaning.

### 3.1 Layout

```text
01.2 — World & Setting
Establish the world in which your story unfolds.
Campaign Setting                                       [i]
[The Ashen Frontier                                  v]
Era                            Starting Year
[Late Medieval             v]  [847 AF                 ]
Starting Region
[Ashenford                                            ]
World Overview                                 [lock] DM Only
┌─────────────────────────────────────────────────────────┐
│ Undo Redo Heading B I U Lists Quote Image ... Fullscreen │
├─────────────────────────────────────────────────────────┤
│ The Ashen Frontier                                      │
│ Once a prosperous kingdom ...                           │
│                                                         │
├─────────────────────────────────────────────────────────┤
│                                           Saved          │
└─────────────────────────────────────────────────────────┘
[bulb] Building your first world?                       [v]
```

| Field | Control | Required | Definition and behavior |
|---|---|---|---|
| Campaign Setting | Searchable single-select with custom entry | No | Fictional world/universe; keep existing settings and custom values |
| Era | Single-select with custom entry | No | Era or historical period; preserve existing options and values |
| Starting Year | Existing compatible text/value field | No | In-world year/calendar, e.g. `847 AF`; do not constrain it to a Gregorian integer |
| Starting Region | Existing compatible entry | No | Region within the world; preserve existing data and avoid duplicate location records |
| World Overview | Shared Writing Studio | No | Free-form world description; private DM-only in this design |

### 3.2 Campaign Setting behavior

Campaign Setting answers **in which fictional world/universe?** It does not answer which genre, ruleset, region or individual city is used. It must not automatically restrict species, classes, rules, available books or the DM's story. The DM can adapt any established world, create a homebrew setting or leave it blank.

Illustrative options shown in the accepted prototype: Forgotten Realms, Greyhawk, Eberron, Ravenloft, Dragonlance, Exandria, Planescape, Spelljammer, Dark Sun, Mystara, Homebrew / Custom Setting, Other, Undecided. This is not a replacement option inventory; reconcile against all existing choices. The Homebrew / Custom Setting or Other selection can reveal `Setting Name` with placeholder `Enter your world name`, using existing custom-value storage where supported. Blank remains allowed; Undecided is a deliberate user choice, not a required value. Search and custom input should remain accessible.

| Example field | Illustrative value |
|---|---|
| Campaign Name | Crimson House |
| Campaign Setting | Forgotten Realms |
| Starting Region | Sword Coast |
| Starting Location (later opening scenario, not a new field here) | Waterdeep |
| Starting Year | 1492 DR |

### 3.3 World Overview editor

Reuse the existing Writing Studio; preserve all available formatting, import/export, local assets, undo/redo and rich-text round-trip behavior. The compact visible toolbar should follow current shared editor standards, not a special replacement editor or reduced feature set. The illustrated toolbar is not an exhaustive action list. No redundant Formatted Preview. Existing Markdown and rich content must remain available. Fullscreen is an illustrated action; verify current shared editor support before adding or altering it. Explicitly label the content DM Only and protect it from automatic public output. Do not silently change existing audience contracts; jointly resolve any mismatch before implementation.

Do **not** add separate compulsory worldbuilding fields for religion, history, geography, economics, politics, culture or magic systems. The DM can describe them freely in the overview.

### 3.4 UI copy and guidance

- Heading: `World & Setting`
- Intro: `Establish the world in which your story unfolds.`
- Labels: `Campaign Setting`, `Era`, `Starting Year`, `Starting Region`, `World Overview`, `DM Only`.
- Setting hint: `Choose an established world or create your own.`
- Guide title: `Building your first world?`
- Collapsed hint: `Start small. Let your world grow with your story.`

**Expanded DM Guide — Worldbuilding**

> You don't need to create an entire universe before your first session.
>
> Start with three simple ideas:
> - Where does the adventure begin?
> - What makes this place interesting?
> - What trouble might the adventurers encounter?
>
> A single village can be the beginning of an extraordinary campaign.

### 3.5 Acceptance — AC02

- AC02-01: blank values stay blank; established and custom setting/era values round-trip without losing existing options. Custom Unicode values work with keyboard and IME.
- AC02-02: setting changes do not change ruleset, permitted sources, species/classes or other records. Starting Year supports fictional notation.
- AC02-03: World Overview retains formatting, Markdown/rich content, existing images and save/reload behavior. No duplicate preview or second editor storage.
- AC02-04: guide explains the difference between setting, region and story; keyboard and narrow-window controls remain accessible. No automatic application of example content.
- AC02-05: DM-only content remains excluded from unauthorized preview/export; existing legacy content is preserved.

## 4. 01.3 — World Collections

**Status:** Approved. Three simple collections in section 01, not an Imported Notes wrapper. UX-003; UX-042 lifecycle direction. Shared record ownership is gated.

### 4.1 Layout

```text
01.3 — World Collections
Introduce the people, places and powers that shape your world.
┌ [pin] Significant Locations                         3 entries ┐
│ 01  Ashenford                                  [edit] [remove] │
│ 02  The Broken Lantern Inn                     [edit] [remove] │
│ 03  Blackveil Keep                             [edit] [remove] │
│                    [+ Add Location]                           │
└───────────────────────────────────────────────────────────────┘
┌ [flag] Factions & Organizations                    2 entries ┐
│ 01  The Ashen Wardens                          [edit] [remove] │
│ 02  The Silver Covenant                        [edit] [remove] │
│                    [+ Add Faction]                            │
└───────────────────────────────────────────────────────────────┘
┌ [users] Important Characters                       3 entries ┐
│ 01  Viktor Blackveil                           [edit] [remove] │
│ 02  Eleanor Ashford                            [edit] [remove] │
│ 03  Captain Rowan Hale                         [edit] [remove] │
│                    [+ Add Character]                          │
└───────────────────────────────────────────────────────────────┘
```

Each list displays its meaningful icon, title, actual count and dynamic row numbers. Name is the only required creation field. Zero entries is valid. Support a practical, tested range without arbitrary caps on user-created items; no large mandatory dossiers. The collection is an entry point to shared records, not a new world-only data repository.

### 4.2 Create / edit / link / remove

- Add opens a compact inline name input (`Enter name`) and Add / Cancel. An existing resource can be selected and linked via an approved shared picker; no duplicate record merely because the same resource appears elsewhere. Exact picker UI is an engineering/product refinement, not a new approved field set.
- Reject whitespace-only names; do not persist an unnamed placeholder or a canceled input. Preserve legitimate Unicode names and existing name rules; never merge different records based on name alone.
- Edit opens the current name inline; explicit save/cancel. Rename retains the same stable ID and updates linked views. Reordering changes presentation only, not IDs; actual mechanism and ordering ownership require agreement. Do not add an elaborate dossier form in section 01.
- Distinguish **remove from this collection / unlink** from **delete the underlying resource**. The design prototype displayed Remove with confirmation. For a shared resource, removing a link must not silently delete it. Before destructive deletion, show real affected references and offer appropriate existing alternatives (such as archive) if approved. Archive/restore/dependency recovery specifics remain governed by UX-043 and engineering approval, not authorized by this subsection.
- Reuse the same location, faction and NPC/character records in future approved views. Preserve original free-text lists and imported notes for explicit review/linking; do not automatically parse, erase or convert them into public data. Existing records remain editable and private according to their real permissions.

### 4.3 UI copy and guidance

| Element | Copy |
|---|---|
| Heading | World Collections |
| Intro | Introduce the people, places and powers that shape your world. |
| Collection labels | Significant Locations; Factions & Organizations; Important Characters |
| Add actions | Add Location; Add Faction; Add Character |
| Inline name prompt | Enter name |
| Count | Actual count, with correct singular/plural (`1 entry`, `2 entries`) |
| Guide title | Who and what matters in your world? |
| Short hint | Start with a few names. Develop their stories whenever you need them. |

**Expanded DM Guide**

> Start with a village, a memorable character and an organization that influences the region.
>
> You can leave everything else for later.
>
> You don't need to know their entire story yet.

Candidate empty-state copy (not separately approved): `No locations added yet.` / `No factions added yet.` / `No characters added yet.` Candidate confirm text: `Remove [name] from this collection?` when unlinking, distinct from a destructive delete warning with real dependencies.

### 4.4 Acceptance — AC03

- AC03-01: create zero, one and several entries in each collection; no phantom records on cancel or blank submission; validate a larger synthetic collection for responsiveness.
- AC03-02: rename and reorder, reload and verify real counts/numbers; linked records retain their IDs and references. Test Greek and other Unicode names.
- AC03-03: select existing records without duplicates; editing one projection updates all approved consumers; no new parallel source of truth.
- AC03-04: cancel/remove/delete appropriate to action; test linked and unlinked entries, confirm dependency behavior, no dangling references or unauthorized publication. Preserve legacy notes and existing data on restore.

## 5. 01.4 — World Map Gallery

**Status:** Approved including exact visual direction of the upload zone. UX-005, UX-046. Read/link/replace/delete contracts and actual thumbnails are subject to approval.

### 5.1 Layout

```text
01.4 — World Maps                                         2 maps
Explore and organize the places your adventures will take you.
┌────────────────────────┐   ┌────────────────────────┐
│ [Actual map thumbnail] │   │ [Actual map thumbnail] │
│ World Map              │   │ The Ashen Frontier     │
│ [pin] 3 linked locations│  │ [pin] 5 linked locations│
│ [open] [link] [edit] […]│   │ [open] [link] [edit] […]│
└────────────────────────┘   └────────────────────────┘
┌ - - - - - - - - - - - - - - - - - - - - - - - - - - - ┐
│                       [upload]                         │
│                    Add World Maps                      │
│             Drag and drop files or browse              │
│                Multiple files supported                │
└ - - - - - - - - - - - - - - - - - - - - - - - - - - - ┘
[bulb] Maps are helpful, but never required to begin your adventure.
```

Two visual cards per row in the illustrative wide view, adapting to available width. Use actual local thumbnails; if a PDF or asset cannot be thumbnailed, show an honest file-type or unavailable preview fallback with its existing Open action, not decorative fake map artwork. Preserve map aspect ratio and original quality. Human-readable map display names omit file extension; original name, type and size stay available under File Details, not on the card. Show actual linked-location counts, including zero, and actual map count.

### 5.2 Card actions and management

Frequent actions stay accessible: Open Full Preview, Manage Linked Locations, Rename/edit, and More menu. Each icon has a meaningful tooltip and accessible name. The approved example More menu showed the following options; a duplicate shortcut and menu entry may represent the same operation, never separate implementations.

| Action | Behavior / constraint |
|---|---|
| Open Full Preview | Local full-size image or supported PDF/file preview; zoom and pan where supported, keyboard and escape behavior |
| Rename | Edit display name, keep stable map ID and original file metadata |
| Replace Image | Existing authorized replace operation; keep current file if cancel/failure, protect shared references and original integrity |
| Manage Linked Locations | Select/remove links to existing world location records; no duplicate location, truthful count, unlink does not delete asset |
| Export Original | Export original local file through approved asset interface; no destructive recompression or unintended privacy bypass |
| File Details | Original filename, type, size; technical detail hidden by default |
| Archive | Only if existing/approved lifecycle contract supports it; not an invented store |
| Delete | Explicit safe deletion with real dependencies, distinct from unlink/remove, no silent cascade |

Support multiple files in a single browse or drop. Keep existing accepted file-type and size policies; no new limits or formats specified by this design. Existing map/PDF workflows remain available. For multi-file upload, report success/failure per file, preserving successes and previous records, with an appropriate retry path. Actual operations must remain offline and use current asset services or an approved future interface. Do not implement map editing, fog, tokens or Battlemap Creator as part of this gallery.

### 5.3 Universal File Upload Design — UX-046 (new approved requirement)

**Exact visual reference supplied by Product:**

![Approved Universal File Upload Design — dark background, dashed gold rounded border, centered upload icon and three lines of copy](ARCANA_UPLOAD_DESIGN_REFERENCE.png)

The companion file `ARCANA_UPLOAD_DESIGN_REFERENCE.png` is the user's original approved screenshot, unchanged. Keep it adjacent to this Markdown file or update the relative reference if the team chooses a documentation assets folder.

Visual contract:

- Dark surface consistent with ARCANA; thin dashed muted-gold rounded border.
- Centered local MDI upload/cloud icon in gold, gold semibold action title, two readable centered secondary lines. Preserve balanced padding and whitespace like the reference; no pixel-exact size requirement or oversized empty panel.
- The entire upload surface is clickable and keyboard-activatable, opening the existing native file picker; support drag and drop. Use visible focus, drag-over highlight, disabled/busy states and real success/failure feedback. Do not rely on color alone.
- `Drag and drop files or browse` and `Multiple files supported` appear for the multi-file variant. For a single-file variant use singular copy (candidate: `Drag and drop a file or browse`) and omit the multiple-file claim. Do not change accepted file count merely for visual consistency.
- Use one shared Vue/Vuetify implementation when approved; do not duplicate styling or attachment logic. Existing upload handlers, validation and storage remain the owners until their authorized migration.

| Context | Approved title | Scope |
|---|---|---|
| World maps | Add World Maps | Section 01, multi-file |
| Campaign cover | Add Campaign Cover | Section 01, single-file |
| Character sheet | Upload Character Sheet | Future shared reuse; not in this slice |
| Character portrait | Add Character Portrait | Future shared reuse |
| Character token | Add Character Token | Future shared reuse |
| Documents | Add Documents | Future shared reuse |
| Handouts | Add Handouts | Future shared reuse |

### 5.4 UI copy and guidance

- Heading: `World Maps`; intro: `Explore and organize the places your adventures will take you.`
- Upload: `Add World Maps` / `Drag and drop files or browse` / `Multiple files supported`.
- Guide hint: `Maps are helpful, but never required to begin your adventure.`
- Guide title: `Do I need a world map?`

**Expanded DM Guide**

> Not at all. A simple sketch of a village or a region is enough to get started.
>
> You can add more maps as your adventurers explore the world.
>
> Let the adventure reveal the world.

### 5.5 Acceptance — AC04

- AC04-01: empty gallery is valid; upload one and multiple files via picker and drop. Test mixed valid/invalid files and cancellation; real per-file feedback, no overwrite of a valid previous asset on failure.
- AC04-02: visual upload area matches approved reference in normal, hover, focus, drag-over and busy states; entire zone works with keyboard. Single-file cover variant does not claim multi-file support.
- AC04-03: cards show actual thumbnails or honest fallback, correct display names/counts; technical metadata only in details. Test PDF, image, missing asset and narrow window.
- AC04-04: preview and zoom/pan where supported, rename, replace, export and link/unlink using existing/approved operations. Preserve file integrity, original metadata and stable IDs. Do not mark unsupported actions complete.
- AC04-05: linked location count updates on actual link changes; removing a reference does not silently delete shared data. Confirm destructive operations and restore older map packages with attachments.

## 6. 01.5 — Hidden Truths

**Status:** Approved — simple and practical. UX-003. Do not convert this field into structured secret records.

```text
01.5 — Hidden Truths                                  [lock] DM ONLY
What lies beneath the world your players know?
┌──────────────────────────────────────────────────────────┐
│ The Hollow Crown was never destroyed.                    │
│                                                          │
│ The fall of the ancient kingdom was deliberately ...     │
│                                                          │
│ The recent disappearances are connected to ...           │
└──────────────────────────────────────────────────────────┘
[shield] Private notes, visible only to the DM.      Optional
[bulb] What makes a good hidden truth?                  [v]
```

Use the existing optional multiline free-text field. Label `Hidden Truths` without `(free text)`. Preserve the exact existing text, line breaks and Unicode. No categories, cards, required clues, revelation dates, statuses, rich-editor conversion or extra input. No automatic transfer to Secrets & Revelations or publication; a later explicit DM-controlled development into a structured secret is conceptually allowed, not an implementation requirement for this field. Do not add a second notes record.

**UI copy:** `Hidden Truths`, `DM ONLY`, `What lies beneath the world your players know?`, placeholder `Write the hidden truths of your world...`, `Private notes, visible only to the DM.`, `Optional`.

**Expanded DM Guide — What makes a good hidden truth?**

> A hidden truth is something about your world that the adventurers do not yet know.
>
> Consider:
> - A forgotten historical event.
> - A powerful organization with a secret purpose.
> - A lie that everyone believes.
> - An ancient threat waiting to emerge.
>
> You don't need to decide how or when the players will discover these truths.

### 6.1 Acceptance — AC05

- AC05-01: leave blank, edit multiline Greek/English text, reload and restore exact values; no forced structure or extra field.
- AC05-02: use a synthetic private sentinel and verify it is absent from unauthorized outputs/Player Screen using existing audience tests; no inferred revelation or publication.
- AC05-03: accessible label, visible privacy indicator and expandable optional help; no misleading `(free text)` suffix.

## 7. 01.6 — Theme & Tone

**Status:** Approved including interactive multi-select design. UX-006. Shared control rollout remains gated on Advancement acceptance and architecture agreement.

### 7.1 Layout

```text
01.6 — Theme & Tone
Define the kind of adventure you want to share.
Genre [i]
[ Dark Fantasy x | Mystery x                             v ]
Tone [i]
[ Atmospheric x | Morally Gray x                         v ]
Themes [i]
[ Ancient Secrets x | Lost Civilizations x               v ]
Inspirations [i]
[ Dark Souls x | The Witcher x                           v ]
Play Style / Balance [i]
[ Narrative-driven x | Exploration x | Investigation x   v ]
[bulb] Finding your campaign's identity                    [v]
```

All five controls visible together, no extra wrapper accordion. All optional. Selected tags are muted-gold removable chips **inside** the field, not a list below it. Wrap gracefully when several are selected. No automatic selection, narrative restrictions or percentages imposed on combat, exploration or roleplay. Preserve current combined `Play Style / Balance` field and all existing values.

Expanded field interaction (illustrative):

```text
Genre [i]
[ Dark Fantasy x | Mystery x                             ^ ]
[ Search or add your own...                                ]
  High Fantasy
  Dark Fantasy                                           ✓
  Low Fantasy
  Gothic Horror
  Mystery                                                ✓
  ... scroll as needed ...
  [+ Add "custom text"]   (when nonempty and not a duplicate)
                                      [Clear all] [Done]
```

Search filters options without changing selections. Select/deselect multiple options while the menu remains available; chip remove affects only the named choice. `Clear all` applies only to the active field. `Done` closes it; escape and click outside behave predictably. Custom values are explicit and Unicode-safe; avoid duplicate selected options while preserving original stored labels/keys and legitimate distinct content. No conversion of single-select controls into multi-select. Use correct accessible roles, labels and keyboard/IME interaction. Preserve the existing option inventory, including old stored values not in the displayed list; do not silently rewrite legacy `Morally Grey` storage to `Morally Gray` (UI label in US English where applicable, with compatibility mapping only if agreed).

### 7.2 Field definitions, tooltips and illustrated options

These options reproduce the accepted interactive prototype and are examples, not exhaustive or authorized replacements for existing stored choices. Verify the existing lists and merge design decisions only with approval.

| Field | Contextual tooltip | Illustrative options |
|---|---|---|
| Genre | What kind of story are you telling? | High Fantasy; Dark Fantasy; Low Fantasy; Gothic Horror; Mystery; Adventure; Science Fantasy; Political Intrigue; Sword & Sorcery |
| Tone | How should the adventure feel? | Atmospheric; Morally Gray; Heroic; Lighthearted; Grim; Hopeful; Comedic; Tragic; Suspenseful |
| Themes | What ideas might the story explore? | Ancient Secrets; Lost Civilizations; Power & Corruption; Friendship; Sacrifice; Redemption; Survival; Identity; Destiny |
| Inspirations | What inspires your campaign? | Dark Souls; The Witcher; The Lord of the Rings; Baldur’s Gate; Critical Role; Greek Mythology; Lovecraftian Horror |
| Play Style / Balance | What kinds of gameplay should the campaign emphasize? | Narrative-driven; Exploration; Investigation; Combat-focused; Roleplay-focused; Sandbox; Dungeon Crawling; Political Intrigue; Balanced |

**UI copy:** `Theme & Tone`, `Define the kind of adventure you want to share.`, `Search or add your own...`, `Clear all`, `Done`, explicit `Add "[custom value]"` option.

**Expanded DM Guide — Finding your campaign's identity**

> Think about the stories you enjoy and the experiences you want to share with your players. You can combine different genres, tones and play styles.
>
> Your campaign can evolve. These choices are a starting point, not a commitment.

### 7.3 Shared multi-select pattern

The approved treatment extends to Allowed Rulebooks & Supplements (retain quick source presets), Player Expectations, Table Etiquette and Safety Tools in later authorized slices. Do not modify those fields now. Use current Vuetify single-select Advancement pilot as visual reference only; confirm pilot visual acceptance, shared control contracts and selection semantics before broad rollout.

### 7.4 Acceptance — AC06

- AC06-01: all five controls visible, blank/selected states correct, chip appearance and removal match design; narrow width wraps without horizontal overflow.
- AC06-02: open, search, multi-select, deselect, add custom, clear one field and close; keyboard, visible focus, IME, touchpad and mouse paths; no duplicate choices or phantom records.
- AC06-03: legacy options and values, including custom Unicode and display/storage spelling differences, round-trip unchanged. Changing selections does not affect unrelated gameplay rules.
- AC06-04: correct field-specific tooltip and guide text, no duplicate legacy help or clipped menus. Same capabilities regardless of guidance level.

## 8. Shared contextual guidance and resource management

### 8.1 DM Guide — UX-004 / UX-045

Use one existing help system. The approved section 01 guidance is the six expanded examples above, with concise collapsed hints. Beginner support is available at the moment of need; experienced users may work with minimal interruption. The proposed global modes Beginner / Experienced / Minimal Guidance remain subject to exact mode-behavior approval and implementation gates. Do not build a parallel help engine or force onboarding. Guidance should never create records, select values, publish information, imply consent or block progress. Maintain accessible tooltip anchors and meaningful icon labels; help should be readable by keyboard and at viewport edges.

### 8.2 Resource actions — UX-042 / UX-043

The direction is approved: the DM can edit, rename, and safely manage their resources. Display relevant common actions and use a consistent More menu for advanced ones. Support link/unlink, reorder, archive/restore, duplicate and export only where semantically appropriate and with approved existing contracts. No blanket requirement for every object to support every action; no new Recently Deleted system or recovery schema is authorized here. Dependency-aware deletion and recovery details are engineering/product decisions. Never equate removing a reference with deleting shared data. No automatic publication when copying or linking.

### 8.3 Save and upload feedback — cross-cutting acceptance

The mockups' saved indicators are examples of a confirmed state. Use existing save queue/notifications and preserve close-safety behavior. No second persistence path. Candidate copy (not independently approved): `Saving…`, `Changes saved`, `Could not save changes. Try again.`, `Upload failed. Your previous file was kept.` Use truthful wording for the actual result, avoid falsely promising retry success, and keep the original when safe. If an operation is pending, the user must be able to understand its status. Handle failed uploads and interrupted saves without silently dropping edits.

## 9. Architecture alignment and implementation gates

Latest evidence available during this design review is the P0 alignment report, not a fresh remote fetch. At that audit, `origin/main` and local `feature/session-zero-ux-stabilization` were `7ab24b15f018243b76c411ae375c00a4c8356aa9`, `origin/migration/vue-vuetify` was `c8617bc69fe04f1bede351b4d42ee5b581000a71`, and `origin/migration/step-2-css` was `74ab2ad7e06e578e5db919eebadaf1fe5a42fa0f`. These are recorded snapshots, not permission to base a branch on a particular ref. Recheck current remote refs, approved baseline and the latest architecture documents before code work. Preserve all existing dirty work and untracked drafts.

| Gate | Relevant design | Required evidence before related implementation |
|---|---|---|
| A0 — baseline | All | Latest synchronized product baseline and preservation of local changes; coordinate changes to the shared baseline |
| A1 — foundation | Cover, gallery, controls, visual states | Approved root/CSS integration as applicable; exact-base visual review, explicit accessible IDs and overlay behavior |
| A2 — record ownership | Collections, map links, rename/delete, privacy | Unique existing owner for data and asset references; backward-compatible save/backup behavior |
| A3 — migration scope | Engine-rendered world fields and projections | Approved behavior-preserving slice; no new legacy markup or unauthorized engine changes |
| A4 — assets/writing | Cover preview, gallery, overview | Existing or approved read/write contract, audience restrictions and offline/restore checks |
| A5 — shared control/guidance | Setting, Era, Theme & Tone, help | Advancement pilot acceptance and agreed reusable control/help behavior |
| A6 — acceptance/review | All | Actual Windows/Electron, data integrity, tests and other human maintainer approval before merging |

### 9.1 Known local work and reuse (P0 evidence, not revalidated here)

- `src/components/CampaignCoverField.vue`: partial compact layout; retain and revalidate first. Preview depends on current asset interface. P1a is UX-001 only.
- `src/screens/WorldMapAttachment.vue`: compact existing map actions; adapt when real thumbnail and link contracts are approved.
- `src/screens/CampaignLocations.vue` and `src/composables/campaignLocations.js`: examine existing shared location operations before specifying collection ownership.
- `src/components/WritingStudio.vue` and existing writing helpers: preserve shared editor, no new editor or storage. Toolbar refinements outside approved scope remain separate.
- `src/screens/WritingWizard.vue` / existing DM Guide components: reuse help scoping and actual field projections.
- `AdvancementField.vue` and other accepted Vuetify controls: visual reference; no broad rollout before pilot acceptance.

Paths are relative to `ARCANA_Desktop_v0.0.16/`; verify current locations and owners after approved baseline selection. No new store, route, bridge or legacy `innerHTML`/override layer without agreement. Use Vuetify component imports, scoped CSS, MDI SVG, one Vue app and existing integration channels. Never read or write IndexedDB directly from Vue; no duplicated Pinia state. Use `mountInRoot()` only when available on approved baseline; respect existing synchronous mounts and native-dialog overlay attachment. Retain all storage formats, save queue and conflict/close protections. Follow `AGENTS.md`, `CLAUDE.md` (migration rules), `docs/FEATURE_GUIDE.md`, `docs/VUE_MIGRATION_PLAN.md`, `docs/MIGRATION_STATUS.md`, `docs/ENGINE_MAP.md` and `docs/BASELINE.md`. If rules conflict, stop for joint clarification. Keep migration behavior-preserving and intentional UX change separately reviewable.

### 9.2 Proposed narrow implementation order (not authorization)

| Slice | Target | Entry condition / stop rule |
|---|---|---|
| P1a | UX-001 compact cover only | Verify A0/A1 and use the existing Vue component and interfaces; preview only with available image data; coordinate any new engine action, store, route, or unfinished migration dependency |
| P1b (candidate) | Remaining identity and world setting layout | Confirm projection owner and migration needs; preserve current fields and setting values; UX-046 single-file variant only if approved |
| P1c (candidate) | World Collections and Hidden Truths | A2/A3; shared location/faction/NPC ownership, safe legacy notes and DM-only text; do not implement new recovery schema |
| P1d (candidate) | World Maps and shared upload pattern | A2/A4; actual asset read/link contracts; no direct storage bypass or map editor |
| P1e (candidate) | Theme & Tone | A5; accepted Advancement visual pilot and reusable multi-select contract |
| P1f (candidate) | Section 01 integrated guidance and visual acceptance | Accurate help through existing system, agreed copy, all preceding acceptance evidence |

The labels after P1a are planning subdivisions. World Overview and asset/editor work may require approved Step 7 contracts. Follow the migration order for dependent work. Isolated work that already fits the existing Vue and asset interfaces can proceed with product authorization under [AGENTS.md](AGENTS.md). Verify one completed slice before starting another. No section 02 work until the user accepts section 01 in the actual app.

## 10. Integrated verification and definition of done

Use synthetic campaigns only. One minimal fixture with only a name and a rich fixture with a custom setting, Unicode, reusable records, multiple map formats, a cover, formatted overview, hidden truth sentinel and selected/custom chips. Include older supported backup fixtures and failure cases. Keep test content and actual user content separate. Verify all AC01–AC06 criteria; use traceable evidence rather than claiming completion from tests alone.

| Check | Evidence required |
|---|---|
| Minimal flow | Name-only campaign can proceed using existing validation; no forced optional inputs or example insertion |
| Rich flow | All six subsections editable, reusable, persistent; cross-view IDs/counts agree; no duplicate records |
| Real Windows Electron | Disposable profile created before launch; record approved baseline, working branch, artifact identity/hash and actual renderer URL; test two window widths |
| Visual quality | Screenshots for empty and populated states, open menus, upload/focus/error states; compare exact base; distinguish intended design changes from regressions; no blanket screenshot exclusions |
| Accessibility | Keyboard-only workflow, visible focus, labels, accessible names, escape/cancel, menu placement, contrast, long names and narrow windows |
| Data integrity | Upload/replace/remove/link/reload, legacy import/export/restore, no dangling refs; failed saves retain recoverable work; STAB-001 close/persistence acceptance remains open until verified |
| Privacy | Private sentinels in overview and hidden truths never reach unauthorized consumers or actual outputs; no inferred publication; cover/map permission unchanged |
| Engineering | Run applicable repo lint/format/check, Node/Vitest, build, Playwright, Electron, map/visual checks per latest guide; explain any intentional test changes; no weakened tests |
| Product review | Compare actual app against each approved layout and interaction; distinguish draft, implemented, verified and accepted; user signs off before advancing |
| Human review | Coordinate architecture-dependent work with both maintainers. Obtain the required explicit human approval on the latest PR revision before merging. No agent approval in lieu of human approval, direct push to main, or bypass. |

**Section 01 design completion:** 6/6 approved.\
**Section 01 implementation completion:** not established.\
**P1 implementation gate:** Product authorization and verified existing architecture boundaries for P1a. Coordinate architecture-dependent work before starting it.\
**Next action:** revalidate the existing Campaign Cover component on the synchronized product baseline when authorized. Keep section 02 and unrelated work outside this slice.

## 11. Source and change record

- Product review of November 30, 2026: six successive approved designs, explicit clarification/retention of Campaign Setting, exact approved upload reference and UX-046, explicit approval of Theme & Tone interaction.
- `SESSION_ZERO_MASTER_SPECIFICATION.md`, version 0.1: existing UX-001–045, product principles and acceptance expectations.
- `SESSION_ZERO_ARCHITECTURE_ALIGNMENT.md`: P0 source ownership, exact baseline at audit, local change dispositions, A0–A6 and P1a scope.
- `ARCANA_UPLOAD_DESIGN_REFERENCE.png`: unmodified user-provided screenshot of the approved upload appearance.
- The text wireframes are reconstructed from the interactive chat mockups; they are not exported interactive prototypes or screenshots of a running app. Candidate copy, narrower acceptance identifiers and post-P1a slice labels are documentation additions for review. No fresh code/CI/Windows check was performed for this document.
