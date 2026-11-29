# Vue migration status

Handoff between sessions. The plan is [VUE_MIGRATION_PLAN.md](VUE_MIGRATION_PLAN.md); the rules are in
[CLAUDE.md](../../CLAUDE.md); today's app behavior is in [BASELINE.md](BASELINE.md). Paths here are relative to
`ARCANA_Desktop_v0.0.16/` unless they start with the repository root.

## Current position

- **Step:** 0 (Safety net), pull request 4 of 4. Step 0 is complete when it is merged. Step 1 isn't started and needs
  the owner's approval.
- **Repository:** `gkarelasmec/arcana-dm-companion`, local remote name `gkarelasmec`.
- **Integration branch:** `migration/vue-vuetify`, at `ed8b7f6` (merge of pull request #6).
- **Work branch:** `migration/step-0-backups`.
- **`main` check:** still `1a49ce3` on November 30, 2026, the commit the plan reflects.

## Approved step 0 plan

Approved on November 29, 2026. Each branch starts from `migration/vue-vuetify`. Each pull request is merged before the
next one starts, and each updates this file.

| PR | Branch                     | Work                                                                                        | State      |
|----|----------------------------|---------------------------------------------------------------------------------------------|------------|
| 1  | `migration/step-0-ci`      | Migration docs, this file, CI for check, test and build on Linux and Windows                | Merged, #4 |
| 2  | `migration/step-0-lint`    | ESLint (old engine skipped) and Prettier (new files only), added to CI                      | Merged, #5 |
| 3  | `migration/step-0-smoke`   | Vitest, Vue Test Utils, Playwright smoke tests, one isolated Electron launch                | Merged, #6 |
| 4  | `migration/step-0-backups` | Made-up sample backups; import, export and reload tests; behavior record and known failures | Open, #7   |

Decisions:

- Pull requests #4 to #6 were opened by the repository owner from links. `gh` was installed on November 30, 2026, and the
  owner asked for pull request #7 to be opened with it.
- Ask before the first push in each session.
- Commit messages carry no Claude co-author line (requested November 30, 2026; earlier commits stay as they are).
- Downloading the Chromium build pinned by Playwright from its CDN is approved.
- Automated checks run locally on Windows and in CI.
- The repository owner does the manual Windows checks.
- The Electron tests must use the isolated mode in `desktop/main.cjs` (`ARCANA_STAB_ISOLATED`,
  `ARCANA_STAB_DIAGNOSTICS`, `ARCANA_STAB_PROFILE_ID`) so they never open a real ARCANA profile.
- Existing code that fails lint is recorded, not edited. Existing code isn't reformatted.
- From `big-bang-migration-BOOOM` (`61ccffe`), reuse test flows and made-up seed data, rewritten for Playwright. Don't
  copy its custom browser client or saved comparison results.

## Packages

All development packages added by step 0, at exact versions.

| Package                                        | Why                                                                          | Alternatives considered                |
|------------------------------------------------|------------------------------------------------------------------------------|----------------------------------------|
| `vitest` 4.1.12                                | Tests that share the Vite setup; version 5 drops Node 20, still in `engines` | `node:test`, Jest, Vitest 5            |
| `@vue/test-utils` 2.4.11                       | Mounts Vue components                                                        | Testing Library, version 2.6.0         |
| `jsdom` 28.1.0                                 | Page environment covering the `engines` range; 31 excludes Node 24.14.0      | `happy-dom`, newer `jsdom`             |
| `@playwright/test` 1.65.1                      | Browser and Electron smoke tests                                             | The `big-bang` browser client, Cypress |
| `eslint` 10.16.0, `@eslint/js` 10.0.1          | Catches errors; excludes only Node 22.12.x from `engines`                    | ESLint 9, Biome                        |
| `eslint-plugin-vue` 10.12.1, `globals` 17.14.0 | Vue rules; browser and Node globals                                          | Hand-written settings                  |
| `prettier` 3.10.1                              | Formats new files; must accept Windows line endings                          | ESLint style rules                     |

- `@vue/test-utils` 2.6.0 was approved first. It brings `js-beautify` 2, whose dependencies require Node 22.22.2 or
  24.15.0 and newer, which excludes the local Node 24.14.0. Version 2.4.11 doesn't.
- `eslint-plugin-vue` also requires `vue-eslint-parser` as a peer dependency. npm installed 10.4.2 (MIT) and the
  lockfile pins it; it isn't a direct dependency. This plugin can't run without it.
- `eslint-config-prettier` isn't needed because only the plugin's `essential` rules are on.
- `npm audit` reports 9 moderate findings, all in development packages. Six predate the migration
  (`electron-builder`); three more come with `@vue/test-utils` (`js-beautify`, `editorconfig`, `glob`).

## Done

- **Pull request 1 (merged):** `CLAUDE.md` (repository root) and the plan, unchanged; CI for every pull request and for
  pushes to `migration/vue-vuetify`; this file.
- **Pull request 2 (merged):** ESLint with a baseline of old findings, Prettier for new files, both in CI.
- **Pull request 3 (merged):** component, browser and desktop smoke tests, with browser and desktop CI jobs.
- **Pull request 4:**
  - Sample `.arcana` and `.arcana-session` files with made-up data from Hotfix 7, `aa42808` and `1a49ce3`, in
    `tests/fixtures/`.
  - Tests for import, reload, export and re-import, refused packages, session packages, and the desktop save dialog.
  - Review of the `big-bang` scripts; their seed data and useful flows ported, adding populated live play, combat, run
    history and Party Connections tests.
  - `docs/BASELINE.md`: today's behavior, the one known limitation found, the script review and what isn't covered.
- No app code and no test that existed before the migration changed. Two files added in pull request 3 changed:
  `tests/e2e/arcana.js` can accept an expected browser dialog, and the desktop launch test now shares
  `tests/electron/desktop.js`.

Running the tests for the first time on a machine:

```
npx playwright install --only-shell chromium
npx install-electron
```

## Lint and format rules for later work

- Both tools check new files without any setup.
- When the migration rewrites a file listed in `.prettierignore`, format it and remove it from the list.
- When a change removes a baseline finding, `npm run lint` fails until the baseline is pruned:
  `npm run lint -- --prune-suppressions`. Don't use `--suppress-all` to get new code through.
- The baseline counts findings per file and rule, not per line. Swapping one finding for another of the same rule in the
  same file isn't detected.
- ESLint 10 doesn't support Node 22.12.x, which `engines` still allows.

## Lint baseline

24 findings in existing code, left unchanged.

| Rule                             | Count | Where                                                                                    |
|----------------------------------|-------|------------------------------------------------------------------------------------------|
| `no-empty`                       | 8     | `preload.cjs` 1, `readPDF.js` 2, `SessionZeroReportPreview.vue` 4, `WritingWizard.vue` 1 |
| `no-unused-vars`                 | 7     | `readPDF.js` 1, `props` in four components, `sectionCompletion.js` 2                     |
| `no-control-regex`               | 5     | `campaign-backup.cjs` 1, `readPDF.js` 2, `individualReports.js` 1, `writingExport.js` 1  |
| `no-useless-escape`              | 1     | `readPDF.js`                                                                             |
| `no-regex-spaces`                | 1     | `session-zero-completion.test.cjs`                                                       |
| `vue/multi-word-component-names` | 1     | `Spellbook.vue`                                                                          |
| `vue/no-template-key`            | 1     | `WritingWizard.vue`                                                                      |

The lines inspected looked deliberate or harmless, and none was identified as a behavior bug. Not every line was
inspected. The empty `catch` blocks do hide errors, which is worth remembering when those files are migrated.

## Verified

Local runs: Windows 11, Node 24.14.0, npm 11.18.0.

Baseline at `1a49ce3`, before any change (November 29, 2026): `npm ci`, check, test (101 of 101) and build passed, and
`npm audit` reported 6 moderate findings. The plan records 95 of 100 tests on Linux without a full install. Missing
packages probably explain the difference; not confirmed on Linux outside CI.

CI, from actual runs:

- Pull request #4, [run 46311961605](https://github.com/gkarelasmec/arcana-dm-companion/actions/runs/46311961605):
  check, test and build passed on Linux and Windows.
- Pull request #5, [run 46313351711](https://github.com/gkarelasmec/arcana-dm-companion/actions/runs/46313351711):
  lint, format check, check, test and build passed on Linux and Windows.
- Pull request #6, [run 46315920748](https://github.com/gkarelasmec/arcana-dm-companion/actions/runs/46315920748): all
  five jobs passed (checks and browser tests on Linux and Windows, desktop on Windows). The run for its last commit and
  the push run for the merge `ed8b7f6`
  ([run 46317704310](https://github.com/gkarelasmec/arcana-dm-companion/actions/runs/46317704310)) also passed.

Pull request 4, local, November 30, 2026, after a clean `npm ci`:

| Check                   | Result                                            |
|-------------------------|---------------------------------------------------|
| `npm run lint`          | Passed with the baseline, after one fix           |
| `npm run format:check`  | Passed                                            |
| `npm run check`         | Passed: 90 JS/CJS/MJS files, 44 Vue files         |
| `npm test`              | 101 of 101 passed                                 |
| `npm run test:unit`     | 12 of 12 passed                                   |
| `npm run build`         | Passed; same large-chunk warning                  |
| `npm run test:e2e`      | 37 of 37 passed; 185 of 185 over an earlier 5 runs |
| `npm run test:electron` | 2 of 2 passed; 10 of 10 over 5 runs               |

- The first lint run failed on an unused assignment in the new desktop backup test. It was fixed, and lint, format
  check, check and the desktop tests were run again.
- The real ARCANA profile on this machine had the same number of entries and latest change time before and after the
  desktop runs. During development a failing desktop test left temporary profiles behind; they were deleted and the
  test's cleanup was fixed.
- The sample files were searched for email addresses and local paths; none were found.

## Not verified

- CI for [pull request #7](https://github.com/gkarelasmec/arcana-dm-companion/pull/7):
  [run 46323795187](https://github.com/gkarelasmec/arcana-dm-companion/actions/runs/46323795187) at `8547a3f` had all
  five jobs in progress when last read.
- The number of tests run in CI; job logs weren't read, only step results.
- Linux outside CI.
- Windows installer and portable builds, and the installed app.
- Import of backups from real use. The samples are made up.
- Everything listed under "Not covered" in `BASELINE.md`.
- Plan figures not rechecked: override counts, HTML tag count, island type count, trial merge conflicts. The other
  figures checked (engine size, line counts, `innerHTML`, `showModal`, Vue files, test files, TipTap packages) match.

## Known limits

- A pull request into `main` gets no CI run until the workflow file is on `main` or on that pull request's branch.
- `main` has no workflow; this migration doesn't push to it.

## Open questions

- A restored campaign refuses its earlier session reports (see `BASELINE.md`). Is that intended, or a bug to fix as
  separate work? Step 3 moves backup code and must keep or change this knowingly.

## Next task

1. Read the finished CI run for pull request #7 and record it here.
2. The owner merges pull request #7.
3. After the merge, step 0 is done. Step 1 (engine map) starts only with the owner's approval. The plan suggests
   Opus 5.5 for it.
